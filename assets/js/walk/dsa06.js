/* DSA Lab 06: one pass finds both the minimum and the maximum */
(function () {
  const { cells } = DS, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "scan", label: "Scan" }, { id: "res", label: "Result" }],
    legend: [["p", "Maximum so far"], ["c", "Minimum so far"], ["on", "Current element"]],
    fields: [{ id: "a", label: "Numbers (2 to 9)", value: "1000 11 445 1 330 3000", width: "16rem" }],
    build(v) {
      const a = v.a.trim().split(/[\s,]+/).map(Number);
      if (a.length < 2 || a.length > 9 || a.some(x => !Number.isFinite(x))) throw new Error("Type 2 to 9 numbers.");
      const S = [];
      let comps = 1, mx = a[0] > a[1] ? 0 : 1, mn = a[0] > a[1] ? 1 : 0;
      const view = (cur) => cells(a, { hi: { [mx]: "p on", [mn]: "c on", ...(cur >= 0 && cur !== mx && cur !== mn ? { [cur]: "on" } : {}) }, ptr: [["max", mx, "p"], ["min", mn, "c"], ...(cur >= 0 ? [["i", cur, "k"]] : [])], w: 58 }) + vars([["min", a[mn], "int"], ["max", a[mx], "int"], ["comparisons", comps, ""]]);
      S.push({ stage: "start", title: `Compare the first two: ${a[0]} and ${a[1]}`, text: `One comparison sets both: the larger (${a[mx]}) is the maximum so far, the smaller (${a[mn]}) the minimum.`, view: view(-1) });
      for (let i = 2; i < a.length; i++) {
        comps++;
        if (a[i] > a[mx]) { const old = a[mx]; mx = i; S.push({ stage: "scan", title: `${a[i]} > ${old}: new maximum`, text: `${a[i]} is bigger than the maximum, so it becomes the maximum. It cannot also be a new minimum, so the second test is skipped.`, view: view(i) }); continue; }
        comps++;
        if (a[i] < a[mn]) { mn = i; S.push({ stage: "scan", title: `${a[i]} is a new minimum`, text: "Not bigger than the maximum, so test the minimum: it is smaller.", view: view(i) }); }
        else S.push({ stage: "scan", title: `${a[i]}: no change`, text: `Neither bigger than ${a[mx]} nor smaller than ${a[mn]}. Two comparisons were needed.`, view: view(i) });
      }
      S.push({ stage: "res", title: `Minimum ${a[mn]}, maximum ${a[mx]}`, text: `${comps} comparisons for ${a.length} elements. Finding the min and max separately would take ${2 * (a.length - 1)}.`, view: view(-1) });
      return S;
    }
  });
})();
