# First Mile Funds: Implementation Plan

How we build the 60-minute MVP from [PRD.md](PRD.md) as a **public site on GitHub**, in phases, with the work split evenly between **Eric** and **Irene**. Each of them works on their own computer with their own Claude, both pushing to `latinengineer/first-mile-funds`.

Items marked **[ASSUMPTION]** need a quick yes/no from the team before Phase 0 ends.

---

## 1. Architecture

GitHub Pages serves only static files, so it can't hold API keys. We split the app in two:

```
 Browser (phone or laptop)
   │
   ▼
 GitHub Pages  ── static site: index.html, app.js, styles.css
   │  fetch POST /match
   ▼
 Cloudflare Worker  ── holds ANTHROPIC_API_KEY + TAVILY_API_KEY as secrets
   ├─▶ Tavily Search (2 queries, include_domains)
   ├─▶ Claude (rank + explain → strict JSON)
   └─▶ source checks (freshness, deadlines, no-source-no-card)
   ▼
 JSON → rendered as result cards
```

| Piece | Where it runs | Why |
|---|---|---|
| Front end | **GitHub Pages**, deployed from `main` by a GitHub Action | Free, public URL, deploys when we merge |
| API | **Cloudflare Worker** (free tier) [ASSUMPTION] | Keeps keys secret, quick to deploy with `wrangler`, no server to manage. Vercel or Netlify Functions also work if the team prefers. |
| Secrets | `wrangler secret put` (Worker) and GitHub Actions secrets | Keys never go in the repo or the browser |

Public URL: `https://latinengineer.github.io/first-mile-funds/` (after Pages is turned on).

**Fallback:** if the Worker isn't ready, the front end runs in **mock mode** from `fixtures/sample-response.json`, so the UI can be built and demoed with no backend.

## 2. Repo layout and file ownership

Each file has one owner, so the two Claudes rarely edit the same file. That keeps merge conflicts close to zero.

```
first-mile-funds/
├── README.md                     shared (edit lightly)
├── CLAUDE.md                     shared: rules both Claudes follow (Phase 0, together)
├── docs/                         shared
│   ├── PRD.md
│   └── implementation.md
├── contract/
│   └── match.schema.json         shared: the API contract (Phase 0, together, then frozen)
├── fixtures/
│   ├── sample-request.json       Irene
│   └── sample-response.json      Irene
├── site/                         Eric — the GitHub Pages front end
│   ├── index.html
│   ├── app.js
│   ├── styles.css
│   └── config.js                 API URL + mock-mode switch
├── worker/                       the Cloudflare Worker
│   ├── wrangler.toml             Eric
│   ├── src/index.js              Eric — routing, CORS, glue
│   ├── src/tavily.js             Eric — search queries + domain list
│   ├── src/rank.js               Irene — Claude call + JSON parsing
│   ├── src/prompts.js            Irene — ranking (and later drafting) prompts
│   └── src/checks.js             Irene — freshness, deadlines, no-source rule
└── .github/workflows/
    └── pages.yml                 Eric — deploys site/ to GitHub Pages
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
      "source_url": "https://...",
      "found_on": "2026-12-12",
      "contact": "info@... / (313) ..."
    }
  ]
}
```
- `fit`: `likely` | `possible` | `long_shot`
- `deadline_status`: `open` | `rolling` | `unknown` | `expired`
- At most 5 results. `deadline` and `contact` may be `null`. `source_url` is never null.

[ASSUMPTION] The example values above are placeholders, not verified program facts.

## 4. Phases

Times assume the 60-minute build from the PRD. The **Eric** and **Irene** columns run in parallel.

### Phase 0: Set up together (minutes 0–10)

| Eric | Irene |
|---|---|
| Turn on GitHub Pages (Settings → Pages → Source: GitHub Actions). | Write `contract/match.schema.json` and `fixtures/sample-response.json` from §3. |
| Create a Cloudflare account/Worker, `wrangler login`, and add both API keys as secrets. | Write `CLAUDE.md` (rules for both Claudes, see §6). |
| Make the empty folders `site/`, `worker/` and `.github/workflows/`. | Get Tavily and Anthropic keys working from a local test script. |

**Exit:** contract, fixtures and CLAUDE.md merged to `main`. Both people pull.

### Phase 1: Build each half alone (minutes 10–35)

