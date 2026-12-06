#!/usr/bin/env python3
"""Bake Pixel's voice.

Preferred: ElevenLabs (studio quality, emotional). Set the key as an
environment variable, never in a file:

    PowerShell:  $env:ELEVEN_API_KEY = "sk_...";  python make-narration-audio.py
    bash:        ELEVEN_API_KEY=sk_... python make-narration-audio.py

Fallback when no key is set: the free edge-tts neural voice.

Output: narration-audio.js in OpenDeck's baked format ({ "si:step": dataURL }),
read by the deck's built-in Narrate engine (single-driver playback, so text
and voice are always in sync and nothing ever plays twice).

The API key is used ONLY for generation and is never written to any file.
"""
import base64
import asyncio
import hashlib
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
CLIPS = HERE / "narration-clips"
OUT = HERE / "narration-audio.js"

KEY = os.environ.get("ELEVEN_API_KEY", "").strip()
ELEVEN_BASE = "https://api.elevenlabs.io/v1"
# Preferred young / energetic / funny voices; first available one wins.
# Names are matched by PREFIX ("Laura" matches "Laura - Enthusiast, Quirky...").
# Override with ELEVEN_VOICE="Name" to audition any other voice.
PREFERRED = ["Laura", "Liam", "Jessica", "Charlie", "Will", "Harry", "Aria", "Callum"]
OVERRIDE = os.environ.get("ELEVEN_VOICE", "").strip()
OVERRIDE_ID = os.environ.get("ELEVEN_VOICE_ID", "").strip()   # raw voice id (skips /voices listing; for restricted keys)
SETTINGS = {"stability": 0.30, "similarity_boost": 0.8, "style": 0.50,
            "use_speaker_boost": True, "speed": 0.80}   # slow & clear for non-native listeners

force = "--force" in sys.argv

# 1. read the narration script by evaluating it in node (no drift between files)
raw = subprocess.run(
    ["node", "-e",
     "global.window={};require('./narration-talk.js');"
     "process.stdout.write(JSON.stringify(window.__NARRATION))"],
    cwd=str(HERE), capture_output=True, text=True, check=True,
).stdout
slides = json.loads(raw).get("slides", [])

cues = []
for si, slide in enumerate(slides):
    for step, line in enumerate(slide.get("lines", [])):
        txt = (line or "").strip()
        if txt:
            cues.append((si, step, txt))

CLIPS.mkdir(exist_ok=True)


def http_json(path: str):
    req = urllib.request.Request(ELEVEN_BASE + path, headers={"xi-api-key": KEY})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def pick_voice() -> str:
    voices = http_json("/voices")
    by_name = {}
    for v in voices.get("voices", []):
        base = v.get("name", "").split(" - ")[0].strip().lower()
        by_name.setdefault(base, v["voice_id"])
    if OVERRIDE:
        key = OVERRIDE.strip().lower()
        if key in by_name:
            return by_name[key], key
        partial = [k for k in by_name if key in k]
        if partial:
            return by_name[partial[0]], partial[0]
        print(f"  (voice '{OVERRIDE}' not found: falling back to preferences)")
    for name in PREFERRED:
        if name.lower() in by_name:
            return by_name[name.lower()], name
    fallback = voices.get("voices", [{}])[0]
    return fallback.get("voice_id", ""), fallback.get("name", "default")


# ── ElevenLabs path ──────────────────────────────────────────────────────────
def gen_eleven(cues):
    if OVERRIDE_ID:
        vid, vname = OVERRIDE_ID, "id:" + OVERRIDE_ID
    else:
        vid, vname = pick_voice()
    print(f"Voice: ElevenLabs '{vname}' ({vid}) · model eleven_multilingual_v2 · settings {SETTINGS}")
    out = []
    for si, step, txt in cues:
        digest = hashlib.sha1(f"{vid}|{SETTINGS}|{txt}".encode("utf-8")).hexdigest()[:12]
        dest = CLIPS / f"clip_{digest}.mp3"
        if not (dest.exists() and dest.stat().st_size > 0) or force:
            body = json.dumps({
                "text": txt,
                "model_id": "eleven_multilingual_v2",
                "voice_settings": SETTINGS,
            }).encode("utf-8")
            req = urllib.request.Request(
                f"{ELEVEN_BASE}/text-to-speech/{vid}?output_format=mp3_44100_128",
                data=body,
                headers={"xi-api-key": KEY, "Content-Type": "application/json",
                         "Accept": "audio/mpeg"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    dest.write_bytes(r.read())
            except urllib.error.HTTPError as e:
                # some voice ids reject the speed setting: retry without it
                if e.code == 422 and "speed" in SETTINGS:
                    s2 = {k: v for k, v in SETTINGS.items() if k != "speed"}
                    body = json.dumps({"text": txt, "model_id": "eleven_multilingual_v2",
                                       "voice_settings": s2}).encode("utf-8")
                    req = urllib.request.Request(
                        f"{ELEVEN_BASE}/text-to-speech/{vid}?output_format=mp3_44100_128",
                        data=body, headers={"xi-api-key": KEY,
                                            "Content-Type": "application/json",
                                            "Accept": "audio/mpeg"}, method="POST")
                    with urllib.request.urlopen(req, timeout=60) as r:
                        dest.write_bytes(r.read())
                else:
                    raise
        out.append((si, step, dest, txt))
        print(f"  ok {si}:{step}  {dest.name}  ({dest.stat().st_size/1024:.0f} KB)  \"{txt[:44]}...\"")
    return out


# ── edge-tts fallback ────────────────────────────────────────────────────────
async def gen_edge(cues):
    import edge_tts
    voice, rate, pitch = "en-US-AndrewMultilingualNeural", "-5%", "+3Hz"
    print(f"Voice: edge-tts {voice} · rate {rate} · pitch {pitch} (no ELEVEN_API_KEY set)")
    out = []
    for si, step, txt in cues:
        digest = hashlib.sha1(f"{voice}|{txt}".encode("utf-8")).hexdigest()[:12]
        dest = CLIPS / f"clip_{digest}.mp3"
        if not (dest.exists() and dest.stat().st_size > 0) or force:
            com = edge_tts.Communicate(txt, voice, rate=rate, pitch=pitch)
            await com.save(str(dest))
        out.append((si, step, dest, txt))
        print(f"  ok {si}:{step}  {dest.name}  ({dest.stat().st_size/1024:.0f} KB)  \"{txt[:44]}...\"")
    return out


paths = gen_eleven(cues) if KEY else asyncio.run(gen_edge(cues))

# 2. bake the map
baked = {}
for si, step, p, _txt in paths:
    b64 = base64.b64encode(p.read_bytes()).decode("ascii")
    baked[f"{si}:{step}"] = f"data:audio/mpeg;base64,{b64}"

total_mb = sum(p.stat().st_size for _, _, p, _ in paths) / 1e6
engine = "ElevenLabs (studio voice)" if KEY else "edge-tts (free voice)"
header = (
    "/* Baked narration audio for the IEEE W1 talk deck.\n"
    f"   Generated by make-narration-audio.py from narration-talk.js\n"
    f"   Engine: {engine} · {len(baked)} clips · ~{total_mb:.1f} MB total.\n"
    "   The deck engine (deck-narration.js) reads window.__NARRATION_AUDIO as { \"si:step\": dataURL }. */\n"
)
OUT.write_text(header + "window.__NARRATION_AUDIO = " + json.dumps(baked) + ";\n", encoding="utf-8")
print(f"Baked -> {OUT.name}  ({OUT.stat().st_size/1e6:.1f} MB, {len(baked)} clips, engine: {engine})")
