import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Served as they are, without Vite transforms, as the CDN would: Vite would otherwise resolve the bundle's bare
// `leaflet` and `@maptiler/sdk` imports itself, and add its client script ahead of the demo page's import map.
const servedAsIs: Record<string, string> = {
  "/demos/esm-cdn.html": "text/html",
  "/build/leaflet-maptilersdk.min.mjs": "text/javascript",
  "/build/leaflet-maptilersdk.min.mjs.map": "application/json",
};

export default defineConfig({
  // `.env.local` (e.g. `VITE_MAPTILER_API_KEY`) is read from the root of the repo
  envDir: __dirname,
  plugins: [
    {
      name: 'serve-esm-cdn-as-is',
      configureServer: (server) => {
        server.middlewares.use(async (req, res, next) => {
          const path = req.url?.split("?")[0] ?? "";
          const contentType = servedAsIs[path];
          if (!contentType) {
            return next();
          }

          try {
            const content = await readFile(resolve(__dirname, `.${path}`));
            res.setHeader("Content-Type", contentType);
            res.setHeader("Cache-Control", "no-cache");
            res.end(content);
          } catch {
            res.statusCode = 404;
            res.end(`${path} not found, run \`npm run build:esm-cdn\``);
          }
        });
      },
    },
    {
      name: 'url-override',
      /**
       * Changing logged URLs to include the path to the demo directory.
       */
      configureServer: (server) => {
        const printUrls = server.printUrls;

        server.printUrls = () => {
          if (server.resolvedUrls !== null) {
            for (const [key, value] of Object.entries(server.resolvedUrls)) {
              for (let i = 0; i < value.length; i++) {
                server.resolvedUrls[key][i] += "demos/index.html";
              }
            }
          }

          printUrls();

          // `server.config.env` holds the `VITE_` variables loaded from `envDir`
          if (!server.config.env.VITE_MAPTILER_API_KEY) {
            server.config.logger.warn(
              "\n⚠ No MapTiler API key set. The demos will need one: add `VITE_MAPTILER_API_KEY=<key>` to `.env.local` at the root of the repo (then restart the dev server), or open a demo with `?key=<key>` once to store it in the browser.\n",
            );
          }
        }
      }
    }
  ],
});
