import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { CATALOG_META, PROJECTS } from "./catalog.mjs";
import { matchProjects } from "./matching.mjs";

const ROOT = fileURLToPath(new URL("../public/", import.meta.url));
const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function send(response, status, body, type = "application/json; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": type.startsWith("text/html") ? "no-store" : "no-cache",
    "Content-Security-Policy": "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self' https://github.com",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
  response.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

function staticPath(pathname) {
  try {
    const requested = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
    const candidate = resolve(ROOT, requested);
    const fromRoot = relative(ROOT, candidate);
    if (fromRoot.startsWith("..") || isAbsolute(fromRoot)) return null;
    return candidate;
  } catch {
    return null;
  }
}

function projectFilters(searchParams) {
  return {
    query: searchParams.get("q"),
    category: searchParams.get("category"),
    difficulty: searchParams.get("difficulty"),
    vibe: searchParams.get("vibe"),
    skill: searchParams.get("skill"),
    maxHours: searchParams.get("maxHours"),
  };
}

export function createAppServer() {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://localhost");
      if (request.method === "GET" && url.pathname === "/healthz") {
        send(response, 200, { status: "ok", projects: PROJECTS.length });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/meta") {
        send(response, 200, { ...CATALOG_META, projectCount: PROJECTS.length });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/projects") {
        send(response, 200, { projects: matchProjects(PROJECTS, projectFilters(url.searchParams)) });
        return;
      }
      const projectMatch = url.pathname.match(/^\/api\/projects\/([a-z0-9-]+)$/);
      if (request.method === "GET" && projectMatch) {
        const project = PROJECTS.find((item) => item.slug === projectMatch[1]);
        if (!project) {
          send(response, 404, { error: "Project not found" });
          return;
        }
        send(response, 200, { project });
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
      if (!path) {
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
      send(response, 500, { error: error instanceof Error ? error.message : "Unexpected server error" });
    }
  });
}

export function startServer({ port = Number(process.env.PORT || 4173) } = {}) {
  const server = createAppServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`Supafone Hackathon Project Picker running at http://127.0.0.1:${port}`);
  });
  return server;
}

const invokedPath = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invokedPath) startServer();
