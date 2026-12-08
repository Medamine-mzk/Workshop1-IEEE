#!/usr/bin/env python3
"""Export the OpenDeck deck to PDF + PPTX (and per-slide PNGs).

Re-run this after any deck edit:
    python export_deck.py                    # default deck
    python export_deck.py ieee-talk-deck.html  # any other deck in this folder

How it works:
  1. Serves this folder over a local http port (playwright needs a real origin).
  2. Opens the deck in headless Chromium at exactly 1920x1080, waits for the
     engine + fonts, then walks the deck with the keyboard: reset (r), reveal
     every data-step of slide 1, screenshot; one ArrowRight moves to slide 2; etc.
  3. Assembles export/<deck>.pdf (img2pdf, 20in x 11.25in pages)
     and export/<deck>.pptx (python-pptx, 16:9, one full-bleed PNG per slide).

Requires: pip install playwright img2pdf python-pptx   (+ playwright install chromium)
"""
import re
import sys
import time
import atexit
import threading
import functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

HERE = Path(__file__).resolve().parent
DECK_NAME = sys.argv[1] if len(sys.argv) > 1 else "ieee-talk-deck.html"
DECK = HERE / DECK_NAME
STEM = DECK.stem
OUT = HERE / "export"
SHOTS = OUT / f"slides-{STEM}"
PORT = 8899
URL = f"http://127.0.0.1:{PORT}/{DECK_NAME}"

# ── 1. plan the keyboard walk from the source ────────────────────────────────
src = DECK.read_text(encoding="utf-8")
chunks = src.split("<section")[1:]
slides = []  # number of data-step elements per slide
for c in chunks:
    body = c.split("</section>")[0]
    # effective steps = the MAX step value (several elements may share one step;
    # counting occurrences would over-press and desync the walk)
    vals = [int(v) for v in re.findall(r'data-step="(\d+)"', body)]
    slides.append(max(vals) if vals else 0)
print(f"Deck: {len(slides)} slides, steps per slide: {slides}")

# ── 2. serve the folder ──────────────────────────────────────────────────────
handler = functools.partial(SimpleHTTPRequestHandler, directory=str(HERE))
handler.log_message = lambda *a, **k: None
httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
atexit.register(httpd.shutdown)

# ── 3. render every slide fully revealed ─────────────────────────────────────
from playwright.sync_api import sync_playwright  # noqa: E402

SHOTS.mkdir(parents=True, exist_ok=True)
for old in SHOTS.glob("slide-*.png"):
    old.unlink()

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=2)
    page.goto(URL, wait_until="networkidle")
    page.wait_for_function("() => !!(window.customElements && customElements.get && customElements.get('deck-stage'))")
    page.evaluate("() => document.fonts.ready")
    page.evaluate("() => { window.__EXPORT_CAPTURE = true; try { deckNarration.narration(false); } catch (e) {} }")
    page.add_style_tag(content="deck-stage .step-dots{display:none!important} #pixel-voice-btn{display:none!important} #deck-fs-btn{display:none!important} section .voices{display:none!important}")
    page.wait_for_timeout(1200)

    page.keyboard.press("r")  # reset to slide 1, step 0
    page.wait_for_timeout(400)

    for i, steps in enumerate(slides, start=1):
        for _ in range(steps):
            page.keyboard.press("ArrowRight")
            page.wait_for_timeout(120)
        page.wait_for_timeout(700)  # let the reveal transition settle
        out = SHOTS / f"slide-{i:02d}.png"
        # capture the slide element itself -> no rail, no control bar, no buttons
        page.locator("deck-stage > section").nth(i - 1).screenshot(path=str(out))
        print(f"  ok slide {i:02d} ({steps} steps) -> {out.name}")
        if i < len(slides):
            page.keyboard.press("ArrowRight")  # past the last step -> next slide
            page.wait_for_timeout(450)

    browser.close()

pngs = sorted(SHOTS.glob("slide-*.png"))
assert len(pngs) == len(slides), f"expected {len(slides)} shots, got {len(pngs)}"

# ── 4. assemble the PDF ──────────────────────────────────────────────────────
import img2pdf  # noqa: E402

# 1920px @ 96dpi = 20 in = 508 mm ; 1080px = 11.25 in = 285.75 mm
page_pt = (img2pdf.mm_to_pt(508.0), img2pdf.mm_to_pt(285.75))
layout = img2pdf.get_layout_fun(pagesize=page_pt)
pdf_path = OUT / f"{STEM}.pdf"
pdf_path.parent.mkdir(exist_ok=True)
with open(pdf_path, "wb") as f:
    f.write(img2pdf.convert([str(p) for p in pngs], layout_fun=layout))
print(f"PDF  -> {pdf_path}  ({pdf_path.stat().st_size/1e6:.1f} MB, {len(pngs)} pages)")

# ── 5. assemble the PPTX ─────────────────────────────────────────────────────
from pptx import Presentation  # noqa: E402
from pptx.util import Inches  # noqa: E402

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank = prs.slide_layouts[6]
for p in pngs:
    slide = prs.slides.add_slide(blank)
    slide.shapes.add_picture(str(p), 0, 0, width=prs.slide_width, height=prs.slide_height)
pptx_path = OUT / f"{STEM}.pptx"
prs.save(pptx_path)
print(f"PPTX -> {pptx_path}  ({pptx_path.stat().st_size/1e6:.1f} MB, {len(prs.slides._sldIdLst)} slides)")

print("Done.")
sys.exit(0)
