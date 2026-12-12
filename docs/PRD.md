# First Mile Funds — Product Requirements Document

> **Woodward paved the first mile. Your block is next.**
> (In 1909, Woodward Avenue got the first mile of paved concrete road in the U.S.)

| | |
|---|---|
| **Event** | Claude + Tavily Hackathon, Detroit — "Main Street" topic |
| **Date** | 2026-12-12 (60-minute build) |
| **Owner** | Eric |
| **Status** | Draft v0.2 (rescoped to 60 minutes) |
| **Repo** | github.com/latinengineer/first-mile-funds |

Items marked **[ASSUMPTION]** are guesses that need a quick check before or during the build.

---

## 1. Problem

Detroit small-business owners say the same things over and over:

1. **Funding is scattered.** Motor City Match, DEGC programs, the Detroit Startup Fund, MEDC, SBA, CDFIs and foundation grants each have their own site, eligibility rules, rounds and deadlines. Owners miss rounds because they never heard about them.
2. **Red tape eats time.** A restaurant with a patio could historically take 9 to 11 months, 6 departments and about 13 inspections to open. Time spent on permits is time not spent hunting for capital.
3. **Foot traffic and rising costs** (rent, insurance, 2026 health premiums) squeeze margins, so a missed grant hurts more.
4. **Recovery is uneven.** Downtown gets attention; neighborhood corridors (Livernois, East Jefferson, Southwest, Grandmont Rosedale and others) often have programs aimed at them that owners never find.

Existing lists are static, go stale fast, and don't tell an owner "this one fits *you*, and here is why."

## 2. Solution summary

An owner describes their business in plain words. First Mile Funds:

1. Takes a plain-language description plus a few basics.
2. Uses **Tavily** to search live, trusted sources for open grants, loans and incentives.
3. Uses **Claude** to rank each program by fit, explain why in plain language, and flag deadlines and stale listings.
4. Links every match to its **source page and the date we found it**.

Drafting first application answers and surfacing a named contact are the next step (S1, §6.2), not in the 60-minute MVP.

We say **"likely fit"**, never "you qualify."

## 3. Goals and non-goals

**Goals (hackathon)**
- An owner goes from "I run a bakery in Corktown" to a ranked list of real, open programs in under 30 seconds.
- The whole MVP is buildable in 60 minutes.
- Every result is traceable: source link, date found, deadline (or "rolling" / "unknown").
- A live demo with two personas works end to end without hand-editing.

**Non-goals**
- Submitting applications on the owner's behalf.
- Storing financials, SSNs, EINs or bank info.
- Guaranteeing eligibility or award outcomes.
- National coverage. Scope is Detroit, Michigan and federal SBA programs.
- Permit navigation (a natural follow-on, but out of scope today).

## 4. Users and personas

| Persona | Description | What they need |
|---|---|---|
| **Maria, Corktown bakery** (demo 1) | 2 years open, 4 employees, ~$300K revenue, wants a second oven and a façade refresh. Spanish is her first language. | Façade/equipment grants, small loans, Spanish-friendly output. |
| **Andre, Eastern Market food startup** (demo 2) | Pre-revenue hot-sauce brand, selling at the market, wants a commercial kitchen slot and packaging. | Startup grants, accelerator programs, microloans, kitchen incubators. |
| **Support org staff** (secondary) | Navigators at TechTown, ProsperUs, Build Institute, library business centers. | A fast way to triage a walk-in owner. |

[ASSUMPTION] Persona details are invented for the demo; they are not real people.

## 5. User flow (60-minute MVP)

One page, one button, one results list.

1. **Describe.** A text box: "Tell us about your business in a sentence or two." Two buttons fill it with the demo personas.
2. **Four quick fields** (plain dropdowns, no AI extraction step):
   - ZIP code
   - Business age (idea, <1 yr, 1–3 yrs, 3+ yrs)
   - Revenue band (pre-revenue, <$100K, $100K–$500K, $500K+)
   - What the money is for (build-out, equipment, façade, working capital, other)
3. **Find my funds.** One server call: Tavily searches trusted domains, Claude ranks the results. A spinner says "Searching Detroit and Michigan programs…".
4. **Results.** Up to 5 cards, each with:
   - Program name and provider
   - **Fit badge:** Likely fit / Possible fit / Long shot
   - **Why:** 1–2 plain-language reasons
   - **Deadline:** date, "rolling", "unknown, check source", or **expired**
   - **Source link + "found on {date}"**
   - **Contact** from the source page, or "see source page"
