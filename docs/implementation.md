# First Mile Funds: Implementation Plan

How we build the 60-minute MVP from [PRD.md](PRD.md) as a **public site on GitHub**, in phases, with the work split evenly between **Eric** and **Irene**. Each of them works on their own computer with their own Claude, both pushing to `latinengineer/first-mile-funds`.

Items marked **[ASSUMPTION]** need a quick yes/no from the team before Phase 0 ends.

---

## 1. Architecture — local only

**Nothing in the submission requires a deployed site.** The form asks for a public repo, a video of 2 minutes or less, and a short write-up. So we do not host anything today.

```
 Browser on one laptop (localhost)
   │
   ▼
 One small local server  ── reads ANTHROPIC_API_KEY + TAVILY_API_KEY from .env
   ├─▶ Tavily Search (2 queries, include_domains)
   ├─▶ Claude (rank + explain → strict JSON)
   └─▶ source checks (freshness, deadlines, no-source-no-card)
   ▼
 JSON → rendered as result cards
```

Plain HTML/JS front end served by the same process. No build step, no framework.

**Cut from this build, and why:** GitHub Pages, Cloudflare Workers, `wrangler`, GitHub Actions and CORS between two origins. That is three deployment systems set up from scratch inside an hour, and CORS debugging is the classic way to lose the afternoon. Hosting is the first thing to add after today.

**Fallback:** if the APIs misbehave, the front end renders `fixtures/sample-response.json` so the UI still demos.

## 2. Repo layout and file ownership

Each file has one owner, so the two Claudes rarely edit the same file. That keeps merge conflicts close to zero.

```
first-mile-funds/
├── README.md                     shared (edit lightly)
├── CLAUDE.md                     shared: rules both Claudes follow
├── docs/                         shared
│   ├── PRD.md
│   └── implementation.md
├── fixtures/
│   └── sample-response.json      Irene — shape of the API reply, and the demo fallback
├── site/                         Eric — the front end
│   ├── index.html
│   ├── app.js
│   └── styles.css
└── server/
    ├── index.js                  Eric — local server, routing, serves site/
    ├── tavily.js                 Eric — search queries + domain list
    ├── rank.js                   Irene — Claude call + JSON parsing
    ├── prompts.js                Irene — ranking prompt
    └── checks.js                 Irene — freshness, deadlines, no-source rule
```

This follows the split already in the README: Irene owns ranking logic, prompts, source checks and the pitch. Eric owns the Tavily calls and the one-page UI, plus hosting.

## 3. The contract (agree on it first)

Both halves meet at one JSON shape. Write it together in Phase 0, commit it, and don't change it without telling the other person.

**Request** `POST /match`
```json
{
  "description": "Family bakery in Corktown, open 2 years, want to fix up the storefront.",
  "zip": "48216",
  "business_age": "1-3",
  "revenue_band": "100k-500k",
  "use_of_funds": "facade"
}
```

**Response**
```json
{
  "searched_at": "2026-12-12",
  "results": [
    {
      "program": "Motor City Match",
      "provider": "DEGC",
      "fit": "likely",
      "why": ["Detroit business with a physical storefront", "Façade work is an eligible use"],
      "deadline": "2027-01-15",
      "deadline_status": "open",
      "next_round_opens": null,
      "source_url": "https://...",
      "found_on": "2026-12-12",
      "contact": "info@... / (313) ..."
    }
  ]
}
```
- `fit`: `likely` | `possible` | `long_shot`
- `deadline_status`: `open` | `rolling` | `unknown` | `expired`
- `next_round_opens`: date the next round opens, when the page lists a schedule. `null` otherwise. Never estimated. Shown as "Closed — next round opens {date}" (PRD §7).
- At most 5 results. `deadline` and `contact` may be `null`. `source_url` is never null.

[ASSUMPTION] The example values above are placeholders, not verified program facts.

## 4. Phases

Times assume the 60-minute build from the PRD. The **Eric** and **Irene** columns run in parallel.

