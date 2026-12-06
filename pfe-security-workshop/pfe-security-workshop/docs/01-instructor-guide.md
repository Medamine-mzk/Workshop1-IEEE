# Instructor Guide: 3-Hour Workshop "Pen-Test Your Own App"

## Goal and learning outcomes

By the end, each student can: (1) explain why working code is not secure code, (2) run an automated scan and a manual test against a web app, (3) read a finding and locate the vulnerable line, (4) fix it, and (5) prove the fix with a repeatable test. Students leave with a reusable pre-defense security checklist for their PFE.

Why this format: the [OWASP Top 10:2025](https://top10.owasp.org/2025/) lists Broken Access Control, Security Misconfiguration, Software Supply Chain Failures, Cryptographic Failures and Injection as the top five risks, and every one of them is planted in CampusShop. Exploitation of vulnerabilities is the most common initial access vector in breaches at 31% according to the [Verizon DBIR 2026 executive summary](https://www.verizon.com/business/resources/executivebriefs/dbir-2026-executive-summary.pdf), and [IBM reports](https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average) a global average breach cost of $4.99M. For the AI-code discussion: [Veracode found](https://www.veracode.com/blog/genai-code-security-report) that 45% of AI-generated code samples failed security tests and XSS defenses failed in 86% of relevant cases. Competitive, CTF-style exercises raise motivation without reducing learning according to an [ACM study](https://dl.acm.org/doi/10.1145/3502718.3524806), hence the team scoreboard.

## Package split (read first)

Distribute **only** `student-kit.zip`: it contains `app/`, `verify/`, `tools/`, student docs and `README-student.md`. Keep `instructor-kit.zip` (`solution/`, this guide, `04-answer-key.md`) on your machine only. The original all-in-one zip ships the answer key to students — do not use it for distribution.

## Preparation checklist (1 week before)

1. Send prerequisites: Node.js 20+, Git, an editor, Chrome or Firefox. Docker is optional; the ZAP desktop application works without it.
2. Ask students to run `npm run install:all && npm run build && npm start` once at home. This removes most of the setup risk.
3. Offline fallback: `release/offline-bundle.zip` holds `node_modules` for both copies, the Gitleaks binary and a Python requirements file. Put it plus `student-kit.zip` on a LAN share or USB stick — workshop Wi-Fi is often weak. Pre-generate the ZAP report so you can project it instantly.
4. Print `02-student-worksheet.md`, `06-glossaire-fr-en.md`, `07-verify-card.md` and `10-rules-of-engagement.md` (one signed copy per team). Form teams of 3, pairing stronger and weaker students; rotate the keyboard every 10 minutes.
5. Dry run 3–5 days before on a student-spec laptop: `node verify/preflight.mjs`, then verify 0/18 on `app/` and 18/18 on `solution/`, Semgrep (custom + `p/expressjs`) 12 → 0, Gitleaks 4 → 0. Time each block with a stopwatch.
6. Have every team read and sign the rules of engagement (localhost only).

## Agenda (180 minutes)

All timings are estimates. Cut the optional block if the group is slow.

| Time | Block | What happens | Output |
|---|---|---|---|
| 0:00-0:15 | 1. Hook + AI claim check | Live demo: log in as admin without a password (`admin'--`), then read another user's order by changing an ID. Ask: "Who thinks their PFE would survive this?" Show the three statistics, then 3 minutes on `08-ai-claim-check.md`: this plan came from AI and we verified every claim against a primary source. | Motivation, signed rules of engagement |
| 0:15-0:30 | 2. Setup | Everyone runs the app; setup runners triage laptops. Run `node verify/preflight.mjs`, then `node verify.mjs` once: 0/18. | App running, baseline score |
| 0:30-0:40 | 3. Method | Mini-lecture: recon, scan, exploit, fix, verify. OWASP Top 10:2025 in one slide. Explain severity (impact × likelihood) and why a green scanner is not proof of safety. | Shared vocabulary |
| 0:40-1:00 | 4. Automated scanning | Teams run the **fast** tools in parallel: `npm audit`, Gitleaks, Semgrep (custom + `p/expressjs`). You project the pre-generated ZAP report and its baseline findings. Save ~15 minutes for the hands-on blocks. | List of tool findings |
| 1:00-1:10 | Break | Point at what the scanners missed. Do not reveal the list yet — students fill it in after block 5. | |
| 1:10-1:50 | 5. Manual exploitation | Guided by worksheet hints: DevTools (bundle, sourcemaps, localStorage token), Burp/ZAP proxy or `curl` for API tampering, sqlmap, JWT forging, path traversal, XSS. **Core V01–V06, V08, V13**; the rest are stretch. | Findings with evidence + root cause |
| 1:50-1:55 | 5b. Fix micro-demo | Live: one parameterized query and one ownership check. Removes the usual "I don't know how to start" stall. | Shared fix pattern |
| 1:55-2:35 | 6. Fix | Teams fix a **copy** of `app/`, highest severity first. `05-fix-recipes.md` gives patterns, not answers. Instructor circulates; after 25 minutes release one `solution/` file per team as a "hint token". | Patched code |
| 2:35-2:50 | 7. Re-verify | Rebuild, restart, run `verify.mjs` with `SRC` pointing at the fixed copy. Re-run Semgrep with `--config tools/semgrep/workshop-rules.yml --config p/expressjs`: 12 findings drop to 0. | Score, proof of fixes |
| 2:50-3:00 | 8. Wrap-up | Residual risks, PFE checklist, `09-pfe-clinic.md` follow-up, award, photo. | Take-away checklist |

If the group is advanced, replace part of block 6 with the optional "AI-generated code audit" (below).

## Facilitation tips

- Run block 5 as a CTF: every team reporting a finding with evidence **and** a one-sentence root cause gets full points. Add +5 for helping another team — speed is celebrated, not rewarded at the expense of slower students.
- Core set is V01–V06, V08 and V13; the remaining ten are stretch goals. Announce this at 1:10 so nobody drowns.
- Teach the question, not the answer: "What happens if I put a quote in this field?"
- Hand out `05-fix-recipes.md` only after a team has written its root cause. Patterns, never full solutions; keep `solution/` as a hint token.
- Keep a visible list of fixed vulnerabilities on the board. Progress is motivating.
- Both servers bind to `127.0.0.1` by default. Set `HOST=0.0.0.0` only for a controlled cross-host demo (e.g. ZAP in Docker on Windows) and revert immediately afterwards. This matters in a shared lab.
- If a team breaks the app, `Ctrl+C` and restart; the database re-seeds itself.
- ZAP active scan creates many junk users through `/register`. Tell students this is expected and harmless (reset by restart). Also point out the lesson: scanners are noisy and must never be pointed at production.
- Pre-generate the ZAP report during the dry run; projecting it live in block 4 saves 15+ minutes and avoids Docker/Wi-Fi failures in the room.

## Key teaching moment: scanners are not enough

In the validation run, a ZAP scan of CampusShop with OpenAPI import, an auth token and an active scan reported Path Traversal and a list of header and configuration warnings. It reported none of: SQL injection, IDOR, admin API without role check, mass assignment, weak JWT secret, debug endpoint, XSS. sqlmap found the UNION injection (SQLite, 4 tables), Semgrep found the two SQL injections (`p/expressjs`) plus 10 custom-rule findings (12 combined → 0 on `solution/`), Gitleaks found 4 leaks → 0, `npm audit` found 9 backend and 5 frontend advisories → 0 backend / 2 dev-server-only frontend, and only manual testing plus the verify script covers the access-control logic. Show students this comparison on screen after block 4; it is the most important insight of the day. Details are in `03-tools-runbook.md`; locally reproduced figures are in `WORKSHOP-TEST-REPORT.md`.

## Optional: Next.js variant discussion (10 minutes)

Students who use Next.js should know two real-world cases. CVE-2025-29927 allowed bypassing middleware-based authorization by sending an `x-middleware-subrequest` header and was fixed in [Next.js 12.3.5, 13.5.9, 14.2.25 and 15.2.3](https://nvd.nist.gov/vuln/detail/cve-2025-29927). CVE-2025-55182 is a critical (CVSS 10) remote code execution in React Server Components fixed in [React 19.0.1, 19.1.2 and 19.2.1](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components); see also the [Next.js advisory](https://nextjs.org/blog/CVE-2025-66478). Lessons: never rely on middleware alone for authorization (re-check in the data layer), and keep dependencies patched (`npm audit`, Dependabot). The CampusShop checks V01-V18 map directly to a Next.js API route project.

## Optional: AI-generated code audit (15 minutes)

Ask a coding assistant: "Write an Express login endpoint with SQLite." Students paste the answer into `scratch.js` and run Semgrep plus the checklist from `02-student-worksheet.md` on it. Discuss: who is accountable for the code in a PFE report? (The student.)

## Grading rubric for the scoreboard (optional)

| Criterion | Points |
|---|---|
| Each **core** vulnerability reproduced with evidence (request + response) | see worksheet (E/M/H) |
| Each core vulnerability fixed and confirmed by `verify.mjs` (sanity checks green) | 5 each |
| Root cause explained in one sentence **before** the fix | 2 each |
| Helped another team (peer explanation, not answer sharing) | 5 each, max 20 |
| Stretch vulnerability (V07, V09–V12, V14–V18) reproduced and fixed | worksheet points + 5 |
| Bonus: found something not in the answer key | 10 |
