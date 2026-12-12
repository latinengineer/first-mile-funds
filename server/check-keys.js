// Key test (Phase 0, Irene's item): one tiny call each to Tavily and Claude to prove the keys in .env work.
//   npm run check-keys
// Prints OK or the error for each. Never prints the keys. Exits non-zero if either fails.
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
try { process.loadEnvFile(join(ROOT, ".env")); } catch { /* reported below as a missing key */ }

async function checkTavily() {
  const key = process.env.TAVILY_API_KEY;
  if (!key) throw new Error("TAVILY_API_KEY is not set in .env");
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ query: "Motor City Match Detroit", max_results: 1, include_domains: ["motorcitymatch.com"] }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${body?.detail?.error || body?.error || res.statusText}`);
  return `${body?.results?.length ?? 0} result(s)`;
}

// Same endpoint, headers and model as server/rank.js, so a pass here means rank.js can authenticate.
async function checkClaude() {
  const headers = { "content-type": "application/json", "anthropic-version": "2026-10-21" };
  if (process.env.ANTHROPIC_API_KEY) headers["x-api-key"] = process.env.ANTHROPIC_API_KEY;
  else if (process.env.ANTHROPIC_AUTH_TOKEN) headers.authorization = `Bearer ${process.env.ANTHROPIC_AUTH_TOKEN}`;
  else throw new Error("ANTHROPIC_API_KEY is not set in .env");
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers,
    body: JSON.stringify({ model, max_tokens: 16, messages: [{ role: "user", content: "Reply with the word OK." }] }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${body?.error?.message || res.statusText}`);
  return `${model} replied`;
}

let failed = false;
for (const [name, fn] of [["Tavily", checkTavily], ["Claude", checkClaude]]) {
  try {
    console.log(`✅ ${name}: ${await fn()}`);
  } catch (e) {
    failed = true;
    console.log(`❌ ${name}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
