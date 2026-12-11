// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

// Make server-only GEMINI_*, TRACKING_* and OSRM_* values from .env available to server code in `vite dev` / `vite preview`.
// They are not VITE_-prefixed, so they are never injected into the browser bundle.
for (const [name, value] of Object.entries(
  loadEnv(process.env["NODE_ENV"] ?? "development", process.cwd(), ["GEMINI_", "TRACKING_", "OSRM_"]),
)) {
  process.env[name] ??= value;
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
