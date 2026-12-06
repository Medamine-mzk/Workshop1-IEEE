#!/usr/bin/env node
// Re-verification script for the CampusShop workshop.
// Replays the attacks you found and tells you if each hole is still OPEN or CLOSED.
// Also runs "sanity" checks to make sure your fixes did not break the app.
//
// Usage:
//   node verify.mjs                      -> tests http://localhost:3001 and the code in ../app
//   BASE_URL=http://localhost:3001 SRC=../solution node verify.mjs
//
// Only run it against YOUR OWN local copy of the app.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE_URL || "http://localhost:3001";
const SRC = path.resolve(here, process.env.SRC || "../app");

const results = [];
const record = (id, title, owasp, open, detail = "") => results.push({ id, title, owasp, open, detail });
const sanity = [];

async function http(method, p, { body, token, headers = {}, raw } = {}) {
  const res = await fetch(BASE + p, {
    method,
    headers: {
      ...(body !== undefined || raw !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...headers,
    },
    body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: res.headers, text, json };
}
const login = async (username, password) => (await http("POST", "/api/auth/login", { body: { username, password } }));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const forge = (payload, secret) => {
  const h = b64({ alg: "HS256", typ: "JWT" }), p = b64(payload);
  const sig = crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest("base64url");
  return `${h}.${p}.${sig}`;
};
const read = (...p) => { try { return fs.readFileSync(path.join(SRC, ...p), "utf8"); } catch { return ""; } };
const walk = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === "node_modules" || e.name === "dist" ? [] : walk(path.join(dir, e.name))) : [path.join(dir, e.name)]);
};

