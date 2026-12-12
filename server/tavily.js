// Tavily search (Eric). Two template queries over trusted domains, deduped by URL.
// PRD §6 M3, §8, §9. No Claude step writes the queries.

const TAVILY_URL = "https://api.tavily.com/search";

// PRD §8. [ASSUMPTION] entries are unverified; Irene checks them in Phase 3.
export const INCLUDE_DOMAINS = [
  "motorcitymatch.com",
  "degc.org",
  "detroitmi.gov",
  "michiganbusiness.org",
  "michigan.gov",
  "sba.gov",
  "detroitstartupfund.com",
  "techtownwayne.org",
  "techtown-detroit.org",
  "prosperus.org",
  "buildinstitute.org",
  "downtowndetroit.org",
  "easternmarket.org",
  "detroitmeansbusiness.org",
  "invest-detroit.com",
  "accessbusinesscapital.org",
  "kresge.org",
  "knightfoundation.org",
  "neweconomyinitiative.org",
];

const USE_WORDS = {
  "build-out": "build-out renovation",
  equipment: "equipment",
  facade: "storefront facade improvement",
  "working-capital": "working capital",
  other: "",
};

const AGE_WORDS = {
  idea: "startup pre-launch",
  "<1": "new business",
  "1-3": "early-stage",
  "3+": "established",
};

// PRD §9 templates.
export function buildQueries(profile, year = new Date().getFullYear()) {
  const use = USE_WORDS[profile.use_of_funds] ?? "";
  const age = AGE_WORDS[profile.business_age] ?? "";
  return [
    `${use} grant OR loan small business Detroit ${year}`.replace(/\s+/g, " ").trim(),
    `small business funding program Detroit ${age} open application`.replace(/\s+/g, " ").trim(),
  ];
}

async function searchOne(query, apiKey) {
  const res = await fetch(TAVILY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      query,
      search_depth: "advanced",
      max_results: 5,
      chunks_per_source: 5, // default is 3; more page text so Claude can find deadlines and round dates
      include_domains: INCLUDE_DOMAINS,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Tavily ${res.status}: ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.results || [];
}

function canonical(url) {
  try {
    const u = new URL(url);
    u.hash = "";
    return (u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "") + u.search).toLowerCase();
  } catch {
    return url;
  }
}

// Returns [{url, title, content, score, published_date?, query}], deduped, best score first.
export async function searchPrograms(profile, apiKey = process.env.TAVILY_API_KEY) {
  if (!apiKey) throw new Error("TAVILY_API_KEY is not set (add it to .env)");
  const queries = buildQueries(profile);
  // Keep whatever comes back: one failed query shouldn't sink the search.
  const settled = await Promise.allSettled(queries.map((q) => searchOne(q, apiKey)));
  const failures = settled.filter((s) => s.status === "rejected");
  if (failures.length === settled.length) throw failures[0].reason;
  for (const f of failures) console.warn("[tavily] one query failed:", f.reason?.message || f.reason);
  const batches = settled.map((s) => (s.status === "fulfilled" ? s.value : []));

  const byUrl = new Map();
  batches.forEach((results, i) => {
    for (const r of results) {
      if (!r.url) continue;
      const key = canonical(r.url);
      const prev = byUrl.get(key);
      if (!prev || (r.score ?? 0) > (prev.score ?? 0)) byUrl.set(key, { ...r, query: queries[i] });
    }
  });
  return [...byUrl.values()].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}
