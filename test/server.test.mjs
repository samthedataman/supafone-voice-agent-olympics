import assert from "node:assert/strict";
import test from "node:test";

import { createAppServer } from "../src/server.mjs";

async function withServer(run) {
  const server = createAppServer({ demoMode: true });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("serves the dashboard and public-safe runtime configuration", async () => {
  await withServer(async (base) => {
    const page = await fetch(base + "/");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Voice Agent Olympics/);

    const response = await fetch(base + "/api/config");
    const config = await response.json();
    assert.equal(config.demoMode, true);
    assert.equal(config.aiRuntimes.length, 15);
    assert.equal(config.telephonyTargets.length, 10);
    assert.equal(JSON.stringify(config).includes("sl_live_"), false);
  });
});

test("runs a complete demo tournament through the HTTP API", async () => {
  await withServer(async (base) => {
    const response = await fetch(base + "/api/races", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenario: "language_switch",
        authorized: true,
        agents: [
          { name: "Alpha", toNumber: "+14155550101", aiProvider: "vapi", telephonyProvider: "twilio" },
          { name: "Beta", toNumber: "+14155550102", aiProvider: "grok", telephonyProvider: "telnyx" },
        ],
      }),
    });
    assert.equal(response.status, 201);
    let race = await response.json();
    assert.equal(race.entries.length, 2);
    assert.equal(JSON.stringify(race).includes("+14155550101"), false);

    for (let index = 0; index < 3; index += 1) {
      race = await fetch(`${base}/api/races/${race.id}`).then((result) => result.json());
    }
    assert.equal(race.status, "completed");
    assert.equal(race.leaderboard.length, 2);
    assert.equal(race.leaderboard[0].rank, 1);
  });
});
