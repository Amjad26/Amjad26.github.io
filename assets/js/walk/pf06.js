/* PF Lab 06: a for loop going round: initialise, test, body, update */
(function () {
  const { recorder } = Trace, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "init", label: "Start" }, { id: "loop", label: "Each round" }, { id: "end", label: "Exit" }],
    legend: [["on", "Line / part of the loop running now"], ["p", "Value that changed"]],
    fields: [{ id: "n", label: "Table of", value: "7", type: "number", width: "6rem" }, { id: "k", label: "Rounds (1 to 6)", value: "4", type: "number", width: "6rem" }],
    build(v) {
      const n = parseInt(v.n, 10), K = parseInt(v.k, 10);
      if (!Number.isInteger(n) || Math.abs(n) > 1000) throw new Error("Type a whole number for the table.");
      if (!(K >= 1 && K <= 6)) throw new Error("Rounds must be from 1 to 6.");
      const code = ["int n;", "cin >> n;", `for (int i = 1; i <= ${K}; i++)`, "{", "    cout << n << \" x \" << i << \" = \" << n * i << endl;", "}", "cout << \"Done\";"];
      const R = recorder(code);
      // the loop cycle: four parts around a circle, the current one lit, a token moving to it
      const P = [["int i = 1", 165, 22], [`i <= ${K} ?`, 290, 92], ["body", 165, 162], ["i++", 40, 92]];
      const cyc = (part, i, ok) => {
        let s = `<path d="M165 46 C 250 46 290 60 290 74 M290 110 C 290 140 240 160 205 164 M125 164 C 80 160 40 140 40 110 M40 74 C 40 50 100 40 165 46" class="wire" style="fill:none"/>`;
        P.forEach(([t, x, y], k) => { const on = k === part; s += `<g class="fx-box ${on ? "on fx-flash" : ""} ${k === 1 ? "k" : k === 2 ? "p" : ""}"><rect x="${x - 50}" y="${y - 16}" width="100" height="32" rx="9"/><text x="${x}" y="${y}" class="fx-bt" style="${on ? "font-weight:700" : ""}">${t}</text></g>`; });
        if (part === 1) s += FX.inSvg(`<text x="290" y="128" class="${ok ? "fc-y" : "fc-n"}" style="text-anchor:middle">${ok ? "true → body" : "false → exit"}</text>`, .3);
        s += `<text x="165" y="96" class="fx-bt">i = ${i}</text>`;
        const [, x, y] = P[part]; s += FX.tok(`M165 92 L${x} ${y}`, { delay: .05, dur: .45, r: 6, cls: "k" });
        return FX.svg(330, 186, s, 330);
      };
      const side = (part, i, ok, hot) => [{ title: "The loop", html: cyc(part, i, ok) }, { title: "Variables", html: vars([["n", n, "int"], ["i", i, "int", hot]]) }];
      R.add("init", 2, `The user types ${n}`, "Now the loop prints the first rows of the table.", [{ title: "Variables", html: vars([["n", n, "int", 1]]) }], `${n}\n`);
      let i = 1;
      R.add("init", 3, "Initialise: int i = 1", "The first part of the for runs <b>once</b>, before the loop starts. i is the <b>counter</b>.", side(0, i, true, 1));
      while (true) {
        const ok = i <= K;
        R.add(ok ? "loop" : "end", 3, `Test: is ${i} <= ${K}? ${ok ? "Yes" : "No"}`, ok ? "The condition is checked <b>before</b> every round (a pre-test loop). True, so the body runs." : "False, so the loop ends and C++ goes to the statement after it.", side(1, i, ok));
        if (!ok) break;
        R.add("loop", 5, `Body: print ${n} x ${i} = ${n * i}`, "The body runs once per round.", side(2, i, true), `${n} x ${i} = ${n * i}\n`);
        i++;
        R.add("loop", 3, `Update: i++ makes i ${i}`, "After the body, the third part runs, then the test again.", side(3, i, true, 1));
      }
      R.add("end", 7, "After the loop", `The body ran ${K} times. A <b>while</b> loop does the same with the three parts written separately; a <b>do-while</b> tests at the end, so its body always runs at least once.`, [{ title: "Variables", html: vars([["n", n, "int"]]) }], "Done");
      return R.steps;
    }
  });
})();
