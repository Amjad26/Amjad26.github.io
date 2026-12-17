/* adbms.js: Advanced Database Management Systems labs, part 1: SQL to MongoDB, document modelling,
 polymorphism, aggregation, explain() plans, schema validation, access control, views and triggers.
 Original code for amjad26.github.io. */
(function () {
 "use strict";
 var LT = window.LT, h = LT.h, esc = LT.esc;
 LT.css("adbms", [
  ".lt-ad-pages{display:flex;flex-wrap:wrap;gap:.5rem;margin:.4rem 0 .6rem}",
  ".lt-ad-page{border:1.5px solid var(--line);border-radius:8px;padding:.3rem .4rem;background:var(--code-bg,var(--ink));transition:border-color .3s,box-shadow .3s}",
  ".lt-ad-page>small{display:block;font-size:.68rem;color:var(--paper-dim);font-family:var(--mono);margin-bottom:.2rem}",
  ".lt-ad-page .lt-cells{margin:0;gap:.2rem;flex-wrap:nowrap}.lt-ad-page .lt-cell{min-width:2.1rem;padding:.2rem .3rem}",
  ".lt-ad-page.rd{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 30%,transparent)}",
  ".lt-ad-page.wr{border-color:var(--rose);box-shadow:0 0 0 2px color-mix(in srgb,var(--rose) 30%,transparent)}",
  ".lt-ad-page.ov{border-style:dashed}",
  ".lt-ad-chain{display:flex;align-items:center;gap:.3rem;flex-wrap:wrap}",
  ".lt-ad-k{font-family:var(--mono);font-size:.8rem;color:var(--paper-dim)}",
  ".lt-ad-code{font-family:var(--mono);font-size:.82rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;white-space:pre;overflow-x:auto;margin:.3rem 0 .6rem;line-height:1.4}",
  ".lt-ad-code b{color:var(--accent);font-weight:600}.lt-ad-code i{color:var(--teal);font-style:normal}.lt-ad-code u{color:var(--rose);text-decoration:none}",
  ".lt-ad-code .dim{color:var(--paper-dim)}.lt-ad-code .hi{background:color-mix(in srgb,var(--accent) 22%,transparent);border-radius:3px}",
  ".lt-ad-meter{height:.8rem;border-radius:5px;background:var(--line);overflow:hidden;margin:.3rem 0;max-width:30rem}",
  ".lt-ad-meter i{display:block;height:100%;background:var(--teal);transition:width .4s}.lt-ad-meter.bad i{background:var(--rose)}",
  ".lt-ad-log{list-style:none;padding:0;margin:.3rem 0;font-family:var(--mono);font-size:.8rem}",
  ".lt-ad-log li{padding:.15rem .5rem;border-left:3px solid var(--line);cursor:pointer}",
  ".lt-ad-log li.on{border-left-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}",
  ".lt-ad-log li.cut{border-left-color:var(--rose)}.lt-ad-log li.after{opacity:.4}.lt-ad-log li.w{border-left-color:var(--teal)}",
  ".lt-ad-arrow{fill:var(--paper-dim)}.lt-ad-arrow.bad{fill:var(--rose)}",
  ".lt-ad-tl td.t{text-align:center}",
  ".lt-ad-node rect{fill:var(--ink);stroke:var(--paper-dim);stroke-width:1.4}.lt-ad-node.on rect{stroke:var(--accent);stroke-width:2.4}",
  ".lt-ad-node.new rect{stroke:var(--teal);stroke-width:2.4}.lt-ad-node.bad rect{stroke:var(--rose)}",
  ".lt-ad-node line{stroke:var(--line)}",
  ".lt-ad-chunks{display:flex;gap:.6rem;flex-wrap:wrap}.lt-ad-shard{flex:1 1 9rem;border:1px solid var(--line);border-radius:8px;padding:.4rem;background:var(--code-bg,var(--ink))}",
  ".lt-ad-shard h5{margin:0 0 .3rem;font-size:.82rem}.lt-ad-shard .lt-pill{font-size:.7rem}",
  ".lt-ad-mx td{text-align:center}.lt-ad-mx td:first-child{text-align:left}",
  ".lt-ad-mx td.y{color:var(--teal);font-weight:700}.lt-ad-mx td.n{color:var(--rose)}"
 ].join("\n"));

 /* ---------- shared helpers ---------- */
 function key(k) { return /^[A-Za-z_$][\w$]*$/.test(k) ? k : '"' + k + '"'; }
 // print a value the way mongosh shows code (q = '"') or output (q = "'")
 function ms(v, q, ind) {
  q = q || '"'; ind = ind || "";
  if (v === null || v === undefined) return "null";
  if (v instanceof RegExp) return String(v);
  if (typeof v === "string") return q + v.replace(/\\/g, "\\\\").split(q).join("\\" + q) + q;
  if (typeof v === "number") return String(+v.toFixed(6));
  if (typeof v !== "object") return String(v);
  var arr = Array.isArray(v);
  var items = arr ? v.map(function (x) { return ms(x, q, ind + "  "); }) : Object.keys(v).map(function (k) { return key(k) + ": " + ms(v[k], q, ind + "  "); });
  var o = arr ? "[" : "{", c = arr ? "]" : "}";
  if (!items.length) return o + c;
  var one = o + " " + items.join(", ") + " " + c;
  if (one.length + ind.length <= 74 && one.indexOf("\n") < 0) return one;
  return o + "\n" + items.map(function (s) { return ind + "  " + s; }).join(",\n") + "\n" + ind + c;
 }
 function mo(v) {
  if (v && typeof v === "object" && !Array.isArray(v) && "_id" in v && Object.keys(v)[0] !== "_id") { var o = { _id: v._id }; Object.keys(v).forEach(function (k) { o[k] = v[k]; }); v = o; }
  return ms(v, "'");
 }
 function pills(list, cur, on) {
  var row = h("div.lt-acts");
  list.forEach(function (p, i) {
   var b = LT.btn(p.name || p, function () { [].forEach.call(row.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); on(i); });
   if (i === cur) b.classList.add("on");
   row.appendChild(b);
  });
  return row;
 }
 function clone(o) { return JSON.parse(JSON.stringify(o)); }
 function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
 function codeBox(html) { return h("div.lt-ad-code", { html: html }); }
 // relaxed JSON: unquoted keys, single quotes, /regex/ literals, trailing commas
 function rjson(s) {
  var out = "", i = 0, n = s.length, last = "";
  while (i < n) {
   var c = s[i];
   if (c === '"' || c === "'") {
    var j = i + 1, str = "";
    while (j < n && s[j] !== c) { if (s[j] === "\\") { str += s[j + 1]; j += 2; } else str += s[j++]; }
    if (j >= n) throw new Error("a text value is missing its closing quote");
    out += JSON.stringify(str); i = j + 1; last = "v";
   } else if (/[A-Za-z_$]/.test(c)) {
    var w = /^[A-Za-z_$][\w$.]*/.exec(s.slice(i))[0]; i += w.length;
    var dm = /^\s*\(\s*(["'])([^"']*)\1\s*\)/.exec(s.slice(i));
    if (/^\s*:/.test(s.slice(i))) out += JSON.stringify(w);
    else if (w === "new") { last = ""; continue; }
    else if ((w === "ISODate" || w === "Date") && dm) { out += JSON.stringify({ $date: dm[2] }); i += dm[0].length; }
    else if (/^(true|false|null)$/.test(w)) out += w;
    else throw new Error("unknown word " + w + " (put text values in quotes)");
    last = "v";
   } else if (c === "/" && /[:,\[]$/.test(out.replace(/\s+$/, ""))) {
    var m = /^\/((?:\\.|[^\/\\])+)\/([gimsuy]*)/.exec(s.slice(i));
    if (!m) throw new Error("a /pattern/ is not closed");
    out += JSON.stringify({ $regex: m[1], $options: m[2] }); i += m[0].length;
   } else if (c === ",") { if (!/^,\s*[}\]]/.test(s.slice(i))) out += c; i++; }
   else { out += c; i++; }
  }
  try { return JSON.parse(out); } catch (e) { throw new Error("check the brackets and commas (" + e.message.replace(/^JSON\.parse: /, "").replace(/ in JSON.*$/, "") + ")"); }
 }
 // turn {$regex, $options} objects back into RegExp for mingo
 function reify(v) {
  if (Array.isArray(v)) return v.map(reify);
  if (v && typeof v === "object") {
   if (typeof v.$regex === "string" && Object.keys(v).every(function (k) { return k === "$regex" || k === "$options"; })) return { $regex: new RegExp(v.$regex, v.$options || "") };
   var o = {}; Object.keys(v).forEach(function (k) { o[k] = reify(v[k]); }); return o;
  }
  return v;
 }
 function mingo() { return LT.script("vendor/mingo.js").then(function () { if (!window.mingo) throw new Error("mingo missing"); return window.mingo; }); }
 // approximate BSON size of a value (bytes), following the BSON layout
 function bson(v) {
  if (v === null || v === undefined) return 0;
  if (typeof v === "boolean") return 1;
  if (typeof v === "number") return Number.isInteger(v) && Math.abs(v) < 2147483648 ? 4 : 8;
  if (typeof v === "string") return 5 + (window.TextEncoder ? new TextEncoder().encode(v).length : v.length);
  var n = 5;
  Object.keys(v).forEach(function (k) { n += 2 + k.length + bson(v[k]); });
  return n;
 }

 /* ---------- SQL to MongoDB translator ---------- */
 var AGG = /^(COUNT|SUM|AVG|MIN|MAX)$/i;
 function sqlParse(src) {
  var toks = [], re = /\s*(>=|<=|<>|!=|[(),*=<>;]|'(?:[^']|'')*'|-?\d+(?:\.\d+)?|[A-Za-z_][\w.]*)/y, m, p = 0;
  src = src.trim();
  while (p < src.length) {
   re.lastIndex = p; m = re.exec(src);
   if (!m) throw new Error("I do not understand the text near: " + src.slice(p, p + 15));
   if (m[1] !== ";") toks.push(m[1]);
   p = re.lastIndex; if (/^\s*$/.test(src.slice(p))) break;
  }
  var i = 0;
  function peek(w) { return toks[i] && (w ? toks[i].toUpperCase() === w : true); }
  function take(w) { if (!peek(w)) throw new Error("expected " + w + (toks[i] ? " but found " + toks[i] : " at the end")); return toks[i++]; }
  function ident() { var t = toks[i]; if (!t || !/^[A-Za-z_][\w.]*$/.test(t) || /^(FROM|WHERE|GROUP|ORDER|LIMIT|AND|OR|HAVING)$/i.test(t)) throw new Error("expected a column name" + (t ? " but found " + t : "")); i++; return t; }
  function lit() {
   var t = toks[i++];
   if (t == null) throw new Error("a value is missing at the end");
   if (/^'/.test(t)) return t.slice(1, -1).replace(/''/g, "'");
   if (/^-?\d/.test(t)) return +t;
   throw new Error("expected a number or a 'text' value but found " + t);
  }
  function aggOrCol() {
   if (toks[i + 1] === "(" && AGG.test(toks[i])) {
    var f = toks[i].toUpperCase(); i += 2;
    var arg = peek() && toks[i] === "*" ? (i++, "*") : ident();
    take(")");
    if (arg === "*" && f !== "COUNT") throw new Error(f + "(*) is not allowed: name a column");
    if (f === "COUNT" && arg !== "*") throw new Error("use COUNT(*) in this tool");
    return { agg: f, arg: arg, text: f + "(" + arg + ")" };
   }
   return { col: ident() };
  }
  function prim() {
   if (toks[i] === "(") { i++; var e = orE(); take(")"); return e; }
   var L = aggOrCol(), t = (toks[i] || "").toUpperCase();
   if (t === "NOT" && /^(IN|LIKE)$/i.test(toks[i + 1] || "")) { i++; t = "NOT " + toks[i].toUpperCase(); }
   if (t === "IN" || t === "NOT IN") { i++; take("("); var vs = [lit()]; while (toks[i] === ",") { i++; vs.push(lit()); } take(")"); return { t: "cmp", L: L, op: t === "IN" ? "in" : "nin", v: vs }; }
   if (t === "LIKE" || t === "NOT LIKE") { i++; var pat = lit(); if (typeof pat !== "string") throw new Error("LIKE needs a 'pattern' in quotes"); return { t: "cmp", L: L, op: t === "LIKE" ? "like" : "nlike", v: pat }; }
   if (t === "BETWEEN") { i++; var a = lit(); take("AND"); return { t: "cmp", L: L, op: "between", v: [a, lit()] }; }
   var op = toks[i++];
   if (!/^(=|!=|<>|<|>|<=|>=)$/.test(op || "")) throw new Error("expected a comparison like = or > after " + (L.col || L.text));
   return { t: "cmp", L: L, op: op === "<>" ? "!=" : op, v: lit() };
  }
  function andE() { var k = [prim()]; while (peek("AND")) { i++; k.push(prim()); } return k.length > 1 ? { t: "and", k: k } : k[0]; }
  function orE() { var k = [andE()]; while (peek("OR")) { i++; k.push(andE()); } return k.length > 1 ? { t: "or", k: k } : k[0]; }
  var q = { cols: [] };
  take("SELECT");
  if (toks[i] === "*") { i++; q.star = true; }
  else do {
   if (q.cols.length) i++;
   var c = aggOrCol();
   if (peek("AS")) { i++; c.as = ident(); }
   q.cols.push(c);
  } while (toks[i] === ",");
  take("FROM"); q.from = ident();
  if (toks[i] === "," || /^(JOIN|INNER|LEFT|RIGHT|NATURAL)$/i.test(toks[i] || "") || /^JOIN$/i.test(toks[i + 1] || "")) throw new Error("joins are not part of this tool (MongoDB uses $lookup for them)");
  if (peek("WHERE")) { i++; q.where = orE(); }
  if (peek("GROUP")) { i++; take("BY"); q.group = ident(); }
  if (peek("HAVING")) { i++; if (!q.group) throw new Error("HAVING needs GROUP BY"); q.having = orE(); }
  if (peek("ORDER")) { i++; take("BY"); q.order = []; do { if (q.order.length) i++; var o = aggOrCol(); var d = 1; if (peek("DESC")) { i++; d = -1; } else if (peek("ASC")) i++; q.order.push({ L: o, d: d }); } while (toks[i] === ","); }
  if (peek("LIMIT")) { i++; q.limit = lit(); if (typeof q.limit !== "number" || q.limit < 0) throw new Error("LIMIT needs a whole number"); }
  if (i < toks.length) throw new Error(peek("JOIN") ? "joins are not part of this tool (MongoDB uses $lookup for them)" : "unexpected " + toks[i]);
  return q;
 }
 function likeRe(p) {
  var r = "^" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$";
  return new RegExp(r.replace(/^\^\.\*/, "").replace(/\.\*\$$/, "") || ".*");
 }
 function cmpV(a, op, v) {
  if (a === undefined || a === null) return false;
  switch (op) {
   case "=": return a === v; case "!=": return a !== v; case "<": return a < v; case ">": return a > v;
   case "<=": return a <= v; case ">=": return a >= v; case "in": return v.indexOf(a) >= 0; case "nin": return v.indexOf(a) < 0;
   case "like": return likeRe(v).test(String(a)); case "nlike": return !likeRe(v).test(String(a));
   case "between": return a >= v[0] && a <= v[1];
  }
 }
 function sqlEval(n, row, nameOf) {
  if (n.t === "and") return n.k.every(function (x) { return sqlEval(x, row, nameOf); });
  if (n.t === "or") return n.k.some(function (x) { return sqlEval(x, row, nameOf); });
  return cmpV(row[nameOf(n.L)], n.op, n.v);
 }
 function mFilter(n, nameOf) {
  if (n.t === "or") return { $or: n.k.map(function (x) { return mFilter(x, nameOf); }) };
  if (n.t === "and") {
   var parts = n.k.map(function (x) { return mFilter(x, nameOf); }), out = {}, ok = true;
   parts.forEach(function (p) {
    Object.keys(p).forEach(function (k) {
     if (!(k in out)) out[k] = p[k];
     else if (k[0] !== "$" && isOps(out[k]) && isOps(p[k]) && !Object.keys(p[k]).some(function (o) { return o in out[k]; })) Object.assign(out[k], p[k]);
     else ok = false;
    });
   });
   return ok ? out : { $and: parts };
  }
  var f = nameOf(n.L), o = {};
  var M = { "!=": "$ne", "<": "$lt", ">": "$gt", "<=": "$lte", ">=": "$gte", "in": "$in", "nin": "$nin" };
  if (n.op === "=") o[f] = n.v;
  else if (n.op === "like") o[f] = likeRe(n.v);
  else if (n.op === "nlike") o[f] = { $not: likeRe(n.v) };
  else if (n.op === "between") o[f] = { $gte: n.v[0], $lte: n.v[1] };
  else { o[f] = {}; o[f][M[n.op]] = n.v; }
  return o;
 }
 function isOps(v) { return v && typeof v === "object" && !(v instanceof RegExp) && !Array.isArray(v) && Object.keys(v).every(function (k) { return k[0] === "$"; }); }

 function sqlRun(q, tables) {
  var rows = tables[q.from];
  if (!rows) throw new Error("there is no table called " + q.from + ". Tables here: " + Object.keys(tables).join(", "));
  var cols = Object.keys(rows[0] || {});
  function chk(c) { if (cols.indexOf(c) < 0) throw new Error("table " + q.from + " has no column " + c); return c; }
  var aggs = q.cols.filter(function (c) { return c.agg; }), grouped = q.group || aggs.length;
  q.cols.forEach(function (c) { if (c.col) chk(c.col); if (c.agg && c.arg !== "*") chk(c.arg); });
  if (q.group) chk(q.group);
  var alias = function (c) { return c.as || (c.agg === "COUNT" ? "count" : c.agg.toLowerCase() + "_" + c.arg); };
  function nameOf(L) {
   if (L.agg) { var m = q.cols.filter(function (c) { return c.agg === L.agg && c.arg === L.arg; })[0]; if (!m) throw new Error("put " + L.text + " in the SELECT list too"); return alias(m); }
   if (grouped) { if (L.col === q.group) return "_id"; var a = q.cols.filter(function (c) { return c.as === L.col; })[0]; if (a) return alias(a); throw new Error(L.col + " is not the GROUP BY column or a named total"); }
   return chk(L.col);
  }
  var wName = function (L) { if (L.agg) throw new Error("use HAVING (not WHERE) to filter on " + L.text); return chk(L.col); };
  var data = rows.filter(function (r) { return !q.where || sqlEval(q.where, r, wName); });
  var head, out, res = { cols: cols };
  if (grouped) {
   q.cols.forEach(function (c) { if (c.col && c.col !== q.group) throw new Error(c.col + " must be the GROUP BY column or inside COUNT, SUM, AVG, MIN or MAX"); });
   var groups = {}, order = [];
   data.forEach(function (r) { var k = q.group ? JSON.stringify(r[q.group]) : "all"; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(r); });
   if (!q.group && !order.length) { groups.all = []; order.push("all"); }
   var g = order.map(function (k) {
    var rs = groups[k], o = { _id: q.group ? rs[0][q.group] : null };
    aggs.forEach(function (c) {
     var vals = rs.map(function (r) { return r[c.arg]; }).filter(function (x) { return typeof x === "number"; });
     o[alias(c)] = c.agg === "COUNT" ? rs.length : c.agg === "SUM" ? vals.reduce(function (a, b) { return a + b; }, 0) : !vals.length ? null : c.agg === "AVG" ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : c.agg === "MIN" ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
    });
    return o;
   });
   if (q.having) g = g.filter(function (o) { return sqlEval(q.having, o, nameOf); });
   out = g; head = q.cols.map(function (c) { return c.col ? [c.col, "_id"] : [c.as || c.text, alias(c)]; });
  } else {
   out = data.slice();
   head = (q.star ? cols : q.cols.map(function (c) { if (c.as) throw new Error("AS is only used with COUNT, SUM, AVG, MIN or MAX here"); return c.col; })).map(function (c) { return [c, c]; });
  }
  if (q.order) {
   var keys = q.order.map(function (o) { return { k: nameOf(o.L), d: o.d }; });
   out.sort(function (a, b) { for (var i = 0; i < keys.length; i++) { var x = a[keys[i].k], y = b[keys[i].k]; if (x !== y) return (x < y ? -1 : 1) * keys[i].d; } return 0; });
  }
  if (q.limit != null) out = out.slice(0, q.limit);
  res.head = head; res.rows = out.map(function (o) { return head.map(function (hd) { return o[hd[1]]; }); });
  // MongoDB form
  var filter = q.where ? mFilter(q.where, wName) : {};
  var coll = "db." + q.from;
  if (!grouped) {
   var proj = null;
   if (!q.star) { proj = { _id: 0 }; head.forEach(function (hd) { proj[hd[0]] = 1; }); }
   var sort = null; if (q.order) { sort = {}; q.order.forEach(function (o) { sort[nameOf(o.L)] = o.d; }); }
   res.mql = coll + ".find(" + ms(filter) + (proj ? ", " + ms(proj) : "") + ")" + (sort ? ".sort(" + ms(sort) + ")" : "") + (q.limit != null ? ".limit(" + q.limit + ")" : "");
   res.run = function (M) { var c = M.find(rows, filter, proj || undefined); if (sort) c = c.sort(sort); if (q.limit != null) c = c.limit(q.limit); return c.all(); };
  } else if (!q.group && aggs.length === 1 && aggs[0].agg === "COUNT" && !q.having) {
   res.mql = coll + ".countDocuments(" + (q.where ? ms(filter) : "") + ")";
   res.run = function (M) { var o = {}; o[alias(aggs[0])] = M.find(rows, filter).count(); return [o]; };
  } else {
   var grp = { _id: q.group ? "$" + q.group : null };
   aggs.forEach(function (c) { var a = {}; a["$" + c.agg.toLowerCase().replace("count", "sum")] = c.agg === "COUNT" ? 1 : "$" + c.arg; grp[alias(c)] = a; });
   var pipe = [];
   if (q.where) pipe.push({ $match: filter });
   pipe.push({ $group: grp });
   if (q.having) pipe.push({ $match: mFilter(q.having, nameOf) });
   if (q.order) { var s = {}; q.order.forEach(function (o) { s[nameOf(o.L)] = o.d; }); pipe.push({ $sort: s }); }
   if (q.limit != null) pipe.push({ $limit: q.limit });
   res.mql = coll + ".aggregate([\n" + pipe.map(function (st) { return "  " + ms(st, '"', "  "); }).join(",\n") + "\n])";
   res.run = function (M) { return M.aggregate(rows, pipe); };
  }
  return res;
 }
 function normRow(r) { return r.map(function (v) { return typeof v === "number" ? +v.toFixed(6) : v === undefined ? null : v; }); }

 LT.register("sql2mongo", function (el, cfg) {
  var tables = cfg.tables || {}, ta = h("textarea.lt-mono", { rows: 3, spellcheck: "false", "aria-label": "SQL query" });
  var err = LT.err(), mq = codeBox(""), outS = h("div"), outM = h("div"), verdict = h("p.lt-note");
  var tbl = Object.keys(tables).map(function (t) { return t + "(" + Object.keys(tables[t][0] || {}).join(", ") + ")"; }).join(" · ");
  function go() {
   err.textContent = ""; outS.innerHTML = ""; outM.innerHTML = ""; verdict.innerHTML = ""; mq.innerHTML = "";
   var r;
   try { r = sqlRun(sqlParse(ta.value), tables); } catch (e) { err.textContent = "SQL problem: " + e.message; return; }
   mq.innerHTML = esc(r.mql);
   outS.append(LT.table(r.head.map(function (x) { return esc(x[0]); }), r.rows.map(function (row) { return row.map(function (v) { return esc(v === null ? "NULL" : v); }); }), { caption: "SQL result: " + r.rows.length + " row(s)" }));
   mingo().then(function (M) {
    var docs = r.run(M);
    outM.append(h("div.lt-ad-code", { html: esc(docs.length ? docs.map(function (d) { return mo(d); }).join("\n") : "(no documents)") }));
    var mrows = docs.map(function (d) { return normRow(r.head.map(function (hd) { return d[hd[1]]; })); });
    var srows = r.rows.map(normRow), A = JSON.stringify(srows), B = JSON.stringify(mrows);
    var ok = A === B || (!/ORDER/i.test(ta.value) && JSON.stringify(srows.map(JSON.stringify).sort()) === JSON.stringify(mrows.map(JSON.stringify).sort()));
    verdict.innerHTML = ok ? '<b class="lt-good">Same rows.</b> Both queries return ' + docs.length + " result(s)" + (r.head.some(function (x) { return x[1] === "_id"; }) ? " (MongoDB puts the group value in <code>_id</code>)." : ".") : '<b class="lt-badc">The results differ.</b> Look at the two outputs side by side.';
   }, function () { outM.append(LT.note("The MongoDB engine could not load, so only the SQL side ran.")); });
  }
  var presets = cfg.presets || [];
  ta.value = presets[0] || "SELECT * FROM " + Object.keys(tables)[0];
  ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
  el.append(LT.note("Tables: <code>" + esc(tbl) + "</code>. Supported: WHERE (=, !=, &lt;, &gt;, IN, LIKE, BETWEEN, AND, OR), GROUP BY, HAVING, ORDER BY, LIMIT, COUNT(*), SUM, AVG, MIN, MAX."),
   presets.length ? h("div.lt-acts", presets.map(function (p, i) { return LT.btn("Query " + (i + 1), function () { ta.value = p; go(); }, "ghost"); })) : null,
   ta, h("div.lt-acts", LT.btn("Translate and run both", go, "primary")), err,
   h("p.lt-note", "MongoDB version:"), mq, h("div.lt-split", h("div", outS), h("div", h("small.lt-ad-k", "MongoDB result (without _id)"), outM)), verdict);
  go();
 });

 /* ---------- embed vs reference modeller ---------- */
 var MB16 = 16 * 1024 * 1024;
 LT.register("docmodel", function (el, cfg) {
  var one = cfg.one, many = cfg.many, arr = cfg.field || many.name + "s", sub = cfg.sub || one.name, show = cfg.show || "name", ren = cfg.rename;
  var mode = 0, k = 50;
  var modes = [{ name: "Embed " + many.name + "s in " + one.name }, { name: "Copy " + one.name + " into each " + many.name }, { name: "Reference by " + many.fk }];
  var docsBox = h("div"), tradeBox = h("div"), qBox = h("div"), meter = h("div.lt-ad-meter", h("i")), sizeTxt = h("p.lt-note");
  function strip(r, f) { var o = {}; Object.keys(r).forEach(function (x) { if (x !== f) o[x] = r[x]; }); return o; }
  function build() {
   if (mode === 0) return [[one.name, one.rows.map(function (p) { var d = clone(p); d[arr] = many.rows.filter(function (c) { return c[many.fk] === p[one.key]; }).map(function (c) { return strip(c, many.fk); }); return d; })]];
   if (mode === 1) return [[many.name, many.rows.map(function (c) { var d = strip(c, many.fk); d[sub] = clone(one.rows.filter(function (p) { return p[one.key] === c[many.fk]; })[0] || null); return d; })]];
   return [[one.name, one.rows.map(clone)], [many.name, many.rows.map(clone)]];
  }
  function draw() {
   var colls = build(), c0 = many.rows[0], p0 = one.rows.filter(function (p) { return p[one.key] === c0[many.fk]; })[0] || one.rows[0];
   var kids = many.rows.filter(function (c) { return c[many.fk] === p0[one.key]; }).length;
   docsBox.innerHTML = "";
   colls.forEach(function (c) { docsBox.append(h("small.lt-ad-k", "db." + c[0] + " (" + c[1].length + " document" + (c[1].length === 1 ? "" : "s") + ")"), codeBox(esc(c[1].map(function (d) { return mo(d); }).join("\n")))); });
   var nm = ms(c0[show]), pk = ms(p0[one.key]), newName = ms((ren && typeof p0[ren] === "string" ? p0[ren] + " (new)" : "new name"));
   var Q = [
    ["Show one " + many.name + " with its " + one.name,
     ["db." + one.name + ".findOne({ \"" + arr + "." + show + "\": " + nm + " })", "db." + many.name + ".findOne({ " + key(show) + ": " + nm + " })",
      "const s = db." + many.name + ".findOne({ " + key(show) + ": " + nm + " })\ndb." + one.name + ".findOne({ " + key(one.key) + ": s." + many.fk + " })\n// or one aggregate with $lookup"][mode], [1, 1, 2][mode]],
    ["Rename " + one.name + " " + pk,
     ["db." + one.name + ".updateOne({ " + key(one.key) + ": " + pk + " }, { $set: { " + key(ren) + ": " + newName + " } })",
      "db." + many.name + ".updateMany({ \"" + sub + "." + one.key + "\": " + pk + " },\n  { $set: { \"" + sub + "." + ren + "\": " + newName + " } })",
      "db." + one.name + ".updateOne({ " + key(one.key) + ": " + pk + " }, { $set: { " + key(ren) + ": " + newName + " } })"][mode], [1, kids, 1][mode]],
    ["Add a new " + many.name,
     ["db." + one.name + ".updateOne({ " + key(one.key) + ": " + pk + " }, { $push: { " + key(arr) + ": { ... } } })", "db." + many.name + ".insertOne({ ..., " + key(sub) + ": { ...copy of the " + one.name + "... } })", "db." + many.name + ".insertOne({ ..., " + key(many.fk) + ": " + pk + " })"][mode], [1, 1, 1][mode]]
   ];
   qBox.innerHTML = "";
   Q.forEach(function (q) { qBox.append(h("small.lt-ad-k", q[0] + ": " + q[2] + (q[0].indexOf("Show") === 0 ? " read" : " write") + (q[2] === 1 ? "" : "s")), codeBox(esc(q[1]))); });
   var all = []; colls.forEach(function (c) { all = all.concat(c[1]); });
   var biggest = Math.max.apply(null, all.map(bson));
   var dup = mode === 1 ? many.rows.length - new Set(many.rows.map(function (c) { return c[many.fk]; })).size : 0;
   tradeBox.innerHTML = "";
   tradeBox.append(LT.stats([["Collections", colls.length], ["Documents", all.length], ["Extra copies of " + one.name + " data", dup], ["Largest document", biggest + " bytes"]]));
   // growth to the 16 MB limit
   var avgChild = many.rows.reduce(function (s, c) { return s + bson(mode === 0 ? strip(c, many.fk) : c); }, 0) / many.rows.length;
   var base = bson(strip(p0, "")) + 5 + arr.length + 2;
   var size = mode === 0 ? base + k * (avgChild + 2 + String(k - 1).length) : mode === 1 ? bson(build()[0][1][0]) : bson(c0);
   var fit = Math.floor((MB16 - base) / (avgChild + 8));
   meter.firstChild.style.width = Math.min(100, size / MB16 * 100) + "%";
   meter.classList.toggle("bad", size > MB16);
   sizeTxt.innerHTML = mode === 0 ? "With <b>" + k.toLocaleString() + "</b> " + many.name + "s in one " + one.name + ", that document is about <b>" + fmtB(size) + "</b> of the 16 MB limit. " + (size > MB16 ? '<b class="lt-badc">Too big: MongoDB rejects it.</b>' : "About " + fit.toLocaleString() + " would fit.") + " A growing array is the main risk of embedding."
    : "Each document stays about <b>" + fmtB(size) + "</b> however many " + many.name + "s a " + one.name + " has" + (mode === 1 ? ", but every copy of the " + one.name + " must be updated when it changes." : ", but showing both needs two reads or a $lookup.");
  }
  function fmtB(b) { return b < 1024 ? Math.round(b) + " bytes" : b < 1048576 ? LT.fmt(b / 1024, 1) + " KB" : LT.fmt(b / 1048576, 2) + " MB"; }
  var sl = LT.slider(many.name + "s per " + one.name, 0, 6, 0.1, Math.log10(k), function (v) { k = Math.max(1, Math.round(Math.pow(10, v))); draw(); }, function (v) { return Math.max(1, Math.round(Math.pow(10, v))).toLocaleString(); });
  el.append(pills(modes, 0, function (i) { mode = i; draw(); }), h("div.lt-split", h("div", docsBox), h("div", qBox)), tradeBox, h("p.lt-note", "Grow the data:"), sl, meter, sizeTxt);
  draw();
 });

 /* ---------- $lookup step by step ---------- */
 LT.register("lookup", function (el, cfg) {
  var L = cfg.left, R = cfg.right, as = cfg.as || "joined";
  var fieldsL = Object.keys(L.docs.reduce(function (a, d) { return Object.assign(a, d); }, {})), fieldsR = Object.keys(R.docs.reduce(function (a, d) { return Object.assign(a, d); }, {}));
  var lf = cfg.local || fieldsL[0], ff = cfg.foreign || fieldsR[0], unwind = false;
  var code = codeBox(""), left = h("div"), right = h("div"), outB = h("div"), ex = h("div.lt-explain"), stats = h("div");
  function eq(a, b) {
   var A = Array.isArray(a) ? a : [a], B = Array.isArray(b) ? b : [b];
   return A.some(function (x) { return B.some(function (y) { return x !== undefined && y !== undefined && x === y; }); });
  }
  var res = [];
  function compute() { res = L.docs.map(function (d) { return R.docs.map(function (r, j) { return eq(d[lf], r[ff]) ? j : -1; }).filter(function (j) { return j >= 0; }); }); }
  function render(i) {
   var cur = Math.floor(i);
   left.innerHTML = ""; right.innerHTML = ""; outB.innerHTML = "";
   left.append(h("small.lt-ad-k", "db." + L.name + " (input)"), h("div.lt-ad-code", { html: L.docs.map(function (d, j) { return '<span class="' + (j === cur ? "hi" : j > cur ? "dim" : "") + '">' + esc(mo(d)) + "</span>"; }).join("\n") }));
   right.append(h("small.lt-ad-k", "db." + R.name + " (from)"), h("div.lt-ad-code", { html: R.docs.map(function (d, j) { return '<span class="' + (res[cur] && res[cur].indexOf(j) >= 0 ? "hi" : "") + '">' + esc(mo(d)) + "</span>"; }).join("\n") }));
   var out = [];
   for (var j = 0; j <= cur; j++) {
    var d = clone(L.docs[j]), m = res[j].map(function (x) { return R.docs[x]; });
    if (unwind) m.forEach(function (x) { var e = clone(d); e[as] = x; out.push(e); });
    else { d[as] = m; out.push(d); }
   }
   outB.append(h("small.lt-ad-k", "Output so far (" + out.length + " document" + (out.length === 1 ? "" : "s") + ")"), codeBox(esc(out.map(function (d) { return mo(d); }).join("\n") || "(none)")));
   var n = res[cur].length, v = L.docs[cur][lf];
   ex.innerHTML = "Input document " + (cur + 1) + " has <code>" + esc(lf) + ": " + esc(mo(v === undefined ? null : v)) + "</code>. " +
    (n ? n + " document" + (n > 1 ? "s" : "") + " in <code>" + esc(R.name) + "</code> " + (n > 1 ? "have" : "has") + " a matching <code>" + esc(ff) + "</code>" + (unwind ? ", so $unwind makes " + n + " output document" + (n > 1 ? "s" : "") + "." : ", so they go into the <code>" + esc(as) + "</code> array.")
     : "Nothing matches. " + (unwind ? "$unwind drops this document (like an inner join)." : "The document is still kept with an empty <code>" + esc(as) + "</code> array: $lookup is a left outer join."));
  }
  var player = LT.player({ frames: L.docs.length, render: render, ms: 1100 });
  function redo() {
   compute();
   code.innerHTML = esc("db." + L.name + ".aggregate([\n  { $lookup: { from: \"" + R.name + "\", localField: \"" + lf + "\",\n               foreignField: \"" + ff + "\", as: \"" + as + "\" } }" + (unwind ? ",\n  { $unwind: \"$" + as + "\" }" : "") + "\n])");
   var hits = res.filter(function (r) { return r.length; }).length;
   stats.innerHTML = ""; stats.append(LT.stats([["Input documents", L.docs.length], ["With a match", hits], ["Without a match", L.docs.length - hits], ["Output documents", unwind ? res.reduce(function (s, r) { return s + r.length; }, 0) : L.docs.length]]));
   player.reset(L.docs.length, true);
  }
  var sL = LT.select(fieldsL, lf, function () { lf = sL.value; redo(); }, "localField"), sR = LT.select(fieldsR, ff, function () { ff = sR.value; redo(); }, "foreignField");
  var cb = h("input", { type: "checkbox", onchange: function () { unwind = cb.checked; redo(); } });
  el.append(LT.row(LT.field("localField (in " + L.name + ")", sL), LT.field("foreignField (in " + R.name + ")", sR), h("label.lt-field", h("span", "Add $unwind"), cb)), code, stats, player.el, ex, h("div.lt-split", left, right), outB);
  redo();
 });

 /* ---------- polymorphic collection explorer ---------- */
 function fill(t, d) { return t.replace(/\{(\w+)\}/g, function (_, f) { return d[f] === undefined ? "(missing)" : String(d[f]); }); }
 LT.register("poly", function (el, cfg) {
  var sets = cfg.sets || [], si = 0;
  var body = h("div");
  function one(S) {
   var docs = clone(S.docs), disc = S.disc || "type", sel = null, fld = "";
   var chips = h("div.lt-acts"), mx = h("div"), q = codeBox(""), res = h("div"), out = h("div"), err = LT.err();
   function types() { var t = []; docs.forEach(function (d) { var v = d[disc] === undefined ? "(none)" : String(d[disc]); if (t.indexOf(v) < 0) t.push(v); }); return t; }
   function fields() { var f = []; docs.forEach(function (d) { Object.keys(d).forEach(function (k) { if (f.indexOf(k) < 0) f.push(k); }); }); return f; }
   function draw() {
    var T = types(), F = fields();
    chips.innerHTML = "";
    chips.append(LT.btn("All (" + docs.length + ")", function () { sel = null; fld = ""; draw(); }, sel === null && !fld ? "on" : ""));
    T.forEach(function (t) { var n = docs.filter(function (d) { return String(d[disc]) === t; }).length; chips.append(LT.btn(t + " (" + n + ")", function () { sel = t; fld = ""; draw(); }, sel === t ? "on" : "")); });
    var common = F.filter(function (f) { return docs.every(function (d) { return f in d; }); });
    mx.innerHTML = "";
    mx.append(LT.table(["field"].concat(T), F.map(function (f) {
     return ["<button type=\"button\" class=\"btn small ghost\" data-f=\"" + esc(f) + "\">" + esc(f) + "</button>" + (common.indexOf(f) >= 0 ? " <small>(shared)</small>" : "")].concat(T.map(function (t) {
      var of = docs.filter(function (d) { return String(d[disc]) === t; }), has = of.filter(function (d) { return f in d; }).length;
      return has === of.length ? "✓" : has ? has + "/" + of.length : "";
     }));
    }), { caption: "Which type has which field (click a field to find documents that have it)", cls: "lt-ad-mx" }));
    [].forEach.call(mx.querySelectorAll("button[data-f]"), function (b) { b.onclick = function () { fld = b.getAttribute("data-f"); sel = null; draw(); }; });
    var filt, hits;
    if (fld) { filt = "{ " + key(fld) + ": { $exists: true } }"; hits = docs.filter(function (d) { return fld in d; }); }
    else if (sel !== null) { filt = "{ " + key(disc) + ": " + ms(sel) + " }"; hits = docs.filter(function (d) { return String(d[disc]) === sel; }); }
    else { filt = "{}"; hits = docs; }
    q.innerHTML = esc("db." + S.coll + ".find(" + filt + ")") + '  <span class="dim">// ' + hits.length + " document" + (hits.length === 1 ? "" : "s") + "</span>";
    res.innerHTML = ""; res.append(codeBox(esc(hits.map(function (d) { return mo(d); }).join("\n") || "(none)")));
    out.innerHTML = "";
    if (S.say) {
     var lines = docs.map(function (d) { var t = S.say[d[disc]]; return t ? fill(t, d) : '<u>no branch for type ' + esc(String(d[disc])) + ": nothing printed</u>"; });
     out.append(h("small.lt-ad-k", "db." + S.coll + ".find().forEach(doc => { if (doc." + disc + " === ...) print(...) })"), codeBox(lines.map(function (l) { return /^<u>/.test(l) ? l : esc(l); }).join("\n")));
    }
   }
   var ta = h("textarea.lt-mono", { rows: 2, spellcheck: "false", "aria-label": "New document" });
   ta.value = S.add || "";
   var addB = LT.btn("Insert this document", function () {
    err.textContent = "";
    try { var d = rjson(ta.value); if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("write one { ... } document"); docs.push(d); sel = null; fld = ""; draw(); }
    catch (e) { err.textContent = "Could not insert: " + e.message; }
   }, "primary");
   body.innerHTML = "";
   body.append(chips, q, res, mx, out, h("p.lt-note", "Insert a document of a new or existing type (the collection accepts any shape):"), ta, h("div.lt-acts", addB, LT.btn("Reset data", function () { docs = clone(S.docs); sel = null; fld = ""; draw(); }, "ghost")), err);
   draw();
  }
  if (sets.length > 1) el.append(pills(sets, 0, function (i) { si = i; one(sets[i]); }));
  el.append(body); one(sets[si]);
 });

 /* ---------- $switch on a polymorphic collection (shapes) ---------- */
 var SHAPE = {
  Circle: { f: ["radius"], area: function (d) { return Math.round(Math.PI * d.radius * d.radius * 100) / 100; }, ex: '{ $round: [{ $multiply: [Math.PI, "$radius", "$radius"] }, 2] }' },
  Rectangle: { f: ["width", "height"], area: function (d) { return d.width * d.height; }, ex: '{ $multiply: ["$width", "$height"] }' },
  Triangle: { f: ["base", "height"], area: function (d) { return 0.5 * d.base * d.height; }, ex: '{ $multiply: [0.5, "$base", "$height"] }' },
  Square: { f: ["side"], area: function (d) { return d.side * d.side; }, ex: '{ $multiply: ["$side", "$side"] }' }
 };
 LT.register("switchlab", function (el, cfg) {
  var disc = cfg.disc || "type", docs = clone(cfg.docs || []), on = { Circle: true, Rectangle: true, Triangle: true, Square: false }, dflt = "null";
  var code = codeBox(""), tb = h("div"), err = LT.err();
  function num(v) { return typeof v === "number" && isFinite(v); }
  function draw() {
   var br = Object.keys(SHAPE).filter(function (t) { return on[t]; });
   code.innerHTML = esc("db." + (cfg.coll || "shapes") + ".aggregate([\n  { $project: { _id: 0, " + disc + ": 1,\n      area: { $switch: {\n        branches: [\n" + br.map(function (t) { return "          { case: { $eq: [\"$" + disc + "\", \"" + t + "\"] },\n            then: " + SHAPE[t].ex + " }"; }).join(",\n") + "\n        ]" + (dflt === "none" ? "" : ",\n        default: " + dflt) + "\n      } } } }\n])");
   tb.innerHTML = ""; err.textContent = "";
   var fail = dflt === "none" && docs.some(function (d) { return !(SHAPE[d[disc]] && on[d[disc]]); });
   if (fail) err.textContent = "The whole pipeline fails: $switch could not find a matching branch for an input, and no default was specified.";
   tb.append(LT.table([disc, "fields", "branch used", "area"], docs.map(function (d) {
    var t = d[disc], S = SHAPE[t], hit = S && on[t];
    var bad = hit && S.f.some(function (f) { return !num(d[f]); });
    var a = fail ? "(no result)" : !hit ? (dflt === "null" ? "null" : dflt.replace(/"/g, "")) : bad ? "null (a field is missing)" : LT.fmt(S.area(d), 4);
    return [esc(t), esc(Object.keys(d).filter(function (k) { return k !== disc; }).map(function (k) { return k + ": " + d[k]; }).join(", ")), hit ? "case " + esc(t) : '<span class="lt-badc">' + (dflt === "none" ? "no branch" : "default") + "</span>", a];
   }), { caption: "Result of the pipeline, one row per document" }));
  }
  var boxes = h("div.lt-acts", Object.keys(SHAPE).map(function (t) {
   var c = h("input", { type: "checkbox", onchange: function () { on[t] = c.checked; draw(); } }); c.checked = on[t];
   return h("label.lt-pill", c, " " + t + " branch");
  }));
  var sd = LT.select([["null", "default: null"], ["0", "default: 0"], ['"unknown shape"', 'default: "unknown shape"'], ["none", "no default"]], dflt, function () { dflt = sd.value; draw(); }, "default value");
  var ta = h("textarea.lt-mono", { rows: 1, spellcheck: "false", "aria-label": "New shape" }); ta.value = '{ ' + disc + ': "Square", side: 3 }';
  el.append(boxes, LT.row(sd), code, tb, h("p.lt-note", "Add a shape and see which branch handles it:"), ta,
   h("div.lt-acts", LT.btn("Insert shape", function () {
    err.textContent = "";
    try { var d = rjson(ta.value); if (!d || typeof d !== "object" || d[disc] === undefined) throw new Error("the document needs a " + disc + " field"); docs.push(d); draw(); } catch (e) { err.textContent = "Could not insert: " + e.message; }
   }, "primary"), LT.btn("Reset data", function () { docs = clone(cfg.docs); draw(); }, "ghost")), err);
  draw();
 });

 /* ---------- aggregation pipeline stepper ---------- */
 function sname(st) { return Object.keys(st)[0]; }
 LT.register("pipeline", function (el, cfg) {
  var pre = cfg.pipes || [], colls = {}; colls[cfg.coll] = cfg.docs; Object.keys(cfg.from || {}).forEach(function (k) { colls[k] = cfg.from[k]; });
  var ta = h("textarea.lt-mono", { rows: 7, spellcheck: "false", "aria-label": "Pipeline" });
  var err = LT.err(), bars = h("div"), ex = h("div.lt-explain"), docsB = h("div"), hist = h("div"), runs = [], res = [], stages = [], name = "";
  function render(i) {
   var n = i === 0 ? cfg.docs.length : res[i - 1].length, d = i === 0 ? cfg.docs : res[i - 1];
   ex.innerHTML = i === 0 ? "The pipeline starts with all " + cfg.docs.length + " documents of <code>" + esc(cfg.coll) + "</code>." :
    "Stage " + i + ", <code>" + esc(sname(stages[i - 1])) + "</code>: " + (i === 1 ? cfg.docs.length : res[i - 2].length) + " document(s) in, " + n + " out. " + (tip(stages[i - 1]) || "");
   docsB.innerHTML = ""; docsB.append(h("small.lt-ad-k", n + " document(s) after this step" + (n > 8 ? " (first 8 shown)" : "")), codeBox(esc(d.slice(0, 8).map(function (x) { return mo(x); }).join("\n") || "(none)")));
   [].forEach.call(bars.querySelectorAll(".lt-bar"), function (b, k) { b.style.opacity = k <= i ? 1 : 0.35; });
  }
  function tip(st) {
   var k = sname(st);
   return { $match: "$match works like WHERE: put it early so later stages get fewer documents.", $group: "$group makes one document per group, with _id holding the group value.", $sort: "$sort orders the documents (ORDER BY).", $limit: "$limit keeps only the first few.", $project: "$project chooses or computes fields.", $lookup: "$lookup runs once for every input document, so it is costly when many documents reach it.", $unwind: "$unwind makes one document per array element.", $count: "$count replaces the documents with one count.", $addFields: "$addFields adds computed fields.", $skip: "$skip drops the first documents (paging)." }[k];
  }
  var player = LT.player({ frames: 1, render: render, ms: 1100 });
  function run() {
   err.textContent = "";
   var p;
   try { p = reify(rjson(ta.value)); if (!Array.isArray(p)) throw new Error("a pipeline is a list: [ { ... }, { ... } ]"); p.forEach(function (s) { if (!s || typeof s !== "object" || Object.keys(s).length !== 1) throw new Error("each stage needs exactly one operator, like { $match: { ... } }"); }); }
   catch (e) { err.textContent = "Pipeline problem: " + e.message; return; }
   mingo().then(function (M) {
    try {
     stages = p; res = p.map(function (s, i) { return M.aggregate(cfg.docs, p.slice(0, i + 1), { collectionResolver: function (n) { return colls[n] || []; } }); });
    } catch (e) { err.textContent = "MongoDB error: " + e.message; return; }
    var work = 0; p.forEach(function (s, i) { work += i ? res[i - 1].length : cfg.docs.length; });
    bars.innerHTML = "";
    bars.append(LT.bars([["start", cfg.docs.length, "b3"]].concat(p.map(function (s, i) { return [(i + 1) + ". " + sname(s), res[i].length, sname(s) === "$lookup" ? "b1" : ""]; })), { fmt: function (v) { return v + (v === 1 ? " doc" : " docs"); } }));
    runs.push([esc(name || "my pipeline"), p.map(sname).join(" → "), work, res.length ? res[res.length - 1].length : cfg.docs.length]);
    if (runs.length > 6) runs.shift();
    hist.innerHTML = ""; hist.append(LT.table(["Pipeline", "Stages", "Documents handled by all stages", "Results"], runs, { caption: "Your runs (compare the work)", hi: function (i) { return i === runs.length - 1; } }));
    player.reset(p.length + 1); player.set(p.length);
   }, function () { err.textContent = "The MongoDB engine could not load."; });
  }
  ta.value = pre.length ? pre[0].text : "[\n  { $match: {} }\n]"; name = pre.length ? pre[0].name : "";
  el.append(pre.length ? pills(pre, 0, function (i) { ta.value = pre[i].text; name = pre[i].name; run(); }) : null,
   ta, h("div.lt-acts", LT.btn("Run pipeline", function () { name = "my pipeline"; run(); }, "primary")), err, bars, player.el, ex, docsB, hist);
  run();
 });

 /* ---------- explain(): a small query planner over the lab's data ---------- */
 var GEN = {
  orders: function (n) { var c = ["Lahore", "Karachi", "Islamabad", "Jhelum"], s = ["Pending", "Shipped", "Delivered"], a = []; for (var i = 1; i <= (n || 2500); i++) a.push({ order_id: i, customer_id: (i % 250) + 1, city: c[i % 4], status: s[i % 3], amount: (i % 100) * 500 }); return a; },
  students: function (n) { var d = ["CS", "SE", "IT", "AI"], a = []; for (var i = 1; i <= (n || 2000); i++) a.push({ roll_no: i, dept: d[i % 4], semester: Math.floor(i / 4) % 8 + 1, cgpa: Math.round((2 + ((i * 37) % 200) / 100) * 100) / 100 }); return a; },
  products: function (n) {
   var c = ["Electronics", "Clothing", "Books", "Grocery", "Sports", "Toys"], b = ["Alpha", "Bravo", "Zeta", "Nova", "Orion", "Pulse", "Vertex", "Crest"], w = ["wireless", "cotton", "premium", "portable", "organic", "kids", "smart", "classic", "durable", "lightweight", "waterproof", "eco"], a = [];
   for (var i = 1; i <= (n || 2400); i++) a.push({ product_id: i, category: c[i % 6], brand: b[i % 8], price: (i * 7919) % 100000 + 100, rating: ((i * 37) % 51) / 10, tags: [w[i % 12], w[(i * 7) % 12]], in_stock: i % 10 !== 0 });
   return a;
  },
  perf: function (n) { var s = ["Pending", "Shipped", "Delivered"], a = []; for (var i = 1; i <= (n || 2000); i++) a.push({ order_id: i, customer_id: (i % 200) + 1, amount: (i * 7919) % 30000 + 200, status: s[i % 3], month: i % 12 + 1 }); return a; }
 };
 function getp(d, p) { return p.split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, d); }
 function isOpObj(c) { return c && typeof c === "object" && !Array.isArray(c) && !(c instanceof RegExp) && Object.keys(c).length && Object.keys(c).every(function (k) { return k[0] === "$"; }); }
 function scmp(a, b) { return (typeof a === typeof b) ? (a < b ? -1 : a > b ? 1 : 0) : null; }
 function mval(v, c) {
  var arr = Array.isArray(v) ? v : [v];
  function anyEq(x) { return (x === null && v === undefined) || arr.some(function (e) { return e === x; }) || same(v, x); }
  if (!isOpObj(c)) return c instanceof RegExp ? arr.some(function (e) { return typeof e === "string" && c.test(e); }) : anyEq(c);
  return Object.keys(c).every(function (op) {
   var x = c[op];
   switch (op) {
    case "$eq": return anyEq(x); case "$ne": return !anyEq(x);
    case "$gt": return arr.some(function (e) { return scmp(e, x) > 0; }); case "$gte": return arr.some(function (e) { return scmp(e, x) >= 0 && scmp(e, x) !== null; });
    case "$lt": return arr.some(function (e) { var r = scmp(e, x); return r !== null && r < 0; }); case "$lte": return arr.some(function (e) { var r = scmp(e, x); return r !== null && r <= 0; });
    case "$in": return (Array.isArray(x) ? x : []).some(anyEq); case "$nin": return !(Array.isArray(x) ? x : []).some(anyEq);
    case "$exists": return (v !== undefined) === !!x;
    case "$regex": var re = x instanceof RegExp ? x : new RegExp(x, c.$options || ""); return arr.some(function (e) { return typeof e === "string" && re.test(e); });
    case "$options": return true;
    case "$not": return !mval(v, x);
    case "$size": return Array.isArray(v) && v.length === x;
    default: throw new Error("this tool does not know " + op);
   }
  });
 }
 function match(d, f) {
  return Object.keys(f).every(function (k) {
   if (k === "$and") return f[k].every(function (s) { return match(d, s); });
   if (k === "$or") return f[k].some(function (s) { return match(d, s); });
   if (k === "$nor") return !f[k].some(function (s) { return match(d, s); });
   if (k[0] === "$") throw new Error("this tool does not know " + k);
   return mval(getp(d, k), f[k]);
  });
 }
 // how a filter condition bounds an index field: "eq" (one value), "in", "range", or null
 function bound(c) {
  if (c === undefined) return null;
  if (!isOpObj(c)) return c instanceof RegExp ? null : "eq";
  var ks = Object.keys(c);
  if (ks.length === 1 && ks[0] === "$eq") return "eq";
  if (ks.length === 1 && ks[0] === "$in") return c.$in.length === 1 ? "eq" : "in";
  return ks.every(function (k) { return /^\$(gt|gte|lt|lte)$/.test(k); }) ? "range" : null;
 }
 function plan(docs, q, ix) {
  var f = q.filter, flds = Object.keys(ix), N = docs.length, sortK = Object.keys(q.sort || {});
  var b = flds.map(function (k) { return bound(f[k]); });
  var pre = 0; while (pre < flds.length && b[pre]) { pre++; if (b[pre - 1] === "range") break; }
  // can the index give the sort order?
  var rest = flds.slice(), lead = 0; while (lead < rest.length && b[lead] === "eq") lead++;
  var need = sortK.filter(function (k) { return bound(f[k]) !== "eq"; }), dir = 0, sorted = true;
  need.forEach(function (k, i) { var j = flds.indexOf(k); if (j !== lead + i) { sorted = false; return; } var s = q.sort[k] * ix[k]; if (!dir) dir = s; else if (dir !== s) sorted = false; });
  if (!need.length) sorted = true;
  var arrF = flds.filter(function (k) { return docs.some(function (d) { return Array.isArray(getp(d, k)); }); });
  var entries = [];
  docs.forEach(function (d, di) {
   var vals = flds.map(function (k) { var v = getp(d, k); return Array.isArray(v) ? (v.length ? v.filter(function (x, i) { return v.indexOf(x) === i; }) : [undefined]) : [v]; }), combos = [[]];
   vals.forEach(function (vs) { var nx = []; combos.forEach(function (c) { vs.forEach(function (v) { nx.push(c.concat([v])); }); }); combos = nx; });
   combos.forEach(function (c) { entries.push({ v: c, d: di }); });
  });
  entries.sort(function (x, y) { for (var i = 0; i < flds.length; i++) { var r = cmpAny(x.v[i], y.v[i]); if (r) return r * ix[flds[i]] * (dir || 1); } return x.d - y.d; });
  var proj = q.proj, covered = !!proj && proj._id === 0 && !arrF.length && Object.keys(proj).some(function (k) { return k !== "_id" && proj[k]; }) && Object.keys(proj).every(function (k) { return k === "_id" || (proj[k] && flds.indexOf(k) >= 0); }) && Object.keys(f).every(function (k) { return flds.indexOf(k) >= 0; });
  var keys = 0, fetched = {}, nDocs = 0, out = [], lim = q.limit || 0, stop = false;
  entries.forEach(function (e) {
   if (stop) return;
   var inPre = true; for (var i = 0; i < pre; i++) if (!mval(e.v[i], f[flds[i]])) inPre = false;
   if (!inPre) return;
   keys++;
   for (var j = 0; j < flds.length; j++) if (f[flds[j]] !== undefined && b[j] && !mval(e.v[j], f[flds[j]])) return;
   if (fetched[e.d]) return; fetched[e.d] = 1;
   if (!covered) nDocs++;
   if (match(docs[e.d], f)) { out.push(e.d); if (lim && sorted && out.length >= lim) stop = true; }
  });
  var n = lim ? Math.min(lim, out.length) : out.length;
  return { name: ixName(ix), ix: ix, keys: keys, docs: nDocs, n: n, sortStage: !sorted, covered: covered, usable: pre > 0 || (sortK.length && sorted && need.length > 0), multikey: arrF.length > 0, work: keys + nDocs + (!sorted ? out.length : 0) };
 }
 function cmpAny(a, b) { if (a === b) return 0; if (a === undefined) return -1; if (b === undefined) return 1; var ta = typeof a, tb = typeof b; if (ta !== tb) return ta < tb ? -1 : 1; return a < b ? -1 : 1; }
 function ixName(ix) { return Object.keys(ix).map(function (k) { return k + "_" + ix[k]; }).join("_"); }
 function collscan(docs, q) {
  var lim = q.limit || 0, sortK = Object.keys(q.sort || {}).length, n = 0, ex = 0;
  for (var i = 0; i < docs.length; i++) { ex++; if (match(docs[i], q.filter)) { n++; if (lim && !sortK && n >= lim) break; } }
  return { name: "COLLSCAN", keys: 0, docs: ex, n: lim ? Math.min(n, lim) : n, sortStage: sortK > 0, covered: false, work: ex + (sortK ? n : 0) };
 }
 function esr(q) {
  var f = q.filter, E = [], S = [], R = [];
  Object.keys(f).forEach(function (k) { if (k[0] === "$") return; var b = bound(f[k]); if (b === "eq") E.push(k); else if (b) R.push(k); });
  Object.keys(q.sort || {}).forEach(function (k) { if (E.indexOf(k) < 0) S.push(k); });
  var ix = {}; E.forEach(function (k) { ix[k] = 1; }); S.forEach(function (k) { ix[k] = q.sort[k]; }); R.forEach(function (k) { if (!(k in ix)) ix[k] = 1; });
  return ix;
 }
 LT.register("explain", function (el, cfg) {
  var docs = GEN[cfg.gen](cfg.n), coll = cfg.coll || cfg.gen, idx = (cfg.indexes || []).map(clone), on = idx.map(function () { return true; }), hint = "";
  var fI = LT.input("", { label: "Filter" }), sI = LT.input("", { label: "Sort" }), pI = LT.input("", { label: "Projection" }), lI = LT.input("", { type: "number", min: 0, label: "Limit" });
  [fI, sI, pI].forEach(function (x) { x.style.width = "100%"; });
  var err = LT.err(), ixRow = h("div.lt-acts"), newIx = LT.input(cfg.newIndex || "{ city: 1, status: 1 }", { label: "New index" }), hintS = h("span"), planB = codeBox(""), statB = h("div"), rej = h("div"), adv = h("div");
  function setQ(p) { fI.value = p.filter || "{}"; sI.value = p.sort || ""; pI.value = p.proj || ""; lI.value = p.limit || ""; }
  function drawIx() {
   ixRow.innerHTML = "";
   ixRow.append(h("span.lt-ad-k", "Indexes (click to switch off/on):"), h("span.lt-pill.ok", "_id_"));
   idx.forEach(function (ix, i) { var b = h("button.lt-pill" + (on[i] ? ".on" : ""), { type: "button", onclick: function () { on[i] = !on[i]; go(); } }, ms(ix)); ixRow.append(b); });
   var opts = [["", "no hint"]].concat(idx.map(function (ix, i) { return [String(i), "hint(" + ms(ix) + ")"]; }));
   hintS.innerHTML = ""; var hs = LT.select(opts, hint, function () { hint = hs.value; go(); }, "Hint"); hintS.append(hs);
  }
  function go() {
   err.textContent = ""; planB.innerHTML = ""; statB.innerHTML = ""; rej.innerHTML = ""; adv.innerHTML = "";
   drawIx();
   var q;
   try {
    q = { filter: reify(rjson(fI.value || "{}")), sort: sI.value.trim() ? rjson(sI.value) : null, proj: pI.value.trim() ? rjson(pI.value) : null, limit: +lI.value || 0 };
    if (q.sort) Object.keys(q.sort).forEach(function (k) { if (q.sort[k] !== 1 && q.sort[k] !== -1) throw new Error("sort directions are 1 or -1"); });
    match(docs[0], q.filter);
   } catch (e) { err.textContent = "Query problem: " + e.message; return; }
   var cands = [];
   try { idx.forEach(function (ix, i) { if (on[i]) { var p = plan(docs, q, ix); p.i = i; cands.push(p); } }); } catch (e) { err.textContent = "Query problem: " + e.message; return; }
   var hasOr = Object.keys(q.filter).some(function (k) { return k[0] === "$"; });
   var win, cs = collscan(docs, q);
   if (hint !== "" && on[+hint]) win = cands.filter(function (p) { return p.i === +hint; })[0];
   else { var u = hasOr ? [] : cands.filter(function (p) { return p.usable; }); u.sort(function (a, b) { return a.work - b.work || a.sortStage - b.sortStage || Object.keys(a.ix).length - Object.keys(b.ix).length; }); win = u[0] || cs; }
   var st = [];
   if (q.limit) st.push("LIMIT " + q.limit);
   if (win.covered) st.push("PROJECTION_COVERED"); else if (q.proj) st.push("PROJECTION_SIMPLE");
   if (win.sortStage) st.push("SORT " + ms(q.sort) + "   ← in-memory sort");
   if (win.ix) { if (!win.covered) st.push("FETCH"); st.push("IXSCAN " + ms(win.ix) + (win.multikey ? "  (multikey)" : "")); } else st.push("COLLSCAN");
   planB.innerHTML = esc("db." + coll + ".find(" + (fI.value || "{}") + (pI.value.trim() ? ", " + pI.value : "") + ")" + (sI.value.trim() ? ".sort(" + sI.value + ")" : "") + (q.limit ? ".limit(" + q.limit + ")" : "") + (hint !== "" ? ".hint(" + ms(idx[+hint]) + ")" : "") + '.explain("executionStats")\n\nwinningPlan:\n') +
    st.map(function (s, i) { return (i ? new Array(i).join("   ") + "└─ " : "") + '<b>' + esc(s.split(" ")[0]) + "</b>" + esc(s.slice(s.split(" ")[0].length)); }).join("\n");
   var good = win.ix && !win.sortStage && win.docs <= win.n * 1.2 + 1;
   statB.append(LT.stats([["nReturned", win.n], ["totalKeysExamined", win.keys], ["totalDocsExamined", win.docs], ["SORT stage", win.sortStage ? "yes" : "no"], ["Collection size", docs.length]]),
    LT.note(good ? '<b class="lt-good">Efficient:</b> the index finds the documents' + (win.covered ? " and even answers the query without reading documents (covered)." : " and documents read are close to documents returned.") : !win.ix ? '<b class="lt-badc">Collection scan:</b> every document is read' + (hasOr ? " ($or is planned with a scan in this tool)." : ". No switched-on index starts with a filtered or sorted field.") : '<b class="lt-badc">Could be better:</b> ' + (win.sortStage ? "the results are sorted in memory. " : "") + (win.keys > win.n * 1.5 ? "Many more keys are read than documents returned. " : "") + "Try the ESR order below."));
   var others = cands.filter(function (p) { return p !== win; }).concat(win.ix ? [cs] : []);
   if (others.length) rej.append(LT.table(["Plan not chosen", "keys", "docs", "SORT"], others.map(function (p) { return [p.ix ? "IXSCAN " + esc(ms(p.ix)) + (p.usable ? "" : " <small>(cannot help this query)</small>") : "COLLSCAN", p.keys, p.docs, p.sortStage ? "yes" : "no"]; }), { caption: "Other plans (the planner picks the one with the least work)" }));
   var sug = esr(q);
   if (Object.keys(sug).length) adv.append(h("p.lt-note", { html: "ESR suggestion (Equality fields, then Sort, then Range): <code>" + esc(ms(sug)) + "</code> " }), LT.btn("Add this index", function () { if (!idx.some(function (x) { return same(x, sug); })) { idx.push(sug); on.push(true); } hint = ""; go(); }, "ghost"));
  }
  var pre = cfg.presets || [];
  el.append(LT.note("Data: " + docs.length + " documents in <code>" + esc(coll) + "</code>, made with the lab's own loop. Sample: <code>" + esc(mo(docs[1])) + "</code>"),
   pre.length ? pills(pre, 0, function (i) { setQ(pre[i]); hint = ""; go(); }) : null,
   LT.field("Filter", fI), h("div.lt-split", LT.field("Sort", sI), LT.field("Projection", pI)), LT.row(LT.field("Limit", lI), LT.field("Hint", hintS), LT.btn("Explain", go, "primary")), err,
   ixRow, LT.row(LT.field("createIndex(...)", newIx), LT.btn("Create index", function () {
    try { var ix = rjson(newIx.value); if (!ix || typeof ix !== "object" || Array.isArray(ix) || !Object.keys(ix).length || Object.keys(ix).some(function (k) { return ix[k] !== 1 && ix[k] !== -1; })) throw new Error("write it like { field: 1, other: -1 }"); idx.push(ix); on.push(true); go(); }
    catch (e) { err.textContent = "Index problem: " + e.message; }
   })), planB, statB, adv, rej);
  if (pre.length) setQ(pre[0]); else setQ({ filter: "{}" });
  [fI, sI, pI, lI].forEach(function (x) { x.addEventListener("change", go); });
  go();
 });

 /* ---------- $jsonSchema validator tester ---------- */
 function btype(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "string") return "string";
  if (typeof v === "number") return Number.isInteger(v) && Math.abs(v) < 2147483648 ? "int" : "double";
  if (v && typeof v === "object" && typeof v.$date === "string" && Object.keys(v).length === 1) return "date";
  return "object";
 }
 function jsv(s, v, path, errs) {
  var at = path || "(document)", t = btype(v), note = s.description ? " (rule says: " + s.description + ")" : "";
  if (s.bsonType) {
   var want = [].concat(s.bsonType), ok = want.some(function (w) { return w === t || (w === "number" && (t === "int" || t === "double")); });
   if (!ok) { errs.push(at + ": is " + t + " but must be " + want.join(" or ") + note); return; }
  }
  if (s.enum && !s.enum.some(function (e) { return same(e, v); })) errs.push(at + ": " + mo(v) + " is not one of " + mo(s.enum) + note);
  if (typeof v === "number") {
   if (s.minimum != null && (s.exclusiveMinimum ? v <= s.minimum : v < s.minimum)) errs.push(at + ": " + v + " is less than the minimum " + s.minimum + note);
   if (s.maximum != null && (s.exclusiveMaximum ? v >= s.maximum : v > s.maximum)) errs.push(at + ": " + v + " is more than the maximum " + s.maximum + note);
  }
  if (typeof v === "string") {
   var L = Array.from(v).length;
   if (s.minLength != null && L < s.minLength) errs.push(at + ": \"" + v + "\" has " + L + " characters, fewer than " + s.minLength + note);
   if (s.maxLength != null && L > s.maxLength) errs.push(at + ": \"" + v + "\" has " + L + " characters, more than " + s.maxLength + note);
   if (s.pattern != null) { var re; try { re = new RegExp(s.pattern); } catch (e) { errs.push(at + ": the pattern itself is not a valid regular expression"); re = null; } if (re && !re.test(v)) errs.push(at + ": \"" + v + "\" does not match the pattern " + s.pattern + note); }
  }
  if (Array.isArray(v)) {
   if (s.minItems != null && v.length < s.minItems) errs.push(at + ": has " + v.length + " items, fewer than " + s.minItems + note);
   if (s.maxItems != null && v.length > s.maxItems) errs.push(at + ": has " + v.length + " items, more than " + s.maxItems + note);
   if (s.uniqueItems && new Set(v.map(function (x) { return JSON.stringify(x); })).size !== v.length) errs.push(at + ": has repeated items but uniqueItems is true" + note);
   if (s.items && typeof s.items === "object") v.forEach(function (x, i) { jsv(s.items, x, at + "[" + i + "]", errs); });
  }
  if (t === "object") {
   (s.required || []).forEach(function (r) { if (!(r in v)) errs.push((path ? path + "." : "") + r + ": required field is missing"); });
   var P = s.properties || {};
   Object.keys(v).forEach(function (k) {
    if (P[k]) jsv(P[k], v[k], (path ? path + "." : "") + k, errs);
    else if (s.additionalProperties === false && !(k === "_id" && !path)) errs.push((path ? path + "." : "") + k + ": this field is not listed and additionalProperties is false");
   });
   if (!path && s.additionalProperties === false && !P._id) errs.push("_id: MongoDB adds _id to every document, so list _id in properties when additionalProperties is false");
  }
 }
 LT.register("jsonschema", function (el, cfg) {
  var sch = h("textarea.lt-mono", { rows: 10, spellcheck: "false", "aria-label": "Validator" }); sch.value = cfg.schema || "";
  var list = h("div"), err = LT.err(), sum = h("div"), action = "error", rows = [];
  var sa = LT.select([["error", 'validationAction: "error"'], ["warn", 'validationAction: "warn"']], action, function () { action = sa.value; go(); }, "Action");
  function addDoc(txt) {
   var ta = h("textarea.lt-mono", { rows: 2, spellcheck: "false", "aria-label": "Document" }); ta.value = txt;
   var res = h("div"), r = { ta: ta, res: res };
   var box = h("div", { style: { margin: ".4rem 0 .8rem" } }, h("div.lt-row", h("span.lt-ad-k", "insertOne("), LT.btn("Remove", function () { rows.splice(rows.indexOf(r), 1); box.remove(); go(); }, "ghost")), ta, res);
   rows.push(r); list.append(box);
   ta.addEventListener("change", go);
  }
  function go() {
   err.textContent = ""; sum.innerHTML = "";
   var s;
   try { s = rjson(sch.value); if (s.$jsonSchema) s = s.$jsonSchema; if (s.validator && s.validator.$jsonSchema) s = s.validator.$jsonSchema; if (!s || typeof s !== "object") throw new Error("write the rules as { bsonType: \"object\", ... }"); }
   catch (e) { err.textContent = "Validator problem: " + e.message; return; }
   var okN = 0, badN = 0;
   rows.forEach(function (r) {
    r.res.innerHTML = "";
    var d;
    try { d = rjson(r.ta.value); if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("write one { ... } document"); }
    catch (e) { r.res.append(h("p.lt-errmsg", "Cannot read this document: " + e.message)); return; }
    var errs = []; jsv(s, d, "", errs);
    if (!errs.length) { okN++; r.res.append(h("p.lt-note", { html: '<b class="lt-good">Inserted.</b> The document passes every rule.' })); }
    else {
     badN++;
     r.res.append(h("p.lt-note", { html: action === "error" ? '<b class="lt-badc">MongoServerError: Document failed validation.</b> Rejected because:' : '<b class="lt-good">Inserted</b>, but a warning is written to the server log because:' }), h("ul.lt-note", errs.map(function (e) { return h("li", e); })));
    }
   });
   sum.append(LT.stats([["Documents", rows.length], ["Pass", okN], ["Fail", badN], ["Stored in the collection", action === "error" ? okN : okN + badN]]));
  }
  (cfg.docs || []).forEach(addDoc);
  el.append(LT.field("$jsonSchema rules (edit them)", sch), LT.row(LT.field("When a document fails", sa), LT.btn("Validate all", go, "primary"), LT.btn("Add a document", function () { addDoc("{ }"); go(); })), err, sum, list);
  sch.addEventListener("change", go);
  go();
 });

 /* ---------- role-based access control ---------- */
 var ACTS = ["find", "insert", "update", "remove", "createIndex", "dropCollection"], CMD = { find: "find", insert: "insert", update: "update", remove: "delete", createIndex: "createIndexes", dropCollection: "drop", createUser: "createUser" };
 var BUILT = { read: { all: ["find"] }, readWrite: { all: ["find", "insert", "update", "remove", "createIndex", "dropCollection"] }, dbAdmin: { all: ["createIndex", "dropCollection"] }, userAdmin: { db: ["createUser"] }, dbOwner: { all: ACTS, db: ["createUser"] } };
 LT.register("rbac", function (el, cfg) {
  var dbn = cfg.db || "universityDB", colls = cfg.colls, custom = clone(cfg.custom || {}), users = clone(cfg.users), auth = true;
  var edit = h("div"), mx = h("div"), tryB = h("div"), out = h("div.lt-ad-code"), cn = Object.keys(custom)[0];
  function roleNames() { return Object.keys(BUILT).concat(Object.keys(custom)); }
  function allowed(u, coll, act) {
   if (!auth) return "authorization is off";
   var why = null;
   users[u].forEach(function (r) {
    if (why) return;
    var R = BUILT[r];
    if (R) { if ((act === "createUser" ? R.db || [] : R.all || []).indexOf(act) >= 0) why = "role " + r; return; }
    var C = custom[r]; if (C && C[coll] && C[coll].indexOf(act) >= 0) why = "role " + r + " on " + coll;
   });
   return why;
  }
  function drawEdit() {
   edit.innerHTML = "";
   if (!cn) return;
   edit.append(LT.table(["Collection"].concat(ACTS), colls.map(function (c) {
    return [c].concat(ACTS.map(function (a) { return '<input type="checkbox" data-c="' + esc(c) + '" data-a="' + a + '"' + ((custom[cn][c] || []).indexOf(a) >= 0 ? " checked" : "") + ' aria-label="' + esc(c + " " + a) + '">'; }));
   }), { caption: "Privileges of the custom role " + cn + " (tick to grant, untick to revoke)", cls: "lt-ad-mx" }));
   [].forEach.call(edit.querySelectorAll("input"), function (x) { x.onchange = function () { var c = x.getAttribute("data-c"), a = x.getAttribute("data-a"), L = custom[cn][c] = custom[cn][c] || []; if (x.checked) { if (L.indexOf(a) < 0) L.push(a); } else L.splice(L.indexOf(a), 1); draw(); }; });
  }
  function draw() {
   mx.innerHTML = "";
   var cols = []; colls.forEach(function (c) { ACTS.slice(0, 4).forEach(function (a) { cols.push([c, a]); }); });
   mx.append(LT.table(["User (roles)"].concat(cols.map(function (x) { return x[0] + "<br><small>" + x[1] + "</small>"; })), Object.keys(users).map(function (u) {
    return [u + " <small>(" + users[u].join(", ") + ")</small>"].concat(cols.map(function (x) { return allowed(u, x[0], x[1]) ? "✓" : "✗"; }));
   }), { caption: "Access matrix (✓ allowed, ✗ denied)", cls: "lt-ad-mx" }));
   [].forEach.call(mx.querySelectorAll("td"), function (td) { if (td.textContent === "✓") td.className = "y"; else if (td.textContent === "✗") td.className = "n"; });
  }
  var su = LT.select(Object.keys(users), Object.keys(users)[0], null, "User"), sc = LT.select(colls, colls[0], null, "Collection"), sa = LT.select(ACTS.concat(["createUser"]), "find", null, "Action");
  var sr = LT.select(roleNames(), users[Object.keys(users)[0]][0], null, "Role");
  function tryIt() {
   var u = su.value, c = sc.value, a = sa.value, w = allowed(u, c, a);
   var cmd = { find: "db." + c + ".find()", insert: "db." + c + ".insertOne({ ... })", update: "db." + c + ".updateOne({ ... }, { $set: { ... } })", remove: "db." + c + ".deleteOne({ ... })", createIndex: "db." + c + ".createIndex({ ... })", dropCollection: "db." + c + ".drop()", createUser: "db.createUser({ user: \"x\", ... })" }[a];
   out.innerHTML = esc(dbn + "> " + cmd) + "\n" + (w ? '<i>' + esc("OK: allowed by " + w) + "</i>" : '<u>' + esc("MongoServerError[Unauthorized]: not authorized on " + dbn + " to execute command { " + CMD[a] + ": " + (a === "createUser" ? '"x"' : '"' + c + '"') + ", ... }") + "</u>");
  }
  var cb = h("input", { type: "checkbox", onchange: function () { auth = cb.checked; draw(); tryIt(); } }); cb.checked = true;
  tryB.append(LT.row(LT.field("Log in as", su), LT.field("Collection", sc), LT.field("Action", sa), LT.btn("Run command", tryIt, "primary")), out,
   LT.row(LT.field("Grant role", sr), LT.btn("grantRolesToUser", function () { var u = su.value; if (users[u].indexOf(sr.value) < 0) users[u].push(sr.value); draw(); tryIt(); }), LT.btn("revokeRolesFromUser", function () { var u = su.value; users[u] = users[u].filter(function (r) { return r !== sr.value; }); draw(); tryIt(); }, "ghost")));
  el.append(h("label.lt-row", cb, h("span", "Authorization enabled (security.authorization: enabled)")), tryB, mx, edit);
  drawEdit(); draw(); tryIt();
 });

 /* ---------- NoSQL injection on a login form ---------- */
 LT.register("inject", function (el, cfg) {
  var users = cfg.users || [{ username: "admin", password: "Secret@123" }], safe = false;
  var uI = LT.input("admin", { label: "Username" }), pI = LT.input("wrong", { label: "Password" }), json = h("input", { type: "checkbox" });
  var code = codeBox(""), res = h("div");
  function go() {
   var u = uI.value, p = pI.value, body = '{ "username": ' + JSON.stringify(u) + ', "password": ' + (json.checked ? p : JSON.stringify(p)) + " }", parsed;
   try { parsed = JSON.parse(body); } catch (e) { res.innerHTML = ""; res.append(h("p.lt-errmsg", "The request body is not valid JSON. With the box ticked, type JSON such as {\"$ne\": null}.")); code.innerHTML = esc("POST /login\n" + body); return; }
   var q, lines = ["POST /login   body: " + body, ""];
   if (safe) {
    if (typeof parsed.username !== "string" || typeof parsed.password !== "string") {
     code.innerHTML = esc(lines.concat(["if (typeof password !== \"string\") reject()"]).join("\n"));
     res.innerHTML = '<p class="lt-note"><b class="lt-good">Blocked:</b> the password is not plain text, so the app refuses it before any query runs.</p>'; return;
    }
    q = { username: { $eq: parsed.username }, password: { $eq: parsed.password } };
   } else q = { username: parsed.username, password: parsed.password };
   lines.push("db.appUsers.findOne(" + ms(q) + ")");
   code.innerHTML = esc(lines.join("\n"));
   var hit;
   try { hit = users.filter(function (d) { return match(d, reify(q)); })[0]; }
   catch (e) { res.innerHTML = '<p class="lt-errmsg">MongoServerError: ' + esc(e.message) + "</p>"; return; }
   var right = typeof parsed.password === "string" && users.some(function (d) { return d.username === parsed.username && d.password === parsed.password; });
   res.innerHTML = hit ? (right ? '<p class="lt-note"><b class="lt-good">Logged in as ' + esc(hit.username) + "</b> with the right password.</p>" : '<p class="lt-note"><b class="lt-badc">Logged in as ' + esc(hit.username) + " without the password!</b> The operator in the password field matched any stored password.</p>")
    : '<p class="lt-note">findOne returned null: <b>login failed</b>.</p>';
  }
  var mode = LT.select([["u", "Unsafe: put the input straight into the query"], ["s", "Safe: check it is a string and use $eq"]], "u", function () { safe = mode.value === "s"; go(); }, "Code");
  var tries = [["Wrong password", "wrong", false], ["Right password", users[0].password, false], ['{"$ne": null}', '{"$ne": null}', true], ['{"$gt": ""}', '{"$gt": ""}', true], ['{"$regex": ".*"}', '{"$regex": ".*"}', true]];
  el.append(LT.row(LT.field("Server code", mode)), h("div.lt-acts", tries.map(function (t) { return LT.btn(t[0], function () { pI.value = t[1]; json.checked = t[2]; go(); }, "ghost"); })),
   LT.row(LT.field("username", uI), LT.field("password", pI), h("label.lt-field", h("span", "Send the password as JSON"), json), LT.btn("Log in", go, "primary")), code, res);
  [uI, pI, json].forEach(function (x) { x.addEventListener("change", go); });
  go();
 });

 /* ---------- a view (computed on every read) against an on-demand materialized view ---------- */
 LT.register("viewlab", function (el, cfg) {
  var docs = clone(cfg.docs), K = cfg.key, F = cfg.field, pipe = reify(rjson(cfg.pipeline)), snap = null, vReads = 0, mReads = 0, M = null;
  var base = h("div"), vB = h("div"), mB = h("div"), log = h("div.lt-ad-code"), st = h("div"), lines = [];
  var code = codeBox(esc("db.createView(\"" + cfg.view + "\", \"" + cfg.coll + "\", " + cfg.pipeline.replace(/\s+/g, " ") + ")\n\n// on-demand materialized view: run this to refresh it\ndb." + cfg.coll + ".aggregate(" + cfg.pipeline.replace(/\s+/g, " ").replace(/\]\s*$/, ", { $merge: { into: \"" + cfg.mview + "\", whenMatched: \"replace\" } } ]") + ")"));
  function run() { return M.aggregate(docs, pipe); }
  function draw() {
   if (!M) return;
   var live = run(); vReads++;
   base.innerHTML = "";
   base.append(h("small.lt-ad-k", "db." + cfg.coll + " (change " + F + " here)"), LT.table([K, F, ""], docs.map(function (d, i) { return [esc(d[K]), '<input type="number" value="' + d[F] + '" data-i="' + i + '" style="width:5.5rem" aria-label="' + esc(d[K] + " " + F) + '">', esc(d.name || "")]; })));
   [].forEach.call(base.querySelectorAll("input"), function (x) { x.onchange = function () { var v = +x.value, d = docs[+x.getAttribute("data-i")]; if (!isFinite(v) || x.value === "") { x.value = d[F]; return; } d[F] = v; lines.push("db." + cfg.coll + ".updateOne({ " + key(K) + ": " + ms(d[K]) + " }, { $set: { " + key(F) + ": " + v + " } })"); draw(); }; });
   vB.innerHTML = ""; vB.append(h("small.lt-ad-k", "db." + cfg.view + ".find()  (a view: runs the pipeline now)"), codeBox(esc(live.map(function (d) { return mo(d); }).join("\n"))));
   mB.innerHTML = "";
   var stale = 0, rows = (snap || []).map(function (d, i) { var s = !same(d, live[i]); if (s) stale++; return '<span class="' + (s ? "hi" : "") + '">' + esc(mo(d)) + "</span>"; });
   mB.append(h("small.lt-ad-k", "db." + cfg.mview + ".find()  (a stored copy)"), codeBox(snap ? rows.join("\n") : "(empty: refresh it first)"));
   st.innerHTML = ""; st.append(LT.stats([["Pipeline runs for the view", vReads], ["Refreshes of the copy", mReads], ["Stale rows in the copy", snap ? stale : "all"]]),
    LT.note(snap && stale ? "Highlighted rows in the stored copy are out of date. A view is always current because it runs the pipeline on every read; the copy is fast to read but must be refreshed." : "Change a value in the table, then read both again."));
   log.textContent = lines.slice(-4).join("\n") || "// your updates appear here";
  }
  var b = LT.btn("Refresh the copy ($merge)", function () { if (!M) return; snap = run(); mReads++; lines.push("db." + cfg.coll + ".aggregate([ ..., { $merge: { into: \"" + cfg.mview + "\" } } ])"); draw(); }, "primary");
  el.append(code, h("div.lt-split", base, h("div", vB, mB)), h("div.lt-acts", b, LT.btn("Read both again", draw), LT.btn("Reset data", function () { docs = clone(cfg.docs); snap = null; lines = []; vReads = mReads = 0; draw(); }, "ghost")), st, log);
  mingo().then(function (m) { M = m; draw(); }, function () { el.append(LT.note("The MongoDB engine could not load.")); });
 });

 /* ---------- change stream trigger ---------- */
 LT.register("changestream", function (el, cfg) {
  var docs, nid, ev, audit, out, on = true, filt = "all", K = cfg.key || "sku", low = cfg.low || 5, ns = { db: cfg.db || "shopDB", coll: cfg.coll || "products" };
  var evB = h("div.lt-ad-code"), auB = h("div"), outB = h("div.lt-ad-code"), dB = h("div"), err = LT.err();
  function reset() { nid = 0; docs = clone(cfg.docs).map(function (d) { return Object.assign({ _id: ++nid }, d); }); ev = []; audit = []; out = []; draw(); }
  function fire(e, doc) {
   if (filt !== "all" && e.operationType !== filt) return;
   ev.push(e);
   if (!on) return;
   var fd = e.fullDocument;
   audit.push({ action: e.operationType, doc_id: e.documentKey._id, at: "event " + ev.length });
   out.push("Change detected: " + e.operationType + (fd ? " on " + fd[K] : " of _id " + e.documentKey._id + " (a delete has no fullDocument)"));
   if (fd && fd.stock !== undefined && fd.stock < low) out.push("ALERT: " + (fd.name || fd[K]) + " is low in stock!");
  }
  function draw() {
   var so = docs.map(function (d) { return [d[K], d[K] + " (" + (d.name || "") + ")"]; });
   dB.innerHTML = "";
   dB.append(h("small.lt-ad-k", "db." + ns.coll), codeBox(esc(docs.map(function (d) { return mo(d); }).join("\n") || "(empty)")));
   evB.textContent = ev.length ? ev.slice(-4).map(function (e) { return mo(e); }).join("\n") : "// watching... no changes yet";
   auB.innerHTML = ""; auB.append(h("small.lt-ad-k", "db.audit_log (" + audit.length + ")"), codeBox(esc(audit.slice(-5).map(function (d) { return mo(d); }).join("\n") || "(empty)")));
   outB.textContent = out.slice(-6).join("\n") || "// trigger output";
   [selU, selD].forEach(function (s) { var v = s.value; s.innerHTML = ""; so.forEach(function (o) { s.append(h("option", { value: o[0] }, o[1])); }); if (v) s.value = v; });
  }
  var selU = h("select", { "aria-label": "Product" }), selD = h("select", { "aria-label": "Product to delete" }), stk = LT.input(3, { type: "number", label: "New stock" });
  var newD = LT.input('{ sku: "P5", name: "Pen", price: 50, stock: 100 }', { label: "New document" }); newD.style.width = "100%";
  function upd() {
   err.textContent = "";
   var d = docs.filter(function (x) { return x[K] === selU.value; })[0], v = +stk.value;
   if (!d) { err.textContent = "Pick a product."; return; } if (stk.value === "" || !isFinite(v)) { err.textContent = "Type a number for the stock."; return; }
   d.stock = v; fire({ operationType: "update", ns: ns, documentKey: { _id: d._id }, updateDescription: { updatedFields: { stock: v }, removedFields: [] }, fullDocument: clone(d) }, d); draw();
  }
  function ins() {
   err.textContent = "";
   try { var d = rjson(newD.value); if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("write one { ... } document"); d = Object.assign({ _id: ++nid }, d); docs.push(d); fire({ operationType: "insert", ns: ns, documentKey: { _id: d._id }, fullDocument: clone(d) }, d); draw(); }
   catch (e) { err.textContent = "Could not insert: " + e.message; }
  }
  function del() { var i = docs.findIndex(function (x) { return x[K] === selD.value; }); if (i < 0) return; var d = docs.splice(i, 1)[0]; fire({ operationType: "delete", ns: ns, documentKey: { _id: d._id } }, { [K]: d[K] }); draw(); }
  var cb = h("input", { type: "checkbox", onchange: function () { on = cb.checked; } }); cb.checked = true;
  var sf = LT.select([["all", "watch([], { fullDocument: \"updateLookup\" })"], ["update", "watch([{ $match: { operationType: \"update\" } }], ...)"], ["insert", "only inserts"], ["delete", "only deletes"]], "all", function () { filt = sf.value; }, "Filter");
  el.append(LT.row(LT.field("Change stream", sf), h("label.lt-field", h("span", "Trigger code runs"), cb)),
   LT.row(LT.field("Product", selU), LT.field("Stock", stk), LT.btn("updateOne", upd, "primary")), LT.row(newD, LT.btn("insertOne", ins)), LT.row(LT.field("Product", selD), LT.btn("deleteOne", del)), err,
   h("div.lt-split", dB, h("div", h("small.lt-ad-k", "Events from collection.watch() (latest 4)"), evB, h("small.lt-ad-k", "Printed by the trigger"), outB, auB)), h("div.lt-acts", LT.btn("Reset", reset, "ghost")));
  reset();
 });

 /* ---------- database profiler reader ---------- */
 LT.register("profiler", function (el, cfg) {
  var ops = clone(cfg.ops), level = 1, slow = cfg.slowms || 100, view = "all";
  var q = codeBox(""), tb = h("div"), st = h("div");
  var V = { all: ["{}", function () { return true; }], scan: ['{ planSummary: "COLLSCAN" }', function (o) { return o.planSummary === "COLLSCAN"; }], slow: ["{ millis: { $gt: 100 } }", function (o) { return o.millis > 100; }], sort: ["{ hasSortStage: true }", function (o) { return o.hasSortStage; }] };
  function draw() {
   var rec = level === 0 ? [] : ops.filter(function (o) { return level === 2 || o.millis > slow; }), shown = rec.filter(V[view][1]).sort(function (a, b) { return b.millis - a.millis; });
   q.innerHTML = esc("db.setProfilingLevel(" + level + (level === 1 ? ", { slowms: " + slow + " }" : "") + ")\ndb.system.profile.find(" + V[view][0] + ").sort({ millis: -1 })");
   tb.innerHTML = "";
   tb.append(LT.table(["op", "command", "millis", "planSummary", "docsExamined", "nreturned", "sort", "advice"], shown.map(function (o) {
    var bad = o.planSummary === "COLLSCAN" && o.docsExamined > 10 * Math.max(1, o.nreturned), adv = o.fixed ? '<span class="lt-good">tuned</span>' : o.fix ? (bad ? "scan reads " + Math.round(o.docsExamined / Math.max(1, o.nreturned)).toLocaleString() + "× more than it returns. " : "") + (o.hasSortStage ? "Sorted in memory. " : "") + '<button type="button" class="btn small ghost" data-i="' + ops.indexOf(o) + '">' + esc(o.fix.label || "Fix") + "</button>" : "";
    return [o.op, "<code>" + esc(o.cmd) + "</code>", o.millis.toLocaleString(), esc(o.planSummary), o.docsExamined.toLocaleString(), o.nreturned.toLocaleString(), o.hasSortStage ? "yes" : "", adv];
   }), { caption: level === 0 ? "Level 0: the profiler is off, nothing is recorded" : "system.profile (" + shown.length + " of " + ops.length + " operations shown)" }));
   [].forEach.call(tb.querySelectorAll("button[data-i]"), function (b) { b.onclick = function () { var o = ops[+b.getAttribute("data-i")]; Object.assign(o, o.fix.after); o.fixed = true; draw(); }; });
   var tot = ops.reduce(function (s, o) { return s + o.millis; }, 0);
   st.innerHTML = ""; st.append(LT.stats([["Recorded", rec.length + " of " + ops.length], ["Total time of all operations", tot.toLocaleString() + " ms"], ["Still slower than slowms", ops.filter(function (o) { return o.millis > slow; }).length]]));
  }
  var sl = LT.select([[0, "Level 0 (off)"], [1, "Level 1 (slow operations)"], [2, "Level 2 (everything)"]], level, function () { level = +sl.value; draw(); }, "Level");
  el.append(LT.row(LT.field("Profiling level", sl), LT.slider("slowms", 0, 200, 5, slow, function (v) { slow = v; draw(); })), pills([{ name: "All recorded" }, { name: "COLLSCAN" }, { name: "Slower than 100 ms" }, { name: "In-memory sort" }], 0, function (i) { view = ["all", "scan", "slow", "sort"][i]; draw(); }), q, st, tb,
   h("div.lt-acts", LT.btn("Undo all fixes", function () { ops = clone(cfg.ops); draw(); }, "ghost")));
  draw();
 });

})();
