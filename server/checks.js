// Source checks (Irene). One export: applyChecks(ranked, options). `ranked` may be { searched_at, results }
// or a plain array of cards (Eric's pipeline.js passes the array).
// Runs after rank.js, before the reply goes to the browser (implementation.md §4, PRD §7):
//   - drops any card with no source_url (and, when Tavily results are passed, any URL Tavily did not return)
//   - nulls a deadline / next_round_opens that is not a real date or that the source page does not mention
//   - sets deadline_status to open / rolling / unknown / expired from the date, not from Claude's word
//   - passes next_round_opens through (future dates only)
//   - sorts expired cards last, keeping Claude's order otherwise
//   - stamps found_on with today's date; caps at 5 cards

const MAX_RESULTS = 5;
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function localToday() {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

function isIsoDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function normUrl(u) {
  try {
    const x = new URL(u);
    return `${x.hostname.replace(/^www\./, "").toLowerCase()}${x.pathname.replace(/\/+$/, "")}${x.search}`;
  } catch {
    return null;
  }
}

// Map normalized URL -> page text, from Eric's Tavily output (same shapes rank.js accepts).
function pagesByUrl(tavily) {
  if (!tavily) return null;
  const list = Array.isArray(tavily) ? tavily : [tavily];
  const flat = list.flatMap((x) => (x && Array.isArray(x.results) ? x.results : [x]));
  const map = new Map();
  for (const r of flat) {
    const key = r && typeof r.url === "string" ? normUrl(r.url) : null;
    if (key) map.set(key, `${r.title || ""}\n${r.raw_content || r.content || ""}`);
  }
  return map;
}

// Does the page text mention this date's year and month (by name, abbreviation or number)?
function pageMentionsDate(text, iso) {
  const [y, m] = iso.split("-");
  const t = text.toLowerCase();
  if (!t.includes(y)) return false;
  const month = MONTHS[Number(m) - 1];
  const n = String(Number(m));
  const abbr = month === "september" ? "sept?" : month.slice(0, 3); // "Sep. 1" or "Sept. 1"
  return (
    t.includes(month) ||
    new RegExp(`\\b${abbr}\\.?\\s*\\d`).test(t) || // abbreviation followed by a day, e.g. "Oct. 1"
    t.includes(`${y}-${m}`) ||
    new RegExp(`(^|[^\\d])0?${n}/\\d{1,2}/${y}`).test(t)
  );
}

const ROLLING_WORDS = /\b(rolling|ongoing|year[- ]round|on a continuous basis|first[- ]come)\b/i;
const CLOSED_WORDS = /\b(closed|expired|ended|no longer accepting)\b/i;

/**
 * @param ranked { searched_at, results } from rank.js, or a plain array of cards
 * @param options { tavilyResults?: Tavily output used for ranking, today?: "YYYY-MM-DD" }
 * @returns { searched_at, results } safe to send to the browser
 */
export function applyChecks(ranked, options = {}) {
  const today = options.today || localToday();
  const pages = pagesByUrl(options.tavilyResults);
  const cards = Array.isArray(ranked) ? ranked : Array.isArray(ranked?.results) ? ranked.results : [];

  const kept = [];
  for (const c of cards) {
    if (!c || typeof c !== "object") continue;

    // No source, no card. With Tavily output in hand, the URL must be one Tavily returned.
    const url = typeof c.source_url === "string" ? c.source_url.trim() : "";
    if (!/^https?:\/\//i.test(url) || !normUrl(url)) continue;
    const page = pages ? pages.get(normUrl(url)) : undefined;
    if (pages && page === undefined) continue;

    // Dates must be real and, when we have the page text, mentioned on the page.
    const supported = (d) => isIsoDate(d) && (page === undefined || pageMentionsDate(page, d));
    const deadline = supported(c.deadline) ? c.deadline : null;
    const nextRound = supported(c.next_round_opens) && c.next_round_opens > today ? c.next_round_opens : null;

    let status;
    if (deadline) {
      status = deadline < today ? "expired" : "open";
    } else if (c.deadline_status === "rolling" && (page === undefined || ROLLING_WORDS.test(page))) {
      status = "rolling";
    } else if (c.deadline_status === "expired" && (page === undefined || CLOSED_WORDS.test(page))) {
      status = "expired";
    } else {
      status = "unknown";
    }

    kept.push({
      program: c.program,
      provider: c.provider ?? "",
      fit: c.fit,
      why: Array.isArray(c.why) ? c.why : [],
      deadline,
      deadline_status: status,
      next_round_opens: nextRound,
      source_url: url,
      found_on: today,
      contact: typeof c.contact === "string" && c.contact.trim() ? c.contact : null,
    });
  }

  // Expired last; otherwise keep Claude's ranking order (Array.prototype.sort is stable).
  kept.sort((a, b) => (a.deadline_status === "expired") - (b.deadline_status === "expired"));

  return { searched_at: (!Array.isArray(ranked) && ranked?.searched_at) || today, results: kept.slice(0, MAX_RESULTS) };
}