async function main() {
  // reachability
  try { await http("GET", "/api/products"); } catch {
    console.error(`Cannot reach ${BASE}. Start the app first (npm start).`); process.exit(2);
  }

  // ---------- sanity (the app must still work) ----------
  const aliceLogin = await login("alice", "alice123");
  sanity.push(["Login works with valid credentials", aliceLogin.status === 200 && !!aliceLogin.json?.token]);
  const prods = await http("GET", "/api/products");
  sanity.push(["Product list works", prods.status === 200 && Array.isArray(prods.json) && prods.json.length >= 6]);
  const search = await http("GET", "/api/products?q=Hoodie");
  sanity.push(["Search finds 'Hoodie'", search.json?.length === 1]);
  const aliceToken = aliceLogin.json?.token;
  const myOrders = await http("GET", "/api/orders", { token: aliceToken });
  sanity.push(["Alice can read her own orders", myOrders.status === 200 && myOrders.json?.length >= 1]);
  const ownOrder = myOrders.json?.[0] ? await http("GET", "/api/orders/" + myOrders.json[0].id, { token: aliceToken }) : { status: 0 };
  sanity.push(["Alice can open her own order", ownOrder.status === 200]);
  const inv = await http("GET", "/api/files?name=invoice-1.txt");
  sanity.push(["Legitimate invoice download works", inv.status === 200 && inv.text.includes("INVOICE")]);
  const adminLogin = await login("admin", "admin123");
  const adminUsers = adminLogin.json?.token ? await http("GET", "/api/admin/users", { token: adminLogin.json.token }) : { status: 0 };
  sanity.push(["Real admin can still list users", adminUsers.status === 200]);

  // ---------- V01 SQLi on login ----------
  const sqli1 = await login("admin'--", "wrong");
  const sqli2 = await login("' OR 1=1--", "wrong");
  record("V01", "SQL injection on login (log in without a password)", "A05 Injection",
    !!(sqli1.json?.token || sqli2.json?.token), `payload admin'-- => HTTP ${sqli1.status}`);

  // ---------- V02 SQLi on search ----------
  const sqli3 = await http("GET", "/api/products?q=" + encodeURIComponent("zzzz-no-match' OR 1=1--"));
  record("V02", "SQL injection in product search", "A05 Injection",
    Array.isArray(sqli3.json) && sqli3.json.length > 0, `OR 1=1-- payload returned ${Array.isArray(sqli3.json) ? sqli3.json.length : "error"} rows (expected 0)`);

  // ---------- V03 IDOR ----------
  const bobLogin = await login("bob", "bob123");
  const bobOrders = await http("GET", "/api/orders", { token: bobLogin.json?.token });
  const bobOrderId = bobOrders.json?.[0]?.id ?? 2;
  const idor = await http("GET", "/api/orders/" + bobOrderId, { token: aliceToken });
  record("V03", "IDOR: Alice reads Bob's order (address, card)", "A01 Broken Access Control",
    idor.status === 200, `GET /api/orders/${bobOrderId} as alice => HTTP ${idor.status}`);

  // ---------- V04 admin API without role check ----------
  const adm = await http("GET", "/api/admin/users", { token: aliceToken });
  record("V04", "Admin API reachable by a normal user", "A01 Broken Access Control",
    adm.status === 200, `GET /api/admin/users as alice => HTTP ${adm.status}` + (adm.text.includes("password") ? " (leaks password hashes)" : ""));

  // ---------- V05 mass assignment ----------
  const uname = "ws_" + crypto.randomBytes(3).toString("hex");
  await http("POST", "/api/auth/register", { body: { username: uname, password: "Str0ng-Passw0rd!", role: "admin" } });
  const lg = await login(uname, "Str0ng-Passw0rd!");
  record("V05", "Mass assignment: self-registered admin via {\"role\":\"admin\"}", "A01 Broken Access Control / API3",
    lg.json?.user?.role === "admin", `new user role = ${lg.json?.user?.role ?? "n/a (login failed)"}`);

  // ---------- V06 weak JWT secret ----------
  const forged = forge({ id: 1, username: "admin", role: "admin" }, "secret123");
  const f = await http("GET", "/api/admin/users", { token: forged });
  record("V06", "JWT signed with guessable secret ('secret123') => forged admin token", "A04 Crypto / A07 Auth",
    f.status === 200, `forged token => HTTP ${f.status}`);

  // ---------- V07 JWT without expiry ----------
  let hasExp = false;
  try { hasExp = "exp" in JSON.parse(Buffer.from(aliceToken.split(".")[1], "base64url").toString()); } catch {}
  record("V07", "JWT never expires", "A07 Authentication Failures", !hasExp, hasExp ? "exp claim present" : "no exp claim in token");

  // ---------- V08 path traversal ----------
  const trav = await http("GET", "/api/files?name=" + encodeURIComponent("../.env"));
  const trav2 = await http("GET", "/api/files?name=" + encodeURIComponent("../package.json"));
  record("V08", "Path traversal in /api/files (read ../.env)", "A01 Broken Access Control",
    (trav.status === 200 && /JWT_SECRET|AWS_/.test(trav.text)) || (trav2.status === 200 && trav2.text.includes("campus-shop")),
    `../.env => HTTP ${trav.status}`);

  // ---------- V09 debug endpoint ----------
  const dbg = await http("GET", "/api/debug/env");
  record("V09", "Debug endpoint exposes environment variables", "A02 Security Misconfiguration", dbg.status === 200, `GET /api/debug/env => HTTP ${dbg.status}`);

  // ---------- V10 headers ----------
  const root = await http("GET", "/");
  const h = root.headers;
  const missing = [];
  if (!h.get("content-security-policy")) missing.push("Content-Security-Policy");
  if ((h.get("x-content-type-options") || "").toLowerCase() !== "nosniff") missing.push("X-Content-Type-Options");
  if (!h.get("x-frame-options") && !(h.get("content-security-policy") || "").includes("frame-ancestors")) missing.push("clickjacking protection");
  if (h.get("x-powered-by")) missing.push("X-Powered-By present");
  record("V10", "Missing security headers / framework fingerprint", "A02 Security Misconfiguration", missing.length > 0, missing.join(", ") || "all present");

  // ---------- V11 CORS ----------
  const cors = await http("GET", "/api/products", { headers: { Origin: "https://evil.example" } });
  const acao = cors.headers.get("access-control-allow-origin");
  record("V11", "CORS allows any website to call the API", "A02 Security Misconfiguration", acao === "*" || acao === "https://evil.example", `Access-Control-Allow-Origin: ${acao ?? "(none)"}`);

  // ---------- V12 verbose errors ----------
  const bad = await http("POST", "/api/auth/login", { raw: "{bad json" });
  record("V12", "Stack traces / internals leaked in error responses", "A10 Exceptional Conditions / A02",
    /node_modules|\bat\s.+\(|"stack"/.test(bad.text), `malformed JSON => HTTP ${bad.status}, body: ${bad.text.slice(0, 70).replace(/\s+/g, " ")}...`);

  // ---------- static checks (source code) ----------
  const fe = walk(path.join(SRC, "frontend", "src")).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  record("V13", "Stored/reflected XSS sink: dangerouslySetInnerHTML in React code", "A05 Injection (XSS)",
    /dangerouslySetInnerHTML/.test(fe), "static check of frontend/src");
  const feEnv = read("frontend", ".env");
  record("V14", "Secret key shipped in the public JavaScript bundle (VITE_*SECRET*)", "A02 Misconfiguration / A04",
    /VITE_\w*(SECRET|PRIVATE|PASSWORD)\w*\s*=/i.test(feEnv) || /sk_live_/.test(fe + feEnv), "static check of frontend/.env and src");
  const beEnv = read("backend", ".env");
  record("V15", "Real secrets committed in the repo (backend/.env)", "A02 Security Misconfiguration",
    /AWS_SECRET_ACCESS_KEY|JWT_SECRET=/.test(beEnv), "static check of backend/.env");
  const beSrc = walk(path.join(SRC, "backend", "src")).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  record("V16", "Passwords hashed with fast, unsalted MD5", "A04 Cryptographic Failures",
    /createHash\(\s*["']md5["']\s*\)/.test(beSrc), "static check of backend/src");
  record("V17", "Source maps published in production build", "A02 Security Misconfiguration",
    /sourcemap:\s*true/.test(read("frontend", "vite.config.js")), "static check of vite.config.js");

  // ---------- V18 brute force (LAST: it triggers rate limiting) ----------
  let blocked = false;
  for (let i = 0; i < 25; i++) {
    const r = await login("brute_victim", "guess" + i);
    if (r.status === 429) { blocked = true; break; }
  }
  record("V18", "No rate limiting: 25 password guesses in a row are accepted", "A07 Authentication Failures", !blocked, blocked ? "blocked with HTTP 429" : "never blocked");

  // ---------- report ----------
  const line = "-".repeat(100);
  console.log(`\nTarget: ${BASE}   Source: ${SRC}\n${line}`);
  for (const r of results) {
    console.log(`${r.open ? "OPEN   " : "CLOSED "} ${r.id}  ${r.title}`);
    console.log(`          ${r.owasp}  |  ${r.detail}`);
  }
  console.log(line);
  console.log("Sanity checks (the app must still work):");
  for (const [name, ok] of sanity) console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}`);
  const open = results.filter((r) => r.open).length;
  const broken = sanity.filter(([, ok]) => !ok).length;
  console.log(line);
  console.log(`Score: ${results.length - open}/${results.length} vulnerabilities closed, ${broken === 0 ? "app still works" : broken + " sanity check(s) FAILING - your fix broke something"}`);
  process.exit(open === 0 && broken === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(2); });
