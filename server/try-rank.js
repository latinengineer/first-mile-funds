// Local test (Irene): run rank.js + checks.js on saved Tavily output and print the cards.
//   node server/try-rank.js                       # Corktown bakery, fixtures/tavily-bakery-raw.json
//   node server/try-rank.js path/to/tavily.json   # any saved Tavily output, same persona
// Needs ANTHROPIC_API_KEY in .env (repo root). Not used by the server.
import { readFile } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rankResults } from "./rank.js";
import { applyChecks } from "./checks.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
try { process.loadEnvFile(join(ROOT, ".env")); } catch { /* falls through to rank.js's credentials error */ }

const BAKERY = {
  description: "Family bakery in Corktown, open 2 years, 4 employees. Want a second oven and to fix up the storefront.",
  zip: "48216",
  business_age: "1-3",
  revenue_band: "100k-500k",
  use_of_funds: "facade",
};

const file = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, "fixtures", "tavily-bakery-raw.json");
const tavily = JSON.parse(await readFile(file, "utf8"));

const started = Date.now();
const ranked = await rankResults(BAKERY, tavily);
const checked = applyChecks(ranked.results); // same call pipeline.js makes
console.error(`rank: ${ranked.results.length} cards -> checks: ${checked.results.length} cards in ${((Date.now() - started) / 1000).toFixed(1)}s`);
console.log(JSON.stringify(checked, null, 2));
