// Lab 16: the result of running setup.js
// setup.js : run with mongosh setup.js
const pdb = db.getSiblingDB("projectDB");
pdb.dropDatabase();
pdb.createCollection("customers", { validator: { $jsonSchema: {
  bsonType: "object", required: ["customer_id", "name", "email"],
  properties: { customer_id: { bsonType: "int" }, name: { bsonType: "string" },
                email: { bsonType: "string", pattern: "^.+@.+$" } } } } });
pdb.customers.createIndex({ customer_id: 1 }, { unique: true });
pdb.customers.createIndex({ email: 1 }, { unique: true });
pdb.customers.insertMany([
  { customer_id: 1, name: "Ali Raza", email: "ali@test.com" },
  { customer_id: 2, name: "Sara Khan", email: "sara@test.com" }
]);
print("projectDB ready: " + pdb.customers.countDocuments() + " customers");
