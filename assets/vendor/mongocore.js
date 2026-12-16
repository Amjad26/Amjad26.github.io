/* A small MongoDB shell (mongosh) for teaching, built on mingo (MongoDB's query language in JavaScript).
   Runs in the browser (assets/js/mongolab.js) and in Node (to record the outputs shown on the pages).
   It keeps databases in memory. Supports: use / show dbs / show collections, insertOne/Many, find (+ sort, skip, limit,
   projection, count, toArray, forEach, map, explain), findOne, updateOne/Many (update operators, upsert, arrayFilters),
   replaceOne, deleteOne/Many, countDocuments, distinct, aggregate (with $lookup across collections), createIndex,
   getIndexes, dropIndex, createCollection with a $jsonSchema validator, collection stats, sessions with
   startTransaction / commitTransaction / abortTransaction, and createUser/createRole stubs. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./mingo.bundle.node.js"));
  else root.MongoCore = factory(root.mingo);
})(typeof self !== "undefined" ? self : this, function (mingo) {
  "use strict";
  let oidCounter = 0;
  class ObjectId {
    constructor(hex) {
      if (hex) this.hex = String(hex);
      else { oidCounter++; this.hex = ("65f1a2b3c4d5e6f7a8b9" + oidCounter.toString(16).padStart(4, "0")).slice(-24); }
    }
    toString() { return this.hex; }
    toHexString() { return this.hex; }
    equals(o) { return o instanceof ObjectId && o.hex === this.hex; }
    getTimestamp() { return new Date(Date.UTC(2026, 11, 16, 9, 0, 0)); }
    valueOf() { return this.hex; }
  }
  // mingo compares by value: make ObjectId behave like its hex string in comparisons
  const clone = v => {
    if (v instanceof ObjectId) return new ObjectId(v.hex);
    if (v instanceof Date) return new Date(v.getTime());
    if (Array.isArray(v)) return v.map(clone);
    if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) o[k] = clone(v[k]); return o; }
    return v;
  };
  const isPlain = v => v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof ObjectId);

  // ---------- printing like mongosh ----------
  const ident = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : "'" + k.replace(/'/g, "\\'") + "'";
  function fmt(v, ind = 0, width = 72) {
    const pad = n => "  ".repeat(n);
    if (v === undefined) return "undefined";
    if (v === null) return "null";
    if (v instanceof ObjectId) return `ObjectId('${v.hex}')`;
    if (v instanceof Date) return isNaN(v) ? "Invalid Date" : `ISODate('${v.toISOString()}')`;
    if (typeof v === "string") return ind === 0 ? v : "'" + v.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
    if (typeof v === "number") return Object.is(v, -0) ? "-0" : String(v);
    if (typeof v === "boolean") return String(v);
    if (typeof v === "function") return "[Function: " + (v.name || "anonymous") + "]";
    if (v instanceof Cursor) return v.__print();
    if (Array.isArray(v)) {
      if (!v.length) return "[]";
      const parts = v.map(x => fmt(x, ind + 1, width));
      const one = "[ " + parts.join(", ") + " ]";
      if (one.length + ind * 2 <= width && !one.includes("\n")) return one;
      return "[\n" + parts.map(p => pad(ind + 1) + p).join(",\n") + "\n" + pad(ind) + "]";
    }
    if (typeof v === "object") {
      const keys = Object.keys(v);
      if (!keys.length) return "{}";
      const parts = keys.map(k => ident(k) + ": " + fmt(v[k], ind + 1, width));
      const one = "{ " + parts.join(", ") + " }";
      if (one.length + ind * 2 <= width && !one.includes("\n")) return one;
      return "{\n" + parts.map(p => pad(ind + 1) + p).join(",\n") + "\n" + pad(ind) + "}";
    }
    return String(v);
  }
  const show = v => typeof v === "string" ? v : fmt(v, 0);

  // ---------- a tiny $jsonSchema checker (bsonType, required, properties, minimum, maximum, enum, pattern, minLength, maxLength, items, minItems) ----------
  const btype = v => v === null ? "null" : Array.isArray(v) ? "array" : v instanceof Date ? "date" : v instanceof ObjectId ? "objectId" :
    typeof v === "number" ? (Number.isInteger(v) ? "int" : "double") : typeof v === "string" ? "string" : typeof v === "boolean" ? "bool" : "object";
  function schemaErrors(s, v, path) {
    const errs = [];
    if (!s) return errs;
    const t = s.bsonType || s.type;
    if (t) {
      const ts = [].concat(t), bt = btype(v);
      const ok = ts.some(x => x === bt || (x === "number" && (bt === "int" || bt === "double")) || (x === "double" && bt === "int") || (x === "long" && bt === "int") || (x === "decimal" && (bt === "int" || bt === "double")) || (x === "boolean" && bt === "bool"));
      if (!ok) errs.push(`${path || "document"} must be ${ts.join(" or ")}`);
    }
    if (s.enum && !s.enum.some(e => JSON.stringify(e) === JSON.stringify(v))) errs.push(`${path} must be one of ${JSON.stringify(s.enum)}`);
    if (typeof v === "number") {
      if (s.minimum !== undefined && v < s.minimum) errs.push(`${path} must be >= ${s.minimum}`);
      if (s.maximum !== undefined && v > s.maximum) errs.push(`${path} must be <= ${s.maximum}`);
    }
    if (typeof v === "string") {
      if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${path} must match ${s.pattern}`);
      if (s.minLength !== undefined && v.length < s.minLength) errs.push(`${path} is shorter than ${s.minLength}`);
      if (s.maxLength !== undefined && v.length > s.maxLength) errs.push(`${path} is longer than ${s.maxLength}`);
    }
    if (Array.isArray(v)) {
      if (s.minItems !== undefined && v.length < s.minItems) errs.push(`${path} needs at least ${s.minItems} items`);
      if (s.items) v.forEach((x, i) => errs.push(...schemaErrors(s.items, x, `${path}.${i}`)));
    }
    if (isPlain(v)) {
      (s.required || []).forEach(k => { if (!(k in v)) errs.push(`missing required field '${path ? path + "." : ""}${k}'`); });
      for (const [k, sub] of Object.entries(s.properties || {})) if (k in v) errs.push(...schemaErrors(sub, v[k], path ? path + "." + k : k));
      if (s.additionalProperties === false) for (const k of Object.keys(v)) if (k !== "_id" && !(k in (s.properties || {}))) errs.push(`field '${k}' is not allowed`);
    }
    return errs;
  }

  class MongoServerError extends Error {
    constructor(msg, code, extra) { super(msg); this.name = "MongoServerError"; this.code = code; Object.assign(this, extra || {}); }
  }

  // ---------- server state ----------
  function Server() {
    this.dbs = {};        // name -> { colls: { name -> { docs: [], indexes: [], validator, options } } }
    this.users = [];
    this.cur = "test";
    this.txn = null;      // snapshot while a transaction is open
  }
  Server.prototype.dbState = function (name) { return this.dbs[name] || (this.dbs[name] = { colls: {} }); };
  Server.prototype.coll = function (db, name, create) {
    const d = this.dbState(db);
    if (!d.colls[name] && create) d.colls[name] = { docs: [], indexes: [{ v: 2, key: { _id: 1 }, name: "_id_" }], validator: null, options: {} };
    return d.colls[name];
  };

  const resolver = (server, db) => name => { const c = server.coll(db, name); return c ? c.docs : []; };
  const OPTS = (server, db) => ({ collectionResolver: resolver(server, db), useStrictMode: false, idKey: "_id" });

  function makeQuery(server, db, filter) {
    return new mingo.Query(prepFilter(filter || {}), OPTS(server, db));
  }
  // ObjectId values are compared through their hex strings
  function prepFilter(f) {
    if (f instanceof ObjectId) return f.hex;
    if (Array.isArray(f)) return f.map(prepFilter);
    if (f instanceof RegExp || f instanceof Date) return f;
    if (f && typeof f === "object") { const o = {}; for (const k of Object.keys(f)) o[k] = prepFilter(f[k]); return o; }
    return f;
  }
  const flat = d => { // document copy where ObjectIds are hex strings (what mingo sees)
    if (d instanceof ObjectId) return d.hex;
    if (Array.isArray(d)) return d.map(flat);
    if (d instanceof Date || d instanceof RegExp) return d;
    if (d && typeof d === "object") { const o = {}; for (const k of Object.keys(d)) o[k] = flat(d[k]); return o; }
    return d;
  };
  const OID_RE = /^[0-9a-f]{24}$/;
  const revive = d => { // back to ObjectIds for printing
    if (typeof d === "string" && OID_RE.test(d)) return new ObjectId(d);
    if (Array.isArray(d)) return d.map(revive);
    if (d instanceof Date || d instanceof RegExp) return d;
    if (d && typeof d === "object") { const o = {}; for (const k of Object.keys(d)) o[k] = revive(d[k]); return o; }
    return d;
  };

  function project(docs, proj) {
    if (!proj || !Object.keys(proj).length) return docs;
    return new mingo.Query({}, {}).find(docs.map(flat), prepFilter(proj)).all().map(revive);
  }

  // ---------- cursor ----------
  class Cursor {
    constructor(server, db, coll, filter, proj) {
      this._s = server; this._db = db; this._c = coll; this._f = filter || {}; this._p = proj; this._sort = null; this._skip = 0; this._limit = 0; this._ex = false;
    }
    sort(s) { this._sort = s; return this; }
    skip(n) { this._skip = n; return this; }
    limit(n) { this._limit = n; return this; }
    pretty() { return this; }
    hint() { return this; }
    batchSize() { return this; }
    _run() {
      const c = this._s.coll(this._db, this._c);
      const docs = c ? c.docs : [];
      const q = makeQuery(this._s, this._db, this._f);
      let cur = q.find(docs.map(flat));
      if (this._sort) cur = cur.sort(prepFilter(this._sort));
      if (this._skip) cur = cur.skip(this._skip);
      if (this._limit) cur = cur.limit(this._limit);
      const res = cur.all().map(revive);
      return project(res, this._p);
    }
    toArray() { return this._run(); }
    count() { return this._run().length; }
    size() { return this._run().length; }
    forEach(fn) { this._run().forEach(fn); }
    map(fn) { return this._run().map(fn); }
    hasNext() { return this._run().length > 0; }
    next() { return this._run()[0] || null; }
    itcount() { return this._run().length; }
    explain(mode) { return explainFind(this._s, this._db, this._c, this._f, this._sort, mode); }
    __print() {
      const r = this._run();
      if (!r.length) return "";
      const shown = r.slice(0, 20);
      return fmt(shown, 0) + (r.length > 20 ? "\nType \"it\" for more" : "");
    }
  }

  function firstKeys(f) { return Object.keys(f || {}).filter(k => !k.startsWith("$")); }
  function explainFind(server, db, coll, filter, sort, mode) {
    const c = server.coll(db, coll);
    const docs = c ? c.docs : [];
    const keys = firstKeys(filter), skeys = Object.keys(sort || {});
    const idx = c && c.indexes.find(ix => { const k = Object.keys(ix.key); return (keys.length && k[0] === keys[0]) || (!keys.length && skeys.length && k[0] === skeys[0]); });
    const n = makeQuery(server, db, filter).find(docs.map(flat)).all().length;
    const stage = idx ? { stage: "FETCH", inputStage: { stage: "IXSCAN", keyPattern: idx.key, indexName: idx.name } } : { stage: "COLLSCAN", filter: filter };
    const out = { queryPlanner: { namespace: db + "." + coll, winningPlan: stage, rejectedPlans: [] } };
    if (mode === "executionStats" || mode === "allPlansExecution") {
      out.executionStats = { executionSuccess: true, nReturned: n, executionTimeMillis: 0, totalKeysExamined: idx ? n : 0, totalDocsExamined: idx ? n : docs.length };
    }
    return out;
  }

  // ---------- collection ----------
  function validate(c, doc) {
    if (!c.validator) return;
    const s = c.validator.$jsonSchema;
    let errs = s ? schemaErrors(s, doc, "") : [];
    const rest = Object.assign({}, c.validator); delete rest.$jsonSchema;
    if (Object.keys(rest).length && !new mingo.Query(prepFilter(rest)).test(flat(doc))) errs.push("document does not match the validator query");
    if (errs.length && (c.options.validationAction || "error") === "error")
      throw new MongoServerError("Document failed validation", 121, { details: errs });
  }
  function checkUnique(c, doc, ignore) {
    for (const ix of c.indexes) {
      if (!(ix.unique || ix.name === "_id_")) continue;
      const ks = Object.keys(ix.key);
      const val = d => ks.map(k => JSON.stringify(flat(k.split(".").reduce((o, p) => o == null ? undefined : o[p], d)))).join("|");
      const v = val(doc);
      if (c.docs.some(d => d !== ignore && val(d) === v))
        throw new MongoServerError(`E11000 duplicate key error collection: ${c.ns} index: ${ix.name} dup key: ${fmt(Object.fromEntries(ks.map(k => [k, doc[k]])), 1)}`, 11000);
    }
  }

  function Collection(server, db, name) {
    const C = this;
    const get = create => { const c = server.coll(db, name, create); if (c) c.ns = db + "." + name; return c; };
    const updater = mingo.createUpdater({ cloneMode: "deep" });
    const applyUpdate = (doc, update, opts) => {
      if (Array.isArray(update)) { // pipeline update
        const r = mingo.aggregate([flat(doc)], update.map(prepFilter), OPTS(server, db))[0];
        Object.keys(doc).forEach(k => delete doc[k]); Object.assign(doc, revive(r)); return true;
      }
      const f = flat(doc);
      const keys = Object.keys(update || {});
      if (keys.length && !keys.every(k => k.startsWith("$"))) throw new MongoServerError("Update document requires atomic operators (use replaceOne to replace a whole document)", 9);
      let any = false;
      for (const op of keys) {
        const changed = updater(f, prepFilter({ [op]: update[op] }), opts && opts.arrayFilters ? opts.arrayFilters.map(prepFilter) : [], undefined, {});
        if (changed && changed.length) any = true;
      }
      if (any) { const r = revive(f); Object.keys(doc).forEach(k => delete doc[k]); Object.assign(doc, r); return true; }
      return false;
    };
    const matchIdx = (c, filter) => { const q = makeQuery(server, db, filter); return c.docs.map((d, i) => q.test(flat(d)) ? i : -1).filter(i => i >= 0); };
    Object.assign(C, {
      getName: () => name,
      insertOne(doc) {
        const c = get(true); doc = clone(doc);
        if (!("_id" in doc)) doc = Object.assign({ _id: new ObjectId() }, doc);
        validate(c, doc); checkUnique(c, doc); c.docs.push(doc);
        return { acknowledged: true, insertedId: doc._id };
      },
      insertMany(docs, opts) {
        const c = get(true), ids = {};
        docs.forEach((d, i) => {
          d = clone(d); if (!("_id" in d)) d = Object.assign({ _id: new ObjectId() }, d);
          try { validate(c, d); checkUnique(c, d); } catch (e) { e.message = e.message + ` (insertMany stopped at document ${i}; ${i} inserted)`; throw e; }
          c.docs.push(d); ids[i] = d._id;
        });
        return { acknowledged: true, insertedIds: ids };
      },
      insert(d) { return Array.isArray(d) ? C.insertMany(d) : C.insertOne(d); },
      find(filter, proj) { return new Cursor(server, db, name, filter, proj); },
      findOne(filter, proj) { const r = new Cursor(server, db, name, filter, proj).limit(1).toArray(); return r[0] || null; },
      countDocuments(filter) { return new Cursor(server, db, name, filter).count(); },
      estimatedDocumentCount() { const c = get(false); return c ? c.docs.length : 0; },
      count(filter) { return C.countDocuments(filter); },
      distinct(field, filter) {
        const vals = []; const seen = new Set();
        new Cursor(server, db, name, filter).toArray().forEach(d => {
          let v = field.split(".").reduce((o, p) => o == null ? undefined : o[p], d);
          (Array.isArray(v) ? v : [v]).forEach(x => { if (x === undefined) return; const k = JSON.stringify(flat(x)); if (!seen.has(k)) { seen.add(k); vals.push(x); } });
        });
        return vals.sort((a, b) => (a > b) - (a < b));
      },
      updateOne(filter, update, opts) { return upd(filter, update, opts || {}, false); },
      updateMany(filter, update, opts) { return upd(filter, update, opts || {}, true); },
      update(filter, update, opts) { return upd(filter, update, opts || {}, !!(opts && opts.multi)); },
      replaceOne(filter, rep, opts) {
        const c = get(true), idx = matchIdx(c, filter);
        if (!idx.length) {
          if (opts && opts.upsert) { const r = C.insertOne(rep); return { acknowledged: true, insertedId: null, matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: r.insertedId }; }
          return { acknowledged: true, insertedId: null, matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
        }
        const old = c.docs[idx[0]], nd = Object.assign({ _id: old._id }, clone(rep));
        validate(c, nd); c.docs[idx[0]] = nd;
        return { acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 };
      },
      findOneAndUpdate(filter, update, opts) {
        opts = opts || {}; const c = get(true); const before = C.findOne(filter);
        upd(filter, update, opts, false);
        if (opts.returnNewDocument || opts.returnDocument === "after") return before ? C.findOne({ _id: before._id }) : C.findOne(filter);
        return before;
      },
      findOneAndDelete(filter) { const d = C.findOne(filter); if (d) C.deleteOne({ _id: d._id }); return d; },
      deleteOne(filter) { const c = get(false); if (!c) return { acknowledged: true, deletedCount: 0 }; const idx = matchIdx(c, filter); if (idx.length) c.docs.splice(idx[0], 1); return { acknowledged: true, deletedCount: idx.length ? 1 : 0 }; },
      deleteMany(filter) { const c = get(false); if (!c) return { acknowledged: true, deletedCount: 0 }; const idx = new Set(matchIdx(c, filter)); c.docs = c.docs.filter((d, i) => !idx.has(i)); return { acknowledged: true, deletedCount: idx.size }; },
      remove(filter) { return C.deleteMany(filter); },
      aggregate(pipeline, opts) {
        const c = get(false); const docs = c ? c.docs : [];
        const p = (pipeline || []).map(prepFilter);
        const out = p.find(s => s.$out || s.$merge);
        const res = mingo.aggregate(docs.map(flat), p.filter(s => !(s.$out || s.$merge)), OPTS(server, db)).map(revive);
        if (out) {
          const tgt = out.$out || (typeof out.$merge === "string" ? out.$merge : out.$merge.into);
          const t = server.coll(db, typeof tgt === "string" ? tgt : tgt.coll, true);
          if (out.$out) t.docs = res.map(clone); else res.forEach(d => { const i = t.docs.findIndex(x => JSON.stringify(flat(x._id)) === JSON.stringify(flat(d._id))); if (i >= 0) t.docs[i] = Object.assign(t.docs[i], clone(d)); else t.docs.push(clone(d)); });
          return new ArrayCursor([]);
        }
        return new ArrayCursor(res);
      },
      createIndex(keys, opts) {
        const c = get(true); opts = opts || {};
        const nm = opts.name || Object.entries(keys).map(([k, v]) => k + "_" + v).join("_");
        if (!c.indexes.find(i => i.name === nm)) {
          const ix = Object.assign({ v: 2, key: keys, name: nm }, opts.unique ? { unique: true } : {}, opts.sparse ? { sparse: true } : {}, opts.expireAfterSeconds !== undefined ? { expireAfterSeconds: opts.expireAfterSeconds } : {}, opts.partialFilterExpression ? { partialFilterExpression: opts.partialFilterExpression } : {});
          if (ix.unique) { const tmp = { indexes: [ix], docs: [], ns: c.ns }; c.docs.forEach(d => { checkUnique(tmp, d); tmp.docs.push(d); }); }
          c.indexes.push(ix);
        }
        return nm;
      },
      createIndexes(list) { return list.map(k => C.createIndex(k)); },
      getIndexes() { const c = get(false); return c ? clone(c.indexes) : []; },
      dropIndex(n) { const c = get(false); if (!c) throw new MongoServerError("ns not found", 26); const nm = typeof n === "string" ? n : Object.entries(n).map(([k, v]) => k + "_" + v).join("_"); const i = c.indexes.findIndex(x => x.name === nm); if (i < 1) throw new MongoServerError(`index not found with name [${nm}]`, 27); c.indexes.splice(i, 1); return { nIndexesWas: c.indexes.length + 1, ok: 1 }; },
      dropIndexes() { const c = get(false); const n = c ? c.indexes.length : 0; if (c) c.indexes = c.indexes.slice(0, 1); return { nIndexesWas: n, msg: "non-_id indexes dropped for collection", ok: 1 }; },
      drop() { const d = server.dbState(db); const had = !!d.colls[name]; delete d.colls[name]; return had; },
      renameCollection(nn) { const d = server.dbState(db); d.colls[nn] = d.colls[name]; delete d.colls[name]; return { ok: 1 }; },
      stats() {
        const c = get(false) || { docs: [], indexes: [] };
        const size = c.docs.reduce((s, d) => s + JSON.stringify(flat(d)).length + 16, 0);
        return { ns: db + "." + name, count: c.docs.length, size, avgObjSize: c.docs.length ? Math.round(size / c.docs.length) : 0, storageSize: Math.max(4096, Math.ceil(size / 4096) * 4096), nindexes: c.indexes.length, totalIndexSize: c.indexes.length * 4096, indexSizes: Object.fromEntries(c.indexes.map(i => [i.name, 4096])), ok: 1 };
      },
      dataSize() { return C.stats().size; },
      totalIndexSize() { return C.stats().totalIndexSize; },
      storageSize() { return C.stats().storageSize; },
      explain(mode) { return { find: (f) => explainFind(server, db, name, f, null, mode || "queryPlanner") }; },
      validate() { const c = get(false); return { ns: db + "." + name, nrecords: c ? c.docs.length : 0, valid: true, ok: 1 }; },
    });
    function upd(filter, update, opts, multi) {
      const c = get(true);
      let idx = matchIdx(c, filter);
      if (!multi) idx = idx.slice(0, 1);
      if (!idx.length && opts.upsert) {
        const base = {}; for (const [k, v] of Object.entries(filter || {})) if (!k.startsWith("$") && (typeof v !== "object" || v instanceof ObjectId || v instanceof Date || v === null)) base[k] = clone(v);
        const doc = Object.assign({ _id: new ObjectId() }, base);
        const u = Object.assign({}, update); if (u.$setOnInsert) { u.$set = Object.assign({}, u.$set || {}, u.$setOnInsert); delete u.$setOnInsert; }
        applyUpdate(doc, u, opts); validate(c, doc); checkUnique(c, doc); c.docs.push(doc);
        return { acknowledged: true, insertedId: doc._id, matchedCount: 0, modifiedCount: 0, upsertedCount: 1 };
      }
      let mod = 0;
      const u = Object.assign({}, update); delete u.$setOnInsert;
      for (const i of idx) {
        const d = clone(c.docs[i]);
        if (applyUpdate(d, u, opts)) { validate(c, d); checkUnique(c, d, c.docs[i]); c.docs[i] = d; mod++; }
      }
      return { acknowledged: true, insertedId: null, matchedCount: idx.length, modifiedCount: mod, upsertedCount: 0 };
    }
  }

  class ArrayCursor {
    constructor(a) { this.a = a; }
    toArray() { return this.a; }
    forEach(fn) { this.a.forEach(fn); }
    map(fn) { return this.a.map(fn); }
    pretty() { return this; }
    hasNext() { return this.a.length > 0; }
    next() { return this.a.shift() || null; }
    itcount() { return this.a.length; }
    __print() { return this.a.length ? fmt(this.a.slice(0, 20), 0) + (this.a.length > 20 ? "\nType \"it\" for more" : "") : ""; }
  }
  Object.setPrototypeOf(ArrayCursor.prototype, Cursor.prototype);

  // ---------- db object ----------
  function makeDb(server, dbname, session) {
    const cache = {};
    const api = {
      getName: () => dbname,
      getCollection: n => cache[n] || (cache[n] = new Collection(server, dbname, n)),
      getCollectionNames: () => Object.keys(server.dbState(dbname).colls).sort(),
      getCollectionInfos: () => Object.entries(server.dbState(dbname).colls).map(([n, c]) => ({ name: n, type: "collection", options: c.validator ? Object.assign({ validator: c.validator }, c.options) : {} })),
      createCollection(n, opts) {
        const d = server.dbState(dbname);
        if (d.colls[n]) throw new MongoServerError(`Collection ${dbname}.${n} already exists.`, 48);
        const c = server.coll(dbname, n, true); opts = opts || {};
        if (opts.validator) c.validator = opts.validator;
        if (opts.validationAction) c.options.validationAction = opts.validationAction;
        if (opts.validationLevel) c.options.validationLevel = opts.validationLevel;
        if (opts.capped) Object.assign(c.options, { capped: true, size: opts.size, max: opts.max });
        return { ok: 1 };
      },
      runCommand(cmd) {
        if (cmd.collMod) { const c = server.coll(dbname, cmd.collMod); if (!c) throw new MongoServerError("ns does not exist", 26); if (cmd.validator) c.validator = cmd.validator; if (cmd.validationAction) c.options.validationAction = cmd.validationAction; if (cmd.validationLevel) c.options.validationLevel = cmd.validationLevel; return { ok: 1 }; }
        if (cmd.ping) return { ok: 1 };
        if (cmd.dbStats) return api.stats();
        if (cmd.collStats) return api.getCollection(cmd.collStats).stats();
        if (cmd.serverStatus) return api.serverStatus();
        return { ok: 1, note: "command accepted by the teaching shell" };
      },
      adminCommand(cmd) { return api.runCommand(cmd); },
      stats() {
        const cs = Object.keys(server.dbState(dbname).colls);
        const st = cs.map(n => api.getCollection(n).stats());
        return { db: dbname, collections: cs.length, views: 0, objects: st.reduce((s, x) => s + x.count, 0), avgObjSize: st.length ? Math.round(st.reduce((s, x) => s + x.size, 0) / Math.max(1, st.reduce((s, x) => s + x.count, 0))) : 0, dataSize: st.reduce((s, x) => s + x.size, 0), storageSize: st.reduce((s, x) => s + x.storageSize, 0), indexes: st.reduce((s, x) => s + x.nindexes, 0), indexSize: st.reduce((s, x) => s + x.totalIndexSize, 0), ok: 1 };
      },
      serverStatus: () => ({ host: "localhost:27017", version: "7.0.14", process: "mongod", uptime: 3600, connections: { current: 3, available: 838857 }, ok: 1 }),
      version: () => "7.0.14",
      dropDatabase() { delete server.dbs[dbname]; return { ok: 1, dropped: dbname }; },
      createUser(u) { server.users.push({ db: dbname, user: u.user, roles: u.roles || [] }); return { ok: 1 }; },
      updateUser(n, u) { const x = server.users.find(z => z.user === n && z.db === dbname); if (x && u.roles) x.roles = u.roles; return { ok: 1 }; },
      dropUser(n) { server.users = server.users.filter(z => !(z.user === n && z.db === dbname)); return true; },
      getUsers() { return { users: server.users.filter(z => z.db === dbname).map(z => ({ _id: dbname + "." + z.user, user: z.user, db: dbname, roles: z.roles })), ok: 1 }; },
      getUser(n) { const z = server.users.find(z => z.user === n && z.db === dbname); return z ? { _id: dbname + "." + z.user, user: z.user, db: dbname, roles: z.roles } : null; },
      createRole(r) { (server.roles = server.roles || []).push(Object.assign({ db: dbname }, r)); return { ok: 1 }; },
      grantRolesToUser(n, roles) { const x = server.users.find(z => z.user === n && z.db === dbname); if (x) x.roles = x.roles.concat(roles); return { ok: 1 }; },
      revokeRolesFromUser(n, roles) { const x = server.users.find(z => z.user === n && z.db === dbname); if (x) x.roles = x.roles.filter(r => !roles.some(q => JSON.stringify(q) === JSON.stringify(r))); return { ok: 1 }; },
      getRoles() { return (server.roles || []).filter(r => r.db === dbname); },
      getSiblingDB: n => makeDb(server, n, session),
      getMongo: () => mongo(server),
      auth: () => ({ ok: 1 }),
      currentOp: () => ({ inprog: [], ok: 1 }),
      setProfilingLevel: (l, o) => ({ was: server.prof || 0, slowms: (o && o.slowms) || 100, ok: 1, _set: (server.prof = l) }),
      getProfilingStatus: () => ({ was: server.prof || 0, slowms: 100, sampleRate: 1, ok: 1 }),
    };
    return new Proxy(api, { get(t, k) { if (k in t || typeof k === "symbol") return t[k]; if (k === "then" || k === "toJSON") return undefined; return t.getCollection(k); } });
  }
  function mongo(server) {
    return {
      startSession() {
        const s = {
          getDatabase: n => makeDb(server, n, s),
          startTransaction() { if (server.txn) throw new MongoServerError("Transaction already in progress", 256); server.txn = JSON.stringify(Object.entries(server.dbs).map(([n, d]) => [n, Object.entries(d.colls).map(([cn, c]) => [cn, c.docs.map(flat), c])])); server.txnSnap = snapshot(server); },
          commitTransaction() { if (!server.txnSnap) throw new MongoServerError("No transaction started", 251); server.txnSnap = null; server.txn = null; },
          abortTransaction() { if (!server.txnSnap) throw new MongoServerError("No transaction started", 251); restore(server, server.txnSnap); server.txnSnap = null; server.txn = null; },
          endSession() { },
          withTransaction(fn) { s.startTransaction(); try { fn(s); s.commitTransaction(); } catch (e) { s.abortTransaction(); throw e; } },
        };
        return s;
      },
      getDBNames: () => Object.keys(server.dbs),
      getDB: n => makeDb(server, n),
    };
  }
  function snapshot(server) { const o = {}; for (const [n, d] of Object.entries(server.dbs)) { o[n] = {}; for (const [cn, c] of Object.entries(d.colls)) o[n][cn] = { docs: clone(c.docs), indexes: clone(c.indexes), validator: c.validator, options: Object.assign({}, c.options) }; } return o; }
  function restore(server, snap) { server.dbs = {}; for (const [n, cs] of Object.entries(snap)) { server.dbs[n] = { colls: {} }; for (const [cn, c] of Object.entries(cs)) server.dbs[n].colls[cn] = c; } }

  // ---------- running a script ----------
  // Splits the source into top-level statements (brackets, strings and comments respected).
  function splitStatements(src) {
    const out = []; let cur = "", depth = 0, i = 0, q = null;
    while (i < src.length) {
      const ch = src[i], nx = src[i + 1];
      if (q) { cur += ch; if (ch === "\\") { cur += nx || ""; i += 2; continue; } if (ch === q) q = null; i++; continue; }
      if (ch === "/" && nx === "/") { const e = src.indexOf("\n", i); const stop = e < 0 ? src.length : e; cur += src.slice(i, stop); i = stop; continue; }
      if (ch === "/" && nx === "*") { const e = src.indexOf("*/", i + 2); const stop = e < 0 ? src.length : e + 2; cur += src.slice(i, stop); i = stop; continue; }
      if (ch === "'" || ch === '"' || ch === "`") { q = ch; cur += ch; i++; continue; }
      if ("([{".includes(ch)) depth++;
      if (")]}".includes(ch)) depth--;
      if (depth === 0 && (ch === ";" || ch === "\n")) {
        // a newline ends a statement only if the next non-space text does not continue it (".sort(", ")", etc.)
        if (ch === "\n") {
          const rest = src.slice(i + 1).replace(/^\s*(\/\/[^\n]*\n\s*)*/, "");
          if (/^[.?:+\-*/&|,)\]}]/.test(rest) || /[=+\-*/&|,(?:{[]\s*$/.test(cur.replace(/\/\/[^\n]*$/, "").trimEnd())) { cur += ch; i++; continue; }
        }
        if (cur.trim()) out.push(cur.trim());
        cur = ""; i++; continue;
      }
      cur += ch; i++;
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(s => s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").trim());
  }

  function Shell(opts) {
    opts = opts || {};
    const server = new Server();
    const out = [];
    const log = (s, cls) => out.push({ text: String(s), cls: cls || "" });
    const ctx = {
      ObjectId: h => new ObjectId(h), ISODate: s => s ? new Date(s) : new Date(Date.UTC(2026, 11, 16, 9, 0, 0)), NumberInt: n => Number(n), NumberLong: n => Number(n), NumberDecimal: n => Number(n), Int32: n => Number(n), Double: n => Number(n),
      print: (...a) => { log(a.map(show).join(" ")); }, printjson: v => { log(fmt(v, 0)); }, console: { log: (...a) => { log(a.map(show).join(" ")); } },
      Date: Date, Math: Math, JSON: JSON, Array: Array, Object: Object, String: String, Number: Number, RegExp: RegExp, parseInt, parseFloat, isNaN,
      sleep: () => null, Mongo: () => mongo(server), UUID: () => "3b241101-e2bb-4255-8caf-4136c566a962",
    };
    let db = makeDb(server, server.cur);
    const special = line => {
      let m;
      if ((m = /^use\s+([\w-]+)\s*;?$/.exec(line))) { server.cur = m[1]; db = makeDb(server, m[1]); server.dbState(m[1]); return `switched to db ${m[1]}`; }
      if (/^show\s+(dbs|databases)\s*;?$/.test(line)) {
        const names = Object.keys(server.dbs).filter(n => Object.keys(server.dbs[n].colls).length);
        const all = ["admin", "config", "local"].concat(names.filter(n => !["admin", "config", "local"].includes(n))).sort();
        return all.map(n => (n + "        ").slice(0, Math.max(8, n.length + 1)).padEnd(14) + (["admin", "config", "local"].includes(n) ? (n === "config" ? "  108.00 KiB" : n === "admin" ? "   40.00 KiB" : "   72.00 KiB") : "   " + (Math.max(8, Math.round(makeDb(server, n).stats().dataSize / 1024 * 10) / 10 + 8)).toFixed(2) + " KiB")).join("\n");
      }
      if (/^show\s+(collections|tables)\s*;?$/.test(line)) return db.getCollectionNames().join("\n");
      if (/^show\s+users\s*;?$/.test(line)) return fmt(db.getUsers().users, 0);
      if (/^show\s+roles\s*;?$/.test(line)) return fmt(db.getRoles(), 0);
      if (/^it\s*;?$/.test(line)) return "no cursor";
      return null;
    };
    function exec(stmt) {
      const sp = special(stmt.trim());
      if (sp !== null) { if (sp) log(sp); return; }
      let code = stmt.replace(/;\s*$/, "");
      // declarations persist between statements
      const decl = /^(?:const|let|var)\s+([\s\S]*)$/.exec(code);
      const names = [];
      if (decl) {
        code = decl[1];
        const m1 = /^\{([^}]*)\}\s*=/.exec(code), m2 = /^\[([^\]]*)\]\s*=/.exec(code);
        if (m1) m1[1].split(",").forEach(x => names.push(x.split(":").pop().split("=")[0].trim()));
        else if (m2) m2[1].split(",").forEach(x => names.push(x.split("=")[0].trim()));
        else code.split(/,(?![^([{]*[)\]}])/).forEach(p => names.push(p.split("=")[0].trim()));
        names.filter(Boolean).forEach(n => { if (!(n in ctx)) ctx[n] = undefined; });
        if (m1 || m2) code = "(" + code + ")";
      }
      const fnDecl = /^function\s+([\w$]+)/.exec(code);
      if (fnDecl) { if (!(fnDecl[1] in ctx)) ctx[fnDecl[1]] = undefined; code = fnDecl[1] + " = " + code; }
      const env = new Proxy(ctx, { has: (t, k) => k !== "undefined" && (k in t || k === "db"), get: (t, k) => k === "db" ? db : t[k], set: (t, k, v) => { if (k === "db") db = v; else t[k] = v; return true; } });
      let fn, isExpr = !decl;
      try { fn = new Function("__env", "with (__env) { return (" + code + "\n); }"); }
      catch (e) { isExpr = false; fn = new Function("__env", "with (__env) { " + code + "\n }"); }
      const v = fn(env);
      if (isExpr && !fnDecl && v !== undefined) { const s = v instanceof Cursor ? v.__print() : show(v); if (s !== "") log(s); }
    }
    return {
      server,
      run(src, echo) {
        out.length = 0;
        for (const st of splitStatements(src)) {
          if (echo) log(server.cur + "> " + st.split("\n").join("\n... "), "cmd");
          try { exec(st); }
          catch (e) {
            const nm = e && e.name === "MongoServerError" ? "MongoServerError" : (e && e.name) || "Error";
            log(`${nm}: ${e && e.message}` + (e && e.details ? "\n  " + e.details.join("\n  ") : ""), "err");
            if (opts.stopOnError) break;
          }
        }
        return out.slice();
      },
      get db() { return db; },
    };
  }
  return { Shell, ObjectId, fmt, splitStatements, resetIds: () => { oidCounter = 0; } };
});
