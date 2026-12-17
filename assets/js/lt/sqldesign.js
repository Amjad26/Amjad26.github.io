/* sqldesign.js: database design tools: constraints, keys and integrity, normalization, ER diagrams with table mapping,
   SQL Server data types, DELETE / TRUNCATE / DROP and a data entry form. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("sqldesign", [
    ".lt-dt{border-collapse:collapse;font-size:.8rem;margin:.25rem 0}",
    ".lt-dt caption{text-align:left;font-weight:700;font-size:.78rem;color:var(--paper-dim);padding-bottom:.2rem}",
    ".lt-dt th,.lt-dt td{border:1px solid var(--line);padding:.2rem .45rem;font-family:var(--mono);text-align:left}",
    ".lt-dt th{background:var(--code-bg);font-family:var(--sans);font-size:.74rem}",
    ".lt-dt td.nul{color:var(--paper-dim);font-style:italic}",
    ".lt-dt tr.bad td{background:color-mix(in srgb,var(--rose) 22%,transparent)}",
    ".lt-dt tr.ok td{background:color-mix(in srgb,var(--teal) 22%,transparent)}",
    ".lt-dt tr.new td{animation:ltNew .8s ease}",
    ".lt-dt tr.sel td{outline:2px solid var(--accent);outline-offset:-2px}",
    ".lt-dt button{font-size:.72rem;padding:.05rem .4rem}",
    "@keyframes ltNew{from{background:color-mix(in srgb,var(--teal) 50%,transparent)}}",
    ".lt-msg{font-family:var(--mono);font-size:.8rem;white-space:pre-wrap;border-left:4px solid var(--teal);background:var(--code-bg);padding:.4rem .6rem;margin:.4rem 0;border-radius:0 6px 6px 0}",
    ".lt-msg.bad{border-left-color:var(--rose)}",
    ".lt-ddl{font-family:var(--mono);font-size:.78rem;white-space:pre;overflow-x:auto;background:var(--code-bg);border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem;margin:.3rem 0}",
    ".lt-cons{display:flex;flex-wrap:wrap;gap:.3rem .8rem;font-size:.8rem;margin:.3rem 0}",
    ".lt-cons label{display:flex;gap:.3rem;align-items:center}",
    ".lt-flist{list-style:none;padding:0;margin:.3rem 0;font-size:.86rem}",
    ".lt-flist li{padding:.15rem 0;border-bottom:1px dashed var(--line)}",
    ".lt-k{text-decoration:underline;text-underline-offset:3px;font-weight:700}",
    ".lt-fk{font-style:italic;color:var(--violet)}",
    ".lt-schema{font-family:var(--mono);font-size:.84rem;line-height:1.7}",
    ".lt-erd{width:100%;height:auto;max-height:620px}",
    ".lt-erd rect.ent{fill:var(--code-bg);stroke:var(--accent);stroke-width:2}",
    ".lt-erd rect.weak{stroke-dasharray:none;stroke-width:5;stroke:var(--accent)}",
    ".lt-erd rect.weakin{fill:none;stroke:var(--code-bg);stroke-width:2}",
    ".lt-erd polygon.rel{fill:var(--paper-bg,var(--code-bg));stroke:var(--teal);stroke-width:2}",
    ".lt-erd polygon.idr{stroke-width:4}",
    ".lt-erd line,.lt-erd path{stroke:var(--paper-dim);stroke-width:1.6;fill:none}",
    ".lt-erd line.tot{stroke-width:4}",
    ".lt-erd circle{fill:var(--code-bg);stroke:var(--violet);stroke-width:2}",
    ".lt-erd text{font-family:var(--sans);font-size:12px;fill:var(--paper)}",
    ".lt-erd text.h{font-weight:700;font-size:13px}",
    ".lt-erd text.c{font-weight:700;fill:var(--accent)}",
    ".lt-erd text.m{font-family:var(--mono);font-size:11px}",
    ".lt-form{display:grid;grid-template-columns:auto 1fr;gap:.35rem .6rem;align-items:center;max-width:520px;border:1px solid var(--line);border-radius:10px;padding:.6rem}",
    ".lt-form>span{font-size:.84rem;color:var(--paper-dim)}",
    ".lt-form input,.lt-form select{min-width:0;width:100%}",
    ".lt-form small{grid-column:2;color:var(--rose);font-size:.76rem;margin-top:-.25rem}",
    ".lt-dtres{display:grid;grid-template-columns:auto 1fr;gap:.2rem .7rem;font-size:.88rem;margin:.4rem 0}",
    ".lt-dtres b{font-family:var(--mono)}",
    ".lt-dtres span{color:var(--paper-dim)}",
    "@media (max-width:420px){.lt-form{grid-template-columns:1fr}.lt-form small{grid-column:1}}"
  ].join("\n"));

  function cell(v) { return v === null || v === undefined ? "NULL" : esc(String(v)); }
  function dtable(cols, rows, o) {
    o = o || {};
    var t = h("table.lt-dt");
    if (o.caption) t.appendChild(h("caption", { html: o.caption }));
    t.appendChild(h("thead", h("tr", cols.map(function (c) { return h("th", { html: c }); }), o.act ? h("th", "") : null)));
    var b = h("tbody");
    rows.forEach(function (r, i) {
      var tr = h("tr" + (o.cls && o.cls[i] ? "." + o.cls[i] : ""));
      r.forEach(function (v) { tr.appendChild(h("td" + (v === null || v === undefined ? ".nul" : ""), { html: cell(v) })); });
      if (o.act) tr.appendChild(h("td", o.act(r, i)));
      if (o.click) { tr.style.cursor = "pointer"; tr.addEventListener("click", function () { o.click(r, i); }); }
      b.appendChild(tr);
    });
    if (!rows.length) b.appendChild(h("tr", h("td", { colspan: cols.length + (o.act ? 1 : 0), html: "<i>(no rows)</i>" })));
    t.appendChild(b);
    return h("div.lt-tw", t);
  }
  function lit(s) {
    s = String(s).trim();
    if (s === "" || /^null$/i.test(s)) return null;
    if (/^'.*'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return +s;
    return s;
  }
  function sv(v) { return v === null ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; }
  function same(a, b, ci) { if (a === null || b === null) return false; if (typeof a === "number" || typeof b === "number") return +a === +b; return ci ? String(a).toLowerCase() === String(b).toLowerCase() : String(a) === String(b); }
  function cmpv(a, b, ci) { if (!isNaN(+a) && !isNaN(+b) && a !== "" && b !== "") return +a - +b; a = String(a); b = String(b); if (ci) { a = a.toLowerCase(); b = b.toLowerCase(); } return a < b ? -1 : a > b ? 1 : 0; }
  function and3(a, b) { return a === false || b === false ? false : a === null || b === null ? null : true; }
  function or3(a, b) { return a === true || b === true ? true : a === null || b === null ? null : false; }

  /* small CHECK expression evaluator with three-valued logic */
  function checkFn(src, cols, ci) {
    var t = [], i = 0, m, s = String(src);
    while (i < s.length) {
      var r = s.slice(i);
      if ((m = r.match(/^\s+/))) { i += m[0].length; continue; }
      if ((m = r.match(/^'((?:[^']|'')*)'/))) { t.push({ k: "v", v: m[1].replace(/''/g, "'") }); i += m[0].length; continue; }
      if ((m = r.match(/^\d+(\.\d+)?/))) { t.push({ k: "v", v: +m[0] }); i += m[0].length; continue; }
      if ((m = r.match(/^(<>|!=|<=|>=|=|<|>)/))) { t.push({ k: "op", v: m[0] === "!=" ? "<>" : m[0] }); i += m[0].length; continue; }
      if ((m = r.match(/^[(),\-]/))) { t.push({ k: m[0] }); i++; continue; }
      if ((m = r.match(/^[A-Za-z_]\w*/))) {
        var u = m[0].toUpperCase();
        if (/^(AND|OR|NOT|BETWEEN|IN|LIKE|IS|NULL|LEN|LENGTH)$/.test(u)) t.push({ k: u });
        else { var ix = cols.map(function (c) { return c.toLowerCase(); }).indexOf(m[0].toLowerCase()); if (ix < 0) throw new Error("The CHECK uses an unknown column " + m[0] + "."); t.push({ k: "c", v: ix }); }
        i += m[0].length; continue;
      }
      throw new Error("Cannot read '" + r[0] + "' in the CHECK.");
    }
    var p = 0;
    function pk(k) { return t[p] && t[p].k === k; }
    function or() { var l = and(); while (pk("OR")) { p++; var a = l, b = and(); l = function (row) { return or3(a(row), b(row)); }; } return l; }
    function and() { var l = not(); while (pk("AND")) { p++; var a = l, b = not(); l = function (row) { return and3(a(row), b(row)); }; } return l; }
    function not() { if (pk("NOT")) { p++; var a = not(); return function (row) { var v = a(row); return v === null ? null : !v; }; } return pred(); }
    function val() {
      if (pk("-")) { p++; var x = t[p++]; return function () { return -x.v; }; }
      if (pk("LEN") || pk("LENGTH")) { p += 2; var inner = val(); p++; return function (row) { var v = inner(row); return v === null ? null : String(v).replace(/\s+$/, "").length; }; }
      var tk = t[p++]; if (!tk || (tk.k !== "v" && tk.k !== "c")) throw new Error("The CHECK is missing a value.");
      return tk.k === "v" ? function () { return tk.v; } : function (row) { return row[tk.v]; };
    }
    function pred() {
      if (pk("(")) { p++; var e = or(); p++; return e; }
      var a = val(), neg = false;
      if (pk("IS")) { p++; if (pk("NOT")) { p++; neg = true; } p++; return function (row) { var n = a(row) === null; return neg ? !n : n; }; }
      if (pk("NOT")) { p++; neg = true; }
      var fin = function (v) { return v === null ? null : neg ? !v : v; };
      if (pk("BETWEEN")) { p++; var lo = val(); p++; var hi = val(); return function (row) { var x = a(row), l = lo(row), u = hi(row); if (x === null || l === null || u === null) return null; return fin(cmpv(x, l, ci) >= 0 && cmpv(x, u, ci) <= 0); }; }
      if (pk("IN")) { p += 2; var list = [val()]; while (pk(",")) { p++; list.push(val()); } p++; return function (row) { var x = a(row); if (x === null) return null; var hit = list.some(function (f) { return same(x, f(row), ci); }); return fin(hit ? true : false); }; }
      if (pk("LIKE")) { p++; var pat = val(); return function (row) { var x = a(row), q = pat(row); if (x === null || q === null) return null; var re = new RegExp("^" + String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$", ci ? "i" : ""); return fin(re.test(String(x))); }; }
      var o = t[p++]; if (!o || o.k !== "op") throw new Error("The CHECK needs a comparison such as >= or IN.");
      var b = val();
      return function (row) { var x = a(row), y = b(row); if (x === null || y === null) return null; var c = cmpv(x, y, ci); return { "=": c === 0, "<>": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[o.v]; };
    }
    var f = or(); if (p < t.length) throw new Error("Could not read the end of the CHECK."); return f;
  }

  /* ---------- constraint lab ---------- */
  LT.register("constraint-lab", function (el, cfg) {
    var ora = cfg.dialect === "oracle", T = {}, order = [], on = {}, log = h("div"), view = h("div"), ddl = h("div.lt-ddl"), consBox = h("div.lt-cons");
    (cfg.tables || []).forEach(function (t) {
      var name = t.name; order.push(name);
      T[name] = { name: name, cols: t.cols.map(function (c) { return typeof c === "string" ? { n: c } : c; }), pk: t.pk || [], uq: t.uq || [], checks: t.checks || [], fks: t.fks || [], rows: (t.rows || []).map(function (r) { return r.slice(); }), next: 1 };
      var tt = T[name];
      tt.cols.forEach(function (c) { if (c.identity) tt.next = Math.max(tt.next, 1 + Math.max.apply(null, [0].concat(tt.rows.map(function (r) { return +r[tt.cols.indexOf(c)] || 0; })))); });
    });
    var start = JSON.stringify(order.map(function (n) { return T[n].rows; }));
    function cname(t, kind, cols, given) { if (given) return given; var base = kind + "_" + t.name + (kind === "PK" ? "" : "_" + cols.join("_")); return ora ? base.toUpperCase() : base; }
    function ix(t, c) { return t.cols.map(function (x) { return x.n.toLowerCase(); }).indexOf(String(c).toLowerCase()); }
    var cons = [];
    order.forEach(function (n) {
      var t = T[n];
      t.cols.forEach(function (c) { if (c.nn || t.pk.indexOf(c.n) >= 0) cons.push({ t: n, kind: "NN", cols: [c.n], name: "NOT NULL " + n + "." + c.n }); });
      if (t.pk.length) cons.push({ t: n, kind: "PK", cols: t.pk, name: cname(t, "PK", t.pk, t.pkName) });
      t.uq.forEach(function (u) { var cs = Array.isArray(u) ? u : [u]; cons.push({ t: n, kind: "UQ", cols: cs, name: cname(t, "UQ", cs) }); });
      t.checks.forEach(function (c) { cons.push({ t: n, kind: "CK", expr: c.expr, name: cname(t, "CK", [c.name || "rule"], c.cname), f: checkFn(c.expr, t.cols.map(function (x) { return x.n; }), !ora) }); });
      t.fks.forEach(function (f) { cons.push({ t: n, kind: "FK", cols: f.cols, ref: f.t, refs: f.refs || T[f.t].pk, del: f.del || "NO ACTION", name: cname(t, "FK", [f.t], f.name) }); });
    });
    cons.forEach(function (c, k) { on[k] = true; });
    function typeOf(c) { return (c.type || (ora ? "VARCHAR2(30)" : "VARCHAR(30)")).toUpperCase(); }
    function drawDDL() {
      ddl.textContent = order.map(function (n) {
        var t = T[n], lines = t.cols.map(function (c) { return "  " + c.n + " " + typeOf(c) + (c.identity ? (ora ? " GENERATED ALWAYS AS IDENTITY" : " IDENTITY(1,1)") : "") + (c.def !== undefined ? " DEFAULT " + sv(c.def) : "") + (c.nn ? " NOT NULL" : ""); });
        cons.forEach(function (c, k) {
          if (c.t !== n || !on[k] || c.kind === "NN") return;
          lines.push("  CONSTRAINT " + c.name + " " + (c.kind === "PK" ? "PRIMARY KEY (" + c.cols.join(", ") + ")" : c.kind === "UQ" ? "UNIQUE (" + c.cols.join(", ") + ")" : c.kind === "CK" ? "CHECK (" + c.expr + ")" : "FOREIGN KEY (" + c.cols.join(", ") + ") REFERENCES " + c.ref + " (" + c.refs.join(", ") + ")" + (c.del !== "NO ACTION" ? " ON DELETE " + c.del : "")));
        });
        return "CREATE TABLE " + n + " (\n" + lines.join(",\n") + "\n);";
      }).join("\n\n");
    }
    cons.forEach(function (c, k) {
      var cb = h("input", { type: "checkbox", "aria-label": c.name }); cb.checked = true;
      cb.addEventListener("change", function () { on[k] = cb.checked; drawDDL(); say("Constraint " + c.name + (cb.checked ? " is back on. Rows already in the table are not checked again here." : " is switched off. The DBMS will now accept rows that break it."), false); });
      consBox.appendChild(h("label", cb, c.kind === "NN" ? c.name : c.kind + " " + c.name));
    });
    function say(msg, bad) { log.innerHTML = ""; log.appendChild(h("div.lt-msg" + (bad ? ".bad" : ""), msg)); }
    function keyStr(v) { return "(" + v.map(function (x) { return x === null ? "NULL" : String(x); }).join(", ") + ")"; }
    function conv(t, c, v) {
      if (v === null) return { v: null };
      var ty = typeOf(c), m;
      if (/^(INT|INTEGER|SMALLINT|TINYINT|BIGINT|NUMBER|DECIMAL|NUMERIC|FLOAT)/.test(ty)) {
        if (typeof v !== "number" && (String(v).trim() === "" || isNaN(+v))) return { e: ora ? "ORA-01722: invalid number" : "Msg 245, Level 16\nConversion failed when converting the varchar value '" + v + "' to data type " + ty.toLowerCase().replace(/\(.*/, "") + "." };
        v = +v; if (/^(INT|SMALLINT|TINYINT|BIGINT)/.test(ty)) v = Math.trunc(v);
        if ((m = ty.match(/^(?:NUMBER|DECIMAL|NUMERIC)\((\d+)(?:,\s*(\d+))?\)/))) { var p = +m[1], s = +(m[2] || 0); v = +v.toFixed(s); if (Math.abs(v) >= Math.pow(10, p - s)) return { e: ora ? "ORA-01438: value larger than specified precision allowed for this column" : "Msg 8115, Level 16\nArithmetic overflow error converting numeric to data type numeric." }; }
        return { v: v };
      }
      if ((m = ty.match(/CHAR2?\((\d+)\)/))) { var s2 = String(v); if (s2.length > +m[1]) return { e: ora ? "ORA-12899: value too large for column \"" + t.name.toUpperCase() + "\".\"" + c.n.toUpperCase() + "\" (actual: " + s2.length + ", maximum: " + m[1] + ")" : "Msg 2628, Level 16\nString or binary data would be truncated in table '" + t.name + "', column '" + c.n + "'. Truncated value: '" + s2.slice(0, +m[1]) + "'." }; return { v: s2 }; }
      return { v: v };
    }
    function insert(n, vals, quiet) {
      var t = T[n], row = [], why = [];
      for (var j = 0; j < t.cols.length; j++) {
        var c = t.cols[j], raw = vals[j];
        if (c.identity) { if (raw !== undefined && raw !== "" && raw !== null) { say(ora ? "ORA-32795: cannot insert into a generated always identity column" : "Msg 544, Level 16\nCannot insert explicit value for identity column in table '" + n + "' when IDENTITY_INSERT is set to OFF.", true); return false; } row.push(t.next); why.push(c.n + " gets the next identity value " + t.next + "."); continue; }
        var v = raw === undefined || String(raw).trim() === "" ? (c.def !== undefined ? c.def : null) : lit(raw);
        if ((raw === undefined || String(raw).trim() === "") && c.def !== undefined) why.push(c.n + " was left empty, so its DEFAULT " + sv(c.def) + " is used.");
        if (ora && v === "") v = null;
        var cv = conv(t, c, v); if (cv.e) { say(cv.e + "\n\nThe value " + sv(v) + " does not fit the type " + typeOf(c) + " of " + c.n + ".", true); return false; }
        row.push(cv.v);
      }
      for (var k = 0; k < cons.length; k++) {
        var c2 = cons[k]; if (c2.t !== n || !on[k]) continue;
        var vs = (c2.cols || []).map(function (x) { return row[ix(t, x)]; }), err = null;
        if (c2.kind === "NN" && vs[0] === null) err = ora ? "ORA-01400: cannot insert NULL into (\"" + n.toUpperCase() + "\".\"" + c2.cols[0].toUpperCase() + "\")" : "Msg 515, Level 16\nCannot insert the value NULL into column '" + c2.cols[0] + "', table '" + n + "'; column does not allow nulls. INSERT fails.";
        if ((c2.kind === "PK" || c2.kind === "UQ") && !err) {
          var nulls = vs.some(function (x) { return x === null; });
          var dup = t.rows.some(function (r) { return c2.cols.every(function (x, q) { var a = r[ix(t, x)], b = vs[q]; return a === null && b === null ? !ora && c2.kind === "UQ" : same(a, b, !ora); }); });
          if (c2.kind === "UQ" && nulls && (ora || !dup)) dup = false;
          if (dup) err = ora ? "ORA-00001: unique constraint (" + c2.name + ") violated" : "Msg 2627, Level 14\nViolation of " + (c2.kind === "PK" ? "PRIMARY KEY" : "UNIQUE KEY") + " constraint '" + c2.name + "'. Cannot insert duplicate key in object 'dbo." + n + "'. The duplicate key value is " + keyStr(vs) + ".";
        }
        if (c2.kind === "CK" && !err) { var r3 = c2.f(row); if (r3 === false) err = ora ? "ORA-02290: check constraint (" + c2.name + ") violated" : "Msg 547, Level 16\nThe INSERT statement conflicted with the CHECK constraint \"" + c2.name + "\". The conflict occurred in table \"dbo." + n + "\"."; else why.push("CHECK (" + c2.expr + ") is " + (r3 === null ? "UNKNOWN because of a NULL, and a CHECK only rejects FALSE, so it passes." : "TRUE.")); }
        if (c2.kind === "FK" && !err) {
          if (vs.some(function (x) { return x === null; })) why.push("The foreign key " + c2.cols.join(", ") + " is NULL, which means 'no link', so it is allowed.");
          else { var P = T[c2.ref], found = P.rows.some(function (r) { return c2.refs.every(function (x, q) { return same(r[ix(P, x)], vs[q], !ora); }); });
            if (!found) err = ora ? "ORA-02291: integrity constraint (" + c2.name + ") violated - parent key not found" : "Msg 547, Level 16\nThe INSERT statement conflicted with the FOREIGN KEY constraint \"" + c2.name + "\". The conflict occurred in table \"dbo." + c2.ref + "\", column '" + c2.refs.join("', '") + "'.";
            else why.push(c2.cols.join(", ") + " = " + keyStr(vs) + " exists in " + c2.ref + ".");
          }
        }
        if (err) { say(err + "\n\n" + explain(c2, vs) + " The row is not inserted.", true); return false; }
      }
      t.rows.push(row); if (t.cols.some(function (c) { return c.identity; })) t.next++;
      if (!quiet) say((ora ? "1 row created." : "(1 row affected)") + (why.length ? "\n\n" + why.join("\n") : ""), false);
      t.lastNew = t.rows.length - 1;
      return true;
    }
    function explain(c, vs) {
      if (c.kind === "NN") return "The column " + c.cols[0] + " is NOT NULL, so it must get a value.";
      if (c.kind === "PK") return "A primary key must be unique and not NULL; " + keyStr(vs) + " is already used.";
      if (c.kind === "UQ") return "UNIQUE forbids a second row with " + keyStr(vs) + "." + (ora || vs.indexOf(null) < 0 ? "" : " SQL Server treats two NULLs as duplicates in a UNIQUE column, so only one row may have NULL there.");
      if (c.kind === "CK") return "The CHECK rule (" + c.expr + ") is FALSE for this row.";
      return "There is no row in " + c.ref + " with " + c.refs.join(", ") + " = " + keyStr(vs) + ", so this row would point at nothing.";
    }
    function del(n, i) {
      var t = T[n], row = t.rows[i], plan = [], blocked = null;
      (function walk(tn, r) {
        var tb = T[tn];
        cons.forEach(function (c, k) {
          if (c.kind !== "FK" || c.ref !== tn || !on[k] || blocked) return;
          var key = c.refs.map(function (x) { return r[ix(tb, x)]; }), ch = T[c.t];
          ch.rows.forEach(function (cr) {
            if (blocked || !c.cols.every(function (x, q) { return same(cr[ix(ch, x)], key[q], !ora); })) return;
            if (c.del === "CASCADE") { plan.push({ t: c.t, r: cr, act: "deleted by ON DELETE CASCADE" }); walk(c.t, cr); }
            else if (c.del === "SET NULL") plan.push({ t: c.t, r: cr, act: "set to NULL by ON DELETE SET NULL", cols: c.cols });
            else blocked = c;
          });
        });
      })(n, row);
      if (blocked) { say((ora ? "ORA-02292: integrity constraint (" + blocked.name + ") violated - child record found" : "Msg 547, Level 16\nThe DELETE statement conflicted with the REFERENCE constraint \"" + blocked.name + "\". The conflict occurred in table \"dbo." + blocked.t + "\", column '" + blocked.cols.join("', '") + "'.") + "\n\nRows in " + blocked.t + " still point at this row, and the foreign key has no ON DELETE rule, so the DELETE is refused.", true); return; }
      var lines = [];
      plan.forEach(function (p) { var ch = T[p.t], k = ch.rows.indexOf(p.r); if (k < 0) return; if (p.cols) p.cols.forEach(function (x) { p.r[ix(ch, x)] = null; }); else ch.rows.splice(k, 1); lines.push(p.t + " row " + keyStr(p.r.slice(0, 2)) + " " + p.act + "."); });
      t.rows.splice(t.rows.indexOf(row), 1);
      say((ora ? "1 row deleted." : "(1 row affected)") + (lines.length ? "\n\n" + lines.join("\n") : ""), false);
      draw();
    }
    var forms = {};
    function draw() {
      view.innerHTML = "";
      order.forEach(function (n) {
        var t = T[n], cls = t.rows.map(function (r, i) { return i === t.lastNew ? "new" : ""; }); t.lastNew = -1;
        var heads = t.cols.map(function (c) { return (t.pk.indexOf(c.n) >= 0 ? '<span class="lt-k">' + esc(c.n) + "</span>" : esc(c.n)); });
        view.appendChild(dtable(heads, t.rows, { caption: esc(n) + " (" + t.rows.length + " rows)", cls: cls, act: function (r, i) { return LT.btn("Delete", function () { del(n, i); }); } }));
        if (!forms[n]) {
          var ins = t.cols.map(function (c) { var i = LT.input("", { size: 9, label: c.n, ph: c.identity ? "auto" : c.def !== undefined ? "default" : "" }); if (c.identity) i.disabled = true; return i; });
          var go = LT.btn("INSERT INTO " + n, function () { if (insert(n, ins.map(function (i) { return i.value; }))) draw(); }, "primary");
          forms[n] = { ins: ins, el: h("div", h("div.lt-row", t.cols.map(function (c, j) { return LT.field(c.n, ins[j]); })), h("div.lt-acts", go)) };
        }
        view.appendChild(forms[n].el);
      });
    }
    var tries = (cfg.tries || []).map(function (tr) {
      return h("button.lt-chip", { type: "button", onclick: function () { var f = forms[tr.t]; if (!f) return; tr.vals.forEach(function (v, j) { if (f.ins[j] && !f.ins[j].disabled) f.ins[j].value = v === null ? "NULL" : String(v); }); if (insert(tr.t, tr.vals.map(function (v) { return v === null ? "NULL" : v === "" ? "" : typeof v === "string" ? "'" + v + "'" : String(v); }))) draw(); } }, tr.label);
    });
    var reset = LT.btn("Reset the data", function () { var s = JSON.parse(start); order.forEach(function (n, k) { T[n].rows = s[k]; }); draw(); say("The tables are back to their first rows.", false); });
    el.append(h("details", h("summary", "The CREATE TABLE statements"), ddl), h("p.lt-note", { html: "Switch a constraint off to see what it was protecting. Leave a box empty to skip the column (DEFAULT or NULL), type <code>NULL</code> for NULL, and put text in quotes or leave it bare." }), consBox,
      tries.length ? h("div.lt-chips", h("b", "Try these:"), tries) : "", log, view, h("div.lt-acts", reset));
    drawDDL(); draw(); say("Insert a row, or press a Try these button. Each row of a table has a Delete button.", false);
  });

  /* ---------- keys and integrity on real data ---------- */
  LT.register("key-find", function (el, cfg) {
    var tabs = cfg.tables || [], cur = 0, boxes = [], out = h("div"), pick = h("div.lt-cons"), tview = h("div"), integ = h("div");
    var sel = LT.select(tabs.map(function (t, i) { return [i, t.name]; }), 0, function () { cur = +sel.value; setup(); }, "Table");
    function combos(n, k) { var r = []; (function go(s, a) { if (a.length === k) { r.push(a.slice()); return; } for (var i = s; i < n; i++) { a.push(i); go(i + 1, a); a.pop(); } })(0, []); return r; }
    function unique(t, idx) { var seen = {}, dup = []; t.rows.forEach(function (r, i) { var k = JSON.stringify(idx.map(function (j) { return r[j]; })); if (k in seen) dup.push(seen[k], i); else seen[k] = i; }); return dup; }
    function setup() {
      var t = tabs[cur]; pick.innerHTML = "";
      boxes = t.cols.map(function (c) { var b = h("input", { type: "checkbox", "aria-label": c }); b.addEventListener("change", test); pick.appendChild(h("label", b, c)); return b; });
      if (t.pk) t.pk.forEach(function (c) { boxes[t.cols.indexOf(c)].checked = true; });
      test();
    }
    function test() {
      var t = tabs[cur], idx = boxes.map(function (b, i) { return b.checked ? i : -1; }).filter(function (i) { return i >= 0; });
      out.innerHTML = ""; tview.innerHTML = "";
      if (!idx.length) { out.appendChild(LT.note("Tick one or more columns to test them as a key.")); tview.appendChild(dtable(t.cols, t.rows, { caption: esc(t.name) })); return; }
      var dup = unique(t, idx), nul = t.rows.map(function (r, i) { return idx.some(function (j) { return r[j] === null; }) ? i : -1; }).filter(function (i) { return i >= 0; });
      var superk = !dup.length, minimal = superk && (idx.length === 1 || idx.every(function (j) { return unique(t, idx.filter(function (x) { return x !== j; })).length > 0; }));
      var names = idx.map(function (j) { return t.cols[j]; }).join(" + ");
      var msg = superk ? (minimal ? "<b>" + esc(names) + "</b> is a candidate key in this data: no two rows share it, and dropping any column breaks that." : "<b>" + esc(names) + "</b> is a superkey (it identifies each row) but not a candidate key: you can drop a column and still identify every row.") : "<b>" + esc(names) + "</b> is not a key: the highlighted rows share the same value.";
      if (superk && nul.length) msg += " It holds NULL in some rows, so it cannot be the primary key (entity integrity).";
      out.appendChild(h("div.lt-msg" + (superk ? "" : ".bad"), { html: msg }));
      tview.appendChild(dtable(t.cols.map(function (c, j) { return idx.indexOf(j) >= 0 ? "<b>" + esc(c) + "</b>" : esc(c); }), t.rows, { caption: esc(t.name), cls: t.rows.map(function (r, i) { return dup.indexOf(i) >= 0 ? "bad" : nul.indexOf(i) >= 0 ? "bad" : ""; }) }));
    }
    function findAll() {
      var t = tabs[cur], found = [], max = Math.min(cfg.max || 3, t.cols.length);
      for (var k = 1; k <= max; k++) combos(t.cols.length, k).forEach(function (c) { if (found.some(function (f) { return f.every(function (x) { return c.indexOf(x) >= 0; }); })) return; if (!unique(t, c).length) found.push(c); });
      out.innerHTML = "";
      out.appendChild(h("div.lt-msg", { html: "Candidate keys in this data (up to " + max + " columns): " + (found.length ? found.map(function (f) { return "<b>" + f.map(function (j) { return esc(t.cols[j]); }).join(" + ") + "</b>"; }).join(", ") : "none") + ".<br>Data can only prove that something is <i>not</i> a key. Whether a column is a key really depends on the business rule, for example 'each class has its own call number'." }));
    }
    function integrity() {
      integ.innerHTML = "";
      tabs.forEach(function (t) {
        var bad = {}, lines = [];
        if (t.pk) {
          var idx = t.pk.map(function (c) { return t.cols.indexOf(c); }), d = unique(t, idx);
          t.rows.forEach(function (r, i) { if (idx.some(function (j) { return r[j] === null; })) { bad[i] = 1; lines.push("Row " + (i + 1) + ": the primary key " + t.pk.join(" + ") + " is NULL."); } });
          d.forEach(function (i) { bad[i] = 1; }); if (d.length) lines.push("Rows " + d.map(function (i) { return i + 1; }).filter(function (v, k, a) { return a.indexOf(v) === k; }).join(", ") + " repeat the primary key " + t.pk.join(" + ") + ".");
        }
        (t.fks || []).forEach(function (f) {
          var P = tabs.filter(function (x) { return x.name === f.t; })[0]; if (!P) return;
          var ci = f.cols.map(function (c) { return t.cols.indexOf(c); }), pi = (f.refs || P.pk).map(function (c) { return P.cols.indexOf(c); });
          t.rows.forEach(function (r, i) { var v = ci.map(function (j) { return r[j]; }); if (v.some(function (x) { return x === null; })) return; if (!P.rows.some(function (pr) { return pi.every(function (j, q) { return pr[j] === v[q]; }); })) { bad[i] = 1; lines.push("Row " + (i + 1) + ": " + f.cols.join(", ") + " = " + v.join(", ") + " has no match in " + f.t + "."); } });
        });
        if (!t.pk && !(t.fks || []).length) return;
        integ.appendChild(h("div.lt-msg" + (lines.length ? ".bad" : ""), { html: "<b>" + esc(t.name) + "</b>: " + (lines.length ? esc(lines.join(" ")) : "entity integrity and referential integrity both hold.") }));
        if (lines.length) integ.appendChild(dtable(t.cols, t.rows, { cls: t.rows.map(function (r, i) { return bad[i] ? "bad" : ""; }) }));
      });
    }
    el.append(h("div.lt-row", LT.field("Table", sel)), h("p.lt-note", "Tick columns to test them as a key on the rows below."), pick, h("div.lt-acts", LT.btn("Find all candidate keys", findAll), tabs.some(function (t) { return t.pk; }) ? LT.btn("Check integrity of all tables", integrity, "primary") : ""), out, tview, integ);
    setup();
  });

  /* ---------- functional dependencies and normalization ---------- */
  function parseFD(attrsTxt, fdTxt) {
    var attrs = attrsTxt.split(/[\s,]+/).filter(Boolean), single = attrs.every(function (a) { return a.length === 1; });
    var low = attrs.map(function (a) { return a.toLowerCase(); });
    if (!attrs.length) throw new Error("List the attributes first, for example: A B C D.");
    function side(s, ln) {
      var parts = s.split(/[\s,+]+/).filter(Boolean), outp = [];
      parts.forEach(function (p) {
        var k = low.indexOf(p.toLowerCase());
        if (k >= 0) outp.push(k);
        else if (single && /^[A-Za-z]+$/.test(p)) p.split("").forEach(function (ch) { var q = low.indexOf(ch.toLowerCase()); if (q < 0) throw new Error("Line " + ln + ": " + ch + " is not one of the attributes."); outp.push(q); });
        else throw new Error("Line " + ln + ": " + p + " is not one of the attributes.");
      });
      return outp.filter(function (v, i, a) { return a.indexOf(v) === i; });
    }
    var fds = [];
    fdTxt.split(/\n|;/).forEach(function (line, i) {
      line = line.trim(); if (!line) return;
      var m = line.split(/->|→/); if (m.length !== 2) throw new Error("Line " + (i + 1) + ": write a dependency as A, B -> C.");
      var l = side(m[0], i + 1), r = side(m[1], i + 1); if (!l.length || !r.length) throw new Error("Line " + (i + 1) + ": both sides need an attribute.");
      fds.push({ l: l, r: r });
    });
    return { attrs: attrs, fds: fds };
  }
  function closure(X, fds, steps) {
    var c = X.slice(), changed = true;
    while (changed) { changed = false; fds.forEach(function (f) { if (f.l.every(function (a) { return c.indexOf(a) >= 0; })) { var add = f.r.filter(function (a) { return c.indexOf(a) < 0; }); if (add.length) { c = c.concat(add); changed = true; if (steps) steps.push({ f: f, add: add, c: c.slice() }); } } }); }
    return c.sort(function (a, b) { return a - b; });
  }
  function subsetsOf(S) { var r = []; for (var m = 1; m < (1 << S.length); m++) { var s = []; for (var i = 0; i < S.length; i++) if (m & (1 << i)) s.push(S[i]); r.push(s); } return r.sort(function (a, b) { return a.length - b.length; }); }
  function keysOf(S, fds) { var ks = []; subsetsOf(S).forEach(function (s) { if (ks.some(function (k) { return k.every(function (a) { return s.indexOf(a) >= 0; }); })) return; var c = closure(s, fds); if (S.every(function (a) { return c.indexOf(a) >= 0; })) ks.push(s); }); return ks; }
  function minCover(fds) {
    var F = []; fds.forEach(function (f) { f.r.forEach(function (a) { if (f.l.indexOf(a) < 0) F.push({ l: f.l.slice(), r: [a] }); }); });
    F.forEach(function (f) { f.l.slice().forEach(function (a) { if (f.l.length < 2) return; var rest = f.l.filter(function (x) { return x !== a; }); if (closure(rest, F).indexOf(f.r[0]) >= 0) f.l = rest; }); });
    for (var i = F.length - 1; i >= 0; i--) { var others = F.filter(function (g, j) { return j !== i; }); if (closure(F[i].l, others).indexOf(F[i].r[0]) >= 0) F.splice(i, 1); }
    var seen = {}; F = F.filter(function (f) { var k = f.l.slice().sort().join(",") + ">" + f.r[0]; if (seen[k]) return false; seen[k] = 1; return true; });
    var G = []; F.forEach(function (f) { var k = f.l.slice().sort().join(","), g = G.filter(function (x) { return x.k === k; })[0]; if (g) g.r.push(f.r[0]); else G.push({ k: k, l: f.l, r: [f.r[0]] }); });
    return G;
  }
  function analyse(attrs, fds) {
    var all = attrs.map(function (a, i) { return i; }), keys = keysOf(all, fds), prime = [];
    keys.forEach(function (k) { k.forEach(function (a) { if (prime.indexOf(a) < 0) prime.push(a); }); });
    var cover = minCover(fds), viol = [];
    var isSuper = function (X) { return closure(X, fds).length === all.length; };
    keys.forEach(function (k) { if (k.length < 2) return; subsetsOf(k).forEach(function (s) { if (s.length === k.length) return; var np = closure(s, fds).filter(function (a) { return s.indexOf(a) < 0 && prime.indexOf(a) < 0; }); if (np.length) viol.push({ kind: "partial", l: s, r: np, nf: 2 }); }); });
    cover.forEach(function (f) { if (isSuper(f.l)) return; var np = f.r.filter(function (a) { return prime.indexOf(a) < 0; }), pr = f.r.filter(function (a) { return prime.indexOf(a) >= 0; });
      var part = keys.some(function (k) { return f.l.every(function (a) { return k.indexOf(a) >= 0; }) && f.l.length < k.length; });
      if (np.length && !part) viol.push({ kind: "transitive", l: f.l, r: np, nf: 3 }); if (pr.length) viol.push({ kind: "bcnf", l: f.l, r: pr, nf: 4 }); });
    var nf = viol.some(function (v) { return v.nf === 2; }) ? 1 : viol.some(function (v) { return v.nf === 3; }) ? 2 : viol.some(function (v) { return v.nf === 4; }) ? 3 : 4;
    return { keys: keys, prime: prime, cover: cover, viol: viol, nf: nf };
  }
  function decompose(attrs, fds, A) {
    var all = attrs.map(function (a, i) { return i; }), steps = [], key0 = A.keys[0];
    var T = [{ a: all.slice(), k: key0 }];
    var tkeys = function (t) { return keysOf(t.a, fds); };
    // 2NF: split out what depends on part of the key
    var main = T[0], parts = [];
    subsetsOf(key0).forEach(function (s) {
      if (s.length === key0.length) return;
      var dep = closure(s, fds).filter(function (a) { return s.indexOf(a) < 0 && A.prime.indexOf(a) < 0 && main.a.indexOf(a) >= 0; });
      if (dep.length) { parts.push({ a: s.concat(dep), k: s }); main.a = main.a.filter(function (a) { return dep.indexOf(a) < 0; }); }
    });
    T = [main].concat(parts); steps.push({ nf: "2NF", T: T.map(function (t) { return { a: t.a.slice(), k: t.k.slice() }; }) });
    // 3NF: move each transitive group into its own table
    var guard = 0, moved = true;
    while (moved && guard++ < 40) {
      moved = false;
      for (var i = 0; i < T.length && !moved; i++) {
        var t = T[i], ks = tkeys(t), primeT = []; ks.forEach(function (k) { k.forEach(function (a) { if (primeT.indexOf(a) < 0) primeT.push(a); }); });
        var dets = A.cover.map(function (f) { return f.l; }).filter(function (l) { return l.every(function (a) { return t.a.indexOf(a) >= 0; }) && !ks.some(function (k) { return k.every(function (a) { return l.indexOf(a) >= 0; }); }) && !l.every(function (a) { return primeT.indexOf(a) >= 0; }); });
        for (var d = 0; d < dets.length && !moved; d++) {
          var X = dets[d], dep = closure(X, fds).filter(function (a) { return X.indexOf(a) < 0 && t.a.indexOf(a) >= 0 && primeT.indexOf(a) < 0; });
          if (dep.length) { t.a = t.a.filter(function (a) { return dep.indexOf(a) < 0; }); T.push({ a: X.concat(dep), k: X.slice() }); moved = true; }
        }
      }
    }
    T.forEach(function (t) { t.k = tkeys(t)[0] || t.k; });
    steps.push({ nf: "3NF", T: T.map(function (t) { return { a: t.a.slice(), k: t.k.slice() }; }) });
    // BCNF
    guard = 0; moved = true;
    while (moved && guard++ < 40) {
      moved = false;
      for (var j = 0; j < T.length && !moved; j++) {
        var u = T[j], uk = tkeys(u);
        for (var q = 0; q < A.cover.length && !moved; q++) {
          var f = A.cover[q]; if (!f.l.every(function (a) { return u.a.indexOf(a) >= 0; })) continue;
          var inside = closure(f.l, fds).filter(function (a) { return u.a.indexOf(a) >= 0 && f.l.indexOf(a) < 0; });
          if (!inside.length || uk.some(function (k) { return k.every(function (a) { return f.l.indexOf(a) >= 0; }); })) continue;
          u.a = u.a.filter(function (a) { return inside.indexOf(a) < 0; }); T.push({ a: f.l.concat(inside), k: f.l.slice() }); moved = true;
        }
      }
    }
    T.forEach(function (t) { t.k = tkeys(t)[0] || t.k; });
    steps.push({ nf: "BCNF", T: T.map(function (t) { return { a: t.a.slice(), k: t.k.slice() }; }) });
    return steps;
  }
  function preserved(fds, T) {
    return fds.map(function (f) {
      var Z = f.l.slice(), ch = true;
      while (ch) { ch = false; T.forEach(function (t) { var add = closure(Z.filter(function (a) { return t.a.indexOf(a) >= 0; }), fds).filter(function (a) { return t.a.indexOf(a) >= 0 && Z.indexOf(a) < 0; }); if (add.length) { Z = Z.concat(add); ch = true; } }); }
      return { f: f, ok: f.r.every(function (a) { return Z.indexOf(a) >= 0; }) };
    });
  }
  LT.normkit = { parseFD: parseFD, closure: closure, keysOf: keysOf, minCover: minCover, analyse: analyse, decompose: decompose, preserved: preserved };
  LT.register("norm-help", function (el, cfg) {
    var presets = cfg.presets || [{ t: "Example", attrs: "A B C D", fds: "A B -> C\nB -> D" }];
    var iA = LT.input(presets[0].attrs, { label: "Attributes" }); iA.style.width = "100%";
    var iF = h("textarea.lt-mono", { rows: 5, spellcheck: "false", "aria-label": "Functional dependencies" }); iF.value = presets[0].fds; iF.style.width = "100%";
    var sel = LT.select(presets.map(function (p, i) { return [i, p.t]; }), 0, function () { var p = presets[+sel.value]; iA.value = p.attrs; iF.value = p.fds; run(); }, "Example");
    var err = LT.err(), res = h("div"), cl = h("div"), dec = h("div"), P = null, A = null;
    var iX = LT.input("", { size: 14, label: "Attributes to close" }), clView = h("div"), clExp = h("div.lt-explain"), frames = [];
    var pl = LT.player({ frames: 1, ms: 1100, render: function (k) { var f = frames[k]; if (!f) return; clView.innerHTML = f.html; clExp.innerHTML = f.text; } });
    function nm(set) { return set.map(function (i) { return P.attrs[i]; }).join(", "); }
    function keyed(t) { return t.a.map(function (i) { return t.k.indexOf(i) >= 0 ? '<span class="lt-k">' + esc(P.attrs[i]) + "</span>" : esc(P.attrs[i]); }).join(", "); }
    function runClosure() {
      if (!P) return;
      var X;
      try { X = parseFD(iA.value, iX.value + " -> " + P.attrs[0]).fds[0].l; } catch (e) { clExp.textContent = "Type attributes from the list, for example " + P.attrs.slice(0, 2).join(", ") + "."; return; }
      var steps = []; var c = closure(X, P.fds, steps);
      var chips = function (set, add) { return P.attrs.map(function (a, i) { return '<span class="lt-pill' + (add && add.indexOf(i) >= 0 ? " on" : set.indexOf(i) >= 0 ? " ok" : "") + '">' + esc(a) + "</span>"; }).join(" "); };
      frames = [{ html: chips(X), text: "Start with {" + esc(nm(X)) + "}. Then keep using any dependency whose left side is already inside." }];
      steps.forEach(function (s) { frames.push({ html: chips(s.c, s.add), text: "Use " + esc(nm(s.f.l)) + " → " + esc(nm(s.f.r)) + ": the left side is inside, so add " + esc(nm(s.add)) + "." }); });
      var full = c.length === P.attrs.length;
      frames.push({ html: chips(c), text: "Nothing more can be added. {" + esc(nm(X)) + "}<sup>+</sup> = {" + esc(nm(c)) + "}. " + (full ? "It reaches every attribute, so " + esc(nm(X)) + " is a superkey." : "It does not reach " + esc(nm(P.attrs.map(function (a, i) { return i; }).filter(function (i) { return c.indexOf(i) < 0; }))) + ", so it is not a key.") });
      pl.reset(frames.length); pl.set(frames.length - 1); pl.set(0);
    }
    function run() {
      err.textContent = ""; res.innerHTML = ""; dec.innerHTML = "";
      try { P = parseFD(iA.value, iF.value); if (P.attrs.length > 14) throw new Error("Keep it to 14 attributes or fewer."); A = analyse(P.attrs, P.fds); } catch (e) { err.textContent = e.message; P = null; return; }
      var kinds = { partial: "Partial dependency: depends on part of a key (breaks 2NF)", transitive: "Transitive dependency: a non-key attribute depends on another non-key set (breaks 3NF)", bcnf: "The determinant is not a candidate key, but the right side is a key attribute (breaks BCNF only)" };
      res.append(
        h("div.lt-msg", { html: "Candidate key(s): " + A.keys.map(function (k) { return "<b>" + esc(nm(k).replace(/, /g, " + ")) + "</b>"; }).join(" and ") + "<br>Prime (key) attributes: " + esc(nm(A.prime) || "none") + "<br>Highest normal form: <b>" + ["", "1NF", "2NF", "3NF", "BCNF"][A.nf] + "</b> (assuming 1NF: one value per cell)" }),
        LT.table(["Dependency (minimal cover)", "What it is"], A.cover.map(function (f) {
          var v = A.viol.filter(function (x) { return x.l.join() === f.l.join(); }), sup = closure(f.l, P.fds).length === P.attrs.length;
          return [esc(nm(f.l)) + " → " + esc(nm(f.r)), sup ? "Left side is a superkey: fine in BCNF" : v.length ? esc(kinds[v[0].kind]) : "Fine"];
        }), { caption: "Each dependency checked" }));
      var seenP = {}, partials = A.viol.filter(function (v) { var k = v.l.join() + ">" + v.r.join(); if (v.kind !== "partial" || seenP[k]) return false; seenP[k] = 1; return true; });
      if (partials.length) res.appendChild(LT.note("Partial dependencies found by closing each part of a key: " + partials.map(function (v) { return esc(nm(v.l)) + " → " + esc(nm(v.r)); }).join("; ") + "."));
      var steps = decompose(P.attrs, P.fds, A), last = steps[steps.length - 1].T, pres = preserved(A.cover, last);
      dec.appendChild(h("h4", "Decomposition, step by step (keys underlined)"));
      steps.forEach(function (s) { dec.appendChild(h("div.lt-schema", { html: "<b>" + s.nf + ":</b> " + s.T.map(function (t, i) { return "T" + (i + 1) + "(" + keyed(t) + ")"; }).join(" · ") })); });
      var lost = pres.filter(function (p) { return !p.ok; });
      dec.appendChild(LT.note((lost.length ? "The BCNF tables lose these dependencies (no single table can check them): " + lost.map(function (p) { return esc(nm(p.f.l)) + " → " + esc(nm(p.f.r)); }).join("; ") + ". That is why designers often stop at 3NF." : "Every dependency can still be checked inside one table, so nothing is lost.") + " Each split keeps the determinant in both tables, so a join gives the original rows back."));
      if (!iX.value || !iX.value.trim()) iX.value = nm(A.keys[0]);
      runClosure();
    }
    var cbtn = LT.btn("Show closure", runClosure);
    iX.addEventListener("keydown", function (e) { if (e.key === "Enter") runClosure(); });
    el.append(presets.length > 1 ? LT.row(LT.field("Example", sel)) : "", LT.field("Attributes (space or comma separated)", iA), LT.field("Functional dependencies, one per line (A, B -> C)", iF), h("div.lt-acts", LT.btn("Analyse", run, "primary")), err, res,
      h("h4", "Attribute closure"), h("div.lt-row", LT.field("Close the set", iX), cbtn), pl.el, clExp, clView, dec);
    run();
  });

  /* ---------- ER diagram from text, and mapping to tables ---------- */
  function parseERD(src) {
    var E = {}, order = [], R = [], ISA = [], errs = [];
    src.split("\n").forEach(function (line, n) {
      line = line.replace(/#.*$/, "").trim(); if (!line) return; var m;
      if ((m = line.match(/^(weak\s+)?entity\s+(\w+)\s*(?::\s*(.*))?$/i))) {
        var attrs = [], body = m[3] || "", depth = 0, cur = "";
        for (var i = 0; i < body.length; i++) { var ch = body[i]; if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && !depth) { attrs.push(cur); cur = ""; } else cur += ch; }
        if (cur.trim()) attrs.push(cur);
        E[m[2]] = { name: m[2], weak: !!m[1], attrs: attrs.map(function (a) {
          a = a.trim(); var o = { raw: a }, q;
          if (a[0] === "*") { o.key = true; a = a.slice(1); } else if (a[0] === "~") { o.partial = true; a = a.slice(1); } else if (a[0] === "/") { o.derived = true; a = a.slice(1); }
          if ((q = a.match(/^\{(\w+)\}$/))) { o.multi = true; a = q[1]; }
          if ((q = a.match(/^(\w+)\s*\(([^)]*)\)$/))) { o.parts = q[2].split(/[\s,]+/).filter(Boolean); a = q[1]; }
          o.n = a.trim(); return o;
        }).filter(function (a) { return a.n; }) };
        order.push(m[2]); return;
      }
      if ((m = line.match(/^rel\s+(\w+)\s+(\w+)(!?)\s+([1MN]):([1MN])\s+(\w+)(!?)\s*(identifying)?\s*(?::\s*(.*))?$/i))) {
        R.push({ name: m[1], a: m[2], ta: !!m[3], ca: m[4].toUpperCase(), cb: m[5].toUpperCase(), b: m[6], tb: !!m[7], id: !!m[8], attrs: (m[9] || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean) }); return;
      }
      if ((m = line.match(/^isa\s+(\w+)\s*:\s*([\w\s,]+?)\s*(?:\[([^\]]*)\])?$/i))) {
        var fl = (m[3] || "").toLowerCase(); ISA.push({ p: m[1], kids: m[2].split(/[\s,]+/).filter(Boolean), dis: !/\bo\b|overlap/.test(fl), total: /total/.test(fl) }); return;
      }
      errs.push("Line " + (n + 1) + " is not understood: " + line);
    });
    R.concat(ISA.map(function (s) { return { a: s.p, b: s.kids[0] }; })).forEach(function (r) { [r.a, r.b].concat(r.kids || []).forEach(function (x) { if (x && !E[x]) errs.push("The entity " + x + " is used but never defined."); }); });
    ISA.forEach(function (s) { s.kids.forEach(function (k) { if (!E[k]) errs.push("The entity " + k + " is used but never defined."); }); });
    R = R.filter(function (r) { return E[r.a] && E[r.b]; });
    ISA = ISA.filter(function (s) { s.kids = s.kids.filter(function (k) { return E[k]; }); return E[s.p] && s.kids.length; });
    return { E: E, order: order, R: R, ISA: ISA, errs: errs.filter(function (v, i, a) { return a.indexOf(v) === i; }) };
  }
  function mapERD(M, isaMode) {
    var tables = {}, list = [], notes = [];
    function T(name) { if (!tables[name]) { tables[name] = { name: name, cols: [], pk: [], fk: [] }; list.push(tables[name]); } return tables[name]; }
    function add(t, c, pk, fk) { if (t.cols.indexOf(c) < 0) t.cols.push(c); if (pk && t.pk.indexOf(c) < 0) t.pk.push(c); if (fk) t.fk.push({ c: c, ref: fk }); }
    function pkOf(n) { var e = M.E[n]; var k = []; e.attrs.forEach(function (a) { if (a.key) (a.parts || [a.n]).forEach(function (p) { k.push(p); }); }); if (!k.length) { var parent = M.ISA.filter(function (s) { return s.kids.indexOf(n) >= 0; })[0]; if (parent) return pkOf(parent.p); var own = M.R.filter(function (r) { return r.id && r.b === n; })[0]; if (own) return pkOf(own.a).concat(e.attrs.filter(function (a) { return a.partial; }).map(function (a) { return a.n; })); return [n + "ID"]; } return k; }
    var skip = {}, sub = {};
    M.ISA.forEach(function (s) { s.kids.forEach(function (k) { sub[k] = s; }); if (isaMode === "sub" && !s.total) notes.push("Only subclass tables works only when every " + s.p + " is in a subclass (total). " + s.p + " is partial here, so some rows would have no table."); if (isaMode === "sub") skip[s.p] = true; if (isaMode === "one") s.kids.forEach(function (k) { skip[k] = true; }); });
    M.order.forEach(function (n) {
      var e = M.E[n];
      if (skip[n]) return;
      var t = T(n), pk = pkOf(n);
      if (isaMode === "sub" && sub[n]) { var par = M.E[sub[n].p]; pk = pkOf(sub[n].p); par.attrs.forEach(function (a) { if (a.derived || a.multi) return; (a.parts || [a.n]).forEach(function (p) { add(t, p, pk.indexOf(p) >= 0); }); }); }
      else if (sub[n]) { pk.forEach(function (c) { add(t, c, true, sub[n].p); }); }
      var own = M.R.filter(function (r) { return r.id && r.b === n; })[0];
      if (e.weak && own) pkOf(own.a).forEach(function (c) { add(t, c, true, own.a); });
      e.attrs.forEach(function (a) {
        if (a.derived) { notes.push(n + "." + a.n + " is derived, so it is calculated when needed, not stored."); return; }
        if (a.multi) { var mt = T(n + "_" + a.n); pk.forEach(function (c) { add(mt, c, true, n); }); add(mt, a.n, true); notes.push(n + "." + a.n + " can hold many values, so it gets its own table " + n + "_" + a.n + "."); return; }
        (a.parts || [a.n]).forEach(function (p) { add(t, p, a.key || a.partial || pk.indexOf(p) >= 0); });
        if (a.parts) notes.push(n + "." + a.n + " is composite, so its parts (" + a.parts.join(", ") + ") become columns.");
      });
      if (!t.pk.length) pk.forEach(function (c) { add(t, c, true); });
      if (isaMode === "one") M.ISA.filter(function (s) { return s.p === n; }).forEach(function (s) {
        if (s.dis) { add(t, n + "Type"); notes.push(n + "Type tells which subclass a row belongs to (" + s.kids.join(" or ") + ")."); } else s.kids.forEach(function (k) { add(t, "Is" + k); });
        s.kids.forEach(function (k) { M.E[k].attrs.forEach(function (a) { if (!a.key && !a.derived && !a.multi) (a.parts || [a.n]).forEach(function (p) { add(t, p); }); }); });
        notes.push("One table for the whole hierarchy: the subclass columns stay NULL for rows of other types.");
      });
    });
    function home(n) { if (tables[n]) return n; if (sub[n] && tables[sub[n].p]) return sub[n].p; return n; }
    M.R.forEach(function (r) {
      if (r.id) return;
      if (skip[r.a] && !tables[home(r.a)] || skip[r.b] && !tables[home(r.b)]) { notes.push(r.name + " links to " + (skip[r.a] ? r.a : r.b) + ", which has no table in this mapping, so each subclass table needs its own link for it."); return; }
      var A = home(r.a), B = home(r.b), ka = pkOf(r.a), kb = pkOf(r.b), self = r.a === r.b;
      var fkName = function (c, other) { return self || (tables[other] && tables[other].cols.indexOf(c) >= 0) ? r.name + "_" + c : c; };
      if (r.ca === "1" && r.cb === "1") {
        var side = r.ta && !r.tb ? A : B, other = side === A ? r.b : r.a, ks = side === A ? kb : ka;
        ks.forEach(function (c) { add(T(side), fkName(c, side), false, home(other)); }); r.attrs.forEach(function (c) { add(T(side), c); });
        notes.push(r.name + " is 1:1, so " + side + " gets a foreign key to " + home(other) + " (made UNIQUE)" + (r.ta || r.tb ? ", placed on the side with total participation." : "."));
      } else if (r.ca === "1" || r.cb === "1") {
        var many = r.ca === "1" ? B : A, one = r.ca === "1" ? r.a : r.b, kk = r.ca === "1" ? ka : kb;
        kk.forEach(function (c) { add(T(many), fkName(c, many), false, home(one)); }); r.attrs.forEach(function (c) { add(T(many), c); });
        notes.push(r.name + " is 1:N, so the foreign key goes on the N side: " + many + ".");
      } else {
        var j = T(r.name);
        ka.forEach(function (c) { add(j, self ? r.name + "_" + c + "1" : c, true, A); }); kb.forEach(function (c) { add(j, self ? r.name + "_" + c + "2" : (ka.indexOf(c) >= 0 ? r.b + "_" + c : c), true, B); }); r.attrs.forEach(function (c) { add(j, c); });
        notes.push(r.name + " is M:N, so it becomes its own table whose key is both foreign keys.");
      }
    });
    return { list: list, notes: notes };
  }
  LT.erdkit = { parseERD: parseERD, mapERD: mapERD };
  LT.register("erd", function (el, cfg) {
    var presets = cfg.presets || [{ t: "Example", src: "entity Student: *StudentID, Name\nentity Course: *CourseID, Title\nrel Enrolls Student M:N Course: Grade" }];
    var ta = h("textarea.lt-mono", { rows: 8, spellcheck: "false", "aria-label": "ER description" }); ta.value = presets[0].src; ta.style.width = "100%";
    var sel = LT.select(presets.map(function (p, i) { return [i, p.t]; }), 0, function () { ta.value = presets[+sel.value].src; draw(); }, "Example");
    var mode = cfg.isa || "class", sm = LT.select([["class", "Table per class"], ["sub", "Subclass tables only"], ["one", "One table for all"]], mode, function () { mode = sm.value; draw(); }, "Superclass mapping");
    var err = LT.err(), pic = h("div.lt-svgbox"), map = h("div"), notes = h("ul.lt-flist");
    function draw() {
      err.textContent = ""; pic.innerHTML = ""; map.innerHTML = ""; notes.innerHTML = "";
      var M = parseERD(ta.value);
      if (M.errs.length) { err.textContent = M.errs.slice(0, 3).join(" "); }
      if (!M.order.length) return;
      var cols = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(M.order.length)))), CW = 250, BW = 150, pos = {}, rowH = [];
      var hOf = function (e) { return 26 + 16 * Math.max(1, e.attrs.length); };
      M.order.forEach(function (n, i) { var r = Math.floor(i / cols); rowH[r] = Math.max(rowH[r] || 0, hOf(M.E[n])); });
      var ys = [20]; rowH.forEach(function (hh, r) { ys[r + 1] = ys[r] + hh + 110; });
      M.order.forEach(function (n, i) { var r = Math.floor(i / cols), c = i % cols; pos[n] = { x: 20 + c * CW, y: ys[r], w: BW, h: hOf(M.E[n]) }; pos[n].cx = pos[n].x + BW / 2; pos[n].cy = pos[n].y + pos[n].h / 2; });
      var W = 20 + cols * CW, H = ys[rowH.length] - 40, S = LT.svg, g1 = S("g"), g2 = S("g"), g3 = S("g");
      var svg = S("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-erd", role: "img", "aria-label": "ER diagram" });
      function edge(p, tx, ty) { var dx = tx - p.cx, dy = ty - p.cy; if (!dx && !dy) return { x: p.cx, y: p.cy }; var sx = dx ? (p.w / 2) / Math.abs(dx) : Infinity, sy = dy ? (p.h / 2) / Math.abs(dy) : Infinity, s = Math.min(sx, sy); return { x: p.cx + dx * s, y: p.cy + dy * s }; }
      var pairCount = {};
      M.R.forEach(function (r) {
        var a = pos[r.a], b = pos[r.b]; if (!a || !b) return;
        var key = [r.a, r.b].sort().join("|"), k = pairCount[key] = (pairCount[key] || 0) + 1, mx, my;
        if (r.a === r.b) { mx = a.x + a.w + 55; my = a.y - 10 + k * 30; }
        else { mx = (a.cx + b.cx) / 2 + (k - 1) * 18; my = (a.cy + b.cy) / 2 + (k - 1) * 46; if (a.cy === b.cy && Math.abs(a.cx - b.cx) > CW + 10) my = Math.max(a.y + a.h, b.y + b.h) + 40; }
        var dw = 52, dh = 24, ea = edge(a, mx, my), eb = r.a === r.b ? { x: a.x + a.w, y: a.cy + 14 } : edge(b, mx, my);
        if (r.a === r.b) ea = { x: a.cx + 20, y: a.y };
        g1.appendChild(S("line", { x1: ea.x, y1: ea.y, x2: mx, y2: my, class: r.ta ? "tot" : "" }));
        g1.appendChild(S("line", { x1: eb.x, y1: eb.y, x2: mx, y2: my, class: r.tb ? "tot" : "" }));
        g3.appendChild(S("polygon", { points: [mx - dw, my, mx, my - dh, mx + dw, my, mx, my + dh].join(" "), class: "rel" + (r.id ? " idr" : "") }));
        g3.appendChild(S("text", { x: mx, y: my + 4, "text-anchor": "middle", class: "m" }, r.name.length > 11 ? r.name.slice(0, 10) + "." : r.name));
        var lab = function (e, c) { var dx = mx - e.x, dy = my - e.y, L = Math.sqrt(dx * dx + dy * dy) || 1; g3.appendChild(S("text", { x: e.x + dx / L * 14 + (dy ? 7 : 0), y: e.y + dy / L * 14 + 4, class: "c" }, c)); };
        lab(ea, r.ca); lab(eb, r.cb);
        if (r.attrs.length) g3.appendChild(S("text", { x: mx, y: my + dh + 14, "text-anchor": "middle", class: "m" }, "(" + r.attrs.join(", ") + ")"));
      });
      M.ISA.forEach(function (s) {
        var p = pos[s.p]; if (!p) return; var kids = s.kids.map(function (k) { return pos[k]; }).filter(Boolean); if (!kids.length) return;
        var kx = kids.reduce(function (a, k) { return a + k.cx; }, 0) / kids.length, ky = Math.min.apply(null, kids.map(function (k) { return k.y; }));
        var cx = (p.cx + kx) / 2, cy = p.cy < ky ? (p.y + p.h + ky) / 2 : (p.cy + ky) / 2;
        var ep = edge(p, cx, cy); g1.appendChild(S("line", { x1: ep.x, y1: ep.y, x2: cx, y2: cy, class: s.total ? "tot" : "" }));
        kids.forEach(function (k) { var ek = edge(k, cx, cy); g1.appendChild(S("line", { x1: ek.x, y1: ek.y, x2: cx, y2: cy })); });
        g3.appendChild(S("circle", { cx: cx, cy: cy, r: 13 })); g3.appendChild(S("text", { x: cx, y: cy + 4, "text-anchor": "middle", class: "h" }, s.dis ? "d" : "o"));
      });
      M.order.forEach(function (n) {
        var e = M.E[n], p = pos[n];
        g2.appendChild(S("rect", { x: p.x, y: p.y, width: p.w, height: p.h, rx: 4, class: "ent" + (e.weak ? " weak" : "") }));
        if (e.weak) g2.appendChild(S("rect", { x: p.x + 3, y: p.y + 3, width: p.w - 6, height: p.h - 6, rx: 3, class: "weakin" }));
        g2.appendChild(S("text", { x: p.cx, y: p.y + 17, "text-anchor": "middle", class: "h" }, n));
        e.attrs.forEach(function (a, i) {
          var label = (a.derived ? "/" : "") + (a.multi ? "{" + a.n + "}" : a.n) + (a.parts ? " (" + a.parts.join(", ") + ")" : "");
          if (label.length > 22) label = label.slice(0, 21) + ".";
          var t = S("text", { x: p.x + 8, y: p.y + 36 + i * 16, class: "m", "text-decoration": a.key ? "underline" : null, "stroke-dasharray": null }, label);
          if (a.partial) t.setAttribute("text-decoration", "underline");
          if (a.partial) t.setAttribute("font-style", "italic");
          g2.appendChild(t);
        });
      });
      svg.append(g1, g2, g3); pic.appendChild(svg);
      if (M.errs.length && !Object.keys(pos).length) return;
      try {
        var res = mapERD(M, mode);
        map.appendChild(h("div.lt-schema", { html: res.list.map(function (t) {
          return "<b>" + esc(t.name) + "</b>(" + t.cols.map(function (c) { var f = t.fk.filter(function (x) { return x.c === c; })[0]; var s = esc(c); if (t.pk.indexOf(c) >= 0) s = '<span class="lt-k">' + s + "</span>"; if (f) s = '<span class="lt-fk">' + s + "</span>→" + esc(f.ref); return s; }).join(", ") + ")";
        }).join("<br>") }));
        res.notes.filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (n) { notes.appendChild(h("li", n)); });
      } catch (e) { err.textContent = "This model cannot be mapped yet: " + e.message; }
    }
    ta.addEventListener("input", function () { clearTimeout(ta.t); ta.t = setTimeout(draw, 500); });
    el.append(presets.length > 1 ? LT.row(LT.field("Example", sel)) : "", ta,
      LT.note("One line each: <code>entity Name: *Key, Attr, {MultiValued}, /Derived, Address(Street, City)</code>, <code>weak entity Name: ~PartialKey, Attr</code>, <code>rel Name A 1:N B: attr</code> (add <code>!</code> after an entity for total participation, and <code>identifying</code> before the colon for a weak entity's owner), <code>isa Super: Sub1, Sub2 [d, total]</code> (d = disjoint, o = overlapping)."),
      err, pic, h("div.lt-row", LT.field("Map superclasses as", sm)), h("h4", "The tables (keys underlined, foreign keys in italics)"), map, notes);
    draw();
  });

  /* ---------- SQL Server data types ---------- */
  var TYPES = ["TINYINT", "SMALLINT", "INT", "BIGINT", "DECIMAL(5,2)", "DECIMAL(10,2)", "FLOAT", "MONEY", "BIT", "CHAR(5)", "VARCHAR(5)", "NCHAR(5)", "NVARCHAR(5)", "VARCHAR(MAX)", "DATE", "DATETIME"];
  function fitType(ty, raw) {
    var s = String(raw), quoted = /^'.*'$/.test(s.trim()), v = quoted ? s.trim().slice(1, -1) : s.trim(), m, num = !quoted && /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(v);
    if (/^null$/i.test(v) && !quoted) return { ok: true, show: "NULL", bytes: "0 (NULL is marked in the row's null bitmap)", note: "Any type can hold NULL unless the column is NOT NULL." };
    var ints = { TINYINT: [0, 255, 1], SMALLINT: [-32768, 32767, 2], INT: [-2147483648, 2147483647, 4], BIGINT: [-9223372036854775808, 9223372036854775807, 8] };
    if (ints[ty]) {
      var r = ints[ty], n;
      if (quoted) { if (!/^\s*[+-]?\d+\s*$/.test(v)) return { ok: false, err: "Msg 245: Conversion failed when converting the varchar value '" + v + "' to data type " + ty.toLowerCase() + ".", note: "Text is converted to a whole number only if it looks like one. '3.7' is not a whole number." }; n = +v; }
      else if (num) n = Math.trunc(+v); else return { ok: false, err: "Msg 207: Invalid column name '" + v + "'.", note: "Text without quotes is read as a column name. Put text in single quotes." };
      if (n < r[0] || n > r[1]) return { ok: false, err: /TINY|SMALL/.test(ty) ? "Msg 220: Arithmetic overflow error for data type " + ty.toLowerCase() + ", value = " + n + "." : "Msg 8115: Arithmetic overflow error converting expression to data type " + ty.toLowerCase() + ".", note: ty + " holds " + r[0] + " to " + r[1] + "." };
      return { ok: true, show: String(n), bytes: r[2], note: (num && +v !== n ? "The decimal part is cut off (not rounded) when a number goes into an integer column. " : "") + ty + " holds " + r[0] + " to " + r[1] + "." };
    }
    if ((m = ty.match(/^DECIMAL\((\d+),(\d+)\)$/)) || ty === "MONEY") {
      var p = m ? +m[1] : 19, sc = m ? +m[2] : 4;
      if (!num && !(quoted && /^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(v))) return { ok: false, err: "Msg 8114: Error converting data type varchar to numeric.", note: "Only digits, one point and a sign can become a number." };
      var x = Math.round(+v * Math.pow(10, sc)) / Math.pow(10, sc);
      if (Math.abs(x) >= Math.pow(10, p - sc)) return { ok: false, err: "Msg 8115: Arithmetic overflow error converting numeric to data type numeric.", note: ty + " has " + p + " digits in total, " + sc + " after the point, so at most " + (p - sc) + " before it." };
      return { ok: true, show: x.toFixed(sc), bytes: ty === "MONEY" ? 8 : p <= 9 ? 5 : p <= 19 ? 9 : p <= 28 ? 13 : 17, note: (+v !== x ? "Extra decimal places are rounded to " + sc + ". " : "") + (ty === "MONEY" ? "MONEY always keeps 4 decimal places." : "DECIMAL(p,s) stores exactly; p = total digits, s = digits after the point.") };
    }
    if (ty === "FLOAT") { if (!num) return { ok: false, err: "Msg 8114: Error converting data type varchar to float.", note: "FLOAT needs a number." }; var f = +v; return { ok: true, show: String(f), bytes: 8, note: "FLOAT is approximate: 0.1 + 0.2 is stored as " + (0.1 + 0.2) + ". Use DECIMAL for money." }; }
    if (ty === "BIT") {
      if (num) return { ok: true, show: +v === 0 ? "0" : "1", bytes: "1 (up to 8 BIT columns share one byte)", note: "Any number except 0 becomes 1." };
      if (/^(true|false)$/i.test(v)) return { ok: true, show: /^true$/i.test(v) ? "1" : "0", bytes: "1 (up to 8 BIT columns share one byte)", note: "The strings 'TRUE' and 'FALSE' convert to 1 and 0." };
      return { ok: false, err: "Msg 245: Conversion failed when converting the varchar value '" + v + "' to data type bit.", note: "BIT holds 0, 1 or NULL." };
    }
    if ((m = ty.match(/^(N?)(VAR)?CHAR\((\d+|MAX)\)$/))) {
      var nat = !!m[1], vr = !!m[2], len = m[3] === "MAX" ? Infinity : +m[3], txt = quoted ? v.replace(/''/g, "'") : v;
      if (!quoted && !num) return { ok: false, err: "Msg 207: Invalid column name '" + v + "'.", note: "Put text in single quotes: '" + v + "'." };
      if (txt.length > len) return { ok: false, err: "Msg 2628: String or binary data would be truncated in table 'T', column 'c'. Truncated value: '" + txt.slice(0, len) + "'.", note: ty + " holds at most " + len + " characters, and '" + txt + "' has " + txt.length + "." };
      var stored = vr ? txt : txt + new Array(len - txt.length + 1).join(" "), bytes = (vr ? txt.length : len) * (nat ? 2 : 1);
      var ascii = /^[\x00-\x7f]*$/.test(txt);
      return { ok: true, show: "'" + stored.replace(/ /g, "·") + "'", bytes: bytes + (vr ? " + 2 bytes length" : ""), note: (vr ? "VARCHAR keeps only the characters you give." : "CHAR pads with spaces (shown as ·) to the full " + len + " characters.") + (nat ? " N types use 2 bytes per character and can store any language." : ascii ? "" : " Without N, characters outside the code page may turn into ?.") + (!quoted ? " The number is converted to text." : "") };
    }
    if (ty === "DATE" || ty === "DATETIME") {
      var d = v.match(/^(\d{4})-?(\d{2})-?(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/);
      if (!quoted || !d) return { ok: false, err: "Msg 241: Conversion failed when converting date and/or time from character string.", note: "Write dates as text in ISO form, for example '2024-09-01' or '20240901'." };
      var Y = +d[1], Mo = +d[2], D = +d[3], dt = new Date(Date.UTC(Y, Mo - 1, D));
      if (dt.getUTCMonth() !== Mo - 1 || dt.getUTCDate() !== D || Y < 1) return { ok: false, err: (ty === "DATE" ? "Msg 241: Conversion failed when converting date and/or time from character string." : "Msg 242: The conversion of a varchar data type to a datetime data type resulted in an out-of-range value."), note: Y + "-" + d[2] + "-" + d[3] + " is not a real date." };
      if (ty === "DATETIME" && Y < 1753) return { ok: false, err: "Msg 242: The conversion of a varchar data type to a datetime data type resulted in an out-of-range value.", note: "DATETIME starts at 1753-01-01. DATE and DATETIME2 go back to year 1." };
      var date = d[1] + "-" + d[2] + "-" + d[3];
      if (ty === "DATE") return { ok: true, show: date, bytes: 3, note: "DATE keeps only the day." + (d[4] ? " The time part is dropped." : "") };
      var ms = +((d[7] || "0") + "00").slice(0, 3), r3 = Math.floor(ms / 10) * 10 + [0, 0, 3, 3, 3, 7, 7, 7, 7, 10][ms % 10];
      var tt = new Date(Date.UTC(Y, Mo - 1, D, +(d[4] || 0), +(d[5] || 0), +(d[6] || 0)) + r3), p2 = function (x, n) { return ("000" + x).slice(-(n || 2)); };
      var full = tt.getUTCFullYear() + "-" + p2(tt.getUTCMonth() + 1) + "-" + p2(tt.getUTCDate()) + " " + p2(tt.getUTCHours()) + ":" + p2(tt.getUTCMinutes()) + ":" + p2(tt.getUTCSeconds()) + "." + p2(tt.getUTCMilliseconds(), 3);
      return { ok: true, show: full, bytes: 8, note: "DATETIME stores time in steps of 1/300 second, so milliseconds end in 0, 3 or 7." };
    }
    return { ok: false, err: "Unknown type.", note: "" };
  }
  LT.fitType = fitType;
  LT.register("dtype", function (el, cfg) {
    var sT = LT.select(cfg.types || TYPES, cfg.type || "INT", show, "Data type"), iV = LT.input(cfg.value || "300", { size: 22, label: "Value", on: show }), out = h("div");
    var hist = [], histBox = h("div");
    function show() {
      out.innerHTML = ""; var r = fitType(sT.value, iV.value);
      out.appendChild(h("div.lt-msg" + (r.ok ? "" : ".bad"), r.ok ? "Stored as " + r.show : r.err));
      out.appendChild(h("div.lt-dtres", h("span", "Type"), h("b", sT.value), h("span", "Value typed"), h("b", iV.value), r.ok ? [h("span", "Storage"), h("b", String(r.bytes) + (typeof r.bytes === "number" ? " bytes" : ""))] : null, h("span", "Why"), h("div", r.note)));
    }
    function keep() { var r = fitType(sT.value, iV.value); hist.unshift(["INSERT INTO T (c) VALUES (" + esc(iV.value) + ") with c " + sT.value, r.ok ? esc(r.show) : "<b>error</b>"]); hist = hist.slice(0, 8); histBox.innerHTML = ""; histBox.appendChild(LT.table(["Statement", "Result"], hist)); }
    var tries = (cfg.tries || [["INT", "3.7"], ["INT", "'3.7'"], ["TINYINT", "300"], ["DECIMAL(5,2)", "123.456"], ["DECIMAL(5,2)", "1234.5"], ["CHAR(5)", "'Ali'"], ["VARCHAR(5)", "'Ali'"], ["VARCHAR(5)", "'Lahore'"], ["BIT", "'TRUE'"], ["DATE", "'2024-02-30'"], ["DATETIME", "'2024-09-01 10:15:30.125'"], ["FLOAT", "0.1"]]).map(function (t) {
      return h("button.lt-chip", { type: "button", onclick: function () { sT.value = t[0]; iV.value = t[1]; show(); keep(); } }, t[0] + " ← " + t[1]);
    });
    el.append(h("div.lt-row", LT.field("Column type", sT), LT.field("Value to insert", iV, "Text and dates need 'quotes'")), h("div.lt-acts", LT.btn("Add to the list", keep)), h("div.lt-chips", h("b", "Try:"), tries), out, histBox);
    show();
  });

  /* ---------- DELETE vs TRUNCATE vs DROP ---------- */
  LT.register("ddl-sim", function (el, cfg) {
    var name = cfg.table || "Student", names = cfg.names || ["Ali", "Sara", "Omar", "Hina", "Bilal", "Zara", "Usman", "Sana"];
    var st, txn = null, log = [], dial = cfg.dialect || "tsql";
    var sD = LT.select([["tsql", "SQL Server"], ["oracle", "Oracle"]], dial, function () { dial = sD.value; reset(); }, "Database");
    var cbFK = h("input", { type: "checkbox", "aria-label": "Child table" }), cbTr = h("input", { type: "checkbox", "aria-label": "Delete trigger" }); cbTr.checked = true;
    var view = h("div"), logBox = h("div"), stats = h("div");
    function fresh() { return { exists: true, rows: [], next: 1, fired: 0, recycle: null }; }
    function copy(s) { return JSON.parse(JSON.stringify(s)); }
    function reset() { st = fresh(); for (var i = 0; i < 4; i++) ins(true); txn = null; log = []; say("Table " + name + " has 4 rows. Try each statement and watch the ID counter.", "ok"); }
    function say(sql, cls, msg) { log.unshift([sql, msg || "", cls]); log = log.slice(0, 9); draw(); }
    function ora() { return dial === "oracle"; }
    function begin() { if (!txn) txn = copy(st); }
    function needTable(sql) { if (!st.exists) { say(sql, "bad", ora() ? "ORA-00942: table or view does not exist" : "Msg 208: Invalid object name '" + name + "'."); return false; } return true; }
    function ins(quiet) {
      var sql = "INSERT INTO " + name + " (Name) VALUES ('" + names[(st.next - 1) % names.length] + "');";
      if (!quiet && !needTable(sql)) return;
      if (ora() && !quiet) begin();
      st.rows.push({ id: st.next, n: names[(st.next - 1) % names.length] }); st.next++;
      if (!quiet) say(sql, "ok", ora() ? "1 row created." : "(1 row affected)");
    }
    function childBlock(sql, rowsGone) {
      if (!cbFK.checked) return false;
      if (rowsGone && !rowsGone.some(function (r) { return r.id === 1; })) return false;
      return true;
    }
    function delOne() {
      var sql = "DELETE FROM " + name + " WHERE ID = " + (st.rows[0] ? st.rows[0].id : 1) + ";"; if (!needTable(sql)) return;
      if (!st.rows.length) return say(sql, "ok", ora() ? "0 rows deleted." : "(0 rows affected)");
      if (childBlock(sql, [st.rows[0]])) return say(sql, "bad", ora() ? "ORA-02292: integrity constraint (FK_ENROLL_STUDENT) violated - child record found" : "Msg 547: The DELETE statement conflicted with the REFERENCE constraint \"FK_Enroll_Student\".");
      if (ora()) begin(); st.rows.shift(); if (cbTr.checked) st.fired++;
      say(sql, "ok", (ora() ? "1 row deleted." : "(1 row affected)") + (cbTr.checked ? " The DELETE trigger fired." : ""));
    }
    function delAll() {
      var sql = "DELETE FROM " + name + ";"; if (!needTable(sql)) return;
      if (childBlock(sql, st.rows)) return say(sql, "bad", ora() ? "ORA-02292: integrity constraint (FK_ENROLL_STUDENT) violated - child record found" : "Msg 547: The DELETE statement conflicted with the REFERENCE constraint \"FK_Enroll_Student\".");
      if (ora()) begin(); var n = st.rows.length; st.rows = []; if (cbTr.checked && n) st.fired++;
      say(sql, "ok", (ora() ? n + " rows deleted." : "(" + n + " rows affected)") + " Each row is logged one by one. The ID counter is not reset." + (cbTr.checked && n ? " The DELETE trigger fired." : ""));
    }
    function trunc() {
      var sql = "TRUNCATE TABLE " + name + ";"; if (!needTable(sql)) return;
      if (cbFK.checked) return say(sql, "bad", ora() ? "ORA-02266: unique/primary keys in table referenced by enabled foreign keys" : "Msg 4712: Cannot truncate table '" + name + "' because it is being referenced by a FOREIGN KEY constraint.");
      if (ora()) { txn = null; st.rows = []; return say(sql, "ok", "Table truncated. TRUNCATE is DDL in Oracle: it commits first, so it cannot be rolled back. The identity counter is not reset."); }
      st.rows = []; st.next = 1; say(sql, "ok", "Command(s) completed successfully. All pages freed at once, no DELETE trigger fired, and IDENTITY starts again at 1.");
    }
    function drop() {
      var sql = "DROP TABLE " + name + ";"; if (!needTable(sql)) return;
      if (cbFK.checked) return say(sql, "bad", ora() ? "ORA-02449: unique/primary keys in table referenced by foreign keys" : "Msg 3726: Could not drop object '" + name + "' because it is referenced by a FOREIGN KEY constraint.");
      if (ora()) { txn = null; st.recycle = copy(st); st.exists = false; st.rows = []; return say(sql, "ok", "Table dropped. It goes to the recycle bin, and the drop commits at once."); }
      st.exists = false; st.rows = []; say(sql, "ok", "Commands completed successfully. The structure and the data are gone.");
    }
    function create() {
      var sql = "CREATE TABLE " + name + " (ID INT " + (ora() ? "GENERATED ALWAYS AS IDENTITY" : "IDENTITY(1,1)") + " PRIMARY KEY, Name VARCHAR(30));";
      if (st.exists) return say(sql, "bad", ora() ? "ORA-00955: name is already used by an existing object" : "Msg 2714: There is already an object named '" + name + "' in the database.");
      var keep = st.recycle; st = fresh(); st.recycle = keep; if (ora()) txn = null; say(sql, "ok", ora() ? "Table created." : "Commands completed successfully.");
    }
    function flash() { var sql = "FLASHBACK TABLE " + name + " TO BEFORE DROP;"; if (st.exists || !st.recycle) return say(sql, "bad", "ORA-38305: object not in RECYCLE BIN"); st = st.recycle; st.recycle = null; st.exists = true; say(sql, "ok", "Flashback complete. The table and its rows are back."); }
    function bt() { if (ora()) return say("BEGIN TRAN;", "bad", "Oracle has no BEGIN TRAN: a transaction starts by itself with the first INSERT, UPDATE or DELETE."); if (txn) return say("BEGIN TRAN;", "bad", "A transaction is already open."); txn = copy(st); say("BEGIN TRAN;", "ok", "Transaction started. Changes can be undone until COMMIT."); }
    function rb() {
      var sql = ora() ? "ROLLBACK;" : "ROLLBACK TRAN;";
      if (!txn) return say(sql, ora() ? "ok" : "bad", ora() ? "Rollback complete. Nothing was pending: the last TRUNCATE, DROP or COMMIT made everything permanent." : "Msg 3903: The ROLLBACK TRANSACTION request has no corresponding BEGIN TRANSACTION.");
      var nx = st.next, was = txn.next; st = txn; txn = null; st.next = Math.max(was, nx);
      say(sql, "ok", (ora() ? "Rollback complete." : "Transaction rolled back.") + " The table is back as it was." + (nx > was ? " The ID counter stays at " + st.next + ": used identity values are not given back, so the next row leaves a gap." : ""));
    }
    function cm() { var sql = ora() ? "COMMIT;" : "COMMIT TRAN;"; if (!txn && !ora()) return say(sql, "bad", "Msg 3902: The COMMIT TRANSACTION request has no corresponding BEGIN TRANSACTION."); txn = null; say(sql, "ok", "Commit complete. The changes are permanent."); }
    var bOra = LT.btn("FLASHBACK TABLE", flash);
    function draw() {
      view.innerHTML = ""; stats.innerHTML = "";
      view.appendChild(st.exists ? dtable(["ID", "Name"], st.rows.map(function (r) { return [r.id, r.n]; }), { caption: name }) : h("div.lt-msg.bad", "The table " + name + " does not exist any more."));
      stats.appendChild(LT.stats([["Next ID", st.exists ? st.next : "-"], ["Rows", st.exists ? st.rows.length : 0], ["Trigger fired", st.fired + " times"], ["Transaction", txn ? "open" : "none"]]));
      logBox.innerHTML = ""; logBox.appendChild(LT.table(["Statement", "Result"], log.map(function (l) { return ["<code>" + esc(l[0]) + "</code>", (l[2] === "bad" ? '<b class="lt-badc">' : "<span>") + esc(l[1]) + (l[2] === "bad" ? "</b>" : "</span>")]; })));
      bOra.style.display = ora() ? "" : "none";
    }
    cbFK.addEventListener("change", function () { say("-- " + (cbFK.checked ? "Enroll now has a FOREIGN KEY to " + name + ", and a row for student 1." : "The child table is gone."), "ok"); });
    cbTr.addEventListener("change", function () { say("-- " + (cbTr.checked ? "A DELETE trigger now watches " + name + "." : "The DELETE trigger is removed."), "ok"); });
    el.append(h("div.lt-row", LT.field("Database", sD), h("label.lt-field", h("span", "Child table points here"), cbFK), h("label.lt-field", h("span", "DELETE trigger"), cbTr)),
      h("div.lt-acts", LT.btn("INSERT", function () { ins(false); }), LT.btn("DELETE one row", delOne), LT.btn("DELETE all", delAll), LT.btn("TRUNCATE", trunc, "primary"), LT.btn("DROP", drop), LT.btn("CREATE again", create), bOra),
      h("div.lt-acts", LT.btn("BEGIN TRAN", bt), LT.btn("ROLLBACK", rb), LT.btn("COMMIT", cm), LT.btn("Start over", reset)), stats, view, logBox);
    reset();
  });

  /* ---------- a data entry form and the SQL behind its buttons ---------- */
  LT.register("form-sim", function (el, cfg) {
    var F = cfg.fields, tname = cfg.table || "Students", rows = (cfg.rows || []).map(function (r) { return r.slice(); }), selIdx = -1;
    var inputs = F.map(function (f) { return f.opts ? LT.select([""].concat(f.opts), "", null, f.label || f.n) : LT.input("", { label: f.label || f.n, type: f.type === "date" ? "date" : "text" }); });
    var errs = F.map(function () { return h("small"); }), form = h("div.lt-form");
    F.forEach(function (f, i) { form.append(h("span", (f.label || f.n) + (f.req || f.pk ? " *" : "")), inputs[i], errs[i]); });
    var cbVal = h("input", { type: "checkbox", "aria-label": "Validate in the form" }); cbVal.checked = true;
    var cbCat = h("input", { type: "checkbox", "aria-label": "Build SQL by joining strings" });
    var sqlBox = h("div.lt-ddl"), msg = h("div"), grid = h("div");
    function vals() { return inputs.map(function (i) { return i.value.trim(); }); }
    function typed(f, v) { if (v === "") return null; if (f.type === "int" || f.type === "dec") return +v; return v; }
    function validate(v, isNew) {
      var bad = false;
      F.forEach(function (f, i) {
        var e = "", x = v[i];
        if ((f.req || f.pk) && !x) e = (f.label || f.n) + " is required.";
        else if (x && f.type === "int" && !/^\d+$/.test(x)) e = "Use whole numbers only.";
        else if (x && f.type === "dec" && !/^\d+(\.\d+)?$/.test(x)) e = "Use a number like 3.45.";
        else if (x && f.min !== undefined && +x < f.min) e = "Must be at least " + f.min + ".";
        else if (x && f.max !== undefined && +x > f.max) e = "Must be at most " + f.max + ".";
        else if (x && f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) e = "That is not an email address.";
        else if (x && f.len && x.length > f.len) e = "At most " + f.len + " characters.";
        else if (x && (f.uq || f.pk) && rows.some(function (r, k) { return (isNew || k !== selIdx) && String(r[i]).toLowerCase() === x.toLowerCase(); })) e = "This value is already used.";
        errs[i].textContent = e; if (e) bad = true;
      });
      return !bad;
    }
    function dbCheck(v, isNew) {
      for (var i = 0; i < F.length; i++) {
        var f = F[i], x = v[i];
        if ((f.req || f.pk) && !x) return "Msg 515: Cannot insert the value NULL into column '" + f.n + "', table '" + tname + "'; column does not allow nulls.";
        if (x && (f.type === "int" || f.type === "dec") && isNaN(+x)) return "Msg 245: Conversion failed when converting the varchar value '" + x + "' to data type " + (f.type === "int" ? "int" : "decimal") + ".";
        if (x && ((f.min !== undefined && +x < f.min) || (f.max !== undefined && +x > f.max) || (f.opts && f.opts.indexOf(x) < 0))) return "Msg 547: The " + (isNew ? "INSERT" : "UPDATE") + " statement conflicted with the CHECK constraint \"CK_" + tname + "_" + f.n + "\".";
        if (x && (f.uq || f.pk) && rows.some(function (r, k) { return (isNew || k !== selIdx) && String(r[i]).toLowerCase() === x.toLowerCase(); })) return "Msg 2627: Violation of " + (f.pk ? "PRIMARY KEY" : "UNIQUE KEY") + " constraint. Cannot insert duplicate key in object 'dbo." + tname + "'. The duplicate key value is (" + x + ").";
      }
      return null;
    }
    function q(f, v, raw) { return v === "" ? "NULL" : f.type === "int" || f.type === "dec" ? v : "'" + (raw ? v : v.replace(/'/g, "''")) + "'"; }
    function showSQL(kind, v) {
      var pkI = F.map(function (f) { return !!f.pk; }).indexOf(true), param = !cbCat.checked, s;
      var P = function (i) { return param ? "@" + F[i].n : q(F[i], v[i], true); };
      if (kind === "save") s = "INSERT INTO " + tname + " (" + F.map(function (f) { return f.n; }).join(", ") + ")\nVALUES (" + F.map(function (f, i) { return P(i); }).join(", ") + ");";
      if (kind === "update") s = "UPDATE " + tname + "\nSET " + F.map(function (f, i) { return i === pkI ? null : f.n + " = " + P(i); }).filter(Boolean).join(",\n    ") + "\nWHERE " + F[pkI].n + " = " + P(pkI) + ";";
      if (kind === "delete") s = "DELETE FROM " + tname + " WHERE " + F[pkI].n + " = " + P(pkI) + ";";
      if (kind === "search") { var ni = F.map(function (f) { return f.search; }).indexOf(true); s = v[pkI] ? "SELECT * FROM " + tname + " WHERE " + F[pkI].n + " = " + P(pkI) + ";" : "SELECT * FROM " + tname + " WHERE " + F[ni < 0 ? 1 : ni].n + " LIKE " + (param ? "'%' + @" + F[ni < 0 ? 1 : ni].n + " + '%'" : "'%" + v[ni < 0 ? 1 : ni] + "%'") + ";"; }
      if (param) s += "\n-- the values travel separately: " + F.map(function (f, i) { return "@" + f.n + " = " + q(f, v[i]); }).join(", ");
      sqlBox.textContent = s;
      if (!param && v.some(function (x) { return x.indexOf("'") >= 0; })) { say("Msg 105: Unclosed quotation mark after the character string.\nMsg 102: Incorrect syntax.\n\nThe quote inside the value ended the text early, so the database saw different SQL from the one you meant. This is how SQL injection works. Parameters (@Name) send the value separately and avoid it.", true); return false; }
      return true;
    }
    function say(t, bad) { msg.innerHTML = ""; msg.appendChild(h("div.lt-msg" + (bad ? ".bad" : ""), t)); }
    function act(kind) {
      var v = vals(), isNew = kind === "save", pkI = F.map(function (f) { return !!f.pk; }).indexOf(true);
      errs.forEach(function (e) { e.textContent = ""; });
      if (!showSQL(kind, v)) return;
      if (kind === "search") { var ni = F.map(function (f) { return f.search; }).indexOf(true); ni = ni < 0 ? 1 : ni; var hits = rows.map(function (r, k) { return (v[pkI] ? String(r[pkI]) === v[pkI] : String(r[ni]).toLowerCase().indexOf(v[ni].toLowerCase()) >= 0) ? k : -1; }).filter(function (k) { return k >= 0; }); draw(hits); if (hits.length === 1) load(hits[0]); return say(hits.length + " row(s) found.", !hits.length); }
      if (kind !== "save") { if (!v[pkI]) return say("Load a row first (click it in the table) or type its " + F[pkI].n + ".", true); selIdx = rows.map(function (r) { return String(r[pkI]); }).indexOf(v[pkI]); if (selIdx < 0) return say("No row has " + F[pkI].n + " = " + v[pkI] + ". (0 rows affected)", true); }
      if (kind === "delete") { rows.splice(selIdx, 1); selIdx = -1; clear(); draw(); return say("(1 row affected) The row is deleted. A real form would ask 'Are you sure?' first.", false); }
      if (cbVal.checked && !validate(v, isNew)) return say("The form stopped this before it reached the database. The red notes say what to fix.", true);
      var e = dbCheck(v, isNew); if (e) return say(e + "\n\nThe form did not check this, so the database constraint caught it. Users should see a friendly message instead.", true);
      var row = F.map(function (f, i) { return typed(f, v[i]); });
      if (isNew) { rows.push(row); selIdx = rows.length - 1; } else rows[selIdx] = row;
      draw(); say("(1 row affected) " + (isNew ? "Saved." : "Updated."), false);
    }
    function load(k) { selIdx = k; F.forEach(function (f, i) { inputs[i].value = rows[k][i] === null ? "" : String(rows[k][i]); errs[i].textContent = ""; }); draw(); }
    function clear() { inputs.forEach(function (i) { i.value = ""; }); errs.forEach(function (e) { e.textContent = ""; }); selIdx = -1; sqlBox.textContent = "-- press a button to see its SQL"; draw(); }
    function draw(hits) { grid.innerHTML = ""; grid.appendChild(dtable(F.map(function (f) { return esc(f.n); }), rows, { caption: esc(tname) + " (click a row to load it)", cls: rows.map(function (r, k) { return k === selIdx ? "sel" : hits && hits.indexOf(k) >= 0 ? "ok" : ""; }), click: function (r, k) { load(k); } })); }
    el.append(h("div.lt-pane", form), h("div.lt-acts", LT.btn("Save", function () { act("save"); }, "primary"), LT.btn("Search", function () { act("search"); }), LT.btn("Update", function () { act("update"); }), LT.btn("Delete", function () { act("delete"); }), LT.btn("Clear", clear)),
      h("div.lt-row", h("label.lt-field", h("span", "Validate in the form"), cbVal), h("label.lt-field", h("span", "Build SQL by joining strings"), cbCat)), msg, sqlBox, grid);
    clear(); say("Fill the form and press Save, or click a row and change it. Try a CGPA of 5, a missing name, or a name with a quote like O'Brien.", false);
  });
})();
