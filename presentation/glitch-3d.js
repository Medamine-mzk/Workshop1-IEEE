/* Glitch in 3D — full-stage performer (v7).
 *
 * The 3D layer covers the WHOLE slide (transparent, pointer-events none), so
 * Glitch can stand anywhere. Choreography:
 *
 *   - BUBBLE-TETHERED: when one of his speech bubbles pops in, he GLITCH-INs
 *     right beside it (anchored to the bubble's live rectangle, feet on its
 *     baseline), zooms in ~1.12x while talking (lip-sync), and GLITCH-OUTs
 *     when the line ends. Bubble and robot appear and leave together.
 *   - HOST MOMENTS: the score-reveal slide pulls him center-stage for a jump;
 *     the title gets a wave; real-story slides give him a shocked pose.
 *   - ENTRANCE/EXIT: glitch-in = elastic scale 0 -> overshoot -> 1 with
 *     flicker jitters + hover-ring flash (~0.7s). glitch-out = shrink + drop.
 *   - MOVEMENT between spots: a fast dash-glide with squash & stretch.
 *   - HIDDEN on content-only slides: his every appearance means something.
 *
 * DEBUG/TEST HOOKS:
 *   window.__GLITCH3D.state() -> {ready, visible, mood, talking, asking, amp}
 *   window.__GLITCH3D.stage() -> {x, y, scale}  (robot feet position in px)
 *   window.__GLITCH3D.stop()  -> force glitch-out
 */
