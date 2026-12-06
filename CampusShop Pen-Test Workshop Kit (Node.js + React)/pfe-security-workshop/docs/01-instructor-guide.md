# Instructor Guide: 3-Hour Workshop "Pen-Test Your Own App"

## Goal and learning outcomes

By the end, each student can: (1) explain why working code is not secure code, (2) run an automated scan and a manual test against a web app, (3) read a finding and locate the vulnerable line, (4) fix it, and (5) prove the fix with a repeatable test. Students leave with a reusable pre-defense security checklist for their PFE.

Why this format: the [OWASP Top 10:2025](https://top10.owasp.org/2025/) lists Broken Access Control, Security Misconfiguration, Software Supply Chain Failures, Cryptographic Failures and Injection as the top five risks, and every one of them is planted in CampusShop. Exploitation of vulnerabilities is the most common initial access vector in breaches at 31% according to the [Verizon DBIR 2026 executive summary](https://www.verizon.com/business/resources/executivebriefs/dbir-2026-executive-summary.pdf), and [IBM reports](https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average) a global average breach cost of $4.99M. For the AI-code discussion: [Veracode found](https://www.veracode.com/blog/genai-code-security-report) that 45% of AI-generated code samples failed security tests and XSS defenses failed in 86% of relevant cases. Competitive, CTF-style exercises raise motivation without reducing learning according to an [ACM study](https://dl.acm.org/doi/10.1145/3502718.3524806), hence the team scoreboard.

## Preparation checklist (1 week before)

1. Send students the prerequisites: Node.js 20+, Git, a code editor, Chrome or Firefox. Docker Desktop is optional but recommended for ZAP.
2. Ask them to run `npm run install:all && npm run build && npm start` once at home. This removes most of the setup risk.
3. Prepare a USB stick or LAN share with: the kit zip, the ZAP Docker image (`docker save`), the ZAP desktop installer, and `node_modules` folders for offline fallback (Wi-Fi in workshop rooms is often weak).
4. Print the worksheet (`02-student-worksheet.md`) or share it as a pad document. Form teams of 3 to 4.
5. Do a full dry run yourself with `docs/04-answer-key.md`. Keep `solution/` out of student materials.
6. Tell students the rules of engagement (see README: localhost only).

## Agenda (180 minutes)

All timings are estimates. Cut the optional block if the group is slow.

| Time | Block | What happens | Output |
|---|---|---|---|
| 0:00-0:15 | 1. Hook | Live demo in 5 minutes: log in as admin without a password (`admin'--`), then read another user's order by changing an ID. Ask: "Who thinks their PFE would survive this?" Show the three statistics above. | Motivation, rules of engagement |
| 0:15-0:30 | 2. Setup | Everyone runs the app. Teams register on the scoreboard. Run `node verify/verify.mjs` once: 0/18. | App running, baseline score |
| 0:30-0:40 | 3. Method | Mini-lecture: recon, scan, exploit, fix, verify. OWASP Top 10:2025 in one slide. Explain severity (impact times likelihood) and why a green scanner is not proof of safety. | Shared vocabulary |
| 0:40-1:10 | 4. Automated scanning | Teams run, in parallel: ZAP baseline/automation plan, `npm audit`, Gitleaks, Semgrep (community rules). Fill the "Scanner findings" table. | List of tool findings |
| 1:10-1:20 | Break | Instructor projects the ZAP report and points out what is missing. | |
| 1:20-2:00 | 5. Manual exploitation | Guided by worksheet hints: DevTools (bundle, sourcemaps, localStorage token), Burp/ZAP proxy or `curl` for API tampering, sqlmap for SQL injection, jwt forging, path traversal, XSS in browser. Teams claim vulnerabilities V01-V18 on the worksheet. | Findings with evidence |
| 2:00-2:40 | 6. Fix | Teams fix their copy of `app/`, starting with the highest severity. Instructor circulates; hints only, no full solutions. After 25 minutes release one `solution/` file per team on request as a "hint token". | Patched code |
| 2:40-2:55 | 7. Re-verify | Restart, run `verify.mjs`, re-run ZAP and Semgrep. Scoreboard shows closed checks. Run the Semgrep custom rules to show 12 findings drop to 0. | Score, proof of fixes |
| 2:55-3:00 | 8. Wrap-up | Residual risks (what the script cannot prove), PFE security checklist, next resources, photo and award. | Take-away checklist |

If the group is advanced, add the optional "AI-generated code audit" (below) in place of part of block 6.

## Facilitation tips

- Run block 5 as a CTF: each vulnerability is worth points (see worksheet). The first team to report it with evidence takes full points, later teams take half.
- Teach the question, not the answer: "What happens if I put a quote in this field?"
- Pair a stronger and a weaker student per team and rotate the keyboard every 10 minutes.
- Keep a visible list of fixed vulnerabilities on the board. Progress is motivating.
- If a team breaks the app, `Ctrl+C` and restart; the database re-seeds itself.
- ZAP active scan creates many junk users through `/register`. Tell students this is expected and harmless (reset by restart). Also point out the lesson: scanners are noisy and must never be pointed at production.

## Key teaching moment: scanners are not enough

In the validation run, a ZAP scan of CampusShop with OpenAPI import, an auth token and an active scan reported Path Traversal and a list of header and configuration warnings. It reported none of: SQL injection, IDOR, admin API without role check, mass assignment, weak JWT secret, debug endpoint, XSS. sqlmap found and dumped the users table, Semgrep with the `p/expressjs` pack found the two SQL injections, Gitleaks found the secrets, and only manual testing plus the verify script covers the access-control logic. Show students this comparison on screen after block 4; it is the most important insight of the day. Details are in `03-tools-runbook.md`.

## Optional: Next.js variant discussion (10 minutes)

Students who use Next.js should know two real-world cases. CVE-2025-29927 allowed bypassing middleware-based authorization by sending an `x-middleware-subrequest` header and was fixed in [Next.js 12.3.5, 13.5.9, 14.2.25 and 15.2.3](https://nvd.nist.gov/vuln/detail/cve-2025-29927). CVE-2025-55182 is a critical (CVSS 10) remote code execution in React Server Components fixed in [React 19.0.1, 19.1.2 and 19.2.1](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components); see also the [Next.js advisory](https://nextjs.org/blog/CVE-2025-66478). Lessons: never rely on middleware alone for authorization (re-check in the data layer), and keep dependencies patched (`npm audit`, Dependabot). The CampusShop checks V01-V18 map directly to a Next.js API route project.

## Optional: AI-generated code audit (15 minutes)

Ask a coding assistant: "Write an Express login endpoint with SQLite." Students paste the answer into `scratch.js` and run Semgrep plus the checklist from `02-student-worksheet.md` on it. Discuss: who is accountable for the code in a PFE report? (The student.)

## Grading rubric for the scoreboard (optional)

| Criterion | Points |
|---|---|
| Each vulnerability reproduced with evidence (screenshot or request) | see worksheet |
| Each vulnerability fixed and confirmed by `verify.mjs` | 5 each |
| Explanation of root cause in one sentence | 2 each |
| Bonus: found something not in the answer key | 10 |
