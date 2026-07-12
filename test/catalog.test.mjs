import assert from "node:assert/strict";
import test from "node:test";

import { CATALOG_META, PROJECTS } from "../src/catalog.mjs";

const REQUIRED_TEXT = ["slug", "title", "tagline", "category", "difficulty", "teamSize", "vibe", "summary", "demoMoment", "starterPrompt"];
const FORBIDDEN_PUBLIC_DATA = [
  /sl_(?:live|test)_[a-z0-9_-]+/i,
  /sk-[a-z0-9_-]{20,}/i,
  /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/i,
  /(?:password|secret|token)\s*[:=]\s*["'][^"']+["']/i,
];

test("catalog contains 16 complete, uniquely addressable projects", () => {
  assert.equal(PROJECTS.length, 16);
  assert.equal(new Set(PROJECTS.map((project) => project.slug)).size, PROJECTS.length);

  for (const project of PROJECTS) {
    for (const field of REQUIRED_TEXT) {
      assert.equal(typeof project[field], "string", `${project.slug}.${field} should be text`);
      assert.ok(project[field].trim(), `${project.slug}.${field} should not be empty`);
    }
    assert.match(project.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(Number.isInteger(project.hours) && project.hours > 0);
    assert.ok(project.skills.length >= 3);
    assert.ok(project.mvp.length >= 3);
    assert.ok(project.stretch.length >= 2);
    assert.ok(project.roles.length >= 2);
  }
});

test("catalog metadata is derived from project data", () => {
  assert.equal(CATALOG_META.maxHours, 16);
  assert.ok(CATALOG_META.categories.includes("Developer Tools"));
  assert.ok(CATALOG_META.skills.includes("Voice AI"));
  assert.deepEqual(CATALOG_META.difficulties, ["Starter", "Intermediate", "Advanced"]);
});

test("catalog has no credentials or customer-specific data", () => {
  const serialized = JSON.stringify(PROJECTS);
  for (const pattern of FORBIDDEN_PUBLIC_DATA) assert.doesNotMatch(serialized, pattern);
});
