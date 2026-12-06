// Narration script for the IEEE W1 deck (OpenDeck Audio Studio).
// The deck ships SILENT on purpose — every line is "" so nobody accidentally
// spends ElevenLabs credits. To add voice later:
//   1. Fill the lines below (one per slide, then one per data-step).
//   2. Open the deck → Studio → Audio studio → connect key + Voice ID → Generate.
//   3. Download narration-audio.js next to this folder, then run:
//        node build-standalone.mjs ieee-w1-deck.html
// Tip: spell acronyms with periods ("A.P.I.", "X.S.S."), respell numbers.
window.__NARRATION = {
  voiceId: "",
  modelId: "eleven_multilingual_v2",
  gapSeconds: 0.5,
  slides: [
    /* 01 Title      */ { lines: [""] },
    /* 02 Icebreaker */ { lines: ["", "", "", "", ""] },
    /* 03 Rules      */ { lines: ["", "", "", "", ""] },
    /* 04 Hook       */ { lines: ["", "", "", "", ""] },
    /* 05 Numbers    */ { lines: ["", "", "", ""] },
    /* 06 AI check   */ { lines: ["", "", "", "", "", ""] },
    /* 07 Setup      */ { lines: ["", "", "", "", ""] },
    /* 08 Target     */ { lines: ["", "", "", "", "", ""] },
    /* 09 Method     */ { lines: ["", "", "", "", "", "", ""] },
    /* 10 OWASP      */ { lines: ["", "", "", "", "", ""] },
    /* 11 Severity   */ { lines: ["", "", ""] },
    /* 12 Toolkit    */ { lines: ["", "", "", "", "", ""] },
    /* 13 Commands   */ { lines: ["", "", "", ""] },
    /* 14 Break      */ { lines: [""] },
    /* 15 ZAP missed */ { lines: ["", "", "", "", "", "", "", "", "", ""] },
    /* 16 CTF rules  */ { lines: ["", "", "", "", ""] },
    /* 17 Board      */ { lines: ["", "", "", "", ""] },
    /* 18 Hunt       */ { lines: ["", "", "", "", ""] },
    /* 19 Fix SQLi   */ { lines: ["", "", "", ""] },
    /* 20 Fix IDOR   */ { lines: ["", "", "", ""] },
    /* 21 Recipes    */ { lines: ["", "", "", "", ""] },
    /* 22 Prove      */ { lines: ["", "", "", "", ""] },
    /* 23 Score      */ { lines: ["", "", "", ""] },
    /* 24 Residual   */ { lines: ["", "", "", "", "", ""] },
    /* 25 Checklist  */ { lines: ["", "", "", "", "", "", ""] },
    /* 26 Clinic     */ { lines: ["", "", "", "", "", ""] },
    /* 27 Awards     */ { lines: ["", "", "", "", "", ""] },
    /* 28 Wrap       */ { lines: ["", ""] }
  ]
};
