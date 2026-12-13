/* PF Lab 02: variables as boxes in memory, their sizes, and compound assignment */
(function () {
  const { recorder } = Trace, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "decl", label: "Declare" }, { id: "size", label: "Sizes" }, { id: "comp", label: "Compound assignment" }],
    legend: [["on", "Line running now"], ["p", "Value that changed"]],
    fields: [{ id: "a", label: "Starting value of A", value: "5", type: "number", width: "6rem" }],
    build(v) {
      const A0 = parseInt(v.a, 10);
      if (!Number.isInteger(A0) || Math.abs(A0) > 100000) throw new Error("Type a whole number for A.");
      const code = ["int age = 25;", "char grade = 'A';", "float price = 9.5;", "double pi = 3.14159265;", "bool passed = true;", "", "cout << sizeof(age) << sizeof(grade) << sizeof(pi);", "", `int A = ${A0};`, "A += 10;", "A -= 3;", "A *= 2;", "A /= 4;", "A %= 3;"];
      const R = recorder(code);
      const V = [];
      const side = (extra = "") => [{ title: "Variables in memory", html: vars(V) + extra }];
      const bytes = (n, cls) => `<span class="bytes-row">${Array.from({ length: n }, () => `<i class="${cls}"></i>`).join("")}</span>`;
      const add = (ln, name, val, ty, title, text) => { V.forEach(x => x[3] = 0); V.push([name, val, ty, 1]); R.add("decl", ln, title, text, side()); };
      add(1, "age", 25, "int", "int age = 25; makes a box for a whole number", "A <b>declaration</b> gives the variable a type and a name; <code>= 25</code> <b>initialises</b> it. <code>int age(25);</code> and <code>int age{25};</code> do the same.");
      add(2, "grade", "'A'", "char", "char holds one character", "A character goes in single quotes. Inside, it is stored as its ASCII code, 65.");
      add(3, "price", 9.5, "float", "float holds a real number", "About 6 to 7 significant digits.");
      add(4, "pi", 3.14159265, "double", "double holds a more precise real number", "About 15 significant digits: use it when accuracy matters.");
      add(5, "passed", "true", "bool", "bool holds true or false", "Printed with cout it shows 1 for true and 0 for false.");
      V.forEach(x => x[3] = 0);
      R.add("size", 7, "sizeof tells you how many bytes each one takes", "Each small square is one byte of memory. Bigger types hold bigger or more precise values.",
        [{ title: "Bytes in memory", html: `<div class="bsize"><span>int age</span>${bytes(4, "p")}<b>4</b><span>char grade</span>${bytes(1, "k")}<b>1</b><span>float price</span>${bytes(4, "p")}<b>4</b><span>double pi</span>${bytes(8, "c")}<b>8</b><span>bool passed</span>${bytes(1, "k")}<b>1</b></div>` }], "418");
      let A = A0;
      const W = [["A", A, "int", 1]];
      R.add("comp", 9, `A starts at ${A}`, "Now watch one variable change with compound assignment operators.", [{ title: "Variable", html: vars(W) }]);
      const ops = [["+=", 10, 10], ["-=", 3, 11], ["*=", 2, 12], ["/=", 4, 13], ["%=", 3, 14]];
      ops.forEach(([op, k, ln]) => {
        const old = A, o = op[0];
        A = o === "+" ? A + k : o === "-" ? A - k : o === "*" ? A * k : o === "/" ? Math.trunc(A / k) : A % k;
        R.add("comp", ln, `A ${op} ${k}  means  A = A ${o} ${k}`, `${old} ${o} ${k} = <b>${A}</b>.${o === "/" ? " Both are int, so the division drops the fraction." : o === "%" ? " % gives the remainder after division." : ""}`,
          [{ title: "Variable", html: vars([["A", A, "int", 1]]) + `<p class="pf-note" style="margin-top:.6rem">${old} ${o} ${k} → ${A}</p>` }]);
      });
      return R.steps;
    }
  });
})();
