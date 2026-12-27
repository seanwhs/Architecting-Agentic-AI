// AgentLab Console - Vite build configuration.
// The app is embedded into the website portal as a static bundle, so the base
// path is always relative ("./") and the output directory can be overridden
// with AGENTLAB_OUT_DIR (used by the website build to emit directly into
// website/public/app/).
import { defineConfig } from "vitest/config";

const outDir = process.env.AGENTLAB_OUT_DIR ?? "dist";

export default defineConfig({
  base: "./",
  build: {
    outDir,
    emptyOutDir: true,
    target: "es2022",
    // Deterministic asset names keep the embedded bundle predictable for the
    // sandboxed iframe and for the artifact audit.
    assetsDir: "assets",
    modulePreload: false,
    rollupOptions: {
      output: {
        // Classic (non-module) IIFE bundle: module scripts are CORS-blocked
        // inside a sandboxed iframe (opaque origin), which would break the
        // embed on GitHub Pages. Classic scripts load fine from "null".
        format: "iife",
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
  plugins: [
    {
      name: "sandbox-friendly-html",
      transformIndexHtml(html) {
        // Module scripts are CORS-blocked from the opaque origin of a
        // sandbox="allow-scripts" iframe (which is exactly how GitHub Pages
        // serves the embed). The bundle is single-chunk with no import.meta
        // usage, so a classic script tag is equivalent and loads un-blocked.
        return html
          .replace(/\s+crossorigin(?:="[^"]*")?/g, "")
          .replace(/<script type="module"/g, '<script defer');
      },
    },
  ],
});
