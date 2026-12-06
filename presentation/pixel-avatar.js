/* Glitch's 2D mouth + analyser — the 3D layer's engine room.
 *
 * glitch-3d.js OWNS the play pipeline (the ask-first beat, the delayed
 * audio start). This file exposes the primitives it drives:
 *   window.__pixelAvatar.ask()        -> SVG robots raise their hand
 *   window.__pixelAvatar.start(el)    -> SVG mouths animate while talking
 *   window.__pixelAvatar.stop()       -> faces return to rest
 *   window.__pixelAmp()               -> 0..1 real audio amplitude
 *                                        (drives the 3D mouth too)
 */
(function () {
  if (window.__PIXEL_AVATAR) return; window.__PIXEL_AVATAR = true;

  let actx = null, analyser = null, wired = false;
  let buf = null, playing = false, raf = 0;
  let mouths = [], talkables = [];

  function collect() {
    mouths = []; talkables = [];
    document.querySelectorAll("section.is-active .pixel").forEach(function (svg) {
      talkables.push(svg);
      const open = svg.querySelector(".mouth-open");
      if (!open) return;
      mouths.push({
        open: open,
        smile: svg.querySelector(".mouth-smile"),
        base: open.getAttribute("opacity") || "1",
      });
    });
  }

  function ensureGraph(el) {
    if (wired) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC();
      const src = actx.createMediaElementSource(el);
      analyser = actx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      analyser.connect(actx.destination);   // keep the sound audible
      buf = new Uint8Array(analyser.fftSize);
      wired = true;
    } catch (e) {
      wired = false;                        // fake loop still runs
      console.warn("[glitch] WebAudio unavailable, using fake lip-sync:", e);
    }
  }

  function amplitude() {
    if (!wired || !analyser) return 0.35 + 0.3 * Math.abs(Math.sin(Date.now() / 90));
    analyser.getByteTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = Math.abs(buf[i] - 128) / 128;
      if (v > peak) peak = v;
    }
    return Math.min(1, peak * 2.4);
  }

  function frame() {
    if (!playing) return;
    const a = amplitude();
    for (const m of mouths) {
      m.open.style.opacity = String(Math.min(1, Math.max(parseFloat(m.base) || 0.6, 0.25 + 0.85 * a)));
      m.open.style.transform = "scaleY(" + (0.35 + 0.95 * a).toFixed(3) + ")";
      if (m.smile) m.smile.style.opacity = "0";
    }
    raf = requestAnimationFrame(frame);
  }

  function startTalking(el) {
    collect();
    talkables.forEach(function (p) { p.classList.remove("asking"); p.classList.add("talking"); });
    ensureGraph(el);   // ALWAYS wire the analyser: the 3D mouth feeds on it
    if (actx && actx.state === "suspended") { try { actx.resume(); } catch (e) {} }
    if (!mouths.length) return;   // no 2D robots in this deck: the 3D layer animates instead
    playing = true;
    cancelAnimationFrame(raf);
    frame();
  }

  function stop() {
    if (playing) {
      playing = false;
      cancelAnimationFrame(raf);
    }
    document.querySelectorAll(".pixel.talking, .pixel.asking").forEach(function (p) {
      p.classList.remove("talking"); p.classList.remove("asking");
    });
    mouths.forEach(function (m) {
      m.open.style.opacity = m.base;
      m.open.style.transform = "";
      if (m.smile) m.smile.style.opacity = "";
    });
  }

  window.__pixelAmp = function () {
    return wired && analyser ? amplitude() : (0.35 + 0.3 * Math.abs(Math.sin(Date.now() / 90)));
  };
  window.__pixelAvatar = {
    ask: function () { collect(); talkables.forEach(function (p) { p.classList.add("asking"); }); },
    start: startTalking,
    stop: stop,
  };
})();
