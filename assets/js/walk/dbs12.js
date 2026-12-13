/* DB Lab 12: triggers fire by themselves: an audit row after each change, and a refusal instead of a delete */
(function () {
  const { table, sql, side } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ins", label: "AFTER INSERT" }, { id: "upd", label: "AFTER UPDATE" }, { id: "del", label: "INSTEAD OF DELETE" }],
    legend: [["p", "New / changed row"], ["c", "Refused"], ["k", "inserted / deleted table"]],
    fields: [{ id: "lim", label: "Refuse deletes when salary >", value: "1200", type: "number", width: "6rem" }],
    build(v) {
      const lim = parseFloat(v.lim);
      if (!Number.isFinite(lim)) throw new Error("Type a number.");
      const EC = ["Emp_ID", "Emp_name", "Emp_Sal"], AC = ["Emp_ID", "Emp_name", "Emp_Sal", "Audit_Action"];
      const E = [[1, "Anees", 1000], [2, "Rick", 1200], [3, "John", 1100], [4, "Stephen", 1300]], A = [], S = [];
      const both = (eh = {}, ah = -1, extra = "") => side(table(EC, E, { row: i => eh[i] || "", title: "Employee_Test" }), table(AC, A, { row: i => i === ah ? "new" : "", title: "Employee_Test_Audit" })) + extra;
      E.push([5, "Chris", 1500]);
      S.push({ stage: "ins", title: "INSERT INTO Employee_Test VALUES ('Chris', 1500)", text: "The new row is added. SQL Server puts a copy of it in the logical table <b>inserted</b>…", view: sql("INSERT INTO Employee_Test VALUES ('Chris', 1500);") + both({ 4: "new" }, -1, table(EC, [[5, "Chris", 1500]], { title: "inserted", row: () => "cur" })) });
      A.push([5, "Chris", 1500, "Inserted Record -- After Insert Trigger."]);
      S.push({ stage: "ins", title: "…and trgAfterInsert fires", text: "Nobody called it: the INSERT triggered it. It reads inserted and writes an audit row, then prints “AFTER INSERT trigger fired.”", view: sql("CREATE TRIGGER trgAfterInsert ON Employee_Test FOR INSERT AS … INSERT INTO Employee_Test_Audit …", "FOR INSERT") + both({ 4: "new" }, 0) });
      E[4] = [5, "Chris", 1550];
      A.push([5, "Chris", 1550, "Updated Record -- After Update Trigger."]);
      S.push({ stage: "upd", title: "UPDATE … SET Emp_Sal = 1550 WHERE Emp_ID = 5", text: "For an UPDATE, <b>deleted</b> holds the old row and <b>inserted</b> the new one. trgAfterUpdate records the change; UPDATE(Emp_Sal) tells it which column changed.", view: sql("UPDATE Employee_Test SET Emp_Sal = 1550 WHERE Emp_ID = 5;") + both({ 4: "new" }, 1) });
      const tryDel = (id) => {
        const i = E.findIndex(r => r[0] === id), r = E[i];
        if (r[2] > lim) S.push({ stage: "del", title: `DELETE Emp_ID ${id}: refused`, text: `${r[1]} earns ${r[2]} &gt; ${lim}. The INSTEAD OF trigger runs <b>instead of</b> the delete: it raises an error and rolls back, so the row stays.`, view: sql(`DELETE FROM Employee_Test WHERE Emp_ID = ${id};`) + both({ [i]: "gone" }) + `<pre class="sol-out err">Cannot delete where salary > ${lim}</pre>` });
        else { A.push([r[0], r[1], r[2], "Deleted -- Instead Of Delete Trigger."]); E.splice(i, 1); S.push({ stage: "del", title: `DELETE Emp_ID ${id}: allowed`, text: `${r[1]} earns ${r[2]}, so the trigger itself deletes the row and records it.`, view: sql(`DELETE FROM Employee_Test WHERE Emp_ID = ${id};`) + both({}, A.length - 1) }); }
      };
      tryDel(4); tryDel(1);
      return S;
    }
  });
})();
