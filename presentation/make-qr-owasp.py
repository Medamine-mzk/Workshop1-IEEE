#!/usr/bin/env python3
"""Generate the OWASP Top 10 QR code shown on the research slide.

    python make-qr-owasp.py

Writes assets/qr-owasp.png (target: the official OWASP Top 10 list).
Change TARGET below if the link ever moves, then re-run.
"""
import qrcode
from pathlib import Path

TARGET = "https://top10.owasp.org/2025"   # the official OWASP Top 10:2025 list
OUT = Path(__file__).resolve().parent / "assets" / "qr-owasp.png"

qr = qrcode.QRCode(box_size=12, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data(TARGET)
qr.make(fit=True)
img = qr.make_image(fill_color="#0b1424", back_color="#ffffff")
OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT)
print(f"QR -> {OUT}  (target: {TARGET})")
