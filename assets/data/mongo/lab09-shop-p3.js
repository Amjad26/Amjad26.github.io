// Lab 9 shopDB after Part 3 (Notebook restocked to 24, Ali bought 5 mice)
db.products.insertMany([
  { sku: "P1", name: "Laptop", price: 150000, stock: 12 },
  { sku: "P2", name: "Mouse", price: 1500, stock: 75 },
  { sku: "P3", name: "Notebook", price: 250, stock: 24 },
  { sku: "P4", name: "Bag", price: 3500, stock: 25 }
])
db.orders.insertOne({ customer: "Ali", sku: "P2", qty: 5, bill: 8850, date: new Date() })
