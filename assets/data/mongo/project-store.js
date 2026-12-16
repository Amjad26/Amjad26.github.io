// Sample course project: a small online store (projectDB)
db.customers.insertMany([
  { _id: 1, name: "Ayesha Khan", email: "ayesha@example.com", city: "Lahore", joined: ISODate("2025-01-10") },
  { _id: 2, name: "Bilal Ahmed", email: "bilal@example.com", city: "Karachi", joined: ISODate("2025-02-03") },
  { _id: 3, name: "Hina Raza", email: "hina@example.com", city: "Islamabad", joined: ISODate("2025-03-15") },
  { _id: 4, name: "Omar Farooq", email: "omar@example.com", city: "Lahore", joined: ISODate("2025-04-22") }
])
db.products.insertMany([
  { _id: 101, name: "Laptop", category: "Electronics", price: 150000, stock: 12 },
  { _id: 102, name: "Mouse", category: "Electronics", price: 1500, stock: 80 },
  { _id: 103, name: "Keyboard", category: "Electronics", price: 5000, stock: 40 },
  { _id: 104, name: "Office Chair", category: "Furniture", price: 25000, stock: 8 },
  { _id: 105, name: "Desk Lamp", category: "Furniture", price: 3500, stock: 25 }
])
db.orders.insertMany([
  { _id: 1001, customer_id: 1, date: ISODate("2025-05-02"), status: "Delivered",
    items: [ { product_id: 101, qty: 1, price: 150000 }, { product_id: 102, qty: 2, price: 1500 } ], total: 153000 },
  { _id: 1002, customer_id: 2, date: ISODate("2025-05-04"), status: "Shipped",
    items: [ { product_id: 104, qty: 1, price: 25000 } ], total: 25000 },
  { _id: 1003, customer_id: 1, date: ISODate("2025-05-10"), status: "Pending",
    items: [ { product_id: 103, qty: 1, price: 5000 }, { product_id: 105, qty: 2, price: 3500 } ], total: 12000 },
  { _id: 1004, customer_id: 3, date: ISODate("2025-05-12"), status: "Delivered",
    items: [ { product_id: 102, qty: 3, price: 1500 } ], total: 4500 },
  { _id: 1005, customer_id: 4, date: ISODate("2025-05-15"), status: "Cancelled",
    items: [ { product_id: 105, qty: 1, price: 3500 } ], total: 3500 }
])
db.reviews.insertMany([
  { product_id: 101, customer_id: 1, rating: 5, comment: "Fast and light" },
  { product_id: 102, customer_id: 3, rating: 4, comment: "Good value" },
  { product_id: 104, customer_id: 2, rating: 3, comment: "Comfortable but slow delivery" }
])
