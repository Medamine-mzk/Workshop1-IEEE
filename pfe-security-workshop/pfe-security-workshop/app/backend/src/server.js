// CampusShop API - INTENTIONALLY VULNERABLE. For the IEEE security workshop only.
// Never deploy this code. Never reuse these patterns.
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import _ from "lodash";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { all, run, seed, md5 } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

// --- tiny .env loader (reads secrets that are committed in the repo) ---
if (fs.existsSync(path.join(ROOT, ".env"))) {
  for (const line of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const PORT = process.env.PORT || 3001;
// Loopback by default: the deliberately vulnerable app must not be reachable from other lab machines.
// Set HOST=0.0.0.0 only for a controlled demo (e.g. ZAP running in a container on another host).
const HOST = process.env.HOST || "127.0.0.1";
const JWT_SECRET = process.env.JWT_SECRET || "secret123";

seed(md5);

const app = express();
app.use(cors());                 // allows ANY website to call the API
app.use(express.json());

// ---------- helpers ----------
function auth(req, res, next) {
  const h = req.headers.authorization || "";
  try {
    req.user = jwt.verify(h.replace("Bearer ", ""), JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: "Not authenticated", details: e.message });
  }
}

// ---------- auth ----------
app.post("/api/auth/register", (req, res) => {
  const { username, password, email, role } = req.body;       // role comes from the client!
  try {
    const id = run("INSERT INTO users (username,password,role,email) VALUES (?,?,?,?)", [
      username, md5(password), role || "user", email || "",
    ]);
    res.status(201).json({ id, username, role: role || "user" });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  // String concatenation straight into SQL
  const sql = `SELECT * FROM users WHERE username = '${username}' AND password = '${md5(password || "")}'`;
  try {
    const user = all(sql)[0];
    if (!user) return res.status(401).json({ error: "Invalid credentials" });
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET); // no expiry
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  } catch (e) {
    res.status(500).json({ error: e.message, stack: e.stack, query: sql });
  }
});

// ---------- products & reviews ----------
app.get("/api/products", (req, res) => {
  const q = req.query.q || "";
  try {
    const rows = all(`SELECT * FROM products WHERE name LIKE '%${q}%' OR description LIKE '%${q}%'`);
    res.json(_.sortBy(rows, "name"));
  } catch (e) {
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

app.get("/api/products/:id", (req, res) => {
  const p = all("SELECT * FROM products WHERE id = ?", [req.params.id])[0];
  if (!p) return res.status(404).json({ error: "Not found" });
  res.json({ ...p, reviews: all("SELECT * FROM reviews WHERE product_id = ?", [req.params.id]) });
});

app.post("/api/products/:id/reviews", auth, (req, res) => {
  // body is stored exactly as received (HTML included)
  run("INSERT INTO reviews (product_id,author,body) VALUES (?,?,?)", [req.params.id, req.user.username, req.body.body]);
  res.status(201).json({ ok: true });
});

app.delete("/api/products/:id/reviews/:reviewId", auth, (req, res) => {
  // the one check this endpoint gets right: only the author (or an admin) can delete
  const r = all("SELECT * FROM reviews WHERE id = ?", [req.params.reviewId])[0];
  if (!r) return res.status(404).json({ error: "Not found" });
  if (r.author !== req.user.username && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only the author can delete their review" });
  }
  run("DELETE FROM reviews WHERE id = ?", [req.params.reviewId]);
  res.json({ ok: true });
});

// ---------- orders ----------
app.get("/api/orders", auth, (req, res) => {
  res.json(all("SELECT * FROM orders WHERE user_id = ?", [req.user.id]));
});

app.get("/api/orders/:id", auth, (req, res) => {
  // any logged-in user can read any order
  const o = all("SELECT * FROM orders WHERE id = ?", [req.params.id])[0];
  if (!o) return res.status(404).json({ error: "Not found" });
  res.json(o);
});

// ---------- admin ----------
app.get("/api/admin/users", auth, (req, res) => {
  // "admin" page is only hidden in the React UI - the API never checks the role
  res.json(all("SELECT * FROM users"));
});

// ---------- files (invoices, product sheets) ----------
app.get("/api/files", (req, res) => {
  const file = path.join(ROOT, "files", String(req.query.name || ""));
  try {
    res.type("text/plain").send(fs.readFileSync(file, "utf8"));
  } catch (e) {
    res.status(404).json({ error: e.message });
  }
});

// ---------- leftover debug endpoint ----------
app.get("/api/debug/env", (req, res) => {
  res.json({ env: process.env, cwd: process.cwd(), node: process.version });
});

// ---------- serve the built React app (npm run build) ----------
const dist = path.join(ROOT, "..", "frontend", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, "index.html")));
}

// ---------- error handler: leaks the stack trace ----------
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message, stack: err.stack });
});

app.listen(PORT, HOST, () => console.log(`CampusShop (VULNERABLE) listening on http://${HOST}:${PORT}`));
