/* DB Lab 03: every INSERT is checked against the table's constraints */
(function () {
  const { table, sql } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "def", label: "The rules" }, { id: "ins", label: "Inserts" }],
    legend: [["p", "Accepted row"], ["c", "Rejected"], ["k", "Filled by DEFAULT"]],
    build() {
      const S = [], cols = ["PersonID", "LastName", "Age", "City"], rows = [[1, "Khan", 30, "Lahore"], [2, "Ahmed", 25, "Karachi"]];
      const rules = ["PersonID: PRIMARY KEY (unique, not null)", "LastName: NOT NULL", "Age: CHECK (Age >= 18)", "City: DEFAULT 'Lahore'", "PersonID in Orders: FOREIGN KEY"];
      S.push({ stage: "def", title: "Persons and its constraints", text: "The database checks these rules on every INSERT and UPDATE, so bad data never gets in, whatever program sends it.", view: sql("CREATE TABLE Persons (PersonID INT PRIMARY KEY, LastName VARCHAR(255) NOT NULL, Age INT CHECK (Age >= 18), City VARCHAR(255) DEFAULT 'Lahore');") + `<ul class="chk">${rules.map(r => `<li class="na">• ${r}</li>`).join("")}</ul>` + table(cols, rows) });
      const tries = [
        { row: [3, "Raza", 41, null], q: "INSERT INTO Persons (PersonID, LastName, Age) VALUES (3, 'Raza', 41);", res: [1, 1, 1, "default"], ok: true, why: "All rules pass. No city was given, so DEFAULT fills in 'Lahore'." },
        { row: [2, "Ali", 22, "Multan"], q: "INSERT INTO Persons VALUES (2, 'Ali', 22, 'Multan');", res: [0], ok: false, why: "PersonID 2 already exists: the PRIMARY KEY must be unique." },
        { row: [4, null, 20, "Quetta"], q: "INSERT INTO Persons (PersonID, Age, City) VALUES (4, 20, 'Quetta');", res: [1, 0], ok: false, why: "LastName is NOT NULL, and none was given." },
        { row: [5, "Iqbal", 15, "Lahore"], q: "INSERT INTO Persons VALUES (5, 'Iqbal', 15, 'Lahore');", res: [1, 1, 0], ok: false, why: "15 fails CHECK (Age >= 18)." },
        { row: [6, "Sana", 19, "Sialkot"], q: "INSERT INTO Persons VALUES (6, 'Sana', 19, 'Sialkot');", res: [1, 1, 1, 1], ok: true, why: "Everything passes." }];
      tries.forEach(t => {
        const shown = t.row.map((x, j) => j === 3 && x === null ? "Lahore" : x);
        const list = `<ul class="chk">${rules.slice(0, 4).map((r, k) => { const s = t.res[k]; return `<li class="${s === 0 ? "bad" : s === undefined ? "na" : "ok"}">${s === 0 ? "✕" : s === undefined ? "–" : "✓"} ${r}${s === "default" ? " → 'Lahore'" : ""}</li>`; }).join("")}</ul>`;
        if (t.ok) rows.push(shown);
        S.push({ stage: "ins", title: t.ok ? "Accepted" : "Rejected", text: t.why, view: sql(t.q) + list + table(cols, t.ok ? rows : rows.concat([shown]), { row: i => i === rows.length - (t.ok ? 1 : 0) ? (t.ok ? "new" : "gone") : "", cell: (i, j) => t.ok && i === rows.length - 1 && j === 3 && t.res[3] === "default" ? "chg" : "" }) });
      });
      return S;
    }
  });
})();
