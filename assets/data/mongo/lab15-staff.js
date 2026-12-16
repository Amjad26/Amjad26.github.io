// Lab 15: organization chart
db.staff.insertMany([
  { _id: 1, name: "Ayesha (CEO)", reportsTo: null },
  { _id: 2, name: "Hamza (CTO)", reportsTo: 1 },
  { _id: 3, name: "Sara (HR Head)", reportsTo: 1 },
  { _id: 4, name: "Ali (Team Lead)", reportsTo: 2 },
  { _id: 5, name: "Bilal (Developer)", reportsTo: 4 },
  { _id: 6, name: "Hina (Developer)", reportsTo: 4 }
])
