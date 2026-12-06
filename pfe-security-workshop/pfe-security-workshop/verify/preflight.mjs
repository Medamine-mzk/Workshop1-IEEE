#!/usr/bin/env node
// Quick setup check for the CampusShop workshop.
// Usage: node preflight.mjs   (BASE_URL and SRC are honoured, exactly like verify.mjs)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE_URL || "http://localhost:3001";
const SRC = path.resolve(here, process.env.SRC || "../app");
const isWindows = process.platform === "win32";

const ok = (label, detail = "") => console.log(`  PASS  ${label}${detail ? "  |  " + detail : ""}`);
const bad = (label, detail = "") => console.log(`  FAIL  ${label}${detail ? "  |  " + detail : ""}`);
let failures = 0;
const check = (condition, label, detail = "") => {
  condition ? ok(label, detail) : bad(label, detail);
  if (!condition) failures++;
};

console.log(`Preflight — target ${BASE}, source ${SRC}\n`);

// 1. Runtime
const major = Number(process.versions.node.split(".")[0]);
check(major >= 20, `Node.js 20+ (found ${process.versions.node})`);
check(fs.existsSync(path.join(here, "verify.mjs")), "verify.mjs present in verify/");

// 2. Source folder and built frontend
check(fs.existsSync(SRC), `source folder exists: ${SRC}`);
const dist = path.join(SRC, "frontend", "dist", "index.html");
check(fs.existsSync(dist), "frontend built (frontend/dist/index.html)",
  fs.existsSync(dist) ? "" : "run: npm run build --prefix frontend");
check(fs.existsSync(path.join(SRC, "backend", "src", "server.js")), "backend server.js exists");

// 3. Target reachable
try {
  const res = await fetch(BASE + "/api/products", { signal: AbortSignal.timeout(3000) });
  check(res.ok, `target reachable: GET /api/products -> HTTP ${res.status}`);
} catch (e) {
  check(false, "target reachable", `${e.message}; start the server with npm start`);
}

console.log(failures === 0
  ? "\nAll good. Run the scoreboard:\n" +
    (isWindows
      ? `  $env:BASE_URL="${BASE}"; $env:SRC="${path.relative(here, SRC)}"; node verify.mjs`
      : `  BASE_URL=${BASE} SRC=${path.relative(here, SRC)} node verify.mjs`)
  : `\n${failures} check(s) failed. Fix them before the workshop.`);
process.exit(failures === 0 ? 0 : 1);
