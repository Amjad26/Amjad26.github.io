/* DB Lab 09: INNER, LEFT, RIGHT and FULL OUTER JOIN, matching rows across two tables */
(function () {
  const { table, sql } = SQ;
  const C = [[1, "Indus Traders"], [2, "Casa Verde"], [4, "Thames Books"], [7, "Alpine Foods"]];
  const O = [[10248, 4], [10250, 1], [10253, 1], [10256, 99]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "tables", label: "The tables" }, { id: "match", label: "Match" }, { id: "result", label: "Result" }],
    legend: [["p", "Matched"], ["k", "Being compared"], ["c", "No match: NULLs"]],
    fields: [{ id: "j", label: "Join type", value: "INNER JOIN", type: "select", options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL OUTER JOIN"] }],
    build(v) {
      const J = v.j, S = [], q = `SELECT C.CustomerID, C.CustomerName, O.OrderID FROM Customers C ${J} Orders O ON C.CustomerID = O.CustomerID;`;
      const lines = (pairs, cur) => {
        let s = "";
        C.forEach((c, i) => s += `<g class="fx-box ${pairs.some(p => p[0] === i) ? "p" : ""} ${cur && cur[0] === i ? "k on" : ""}"><rect x="10" y="${20 + i * 40}" width="170" height="30" rx="6"/><text x="95" y="${35 + i * 40}" class="fx-bt">${c[0]} · ${c[1]}</text></g>`);
        O.forEach((o, i) => s += `<g class="fx-box ${pairs.some(p => p[1] === i) ? "p" : ""} ${cur && cur[1] === i ? "k on" : ""}"><rect x="320" y="${20 + i * 40}" width="170" height="30" rx="6"/><text x="405" y="${35 + i * 40}" class="fx-bt">${o[0]} · cust ${o[1]}</text></g>`);
        pairs.forEach(([a, b], k) => { const d = `M180 ${35 + a * 40} L320 ${35 + b * 40}`; s += k === pairs.length - 1 && cur ? FX.draw(d, "pf-ptr", .05) : `<path d="${d}" class="pf-ptr"/>`; });
        return FX.svg(500, 190, `<text x="95" y="12" class="fx-bt">Customers</text><text x="405" y="12" class="fx-bt">Orders</text>` + s, 500);
      };
      S.push({ stage: "tables", title: "Two tables, related by CustomerID", text: "Customer 2 and 7 have no orders; order 10256 refers to customer 99, who does not exist.", view: sql(q, J) + lines([]) });
      const pairs = [];
      C.forEach((c, i) => O.forEach((o, k) => { if (c[0] === o[1]) { pairs.push([i, k]); S.push({ stage: "match", title: `${c[1]} matches order ${o[0]}`, text: "ON C.CustomerID = O.CustomerID is true for this pair, so it becomes a result row.", view: sql(q, "ON C.CustomerID = O.CustomerID") + lines(pairs.slice(), [i, k]) }); } }));
      let rows = pairs.map(([i, k]) => [C[i][0], C[i][1], O[k][0]]);
      const extraL = J === "LEFT JOIN" || J === "FULL OUTER JOIN" ? C.filter((c, i) => !pairs.some(p => p[0] === i)).map(c => [c[0], c[1], null]) : [];
      const extraR = J === "RIGHT JOIN" || J === "FULL OUTER JOIN" ? O.filter((o, k) => !pairs.some(p => p[1] === k)).map(o => [null, null, o[0]]) : [];
      const all = rows.concat(extraL, extraR);
      const why = J === "INNER JOIN" ? "INNER JOIN keeps only the matched pairs. Customers 2 and 7 and order 10256 disappear." : J === "LEFT JOIN" ? "LEFT JOIN also keeps every customer without an order, with NULL for the order columns." : J === "RIGHT JOIN" ? "RIGHT JOIN also keeps every order without a customer, with NULL for the customer columns." : "FULL OUTER JOIN keeps everything: matched pairs, customers without orders and orders without customers.";
      S.push({ stage: "result", title: `${J}: ${all.length} rows`, text: why, view: sql(q, J) + table(["CustomerID", "CustomerName", "OrderID"], all, { row: i => i >= rows.length ? "gone" : "keep" }) });
      return S;
    }
  });
})();
