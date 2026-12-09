#!/usr/bin/env python3
"""Embed every deck QR (assets/qr-*.png) into ieee-talk-deck.html as a base64 data URI.

The deck then shows every QR even if it is copied as a single file, or if the
assets folder lags behind (sync, share, export).

    python inline-qrs.py        # run after make-qrs.py whenever a QR target changes

Idempotent: already-inlined images are left untouched.
"""
import base64, io, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
DECK = HERE / "ieee-talk-deck.html"
src = DECK.read_text(encoding="utf-8")

pattern = re.compile(r"""(<img\b[^>]*?src=["'])assets/(qr-[a-z]+\.png|equifax-hack-animated-transparent\.svg|uber-breach-animated-transparent\.svg)(["'][^>]*>)""")

def repl(m):
    name = m.group(2)
    png = HERE / "assets" / name
    data = base64.b64encode(png.read_bytes()).decode("ascii")
    mime = "image/svg+xml" if name.endswith(".svg") else "image/png"
    return m.group(1) + "data:" + mime + ";base64," + data + m.group(3)

new, n = pattern.subn(repl, src)
if n == 0 and "data:image/png;base64," in src:
    print("already inlined, nothing to do")
else:
    DECK.write_text(new, encoding="utf-8")
    print(f"inlined {n} QR image(s) into {DECK.name}")
left = re.findall(r"src=[\"']assets/qr-", new)
print("remaining file-referenced QRs:", len(left))
