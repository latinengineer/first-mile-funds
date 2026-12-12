# First Mile Funds — Product Requirements Document

> **Woodward paved the first mile. Your block is next.**
> (In 1909, Woodward Avenue got the first mile of paved concrete road in the U.S.)

| | |
|---|---|
| **Event** | Claude + Tavily Hackathon, Detroit — "Main Street" topic |
| **Date** | 2026-12-12 (one-day build) |
| **Owner** | Eric |
| **Status** | Draft v0.1 |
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

1. Asks a few **eligibility questions** up front.
2. Uses **Tavily** to search live, trusted sources for open grants, loans and incentives.
3. Uses **Claude** to rank each program by fit, explain why in plain language, flag deadlines and stale listings, and **draft first answers** for the application.
4. Links every match to its **source page, the date we found it, and a real human contact**.

We say **"likely fit"**, never "you qualify."

## 3. Goals and non-goals

**Goals (hackathon)**
- An owner goes from "I run a bakery in Corktown" to a ranked list of real, open programs in under 60 seconds.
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

## 5. User flow (MVP)

1. **Describe.** One free-text box: "Tell us about your business in a sentence or two." Example placeholder: *"I run a bakery in Corktown, open 2 years, want to fix up my storefront."*
2. **Confirm basics.** Claude extracts what it can, then shows 5 quick questions pre-filled where possible:
   - ZIP code / neighborhood
   - Business age (idea, <1 yr, 1–3 yrs, 3+ yrs)
   - Annual revenue band (pre-revenue, <$100K, $100K–$500K, $500K–$1M, $1M+)
   - Ownership (any of: women-, minority-, veteran-, immigrant-, Detroit-resident-owned; optional, "prefer not to say" allowed)
   - What the money is for (build-out, equipment, façade, working capital, hiring, marketing, other)
3. **Search.** Tavily runs 3–6 targeted queries against a curated domain list (see §8). A progress line shows what is being searched.
4. **Results.** Ranked cards, each with:
   - Program name, provider, amount range
   - **Fit badge:** Likely fit / Possible fit / Long shot
   - **Why:** 1–3 plain-language reasons tied to the owner's answers
   - **Watch out:** missing criteria or unknowns
   - **Deadline:** date, "rolling", or "unknown — check source"; red flag if under 14 days; greyed out and labeled if expired
   - **Source:** link + "found on {date}"
   - **Talk to a person:** named office / phone / email from the source page
5. **Draft.** "Help me start this application" button. Claude drafts 2–3 common answers (business description, use of funds, community impact) from what the owner already said. Clearly labeled as a draft to edit.
6. **Take it with you.** Copy all, or print/save as PDF.

## 6. Requirements

### 6.1 MVP (must ship today)

| ID | Requirement |
|---|---|
| M1 | Free-text business description input, mobile-first layout. |
| M2 | Claude extracts profile fields; user confirms/edits 5 eligibility questions. |
| M3 | Tavily search restricted to curated trusted domains (`include_domains`), Detroit/Michigan/SBA scope. |
| M4 | Claude ranks results into Likely / Possible / Long shot with reasons and "watch out" notes, returned as structured JSON. |
| M5 | Every result shows source URL and date found. No source, no card. |
| M6 | Deadline extraction with expired / closing-soon / rolling / unknown states. |
| M7 | Each result shows a real contact pulled from the source page, or "contact listed on source page" if none found. |
| M8 | Draft-answers feature for one selected program. |
| M9 | Plain-language output (aim for ~8th-grade reading level); "likely fit" wording, never guarantees. |
| M10 | Disclaimer footer: not legal or financial advice; verify with the program. |
| M11 | No server-side storage of user answers beyond the session. |
| M12 | Two demo personas available as one-click examples. |

### 6.2 Stretch (if time allows, in priority order)

| ID | Requirement |
|---|---|
| S1 | **Spanish and Arabic output** toggle (Claude translates results and drafts). Detroit has large Spanish-speaking (Southwest) and Arabic-speaking (Dearborn-adjacent) business communities. |
| S2 | **Neighborhood boost:** map ZIP to neighborhood and surface corridor-specific programs. |
| S3 | **QR code** landing page for posting at TechTown, ProsperUs, Build Institute and Detroit Public Library branches. |
| S4 | **"Text your business"** SMS entry: owner texts a description, gets back top 3 matches with links. [ASSUMPTION] Twilio or similar; likely demo-only mock today. |
| S5 | Deadline reminder: download an .ics calendar file for a program deadline. |
| S6 | Cached nightly "known programs" index to speed up results and cut Tavily calls. |
| S7 | Shareable results link for a support-org navigator. |

