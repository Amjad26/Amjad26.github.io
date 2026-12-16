// Lab 11 universityDB after Step 4
db.students.insertMany([
  { roll_no: 1, name: "Ali Raza", dept: "CS", cgpa: 3.4, phone: "03001112223", fee_due: 25000 },
  { roll_no: 2, name: "Hina Malik", dept: "SE", cgpa: 3.8, phone: "03214445556", fee_due: 0 }
])
db.results.insertOne({ roll_no: 1, course: "ADBMS", marks: 82 })
db.fees.insertOne({ roll_no: 1, amount: 25000, status: "Unpaid" })
