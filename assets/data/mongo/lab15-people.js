// Lab 15: social network
db.people.insertMany([
  { _id: "Ali", city: "Lahore", friends: ["Sara", "Bilal"] },
  { _id: "Sara", city: "Karachi", friends: ["Ali", "Hina"] },
  { _id: "Bilal", city: "Jhelum", friends: ["Ali", "Usman"] },
  { _id: "Hina", city: "Lahore", friends: ["Sara", "Zara"] },
  { _id: "Usman", city: "Islamabad", friends: ["Bilal"] },
  { _id: "Zara", city: "Multan", friends: ["Hina"] }
])
