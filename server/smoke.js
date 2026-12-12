// Smoke test (Eric): run both demo personas through the real pipeline.
// Usage: npm run smoke   (needs TAVILY_API_KEY, and ANTHROPIC_API_KEY once rank.js lands)
// Phase 2 cross-check: confirms no card is missing a source.
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runMatch, RankNotReady } from "./pipeline.js";

try { process.loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), "..", ".env")); } catch {}

const PERSONAS = {
  bakery: { description: "Family bakery in Corktown, open 2 years with 4 employees. We want a second oven and to fix up the storefront.", zip: "48216", business_age: "1-3", revenue_band: "100k-500k", use_of_funds: "facade" },
  hotsauce: { description: "Pre-revenue hot-sauce brand selling at Eastern Market. Need a commercial kitchen slot and packaging.", zip: "48207", business_age: "idea", revenue_band: "pre-revenue", use_of_funds: "equipment" },
};

let failed = false;
for (const [name, profile] of Object.entries(PERSONAS)) {
  console.log(`\n== ${name} ==`);
  try {
    const { results } = await runMatch(profile);
    const noSource = results.filter((r) => !/^https?:\/\//.test(r.source_url || ""));
    for (const r of results) console.log(`- [${r.fit}] ${r.program} (${r.deadline_status}${r.next_round_opens ? `, next ${r.next_round_opens}` : ""}) ${r.source_url}`);
    console.log(`${results.length} cards, ${noSource.length} without a source`);
    if (noSource.length || results.length < 3) failed = true;
  } catch (e) {
    if (e instanceof RankNotReady) {
      console.log(`rank.js not on main yet. Tavily returned ${e.sources.length} sources:`);
      for (const s of e.sources) console.log(`- ${s.url}`);
    } else { console.error(`FAILED: ${e.message}`); failed = true; }
  }
}
process.exit(failed ? 1 : 0);
