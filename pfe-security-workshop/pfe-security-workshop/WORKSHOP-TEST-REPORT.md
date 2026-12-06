# CampusShop workshop — local validation report

Reproduced on 2026-12-01 in `C:\Users\medam\Documents\University\Security\workshops\IEEE - W1`, on Windows with **Node 24.13.0 / npm 11.18.0 / Python 3.10.9**. Docker and the ZAP desktop app were **not** installed, so ZAP itself was not executed here — pre-generate that report during your own dry run.

## Feedback loop used

`verify/verify.mjs` is the tight red/green signal: it replays attacks against the running server and statically inspects the source folder pointed to by `SRC`. It exits non-zero while checks remain open.

| Check | Vulnerable `app/` | Secured `solution/` |
|---|---|---|
| `npm ci` + `npm run build` | OK | OK |
| `node verify.mjs` | **0/18 closed**, exit 1 | **18/18 closed**, exit 0 |
| Sanity checks (app still works) | 7/7 PASS | 7/7 PASS |
| `npm audit` (backend) | 9 advisories (6 high, 3 low) | 0 |
| `npm audit` (frontend) | 5 advisories (4 high, 1 moderate) | 2 (Vite/esbuild, dev-server only) |
| Semgrep **custom rules only** | 10 findings | 0 |
| Semgrep **custom + `p/expressjs`** | **12** findings | **0** |
| Gitleaks | 4 leaks (Stripe-style in `.env` and built bundle, AWS-style + generic key in backend `.env`) | 0 |
| sqlmap on `/api/products?q=` | UNION injection confirmed, SQLite, 4 tables | not run (target is deliberately vulnerable only) |
| Browser XSS test (Playwright + Chromium 159) | reflected XSS executes **and** stored XSS steals the token | neither executes |

Semgrep's 12 = 10 custom-rule findings (MD5, hardcoded JWT fallback, JWT without expiry, open CORS, 3× stack leak, path join, 2× `dangerouslySetInnerHTML`) + 2 tainted-SQL findings from `p/expressjs`. **The guide's "12" is correct only when both configs are passed** — this is now written explicitly in the instructor guide and block 7.

## Facts checked against primary sources

OWASP Top 10:2025 (final, Dec 2025), Verizon DBIR 2026 (~31% exploitation as initial access), IBM 2026 ($4.99M), Veracode 2025 GenAI report (45% / XSS 86%), Cole ITiCSE 2022 CTF study (DOI 10.1145/3502718.3524806), Tunisia decree-law 2022-54 art. 16, React/Next.js CVEs and fixed versions — **all accurate**. See `docs/08-ai-claim-check.md` for the source list.

## Gaps found and fixed in this release

1. **Answer key shipped to students.** The single original zip contains `solution/` and `04-answer-key.md`. `pack.ps1` now produces separate student and instructor zips.
2. **App exposed to the whole lab.** Both servers called `app.listen(PORT)` (binds `0.0.0.0`). Now `HOST` defaults to `127.0.0.1`; override only for a controlled cross-host demo.
3. **Semgrep "12" ambiguous.** Clarified that the combined command is required.
4. **Offline setup incomplete.** Original plan covered `node_modules` and ZAP but not the Python tools or Gitleaks. `offline-bundle.zip` now includes all four `node_modules` trees, `gitleaks.exe`, Python requirements and restore commands.
5. **No fixed-copy instructions.** Added `docs/07-verify-card.md` and `verify/preflight.mjs` (Node version, target reachability, source folder, built frontend).
6. **Fix phase too abrupt.** Added `docs/05-fix-recipes.md` (patterns, not answers) and a 5-minute live fix micro-demo in the agenda.
7. **Zero-sum scoring.** Replaced "first team full points, later teams half" with full points + evidence + root cause, plus a "helped another team" bonus.
8. **No French support.** Added `docs/06-glossaire-fr-en.md`, a student-safe runbook, a student README and the AI claim-check handout.
9. **No follow-up.** Added `docs/09-pfe-clinic.md` and a signed rules-of-engagement sheet (`docs/10-rules-of-engagement.md`).

## Re-test after the loopback patch

The red and green loops and the browser XSS test were re-run after changing `app.listen` in both servers: **still 0/18 → 18/18**, 7/7 sanity, XSS yes/no as above. `verify/preflight.mjs` returns PASS on a working setup.

## Distribution test

`pack.ps1` produced `student-kit.zip` (0.3 MB), `instructor-kit.zip` (0.1 MB) and `offline-bundle.zip` (50 MB). The student zip contains 43 entries and **no** `solution/`, `04-answer-key.md` or `01-instructor-guide.md`. A fresh folder restored from `student-kit.zip` + the two app `node_modules` archives from the offline bundle (3,860 files) ran successfully: preflight all PASS, `verify.mjs` 0/18 with exit code 1. The workshop is distributable as-is.
