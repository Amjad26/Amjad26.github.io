// Lab 2 hospitalDB with the graded-task additions (wards, lab tests, visits, more appointments)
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
db.Appointment.insertMany([
  { appointment_id: 302, patient_id: 203, doctor_id: 101, appointment_date: ISODate("2026-09-11T09:30:00Z"), status: "Scheduled" },
  { appointment_id: 303, patient_id: 204, doctor_id: 102, appointment_date: ISODate("2026-09-12T11:00:00Z"), status: "Completed" }
])
db.Ward.insertMany([
  { ward_id: 1, ward_name: "Cardiac Ward", floor: 2, beds: 20 },
  { ward_id: 2, ward_name: "Neuro Ward", floor: 3, beds: 12 }
])
db.Patient.updateMany({ patient_id: { $in: [201, 203] } }, { $set: { ward_id: 1 } })
db.Patient.updateOne({ patient_id: 204 }, { $set: { ward_id: 2 } })
db.Patient.updateOne({ patient_id: 201 }, { $set: { lab_tests: [
  { test_name: "CBC", result: "Normal", date: ISODate("2026-09-10") },
  { test_name: "Lipid Profile", result: "High LDL", date: ISODate("2026-09-10") } ] } })
db.Patient.updateOne({ patient_id: 204 }, { $set: { lab_tests: [
  { test_name: "MRI Brain", result: "Normal", date: ISODate("2026-09-12") },
  { test_name: "CBC", result: "Low Hb", date: ISODate("2026-09-12") } ] } })
db.Patient.updateOne({ patient_id: 202 }, { $set: { visits: [
  { date: ISODate("2026-08-01"), diagnosis: "Fever", doctor_id: 101 },
  { date: ISODate("2026-09-05"), diagnosis: "Follow-up", doctor_id: 101 } ] } })
