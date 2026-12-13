/* DB Lab 08: DELETE removes matching rows, and foreign keys protect related rows */
(function () {
  const { table, sql } = SQ;
  const COLS = ["CustomerID", "CustomerName", "Country"], BASE = [[1, "Indus Traders", "Pakistan"], [4, "Thames Books", "UK"], [9, "Harbour Cafe", "UK"], [10, "Rio Market", "Brazil"], [11, "Oslo Fisk", "Norway"]];
  const ORD = [[10248, 4], [10250, 1], [10251, 9]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "find", label: "Find" }, { id: "del", label: "Delete" }, { id: "fk", label: "Foreign keys" }],
    legend: [["c", "Deleted row"], ["k", "Referenced by an order"]],
    fields: [{ id: "c", label: "WHERE Country =", value: "UK", type: "select", options: ["UK", "Brazil", "Norway", "Pakistan"] }],
    build(v) {
      const S = [], q = `DELETE FROM Customers WHERE Country = '${v.c}';`, hit = r => r[2] === v.c;
      S.push({ stage: "find", title: `WHERE Country = '${v.c}'`, text: "Like UPDATE, DELETE first finds the rows that match.", view: sql(q, "WHERE") + table(COLS, BASE, { row: i => hit(BASE[i]) ? "gone" : "" }) });
      const refs = BASE.filter(hit).filter(r => ORD.some(o => o[1] === r[0]));
      if (refs.length) {
        S.push({ stage: "fk", title: "Some of them have orders", text: `${refs.map(r => r[1]).join(" and ")} ${refs.length > 1 ? "are" : "is"} referred to by Orders.CustomerID. With a foreign key (and no ON DELETE CASCADE), SQL Server refuses the whole DELETE: “The DELETE statement conflicted with the REFERENCE constraint”.`, view: sql(q) + table(COLS, BASE, { row: i => refs.includes(BASE[i]) ? "cur" : hit(BASE[i]) ? "gone" : "" }) + table(["OrderID", "CustomerID"], ORD, { row: i => refs.some(r => r[0] === ORD[i][1]) ? "cur" : "", title: "Orders" }) });
        S.push({ stage: "del", title: "Delete the orders first, or use CASCADE", text: "Either delete the related orders first, or define the key with ON DELETE CASCADE so they are deleted automatically.", view: sql(`DELETE FROM Orders WHERE CustomerID IN (SELECT CustomerID FROM Customers WHERE Country = '${v.c}');\n${q}`) + table(COLS, BASE.filter(r => !hit(r))) });
      } else S.push({ stage: "del", title: `${BASE.filter(hit).length} row(s) affected`, text: "No orders refer to these customers, so they are removed. Without WHERE, DELETE would empty the table but keep its structure.", view: sql(q) + table(COLS, BASE.filter(r => !hit(r))) });
      return S;
    }
  });
})();
