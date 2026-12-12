![First Mile Funds: Woodward Avenue at sunrise, lined with neighborhood shops, with the Detroit skyline ahead](assets/first-mile-funds-hero.png)

# First Mile Funds

**Woodward paved the first mile. Your block is next.**

*By **Team Book Smart**: Eric & Irene, from Book Tower, Detroit.*

First Mile Funds lets a Detroit small business owner describe their business in plain words, then uses Tavily to find public grants, loans and incentives that are open right now. Claude ranks each one by how well the business fits, explains why and flags deadlines, so owners find the money meant for them in minutes, not weeks.

Detroit has millions in public money for small businesses — Motor City Match, DEGC, the Detroit Startup Fund, MEDC, the SBA and more. Each has its own rules, rounds and deadlines, and owners don't have time to track them.

An owner describes their business in plain words: *"family bakery in Corktown looking to add a storefront."* **Tavily** searches live for grants, loans and incentives that are open right now. **Claude** ranks each one by fit, explains why, flags the deadlines and drafts the first application answers.

Minutes instead of weeks — so Detroit's money reaches the businesses it was meant for.

Built at Claude Community x Tavily Build Day, Detroit. Track: **Main Street**.

## Demo flow
1. Owner types a plain-language description of the business.
2. Tavily searches funder sites and local news for programs open now.
3. Claude returns a ranked list: program, why it fits, amount, deadline, source link.
4. Claude drafts first-pass answers for the top match's application questions.

## How Claude and Tavily work together
- **Tavily** finds what is actually open today — deadlines and rounds change constantly, which is exactly why a static list fails.
- **Claude** judges fit against the owner's own words, explains the ranking, and drafts.
- Every program cites a URL Tavily returned. Nothing is listed from memory.

## Scope
No login, no database. Drafts are starting points for the owner to edit, not submissions. Deadlines and eligibility must be confirmed on the funder's own page — the app links straight to it.

## Team Book Smart
Eric & Irene, from Book Tower, Detroit. Full split and cross-checks: [docs/implementation.md](docs/implementation.md).

| Who | Owns |
|---|---|
| Eric | Tavily calls, one-page UI, hosting (GitHub Pages + Worker) |
| Irene | Ranking logic, prompts, source checks, pitch |

## Keys
`ANTHROPIC_API_KEY` and `TAVILY_API_KEY` go in `.env`. Never commit it.
