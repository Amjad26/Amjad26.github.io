/* COAL Lab 15: switches on P1 travel through A to the LEDs on P2 (and why MOV A,P2 breaks it) */
(function () {
  const { text, reg, code, H } = CK;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "setup", label: "Set up the ports" }, { id: "loop", label: "Copy loop" }],
    legend: [["p", "Changed by this instruction"]],
    fields: [{ id: "s", label: "Switches", value: "A5", type: "select", options: ["A5", "0F", "F0", "81"] }, { id: "v", label: "Version", value: "fixed: MOV P2,A", type: "select", options: ["fixed: MOV P2,A", "as printed: MOV A,P2"] }],
    build(v) {
      const sw = parseInt(v.s, 16), bug = v.v.startsWith("as"), S = [];
      const SRC = ["        ORG 0", "        MOV A,#0", "        MOV P2,A", "        MOV A,#0FFH", "        MOV P1,A", "BACK:   MOV A,P1", bug ? "        MOV A,P2" : "        MOV P2,A", "        SJMP BACK"];
      let A = 0, P1 = 0xFF, P2 = 0xFF;
      const row = (y, lab, val, kind) => text(80, y + 4, lab, "ck-rn", "end") + Array.from({ length: 8 }, (_, b) => { const on = (val >> (7 - b)) & 1; return kind === "sw" ? `<rect x="${100 + b * 30}" y="${y - 14}" width="16" height="28" rx="4" class="ck-sw"/><rect x="${102 + b * 30}" y="${on ? y - 12 : y}" width="12" height="12" rx="3" class="ck-swk"/>` : `<circle cx="${108 + b * 30}" cy="${y}" r="10" class="led ${on ? "on" : ""}"/>`; }).join("") + text(360, y + 4, H(val, 2) + "h", "ck-s", "start");
      const view = (line, hot) => FX.svg(620, 180, row(30, "switches", sw, "sw") + row(76, "P1 pins", P1 & sw, "led") + reg(420, 60, "A", H(A, 2), hot === "A" ? "p" : "", 110) + row(140, "P2 LEDs", P2, "led") + (hot === "P2" ? '<rect x="90" y="122" width="250" height="36" rx="8" class="ck-hl"/>' : ""), 620) + code(SRC, line);
      S.push({ stage: "setup", title: "After reset every latch holds FF", text: "All the port latches are 1s, so all LEDs on P2 are lit (with active-high LEDs) and every pin is an input.", view: view(0) });
      A = 0; S.push({ stage: "setup", title: "MOV A,#0", text: "A = 00.", view: view(1, "A") });
      P2 = 0; S.push({ stage: "setup", title: "MOV P2,A: P2 becomes an output", text: "Writing 0s turns the LEDs off and makes P2 drive its pins.", view: view(2, "P2") });
      A = 0xFF; P1 = 0xFF; S.push({ stage: "setup", title: "MOV A,#0FFH / MOV P1,A", text: "1s in the P1 latch release its pins, so the switches decide what they read.", view: view(4) });
      for (let k = 0; k < 2; k++) {
        A = P1 & sw; S.push({ stage: "loop", title: `MOV A,P1: A = ${H(A, 2)}`, text: "Reading P1 returns the level of its pins: the switch settings.", view: view(5, "A") });
        if (bug) { A = P2; S.push({ stage: "loop", title: `MOV A,P2: A = ${H(A, 2)}`, text: "The destination comes first, so this reads port 2 into A, overwriting the switch value. Nothing is ever written to P2: the LEDs stay off.", view: view(6, "A") }); }
        else { P2 = A; S.push({ stage: "loop", title: `MOV P2,A: LEDs show ${H(P2, 2)}`, text: "A is written to the P2 latch, so each LED copies its switch.", view: view(6, "P2") }); }
        S.push({ stage: "loop", title: "SJMP BACK", text: k ? "The loop runs forever, a few hundred thousand times a second, so a change on the switches appears at once." : "Back to read the switches again.", view: view(7) });
      }
      return S;
    }
  });
})();
