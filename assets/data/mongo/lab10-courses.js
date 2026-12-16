// Lab 10 Task 5: coursePlatformDB with validated courses and enrollments
db.createCollection("courses", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["course_id", "title", "instructor_id", "price", "level", "lessons"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      course_id: { bsonType: "string", pattern: "^C[0-9]{3}$" },
      title: { bsonType: "string", minLength: 5 },
      instructor_id: { bsonType: "int" },
      price: { bsonType: "number", minimum: 0 },
      level: { enum: ["Beginner", "Intermediate", "Advanced"] },
      lessons: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: ["no", "title", "duration_min"],
          properties: {
            no: { bsonType: "int", minimum: 1 },
            title: { bsonType: "string" },
            duration_min: { bsonType: "int", minimum: 1, maximum: 180 }
          }
        }
      }
    }
  } }
})
db.createCollection("enrollments", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["learner_id", "course_id", "enrolled_on", "status"],
    properties: {
      learner_id: { bsonType: "int" },
      course_id: { bsonType: "string" },
      enrolled_on: { bsonType: "date" },
      progress: { bsonType: "number", minimum: 0, maximum: 100 },
      status: { enum: ["Active", "Completed", "Dropped"] }
    }
  } }
})
db.enrollments.createIndex({ learner_id: 1, course_id: 1 }, { unique: true })
