// Lab 8 graded tasks: 2,000 students (20,000 scaled down 10 times for the browser shell)
const depts = ["CS", "SE", "IT", "AI"];
const students = [];
for (let i = 1; i <= 2000; i++) {
  students.push({
    roll_no: i,
    dept: depts[i % 4],
    semester: Math.floor(i / 4) % 8 + 1,
    cgpa: Math.round((2 + ((i * 37) % 200) / 100) * 100) / 100
  });
}
const res = db.students.insertMany(students)
function check(query) {
  const s = db.students.find(query).explain("executionStats").executionStats;
  print("Returned:", s.nReturned, " Docs read:", s.totalDocsExamined, " Time(ms):", s.executionTimeMillis);
}
const q = { dept: "CS", semester: 5 }
