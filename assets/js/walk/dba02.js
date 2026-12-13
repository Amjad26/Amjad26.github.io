/* DBA Lab 02: the relational operators on two union-compatible tables */
(function () {
  const { table, sql, side } = SQ;
  const C = ["SSN", "SNAME", "STATUS"];
  const B = [["111", "Areeba", "Sophomore"], ["222", "Bilal", "Freshman"], ["333", "Fatima", "Freshman"]];
  const E = [["333", "Fatima", "Freshman"], ["444", "Danish", "Senior"], ["555", "Esha", "Freshman"]];
  const same = (a, b) => a.join("|") === b.join("|");
  const inE = r => E.some(e => same(e, r)), inB = r => B.some(b => same(b, r));
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "in", label: "Inputs" }, { id: "op", label: "Apply" }, { id: "out", label: "Result" }],
    legend: [["p", "Kept"], ["c", "Dropped"]],
    fields: [{ id: "op", label: "Operator", value: "UNION ∪", type: "select", options: ["UNION ∪", "INTERSECT ∩", "DIFFERENCE −", "PRODUCT ×", "SELECT σ", "PROJECT π"] }],
    build(v) {
      const S = [], op = v.op.split(" ")[0];
      const Q = { UNION: "BUSINESS ∪ ENGINEERING", INTERSECT: "BUSINESS ∩ ENGINEERING", DIFFERENCE: "BUSINESS − ENGINEERING", PRODUCT: "BUSINESS × ENGINEERING", SELECT: "σ STATUS = 'Freshman' (BUSINESS)", PROJECT: "π SNAME, STATUS (ENGINEERING)" }[op];
      S.push({ stage: "in", title: Q, text: "BUSINESS and ENGINEERING have the same columns of the same types, so they are union compatible.", view: sql(Q) + side(table(C, B, { title: "BUSINESS" }), table(C, E, { title: "ENGINEERING" })) });
      let out = [], cols = C;
      if (op === "UNION") {
        B.forEach((r, i) => { out.push(r); S.push({ stage: "op", title: `Take ${r[1]} from BUSINESS`, text: "Every BUSINESS row goes in.", view: sql(Q) + table(C, out.slice(), { row: k => k === out.length - 1 ? "new" : "keep" }) }); });
        E.forEach(r => { const dup = inB(r); if (!dup) out.push(r); S.push({ stage: "op", title: dup ? `${r[1]} is already there` : `Add ${r[1]} from ENGINEERING`, text: dup ? "A set has no duplicates, so the second copy is dropped." : "A new row joins the result.", view: sql(Q) + table(C, out.slice(), { row: k => !dup && k === out.length - 1 ? "new" : "keep" }) }); });
      } else if (op === "INTERSECT" || op === "DIFFERENCE") {
        B.forEach(r => { const hit = inE(r), keep = op === "INTERSECT" ? hit : !hit; if (keep) out.push(r);
          S.push({ stage: "op", title: `${r[1]}: ${hit ? "also" : "not"} in ENGINEERING`, text: keep ? "Kept." : "Dropped.", view: sql(Q) + side(table(C, B, { title: "BUSINESS", row: i => same(B[i], r) ? "cur" : "" }), table(C, E, { title: "ENGINEERING", row: i => same(E[i], r) ? "keep" : "" })) }); });
      } else if (op === "PRODUCT") {
        cols = ["B.SSN", "B.SNAME", "E.SSN", "E.SNAME"];
        B.forEach(b => { E.forEach(e => out.push([b[0], b[1], e[0], e[1]])); S.push({ stage: "op", title: `${b[1]} is paired with every ENGINEERING row`, text: `${out.length} rows so far.`, view: sql(Q) + table(cols, out.slice(), { row: k => k >= out.length - 3 ? "new" : "" }) }); });
      } else if (op === "SELECT") {
        B.forEach((r, i) => { const ok = r[2] === "Freshman"; if (ok) out.push(r); S.push({ stage: "op", title: `${r[1]}: STATUS = '${r[2]}'`, text: ok ? "The condition is true: keep the row." : "False: drop it.", view: sql(Q) + table(C, B, { row: k => k < i ? (B[k][2] === "Freshman" ? "keep" : "drop") : k === i ? "cur" : "" }) }); });
      } else {
        cols = ["SNAME", "STATUS"];
        S.push({ stage: "op", title: "Keep only two columns", text: "PROJECT cuts the table vertically. SSN is dropped.", view: sql(Q) + table(C, E, { cell: (i, j) => j === 0 ? "" : "hit" }) });
        out = E.map(r => [r[1], r[2]]);
      }
      const n = { UNION: "A row in either table, once.", INTERSECT: "Rows in both tables.", DIFFERENCE: "Rows in BUSINESS but not in ENGINEERING.", PRODUCT: "3 × 3 = 9 rows, 3 + 3 columns before projection.", SELECT: "A horizontal subset.", PROJECT: "A vertical subset." }[op];
      S.push({ stage: "out", title: `Result: ${out.length} row${out.length === 1 ? "" : "s"}`, text: n, view: sql(Q) + table(cols, out, { row: () => "keep" }) });
      return S;
    }
  });
})();
