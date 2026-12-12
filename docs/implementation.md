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
| ⬜ Put both keys in `.env` locally (copy `.env.example`). ✅ Confirmed `.env` is ignored by git. | ⬜ Write `CLAUDE.md` (rules for both Claudes, see §6). |
| — | ⬜ Hit Tavily and Claude once each from a test script to prove the keys work. |

**Cross-check:**
- **Irene checks Eric:** the server starts, `.env` holds both keys, and `git ls-files | grep -i env` shows no `.env` in the repo.
- **Eric checks Irene:** the fixture has every field a card needs to render, and the CLAUDE.md rules are clear.

**Exit:** `fixtures/sample-response.json` and `CLAUDE.md` on `main`. Both people pull. No JSON Schema file — the fixture is the contract.

### Phase 1: Build each half alone (minutes 10–35)

| Eric: search + UI | Irene: ranking + trust |
|---|---|
| `server/tavily.js`: 2 template queries, `include_domains` list from PRD §8, `search_depth: "advanced"`, `max_results: 5`, dedupe URLs. | ✅ `server/prompts.js`: ranking prompt. Use only facts in the page text, return null when unsure, never say "you qualify", output JSON only. |
| `server/index.js`: serve `site/`, handle `POST /match`, call `tavily → rank → checks`, return JSON. Same origin, so no CORS. | ✅ `server/rank.js`: call Claude with the Tavily results, parse the JSON and check it has the fixture's fields, retry once on bad JSON. |
| `site/index.html` + `styles.css`: mobile-first form (description, ZIP, 3 dropdowns), two persona buttons, disclaimer. | ✅ `server/checks.js`: drop cards with no source, mark expired deadlines, sort expired last, set `found_on`, and pass through `next_round_opens`. |
| `site/app.js`: submit, show a spinner, render cards from the **fixture** (mock mode). | ⬜ Test `rank.js` + `checks.js` locally on saved Tavily output for both personas. (Bakery ✅ live; Eastern Market waits on saved Tavily output.) |

**Cross-check:**
- **Irene checks Eric:** the Tavily queries and domain list find real programs for both personas; `index.js` passes results to `rank.js` in the agreed shape; the UI shows every contract field, including expired and null states.
- **Eric checks Irene:** the prompt forbids invented facts and "you qualify"; `rank.js` output matches the fixture's shape for both personas; `checks.js` really drops source-less cards and labels expired deadlines.

**Exit:** UI renders fixture cards on localhost; ranking returns valid JSON locally.

### Phase 2: Connect (minutes 35–45)

| Eric | Irene |
|---|---|
| Wire `index.js` to call `tavily → rank → checks`; switch the front end off mock mode. | Drop `rank.js`, `prompts.js` and `checks.js` into `server/` (Eric's `index.js` imports them). |
| Cross-check: run Irene's checks against a live Tavily reply and confirm no card lacks a source. | Run both personas end to end and fix prompt problems. |

**Exit:** localhost returns real, ranked results for both personas.

### Phase 3: Verify and polish (minutes 45–55)

| Eric | Irene |
|---|---|
| Shrink the browser to phone width: layout, spinner, error message if the API fails. | Click every source link for both personas. Confirm no invented deadlines or programs. |
| Add the hero image and tagline to the page header. | Verify the domain list in PRD §8 and fix bad domains in a note to Eric (or a small PR on `tavily.js` after asking). |

**Cross-check:**
- **Irene checks Eric:** try the page on her own phone and report anything hard to read or tap.
- **Eric checks Irene:** spot-check 3 of the source links she verified and confirm the domain fixes landed.

### Phase 4: Demo prep (minutes 55–60)

| Eric | Irene |
|---|---|
| Record a backup screen capture of both personas. | Own the pitch: tagline, problem, live demo script (PRD §12, 2 minutes). |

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

### Phase 0–1, Irene

✅ **`fixtures/sample-response.json`**: the contract from §3, two cards. Every fact comes from the saved Tavily run (`fixtures/tavily-bakery-raw.json`), nothing from memory. The two cards cover different UI states: a `long_shot` with `deadline: null` / `unknown`, and a `likely` that is `expired` with `next_round_opens: null` (render as "next round not announced"). Both have `contact: null` ("see source page"). Expired is sorted last, as `checks.js` does.

✅ **`server/prompts.js`**: the ranking prompt (`RANK_SYSTEM_PROMPT`, `buildRankUserPrompt`). It uses only facts in the page text. No full date on the page → `deadline: null`, never guessed. `next_round_opens` only when the page lists a future round. It says "likely fit", never "you qualify". Every `source_url` is copied from a Tavily result. The owner's description is treated as data, not instructions. JSON only.

✅ **`server/rank.js`**: one export, `rankPrograms(tavilyResults, profile)` → `{ searched_at, results }`. It accepts a Tavily reply, an array of results, or an array of replies (one per query), and dedupes by URL. It calls `claude-sonnet-5-5` over plain `fetch` (no SDK, no new dependency) with a JSON schema on the output. It checks every card has the fixture's fields and retries once on bad JSON or missing fields; a second failure throws. Server-side refusal fallback is on. Key: `ANTHROPIC_API_KEY` from `.env`, read at call time.

✅ **`server/checks.js`**: one export, `applyChecks(ranked, { tavilyResults })`. It drops cards with no `source_url`, and cards whose URL Tavily did not return. It sets `deadline` / `next_round_opens` to null when they are not real dates, or when the page text doesn't mention that month and year. `deadline_status` comes from the date (`open` / `expired`); without a date it is `rolling` or `expired` only if the page says so, else `unknown`. `next_round_opens` passes through (future dates only). Expired cards go last; otherwise Claude's order is kept. `found_on` is set to today. At most 5 cards.

For Eric, wiring in `index.js` (Phase 2):
```js
import { rankPrograms } from "./rank.js";
import { applyChecks } from "./checks.js";
const tavily = await searchTavily(profile);            // your tavily.js
const reply = applyChecks(await rankPrograms(tavily, profile), { tavilyResults: tavily });
```

✅ **Live run, Corktown bakery** (2026-12-12): `node server/try-rank.js` ran rank + checks on `fixtures/tavily-bakery-raw.json` → 4 valid cards in 6.9 s, first try. Every `source_url` is one Tavily returned. Both deadlines come from page text (Motor City Match 2026-10-01, Legacy Business Project 2026-10-05), both marked expired and sorted last. No invented deadlines, contacts or next rounds. No "you qualify". Offline tests with a fake Claude reply also pass: retry once, fixture shape, source-less and off-list URLs dropped, past date → expired, unsupported dates → null, expired last.

⬜ **Eastern Market persona**: no saved Tavily output for it yet.

⬜ **`CLAUDE.md`** and the **key test script** (Phase 0, Irene): not started.
