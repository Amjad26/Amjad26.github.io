// Lab 7 queryDB.employees with the dept index from Step 6
db.employees.insertMany([
  { emp_id: 1, name: "Ali", dept: "IT", salary: 85000, age: 29, city: "Lahore", skills: ["Java", "MongoDB"] },
  { emp_id: 2, name: "Sara", dept: "HR", salary: 60000, age: 34, city: "Islamabad", skills: ["Recruitment"] },
  { emp_id: 3, name: "Usman", dept: "IT", salary: 95000, age: 41, city: "Lahore", skills: ["Python", "MongoDB"] },
  { emp_id: 4, name: "Hina", dept: "Finance", salary: 72000, age: 27, city: "Karachi", skills: ["Excel"] },
  { emp_id: 5, name: "Bilal", dept: "IT", salary: 55000, age: 23, city: "Jhelum", skills: ["JavaScript"] },
  { emp_id: 6, name: "Ayesha", dept: "Finance", salary: 99000, age: 45, city: "Lahore", skills: ["Audit"], manager: true },
  { emp_id: 7, name: "Hamza", dept: "HR", salary: 48000, age: 25, city: "Faisalabad", skills: [] }
])
db.employees.createIndex({ dept: 1 })
