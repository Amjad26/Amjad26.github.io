// Lab 9 viewDB: inventory and orders
db.inventory.insertMany([
  { prodId: 100, price: 20, quantity: 125 },
  { prodId: 101, price: 10, quantity: 234 },
  { prodId: 102, price: 15, quantity: 432 },
  { prodId: 103, price: 17, quantity: 320 }
])
db.orders.insertMany([
  { orderId: 201, prodId: 100, numPurchased: 20 },
  { orderId: 202, prodId: 101, numPurchased: 10 },
  { orderId: 203, prodId: 102, numPurchased: 5 },
  { orderId: 204, prodId: 103, numPurchased: 15 },
  { orderId: 205, prodId: 103, numPurchased: 20 },
  { orderId: 206, prodId: 102, numPurchased: 1 },
  { orderId: 207, prodId: 101, numPurchased: 5 },
  { orderId: 208, prodId: 100, numPurchased: 10 },
  { orderId: 209, prodId: 103, numPurchased: 30 }
])
