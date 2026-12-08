# Answer Key (Instructor Only)

Do not distribute. Line numbers refer to `app/` and may shift if the code is edited; the `solution/` folder has `FIX Vnn` comments at every change.

OWASP category labels follow [OWASP Top 10:2025](https://top10.owasp.org/2025/). API-specific items map to the [OWASP API Security Top 10 2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/).

| ID | Vulnerability | Where | Exploit | Fix | OWASP |
|---|---|---|---|---|---|
| V01 | SQL injection in login | `backend/src/server.js` login route | username `admin'--`, any password | Parameterized query; compare password hash in code | A05 |
| V02 | SQL injection in search | `GET /api/products?q=` | `q=zzzz' OR 1=1--`; or sqlmap `-p q --dbms=sqlite` | Parameterized `LIKE ?` with wildcards added in code | A05 |
| V03 | IDOR on orders | `GET /api/orders/:id` | Alice requests Bob's order id | Check `order.user_id === req.user.id` (or admin); return 404 otherwise | A01 / API1 |
| V04 | Admin API without role check | `GET /api/admin/users` | Normal user token returns all users and hashes | `requireRole("admin")` middleware; never select password hashes | A01 / API5 |
| V05 | Mass assignment | `POST /api/auth/register` | Add `"role":"admin"` to JSON | Ignore client role; set `user`; allow-list accepted fields | A01 / API3 |
| V06 | Weak, hardcoded JWT secret | `JWT_SECRET=secret123` fallback and `.env` | Decode token, sign `{role:"admin"}` with `secret123` | Long random secret from environment, fail or random at start if missing; pin `HS256` | A04, A07 |
| V07 | JWT never expires | `jwt.sign` without options | Payload has no `exp` | `expiresIn: "1h"`, verify with `algorithms:["HS256"]`; consider refresh tokens | A07 |
| V08 | Path traversal | `GET /api/files?name=` | `name=../.env` reveals secrets | Allow-list of file names, `path.resolve` and prefix check | A01 |
| V09 | Debug endpoint | `GET /api/debug/env` | Dumps `process.env` | Delete it; use a debug flag off in production, never expose env | A02 |
| V10 | Missing headers, fingerprint | all responses | No CSP, X-Frame-Options, etc.; `X-Powered-By: Express` | `helmet()` (HSTS only over HTTPS in production); `app.disable("x-powered-by")` | A02 |
| V11 | CORS allows all origins | `app.use(cors())` | `Access-Control-Allow-Origin: *` | Allow-list of origins from env | A02 |
| V12 | Stack traces leaked | error handler | Malformed JSON body returns stack | Generic message plus request id; log the detail on the server | A10 |
| V13 | XSS (reflected and stored) | `Products.jsx`, `Product.jsx` use `dangerouslySetInnerHTML` | `/?q=<img src=x onerror=alert(1)>`; review body `<img src=x onerror=...localStorage.getItem('token')>` steals the token | Render as text (React escapes by default); if HTML is required, sanitize with DOMPurify; add CSP; validate length server-side | A05 |
| V14 | Secret in public bundle | `frontend/.env` `VITE_ANALYTICS_SECRET_KEY` | Search the built JS for `sk_live` | Anything `VITE_*` is public: remove; keep secrets on the server | A02 |
| V15 | Secrets committed | `backend/.env` | `git log`, Gitleaks | Remove, rotate (assume leaked), `.gitignore`, `.env.example`, history rewrite if real | A02 |
| V16 | Unsalted MD5 passwords | `db.js` | Hashes cracked on any online lookup or hashcat; admin hash `0192023a7bbd73250516f069df18b500` is `admin123` | bcrypt (cost 10-12) or argon2; re-hash on login for migration | A04 |
| V17 | Source maps published | `vite.config.js` `sourcemap: true` | Download `.map` file, read original source | `sourcemap: false` in production (or upload privately to error tracker) | A02 |
| V18 | No rate limiting | login | 25 guesses accepted | `express-rate-limit` keyed by IP plus username, lockout or progressive delay, optional MFA | A07 |

Supply-chain finding (not a numbered check, but the biggest scanner win): `npm audit` reports 9 vulnerabilities in the backend (6 high) and 5 in the frontend (4 high) of the vulnerable app because of old Express, lodash, jsonwebtoken, and Vite versions. The solution updates them and ends with 0 backend vulnerabilities and 2 development-server-only advisories in the frontend (Vite/esbuild; the fix requires a major Vite upgrade needing Node 20.19 or newer). Use these as a triage lesson: is it reachable in production? Dev-only means a lower priority, not "ignore".

## What the tools actually found (validation run)

| Tool | Found | Missed |
|---|---|---|
| ZAP quick scan (spider, passive) | Missing CSP, clickjacking protection, X-Content-Type-Options, X-Powered-By, cross-domain misconfiguration | All logic flaws, SQLi, XSS, IDOR |
| ZAP Automation plan (OpenAPI import, auth token, active scan) | Path traversal (High) plus header issues | SQLi, IDOR, admin API, mass assignment, weak JWT, debug endpoint, XSS |
| sqlmap | Boolean-blind and UNION SQL injection in `q`; dumped users with MD5 hashes | Everything that is not SQL injection |
| Gitleaks | 4 leaks: Stripe-style key in frontend `.env` and in the built bundle, generic API key and AWS-style key in backend `.env` | Weak JWT secret (short, not secret-pattern), logic flaws |
| Semgrep `p/expressjs` | Both SQL injections (tainted SQL strings) | XSS sink, MD5, JWT issues, CORS |
| Semgrep `p/default`, `p/secrets` | Fake AWS and Stripe keys | Same as above |
| Semgrep custom rules (`tools/semgrep/workshop-rules.yml`) | 12 findings: MD5, JWT fallback secret and no expiry, open CORS, stack leaks, path join, dangerouslySetInnerHTML (2 sinks), 2 SQLi via expressjs pack | Business logic: IDOR, role checks |
| npm audit | 9 backend and 5 frontend dependency vulnerabilities | Everything in first-party code |
| verify.mjs | 18 of 18 by design (it is built on the same list) | Anything not in the list |

These come from one sandbox run (ZAP desktop 2.17.1, not Docker). Results will vary slightly by tool version and by ZAP configuration, so run your own rehearsal and update this table.

> Added since the first edition: a `DELETE` endpoint for reviews (`/api/products/:id/reviews/:reviewId`, author-or-admin, wired to a Delete button). It is implemented **securely on purpose** — the demo uses it to show that a planted payload can be cleaned up ("you control the bug you planted").

## Discussion questions

1. Why did ZAP not find the SQL injection although it is the classic scanner target? (Single-page app: the API is only found through the OpenAPI file; the injection rule needs a response difference; authentication and parameter discovery matter.)
2. Why can a scanner never find an IDOR? (It does not know who owns what. Only a human or a two-user test can.)
3. Is `18/18` secure? No: it means these 18 specific issues are closed. Untested areas: business logic (negative quantities, coupon abuse), CSRF if cookies are used, file uploads, logging and alerting, deployment (TLS, firewall), backups.
4. Rotating secrets: why is deleting `.env` from the repo not enough? (Git history, forks, clones.)
5. Where would you add these checks in CI? (Gitleaks and Semgrep on pull request, `npm audit` weekly, ZAP baseline against a staging deployment.)

## Residual risks left in `solution/`

- Frontend stores the JWT in `localStorage`; an XSS bug anywhere would still expose it. Production-grade alternative: `HttpOnly`, `Secure`, `SameSite` cookies plus CSRF protection.
- In-memory rate limit state resets on restart and does not scale across instances (use Redis).
- No MFA, no account lockout notification, no password-strength policy beyond length.
- HSTS and `upgrade-insecure-requests` only enabled when `NODE_ENV=production` because the workshop runs on HTTP.
- No audit log retention, no alerting; only console security events.
