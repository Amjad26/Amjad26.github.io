/* COAL Lab 05: LOOP decrements CX and jumps back while CX is not zero */
(function () {
  const { reg, text, screen, code, H } = CK;
  const SRC = ["mov ah,02h", "mov cx,N", "mov dl,'*'", "print:", "    int 21h", "    loop print", "mov ah,4ch", "int 21h"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "init", label: "Set up" }, { id: "body", label: "Loop" }, { id: "end", label: "Done" }],
    legend: [["p", "CX just changed"], ["on", "Jump taken"]],
    fields: [{ id: "n", label: "CX starts at", value: "4", type: "select", options: ["1", "3", "4", "6"] }, { id: "ch", label: "Character", value: "*", type: "select", options: ["*", "#", "A", "+"] }],
    build(v) {
      const n = +v.n, src = SRC.map(l => l.replace("N", String(n)).replace("'*'", `'${v.ch}'`)), S = [];
      let out = "";
      const view = (cx, line, hot, jump) => FX.svg(560, 96, reg(20, 20, "CX", H(cx, 4), hot ? "p" : "", 150) + reg(190, 20, "DL", `'${v.ch}'`, "", 150) +
        `<g class="fx-box ${jump === true ? "on" : jump === false ? "dim" : ""}"><rect x="360" y="20" width="180" height="34" rx="8"/><text x="450" y="37">${jump === true ? "jump back to print" : jump === false ? "fall through" : "LOOP decides"}</text></g>`, 560) + code(src, line) + screen(out, "Screen");
      S.push({ stage: "init", title: `CX = ${n}: the loop will run ${n} time${n > 1 ? "s" : ""}`, text: "AH = 02h prints DL; CX holds the number of passes still to go.", view: view(n, 1, true) });
      for (let cx = n; cx >= 1; cx--) {
        out += v.ch;
        S.push({ stage: "body", title: `Pass ${n - cx + 1}: print '${v.ch}'`, text: "INT 21h prints the character in DL.", view: view(cx, 4, false) });
        const after = cx - 1;
        S.push({ stage: "body", title: `LOOP: CX = ${cx} − 1 = ${after}`, text: after ? "CX is not zero, so LOOP jumps back to the label print." : "CX is now zero, so LOOP does not jump: execution falls through to the next instruction.", view: view(after, 5, true, after !== 0) });
      }
      S.push({ stage: "end", title: `${n} characters printed`, text: "The program ends with function 4Ch. LOOP itself changes no flags; and if CX had started at 0, the first decrement would make it FFFFh and the loop would run 65,536 times.", view: view(0, 6, false) });
      return S;
    }
  });
})();
