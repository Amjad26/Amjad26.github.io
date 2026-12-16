// Lab 16 sample data (universityDB): procedure steps 6 to 9 of the manual
db.students.insertOne({
  roll_no: 101, name: "Ali Raza", age: 20, city: "Lahore",
  dept: "CS", cgpa: 3.45, courses: ["Database Systems", "OOP"]
})
db.students.insertMany([
  { roll_no: 102, name: "Sara Khan", age: 21, city: "Karachi", dept: "SE", cgpa: 3.80, courses: ["Database Systems", "Software Engineering", "HCI"] },
  { roll_no: 103, name: "Ahmed Hassan", age: 22, city: "Lahore", dept: "CS", cgpa: 2.90, courses: ["OOP", "Data Structures"] },
  { roll_no: 104, name: "Hina Malik", age: 20, city: "Islamabad", dept: "IT", cgpa: 3.65, courses: ["Database Systems", "Web Engineering"] },
  { roll_no: 105, name: "Usman Tariq", age: 23, city: "Multan", dept: "CS", cgpa: 3.10, courses: ["Data Structures", "Operating Systems"] },
  { roll_no: 106, name: "Nimra Aslam", age: 21, city: "Lahore", dept: "SE", cgpa: 3.95, courses: ["Database Systems", "HCI"] },
  { roll_no: 107, name: "Bilal Ahmad", age: 22, city: "Faisalabad", dept: "IT", cgpa: 2.75, courses: ["Web Engineering"] },
  { roll_no: 108, name: "Ayesha Noor", age: 20, city: "Lahore", dept: "CS", cgpa: 3.55, courses: ["Database Systems", "Data Structures", "OOP"] }
])
db.students.insertOne({
  roll_no: 109, name: "Zain Abbas", age: 21, dept: "CS", cgpa: 3.30,
  email: "zain@example.com",
  address: { city: "Sialkot", postal_code: "51310" },
  courses: ["OOP", "Operating Systems"]
})
db.courses.insertMany([
  { code: "CS-301", title: "Database Systems", credit_hours: 4 },
  { code: "CS-201", title: "OOP", credit_hours: 3 },
  { code: "CS-220", title: "Data Structures", credit_hours: 4 },
  { code: "CS-310", title: "Operating Systems", credit_hours: 3 },
  { code: "SE-305", title: "Software Engineering", credit_hours: 3 },
  { code: "CS-330", title: "HCI", credit_hours: 3 },
  { code: "IT-320", title: "Web Engineering", credit_hours: 3 }
])
