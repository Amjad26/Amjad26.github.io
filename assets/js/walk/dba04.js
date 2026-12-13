/* DBA Lab 04: what COMMIT saves and what ROLLBACK undoes */
(function () {
  const { table, sql, side } = SQ;
  const C = ["SSN", "NAME", "MAJOR"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "work", label: "Changes" }, { id: "end", label: "End the transaction" }],
    legend: [["p", "Changed since the last commit"], ["c", "Deleted, not yet saved"]],
    fields: [{ id: "end", label: "End with", value: "ROLLBACK", type: "select", options: ["ROLLBACK", "COMMIT"] }],
    build(v) {
      const S = [];
      let saved = [["111", "Areeba", "IS"], ["222", "Bilal", "Finance"]], cur = saved.map(r => r.slice());
      const view = (stmt, opts = {}) => sql(stmt) + side(table(C, saved, { title: "Saved in the database" }), table(C, cur, Object.assign({ title: "What you see now" }, opts)));
      S.push({ stage: "work", title: "After COMMIT: both views agree", text: "Everything up to the last COMMIT is permanent.", view: view("COMMIT;") });
      cur.push(["333", "Fatima", "IS"]);
      S.push({ stage: "work", title: "INSERT a third student", text: "You see the new row at once, but it is not saved yet.", view: view("INSERT INTO stu VALUES ('333', 'Fatima', 'IS');", { row: i => i === 2 ? "new" : "" }) });
      cur[1][2] = "Marketing";
      S.push({ stage: "work", title: "UPDATE Bilal's major", text: "Still only in your session.", view: view("UPDATE stu SET major = 'Marketing' WHERE ssn = '222';", { row: i => i === 2 ? "new" : "", cell: (i, j) => i === 1 && j === 2 ? "chg" : "" }) });
      S.push({ stage: "work", title: "DELETE Areeba by mistake", text: "Oops. Can it be undone?", view: view("DELETE FROM stu WHERE ssn = '111';", { row: i => i === 0 ? "gone" : i === 2 ? "new" : "" }) });
      cur = cur.filter(r => r[0] !== "111");
      if (v.end === "ROLLBACK") {
        cur = saved.map(r => r.slice());
        S.push({ stage: "end", title: "ROLLBACK: back to the last commit", text: "All three changes are undone: Areeba is back, Bilal's major is Finance again and Fatima is gone.", view: view("ROLLBACK;", { row: () => "keep" }) });
      } else {
        saved = cur.map(r => r.slice());
        S.push({ stage: "end", title: "COMMIT: the changes become permanent", text: "Now even the mistaken DELETE is saved, and ROLLBACK can no longer bring Areeba back.", view: view("COMMIT;", { row: () => "keep" }) });
      }
      S.push({ stage: "end", title: "DDL commits by itself", text: "CREATE, ALTER, DROP and TRUNCATE end the transaction with an automatic COMMIT, so changes made before them are saved too.", view: view("ALTER TABLE stu ADD (gpa NUMBER(2,1));") });
      return S;
    }
  });
})();
