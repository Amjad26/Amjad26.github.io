/* DB Lab 06: UPDATE finds the matching rows, then changes their cells */
(function () {
  const { table, sql } = SQ;
  const COLS = ["CustomerID", "CustomerName", "ContactName", "City", "Country"];
  const BASE = [[1, "Indus Traders", "Ayesha Khan", "Lahore", "Pakistan"], [2, "Casa Verde", "Lucia Ramos", "Mexico City", "Mexico"], [3, "Sol y Mar", "Diego Flores", "Mexico City", "Mexico"], [4, "Thames Books", "Oliver Grant", "London", "UK"], [8, "Karachi Spice", "Bilal Ahmed", "Karachi", "Pakistan"], [9, "Harbour Cafe", "Emily Clarke", "London", "UK"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "find", label: "Find rows" }, { id: "set", label: "Change" }],
    legend: [["k", "Row being tested"], ["p", "Matches WHERE"], ["c", "Changed cell"]],
    fields: [{ id: "c", label: "WHERE Country =", value: "Mexico", type: "select", options: ["Mexico", "UK", "Pakistan", "(no WHERE)"] }, { id: "name", label: "SET ContactName =", value: "Juan", width: "8rem" }],
    build(v) {
      const all = v.c === "(no WHERE)", name = (v.name || "Juan").replace(/'/g, ""), rows = BASE.map(r => r.slice()), S = [];
      const q = `UPDATE Customers SET ContactName = '${name}'${all ? "" : ` WHERE Country = '${v.c}'`};`;
      const hit = r => all || r[4] === v.c;
      rows.forEach((r, i) => S.push({ stage: "find", title: `Row ${i + 1}: ${all ? "no WHERE, so it matches" : `Country is ${r[4]}: ${hit(r) ? "match" : "no match"}`}`, text: i === 0 ? "UPDATE first works like a SELECT: it tests the WHERE condition on every row." : "", view: sql(q, all ? "SET" : "WHERE") + table(COLS, rows, { row: k => k === i ? "cur" : k < i ? (hit(rows[k]) ? "keep" : "") : "" }) }));
      const changed = [];
      rows.forEach((r, i) => { if (hit(r)) { r[2] = name; changed.push(i); } });
      S.push({ stage: "set", title: `${changed.length} row(s) affected`, text: all ? "Without WHERE <b>every</b> contact is now the same: usually a mistake. Only a backup or a transaction could undo it." : "Only the matching rows were changed; the others were not touched.", view: sql(q, "SET") + table(COLS, rows, { cell: (k, j) => j === 2 && changed.includes(k) ? "chg" : "" }) });
      return S;
    }
  });
})();
