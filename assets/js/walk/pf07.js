/* PF Lab 07: walking through a 1D array to find the largest and smallest values */
(function () {
  const { recorder } = Trace, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "decl", label: "The array" }, { id: "scan", label: "Scan" }, { id: "res", label: "Result" }],
    legend: [["on", "Line running now / current element"], ["p", "Largest so far"], ["c", "Smallest so far"]],
    fields: [{ id: "a", label: "Six numbers", value: "34 12 89 5 47 21", width: "14rem" }],
    build(v) {
      const a = v.a.trim().split(/[\s,]+/).map(Number);
      if (a.length !== 6 || a.some(x => !Number.isInteger(x) || Math.abs(x) > 9999)) throw new Error("Type exactly six whole numbers.");
      const code = [`int arr[6] = {${a.join(", ")}};`, "int max = arr[0], min = arr[0];", "for (int i = 1; i < 6; i++)", "{", "    if (arr[i] > max) max = arr[i];", "    if (arr[i] < min) min = arr[i];", "}", "cout << \"Max \" << max << \", Min \" << min;"];
      const R = recorder(code);
      const W = 52, G = 8;
      const strip = (cur, mx, mn, fresh) => {
        let s = "";
        a.forEach((x, i) => {
          const X = 6 + i * (W + G), cls = i === mx ? "p" : i === mn ? "c" : "";
          const g = `<g class="fx-box ${cls} ${i === cur ? "on" : ""}"><rect x="${X}" y="34" width="${W}" height="40" rx="7"/><text x="${X + W / 2}" y="54" class="fx-bv ${cls}">${x}</text></g><text x="${X + W / 2}" y="90" class="fx-ip">[${i}]</text>`;
          s += fresh ? FX.inSvg(g, i * .1) : g;
        });
        if (cur >= 0) { const X = 6 + cur * (W + G) + W / 2; s += `<text x="${X}" y="14" class="fx-bt" style="fill:var(--accent);font-weight:700">i = ${cur}</text>` + FX.tok(`M${X - (W + G)} 24 L${X} 24`, { delay: 0, dur: .4, r: 5, cls: "k", stay: 1 }); }
        return [{ title: "arr in memory", html: FX.svg(6 * (W + G) + 6, 100, s, 380) }];
      };
      R.add("decl", 1, "Six values side by side in memory", "An array stores values of one type in consecutive memory under one name. The first element is <code>arr[0]</code>, the last <code>arr[5]</code>.", strip(-1, -1, -1, 1));
      let mx = 0, mn = 0;
      R.add("decl", 2, `Start with max = min = arr[0] = ${a[0]}`, "The first element is the best guess so far for both.", strip(0, mx, mn).concat([{ title: "Variables", html: vars([["max", a[mx], "int", 1], ["min", a[mn], "int", 1]]) }]));
      for (let i = 1; i < 6; i++) {
        const big = a[i] > a[mx], small = a[i] < a[mn];
        if (big) mx = i;
        if (small) mn = i;
        R.add("scan", big ? 5 : small ? 6 : [5, 6], `i = ${i}: arr[${i}] is ${a[i]}`, big ? `${a[i]} is bigger than the largest so far, so max becomes ${a[i]}.` : small ? `${a[i]} is smaller than the smallest so far, so min becomes ${a[i]}.` : `${a[i]} is neither bigger than ${a[mx]} nor smaller than ${a[mn]}: nothing changes.`,
          strip(i, mx, mn).concat([{ title: "Variables", html: vars([["max", a[mx], "int", big], ["min", a[mn], "int", small]]) }]));
      }
      R.add("res", 8, `Largest ${a[mx]}, smallest ${a[mn]}`, "One pass over the array visited every element once. The same loop shape sums, averages or prints an array.", strip(-1, mx, mn).concat([{ title: "Variables", html: vars([["max", a[mx], "int"], ["min", a[mn], "int"]]) }]), `Max ${a[mx]}, Min ${a[mn]}`);
      return R.steps;
    }
  });
})();
