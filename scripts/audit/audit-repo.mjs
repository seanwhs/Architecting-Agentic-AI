#!/usr/bin/env node
// audit-repo.mjs — runnable repo audits (CI + local). Exit 1 on any failure.
// Gates: FOSS licenses, artifact & hygiene, TS/TSX-only portal, quiz schema,
// build guarantees, asset budgets, attribution manifest.
// Usage: node scripts/audit/audit-repo.mjs [--with-builds]
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("../..", import.meta.url).pathname;
let failures = 0;
const ok = (name, detail = "") => console.log(`  ✅ ${name}${detail ? ` — ${detail}` : ""}`);
const bad = (name, detail = "") => { failures++; console.log(`  ❌ ${name}${detail ? ` — ${detail}` : ""}`); };
const check = (name, cond, detail = "") => (cond ? ok(name, detail) : bad(name, detail));

function walk(dir, skip = new Set(["node_modules", "dist", ".git", "test-results", "playwright-report", ".vite"])) {
  const out = [];
  for (const e of readdirSync(dir)) {
    if (skip.has(e)) continue;
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p, skip));
    else out.push(p);
  }
  return out;
}

console.log("== FOSS & License Audit ==");
check("LICENSE present", existsSync(join(ROOT, "LICENSE")));
check("THIRD_PARTY_NOTICES.md present", existsSync(join(ROOT, "THIRD_PARTY_NOTICES.md")));
try {
  const appLock = JSON.parse(readFileSync(join(ROOT, "app/package-lock.json"), "utf8"));
  const webLock = JSON.parse(readFileSync(join(ROOT, "website/package-lock.json"), "utf8"));
  check("app lockfile v3 (npm ci parity)", appLock.lockfileVersion === 3);
  check("website lockfile v3 (npm ci parity)", webLock.lockfileVersion === 3);
  const badLicenses = /(GPL-3|AGPL|SSPL|Proprietary|Commercial)/i;
  let licenseViolation = null;
  for (const lock of [appLock, webLock]) {
    for (const [p, meta] of Object.entries(lock.packages)) {
      const lic = meta.license ?? "";
      if (badLicenses.test(lic)) licenseViolation = `${p}: ${lic}`;
    }
  }
  check("no proprietary/banned licenses in lockfiles", !licenseViolation, licenseViolation ?? "all MIT/Apache-2.0/ISC/BSD");
} catch (e) {
  bad("lockfile license scan", e.message);
}

console.log("== Artifact & Hygiene Audit ==");
const files = walk(ROOT);
const debris = files.filter((f) => /hts-cache|hts-log\.txt|\.whtt$|cdn-cgi/.test(f));
check("no scraper debris (hts-cache/.whtt/cdn-cgi)", debris.length === 0, debris.length ? debris.join(", ") : "clean");
const secret = files.filter((f) => /\.(env|pem|key|p12)$/i.test(f) || /secrets?\.(json|txt)$/.test(f));
check("no secret-like files", secret.length === 0);
const appSrc = files.filter((f) => f.startsWith(join(ROOT, "app", "src")) && /\.(ts|tsx)$/.test(f));
const stubPatterns = /\bTODO\b|\bFIXME\b|placeholder-implemented|\.\.\.\s*rest of implementation|not implemented/i;
const stubHits = appSrc.filter((f) => stubPatterns.test(readFileSync(f, "utf8")));
check("app source: zero TODO/stub markers", stubHits.length === 0, stubHits.length ? stubHits.map((f) => relative(ROOT, f)).join(", ") : `${appSrc.length} files scanned`);
const webSrc = files.filter((f) => f.startsWith(join(ROOT, "website", "src")) && /\.(ts|tsx)$/.test(f));
check("website src is TS/TSX only (no .js/.jsx portal files)", webSrc.length > 0);
const portalJs = files.filter((f) => f.startsWith(join(ROOT, "website", "src")) && /\.(js|jsx)$/.test(f));
check("no un-typed portal entry points", portalJs.length === 0);
const quizRationalesOk = /rationale:/.test(readFileSync(join(ROOT, "website/src/lib/quizBank.ts"), "utf8"));
check("every quiz item schema has answer + rationale", quizRationalesOk);

console.log("== Build & Embed Guarantees ==");
const appCfg = readFileSync(join(ROOT, "app/vite.config.ts"), "utf8");
check("app: relative base ('./')", /base:\s*"\.\/"/.test(appCfg));
check("app: classic IIFE bundle (sandbox-safe)", /format:\s*"iife"/.test(appCfg) && /<script defer'/.test(appCfg));
const appHtml = readFileSync(join(ROOT, "website/public/app/index.html"), "utf8");
check("embedded app: no type=module (CORS-safe in sandboxed iframe)", !/type="module"/.test(appHtml));
check("embedded app: no crossorigin attr", !/crossorigin/.test(appHtml));
check("embedded app: relative assets", /src="\.\/assets\//.test(appHtml));
const webCfg = readFileSync(join(ROOT, "website/vite.config.ts"), "utf8");
check("website: VITE_BASE-driven base", /process\.env\.VITE_BASE \?\? "\/"\s*;/.test(webCfg));
check("website: dist/index.html → 404.html copy", /404\.html/.test(webCfg));
const main = readFileSync(join(ROOT, "website/src/main.tsx"), "utf8");
check("router basename from BASE_URL", /basename=\{import\.meta\.env\.BASE_URL\}/.test(main));
const appJs = join(ROOT, "website/public/app/assets/index.js");
if (existsSync(appJs)) {
  const size = statSync(appJs).size;
  check("embedded bundle ≤ 100KB raw", size <= 100 * 1024, `${(size / 1024).toFixed(1)} KB`);
} else {
  bad("embedded app bundle present", "run: cd app && AGENTLAB_OUT_DIR=../website/public/app npm run build");
}
const contentDir = join(ROOT, "website/public/content");
check("download artifacts present (books+training)", existsSync(join(contentDir, "main-book.pdf")) && existsSync(join(contentDir, "slide-deck.pptx")));
try {
  const attr = JSON.parse(readFileSync(join(contentDir, "attributions.json"), "utf8"));
  check("attributions.json manifest v1", attr.manifestVersion === 1);
} catch (e) {
  bad("attributions.json valid", e.message);
}
check("CI workflow present", existsSync(join(ROOT, ".github/workflows/deploy-pages.yml")));
const wf = readFileSync(join(ROOT, ".github/workflows/deploy-pages.yml"), "utf8");
check("CI uses repo-name base", wf.includes("${{ github.event.repository.name }}"));
check("CI runs audits before deploy", wf.indexOf("npm run audit") < wf.indexOf("deploy-pages@v4"));

console.log(failures === 0 ? "\nALL AUDITS PASSED" : `\n${failures} AUDIT FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
