// Lab 15: the kv object (Redis-style key-value store on MongoDB)
db.kv.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 })   // TTL: delete when expireAt is reached
const kv = {
  set: function (key, value, ttlSeconds) {
    const doc = { _id: key, value: value };
    if (ttlSeconds) doc.expireAt = new Date(Date.now() + ttlSeconds * 1000);
    db.kv.replaceOne({ _id: key }, doc, { upsert: true });
    return "OK";
  },
  get: function (key) {
    const d = db.kv.findOne({ _id: key });
    if (!d) return null;
    if (d.expireAt && d.expireAt < new Date()) return null;   // TTL monitor runs every 60 s
    return d.value;
  },
  incr: function (key) {
    return db.kv.findOneAndUpdate({ _id: key }, { $inc: { value: 1 } },
                                  { upsert: true, returnDocument: "after" }).value;
  },
  del: function (key) {
    return db.kv.deleteOne({ _id: key }).deletedCount;
  },
  ttl: function (key) {
    const d = db.kv.findOne({ _id: key });
    if (!d) return -2;
    if (!d.expireAt) return -1;
    return Math.round((d.expireAt - new Date()) / 1000);
  }
};
