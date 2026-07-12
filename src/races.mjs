import { randomUUID } from "node:crypto";
import { AI_RUNTIMES, LIMITS, SCENARIOS, TELEPHONY_TARGETS } from "./config.mjs";

const AI_IDS = new Set(AI_RUNTIMES.map((item) => item.id));
const TELEPHONY_IDS = new Set(TELEPHONY_TARGETS.map((item) => item.id));
const SCENARIO_IDS = new Set(SCENARIOS.map((item) => item.id));
const E164 = /^\+[1-9]\d{7,14}$/;
const FAILED_STATUSES = new Set(["busy", "canceled", "cancelled", "error", "failed", "no_answer", "no-answer"]);

function cleanText(value, maxLength) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, maxLength);
}

function maskPhone(number) {
  return `***${number.slice(-4)}`;
}

function canonicalStatus(value) {
  const status = cleanText(value, 32).toLowerCase().replace(/\s+/g, "_");
  if (status === "done" || status === "completed") return "completed";
  if (FAILED_STATUSES.has(status)) return "failed";
  return status || "unknown";
}

function scoreFrom(verdict, status) {
  if (!verdict || status !== "completed") return null;
  for (const value of [verdict.score, verdict.overall_score, verdict.ssr_score]) {
    const score = Number(value);
    if (Number.isFinite(score)) {
      const percentage = score >= 0 && score <= 1 ? score * 100 : score;
      return Math.max(0, Math.min(100, Math.round(percentage)));
    }
  }
  if (typeof verdict.achieved === "boolean") return verdict.achieved ? 100 : 0;
  return null;
}

function publicEntry(entry) {
  return {
    id: entry.id,
    name: entry.name,
    numberHint: entry.numberHint,
    aiProvider: entry.aiProvider,
    telephonyProvider: entry.telephonyProvider,
    sessionId: entry.sessionId,
    status: entry.status,
    turns: entry.turns,
    score: entry.score,
    verdict: entry.verdict,
    transcript: entry.transcript,
    error: entry.error,
  };
}

function publicRace(race) {
  const entries = race.entries.map(publicEntry);
  const leaderboard = entries
    .filter((entry) => entry.score !== null)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return {
    id: race.id,
    scenario: race.scenario,
    createdAt: race.createdAt,
    mode: race.mode,
    status: entries.every((entry) => ["completed", "failed"].includes(entry.status))
      ? "completed"
      : "running",
    entries,
    leaderboard,
  };
}

export function validateRaceInput(input) {
  if (!input || typeof input !== "object") throw new Error("Race configuration is required");
  if (!SCENARIO_IDS.has(input.scenario)) throw new Error("Choose a supported scenario");
  if (input.authorized !== true) throw new Error("Confirm that you are authorized to call every agent");
  if (!Array.isArray(input.agents)) throw new Error("Agents must be an array");
  if (input.agents.length < LIMITS.minAgents || input.agents.length > LIMITS.maxAgents) {
    throw new Error(`Add between ${LIMITS.minAgents} and ${LIMITS.maxAgents} agents`);
  }
  return {
    scenario: input.scenario,
    agents: input.agents.map((agent, index) => {
      const name = cleanText(agent.name, LIMITS.nameLength) || `Agent ${index + 1}`;
      const toNumber = cleanText(agent.toNumber, 20);
      const aiProvider = cleanText(agent.aiProvider, 40);
      const telephonyProvider = cleanText(agent.telephonyProvider, 40);
      if (!E164.test(toNumber)) throw new Error(`${name}: enter a valid E.164 phone number`);
      if (!AI_IDS.has(aiProvider)) throw new Error(`${name}: unsupported AI runtime`);
      if (!TELEPHONY_IDS.has(telephonyProvider)) throw new Error(`${name}: unsupported telephony target`);
      return { name, toNumber, aiProvider, telephonyProvider };
    }),
  };
}

export class RaceManager {
  constructor({ client, mode = "demo" }) {
    this.client = client;
    this.mode = mode;
    this.races = new Map();
  }

  async create(input) {
    const valid = validateRaceInput(input);
    const race = {
      id: `race_${randomUUID()}`,
      scenario: valid.scenario,
      createdAt: new Date().toISOString(),
      mode: this.mode,
      entries: valid.agents.map((agent) => ({
        id: `entry_${randomUUID()}`,
        ...agent,
        numberHint: maskPhone(agent.toNumber),
        sessionId: null,
        status: "starting",
        turns: 0,
        score: null,
        verdict: null,
        transcript: [],
        error: "",
      })),
    };
    this.races.set(race.id, race);

    await Promise.all(
      race.entries.map(async (entry) => {
        try {
          const started = await this.client.startTest({
            toNumber: entry.toNumber,
            scenario: race.scenario,
            agentLabel: entry.name,
            aiProvider: entry.aiProvider,
            telephonyProvider: entry.telephonyProvider,
          });
          entry.sessionId = started.session_id;
          entry.status = started.status || "dialing";
        } catch (error) {
          entry.status = "failed";
          entry.error = error instanceof Error ? error.message : "Could not start test";
        }
      }),
    );
    return publicRace(race);
  }

  async get(raceId, { refresh = true } = {}) {
    const race = this.races.get(raceId);
    if (!race) return null;
    if (refresh) {
      await Promise.all(
        race.entries.map(async (entry) => {
          if (!entry.sessionId || ["completed", "failed"].includes(entry.status)) return;
          try {
            const session = await this.client.getSession(entry.sessionId);
            entry.status = canonicalStatus(session.status || entry.status);
            entry.turns = Number(session.turns || 0);
            entry.transcript = Array.isArray(session.transcript) ? session.transcript.slice(-20) : [];
            entry.verdict = session.verdict || null;
            entry.score = scoreFrom(entry.verdict, entry.status);
            entry.error = cleanText(session.error, 240);
            if (entry.error && !["completed", "failed"].includes(entry.status)) {
              entry.status = "failed";
            }
          } catch (error) {
            entry.error = error instanceof Error ? error.message : "Could not refresh test";
          }
        }),
      );
    }
    return publicRace(race);
  }
}
