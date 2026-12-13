/* DB Lab 01: what happens when you create a table and insert rows: IDENTITY and DEFAULT fill columns by themselves */
(function () {
  const { table, sql } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "path", label: "Query path" }, { id: "create", label: "Create" }, { id: "insert", label: "Insert" }, { id: "select", label: "Select" }],
    legend: [["p", "New row"], ["k", "Filled automatically"]],
    fields: [{ id: "names", label: "First names to insert", value: "Ayesha, Bilal, Hina", width: "14rem" }],
    build(v) {
      const names = v.names.split(",").map(s => s.trim()).filter(Boolean);
      if (!names.length || names.length > 5) throw new Error("Type 1 to 5 names separated by commas.");
      const S = [], cols = ["IndividualId", "FirstName", "UserName", "DateCreated"], rows = [];
      const path = k => FX.svg(520, 110, ["SSMS query window", "Database engine", "LabDB data file (.mdf)"].map((t, i) => `<g class="fx-box ${i === k ? "on k" : ""}"><rect x="${10 + i * 175}" y="30" width="150" height="46" rx="9"/><text x="${85 + i * 175}" y="53" class="fx-bt">${t}</text></g>` + (i < 2 ? `<path d="M${160 + i * 175} 53H${185 + i * 175}" class="wire"/>` : "")).join("") + (k > 0 ? FX.tok(`M85 53H${85 + k * 175}`, { delay: .1, dur: .8, r: 7, cls: "k", label: "T-SQL" }) : ""), 520);
      S.push({ stage: "path", title: "You type a query in SSMS", text: "Management Studio is only the client: it sends your T-SQL to the database engine and shows the results.", view: path(0) });
      S.push({ stage: "path", title: "The engine runs it", text: "The SQL Server engine checks the syntax and permissions, plans the query and runs it.", view: path(1) });
      S.push({ stage: "path", title: "Data lives in the database files", text: "Tables and rows are stored in the database's data file; every change is first written to the transaction log.", view: path(2) });
      S.push({ stage: "create", title: "CREATE TABLE Individual", text: "IndividualId is INT IDENTITY(1,1): SQL Server numbers rows 1, 2, 3 … DateCreated has DEFAULT GETDATE(). The table starts empty.", view: sql("CREATE TABLE Individual (IndividualId INT IDENTITY(1,1) PRIMARY KEY, FirstName VARCHAR(50), UserName VARCHAR(50), DateCreated DATETIME DEFAULT GETDATE());") + table(cols, []) });
      names.forEach((n, i) => {
        rows.push([i + 1, n, n.toLowerCase(), `2026-12-13 10:0${i}:00`]);
        S.push({ stage: "insert", title: `INSERT ${n}`, text: "Only FirstName and UserName are given. IdentityId gets the next number and DateCreated the current time, without being mentioned.", view: sql(`INSERT INTO Individual (FirstName, UserName) VALUES ('${n}', '${n.toLowerCase()}');`) + table(cols, rows, { row: k => k === i ? "new" : "", cell: (k, j) => k === i && (j === 0 || j === 3) ? "chg" : "" }) });
      });
      S.push({ stage: "select", title: "SELECT * FROM Individual", text: "The rows come back with their automatic values. This is what the Query Designer and “Edit Top 200 Rows” do for you behind the scenes.", view: sql("SELECT * FROM Individual;") + table(cols, rows) });
      return S;
    }
  });
})();
