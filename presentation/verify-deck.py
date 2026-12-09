#!/usr/bin/env python3
"""Smoke test for the talk deck (v8 — strict robot lifecycle).

THE guarantee under test: the 3D Glitch ALWAYS runs enter -> talk -> leave.
His exit is deck-driven (next step / slide change) or dwell-capped, and can
never depend on audio events alone.

Also covers: baked audio, rail hidden by default, bubble tails, great first
slide, story-slide shocked pose, back-navigation, standalone offline.
Run:  python verify-deck.py
"""
import functools
import json
import re
import subprocess
import threading
import atexit
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORT = 8898
DECK = "ieee-talk-deck.html"
URL = f"http://127.0.0.1:{PORT}/{DECK}"

src = (HERE / DECK).read_text(encoding="utf-8")
N_SLIDES = len(re.findall(r"<section\b", src))
N_TCHIP = len(re.findall(r'class="tchip"', src))
N_DONOW = len(re.findall(r"▶ DO NOW", src))
N_PXSVG = len(re.findall(r'<svg class="pixel', src))
HAS_PRESENTER = ("Mohamed Amine Marzouk" in src) and ("Med.amine.mzk@horizon-tech.tn" in src)
IS_GLITCH = ("I'm Glitch" in src) and ("PIXEL" not in src)
HAS_3D = (HERE / "three.min.js").exists() and 'src="glitch-3d.js"' in src
TAIL_RIGHT = ("right: -16px" in src) and ("border-left-color: #eaf6ff" in src) and ("border-right: 0" in src)
FULL_STAGE = "#glitch3d { position: fixed; inset: 0" in src
first_sec = src.split("<section")[1].split("</section>")[0]
TITLE_ONE_CHIP_ROW = first_sec.count('class="chip') == 3
TITLE_HAS_CHATBAR = 'class="bubble chatbar"' in first_sec
TITLE_HAS_CREDIT = 'class="credit"' in first_sec

raw = subprocess.run(
    ["node", "-e",
     "global.window={};require('./narration-talk.js');"
     "process.stdout.write(JSON.stringify(window.__NARRATION))"],
    cwd=str(HERE), capture_output=True, text=True, check=True).stdout
slides = json.loads(raw)["slides"]
N_LINES = sum(1 for s in slides for l in s.get("lines", []) if (l or "").strip())
print(f"Deck: {N_SLIDES} slides · {N_LINES} lines · tchips {N_TCHIP} · donow {N_DONOW} · "
      f"2D svg robots {N_PXSVG} · 3D {'yes' if HAS_3D else 'NO'} · full-stage {FULL_STAGE}")

handler = functools.partial(SimpleHTTPRequestHandler, directory=str(HERE))
handler.log_message = lambda *a, **k: None
httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
atexit.register(httpd.shutdown)

from playwright.sync_api import sync_playwright  # noqa: E402

fails = []
def check(cond, label):
    print(("  PASS  " if cond else "  FAIL  ") + label)
    if not cond:
        fails.append(label)

def new_page(pw, url):
    browser = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"])
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(url, wait_until="networkidle")
    page.wait_for_function("() => !!(window.customElements && customElements.get && customElements.get('deck-stage'))")
    page.evaluate("() => document.fonts.ready")
    return browser, page, errors

def bubble_visible(page):
    return page.evaluate("""() => {
      const s = document.querySelector('section.is-active');
      const b = s && s.querySelector('[data-voice]');
      return !!(b && b.classList.contains('step-visible'));
    }""")

