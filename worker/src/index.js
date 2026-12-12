// Cloudflare Worker entry point (Eric).
// Phase 0 stub: CORS + POST /match returning 501 so the Worker can be deployed
// and reached before the Phase 1 pipeline (tavily -> rank -> checks) exists.

function corsHeaders(env, request) {
  const origin = request.headers.get("Origin") || "";
  const allowed = env.ALLOWED_ORIGIN || "*";
  const isLocal = origin.startsWith("http://localhost") || origin.startsWith("http://127.0.0.1");
  return {
    "Access-Control-Allow-Origin": origin === allowed || isLocal ? origin : allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(env, request);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (url.pathname === "/health") {
      return json({
        ok: true,
        tavily_key: Boolean(env.TAVILY_API_KEY),
        anthropic_key: Boolean(env.ANTHROPIC_API_KEY),
      }, 200, cors);
    }

    if (url.pathname === "/match" && request.method === "POST") {
      return json({ error: "not_implemented", detail: "Phase 1 wires tavily -> rank -> checks." }, 501, cors);
    }

    return json({ error: "not_found" }, 404, cors);
  },
};
