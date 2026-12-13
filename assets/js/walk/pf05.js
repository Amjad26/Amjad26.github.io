/* PF Lab 05: a switch statement jumping to the matching case, break, and the conditional operator */
(function () {
  const { recorder } = Trace;
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "sw", label: "switch" }, { id: "brk", label: "break" }, { id: "tern", label: "?: operator" }],
    legend: [["on", "Line running now"]],
    fields: [{ id: "d", label: "Day number", value: "3", type: "number", width: "6rem" }],
    tip: "Try 9 to reach the default case.",
    build(v) {
      const d = parseInt(v.d, 10);
      if (!Number.isInteger(d) || d < -99 || d > 99) throw new Error("Type a whole number such as 1 to 7.");
      const code = ["int day;", "cin >> day;", "switch (day)", "{", "    case 1: cout << \"Monday\"; break;", "    case 2: cout << \"Tuesday\"; break;", "    case 3: cout << \"Wednesday\"; break;", "    case 4: cout << \"Thursday\"; break;", "    case 5: cout << \"Friday\"; break;", "    case 6: cout << \"Saturday\"; break;", "    case 7: cout << \"Sunday\"; break;", "    default: cout << \"Invalid day\";", "}", "cout << (day % 2 == 0 ? \" even\" : \" odd\");"];
      const R = recorder(code);
      const list = (match, jump) => {
        let s = `<g class="fx-box k"><rect x="8" y="${8 + 3.5 * 30}" width="86" height="40" rx="9"/><text x="51" y="${8 + 3.5 * 30 + 13}" class="fx-bt">day</text><text x="51" y="${8 + 3.5 * 30 + 29}" class="fx-bv k">${d}</text></g>`;
        for (let i = 0; i < 8; i++) {
          const y = 8 + i * 30, lab = i < 7 ? `case ${i + 1}` : "default", on = match === i;
          s += `<g class="fx-box ${on ? "p on fx-flash" : ""}" ${on ? FX.flashStyle(.8) : ""}><rect x="190" y="${y}" width="130" height="26" rx="7"/><text x="255" y="${y + 13}" class="fx-bt" style="${on ? "fill:var(--plain);font-weight:700" : ""}">${lab}</text></g>`;
        }
        if (jump) { const y = 8 + match * 30 + 13; s += FX.draw(`M94 ${8 + 3.5 * 30 + 20} C 140 ${8 + 3.5 * 30 + 20} 150 ${y} 190 ${y}`, "pf-ptr", .1) + FX.tok(`M94 ${8 + 3.5 * 30 + 20} C 140 ${8 + 3.5 * 30 + 20} 150 ${y} 190 ${y}`, { delay: .15, dur: .7, r: 6, cls: "k" }); }
        return [{ title: "Jump table", html: FX.svg(330, 252, s, 330) }];
      };
      const idx = d >= 1 && d <= 7 ? d - 1 : 7;
      R.add("sw", 2, `The user types ${d}`, "The switch expression must give a whole number or a character.", list(-1), `${d}\n`);
      R.add("sw", 3, `switch (day) compares ${d} with the cases`, idx < 7 ? `C++ jumps straight to <code>case ${d}:</code>. The other cases are not run.` : "No case matches, so C++ jumps to <code>default:</code>.", list(idx, 1));
      R.add("brk", 5 + idx, idx < 7 ? `case ${d}: prints ${DAYS[idx]}, then break` : "default: prints Invalid day", idx < 7 ? "<code>break</code> leaves the switch. Without it, execution would <b>fall through</b> into the next case and print that day too. Cases can share a body on purpose: <code>case 'a': case 'e': …</code>." : "<code>default</code> works like the final <code>else</code> of an if chain.", list(idx), idx < 7 ? DAYS[idx] : "Invalid day");
      const ev = d % 2 === 0;
      R.add("tern", 14, `The conditional operator gives "${ev ? " even" : " odd"}"`, "<code>condition ? value1 : value2</code> is a one-line if-else that produces a value: value1 if the condition is true, otherwise value2.", [{ title: "condition ? true : false", html: FX.svg(330, 110, `<g class="fx-box k"><rect x="96" y="8" width="140" height="34" rx="9"/><text x="166" y="25" class="fx-bt">${d} % 2 == 0 ?</text></g><path d="M130 42 70 76M202 42 262 76" class="wire"/>` + `<g class="fx-box ${ev ? "p on fx-flash" : "dim"}"><rect x="20" y="76" width="100" height="28" rx="8"/><text x="70" y="90" class="fx-bt">" even"</text></g><g class="fx-box ${ev ? "dim" : "p on fx-flash"}"><rect x="212" y="76" width="100" height="28" rx="8"/><text x="262" y="90" class="fx-bt">" odd"</text></g>` + FX.tok(ev ? "M130 42 70 76" : "M202 42 262 76", { delay: .1, dur: .6, r: 6, cls: "p" }), 330) }], ev ? " even" : " odd");
      return R.steps;
    }
  });
})();
