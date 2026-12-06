"""Optional browser-level check (needs: pip install playwright && playwright install chromium).
Proves in a REAL browser whether the XSS payloads from the workshop execute.
Usage: python xss_browser_test.py [http://localhost:3001]"""
import sys, json, urllib.request, urllib.parse
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3001"

def api(path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method="POST" if body else "GET",
        data=json.dumps(body).encode() if body else None,
        headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})})
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read())

login = api("/api/auth/login", {"username": "alice", "password": "alice123"})
payload_reflected = '<img src=x onerror="window.__xss_reflected=1">'
payload_stored = '<img src=x onerror="window.__stolen=localStorage.getItem(\'token\')">'
try:
    api("/api/products/6/reviews", {"body": payload_stored}, login["token"])
except Exception as e:
    print("review rejected by server:", e)

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page()
    csp = []
    page.on("console", lambda m: csp.append(m.text) if "Content Security Policy" in m.text else None)
    # 1) reflected / DOM XSS via the search box (URL parameter)
    page.goto(BASE + "/?q=" + urllib.parse.quote(payload_reflected))
    page.wait_for_timeout(800)
    reflected = page.evaluate("window.__xss_reflected === 1")
    # 2) stored XSS in a product review, victim = logged-in user
    page.goto(BASE + "/login")
    page.evaluate("([t,u]) => { localStorage.setItem('token', t); localStorage.setItem('user', u); }",
                  [login["token"], json.dumps(login["user"])])
    page.goto(BASE + "/product/6")
    page.wait_for_timeout(800)
    stolen = page.evaluate("window.__stolen || null")
    b.close()

print(f"Reflected XSS executed : {'YES (vulnerable)' if reflected else 'no'}")
print(f"Stored XSS stole token : {'YES (vulnerable)' if stolen else 'no'}")
print(f"CSP violations logged  : {len(csp)}")
sys.exit(1 if (reflected or stolen) else 0)
