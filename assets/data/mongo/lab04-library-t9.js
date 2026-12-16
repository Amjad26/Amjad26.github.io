// Lab 4 fileOrgDB after Task 9 (5 books left, compound index only)
db.createCollection("Library")
db.Library.insertMany([
  { book_id: 1, title: "Database Systems", author: "Connolly", price: 5000 },
  { book_id: 2, title: "Operating Systems", author: "Silberschatz", price: 4500 },
  { book_id: 3, title: "Data Structures", author: "Weiss", price: 3000 },
  { book_id: 4, title: "Computer Networks", author: "Kurose", price: 4000 },
  { book_id: 5, title: "Artificial Intelligence", author: "Russell", price: 6000 }
])
db.Library.insertMany([
  { book_id: 6, title: "Software Engineering", author: "Pressman", price: 3500 },
  { book_id: 7, title: "Compiler Design", author: "Aho", price: 5500 },
  { book_id: 8, title: "Theory of Automata", author: "Linz", price: 2800 }
])
db.Library.createIndex({ title: 1 })
db.Library.createIndex({ author: 1, price: -1 })
db.Library.updateMany({}, { $set: { status: "Available", edition: 2024 } })
db.Library.deleteMany({ price: { $lt: 4000 } })
db.Library.dropIndex({ title: 1 })
