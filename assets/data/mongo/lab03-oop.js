// Lab 3 oopDB: mixed-type collections with a "type" discriminator
db.animals.insertMany([
  { name: "Rex", age: 3, type: "Dog", breed: "Labrador" },
  { name: "Whiskers", age: 2, type: "Cat", isIndoor: true },
  { name: "Tweety", age: 1, type: "Bird", canFly: true }
])
db.vehicles.insertMany([
  { name: "Civic", brand: "Honda", type: "Car", doors: 4 },
  { name: "Harley 883", brand: "Harley-Davidson", type: "Bike", hasSidecar: false },
  { name: "Volvo FH", brand: "Volvo", type: "Truck", loadCapacityTon: 10 }
])
db.employees.insertMany([
  { name: "Ali", age: 28, type: "Developer", programmingLang: "JavaScript" },
  { name: "Sara", age: 32, type: "Manager", teamSize: 6 },
  { name: "Bilal", age: 25, type: "Designer", tool: "Figma" }
])
db.books.insertMany([
  { title: "Learn JS", type: "Ebook", fileSizeMB: 15 },
  { title: "Clean Code", type: "PhysicalBook", pages: 464 },
  { title: "System Design", type: "Audiobook", durationMin: 320 }
])
db.notifications.insertMany([
  { userId: 1, type: "Email", subject: "Welcome!" },
  { userId: 2, type: "SMS", phoneNo: "03001234567" },
  { userId: 3, type: "Push", deviceId: "XYZ123" }
])
db.payments.insertMany([
  { type: "CreditCard", amount: 500, cardLast4: "4321" },
  { type: "BankTransfer", amount: 1200, accountNo: "0011223344" },
  { type: "CashOnDelivery", amount: 300, collectedBy: "Rider01" }
])
db.shapes.insertMany([
  { type: "Circle", radius: 5 },
  { type: "Rectangle", width: 4, height: 6 },
  { type: "Triangle", base: 3, height: 4 }
])
