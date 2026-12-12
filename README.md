![First Mile Funds: Woodward Avenue at sunrise, lined with neighborhood shops, with the Detroit skyline ahead](assets/first-mile-funds-hero.png)

# First Mile Funds

**Woodward paved the first mile. Your block is next.**

*By **Team Book Smart**: Eric & Irene, from Book Tower, Detroit.*

First Mile Funds lets a Detroit small business owner describe their business in plain words, then uses Tavily to find public grants, loans and incentives, and whether they're open right now. Claude ranks each one by how well the business fits, explains why and flags deadlines, so owners find the money meant for them in minutes, not weeks.

Detroit has millions in public money for small businesses — Motor City Match, DEGC, the Detroit Startup Fund, MEDC, the SBA and more. Each has its own rules, rounds and deadlines, and owners don't have time to track them.

An owner describes their business in plain words: *"family bakery in Corktown looking to add a storefront."* **Tavily** searches live for grants, loans and incentives and their current rounds. **Claude** ranks each one by fit, explains why and flags the deadlines. Drafting the first application answers is next.

Minutes instead of weeks — so Detroit's money reaches the businesses it was meant for.

Built at Claude Community x Tavily Build Day, Detroit. Track: **Main Street**.

## For judges: what to look at

**What it does:** an owner describes their business in a sentence. Tavily searches official Detroit, Michigan and SBA pages live. Claude ranks up to 5 programs by fit (likely / possible / long shot), says why in plain words, and labels each deadline: a date, "rolling", "unknown — check source", or **closed**. Every card links to its source page with the date it was found.

**Run it** (Node 20.12+, no dependencies, no build step):
```bash
cp .env.example .env        # add ANTHROPIC_API_KEY and TAVILY_API_KEY
npm run check-keys          # one tiny call to each API
npm start                   # http://localhost:3000 (try the two example buttons)
npm run smoke               # both demo personas through the live pipeline
```
No keys? `http://localhost:3000/?mode=mock` shows sample cards from [`fixtures/sample-response.json`](fixtures/sample-response.json).

**How Tavily and Claude split the work** (`server/pipeline.js`):
1. [`server/tavily.js`](server/tavily.js): two template queries, `search_depth: "advanced"`, limited to a list of official domains, deduped by URL.
2. [`server/rank.js`](server/rank.js) + [`server/prompts.js`](server/prompts.js): one Claude call returns strict JSON in the [contract shape](fixtures/sample-response.json), retried once if malformed.
3. [`server/checks.js`](server/checks.js): code, not the model, enforces the trust rules below.

**Trust rules, and where they are enforced:**

| Rule | Where |
|---|---|
| Only facts from the retrieved page text; nothing from memory | Prompt rules 1–2 in `prompts.js` |
| No date on the page → `null`, shown as "unknown — check source" | Prompt rule 3; `checks.js` also blanks any date whose month and year aren't on the cited page |
| No source, no card; only URLs Tavily actually returned | `checks.js` |
| Past deadlines labeled closed and sorted last, not hidden | `checks.js` |
| "Likely fit", never "you qualify" | Prompt rule 8 |

**Checked by hand (2026-12-12):** both personas, 14 cards. All 14 source links load and name the program; all 9 deadlines match the live pages; no invented programs, dates or contacts. Details: [docs/implementation.md](docs/implementation.md) §9, Phase 3.

**Honest limits:**
- In December most Detroit rounds are between cycles, so many cards say **closed** with the date. That's the honest answer, and still useful: owners learn the program exists and when its last round ran.
- Results come from a live search, so cards change from run to run.
- A few domains in the search list need fixing (noted in §9, Phase 3); until then some programs are found through DEGC and City news posts rather than their own pages.
- Drafting application answers is the next step, not built yet.

## Demo flow
1. Owner types a plain-language description of the business.
2. Tavily searches funder sites and local news for programs and their current rounds.
3. Claude returns a ranked list: program, fit, why it fits, deadline, contact, source link.
4. Next, not built yet: Claude drafts first-pass answers for the top match's application questions.

## How Claude and Tavily work together
- **Tavily** finds what is actually open today — deadlines and rounds change constantly, which is exactly why a static list fails.
- **Claude** judges fit against the owner's own words and explains the ranking.
- Every program cites a URL Tavily returned. Nothing is listed from memory.

## Scope
No login, no database. Drafts are starting points for the owner to edit, not submissions. Deadlines and eligibility must be confirmed on the funder's own page — the app links straight to it.

## Team Book Smart
Eric & Irene, from Book Tower, Detroit. Full split and cross-checks: [docs/implementation.md](docs/implementation.md).

| Who | Owns |
|---|---|
| Eric | Tavily calls, one-page UI, local server |
| Irene | Ranking logic, prompts, source checks, pitch |

## Keys
`ANTHROPIC_API_KEY` and `TAVILY_API_KEY` go in `.env`. Never commit it.
