// Lab 6 concurrencyDB after Step 4 (Ali sold one laptop)
db.counters.insertOne({ _id: "visits", value: 2000 })
db.products.insertOne({ item: "laptop", qty: 9, version: 2 })
