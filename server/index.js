// Local server (Eric): serves site/ and handles POST /match on one origin, so no CORS.
// Run from the repo root: npm start  (or: node server/index.js)
// Keys come from .env in the repo root (git-ignored). See .env.example.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runMatch, RankNotReady } from "./pipeline.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "site");
const FIXTURES = join(ROOT, "fixtures");
const ASSETS = join(ROOT, "assets");
const PORT = Number(process.env.PORT) || 3000;

try { process.loadEnvFile(join(ROOT, ".env")); } catch { /* no .env yet: /health will say so */ }

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml",
};

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": TYPES[".json"] });
  res.end(JSON.stringify(body));
}

async function serveFile(res, base, relPath) {
  const path = normalize(join(base, relPath));
  if (!path.startsWith(base)) return sendJson(res, 403, { error: "forbidden" });
  try {
    const data = await readFile(path);
    res.writeHead(200, { "Content-Type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: "not_found" });
  }
}

const ENUMS = {
  business_age: ["idea", "<1", "1-3", "3+"],
  revenue_band: ["pre-revenue", "<100k", "100k-500k", "500k+"],
  use_of_funds: ["build-out", "equipment", "facade", "working-capital", "other"],
};

async function readBody(req, limit = 10_000) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > limit) throw new Error("body_too_large");
  }
  return body;
}

function validateProfile(p) {
  if (!p || typeof p !== "object") return "body must be a JSON object";
  if (typeof p.description !== "string" || !p.description.trim()) return "description is required";
  if (p.description.length > 1000) return "description is too long";
  if (!/^\d{5}$/.test(p.zip || "")) return "zip must be 5 digits";
  for (const [field, allowed] of Object.entries(ENUMS)) {
    if (!allowed.includes(p[field])) return `${field} must be one of ${allowed.join(", ")}`;
  }
  return null;
}

async function handleMatch(req, res) {
  let profile;
  try { profile = JSON.parse(await readBody(req)); } catch {
    return sendJson(res, 400, { error: "bad_request", detail: "body must be JSON" });
  }
  const invalid = validateProfile(profile);
  if (invalid) return sendJson(res, 400, { error: "bad_request", detail: invalid });

  try {
    return sendJson(res, 200, await runMatch(profile));
  } catch (e) {
    if (e instanceof RankNotReady) {
      return sendJson(res, 503, {
        error: "rank_not_ready",
        detail: "Ranking isn't connected yet; showing the official pages Tavily found, unranked.",
        searched_at: new Date().toISOString().slice(0, 10),
        sources: e.sources.slice(0, 8).map(({ url, title, content }) => ({ url, title, snippet: (content || "").slice(0, 240) })),
      });
    }
    console.error("[match]", e);
    return sendJson(res, 502, { error: "upstream_failed", detail: String(e.message || e) });
  }
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  if (pathname === "/health") {
    return sendJson(res, 200, {
      ok: true,
      tavily_key: Boolean(process.env.TAVILY_API_KEY),
      anthropic_key: Boolean(process.env.ANTHROPIC_API_KEY),
    });
  }

  if (pathname === "/match") {
    if (req.method !== "POST") return sendJson(res, 405, { error: "use_post" });
    return handleMatch(req, res);
  }

  if (pathname.startsWith("/assets/")) return serveFile(res, ASSETS, pathname.slice("/assets/".length));
  if (pathname.startsWith("/fixtures/")) return serveFile(res, FIXTURES, pathname.slice("/fixtures/".length));
  return serveFile(res, SITE, pathname === "/" ? "index.html" : pathname.slice(1));
});

server.listen(PORT, () => console.log(`First Mile Funds on http://localhost:${PORT}`));
