/* DB Lab 04: the clauses of a SELECT, in the order the database applies them */
(function () {
  const { table, sql } = SQ;
  const COLS = ["CustomerID", "CustomerName", "City", "Country"];
  const ROWS = [[1, "Indus Traders", "Lahore", "Pakistan"], [2, "Casa Verde", "Mexico City", "Mexico"], [3, "Sol y Mar", "Mexico City", "Mexico"], [4, "Thames Books", "London", "UK"], [5, "Nordic Goods", "Stockholm", "Sweden"], [6, "Berlin Bakery", "Berlin", "Germany"], [8, "Karachi Spice", "Karachi", "Pakistan"], [9, "Harbour Cafe", "London", "UK"]];
  const QUERIES = {
    "WHERE + ORDER BY": { q: "SELECT CustomerName, City FROM Customers WHERE Country = 'Pakistan' OR Country = 'UK' ORDER BY City", where: r => r[3] === "Pakistan" || r[3] === "UK", wtext: "Country = 'Pakistan' OR Country = 'UK'", cols: [1, 2], order: (a, b) => a[2].localeCompare(b[2]), otext: "City" },
    "LIKE + TOP": { q: "SELECT TOP 2 CustomerName FROM Customers WHERE CustomerName LIKE '%a%' ORDER BY CustomerName DESC", where: r => /a/i.test(r[1]), wtext: "CustomerName LIKE '%a%'", cols: [1], order: (a, b) => b[1].localeCompare(a[1]), otext: "CustomerName DESC", top: 2 },
    "GROUP BY + COUNT": { q: "SELECT Country, COUNT(*) AS N FROM Customers GROUP BY Country HAVING COUNT(*) > 1", group: 3, having: 1 },
  };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "from", label: "FROM" }, { id: "where", label: "WHERE / GROUP" }, { id: "select", label: "SELECT" }, { id: "order", label: "ORDER BY / TOP" }],
    legend: [["p", "Kept row"], ["c", "Dropped row"], ["k", "Current clause"]],
    fields: [{ id: "q", label: "Query", value: "WHERE + ORDER BY", type: "select", options: Object.keys(QUERIES) }],
    build(v) {
      const Q = QUERIES[v.q], S = [];
      S.push({ stage: "from", title: "FROM Customers", text: "The database starts with every row of the table in the FROM clause, even though SELECT is written first.", view: sql(Q.q, "FROM Customers") + table(COLS, ROWS) });
      if (Q.group !== undefined) {
        const sorted = ROWS.slice().sort((a, b) => a[3].localeCompare(b[3])), keys = [...new Set(sorted.map(r => r[3]))];
        S.push({ stage: "where", title: "GROUP BY Country", text: "Rows with the same country are collected into one group each.", view: sql(Q.q, "GROUP BY Country") + table(COLS, sorted, { row: i => "g" + (keys.indexOf(sorted[i][3]) % 4) }) });
        const counts = keys.map(k => [k, sorted.filter(r => r[3] === k).length]);
        S.push({ stage: "where", title: "HAVING COUNT(*) > 1", text: "HAVING filters whole groups (WHERE filters single rows before grouping). Groups with one customer are dropped.", view: sql(Q.q, "HAVING COUNT(*) > 1") + table(["Country", "N"], counts, { row: i => counts[i][1] > 1 ? "keep" : "drop" }) });
        S.push({ stage: "select", title: "SELECT Country, COUNT(*) AS N", text: "Each remaining group becomes one row: its country and how many customers it has.", view: sql(Q.q, "SELECT Country, COUNT(*) AS N") + table(["Country", "N"], counts.filter(c => c[1] > 1)) });
        return S;
      }
      S.push({ stage: "where", title: `WHERE ${Q.wtext}`, text: "The condition is tested on each row; only rows where it is true go on.", view: sql(Q.q, `WHERE ${Q.wtext}`) + table(COLS, ROWS, { row: i => Q.where(ROWS[i]) ? "keep" : "drop" }) });
      let rows = ROWS.filter(Q.where);
      const proj = rs => rs.map(r => Q.cols.map(c => r[c]));
      S.push({ stage: "select", title: `SELECT ${Q.cols.map(c => COLS[c]).join(", ")}`, text: "Now only the listed columns are kept.", view: sql(Q.q, "SELECT") + table(Q.cols.map(c => COLS[c]), proj(rows)) });
      rows = rows.slice().sort(Q.order);
      S.push({ stage: "order", title: `ORDER BY ${Q.otext}`, text: "Sorting happens near the end, on the selected rows.", view: sql(Q.q, `ORDER BY ${Q.otext}`) + table(Q.cols.map(c => COLS[c]), proj(rows)) });
      if (Q.top) S.push({ stage: "order", title: `TOP ${Q.top}`, text: "TOP keeps only the first rows of the sorted result. (MySQL: LIMIT 2; Oracle: FETCH FIRST 2 ROWS ONLY.)", view: sql(Q.q, `TOP ${Q.top}`) + table(Q.cols.map(c => COLS[c]), proj(rows), { row: i => i < Q.top ? "keep" : "drop" }) });
      return S;
    }
  });
})();
