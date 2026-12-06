# Fiche « vérifier MA copie » / Verify-on-your-copy card

Keep this next to you during Phase D. The scoreboard tests two things: **the server you are running** and **the source folder you point it at**.

## 1. Work on a copy, never on the pristine `app/`

```bash
# from the kit root
cp -r app my-fix          # Windows: Copy-Item -Recurse app my-fix
cd my-fix
npm run install:all && npm run build && npm start
```

Run your fixed copy on port **3002** so the original stays available for comparison:

```bash
PORT=3002 npm start
# Windows PowerShell: $env:PORT=3002; npm start
```

## 2. Point verify at both targets

```bash
cd verify
# Windows PowerShell
$env:BASE_URL = "http://localhost:3002"
$env:SRC = "../my-fix"
node verify.mjs

# macOS / Linux
BASE_URL=http://localhost:3002 SRC=../my-fix node verify.mjs
```

`SRC` is resolved **relative to the `verify/` folder**. If you fixed `app/` in place, use the default (`../app`) and just start it on port 3001.

## 3. After ANY frontend change

```bash
npm run build --prefix frontend   # from my-fix/
# then stop the server (Ctrl+C) and start it again
```

V13–V17 are **static** checks: they read your files, not the running server. A stale `dist/` or a wrong `SRC` is the usual reason a fix still shows OPEN.

## 4. Read the output

- `OPEN` = the attack still works; `CLOSED` = it is fixed.
- **Sanity checks must all PASS.** A fix that breaks login, search, orders or invoices is not a fix.
- Exit code 0 = 18/18 closed **and** app still works (usable in CI).
- V18 runs last on purpose: it triggers the rate limiter.

Record your score in the worksheet: before ___/18 → after ___/18.

## 5. Preflight (optional but useful when setup fails)

```bash
cd verify
node preflight.mjs
```

It checks Node 20+, reachability of the target, the existence of `SRC`, and a built `frontend/dist/index.html`, then prints the exact next command to run.

## Common traps

| Symptom | Likely cause |
|---|---|
| "Cannot reach http://localhost:3001" | server not started, or you moved it to 3002 without `BASE_URL` |
| V13–V17 stay OPEN after edits | forgot `npm run build`, or `SRC` points at the wrong folder |
| Sanity check "Alice can read her own orders" FAILS | fix blocked legitimate access — too aggressive |
| V18 CLOSED before you fixed it | someone already triggered the limiter; restart the server |
