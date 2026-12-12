// Claude ranking (Irene). One export: rankResults(profile, sources, options) — the interface
// Eric's server/pipeline.js calls (implementation.md §9).
// Calls the Claude Messages API over plain fetch (no SDK, so package.json keeps zero dependencies),
// parses the JSON, checks every card has the fields in fixtures/sample-response.json,
// and retries once when the reply is not valid JSON or is missing fields.
//
// Returns { searched_at, results } in the contract shape. Before returning it runs checks.js with
// the Tavily pages, so off-list URLs and dates the page doesn't mention are already removed even
// though pipeline.js calls applyChecks without the pages. Running applyChecks again is harmless.
//
// Auth: ANTHROPIC_API_KEY (x-api-key) or ANTHROPIC_AUTH_TOKEN (Bearer), from .env.
import { RANK_SYSTEM_PROMPT, buildRankUserPrompt } from "./prompts.js";
import { applyChecks } from "./checks.js";

const API_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = "claude-sonnet-5-5"; // PRD §9: latest Sonnet, for speed. ANTHROPIC_MODEL in .env overrides.
const MAX_PAGE_CHARS = 8000; // per result, keeps the prompt (and the wait) small

const FITS = ["likely", "possible", "long_shot"];
const STATUSES = ["open", "rolling", "unknown", "expired"];
const CARD_KEYS = ["program", "provider", "fit", "why", "deadline", "deadline_status", "next_round_opens", "source_url", "contact"];

const nullableString = { anyOf: [{ type: "string" }, { type: "null" }] };
const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["results"],
  properties: {
    results: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: CARD_KEYS,
        properties: {
          program: { type: "string" },
          provider: { type: "string" },
          fit: { type: "string", enum: FITS },
          why: { type: "array", items: { type: "string" } },
          deadline: nullableString,
          deadline_status: { type: "string", enum: STATUSES },
          next_round_opens: nullableString,
          source_url: nullableString, // null allowed so checks.js drops it instead of Claude inventing one
          contact: nullableString,
        },
      },
    },
  },
};

function localToday() {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

// Accepts Eric's Tavily output in any of these shapes: a Tavily reply ({ results }),
// an array of results, or an array of replies (one per query). Dedupes by URL.
function normalizeResults(tavily) {
  const list = Array.isArray(tavily) ? tavily : [tavily];
  const flat = list.flatMap((x) => (x && Array.isArray(x.results) ? x.results : [x]));
  const seen = new Set();
  const out = [];
  for (const r of flat) {
    if (!r || typeof r.url !== "string" || !r.url || seen.has(r.url)) continue;
    seen.add(r.url);
    const text = r.raw_content || r.content || "";
    out.push({ url: r.url, title: r.title || "", content: text.slice(0, MAX_PAGE_CHARS), published_date: r.published_date || null });
  }
  return out;
}

function extractJson(text) {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1)); // throws if still bad
    throw new SyntaxError("no JSON object in reply");
  }
}

// Returns a list of problems; empty means the reply has every field the fixture has.
function validate(obj) {
  if (!obj || typeof obj !== "object" || !Array.isArray(obj.results)) return ["top level must be {\"results\": [...]}"];
  const problems = [];
  const isStrOrNull = (v) => v === null || typeof v === "string";
  obj.results.forEach((c, i) => {
    if (!c || typeof c !== "object") return problems.push(`results[${i}] is not an object`);
    for (const k of CARD_KEYS) if (!(k in c)) problems.push(`results[${i}] missing "${k}"`);
    if (typeof c.program !== "string" || !c.program.trim()) problems.push(`results[${i}].program must be a non-empty string`);
    if (typeof c.provider !== "string") problems.push(`results[${i}].provider must be a string`);
    if (!FITS.includes(c.fit)) problems.push(`results[${i}].fit must be one of ${FITS.join(", ")}`);
    if (!Array.isArray(c.why) || !c.why.every((w) => typeof w === "string")) problems.push(`results[${i}].why must be an array of strings`);
    if (!STATUSES.includes(c.deadline_status)) problems.push(`results[${i}].deadline_status must be one of ${STATUSES.join(", ")}`);
    for (const k of ["deadline", "next_round_opens", "source_url", "contact"]) {
      if (k in c && !isStrOrNull(c[k])) problems.push(`results[${i}].${k} must be a string or null`);
    }
  });
  return problems;
}

async function callClaude(fetchImpl, userText) {
  const headers = { "content-type": "application/json", "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" };
  if (process.env.ANTHROPIC_API_KEY) headers["x-api-key"] = process.env.ANTHROPIC_API_KEY;
  else if (process.env.ANTHROPIC_AUTH_TOKEN) headers.authorization = `Bearer ${process.env.ANTHROPIC_AUTH_TOKEN}`;
  else throw new Error("No Claude credentials: set ANTHROPIC_API_KEY in .env");

  const res = await fetchImpl(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL, // read at call time, after index.js loads .env
      max_tokens: 16000,
      system: RANK_SYSTEM_PROMPT,
      messages: [{ role: "user", content: userText }],
      output_config: { effort: "medium", format: { type: "json_schema", schema: RESPONSE_SCHEMA } },
      fallbacks: "default", // if a safety classifier declines, the API retries on a fallback model
    }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = body?.error?.message || res.statusText;
    throw new Error(`Claude API ${res.status}: ${msg}`);
  }
  if (body.stop_reason === "refusal") throw new Error("Claude declined to rank these results (refusal)");
  const text = (body.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  return { text, stopReason: body.stop_reason };
}

/**
 * Rank Tavily results for one business with Claude.
 * @param profile { description, zip, business_age, revenue_band, use_of_funds }
 * @param sources Tavily results [{url, title, content, ...}], a Tavily reply, or an array of replies
 * @param options { today?: "YYYY-MM-DD", fetch?: custom fetch for tests }
 * @returns {Promise<{searched_at: string, results: object[]}>}
 */
export async function rankResults(profile, sources, options = {}) {
  const today = options.today || localToday();
  const fetchImpl = options.fetch || fetch;
  const results = normalizeResults(sources);
  if (results.length === 0) return { searched_at: today, results: [] };

  const basePrompt = buildRankUserPrompt(profile, results, today);
  let lastProblem = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const prompt =
      attempt === 1
        ? basePrompt
        : `${basePrompt}\n\nYour previous reply could not be used (${lastProblem}). Reply again with only the JSON object, every card having every key.`;
    const { text, stopReason } = await callClaude(fetchImpl, prompt);

    let parsed;
    try {
      parsed = extractJson(text);
    } catch (e) {
      lastProblem = stopReason === "max_tokens" ? "reply was cut off" : `invalid JSON: ${e.message}`;
      continue;
    }
    const problems = validate(parsed);
    if (problems.length) {
      lastProblem = problems.slice(0, 5).join("; ");
      continue;
    }
    const ranked = {
      searched_at: today,
      results: parsed.results.map((c) => ({
        program: c.program,
        provider: c.provider,
        fit: c.fit,
        why: c.why,
        deadline: c.deadline,
        deadline_status: c.deadline_status,
        next_round_opens: c.next_round_opens,
        source_url: c.source_url,
        found_on: today, // checks.js stamps this again; set here so the shape matches the fixture
        contact: c.contact,
      })),
    };
    return applyChecks(ranked, { tavilyResults: sources, today });
  }
  throw new Error(`Claude returned unusable JSON twice: ${lastProblem}`);
}
