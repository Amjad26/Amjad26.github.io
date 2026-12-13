/* DBA Lab 08: from one table to 3NF by removing partial and transitive dependencies */
(function () {
  const { table } = SQ, { rel, box } = DB;
  const C = ["PNUM", "PNAME", "ENUM", "ENAME", "JOBCLASS", "CHG_HR", "HOURS"];
  const R = [["15", "Evergreen", "103", "Ali Raza", "Elect. Eng.", "84.50", "23.8"], ["15", "Evergreen", "101", "Sara Malik", "DB Designer", "105.00", "19.4"],
             ["18", "Amber Wave", "103", "Ali Raza", "Elect. Eng.", "84.50", "32.4"], ["22", "Rolling Tide", "105", "Omer Khan", "Programmer", "35.75", "64.7"],
             ["22", "Rolling Tide", "101", "Sara Malik", "DB Designer", "105.00", "48.4"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "1nf", label: "1NF" }, { id: "dep", label: "Dependencies" }, { id: "2nf", label: "2NF" }, { id: "3nf", label: "3NF" }],
    legend: [["k", "Dependency in focus"], ["p", "New table"]],
    fields: [],
    build() {
      const S = [];
      S.push({ stage: "1nf", title: "1NF: one value per cell, and a key", text: "Each row is one employee on one project. The key is PNUM + ENUM.", view: rel("ASSIGN", ["_PNUM", "PNAME", "_ENUM", "ENAME", "JOBCLASS", "CHG_HR", "HOURS"]) + table(C, R) });
      S.push({ stage: "dep", title: "PNUM → PNAME: a partial dependency", text: "PNAME depends on only part of the key, so it repeats for every employee on the project.", view: box('<span class="dep">PNUM → PNAME</span>') + table(C, R, { cell: (i, j) => j <= 1 ? "hit" : "" }) });
      S.push({ stage: "dep", title: "ENUM → ENAME, JOBCLASS: another partial dependency", text: "An employee's name and job class repeat for every project they work on.", view: box('<span class="dep">ENUM → ENAME, JOBCLASS</span>') + table(C, R, { cell: (i, j) => j >= 2 && j <= 4 ? "hit" : "" }) });
      S.push({ stage: "dep", title: "JOBCLASS → CHG_HR: a transitive dependency", text: "The charge per hour depends on the job class, a non-key column, not on the key.", view: box('<span class="dep">JOBCLASS → CHG_HR</span>') + table(C, R, { cell: (i, j) => j === 4 || j === 5 ? "hit" : "" }) });
      S.push({ stage: "2nf", title: "2NF: move the partial dependencies out", text: "Each part of the key gets its own table with the columns that depend on it. HOURS depends on the whole key and stays.",
        view: rel("PROJECT", ["_PNUM", "PNAME"], "new") + rel("EMPLOYEE", ["_ENUM", "ENAME", "JOBCLASS", "CHG_HR"], "new") + rel("ASSIGNMENT", ["_PNUM", "_ENUM", "HOURS"], "new") +
          table(["ENUM", "ENAME", "JOBCLASS", "CHG_HR"], [["101", "Sara Malik", "DB Designer", "105.00"], ["103", "Ali Raza", "Elect. Eng.", "84.50"], ["105", "Omer Khan", "Programmer", "35.75"]], { title: "EMPLOYEE", cell: (i, j) => j >= 2 ? "hit" : "" }) });
      S.push({ stage: "3nf", title: "3NF: move the transitive dependency out", text: "JOB holds each charge rate once. Change a rate with one UPDATE.",
        view: rel("PROJECT", ["_PNUM", "PNAME"]) + rel("EMPLOYEE", ["_ENUM", "ENAME", "JOBCLASS"]) + rel("JOB", ["_JOBCLASS", "CHG_HR"], "new") + rel("ASSIGNMENT", ["_PNUM", "_ENUM", "HOURS"]) +
          table(["JOBCLASS", "CHG_HR"], [["DB Designer", "105.00"], ["Elect. Eng.", "84.50"], ["Programmer", "35.75"]], { title: "JOB", row: () => "new" }) });
      S.push({ stage: "3nf", title: "Nothing was lost", text: "Joining ASSIGNMENT, PROJECT, EMPLOYEE and JOB on their keys gives back exactly the five original rows. BCNF goes one step further: every determinant must be a candidate key.", view: table(C, R, { row: () => "keep" }) });
      return S;
    }
  });
})();
