/* COAL Lab 12: scanning the dot matrix one column at a time; persistence of vision shows the whole letter */
(function () {
  const { matrix, bits, text, H } = CK;
  const FONT = { K: [0, 0x7F, 0x08, 0x14, 0x22, 0x41, 0, 0], A: [0, 0x7E, 0x09, 0x09, 0x09, 0x7E, 0, 0], R: [0, 0x7F, 0x09, 0x19, 0x29, 0x46, 0, 0], C: [0, 0x3E, 0x41, 0x41, 0x41, 0x22, 0, 0], H: [0, 0x7F, 0x08, 0x08, 0x08, 0x7F, 0, 0], I: [0, 0, 0x41, 0x7F, 0x41, 0, 0, 0] };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "col", label: "One column at a time" }, { id: "eye", label: "What the eye sees" }],
    legend: [["k", "Column switched on (port 1Ch)"]],
    fields: [{ id: "l", label: "Letter", value: "K", type: "select", options: Object.keys(FONT) }, { id: "c", label: "Colour", value: "green", type: "select", options: ["green", "red", "yellow (both)"] }],
    build(v) {
      const F = FONT[v.l], colour = v.c === "green" ? 2 : v.c === "red" ? 1 : 3, S = [];
      const blank = () => Array.from({ length: 8 }, () => Array(8).fill(0));
      const seen = blank();
      for (let c = 0; c < 8; c++) {
        if (!F[c] && c > 0 && c !== 7) continue;
        const M = blank(); for (let r = 0; r < 8; r++) if ((F[c] >> r) & 1) { M[r][c] = colour; seen[r][c] = colour; }
        const rows = ~F[c] & 255, colByte = 1 << c;
        const ports = (colour & 2 ? `green rows (1Ah) ← ${H(rows, 2)}` : "green rows (1Ah) ← FF") + "   " + (colour & 1 ? `red rows (18h) ← ${H(rows, 2)}` : "red rows (18h) ← FF");
        S.push({ stage: "col", title: `Column ${c + 1}: byte ${H(F[c], 2)}`, text: `The font byte for this column is ${H(F[c], 2)} (bit 0 = top row). NOT turns it into ${H(rows, 2)} because a 0 lights a row; then column ${c + 1} is switched on with ${H(colByte, 2)} on port 1Ch. Only this column is lit at this moment.`,
          view: FX.svg(620, 230, matrix(40, 30, M, { hotCol: c }) + bits(270, 40, F[c], 8, { label: "font", w: 36 }) + bits(270, 90, rows, 8, { label: "NOT", w: 36 }) + bits(270, 140, colByte, 8, { label: "1Ch", w: 36, hot: (i, b) => b ? "k" : "" }) + text(270, 200, ports, "ck-s", "start"), 620) });
      }
      S.push({ stage: "eye", title: `The eye sees '${v.l}'`, text: "The program lights the columns one after another about 500 times a second. Each LED is on only 1/8 of the time, but faster than the eye can follow, so all the columns seem lit together.", view: FX.svg(620, 230, matrix(40, 30, seen) + text(420, 110, "all columns, blended", "ck-rv"), 620) });
      return S;
    }
  });
})();
