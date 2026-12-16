// Lab 1 sample data (universityDB): the same students stored two ways
db.student.insertMany([
  { student_id: 101, name: "Ali Raza", cgpa: 3.45,
    department: { dept_id: 1, dept_name: "Computer Science" } },
  { student_id: 102, name: "Hina Malik", cgpa: 3.80,
    department: { dept_id: 2, dept_name: "Software Engineering" } },
  { student_id: 103, name: "Usman Ali", cgpa: 2.90,
    department: { dept_id: 1, dept_name: "Computer Science" } }
])
db.department.insertMany([
  { dept_id: 1, dept_name: "Computer Science" },
  { dept_id: 2, dept_name: "Software Engineering" }
])
db.student_ref.insertMany([
  { student_id: 101, name: "Ali Raza", cgpa: 3.45, dept_id: 1 },
  { student_id: 102, name: "Hina Malik", cgpa: 3.80, dept_id: 2 },
  { student_id: 103, name: "Usman Ali", cgpa: 2.90, dept_id: 1 }
])
