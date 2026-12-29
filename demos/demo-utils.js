/**
 * Gets the MapTiler API key for the demos, from the first of:
 * - `VITE_MAPTILER_API_KEY` in `.env.local` at the root of the repo, also stored in the browser if no key is yet
 * - the key stored in the browser
 * - the `key` URL parameter, also stored in the browser
 */
export function getApiKey() {
  // `import.meta.env` is only defined when served by Vite (`npm run dev`)
  const envApiKey = import.meta.env?.VITE_MAPTILER_API_KEY;
  if (envApiKey && !localStorage.getItem("MT_DEMO_API_KEY")) {
    localStorage.setItem("MT_DEMO_API_KEY", envApiKey);
  }

  const apiKey = envApiKey || localStorage.getItem("MT_DEMO_API_KEY");
  if (apiKey) {
    return apiKey;
  }

  const urlApiKey = new URLSearchParams(location.search).get("key");
  if (urlApiKey) {
    localStorage.setItem("MT_DEMO_API_KEY", urlApiKey);
    return urlApiKey;
  }

  const errorMessage =
    "MapTiler API key is missing. Please set `VITE_MAPTILER_API_KEY` in `.env.local` at the root of the repo, or use URL `key` parameter to set it (`?key=XXXXX`).";
  alert(errorMessage);
  throw new Error(errorMessage);
}
