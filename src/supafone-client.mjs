const DEFAULT_BASE = "https://api.labs.supafone.ai";

export class SupafoneTesterClient {
  constructor({ apiKey, baseUrl = DEFAULT_BASE, fetchImpl = fetch } = {}) {
    if (!apiKey) throw new Error("SUPAFONE_LABS_API_KEY is required in real mode");
    this.apiKey = apiKey;
    this.baseUrl = String(baseUrl).replace(/\/$/, "");
    this.fetch = fetchImpl;
  }

  async startTest(input) {
    return this.#request("/v1/tester/call", {
      method: "POST",
      body: {
        to_number: input.toNumber,
        scenario: input.scenario,
        agent_label: input.agentLabel,
        ai_provider: input.aiProvider,
        telephony_provider: input.telephonyProvider,
        authorized: true,
      },
    });
  }

  async getSession(sessionId) {
    return this.#request(`/v1/tester/session/${encodeURIComponent(sessionId)}`);
  }

  async #request(path, { method = "GET", body } = {}) {
    const response = await this.fetch(this.baseUrl + path, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload.detail || payload.error || `Supafone returned HTTP ${response.status}`;
      throw new Error(message);
    }
    return payload;
  }
}
