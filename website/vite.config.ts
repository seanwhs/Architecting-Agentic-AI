import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { copyFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const base = process.env.VITE_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "spa-404-fallback",
      // GitHub Pages serves 404.html for unknown routes; a copy of index.html
      // hands routing back to React Router (the SPA-on-Pages guarantee).
      closeBundle() {
        const dist = resolve(__dirname, "dist");
        const index = resolve(dist, "index.html");
        if (existsSync(index)) {
          copyFileSync(index, resolve(dist, "404.html"));
          console.log("copied dist/index.html -> dist/404.html");
        }
      },
    },
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    css: false,
  },
});
