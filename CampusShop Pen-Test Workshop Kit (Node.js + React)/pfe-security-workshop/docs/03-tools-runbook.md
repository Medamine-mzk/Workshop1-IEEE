# Tools Runbook

Copy-paste commands for every tool used in the workshop. Everything is free and open source. Run all tools against your local copy only (`http://localhost:3001`).

Start the target first:

```bash
cd app && npm run install:all && npm run build && npm start
```

Tip: the database resets at each restart, so scanners that create thousands of users do no lasting harm.

## 1. Browser DevTools (always first)

- Network tab: watch the requests the React app sends (`/api/...`), the `Authorization: Bearer` header and the response headers.
- Application tab, Local Storage: the login token lives here (so any XSS can steal it).
- Sources tab: press `Ctrl+Shift+F` and search for `sk_live`, `secret`, `.map`. Source maps let you read the original React code.
- Copy a token and paste it on jwt.io to read its payload.

## 2. OWASP ZAP (DAST, the main scanner)

ZAP is free and supports automation and CI; Burp Community has no automated scanner, per this [comparison](https://appsecsanta.com/dast-tools/burp-suite-vs-zap).

### 2a. Baseline scan (2 to 3 minutes, safe)

The [baseline scan](https://www.zaproxy.org/docs/docker/baseline-scan/) spiders for about a minute and runs passive rules only, no attacks.

```bash
# Linux/macOS
docker run --rm --network host -v "$(pwd):/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://localhost:3001 -r baseline.html
# Windows/macOS Docker Desktop: replace localhost with host.docker.internal and drop --network host
docker run --rm -v "${PWD}:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:3001 -r baseline.html
```

Expect: missing CSP, clickjacking protection, `X-Content-Type-Options`, `X-Powered-By` leak.

### 2b. Automation plan (OpenAPI import + authenticated active scan)

React is a single-page app, so a spider alone sees little of the API. Importing the OpenAPI file lets ZAP know the routes. The [ZAP API scan](https://www.zaproxy.org/docs/docker/api-scan/) works the same way but is tuned for APIs and does not look for XSS.

```bash
cd tools/zap
# get a token for an authenticated scan
export ZAP_TOKEN=$(curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"alice123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
docker run --rm --network host -e ZAP_TOKEN -v "$(pwd):/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap.sh -cmd -autorun /zap/wrk/zap-plan.yaml
```

Desktop install instead of Docker: edit `zap-plan.yaml` and replace `/zap/wrk/` with the absolute path of the folder, then run `zap.sh -cmd -autorun <abs-path>/zap-plan.yaml` (`zap.bat` on Windows). The report is written next to the plan.

Expected result in the instructor run: Path Traversal (High) plus header and configuration findings. Not found: SQL injection, IDOR, admin exposure, mass assignment, weak JWT, debug endpoint, XSS. This is the lesson.

Warning: the active scan sends attack payloads and creates many users. Never run it against anything you do not own.

## 3. sqlmap (SQL injection)

```bash
pip install sqlmap     # or: git clone https://github.com/sqlmapproject/sqlmap
sqlmap -u "http://localhost:3001/api/products?q=hoodie" -p q --batch --dbms=sqlite
sqlmap -u "http://localhost:3001/api/products?q=hoodie" -p q --batch --dbms=sqlite --tables
sqlmap -u "http://localhost:3001/api/products?q=hoodie" -p q --batch --dbms=sqlite -T users --dump
```

In the instructor run it found boolean-blind and UNION injection and dumped the `users` table with MD5 hashes. Discuss: the same row dump is available to a real attacker.

## 4. Semgrep (SAST: reads your source code)

Run it on a copy of the folder outside any Git repository, otherwise Semgrep may only scan tracked files.

```bash
pip install semgrep
semgrep scan --config p/expressjs --metrics=off app
semgrep scan --config p/default --config p/secrets --metrics=off app
semgrep scan --config tools/semgrep/workshop-rules.yml --config p/expressjs --metrics=off app
```

Instructor run: the community `p/expressjs` pack caught the two SQL-injection sinks; `p/default` and `p/secrets` caught the fake AWS and Stripe keys; `p/react`, `p/xss`, `p/jwt` and `p/security-audit` caught nothing for the planted XSS, MD5 and JWT issues. The custom rules (`workshop-rules.yml`) add: MD5 password hashing, hardcoded JWT secret fallback, JWT without expiry, open CORS, stack trace in responses, path built from user input, and `dangerouslySetInnerHTML`. Result: 12 findings in `app/`, 0 in `solution/`. Teaching point: a scanner is only as good as its rules; students can write their own rule in a few lines.

## 5. Gitleaks (secrets in code and history)

```bash
# install: https://github.com/gitleaks/gitleaks (binary, brew, or docker)
gitleaks dir app            # scan a folder
gitleaks git .              # scan git history of a repo
```

Instructor run: 4 leaks in `app/` (fake Stripe-style key in `frontend/.env` and in the built bundle, generic API key and AWS-style key in `backend/.env`); none in `solution/`. Reminder: if a real secret was ever pushed, rotate it. Deleting the file does not remove it from history.

## 6. npm audit (dependencies, supply chain)

```bash
cd app/backend  && npm audit
cd ../frontend  && npm audit
npm audit fix            # safe updates; review diffs, do not blindly use --force
```

Instructor run on the vulnerable app: 9 backend (6 high, 3 low) and 5 frontend (4 high, 1 moderate) findings. Supply-chain failures are category A03 in the [OWASP Top 10:2025](https://top10.owasp.org/2025/). Triage rule: reachable in production and high severity first; dev-server-only advisories can wait for a planned major upgrade.

## 7. Burp Suite Community or ZAP desktop as a proxy (manual testing)

1. Start the proxy (Burp default `127.0.0.1:8080`, ZAP default `127.0.0.1:8080`).
2. Use the built-in browser (Burp: Proxy > Open browser; ZAP: Quick Start > Manual Explore).
3. Log in as `alice`, open `/orders`, then in Repeater change `/api/orders/1` to the id of another user's order.
4. Send `POST /api/auth/register` with an extra `"role":"admin"` property.
5. In ZAP use "AJAX Spider" for the React pages; a single-page app is poorly seen by the classic spider, as noted in this [DAST tools comparison](https://codenote.net/en/posts/dast-oss-tools-comparison-devsecops-pipeline/).

Quick curl alternatives:

```bash
curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" -d "{\"username\":\"admin'--\",\"password\":\"x\"}"
curl -s "localhost:3001/api/files?name=../.env"
curl -s localhost:3001/api/debug/env
curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" -d "{bad json"
```

On Windows PowerShell use `curl.exe` and escape quotes or use Git Bash.

## 8. verify.mjs (the scoreboard)

```bash
cd verify
node verify.mjs                                  # target http://localhost:3001, source ../app
BASE_URL=http://localhost:3002 SRC=../my-fixed-copy node verify.mjs
```

V01 to V12 and V18 are runtime tests (HTTP requests); V13 to V17 read the source files and the built bundle, so `SRC` must point at the folder of the server you are testing, and you must rebuild (`npm run build`) and restart after changes. V18 runs last because it triggers the rate limiter. Exit code is non-zero while checks remain open, so it can be used in CI.

Optional browser-level proof of XSS (needs Playwright):

```bash
pip install playwright && playwright install chromium
python verify/xss_browser_test.py http://localhost:3001
```

In the instructor run the script reported that reflected XSS executed and that a stored XSS payload read the token from `localStorage` on the vulnerable app, and that neither happened on the solution.

## 9. Tool summary: what each one is good for

| Need | Tool | Misses |
|---|---|---|
| Quick config and header checks | ZAP baseline | Anything behind login or logic |
| API surface testing | ZAP automation with OpenAPI | Business logic, authorization, many injection types in SPAs |
| SQL injection confirmation and impact | sqlmap | Anything else |
| Source code patterns | Semgrep | Runtime logic, needs rules |
| Leaked secrets | Gitleaks | Weak but non-pattern secrets |
| Known vulnerable libraries | npm audit | First-party code |
| Authorization and logic flaws | Human with two accounts, Burp or curl | Needs time and thinking |
| Regression proof | verify.mjs, CI | Only what is written in it |

A free pipeline combining dependency, secret, and code scanners is described in this [guide to free repo scanners](https://apidog.com/blog/how-to-detect-vulnerabilities-in-your-repo-for-free/).
