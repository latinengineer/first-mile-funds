# Main Street Shield

**Detroit small businesses can't afford a CISO.** This gives them their minimum security requirements, and tells them when they change.

Built at the Claude Community x Tavily Build Day, Detroit. Track: **Main Street** (staying compliant).

> Status: in progress. Everything below is the build plan until this line is removed.

## Who it helps
A Detroit coffee shop with online ordering and card payments, and businesses like it.

## Demo flow
1. Pick a business type and the tools it uses.
2. Tavily searches current sources on Michigan breach law and payment security.
3. Claude returns the top 5 requirements: plain English, why it matters, next step, source link.
4. "What changed?" compares with the last saved run.

## How Claude and Tavily work together
- **Tavily** finds current sources.
- **Claude** turns them into requirements, citing only URLs that Tavily returned.

## Scope
No login, no database, no scanning. Informational only, not legal advice.

## Team split
| Who | Owns |
|---|---|
| Irene | Requirement logic, prompts, source checks, pitch |
| Teammate | Tavily calls, one-page UI |

## Clock (Eastern)
| Time | Goal |
|---|---|
| to 1:45 | Build |
| 1:45 | Freeze |
| 2:00 | Record narrated demo video |
| 2:20 | Submit (due 2:30) |

## Keys
`ANTHROPIC_API_KEY` and `TAVILY_API_KEY` go in `.env`. Never commit it.
