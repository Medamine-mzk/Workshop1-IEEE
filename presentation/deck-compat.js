/* deck-compat.js — back-navigation replay shim for the talk deck.
 *
 * OpenDeck's rule: ← (previous slide) lands FULLY revealed, but any other
 * back-arrival (thumbnail rail jump, Home) starts the slide at step 0, so a
 * slide the audience already saw appears almost empty ("no content").
 *
 * This shim makes every back-arrival REPLAY the steps automatically: it waits
 * for the slide to settle, then fires real ArrowRight keydowns through the
 * engine's normal pipeline, so the reveals (and their animations) rebuild
 * themselves in fast-forward. A real keypress from the user cancels it.
 * Narration is muted during the replay so no clip double-plays.
 */
(function () {
  if (window.__deckCompat) return; window.__deckCompat = true;

  const STEP_MS = 300;      // one synthetic reveal every 300ms
  const SETTLE_MS = 450;    // wait for the slide switch to settle
  let lastActive = null;
  let replayTimer = null;

  const sections = () => Array.from(document.querySelectorAll("deck-stage > section"));
  const activeIdx = () => sections().findIndex((s) => s.hasAttribute("data-deck-active"));
  const maxStepOf = (s) => Math.max(0, ...Array.from(s.querySelectorAll("[data-step]"))
    .map((el) => parseInt(el.getAttribute("data-step"), 10) || 0));
  const dotsOn = (s) => s.querySelectorAll(".step-dots .dot.on").length;

  function stopReplay() {
    if (replayTimer) { clearInterval(replayTimer); replayTimer = null; }
  }

  // any REAL keypress from the user cancels the replay
  document.addEventListener("keydown", (e) => { if (!e.__synthetic) stopReplay(); }, true);

  function setNarration(on) {
    try { if (window.deckNarration && deckNarration.narration) deckNarration.narration(on); } catch (e) {}
  }

  function replay(s, idx) {
    const max = maxStepOf(s);
    if (max <= 0 || dotsOn(s) > 0) return;   // nothing to rebuild (← already fully reveals)
    // narration off during the fast-forward, restored to its previous state after
    let narrWasOn = false;
    try { if (window.deckNarration && deckNarration.status) narrWasOn = !!deckNarration.status().narrationOn; } catch (e) {}
    setNarration(false);
    let n = 0;
    replayTimer = setInterval(() => {
      if (activeIdx() !== idx) { stopReplay(); setNarration(narrWasOn); return; }   // user moved on
      if (n >= max || dotsOn(s) >= max) { stopReplay(); setNarration(narrWasOn); return; }
      const ev = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
      ev.__synthetic = true;
      (document.body || document).dispatchEvent(ev);
      n++;
    }, STEP_MS);
  }

  window.addEventListener("message", (e) => {
    const d = e.data || {};
    if (typeof d.slideIndexChanged !== "number") return;
    stopReplay();
    const idx = d.slideIndexChanged;
    const reset = d.deckReset === true;
    const secs = sections();
    const s = secs[idx];
    if (!s) { lastActive = null; return; }
    const oldIdx = lastActive ? secs.indexOf(lastActive) : -1;
    lastActive = s;
    if (oldIdx < 0 || (oldIdx === idx && !reset)) return;   // boot / same slide
    if (idx > oldIdx && !reset) return;                     // forward arrival: fresh slide is correct
    // back-arrival or Reset: if it landed unrevealed, rebuild it
    setTimeout(() => {
      if (activeIdx() === idx) replay(s, idx);
    }, SETTLE_MS);
  });
})();
