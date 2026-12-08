# Student Worksheet: Break It, Fix It, Prove It

Team name: ____________________   Members: ______________________________

Target: CampusShop — your own local copy at http://localhost:3001, or the workshop sandbox (URL given during the session; the demo accounts are shown on its login page).

## Rules

1. Attack only your local copy or the workshop sandbox. Never test other people's systems.
2. Write evidence for every finding: the request you sent and the response you got (or a screenshot).
3. Fixed means `node verify.mjs` shows the check as closed, not "I think it is fixed".
4. Clean up after yourself: delete the reviews you post (Delete button) — the sandbox is shared with the whole class.

## Quick start

```bash
cd app && npm run install:all && npm run build && npm start
# new terminal
cd verify && node verify.mjs
```

Demo users: `alice / alice123`, `bob / bob123`. Admin is secret (find a way in).

## Phase A: Scanner findings (30 minutes)

Run at least three tools from the runbook (`03-tools-runbook.md`) and fill in:

| Tool | Command used | Number of findings | Most interesting finding | Real or false positive? |
|---|---|---|---|---|
| ZAP | | | | |
| npm audit | | | | |
| Gitleaks | | | | |
| Semgrep | | | | |

Question: which obvious problems did the scanners NOT report? (Fill in after Phase B.)

## Phase B: Manual exploitation (40 minutes)

Difficulty: E = 5 points, M = 10 points, H = 15 points. **Every** team that reports a finding with evidence **and** a one-sentence root cause gets full points. Bonus: +5 for helping another team, +10 for finding something not in the answer key. **Core set: V01–V06, V08, V13.** The remaining ten are stretch goals.

| ID | Area | What to try | Hint | Level | Evidence / done |
|---|---|---|---|---|---|
| V01 | Login | Log in as admin without knowing the password | What does a single quote do to a SQL string? | E | |
| V02 | Search | Make the search return products that do not match | Try `' OR 1=1--` in the API query | M | |
| V03 | Orders | Read an order that is not yours | Look at the numeric id in `/api/orders/:id` | E | |
| V04 | Admin | Call the admin API as a normal user | The page is hidden in React, but is the API protected? | E | |
| V05 | Register | Become admin when creating an account | Add a field to the registration JSON | M | |
| V06 | JWT | Forge a token for admin | Decode the token on jwt.io. Is the secret guessable? | H | |
| V07 | JWT | Does a login token ever expire? | Decode the payload and look for `exp` | E | |
| V08 | Files | Read a file outside the files folder | `../` in the file name | M | |
| V09 | Debug | Find a leftover endpoint that leaks server data | Common paths: `/api/debug/...` | E | |
| V10 | Headers | Which security headers are missing? | `curl -I` or the DevTools Network tab | E | |
| V11 | CORS | Can any website call the API from the browser? | Look at `Access-Control-Allow-Origin` | M | |
| V12 | Errors | Make the server show an internal error with details | Send a malformed request | E | |
| V13 | XSS | Run JavaScript through the search box and through a product review | Try `<img src=x onerror=alert(1)>` | M | |
| V14 | Secrets | Find a secret key in the JavaScript delivered to the browser | DevTools, Sources tab, search `sk_live` | E | |
| V15 | Secrets | Find real credentials committed in the repo | Look at files that start with a dot | E | |
| V16 | Crypto | How are passwords stored? Crack one hash | The hash is 32 hex characters. Which algorithm? | M | |
| V17 | Build | Can anyone download the original React source? | Look for `.map` files | E | |
| V18 | Brute force | Can you guess passwords forever? | Try 25 wrong logins in a row | E | |

## Phase C: Fix (40 minutes)

Write the root cause in one sentence **before** you edit anything. Use the patterns in `docs/05-fix-recipes.md` (patterns, not full solutions).

Priority order: first anything that gives an attacker access or data (V01-V06, V08), then secrets (V14, V15, V09), then hardening (V10-V13, V16-V18). If you touch `frontend/src/`, rebuild (`npm run build`) and restart before verifying.

For each fix, record: file, the change in one sentence, and the verify result.

| ID | File and line | Fix (one sentence) | verify.mjs says closed? |
|---|---|---|---|
| | | | |

Useful patterns (not full solutions):
- Parameterized queries: `db.prepare("... WHERE name = ?")` and pass values separately.
- Authorization checks live on the server, on every route, and compare the user in the token with the owner of the data.
- Never trust the client for roles or ids; read them from the database or the verified token.
- Secrets live in environment variables, never in the repo and never in `VITE_*` variables.
- Use a dependency that is maintained: `npm audit`, then update.

## Phase D: Re-verify (15 minutes)

1. Restart the app and run `node verify.mjs`. Score before: ___/18. Score after: ___/18.
2. Re-run ZAP and Semgrep. What changed?
3. Which risk remains even if the score is 18/18? (Think: untested routes, business logic, dependencies, deployment.)

## PFE security checklist (take this home)

Authentication and access
- [ ] Passwords hashed with bcrypt or argon2, never MD5 or SHA-1
- [ ] Sessions or tokens expire, secrets are long and random
- [ ] Every endpoint checks authentication AND authorization on the server
- [ ] Users can only reach their own data (test with two accounts)

Input and output
- [ ] All SQL uses parameters
- [ ] No `dangerouslySetInnerHTML`, `innerHTML` or `eval` with user data
- [ ] File names and paths from users are validated against an allow-list
- [ ] Inputs validated for type, length and range

Configuration
- [ ] Secrets only in environment variables, `.env` in `.gitignore`, `.env.example` committed
- [ ] Security headers set (helmet), CORS restricted to your own front end
- [ ] Debug endpoints and verbose errors off in production
- [ ] Rate limiting on login and other sensitive routes
- [ ] Source maps not published

Supply chain and process
- [ ] `npm audit` clean or consciously triaged
- [ ] Gitleaks and Semgrep in CI before every merge
- [ ] AI-generated code reviewed like any other code
- [ ] A short "security" chapter in the PFE report: threats, tests, fixes, residual risks

## Team scoreboard

| Team | Found (points) | Fixed (x5) | Root cause (x2) | Helped (x5) | Bonus | Total |
|---|---|---|---|---|---|---|
| | | | | | | |
