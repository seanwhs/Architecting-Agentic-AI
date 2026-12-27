// Syncs the canonical repo-root tutorials/ markdown into the website content
// bundle (Vite can only glob inside the website root). Run via prebuild/pretest.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "..", "..", "tutorials");
const dest = resolve(here, "..", "src", "content", "tutorials");

mkdirSync(dest, { recursive: true });
let n = 0;
for (const f of readdirSync(src)) {
  if (f.endsWith(".md")) {
    copyFileSync(resolve(src, f), resolve(dest, f));
    n++;
  }
}
console.log(`synced ${n} tutorial files into website/src/content/tutorials`);
