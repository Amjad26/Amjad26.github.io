// Lab 8 optimizeDB: 2,500 orders with the indexes from Steps 3 to 6
const cities = ["Lahore", "Karachi", "Islamabad", "Jhelum"];
const statuses = ["Pending", "Shipped", "Delivered"];
const orders = [];
for (let i = 1; i <= 2500; i++) {
  orders.push({
    order_id: i,
    customer_id: (i % 250) + 1,
    city: cities[i % 4],
    status: statuses[i % 3],
    amount: (i % 100) * 500
  });
}
const res = db.orders.insertMany(orders)
db.orders.createIndex({ city: 1 })
db.orders.createIndex({ city: 1, status: 1 })
db.orders.createIndex({ city: 1, status: 1, amount: -1 })
db.orders.createIndex({ customer_id: 1, amount: 1 })
function check(query) {
  const s = db.orders.find(query).explain("executionStats").executionStats;
  print("Returned:", s.nReturned, " Docs read:", s.totalDocsExamined, " Time(ms):", s.executionTimeMillis);
}
const q = { city: "Lahore", status: "Delivered" }
