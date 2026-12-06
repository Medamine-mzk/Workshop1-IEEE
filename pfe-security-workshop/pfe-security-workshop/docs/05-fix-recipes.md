# Fix Recipe Cards — patterns, not answers

Use a card **only after** you have written the evidence and a one-sentence root cause for the finding. The cards give the pattern, not the finished code. Your instructor keeps `solution/` with the full reference implementation.

Workflow for every fix:

1. Write: "The root cause is ______."
2. Find the card below and change **your own copy** in `app/`.
3. If you touched `frontend/src/`, run `npm run build` again.
4. Restart the server and run `node verify.mjs` with `SRC` pointing at your copy.
5. All sanity checks must still PASS. A fix that breaks the shop is not a fix.

---

## A. SQL injection — V01 (login), V02 (search)

**Symptom:** a quote in input changes the query; `admin'--` logs in; `OR 1=1--` returns all products.
**Root cause:** user text is concatenated into the SQL string.
**Pattern**

```js
// BEFORE: `SELECT * FROM users WHERE username = '${username}'`
// AFTER: placeholders; values are passed separately
const user = all("SELECT * FROM users WHERE username = ?", [username])[0];
const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
```

For `LIKE`, put the `%` wildcards in the **parameter**, not in the SQL template.
**Common mistake:** parameterizing the username but still interpolating the password hash.
**Closed when:** verify V01 and V02 report CLOSED and login with real credentials still works.

## B. Broken ownership / IDOR — V03

**Symptom:** Alice can open Bob's order by changing the id in the URL.
**Root cause:** the query filters by id only; it never checks who owns the row.
**Pattern:** add the owner to the query (`WHERE id = ? AND user_id = ?`), using `req.user.id` from the verified token. Return **404** so an attacker cannot tell whether the id exists.
**Common mistake:** checking ownership in React. The API is the boundary.
**Closed when:** Alice gets 404 on Bob's order but 200 on her own (sanity check).

## C. Missing role check — V04

**Symptom:** a normal user's token reaches `/api/admin/users` and gets password hashes.
**Root cause:** the route only checks "logged in", not "which role".
**Pattern:** a server-side `requireRole("admin")` middleware on admin routes; select only the columns you actually need (never `password`).
**Common mistake:** hiding the Admin link in the UI and calling that access control.
**Closed when:** V04 CLOSED and a real admin can still list users.

## D. Mass assignment — V05

**Symptom:** registering with `{"role":"admin"}` creates an admin.
**Root cause:** the handler copies client-controlled fields into the database row.
**Pattern:** allow-list the fields you accept (`username`, `password`, `email`); set `role` to `"user"` yourself. Validate type, length and format.
**Common mistake:** deleting the field from the frontend form — the attacker sends raw JSON anyway.
**Closed when:** the new account's role is `user`.

## E. Secrets in the browser and in git — V14, V15

**Symptom:** `sk_live…` in the built bundle; AWS-style keys in `backend/.env`.
**Root cause:** anything prefixed `VITE_` is embedded in public JavaScript; `.env` was committed.
**Pattern:** keep secrets server-side in environment variables; commit only `.env.example`; add `.env` to `.gitignore`; **rotate** any secret that was ever committed (deleting a file does not remove it from git history).
**Common mistake:** renaming the variable but leaving it in the frontend.
**Closed when:** V14 and V15 CLOSED; Gitleaks reports 0 leaks.

## F. Weak or eternal JWTs — V06, V07

**Symptom:** a token signed with `secret123` grants admin; the payload has no `exp`.
**Root cause:** guessable secret, no expiry, role trusted from the token.
**Pattern:** long random secret from the environment (fail or generate a random one at startup if missing), `expiresIn: "1h"`, pin `algorithms: ["HS256"]`, and re-read the user's role from the database on every request.
**Common mistake:** only changing `.env` but leaving the hard-coded fallback in the code.
**Closed when:** the forged token gets 401 and `exp` is present.

## G. Path traversal — V08

**Symptom:** `GET /api/files?name=../.env` prints the server's secrets.
**Root cause:** user input is joined to a directory path and read directly.
**Pattern:** allow-list file names (`^[\w.-]+\.txt$`), `path.resolve()` the result, and confirm it still starts with the files directory.
**Common mistake:** blocking only the literal string `../` (encoded and absolute variants exist).
**Closed when:** `../.env` returns 404 but `invoice-1.txt` still downloads.

## H. Debug endpoints and verbose errors — V09, V12

**Symptom:** `/api/debug/env` dumps `process.env`; malformed JSON returns a stack trace.
**Root cause:** developer conveniences left in production code.
**Pattern:** delete debug routes; send a generic message to the client and log details on the server, with a request id for correlation.
**Common mistake:** returning a shorter error message that still includes the SQL query.
**Closed when:** V09 and V12 CLOSED.

## I. Headers and CORS — V10, V11

**Symptom:** no CSP, no `nosniff`, no clickjacking protection, `X-Powered-By: Express`, `Access-Control-Allow-Origin: *`.
**Root cause:** framework defaults left untouched.
**Pattern:** `helmet()`, `app.disable("x-powered-by")`, and an origin allow-list from the environment (`cors({ origin: ALLOWED_ORIGINS })`). Enable HSTS only behind HTTPS.
**Common mistake:** setting CORS to the frontend URL but forgetting credentials/preflight behavior.
**Closed when:** V10 and V11 CLOSED and the React app still loads.

## J. Cross-site scripting — V13

**Symptom:** `<img src=x onerror=...>` executes in search results and in a review, and steals the token from `localStorage`.
**Root cause:** user data is rendered as raw HTML (`dangerouslySetInnerHTML`).
**Pattern:** render text — React escapes it by default. If HTML is genuinely required, sanitize with DOMPurify, add a CSP, and limit length on the server.
**Common mistake:** escaping on input only; stored data still renders raw later.
**Closed when:** V13 CLOSED and the XSS browser test reports no execution.

## K. Password hashing — V16

**Symptom:** hashes are 32 hex characters and crack instantly on a public lookup site.
**Root cause:** fast, unsalted MD5.
**Pattern:** use `bcryptjs` (cost 10–12) or argon2 with a per-user salt. Compare in constant time; optionally re-hash on successful login to migrate old accounts.
**Common mistake:** adding a salt but keeping MD5.
**Closed when:** V16 CLOSED and demo logins still work.

## L. Source maps — V17

**Symptom**: a `.map` file lets anyone read your original React source.
**Root cause:** `sourcemap: true` in the production build config.
**Pattern:** `sourcemap: false` for production (or upload maps privately to an error tracker).
**Closed when:** V17 CLOSED after a fresh `npm run build`.

## M. Brute force — V18

**Symptom:** 25 wrong passwords are all accepted.
**Root cause:** no throttling on the login route.
**Pattern:** rate limit by IP **and** username (e.g. 10 failures/minute), return 429, log the event; consider lockout and MFA.
**Common mistake:** a global limiter that locks out every student sharing one lab IP.
**Closed when:** V18 CLOSED — HTTP 429 after the limit.

## N. Supply chain (not a numbered check)

`npm audit` findings are triage, not a to-do list: **reachable in production + high severity first**. Dev-server-only advisories can wait for a planned major upgrade. Never blindly run `npm audit fix --force`; review the diff.

## O. Proving the fix

`verify.mjs` runs V01–V12 and V18 as live HTTP requests; V13–V17 read **source files**, so `SRC` must point at the folder you actually fixed and the frontend must be rebuilt. V18 runs last because it trips the rate limiter. Exit code 0 means all 18 checks are closed **and** the app still works.
