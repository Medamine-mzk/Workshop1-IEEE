#!/usr/bin/env bash
# scan.sh -- the workshop's one-command toolbox.
# Chains the tools from the talk in order and writes one report.
#
# Usage (from the repo root, e.g. in Codespaces):
#   bash tools/scan.sh --fast    # five fast tools, about 90 seconds
#   bash tools/scan.sh           # everything local, a few minutes
#
# Only scan the CampusShop sandbox or your own copy.
# Never scan systems you do not own (decree-law 2022-54, art. 16 in Tunisia).
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

TARGET="${TARGET_URL:-https://campusshop-sandbox.onrender.com}"
APP="pfe-security-workshop/pfe-security-workshop/app"
RULES="pfe-security-workshop/pfe-security-workshop/tools/semgrep/workshop-rules.yml"
WORDLIST="pfe-security-workshop/pfe-security-workshop/tools/wordlists/web-paths.txt"
LOGDIR="scan-logs"

MODE="full"
case "${1:-}" in
  --fast) MODE="fast" ;;
  --full|"") MODE="full" ;;
  *) echo "usage: bash tools/scan.sh [--fast|--full]"; exit 2 ;;
esac

REPORT="report.md"
[ "$MODE" = "fast" ] && REPORT="report-fast.md"
mkdir -p "$LOGDIR"

# color only when the terminal can take it
if [ -t 1 ]; then
  C=$'\033[36m'; G=$'\033[32m'; Y=$'\033[33m'; R=$'\033[31m'
  D=$'\033[2m'; B=$'\033[1m'; N=$'\033[0m'
else
  C=''; G=''; Y=''; R=''; D=''; B=''; N=''
fi

STEP=0
TOTAL=5
[ "$MODE" = "full" ] && TOTAL=7
START=$(date +%s)

