// Lab 4 graded tasks: Store after task 4
db.createCollection("Store")
db.Store.insertMany([
  { product_id: 1, name: "Wireless Mouse", category: "Electronics", price: 1500 },
  { product_id: 2, name: "Cotton T-Shirt", category: "Clothing", price: 1200 },
  { product_id: 3, name: "Rice 5kg", category: "Grocery", price: 2600 },
  { product_id: 4, name: "Bluetooth Speaker", category: "Electronics", price: 6500 },
  { product_id: 5, name: "Denim Jeans", category: "Clothing", price: 3200 }
])
db.Store.insertMany([
  { product_id: 6, name: "Cooking Oil 3L", category: "Grocery", price: 1850 },
  { product_id: 7, name: "USB-C Charger", category: "Electronics", price: 2400 },
  { product_id: 8, name: "Wool Scarf", category: "Clothing", price: 900 }
])