**Cross-checks:** every phase ends with a review swap. **Irene checks Eric's work and Eric checks Irene's work.** A PR merges only after the other person (or their Claude, with the person's OK) has reviewed it. Each check below takes about 2 minutes.

### Phase 0: Set up together (minutes 0–10)

| Eric | Irene |
|---|---|
| ✅ Scaffold `server/` and `site/`, confirm the server starts and serves a blank page. (See §9.) | ✅ Write `fixtures/sample-response.json` from §3 — that file *is* the contract. |
| ⬜ Put both keys in `.env` locally (copy `.env.example`). ✅ Confirmed `.env` is ignored by git. | ✅ Write `CLAUDE.md` (rules for both Claudes, see §6). |
| — | ✅ Hit Tavily and Claude once each from a test script to prove the keys work (`npm run check-keys`; live run needs keys in `.env`). |

**Cross-check:**
- **Irene checks Eric:** the server starts, `.env` holds both keys, and `git ls-files | grep -i env` shows no `.env` in the repo.
- **Eric checks Irene:** the fixture has every field a card needs to render, and the CLAUDE.md rules are clear.

**Exit:** `fixtures/sample-response.json` and `CLAUDE.md` on `main`. Both people pull. No JSON Schema file — the fixture is the contract.

### Phase 1: Build each half alone (minutes 10–35)

| Eric: search + UI | Irene: ranking + trust |
|---|---|
| ✅ `server/tavily.js`: 2 template queries, `include_domains` list from PRD §8, `search_depth: "advanced"`, `max_results: 5`, dedupe URLs. | ✅ `server/prompts.js`: ranking prompt. Use only facts in the page text, return null when unsure, never say "you qualify", output JSON only. |
| ✅ `server/index.js`: serve `site/`, handle `POST /match`, call `tavily → rank → checks`, return JSON. Same origin, so no CORS. | ✅ `server/rank.js`: call Claude with the Tavily results, parse the JSON and check it has the fixture's fields, retry once on bad JSON. |
| ✅ `site/index.html` + `styles.css`: mobile-first form (description, ZIP, 3 dropdowns), two persona buttons, disclaimer. | ✅ `server/checks.js`: drop cards with no source, mark expired deadlines, sort expired last, set `found_on`, and pass through `next_round_opens`. |
| ✅ `site/app.js`: submit, show a spinner, render cards from the **fixture** (mock mode). | ✅ Test `rank.js` + `checks.js` locally on saved Tavily output for both personas. (`fixtures/tavily-bakery-raw.json`, `fixtures/tavily-hotsauce-raw.json`) |

**Cross-check:**
- **Irene checks Eric:** the Tavily queries and domain list find real programs for both personas; `index.js` passes results to `rank.js` in the agreed shape; the UI shows every contract field, including expired and null states.
- **Eric checks Irene:** the prompt forbids invented facts and "you qualify"; `rank.js` output matches the fixture's shape for both personas; `checks.js` really drops source-less cards and labels expired deadlines.

**Exit:** UI renders fixture cards on localhost; ranking returns valid JSON locally.

### Phase 2: Connect (minutes 35–45)

| Eric | Irene |
|---|---|
| ✅ Wire `index.js` to call `tavily → rank → checks`; switch the front end off mock mode. (See §9.) | ✅ Drop `rank.js`, `prompts.js` and `checks.js` into `server/` (Eric's `index.js` imports them). |
| ⬜ Cross-check: run Irene's checks against a live Tavily reply and confirm no card lacks a source. Ready: `npm run smoke` does this once `checks.js` lands. | ✅ Run both personas end to end and fix prompt problems. (See §9 Phase 2, Irene.) |

**Exit:** localhost returns real, ranked results for both personas.

### Phase 3: Verify and polish (minutes 45–55)

| Eric | Irene |
|---|---|
| ✅ Shrink the browser to phone width: layout, spinner, error message if the API fails. | ✅ Click every source link for both personas. Confirm no invented deadlines or programs. (14 cards, see §9 Phase 3, Irene) |
| ✅ Add the hero image and tagline to the page header. | ✅ Verify the domain list in PRD §8 and fix bad domains in a note to Eric (or a small PR on `tavily.js` after asking). (Note below in §9: 5 bad domains, 3 fixes, 3 additions) |

**Cross-check:**
- **Irene checks Eric:** try the page on her own phone and report anything hard to read or tap.
- **Eric checks Irene:** spot-check 3 of the source links she verified and confirm the domain fixes landed.

### Phase 4: Demo prep (minutes 55–60)

| Eric | Irene |
|---|---|
| Record a backup screen capture of both personas. | ✅ Own the pitch: tagline, problem, live demo script (PRD §12, 2 minutes). ([docs/pitch.md](pitch.md)) |

**Cross-check:**
- **Irene checks Eric:** watch the backup recording; it shows both personas and a deadline flag.
- **Eric checks Irene:** do a timed run-through of the pitch with the live site; it fits in 3 minutes.

### Stretch (only if Phases 0–4 are done)

Split so each person still owns their own files:

| Eric | Irene |
|---|---|
| S5 QR code on the page and a printable flyer. | S1 "Help me start this application": a `POST /draft` route, prompt in `prompts.js`. |
| S4 Neighborhood boost: ZIP → neighborhood added to queries in `tavily.js`. | S2 Spanish/Arabic toggle: translate fields in `rank.js`. |
| UI for the draft and language toggle in `site/`. | S3 Optional ownership question in the prompt and the fixture (agree the new field together). |

Same rule for stretch work: Irene reviews Eric's stretch PRs, and Eric reviews Irene's.

## 5. Equal split at a glance

| Area | Eric | Irene |
|---|---|---|
| Setup | Pages, Worker, secrets | Contract, fixtures, CLAUDE.md |
| Core build | Tavily search, API glue, whole front end | Claude ranking, prompts, source checks |
| Ship | Worker deploy, Pages workflow, phone testing | Live persona testing, link and fact checks |
| Demo | Backup recording | Pitch and live demo |
| Reviews | Checks all of Irene's PRs | Checks all of Eric's PRs |
| Stretch | QR, neighborhood boost, stretch UI | Draft answers, translation, ownership question |

## 6. Working in parallel with two Claudes

Two people, under an hour: **both push straight to `main`.** Branches, pull requests and squash-merges are overhead with no payoff at this length. The file ownership in §2 is what keeps you out of each other's way.

**Rules for both Claudes (put these in `CLAUDE.md`):**
1. Only edit files you own (§2). To change someone else's file, say so in chat first.
2. `git pull origin main` before you push. Always.
3. Push small and often — at least once per phase.
4. Never commit `.env` or keys. `.env` is already in `.gitignore`.
5. Every program shown must cite a URL Tavily returned. No programs from memory.

**If a push is rejected:** pull, fix the conflict, push again. Never force-push.

**Sync points.** A spoken check-in at the end of each phase: what landed, what is blocked.

Use a pull request only for a change to the plan itself that the other person should approve before it lands.

## 7. Checklist before the demo

- [ ] Public URL loads on a phone.
- [ ] Both personas return 3 or more real programs with working source links.
- [ ] No invented deadlines; expired ones are labeled.
- [ ] Every card has "found on" and a working source link.
- [ ] Disclaimer visible.
- [ ] No keys in the repo (`git ls-files | grep -i env` shows no `.env` file).
- [ ] Backup recording saved.
- [ ] Every merged PR was reviewed by the other person.

## 8. Open questions

1. Plain HTML/JS and a small Node server (assumed here, fastest), or something one of you knows better?
2. Who screen-records the demo, and on whose laptop does the final run happen?

## 9. Implementation status

Legend: ✅ done · ⬜ not done yet. Updated as each step lands.

### Phase 0, Eric

✅ **Scaffold `server/` and `site/`**, server starts and serves a page (tested on localhost: `/`, `/styles.css`, `/health`, `/fixtures/...` return 200; path traversal returns 404).

| File | What it does now |
|---|---|
| `package.json` | `"type": "module"` so all `server/*.js` files use `import`/`export`; `npm start` runs the server. No dependencies. Needs Node 20.12+ (for `process.loadEnvFile`). |
| `server/index.js` | Plain Node `http` server on port 3000 (`PORT` to change). Loads `.env` from the repo root. Serves `site/` at `/` and `fixtures/` at `/fixtures/`. `GET /health` reports whether `TAVILY_API_KEY` and `ANTHROPIC_API_KEY` are set (true/false, never the values). `POST /match` returns 501 until Phase 2 wires `tavily → rank → checks`. |
| `site/index.html` | Placeholder page with title and tagline; loads `styles.css` and `app.js`. Form and cards come in Phase 1. |
| `site/styles.css` | Minimal mobile-width base style. |
| `site/app.js` | Stub with `MOCK_MODE = true`; Phase 1 renders `/fixtures/sample-response.json`. |
| `.env.example` | Names the two keys. Copy to `.env`. |

For Irene: `rank.js`, `prompts.js` and `checks.js` go in `server/` as ES modules (`export`), and `index.js` will `import` them in Phase 2.

✅ `.env` is git-ignored (`git check-ignore .env` matches `.gitignore`).

⬜ **Keys in `.env`** (Eric, on his laptop): `cp .env.example .env`, fill both keys, run `npm start`, open `http://localhost:3000/health` and confirm both show `true`.

### Phase 1, Eric

✅ **`server/tavily.js`**: `buildQueries(profile)` fills the two PRD §9 templates (use of funds and business age mapped to search words, current year). `searchPrograms(profile)` runs both queries in parallel against `https://api.tavily.com/search` with `search_depth: "advanced"`, `max_results: 5` and `include_domains` = all 19 domains from PRD §8 (`INCLUDE_DOMAINS`, exported so Irene can fix bad ones in Phase 3). Dedupes by URL (ignores `www.`, trailing slash, `#hash`), keeps the higher score, adds the `query` each result came from, sorts best score first. Tested against `fixtures/tavily-bakery-raw.json` with a stubbed fetch.

✅ **`server/index.js` → `POST /match`**: validates the request (description required, 5-digit ZIP, dropdown values from §3, 10 KB body cap) and returns 400 with a plain reason. Calls `tavily → rank → checks` and returns `{searched_at, results}` (max 5). Errors from Tavily or Claude return 502 with the reason. Irene's modules load lazily so the server runs before they land; until `rank.js` exists, `/match` returns 503 `rank_not_ready` plus the raw Tavily sources.

**Interface Eric's `index.js` expects from Irene (please confirm or tell Eric):**
- `server/rank.js`: `export async function rankResults(profile, sources)` → array of result objects in the §3 shape. `sources` are Tavily results `{url, title, content, score, published_date?, query}`.
- `server/checks.js`: `export function applyChecks(results, { today })` → filtered, sorted array. `today` is `YYYY-MM-DD`.

✅ **`site/index.html` + `styles.css`**: mobile-first form (description, ZIP, business age, revenue band, use of funds), two persona buttons (Corktown bakery, Eastern Market food startup) that fill the form, disclaimer footer. 44px tap targets; two-column fields from 560px up. Checked at 390px phone width.

✅ **`site/app.js`**: validates, shows the "Searching Detroit and Michigan programs…" spinner, renders up to 5 cards: fit badge, program, provider, 1–2 "why" lines, deadline (open date / rolling / unknown — check source / **Closed {date} — next round opens {date}** or "next round not announced"), contact or "see source page", source link with "found on {date}". Cards with no valid http(s) source are not shown. All text is HTML-escaped. **Mock mode is the default**: it renders `/fixtures/sample-response.json`, or three placeholder cards (open, expired with next round, unknown) until Irene's fixture is on `main`. Phase 2 flipped this: live is now the default (see below).

⬜ **Cross-check by Irene** on the Phase 1 PR.

### Phase 2, Eric

✅ **Pipeline wired** in a new `server/pipeline.js`: `runMatch(profile)` runs `searchPrograms → rankResults → applyChecks` and returns `{searched_at, results}` (max 5). Logs timing per step (`[match] tavily …ms, rank …ms, N cards`). Accepts either an array or `{results}` from Irene's functions. If `checks.js` isn't there yet, it still drops any card without an http(s) `source_url` (no source, no card). `server/index.js` now just validates and calls `runMatch`.

✅ **Front end switched off mock mode.** `site/app.js` calls `POST /match` by default.
- `?mode=mock` in the URL forces the sample cards (demo fallback).
- If the live search fails (Tavily or Claude down, bad key), the page shows the sample cards with a notice saying the live search didn't work.
- While `rank.js` isn't on `main`, the server returns 503 `rank_not_ready` with up to 8 unranked official pages from Tavily (title, link, snippet, found on), and the page shows those under a notice instead of failing.

✅ **`npm run smoke`** (`server/smoke.js`): runs both personas through the real pipeline, prints each card (fit, program, deadline status, next round, source), and exits non-zero if any card has no source or a persona gets fewer than 3 cards. Before `rank.js` lands it lists the Tavily sources instead. This is the Phase 2 cross-check tool.

Tested with Tavily stubbed from `fixtures/tavily-bakery-raw.json` and a throwaway `rank.js` stand-in (not committed): unranked-sources view, Tavily-failure fallback, and ranked cards with a source-less card correctly dropped. No live Tavily or Claude call yet (no keys in Claude's environment).

**Waiting on Irene:** `server/rank.js` (`rankResults`) and `server/checks.js` (`applyChecks`) on `main`, plus `fixtures/sample-response.json` for the mock view. Nothing in Eric's code needs to change when they land.

⬜ **Live run by Eric**: with both keys in `.env`, `npm run smoke`, then `npm start` and try both personas at `http://localhost:3000`.

### Phase 3, Eric

✅ **Hero image and tagline in the header.** `site/index.html` shows `assets/first-mile-funds-hero.png` (the README image) full-bleed on phones and with rounded corners from 704px up, with alt text. The tagline "Woodward paved the first mile. Your block is next." sits under it as real text, since the image's own lettering is too small to read on a phone. The page `<h1>` stays for screen readers. `server/index.js` now serves `/assets/`.

✅ **Phone-width pass** (Chromium at 390×844, no sideways scroll):
- Layout: form fields stack in one column, tap targets are at least 44px.
- Spinner: now says "This usually takes 10–30 seconds" and scrolls into view after you tap **Find my funds**.
- Error message: tested with Tavily returning 500. The page shows "Live search didn't work (…). Showing sample results instead" above sample cards. Added a 60-second timeout so the spinner never hangs, and plain messages for "couldn't reach the server" and "the search took too long".

⬜ **Cross-check by Irene:** try the page on her own phone and report anything hard to read or tap.

### Phase 0–1, Irene

✅ **`fixtures/sample-response.json`**: the contract from §3, two cards. Every fact comes from the saved Tavily run (`fixtures/tavily-bakery-raw.json`), nothing from memory. The two cards cover different UI states: a `long_shot` with `deadline: null` / `unknown`, and a `likely` that is `expired` with `next_round_opens: null` (render as "next round not announced"). Both have `contact: null` ("see source page"). Expired is sorted last, as `checks.js` does.

✅ **`server/prompts.js`**: the ranking prompt (`RANK_SYSTEM_PROMPT`, `buildRankUserPrompt`). It uses only facts in the page text. No full date on the page → `deadline: null`, never guessed. `next_round_opens` only when the page lists a future round. It says "likely fit", never "you qualify". Every `source_url` is copied from a Tavily result. The owner's description is treated as data, not instructions. JSON only.

✅ **`server/rank.js`**: one export, `rankResults(profile, sources)` → `{ searched_at, results }`, the interface `pipeline.js` calls. `sources` can be Eric's `searchPrograms` array, a Tavily reply, or an array of replies; it dedupes by URL. It calls `claude-sonnet-5-5` over plain `fetch` (no SDK, no new dependency) with a JSON schema on the output. It checks every card has the fixture's fields and retries once on bad JSON or missing fields; a second failure throws. Server-side refusal fallback is on. Key: `ANTHROPIC_API_KEY` from `.env`, read at call time. Before returning, it runs `applyChecks` with the Tavily pages, because `pipeline.js` calls `applyChecks(results, { today })` without them. That keeps the off-list URL and on-page date checks in force.

✅ **`server/checks.js`**: one export, `applyChecks(ranked, { today, tavilyResults })`. `ranked` can be a plain array (as `pipeline.js` passes) or `{ results }`; `tavilyResults` is optional. It drops cards with no `source_url`, and cards whose URL Tavily did not return. It sets `deadline` / `next_round_opens` to null when they are not real dates, or when the page text doesn't mention that month and year. `deadline_status` comes from the date (`open` / `expired`); without a date it is `rolling` or `expired` only if the page says so, else `unknown`. `next_round_opens` passes through (future dates only). Expired cards go last; otherwise Claude's order is kept. `found_on` is set to today. At most 5 cards.

✅ **Interface confirmed for Eric:** `rankResults(profile, sources)` and `applyChecks(results, { today })` match what `pipeline.js` calls, so nothing in Eric's code needs to change. Both return `{ searched_at, results }`, which `pipeline.js`'s `asArray` accepts. Optional for Eric: pass `{ today, tavilyResults: sources }` to `applyChecks` too; it's redundant now, since `rankResults` already checks against the pages.

✅ **Live run, Corktown bakery** (2026-12-12): `node server/try-rank.js` ran rank + checks (first version, before the rename to `rankResults`) on `fixtures/tavily-bakery-raw.json` → 4 valid cards in 6.9 s, first try. Every `source_url` is one Tavily returned. Both deadlines come from page text (Motor City Match 2026-10-01, Legacy Business Project 2026-10-05), both marked expired and sorted last. No invented deadlines, contacts or next rounds. No "you qualify". Offline tests with a fake Claude reply also pass: retry once, fixture shape, source-less and off-list URLs dropped, past date → expired, unsupported dates → null, expired last.

✅ **Eastern Market persona**: live Tavily output saved as `fixtures/tavily-hotsauce-raw.json` (2026-12-12, via `searchPrograms`). Run offline with `node server/try-rank.js fixtures/tavily-hotsauce-raw.json` (that script's profile is the bakery, so use `npm run smoke` for the real hot-sauce profile).

✅ **`CLAUDE.md`** (written by Eric's Claude at Eric's request, for Irene's Phase 0): the §6 rules plus file ownership by name, "never say you qualify", the fixture as the contract, and the ✅ update rule for this file.

✅ **`server/check-keys.js`** (`npm run check-keys`, written by Eric's Claude at Eric's request): one tiny Tavily search and one tiny Claude message, using the same endpoint, headers and model as `tavily.js` and `rank.js`. Prints ✅/❌ per service, never the keys, exits 1 if either fails. Tested without keys: both report "not set in .env". ✅ Live run on Irene's laptop (2026-12-12): Tavily ✅, Claude `claude-sonnet-5-5` ✅.

⬜ **Cross-check by Eric (Phase 0):** fixture has every field a card needs ✅ (all §3 fields, facts match the saved Tavily run). CLAUDE.md rules clear: ✅ Irene confirmed (2026-12-12).

### Tavily tuning, Eric (after reviewing the Tavily hackathon starter)

✅ **`chunks_per_source: 5`** in `server/tavily.js` (default is 3, same credit cost). More page text per result, so `rank.js` can find deadlines and round dates that sit further down a program page.

✅ **Partial results survive.** The two queries now run with `Promise.allSettled`: if one fails, the search keeps the other's results and logs a warning; it only fails when both do. Tested with a stubbed fetch.

Not adopted: `time_range` (program pages are often months old, so it would hide real programs) and the Tavily SDK (direct REST calls need no dependency).

### Phase 2, Irene

✅ **Both personas end to end** (`npm run smoke`, live Tavily + Claude, 2026-12-12): bakery 4 cards, hot sauce 3 cards, 0 without a source, about 5–9 s each. Every date and reason checked against its source page.

✅ **Prompt fixes from that run** (`server/prompts.js`, `server/checks.js`):
- Deadlines that were on the page came back "unknown". Example: the DEGC round-up lists "Motor City Match: Sept. 1 to Oct. 1" under "between July and October 2026". The prompt now accepts the year when the page states it for that round or schedule (same list, heading, or the announcing article's dateline). It still never takes the year from today's date and never estimates.
- One card per program, even when several pages mention it. Claude picks one source per program: the official program page or guidelines if present, otherwise the page with the most about it, especially its dates. All facts on the card come from that page. This stops a card citing a news article while its deadline sits in another result, which `checks.js` would blank.
- `checks.js` now recognizes abbreviated months followed by a day ("Sept. 1", "Oct. 5") when it confirms a date is on the page. Before, "Sept." failed and a correct date would have been blanked.
- Result: Motor City Match (2026-10-01), Detroit Startup Fund Round 3 (2026-10-05) and Legacy Business Project Round 4 (2026-10-05) now show real closing dates, marked expired.

⬜ **Note for Eric (search side):** both personas now return only long shots, most of them expired. The ranking matches the pages; the pages are the problem. Live searches return mostly degc.org and detroitmi.gov news posts: no motorcitymatch.com page, nothing from easternmarket.org, techtown or kitchen incubators for the hot-sauce persona. Irene's Phase 3 domain check (PRD §8) is next and will send `tavily.js` fixes as a note.

### Phase 3, Irene

✅ **Every source link, both personas** (2026-12-12). I ran `runMatch` for both personas twice: once with the domain list now in `tavily.js`, once with the corrected list below (swapped in memory only; `tavily.js` untouched). That gave 14 cards. For each card I fetched the live source page:
- 14/14 links load (HTTP 200).
- 14/14 name the program on the page.
- 9/9 deadlines appear on the live page with the same month and day (Motor City Match Oct. 1; Startup Fund Round 3 and Legacy Round 4 Oct. 5; NextUP313 Sept. 30).
- No invented programs, deadlines, contacts or next rounds.

Two cautious misses (null where a date exists; not invented):
- DEGC "Round 4 of the Detroit Legacy Business Project" post: the live page says "Applications close Oct. 5", but that line wasn't in the text Tavily returned, so Claude correctly left it null.
- G7 Façade grants: the page is from December 2023 and says "The deadline to apply is December 31". The card shows "unknown — check source" rather than expired. Possible later fix: treat pages over a year old with no current round as expired. Not done.

✅ **Domain list check, note for Eric** (`server/tavily.js` → `INCLUDE_DOMAINS`, PRD §8). Each domain was fetched, and one Tavily search was run per domain ("Detroit small business grant or loan program apply") to see what it actually returns.

| Domain now in `tavily.js` | Finding | Suggested change |
|---|---|---|
| `detroitstartupfund.com` | Doesn't exist (no DNS). The program lives on detroitmi.gov ("gov/startup") and degc.org. | **Remove** |
| `techtownwayne.org`, `techtown-detroit.org` | Neither exists (no DNS). | **Replace with `techtowndetroit.org`** (TechTown Detroit; returns Tech Programs, Retail Boot Camp) |
| `prosperus.org` | Expired Squarespace site, not ProsperUs. | **Replace with `prosperusdetroit.org`** (ProsperUs Detroit, CDFI; returns its Funding page) |
| `invest-detroit.com` | Domain for sale. | **Replace with `investdetroit.com`** (Invest Detroit; returns its Small Business page) |
| `accessbusinesscapital.org` | Doesn't exist (no DNS). The `.com` is an empty page with nothing tying it to Detroit. | **Remove** |
| `motorcitymatch.com` | Live (bare `https://` times out, `www.` works; Tavily indexes it fine). | Keep |
| `downtowndetroit.org` | Live (blocks plain fetches with a bot check; Tavily returns its pages). | Keep |
| `degc.org`, `detroitmi.gov`, `sba.gov`, `buildinstitute.org`, `easternmarket.org`, `detroitmeansbusiness.org`, `neweconomyinitiative.org` | Live, right organization, return relevant pages. | Keep |
| `michiganbusiness.org`, `michigan.gov` | Live, but this search returned mostly COVID-era and old press pages. | Keep (statewide programs), watch for noise |
| `kresge.org`, `knightfoundation.org` | Live, but they fund organizations, not individual businesses; results were foundation reports. | Consider removing |

Suggested additions (each verified live, each returned relevant pages from Tavily):
- `detroitdevelopmentfund.com`: Detroit Development Fund, small business loans and micro-loans.
- `miwf.org`: Michigan Women Forward, small business loans.
- `foodlabdetroit.com`: FoodLab Detroit, food-business support (for the hot-sauce persona).
- Tried and not suggested: `detroitkitchenconnect.com` (Tavily returned nothing), `dedc.online` (no site).

**Effect, same day, same queries:** with the corrected list, the hot-sauce persona went from 3 long shots (all expired) to 5 cards, including ProsperUs Detroit Lending (possible) and NextUP313 (possible). The bakery card for Motor City Match now cites motorcitymatch.com instead of a DEGC news round-up. The bakery still gets only 3 cards, all grants; its facade-focused query doesn't reach the lenders. A third query aimed at loans/microloans may help (Eric's call).

⬜ **Eric to apply the domain changes** in `tavily.js` (and PRD §8 if he wants them recorded there). Irene has not edited either file.

### Phase 4, Irene

✅ **Pitch and demo script: [docs/pitch.md](pitch.md).** Tagline, one-line problem and answer, and a timed script in the PRD §12 beats: tagline, problem, Maria (Corktown bakery), Andre (Eastern Market), close. About 254 spoken words ≈ 1:42 of speech; with taps and the second search's wait, about 1:51, under the 2-minute video cap.
- Cards vary between live runs, so the script points at things every run shows (fit badge, "why" line, a "Closed {date}" deadline, an "Unknown — check source" deadline, source link with "found on"), and gives three possible Andre cards to choose from.
- Every number and rule in the narration is on a page the app cites; the sources are listed at the end of `pitch.md`.
- Includes a before-you-record checklist and the on-stage fallback: `/?mode=mock` shows the fixture cards under a "Demo mode" banner. Checked in the browser: it shows both deadline states the script points at.

⬜ **Cross-check by Eric:** a timed run-through of the pitch with the live site (fits in 3 minutes for the live pitch; 2 minutes for the video).

