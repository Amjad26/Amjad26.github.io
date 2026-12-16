// Lab 10 Task 2: validated product collection with one product
db.createCollection("ValidatedProduct", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["product_id", "product_name", "price", "quantity"],
      properties: {
        product_id: { bsonType: "int" },
        product_name: { bsonType: "string" },
        price: { bsonType: "number", minimum: 1 },
        quantity: { bsonType: "int", minimum: 0 },
        category: { enum: ["Electronics", "Clothing", "Grocery", "Books"] }
      }
    }
  }
})
db.ValidatedProduct.insertOne({ product_id: 101, product_name: "Laptop", price: 120000, quantity: 10, category: "Electronics" })