5. Disclaimer footer.

## 6. Requirements

### 6.1 MVP: ship in 60 minutes

| ID | Requirement |
|---|---|
| M1 | Single mobile-first page: description box, 4 fields, one button. |
| M2 | Two persona buttons that pre-fill the form (Corktown bakery, Eastern Market food startup). |
| M3 | One API route calls Tavily Search with `include_domains` (§8), `search_depth="advanced"`, 2 queries built from a template (no Claude step to write queries). |
| M4 | One Claude call ranks the Tavily results and returns strict JSON (§9). |
| M5 | Every card shows source URL and date found. No source, no card. |
| M6 | Deadline states: date / rolling / unknown / expired. Never invent a date. |
| M7 | "Likely fit" wording only; disclaimer footer: not legal or financial advice. |
| M8 | Nothing stored. No database, no accounts. |

**Explicitly cut from the 60-minute build:** AI profile extraction, ownership questions, draft application answers, translations, SMS, QR codes, caching, PDF export.

### 6.2 Next, if time remains (in priority order)

| ID | Requirement | Est. |
|---|---|---|
| S1 | **"Help me start this application"**: Claude drafts 2–3 answers for one program. | 15 min |
| S2 | **Spanish / Arabic toggle** for results. | 10 min |
| S3 | Optional ownership question (women-, minority-, veteran-, immigrant-owned; "prefer not to say") used only to *include* targeted programs. | 10 min |
| S4 | **Neighborhood boost**: ZIP → neighborhood name added to queries. | 10 min |
| S5 | **QR code** to the app for TechTown, ProsperUs, Build Institute, library branches. | 5 min |
| S6 | **"Text your business"** SMS entry (mock for demo). [ASSUMPTION] Twilio. | 30+ min |
| S7 | Calendar (.ics) download for a deadline. | 10 min |

## 7. Freshness and trust rules

- Show **"found on {date}"** on every card; use the Tavily result date where available, else the search date.
- If a deadline is in the past, **label it expired** and sink it to the bottom (keep it visible: many programs run new rounds).
- If Claude cannot find a deadline on the page, say **"unknown — check source"**. Never invent one.
- Claude may only cite facts present in the retrieved page content. Prompt instructs: if not in sources, say you don't know.
- Prefer official domains (.gov, program sites) over news articles; news can be used to discover a program, but the card links to the official page when found.
- **Next round.** When a page lists a round schedule, extract the next opening date into `next_round_opens` and show it on the card: *"Closed — next round opens {date}."* Only from the page; never estimated. If the page shows a schedule but no future round, say *"next round not announced."*

**Why this rule exists.** A live Tavily run on 2026-12-12 returned Motor City Match **Round 33 closed** (ran Sept 1 – Oct 1), Detroit Legacy Business Project **Round 4 closed** (Oct 5), and DEGC's five-program push running July–October. In December, most Detroit rounds are between cycles. A tool that only shows what is open today would return almost nothing and look broken. Telling an owner *what is closed and when it reopens* is the useful answer, and it is the honest one. Raw search output is saved at `fixtures/tavily-bakery-raw.json`.

## 8. Curated source list (Tavily `include_domains`)

Starting list [ASSUMPTION: confirm each is live and relevant during build]:

- `motorcitymatch.com`, `degc.org` (Detroit Economic Growth Corp.)
- `detroitmi.gov` (City of Detroit, incl. Civil Rights, Inclusion & Opportunity / small business pages)
- `michiganbusiness.org` (MEDC), `michigan.gov`
- `sba.gov`
- `detroitstartupfund.com` [ASSUMPTION: verify domain]
- `techtownwayne.org` / `techtown-detroit.org` [ASSUMPTION: verify domain], `prosperus.org` [ASSUMPTION], `buildinstitute.org`
- `downtowndetroit.org` (Downtown Detroit Partnership)
- `easternmarket.org`
- `detroitmeansbusiness.org` [ASSUMPTION]
- CDFIs and lenders: `invest-detroit.com` [ASSUMPTION], `accessbusinesscapital.org` [ASSUMPTION]
- Foundations: `kresge.org`, `knightfoundation.org`, `neweconomyinitiative.org` [ASSUMPTION: verify New Economy Initiative domain]

## 9. System design (60-minute version)

