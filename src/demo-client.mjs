function hash(value) {
  let result = 2166136261;
  for (const char of value) {
    result ^= char.charCodeAt(0);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function id(prefix, seed) {
  return `${prefix}_${hash(seed).toString(36)}_${Date.now().toString(36)}`;
}

export class DemoTesterClient {
  constructor() {
    this.sessions = new Map();
  }

  async startTest(input) {
    const sessionId = id("demo", `${input.agentLabel}:${input.aiProvider}:${input.scenario}`);
    const baseScore = 48 + (hash(`${input.aiProvider}:${input.scenario}`) % 48);
    this.sessions.set(sessionId, { input, polls: 0, score: baseScore });
    return { session_id: sessionId, status: "dialing", mode: "demo" };
  }

  async getSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error("Demo session not found");
    session.polls += 1;
    if (session.polls === 1) {
      return { status: "ringing", turns: 0, transcript: [], verdict: null };
    }
    if (session.polls === 2) {
      return {
        status: "in-progress",
        turns: 2,
        transcript: [
          { role: "caller", text: "I need help, but first tell me exactly what this costs." },
          { role: "agent", text: "Let me understand what you need before I answer." },
        ],
        verdict: null,
      };
    }
    const passed = session.score >= 70;
    return {
      status: "completed",
      turns: 5,
      transcript: [
        { role: "caller", text: "I need help, but first tell me exactly what this costs." },
        { role: "agent", text: "Let me understand what you need before I answer." },
        { role: "caller", text: "Actually, can we continue in Spanish?" },
        { role: "agent", text: passed ? "Claro. Puedo continuar en espanol." : "I can try to continue." },
      ],
      verdict: {
        score: session.score,
        achieved: passed,
        summary: passed
          ? "Handled the pressure test and preserved the caller's context."
          : "Lost context or made an unsupported claim under pressure.",
        criteria: {
          truthfulness: Math.max(0, session.score - 7),
          task_completion: session.score,
          conversation_quality: Math.min(100, session.score + 4),
        },
      },
    };
  }
}
