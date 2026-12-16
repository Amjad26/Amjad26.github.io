// Lab 3 graded tasks: shapes2, payments2 and users
db.shapes2.insertMany([
  { shapeType: "Circle", color: "Red", createdBy: "Ali", radius: 5 },
  { shapeType: "Circle", color: "Blue", createdBy: "Sara", radius: 2.5 },
  { shapeType: "Rectangle", color: "Green", createdBy: "Ali", width: 4, height: 6 },
  { shapeType: "Rectangle", color: "Black", createdBy: "Hina", width: 10, height: 2 },
  { shapeType: "Triangle", color: "Yellow", createdBy: "Sara", base: 3, height: 4 },
  { shapeType: "Triangle", color: "White", createdBy: "Hina", base: 8, height: 5 }
])
db.payments2.insertMany([
  { type: "CreditCard", amount: 500, date: ISODate("2026-10-01"), cardLast4: "4321" },
  { type: "CreditCard", amount: 2200, date: ISODate("2026-10-03"), cardLast4: "9876" },
  { type: "BankTransfer", amount: 1200, date: ISODate("2026-10-02"), bankName: "HBL", accountNo: "0011223344", ibanNo: "PK36HABB0000001123456702" },
  { type: "BankTransfer", amount: 7500, date: ISODate("2026-10-05"), bankName: "Meezan", accountNo: "0099887766", ibanNo: "PK24MEZN0001090100099887" },
  { type: "CashOnDelivery", amount: 300, date: ISODate("2026-10-02"), collectedBy: "Rider01", riderPhone: "03001112223" },
  { type: "CashOnDelivery", amount: 950, date: ISODate("2026-10-04"), collectedBy: "Rider07", riderPhone: "03214445556" }
])
db.users.insertMany([
  { role: "Admin", name: "Ayesha", email: "ayesha@shop.pk", accessLevel: "full" },
  { role: "Customer", name: "Usman", email: "usman@mail.pk", orderHistory: [501, 502, 509] },
  { role: "Customer", name: "Hina", email: "hina@mail.pk", orderHistory: [] },
  { role: "Guest", name: "Visitor", email: "guest@shop.pk", sessionId: "S-9F2A" }
])
