// Lab 12 indexDB: 2,400 products with the indexes from Steps 2 to 9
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
db.products.createIndex({ brand: 1 })
db.products.createIndex({ category: 1, price: 1 })
db.products.createIndex({ price: 1, category: 1 })
db.products.createIndex({ tags: 1 })
db.products.createIndex({ rating: -1 }, { partialFilterExpression: { in_stock: true } })
db.products.createIndex({ product_id: "hashed" })
