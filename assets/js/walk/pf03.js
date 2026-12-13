/* PF Lab 03: prefix versus postfix increment, type casting, and reading input with cin */
(function () {
  const { recorder } = Trace, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "pre", label: "Prefix ++B" }, { id: "post", label: "Postfix B++" }, { id: "cast", label: "Type casting" }, { id: "cin", label: "Input" }],
    legend: [["on", "Line running now"], ["p", "Value that changed"]],
    fields: [{ id: "b", label: "Starting value of B", value: "5", type: "number", width: "6rem" }, { id: "x", label: "x (for x / 2)", value: "7", type: "number", width: "6rem" }],
    build(v) {
      const B0 = parseInt(v.b, 10), X = parseInt(v.x, 10);
      if (!Number.isInteger(B0) || !Number.isInteger(X) || Math.abs(B0) > 10000 || Math.abs(X) > 10000) throw new Error("Type whole numbers between −10000 and 10000.");
      const code = [`int B = ${B0}, A;`, "A = ++B;", `B = ${B0};`, "A = B++;", "", `int x = ${X}, y = 2;`, "cout << x / y << endl;", "cout << (float)x / y << endl;", "", "int n;", "cin >> n;"];
      const R = recorder(code);
      // order diagram: which happens first, the increment or the copy into A
      const order = (first, second, b1, a1) => FX.svg(330, 120,
        `<g class="fx-box"><rect x="20" y="40" width="90" height="48" rx="9"/><text x="65" y="56" class="fx-bt">B</text><text x="65" y="74" class="fx-bv p">${b1}</text></g>` +
        `<g class="fx-box"><rect x="220" y="40" width="90" height="48" rx="9"/><text x="265" y="56" class="fx-bt">A</text><text x="265" y="74" class="fx-bv c">${a1}</text></g>` +
        FX.inSvg(`<text x="165" y="22" class="fx-bt">1. ${first}</text>`, .1) + FX.inSvg(`<text x="165" y="112" class="fx-bt">2. ${second}</text>`, 1.1) +
        FX.tok("M110 64H220", { delay: first.startsWith("copy") ? .2 : 1.2, dur: .7, r: 8, cls: "c" }), 330);
      let B = B0, A = "?";
      R.add("pre", 1, `B is ${B}; A has no value yet`, "Both are int variables. Now compare the two forms of ++.", [{ title: "Variables", html: vars([["B", B, "int"], ["A", A, "int"]]) }]);
      B++; A = B;
      R.add("pre", 2, `A = ++B: B becomes ${B} first, then A gets ${A}`, "With the <b>prefix</b> form the variable is increased <b>before</b> its value is used.", [{ title: "Order", html: order("B = B + 1", "copy B into A", B, A) }, { title: "Variables", html: vars([["B", B, "int", 1], ["A", A, "int", 1]]) }]);
      B = B0;
      R.add("post", 3, `B is back to ${B}`, "Reset B to try the postfix form.", [{ title: "Variables", html: vars([["B", B, "int", 1], ["A", A, "int"]]) }]);
      A = B; B++;
      R.add("post", 4, `A = B++: A gets ${A} first, then B becomes ${B}`, "With the <b>postfix</b> form the old value is used first and the variable is increased <b>afterwards</b>. On their own, <code>B++;</code> and <code>++B;</code> do the same thing.", [{ title: "Order", html: order("copy B into A", "B = B + 1", B, A) }, { title: "Variables", html: vars([["B", B, "int", 1], ["A", A, "int", 1]]) }]);
      const iq = Math.trunc(X / 2), fq = X / 2;
      R.add("cast", 7, `x / y is ${iq}: integer division`, `Both operands are int, so C++ does integer division and drops the fraction: ${X} / 2 = ${iq}.`, [{ title: "Variables", html: vars([["x", X, "int"], ["y", 2, "int"]]) }], `${iq}\n`);
      R.add("cast", 8, `(float)x / y is ${fq}: explicit type casting`, "The cast <code>(float)</code> converts x to a float first, so the division keeps the fraction. Converting a small type to a bigger one (short to int) happens automatically: that is implicit casting.", [{ title: "Conversion", html: FX.svg(330, 90, `<g class="fx-box"><rect x="10" y="22" width="90" height="46" rx="9"/><text x="55" y="38" class="fx-bt">int x</text><text x="55" y="56" class="fx-bv">${X}</text></g>` + FX.tok("M100 45H226", { delay: .1, dur: .8, r: 7, cls: "k", label: "(float)" }) + FX.inSvg(`<g class="fx-box p"><rect x="230" y="22" width="90" height="46" rx="9"/><text x="275" y="38" class="fx-bt">float</text><text x="275" y="56" class="fx-bv p">${X}.0</text></g>`, .9), 330) }], `${fq}\n`);
      R.add("cin", 11, "cin >> n waits for the keyboard", "The program pauses until you type a value and press Enter. The extraction operator <code>&gt;&gt;</code> moves the typed value into n. Here we type 42.", [{ title: "Input", html: FX.svg(330, 90, `<rect x="10" y="24" width="96" height="42" rx="9" class="node"/><text x="58" y="45" class="fx-bt">keyboard</text>` + FX.tok("M106 45H226", { delay: .1, dur: .8, r: 9, cls: "p", label: "42" }) + `<g class="fx-box"><rect x="230" y="22" width="90" height="46" rx="9"/><text x="275" y="38" class="fx-bt">int n</text></g>` + FX.inSvg(`<text x="275" y="56" class="fx-bv p">42</text>`, .9), 330) }], "42\n");
      return R.steps;
    }
  });
})();
