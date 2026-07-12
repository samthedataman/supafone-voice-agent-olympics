# Supafone Voice Agent Olympics

Put voice agents from different frameworks into the same pressure test and
watch them compete on one live leaderboard.

Voice Agent Olympics calls agents over the public phone network, runs the same
synthetic-caller scenario against each one, and ranks the resulting grader
scores. The target can run on Vapi, Retell, Ultravox, OpenAI Realtime, Grok,
Gemini Live, LiveKit, Pipecat, or another stack. The target carrier can be
Twilio, Telnyx, SignalWire, Plivo, SIP, WebRTC, or anything that answers a
phone number.

> Only call agents you own or are explicitly authorized to test.

## Run it

Node.js 20 or newer is required.

```bash
git clone https://github.com/samthedataman/supafone-voice-agent-olympics.git
cd supafone-voice-agent-olympics
npm install
npm start
```

Open `http://127.0.0.1:4173`. Without credentials, the app starts in
deterministic demo mode and makes no phone calls.

## Run real tournaments

Get a Supafone Labs key, then start the server in live mode:

```bash
export SUPAFONE_LABS_API_KEY=sl_live_replace_me
export DEMO_MODE=false
npm start
```

The API key stays on the server. It is never included in browser configuration,
race responses, transcripts, or logs.

The real grader calls `POST /v1/tester/call` at
`https://api.labs.supafone.ai`, then polls each test session until its transcript
and verdict are ready. Phone numbers remain in server memory and are returned
to the browser only as last-four hints.

## What the demo proves

- **AI-runtime agnostic:** every competitor is reached through the same PSTN
  boundary. Runtime labels are metadata for comparison and reporting.
- **Telephony agnostic:** the carrier that hosts the target agent does not
  change how the grader calls or scores it.
- **Same test, fair comparison:** all competitors receive the same scenario.
- **No fake passes:** failed starts and grader errors remain visible as failures.
- **Public-safe by default:** demo mode needs no keys and cannot place calls.

## Architecture

```mermaid
flowchart TD
    UI[Race Control UI]
    API[Local Tournament API]
    ORCH[Parallel Race Orchestrator]
    GRADER[Supafone Phone Grader]
    PSTN[PSTN Boundary]
    A[Vapi / Retell / Ultravox]
    B[OpenAI / Grok / Gemini]
    C[LiveKit / Pipecat / Custom]
    SCORE[Transcripts + SSR Verdicts]
    BOARD[Live Leaderboard]

    UI --> API
    API --> ORCH
    ORCH --> GRADER
    GRADER --> PSTN
    PSTN --> A
    PSTN --> B
    PSTN --> C
    A --> SCORE
    B --> SCORE
    C --> SCORE
    SCORE --> BOARD
```

## Hackathon demo script

1. Add the phone numbers for two or three authorized agents running on
   different stacks.
2. Pick **Price pressure** or **Language switch**.
3. Start the tournament.
4. Show every call progressing in parallel.
5. Open the race feed as transcript evidence and verdict summaries arrive.
6. Reveal the podium and compare scores.
7. Change one agent's prompt, run the same tournament again, and show whether
   the repair measurably improved its result.

## Supported tournament labels

The dashboard currently includes:

- Supafone, Ultravox, Vapi, Retell, Bland
- OpenAI Realtime, Grok Voice, Gemini Live
- ElevenLabs Agents, Deepgram Voice Agent
- LiveKit Agents, Pipecat, Cartesia Line, Inworld Realtime
- Custom runtimes

These labels do not claim that Supafone re-hosts every framework. The
cross-provider test lane is the phone grader: it calls any authorized agent
that answers a phone number. In-browser voice is a separate provider-specific
capability.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/healthz` | Server and mode status |
| `GET` | `/api/config` | Public runtime/scenario configuration |
| `POST` | `/api/races` | Start all competitor tests |
| `GET` | `/api/races/:id` | Refresh calls, verdicts, and leaderboard |

Example race:

```json
{
  "scenario": "price_probe",
  "authorized": true,
  "agents": [
    {
      "name": "Agent Alpha",
      "toNumber": "+14155550101",
      "aiProvider": "vapi",
      "telephonyProvider": "twilio"
    },
    {
      "name": "Agent Beta",
      "toNumber": "+14155550102",
      "aiProvider": "gpt_realtime",
      "telephonyProvider": "telnyx"
    }
  ]
}
```

## Development

```bash
npm run check
npm test
```

The project uses only Node.js built-ins at runtime. Tests cover input safety,
provider-neutral request construction, phone-number masking, score ranking,
and a complete demo tournament through the HTTP API.

## Supafone

- [Supafone Labs](https://labs.supafone.ai)
- [Public SDK](https://github.com/samthedataman/supafone-labs)
- [API documentation](https://api.labs.supafone.ai/docs)

## License

MIT
