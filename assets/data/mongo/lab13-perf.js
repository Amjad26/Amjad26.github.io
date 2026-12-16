// Lab 13 perfDB: 200 customers and 2,000 orders (the manual's data scaled down 100 times)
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
