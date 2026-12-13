/* DB Lab 11: a view stores the query, not the data, so it always shows the current rows */
(function () {
  const { table, sql, side } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "create", label: "Create" }, { id: "query", label: "Query" }, { id: "live", label: "Always current" }],
    legend: [["p", "Rows the view shows"], ["c", "Changed in the base table"]],
    build() {
      const COLS = ["ProductID", "ProductName", "Discontinued"];
      let P = [[1, "Green Tea", 0], [3, "Chilli Sauce", 0], [5, "Butter Cookies", 1], [6, "Dark Chocolate", 0], [10, "Honey", 1]];
      const view = () => P.filter(r => r[2] === 0).map(r => [r[0], r[1]]);
      const S = [], vq = "CREATE VIEW [Current Product List] AS SELECT ProductID, ProductName FROM Products WHERE Discontinued = 0;";
      S.push({ stage: "create", title: "CREATE VIEW saves the query", text: "No rows are copied. The database only stores the SELECT under the name Current Product List.", view: sql(vq) + table(COLS, P, { title: "Products (base table)" }) });
      S.push({ stage: "query", title: "SELECT * FROM [Current Product List]", text: "Querying the view runs its SELECT on the base table right now.", view: sql("SELECT * FROM [Current Product List];") + side(table(COLS, P, { row: i => P[i][2] === 0 ? "keep" : "drop", title: "Products" }), table(["ProductID", "ProductName"], view(), { title: "the view" })) });
      P = P.map(r => r[0] === 6 ? [6, "Dark Chocolate", 1] : r[0] === 10 ? [10, "Honey", 0] : r);
      S.push({ stage: "live", title: "Change the base table…", text: "Dark Chocolate is discontinued and Honey is back.", view: sql("UPDATE Products SET Discontinued = 1 WHERE ProductID = 6;\nUPDATE Products SET Discontinued = 0 WHERE ProductID = 10;") + table(COLS, P, { cell: (i, j) => j === 2 && (P[i][0] === 6 || P[i][0] === 10) ? "chg" : "", title: "Products" }) });
      S.push({ stage: "live", title: "…and the view follows", text: "The same SELECT on the view now gives different rows, without touching the view. To store a copy instead, you would use SELECT … INTO a table.", view: sql("SELECT * FROM [Current Product List];") + table(["ProductID", "ProductName"], view(), { title: "the view" }) });
      return S;
    }
  });
})();
