// Lab 13 perfDB after Steps 5 and 7: indexes and denormalized orders
const cities = ["Lahore", "Karachi", "Islamabad", "Jhelum", "Multan"];
const customers = [];
for (let c = 1; c <= 200; c++) {
  customers.push({ customer_id: c, name: "Customer " + c, city: cities[c % 5],
                   tier: c % 10 === 0 ? "Gold" : "Regular" });
}
const r1 = db.customers.insertMany(customers);
const orders = [];
for (let i = 1; i <= 2000; i++) {
  orders.push({ order_id: i, customer_id: (i % 200) + 1,
                amount: (i * 7919) % 30000 + 200,                       // repeatable amount
                status: ["Pending", "Shipped", "Delivered"][i % 3],
                order_date: new Date(Date.UTC(2025, i % 12, (i % 28) + 1)) });
}
const r2 = db.orders.insertMany(orders);
db.orders.createIndex({ customer_id: 1 })
db.orders.createIndex({ status: 1, order_date: -1, amount: 1 })
db.customers.createIndex({ customer_id: 1 })
db.orders.aggregate([
  { $lookup: { from: "customers", localField: "customer_id", foreignField: "customer_id", as: "cust" } },
  { $set: { customer_city: { $first: "$cust.city" }, customer_tier: { $first: "$cust.tier" } } },
  { $unset: "cust" },
  { $merge: { into: "orders", on: "_id", whenMatched: "merge", whenNotMatched: "discard" } }
])
db.orders.createIndex({ customer_city: 1, status: 1 })
