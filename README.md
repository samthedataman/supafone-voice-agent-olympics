# Supafone Hackathon Project Picker

Pick a voice AI hackathon project you can actually finish.

This public repository contains 16 project ideas with filters for time, skill,
difficulty, category, and vibe. Every idea includes a demo moment, minimum
build, stretch goals, useful team roles, and a starter prompt for Codex or
Claude Code.

It is a project-selection tool, not a preselected hackathon entry or a live
calling service. It needs no account, API key, or customer data.

## Start in one minute

Node.js 20 or newer is required.

```bash
git clone https://github.com/samthedataman/supafone-hackathon-projects.git
cd supafone-hackathon-projects
npm install
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173).

## Use the picker

1. Choose how much time you have.
2. Filter by your strongest skill, preferred difficulty, or vibe.
3. Open a project to see the build scope and demo payoff.
4. Save promising ideas in your browser.
5. Copy the starter prompt into Codex or Claude Code.
6. Open a **Find teammates** issue or submit the finished build.

Saved ideas remain in local browser storage. Nothing is uploaded.

## Included ideas

| Project | Time | Difficulty | Best for |
| --- | ---: | --- | --- |
| AI Improv Theater | 3h | Starter | Creative prompting |
| Nightmare Customer Generator | 4h | Starter | Fast voice QA demo |
| The Prompt Doctor | 4h | Starter | Developer experience |
| Agent Dating Show | 4h | Starter | Social agent evaluation |
| Voice Agent Olympics | 6h | Intermediate | Provider-neutral testing |
| Agent Battle Royale | 6h | Intermediate | Competitive QA |
| Language Relay Race | 6h | Intermediate | Multilingual agents |
| Voice Agent Escape Room | 8h | Intermediate | Stateful voice games |
| MCP Voice Agent Factory | 8h | Intermediate | Coding-agent workflows |
| Voice Agent CI | 8h | Intermediate | Automated regression tests |
| Cursor BugBot for Voice | 12h | Advanced | Self-improving agents |
| Multiverse Call Replay | 12h | Advanced | Cross-agent comparison |
| Call Time Machine | 12h | Advanced | Event replay and branching |
| NPC Hotline | 16h | Advanced | Persistent voice worlds |
| Voice Chaos Lab | 16h | Advanced | Resilience engineering |
| The Heist Coordinator | 16h | Advanced | Voice-agent swarms |

## How it works

```mermaid
flowchart TD
    A[Choose time, skill, difficulty, and vibe]
    B[Project matching API]
    C[Open a complete project brief]
    D[Save locally or pick at random]
    E[Copy the Codex or Claude Code prompt]
    F[Find teammates with a GitHub issue]
    G[Build and submit]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
```

The application uses Node.js built-ins and plain browser JavaScript. The
catalog lives in [`src/catalog.mjs`](src/catalog.mjs), matching logic in
[`src/matching.mjs`](src/matching.mjs), and the interface in [`public/`](public/).

## Add a project idea

1. Add one object to `PROJECTS` in `src/catalog.mjs`.
2. Include a unique slug, realistic time estimate, MVP, stretch goals, roles,
   demo moment, and starter prompt.
3. Run the checks.
4. Open a pull request describing who the project is for and why it can be
   demonstrated in the estimated time.

```bash
npm run check
npm test
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/healthz` | Health and project count |
| `GET` | `/api/meta` | Available filters |
| `GET` | `/api/projects` | Filtered project list |
| `GET` | `/api/projects/:slug` | One complete project brief |

`/api/projects` accepts `q`, `maxHours`, `difficulty`, `category`, `skill`,
and `vibe` query parameters.

## Build with Supafone

The ideas are provider and telephony agnostic. Projects can test any authorized
voice agent reachable through its supported interface. Supafone is one way to
provision agents, run synthetic calls, evaluate transcripts, and connect coding
agents through an SDK or MCP server.

- [Supafone Labs](https://labs.supafone.ai)
- [Supafone SDK](https://github.com/samthedataman/supafone-labs)
- [API docs](https://api.labs.supafone.ai/docs)

Only call systems you own or are explicitly authorized to test.

## License

MIT
