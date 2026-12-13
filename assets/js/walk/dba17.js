/* DBA Lab 17: the subquery runs first and its value is used by the outer query */
(function () {
  const { table, sql } = SQ, { box } = DB;
  const E = [["101", "Ali", "IS300", 4], ["102", "Benish", "IS300", 4], ["103", "Fahad", "IS300", 2], ["104", "Dua", "IS300", 3], ["101", "Ali", "IS380", 3], ["102", "Benish", "IS380", 4], ["103", "Fahad", "IS385", 1]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "inner", label: "Inner query" }, { id: "outer", label: "Outer query" }, { id: "out", label: "Result" }],
    legend: [["k", "Used by the inner query"], ["p", "Kept"], ["c", "Dropped"]],
    fields: [{ id: "c", label: "Course", value: "IS300", type: "select", options: ["IS300", "IS380"] }, { id: "t", label: "Test", value: ">= AVG", type: "select", options: [">= AVG", "= MAX", "= MIN"] }],
    build(v) {
      const S = [], fn = v.t.split(" ")[1], op = v.t.split(" ")[0], C = ["SNUM", "SNAME", "CNUM", "GRADE"];
      const inner = `SELECT ${fn.toLowerCase()}(grade) FROM enrollments WHERE cnum = '${v.c}'`;
      const q = `SELECT s.sname FROM students s, enrollments e\nWHERE s.snum = e.snum AND e.cnum = '${v.c}'\n  AND e.grade ${op} (${inner});`;
      const G = E.filter(r => r[2] === v.c).map(r => r[3]);
      const val = fn === "AVG" ? G.reduce((a, b) => a + b, 0) / G.length : fn === "MAX" ? Math.max(...G) : Math.min(...G);
      S.push({ stage: "inner", title: "The inner query runs first", text: `It looks only at ${v.c}.`, view: sql(q, inner) + table(C, E, { row: i => E[i][2] === v.c ? "cur" : "drop" }) });
      const shown = fn === "AVG" ? +val.toFixed(4) : val;
      S.push({ stage: "inner", title: `${fn}(grade) = ${shown}`, text: "The subquery returns a single value, so it can be compared with = or >=.", view: sql(inner + ";") + box(`<b>${fn}(GRADE)</b> = ${shown}`, "ok") });
      const test = g => op === ">=" ? g >= val : g === val;
      const rows = E.filter(r => r[2] === v.c);
      rows.forEach((r, i) => S.push({ stage: "outer", title: `${r[1]}: ${r[3]} ${op} ${shown}?`, text: test(r[3]) ? "True: kept." : "False: dropped.", view: sql(q, `e.grade ${op}`) + table(C, rows, { row: k => k < i ? (test(rows[k][3]) ? "keep" : "drop") : k === i ? "cur" : "" }) }));
      const out = rows.filter(r => test(r[3])).map(r => [r[1]]);
      S.push({ stage: "out", title: `${out.length} student${out.length === 1 ? "" : "s"}`, text: "One statement does what took two steps, and it stays right when the grades change.", view: sql(q) + table(["SNAME"], out, { row: () => "keep" }) });
      return S;
    }
  });
})();
