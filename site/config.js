// API location and mock-mode switch.
// Phase 2: set API_URL to the deployed Worker URL and MOCK_MODE to false.
window.FMF_CONFIG = {
  API_URL: "https://first-mile-funds.<your-subdomain>.workers.dev/match",
  MOCK_MODE: true, // true = render fixtures/sample-response.json, no backend
};