| Eric: search + UI | Irene: ranking + trust |
|---|---|
| `worker/src/tavily.js`: 2 template queries, `include_domains` list from PRD §8, `search_depth: "advanced"`, `max_results: 5`, dedupe URLs. | `worker/src/prompts.js`: ranking prompt. Use only facts in the page text, return null when unsure, never say "you qualify", output JSON only. |
| `worker/src/index.js`: `POST /match`, CORS for the Pages origin, call `tavily → rank → checks`, return JSON. | `worker/src/rank.js`: call Claude with the Tavily results, parse and validate JSON against the schema, retry once on bad JSON. |
| `site/index.html` + `styles.css`: mobile-first form (description, ZIP, 3 dropdowns), two persona buttons, disclaimer. | `worker/src/checks.js`: drop cards with no source, mark expired deadlines, sort expired last, set `found_on`. |
| `site/app.js`: submit, show a spinner, render cards from the **fixture** (mock mode). | Test `rank.js` + `checks.js` locally on saved Tavily output for both personas. |

**Exit:** UI renders fixture cards on GitHub Pages; ranking returns valid JSON locally.

### Phase 2: Connect and deploy (minutes 35–45)

| Eric | Irene |
|---|---|
| `wrangler deploy` the Worker; put the Worker URL in `site/config.js`; switch off mock mode. | Merge `rank.js`, `prompts.js` and `checks.js` into `worker/` (Eric's `index.js` already imports them). |
| `.github/workflows/pages.yml` deploys `site/` on every push to `main`. | Run both personas against the live Worker and fix any prompt problems. |

**Exit:** the public Pages URL returns real, ranked results.

### Phase 3: Verify and polish (minutes 45–55)

| Eric | Irene |
|---|---|
| Test on a phone: layout, spinner, error message if the API fails. | Click every source link for both personas. Confirm no invented deadlines or programs. |
| Add the hero image and tagline to the page header. | Verify the domain list in PRD §8 and fix bad domains in a note to Eric (or a small PR on `tavily.js` after asking). |

### Phase 4: Demo prep (minutes 55–60)

| Eric | Irene |
|---|---|
| Record a backup screen capture of both personas. | Own the pitch: tagline, Woodward 1909 story, problem, live demo script (PRD §12). |

### Stretch (only if Phases 0–4 are done)

Split so each person still owns their own files:

| Eric | Irene |
|---|---|
| S5 QR code on the page and a printable flyer. | S1 "Help me start this application": a `POST /draft` route, prompt in `prompts.js`. |
| S4 Neighborhood boost: ZIP → neighborhood added to queries in `tavily.js`. | S2 Spanish/Arabic toggle: translate fields in `rank.js`. |
| UI for the draft and language toggle in `site/`. | S3 Optional ownership question in the prompt and contract (update the schema together). |

## 5. Equal split at a glance

| Area | Eric | Irene |
|---|---|---|
| Setup | Pages, Worker, secrets | Contract, fixtures, CLAUDE.md |
| Core build | Tavily search, API glue, whole front end | Claude ranking, prompts, source checks |
| Ship | Worker deploy, Pages workflow, phone testing | Live persona testing, link and fact checks |
| Demo | Backup recording | Pitch and live demo |
| Stretch | QR, neighborhood boost, stretch UI | Draft answers, translation, ownership question |

## 6. Working in parallel with two Claudes

**Branches.** Each person works on their own branch and opens a pull request into `main`:
- Eric: `eric/<topic>` (e.g. `eric/ui`, `eric/tavily`)
- Irene: `irene/<topic>` (e.g. `irene/rank`, `irene/checks`)

**Rules for both Claudes (put these in `CLAUDE.md`):**
1. Only edit files you own (§2). For a change to someone else's file, open an issue or ask in chat first.
2. Never change `contract/match.schema.json` alone. Both people agree first.
3. Pull `main` before starting each phase: `git pull origin main`.
4. Small PRs, merged often (at least once per phase). Squash-merge.
5. Never commit `.env` or keys. `.env` is already in `.gitignore`.
6. Every program shown must cite a URL Tavily returned. No programs from memory.

**Sync points.** A quick check-in at the end of each phase: what merged, what's blocked, whether the contract still holds.

**If a merge conflict happens:** the person whose PR is second pulls `main`, fixes the conflict on their branch, and pushes again. Never force-push to `main`.

## 7. Checklist before the demo

- [ ] Public URL loads on a phone.
- [ ] Both personas return 3 or more real programs with working source links.
- [ ] No invented deadlines; expired ones are labeled.
- [ ] Every card has "found on" and a contact or "see source page".
- [ ] Disclaimer visible.
- [ ] No keys in the repo (`git ls-files | grep -i env` shows no `.env` file).
- [ ] Backup recording saved.

## 8. Open questions

1. Cloudflare Workers, or does the team prefer Vercel/Netlify for the API? [ASSUMPTION: Cloudflare]
2. Which Cloudflare (or Vercel) account holds the keys, and who pays if usage spikes? (Free tiers should cover a demo.)
3. Plain HTML/JS for the front end (assumed here, fastest), or a framework one of you knows better?
