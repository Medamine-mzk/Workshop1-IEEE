// CampusShop API - SECURED reference solution for the IEEE security workshop.
// Every change compared to ../../app is marked with "FIX Vnn" (see verify/verify.mjs).
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import _ from "lodash";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { all, run, seed } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const FILES_DIR = path.join(ROOT, "files");

// FIX V15: secrets come from the environment (.env is git-ignored; see .env.example)
if (fs.existsSync(path.join(ROOT, ".env"))) {
  for (const line of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const PORT = process.env.PORT || 3001;
// Loopback by default; override only for a controlled cross-host demo such as ZAP in Docker.
const HOST = process.env.HOST || "127.0.0.1";
// FIX V06: no hard-coded fallback secret; a strong random one is generated if none is configured
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
if (!process.env.JWT_SECRET) console.warn("[warn] JWT_SECRET not set: using a random one (tokens die on restart)");
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").filter(Boolean);

// FIX V16: bcrypt (slow, salted) instead of MD5
const hash = (pw) => bcrypt.hashSync(pw, 10);
seed(hash);
const DUMMY_HASH = hash("dummy-password"); // equalises timing for unknown users

const security = (event, data = {}) => console.log(JSON.stringify({ ts: new Date().toISOString(), event, ...data })); // FIX A09

const app = express();
const prod = process.env.NODE_ENV === "production";
app.use(helmet({                                           // FIX V10: CSP, nosniff, frame protection, no X-Powered-By
  hsts: prod,                                              // HSTS / upgrade-insecure-requests only make sense behind HTTPS
  contentSecurityPolicy: { useDefaults: true, directives: { "upgrade-insecure-requests": prod ? [] : null } },
}));
app.use(cors({ origin: ALLOWED_ORIGINS.length ? ALLOWED_ORIGINS : false })); // FIX V11: explicit allow-list
app.use(express.json({ limit: "10kb" }));

// ---------- helpers ----------
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }); // FIX V06: algorithm pinned
    // FIX V04/V05: the role is read from the database, never trusted from the client
    const user = all("SELECT id, username, role FROM users WHERE id = ?", [payload.id])[0];
    if (!user) throw new Error("unknown user");
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Not authenticated" }); // FIX V12: no internal details
  }
}
const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) {
    security("access_denied", { user: req.user.username, path: req.path });
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
};

// FIX V18: throttle failed logins per IP + username
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${String(req.body?.username || "").toLowerCase()}`,
  handler: (req, res) => {
    security("login_rate_limited", { ip: req.ip, username: req.body?.username });
    res.status(429).json({ error: "Too many attempts, try again later" });
  },
});

// ---------- auth ----------
app.post("/api/auth/register", (req, res) => {
  const { username, password, email } = req.body || {};
  // FIX: input validation + FIX V05: `role` from the request is ignored
  if (!/^[A-Za-z0-9_]{3,30}$/.test(String(username))) return res.status(400).json({ error: "Invalid username" });
  if (typeof password !== "string" || password.length < 8 || password.length > 72)
    return res.status(400).json({ error: "Password must be 8-72 characters" });
  try {
    const id = run("INSERT INTO users (username,password,role,email) VALUES (?,?,?,?)", [
      username, hash(password), "user", String(email || "").slice(0, 100),
    ]);
    res.status(201).json({ id, username, role: "user" });
  } catch {
    res.status(400).json({ error: "Could not create account" });
  }
});

app.post("/api/auth/login", loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string") return res.status(400).json({ error: "Invalid request" });
  // FIX V01: parameterized query
  const user = all("SELECT * FROM users WHERE username = ?", [username])[0];
  const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !ok) {
    security("login_failed", { ip: req.ip, username });
    return res.status(401).json({ error: "Invalid credentials" });
  }
  // FIX V07: short-lived token
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" });
  security("login_ok", { username });
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

// ---------- products & reviews ----------
app.get("/api/products", (req, res) => {
  const q = String(req.query.q || "").slice(0, 100);
  // FIX V02: parameterized query
  const rows = all("SELECT * FROM products WHERE name LIKE ? OR description LIKE ?", [`%${q}%`, `%${q}%`]);
  res.json(_.sortBy(rows, "name"));
});

app.get("/api/products/:id", (req, res) => {
  const p = all("SELECT * FROM products WHERE id = ?", [req.params.id])[0];
  if (!p) return res.status(404).json({ error: "Not found" });
  res.json({ ...p, reviews: all("SELECT * FROM reviews WHERE product_id = ?", [req.params.id]) });
});

app.post("/api/products/:id/reviews", auth, (req, res) => {
  const body = req.body?.body;
  if (typeof body !== "string" || body.trim().length === 0 || body.length > 500)
    return res.status(400).json({ error: "Review must be 1-500 characters" });
  // XSS is fixed where it matters: on output (React renders text, no raw-HTML sinks) + CSP header
  run("INSERT INTO reviews (product_id,author,body) VALUES (?,?,?)", [req.params.id, req.user.username, body]);
  res.status(201).json({ ok: true });
});

// ---------- orders ----------
app.get("/api/orders", auth, (req, res) => {
  res.json(all("SELECT * FROM orders WHERE user_id = ?", [req.user.id]));
});

app.get("/api/orders/:id", auth, (req, res) => {
  // FIX V03: ownership check inside the query (404 hides whether the order exists)
  const o = all("SELECT * FROM orders WHERE id = ? AND user_id = ?", [req.params.id, req.user.id])[0];
  if (!o) return res.status(404).json({ error: "Not found" });
  res.json(o);
});

// ---------- admin ----------
app.get("/api/admin/users", auth, requireRole("admin"), (req, res) => {
  // FIX V04: server-side role check + never return password hashes
  res.json(all("SELECT id, username, role, email FROM users"));
});

// ---------- files ----------
app.get("/api/files", (req, res) => {
  const name = String(req.query.name || "");
  // FIX V08: allow-list the file name AND check the resolved path stays inside FILES_DIR
  const resolved = path.resolve(FILES_DIR, name);
  if (!/^[\w.-]+\.txt$/.test(name) || !resolved.startsWith(FILES_DIR + path.sep) || !fs.existsSync(resolved))
    return res.status(404).json({ error: "Not found" });
  res.type("text/plain").send(fs.readFileSync(resolved, "utf8"));
});

// FIX V09: debug endpoint removed

// ---------- serve the built React app ----------
const dist = path.join(ROOT, "..", "frontend", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, "index.html")));
}

// FIX V12: generic error for the client, details only in server logs
app.use((err, req, res, next) => {
  console.error(JSON.stringify({ ts: new Date().toISOString(), event: "error", message: err.message }));
  const status = err.status && err.status < 500 ? err.status : 500;
  res.status(status).json({ error: status === 500 ? "Internal server error" : "Invalid request" });
});

app.listen(PORT, HOST, () => console.log(`CampusShop (SECURED) listening on http://${HOST}:${PORT}`));
