/* COAL Lab 11: building the code for one digit, bit by bit, then OUT shows it */
(function () {
  const { seven, bits, text, SEGN, H } = CK;
  const LIT = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg", A: "abcefg", b: "cdefg", C: "adef", d: "bcdeg", E: "adefg", F: "aefg" };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "pick", label: "Which segments" }, { id: "bits", label: "Build the code" }, { id: "out", label: "OUT 19h" }],
    legend: [["p", "Bit = 0: segment on"], ["k", "Bit being decided"]],
    fields: [{ id: "d", label: "Character", value: "3", type: "select", options: Object.keys(LIT) }],
    build(v) {
      const lit = LIT[v.d], S = [];
      let code = 0xFF;
      const view = (k, show) => {
        let s = seven(30, 20, show ? code : 0xFF ^ 0, { scale: 1.6, labels: true, hot: k });
        if (!show) s = seven(30, 20, [...Array(7)].reduce((a, _, i) => lit.includes(SEGN[i]) ? a & ~(1 << i) : a, 0xFF), { scale: 1.6, labels: true, hot: k });
        s += bits(230, 60, code, 8, { w: 40, hot: (i, b) => 7 - i === k ? "k" : b === 0 ? "p" : "" });
        ["dp", "g", "f", "e", "d", "c", "b", "a"].forEach((n, i) => s += text(248 + i * 40, 48, n, "ck-seg"));
        s += text(390, 120, `= ${H(code, 2)}h`, "ck-rv");
        return FX.svg(580, 190, s, 580);
      };
      S.push({ stage: "pick", title: `'${v.d}' needs segments ${lit.split("").join(", ")}`, text: "Each segment has a letter, a at the top going round clockwise to f, and g in the middle.", view: view(-1, false) });
      for (let i = 0; i < 8; i++) {
        const n = i === 7 ? "dp" : SEGN[i], on = i < 7 && lit.includes(n);
        if (on) code &= ~(1 << i);
        if (i < 7 && (i % 2 === 0 || on)) S.push({ stage: "bits", title: `Bit ${i} (${n}): ${on ? "0, on" : "1, off"}`, text: on ? "This segment must light, and the display is active low, so its bit is 0." : "This segment stays dark: its bit is 1.", view: view(i, true) });
      }
      S.push({ stage: "bits", title: `The code is ${H(code, 2)}h`, text: `Reading the bits from dp (bit 7) down to a (bit 0): ${code.toString(2).padStart(8, "0")} = ${H(code, 2)}h. The decimal point is off, so bit 7 is 1.`, view: view(-1, true) });
      S.push({ stage: "out", title: `MOV AL,${H(code, 2)} / OUT 19,AL`, text: "With the 8255 set up (80h to port 1Fh), writing the code to port A (19h) lights the segments at once.", view: FX.svg(580, 190, seven(30, 20, code, { scale: 1.6 }) + text(330, 80, `port 19h ← ${H(code, 2)}`, "ck-rv") + text(330, 110, "the display shows " + v.d, "ck-s"), 580) });
      return S;
    }
  });
})();
