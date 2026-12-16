// Lab 16 projectDB
// 2,000 orders for the performance demonstration
const st = ["Delivered", "Delivered", "Shipped", "Pending", "Cancelled"];
const orders = [];
for (let i = 1; i <= 2000; i++) {
  orders.push({ order_id: i, customer_id: (i % 200) + 1, status: st[i % 5],
                total: (i * 7919) % 30000 + 200, date: new Date(Date.UTC(2025, 0, 1) + i * 3600000) });
}
const res = db.orders.insertMany(orders)