## 7. Freshness and trust rules

- Show **"found on {date}"** on every card; use the Tavily result date where available, else the search date.
- If a deadline is in the past, **label it expired** and sink it to the bottom (keep it visible: many programs run new rounds).
- If Claude cannot find a deadline on the page, say **"unknown — check source"**. Never invent one.
- Claude may only cite facts present in the retrieved page content. Prompt instructs: if not in sources, say you don't know.
- Prefer official domains (.gov, program sites) over news articles; news can be used to discover a program, but the card links to the official page when found.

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

## 9. System design (one-day version)

```
[Mobile web UI]
   │  description + answers
   ▼
[API route]
   ├─▶ Claude: extract profile → JSON
   ├─▶ Claude: write 3–6 search queries from profile
   ├─▶ Tavily Search (include_domains, search_depth="advanced", max_results ~5 each)
   │      └─▶ optional Tavily Extract on top URLs for full page text
   ├─▶ Claude: rank + explain + deadline + contact → JSON schema
   └─▶ Claude (on demand): draft application answers
   ▼
[Results cards]
```

- **Stack:** [ASSUMPTION] Next.js (or a single-page app + one serverless route), deployed on Vercel or similar. API keys stay server-side.
- **Models:** latest Claude model for ranking and drafting; a smaller/faster Claude model for extraction and query writing if latency matters.
- **Output contract:** ranking step returns strict JSON (program, provider, amount, fit, reasons[], watch_out[], deadline, deadline_status, source_url, found_on, contact). UI renders only from that JSON.
- **Latency budget:** under 60 s end to end; stream a progress line ("Searching Motor City Match…") so it never looks frozen.
- **Cost guard:** cap Tavily calls per request (≤ 8) and dedupe URLs before the ranking step.

## 10. Privacy and safety

- No accounts in MVP. No stored financials. Revenue is a band, not a number.
- Ownership questions are optional, with "prefer not to say."
- Don't log free-text descriptions beyond what's needed to debug the demo; clear logs after the event.
- Disclaimer on every results page.
- Avoid ranking language that could read as discriminatory; ownership answers are used only to *include* targeted programs, never to exclude.

## 11. Success metrics

**Demo day**
- Both personas return ≥ 3 real, currently open programs each, with working source links.
- Zero invented deadlines or programs in the demo run (spot-check every card).
- End-to-end time < 60 s on a phone.

**If it continues after the hackathon**
- % of users who click through to a source or contact.
- Applications started from a draft.
- Feedback from navigators at support orgs.

## 12. Demo script (3 minutes)

1. Open with the tagline and the Woodward 1909 story (15 s).
2. Problem: scattered programs, missed deadlines (30 s).
3. Live: Maria's Corktown bakery → ranked cards, show a deadline flag and a "Talk to a person" contact (60 s).
4. Click "Help me start this application" → draft answers (30 s).
5. Live: Andre at Eastern Market → different results, show why (30 s).
6. Close: stretch features (Spanish/Arabic, text-your-business, QR at TechTown) and the next mile: permits (15 s).

## 13. Build plan (today)

| Time block | Work |
|---|---|
| Hour 1 | Repo scaffold, keys, Tavily + Claude calls working from a script. |
| Hours 2–3 | Extraction → query writing → search → ranking pipeline with JSON schema. |
| Hours 3–4 | Mobile UI: input, questions, results cards. |
| Hour 5 | Draft-answers feature; freshness/deadline states. |
| Hour 6 | Persona testing, prompt tuning, verify domains. |
| Remaining | Stretch S1 → S3, rehearse demo. |

## 14. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Tavily returns stale or closed programs | Freshness rules (§7); expired label; prefer official pages. |
| Claude overstates eligibility | "Likely fit" wording; "watch out" list; cite only retrieved text. |
| Few open rounds on demo day | Show rolling programs and "next round" info; pre-run personas to confirm results. |
| Venue Wi-Fi / API latency | Streamed progress; recorded backup video of the demo. |
| Domain list wrong or missing key programs | Verify in hour 6; allow a fallback broad search limited to Michigan. |

## 15. Open questions

1. Web only, or also the SMS mock for the demo?
2. Which stack does the team already know best?
3. Is Spanish or Arabic the better first language toggle for the demo?
4. Do we want a support org (e.g., TechTown) quoted or named in the pitch, and do we have permission?
5. Hackathon judging criteria: anything we should optimize for (Tavily usage depth, social impact, polish)?
