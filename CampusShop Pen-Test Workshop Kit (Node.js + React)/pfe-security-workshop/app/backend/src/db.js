// Tiny SQLite layer (sql.js = pure JS/WASM, in-memory, re-seeded at every start).
import initSqlJs from "sql.js";
import crypto from "node:crypto";

export const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");

const SQL = await initSqlJs();
export const db = new SQL.Database();

// Run a query. `params` is optional (used by safe code).
export function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}
export function run(sql, params = []) {
  db.run(sql, params);
  return all("SELECT last_insert_rowid() AS id")[0].id;
}

db.run(`
CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'user', email TEXT);
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, description TEXT, price REAL);
CREATE TABLE reviews (id INTEGER PRIMARY KEY, product_id INTEGER, author TEXT, body TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INTEGER, product_id INTEGER, address TEXT, card_last4 TEXT);
`);

export function seed(hash) {
  run("INSERT INTO users (username,password,role,email) VALUES (?,?,?,?)", ["admin", hash("admin123"), "admin", "admin@campusshop.tn"]);
  run("INSERT INTO users (username,password,role,email) VALUES (?,?,?,?)", ["alice", hash("alice123"), "user", "alice@student.tn"]);
  run("INSERT INTO users (username,password,role,email) VALUES (?,?,?,?)", ["bob", hash("bob123"), "user", "bob@student.tn"]);
  const products = [
    ["IEEE Club Hoodie", "Warm hoodie with the club logo.", 45],
    ["Arduino Starter Kit", "Everything for your first IoT project.", 60],
    ["Mechanical Keyboard", "Blue switches. Your neighbours will hate it.", 85],
    ["USB-C Hub", "7-in-1 hub for your laptop.", 30],
    ["Raspberry Pi 5", "Single-board computer, 8 GB.", 120],
    ["Rubber Duck", "For debugging. Very effective.", 5],
  ];
  products.forEach((p) => run("INSERT INTO products (name,description,price) VALUES (?,?,?)", p));
  run("INSERT INTO reviews (product_id,author,body) VALUES (?,?,?)", [6, "bob", "Solved my segfault in 5 minutes."]);
  run("INSERT INTO orders (user_id,product_id,address,card_last4) VALUES (?,?,?,?)", [2, 1, "12 Rue de Hammamet, Nabeul", "4242"]);
  run("INSERT INTO orders (user_id,product_id,address,card_last4) VALUES (?,?,?,?)", [3, 2, "5 Avenue Habib Bourguiba, Tunis", "1881"]);
  run("INSERT INTO orders (user_id,product_id,address,card_last4) VALUES (?,?,?,?)", [1, 5, "HQ, Campus Admin Building", "0005"]);
}
