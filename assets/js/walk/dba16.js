/* DBA Lab 16: GROUP BY forms groups, a group function sums each one up, HAVING filters groups */
(function () {
  const { table, sql } = SQ;
  const C = ["SSN", "SNAME", "MAJOR", "GENDER", "GPA", "ZIP"];
  const R = [["111", "Ali", "IS", "M", 2.5, "54000"], ["222", "Benish", "IS", "F", 3.7, "54000"], ["333", "Fahad", "Mkt", "M", 2.2, "54810"], ["444", "Dua", "Fin", "F", 3.8, "54810"], ["555", "Ehsan", "IS", "M", 3.5, "54000"],
             ["666", "Fiza", "Mkt", "F", 2.1, "54700"], ["777", "Ghazal", "IS", "F", 3.2, "54700"], ["888", "Haris", "Fin", "M", 2.9, "54000"], ["999", "Iqra", "IS", "F", 3.9, "54810"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "rows", label: "WHERE" }, { id: "grp", label: "GROUP BY" }, { id: "agg", label: "Aggregate" }, { id: "hav", label: "HAVING" }],
    legend: [["p", "Kept"], ["c", "Filtered out"]],
    fields: [{ id: "g", label: "Group by", value: "MAJOR", type: "select", options: ["MAJOR", "GENDER", "ZIP"] }, { id: "f", label: "Function", value: "AVG(GPA)", type: "select", options: ["COUNT(*)", "AVG(GPA)", "MAX(GPA)"] },
             { id: "h", label: "HAVING", value: "none", type: "select", options: ["none", "COUNT(*) > 2", "AVG(GPA) > 3"] }],
    build(v) {
      const S = [], gi = C.indexOf(v.g), q = `SELECT ${v.g.toLowerCase()}, ${v.f.toLowerCase()} FROM students\nGROUP BY ${v.g.toLowerCase()}${v.h === "none" ? "" : "\nHAVING " + v.h.toLowerCase()};`;
      S.push({ stage: "rows", title: "Start with all the rows", text: "There is no WHERE clause, so all 9 students take part.", view: sql(q) + table(C, R) });
      const keys = [...new Set(R.map(r => r[gi]))].sort(), sorted = R.slice().sort((a, b) => keys.indexOf(a[gi]) - keys.indexOf(b[gi]));
      S.push({ stage: "grp", title: `GROUP BY ${v.g.toLowerCase()}: ${keys.length} groups`, text: "Rows with the same value form one group (coloured alike).", view: sql(q, `GROUP BY ${v.g.toLowerCase()}`) + table(C, sorted, { row: i => "g" + (keys.indexOf(sorted[i][gi]) % 4), cell: (i, j) => j === gi ? "hit" : "" }) });
      const fn = g => v.f === "COUNT(*)" ? g.length : v.f === "AVG(GPA)" ? +(g.reduce((s, r) => s + r[4], 0) / g.length).toFixed(4) : Math.max(...g.map(r => r[4]));
      const res = keys.map(k => { const g = R.filter(r => r[gi] === k); return [k, fn(g), g.length, g.reduce((s, r) => s + r[4], 0) / g.length]; });
      res.forEach((r, i) => S.push({ stage: "agg", title: `Group ${r[0]}: ${v.f} = ${r[1]}`, text: `${r[2]} row${r[2] === 1 ? "" : "s"} become one.`, view: sql(q, v.f.toLowerCase()) + table([v.g, v.f], res.slice(0, i + 1).map(x => [x[0], String(x[1])]), { row: k => k === i ? "new" : "keep" }) }));
      if (v.h !== "none") {
        const ok = r => v.h === "COUNT(*) > 2" ? r[2] > 2 : r[3] > 3;
        S.push({ stage: "hav", title: `HAVING ${v.h.toLowerCase()}`, text: "HAVING tests each group after grouping (WHERE tests single rows before). Its function need not be in SELECT.", view: sql(q, "HAVING " + v.h.toLowerCase()) + table([v.g, v.f], res.map(x => [x[0], String(x[1])]), { row: i => ok(res[i]) ? "keep" : "drop" }) });
      } else S.push({ stage: "hav", title: "No HAVING: every group stays", text: "Add HAVING to keep only some groups, such as majors with an average GPA above 3.", view: sql(q) + table([v.g, v.f], res.map(x => [x[0], String(x[1])]), { row: () => "keep" }) });
      return S;
    }
  });
})();
