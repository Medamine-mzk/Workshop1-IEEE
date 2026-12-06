#!/usr/bin/env python3
"""Generate the QR code shown on the final slide of the deck.

Fail closed: a real destination must be supplied. Never generate a QR from a
placeholder URL and accidentally present it as the student-kit link.

    python make-qr.py https://your-real-student-resource-url

The deck reads assets/qr-kit.png; re-export PDF/PPTX afterwards if needed.
"""
import qrcode
import sys
from pathlib import Path

if len(sys.argv) != 2 or not sys.argv[1].startswith(("https://", "http://")):
    raise SystemExit(
        "Usage: python make-qr.py https://your-real-student-resource-url\n"
        "No default destination is set. Ask Mohamed Amine for the final link."
    )
TARGET = sys.argv[1]
OUT = Path(__file__).resolve().parent / "assets" / "qr-kit.png"

qr = qrcode.QRCode(box_size=12, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data(TARGET)
qr.make(fit=True)
img = qr.make_image(fill_color="#0b1424", back_color="#ffffff")
OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT)
print(f"QR -> {OUT}  (target: {TARGET})")
