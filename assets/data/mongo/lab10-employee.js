// Lab 10 Task 1: validated employee collection
db.createCollection("ValidatedEmployee", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["employee_id", "employee_name", "email", "salary"],
      properties: {
        employee_id: { bsonType: "int", description: "employee_id must be an integer" },
        employee_name: { bsonType: "string", minLength: 3, description: "name must be a string of at least 3 characters" },
        email: { bsonType: "string", pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
                 description: "must be a valid email address" },
        salary: { bsonType: "number", minimum: 25000, description: "salary must be at least 25000" },
        employee_age: { bsonType: "int", minimum: 18, maximum: 60, description: "age must be between 18 and 60" }
      }
    }
  }
})
