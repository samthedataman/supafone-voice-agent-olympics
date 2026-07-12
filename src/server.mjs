import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { AI_RUNTIMES, LIMITS, SCENARIOS, TELEPHONY_TARGETS } from "./config.mjs";
import { DemoTesterClient } from "./demo-client.mjs";
import { RaceManager } from "./races.mjs";
import { SupafoneTesterClient } from "./supafone-client.mjs";

const ROOT = fileURLToPath(new URL("../public/", import.meta.url));
const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function send(response, status, body, type = "application/json; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": type.startsWith("text/html") ? "no-store" : "no-cache",
    "Content-Security-Policy": "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
  response.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error("Request body is too large");
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Error("Request body must be valid JSON");
  }
}

function staticPath(pathname) {
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const safe = normalize(requested).replace(/^(\.\.(\/|\\|$))+/, "");
  return join(ROOT, safe);
}

export function createAppServer({
  apiKey = process.env.SUPAFONE_LABS_API_KEY,
  apiBase = process.env.SUPAFONE_LABS_API_BASE,
  demoMode = process.env.DEMO_MODE === "true" || !apiKey,
  client,
} = {}) {
  const tester = client || (demoMode
    ? new DemoTesterClient()
    : new SupafoneTesterClient({ apiKey, baseUrl: apiBase }));
  const races = new RaceManager({ client: tester, mode: demoMode ? "demo" : "live" });

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://localhost");
      if (request.method === "GET" && url.pathname === "/healthz") {
        send(response, 200, { status: "ok", mode: demoMode ? "demo" : "live" });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/config") {
        send(response, 200, {
          demoMode,
          aiRuntimes: AI_RUNTIMES,
          telephonyTargets: TELEPHONY_TARGETS,
          scenarios: SCENARIOS,
          limits: LIMITS,
        });
        return;
      }
      if (request.method === "POST" && url.pathname === "/api/races") {
        const race = await races.create(await readJson(request));
        send(response, 201, race);
        return;
      }
      const raceMatch = url.pathname.match(/^\/api\/races\/([^/]+)$/);
      if (request.method === "GET" && raceMatch) {
        const race = await races.get(decodeURIComponent(raceMatch[1]));
        if (!race) {
          send(response, 404, { error: "Race not found" });
          return;
        }
        send(response, 200, race);
        return;
      }
      if (url.pathname.startsWith("/api/")) {
        send(response, 404, { error: "API route not found" });
        return;
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        send(response, 405, { error: "Method not allowed" });
        return;
      }
      const path = staticPath(url.pathname);
      if (!path.startsWith(ROOT)) {
        send(response, 404, "Not found", "text/plain; charset=utf-8");
        return;
      }
      try {
        const file = await readFile(path);
        send(response, 200, request.method === "HEAD" ? "" : file, TYPES[extname(path)] || "application/octet-stream");
      } catch (error) {
        if (error && error.code === "ENOENT") {
          send(response, 404, "Not found", "text/plain; charset=utf-8");
          return;
        }
        throw error;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected server error";
      send(response, /required|valid|choose|confirm|supported|between|authorized/i.test(message) ? 400 : 500, {
        error: message,
      });
    }
  });
}

export function startServer(options = {}) {
  const port = Number(options.port || process.env.PORT || 4173);
  const server = createAppServer(options);
  server.listen(port, "127.0.0.1", () => {
    const mode = process.env.DEMO_MODE === "true" || !process.env.SUPAFONE_LABS_API_KEY
      ? "demo"
      : "live";
    console.log(`Voice Agent Olympics running at http://127.0.0.1:${port} (${mode})`);
  });
  return server;
}

const invokedPath = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invokedPath) startServer();
