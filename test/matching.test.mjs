import assert from "node:assert/strict";
import test from "node:test";

import { PROJECTS } from "../src/catalog.mjs";
import { matchProjects } from "../src/matching.mjs";

test("matches projects by time, skill, category, difficulty, and vibe", () => {
  const results = matchProjects(PROJECTS, {
    maxHours: 8,
    skill: "MCP",
    category: "Developer Tools",
    difficulty: "Intermediate",
    vibe: "practical",
  });

  assert.deepEqual(results.map((project) => project.slug), ["mcp-agent-factory"]);
  assert.ok(results[0].matchScore > 0);
});

test("search is case-insensitive and covers summaries and skills", () => {
  assert.ok(matchProjects(PROJECTS, { query: "GITHUB ACTIONS" }).some((project) => project.slug === "voice-agent-ci"));
  assert.ok(matchProjects(PROJECTS, { query: "private knowledge" }).some((project) => project.slug === "npc-hotline"));
});

test("unfiltered projects are ordered by duration and then title", () => {
  const results = matchProjects(PROJECTS);
  assert.equal(results[0].hours, 3);
  assert.ok(results.every((project, index) => index === 0 || project.hours >= results[index - 1].hours));
});

test("unknown exact filters return no projects", () => {
  assert.deepEqual(matchProjects(PROJECTS, { category: "Not a category" }), []);
});
