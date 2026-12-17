/* adbms-sys.js: Advanced Database Management Systems labs, part 2: transactions, schedules, locking,
 recovery, file organisation, B+ trees, join costs, replication, sharding and NoSQL models.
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
 // directed graph drawing: nodes [names], edges [[from,to,label,cls]]
 function graph(nodes, edges, o) {
  o = o || {};
  var W = o.w || 300, H = o.h || 200, R = 18, cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - R - 8, pos = {};
  nodes.forEach(function (n, i) { var a = -Math.PI / 2 + 2 * Math.PI * i / Math.max(1, nodes.length); pos[n] = nodes.length === 1 ? [cx, cy] : [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; });
  var id = LT.uid("adm"), svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox", role: "img", "aria-label": o.label || "graph", style: "max-width:" + W + "px" });
  svg.appendChild(LT.svg("defs", null, ["", "bad"].map(function (c) {
   return LT.svg("marker", { id: id + c, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, LT.svg("path", { d: "M0,0L10,5L0,10z", class: "lt-ad-arrow " + c }));
  })));
  edges.forEach(function (e) {
   var a = pos[e[0]], b = pos[e[1]]; if (!a || !b) return;
   var bad = /bad/.test(e[3] || "");
   if (e[0] === e[1]) { svg.appendChild(LT.svg("path", { d: "M" + (a[0] - 8) + "," + (a[1] - R) + " C" + (a[0] - 30) + "," + (a[1] - 55) + " " + (a[0] + 30) + "," + (a[1] - 55) + " " + (a[0] + 8) + "," + (a[1] - R), class: "lt-edge " + (e[3] || ""), "marker-end": o.undirected ? null : "url(#" + id + (bad ? "bad" : "") + ")" })); return; }
   var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
   var two = edges.some(function (f) { return f[0] === e[1] && f[1] === e[0]; }), off = two ? 7 : 0;
   var x1 = a[0] + ux * R - uy * off, y1 = a[1] + uy * R + ux * off, x2 = b[0] - ux * (R + 3) - uy * off, y2 = b[1] - uy * (R + 3) + ux * off;
   svg.appendChild(LT.svg("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: "lt-edge " + (e[3] || ""), "marker-end": o.undirected ? null : "url(#" + id + (bad ? "bad" : "") + ")" }));
   if (e[2]) svg.appendChild(LT.svg("text", { x: (x1 + x2) / 2 - uy * 9, y: (y1 + y2) / 2 + ux * 9 + 4, "text-anchor": "middle", class: "dim", style: "font-size:10px" }, e[2]));
  });
  nodes.forEach(function (n) {
   var p = pos[n], cl = (o.cls && o.cls[n]) || "";
   svg.appendChild(LT.svg("circle", { cx: p[0], cy: p[1], r: R, class: "lt-node " + cl }));
   svg.appendChild(LT.svg("text", { x: p[0], y: p[1] + 4, "text-anchor": "middle" }, n));
  });
  return svg;
 }
 // find a cycle in a directed graph given adjacency {n:[m...]}; returns list of nodes or null
 function cycle(adj) {
  var color = {}, stack = [], found = null;
  function dfs(u) {
   color[u] = 1; stack.push(u);
   (adj[u] || []).some(function (v) {
    if (found) return true;
    if (color[v] === 1) { found = stack.slice(stack.indexOf(v)); return true; }
    if (!color[v]) dfs(v);
    return !!found;
   });
   stack.pop(); color[u] = 2;
  }
  Object.keys(adj).forEach(function (u) { if (!color[u] && !found) dfs(u); });
  return found;
 }
 function topo(nodes, adj) {
  var indeg = {}, order = [];
  nodes.forEach(function (n) { indeg[n] = 0; });
  nodes.forEach(function (n) { (adj[n] || []).forEach(function (m) { indeg[m]++; }); });
  var q = nodes.filter(function (n) { return !indeg[n]; });
  while (q.length) { var n = q.shift(); order.push(n); (adj[n] || []).forEach(function (m) { if (!--indeg[m]) q.push(m); }); }
  return order.length === nodes.length ? order : null;
 }

 /* ---------- ACID bank transfer ---------- */
 LT.register("acid", function (el, cfg) {
  var acc = cfg.accounts, from = acc[0].acc_no, to = acc[1].acc_no, amt = cfg.amount || 5000, useTx = true, crash = "none", frames = [];
  var tb = h("div"), st = h("div"), ex = h("div.lt-explain"), code = codeBox(""), err = LT.err();
  function snap(commit, pend, line, msg, prop) { return { c: clone(commit), p: pend ? clone(pend) : null, line: line, msg: msg, prop: prop }; }
  function plan() {
   var c = {}, f, lines;
   acc.forEach(function (a) { c[a.acc_no] = a.balance; });
   frames = []; err.textContent = "";
   if (from === to) { err.textContent = "Pick two different accounts."; }
   lines = useTx ? ["const s = db.getMongo().startSession()", "const a = s.getDatabase(\"bankDB\").accounts", "s.startTransaction()", "if (a.findOne({ acc_no: \"" + from + "\" }).balance < " + amt + ") s.abortTransaction()",
    "a.updateOne({ acc_no: \"" + from + "\" }, { $inc: { balance: -" + amt + " } })", "a.updateOne({ acc_no: \"" + to + "\" }, { $inc: { balance: " + amt + " } })", "s.commitTransaction()"]
    : ["const a = db.accounts", "if (a.findOne({ acc_no: \"" + from + "\" }).balance < " + amt + ") quit()", "a.updateOne({ acc_no: \"" + from + "\" }, { $inc: { balance: -" + amt + " } })", "a.updateOne({ acc_no: \"" + to + "\" }, { $inc: { balance: " + amt + " } })"];
   code.dataset.lines = JSON.stringify(lines);
   var T = sum(c);
   frames.push(snap(c, null, -1, "Before the transfer the bank holds Rs. " + T.toLocaleString() + " in total.", ""));
   if (from === to || !(amt > 0)) { if (!(amt > 0)) err.textContent = "Enter an amount above 0."; return; }
   var ok = c[from] >= amt;
   if (useTx) {
    frames.push(snap(c, c, 2, "The session starts a transaction. Nothing has changed yet.", ""));
    if (!ok) { frames.push(snap(c, null, 3, from + " has only Rs. " + c[from].toLocaleString() + ", less than " + amt.toLocaleString() + ". abortTransaction() cancels everything: the data stays as it was.", "Consistency")); return; }
    var p = clone(c); p[from] -= amt;
    frames.push(snap(c, p, 4, "The debit is done inside the transaction. Other users still read the old balance of " + from + ".", "Isolation"));
    if (crash === "mid") { frames.push(snap(c, null, 4, "The server crashes before the commit. On restart the unfinished transaction is thrown away, so no money is lost.", "Atomicity")); return; }
    p[to] += amt;
    frames.push(snap(c, p, 5, "The credit is done too. Inside the transaction the total is still Rs. " + T.toLocaleString() + "; outside nothing has changed yet.", "Isolation"));
    frames.push(snap(p, null, 6, "commitTransaction() makes both changes visible together. The total is still Rs. " + T.toLocaleString() + ".", "Consistency"));
    if (crash === "after") frames.push(snap(p, null, 6, "The server crashes after the commit. The journal on disk is replayed at restart, so the new balances survive.", "Durability"));
   } else {
    if (!ok) { frames.push(snap(c, null, 1, "Not enough money in " + from + ", so the script stops before changing anything.", "")); return; }
    c[from] -= amt;
    frames.push(snap(c, null, 2, "Without a transaction the debit is saved at once. Anyone reading now sees the money gone from " + from + " but not yet in " + to + ".", "No isolation"));
    if (crash === "mid") { frames.push(snap(c, null, 2, "The server crashes before the credit runs. The debit stays: Rs. " + amt.toLocaleString() + " has vanished from the bank.", "No atomicity")); return; }
    c[to] += amt;
    frames.push(snap(c, null, 3, "The credit is saved. The total is right again, but only because nothing failed in between.", ""));
    if (crash === "after") frames.push(snap(c, null, 3, "A crash now loses nothing: each single-document update was already journaled.", "Durability"));
   }
  }
  function sum(o) { return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); }
  function render(i) {
   var f = frames[i], lines = JSON.parse(code.dataset.lines || "[]");
   code.innerHTML = lines.map(function (l, k) { return '<span class="' + (k === f.line ? "hi" : k > f.line ? "dim" : "") + '">' + esc(l) + "</span>"; }).join("\n");
   tb.innerHTML = "";
   tb.append(LT.table(["Account", "Holder", "Saved (committed)", "Inside the transaction", "Another user reads"], acc.map(function (a) {
    var k = a.acc_no, ch = f.p && f.p[k] !== f.c[k];
    return [k, esc(a.holder), f.c[k].toLocaleString(), f.p ? (ch ? "<b>" + f.p[k].toLocaleString() + "</b>" : f.p[k].toLocaleString()) : "", f.c[k].toLocaleString()];
   }), { hi: function (j) { return acc[j].acc_no === from || acc[j].acc_no === to; } }));
   st.innerHTML = ""; st.append(LT.stats([["Total saved", "Rs. " + sum(f.c).toLocaleString()], ["Property shown", f.prop || "(none yet)"]]));
   ex.textContent = f.msg;
  }
  var player = LT.player({ frames: 1, render: render, ms: 1300 });
  function redo() { plan(); player.reset(frames.length); }
  var opts = acc.map(function (a) { return [a.acc_no, a.acc_no + " (" + a.holder + ")"]; });
  var sF = LT.select(opts, from, function () { from = sF.value; redo(); }, "From"), sT = LT.select(opts, to, function () { to = sT.value; redo(); }, "To");
  var iA = LT.input(amt, { type: "number", min: 1, step: 500, on: function () { amt = +iA.value; redo(); } });
  var sM = LT.select([["tx", "With a transaction"], ["no", "Without a transaction"]], "tx", function () { useTx = sM.value === "tx"; redo(); }, "Mode");
  var sC = LT.select([["none", "No crash"], ["mid", "Crash between debit and credit"], ["after", "Crash after the last step"]], crash, function () { crash = sC.value; redo(); }, "Crash");
  el.append(LT.row(LT.field("From", sF), LT.field("To", sT), LT.field("Amount (Rs.)", iA), LT.field("Mode", sM), LT.field("Failure", sC)), err, code, player.el, ex, tb, st);
  redo();
 });

 /* ---------- schedules: conflicts, precedence graph, anomalies ---------- */
 function parseOps(s) {
  var toks = s.replace(/[,;]/g, " ").trim().split(/\s+/).filter(Boolean), ops = [];
  toks.forEach(function (t) {
   var m = /^([RrWw])(\d)\(?([A-Za-z]\w*)\)?$/.exec(t), c = /^([CcAa])(\d)$/.exec(t);
   if (m) ops.push({ k: m[1].toUpperCase(), t: "T" + m[2], x: m[3].toUpperCase(), s: m[1].toUpperCase() + m[2] + "(" + m[3].toUpperCase() + ")" });
   else if (c) ops.push({ k: c[1].toUpperCase(), t: "T" + c[2], s: c[1].toUpperCase() + c[2] });
   else throw new Error("I cannot read \"" + t + "\". Write steps like R1(A), W2(B), C1 or A2.");
  });
  var ended = {};
  ops.forEach(function (o) { if (ended[o.t]) throw new Error(o.t + " has a step after its " + (ended[o.t] === "C" ? "commit" : "abort") + "."); if (o.k === "C" || o.k === "A") ended[o.t] = o.k; });
  return ops;
 }
 function txList(ops) { var t = []; ops.forEach(function (o) { if (t.indexOf(o.t) < 0) t.push(o.t); }); return t.sort(); }
 function analyse(ops) {
  var T = txList(ops), aborted = {}, commitAt = {}, edges = {}, adj = {}, pairs = [], an = [];
  ops.forEach(function (o, i) { if (o.k === "A") aborted[o.t] = 1; if (o.k === "C") commitAt[o.t] = i; });
  T.forEach(function (t) { adj[t] = []; });
  ops.forEach(function (a, i) {
   if (!a.x || aborted[a.t]) return;
   for (var j = i + 1; j < ops.length; j++) {
    var b = ops[j];
    if (b.x === a.x && b.t !== a.t && !aborted[b.t] && (a.k === "W" || b.k === "W")) {
     pairs.push([i, j]);
     var e = a.t + ">" + b.t;
     if (!edges[e]) { edges[e] = []; adj[a.t].push(b.t); }
     if (edges[e].indexOf(a.x) < 0) edges[e].push(a.x);
    }
   }
  });
  ops.forEach(function (w, p) {
   if (w.k !== "W") return;
   for (var q = p + 1; q < ops.length; q++) {
    var w2 = ops[q];
    if (w2.k === "W" && w2.x === w.x && w2.t !== w.t) {
     var lastR = -1; for (var r = 0; r < q; r++) if (ops[r].k === "R" && ops[r].t === w2.t && ops[r].x === w.x) lastR = r;
     if (lastR >= 0 && lastR < p) an.push(["Lost update", w.t + " writes " + w.x + " at step " + (p + 1) + ", but " + w2.t + " read " + w.x + " before that (step " + (lastR + 1) + ") and overwrites it at step " + (q + 1) + "."]);
     break;
    }
   }
  });
  ops.forEach(function (r, q) {
   if (r.k !== "R") return;
   for (var p = q - 1; p >= 0; p--) {
    var w = ops[p];
    if (w.k === "W" && w.x === r.x) {
     if (w.t !== r.t && !(commitAt[w.t] < q)) an.push(["Dirty read", r.t + " reads " + r.x + " at step " + (q + 1) + " after " + w.t + " changed it, before " + w.t + " committed" + (aborted[w.t] ? ", and " + w.t + " later aborts" : "") + "."]);
     break;
    }
   }
   for (var z = q + 1; z < ops.length; z++) {
    if (ops[z].k === "R" && ops[z].t === r.t && ops[z].x === r.x) {
     var mid = ops.slice(q + 1, z).filter(function (o) { return o.k === "W" && o.x === r.x && o.t !== r.t; });
     if (mid.length) an.push(["Unrepeatable read", r.t + " reads " + r.x + " at steps " + (q + 1) + " and " + (z + 1) + ", and " + mid[0].t + " changes " + r.x + " in between."]);
     break;
    }
   }
  });
  var rec = true, recWhy = "";
  ops.forEach(function (r, q) {
   if (r.k !== "R") return;
   for (var p = q - 1; p >= 0; p--) { var w = ops[p]; if (w.k === "W" && w.x === r.x) { if (w.t !== r.t && commitAt[r.t] !== undefined && !(commitAt[w.t] < commitAt[r.t])) { rec = false; recWhy = r.t + " read " + r.x + " written by " + w.t + " but commits first."; } break; } }
  });
  var live = T.filter(function (t) { return !aborted[t]; });
  var cyc = cycle(adj), order = cyc ? null : topo(live, adj);
  return { T: T, live: live, edges: edges, adj: adj, pairs: pairs, an: an, cyc: cyc, order: order, aborted: aborted, rec: rec, recWhy: recWhy };
 }
 LT.register("schedule", function (el, cfg) {
  var ta = LT.input(cfg.start || "R1(A) R2(A) W1(A) W2(A) C1 C2", { label: "Schedule" }); ta.style.width = "100%";
  var err = LT.err(), tl = h("div"), gr = h("div"), rep = h("div");
  function go() {
   err.textContent = ""; tl.innerHTML = ""; gr.innerHTML = ""; rep.innerHTML = "";
   var ops; try { ops = parseOps(ta.value); } catch (e) { err.textContent = e.message; return; }
   if (!ops.length) { err.textContent = "Type a schedule or pick an example."; return; }
   var a = analyse(ops), T = a.T;
   tl.append(LT.table(["step"].concat(T), ops.map(function (o, i) { return [i + 1].concat(T.map(function (t) { return t === o.t ? "<b>" + o.s + "</b>" : ""; })); }), { caption: "Timeline (read down)", cls: "lt-ad-tl" }));
   var inC = {}; if (a.cyc) a.cyc.forEach(function (n, i) { inC[n + ">" + a.cyc[(i + 1) % a.cyc.length]] = 1; });
   gr.append(h("small.lt-ad-k", "Precedence graph"), graph(T, Object.keys(a.edges).map(function (e) { var p = e.split(">"); return [p[0], p[1], a.edges[e].join(","), inC[e] ? "bad" : "on"]; }), { w: 260, h: 200, label: "precedence graph", cls: a.T.reduce(function (o, t) { o[t] = a.aborted[t] ? "bad" : ""; return o; }, {}) }));
   var v = a.cyc ? '<b class="lt-badc">Not conflict serializable.</b> The graph has a cycle: ' + a.cyc.concat(a.cyc[0]).join(" → ") + "."
    : '<b class="lt-good">Conflict serializable.</b> Same effect as the serial order ' + (a.order.join(" → ") || "(nothing)") + ".";
   var cl = a.pairs.map(function (p) { return ops[p[0]].s + " before " + ops[p[1]].s; });
   rep.append(h("p", { html: v }), LT.note("Conflicting pairs (same item, different transactions, at least one write): " + (cl.length ? cl.join(", ") : "none") + "."),
    a.an.length ? LT.table(["Problem", "Where"], a.an.map(function (x) { return ["<b>" + x[0] + "</b>", esc(x[1])]; })) : LT.note("No lost update, dirty read or unrepeatable read in this schedule."),
    LT.note("Recoverable: " + (a.rec ? "yes." : "<b class=\"lt-badc\">no</b>. " + esc(a.recWhy)) + (Object.keys(a.aborted).length ? " Aborted transactions are left out of the graph." : "")));
  }
  var item = LT.select(["A", "B", "C"], "A", null, "Item");
  var bld = h("div.lt-acts", item, ["1", "2", "3"].map(function (n) {
   return [["R", "W"].map(function (k) { return LT.btn(k + n, function () { ta.value = (ta.value + " " + k + n + "(" + item.value + ")").trim(); go(); }, "ghost"); }), LT.btn("C" + n, function () { ta.value = (ta.value + " C" + n).trim(); go(); }, "ghost")];
  }), LT.btn("Undo", function () { ta.value = ta.value.trim().replace(/\s*\S+$/, ""); go(); }), LT.btn("Clear", function () { ta.value = ""; tl.innerHTML = gr.innerHTML = rep.innerHTML = ""; }));
  var pre = cfg.presets || [];
  el.append(pre.length ? h("div.lt-acts", pre.map(function (p) { return LT.btn(p[0], function () { ta.value = p[1]; go(); }); })) : null,
   LT.field("Schedule (R = read, W = write, C = commit, A = abort, digit = transaction)", ta), LT.note("Or build it step by step:"), bld,
   h("div.lt-acts", LT.btn("Check schedule", go, "primary")), err, h("div.lt-split", tl, gr), rep);
  ta.addEventListener("change", go);
  go();
 });

 /* ---------- lost update race: unsafe read-then-save vs $inc vs version check ---------- */
 LT.register("race", function (el, cfg) {
  var start = cfg.start == null ? 10 : cfg.start, mode = "unsafe", srv, U, log;
  var M = { unsafe: "findOne(), then $set: value + 1", inc: "$inc: { value: 1 } (atomic)", version: "version check (optimistic lock)" };
  var srvB = h("div"), logB = h("ol.lt-ad-log"), uB = h("div"), verdict = h("div"), sim = h("div");
  function reset() {
   srv = { value: start, version: 1 }; log = [];
   U = { A: { q: steps(), local: null, done: 0, tries: 1 }, B: { q: steps(), local: null, done: 0, tries: 1 } };
   draw();
  }
  function steps() { return mode === "inc" ? ["inc"] : ["read", "write"]; }
  function step(u) {
   var s = U[u], op = s.q.shift(); if (!op) return;
   if (op === "read") { s.local = { value: srv.value, version: srv.version }; log.push([u, mode === "version" ? "reads value " + srv.value + " and version " + srv.version : "reads value " + srv.value, ""]); }
   else if (op === "inc") { srv.value += 1; s.done = 1; log.push([u, "$inc on the server: value becomes " + srv.value, "w"]); }
   else if (mode === "unsafe") { var old = srv.value; srv.value = s.local.value + 1; s.done = 1; log.push([u, "saves " + s.local.value + " + 1 = " + srv.value + (old !== s.local.value ? " (overwrites " + old + ": an update is lost)" : ""), old !== s.local.value ? "cut" : "w"]); }
   else if (srv.version === s.local.version) { srv.value = s.local.value + 1; srv.version++; s.done = 1; log.push([u, "updateOne({ version: " + s.local.version + " }) matches: value " + srv.value + ", version " + srv.version, "w"]); }
   else { s.tries++; s.q.push("read", "write"); log.push([u, "updateOne({ version: " + s.local.version + " }) matches 0 documents (version is now " + srv.version + "): read again and retry", "cut"]); }
   draw();
  }
  function draw() {
   srvB.innerHTML = ""; srvB.append(LT.stats([["Server value", srv.value]].concat(mode === "version" ? [["version", srv.version]] : [])));
   logB.innerHTML = ""; log.forEach(function (l) { logB.append(h("li." + (l[2] || "x"), "User " + l[0] + " " + l[1])); });
   uB.innerHTML = "";
   ["A", "B"].forEach(function (u) { var s = U[u]; uB.append(LT.btn(s.q.length ? "User " + u + ": " + s.q[0] : "User " + u + " is done", function () { step(u); }, s.q.length ? "primary" : "ghost")); });
   var fin = !U.A.q.length && !U.B.q.length;
   verdict.innerHTML = fin ? (srv.value === start + 2 ? '<b class="lt-good">Correct: ' + srv.value + ".</b> Both increments were kept." : '<b class="lt-badc">Wrong: ' + srv.value + " instead of " + (start + 2) + ".</b> One update was lost because both users read the same old value.") : "Expected at the end: " + (start + 2) + " (two increments).";
  }
  function plan(seq) { reset(); seq.split("").forEach(function (u) { step(u); }); }
  function thousand() {
   var r = LT.rng(7), v = 0, ver = 1, lost = 0, retry = 0;
   for (var k = 0; k < 1000; k++) {
    var qa = steps(), qb = steps(), la = null, lb = null;
    while (qa.length || qb.length) {
     var u = !qa.length ? "B" : !qb.length ? "A" : r() < 0.5 ? "A" : "B", q = u === "A" ? qa : qb, op = q.shift();
     var loc = u === "A" ? la : lb;
     if (op === "inc") v++;
     else if (op === "read") { loc = { v: v, ver: ver }; }
     else if (mode === "unsafe") { if (v !== loc.v) lost++; v = loc.v + 1; }
     else if (loc.ver === ver) { v = loc.v + 1; ver++; } else { retry++; q.push("read", "write"); }
     if (u === "A") la = loc; else lb = loc;
    }
   }
   sim.innerHTML = "";
   sim.append(LT.stats([["Final value", v], ["Expected", 2000], ["Lost updates", 2000 - v]].concat(mode === "version" ? [["Retries", retry]] : [])),
    LT.note(mode === "unsafe" ? "Two users each add 1 a thousand times, and the steps mix at random. Every time both read before either saves, one +1 disappears." : mode === "inc" ? "$inc reads and changes the value in one step on the server, so no update can be lost." : "A save based on an old version matches nothing, so that user reads again and retries. Slower, but nothing is lost."));
  }
  var sm = LT.select(Object.keys(M).map(function (k) { return [k, M[k]]; }), mode, function () { mode = sm.value; sim.innerHTML = ""; reset(); }, "Method");
  el.append(LT.row(LT.field("How each user adds 1", sm)),
   h("div.lt-acts", LT.btn("Both read first", function () { plan(mode === "inc" ? "AB" : "ABAB"); }, "ghost"), LT.btn("A finishes, then B", function () { plan(mode === "inc" ? "AB" : "AABB"); }, "ghost"), LT.btn("Start again", reset, "ghost")),
   LT.note("Or click the users' next steps yourself, in any order:"), uB, srvB, logB, verdict,
   h("div.lt-acts", LT.btn("Run 1000 rounds at random", thousand, "primary")), sim);
  reset();
 });

 /* ---------- lock manager: strict 2PL with deadlock detection, or timestamp ordering ---------- */
 function s2pl(ops) {
  var q = ops.map(function (o, i) { return Object.assign({ i: i }, o); }), locks = {}, waits = {}, blocked = {}, aborted = {}, done = {}, ran = [], frames = [];
  function holds(t, x) { var L = locks[x]; return L && L.holders.indexOf(t) >= 0 ? L.mode : null; }
  function canGet(t, x, need, fromQueue) {
   var L = locks[x];
   var mine = L && L.holders.indexOf(t) >= 0;
   if (!fromQueue && !mine && waits[x] && waits[x].length) return false;
   if (!L || !L.holders.length) return true;
   if (need === "S") return L.mode === "S";
   return L.holders.length === 1 && L.holders[0] === t;
  }
  function grant(t, x, need) { var L = locks[x]; if (!L || !L.holders.length) locks[x] = { mode: need, holders: [t] }; else if (L.holders.indexOf(t) < 0) L.holders.push(t); else if (need === "X") L.mode = "X"; }
  function wfg() {
   var e = [], adj = {};
   Object.keys(waits).forEach(function (x) { waits[x].forEach(function (w) { (locks[x] ? locks[x].holders : []).forEach(function (hh) { if (hh !== w.t) { e.push([w.t, hh, x]); (adj[w.t] = adj[w.t] || []).push(hh); } }); }); });
   return { e: e, adj: adj };
  }
  function snap(msg, cyc) {
   var g = wfg(), inC = {};
   if (cyc) cyc.forEach(function (n, i) { inC[n + ">" + cyc[(i + 1) % cyc.length]] = 1; });
   frames.push({ msg: msg, ran: ran.slice(), rows: Object.keys(Object.assign({}, locks, waits)).sort().map(function (x) { var L = locks[x]; return [x, L && L.holders.length ? L.mode : "", L ? L.holders.join(", ") : "", (waits[x] || []).map(function (w) { return w.t + " (" + w.need + ")"; }).join(", ")]; }), edges: g.e.map(function (a) { return [a[0], a[1], a[2], inC[a[0] + ">" + a[1]] ? "bad" : "on"]; }), aborted: Object.assign({}, aborted), done: Object.assign({}, done) });
  }
  function release(t) {
   Object.keys(locks).forEach(function (x) { var L = locks[x]; L.holders = L.holders.filter(function (y) { return y !== t; }); if (!L.holders.length) delete locks[x]; });
   Object.keys(waits).forEach(function (x) { waits[x] = waits[x].filter(function (w) { return w.t !== t; }); if (!waits[x].length) delete waits[x]; });
   var granted = [];
   Object.keys(waits).forEach(function (x) {
    while (waits[x] && waits[x].length) {
     var w = waits[x][0];
     if (!canGet(w.t, x, w.need, true)) break;
     waits[x].shift(); if (!waits[x].length) delete waits[x];
     grant(w.t, x, w.need); delete blocked[w.t]; ran.push(w.op.s); granted.push(w.t + " gets the " + w.need + " lock on " + x + " and runs " + w.op.s);
    }
   });
   return granted;
  }
  snap("Nothing is locked yet. Reads need a shared (S) lock, writes an exclusive (X) lock, and strict 2PL keeps every lock until commit.");
  var guard = 0;
  while (q.length && guard++ < 200) {
   var k = q.findIndex(function (o) { return !blocked[o.t] && !aborted[o.t]; });
   if (k < 0) { snap("Every remaining step belongs to a waiting transaction."); break; }
   var o = q.splice(k, 1)[0];
   if (o.k === "C" || o.k === "A") {
    done[o.t] = o.k; ran.push(o.s);
    var g = release(o.t);
    snap(o.t + (o.k === "C" ? " commits" : " aborts") + " and releases all its locks (shrinking phase)." + (g.length ? " Then " + g.join("; ") + "." : ""));
    continue;
   }
   var need = o.k === "R" ? "S" : "X", have = holds(o.t, o.x);
   if (have === "X" || have === need) { ran.push(o.s); snap(o.t + " already holds the " + have + " lock on " + o.x + ", so " + o.s + " runs at once."); continue; }
   if (canGet(o.t, o.x, need, false)) { grant(o.t, o.x, need); ran.push(o.s); snap(o.t + (have ? " upgrades its S lock to X on " : " gets the " + need + " lock on ") + o.x + " and runs " + o.s + "."); continue; }
   (waits[o.x] = waits[o.x] || []).push({ t: o.t, need: need, op: o }); blocked[o.t] = o;
   var L = locks[o.x], who = L ? L.holders.filter(function (y) { return y !== o.t; }).join(" and ") : "";
   var cyc = cycle(wfg().adj);
   snap(o.t + " asks for " + (have ? "an upgrade to X" : "the " + need + " lock") + " on " + o.x + " but " + (who ? who + " hold" + (who.indexOf(" and ") > 0 ? "" : "s") + " a conflicting lock" : "others are queued first") + ", so " + o.t + " waits." + (cyc ? " The wait-for graph now has a cycle: deadlock." : ""), cyc);
   if (cyc) {
    var victim = cyc.slice().sort().pop();
    aborted[victim] = 1; delete blocked[victim];
    q = q.filter(function (x) { return x.t !== victim; });
    var gg = release(victim);
    snap("Deadlock: " + cyc.concat(cyc[0]).join(" waits for ") + ". The system aborts the youngest, " + victim + ", and releases its locks." + (gg.length ? " Then " + gg.join("; ") + "." : ""));
   }
  }
  return frames;
 }
 function tso(ops, thomas) {
  var ts = {}, n = 0, R = {}, W = {}, aborted = {}, ran = [], frames = [], skipped = [];
  ops.forEach(function (o) { if (!(o.t in ts)) ts[o.t] = ++n; });
  function snap(msg) { frames.push({ msg: msg, ran: ran.slice(), rows: Object.keys(Object.assign({}, R, W)).sort().map(function (x) { return [x, R[x] || 0, W[x] || 0]; }), aborted: Object.assign({}, aborted) }); }
  snap("Each transaction gets a timestamp when it starts: " + Object.keys(ts).map(function (t) { return "TS(" + t + ") = " + ts[t]; }).join(", ") + ". Older (smaller) timestamps must come first.");
  ops.forEach(function (o) {
   if (aborted[o.t]) return;
   var t = ts[o.t], x = o.x;
   if (o.k === "C" || o.k === "A") { ran.push(o.s); snap(o.t + (o.k === "C" ? " commits." : " aborts.")); return; }
   if (o.k === "R") {
    if (t < (W[x] || 0)) { aborted[o.t] = 1; snap(o.s + " is rejected: TS(" + o.t + ") = " + t + " is older than W-TS(" + x + ") = " + W[x] + ". A younger transaction already wrote " + x + ", so " + o.t + " is rolled back (it would restart with a new timestamp)."); return; }
    R[x] = Math.max(R[x] || 0, t); ran.push(o.s); snap(o.s + " runs. R-TS(" + x + ") becomes " + R[x] + "."); return;
   }
   if (t < (R[x] || 0)) { aborted[o.t] = 1; snap(o.s + " is rejected: a younger transaction (R-TS = " + R[x] + ") already read " + x + ". " + o.t + " is rolled back."); return; }
   if (t < (W[x] || 0)) {
    if (thomas) { skipped.push(o.s); ran.push("(" + o.s + " skipped)"); snap(o.s + " is out of date (W-TS(" + x + ") = " + W[x] + "). With the Thomas write rule it is simply ignored."); return; }
    aborted[o.t] = 1; snap(o.s + " is rejected: a younger transaction already wrote " + x + " (W-TS = " + W[x] + "). " + o.t + " is rolled back."); return;
   }
   W[x] = t; ran.push(o.s); snap(o.s + " runs. W-TS(" + x + ") becomes " + t + ".");
  });
  return frames;
 }
 LT.register("lockmgr", function (el, cfg) {
  var inp = LT.input(cfg.start || "R1(A) R2(B) W1(B) W2(A) C1 C2", { label: "Schedule" }); inp.style.width = "100%";
  var mode = cfg.mode || "2pl", thomas = false, frames = [], ops = [], T = [];
  var err = LT.err(), ex = h("div.lt-explain"), tb = h("div"), gb = h("div"), rb = h("div");
  function render(i) {
   var f = frames[i]; if (!f) return;
   ex.textContent = f.msg;
   tb.innerHTML = ""; gb.innerHTML = "";
   if (mode === "2pl") {
    tb.append(LT.table(["Item", "Lock", "Held by", "Waiting"], f.rows.length ? f.rows : [["(none)", "", "", ""]], { caption: "Lock table" }));
    gb.append(h("small.lt-ad-k", "Wait-for graph (A → B: A waits for B)"), graph(T, f.edges, { w: 240, h: 190, label: "wait-for graph", cls: T.reduce(function (o, t) { o[t] = f.aborted[t] ? "bad" : f.done[t] ? "ok" : ""; return o; }, {}) }));
   } else tb.append(LT.table(["Item", "R-TS", "W-TS"], f.rows.length ? f.rows : [["(none)", 0, 0]], { caption: "Read and write timestamps" }));
   rb.innerHTML = "Executed so far: <code>" + (esc(f.ran.join(" ")) || "(nothing)") + "</code>" + (Object.keys(f.aborted).length ? " · Rolled back: " + Object.keys(f.aborted).join(", ") : "");
  }
  var player = LT.player({ frames: 1, render: render, ms: 1200 });
  function go() {
   err.textContent = "";
   try { ops = parseOps(inp.value); } catch (e) { err.textContent = e.message; return; }
   T = txList(ops);
   frames = mode === "2pl" ? s2pl(ops) : tso(ops, thomas);
   player.reset(frames.length);
  }
  var sm = LT.select([["2pl", "Strict two-phase locking"], ["to", "Timestamp ordering"]], mode, function () { mode = sm.value; tl.hidden = mode !== "to"; go(); }, "Protocol");
  var cb = h("input", { type: "checkbox", onchange: function () { thomas = cb.checked; go(); } }), tl = h("label.lt-field", h("span", "Thomas write rule"), cb); tl.hidden = mode !== "to";
  var pre = cfg.presets || [];
  el.append(pre.length ? h("div.lt-acts", pre.map(function (p) { return LT.btn(p[0], function () { inp.value = p[1]; go(); }, "ghost"); })) : null,
   LT.field("Schedule (R1(A) = T1 reads A, W2(B) = T2 writes B, C1 = T1 commits)", inp), LT.row(LT.field("Protocol", sm), tl, LT.btn("Run", go, "primary")), err,
   player.el, ex, h("div.lt-split", tb, gb), h("p.lt-note", rb));
  inp.addEventListener("change", go);
  go();
 });

 /* ---------- write-ahead log recovery (undo/redo with a checkpoint) ---------- */
 function parseLog(s) {
  return s.split(/\n/).map(function (l) { return l.replace(/[<>]/g, " ").trim(); }).filter(Boolean).map(function (l, i) {
   var p = l.split(/[\s,]+/);
   if (/^checkpoint$/i.test(p[0])) return { k: "ckpt", s: "CHECKPOINT" };
   var t = /^T\d+$/i.test(p[0]) ? p[0].toUpperCase() : null;
   if (!t) throw new Error("line " + (i + 1) + " should start with a transaction like T1, or be CHECKPOINT");
   var w = (p[1] || "").toLowerCase();
   if (w === "start" || w === "begin") return { k: "start", t: t, s: t + " START" };
   if (w === "commit") return { k: "commit", t: t, s: t + " COMMIT" };
   if (w === "abort") return { k: "abort", t: t, s: t + " ABORT" };
   var q = w === "write" || w === "update" ? p.slice(2) : p.slice(1);
   if (q.length !== 3 || !/^[A-Za-z]\w*$/.test(q[0]) || isNaN(+q[1]) || isNaN(+q[2])) throw new Error("line " + (i + 1) + ": write an update as \"" + t + " write A 100 50\" (item, old value, new value)");
   return { k: "upd", t: t, x: q[0].toUpperCase(), o: +q[1], n: +q[2], s: t + " " + q[0].toUpperCase() + ": " + q[1] + " → " + q[2] };
  });
 }
 function recover(log, cut, diskMode) {
  var L = log.slice(0, cut + 1), init = {}, frames = [];
  log.forEach(function (r) { if (r.k === "upd" && !(r.x in init)) init[r.x] = r.o; });
  var ck = -1; L.forEach(function (r, i) { if (r.k === "ckpt") ck = i; });
  var disk = clone(init);
  L.forEach(function (r, i) { if (r.k === "upd" && (diskMode === "all" || i < ck)) disk[r.x] = r.n; });
  var win = {}, seen = {};
  L.forEach(function (r) { if (r.t) seen[r.t] = 1; if (r.k === "commit") win[r.t] = 1; });
  var lose = Object.keys(seen).filter(function (t) { return !win[t]; }).sort(), W = Object.keys(win).sort();
  var db = clone(disk);
  frames.push({ db: clone(db), at: cut, msg: "Crash after record " + (cut + 1) + ". " + (diskMode === "all" ? "Assume every logged change had reached the disk." : ck >= 0 ? "Assume only changes before the checkpoint had reached the disk." : "No checkpoint yet, so assume no change had reached the disk.") });
  frames.push({ db: clone(db), at: -1, msg: "Analysis: scan the log. Committed (redo): " + (W.join(", ") || "none") + ". Not committed (undo): " + (lose.join(", ") || "none") + "." });
  for (var i = L.length - 1; i >= 0; i--) { var r = L[i]; if (r.k === "upd" && !win[r.t]) { db[r.x] = r.o; frames.push({ db: clone(db), at: i, msg: "Undo (going backwards): " + r.t + " did not commit, so " + r.x + " gets its old value " + r.o + "." }); } }
  var from = ck >= 0 ? ck : 0;
  frames.push({ db: clone(db), at: from, msg: "Redo starts " + (ck >= 0 ? "at the checkpoint: changes before it are already on disk." : "at the beginning of the log (no checkpoint).") });
  for (var j = from; j < L.length; j++) { var u = L[j]; if (u.k === "upd" && win[u.t]) { db[u.x] = u.n; frames.push({ db: clone(db), at: j, msg: "Redo (going forwards): " + u.t + " committed, so " + u.x + " is set to " + u.n + " again." }); } }
  var want = clone(init); L.forEach(function (r) { if (r.k === "upd" && win[r.t]) want[r.x] = r.n; });
  frames.push({ db: clone(db), at: -1, ok: same(db, want), msg: same(db, want) ? "Recovery done. The database holds exactly the work of the committed transactions." : "Something is off: compare with the committed values." });
  return { frames: frames, init: init, want: want, disk: disk };
 }
 LT.register("walrec", function (el, cfg) {
  var ta = h("textarea.lt-mono", { rows: 8, spellcheck: "false", "aria-label": "Log" }); ta.value = cfg.log || "";
  var cut = cfg.crash == null ? 99 : cfg.crash, diskMode = "all", log = [], R = null;
  var err = LT.err(), list = h("ol.lt-ad-log"), ex = h("div.lt-explain"), tb = h("div");
  function render(i) {
   var f = R.frames[i];
   [].forEach.call(list.children, function (li, k) { li.className = k > cut ? "after" : k === f.at ? "on" : log[k].k === "commit" ? "w" : ""; });
   ex.textContent = f.msg;
   tb.innerHTML = "";
   tb.append(LT.table(["Item", "Before any transaction", "On disk at the crash", "Now", "Correct value"], Object.keys(R.init).sort().map(function (x) { return [x, R.init[x], R.disk[x], "<b>" + f.db[x] + "</b>", R.want[x]]; })));
  }
  var player = LT.player({ frames: 1, render: render, ms: 1100 });
  function go() {
   err.textContent = "";
   try { log = parseLog(ta.value); } catch (e) { err.textContent = e.message; return; }
   if (!log.length) { err.textContent = "The log is empty."; return; }
   cut = Math.min(cut, log.length - 1);
   list.innerHTML = "";
   log.forEach(function (r, k) { list.append(h("li", { title: "Crash after this record", onclick: function () { cut = k; go(); } }, r.s + (k === cut ? "   ← crash here" : ""))); });
   R = recover(log, cut, diskMode);
   player.reset(R.frames.length);
  }
  var sd = LT.select([["all", "Every logged change was on disk"], ["ckpt", "Only changes before the checkpoint were on disk"]], diskMode, function () { diskMode = sd.value; go(); }, "Disk at crash");
  el.append(h("div.lt-split", h("div", LT.field("Log (one record per line)", ta), h("div.lt-acts", LT.btn("Read the log", go, "primary"))), h("div", h("small.lt-ad-k", "Click a record to crash right after it"), list)),
   LT.row(LT.field("What reached the disk", sd)), err, player.el, ex, tb);
  go();
 });

 /* ---------- file organisation: heap, sorted and hashed files ---------- */
 LT.register("fileorg", function (el, cfg) {
  var mode = cfg.mode || "heap", cap = cfg.cap || 3, B = cfg.buckets || 3, pages, buckets, tot = { r: 0, w: 0 }, last = null;
  var box = h("div"), st = h("div"), msg = h("div.lt-explain"), err = LT.err();
  var keyIn = LT.input(cfg.key || 23, { type: "number", label: "Key" }), lo = LT.input(20, { type: "number", label: "From" }), hi = LT.input(40, { type: "number", label: "To" });
  function all() { var a = []; if (mode === "hash") buckets.forEach(function (c) { c.forEach(function (p) { a = a.concat(p); }); }); else pages.forEach(function (p) { a = a.concat(p); }); return a.filter(function (x) { return x !== null; }); }
  function pack(list) { var p = []; for (var i = 0; i < list.length; i += cap) p.push(list.slice(i, i + cap)); return p; }
  function build() {
   tot = { r: 0, w: 0 }; last = null;
   pages = []; buckets = []; for (var b = 0; b < B; b++) buckets.push([[]]);
   (cfg.keys || []).forEach(function (k) { ins(k); });
   tot = { r: 0, w: 0 }; last = null; draw();
  }
  function findSorted(k) {
   var lo2 = 0, hi2 = pages.length - 1, rd = [], at = -1;
   while (lo2 <= hi2) {
    var mid = (lo2 + hi2) >> 1, p = pages[mid]; rd.push(mid);
    if (k < p[0]) hi2 = mid - 1; else if (k > p[p.length - 1]) lo2 = mid + 1; else { at = mid; break; }
   }
   return { rd: rd, at: at, pos: at >= 0 ? at : Math.min(lo2, pages.length - 1) };
  }
  function search(k) {
   var rd = [], at = null;
   if (mode === "heap") { for (var i = 0; i < pages.length; i++) { rd.push("p" + i); if (pages[i].indexOf(k) >= 0) { at = "p" + i; break; } } }
   else if (mode === "sorted") { var f = findSorted(k); rd = f.rd.map(function (i) { return "p" + i; }); if (f.at >= 0 && pages[f.at].indexOf(k) >= 0) at = "p" + f.at; }
   else { var b = ((k % B) + B) % B; for (var j = 0; j < buckets[b].length; j++) { rd.push("b" + b + "." + j); if (buckets[b][j].indexOf(k) >= 0) { at = "b" + b + "." + j; break; } } }
   return { rd: rd, at: at };
  }
  function changed(before) { var w = []; pages.forEach(function (p, i) { if (!before[i] || !same(p, before[i])) w.push("p" + i); }); for (var i = pages.length; i < before.length; i++) w.push("p" + i); return w; }
  function ins(k) {
   var s = search(k);
   if (s.at) return { rd: [], wr: [], m: "Key " + k + " is already stored. Keys are unique in this file." };
   if (mode === "heap") {
    var lp = pages.length - 1, rd = lp >= 0 ? ["p" + lp] : [];
    if (lp >= 0 && pages[lp].length < cap) { pages[lp].push(k); return { rd: rd, wr: ["p" + lp], m: "Heap insert: read the last page, put " + k + " in the free slot, write it back. No ordering work." }; }
    pages.push([k]); return { rd: rd, wr: ["p" + (pages.length - 1)], m: "Heap insert: the last page is full, so a new page is added at the end for " + k + "." };
   }
   if (mode === "sorted") {
    var f = findSorted(k), before = clone(pages), list = all(); list.push(k); list.sort(function (a, b) { return a - b; });
    pages = pack(list);
    var wr = changed(before), rds = f.rd.map(function (i) { return "p" + i; });
    wr.forEach(function (p) { if (rds.indexOf(p) < 0 && +p.slice(1) < before.length) rds.push(p); });
    return { rd: rds, wr: wr, m: "Sorted insert: binary search finds the page, then " + k + " goes in order and every later record shifts along, so " + wr.length + " page" + (wr.length === 1 ? " is" : "s are") + " rewritten." };
   }
   var b = ((k % B) + B) % B, ch = buckets[b], rdh = [];
   for (var j = 0; j < ch.length; j++) { rdh.push("b" + b + "." + j); if (ch[j].length < cap) { ch[j].push(k); return { rd: rdh, wr: ["b" + b + "." + j], m: "Hash insert: " + k + " mod " + B + " = " + b + ", so it goes to bucket " + b + (j ? " (overflow page " + j + ")" : "") + "." }; } }
   ch.push([k]); return { rd: rdh, wr: ["b" + b + "." + (ch.length - 1)], m: "Hash insert: bucket " + b + " is full, so an overflow page is chained to it. Long chains make hashing slower." };
  }
  function del(k) {
   var s = search(k);
   if (!s.at) return { rd: s.rd, wr: [], m: "Key " + k + " is not in the file (" + s.rd.length + " page reads to find that out)." };
   if (mode === "heap") { var p = pages[+s.at.slice(1)]; p[p.indexOf(k)] = null; return { rd: s.rd, wr: [s.at], m: "Heap delete: scan to the record, mark its slot free (a hole) and write the page." }; }
   if (mode === "sorted") { var before = clone(pages); pages = pack(all().filter(function (x) { return x !== k; })); var wr = changed(before); return { rd: s.rd, wr: wr, m: "Sorted delete: the records after " + k + " move up to keep the file packed and in order, so " + wr.length + " page" + (wr.length === 1 ? " is" : "s are") + " rewritten." }; }
   var q = s.at.slice(1).split("."), pg = buckets[+q[0]][+q[1]]; pg.splice(pg.indexOf(k), 1);
   return { rd: s.rd, wr: [s.at], m: "Hash delete: go straight to bucket " + q[0] + ", remove the record, write the page." };
  }
  function range(a, b) {
   var rd = [], n = 0;
   if (mode === "sorted") {
    var f = findSorted(a); rd = f.rd.map(function (i) { return "p" + i; });
    for (var i = f.pos; i < pages.length && i >= 0; i++) { if (rd.indexOf("p" + i) < 0) rd.push("p" + i); n += pages[i].filter(function (x) { return x >= a && x <= b; }).length; if (pages[i][pages[i].length - 1] > b) break; }
    return { rd: rd, wr: [], m: "Range " + a + " to " + b + " on a sorted file: binary search to the first page, then read on until the keys pass " + b + ". Found " + n + " record(s)." };
   }
   if (mode === "heap") pages.forEach(function (p, i) { rd.push("p" + i); n += p.filter(function (x) { return x !== null && x >= a && x <= b; }).length; });
   else buckets.forEach(function (c, bi) { c.forEach(function (p, j) { rd.push("b" + bi + "." + j); n += p.filter(function (x) { return x >= a && x <= b; }).length; }); });
   return { rd: rd, wr: [], m: "Range " + a + " to " + b + ": " + (mode === "heap" ? "a heap has no order" : "hashing scatters neighbouring keys") + ", so every page must be read. Found " + n + " record(s)." };
  }
  function run(fn) {
   err.textContent = "";
   var k = +keyIn.value;
   if (keyIn.value === "" || !isFinite(k) || Math.floor(k) !== k) { err.textContent = "Type a whole-number key."; return; }
   last = fn(k); tot.r += last.rd.length; tot.w += last.wr.length; draw();
  }
  function pageEl(id, recs, label) {
   var cls = last && last.wr.indexOf(id) >= 0 ? ".wr" : last && last.rd.indexOf(id) >= 0 ? ".rd" : "";
   var cells = []; for (var i = 0; i < cap; i++) { var v = recs[i]; cells.push(h("span.lt-cell" + (v === undefined || v === null ? ".dim" : ""), v === undefined ? "_" : v === null ? "·" : String(v))); }
   return h("div.lt-ad-page" + cls + (label === "overflow" ? ".ov" : ""), h("small", id.replace(/^p/, "page ").replace(/^b(\d+)\.(\d+)$/, "b$1 p$2")), h("div.lt-cells", cells));
  }
  function draw() {
   box.innerHTML = "";
   if (mode === "hash") buckets.forEach(function (c, b) { box.append(h("div.lt-ad-chain", h("span.lt-ad-k", "h(k) = " + b + ":"), c.map(function (p, j) { return [j ? h("span.lt-farrow", { style: { opacity: 1 } }, "→") : null, pageEl("b" + b + "." + j, p, j ? "overflow" : "")]; }))); });
   else box.append(h("div.lt-ad-pages", pages.length ? pages.map(function (p, i) { return pageEl("p" + i, p); }) : h("span.lt-note", "(empty file)")));
   var np = mode === "hash" ? buckets.reduce(function (s, c) { return s + c.length; }, 0) : pages.length;
   st.innerHTML = ""; st.append(LT.stats([["Records", all().length], ["Pages", np], ["Last: page reads", last ? last.rd.length : 0], ["Last: page writes", last ? last.wr.length : 0], ["Total I/O so far", tot.r + tot.w]]));
   msg.textContent = last ? last.m : "Gold outline = page read, red = page written. Pick an operation.";
  }
  var sm = LT.select([["heap", "Heap (unordered)"], ["sorted", "Sorted on the key"], ["hash", "Hashed (k mod buckets)"]], mode, function () { mode = sm.value; build(); }, "File type");
  var sc = LT.select([2, 3, 4], cap, function () { cap = +sc.value; build(); }, "Records per page");
  el.append(LT.row(LT.field("File organisation", sm), LT.field("Records per page", sc), LT.field("Key", keyIn)),
   h("div.lt-acts", LT.btn("Insert", function () { run(ins); }, "primary"), LT.btn("Search", function () { run(function (k) { var s = search(k); return { rd: s.rd, wr: [], m: s.at ? "Found " + k + " after reading " + s.rd.length + " page(s)." : k + " is not stored. " + s.rd.length + " page(s) read to be sure." }; }); }), LT.btn("Delete", function () { run(del); }), LT.btn("Reset", build, "ghost")),
   LT.row(LT.field("Range from", lo), LT.field("to", hi), LT.btn("Range search", function () { var a = +lo.value, b = +hi.value; if (!isFinite(a) || !isFinite(b) || a > b) { err.textContent = "Give a range with from ≤ to."; return; } err.textContent = ""; last = range(a, b); tot.r += last.rd.length; draw(); })),
   err, box, st, msg);
  build();
 });

 /* ---------- collection scan vs index scan cost ---------- */
 LT.register("scancost", function (el, cfg) {
  var N = cfg.n || 100000, bpp = cfg.perPage || 50, sel = cfg.sel || 1, fan = cfg.fanout || 200;
  var out = h("div"), chartB = h("div");
  function cost(s) {
   var P = Math.ceil(N / bpp), m = Math.round(N * s / 100), hgt = Math.max(1, Math.ceil(Math.log(Math.max(2, N)) / Math.log(fan)));
   var leaf = Math.ceil(m / fan) || (m ? 1 : 0);
   return { P: P, m: m, hgt: hgt, scan: P, ix: hgt + leaf + m, cl: hgt + Math.ceil(m / bpp) };
  }
  function draw() {
   var c = cost(sel), be = 100 / bpp;
   out.innerHTML = "";
   out.append(LT.stats([["Documents", N.toLocaleString()], ["Data pages", c.P.toLocaleString()], ["Matching documents", c.m.toLocaleString()], ["Index height", c.hgt]]),
    LT.bars([["Collection scan (COLLSCAN)", c.scan, "b1"], ["Index scan, documents scattered", c.ix, ""], ["Index scan, clustered by the key", c.cl, "b2"]], { fmt: function (v) { return v.toLocaleString() + " pages"; } }),
    LT.note("A collection scan reads every page however few documents match. An index scan reads a few index pages, then fetches each matching document; in the worst case every match sits on a different page. " +
     (c.ix < c.scan ? '<b class="lt-good">Here the index wins.</b>' : '<b class="lt-badc">Here the scan is cheaper:</b> too many documents match.') + " With " + bpp + " documents per page the index stops paying off at about " + LT.fmt(be, 3) + "% of the collection."));
   var mx = Math.min(100, Math.max(be * 4, sel * 1.5)), pts = [], s1 = [], s2 = [], s3 = [];
   for (var i = 0; i <= 40; i++) { var x = mx * i / 40, k = cost(x); s1.push([x, k.scan]); s2.push([x, k.ix]); s3.push([x, k.cl]); }
   chartB.innerHTML = "";
   chartB.append(LT.chart([{ name: "collection scan", pts: s1, cls: "s1" }, { name: "index, scattered", pts: s2, cls: "s0" }, { name: "index, clustered", pts: s3, cls: "s2" }], { xl: "% of documents that match", yl: "page reads", marks: [sel], label: "page reads against selectivity", yr: [0, cost(mx).scan * 2] }));
  }
  var fn = function (v) { return Math.round(Math.pow(10, v)).toLocaleString(); };
  el.append(LT.slider("Documents", 3, 7, 0.1, Math.log10(N), function (v) { N = Math.round(Math.pow(10, v)); draw(); }, fn),
   LT.slider("Documents per page", 5, 200, 5, bpp, function (v) { bpp = v; draw(); }),
   LT.slider("% matching", 0, 30, 0.1, sel, function (v) { sel = v; draw(); }, function (v) { return v + "%"; }), out, chartB);
  draw();
 });

 /* ---------- B+ tree insert and search, step by step ---------- */
 LT.register("bptree", function (el, cfg) {
  var m = cfg.order || 3, root, nid, frames = [], cur = null;
  var ex = h("div.lt-explain"), view = h("div", { style: { "overflow-x": "auto" } }), st = h("div"), err = LT.err();
  var inp = LT.input(cfg.next || 25, { type: "number", label: "Key" }), many = LT.input((cfg.keys || []).join(" "), { label: "Keys to insert" }); many.style.width = "100%";
  function node(leaf) { return { id: ++nid, leaf: leaf, keys: [], kids: [] }; }
  function reset() { nid = 0; root = node(true); }
  function snap(msg, hi, nw) { frames.push({ t: clone(root), msg: msg, hi: hi || [], nw: nw || [] }); }
  function ub(keys, k) { var i = 0; while (i < keys.length && k >= keys[i]) i++; return i; }
  function insert(k, quiet) {
   var path = [], n = root;
   while (!n.leaf) { var i = ub(n.keys, k); path.push([n, i]); if (!quiet) snap("At [" + n.keys.join(" | ") + "]: " + k + (i === 0 ? " is less than " + n.keys[0] : " ≥ " + n.keys[i - 1]) + ", so go to child " + (i + 1) + ".", [n.id]); n = n.kids[i]; }
   if (n.keys.indexOf(k) >= 0) { if (!quiet) snap(k + " is already in the tree. Keys are unique here, so nothing changes.", [n.id]); return; }
   n.keys.splice(ub(n.keys, k), 0, k);
   if (!quiet) snap("Put " + k + " into the leaf in sorted order" + (n.keys.length > m - 1 ? ". The leaf now has " + n.keys.length + " keys but holds at most " + (m - 1) + ": it must split." : "."), [n.id]);
   var child = n;
   while (child.keys.length > m - 1) {
    var right = node(child.leaf), sep;
    if (child.leaf) { var c = Math.ceil(child.keys.length / 2); right.keys = child.keys.splice(c); sep = right.keys[0]; }
    else { var mid = Math.floor(child.keys.length / 2); sep = child.keys[mid]; right.keys = child.keys.splice(mid + 1); child.keys.pop(); right.kids = child.kids.splice(mid + 1); }
    var how = child.leaf ? "Leaf split: [" + child.keys.join(" ") + "] and [" + right.keys.join(" ") + "]. A copy of " + sep + " goes up to the parent (leaves keep every key)." : "Inner node split: [" + child.keys.join(" ") + "] and [" + right.keys.join(" ") + "]. The middle key " + sep + " moves up (it is not kept below).";
    if (!path.length) {
     var r = node(false); r.keys = [sep]; r.kids = [child, right]; root = r;
     if (!quiet) snap(how + " There is no parent, so a new root [" + sep + "] is made: the tree grows one level taller.", [r.id], [child.id, right.id]);
     break;
    }
    var pp = path.pop(), par = pp[0], at = pp[1];
    par.keys.splice(at, 0, sep); par.kids.splice(at + 1, 0, right);
    if (!quiet) snap(how + (par.keys.length > m - 1 ? " The parent now overflows too." : ""), [par.id], [child.id, right.id]);
    child = par;
   }
  }
  function search(k) {
   var n = root, reads = 0;
   while (!n.leaf) { reads++; var i = ub(n.keys, k); snap("Read node [" + n.keys.join(" | ") + "] and follow child " + (i + 1) + ".", [n.id]); n = n.kids[i]; }
   reads++;
   snap((n.keys.indexOf(k) >= 0 ? "Found " + k : k + " is not in the tree") + " in leaf [" + n.keys.join(" ") + "]. Node reads: " + reads + " (the height of the tree).", [n.id]);
  }
  function lay(t) {
   var lv = [], W = 0, sw = (m - 1) * 24 + 8, gap = 14;
   (function walk(n, d) { (lv[d] = lv[d] || []).push(n); n.kids.forEach(function (c) { walk(c, d + 1); }); })(t, 0);
   var pos = {}, depth = lv.length, x = 10;
   (function place(n, d) {
    if (n.leaf || !n.kids.length) { pos[n.id] = [x, 14 + d * 64]; x += sw + gap; return; }
    n.kids.forEach(function (c) { place(c, d + 1); });
    var a = pos[n.kids[0].id][0], b = pos[n.kids[n.kids.length - 1].id][0];
    pos[n.id] = [(a + b) / 2, 14 + d * 64];
   })(t, 0);
   W = Math.max(x, sw + 20); return { pos: pos, W: W, H: depth * 64 + 10, sw: sw, lv: lv };
  }
  function render(i) {
   var f = frames[i]; if (!f) return;
   cur = f; ex.textContent = f.msg;
   var L = lay(f.t), svg = LT.svg("svg", { viewBox: "0 0 " + L.W + " " + L.H, class: "lt-svgbox", role: "img", "aria-label": "B+ tree", style: "width:" + Math.max(260, L.W) + "px;max-width:none" });
   (function edges(n) { n.kids.forEach(function (c, j) { var p = L.pos[n.id], q = L.pos[c.id]; svg.appendChild(LT.svg("line", { x1: p[0] + 4 + j * 24, y1: p[1] + 24, x2: q[0] + L.sw / 2, y2: q[1], class: "lt-edge" })); edges(c); }); })(f.t);
   var leaves = L.lv[L.lv.length - 1];
   leaves.forEach(function (n, j) { if (j) { var a = L.pos[leaves[j - 1].id], b = L.pos[n.id]; svg.appendChild(LT.svg("line", { x1: a[0] + L.sw, y1: b[1] + 12, x2: b[0], y2: b[1] + 12, class: "lt-edge", "stroke-dasharray": "3 3" })); } });
   (function nodes(n) {
    var p = L.pos[n.id], cls = f.nw.indexOf(n.id) >= 0 ? "new" : f.hi.indexOf(n.id) >= 0 ? "on" : "";
    var g = LT.svg("g", { class: "lt-ad-node " + cls });
    g.appendChild(LT.svg("rect", { x: p[0], y: p[1], width: L.sw, height: 24, rx: 4 }));
    for (var s = 1; s < Math.max(m - 1, n.keys.length); s++) g.appendChild(LT.svg("line", { x1: p[0] + 4 + s * 24, x2: p[0] + 4 + s * 24, y1: p[1] + 3, y2: p[1] + 21 }));
    n.keys.forEach(function (k, s) { g.appendChild(LT.svg("text", { x: p[0] + 16 + s * 24, y: p[1] + 16, "text-anchor": "middle", style: "font-size:" + (String(k).length > 2 ? 10 : 12) + "px" }, k)); });
    svg.appendChild(g); n.kids.forEach(nodes);
   })(f.t);
   view.innerHTML = ""; view.append(svg);
   var cnt = 0; (function c(n) { if (n.leaf) cnt += n.keys.length; n.kids.forEach(c); })(f.t);
   st.innerHTML = ""; st.append(LT.stats([["Order", m + " (max " + (m - 1) + " keys per node)"], ["Height", L.lv.length], ["Keys", cnt]]));
  }
  var player = LT.player({ frames: 1, render: render, ms: 1000 });
  function act(fn) {
   err.textContent = "";
   var k = +inp.value;
   if (inp.value === "" || !isFinite(k) || Math.floor(k) !== k || Math.abs(k) > 999) { err.textContent = "Type a whole number from -999 to 999."; return; }
   frames = []; fn(k); player.reset(frames.length); player.set(0);
  }
  function loadAll() {
   err.textContent = "";
   var ks = many.value.trim().split(/[\s,]+/).filter(Boolean).map(Number);
   if (ks.some(function (k) { return !isFinite(k) || Math.floor(k) !== k || Math.abs(k) > 999; })) { err.textContent = "Use whole numbers from -999 to 999, separated by spaces."; return; }
   reset(); frames = []; snap("Empty tree: one empty leaf is the root.", []);
   ks.forEach(function (k) { snap("Insert " + k + ".", []); insert(k, false); });
   player.reset(frames.length); player.set(frames.length - 1);
  }
  var so = LT.select([[3, "Order 3"], [4, "Order 4"], [5, "Order 5"]], m, function () { m = +so.value; loadAll(); }, "Order");
  el.append(LT.row(LT.field("Tree order", so), LT.field("Key", inp), LT.btn("Insert", function () { act(function (k) { insert(k, false); }); }, "primary"), LT.btn("Search", function () { act(search); }),
   LT.btn("Insert random", function () { inp.value = Math.floor(Math.random() * 99) + 1; act(function (k) { insert(k, false); }); }, "ghost")),
   LT.row(LT.field("Build from a list (steps through every insert)", many), LT.btn("Build", loadAll)), err, player.el, ex, view, st);
  reset(); loadAll();
 });

 /* ---------- join algorithms cost and join order ---------- */
 LT.register("joincost", function (el, cfg) {
  var M = cfg.m || 1000, N = cfg.n || 500, pR = cfg.pr || 100, Bf = cfg.b || 52, out = h("div"), err = LT.err();
  var nm = cfg.names || ["orders", "customers"];
  function passes(P) { return P <= Bf ? 1 : 1 + Math.ceil(Math.log(Math.ceil(P / Bf)) / Math.log(Bf - 1)); }
  function draw() {
   out.innerHTML = ""; err.textContent = "";
   if (!(M > 0 && N > 0 && pR > 0 && Bf >= 3)) { err.textContent = "Use page counts above 0 and at least 3 buffer pages."; return; }
   var small = Math.min(M, N), r = [
    ["Simple nested loop", M + pR * M * N, "For every row of " + nm[0] + ", read all of " + nm[1] + "."],
    ["Page nested loop", M + M * N, "For every page of " + nm[0] + ", read all of " + nm[1] + "."],
    ["Block nested loop", M + Math.ceil(M / (Bf - 2)) * N, "Load " + (Bf - 2) + " pages of " + nm[0] + " at a time, then read " + nm[1] + " once per block."],
    ["Sort-merge join", 2 * M * passes(M) + 2 * N * passes(N) + M + N, "Sort both on the join key (" + passes(M) + " and " + passes(N) + " passes), then merge them in one read each."],
    ["Hash join", Bf * Bf > small ? 3 * (M + N) : null, Bf * Bf > small ? "Partition both tables by a hash of the key (read and write), then join each pair of partitions (read)." : "Needs more than √" + small + " ≈ " + Math.ceil(Math.sqrt(small)) + " buffer pages for this formula."]
   ];
   var ok = r.filter(function (x) { return x[1] != null; }), best = ok.reduce(function (a, b) { return b[1] < a[1] ? b : a; });
   out.append(LT.bars(ok.map(function (x) { return [x[0], x[1], x === best ? "b2" : ""]; }), { fmt: function (v) { return v.toLocaleString(); } }),
    LT.table(["Method", "Page I/Os", "Time at 10 ms each", "Idea"], r.map(function (x) { return ["<b>" + x[0] + "</b>", x[1] == null ? "n/a" : x[1].toLocaleString(), x[1] == null ? "" : tm(x[1] * 0.01), esc(x[2])]; }), { hi: function (i) { return r[i] === best; } }),
    LT.note("Cheapest here: <b>" + best[0] + "</b>. Swap the tables to see why the smaller table should be the outer one in a nested loop."));
  }
  function tm(s) { return s < 60 ? LT.fmt(s, 3) + " s" : s < 3600 ? LT.fmt(s / 60, 3) + " min" : s < 86400 ? LT.fmt(s / 3600, 3) + " h" : LT.fmt(s / 86400, 3) + " days"; }
  var a = LT.input(M, { type: "number", min: 1, on: function () { M = +a.value; draw(); } }), b = LT.input(N, { type: "number", min: 1, on: function () { N = +b.value; draw(); } });
  var c = LT.input(pR, { type: "number", min: 1, on: function () { pR = +c.value; draw(); } }), d = LT.input(Bf, { type: "number", min: 3, on: function () { Bf = +d.value; draw(); } });
  el.append(LT.row(LT.field("Pages of " + nm[0] + " (outer, M)", a), LT.field("Pages of " + nm[1] + " (inner, N)", b), LT.field("Rows per page of " + nm[0], c), LT.field("Buffer pages (B)", d),
   LT.btn("Swap tables", function () { var t = M; M = N; N = t; a.value = M; b.value = N; nm = [nm[1], nm[0]]; el.innerHTML = ""; LT.kinds.joincost(el, Object.assign({}, cfg, { m: M, n: N, pr: pR, b: Bf, names: nm })); })), err, out);
  draw();
 });

 LT.register("joinorder", function (el, cfg) {
  var T = clone(cfg.tables), J = cfg.joins, push = true, out = h("div"), tree = codeBox("");
  function sz(t) { return push && T[t].sel ? Math.max(1, Math.round(T[t].rows * T[t].sel)) : T[t].rows; }
  function joinOf(set, t) { return J.filter(function (j) { return (set.indexOf(j.a) >= 0 && j.b === t) || (set.indexOf(j.b) >= 0 && j.a === t); }); }
  function est(order) {
   var size = sz(order[0]), steps = [], cost = 0, cross = false;
   for (var i = 1; i < order.length; i++) {
    var t = order[i], js = joinOf(order.slice(0, i), t), s2 = sz(t);
    if (!js.length) { size = size * s2; cross = true; }
    else js.forEach(function (j, k) { size = k ? size / j.v : size * s2 / j.v; });
    size = Math.max(1, Math.round(size)); steps.push(size); cost += size;
   }
   if (!push) { var f = order.reduce(function (p, t) { return p * (T[t].sel || 1); }, 1); steps[steps.length - 1] = Math.max(1, Math.round(steps[steps.length - 1] * f)); }
   return { order: order, steps: steps, cost: cost, cross: cross };
  }
  function perms(a) { if (a.length < 2) return [a]; var r = []; a.forEach(function (x, i) { perms(a.slice(0, i).concat(a.slice(i + 1))).forEach(function (p) { r.push([x].concat(p)); }); }); return r; }
  function draw() {
   var names = Object.keys(T), all = perms(names).map(est).sort(function (a, b) { return a.cost - b.cost; }), best = all[0];
   var sels = names.filter(function (t) { return T[t].sel; }).map(function (t) { return "σ " + T[t].cond + " (" + t + ")"; });
   var leaf = function (t) { return push && T[t].sel ? "σ " + T[t].cond + "(" + t + ")" : t; };
   var o = best.order, txt = "π " + (cfg.proj || "...") + "\n" + (push ? "" : "σ " + names.filter(function (t) { return T[t].sel; }).map(function (t) { return T[t].cond; }).join(" ∧ ") + "\n");
   txt += "⋈ (" + best.steps[best.steps.length - 1].toLocaleString() + " rows)\n├─ ⋈ (" + best.steps[0].toLocaleString() + " rows)\n│  ├─ " + leaf(o[0]) + "  [" + sz(o[0]).toLocaleString() + "]\n│  └─ " + leaf(o[1]) + "  [" + sz(o[1]).toLocaleString() + "]\n└─ " + leaf(o[2]) + "  [" + sz(o[2]).toLocaleString() + "]";
   tree.innerHTML = esc(txt);
   out.innerHTML = "";
   out.append(LT.table(["Join order", "Rows after 1st join", "Final rows", "Work (sum of intermediate rows)"], all.map(function (r) { return ["(" + r.order[0] + " ⋈ " + r.order[1] + ") ⋈ " + r.order[2] + (r.cross ? ' <span class="lt-badc">cross product</span>' : ""), r.steps[0].toLocaleString(), r.steps[1].toLocaleString(), r.cost.toLocaleString()]; }), { hi: function (i) { return i === 0; }, caption: "Every left-deep order, cheapest first" }),
    LT.note("Pushing selections down " + (push ? "is on: " + sels.join(" and ") + " run before the joins, so every join sees fewer rows." : "is off: the joins work on whole tables and the filter runs at the end. Turn it on and compare the work column.") + " An order that joins two tables with no join condition makes a cross product, the worst plan of all."));
  }
  var cb = h("input", { type: "checkbox", onchange: function () { push = cb.checked; draw(); } }); cb.checked = true;
  var ins = Object.keys(T).map(function (t) { var i = LT.input(T[t].rows, { type: "number", min: 1, on: function () { if (+i.value > 0) { T[t].rows = +i.value; draw(); } } }); return LT.field("Rows in " + t, i); });
  el.append(LT.note(esc(cfg.sql || "")), LT.row.apply(null, ins.concat([h("label.lt-field", h("span", "Push selections down"), cb)])), h("small.lt-ad-k", "Best plan as a relational algebra tree"), tree, out);
  draw();
 });

 /* ---------- replica set: writes, oplog replication, write concern, failover ---------- */
 LT.register("replset", function (el, cfg) {
  var names = cfg.members || ["localhost:27021", "localhost:27022", "localhost:27023"], mem, n, pend, log, wc = "1", rp = "primary", rc = "local";
  var cards = h("div.lt-ad-chunks"), logB = h("ol.lt-ad-log"), readB = h("div.lt-explain");
  function reset() { mem = names.map(function (x, i) { return { name: x, up: true, role: i ? "SECONDARY" : "PRIMARY", log: [] }; }); n = 0; pend = []; log = []; say("Replica set " + (cfg.set || "lab") + " started: " + names[0] + " is PRIMARY."); draw(); }
  function say(s, cls) { log.push([s, cls || ""]); if (log.length > 9) log.shift(); }
  function prim() { return mem.filter(function (m) { return m.up && m.role === "PRIMARY"; })[0]; }
  function has(id) { return mem.filter(function (m) { return m.log.indexOf(id) >= 0; }).length; }
  function upN() { return mem.filter(function (m) { return m.up; }).length; }
  function acks() {
   pend = pend.filter(function (p) {
    if (has(p.id) >= p.need) { say("Write #" + p.id + " is acknowledged to the client (w: " + p.w + "): " + has(p.id) + " member(s) have it.", "w"); return false; }
    return true;
   });
  }
  function write() {
   var P = prim();
   if (!P) { say("MongoServerError: not primary. No primary is up, so writes are refused (reads can still go to secondaries).", "cut"); return draw(); }
   var id = ++n, need = wc === "1" ? 1 : wc === "majority" ? 2 : 3;
   P.log.push(id);
   say(P.name + " (primary) applies insert #" + id + " and records it in its oplog.");
   if (need > upN()) say("w: " + wc + " needs " + need + " members but only " + upN() + " are up: after wtimeout the client gets a writeConcernError. The write itself stays on the primary.", "cut");
   else { pend.push({ id: id, need: need, w: wc }); acks(); }
   draw();
  }
  function sync() {
   var P = prim(), moved = 0;
   if (!P) { say("No primary to copy from."); return draw(); }
   mem.forEach(function (m) {
    if (!m.up || m === P) return;
    var k = m.log.length;
    if (k < P.log.length && m.log.every(function (x, i) { return P.log[i] === x; })) { m.log.push(P.log[k]); moved++; say(m.name + " copies insert #" + P.log[k] + " from the primary's oplog and applies it."); }
   });
   if (!moved) say("Every running secondary is up to date.");
   acks(); draw();
  }
  function elect(why) {
   var up = mem.filter(function (m) { return m.up; });
   if (prim()) return;
   if (up.length < 2) { say(why + "Only " + up.length + " of 3 members can vote, which is not a majority, so no primary can be elected.", "cut"); return; }
   var best = up.slice().sort(function (a, b) { return b.log.length - a.log.length || mem.indexOf(a) - mem.indexOf(b); })[0];
   best.role = "PRIMARY"; up.forEach(function (m) { if (m !== best) m.role = "SECONDARY"; });
   say(why + "Election: " + best.name + " has the newest oplog and wins " + up.length + " of 3 votes. It is the new PRIMARY.", "w");
  }
  function toggle(m) {
   if (m.up) {
    m.up = false; var wasP = m.role === "PRIMARY"; m.role = "DOWN";
    say(m.name + " is stopped.", "cut");
    if (wasP) elect("The secondaries stop hearing the primary's heartbeat. ");
   } else {
    m.up = true; m.role = "SECONDARY";
    var P = prim();
    if (P) {
     var k = 0; while (k < m.log.length && m.log[k] === P.log[k]) k++;
     var lost = m.log.splice(k);
     say(m.name + " starts again and joins as SECONDARY." + (lost.length ? " Its write" + (lost.length > 1 ? "s" : "") + " #" + lost.join(", #") + " never reached the new primary, so " + (lost.length > 1 ? "they are" : "it is") + " rolled back (saved to a rollback file)." : ""), lost.length ? "cut" : "");
    } else { say(m.name + " starts again."); elect(""); }
   }
   draw();
  }
  function majorityPoint() { var P = prim(); if (!P) return 0; var k = 0; P.log.forEach(function (id, i) { if (has(id) >= 2) k = i + 1; }); return k; }
  function read() {
   var P = prim(), m;
   if (rp === "primary") m = P;
   else if (rp === "secondary") m = mem.filter(function (x) { return x.up && x.role === "SECONDARY"; })[0];
   else m = P || mem.filter(function (x) { return x.up; })[0];
   if (!m) { readB.innerHTML = '<b class="lt-badc">No member can serve this read preference right now.</b>'; return; }
   var docs = m.log.slice(); if (rc === "majority" && m === P) docs = docs.slice(0, majorityPoint());
   readB.innerHTML = "find() on <b>" + esc(m.name) + "</b> (" + m.role + ") returns " + docs.length + " document(s)" + (docs.length ? ", the last is #" + docs[docs.length - 1] : "") + "." + (P && docs.length < P.log.length ? " That is behind the primary's " + P.log.length + ": " + (rc === "majority" && m === P ? "readConcern majority hides writes that a majority does not have yet." : "replication lag, so this read is stale.") : "");
  }
  function draw() {
   cards.innerHTML = "";
   mem.forEach(function (m) {
    cards.append(h("div.lt-ad-shard", h("h5", m.name), h("span.lt-pill." + (m.role === "PRIMARY" ? "on" : m.up ? "ok" : "bad"), m.role),
     h("p.lt-ad-k", "oplog: " + (m.log.length ? (m.log.length > 6 ? "… " : "") + m.log.slice(-6).map(function (x) { return "#" + x; }).join(" ") : "(empty)")),
     LT.btn(m.up ? "Stop" : "Start", function () { toggle(m); }, "ghost")));
   });
   logB.innerHTML = ""; log.forEach(function (l) { logB.append(h("li." + (l[1] || "x"), l[0])); });
   read();
  }
  var sw = LT.select([["1", "w: 1"], ["majority", 'w: "majority"'], ["3", "w: 3"]], wc, function () { wc = sw.value; }, "Write concern");
  var sr = LT.select([["primary", "primary"], ["secondary", "secondary"], ["nearest", "nearest"]], rp, function () { rp = sr.value; read(); }, "Read preference");
  var sc = LT.select([["local", "local"], ["majority", "majority"]], rc, function () { rc = sc.value; read(); }, "Read concern");
  el.append(LT.row(LT.field("Write concern", sw), LT.btn("insertOne on the primary", write, "primary"), LT.btn("Replicate one step", sync), LT.btn("Reset", reset, "ghost")), cards,
   LT.row(LT.field("Read preference", sr), LT.field("Read concern", sc)), readB, h("small.lt-ad-k", "What happened"), logB);
  reset();
 });

 /* ---------- shard key: chunk distribution, insert hot spots, query targeting ---------- */
 function fnv(s) { s = JSON.stringify(s); var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; }
 LT.register("shardkey", function (el, cfg) {
  var C5 = ["Lahore", "Karachi", "Islamabad", "Jhelum", "Multan"], ST = ["Pending", "Shipped", "Delivered"], N = cfg.n || 3000;
  function mk(i) { return { order_id: i, customer_id: (i % 600) + 1, status: ST[i % 3], city: C5[i % 5], order_date: i }; }
  var docs = [], news = []; for (var i = 1; i <= N; i++) docs.push(mk(i)); for (var j = N + 1; j <= N + 300; j++) news.push(mk(j));
  var KEYS = [["order_id", ["order_id"]], ["status", ["status"]], ["customer_id", ["customer_id"]], ["city", ["city"]], ["customer_id + order_date", ["customer_id", "order_date"]]];
  var ki = cfg.key || 0, hashed = false, S = 3, out = h("div");
  var Q = [["{ customer_id: 42 }", { customer_id: 42 }], ["{ order_id: 1500 }", { order_id: 1500 }], ['{ status: "Shipped" }', { status: "Shipped" }], ['{ city: "Lahore" }', { city: "Lahore" }], ["{ order_date: { $gte: 2900 } }", { order_date: [2900, Infinity] }]];
  function le(a, b) { return a === -Infinity || b === Infinity || (a !== Infinity && b !== -Infinity && a <= b); }
  function lt(a, b) { return a !== b && le(a, b); }
  function kv(d, f) { return f.length === 1 ? d[f[0]] : f.map(function (x) { return d[x]; }); }
  function cmp(a, b) { if (Array.isArray(a)) { for (var i = 0; i < a.length; i++) { var r = cmp(a[i], b[i]); if (r) return r; } return 0; } return a < b ? -1 : a > b ? 1 : 0; }
  function draw() {
   var f = hashed ? [KEYS[ki][1][0]] : KEYS[ki][1], hs = hashed, chunks = [], perShard = [], insShard = [], C = Math.ceil(N / (S * 4));
   for (var s = 0; s < S; s++) { perShard[s] = 0; insShard[s] = 0; }
   if (hs) {
    var nc = S * 2; for (var c = 0; c < nc; c++) chunks.push({ n: 0, jumbo: false });
    docs.forEach(function (d) { chunks[Math.floor(fnv(kv(d, f)) / 4294967296 * nc)].n++; });
   } else {
    var sorted = docs.slice().sort(function (a, b) { return cmp(kv(a, f), kv(b, f)); }), cur = null;
    for (var k = 0; k < sorted.length;) {
     var v = kv(sorted[k], f), e = k; while (e < sorted.length && cmp(kv(sorted[e], f), v) === 0) e++;
     var cnt = e - k;
     if (!cur || (cur.n + cnt > C && cur.n > 0)) { cur = { lo: v, n: 0, jumbo: false }; chunks.push(cur); }
     cur.n += cnt; if (cnt > C) cur.jumbo = true;
     k = e;
    }
   }
   chunks.forEach(function (ch, c) { ch.shard = c % S; perShard[ch.shard] += ch.n; });
   function chunkOf(d) { if (hs) return Math.floor(fnv(kv(d, f)) / 4294967296 * chunks.length); var v = kv(d, f), c = 0; while (c + 1 < chunks.length && cmp(chunks[c + 1].lo, v) <= 0) c++; return c; }
   news.forEach(function (d) { insShard[chunks[chunkOf(d)].shard]++; });
   var vals = {}; docs.forEach(function (d) { var x = JSON.stringify(kv(d, f)); vals[x] = (vals[x] || 0) + 1; });
   var card = Object.keys(vals).length, top = Math.max.apply(null, Object.keys(vals).map(function (x) { return vals[x]; }));
   var mono = docs.every(function (d, i) { return !i || cmp(kv(d, f), kv(docs[i - 1], f)) > 0; });
   var avg = N / S, skew = Math.max.apply(null, perShard) / avg, iskew = Math.max.apply(null, insShard) / (300 / S);
   var lead = f[0];
   var tq = Q.map(function (q) {
    var qf = Object.keys(q[1])[0], qv = q[1][qf], set = {};
    if (qf !== lead) { for (var s2 = 0; s2 < S; s2++) set[s2] = 1; }
    else if (hs) { if (Array.isArray(qv)) for (var s3 = 0; s3 < S; s3++) set[s3] = 1; else set[chunks[Math.floor(fnv(qv) / 4294967296 * chunks.length)].shard] = 1; }
    else {
     var lo = Array.isArray(qv) ? qv[0] : qv, hi = Array.isArray(qv) ? qv[1] : qv;
     chunks.forEach(function (ch, c) {
      var a = c ? (f.length > 1 ? ch.lo[0] : ch.lo) : -Infinity, nx = chunks[c + 1], b = nx ? (f.length > 1 ? nx.lo[0] : nx.lo) : Infinity;
      var overlap = le(a, hi) && (f.length > 1 ? le(lo, b) : lt(lo, b));
      if (overlap) set[ch.shard] = 1;
     });
    }
    var nS = Object.keys(set).length;
    return ["<code>" + esc(q[0]) + "</code>", nS === S && S > 1 ? '<span class="lt-badc">all ' + S + " shards (scatter-gather)</span>" : '<span class="lt-good">' + nS + " shard" + (nS > 1 ? "s" : "") + " (targeted)</span>"];
   });
   out.innerHTML = "";
   out.append(LT.stats([["Distinct values", card.toLocaleString()], ["Most common value", LT.fmt(top / N * 100, 3) + "% of documents"], ["Grows with every insert", mono ? "yes" : "no"], ["Chunks", chunks.length + (chunks.some(function (c) { return c.jumbo; }) ? " (some jumbo)" : "")]]),
    h("div.lt-split", h("div", h("small.lt-ad-k", "Documents on each shard now"), LT.bars(perShard.map(function (v, s) { return ["Shard " + "ABCD"[s], v, ""]; }), { max: N, fmt: function (v) { return v.toLocaleString(); } }), meter(skew, "Data skew")),
     h("div", h("small.lt-ad-k", "Where the next 300 orders go"), LT.bars(insShard.map(function (v, s) { return ["Shard " + "ABCD"[s], v, "b1"]; }), { max: 300 }), meter(iskew, "Insert skew"))),
    LT.table(["Query", "Shards visited"], tq, { caption: "Query routing by mongos" }),
    LT.note(verdict(card, top, mono, hs, skew, iskew)));
  }
  function meter(x, lab) { var bad = x > 1.5; return h("div", h("div.lt-ad-meter" + (bad ? ".bad" : ""), h("i", { style: { width: Math.min(100, (x - 1) / 2 * 100 + 2) + "%" } })), h("small.lt-ad-k", lab + ": busiest shard has " + LT.fmt(x, 3) + "× the fair share")); }
  function verdict(card, top, mono, hs, skew, iskew) {
   if (card < S * 2) return "<b class=\"lt-badc\">Poor key:</b> only " + card + " distinct values, so there can be at most " + card + " chunks and the data cannot spread.";
   if (mono && !hs) return "<b class=\"lt-badc\">Hot spot:</b> the key always grows, so every new document lands in the last chunk on one shard. Hashing it spreads the inserts, but range queries then visit every shard.";
   if (iskew > 1.5 || skew > 1.5) return "<b class=\"lt-badc\">Uneven:</b> one shard gets much more than its share.";
   return "<b class=\"lt-good\">Good spread:</b> many distinct values, no single common value, and inserts land on every shard." + (hs ? " Hashed keys still send range queries to all shards." : "");
  }
  var sk = LT.select(KEYS.map(function (k, i) { return [i, "{ " + k[0].replace(" + ", ": 1, ") + ": " + "1 }"]; }), ki, function () { ki = +sk.value; draw(); }, "Shard key");
  var sh = LT.select([["r", "Ranged"], ["h", "Hashed"]], "r", function () { hashed = sh.value === "h"; draw(); }, "Strategy");
  el.append(LT.note(N.toLocaleString() + " orders with order_id, customer_id (600 customers), status (3), city (5) and order_date (one per hour, always increasing)."),
   LT.row(LT.field("Shard key", sk), LT.field("Strategy (hashed uses the first field)", sh), LT.slider("Shards", 2, 4, 1, S, function (v) { S = v; draw(); })), out);
  draw();
 });

 /* ---------- key-value store (Redis-style commands on a MongoDB kv collection) ---------- */
 LT.register("kvstore", function (el, cfg) {
  var store, now = 0, hist = [];
  var inp = LT.input("", { label: "Command" }); inp.style.width = "100%";
  var outB = h("div.lt-ad-code"), docB = h("div"), clock = h("div");
  function reset() { store = {}; now = 0; hist = []; draw(); }
  function alive(k) { var e = store[k]; if (e && e.exp != null && e.exp <= now) delete store[k]; return store[k]; }
  function glob(p) { return new RegExp("^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$"); }
  function toks(s) { var r = [], m, re = /"([^"]*)"|'([^']*)'|(\S+)/g; while ((m = re.exec(s))) r.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]); return r; }
  function zs(e) { return Object.keys(e.v).sort(function (a, b) { return e.v[a] - e.v[b] || (a < b ? -1 : 1); }); }
  function exec(line) {
   var t = toks(line), c = (t[0] || "").toUpperCase(), k = t[1], e, n, mq;
   function need(n2) { if (t.length < n2) throw new Error("ERR wrong number of arguments for '" + c.toLowerCase() + "' command"); }
   function type(want) { if (e && e.t !== want) throw new Error("WRONGTYPE Operation against a key holding the wrong kind of value"); }
   if (k !== undefined) e = alive(k);
   switch (c) {
    case "SET": need(3); var ex = t[3] && t[3].toUpperCase() === "EX" ? +t[4] : null; if (t[3] && (ex == null || !(ex > 0))) throw new Error("ERR syntax error"); store[k] = { t: "str", v: t[2], exp: ex ? now + ex : null }; return ['"OK"', 'kv.set("' + k + '", "' + t[2] + '"' + (ex ? ", " + ex : "") + ")"];
    case "GET": need(2); type("str"); return [e ? '"' + e.v + '"' : "(nil)", 'kv.get("' + k + '")'];
    case "DEL": need(2); n = 0; t.slice(1).forEach(function (x) { if (alive(x)) { delete store[x]; n++; } }); return ["(integer) " + n, "db.kv.deleteMany({ _id: { $in: " + ms(t.slice(1)) + " } })"];
    case "INCR": need(2); type("str"); n = e ? Number(e.v) : 0; if (!/^-?\d+$/.test(e ? e.v : "0")) throw new Error("ERR value is not an integer or out of range"); if (e) e.v = String(n + 1); else store[k] = { t: "str", v: "1", exp: null }; return ["(integer) " + (n + 1), 'kv.incr("' + k + '")   // $inc with upsert'];
    case "EXPIRE": need(3); if (!(+t[2] > 0)) throw new Error("ERR value is not an integer or out of range"); if (!e) return ["(integer) 0", "// no such key"]; e.exp = now + +t[2]; return ["(integer) 1", 'db.kv.updateOne({ _id: "' + k + '" }, { $set: { expireAt: now + ' + t[2] + "s } })"];
    case "TTL": need(2); return ["(integer) " + (!e ? -2 : e.exp == null ? -1 : e.exp - now), 'kv.ttl("' + k + '")'];
    case "KEYS": need(2); var re = glob(t[1]), ks = Object.keys(store).filter(function (x) { return alive(x) && re.test(x); }).sort(); return [ks.length ? ks.map(function (x, i) { return (i + 1) + ') "' + x + '"'; }).join("\n") : "(empty array)", "db.kv.find({ _id: { $regex: " + glob(t[1]) + " } })"];
    case "HSET": need(4); if ((t.length - 2) % 2) throw new Error("ERR wrong number of arguments for 'hset' command"); type("hash"); if (!e) e = store[k] = { t: "hash", v: {}, exp: null }; n = 0; for (var i = 2; i < t.length; i += 2) { if (!(t[i] in e.v)) n++; e.v[t[i]] = t[i + 1]; } return ["(integer) " + n, 'db.kv.updateOne({ _id: "' + k + '" }, { $set: { ... } }, { upsert: true })'];
    case "HGET": need(3); type("hash"); return [e && t[2] in e.v ? '"' + e.v[t[2]] + '"' : "(nil)", 'db.kv.findOne({ _id: "' + k + '" }).value.' + t[2]];
    case "HGETALL": need(2); type("hash"); mq = e ? Object.keys(e.v) : []; return [mq.length ? mq.map(function (f, i) { return (2 * i + 1) + ') "' + f + '"\n' + (2 * i + 2) + ') "' + e.v[f] + '"'; }).join("\n") : "(empty array)", 'db.kv.findOne({ _id: "' + k + '" })'];
    case "ZADD": need(4); if ((t.length - 2) % 2) throw new Error("ERR syntax error"); type("zset"); if (!e) e = store[k] = { t: "zset", v: {}, exp: null }; n = 0; for (var j = 2; j < t.length; j += 2) { if (isNaN(+t[j])) throw new Error("ERR value is not a valid float"); if (!(t[j + 1] in e.v)) n++; e.v[t[j + 1]] = +t[j]; } return ["(integer) " + n, "db.leaderboard.updateOne({ _id: ... }, { $set: { score: ... } }, { upsert: true })"];
    case "ZINCRBY": need(4); type("zset"); if (isNaN(+t[2])) throw new Error("ERR value is not a valid float"); if (!e) e = store[k] = { t: "zset", v: {}, exp: null }; e.v[t[3]] = (e.v[t[3]] || 0) + +t[2]; return ['"' + e.v[t[3]] + '"', 'db.leaderboard.updateOne({ _id: "' + t[3] + '" }, { $inc: { score: ' + t[2] + " } })"];
    case "ZRANGE": case "ZREVRANGE": need(4); type("zset");
     var m2 = e ? zs(e) : [], a = +t[2], b = +t[3], ws = (t[4] || "").toUpperCase() === "WITHSCORES"; if (c === "ZREVRANGE") m2.reverse();
     if (isNaN(a) || isNaN(b)) throw new Error("ERR value is not an integer or out of range");
     if (a < 0) a += m2.length; if (b < 0) b += m2.length; m2 = m2.slice(Math.max(0, a), b + 1);
     var lines = []; m2.forEach(function (x) { lines.push('"' + x + '"'); if (ws) lines.push('"' + e.v[x] + '"'); });
     return [lines.length ? lines.map(function (x, i) { return (i + 1) + ") " + x; }).join("\n") : "(empty array)", "db.leaderboard.find().sort({ score: " + (c === "ZREVRANGE" ? -1 : 1) + " }).skip(" + Math.max(0, a) + ").limit(" + Math.max(0, b - Math.max(0, a) + 1) + ")"];
    case "": throw new Error("type a command");
    default: throw new Error("ERR unknown command '" + t[0] + "' (try SET, GET, DEL, INCR, EXPIRE, TTL, KEYS, HSET, HGET, HGETALL, ZADD, ZINCRBY, ZRANGE, ZREVRANGE)");
   }
  }
  function run(line) {
   var r; try { r = exec(line); } catch (e) { r = ["(error) " + e.message, ""]; }
   hist.push("> " + line + "\n" + r[0] + (r[1] ? "\n   mongo: " + r[1] : "")); if (hist.length > 8) hist.shift(); draw();
  }
  function draw() {
   Object.keys(store).forEach(alive);
   outB.textContent = hist.join("\n") || "Type a command and press Run.";
   docB.innerHTML = ""; docB.append(h("small.lt-ad-k", "The same data as documents in db.kv"), codeBox(esc(Object.keys(store).sort().map(function (k) { var e = store[k], d = { _id: k, value: e.v }; if (e.exp != null) d.expireAt = "now + " + (e.exp - now) + " s"; return mo(d); }).join("\n") || "(empty)")));
   clock.innerHTML = ""; clock.append(LT.stats([["Clock", now + " s"], ["Keys", Object.keys(store).length]]));
  }
  var pre = cfg.script || [];
  el.append(h("div.lt-acts", pre.map(function (c) { return LT.btn(c, function () { inp.value = c; run(c); }, "ghost"); })),
   LT.row(inp), h("div.lt-acts", LT.btn("Run", function () { run(inp.value); }, "primary"), LT.btn("Wait 30 s", function () { now += 30; hist.push("(30 seconds pass)"); draw(); }), LT.btn("Reset", reset, "ghost")), clock, h("div.lt-split", outB, docB));
  inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(inp.value); } });
  reset();
 });

 /* ---------- $graphLookup: reachability and friend suggestions ---------- */
 LT.register("graphwalk", function (el, cfg) {
  var P = clone(cfg.people), start = cfg.start || P[0]._id, depth = cfg.maxDepth == null ? 1 : cfg.maxDepth, frames = [];
  var code = codeBox(""), gB = h("div"), ex = h("div.lt-explain"), tb = h("div"), err = LT.err();
  function byId(id) { return P.filter(function (p) { return p._id === id; })[0]; }
  function walk() {
   var me = byId(start), seen = {}, level = (me.friends || []).slice(), d = 0, net = [];
   frames = [{ hops: {}, msg: "Start at " + start + ". startWith: \"$friends\" gives the first ids to look up: " + (level.join(", ") || "none") + "." }];
   while (level.length && d <= depth) {
    var nx = [], found = [];
    level.forEach(function (id) { var p = byId(id); if (!p || seen[id] !== undefined) return; seen[id] = d; found.push(id); net.push({ name: id, hops: d + 1 }); (p.friends || []).forEach(function (f) { if (seen[f] === undefined) nx.push(f); }); });
    frames.push({ hops: Object.assign({}, seen), msg: "depth " + d + " (" + (d + 1) + " hop" + (d ? "s" : "") + " away): " + (found.join(", ") || "nothing new") + "." + (d < depth ? " Their friends feed the next round." : " maxDepth " + depth + " reached, so the search stops.") });
    level = nx; d++;
   }
   var mine = me.friends || [], sug = net.filter(function (x) { return x.hops === 2 && mine.indexOf(x.name) < 0 && x.name !== start; }).map(function (x) { return x.name; });
   frames.push({ hops: Object.assign({}, seen), msg: "Done. Friend suggestions (2 hops away, not already a friend): " + (sug.join(", ") || (depth < 1 ? "set maxDepth to 1 or more to see friends of friends" : "none")) + ".", end: true, net: net, sug: sug });
  }
  function render(i) {
   var f = frames[i], cls = {}, ids = P.map(function (p) { return p._id; }), E = [];
   ids.forEach(function (id) { cls[id] = id === start ? "on" : f.hops[id] !== undefined ? (f.hops[id] === 0 ? "ok" : "bad") : ""; });
   P.forEach(function (p) { (p.friends || []).forEach(function (q) { if (byId(q) && (p._id < q || (byId(q).friends || []).indexOf(p._id) < 0)) E.push([p._id, q, "", ""]); }); });
   gB.innerHTML = ""; gB.append(graph(ids, E, { w: 300, h: 230, cls: cls, undirected: true, label: "friend graph" }), h("small.lt-ad-k", "gold = start, teal = direct friends, red = further away"));
   ex.textContent = f.msg;
   tb.innerHTML = "";
   if (f.end) tb.append(LT.table(["network._id", "depth (depthField)", "hops = depth + 1"], f.net.map(function (x) { return [x.name, x.hops - 1, x.hops]; }), { caption: "Result: the network array" }));
  }
  var player = LT.player({ frames: 1, render: render, ms: 1100 });
  function go() {
   err.textContent = "";
   code.innerHTML = esc("db." + (cfg.coll || "people") + ".aggregate([\n  { $match: { _id: \"" + start + "\" } },\n  { $graphLookup: { from: \"" + (cfg.coll || "people") + "\", startWith: \"$friends\",\n      connectFromField: \"friends\", connectToField: \"_id\",\n      as: \"network\", maxDepth: " + depth + ", depthField: \"depth\" } }\n])");
   walk(); player.reset(frames.length); player.set(frames.length - 1);
  }
  var ids = P.map(function (p) { return p._id; });
  var ss = LT.select(ids, start, function () { start = ss.value; go(); }, "Start"), sd = LT.select([0, 1, 2, 3], depth, function () { depth = +sd.value; go(); }, "maxDepth");
  var a = LT.select(ids, ids[0], null, "Person"), b = LT.select(ids, ids[ids.length - 1], null, "Other person");
  function link(add) {
   var x = byId(a.value), y = byId(b.value);
   if (x === y) { err.textContent = "Pick two different people."; return; }
   [[x, y], [y, x]].forEach(function (p) { var L = p[0].friends = p[0].friends || [], i = L.indexOf(p[1]._id); if (add && i < 0) L.push(p[1]._id); if (!add && i >= 0) L.splice(i, 1); });
   go();
  }
  el.append(LT.row(LT.field("Start person", ss), LT.field("maxDepth", sd)), code, player.el, ex, h("div.lt-split", gB, tb),
   LT.row(LT.field("Person", a), LT.field("and", b), LT.btn("Make friends", function () { link(true); }), LT.btn("Unfriend", function () { link(false); }, "ghost")), err);
  go();
 });
})();
