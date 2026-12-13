/* DBA Lab 01: a flat file, its redundancy and anomalies, and the three-table design that fixes them */
(function () {
  const { table, sql } = SQ, { rel } = DB;
  const COLS = ["SSN", "SNAME", "ADDRESS", "CNUM", "CTITLE", "GRADE"];
  const R = [["111", "Areeba", "12 Canal Rd", "380", "Database Mgmt Systems", "A"], ["222", "Bilal", "45 Mall Rd", "380", "Database Mgmt Systems", "B"],
             ["333", "Fatima", "7 Garden Town", "385", "System Analysis", "A"], ["444", "Danish", "9 Model Town", "385", "System Analysis", "A"],
             ["222", "Bilal", "45 Mall Rd", "385", "System Analysis", "C"], ["444", "Danish", "9 Model Town", "300", "Intro to MIS", "A"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "file", label: "The flat file" }, { id: "anomaly", label: "The anomaly" }, { id: "fix", label: "Three tables" }],
    legend: [["k", "Repeated (redundant)"], ["c", "Changed or lost"], ["p", "Stored once"]],
    fields: [{ id: "a", label: "Anomaly", value: "Modification", type: "select", options: ["Modification", "Deletion", "Insertion"] }],
    build(v) {
      const S = [], rows = R.map(r => r.slice());
      S.push({ stage: "file", title: "One file holds everything", text: "Each record has a student, a course and a grade: 6 records of 6 fields.", view: table(COLS, rows) });
      S.push({ stage: "file", title: "Redundancy: the same facts many times", text: "Bilal's and Danish's names and addresses are stored twice; course 380's title twice and 385's three times.",
        view: table(COLS, rows, { cell: (i, j) => ((j <= 2 && (rows[i][0] === "222" || rows[i][0] === "444")) || (j === 4 && rows[i][3] !== "300")) ? "hit" : "" }) });
      if (v.a === "Modification") {
        rows[1][2] = "18 Jail Rd";
        S.push({ stage: "anomaly", title: "Bilal moves, but only one record is changed", text: "UPDATE … WHERE the first Bilal record. Now the file says Bilal lives at two addresses: an inconsistency.",
          view: sql("UPDATE enrollments SET address = '18 Jail Rd' WHERE ssn = '222' AND cnum = '380';") + table(COLS, rows, { cell: (i, j) => j === 2 && rows[i][0] === "222" ? "chg" : "" }) });
      } else if (v.a === "Deletion") {
        S.push({ stage: "anomaly", title: "Danish drops course 300", text: "This is the only record of course 300. Deleting the enrollment also deletes the fact that course 300, Intro to MIS, exists.",
          view: sql("DELETE FROM enrollments WHERE ssn = '444' AND cnum = '300';") + table(COLS, rows, { row: i => i === 5 ? "gone" : "" }) });
      } else {
        rows.push([null, null, null, "480", "Advanced Database", null]);
        S.push({ stage: "anomaly", title: "A new course with no students yet", text: "Course 480 cannot be added without inventing a student: the record needs SSN, name and address too. A new student cannot be added before taking a course either.",
          view: table(COLS, rows, { row: i => i === 6 ? "gone" : "" }) });
      }
      S.push({ stage: "fix", title: "Split the file into three tables", text: "Each fact now lives in exactly one row: a student's address in STUDENTS, a course's title in COURSES, and only the grade in ENROLLMENTS.",
        view: rel("STUDENTS", ["_SSN", "SNAME", "ADDRESS"], "new") + rel("COURSES", ["_CNUM", "CTITLE"], "new") + rel("ENROLLMENTS", ["_SSN", "_CNUM", "GRADE"], "new") +
          table(["SSN", "SNAME", "ADDRESS"], [["111", "Areeba", "12 Canal Rd"], ["222", "Bilal", "18 Jail Rd"], ["333", "Fatima", "7 Garden Town"], ["444", "Danish", "9 Model Town"]], { title: "STUDENTS", row: () => "keep" }) });
      S.push({ stage: "fix", title: "The anomalies are gone", text: "A move is one UPDATE of one row; dropping a course keeps it in COURSES; a new course is just a new row in COURSES. Foreign keys SSN and CNUM tie ENROLLMENTS to the other two.",
        view: table(["CNUM", "CTITLE"], [["300", "Intro to MIS"], ["380", "Database Mgmt Systems"], ["385", "System Analysis"], ["480", "Advanced Database"]], { title: "COURSES", row: i => i === 3 ? "new" : "keep" }) });
      return S;
    }
  });
})();
