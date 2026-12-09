#!/usr/bin/env python3
"""Generate every QR code used by the deck in one run.

    python make-qrs.py

Outputs into assets/. Edit TARGETS below if any link changes, then re-run,
then re-embed them into the deck with:

    python inline-qrs.py

(and re-export the PDF/PPTX if you use one).
"""
import qrcode
from pathlib import Path

TARGETS = {
    "qr-repo.png": "https://github.com/Medamine-mzk/Workshop1-IEEE",
    "qr-sandbox.png": "https://campusshop-sandbox.onrender.com/",
    "qr-owasp.png": "https://top10.owasp.org/2025",
    # the live quiz (closing slide). If the room code changes, edit this line and re-run.
    "qr-quiz.png": "https://testini-quizz.vercel.app/live/6Q9CRO",
}
OUT = Path(__file__).resolve().parent / "assets"
OUT.mkdir(exist_ok=True)

for name, target in TARGETS.items():
    qr = qrcode.QRCode(box_size=12, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(target)
    qr.make(fit=True)
    qr.make_image(fill_color="#0b1424", back_color="#ffffff").save(OUT / name)
    print(f"{name} -> {target}")
