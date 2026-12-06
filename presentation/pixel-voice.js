/* Pixel's voice — free, zero-setup narration for the IEEE talk deck.
 *
 * How it works:
 *   - OpenDeck's engine (deck-enhance.js) toggles `.is-active` on the active
 *     <section> and `.step-visible` on revealed [data-step] elements.
 *   - This script watches for those class changes and speaks any element that
 *     carries a `data-voice="…"` attribute the moment it appears — so Pixel
 *     literally says his lines as they land.
 *   - Voice, rate and pitch are configurable (🔊 button or the V key); choices
 *     persist in localStorage. Speech never overlaps: a new line cancels the
 *     previous one, and changing slide stops speech immediately.
 *   - If baked ElevenLabs audio is ever present (window.__NARRATION_AUDIO),
 *     this engine stands down automatically so Pixel never speaks twice.
 */
(function () {
  if (window.__PIXEL_VOICE) return; window.__PIXEL_VOICE = true;

  const LS = "pixel-voice-prefs";
  const prefs = { muted: false, voiceURI: "", rate: 1.05, pitch: 1.2 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(LS) || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch (e) {} };

  const synth = window.speechSynthesis;
  if (!synth) { console.warn("[pixel-voice] speechSynthesis unavailable"); return; }

  // Upgrade path: baked studio audio wins.
  if (window.__NARRATION_AUDIO) {
    console.info("[pixel-voice] baked narration-audio.js found — free voice standing down.");
    return;
  }

  /* ── UI: mute button + settings popover ─────────────────────────────── */
  const btn = document.createElement("button");
  btn.id = "pixel-voice-btn";
  btn.setAttribute("aria-label", "Toggle Pixel's voice (V)");
  btn.style.cssText =
    "position:fixed;top:16px;right:18px;z-index:2147483000;display:flex;align-items:center;gap:8px;" +
    "font:600 15px/1 'Space Grotesk',system-ui,sans-serif;color:#e8f0ff;cursor:pointer;" +
    "background:rgba(13,21,36,.85);border:1px solid #1d2a44;border-radius:999px;padding:10px 16px;" +
    "backdrop-filter:blur(6px);transition:border-color .2s, color .2s;";
  const renderBtn = () => { btn.textContent = prefs.muted ? "🔇 Pixel" : "🔊 Pixel"; };
  renderBtn();
  document.documentElement.appendChild(btn);

  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:60px;right:18px;z-index:2147483000;display:none;flex-direction:column;gap:10px;" +
    "background:rgba(13,21,36,.97);border:1px solid #1d2a44;border-radius:16px;padding:16px;width:300px;" +
    "color:#e8f0ff;font:500 14px/1.4 'Space Grotesk',system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.5);";
  panel.innerHTML =
    '<b style="font-size:15px">🤖 Pixel\u2019s voice</b>' +
    '<label style="color:#8aa0bf">Voice<br><select id="pv-voice" style="width:100%;margin-top:4px;background:#0b111f;color:#e8f0ff;border:1px solid #1d2a44;border-radius:8px;padding:6px"></select></label>' +
    '<label style="color:#8aa0bf">Speed <span id="pv-rate-v"></span><br><input id="pv-rate" type="range" min="0.7" max="1.5" step="0.05" style="width:100%"></label>' +
    '<label style="color:#8aa0bf">Pitch <span id="pv-pitch-v"></span><br><input id="pv-pitch" type="range" min="0.5" max="1.8" step="0.05" style="width:100%"></label>' +
    '<button id="pv-test" style="background:#0b111f;color:#23ff9b;border:1px solid #1d2a44;border-radius:10px;padding:8px;cursor:pointer;font:600 13px \'Space Grotesk\',sans-serif">▶ Test line</button>' +
    '<div style="color:#33507a;font-size:12px">V key toggles mute · choices are saved in this browser</div>';
  document.documentElement.appendChild(panel);

  btn.addEventListener("click", () => {
    const open = panel.style.display === "flex";
    panel.style.display = open ? "none" : "flex";
    if (!open) { fillVoices(); syncControls(); }
  });
  document.addEventListener("click", (e) => {
    if (panel.style.display === "flex" && !panel.contains(e.target) && e.target !== btn) panel.style.display = "none";
  });
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (e.key === "v" || e.key === "V") { prefs.muted = !prefs.muted; if (prefs.muted) synth.cancel(); renderBtn(); save(); }
  });

  const $ = (id) => panel.querySelector(id);
  function fillVoices() {
    const sel = $("pv-voice"); if (!sel) return;
    const voices = synth.getVoices();
    sel.innerHTML = "";
    voices.forEach((v) => {
      const o = document.createElement("option");
      o.value = v.voiceURI; o.textContent = v.name + " (" + v.lang + ")";
      sel.appendChild(o);
    });
    pickDefault(voices);
    sel.value = prefs.voiceURI;
  }
  function pickDefault(voices) {
    if (prefs.voiceURI && voices.some(v => v.voiceURI === prefs.voiceURI)) return;
    const wanted = ["Google UK English Male", "Google US English", "Microsoft David", "Microsoft Guy",
                    "Microsoft Mark", "Daniel", "Alex", "Google français", "Microsoft Paul"];
    for (const w of wanted) {
      const hit = voices.find(v => v.name && v.name.includes(w));
      if (hit) { prefs.voiceURI = hit.voiceURI; save(); return; }
    }
    const en = voices.find(v => /^en/i.test(v.lang));
    if (en) { prefs.voiceURI = en.voiceURI; save(); }
  }
  function syncControls() {
    const rate = $("pv-rate"), pitch = $("pv-pitch");
    if (!rate) return;
    rate.value = prefs.rate; pitch.value = prefs.pitch;
    $("pv-rate-v").textContent = prefs.rate.toFixed(2);
    $("pv-pitch-v").textContent = prefs.pitch.toFixed(2);
  }
  panel.addEventListener("input", () => {
    prefs.voiceURI = $("pv-voice").value;
    prefs.rate = parseFloat($("pv-rate").value);
    prefs.pitch = parseFloat($("pv-pitch").value);
    save(); syncControls();
  });
  panel.addEventListener("click", (e) => {
    if (e.target.id === "pv-test") speak("Hi! I am Pixel, your lab partner for today.", true);
  });
  if (synth.addEventListener) synth.addEventListener("voiceschanged", () => { if (panel.style.display === "flex") fillVoices(); else pickDefault(synth.getVoices()); });

  /* ── speech ─────────────────────────────────────────────────────────── */
  let current = null;
  function speak(text, force) {
    if (!text || prefs.muted) return;
    try { synth.cancel(); } catch (e) {}
    const u = new SpeechSynthesisUtterance(text);
    const v = synth.getVoices().find(x => x.voiceURI === prefs.voiceURI);
    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = "en-US"; }
    u.rate = prefs.rate; u.pitch = prefs.pitch; u.volume = 1;
    if (force) u.onend = () => { current = null; };
    current = u;
    try { synth.speak(u); } catch (e) {}
  }
  const stop = () => { try { synth.cancel(); } catch (e) {} current = null; };

  /* ── watch the deck ─────────────────────────────────────────────────── */
  // Coalesce simultaneous reveals (several elements may share one data-step)
  // and speak only ONE line per batch: the first data-voice found, DOM order.
  // A line that was just spoken is never repeated, and anything still queued
  // from a previous slide is dropped when the slide changes.
  let pending = [];
  let timer = null;
  let lastSpoken = "";
  let lastSpokenAt = 0;
  const flush = () => {
    timer = null;
    const batch = pending; pending = [];
    const line = batch.find((el) => el.hasAttribute("data-voice") && el.closest("section"));
    if (!line) return;
    const text = line.getAttribute("data-voice");
    const now = Date.now();
    if (text === lastSpoken && now - lastSpokenAt < 1500) return;  // no repeats
    lastSpoken = text; lastSpokenAt = now;
    speak(text);
  };
  const queue = (el) => {
    pending.push(el);
    if (!timer) timer = setTimeout(flush, 70);
  };

  const observe = (el) => {
    if (!el || el.nodeType !== 1) return;
    if (el.matches && el.matches("section.is-active")) {
      pending = [];                              // drop stale lines from the previous slide
      stop();
      if (el.hasAttribute("data-voice")) speak(el.getAttribute("data-voice"));
      return;
    }
    if (el.matches && el.matches("[data-step].step-visible")) queue(el);
    if (el.querySelectorAll) el.querySelectorAll("[data-step].step-visible").forEach(queue);
  };

  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "attributes" && m.attributeName === "class") observe(m.target);
      else if (m.type === "childList") m.addedNodes.forEach(observe);
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });

  console.info("[pixel-voice] ready — V toggles, 🔊 button for settings. Say hi, Pixel!");
})();
