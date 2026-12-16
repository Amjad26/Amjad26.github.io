// Lab 2 hospitalDB after Part 1, Task 1 of the manual
db.Doctor.insertMany([
  { doctor_id: 101, doctor_name: "Dr. Hamza", specialization: "Cardiologist", department: "Cardiology" },
  { doctor_id: 102, doctor_name: "Dr. Ayesha", specialization: "Neurologist", department: "Neurology" }
])
db.Patient.insertMany([
  { patient_id: 201, patient_name: "Ali Raza", age: 25, gender: "Male", doctor_id: 101 },
  { patient_id: 202, patient_name: "Sara Khan", age: 30, blood_group: "B+", emergency_contact: "03001234567" },
  { patient_id: 203, patient_name: "Usman Ali", age: 40, gender: "Male", doctor_id: 101 },
  { patient_id: 204, patient_name: "Hina Malik", age: 28, gender: "Female", doctor_id: 102 }
])
db.Appointment.insertOne({ appointment_id: 301, patient_id: 201, doctor_id: 101,
  appointment_date: ISODate("2026-09-10T10:00:00Z"), status: "Scheduled" })
db.Prescription.insertOne({ prescription_id: 401, patient_id: 201, doctor_id: 101,
  medicine: "Paracetamol", dosage: "2 Times Daily" })
