# Teacher demo cheat-sheet — IEEE W1 talk ("Is Your App Really Safe?")

Every demo runs on **your** laptop. Students never install anything.
Rehearse once end-to-end with a stopwatch; the deck's speaker notes carry the timings.

## Pre-session checklist (10 min before)

1. `cd "…\pfe-security-workshop\pfe-security-workshop\app"` then `npm start` → http://localhost:3001 (leave running).
2. Open the deck (`presentation\ieee-talk-deck.html`), click **⛶ Fullscreen** (top right). Glitch — the 3D co-host — stands in the corner of every slide, asks before talking, and lip-syncs to his voice (Three.js, fully offline; without WebGL he speaks only through his chat bubbles). The **Narrate** button in the bottom control bar toggles the voice (leave it ON). Quick sanity check: `python presentation\verify-deck.py`.
3. Browser tabs ready: CampusShop · jwt.io · (optional) a second Chrome **profile** or incognito window for the two-user demo.
4. Codespace (for demo 7): repo → **Code → Codespaces → Create** — do it **30+ min ahead**. Run `bash tools/scan.sh --fast` once there to warm the semgrep rules and wake the sandbox; then `bash tools/scan.sh` (full, a few minutes) once so the slide's slow half is real.
5. Gitleaks path: `pfe-security-workshop\tools-bin\gitleaks.exe`.
6. Fallbacks: if the app dies → Ctrl+C, `npm start` (DB re-seeds). If the projector fails → `presentation\export\ieee-talk-deck.pdf`. If Glitch's voice misbehaves → click **Narrate** OFF in the control bar and keep presenting (the text bubbles carry everything).

## Deployed mode (Plan B · online sandbox)

The sandbox is a Render.com copy of this app, deployed **only for the workshop window**:

- Sandbox URL: **https://campusshop-sandbox.onrender.com** (teacher only; print it on the whiteboard during the talk, never on slides). **Delete the service after the talk.**
- Wake it before you start: open the URL once (free tier sleeps after ~15 min idle; first load ~40 s). A **keep-alive workflow already runs every 5 minutes** (repo → Actions → "Keep-alive") so the instance stays awake and planted demo data survives; disable it or delete the service after the talk. (Backup option: a free cron-job.org ping every 5 min.)
- Students may repeat **Demo 1 (SQLi login)** and **Demo 3 (IDOR)** on their own phones; in **Demo 5** every phone in the room pops the alert. Demo 4 works browser-only via jwt.io (Method A above).
- Vandalism is a non-issue: the SQLite database **re-seeds itself on every boot** — restart the service and the sandbox is clean again. The app also carries a fixed "SANDBOX · fake data" banner and `noindex`.
- **Every push to GitHub restarts the sandbox and wipes posted reviews** (the DB re-seeds). So: finish all pushes BEFORE the workshop, and during demo 5 alice posts the review live (the flow already does this — post, then everyone opens within the minute). If you want the payload pre-armed after a push: 30 seconds as alice on any product.
- **Cleanup beat for demo 5 (now built in):** after the phones moment, **alice deletes her own review** (the Delete button on the review) → the alert is gone for everyone: *"you control the bug you planted."* The admin account can delete anyone's review; deleting someone else's is refused (403).
- **Scoreboard note:** running the kit's scoreboard (`verify\verify.mjs`) against the **internet copy** shows 17/18 OPEN + all sanity checks green. V02 (search SQLi) may read CLOSED — that is a **false negative**: Render's edge WAF blocks the classic `' OR 1=1--` payload (the demo-2 teaching moment); the sibling `' OR '1'='1` still dumps every product. Against localhost, all 18 read OPEN.
- **Fallback:** if the venue Wi-Fi dies → Plan A, `npm start` on localhost:3001. The deck and every DO NOW chip work identically in both modes.
- **QR codes:** the deck shows the sandbox QR on demos 1/3/5 — safe to project only because the sandbox is fake-data, self-healing and deleted after the talk. All deck QRs regenerate with `python presentation\make-qrs.py`, then re-embed into the deck with `python presentation\inline-qrs.py`.

## Toolbox (the tools the students learn)

Everything runs online in the scan: repo → **Actions → "Workshop scan"** → the summary shows npm audit, gitleaks, semgrep, nmap, gobuster (finds the hidden endpoints), sqlmap (**live users-table dump**), nikto and ZAP — each section opens with the command and "what it looks for".

**Student hands-on, zero install:** repo → **Code → Codespaces → Create** → every tool preinstalled → commands in **TOOLBOX.md**.

