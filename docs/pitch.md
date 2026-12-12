# First Mile Funds: pitch and demo script

Owner: Irene (Phase 4). Fits the 2-minute video cap (PRD §12). Read the **bold** lines out loud; *italics* are what to click or point at.

**Tagline:** Woodward paved the first mile. Your block is next.

**One-line problem:** Detroit has real public money for small businesses, but it's scattered across many sites with short application windows, and owners miss it.

**One-line answer:** Describe your business in plain words. Tavily searches official Detroit, Michigan and SBA pages live; Claude ranks each program by how well it fits you, explains why, and flags the deadline, with a source link on every card.

---

## Script (about 2:00)

### 0:00–0:10 · Tagline

*On screen: the page header with the Woodward image.*

**"Woodward paved the first mile. Your block is next. This is First Mile Funds. It helps Detroit small business owners find the public money meant for them."**

### 0:10–0:25 · Problem

**"The money is real: this year DEGC alone ran five grant programs. But it's scattered across Motor City Match, the Startup Fund, the Legacy Business Project and the SBA, each with its own rules and a short window."**

### 0:25–1:15 · Maria, Corktown bakery

*Tap **Corktown bakery**.*

**"Maria runs a family bakery in Corktown. Two years in, she wants to fix up her storefront."**

*Tap **Find my funds**. The spinner runs 5–10 seconds; keep talking.*

**"Tavily is searching city, DEGC, state and SBA pages right now, live, not a stale list. Claude reads those pages and ranks every program for Maria."**

*Results appear. Point at the top card's fit badge, then its first "why" line.*

**"Each card says how well it fits, likely, possible or long shot, and why, in plain words taken from the program's own page."**

*Point at a card that says **Closed {date}**, e.g. Motor City Match "Closed Oct 1, 2026".*

**"This one closed October first, and we say so. In December most Detroit rounds are between cycles, so knowing what closed, and when it reopens, is the honest answer."**

*Point at a card that says **Unknown — check source**.*

**"When the page gives no date, we say 'unknown, check source'. We never guess a deadline."**

*Point at the source link and "found on" line.*

**"And every card links to its source, with the date we found it."**

### 1:15–1:45 · Andre, Eastern Market

*Scroll up. Tap **Eastern Market food startup**, then **Find my funds**.*

**"Now Andre: a pre-revenue hot-sauce brand at Eastern Market. Different business, different answer."**

*Point at one card and read its "why". Pick whichever shows:*
- *Motor City Match:* **"Motor City Match funds brick-and-mortar businesses. Andre has no storefront yet, so it's a long shot, and the card says exactly that."**
- *NextUP313:* **"NextUP313 backs emerging Detroit entrepreneurs, so it's a possible fit for Andre."**
- *Legacy Business Project:* **"The Legacy Business Project needs 30 years in Detroit. Claude found that rule on the page and ranked it a long shot."**

### 1:45–2:00 · Close

**"Tavily finds what's live today. Claude ranks the fit and only says what the source says. Next: drafting the first application. Detroit's money, reaching the businesses it was meant for."**

---

## Before you record or present

- [ ] `.env` has both keys; `npm run check-keys` shows ✅ ✅.
- [ ] `npm start`, open `http://localhost:3000`, and run each persona once as a warm-up, so you know which cards are showing today.
- [ ] Browser zoom so the cards are readable on the recording; close other tabs and notifications.
- [ ] Say "likely fit" or "may fit". Never "you qualify".

**If the live search fails on stage:** open `http://localhost:3000/?mode=mock`. It shows the two sample cards from `fixtures/sample-response.json` under a "Demo mode: showing sample results" banner; their facts come from a saved real search. Say: **"The live search is down, so here are sample results from a saved search."** Both cards still show what the script points at: a "Closed Oct 1, 2026" deadline, an "Unknown — check source" deadline, and source links. Eric's backup screen recording is the last resort.

## Facts used in the script, and where they come from

Every number and rule in the narration is on a page the app itself cites:

| Fact | Source |
|---|---|
| DEGC: more than $1 million across five small business grant programs, July–October 2026 | degc.org/post/detroit-to-award-more-than-1-million-in-grants-to-local-entrepreneurs |
| Motor City Match Round 33 ran Sept. 1 – Oct. 1, 2026, for brick-and-mortar Detroit businesses | same DEGC page; motorcitymatch.com |
| Legacy Business Project: 30 years of business in Detroit; Round 4 closed Oct. 5, 2026 | detroitmi.gov/opportunities/business/detroit-legacy-business-project |
| NextUP313 supports Detroit's emerging entrepreneurs, ages 18–30 | detroitmi.gov/opportunities/business/detroit-legacy-business-project/nextup-313 |

Maria and Andre are invented demo personas (PRD §4), not real people.
