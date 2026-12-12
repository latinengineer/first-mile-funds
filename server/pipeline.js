// The match pipeline (Eric): tavily -> rank -> checks. Shared by index.js and smoke.js.
import { access } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { searchPrograms } from "./tavily.js";

const HERE = dirname(fileURLToPath(import.meta.url));

// Irene's modules, loaded lazily so the server still runs before they land.
// Interface (see docs/implementation.md §9):
//   rank.js:   export async function rankResults(profile, sources) -> results[]
//   checks.js: export function applyChecks(results, { today }) -> results[]
async function loadOptional(name) {
  try { await access(join(HERE, name)); } catch { return null; }
  return import(`./${name}`);
}

export class RankNotReady extends Error {
  constructor(sources) {
    super("server/rank.js is not on main yet");
    this.sources = sources;
  }
}

// Accept either an array or { results: [...] } from Irene's functions.
const asArray = (x) => (Array.isArray(x) ? x : Array.isArray(x?.results) ? x.results : []);

export async function runMatch(profile, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const t0 = Date.now();
  const sources = await searchPrograms(profile);
  const t1 = Date.now();

  const rank = await loadOptional("rank.js");
  if (!rank?.rankResults) throw new RankNotReady(sources);
  let results = asArray(await rank.rankResults(profile, sources));
  const t2 = Date.now();

  const checks = await loadOptional("checks.js");
  if (checks?.applyChecks) results = asArray(checks.applyChecks(results, { today }));
  else results = results.filter((r) => typeof r?.source_url === "string" && /^https?:\/\//.test(r.source_url)); // no source, no card

  console.log(`[match] tavily ${t1 - t0}ms (${sources.length} sources), rank ${t2 - t1}ms, ${results.length} cards${checks ? "" : " (checks.js missing: source filter only)"}`);
  return { searched_at: today, results: results.slice(0, 5) };
}
