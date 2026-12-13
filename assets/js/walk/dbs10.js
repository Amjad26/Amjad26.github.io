/* DB Lab 10: the inner query runs first, and the outer query uses its result */
(function () {
  const { table, sql } = SQ;
  const COLS = ["ID", "NAME", "AGE", "SALARY"], ROWS = [[1, "Ahmed", 32, 2000], [2, "Sara", 25, 1500], [3, "Usman", 23, 2000], [4, "Hina", 25, 6500], [5, "Bilal", 27, 8500], [6, "Zainab", 22, 4500], [7, "Omar", 24, 10000]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "inner", label: "Inner query" }, { id: "outer", label: "Outer query" }, { id: "avg", label: "Single value" }],
    legend: [["p", "Selected"], ["k", "Subquery result"]],
    fields: [{ id: "s", label: "SALARY >", value: "4500", type: "number", width: "6rem" }],
    build(v) {
      const lim = parseFloat(v.s);
      if (!Number.isFinite(lim)) throw new Error("Type a number.");
      const S = [], q = `SELECT * FROM CUSTOMERS WHERE ID IN (SELECT ID FROM CUSTOMERS WHERE SALARY > ${lim});`;
      const ids = ROWS.filter(r => r[3] > lim).map(r => r[0]);
      S.push({ stage: "inner", title: "First the subquery", text: "The query in brackets runs first and produces a list of IDs.", view: sql(q, `SELECT ID FROM CUSTOMERS WHERE SALARY > ${lim}`) + table(COLS, ROWS, { row: i => ROWS[i][3] > lim ? "keep" : "drop" }) });
      S.push({ stage: "inner", title: `It returns (${ids.join(", ") || "nothing"})`, text: "Now the outer query is simply SELECT * FROM CUSTOMERS WHERE ID IN (" + (ids.join(", ") || "") + ").", view: sql(`(${ids.join(", ")})`) });
      S.push({ stage: "outer", title: "The outer query uses the list", text: `${ids.length} row(s). (This subquery is equivalent to WHERE SALARY > ${lim}; subqueries become necessary when the list comes from another table, as in the INSERT, UPDATE and DELETE tasks.)`, view: sql(q, "WHERE ID IN") + table(COLS, ROWS, { row: i => ids.includes(ROWS[i][0]) ? "keep" : "drop" }) });
      const avg = ROWS.reduce((a, r) => a + r[3], 0) / ROWS.length;
      S.push({ stage: "avg", title: `A subquery that returns one value: AVG = ${avg.toFixed(2)}`, text: "With a single value the outer query can use =, &lt; or &gt; instead of IN.", view: sql("SELECT NAME, SALARY FROM CUSTOMERS WHERE SALARY > (SELECT AVG(SALARY) FROM CUSTOMERS);", "(SELECT AVG(SALARY) FROM CUSTOMERS)") + table(["NAME", "SALARY"], ROWS.map(r => [r[1], r[3]]), { row: i => ROWS[i][3] > avg ? "keep" : "drop" }) });
      return S;
    }
  });
})();
