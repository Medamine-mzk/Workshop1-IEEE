# PFE Security Clinic — 30-minute follow-up

Run this 1–2 weeks after the workshop, or as the last 30 minutes of a club meeting. Purpose: convert the workshop into something students can put in their final-year project report.

## Agenda

| Time | Activity |
|---|---|
| 0–5 | Each team names one endpoint from its own PFE that handles a user id, a role, or a file. |
| 5–15 | Apply the PFE checklist (`02-student-worksheet.md`) to that endpoint. Write two concrete threats and one control for each. |
| 15–22 | Run the three cheap checks on your own repo: `npm audit`, Gitleaks, Semgrep (custom rules + `p/expressjs`). Record findings, including false positives. |
| 22–27 | Peer swap: another team tries to break your control with two accounts or a tampered id. |
| 27–30 | Write the "Security" paragraph for the PFE report: threats, tests performed, fixes, residual risks. |

## Homework (small, concrete)

1. Add a CI job that runs on every pull request: `gitleaks git .` + `semgrep scan --config p/default --config p/secrets --config tools/semgrep/workshop-rules.yml --metrics=off .`
2. Run `npm audit` weekly and triage: reachable in production + high severity first.
3. Add a short section to the PFE report with the four headings above. A student who can name their residual risks has understood the workshop.

## What "done" looks like

- At least one real finding fixed in the student's own PFE repo.
- A CI configuration file committed (not just run locally once).
- A paragraph that says what is **not** covered — that is a mark of maturity, not weakness.
