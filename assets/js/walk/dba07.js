/* DBA Lab 07: the database checks each new row against the primary and foreign keys */
(function () {
  const { table, sql, side } = SQ, { box } = DB;
  const SC = [["11110", "IS", "380", "111-11"], ["11115", "IS", "380", "111-11"], ["11120", "IS", "380", "222-22"], ["11125", "IS", "485", "222-22"]];
  const CO = [["IS", "380", "Database"], ["IS", "385", "System Analysis"], ["IS", "480", "Advanced Database"], ["IS", "485", "IS Project"]];
  const IN = [["111-11", "Rehman"], ["222-22", "Aslam"]];
  const ROWS = { "11135, IS 480, 111-11 (valid)": ["11135", "IS", "480", "111-11"], "11110, IS 480, 222-22 (key used)": ["11110", "IS", "480", "222-22"],
                 "NULL, IS 380, 111-11 (no key)": [null, "IS", "380", "111-11"], "11140, IS 999, 111-11 (no course)": ["11140", "IS", "999", "111-11"],
                 "11145, IS 480, 333-33 (no instructor)": ["11145", "IS", "480", "333-33"] };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "pk", label: "Entity integrity" }, { id: "fk", label: "Referential integrity" }, { id: "out", label: "Result" }],
    legend: [["p", "Check passed"], ["c", "Check failed"], ["k", "Row looked up"]],
    fields: [{ id: "r", label: "Row to insert", value: Object.keys(ROWS)[0], type: "select", options: Object.keys(ROWS) }],
    build(v) {
      const S = [], r = ROWS[v.r], q = `INSERT INTO schclasses VALUES (${r[0] === null ? "NULL" : r[0]}, '${r[1]}', '${r[2]}', '${r[3]}');`;
      const C = ["CALLNUM", "DEPT", "CODE", "I_SSN"];
      let err = "";
      const nul = r[0] === null, dup = SC.some(x => x[0] === r[0]);
      S.push({ stage: "pk", title: "Is the primary key present?", text: nul ? "CALLNUM is NULL. A primary key may never be NULL." : "CALLNUM has a value.", view: sql(q) + box(nul ? "ORA-01400: cannot insert NULL into CALLNUM" : "PRIMARY KEY (callnum): NOT NULL ✓", nul ? "bad" : "ok") });
      if (nul) err = "ORA-01400";
      if (!err) {
        S.push({ stage: "pk", title: "Is the primary key unique?", text: dup ? `${r[0]} is already used by another class.` : `No other class has call number ${r[0]}.`, view: sql(q) + table(C, SC, { row: i => SC[i][0] === r[0] ? "drop" : "" }) + box(dup ? "ORA-00001: unique constraint violated" : "Unique ✓", dup ? "bad" : "ok") });
        if (dup) err = "ORA-00001";
      }
      if (!err) {
        const c = CO.some(x => x[0] === r[1] && x[1] === r[2]);
        S.push({ stage: "fk", title: `Does course ${r[1]} ${r[2]} exist?`, text: "FOREIGN KEY (dept, code) REFERENCES courses: the pair must be a row of COURSES.", view: sql(q) + table(["DEPT", "CODE", "TITLE"], CO, { title: "COURSES", row: i => CO[i][0] === r[1] && CO[i][1] === r[2] ? "keep" : "" }) + box(c ? "Parent row found ✓" : "ORA-02291: integrity constraint violated - parent key not found", c ? "ok" : "bad") });
        if (!c) err = "ORA-02291";
      }
      if (!err) {
        const i2 = IN.some(x => x[0] === r[3]);
        S.push({ stage: "fk", title: `Does instructor ${r[3]} exist?`, text: "FOREIGN KEY (i_ssn) REFERENCES instructors.", view: sql(q) + table(["SSN", "NAME"], IN, { title: "INSTRUCTORS", row: i => IN[i][0] === r[3] ? "keep" : "" }) + box(i2 ? "Parent row found ✓" : "ORA-02291: integrity constraint violated - parent key not found", i2 ? "ok" : "bad") });
        if (!i2) err = "ORA-02291";
      }
      S.push({ stage: "out", title: err ? `Refused: ${err}` : "1 row created.", text: err ? "The whole statement is rejected; the table is unchanged." : "Every rule holds, so the row is stored.",
        view: sql(q) + table(C, err ? SC : SC.concat([r]), { row: i => i === 4 ? "new" : "" }) });
      return S;
    }
  });
})();