(function () {
  if (window.__GLITCH_3D) return; window.__GLITCH_3D = true;

  const ASK_MS = 800;
  const LEAVE_COOLDOWN = 2500;            // no re-enter within 2.5s of any exit
  const CAM_Z = 4.6, FOV = 34;
  const trace = (msg) => { try { console.info("[g3d] " + (performance.now() / 1000).toFixed(2) + " " + msg); } catch (e) {} };
  const layer = document.createElement("div");
  layer.id = "glitch3d";
  document.documentElement.appendChild(layer);

  const state = { ready: false, visible: false, mood: "hidden", talking: false, asking: false, amp: 0 };
  window.__GLITCH_3D_READY = true;
  window.__GLITCH3D = {
    state: () => Object.assign({}, state),
    stage: () => ({ x: stagePx.x, y: stagePx.y, scale: stagePx.s }),
    stop: () => { leave(); },
    // ms until a blocked summon may glitch in, + the 0.7s entrance. 0 when he
    // is already on stage or nothing blocks him. The narrator waits for this
    // so his voice never starts over an empty stage.
    pendingEnterDelay: () => {
      if (state.visible) return 0;
      const wait = Math.max(0, LEAVE_COOLDOWN - (performance.now() - lastLeaveAt));
      return wait + 750;
    },
  };

  function fail(msg) {
    try { layer.remove(); } catch (e) {}
    console.warn("[glitch3d] disabled:", msg);
  }

  if (!window.THREE) return fail("three.min.js not loaded");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { return fail("WebGL unavailable: " + e.message); }

  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  layer.appendChild(renderer.domElement);

  /* ── scene ──────────────────────────────────────────────────────────── */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.set(0, 0, CAM_Z);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xbfd4ff, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-2, 3, 4); scene.add(key);
  const fill = new THREE.PointLight(0xdfe9ff, 1.4, 12); fill.position.set(0.6, 1.4, 3.4); scene.add(fill);
  const rim = new THREE.PointLight(0x37c8ff, 6, 12); rim.position.set(2.4, 1.2, -2.2); scene.add(rim);
  const rim2 = new THREE.PointLight(0x23ff9b, 4, 10); rim2.position.set(-2.6, 0.4, -1.6); scene.add(rim2);

  const mat = (color, opt) => new THREE.MeshStandardMaterial(Object.assign({ color }, opt || {}));
  const WHITE = mat(0xf5fbff, { roughness: 0.35, metalness: 0.05 });
  const NAVY  = mat(0x16294d, { roughness: 0.5, metalness: 0.2 });
  const VISOR = mat(0x0b1220, { roughness: 0.15, metalness: 0.55 });
  const CYAN  = mat(0x37c8ff, { roughness: 0.4 });
  const GREEN = new THREE.MeshStandardMaterial({ color: 0x23ff9b, emissive: 0x23ff9b, emissiveIntensity: 2.2, roughness: 0.3 });
  const PINK  = mat(0xff9fc2, { roughness: 0.6 });

  const rig = new THREE.Group(); scene.add(rig);          // moves across the stage
  const robot = new THREE.Group(); rig.add(robot);        // scale/bob inside the rig

  // chest label
  const chestCanvas = document.createElement("canvas");
  chestCanvas.width = 256; chestCanvas.height = 128;
  const c2 = chestCanvas.getContext("2d");
  c2.fillStyle = "#16294d"; c2.fillRect(0, 0, 256, 128);
  c2.strokeStyle = "#37c8ff"; c2.lineWidth = 6; c2.strokeRect(8, 8, 240, 112);
  c2.fillStyle = "#9feaff"; c2.font = "800 58px 'JetBrains Mono', monospace";
  c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText("IEEE", 128, 66);
  const chestTex = new THREE.CanvasTexture(chestCanvas);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 40, 32), NAVY);
  body.scale.set(1, 0.88, 0.86); body.position.y = 0.02; robot.add(body);
  const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25),
    new THREE.MeshBasicMaterial({ map: chestTex, transparent: true }));
  chest.position.set(0, 0.05, 0.462); robot.add(chest);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.02, 12, 48), CYAN);
  trim.rotation.x = Math.PI / 2; trim.position.y = -0.2; robot.add(trim);

  const head = new THREE.Group(); head.position.y = 0.78; robot.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 40, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xf5fbff, roughness: 0.32, metalness: 0.04, clearcoat: 0.9, clearcoatRoughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.07 }));
  skull.scale.set(1, 0.86, 0.92); head.add(skull);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 24), VISOR);
  visor.scale.set(1.15, 0.58, 0.45); visor.position.set(0, 0.03, 0.3); head.add(visor);
  const ears = [];
  [-1, 1].forEach((sx) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 20), CYAN);
    ear.rotation.z = Math.PI / 2; ear.position.set(0.47 * sx, 0.02, 0); head.add(ear); ears.push(ear);
  });
  const eyes = new THREE.Group(); head.add(eyes);
  const eyeGeo = new THREE.BoxGeometry(0.1, 0.16, 0.05);
  const eyeL = new THREE.Mesh(eyeGeo, GREEN); eyeL.position.set(-0.088, 0.045, 0.44); eyes.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, GREEN); eyeR.position.set(0.088, 0.045, 0.44); eyes.add(eyeR);
  const brows = new THREE.Group(); head.add(brows);
  [-1, 1].forEach((sx) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.024, 0.04), WHITE);
    brow.position.set(0.09 * sx, 0.165, 0.44); brow.rotation.z = 0.16 * -sx; brows.add(brow);
  });
  [-1, 1].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), PINK);
    cheek.scale.set(1, 0.7, 0.6); cheek.position.set(0.215 * sx, -0.06, 0.4); head.add(cheek);
  });
  const mouth = new THREE.Group(); mouth.position.set(0, -0.115, 0.43); head.add(mouth);
  const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x23ff9b, emissive: 0x23ff9b, emissiveIntensity: 1.2, roughness: 0.3 }));
  mouthMesh.scale.set(0.72, 0.8, 1); mouth.add(mouthMesh);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.019, 10, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x23ff9b, emissive: 0x23ff9b, emissiveIntensity: 1.2 }));
  smile.rotation.z = Math.PI; smile.position.y = 0.04; mouth.add(smile);
  const ant = new THREE.Group(); ant.position.y = 0.4; head.add(ant);
  const antStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12), CYAN);
  antStem.position.y = 0.07; ant.add(antStem);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), GREEN);
  antTip.position.y = 0.17; ant.add(antTip);

  function makeArm(sx) {
    const g = new THREE.Group(); g.position.set(0.56 * sx, 0.2, 0); robot.add(g);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), CYAN); g.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.05, 0.22, 6, 14) : new THREE.CylinderGeometry(0.05, 0.05, 0.3, 14), WHITE);
    arm.position.y = -0.17; g.add(arm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 24), CYAN);
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.28; g.add(ring);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), WHITE);
    hand.position.y = -0.34; g.add(hand);
    return g;
  }
  const armR = makeArm(1), armL = makeArm(-1);
  armL.rotation.z = 0.55; armR.rotation.z = -0.55;

  const hover = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0x37c8ff, emissive: 0x37c8ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.55 }));
  hover.rotation.x = Math.PI / 2; hover.position.y = -0.52; robot.add(hover);
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const s2 = shadowCanvas.getContext("2d");
  const grad = s2.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(0,0,0,0.45)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  s2.fillStyle = grad; s2.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.9; rig.add(shadow);

  /* landing pad: a floor ring at his feet. It appears where he lands, follows
   * him when he dashes, and stays dimmed where he last stood after he leaves
   * (so the spot he vacated still reads as "his place"). It clears on slide
   * change, so a fresh slide never shows a pad before he arrives. */
  const padMat = new THREE.MeshBasicMaterial({ color: 0x37c8ff, transparent: true, opacity: 0, depthWrite: false });
  const pad = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 48), padMat);
  pad.rotation.x = -Math.PI / 2; pad.visible = false; scene.add(pad);
  const padWorld = { x: 0, y: 0 };
  let padOpacity = 0, padTarget = 0, padClearing = false;

  /* ── stage mapping (px <-> world) ───────────────────────────────────── */
  const halfH = () => Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
  const BASE_S = 0.5;                       // ~240px tall robot at 1080p
  const stagePx = { x: 0, y: 0, s: 0 };     // feet position in px + on-screen scale
  function worldFromPx(px, py) {
    const vw = layer.clientWidth || 1920, vh = layer.clientHeight || 1080;
    const hh = halfH(), hw = hh * (vw / vh);
    return { x: (px / vw * 2 - 1) * hw, y: (0.5 - py / vh) * 2 * hh };
  }

  /* ── choreography state machine ─────────────────────────────────────── */
  // mode: "hidden" | "enter" | "live" | "exit"
  let mode = "hidden";
  let anchor = { x: 0, y: 0, s: BASE_S };   // px feet target
  let enterT = 0, exitT = 0;                 // 0..1 progress
  let squash = 0;                            // dash stretch timer
  const voicedOn = new WeakSet();            // bubbles currently revealed
  const finished = new WeakSet();            // bubbles whose line already completed
  const cur = { armR: -0.55, armL: 0.55, lean: 0, eye: 1, tilt: 0 };
  const targets = {
    idle:    { armR: -0.55, armL: 0.55, lean: 0.00, eye: 1.00, tilt: 0 },
    asking:  { armR: -2.2,  armL: 0.50, lean: 0.02, eye: 1.06, tilt: 0.05 },
    talking: { armR: -1.0,  armL: 0.50, lean: 0.07, eye: 1.02, tilt: 0 },
    wave:    { armR: -2.6,  armL: 0.50, lean: 0.00, eye: 1.10, tilt: 0.06 },
    shocked: { armR: -1.2,  armL: 1.2,  lean: -0.09, eye: 1.45, tilt: -0.04 },
    nod:     { armR: -0.55, armL: 0.55, lean: 0.05, eye: 1.00, tilt: 0 },
    tilt:    { armR: -0.65, armL: 0.60, lean: 0.03, eye: 1.04, tilt: 0.12 },
    jump:    { armR: -2.5,  armL: -2.5, lean: 0.00, eye: 1.25, tilt: 0 },
  };
  let mood = "hidden", moodUntil = 0;
  let lastLeaveAt = -99999;                  // leave-cooldown: no re-enter within 1.2s
  function setMood(m, ms) {
    if (!targets[m]) return;
    mood = m; moodUntil = performance.now() + (ms || 0);
    state.mood = m;
    if (m !== "talking" && m !== "asking") { state.talking = false; state.asking = false; }
  }
  let jumpV = 0, jumpY = 0;

  /* ── strict lifecycle: enter -> talk -> leave, ALWAYS ────────────────── */
  let activeBubble = null, bubbleStep = 0, dwellTimer = null;
  function clearDwell() { if (dwellTimer) { clearTimeout(dwellTimer); dwellTimer = null; } }
  function armDwell() {
    clearDwell();
    // if no voice plays (Narrate off), he still leaves on his own
    dwellTimer = setTimeout(function () { if (!state.talking) { trace("dwell cap -> leave"); leave(); } }, ASK_MS + 4000);
  }
  function leave() {
    clearDwell();
    if (curAudio) clearPending(curAudio);
    // his scene ends: complete the sentence, then the bubble fades with him
    if (activeBubble) {
      completeWords(activeBubble);
      if (!window.__EXPORT_CAPTURE) activeBubble.classList.add("scene-done");
    }
    activeBubble = null; bubbleStep = 0;
    state.talking = false; state.asking = false;
    lastLeaveAt = performance.now();
    if (mode === "hidden" || mode === "exit") return;
    glitchOut();
  }
  function scheduleOut(el) {
    // de-raced: the engine's stopAudio->play handoff fires pause then play;
    // a live element aborts the scheduled exit, everything else leaves.
    clearPending(el);
    const t = setTimeout(function () {
      pendings.delete(el);
      if (el && !el.paused) return;
      trace("scheduled exit fires -> leave");
      state.talking = false;
      leave();
    }, 250);
    pendings.set(el, t);
  }

  function clampAnchor(a) {
    const vw = layer.clientWidth || 1920, vh = layer.clientHeight || 1080;
    a.x = Math.max(130, Math.min(vw - 130, a.x));
    a.y = Math.max(200, Math.min(vh - 60, a.y));
    return a;
  }
  function anchorFromRect(r) {
    const vw = layer.clientWidth || 1920;
    return clampAnchor({ x: r.right + 40 + 130, y: r.bottom + 30 });
  }
  function centerAnchor() {
    const vw = layer.clientWidth || 1920, vh = layer.clientHeight || 1080;
    return { x: vw * 0.5, y: vh * 0.74 };
  }

  function glitchIn(a, moodName, force) {
    if (!force && performance.now() - lastLeaveAt < LEAVE_COOLDOWN) {
      trace("glitch-in BLOCKED (leave cooldown)");
      return;
    }
    trace("glitch-in @(" + Math.round(a.x) + "," + Math.round(a.y) + ") mood=" + (moodName || "idle"));
    anchor = clampAnchor(Object.assign({}, a));
    mode = "enter"; enterT = 0;
    state.visible = true;
    armDwell();
    setMood(moodName || "idle", moodName === "asking" ? ASK_MS + 50 : 1600);
  }
  function glitchOut() {
    trace("glitch-out (mode " + mode + ")");
    if (mode === "hidden" || mode === "exit") return;
    mode = "exit"; exitT = 0;
    state.visible = false; state.talking = false; state.asking = false;
  }
  function dashTo(a) {
    anchor = clampAnchor(Object.assign({}, a));
    squash = 1;                              // squash & stretch while dashing
  }

  // bubble tether: any [data-voice] that becomes visible summons him
  /* ── bubble teleprompter (words stream with the voice) ──────────────── */
  function prepareBubbleWords(el) {
    if (el.__words) return;                          // idempotent
    const spans = [];
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {                  // text node -> word spans
          const parts = (child.textContent || "").split(/(\s+)/).filter(w => w.length);
          const frag = document.createDocumentFragment();
          for (const w of parts) {
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); continue; }
            const s = document.createElement("span");
            s.className = "w"; s.textContent = w;
            frag.appendChild(s); spans.push(s);
          }
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains("who")) {
          walk(child);                               // keep inline styling (b, code…)
        }
      }
    };
    walk(el);
    el.__words = spans; el.__reveal = 0;
  }
  function revealWords(el, count) {
    if (!el || !el.__words) return;
    el.__words.forEach((s, i) => s.classList.toggle("on", i < count));
    el.__reveal = count;
  }
  function completeWords(el) { revealWords(el, (el.__words || []).length); }
  function resetWords(el) { revealWords(el, 0); }

  let queuedSummon = null;                   // a cooldown-blocked summon, retried when the door opens
  function summon(el, moodName, force) {
    const label = (el.closest("section") || {}).dataset?.label || "";
    const onCooldown = performance.now() - lastLeaveAt < LEAVE_COOLDOWN;
    const alreadyDone = finished.has(el) && voicedOn.has(el);
    if (!force && (onCooldown || alreadyDone)) {
      trace("bubble [" + label + "] summon BLOCKED (" + (onCooldown ? "leave cooldown" : "line already completed") + ")");
      if (onCooldown) {
        // the robot must appear for his line, even if a few seconds late:
        // the latest blocked summon wins, and it fires the moment the door
        // opens, but ONLY if his bubble is still the newest revealed step of
        // the active slide (the user may have advanced past his scene by now).
        if (queuedSummon) clearTimeout(queuedSummon.t);
        queuedSummon = { el: el, mood: moodName, t: setTimeout(function () {
          queuedSummon = null;
          const sec = el.closest("section");
          if (!sec || !sec.classList.contains("is-active")) return;
          const st = parseInt(el.getAttribute("data-step"), 10) || 0;
          let maxStep = 0;
          sec.querySelectorAll("[data-step].step-visible").forEach((n) => {
            const k = parseInt(n.getAttribute("data-step"), 10) || 0;
            if (k > maxStep) maxStep = k;
          });
          if (st >= maxStep) summon(el, moodName);
        }, LEAVE_COOLDOWN - (performance.now() - lastLeaveAt) + 80) };
      }
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0) return;
    activeBubble = el;
    bubbleStep = parseInt(el.getAttribute("data-step"), 10) || 0;
    // fresh scene: reset the teleprompter, clear any "scene done" fade
    prepareBubbleWords(el);
    el.classList.remove("scene-done");
    resetWords(el);
    clearTimeout(el.__mimeTimer);
    const a = anchorFromRect(r);
    const decision = (mode === "hidden" || mode === "exit") ? "ENTER" : "DASH";
    trace("bubble [" + label + "] step" + bubbleStep + " -> " + decision + (force ? " (forced)" : "") + " (mood " + moodName + ")");
    if (decision === "ENTER") {
      if (window.__EXPORT_CAPTURE) {
        completeWords(el);                     // captures show the full sentence
      } else {
        // with Narrate off, a fixed-pace typewriter starts after the ask beat
        el.__mimeTimer = setTimeout(function () {
          if (!state.talking && activeBubble === el && !el.__mime) {
            trace("no voice playing: typewriter at reading pace");
            el.__mime = setInterval(function () {
              if (activeBubble !== el || state.talking) { clearInterval(el.__mime); el.__mime = null; return; }
              revealWords(el, Math.min((el.__reveal || 0) + 1, el.__words.length));
            }, 140);
          }
        }, ASK_MS + 120);
      }
      armDwell();
      glitchIn(a, moodName, force);
    } else {
      dashTo(a);
      setMood(moodName, moodName === "asking" ? ASK_MS + 50 : 1600);
    }
  }
  function bubbleAppeared(el) {
    const label = (el.closest("section") || {}).dataset?.label || "";
    const moodName = label === "Title" ? "wave"
                   : /^Real story/.test(label) ? "shocked"
                   : "asking";
    summon(el, moodName, false);
  }
  function stepReaction(el) {
    const sec = el.closest("section");
    const label = (sec || {}).dataset?.label || "";
    if (label === "0 → 18" && mode === "hidden") {
      glitchIn(centerAnchor(), "jump"); jumpV = 3.4;
    } else if (sec && sec.classList.contains("is-active") && mode === "live" &&
               mood !== "talking" && mood !== "asking") {
      setMood("nod", 450);
    }
  }
  function watchDeck() {
    // A bubble counts as "appeared" ONLY when it gains step-visible
    // (hidden -> visible). Later class churn on the same element
    // (step-current -> step-past when the talk advances) must NOT
    // re-summon him — that was the disappear/reappear bug.
    // voicedOn + finished live in the closure scope (shared with the play pipeline)
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type !== "attributes") continue;
        const t = m.target;
        if (t.matches && t.matches("section.is-active")) {
          // slide changed: whatever scene was running, it ends now; the pad clears too
          padClearing = true;
          if (state.visible) { trace("slide changed -> leave"); leave(); }
        } else if (t.matches && t.matches("[data-voice]")) {
          const on = t.classList.contains("step-visible");
          if (on && !voicedOn.has(t)) { voicedOn.add(t); bubbleAppeared(t); }
          else if (!on && voicedOn.has(t)) { voicedOn.delete(t); finished.delete(t); }
        } else if (t.matches && t.matches("[data-step].step-visible")) {
          // advanced past his bubble? then his scene is over — leave, always.
          const st = parseInt(t.getAttribute("data-step"), 10) || 0;
          if (activeBubble && st > bubbleStep &&
              t.closest("section") === activeBubble.closest("section")) {
            trace("advanced past bubble (step " + st + " > " + bubbleStep + ") -> leave");
            leave();
          }
          stepReaction(t);
        }
      }
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  /* ── play pipeline ──────────────────────────────────────────────────── */
  const seen = new WeakSet();
  let curAudio = null;
  const pendings = new WeakMap();
  function clearPending(el) {
    const t = pendings.get(el);
    if (t) { clearTimeout(t); pendings.delete(el); }
    if (state.asking) { state.asking = false; if (mode === "live") setMood("idle", 300); }
  }
  function stopAll() {
    state.talking = false; state.asking = false;
    if (mode === "live") setMood("idle", 400);
    try { if (window.__pixelAvatar) window.__pixelAvatar.stop(); } catch (e) {}
  }
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    hook(this);
    curAudio = this;
    const el = this;
    const args = arguments;
    clearPending(el);
    state.asking = mood === "asking";
    // asks first: hold the current pose (wave/shocked/asking) for ASK_MS,
    // then talk. A pause arriving in between cancels the pending start.
    trace("talk scheduled (+800ms)");
    pendings.set(el, setTimeout(function () {
      pendings.delete(el);
      // PLAY-DRIVEN ANCHOR: his line is due, so he MUST be on stage beside
      // the revealed bubble — even if the class observer missed the reveal
      // (back-arrivals, resets, fast navigation).
      if (!state.visible || mode === "hidden" || mode === "exit") {
        const bubble = document.querySelector("section.is-active [data-voice].step-visible");
        if (bubble) {
          const label = (bubble.closest("section") || {}).dataset?.label || "";
          const moodName = /^Real story/.test(label) ? "shocked" : "asking";
          trace("play-driven entrance beside the revealed bubble");
          summon(bubble, moodName, true);   // force: his voice is already due
        }
      }
      state.asking = false; state.talking = true;
      clearDwell();   // a playing clip manages its own exit (pause/ended)
      if (el.__mime) { clearInterval(el.__mime); el.__mime = null; }
      setMood("talking", 10 * 60 * 1000);
      trace("talk starts");
      try { if (window.__pixelAvatar) window.__pixelAvatar.start(el); } catch (e) {}
      origPlay.apply(el, args);
    }, ASK_MS));
  };
  function hook(el) {
    if (!el || seen.has(el)) return;
    seen.add(el);
    el.addEventListener("pause", function () { scheduleOut(el); });
    el.addEventListener("ended", function () {
      if (activeBubble) finished.add(activeBubble);   // his line completed: scene final
      scheduleOut(el);
    });
  }

  /* ── amplitude feed (owned by pixel-avatar) ─────────────────────────── */
  function amp() {
    if (!state.talking) return 0;
    try { return Math.max(0, Math.min(1, window.__pixelAmp ? window.__pixelAmp() : 0)); }
    catch (e) { return 0; }
  }

  /* ── render loop ────────────────────────────────────────────────────── */
  const clock = new THREE.Clock();
  let tIdle = Math.random() * 10;
  function resize() {
    const w = layer.clientWidth || window.innerWidth, h = layer.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(layer);
  resize();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const now = performance.now();
    if (now > moodUntil && ["wave", "shocked", "nod", "tilt", "jump", "asking"].includes(mood)) {
      setMood(state.talking ? "talking" : "idle", 200);
    }
    const tgt = targets[mood] || targets.idle;
    const k = 1 - Math.pow(0.0015, dt);
    cur.armR += (tgt.armR - cur.armR) * k;
    cur.armL += (tgt.armL - cur.armL) * k;
    cur.lean += (tgt.lean - cur.lean) * k;
    cur.eye  += (tgt.eye  - cur.eye)  * k * 1.6;
    cur.tilt += (tgt.tilt - cur.tilt) * k;

    // entrance / exit progress
    if (mode === "enter") {
      enterT = Math.min(1, enterT + dt / 0.7);
      if (enterT >= 1) { mode = "live"; enterT = 1; }
    } else if (mode === "exit") {
      exitT = Math.min(1, exitT + dt / 0.38);
      if (exitT >= 1) { mode = "hidden"; exitT = 0; }
    }
    if (squash > 0) squash = Math.max(0, squash - dt * 4);

    // position & scale
    const vw = layer.clientWidth || 1920, vh = layer.clientHeight || 1080;
    const w = worldFromPx(anchor.x, anchor.y);
    const lifeT = mode === "enter" ? enterT : (mode === "exit" ? 1 - exitT : (mode === "live" ? 1 : 0));
    const elastic = mode === "enter"
      ? (enterT < 0.7 ? enterT / 0.7 * 1.14 : 1.14 - 0.14 * ((enterT - 0.7) / 0.3))
      : lifeT;
    const jitter = mode === "enter" && enterT < 0.45 ? (Math.sin(enterT * 90) > 0 ? 1 : -1) * 26 * (1 - enterT) : 0;
    const flicker = mode === "enter" && enterT < 0.3 ? (Math.sin(enterT * 70) > -0.3) : true;

    const px = anchor.x + jitter;
    const py = anchor.y;
    const wp = worldFromPx(px, py);
    const S = BASE_S * elastic * (1 + squash * 0.06);
    rig.position.set(wp.x, wp.y - 0.55 * S + jumpY, 0);
    rig.scale.setScalar(Math.max(0.0001, S * (1 - (1 - lifeT) * 0.2)));
    rig.visible = flicker && lifeT > 0.02;
    robot.scale.x = 1 + squash * 0.16;
    robot.scale.y = 1 - squash * 0.12;
    stagePx.x = px; stagePx.y = py; stagePx.s = S;

    // landing pad update: tracks feet while present, dims in place after exit
    if (mode === "enter" || mode === "live") {
      padWorld.x = wp.x; padWorld.y = wp.y - 1.5 * S;
      padTarget = 0.42;
    } else if (mode === "exit") {
      padTarget = padClearing ? 0 : 0.18;
    }
    if (padClearing && padOpacity < 0.02) padClearing = false;
    padOpacity += (padTarget - padOpacity) * Math.min(1, dt * 4);
    pad.material.opacity = padOpacity;
    pad.visible = padOpacity > 0.01;
    pad.position.set(padWorld.x, padWorld.y, -0.01);
    pad.scale.setScalar(Math.max(0.15, S * 1.05));

    // idle life
    tIdle += dt;
    const talking = state.talking;
    const bob = talking ? 0.05 : 0.028;
    robot.position.y = Math.sin(tIdle * (talking ? 7 : 2.1)) * bob + jumpY;
    robot.rotation.y = Math.sin(tIdle * 0.6) * 0.08;
    robot.rotation.x = cur.lean * (talking ? 1 : 0.6);
    robot.rotation.z = cur.tilt * 0.4;
    armR.rotation.z = cur.armR + (mood === "wave" ? Math.sin(tIdle * 9) * 0.28 : 0);
    armL.rotation.z = cur.armL + (mood === "shocked" ? Math.sin(tIdle * 6) * 0.1 : Math.sin(tIdle * 1.7) * 0.05);
    const nod = mood === "nod" ? Math.sin(tIdle * 18) * 0.12 : 0;
    head.rotation.x = nod + (talking ? Math.sin(tIdle * 8.5) * 0.045 : Math.sin(tIdle * 1.3) * 0.03);
    head.rotation.z = Math.sin(tIdle * 0.9) * 0.04 + cur.tilt * 0.35;
    head.rotation.y = Math.sin(tIdle * 0.5) * 0.07;
    const blink = (Math.sin(tIdle * 1.1) > 0.985) ? 0.15 : 1;
    eyes.scale.set(1, blink * cur.eye, 1);
    eyeL.scale.setScalar(cur.eye); eyeR.scale.setScalar(cur.eye);

    const a = amp();
    state.amp = a;
    mouthMesh.scale.set(0.72, 0.55 + 1.5 * a, 1);
    mouthMesh.material.emissiveIntensity = 0.9 + 2.2 * a;
    smile.visible = !talking && a < 0.02;
    mouthMesh.visible = talking || a > 0.03 || mood === "shocked";

    // teleprompter: words stream in sync with the voice
    if (talking && activeBubble && curAudio && !curAudio.paused) {
      const d = curAudio.duration;
      if (d && isFinite(d)) {
        const n = (activeBubble.__words || []).length;
        if (n) revealWords(activeBubble, Math.min(n, Math.ceil((curAudio.currentTime / d) * n * 1.12)));
      }
    }

    antTip.material.emissiveIntensity = 1.2 + Math.sin(tIdle * 4) * 0.6 + (mode === "enter" ? 2 : 0);
    ant.rotation.z = Math.sin(tIdle * 2.4) * 0.1;
    hover.rotation.z += dt * 1.4;
    hover.scale.setScalar(1 + Math.sin(tIdle * 3) * 0.04 + (mode === "enter" ? enterT * 0.35 : 0));
    shadow.material.opacity = 0.32 * Math.max(0, Math.min(1, lifeT));
    shadow.scale.setScalar(1 - jumpY * 0.25);

    if (jumpV !== 0 || jumpY > 0) {
      jumpY += jumpV * dt; jumpV -= 10.5 * dt;
      if (jumpY <= 0) { jumpY = 0; jumpV = (mood === "jump" && now < moodUntil) ? 3.0 : 0; }
    }

    renderer.render(scene, camera);
  }

  state.ready = true;
  watchDeck();
  frame();
  console.info("[glitch3d] v9.2 — full-stage Glitch live: enters with his bubble, talks, and ALWAYS leaves (hidden stays hidden).");
})();
