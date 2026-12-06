# Tools Runbook (student version)

Commands only — no expected results, so you discover them yourself. Run everything against **your own** copy at `http://localhost:3001`. Fill in the tables in `02-student-worksheet.md`.

Start the target:

```bash
cd app && npm run install:all && npm run build && npm start
```

The in-memory database resets on restart, so noisy scanners do no lasting harm.

## Tool 1 — Browser DevTools (always first)

- **Network tab:** requests to `/api/...`, the `Authorization: Bearer` header, response headers.
- **Application → Local Storage:** where the login token lives.
- **Sources → Ctrl+Shift+F:** search for `sk_live`, `secret`, `.map`.
- Copy a token and decode it on jwt.io.

## Tool 2 — npm audit (dependencies)

```bash
cd app/backend  && npm audit
cd ../frontend  && npm audit
```

Record: number of findings, severity, and whether the dependency is used in production or only by the dev server.

## Tool 3 — Gitleaks (secrets in files and git history)

```bash
gitleaks dir app
gitleaks git .        # if your copy is a git repo
```

## Tool 4 — Semgrep (source code)

```bash
semgrep scan --config p/expressjs --metrics=off app
semgrep scan --config p/default --config p/secrets --metrics=off app
semgrep scan --config tools/semgrep/workshop-rules.yml --config p/expressjs --metrics=off app
```

Run outside a git repository, or add `--no-git-ignore`, so untracked files are scanned too. You may write one extra rule of your own in `workshop-rules.yml`.

## Tool 5 — OWASP ZAP (DAST)

Baseline (safe, 2–3 min):

```bash
docker run --rm --network host -v "$(pwd):/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://localhost:3001 -r baseline.html
# Windows / macOS Docker Desktop: use host.docker.internal instead of localhost, drop --network host
```

Automation plan (OpenAPI + authenticated active scan — sends real attack payloads):

```bash
cd tools/zap
export ZAP_TOKEN=$(curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"alice123"}' | python -c "import sys,json;print(json.load(sys.stdin)['token'])")
docker run --rm --network host -e ZAP_TOKEN -v "$(pwd):/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap.sh -cmd -autorun /zap/wrk/zap-plan.yaml
```

No Docker? Install the ZAP desktop app, edit `zap-plan.yaml` to use an absolute path instead of `/zap/wrk/`, then run `zap.bat -cmd -autorun <path>\zap-plan.yaml`.

## Tool 6 — sqlmap (SQL injection)

```bash
sqlmap -u "http://localhost:3001/api/products?q=hoodie" -p q --batch --dbms=sqlite --tables
sqlmap -u "http://localhost:3001/api/products?q=hoodie" -p q --batch --dbms=sqlite -T users --dump
```

## Tool 7 — Proxy / curl for manual tests

Burp Community or ZAP desktop proxy on `127.0.0.1:8080`, built-in browser, then Repeater. Quick curl alternatives (Windows: `curl.exe`, or use Git Bash):

```bash
curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" -d "{\"username\":\"admin'--\",\"password\":\"x\"}"
curl -s "localhost:3001/api/files?name=../.env"
curl -s localhost:3001/api/debug/env
curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" -d "{bad json"
```

## Tool 8 — verify.mjs (scoreboard)

```bash
cd verify && node verify.mjs
```

See `07-verify-card.md` for testing a fixed copy, and `node preflight.mjs` if setup fails.

## Notes for your table

| Tool | What it is good for | What it misses |
|---|---|---|
| ZAP baseline | headers, obvious configuration | anything behind login, logic |
| ZAP automation + OpenAPI | the API surface | authorization logic, many SPA issues |
| sqlmap | confirming SQL injection and its impact | everything else |
| Semgrep | patterns in source code | runtime logic; only what the rules describe |
| Gitleaks | secrets with recognizable patterns | weak secrets that look like normal strings |
| npm audit | known vulnerable libraries | first-party code |
| Human with two accounts | ownership, roles, business logic | needs time and thinking |
| verify.mjs | regression proof | only the 18 written checks |

**The question to answer after Phase B:** which obvious problems did the scanners NOT report? Why?