with sync_playwright() as pw:
    browser, page, errors = new_page(pw, URL)

    # ---- static / structural ----
    check(not errors, "no console/page errors: " + ("; ".join(errors[:3]) if errors else "clean"))
    check(page.evaluate("document.querySelectorAll('deck-stage > section').length") == N_SLIDES,
          f"deck has {N_SLIDES} slides")
    check(page.evaluate("!!window.__NARRATION_AUDIO"), "baked audio map present")
    check(page.evaluate("Object.keys(window.__NARRATION_AUDIO).length") == N_LINES,
          f"one baked clip per spoken line ({N_LINES})")
    check(page.evaluate("localStorage.getItem('deck-narration.on')") == "1", "narration on by default")
    check(N_PXSVG == 0 and page.evaluate("document.querySelectorAll('.pixel').length") == 0,
          "no 2D robot SVGs left (single 3D Glitch)")
    check(IS_GLITCH, "mascot renamed to Glitch (no Pixel left)")
    check(TAIL_RIGHT, "speech bubbles point at the robot (tail on the right)")
    check(FULL_STAGE, "3D layer covers the full stage (robot can move anywhere)")
    check(N_TCHIP == N_SLIDES, f"timing chip on every slide ({N_TCHIP})")
    check(N_DONOW == 7, "DO NOW strip on all 7 demo slides")
    check(TITLE_ONE_CHIP_ROW, "title slide: exactly one chips row (no crowding)")
    check(TITLE_HAS_CHATBAR, "title slide: Glitch's chat bar present")
    check(TITLE_HAS_CREDIT, "title slide: presenter credit line present")
    check(HAS_PRESENTER, "presenter name + email on slides")

    # ---- key content markers (guards against silent content loss) ----
    src_markers = [
        ("toolbox phases", "PART 4 starts here"),
        ("toolbox tool icons", "📡 nmap"),
        ("toolbox after-panel", "After using it"),
        ("live scan script", "bash tools/scan.sh --fast"),
        ("live scan report", "The rest of the report"),
        ("tunisia gray zone card", "Not every leak is an attack"),
        ("theory bridges", "One question first"),
        ("theory map", "Three machines behind"),
        ("roadmap acts", "🧑‍💻 the human job"),
        ("law screenshot panel", "law-art16.png"),
        ("repo QR", "QR to the workshop hub"),
        ("sandbox QR", "QR: open the CampusShop sandbox"),
        ("owasp QR", "top10.owasp.org/2025"),
        ("closing quiz QR", "QR to the live quiz"),
        ("equifax flow", "Animated flow: the flaw goes public"),
        ("uber flow", "Animated flow: a stolen password"),
        ("slide 24 question", "does being small protect you"),
        ("demo 6 animated flow", "demo6-keys.svg"),
    ]
    missing = [label for label, marker in src_markers if marker not in src]
    check(len(missing) == 0, "key content markers present: " + ("missing " + ", ".join(missing) if missing else "all " + str(len(src_markers))))
    check(HAS_3D and page.evaluate("!!window.THREE"), "three.js loaded")
    check(page.evaluate("!!document.querySelector('#glitch3d canvas')"), "3D layer renders a canvas")
    check(page.evaluate("(window.__GLITCH3D && window.__GLITCH3D.state().ready) === true"),
          "3D Glitch initialised")
    check(page.evaluate("typeof window.__pixelAmp === 'function'"), "amplitude feed wired for the 3D mouth")

    # ---- layout: nothing overflows the fixed 1920x1080 stage ----
    # measures EVERY descendant (including not-yet-revealed [data-step] elements,
    # which will be visible during the talk); +12px tolerance for the reveal's
    # translateY(10px) transform.
    overflow = page.evaluate("""() => {
      const out = [];
      document.querySelectorAll('deck-stage > section').forEach((sec, i) => {
        const label = sec.getAttribute('data-label') || ('slide ' + (i + 1));
        const sr = sec.getBoundingClientRect();
        sec.querySelectorAll('*').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          const cls = (typeof el.className === 'string' && el.className)
            ? '.' + el.className.split(' ')[0] : '';
          if (r.bottom > sr.bottom + 12 || r.right > sr.right + 12 ||
              r.top < sr.top - 12 || r.left < sr.left - 12)
            out.push(label + ': ' + el.tagName.toLowerCase() + cls +
                     ' out by ' + Math.max(0, Math.round(r.bottom - sr.bottom)) + 'b/' +
                     Math.max(0, Math.round(r.right - sr.right)) + 'r px');
        });
      });
      // SVG diagrams: every text must stay inside its own <svg> canvas
      // (catches labels clipped by the viewBox, like off-canvas centered text)
      document.querySelectorAll('deck-stage section svg').forEach((svg) => {
        const vr = svg.getBoundingClientRect();
        const sec = svg.closest('section');
        const label = (sec && sec.getAttribute('data-label')) || 'svg';
        svg.querySelectorAll('text, tspan').forEach((tx) => {
          const r = tx.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          if (r.left < vr.left - 1 || r.right > vr.right + 1 ||
              r.top < vr.top - 1 || r.bottom > vr.bottom + 1)
            out.push(label + ': svg text "' + (tx.textContent || '').trim().slice(0, 24) +
                     '" outside its canvas');
        });
      });
      return out;
    }""")
    check(len(overflow) == 0, "no slide overflows the 1920x1080 stage: " +
          ("; ".join(overflow[:3]) if overflow else "clean"))

    # ---- rail hidden by default, S reopens it ----
    rail = page.evaluate("""() => {
      const sr = document.querySelector('deck-stage').shadowRoot;
      const r = sr && sr.querySelector('.rail');
      if (!r) return { present: false };
      const rect = r.getBoundingClientRect();
      return { present: true, hidden: r.hasAttribute('data-user-hidden') || rect.left < -50, left: rect.left };
    }""")
    check(rail["present"] and rail["hidden"], f"slide rail hidden by default ({rail})")
    page.keyboard.press("s")
    page.wait_for_timeout(500)
    rail_open = page.evaluate("""() => {
      const sr = document.querySelector('deck-stage').shadowRoot;
      const r = sr && sr.querySelector('.rail');
      if (!r) return false;
      return !r.hasAttribute('data-user-hidden') && r.getBoundingClientRect().left >= -10;
    }""")
    check(rail_open, "S key reopens the slide rail")
    page.keyboard.press("s")
    page.wait_for_timeout(500)

    # ---- LIFECYCLE 1: title -> enter (wave) -> talk -> leave on slide change ----
    page.keyboard.press("ArrowRight")   # chat bar pops -> Glitch glitches in
    page.wait_for_timeout(150)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"] and st["mood"] == "wave", f"enter beside the chat bar (mood={st['mood']})")
    pos = page.evaluate("""() => {
      const b = document.querySelector('section.is-active [data-voice]').getBoundingClientRect();
      const s = window.__GLITCH3D.stage();
      return { bx: b.right, by: b.bottom, sx: s.x, sy: s.y };
    }""")
    check(abs(pos["sx"] - (pos["bx"] + 170)) < 120 and abs(pos["sy"] - (pos["by"] + 30)) < 120,
          f"robot anchored beside the bubble (bubble right {int(pos['bx'])}, robot x {int(pos['sx'])})")
    page.wait_for_timeout(1100)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["talking"], "talks after the ask beat (voice playing)")
    words = page.evaluate("""() => new Promise(res => {
      const t0 = performance.now();
      const iv = setInterval(() => {
        const ws = [...document.querySelectorAll('section.is-active .bubble .w')];
        const on = ws.filter(w => w.classList.contains('on')).length;
        if ((ws.length && on > 0 && on < ws.length) || performance.now() - t0 > 4000) { clearInterval(iv); res({total: ws.length, on}); }
      }, 120);
    })""")
    check(words["total"] > 0 and 0 < words["on"] < words["total"],
          f"teleprompter: words stream while talking ({words['on']}/{words['total']} shown)")
    # WITH AUDIO: wait for the natural end of the line -> leave -> STAY out.
    # (this is the exact scenario the user reported: leave then reappear)
    left = page.evaluate("""() => new Promise(res => {
      const t0 = performance.now();
      const iv = setInterval(() => {
        const s = window.__GLITCH3D.state();
        if (!s.visible || performance.now() - t0 > 16000) { clearInterval(iv); res(!s.visible); }
      }, 150);
    })""")
    check(left, "leaves when the line ends (audio ended -> exit)")
    page.wait_for_timeout(3000)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"] == False, "WITH AUDIO: stays hidden 3s after the ended-leave (no reappear)")
    complete = page.evaluate("""() => {
      const ws = [...document.querySelectorAll('section.is-active .bubble .w')];
      return ws.length > 0 && ws.every(w => w.classList.contains('on'));
    }""")
    check(complete, "teleprompter: full sentence completes when the scene ends")
    faded = page.evaluate("() => { const b = document.querySelector('section.is-active .bubble'); return !!b && b.classList.contains('scene-done') && parseFloat(getComputedStyle(b).opacity) < 0.05; }")
    check(faded, "the bubble fades out with the robot (scene-done)")
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(900)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"] == False, "still hidden on the next slide")

    # ---- USER-FLOW REPRO: after the ended-leave, navigate to slide 3 ----
    # his clip plays there -> he MUST appear beside that bubble
    # (observer path or play-driven path, both must land him correctly)
    for _ in range(12):
        label = page.evaluate("() => (document.querySelector('section.is-active')||{}).dataset?.label || ''")
        if label == "Ground rules" and bubble_visible(page):
            break
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(300)
    page.wait_for_timeout(1300)   # ask beat + play-driven entrance
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"], "user-flow: he appears beside the Rules bubble when his clip plays")
    pos = page.evaluate("""() => {
      const b = document.querySelector('section.is-active [data-voice]').getBoundingClientRect();
      const s = window.__GLITCH3D.stage();
      return { bx: b.right, by: b.bottom, sx: s.x, sy: s.y };
    }""")
    check(abs(pos["sx"] - (pos["bx"] + 170)) < 120,
          f"user-flow: anchored beside the Rules bubble (bubble right {int(pos['bx'])}, robot x {int(pos['sx'])})")

    # ---- mute for deterministic, audio-independent walks ----
    page.evaluate("() => { try { deckNarration.narration(false); } catch (e) {} }")
    page.evaluate("() => { try { window.__GLITCH3D.stop(); } catch (e) {} }")
    page.wait_for_timeout(800)

    # ---- Home/rail-style jump replays ----
    page.keyboard.press("Home")
    page.wait_for_timeout(2400)
    grew = page.evaluate("""() => {
      const s = document.querySelector('section.is-active');
      return { idx: [...document.querySelectorAll('deck-stage > section')].indexOf(s),
               dots: s ? s.querySelectorAll('.step-dots .dot.on').length : -1 };
    }""")
    check(grew["idx"] == 0 and grew["dots"] >= 1,
          f"Home/rail-style back jump replays the reveals (slide {grew['idx'] + 1}, dots {grew['dots']})")

    # ---- back navigation: arrow-left lands fully revealed ----
    # (6 presses: title 1 step + poll 4 steps -> roadmap (step-less); <- lands poll fully revealed)
    for _ in range(6):
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(120)
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(700)
    revealed = page.evaluate("""() => {
      const s = document.querySelector('section.is-active');
      const els = s ? s.querySelectorAll('[data-step]') : [];
      let vis = 0;
      els.forEach(el => { if (el.classList.contains('step-visible')) vis++; });
      return { total: els.length, vis };
    }""")
    check(revealed["total"] == 4 and revealed["vis"] == revealed["total"],
          f"back-arrow lands fully revealed ({revealed['vis']}/{revealed['total']})")

    # ---- LIFECYCLE 2 (no audio at all): enter on bubble, LEAVE on next step ----
    # truly muted again (the Home replay may have restored narration)
    page.evaluate("() => { try { deckNarration.narration(false); } catch (e) {} }")
    # walk until the ROBOT enters (the cooldown may skip a bubble after a leave)
    for _ in range(40):
        st = page.evaluate("window.__GLITCH3D.state()")
        if st["visible"]:
            break
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(130)
    page.wait_for_timeout(250)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"], "muted: enters beside the bubble anyway (visual promise)")
    page.keyboard.press("ArrowRight")   # next step (the lead line) -> he must leave
    page.wait_for_timeout(800)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"] == False, "muted: LEAVES on the next step (no audio needed)")
    page.keyboard.press("ArrowRight")   # advance again (slide change): must stay hidden
    page.wait_for_timeout(800)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"] == False, "no re-appear after his scene ends (regression)")

    # ---- LIFECYCLE 3 (dwell cap) + shocked pose, on the Equifax story bubble ----
    # Walk by LABEL to the story slide, then reveal until the robot enters.
    page.evaluate("() => { try { deckNarration.narration(false); } catch (e) {} }")
    label = ""
    for _ in range(60):
        label = page.evaluate("() => (document.querySelector('section.is-active')||{}).dataset?.label || ''")
        if label.startswith("Real story"):
            break
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(120)
    check(label.startswith("Real story"), f"walk reached the story slide (label='{label}')")
    # the fast walk keeps landing reveals inside the 2.5 s leave-cooldown;
    # wait it out BEFORE revealing the story bubble, so the summon fires cleanly
    page.wait_for_timeout(2700)
    for _ in range(10):
        if bubble_visible(page):
            break
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(200)
    for _ in range(14):
        st = page.evaluate("window.__GLITCH3D.state()")
        if st["visible"]:
            break
        page.wait_for_timeout(150)
    if not st["visible"]:
        # fast robotic walking can land a bubble reveal inside the 2.5 s
        # leave-cooldown (human-paced clicking never does). Nudge back and
        # forth once at human pace, then give the summon a fresh chance.
        page.keyboard.press("ArrowLeft")
        page.wait_for_timeout(900)
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(300)
        page.wait_for_timeout(2600)
        page.keyboard.press("ArrowLeft")
        page.wait_for_timeout(600)
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(1400)
        st = page.evaluate("window.__GLITCH3D.state()")
    page.wait_for_timeout(250)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"], "muted: enters again on the story bubble ahead")
    check(label.startswith("Real story"), f"reached the Equifax story bubble (label='{label}')")
    check(st["mood"] == "shocked", f"shocked pose beside the story bubble (mood={st['mood']})")
    page.wait_for_timeout(5600)         # ask 0.8s + dwell 4s (no audio: muted)
    st = page.evaluate("window.__GLITCH3D.state()")
    check(st["visible"] == False, "muted: dwell cap self-leaves (~4.8s)")

    browser.close()

    # ---- standalone bundle: offline render from file:// ----
    build = subprocess.run(["node", "build-standalone.mjs", DECK],
                           cwd=str(HERE), capture_output=True, text=True)
    standalone = HERE / "ieee-talk-deck.standalone.html"
    check(build.returncode == 0 and standalone.exists(),
          "standalone bundle built: " + (build.stderr[-120:] if build.returncode else "ok"))
    if standalone.exists():
        b2, p2, e2 = new_page(pw, "file:///" + str(standalone).replace("\\", "/"))
        p2.wait_for_timeout(2500)
        p2.evaluate("() => { window.__EXPORT_CAPTURE = true; }")
        check(not [x for x in e2 if "deck engine" not in x],
              "standalone (file://) runs clean: " + ("; ".join(e2[:2]) if e2 else "clean"))
        check(p2.evaluate("!!document.querySelector('#glitch3d canvas')"), "standalone: 3D layer alive offline")
        check(p2.evaluate("(window.__GLITCH3D && window.__GLITCH3D.state().ready) === true"),
              "standalone: 3D Glitch initialised")
        check(p2.evaluate("!!window.__NARRATION_AUDIO"), "standalone: baked voice present")
        p2.keyboard.press("ArrowRight")
        p2.wait_for_timeout(400)
        cap = p2.evaluate("""() => {
          const ws = [...document.querySelectorAll('section.is-active .bubble .w')];
          return ws.length > 0 && ws.every(w => w.classList.contains('on'));
        }""")
        check(cap, "standalone: export capture shows the full sentence instantly")
        b2.close()

print(f"\n{'ALL GREEN' if not fails else str(len(fails)) + ' FAILURE(S)'}")
raise SystemExit(0 if not fails else 1)
