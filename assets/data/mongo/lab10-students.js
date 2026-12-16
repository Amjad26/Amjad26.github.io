// Lab 10 Task 3: validated students collection with three students
db.createCollection("students", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["student_id", "name", "age", "gender", "course", "marks"],
      properties: {
        student_id: { bsonType: "int" },
        name: { bsonType: "string", minLength: 3 },
        age: { bsonType: "int", minimum: 15, maximum: 60 },
        gender: { enum: ["Male", "Female"] },
        course: { bsonType: "string" },
        marks: {
          bsonType: "object",
          required: ["math", "programming", "databases"],
          properties: {
            math: { bsonType: "number", minimum: 0, maximum: 100 },
            programming: { bsonType: "number", minimum: 0, maximum: 100 },
            databases: { bsonType: "number", minimum: 0, maximum: 100 }
          }
        },
        address: {
          bsonType: "object",
          properties: { city: { bsonType: "string" }, state: { bsonType: "string" } }
        },
        hobbies: { bsonType: "array", items: { bsonType: "string" }, uniqueItems: true }
      }
    }
  }
})
db.students.insertMany([
  { student_id: 101, name: "Ali Raza", age: 21, gender: "Male", course: "Computer Science",
    marks: { math: 85, programming: 92, databases: 88 },
    address: { city: "Lahore", state: "Punjab" }, hobbies: ["coding", "football"] },
  { student_id: 102, name: "Hina Malik", age: 19, gender: "Female", course: "Data Science",
    marks: { math: 72, programming: 78, databases: 65 },
    address: { city: "Jhelum", state: "Punjab" }, hobbies: ["reading"] },
  { student_id: 103, name: "Usman Ali", age: 24, gender: "Male", course: "Software Engineering",
    marks: { math: 90, programming: 70, databases: 95 },
    address: { city: "Islamabad", state: "ICT" }, hobbies: ["cricket", "gaming"] }
])
