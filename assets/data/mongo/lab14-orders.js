// Lab 14 shopDB: 3,000 orders (one per hour from 1 Jan 2025) for shard key analysis
const cities = ["Lahore", "Karachi", "Islamabad", "Jhelum", "Multan"];
const st = ["Pending", "Shipped", "Delivered"];
const orders = [];
for (let i = 1; i <= 3000; i++) {
  orders.push({ order_id: i, customer_id: (i * 37) % 600 + 1, status: st[i % 3],
                city: cities[(i * 7) % 5], order_date: new Date(Date.UTC(2025, 0, 1) + i * 3600000) });
}
const r = db.orders.insertMany(orders)
function keyProfile(field) {
  const g = db.orders.aggregate([
    { $group: { _id: "$" + field, n: { $sum: 1 } } },
    { $group: { _id: null, distinct: { $sum: 1 }, top: { $max: "$n" }, total: { $sum: "$n" } } }
  ]).toArray()[0]
  return { field: field, distinctValues: g.distinct, mostCommonShare: Math.round(g.top / g.total * 10000) / 100 + "%" }
}
