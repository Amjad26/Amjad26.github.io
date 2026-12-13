/* DBA Lab 05: running a script in SQL*Plus with ECHO and SPOOL */
(function () {
  const { term, box } = DB;
  const SCRIPT = ["set echo on", "spool myprog1.txt", "drop table stu;", "create table stu (ssn char(9), name char(10), major char(10));", "insert into stu values ('111', 'Areeba', 'IS');", "select * from stu;", "spool off"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "write", label: "Write the script" }, { id: "run", label: "START it" }, { id: "file", label: "The spool file" }],
    legend: [["k", "Running now"]],
    fields: [{ id: "run", label: "Run", value: "First run", type: "select", options: ["First run", "Second run"] }],
    build(v) {
      const S = [], first = v.run === "First run";
      const script = k => term(SCRIPT.map((l, i) => i === k ? [l, "hi"] : l), "myprog1.sql (Notepad)");
      S.push({ stage: "write", title: "A script is a text file of commands", text: "Save it as myprog1.sql. SET ECHO and SPOOL are SQL*Plus commands; the rest is SQL.", view: script(-1) });
      const screen = [["SQL> start myprog1.sql", "in"]], spool = [];
      const add = (lines, toSpool = true) => lines.forEach(l => { screen.push(l); if (toSpool) spool.push(l); });
      const outs = [
        [[], "ECHO on: from now on each command is shown before it runs."],
        [["SQL> spool myprog1.txt"], "From here on, everything on the screen is also written to myprog1.txt."],
        [first ? ["SQL> drop table stu;", "drop table stu", "           *", "ERROR at line 1:", "ORA-00942: table or view does not exist"] : ["SQL> drop table stu;", "", "Table dropped."],
          first ? "The table does not exist yet, so DROP fails. That is expected, and the script goes on." : "On the second run the old table exists, so DROP removes it and CREATE can make it again."],
        [["SQL> create table stu (ssn char(9), name char(10), major char(10));", "", "Table created."], "A fresh, empty STU table."],
        [["SQL> insert into stu values ('111', 'Areeba', 'IS');", "", "1 row created."], "One row in it."],
        [["SQL> select * from stu;", "", "SSN       NAME       MAJOR", "--------- ---------- ----------", "111       Areeba     IS"], "The query's output, on screen and in the file."],
        [["SQL> spool off"], "The file is closed. Open myprog1.txt in Notepad to hand it in."]];
      outs.forEach(([lines, why], i) => { add(lines, i >= 1); S.push({ stage: "run", title: SCRIPT[i], text: why, view: script(i) + term(screen.slice(-14), "SQL*Plus") }); });
      S.push({ stage: "file", title: "myprog1.txt holds the session", text: "Everything between SPOOL and SPOOL OFF, errors included.", view: term(spool, "myprog1.txt") + box("Run the script again and the DROP succeeds: starting with DROP TABLE lets a script be re-run as often as you like.", "ok") });
      return S;
    }
  });
})();
