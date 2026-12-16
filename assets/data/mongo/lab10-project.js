// Lab 10 graded tasks: validated collections for the sample store project (projectDB)
// customers: string, date, bool, embedded object, pattern
db.createCollection("customers", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["_id", "name", "email", "joined", "active"],
  properties: {
    _id: { bsonType: "int" },
    name: { bsonType: "string", minLength: 3 },
    email: { bsonType: "string", pattern: "^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$" },
    joined: { bsonType: "date" },
    active: { bsonType: "bool" },
    address: { bsonType: "object", required: ["city"],
               properties: { city: { bsonType: "string" }, postcode: { bsonType: "string", pattern: "^[0-9]{5}$" } } }
  } } } })
// products: int, double, enum, array of strings
db.createCollection("products", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["_id", "name", "category", "price", "stock"],
  properties: {
    _id: { bsonType: "int" },
    name: { bsonType: "string" },
    category: { enum: ["Electronics", "Furniture", "Stationery"] },
    price: { bsonType: "number", minimum: 1 },
    stock: { bsonType: "int", minimum: 0 },
    tags: { bsonType: "array", items: { bsonType: "string" } }
  } } } })
// orders: array of embedded objects, enum, date
db.createCollection("orders", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["_id", "customer_id", "date", "status", "items"],
  properties: {
    _id: { bsonType: "int" },
    customer_id: { bsonType: "int" },
    date: { bsonType: "date" },
    status: { enum: ["Pending", "Shipped", "Delivered", "Cancelled"] },
    items: { bsonType: "array", minItems: 1, items: {
      bsonType: "object", required: ["product_id", "qty", "price"],
      properties: { product_id: { bsonType: "int" }, qty: { bsonType: "int", minimum: 1 }, price: { bsonType: "number", minimum: 0 } } } }
  } } } })
// reviews: int range, string length
db.createCollection("reviews", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["product_id", "customer_id", "rating"],
  properties: {
    product_id: { bsonType: "int" },
    customer_id: { bsonType: "int" },
    rating: { bsonType: "int", minimum: 1, maximum: 5 },
    comment: { bsonType: "string", maxLength: 200 }
  } } } })
// payments: double, bool, date, enum
db.createCollection("payments", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["order_id", "amount", "method", "paid"],
  properties: {
    order_id: { bsonType: "int" },
    amount: { bsonType: "number", minimum: 0.01 },   // "number": whole or decimal amounts
    method: { enum: ["Cash", "Card", "Bank transfer"] },
    paid: { bsonType: "bool" },
    paid_on: { bsonType: "date" }
  } } } })
