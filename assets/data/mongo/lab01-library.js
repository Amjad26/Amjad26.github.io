// Lab 1 graded tasks (libraryDB): authors and books, referenced and embedded
db.authors.insertMany([
  { author_id: 1, name: "Thomas Connolly", country: "UK" },
  { author_id: 2, name: "Abraham Silberschatz", country: "USA" },
  { author_id: 3, name: "Mark Allen Weiss", country: "USA" }
])
db.books.insertMany([
  { book_id: 1, title: "Database Systems", price: 5000, author_id: 1 },
  { book_id: 2, title: "Business Database Systems", price: 1800, author_id: 1 },
  { book_id: 3, title: "Operating System Concepts", price: 4500, author_id: 2 },
  { book_id: 4, title: "Database System Concepts", price: 5200, author_id: 2 },
  { book_id: 5, title: "Data Structures and Algorithm Analysis", price: 3000, author_id: 3 },
  { book_id: 6, title: "Data Structures in Java", price: 1500, author_id: 3 }
])
db.books_embedded.insertMany([
  { book_id: 1, title: "Database Systems", price: 5000,
    author: { author_id: 1, name: "Thomas Connolly", country: "UK" } },
  { book_id: 2, title: "Business Database Systems", price: 1800,
    author: { author_id: 1, name: "Thomas Connolly", country: "UK" } },
  { book_id: 3, title: "Operating System Concepts", price: 4500,
    author: { author_id: 2, name: "Abraham Silberschatz", country: "USA" } },
  { book_id: 4, title: "Database System Concepts", price: 5200,
    author: { author_id: 2, name: "Abraham Silberschatz", country: "USA" } },
  { book_id: 5, title: "Data Structures and Algorithm Analysis", price: 3000,
    author: { author_id: 3, name: "Mark Allen Weiss", country: "USA" } },
  { book_id: 6, title: "Data Structures in Java", price: 1500,
    author: { author_id: 3, name: "Mark Allen Weiss", country: "USA" } }
])