```
[One HTML page]
   │  POST description + 4 fields
   ▼
[/api/match]
   ├─▶ Tavily Search ×2 (include_domains, search_depth="advanced", max_results=5)
   ├─▶ dedupe URLs
   ├─▶ Claude: rank + why + deadline + contact → JSON
   ▼
[Render up to 5 cards]
```

- **Stack:** [ASSUMPTION] whatever the team is fastest in. Suggested: Next.js app with one API route, or a plain HTML page + one Python (FastAPI) or Node endpoint. Keys in `.env`, server-side only.
- **Queries (template):** `"{use_of_funds} grant OR loan small business Detroit {year}"` and `"small business funding program Detroit {business_age} open application"`.
- **Model:** latest Claude Sonnet for speed. One call, JSON only.
- **Output contract** (array, max 5):
  `{program, provider, fit: "likely"|"possible"|"long_shot", why: [string], deadline: string|null, deadline_status: "open"|"rolling"|"unknown"|"expired", next_round_opens: string|null, source_url, found_on, contact}`
- **Prompt rules:** use only facts in the provided page text; if a deadline, next round date or contact isn't there, return null; never say "you qualify".
- **Latency:** target < 30 s. Spinner while waiting.

## 10. Privacy and safety

- No accounts in MVP. No stored financials. Revenue is a band, not a number.
- Ownership questions (stretch S3) are optional, with "prefer not to say."
- Don't log free-text descriptions beyond what's needed to debug the demo; clear logs after the event.
- Disclaimer on every results page.
- Avoid ranking language that could read as discriminatory; ownership answers are used only to *include* targeted programs, never to exclude.

## 11. Success metrics

**Demo day**
- Both personas return ≥ 3 real, currently open programs each, with working source links.
- Zero invented deadlines or programs in the demo run (spot-check every card).
- End-to-end time < 30 s on a phone.

**If it continues after the hackathon**
- % of users who click through to a source or contact.
- Applications started from a draft.
- Feedback from navigators at support orgs.

## 12. Demo script (2 minutes — submission caps video at 2:00)

| Time | Beat |
|---|---|
| 0:00–0:10 | Tagline on screen. Say it out loud: Detroit has millions in public money for small businesses, and owners can't find it. |
| 0:10–0:25 | Problem: scattered across Motor City Match, DEGC, MEDC and the SBA, each with its own rules, rounds and deadlines. |
| 0:25–1:15 | Live: Maria's Corktown bakery. Ranked cards. Point out loud at one source link and one deadline state. |
| 1:15–1:45 | Live: Andre at Eastern Market. Different results. Say why the ranking changed. |
| 1:45–2:00 | Close: Tavily searched live, Claude ranked the fit. Next: draft the application. |

Narrate throughout — the judge watches **and listens**. Say "Detroit" and who it helps within the first 10 seconds.

Cut from the 3-minute version: the Woodward 1909 story, the stretch-feature close, and the permits teaser.

## 13. Build plan (60 minutes)

| Minutes | Work |
|---|---|
| 0–10 | Scaffold app, add Tavily and Anthropic keys, hit both APIs from a test script. |
| 10–25 | `/api/match`: two Tavily searches → Claude ranking → JSON. Test with the bakery persona in the terminal. |
| 25–40 | Page: form, persona buttons, results cards, deadline/expired styling, disclaimer. |
| 40–50 | Run both personas, fix prompt, check every source link opens and no deadline is invented. |
| 50–60 | Deploy (or run locally), screenshot backup, rehearse the demo. |

If you're ahead at minute 50, add S1 (draft answers) before anything else.

## 14. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Tavily returns stale or closed programs | Freshness rules (§7); expired label; prefer official pages. |
| Claude overstates eligibility | "Likely fit" wording; reasons tied to the form; cite only retrieved text. |
| Few open rounds on demo day | Show rolling programs and "next round" info; pre-run personas to confirm results. |
| Venue Wi-Fi / API latency | Spinner; screenshot or recorded backup video of the demo. |
| Domain list wrong or missing key programs | Verify during minutes 40–50; allow a fallback broad search limited to Michigan. |

## 15. Open questions

1. Web only, or also the SMS mock for the demo?
2. Which stack does the team already know best?
3. Is Spanish or Arabic the better first language toggle for the demo?
4. Do we want a support org (e.g., TechTown) quoted or named in the pitch, and do we have permission?
5. Hackathon judging criteria: anything we should optimize for (Tavily usage depth, social impact, polish)?
