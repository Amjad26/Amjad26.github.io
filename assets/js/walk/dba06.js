/* DBA Lab 06: a join is a product, then a select, then a project */
(function () {
  const { table, sql } = SQ;
  const ST = [["101", "Ali", "IS", "3.5", "91"], ["102", "Benish", "MKT", "3.2", "93"], ["103", "Fahad", "IS", "2.8", "92"], ["104", "Dua", "ACC", "3.1", "92"]];
  const AD = [["91", "Rehman"], ["92", "Aslam"], ["93", "Butt"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "prod", label: "Product" }, { id: "sel", label: "Join condition" }, { id: "proj", label: "Project" }],
    legend: [["p", "Kept"], ["c", "Dropped"], ["k", "Being tested"]],
    fields: [{ id: "a", label: "Advisor", value: "Aslam", type: "select", options: ["Rehman", "Aslam", "Butt"] }],
    build(v) {
      const S = [], q = `SELECT sname, major, gpa FROM students, advisors\nWHERE advname = '${v.a}'\n  AND students.advnum = advisors.advnum;`;
      const P = []; AD.forEach(a => ST.forEach(s => P.push([s[0], s[1], s[2], s[3], s[4], a[0], a[1]])));
      const C = ["SNUM", "SNAME", "MAJOR", "GPA", "S.ADVNUM", "A.ADVNUM", "ADVNAME"];
      S.push({ stage: "prod", title: "FROM students, advisors: 4 × 3 = 12 rows", text: "Listing two tables pairs every student with every advisor. Most pairs are meaningless.", view: sql(q, "FROM students, advisors") + table(C, P) });
      const ok = r => r[4] === r[5];
      S.push({ stage: "sel", title: "students.advnum = advisors.advnum", text: "Only the pairs whose advisor numbers match are true pairs: 4 of the 12.",
        view: sql(q, "students.advnum = advisors.advnum") + table(C, P, { row: i => ok(P[i]) ? "keep" : "drop", cell: (i, j) => (j === 4 || j === 5) && ok(P[i]) ? "hit" : "" }) });
      const J = P.filter(ok);
      S.push({ stage: "sel", title: `advname = '${v.a}'`, text: "The second condition keeps only this advisor's students.", view: sql(q, `advname = '${v.a}'`) + table(C, J, { row: i => J[i][6] === v.a ? "keep" : "drop" }) });
      const R = J.filter(r => r[6] === v.a).map(r => [r[1], r[2], r[3]]);
      S.push({ stage: "proj", title: `SELECT sname, major, gpa: ${R.length} row${R.length === 1 ? "" : "s"}`, text: "Finally the column list keeps three columns. Product, select and project in one SELECT: that is a join.", view: sql(q, "sname, major, gpa") + table(["SNAME", "MAJOR", "GPA"], R, { row: () => "keep" }) });
      return S;
    }
  });
})();
