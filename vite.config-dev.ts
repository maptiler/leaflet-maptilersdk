import { defineConfig } from "vite";

export default defineConfig({
  // `.env.local` (e.g. `VITE_MAPTILER_API_KEY`) is read from the root of the repo
  envDir: __dirname,
  plugins: [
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
