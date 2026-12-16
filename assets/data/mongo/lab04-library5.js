// Lab 4 fileOrgDB after Task 1
db.createCollection("Library")
db.Library.insertMany([
  { book_id: 1, title: "Database Systems", author: "Connolly", price: 5000 },
  { book_id: 2, title: "Operating Systems", author: "Silberschatz", price: 4500 },
  { book_id: 3, title: "Data Structures", author: "Weiss", price: 3000 },
  { book_id: 4, title: "Computer Networks", author: "Kurose", price: 4000 },
  { book_id: 5, title: "Artificial Intelligence", author: "Russell", price: 6000 }
])
