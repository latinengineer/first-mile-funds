// Local server (Eric): serves site/ and handles POST /match on one origin, so no CORS.
// Run from the repo root: npm start  (or: node server/index.js)
// Keys come from .env in the repo root (git-ignored). See .env.example.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "site");
const FIXTURES = join(ROOT, "fixtures");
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
    // Phase 1/2: tavily -> rank -> checks. Until then, say so plainly.
    return sendJson(res, 501, { error: "not_implemented", detail: "Phase 2 wires tavily -> rank -> checks." });
  }

  if (pathname.startsWith("/fixtures/")) return serveFile(res, FIXTURES, pathname.slice("/fixtures/".length));
  return serveFile(res, SITE, pathname === "/" ? "index.html" : pathname.slice(1));
});

server.listen(PORT, () => console.log(`First Mile Funds on http://localhost:${PORT}`));
