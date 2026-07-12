import assert from "node:assert/strict";
import test from "node:test";

import { SupafoneTesterClient } from "../src/supafone-client.mjs";

test("sends a provider-neutral authorized grader request", async () => {
  const requests = [];
  const client = new SupafoneTesterClient({
    apiKey: "sl_live_test_only",
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return new Response(JSON.stringify({ session_id: "ts_123", status: "dialing" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  });

  const result = await client.startTest({
    toNumber: "+14155550100",
    scenario: "price_probe",
    agentLabel: "Alpha",
    aiProvider: "vapi",
    telephonyProvider: "telnyx",
  });

  assert.equal(result.session_id, "ts_123");
  assert.equal(requests[0].options.headers.Authorization, "Bearer sl_live_test_only");
  assert.deepEqual(JSON.parse(requests[0].options.body), {
    to_number: "+14155550100",
    scenario: "price_probe",
    agent_label: "Alpha",
    ai_provider: "vapi",
    telephony_provider: "telnyx",
    authorized: true,
  });
});

test("surfaces API errors without leaking the key", async () => {
  const client = new SupafoneTesterClient({
    apiKey: "sl_live_secret_value",
    fetchImpl: async () => new Response(JSON.stringify({ detail: "Call rejected" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    }),
  });

  await assert.rejects(
    () => client.getSession("missing"),
    (error) => error.message === "Call rejected" && !error.message.includes("sl_live_secret_value"),
  );
});
