# Pen-Test Your Own App: CampusShop Workshop Kit

A 3-hour hands-on workshop for IEEE club members preparing their final-year project (PFE).
Core message: a working application is not the end of the story. It must also be secure.

Students receive a small but realistic Node.js + React web shop with 18 planted vulnerabilities. They run it locally, attack it with free tools (ZAP, sqlmap, Semgrep, Gitleaks, npm audit, browser DevTools), fix the code, and prove the fixes with an automated verification script that goes from 0/18 to 18/18.

## What is inside

| Folder / file | Purpose |
|---|---|
| `app/` | CampusShop, the intentionally VULNERABLE app (Express API + React/Vite SPA). Give this to students. |
| `solution/` | Secured reference version with `FIX Vnn` comments. Keep it hidden until the fix phase ends. |
| `verify/verify.mjs` | Scoreboard: 18 checks (V01-V18) plus sanity checks. Run it before and after fixing. |
| `verify/xss_browser_test.py` | Optional real-browser proof that the XSS payloads execute (needs Playwright). |
| `tools/zap/` | OpenAPI file and ZAP Automation Framework plan. |
| `tools/semgrep/workshop-rules.yml` | 7 custom Semgrep rules for the planted code smells. |
| `docs/01-instructor-guide.md` | Minute-by-minute 3-hour agenda, room setup, facilitation tips. |
| `docs/02-student-worksheet.md` | Printable findings sheet, hints, team scoring. |
| `docs/03-tools-runbook.md` | Copy-paste commands for every tool, with honest notes on what each tool misses. |
| `docs/04-answer-key.md` | Instructor only: every vulnerability, exploit, fix, and discussion point. |

## Quick start (instructor and students)

Requirements: Node.js 20 or newer, npm, Git. Optional: Docker (for ZAP), Python 3 (for Semgrep and sqlmap).

```bash
cd app
npm run install:all     # installs backend + frontend dependencies
npm run build           # builds the React front end
npm start               # http://localhost:3001  (API + React on one origin)
```

Demo accounts: `admin / admin123`, `alice / alice123`, `bob / bob123`. The database is in memory and resets at every restart.

Scoreboard, in a second terminal:

```bash
cd verify
node verify.mjs                          # against the vulnerable app (expect 0/18 closed)
# To check a fixed copy: start that copy (port 3001) and point SRC at its folder
SRC=../solution node verify.mjs          # reference solution, expect 18/18
```

On Windows PowerShell use `$env:SRC="../solution"; node verify.mjs`. To check a student's fixed copy, point `SRC` at their folder and `BASE_URL` at the port where it runs.

## Safety rules

- Every secret in this kit (AWS keys, Stripe key, JWT secret) is fake. Never reuse them.
- Never deploy `app/`. It is deliberately insecure. Bind it to localhost only.
- Only attack the workshop app. Attacking systems you do not own is illegal; in Tunisia, illegal access is punishable under Decree-law 2022-54 (Art. 16: 3 months to 1 year and a fine of 10,000 dinars) per the [official text](https://rm.coe.int/decret-loi-n-2022-54-du-13-septembre-2022-relatif-a-la-lutte-contre-le/1680adf141). This is information, not legal advice.
- If you host the repository on GitHub, push protection may block the fake secrets. Distribute the kit as a zip file or allow-list the fake values.

## Validated results (instructor sandbox)

- Vulnerable app: 0 of 18 checks closed. Solution: 18 of 18 closed. All sanity checks pass on both.
- Real browser (Chromium via Playwright): reflected and stored XSS execute on `app/` and the stored payload steals the login token; neither executes on `solution/`.
- Semgrep custom rules: 12 findings on `app/`, 0 on `solution/`.
- Details of every tool run are in `docs/03-tools-runbook.md`.
