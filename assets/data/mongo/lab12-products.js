// Lab 12 indexDB: 2,400 products (the manual's 100,000 scaled down for the browser shell)
const cats = ["Electronics", "Clothing", "Books", "Grocery", "Sports", "Toys"];
const brands = ["Alpha", "Bravo", "Zeta", "Nova", "Orion", "Pulse", "Vertex", "Crest"];
const words = ["wireless", "cotton", "premium", "portable", "organic", "kids", "smart",
               "classic", "durable", "lightweight", "waterproof", "eco"];
const batch = [];
for (let i = 1; i <= 2400; i++) {
  const w1 = words[i % words.length], w2 = words[(i * 7) % words.length];
  batch.push({
    product_id: i,
    name: w1 + " " + cats[i % cats.length] + " item " + i,
    description: "A " + w1 + " and " + w2 + " product by " + brands[i % brands.length],
    category: cats[i % cats.length],
    brand: brands[i % brands.length],
    price: (i * 7919) % 100000 + 100,      // repeatable "random" price
    rating: ((i * 37) % 51) / 10,           // repeatable rating 0.0 to 5.0
    tags: [w1, w2],
    in_stock: i % 10 !== 0
  });
}
const res = db.products.insertMany(batch)
function stats(cursor) {
  const s = cursor.explain("executionStats").executionStats;
  return { nReturned: s.nReturned, keysExamined: s.totalKeysExamined,
           docsExamined: s.totalDocsExamined, timeMs: s.executionTimeMillis };
}
const q = { category: "Electronics", price: { $lt: 5000 } };
