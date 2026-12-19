
// Change API_BASE only if the frontend is served from a different origin than the API
// (e.g. "http://127.0.0.1:8000"). The backend would then need CORS enabled.
export const CONFIG = {
  API_BASE: "",
  ENDPOINT: "/process",
  MOCK_FALLBACK: true, // if the API is unreachable, use local demo data and say so in the header
};