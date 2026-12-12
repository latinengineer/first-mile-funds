// Front end (Eric): form, personas, spinner, result cards.
// Mock mode (default) renders fixtures/sample-response.json with no API calls.
// Live mode: open the page with ?mode=live (Phase 2 flips the default).
const MOCK_MODE = new URLSearchParams(location.search).get("mode") !== "live";

const PERSONAS = {
  bakery: {
    description: "Family bakery in Corktown, open 2 years with 4 employees. We want a second oven and to fix up the storefront.",
    zip: "48216", business_age: "1-3", revenue_band: "100k-500k", use_of_funds: "facade",
  },
  hotsauce: {
    description: "Pre-revenue hot-sauce brand selling at Eastern Market. Need a commercial kitchen slot and packaging.",
    zip: "48207", business_age: "idea", revenue_band: "pre-revenue", use_of_funds: "equipment",
  },
};

// Used only if fixtures/sample-response.json isn't on main yet. Placeholder values, not program facts.
const FALLBACK_SAMPLE = {
  searched_at: "2026-12-12",
  results: [
    { program: "Example program (placeholder)", provider: "Example provider", fit: "likely",
      why: ["Placeholder reason one", "Placeholder reason two"], deadline: null, deadline_status: "rolling",
      next_round_opens: null, source_url: "https://example.org", found_on: "2026-12-12", contact: null },
    { program: "Closed example (placeholder)", provider: "Example provider", fit: "possible",
      why: ["Shows the expired and next-round states"], deadline: "2026-10-01", deadline_status: "expired",
      next_round_opens: "2027-01-07", source_url: "https://example.org/closed", found_on: "2026-12-12", contact: "See example" },
    { program: "Unknown deadline example (placeholder)", provider: "Example provider", fit: "long_shot",
      why: ["Shows the unknown state"], deadline: null, deadline_status: "unknown",
      next_round_opens: null, source_url: "https://example.org/unknown", found_on: "2026-12-12", contact: null },
  ],
};

const $ = (sel) => document.querySelector(sel);
const form = $("#match-form");
const statusEl = $("#status");
const resultsEl = $("#results");
const errorEl = $("#form-error");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function safeUrl(u) {
  try { const url = new URL(u); return ["http:", "https:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}
function fmtDate(d) {
  if (!d) return null;
  const t = new Date(`${d}T12:00:00`);
  return isNaN(t) ? d : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const FIT_LABEL = { likely: "Likely fit", possible: "Possible fit", long_shot: "Long shot" };

function deadlineText(r) {
  switch (r.deadline_status) {
    case "open": return r.deadline ? `Apply by ${fmtDate(r.deadline)}` : "Open, deadline unknown — check source";
    case "rolling": return "Rolling (apply any time)";
    case "expired": {
      const closed = r.deadline ? `Closed ${fmtDate(r.deadline)}` : "Closed";
      return r.next_round_opens ? `${closed} — next round opens ${fmtDate(r.next_round_opens)}` : `${closed} — next round not announced`;
    }
    default: return "Unknown — check source";
  }
}

function card(r) {
  const url = safeUrl(r.source_url);
  if (!url) return ""; // No source, no card (PRD M5).
  const why = (Array.isArray(r.why) ? r.why : [r.why]).filter(Boolean).slice(0, 2);
  const host = new URL(url).hostname.replace(/^www\./, "");
  return `
  <article class="card ${r.deadline_status === "expired" ? "expired" : ""}">
    <span class="badge ${esc(r.fit)}">${esc(FIT_LABEL[r.fit] || "Possible fit")}</span>
    <h2>${esc(r.program)}</h2>
    <p class="provider">${esc(r.provider || "")}</p>
    ${why.length ? `<ul class="why">${why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
    <dl class="meta">
      <dt>Deadline</dt><dd class="deadline ${esc(r.deadline_status)}">${esc(deadlineText(r))}</dd>
      <dt>Contact</dt><dd>${r.contact ? esc(r.contact) : "See source page"}</dd>
      <dt>Source</dt><dd class="source"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(host)}</a>
        <span class="found">· found on ${esc(fmtDate(r.found_on) || "today")}</span></dd>
    </dl>
  </article>`;
}

function render(data, note) {
  const results = (data.results || []).slice(0, 5);
  const html = results.map(card).filter(Boolean);
  statusEl.innerHTML = note ? `<p class="notice">${esc(note)}</p>` : "";
  resultsEl.innerHTML = html.length
    ? html.join("")
    : `<p class="notice">No programs with a source page matched. Try a different "what the money is for", or check back when new rounds open.</p>`;
}

async function getMock() {
  try {
    const res = await fetch("/fixtures/sample-response.json");
    if (res.ok) return { data: await res.json(), note: "Demo mode: showing sample results, not a live search." };
  } catch { /* fall through */ }
  return { data: FALLBACK_SAMPLE, note: "Demo mode: placeholder cards (sample fixture not added yet)." };
}

async function getLive(profile) {
  const res = await fetch("/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || `Search failed (${res.status})`);
  return { data };
}

function readForm() {
  const f = new FormData(form);
  return Object.fromEntries(["description", "zip", "business_age", "revenue_band", "use_of_funds"].map((k) => [k, String(f.get(k) || "").trim()]));
}

function validate(p) {
  if (!p.description) return "Tell us a sentence or two about your business.";
  if (!/^\d{5}$/.test(p.zip)) return "Enter a 5-digit ZIP code.";
  return null;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const profile = readForm();
  const problem = validate(profile);
  errorEl.hidden = !problem;
  errorEl.textContent = problem || "";
  if (problem) return;

  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;
  resultsEl.innerHTML = "";
  statusEl.innerHTML = `<p class="spinner">Searching Detroit and Michigan programs…</p>`;
  try {
    const { data, note } = MOCK_MODE ? await getMock() : await getLive(profile);
    render(data, note);
  } catch (err) {
    statusEl.innerHTML = `<p class="notice">Sorry, the search didn't work: ${esc(err.message)}. Please try again.</p>`;
  } finally {
    btn.disabled = false;
  }
});

document.querySelectorAll("[data-persona]").forEach((b) =>
  b.addEventListener("click", () => {
    const p = PERSONAS[b.dataset.persona];
    for (const [k, v] of Object.entries(p)) form.elements[k].value = v;
    errorEl.hidden = true;
  })
);
