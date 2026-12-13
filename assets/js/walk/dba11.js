/* DBA Lab 11: UNION, INTERSECT and MINUS, row by row */
(function () {
  const { table, sql, side } = SQ;
  const ENG = [["101", "Ali"], ["102", "Benish"], ["103", "Fahad"]], MGT = [["102", "Benish"], ["202", "Bilal"], ["203", "Kiran"]];
  const inM = r => MGT.some(m => m[0] === r[0]), inE = r => ENG.some(e => e[0] === r[0]);
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "in", label: "Two queries" }, { id: "cmp", label: "Compare" }, { id: "out", label: "Result" }],
    legend: [["p", "In the result"], ["c", "Left out"]],
    fields: [{ id: "op", label: "Operator", value: "MINUS", type: "select", options: ["UNION", "INTERSECT", "MINUS"] }],
    build(v) {
      const S = [], op = v.op, q = `SELECT snum, sname FROM eng\n${op}\nSELECT snum, sname FROM mgt;`;
      S.push({ stage: "in", title: "Two SELECTs with matching columns", text: "Both return SNUM and SNAME: same number of columns, same types. The names could differ.", view: sql(q, op) + side(table(["SNUM", "SNAME"], ENG, { title: "ENG" }), table(["SNUM", "SNAME"], MGT, { title: "MGT" })) });
      const out = [];
      ENG.forEach(r => { const both = inM(r), keep = op === "UNION" || (op === "INTERSECT" ? both : !both); if (keep) out.push(r);
        S.push({ stage: "cmp", title: `${r[1]} is ${both ? "in both" : "only in ENG"}`, text: keep ? "Goes into the result." : `Left out by ${op}.`, view: sql(q, op) + side(table(["SNUM", "SNAME"], ENG, { title: "ENG", row: i => ENG[i] === r ? "cur" : "" }), table(["SNUM", "SNAME"], MGT, { title: "MGT", row: i => MGT[i][0] === r[0] ? "keep" : "" })) }); });
      if (op === "UNION") MGT.forEach(r => { const dup = inE(r); if (!dup) out.push(r);
        S.push({ stage: "cmp", title: dup ? `${r[1]} is already in` : `${r[1]} is added from MGT`, text: dup ? "UNION removes duplicates (UNION ALL would keep them)." : "A row from the second query.", view: sql(q, op) + table(["SNUM", "SNAME"], out.slice(), { row: k => !dup && k === out.length - 1 ? "new" : "keep" }) }); });
      out.sort((a, b) => a[0] < b[0] ? -1 : 1);
      S.push({ stage: "out", title: `${op}: ${out.length} row${out.length === 1 ? "" : "s"}`, text: { UNION: "Students in either school.", INTERSECT: "Students in both schools.", MINUS: "Engineering students who are not in Management." }[op], view: sql(q, op) + table(["SNUM", "SNAME"], out, { row: () => "keep" }) });
      return S;
    }
  });
})();
