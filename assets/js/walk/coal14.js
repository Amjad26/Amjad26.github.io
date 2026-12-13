/* COAL Lab 14: how three nested DJNZ loops add up to a delay */
(function () {
  const { reg, text, code, H } = CK;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "count", label: "Count the loops" }, { id: "time", label: "Machine cycles to time" }],
    legend: [["p", "Counter that just changed"]],
    fields: [{ id: "n", label: "R5, R4, R3", value: "2, 2, 3 (small, to step through)", type: "select", options: ["2, 2, 3 (small, to step through)", "12, 240, 240 (the lab's quarter second)", "4, 200, 250 (Lab 13's 72 ms)"] }],
    build(v) {
      const [a, b, c] = v.n.split(" (")[0].split(",").map(Number), S = [];
      const SRC = [`QDELAY: MOV R5,#${a}`, `L3:     MOV R4,#${b}`, `L2:     MOV R3,#${c}`, "L1:     DJNZ R3,L1", "        DJNZ R4,L2", "        DJNZ R5,L3", "        RET"];
      let r5 = a, r4 = b, r3 = c, cyc = 0, inner = 0;
      const view = (line, hot) => FX.svg(600, 70, reg(20, 16, "R5", r5, hot === 5 ? "p" : "", 110) + reg(140, 16, "R4", r4, hot === 4 ? "p" : "", 110) + reg(260, 16, "R3", r3, hot === 3 ? "p" : "", 110) + text(390, 33, `inner DJNZ passes: ${inner}`, "ck-s", "start"), 600) + code(SRC, line);
      if (a * b * c <= 20) {
        S.push({ stage: "count", title: "Load the three counters", text: `R5 = ${a}, R4 = ${b}, R3 = ${c}. DJNZ means decrement and jump if not zero.`, view: view(2) });
        for (r5 = a; r5 > 0;) { for (r4 = b; r4 > 0;) { for (r3 = c; r3 > 0;) { r3--; inner++; S.push({ stage: "count", title: `DJNZ R3: ${r3 + 1} → ${r3}`, text: r3 ? "Not zero: jump back to L1." : "R3 reached 0: fall through to DJNZ R4.", view: view(3, 3) }); }
          r4--; S.push({ stage: "count", title: `DJNZ R4: ${r4 + 1} → ${r4}`, text: r4 ? "Back to L2, which reloads R3." : "R4 reached 0: on to DJNZ R5.", view: view(4, 4) }); }
          r5--; S.push({ stage: "count", title: `DJNZ R5: ${r5 + 1} → ${r5}`, text: r5 ? "Back to L3, which reloads R4." : "All three are zero: RET.", view: view(5, 5) }); }
      } else {
        inner = a * b * c;
        S.push({ stage: "count", title: `${a} × ${b} × ${c} = ${inner.toLocaleString()} inner passes`, text: "Each pass of the outer loop runs the middle loop completely, and each pass of the middle loop runs the inner loop completely, so the counts multiply.", view: view(3) });
      }
      const n = a * b * c, mc = 1 / 11.0592, t = n * 4 * mc;
      S.push({ stage: "time", title: `${n.toLocaleString()} × 4 machine cycles`, text: `On the DS89C420 one machine cycle is one clock: 1 / 11.0592 MHz = ${(mc * 1000).toFixed(2)} ns. DJNZ takes 4 machine cycles.`, view: view(-1) });
      S.push({ stage: "time", title: `≈ ${t >= 1000 ? (t / 1000).toFixed(2) + " ms" : t.toFixed(1) + " µs"}`, text: `${n.toLocaleString()} × 4 × ${(mc * 1000).toFixed(2)} ns = ${(t / 1000).toFixed(3)} ms. The outer DJNZs and MOVs add a little more (${(a * b + a) * 4 + a * b * 2 + a * 2} cycles here). To aim for a time T, solve R5 × R4 × R3 = T / (4 × 90.42 ns).`, view: view(-1) });
      return S;
    }
  });
})();
