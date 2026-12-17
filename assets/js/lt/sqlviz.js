/* sqlviz.js: step-by-step visualisers for SQL and relational algebra: joins, GROUP BY and HAVING, WHERE predicates with
   three-valued logic, the logical order of a query, set operators, a relational algebra evaluator and a sorting exercise.
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("sqlviz", [
    ".lt-vt{border-collapse:collapse;font-size:.8rem;margin:.2rem 0}",
    ".lt-vt caption{text-align:left;font-size:.76rem;font-weight:700;color:var(--paper-dim);padding-bottom:.2rem}",
    ".lt-vt th,.lt-vt td{border:1px solid var(--line);padding:.22rem .45rem;font-family:var(--mono);text-align:left;transition:background .25s,opacity .25s}",
    ".lt-vt th{background:var(--code-bg);font-family:var(--sans);font-size:.74rem}",
    ".lt-vt tr.cur td{background:color-mix(in srgb,var(--accent) 30%,transparent)}",
    ".lt-vt tr.ok td{background:color-mix(in srgb,var(--teal) 26%,transparent)}",
    ".lt-vt tr.no td{background:color-mix(in srgb,var(--rose) 16%,transparent)}",
    ".lt-vt tr.dim td{opacity:.35}",
    ".lt-vt tr.add td{animation:ltPop .5s ease}",
    ".lt-vt td.nul{color:var(--paper-dim);font-style:italic}",
    ".lt-vt tr.g0 td{box-shadow:inset 4px 0 0 var(--accent)} .lt-vt tr.g1 td{box-shadow:inset 4px 0 0 var(--teal)} .lt-vt tr.g2 td{box-shadow:inset 4px 0 0 var(--violet)} .lt-vt tr.g3 td{box-shadow:inset 4px 0 0 var(--rose)}",
    "@keyframes ltPop{from{background:color-mix(in srgb,var(--teal) 55%,transparent)}}",
    ".lt-pane{display:flex;flex-wrap:wrap;gap:.6rem 1.2rem;align-items:flex-start}",
    ".lt-pane>div{min-width:0;max-width:100%;overflow-x:auto}",
    ".lt-sqlline{font-family:var(--mono);font-size:.84rem;background:var(--code-bg);border:1px solid var(--line);border-radius:8px;padding:.45rem .65rem;margin:.4rem 0;white-space:pre-wrap}",
    ".lt-sqlline span.on{background:color-mix(in srgb,var(--accent) 35%,transparent);border-radius:3px}",
    ".lt-tv{font-weight:700;font-family:var(--mono);font-size:.74rem;padding:.05rem .35rem;border-radius:4px}",
    ".lt-tv.T{color:var(--teal)} .lt-tv.F{color:var(--rose)} .lt-tv.U{color:var(--violet)}",
    ".lt-like i{font-style:normal;opacity:.45} .lt-like u{text-decoration-color:var(--accent);text-decoration-thickness:2px}",
    ".lt-tt td.on{background:color-mix(in srgb,var(--accent) 35%,transparent);font-weight:700}",
    ".lt-venn{max-width:260px;width:100%;height:auto}",
    ".lt-venn circle{fill:none;stroke:var(--paper-dim);stroke-width:2}",
    ".lt-venn path{fill:color-mix(in srgb,var(--accent) 55%,transparent);stroke:none}",
    ".lt-venn text{font-family:var(--sans);font-size:13px;fill:var(--paper)}",
    ".lt-rtree{font-family:var(--mono);font-size:.82rem;margin:.4rem 0}",
    ".lt-rtree ul{list-style:none;margin:0;padding-left:1.1rem;border-left:1px dashed var(--line)}",
    ".lt-rtree button{font:inherit;background:var(--code-bg);color:var(--paper);border:1px solid var(--line);border-radius:6px;padding:.1rem .45rem;margin:.15rem 0;cursor:pointer;text-align:left}",
    ".lt-rtree button.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)}",
    ".lt-sym{display:flex;flex-wrap:wrap;gap:.3rem;margin:.3rem 0}",
    ".lt-sym button{font-family:var(--mono);min-width:2.2rem}",
    ".lt-cls{display:grid;gap:.45rem;margin:.5rem 0}",
    ".lt-cls>div{border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem}",
    ".lt-cls>div.ok{border-color:var(--teal)} .lt-cls>div.bad{border-color:var(--rose)}",
    ".lt-cls p{margin:.1rem 0 .35rem;font-size:.9rem}",
    ".lt-cls .lt-acts{margin:.2rem 0}",
    ".lt-cls small{display:block;font-size:.8rem;color:var(--paper-dim);margin-top:.25rem}"
  ].join("\n"));

  /* ---------- shared helpers ---------- */
  function cellHtml(v) { return v === null || v === undefined ? "NULL" : esc(typeof v === "number" ? LT.fmt(v, 4) : v); }
  function vtable(cols, rows, o) {
    o = o || {};
    var t = h("table.lt-vt");
    if (o.caption) t.appendChild(h("caption", { html: o.caption }));
    t.appendChild(h("thead", h("tr", cols.map(function (c) { return h("th", { html: esc(c) }); }))));
    var b = h("tbody");
    rows.forEach(function (r, i) {
      var tr = h("tr" + (o.cls && o.cls[i] ? "." + o.cls[i].split(" ").join(".") : ""));
      r.forEach(function (v) { tr.appendChild(h("td" + (v === null || v === undefined ? ".nul" : ""), { html: cellHtml(v) })); });
      b.appendChild(tr);
    });
    if (!rows.length) b.appendChild(h("tr", h("td", { colspan: cols.length, html: "<i>(no rows)</i>" })));
    t.appendChild(b);
    return h("div", t);
  }
  function lit(s) { // parse a value typed by the student
    s = String(s).trim();
    if (/^null$/i.test(s)) return null;
    if (/^'.*'$/.test(s) || /^".*"$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return +s;
    return s;
  }
  function sqlv(v) { return v === null ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; }
  function cmp(a, b, ci) {
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (typeof a === "number" && !isNaN(+b) && b !== "") return a - +b;
    if (typeof b === "number" && !isNaN(+a) && a !== "") return +a - b;
    var x = String(a), y = String(b); if (ci) { x = x.toLowerCase(); y = y.toLowerCase(); }
    return x < y ? -1 : x > y ? 1 : 0;
  }
  function likeRe(p, ci) {
    var re = "^", groups = [];
    for (var i = 0; i < p.length; i++) {
      var c = p[i];
      if (c === "%") { re += "(.*?)"; groups.push("%"); }
      else if (c === "_") { re += "(.)"; groups.push("_"); }
      else { re += "(" + c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")"; groups.push("c"); }
    }
    return { re: new RegExp(re + "$", ci ? "is" : "s"), groups: groups };
  }
  // three-valued test of one condition on a value: returns {v: true|false|null, why}
  function test(val, op, arg, ci) {
    var U = op.toUpperCase();
    if (U === "IS NULL") return { v: val === null, why: val === null ? "the value is NULL" : "the value is not NULL" };
    if (U === "IS NOT NULL") return { v: val !== null, why: val === null ? "the value is NULL" : "the value is present" };
    if (val === null) return { v: null, why: "NULL compared with anything is UNKNOWN" };
    var neg = /^NOT /.test(U), base = U.replace(/^NOT /, ""), r;
    if (base === "BETWEEN") {
      var lo = arg[0], hi = arg[1];
      if (lo === null || hi === null) return { v: null, why: "a NULL bound makes it UNKNOWN" };
      var inr = cmp(val, lo, ci) >= 0 && cmp(val, hi, ci) <= 0;
      r = { v: inr, why: sqlv(val) + (inr ? " lies" : " does not lie") + " from " + sqlv(lo) + " to " + sqlv(hi) + " (both ends included)" };
    } else if (base === "IN") {
      var hit = arg.some(function (a) { return a !== null && cmp(val, a, ci) === 0; }), hasNull = arg.indexOf(null) >= 0;
      r = hit ? { v: true, why: sqlv(val) + " is in the list" } : hasNull ? { v: null, why: "no match, and the list holds a NULL, so UNKNOWN" } : { v: false, why: sqlv(val) + " is not in the list" };
    } else if (base === "LIKE") {
      var L = likeRe(String(arg), ci), m = String(val).match(L.re);
      r = { v: !!m, why: m ? "matches the pattern" : "does not match " + sqlv(arg), m: m, g: L.groups };
    } else {
      var c = cmp(val, arg, ci), t = { "=": c === 0, "<>": c !== 0, "!=": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[op];
      if (arg === null) return { v: null, why: "comparing with NULL using " + op + " is always UNKNOWN; use IS NULL" };
      r = { v: t, why: sqlv(val) + " " + op + " " + sqlv(arg) + " is " + (t ? "TRUE" : "FALSE") };
    }
    if (neg && r.v !== null) { r.v = !r.v; r.why = "NOT: " + r.why; }
    return r;
  }
  function tv(v) { return v === null ? '<span class="lt-tv U">UNKNOWN</span>' : v ? '<span class="lt-tv T">TRUE</span>' : '<span class="lt-tv F">FALSE</span>'; }
  function and3(a, b) { return a === false || b === false ? false : a === null || b === null ? null : true; }
  function or3(a, b) { return a === true || b === true ? true : a === null || b === null ? null : false; }
  function parseArg(op, s) {
    var U = op.toUpperCase();
    if (/BETWEEN/.test(U)) { var m = String(s).split(/\s+AND\s+/i); if (m.length !== 2) throw new Error("Write BETWEEN values as: low AND high"); return [lit(m[0]), lit(m[1])]; }
    if (/IN$/.test(U)) return String(s).replace(/^\(|\)$/g, "").split(",").map(lit);
    if (/LIKE/.test(U)) return String(s).replace(/^'|'$/g, "");
    return lit(s);
  }
  function argSql(op, a) { var U = op.toUpperCase(); if (/BETWEEN/.test(U)) return sqlv(a[0]) + " AND " + sqlv(a[1]); if (/IN$/.test(U)) return "(" + a.map(sqlv).join(", ") + ")"; if (/NULL/.test(U)) return ""; return sqlv(a); }
  var OPS = ["=", "<>", ">", ">=", "<", "<=", "BETWEEN", "NOT BETWEEN", "IN", "NOT IN", "LIKE", "NOT LIKE", "IS NULL", "IS NOT NULL"];

  /* ---------- join visualiser ---------- */
  LT.register("join-vis", function (el, cfg) {
    var L = cfg.left, R = cfg.self ? { name: cfg.left.name, cols: cfg.left.cols, rows: cfg.left.rows } : cfg.right;
    var la = cfg.self ? (cfg.aliases || ["e", "m"])[0] : L.name, ra = cfg.self ? (cfg.aliases || ["e", "m"])[1] : R.name;
    var types = cfg.types || (cfg.self ? ["INNER", "LEFT"] : ["INNER", "LEFT", "RIGHT", "FULL", "CROSS"]);
    var type = cfg.type || types[0], lc = cfg.on ? cfg.on[0] : L.cols[0], rc = cfg.on ? cfg.on[1] : R.cols[0], op = cfg.op || "=";
    var sTy = LT.select(types.map(function (t) { return [t, t === "FULL" ? "FULL OUTER" : t]; }), type, function () { type = sTy.value; build(); }, "Join type");
    var sL = LT.select(L.cols, lc, function () { lc = sL.value; build(); }, "Left column"), sR = LT.select(R.cols, rc, function () { rc = sR.value; build(); }, "Right column");
    var sOp = LT.select(["=", "<>", "<", ">", "<=", ">="], op, function () { op = sOp.value; build(); }, "Operator");
    var sqlBox = h("div.lt-sqlline"), pane = h("div.lt-pane"), expl = h("div.lt-explain"), stats = h("div"), frames = [], pl;
    var cols = L.cols.map(function (c) { return la + "." + c; }).concat(R.cols.map(function (c) { return ra + "." + c; }));
    function build() {
      var li = L.cols.indexOf(lc), ri = R.cols.indexOf(rc), res = [], hitR = R.rows.map(function () { return false; });
      sqlBox.textContent = "SELECT *\nFROM " + L.name + (cfg.self ? " " + la : "") + (type === "CROSS" ? "\nCROSS JOIN " + R.name + (cfg.self ? " " + ra : "") : "\n" + (type === "FULL" ? "FULL OUTER" : type) + " JOIN " + R.name + (cfg.self ? " " + ra : "") + "\n  ON " + la + "." + lc + " " + op + " " + ra + "." + rc) + ";";
      frames = [{ li: -1, ri: -1, res: [], text: "Each row of " + (cfg.self ? la : L.name) + " is compared with each row of " + (cfg.self ? ra : R.name) + ". Press Play or Next." }];
      var big = L.rows.length * R.rows.length > 60;
      L.rows.forEach(function (lr, i) {
        var any = false, matches = [];
        R.rows.forEach(function (rr, j) {
          var a = lr[li], b = rr[ri], ok, why;
          if (type === "CROSS") { ok = true; why = "CROSS JOIN pairs every row with every row, no condition."; }
          else if (a === null || b === null) { ok = false; why = "One side is NULL, so " + op + " is UNKNOWN: no match."; }
          else { var c = cmp(a, b); ok = { "=": c === 0, "<>": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[op]; why = sqlv(a) + " " + op + " " + sqlv(b) + (ok ? " is TRUE: the pair joins." : " is FALSE."); }
          if (ok) { any = true; hitR[j] = true; res.push(lr.concat(rr)); matches.push(j); }
          if (!big) frames.push({ li: i, ri: j, ok: ok, res: res.slice(), text: "Row " + (i + 1) + " with row " + (j + 1) + ": " + why });
        });
        if (big) frames.push({ li: i, ri: -1, hits: matches, res: res.slice(), text: "Row " + (i + 1) + " of " + L.name + " matches " + matches.length + " row(s) on the right." });
        if (!any && (type === "LEFT" || type === "FULL")) { res.push(lr.concat(R.cols.map(function () { return null; }))); frames.push({ li: i, ri: -1, res: res.slice(), text: "Row " + (i + 1) + " found no partner. A " + type + " JOIN keeps it anyway and fills the right side with NULL." }); }
      });
      if (type === "RIGHT" || type === "FULL") R.rows.forEach(function (rr, j) {
        if (!hitR[j]) { res.push(L.cols.map(function () { return null; }).concat(rr)); frames.push({ li: -1, ri: j, res: res.slice(), text: "Row " + (j + 1) + " on the right was never matched. A " + type + " JOIN keeps it with NULL on the left side." }); }
      });
      frames.push({ li: -1, ri: -1, res: res, done: true, text: "Done: " + res.length + " row(s). " + { INNER: "INNER JOIN keeps only matching pairs.", LEFT: "LEFT JOIN keeps every left row.", RIGHT: "RIGHT JOIN keeps every right row.", FULL: "FULL OUTER JOIN keeps every row from both sides.", CROSS: "CROSS JOIN gives " + L.rows.length + " × " + R.rows.length + " = " + res.length + " rows." }[type] });
      sL.disabled = sR.disabled = sOp.disabled = type === "CROSS";
      pl.reset(frames.length);
    }
    pl = LT.player({ frames: 1, ms: 650, render: function (k) {
      var f = frames[k]; if (!f) return;
      pane.innerHTML = "";
      var lcls = L.rows.map(function (r, i) { return i === f.li ? "cur" : ""; }), rcls = R.rows.map(function (r, j) { return j === f.ri ? (f.ok === undefined ? "cur" : f.ok ? "ok" : "no") : f.hits && f.hits.indexOf(j) >= 0 ? "ok" : ""; });
      pane.append(vtable(L.cols, L.rows, { caption: esc(cfg.self ? L.name + " AS " + la : L.name) + " (left)", cls: lcls }), vtable(R.cols, R.rows, { caption: esc(cfg.self ? R.name + " AS " + ra : R.name) + " (right)", cls: rcls }));
      stats.innerHTML = ""; stats.appendChild(vtable(cols, f.res, { caption: "Result so far: " + f.res.length + " row(s)", cls: f.res.map(function (r, i) { return i === f.res.length - 1 && !f.done ? "add" : ""; }) }));
      expl.innerHTML = esc(f.text);
    } });
    el.append(h("div.lt-row", LT.field("Join", sTy), LT.field((cfg.self ? la : L.name) + " column", sL), LT.field("Compare", sOp), LT.field((cfg.self ? ra : R.name) + " column", sR)), sqlBox, pl.el, expl, pane, stats);
    build();
  });

  /* ---------- GROUP BY / HAVING stepper ---------- */
  LT.register("group-step", function (el, cfg) {
    var T = cfg.table, gcol = cfg.group || "", fn = cfg.fn || "COUNT", acol = cfg.col || "*", hv = cfg.having || null, wh = cfg.where || null;
    var sG = LT.select([["", "(no GROUP BY)"]].concat(T.cols), gcol, function () { gcol = sG.value; build(); }, "Group by");
    var sF = LT.select(["COUNT", "SUM", "AVG", "MIN", "MAX"], fn, function () { fn = sF.value; build(); }, "Aggregate");
    var sC = LT.select([["*", "*"]].concat(T.cols), acol, function () { acol = sC.value; build(); }, "Column");
    var sH = LT.select(["(none)", ">", ">=", "<", "<=", "=", "<>"], hv ? hv.op : "(none)", function () { build(); }, "HAVING");
    var iH = LT.input(hv ? hv.val : "1", { size: 7, label: "HAVING value", on: function () { build(); } });
    var sWc = LT.select([["", "(no WHERE)"]].concat(T.cols), wh ? wh.col : "", function () { build(); }, "WHERE column");
    var sWo = LT.select(OPS.slice(0, 6), wh ? wh.op : ">", function () { build(); }, "WHERE operator");
    var iW = LT.input(wh ? wh.val : "", { size: 9, label: "WHERE value", on: function () { build(); } });
    var sqlBox = h("div.lt-sqlline"), view = h("div"), expl = h("div.lt-explain"), err = LT.err(), frames = [], pl;
    function agg(vals) {
      var nn = vals.filter(function (v) { return v !== null; });
      if (fn === "COUNT") return acol === "*" ? vals.length : nn.length;
      if (!nn.length) return null;
      if (fn === "MIN" || fn === "MAX") return nn.reduce(function (a, b) { return (cmp(a, b) < 0) === (fn === "MIN") ? a : b; });
      var nums = nn.map(Number); if (nums.some(isNaN)) throw new Error(fn + " needs numbers, but " + acol + " holds text.");
      var s = nums.reduce(function (a, b) { return a + b; }, 0); return fn === "SUM" ? s : s / nums.length;
    }
    function build() {
      err.textContent = "";
      if (fn !== "COUNT" && acol === "*") { acol = T.cols[T.cols.length - 1]; sC.value = acol; }
      var gi = T.cols.indexOf(sG.value), ai = T.cols.indexOf(acol), label = fn + "(" + acol + ")", whc = sWc.value, wi = T.cols.indexOf(whc), wv;
      gcol = sG.value;
      var hop = sH.value, hval = lit(iH.value);
      try { wv = whc ? parseArg(sWo.value, iW.value) : null; } catch (e) { err.textContent = e.message; return; }
      sqlBox.textContent = "SELECT " + (gcol ? gcol + ", " : "") + label + "\nFROM " + T.name + (whc ? "\nWHERE " + whc + " " + sWo.value + " " + argSql(sWo.value, wv) : "") + (gcol ? "\nGROUP BY " + gcol : "") + (hop !== "(none)" ? "\nHAVING " + label + " " + hop + " " + sqlv(hval) : "") + (gcol ? "\nORDER BY " + gcol : "") + ";";
      frames = [];
      var keep = T.rows.map(function (r) { return !whc || test(r[wi], sWo.value, wv).v === true; });
      frames.push({ show: "rows", cls: T.rows.map(function () { return ""; }), text: "FROM " + T.name + ": start with all " + T.rows.length + " rows." });
      if (whc) frames.push({ show: "rows", cls: keep.map(function (k) { return k ? "ok" : "dim"; }), text: "WHERE runs before grouping: " + keep.filter(Boolean).length + " row(s) pass, the faded rows are thrown away." });
      var rows = T.rows.filter(function (r, i) { return keep[i]; }), groups = [], idx = {};
      rows.forEach(function (r) { var k = gi < 0 ? "all" : JSON.stringify(r[gi]); if (!(k in idx)) { idx[k] = groups.length; groups.push({ key: gi < 0 ? "(whole table)" : r[gi], rows: [] }); } groups[idx[k]].rows.push(r); });
      groups.sort(function (a, b) { return a.key === null ? -1 : b.key === null ? 1 : cmp(a.key, b.key); });
      var sorted = [], gcls = [];
      groups.forEach(function (g, k) { g.rows.forEach(function (r) { sorted.push(r); gcls.push("g" + (k % 4)); }); });
      frames.push({ show: "sorted", rows: sorted, cls: gcls, text: gi < 0 ? "No GROUP BY: the whole table is one group, so the result has one row." : "GROUP BY " + gcol + ": rows with the same " + gcol + " go into one group. There are " + groups.length + " groups (colour stripe = group)." + (groups.some(function (g) { return g.key === null; }) ? " NULL values form a group of their own." : "") });
      try {
        groups.forEach(function (g, k) {
          var vals = g.rows.map(function (r) { return ai < 0 ? 1 : r[ai]; });
          g.val = agg(vals);
          var nulls = ai < 0 ? 0 : vals.filter(function (v) { return v === null; }).length;
          frames.push({ show: "sorted", rows: sorted, cls: gcls.map(function (c, i) { return c + (g.rows.indexOf(sorted[i]) >= 0 ? " cur" : " dim"); }), groups: groups.slice(0, k + 1),
            text: "Group " + esc(g.key === null ? "NULL" : String(g.key)) + ": " + label + " over " + (ai < 0 ? g.rows.length + " row(s)" : "[" + vals.map(function (v) { return v === null ? "NULL" : v; }).join(", ") + "]") + " = <b>" + cellHtml(g.val) + "</b>." + (nulls ? " NULL values are skipped by " + fn + "." : "") });
        });
      } catch (e) { err.textContent = e.message; pl.reset(1); return; }
      var out = groups;
      if (hop !== "(none)") {
        out = groups.filter(function (g) { return test(g.val, hop, hval).v === true; });
        frames.push({ show: "groups", groups: groups, gcls: groups.map(function (g) { return out.indexOf(g) >= 0 ? "ok" : "dim"; }), text: "HAVING " + label + " " + hop + " " + sqlv(hval) + " filters whole groups: " + out.length + " of " + groups.length + " stay. (WHERE filters rows; HAVING filters groups.)" });
      }
      frames.push({ show: "groups", groups: out, final: true, text: "SELECT shows one row per group" + (gcol ? ", sorted by " + gcol : "") + ". Final result: " + out.length + " row(s)." });
      pl.reset(frames.length);
    }
    pl = LT.player({ frames: 1, ms: 1100, render: function (k) {
      var f = frames[k]; if (!f) return; view.innerHTML = "";
      if (f.show === "rows") view.appendChild(vtable(T.cols, T.rows, { caption: T.name, cls: f.cls }));
      if (f.show === "sorted") {
        var p = h("div.lt-pane"); p.appendChild(vtable(T.cols, f.rows, { caption: "Rows in groups", cls: f.cls }));
        if (f.groups) p.appendChild(vtable([gcol || "group", fn + "(" + acol + ")"], f.groups.map(function (g) { return [g.key, g.val]; }), { caption: "Groups worked out so far" }));
        view.appendChild(p);
      }
      if (f.show === "groups") view.appendChild(vtable((gcol ? [gcol] : []).concat([fn + "(" + acol + ")"]), f.groups.map(function (g) { return (gcol ? [g.key] : []).concat([g.val]); }), { caption: f.final ? "Result" : "Groups before HAVING", cls: f.gcls }));
      expl.innerHTML = f.text;
    } });
    el.append(h("div.lt-row", LT.field("GROUP BY", sG), LT.field("Aggregate", sF), LT.field("Of column", sC)), h("div.lt-row", LT.field("WHERE", sWc), LT.field("op", sWo), LT.field("value", iW), LT.field("HAVING", sH), LT.field("value", iH)), sqlBox, err, pl.el, expl, view);
    build();
  });

  /* ---------- WHERE predicate tester ---------- */
  LT.register("where-test", function (el, cfg) {
    var T = cfg.table, ci = cfg.dialect !== "oracle", conds = (cfg.conds || [{ col: T.cols[0], op: "=", val: "" }]).slice(0, 2);
    while (conds.length < 2) conds.push({ col: T.cols[0], op: "=", val: "", off: true });
    var join = cfg.join || "AND", err = LT.err(), sqlBox = h("div.lt-sqlline"), tbl = h("div"), tt = h("div"), sum = h("p.lt-note");
    var ui = conds.map(function (c, k) {
      var on = h("input", { type: "checkbox", "aria-label": "Use condition " + (k + 1) }); on.checked = !c.off;
      var not = h("input", { type: "checkbox", "aria-label": "NOT" }); not.checked = !!c.not;
      var sc = LT.select(T.cols, c.col, draw, "Column"), so = LT.select(OPS, c.op, draw, "Operator"), iv = LT.input(c.val, { size: 14, label: "Value", on: draw });
      [on, not].forEach(function (x) { x.addEventListener("change", draw); });
      return { on: on, not: not, sc: sc, so: so, iv: iv, row: h("div.lt-row", k ? h("label.lt-field", h("span", "Use"), on) : null, h("label.lt-field", h("span", "NOT"), not), LT.field("Column", sc), LT.field("Operator", so), LT.field("Value", iv, k ? null : "BETWEEN: 10 AND 20 · IN: a, b · LIKE: A% or _a%")) };
    });
    var sJ = LT.select(["AND", "OR"], join, draw, "Join conditions");
    function likeView(s, r) {
      if (!r.m) return esc(s);
      var o = ""; r.g.forEach(function (g, i) { var part = r.m[i + 1]; o += g === "%" ? "<i>" + esc(part) + "</i>" : g === "_" ? "<u>" + esc(part) + "</u>" : esc(part); });
      return '<span class="lt-like">' + o + "</span>";
    }
    function draw() {
      err.textContent = ""; var parsed = [];
      ui.forEach(function (u, k) { var on = k === 0 || u.on.checked; [u.sc, u.so, u.iv, u.not].forEach(function (x) { x.disabled = !on; }); u.iv.disabled = !on || /NULL/.test(u.so.value); if (!on) return; try { parsed.push({ k: k, col: u.sc.value, op: u.so.value, not: u.not.checked, arg: /NULL/.test(u.so.value) ? null : parseArg(u.so.value, u.iv.value) }); } catch (e) { err.textContent = e.message; } });
      sJ.disabled = parsed.length < 2;
      if (err.textContent) return;
      var txt = parsed.map(function (p) { return (p.not ? "NOT " : "") + p.col + " " + p.op + (/NULL/.test(p.op) ? "" : " " + argSql(p.op, p.arg)); });
      sqlBox.textContent = "SELECT * FROM " + T.name + "\nWHERE " + txt.join("\n  " + sJ.value + " ") + ";";
      var heads = T.cols.concat(parsed.map(function (p, i) { return "Condition " + (i + 1); }), parsed.length > 1 ? ["Whole WHERE"] : []), rows = [], cls = [], used = {}, n = 0;
      T.rows.forEach(function (r) {
        var res = parsed.map(function (p) { var x = test(r[T.cols.indexOf(p.col)], p.op, p.arg, ci); if (p.not && x.v !== null) { x.v = !x.v; x.why = "NOT reverses it: " + x.why; } else if (p.not) x.why += "; NOT UNKNOWN is still UNKNOWN"; return x; });
        var all = res.length > 1 ? (sJ.value === "AND" ? and3(res[0].v, res[1].v) : or3(res[0].v, res[1].v)) : res[0] ? res[0].v : true;
        if (res.length > 1) used[String(res[0].v) + "|" + String(res[1].v)] = 1;
        if (all === true) n++;
        rows.push(r.map(function (v, j) { var p = parsed.filter(function (q) { return /LIKE/.test(q.op) && T.cols.indexOf(q.col) === j; })[0]; if (p && v !== null) { var x = test(v, "LIKE", p.arg, ci); return likeView(String(v), x); } return v === null ? "<i>NULL</i>" : esc(String(v)); })
          .concat(res.map(function (x) { return tv(x.v) + ' <small title="' + esc(x.why) + '">' + esc(x.why) + "</small>"; }), res.length > 1 ? [tv(all)] : []));
        cls.push(all === true ? "ok" : "dim");
      });
      tbl.innerHTML = ""; var t = LT.table(heads, rows, { caption: n + " of " + T.rows.length + " rows are returned (only rows where the WHERE clause is TRUE)" });
      [].forEach.call(t.querySelectorAll("tbody tr"), function (tr, i) { tr.className = cls[i] === "ok" ? "hi" : ""; if (cls[i] !== "ok") tr.style.opacity = ".55"; });
      tbl.appendChild(t);
      sum.innerHTML = (parsed.some(function (p) { return /LIKE/.test(p.op); }) ? "In the LIKE column, <u>underlined</u> letters matched <code>_</code> and faded letters matched <code>%</code>. " : "") + (ci ? "SQL Server compares text without caring about case by default; Oracle does care." : "Oracle compares text with case: 'lahore' is not 'Lahore'.");
      tt.innerHTML = "";
      if (parsed.length > 1) {
        var vals = [true, false, null], name = function (v) { return v === null ? "UNKNOWN" : v ? "TRUE" : "FALSE"; }, f = sJ.value === "AND" ? and3 : or3;
        var t2 = h("table.lt-tbl.lt-tt", h("caption", "Three-valued " + sJ.value + " (highlighted: combinations that happened above)"), h("thead", h("tr", h("th", "1 \\ 2"), vals.map(function (v) { return h("th", name(v)); }))),
          h("tbody", vals.map(function (a) { return h("tr", h("th", name(a)), vals.map(function (b) { return h("td" + (used[String(a) + "|" + String(b)] ? ".on" : ""), name(f(a, b))); })); })));
        tt.appendChild(h("div.lt-tw", t2));
      }
    }
    el.append(ui[0].row, h("div.lt-row", LT.field("Join with", sJ)), ui[1].row, err, sqlBox, tbl, sum, tt);
    draw();
  });

  /* ---------- logical query order ---------- */
  LT.register("pipeline", function (el, cfg) {
    var T = cfg.table, ci = cfg.dialect !== "oracle";
    var cbs = {}, mk = function (k, on) { var c = h("input", { type: "checkbox", "aria-label": k }); c.checked = !!on; c.addEventListener("change", build); cbs[k] = c; return c; };
    var colChecks = T.cols.map(function (c) { var x = h("input", { type: "checkbox", "aria-label": c }); x.checked = !cfg.select || cfg.select.indexOf(c) >= 0; x.addEventListener("change", build); return h("label.lt-chip", x, " " + c); });
    var w = cfg.where || {}, o = cfg.order || [T.cols[0], "ASC"];
    var sWc = LT.select(T.cols, w.col || T.cols[0], build, "WHERE column"), sWo = LT.select(OPS, w.op || ">", build, "WHERE operator"), iW = LT.input(w.val || "", { size: 10, label: "WHERE value", on: build });
    var sOc = LT.select(T.cols, o[0], build, "ORDER BY column"), sOd = LT.select(["ASC", "DESC"], o[1], build, "Direction"), iTop = LT.input(cfg.top || 3, { type: "number", min: 1, max: 99, label: "TOP", on: build });
    var sqlBox = h("div.lt-sqlline"), view = h("div"), expl = h("div.lt-explain"), err = LT.err(), frames = [], pl, spans = {};
    function build() {
      err.textContent = "";
      var sel = T.cols.filter(function (c, j) { return colChecks[j].firstChild.checked; });
      if (!sel.length) { err.textContent = "Tick at least one column for SELECT."; return; }
      var useW = cbs.where.checked, useD = cbs.distinct.checked, useO = cbs.order.checked, useT = cbs.top.checked, top = Math.max(1, +iTop.value || 1), wa;
      try { wa = useW ? (/NULL/.test(sWo.value) ? null : parseArg(sWo.value, iW.value)) : null; } catch (e) { err.textContent = e.message; return; }
      var parts = [["select", "SELECT " + (useD ? "DISTINCT " : "") + (useT && cfg.dialect !== "oracle" ? "TOP " + top + " " : "") + sel.join(", ")], ["from", "\nFROM " + T.name]];
      if (useW) parts.push(["where", "\nWHERE " + sWc.value + " " + sWo.value + (/NULL/.test(sWo.value) ? "" : " " + argSql(sWo.value, wa))]);
      if (useO) parts.push(["order", "\nORDER BY " + sOc.value + " " + sOd.value]);
      if (useT && cfg.dialect === "oracle") parts.push(["top", "\nFETCH FIRST " + top + " ROWS ONLY"]);
      sqlBox.innerHTML = ""; spans = {};
      parts.forEach(function (p) { var s = h("span", p[1]); spans[p[0]] = s; sqlBox.appendChild(s); });
      sqlBox.appendChild(document.createTextNode(";"));
      frames = [];
      var rows = T.rows.map(function (r) { return r.slice(); }), cols = T.cols.slice();
      frames.push({ on: "from", cols: cols, rows: rows, text: "1. FROM runs first: the database reads all " + rows.length + " rows of " + T.name + "." });
      if (useW) {
        var wi = T.cols.indexOf(sWc.value), keep = rows.map(function (r) { return test(r[wi], sWo.value, wa, ci).v === true; });
        frames.push({ on: "where", cols: cols, rows: rows, cls: keep.map(function (k) { return k ? "ok" : "dim"; }), text: "2. WHERE keeps the rows where the condition is TRUE (" + keep.filter(Boolean).length + " rows). Rows where it is FALSE or UNKNOWN go." });
        rows = rows.filter(function (r, i) { return keep[i]; });
      }
      var proj = rows.map(function (r) { return sel.map(function (c) { return r[T.cols.indexOf(c)]; }); });
      frames.push({ on: "select", cols: sel, rows: proj, text: (useW ? "3" : "2") + ". SELECT keeps only the listed columns. This happens after WHERE, which is why WHERE cannot use a column alias made in SELECT." });
      var step = useW ? 4 : 3;
      if (useD) {
        var seen = {}, dc = proj.map(function (r) { var k = JSON.stringify(r); if (seen[k]) return "no"; seen[k] = 1; return ""; });
        frames.push({ on: "select", cols: sel, rows: proj, cls: dc, text: step++ + ". DISTINCT removes repeated rows (marked). " + dc.filter(Boolean).length + " duplicate(s) go." });
        proj = proj.filter(function (r, i) { return !dc[i]; });
      }
      if (useO) {
        var oi = sel.indexOf(sOc.value);
        if (oi < 0) { if (useD) { frames.push({ on: "order", cols: sel, rows: proj, text: "ORDER BY " + sOc.value + " is not allowed here: with DISTINCT, ORDER BY must use a column in the SELECT list." }); pl.reset(frames.length); return; }
          var src = rows.map(function (r, i) { return [r[T.cols.indexOf(sOc.value)], proj[i]]; });
          src.sort(function (a, b) { return ord(a[0], b[0]); }); proj = src.map(function (x) { return x[1]; });
        } else proj = proj.slice().sort(function (a, b) { return ord(a[oi], b[oi]); });
        frames.push({ on: "order", cols: sel, rows: proj, text: step++ + ". ORDER BY sorts the rows " + (sOd.value === "ASC" ? "from smallest to largest (ASC)" : "from largest to smallest (DESC)") + " by " + sOc.value + ". " + (cfg.dialect === "oracle" ? "Oracle puts NULLs last in ASC order." : "SQL Server puts NULLs first in ASC order.") });
      }
      if (useT) { frames.push({ on: cfg.dialect === "oracle" ? "top" : "select", cols: sel, rows: proj, cls: proj.map(function (r, i) { return i < top ? "ok" : "dim"; }), text: step + ". " + (cfg.dialect === "oracle" ? "FETCH FIRST" : "TOP") + " " + top + " keeps the first " + top + " rows. It runs last, so without ORDER BY the 'first' rows are not guaranteed." }); proj = proj.slice(0, top); }
      frames.push({ on: null, cols: sel, rows: proj, text: "Final result: " + proj.length + " row(s). Written order: SELECT, FROM, WHERE, ORDER BY. Run order: FROM, WHERE, SELECT, DISTINCT, ORDER BY, TOP." });
      function ord(a, b) { var nullFirst = cfg.dialect !== "oracle"; if (a === null || b === null) { if (a === b) return 0; var r = a === null ? -1 : 1; if (!nullFirst) r = -r; return sOd.value === "DESC" ? -r : r; } var c = cmp(a, b, ci); return sOd.value === "DESC" ? -c : c; }
      pl.reset(frames.length);
    }
    pl = LT.player({ frames: 1, ms: 1300, render: function (k) {
      var f = frames[k]; if (!f) return;
      Object.keys(spans).forEach(function (s) { spans[s].className = s === f.on ? "on" : ""; });
      view.innerHTML = ""; view.appendChild(vtable(f.cols, f.rows, { cls: f.cls })); expl.innerHTML = f.text;
    } });
    el.append(h("div.lt-chips", h("b", "SELECT columns:"), colChecks),
      h("div.lt-row", h("label.lt-field", h("span", "WHERE"), mk("where", !!cfg.where)), LT.field("Column", sWc), LT.field("Operator", sWo), LT.field("Value", iW)),
      h("div.lt-row", h("label.lt-field", h("span", "DISTINCT"), mk("distinct", cfg.distinct)), h("label.lt-field", h("span", "ORDER BY"), mk("order", !!cfg.order)), LT.field("Column", sOc), LT.field("Direction", sOd), h("label.lt-field", h("span", cfg.dialect === "oracle" ? "FETCH FIRST" : "TOP"), mk("top", !!cfg.top)), LT.field("rows", iTop)),
      err, sqlBox, pl.el, expl, view);
    build();
  });

  /* ---------- set operators ---------- */
  LT.register("setop", function (el, cfg) {
    var A = cfg.a, B = cfg.b, op = cfg.op || "UNION", ora = cfg.dialect === "oracle";
    var names = ["UNION", "UNION ALL", "INTERSECT", ora ? "MINUS" : "EXCEPT", ora ? "B MINUS A" : "B EXCEPT A"];
    var sel = LT.select(names, op, draw, "Operator"), view = h("div"), venn = h("div"), sqlBox = h("div.lt-sqlline"), expl = h("p.lt-note");
    function key(r) { return JSON.stringify(r); }
    function draw() {
      op = sel.value;
      var ka = A.rows.map(key), kb = B.rows.map(key), res = [], seen = {};
      var add = function (r, dedupe) { var k = key(r); if (dedupe && seen[k]) return; seen[k] = 1; res.push(r); };
      if (op === "UNION ALL") { A.rows.concat(B.rows).forEach(function (r) { add(r, false); }); }
      else if (op === "UNION") A.rows.concat(B.rows).forEach(function (r) { add(r, true); });
      else if (op === "INTERSECT") A.rows.forEach(function (r) { if (kb.indexOf(key(r)) >= 0) add(r, true); });
      else if (/^B /.test(op)) B.rows.forEach(function (r) { if (ka.indexOf(key(r)) < 0) add(r, true); });
      else A.rows.forEach(function (r) { if (kb.indexOf(key(r)) < 0) add(r, true); });
      var base = op.replace(/^B /, "").replace(" A", ""), first = /^B /.test(op) ? B : A, second = /^B /.test(op) ? A : B;
      sqlBox.textContent = "SELECT " + A.cols.join(", ") + " FROM " + first.name + "\n" + base + "\nSELECT " + B.cols.join(", ") + " FROM " + second.name + ";";
      var mark = function (rows, other) { return rows.map(function (r) { return other.indexOf(key(r)) >= 0 ? "ok" : ""; }); };
      view.innerHTML = "";
      view.appendChild(h("div.lt-pane", vtable(A.cols, A.rows, { caption: esc(A.name) + " (A)", cls: mark(A.rows, kb) }), vtable(B.cols, B.rows, { caption: esc(B.name) + " (B)", cls: mark(B.rows, ka) }), vtable(A.cols, res, { caption: "Result: " + res.length + " row(s)" })));
      var regions = { "UNION": "ab", "UNION ALL": "ab", "INTERSECT": "i", "EXCEPT": "a", "MINUS": "a", "B EXCEPT A": "b", "B MINUS A": "b" }[op];
      var S = function (t, a, k) { return LT.svg(t, a, k); };
      var svg = S("svg", { viewBox: "0 0 260 150", class: "lt-venn", role: "img", "aria-label": op + " shaded" });
      var cA = "M 95 20 A 55 55 0 1 0 95 130 A 55 55 0 1 0 95 20 Z", cB = "M 165 20 A 55 55 0 1 0 165 130 A 55 55 0 1 0 165 20 Z";
      var lens = "M 130 32 A 55 55 0 0 1 130 118 A 55 55 0 0 1 130 32 Z";
      if (regions === "ab") { svg.appendChild(S("path", { d: cA })); svg.appendChild(S("path", { d: cB })); }
      if (regions === "i") svg.appendChild(S("path", { d: lens }));
      if (regions === "a") svg.appendChild(S("path", { d: "M 130 32 A 55 55 0 1 0 130 118 A 55 55 0 0 1 130 32 Z" }));
      if (regions === "b") svg.appendChild(S("path", { d: "M 130 32 A 55 55 0 1 1 130 118 A 55 55 0 0 0 130 32 Z" }));
      svg.appendChild(S("circle", { cx: 95, cy: 75, r: 55 })); svg.appendChild(S("circle", { cx: 165, cy: 75, r: 55 }));
      svg.appendChild(S("text", { x: 60, y: 80 }, "A")); svg.appendChild(S("text", { x: 192, y: 80 }, "B"));
      venn.innerHTML = ""; venn.appendChild(svg);
      expl.innerHTML = { "UNION": "UNION gives every row that is in A or B, with duplicates removed.", "UNION ALL": "UNION ALL glues the two results together and keeps duplicates (" + (A.rows.length + B.rows.length) + " rows), so it is faster.", "INTERSECT": "INTERSECT gives the rows found in both A and B (highlighted).", "EXCEPT": "EXCEPT gives the rows of A that are not in B. Order matters: A EXCEPT B is not B EXCEPT A.", "MINUS": "MINUS (Oracle's name for EXCEPT) gives the rows of A that are not in B. Order matters.", "B EXCEPT A": "Now the order is swapped: rows of B that are not in A.", "B MINUS A": "Now the order is swapped: rows of B that are not in A." }[op] + " Both queries must return the same number of columns with matching types.";
    }
    el.append(h("div.lt-row", LT.field("Operator", sel)), sqlBox, h("div.lt-pane", venn, expl), view);
    draw();
  });

  /* ---------- relational algebra ---------- */
  var RA_SYM = { "σ": "SELECT", "π": "PROJECT", "ρ": "RENAME", "∪": "UNION", "∩": "INTERSECT", "−": "MINUS", "×": "TIMES", "⋈": "JOIN", "÷": "DIVIDE" };
  function raLex(s) {
    var t = [], i = 0, m;
    while (i < s.length) {
      var r = s.slice(i);
      if ((m = r.match(/^\s+/))) { i += m[0].length; continue; }
      if (RA_SYM[r[0]]) { t.push({ k: "op", v: RA_SYM[r[0]] }); i++; continue; }
      if ((m = r.match(/^\[([^\]]*)\]/))) { t.push({ k: "arg", v: m[1] }); i += m[0].length; continue; }
      if ((m = r.match(/^[()]/))) { t.push({ k: m[0] }); i++; continue; }
      if (r[0] === "-") { t.push({ k: "op", v: "MINUS" }); i++; continue; }
      if ((m = r.match(/^[A-Za-z_][\w.]*/))) {
        var u = m[0].toUpperCase(), al = { SIGMA: "SELECT", SELECT: "SELECT", PI: "PROJECT", PROJECT: "PROJECT", RHO: "RENAME", RENAME: "RENAME", UNION: "UNION", INTERSECT: "INTERSECT", MINUS: "MINUS", DIFFERENCE: "MINUS", EXCEPT: "MINUS", TIMES: "TIMES", PRODUCT: "TIMES", X: null, JOIN: "JOIN", DIVIDE: "DIVIDE" }[u];
        if (al) t.push({ k: "op", v: al }); else t.push({ k: "id", v: m[0] });
        i += m[0].length; continue;
      }
      throw new Error("Unexpected character '" + r[0] + "'.");
    }
    return t;
  }
  function raParse(src) {
    var t = raLex(src), p = 0;
    function pk(k, v) { var x = t[p]; return x && x.k === k && (v === undefined || x.v === v); }
    function setx() { var l = prod(); while (pk("op", "UNION") || pk("op", "INTERSECT") || pk("op", "MINUS")) { var o = t[p++].v; l = { op: o, a: l, b: prod() }; } return l; }
    function prod() { var l = un(); while (pk("op", "TIMES") || pk("op", "JOIN") || pk("op", "DIVIDE")) { var o = t[p++].v, arg = null; if (pk("arg")) arg = t[p++].v; l = { op: o, arg: arg, a: l, b: un() }; } return l; }
    function un() {
      if (pk("op", "SELECT") || pk("op", "PROJECT") || pk("op", "RENAME")) {
        var o = t[p++].v; if (!pk("arg")) throw new Error(o === "SELECT" ? "σ needs a condition in brackets: σ[salary > 5000](EMP)" : o === "PROJECT" ? "π needs a column list in brackets: π[name, city](EMP)" : "ρ needs a new name in brackets: ρ[E2](EMP)");
        var arg = t[p++].v; return { op: o, arg: arg, a: un() };
      }
      if (pk("(")) { p++; var e = setx(); if (!pk(")")) throw new Error("A ( is not closed."); p++; return e; }
      if (pk("id")) return { rel: t[p++].v };
      throw new Error(t[p] ? "Unexpected '" + (t[p].v || t[p].k) + "'." : "The expression ends too early.");
    }
    var e = setx(); if (p < t.length) throw new Error("Unexpected '" + (t[p].v || t[p].k) + "' after the end."); return e;
  }
  function colIdx(rel, name) {
    var n = name.trim(), exact = rel.cols.indexOf(n);
    if (exact >= 0) return exact;
    var low = rel.cols.map(function (c) { return c.toLowerCase(); }), k = low.indexOf(n.toLowerCase()); if (k >= 0) return k;
    var hits = low.map(function (c, i) { return c.split(".").pop() === n.toLowerCase() ? i : -1; }).filter(function (i) { return i >= 0; });
    if (hits.length === 1) return hits[0];
    if (hits.length > 1) throw new Error("'" + n + "' is ambiguous here: write " + hits.map(function (i) { return rel.cols[i]; }).join(" or ") + ".");
    throw new Error("There is no attribute '" + n + "' in (" + rel.cols.join(", ") + ").");
  }
  function condFn(src, rel) { // condition language: a op b with AND / OR / NOT, ∧ ∨ ¬
    var t = [], i = 0, m, s = src.replace(/∧/g, " AND ").replace(/∨/g, " OR ").replace(/¬/g, " NOT ").replace(/≠/g, "<>").replace(/≤/g, "<=").replace(/≥/g, ">=");
    while (i < s.length) {
      var r = s.slice(i);
      if ((m = r.match(/^\s+/))) { i += m[0].length; continue; }
      if ((m = r.match(/^'((?:[^']|'')*)'/))) { t.push({ k: "v", v: m[1].replace(/''/g, "'") }); i += m[0].length; continue; }
      if ((m = r.match(/^-?\d+(\.\d+)?/))) { t.push({ k: "v", v: +m[0] }); i += m[0].length; continue; }
      if ((m = r.match(/^(<>|!=|<=|>=|=|<|>)/))) { t.push({ k: "op", v: m[0] === "!=" ? "<>" : m[0] }); i += m[0].length; continue; }
      if ((m = r.match(/^[()]/))) { t.push({ k: m[0] }); i++; continue; }
      if ((m = r.match(/^[A-Za-z_][\w.]*/))) { var u = m[0].toUpperCase(); if (u === "AND" || u === "OR" || u === "NOT") t.push({ k: u }); else t.push({ k: "a", v: colIdx(rel, m[0]) }); i += m[0].length; continue; }
      throw new Error("Unexpected '" + r[0] + "' in the condition.");
    }
    var p = 0;
    function or() { var l = and(); while (t[p] && t[p].k === "OR") { p++; var a = l, b = and(); l = function (row) { return or3(a(row), b(row)); }; } return l; }
    function and() { var l = not(); while (t[p] && t[p].k === "AND") { p++; var a = l, b = not(); l = function (row) { return and3(a(row), b(row)); }; } return l; }
    function not() { if (t[p] && t[p].k === "NOT") { p++; var a = not(); return function (row) { var v = a(row); return v === null ? null : !v; }; } return atom(); }
    function val() { var x = t[p++]; if (!x || (x.k !== "v" && x.k !== "a")) throw new Error("A value or attribute is missing in the condition."); return x.k === "v" ? function () { return x.v; } : function (row) { return row[x.v]; }; }
    function atom() {
      if (t[p] && t[p].k === "(") { p++; var e = or(); p++; return e; }
      var a = val(), o = t[p++]; if (!o || o.k !== "op") throw new Error("The condition needs a comparison such as =, <, >."); var b = val();
      return function (row) { var x = a(row), y = b(row); if (x === null || y === null) return null; var c = cmp(x, y); return { "=": c === 0, "<>": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[o.v]; };
    }
    var f = or(); if (p < t.length) throw new Error("Could not read the end of the condition."); return f;
  }
  function dedupe(rows) { var s = {}, o = []; rows.forEach(function (r) { var k = JSON.stringify(r); if (!s[k]) { s[k] = 1; o.push(r); } }); return o; }
  function raEval(e, rels) {
    var r;
    if (e.rel) {
      var R = rels[e.rel] || rels[Object.keys(rels).filter(function (k) { return k.toLowerCase() === e.rel.toLowerCase(); })[0]];
      if (!R) throw new Error("There is no relation called " + e.rel + ". Use one of: " + Object.keys(rels).join(", ") + ".");
      r = { name: R.name, cols: R.cols.slice(), rows: dedupe(R.rows) };
      e.res = r; e.label = R.name; return r;
    }
    var a = raEval(e.a, rels), b = e.b ? raEval(e.b, rels) : null;
    var compat = function () { if (a.cols.length !== b.cols.length) throw new Error(e.op + " needs union-compatible relations: (" + a.cols.join(", ") + ") and (" + b.cols.join(", ") + ") have a different number of attributes."); };
    var kb = b ? b.rows.map(function (x) { return JSON.stringify(x); }) : [];
    if (e.op === "SELECT") { var f = condFn(e.arg, a); r = { cols: a.cols, rows: a.rows.filter(function (x) { return f(x) === true; }) }; e.label = "σ " + e.arg; }
    else if (e.op === "PROJECT") { var idx = e.arg.split(",").map(function (c) { return colIdx(a, c); }); r = { cols: idx.map(function (i) { return a.cols[i]; }), rows: dedupe(a.rows.map(function (x) { return idx.map(function (i) { return x[i]; }); })) }; e.label = "π " + e.arg; }
    else if (e.op === "RENAME") {
      var m = e.arg.match(/^\s*(\w+)\s*(?:\(([^)]*)\))?\s*$/); if (!m) throw new Error("Write ρ[NewName] or ρ[NewName(a, b)].");
      var nc = m[2] ? m[2].split(",").map(function (s) { return s.trim(); }) : a.cols.map(function (c) { return m[1] + "." + c.split(".").pop(); });
      if (nc.length !== a.cols.length) throw new Error("ρ gives " + nc.length + " names but the relation has " + a.cols.length + " attributes.");
      r = { name: m[1], cols: m[2] ? nc : nc, rows: a.rows }; e.label = "ρ " + e.arg;
    }
    else if (e.op === "UNION") { compat(); r = { cols: a.cols, rows: dedupe(a.rows.concat(b.rows)) }; e.label = "∪"; }
    else if (e.op === "INTERSECT") { compat(); r = { cols: a.cols, rows: a.rows.filter(function (x) { return kb.indexOf(JSON.stringify(x)) >= 0; }) }; e.label = "∩"; }
    else if (e.op === "MINUS") { compat(); r = { cols: a.cols, rows: a.rows.filter(function (x) { return kb.indexOf(JSON.stringify(x)) < 0; }) }; e.label = "−"; }
    else if (e.op === "TIMES" || (e.op === "JOIN" && e.arg)) {
      var qa = qual(a, b, e.a), qb = qual(b, a, e.b), cols = qa.concat(qb), rows = [];
      a.rows.forEach(function (x) { b.rows.forEach(function (y) { rows.push(x.concat(y)); }); });
      r = { cols: cols, rows: rows };
      if (e.op === "JOIN") { var g = condFn(e.arg, r); r.rows = r.rows.filter(function (x) { return g(x) === true; }); e.label = "⋈ " + e.arg; } else e.label = "×";
    }
    else if (e.op === "JOIN") {
      var bare = function (c) { return c.split(".").pop().toLowerCase(); }, common = a.cols.filter(function (c) { return b.cols.some(function (d) { return bare(d) === bare(c); }); });
      var bi = common.map(function (c) { return b.cols.map(bare).indexOf(bare(c)); }), ai = common.map(function (c) { return a.cols.indexOf(c); });
      var rest = b.cols.map(function (c, i) { return i; }).filter(function (i) { return bi.indexOf(i) < 0; });
      r = { cols: a.cols.concat(rest.map(function (i) { return b.cols[i]; })), rows: [] };
      a.rows.forEach(function (x) { b.rows.forEach(function (y) { if (ai.every(function (k, j) { return x[k] !== null && cmp(x[k], y[bi[j]]) === 0; })) r.rows.push(x.concat(rest.map(function (i) { return y[i]; }))); }); });
      r.rows = dedupe(r.rows);
      e.label = "⋈ natural" + (common.length ? " on " + common.map(bare).join(", ") : " (no common attribute, so it acts like ×)");
    }
    else if (e.op === "DIVIDE") {
      var bset = b.cols.map(function (c) { return colIdx(a, c.split(".").pop()); }), keepI = a.cols.map(function (c, i) { return i; }).filter(function (i) { return bset.indexOf(i) < 0; });
      var cand = dedupe(a.rows.map(function (x) { return keepI.map(function (i) { return x[i]; }); })), have = a.rows.map(function (x) { return JSON.stringify(x); });
      r = { cols: keepI.map(function (i) { return a.cols[i]; }), rows: cand.filter(function (c) { return b.rows.every(function (y) { var full = []; keepI.forEach(function (i, j) { full[i] = c[j]; }); bset.forEach(function (i, j) { full[i] = y[j]; }); return have.indexOf(JSON.stringify(full)) >= 0; }); }) };
      e.label = "÷";
    }
    e.res = r; return r;
  }
  function qual(x, other, node) {
    var nm = x.name || (node && node.rel) || "?";
    return x.cols.map(function (c) { if (c.indexOf(".") >= 0) return c; var clash = other.cols.some(function (d) { return d.split(".").pop().toLowerCase() === c.toLowerCase(); }); return clash ? nm + "." + c : c; });
  }
  LT.sqlviz = { raParse: raParse, raEval: raEval, test: test, likeRe: likeRe };
  LT.register("ra-eval", function (el, cfg) {
    var rels = {}; (cfg.rels || []).forEach(function (r) { rels[r.name] = r; });
    var presets = cfg.presets || [];
    var inp = LT.input(presets[0] ? presets[0].e : "", { label: "Relational algebra expression" }); inp.style.width = "100%";
    var sel = presets.length ? LT.select(presets.map(function (p, k) { return [k, p.t]; }), 0, function () { inp.value = presets[+sel.value].e; run(); }, "Example") : null;
    var err = LT.err(), tree = h("div.lt-rtree"), res = h("div"), relBox = h("div.lt-pane"), cur = null;
    var sym = h("div.lt-sym", [["σ", "σ[]()", "select rows"], ["π", "π[]()", "keep columns"], ["ρ", "ρ[]()", "rename"], ["∪", " ∪ ", "union"], ["∩", " ∩ ", "intersection"], ["−", " − ", "difference"], ["×", " × ", "product"], ["⋈", " ⋈ ", "natural join"], ["÷", " ÷ ", "division"]].map(function (s) {
      return LT.btn(s[0], function () { var a = inp.selectionStart || inp.value.length, b = inp.selectionEnd || a; inp.value = inp.value.slice(0, a) + s[1] + inp.value.slice(b); inp.focus(); var c = a + (s[1].indexOf("[") >= 0 ? 2 : s[1].length); try { inp.setSelectionRange(c, c); } catch (e) { /* ignore */ } }, "ghost");
    }));
    [].forEach.call(sym.children, function (b, i) { b.title = ["select rows", "keep columns", "rename", "union", "intersection", "difference", "Cartesian product", "natural join (⋈[cond] for a theta join)", "division"][i]; });
    function showNode(n, btn) { cur = btn; [].forEach.call(tree.querySelectorAll("button"), function (b) { b.classList.toggle("on", b === btn); }); res.innerHTML = ""; res.appendChild(vtable(n.res.cols, n.res.rows, { caption: esc(n.label) + ": " + n.res.rows.length + " tuple(s)" })); }
    function drawTree(n) {
      var b = h("button", { type: "button", onclick: function () { showNode(n, b); } }, n.label + "  (" + n.res.rows.length + ")");
      var li = h("li", b); var kids = [n.a, n.b].filter(Boolean);
      if (kids.length) li.appendChild(h("ul", kids.map(drawTree)));
      n.btn = b; return li;
    }
    function run() {
      err.textContent = ""; tree.innerHTML = ""; res.innerHTML = "";
      try {
        var e = raParse(inp.value); raEval(e, rels);
        tree.append(h("p.lt-note", "Expression tree: the leaves are evaluated first. Click any node to see its result."), h("ul", drawTree(e)));
        showNode(e, e.btn);
      } catch (x) { err.textContent = x.message; }
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });
    Object.keys(rels).forEach(function (k) { relBox.appendChild(vtable(rels[k].cols, rels[k].rows, { caption: esc(k) })); });
    el.append(h("details", { open: true }, h("summary", "The relations"), relBox), sel ? LT.row(LT.field("Example", sel)) : "", sym, inp, h("div.lt-acts", LT.btn("Evaluate", run, "primary")),
      LT.note("Write σ[condition](R), π[a, b](R), ρ[S](R), and R ∪ S, R ∩ S, R − S, R × S, R ⋈ S, R ⋈[R.a = S.b] S, R ÷ S. Words work too: select, project, rename, union, intersect, minus, times, join, divide. Text values need single quotes."), err, tree, res);
    run();
  });

  /* ---------- sorting exercise: put each item in the right group ---------- */
  LT.register("classify", function (el, cfg) {
    var items = cfg.items || [], cats = cfg.cats || [], score = h("div"), list = h("div.lt-cls"), got = {};
    function draw() {
      list.innerHTML = ""; got = {};
      LT.shuffle(items.map(function (x, i) { return i; })).forEach(function (i) {
        var it = items[i], box = h("div"), why = h("small");
        var acts = h("div.lt-acts", cats.map(function (c, k) {
          return LT.btn(c, function () {
            if (got[i] !== undefined) return;
            var ok = k === it.c; got[i] = ok;
            box.classList.add(ok ? "ok" : "bad");
            [].forEach.call(acts.children, function (b, j) { b.disabled = true; if (j === it.c) b.classList.add("on"); });
            why.innerHTML = (ok ? '<b class="lt-good">Right.</b> ' : '<b class="lt-badc">It is ' + esc(cats[it.c]) + ".</b> ") + (it.why || "");
            tally();
          });
        }));
        box.append(h("p", { html: it.t }), acts, why);
        list.appendChild(box);
      });
      tally();
    }
    function tally() { var n = Object.keys(got).length, ok = Object.keys(got).filter(function (k) { return got[k]; }).length; score.innerHTML = ""; score.appendChild(LT.stats([["Answered", n + " / " + items.length], ["Right", ok]])); if (n === items.length) score.appendChild(LT.note(ok === n ? "All right. Well done." : "Read the notes on the ones you missed, then press Start again.")); }
    el.append(cfg.q ? h("p", { html: cfg.q }) : "", score, list, h("div.lt-acts", LT.btn("Start again", draw)));
    draw();
  });
})();
