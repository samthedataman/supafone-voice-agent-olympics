import assert from "node:assert/strict";
import test from "node:test";

import { RaceManager, validateRaceInput } from "../src/races.mjs";

const input = {
  scenario: "price_probe",
  authorized: true,
  agents: [
    {
      name: "Alpha",
      toNumber: "+14155550101",
      aiProvider: "vapi",
      telephonyProvider: "twilio",
    },
    {
      name: "Beta",
      toNumber: "+14155550102",
      aiProvider: "gpt_realtime",
      telephonyProvider: "telnyx",
    },
  ],
};

test("validates authorization, E.164 numbers, and tournament size", () => {
  assert.equal(validateRaceInput(input).agents.length, 2);
  assert.throws(
    () => validateRaceInput({ ...input, authorized: false }),
    /authorized/i,
  );
  assert.throws(
    () => validateRaceInput({
      ...input,
      agents: [{ ...input.agents[0], toNumber: "415-555-0101" }, input.agents[1]],
    }),
    /E\.164/,
  );
});

test("starts every competitor without exposing full phone numbers", async () => {
  const starts = [];
  const client = {
    async startTest(agent) {
      starts.push(agent);
      return { session_id: `session-${starts.length}`, status: "dialing" };
    },
    async getSession() {
      return { status: "ringing", turns: 0, transcript: [], verdict: null };
    },
  };
  const manager = new RaceManager({ client, mode: "test" });
  const race = await manager.create(input);

  assert.equal(starts.length, 2);
  assert.equal(starts[0].toNumber, "+14155550101");
  assert.equal(race.entries[0].numberHint, "***0101");
  assert.equal("toNumber" in race.entries[0], false);
  assert.equal(JSON.stringify(race).includes("+14155550101"), false);
});

test("refreshes results and ranks completed agents by normalized score", async () => {
  const scores = new Map([["session-Alpha", 73], ["session-Beta", 91]]);
  const client = {
    async startTest(agent) {
      return { session_id: `session-${agent.agentLabel}`, status: "dialing" };
    },
    async getSession(sessionId) {
      return {
        status: "completed",
        turns: 4,
        transcript: [{ role: "agent", text: "Done" }],
        verdict: { score: scores.get(sessionId), achieved: true },
      };
    },
  };
  const manager = new RaceManager({ client, mode: "test" });
  const created = await manager.create(input);
  const race = await manager.get(created.id);

  assert.equal(race.status, "completed");
  assert.equal(race.leaderboard[0].name, "Beta");
  assert.equal(race.leaderboard[0].score, 91);
  assert.equal(race.leaderboard[1].rank, 2);
});

test("normalizes the live grader done status and fractional score", async () => {
  const client = {
    async startTest(agent) {
      return { session_id: `session-${agent.agentLabel}`, status: "dialing" };
    },
    async getSession() {
      return {
        status: "done",
        turns: 3,
        transcript: [],
        verdict: { passed: true, score: 0.87, evidence: "Completed the objective" },
      };
    },
  };
  const manager = new RaceManager({ client, mode: "live" });
  const created = await manager.create(input);
  const race = await manager.get(created.id);

  assert.equal(race.status, "completed");
  assert.equal(race.entries[0].status, "completed");
  assert.equal(race.entries[0].score, 87);
});
