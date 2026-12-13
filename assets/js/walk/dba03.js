/* DBA Lab 03: the three jobs of SQL, statement by statement */
(function () {
  const { table, sql } = SQ;
  const SCRIPT = [
    ["DDL", "CREATE TABLE book (isbn CHAR(5), title VARCHAR2(30), price NUMBER(6,2));", "Defines a new, empty table."],
    ["DML", "INSERT INTO book VALUES ('10001', 'Learning SQL', 1200);", "Adds a row."],
    ["DML", "INSERT INTO book VALUES ('10002', 'Database Design', 1850);", "Adds another row."],
    ["DML", "UPDATE book SET price = 1320 WHERE isbn = '10001';", "Changes a value in an existing row."],
    ["DDL", "ALTER TABLE book ADD (stock NUMBER(3));", "Changes the table's structure: a new, empty column."],
    ["DML", "DELETE FROM book WHERE isbn = '10002';", "Removes a row."],
    ["Query", "SELECT title, price FROM book;", "Asks a question; nothing in the table changes."]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ddl", label: "Data definition" }, { id: "dml", label: "Data management" }, { id: "q", label: "Query" }],
    legend: [["p", "New or changed"], ["c", "Removed"]],
    fields: [],
    build() {
      const S = []; let cols = null, rows = [];
      SCRIPT.forEach(([kind, stmt, why], i) => {
        let opts = {};
        if (i === 0) cols = ["ISBN", "TITLE", "PRICE"];
        if (i === 1) { rows.push(["10001", "Learning SQL", "1200"]); opts.row = k => k === 0 ? "new" : ""; }
        if (i === 2) { rows.push(["10002", "Database Design", "1850"]); opts.row = k => k === 1 ? "new" : ""; }
        if (i === 3) { rows[0][2] = "1320"; opts.cell = (r, c) => r === 0 && c === 2 ? "chg" : ""; }
        if (i === 4) { cols = cols.concat("STOCK"); rows = rows.map(r => r.concat(null)); opts.cell = (r, c) => c === 3 ? "hit" : ""; }
        if (i === 5) opts.row = k => k === 1 ? "gone" : "";
        let view = table(cols, rows, opts);
        if (i === 6) { rows = rows.filter(r => r[0] !== "10002"); view = table(["TITLE", "PRICE"], rows.map(r => [r[1], r[2]]), { row: () => "keep" }); }
        S.push({ stage: kind === "DDL" ? "ddl" : kind === "DML" ? "dml" : "q", title: `${kind}: ${stmt.split(" ").slice(0, 2).join(" ")}`, text: why, view: sql(stmt) + view });
        if (i === 5) rows = rows.filter(r => r[0] !== "10002");
      });
      return S;
    }
  });
})();