say()  { printf '%b\n' "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }
step() { STEP=$((STEP + 1)); say ""; say "${C}[$STEP/$TOTAL]${N} ${B}$*${N}"; }
skip() { say "       ${R}not installed here, skipped${N}"; }

run() { # label timeout-seconds command...
  local label="$1" tmo="$2"; shift 2
  if have timeout; then
    timeout "$tmo" "$@" >"$LOGDIR/$label.log" 2>&1 || true
  else
    "$@" >"$LOGDIR/$label.log" 2>&1 || true
  fi
}

wake() {
  say "${D}target: $TARGET${N}"
  have curl || return 0
  local code
  for _ in 1 2 3 4 5 6; do
    code=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$TARGET" 2>/dev/null || true)
    [ "$code" = "200" ] && { say "${G}shop awake${N}"; return 0; }
    say "${D}waking the shop...${N}"
    sleep 5
  done
  say "${Y}shop slow to answer, continuing anyway${N}"
}

# gitleaks: PATH first, then the kit's bundled Windows binary
GITLEAKS=""
if have gitleaks; then
  GITLEAKS="gitleaks"
elif [ -x "pfe-security-workshop/tools-bin/gitleaks.exe" ]; then
  GITLEAKS="pfe-security-workshop/tools-bin/gitleaks.exe"
fi

say "${B}One script · the workshop toolbox${N}  ${D}($MODE)${N}"

# ---------- 1 · npm audit (known-vulnerable libraries) ----------
step "npm audit"
if have npm; then
  run npm-audit-backend 120 bash -c "cd '$APP/backend' && npm audit"
  run npm-audit-frontend 120 bash -c "cd '$APP/frontend' && npm audit"
  hit=$(grep -Eo '[0-9]+ (vulnerabilit(y|ies)|advisories)' "$LOGDIR/npm-audit-backend.log" 2>/dev/null | tail -1 || true)
  say "       ${Y}${hit:-see report}${N}"
else
  skip
fi

# ---------- 2 · gitleaks (committed secrets) ----------
step "gitleaks"
if [ -n "$GITLEAKS" ]; then
  # scan the app only: the packaged kit copy and tool docs would double-count
  run gitleaks 120 "$GITLEAKS" dir "$APP" --no-banner --report-path "$LOGDIR/gitleaks-report.json" --report-format json
  n=$(grep -c '"RuleID"' "$LOGDIR/gitleaks-report.json" 2>/dev/null || true)
  {
    echo "leaks: ${n:-?}"
    grep -E '"(RuleID|File|StartLine)"' "$LOGDIR/gitleaks-report.json" 2>/dev/null | sed 's/^[[:space:]]*//' || true
  } >> "$LOGDIR/gitleaks.log"
  say "       ${R}${n:-?} leaks${N}"
else
  skip
fi

# ---------- 3 · semgrep (dangerous code patterns) ----------
step "semgrep"
if have semgrep && [ -f "$RULES" ]; then
  run semgrep 240 semgrep scan --config p/expressjs --config "$RULES" --metrics=off "$APP"
  hit=$(grep -Eo '[0-9]+ findings?' "$LOGDIR/semgrep.log" 2>/dev/null | tail -1 || true)
  say "       ${Y}${hit:-see report}${N}"
else
  skip
fi

# ---------- 4 · nmap (discovery) ----------
step "nmap"
if have nmap; then
  wake
  HOST="${TARGET#*//}"; HOST="${HOST%%/*}"
  run nmap 90 nmap -Pn -sV --script http-title,http-methods -p 80,443 "$HOST"
  ports=$(grep -E '^[0-9]+/tcp[[:space:]]+open' "$LOGDIR/nmap.log" 2>/dev/null | awk -F/ '{printf "%s%s", s, $1; s="/"}')
  say "       ${D}${ports:-no open ports seen}${N}"
else
  skip
fi

# ---------- 5 · gobuster (hidden endpoints) ----------
step "gobuster"
if have gobuster && [ -f "$WORDLIST" ]; then
  # the sandbox serves its SPA (450 bytes) for unknown paths; without
  # --exclude-length gobuster aborts as a wildcard and lists nothing
  GOB_EXTRA=""
  [ "$TARGET" = "https://campusshop-sandbox.onrender.com" ] && GOB_EXTRA="--exclude-length 450"
  run gobuster 120 gobuster dir -u "$TARGET" -w "$WORDLIST" -t 5 --no-error $GOB_EXTRA
  # the teaching hits first (the debug endpoint, the locked admin list), then anything else
  hits=$(grep -E '\(Status:' "$LOGDIR/gobuster.log" 2>/dev/null | grep -E 'api/debug/env|api/admin/users' | awk '{print $1}' | head -3 | tr '\n' ' ')
  if [ -z "$hits" ]; then
    hits=$(grep -E '\(Status:' "$LOGDIR/gobuster.log" 2>/dev/null | awk '{print $1}' | head -4 | tr '\n' ' ')
  fi
  say "       ${D}${hits:-nothing new}${N}"
else
  skip
fi

# ---------- 6-7 · the slow tools (full mode only) ----------
if [ "$MODE" = "full" ]; then
  step "sqlmap"
  if have sqlmap; then
    run sqlmap 240 sqlmap -u "$TARGET/api/products?q=lamp" --batch --threads=2 --technique=UE --dump -T users
    if grep -qE 'fetched data|Table: users' "$LOGDIR/sqlmap.log" 2>/dev/null; then
      say "       ${R}users table dumped${N}"
    else
      say "       ${Y}see report${N}"
    fi
  else
    skip
  fi

  step "nikto"
  if have nikto; then
    run nikto 300 nikto -h "$TARGET" -nointeractive
    n=$(grep -c '^+ ' "$LOGDIR/nikto.log" 2>/dev/null || true)
    say "       ${Y}${n:-?} findings${N}"
  else
    skip
  fi
fi

# ---------- the one report ----------
SECTIONS="npm-audit-backend|npm audit · backend
npm-audit-frontend|npm audit · frontend
gitleaks|gitleaks · committed secrets
semgrep|semgrep · dangerous patterns
nmap|nmap · discovery
gobuster|gobuster · hidden paths"
[ "$MODE" = "full" ] && SECTIONS="$SECTIONS
sqlmap|sqlmap · injection
nikto|nikto · server issues"

{
  echo "# One report · CampusShop"
  echo
  echo "- mode: **$MODE**"
  echo "- target: \`$TARGET\`"
  echo "- when: $(date '+%Y-%m-%d %H:%M')"
  echo
  echo "> Every bug and secret here is fake and planted for the workshop."
  echo
  while IFS='|' read -r label title; do
    [ -z "$label" ] && continue
    echo "## $title"
    echo
    echo '```'
    tail -n 30 "$LOGDIR/$label.log" 2>/dev/null || echo "(no output)"
    echo '```'
    echo
  done <<< "$SECTIONS"
  echo "## Not run here"
  echo
  echo "- **ZAP baseline** needs a browser engine: it runs in the cloud report."
} > "$REPORT"

ELAPSED=$(( $(date +%s) - START ))
say ""
say "${G}${B}✔ report written · $STEP tools, ${ELAPSED}s${N}"
say "${D}$REPORT${N}"
