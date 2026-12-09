// Narration script for the IEEE W1 TALK deck (single source of truth for
// Glitch's spoken lines). Clips are baked by:
//     $env:ELEVEN_API_KEY = "..."   (or leave empty for the free edge-tts voice)
//     optional: $env:ELEVEN_VOICE = "Jessica"   (voice name override)
//     python make-narration-audio.py [--force]
//
// Lines use spoken-style respellings ("A.I.", "X.S.S.", "forty-five percent").
// These live ONLY here, never in the slide markup. If you edit a line,
// re-run the generator to refresh the baked audio.
//
// SYNC RULE: a line's index in lines[] must equal the data-step value of the
// bubble that carries it (lines[0] = slide entry). Every voiced slide must
// also show a Glitch SVG, so the robot is on screen while he speaks.
window.__NARRATION = {
  voiceId: "",
  modelId: "eleven_multilingual_v2",
  gapSeconds: 0.6,
  slides: [
    /* 01 Title         */ { lines: ["", "Hi! I'm Glitch, your lab partner for today... One question first: do you think your app is really safe? Keep that answer in mind."] },
    /* 02 Poll          */ { lines: ["", "", "", "", "It works... and it's safe... are two different sentences. Today is about the second one."] },
    /* 03 Today's plan  */ { lines: [""] },
    /* 04 Rules         */ { lines: ["", "Teacher, may I? Here is the serious part: today, only I hack... and only my own laptop. Never try this on systems you don't own.", "", ""] },
    /* 05 Theory 1      */ { lines: ["", "", "", "", "", "Three machines talk on every Login... The browser asks, the server builds, the database answers... Remember this map: every hack today lives somewhere on it."] },
    /* 06 Demo 1        */ { lines: ["", "", "", "Wait, teacher... One quote. The password check just disappeared... And no, your project is not different."] },
    /* 07 Numbers       */ { lines: ["", "", ""] },
    /* 08 AI check      */ { lines: ["", "", "", "", "", "", "Fine, I'll say it myself: I am an A.I... and in one benchmark, roughly forty-five percent of A.I. code had a flaw... So check my work. Always.", ""] },
    /* 09 Secure        */ { lines: ["", "", "", "", "", "", ""] },
    /* 10 Demo 2        */ { lines: ["", "", "", "Any visitor... not even logged in... just told the database to hand over everything."] },
    /* 11 Theory 2      */ { lines: ["", "", "", "", "", "The server knew WHO she was... It never asked WHAT she may open."] },
    /* 12 Demo 3        */ { lines: ["", "", "", "She never hacked anything... She changed a one into a two... The server never asked: is this order yours?"] },
    /* 13 Equifax story */ { lines: ["", "", "", "", "One missing update... One hundred and forty-seven million people... The fix was free... and it sat there for two months."] },
    /* 14 Uber story    */ { lines: ["", "", "", "", "They pushed and pushed... until someone clicked accept... The strongest tech in the room lost to one phone notification."] },
    /* 15 Percentages   */ { lines: ["", "", "", "", ""] },
    /* 16 Research      */ { lines: ["", ""] },
    /* 17 OWASP         */ { lines: ["", "", "", "", "", ""] },
    /* 18 Theory 3      */ { lines: ["", "", "", "", "", "This card is a J.W.T. The stamp is safe only if the secret is hard to guess. And secret123 is not."] },
    /* 19 Demo 4        */ { lines: ["", "", "", "I copied the card... and signed it myself... The secret was secret123."] },
    /* 20 Theory 4      */ { lines: ["", "", "", "", "", "The browser cannot tell your text from real code. That is the whole problem."] },
    /* 21 Demo 5        */ { lines: ["", "", "", "It's called X.S.S., cross-site scripting... And it's stored: every future visitor runs it, not just the first one."] },
    /* 22 Secrets       */ { lines: ["", "", "", "A secret in the browser is not a secret... It's a gift with a bow on it."] },
    /* 23 Tunisia       */ { lines: ["", "", "", "", "", "", "This is here... And the law is here too."] },
    /* 24 Who+aftermath */ { lines: ["", "", "", "", "Nobody is too small to be scanned... Bots do not check your age, your grade, or your prize list."] },
    /* 25 Toolbox opener */ { lines: ["", "", "", "These are the real tools... They find the surface. You will find the logic."] },
    /* 26 Toolbox 1/4   */ { lines: ["", "", "", "", "nmap and gobuster knock on every door... Whatever answers, they note it."] },
    /* 27 Toolbox 2/4   */ { lines: ["", "", "", "", "Z.A.P. reads every page you serve... But it cannot think like you."] },
    /* 28 Toolbox 3/4   */ { lines: ["", "", "", "", "sqlmap does in one minute what took you five... Machines repeat, humans invent."] },
    /* 29 Toolbox 4/4   */ { lines: ["", "", "", "", "", "gitleaks reads your history like a detective... Nothing you committed stays hidden."] },
    /* 30 Live scans    */ { lines: ["", "", "", "", "Impressive, right? Wait for it... Now count what they did not say."] },
    /* 31 ZAP reveal    */ { lines: ["", "", "", "", "", "", "", "", "", "And that, students... is why they pay security people. Robots help... Humans decide."] },
    /* 32 Human job     */ { lines: ["", "", "", "", ""] },
    /* 33 Fix           */ { lines: ["", "", "", ""] },
    /* 34 Verify        */ { lines: ["", "", "", "", ""] },
    /* 35 Checklist     */ { lines: ["", "", "", "", "", "", ""] },
    /* 36 Closing       */ { lines: ["", "Thanks everyone! And remember: I can help you build fast... but only you can make it safe. Now, phones out: the quiz is live!", ""] }
  ]
};
