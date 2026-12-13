/* Lab 01 walkthrough: trace a short Python program line by line, watching the variables and the output */
(function () {
  const { mount, esc } = StepLab;
  mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "loop", label: "The loop" }, { id: "decide", label: "The decision" }, { id: "end", label: "Output" }],
    legend: [["on", "Line running now"], ["p", "Variable just changed"]],
    fields: [{ id: "marks", label: "Marks (comma separated)", value: "72, 85, 64", width: "12rem" }, { id: "pass", label: "Grade B from", value: "70", type: "number", width: "6rem" }],
    tip: "Change the marks in “Try your own example” and the trace is rebuilt.",
    build(v) {
      const marks = v.marks.split(/[,\s]+/).filter(Boolean).map(Number);
      const cut = Number(v.pass);
      if (!marks.length || marks.some(x => !Number.isFinite(x)) || marks.length > 8) throw new Error("Type between 1 and 8 numbers, separated by commas.");
      if (!Number.isFinite(cut)) throw new Error("The grade boundary must be a number.");
      const code = [
        `marks = [${marks.join(", ")}]`, "total = 0", "for m in marks:", "    total = total + m", "avg = total / len(marks)",
        `if avg >= ${cut}:`, '    grade = "B"', "else:", '    grade = "C"', 'print("Average:", round(avg, 1), "Grade:", grade)'];
      const S = [], vars = {}; let out = "";
      const fmt = x => typeof x === "string" ? `"${x}"` : Array.isArray(x) ? `[${x.join(", ")}]` : (Number.isInteger(x) ? x : +x.toFixed(4));
      const view = (line, changed) => `<div class="v-split" style="align-items:flex-start">
<pre class="v-code">${code.map((c, i) => `<div class="${i === line ? "on" : ""}"><span class="ln">${i + 1}</span>${esc(c)}</div>`).join("")}</pre>
<div style="min-width:15rem"><div class="v-box" style="margin-bottom:.8rem"><h4>Variables</h4>${Object.keys(vars).length ? `<dl class="v-kv">${Object.entries(vars).map(([k, x]) => `<dt>${k}</dt><dd class="${k === changed ? "new v-t p" : ""}">${esc(fmt(x))}</dd>`).join("")}</dl>` : '<span class="v-t d">None yet</span>'}</div>
<div class="v-box"><h4>Output</h4><div class="v-out" style="border:0;padding:0;min-height:1.5rem">${esc(out)}</div></div></div></div>`;
      const step = (stage, line, title, text, changed) => S.push({ stage, title, text, view: view(line, changed) });
      vars.marks = marks.slice();
      step("start", 0, "Line 1 makes a list", `A list holds several values in order. <b>marks</b> now refers to ${marks.length} numbers.`, "marks");
      vars.total = 0;
      step("start", 1, "Line 2 starts a running total at 0", "We will add each mark to <b>total</b>, so it must start at zero.", "total");
      marks.forEach((m, i) => {
        vars.m = m;
        step("loop", 2, `The loop takes mark ${i + 1}: m = ${m}`, `A <b>for</b> loop runs its indented block once for each item in the list. This time m is ${m}.`, "m");
        vars.total += m;
        step("loop", 3, `total = ${vars.total - m} + ${m} = ${vars.total}`, "The indented line runs inside the loop. The right-hand side is worked out first, then stored back in <b>total</b>.", "total");
      });
      vars.avg = vars.total / marks.length;
      step("decide", 4, `avg = ${vars.total} / ${marks.length} = ${fmt(vars.avg)}`, "The loop is finished, so Python moves on. <b>len(marks)</b> counts the items in the list; <b>/</b> always gives a decimal number.", "avg");
      const ok = vars.avg >= cut;
      step("decide", 5, `Is ${fmt(vars.avg)} >= ${cut}? ${ok ? "True" : "False"}`, `An <b>if</b> statement runs its block only when the condition is True; otherwise the <b>else</b> block runs.`);
      vars.grade = ok ? "B" : "C";
      step("decide", ok ? 6 : 8, `grade = "${vars.grade}"`, ok ? "The condition was True, so this line runs and the else block is skipped." : "The condition was False, so Python jumps to the else block.", "grade");
      out = `Average: ${Math.round(vars.avg * 10) / 10} Grade: ${vars.grade}`;
      step("end", 9, "print shows the result", "<b>print</b> writes its values separated by spaces. <b>round(avg, 1)</b> keeps one decimal place. Try the same program in the Solution section below.");
      return S;
    }
  });
})();
