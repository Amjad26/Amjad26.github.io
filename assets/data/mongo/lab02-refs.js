// Lab 2 Part 3: referenced collections
db.RefDepartment.insertOne({ department_id: 1, department_name: "Information Technology" })
db.RefEmployee.insertOne({ employee_id: 101, employee_name: "Bilal Khan", department_id: 1 })
db.RefDoctor.insertOne({ doctor_id: 10, doctor_name: "Dr. Hamza", specialization: "Cardiologist" })
db.RefPatient.insertOne({ patient_id: 201, patient_name: "Sara Ahmed", doctor_id: 10 })
db.RefStudent.insertOne({ student_id: 301, student_name: "Ahmed Raza" })
db.RefCourse.insertOne({ course_id: 401, course_name: "MongoDB" })
db.RefEnrollment.insertOne({ enrollment_id: 1, student_id: 301, course_id: 401, grade: "A" })
