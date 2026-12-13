/* PF Lab 04: an else-if chain, checked condition by condition on a flowchart */
(function () {
  const { recorder } = Trace;
  const C = [[90, "A"], [80, "B"], [70, "C"], [60, "D"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "in", label: "Input" }, { id: "check", label: "Check conditions" }, { id: "out", label: "Result" }],
    legend: [["on", "Line running now / condition being tested"]],
    fields: [{ id: "m", label: "Marks", value: "74", type: "number", width: "6rem" }],
    tip: "Try 95, 74 and 40 to see different paths.",
    build(v) {
      const m = parseInt(v.m, 10);
      if (!Number.isInteger(m) || m < 0 || m > 100) throw new Error("Type marks from 0 to 100.");
      const code = ["int marks;", "cin >> marks;", "if (marks >= 90)", "    cout << \"Grade A\";", "else if (marks >= 80)", "    cout << \"Grade B\";", "else if (marks >= 70)", "    cout << \"Grade C\";", "else if (marks >= 60)", "    cout << \"Grade D\";", "else", "    cout << \"Grade F\";"];
      const R = recorder(code);
      // flowchart: one diamond per condition; tested ones dim when false; token travels to the current one
      const chart = (upto, hit) => {
        let s = "";
        C.forEach(([lim, g], i) => {
          const y = 12 + i * 62, st = i < upto ? "no" : i === upto ? "on" : "";
          s += `<path d="M110 ${y} 190 ${y + 24} 110 ${y + 48} 30 ${y + 24}Z" class="fc-d ${st}"/><text x="110" y="${y + 24}" class="fc-t">marks ≥ ${lim}?</text>`;
          s += `<path d="M190 ${y + 24}H246" class="wire"/><text x="214" y="${y + 16}" class="fc-y">yes</text>`;
          const won = hit === i;
          s += `<g class="fx-box ${won ? "p on fx-flash" : ""}" ${won ? FX.flashStyle(.8) : ""}><rect x="248" y="${y + 8}" width="74" height="32" rx="8"/><text x="285" y="${y + 24}" class="fx-bv ${won ? "p" : ""}">${g}</text></g>`;
          if (i < 3) s += `<path d="M110 ${y + 48}V${y + 62}" class="wire"/><text x="120" y="${y + 57}" class="fc-n" style="text-anchor:start">no</text>`;
        });
        const yF = 12 + 4 * 62;
        s += `<path d="M110 ${12 + 3 * 62 + 48}V${yF}" class="wire"/><g class="fx-box ${hit === 4 ? "c on fx-flash" : ""}"><rect x="73" y="${yF}" width="74" height="32" rx="8"/><text x="110" y="${yF + 16}" class="fx-bv ${hit === 4 ? "c" : ""}">F</text></g>`;
        if (upto >= 0 && upto < 4) { const y = 12 + upto * 62; s += FX.tok(upto === 0 ? `M110 ${y - 10} V${y + 24}` : `M110 ${y - 14} V${y + 24}`, { delay: .05, dur: .5, r: 6, cls: "k" }); }
        if (hit !== undefined && hit < 4) { const y = 12 + hit * 62; s += FX.tok(`M190 ${y + 24} H244`, { delay: .2, dur: .5, r: 6, cls: "p" }); }
        if (hit === 4) s += FX.tok(`M110 ${12 + 3 * 62 + 24} V${yF + 16}`, { delay: .1, dur: .6, r: 7, cls: "c", stay: 1 });
        return [{ title: "Flowchart", html: FX.svg(330, yF + 40, s, 330) }];
      };
      R.add("in", 2, `The user types ${m}`, "<code>cin</code> stores the marks. Now the conditions are tested from the top.", chart(-1), `${m}\n`);
      let hit = 4;
      for (let i = 0; i < 4; i++) {
        const ok = m >= C[i][0], ln = 3 + i * 2;
        R.add("check", ln, `Is ${m} ≥ ${C[i][0]}? ${ok ? "Yes" : "No"}`, ok ? `The condition is true, so its block runs and <b>all the remaining else-if tests are skipped</b>.` : `False, so C++ moves on to the next <code>else if</code>.`, chart(i, ok ? i : undefined));
        if (ok) { hit = i; R.add("out", ln + 1, `Grade ${C[i][1]}`, "Exactly one block of an if / else-if / else chain runs.", chart(i, i), `Grade ${C[i][1]}\n`); break; }
      }
      if (hit === 4) R.add("out", 12, "None was true: the else block runs", "<code>else</code> catches everything the conditions above did not. Grade F.", chart(4, 4), "Grade F\n");
      return R.steps;
    }
  });
})();