**On stage during demo 7:** open YOUR pre-warmed Codespace at the repo root and run `bash tools/scan.sh --fast` — one command, five tools, ~90 s, writes `report-fast.md`. It prints npm audit (9), gitleaks (the planted keys), semgrep (dangerous patterns), nmap (80/443 only) and gobuster (api/debug/env, api/admin/users). Counts can differ slightly from the cloud report: the cloud builds the frontend first, so its gitleaks lists 4 leaks (with the bundle key); the Codespace lists the 3 source keys. Same planted keys, and the bundle one is demo 6's DevTools moment. Fallback if the Codespace dies: `npm audit` in `...\app\backend` + `..\tools-bin\gitleaks.exe dir app` on the laptop; the slide still shows the report.

**Clinic tie-in:** in 2 weeks, students drive the whole toolbox against their own PFEs (TOOLBOX.md has the full map).

## Demo 1 · 0:11 — Admin login without a password (UI, 30 s)

- On the login page: username **`admin'--`**, password **anything**, Login.
- You are admin — the **Admin** link appears in the navbar. Do it twice so nobody thinks it was luck.
- Fallback (curl, from Git Bash):
  `curl -s -X POST localhost:3001/api/auth/login -H "Content-Type: application/json" -d '{"username":"admin'"'"'--","password":"x"}'`
  (PowerShell quoting is painful — prefer the UI or Git Bash.)

## Demo 2 · 0:28 — Search box SQL injection (UI, 30 s)

- In the public search box type: **`' OR 1=1--`** → all products return.
- Point out: no login required; the quote changed the query, `--` deleted the rest.
- **On the sandbox only:** Render's edge protection blocks the `1=1` pattern (a real WAF "Blocked" page — great teaching moment: it blocked the symptom pattern). Type **`' OR '1'='1`** instead: the sibling payload walks straight past it. Same attack, no filter stops it.

## Demo 3 · 0:35 — IDOR, two users (UI, 60 s)

- Login as **alice / alice123**. My orders → open **Order #1**: her own address (12 Rue de Hammamet) and card 4242. The URL shows **`/orders/1`**.
- Edit the URL to **`/orders/2`** → **Bob's** order: *5 Avenue Habib Bourguiba, Tunis*, card **1881**.
- Punchline: she only changed a digit; the server never asked "is this yours?"

## Demo 4 · 0:57 — Forge an admin token (60 s)

**Method A · in the browser only (no install, works anywhere):**

1. Login as alice → DevTools (F12) → Application → Local Storage → copy `token`.
2. Paste into **jwt.io** — show header/payload/signature; payload has `id` and `role`.
3. In jwt.io's secret box type **`secret123`** → the signature turns valid. Edit the payload to
   `{ "id": 1, "username": "admin", "role": "admin" }` → jwt.io re-signs the token live.
4. Copy the re-signed token → back in the app: set `token` to the forged value and `user` to
   `{"id":1,"username":"admin","role":"admin"}`, reload → **Admin UI opens**.

**Method B · node one-liner (localhost mode, from `app\backend`):**
   `node -e "const j=require('jsonwebtoken');console.log(j.sign({id:1,username:'admin',role:'admin'},'secret123'))"`

- Also point out: no `exp` in the payload → the token never expires.

## Demo 5 · 1:03 — Stored XSS steals the session (60 s)

- Log in as alice. On any product page, post this review:
  `<img src=x onerror=alert('XSS '+localStorage.getItem('token'))>`
- Open that product (as alice or any user) → the alert fires with the **real token**.
- Reflected variant: open `http://localhost:3001/?q=<img src=x onerror=alert(1)>`.
- Punchline: the review is **stored** — every future visitor executes it.

## Demo 6 · 1:08 — Secrets in the open (30 s)

- DevTools → Sources → `Ctrl+Shift+F` → search **`sk_live`** → the "analytics secret" shipped to every visitor.
- Show `app\backend\.env` in the editor: AWS-style keys + `JWT_SECRET=secret123` committed.
- One-liner: anything with `VITE_` in the frontend is public; deleting a leaked file does not remove it from git history.

## Demo 7 · 1:25 — One script, one report (90 s)

```bash
# from the repo root, in the pre-warmed Codespace
bash tools/scan.sh --fast
```

- One command, five tools, ~90 s: it prints one line per tool and writes `report-fast.md`.
- The full run (`bash tools/scan.sh`, adds sqlmap + nikto; ZAP lives in the cloud report) ran **before** the talk; the slide's right panel is its slow half.
- Fallback if the Codespace dies: `npm audit` in `...\app\backend` + `..\tools-bin\gitleaks.exe dir app` on the laptop; the slide still shows the report.
- Then the reveal slide: ZAP found path traversal + headers, and missed **all seven** logic flaws.

## After the talk

- The talk closes on the **live quiz** (slide 36, QR = `https://testini-quizz.vercel.app/live/6Q9CRO`). If the room code changes, edit `qr-quiz.png` in `presentation\make-qrs.py` and re-run it. The quiz bank mirrors the deck: `QUIZ.gift` (10 questions, Moodle-ready).
- Student kit: the repo (README + TOOLBOX.md + worksheet). Collect the "one question you'd now ask about your own PFE" slip, great material for a future clinic.
