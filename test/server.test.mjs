import assert from "node:assert/strict";
import test from "node:test";

import { createAppServer } from "../src/server.mjs";

async function withServer(run) {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("serves the picker and reports a healthy public catalog", async () => {
  await withServer(async (base) => {
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Hackathon Project Picker/);

    const health = await fetch(`${base}/healthz`).then((response) => response.json());
    assert.deepEqual(health, { status: "ok", projects: 16 });

    const meta = await fetch(`${base}/api/meta`).then((response) => response.json());
    assert.equal(meta.projectCount, 16);
    assert.ok(meta.categories.includes("Testing & QA"));
  });
});

test("filters projects and serves a complete project brief", async () => {
  await withServer(async (base) => {
    const filtered = await fetch(`${base}/api/projects?maxHours=4&vibe=fun`).then((response) => response.json());
    assert.ok(filtered.projects.length > 0);
    assert.ok(filtered.projects.every((project) => project.hours <= 4 && project.vibe === "fun"));

    const response = await fetch(`${base}/api/projects/voice-escape-room`);
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.project.title, "Voice Agent Escape Room");
    assert.ok(payload.project.starterPrompt.length > 40);
  });
});

test("returns safe errors for missing API routes and invalid static paths", async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/api/projects/missing-project`)).status, 404);
    assert.equal((await fetch(`${base}/api/missing`)).status, 404);
    assert.equal((await fetch(`${base}/%2e%2e/package.json`)).status, 404);
  });
});
