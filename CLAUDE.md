# Rules for both Claudes (Eric's and Irene's)

First Mile Funds is a 60-minute hackathon build. Two people, two Claudes, one repo. See `docs/PRD.md` for what we build and `docs/implementation.md` for the plan.

1. **Only edit files you own.** Ownership is in `docs/implementation.md` §2. Eric owns `site/`, `server/index.js`, `server/pipeline.js`, `server/tavily.js`, `server/smoke.js`. Irene owns `fixtures/sample-response.json`, `server/rank.js`, `server/prompts.js`, `server/checks.js`, `server/try-rank.js`. To change someone else's file, say so in chat first.
2. **`git pull origin main` before you push.** Always. If a push is rejected: pull, fix the conflict, push again. Never force-push.
3. **Push small and often**, at least once per phase.
4. **Never commit `.env` or keys.** `.env` is in `.gitignore`. Keys live only in `.env` on each laptop (copy `.env.example`).
5. **No programs from memory.** Every program shown must cite a URL Tavily returned. No invented deadlines, amounts, contacts or next rounds: no date on the page means `null`.
6. **Never say "you qualify".** Say "likely fit" or "may fit".
7. **The contract is `fixtures/sample-response.json`** (shape in `docs/implementation.md` §3). Don't change its fields without telling the other person.
8. **When you finish an item, update `docs/implementation.md`:** tick it ✅ and add what was implemented in §9.

Run: `npm start` (http://localhost:3000), `npm run check-keys` (both API keys work), `npm run smoke` (both personas end to end).
