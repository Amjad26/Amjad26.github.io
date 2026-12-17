/* oop2.js: OOP in C++ lab tools, part 2 (inheritance hierarchies, operator overloading, virtual calls,
   exception flow). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("oop", [
    ".lt-oo-code{font-family:var(--mono);font-size:.8rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem 0;margin:.4rem 0 .6rem;overflow-x:auto;white-space:pre;line-height:1.45}",
    ".lt-oo-code div{padding:0 .7rem;border-left:3px solid transparent}.lt-oo-code div.hl{background:color-mix(in srgb,var(--accent) 20%,transparent);border-left-color:var(--accent)}",
    ".lt-oo-stack{display:flex;flex-direction:column-reverse;gap:.35rem;min-width:0}",
    ".lt-oo-frame{border:1.5px solid var(--line);border-radius:8px;background:var(--code-bg,var(--ink));padding:.3rem .5rem;font-family:var(--mono);font-size:.8rem;animation:ltIn .3s ease}",
    ".lt-oo-frame.top{border-color:var(--accent)}.lt-oo-frame b{color:var(--accent)}",
    ".lt-oo-frame table{border-collapse:collapse;width:100%;margin-top:.2rem}.lt-oo-frame td{padding:.1rem .35rem;border-top:1px dashed var(--line)}",
    ".lt-oo-frame td.ch{background:color-mix(in srgb,var(--teal) 25%,transparent)}.lt-oo-frame small{color:var(--paper-dim)}",
    ".lt-oo-box{border:1.5px solid var(--line);border-radius:8px;padding:.35rem .55rem;background:var(--code-bg,var(--ink));font-family:var(--mono);font-size:.8rem;display:inline-block;vertical-align:top;margin:.2rem;min-width:6rem}",
    ".lt-oo-box.on{border-color:var(--accent)}.lt-oo-box.ok{border-color:var(--teal)}.lt-oo-box.bad{border-color:var(--rose)}.lt-oo-box.dim{opacity:.45}",
    ".lt-oo-box h5{margin:0 0 .2rem;font-size:.8rem;color:var(--accent)}",
    ".lt-oo-grid td button{font:inherit;font-size:.78rem;min-width:3.2rem;border:1px solid var(--line);border-radius:6px;background:none;color:var(--paper);cursor:pointer;padding:.15rem .3rem}",
    ".lt-oo-grid td button.ok{border-color:var(--teal);color:var(--teal)}.lt-oo-grid td button.bad{border-color:var(--rose);color:var(--rose)}",
    ".lt-oo-log{font-family:var(--mono);font-size:.8rem;margin:.3rem 0;padding-left:1.4rem}.lt-oo-log li.now{color:var(--accent);font-weight:700}.lt-oo-log li.dim{opacity:.5}",
    ".lt-oo-bytes{display:flex;flex-wrap:wrap;gap:2px;margin:.4rem 0}.lt-oo-bytes span{font-family:var(--mono);font-size:.68rem;width:1.55rem;text-align:center;padding:.15rem 0;border:1px solid var(--line);border-radius:3px}",
    ".lt-oo-bytes span.k0{background:color-mix(in srgb,var(--accent) 22%,transparent)}.lt-oo-bytes span.k1{background:color-mix(in srgb,var(--teal) 22%,transparent)}.lt-oo-bytes span.k2{background:color-mix(in srgb,var(--violet) 24%,transparent)}.lt-oo-bytes span.k3{background:color-mix(in srgb,var(--rose) 20%,transparent)}",
    ".lt-oo-bytes span.pad{opacity:.5;border-style:dashed}.lt-oo-bytes span.cur{outline:2px solid var(--accent)}",
    ".lt-oo-arrow{font-family:var(--mono);color:var(--paper-dim);margin:0 .3rem}",
    ".lt-oo-svg text.s{font-size:10.5px}.lt-oo-svg .ttl{font-weight:700}.lt-oo-svg .fillm{fill:var(--paper)}.lt-oo-svg .hollow{fill:var(--code-bg,var(--ink))}"
  ].join("\n"));

  /* ---------- shared helpers ---------- */
  function codeBox(lines, hl) {
    return h("div.lt-oo-code", lines.map(function (l, i) { return h("div" + (i === hl ? ".hl" : ""), l || " "); }));
  }
  function an(w) { return (/^[aeiouAEIOU]/.test(w) ? "an " : "a ") + w; }
  function ap(p) { for (var i = 1; i < arguments.length; i++) { var c = arguments[i]; if (c != null && c !== false) p.append(c); } return p; }
  function setErr(e, msg) { e.textContent = msg || ""; }
  function opts(list) { return list.map(function (p, i) { return [String(i), p.name]; }); }
  function litType(s) {
    s = String(s).trim();
    if (/^'(\\.|[^'\\])'$/.test(s)) return "char";
    if (/^"([^"\\]|\\.)*"$/.test(s)) return "const char*";
    if (s === "true" || s === "false") return "bool";
    if (/^-?\d+[lL]$/.test(s)) return "long";
    if (/^-?\d+$/.test(s)) return "int";
    if (/^-?(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?[fF]$/.test(s)) return "float";
    if (/^-?(\d+\.\d*|\.\d+|\d+[eE][-+]?\d+)([eE][-+]?\d+)?$/.test(s)) return "double";
    return null;
  }
  function litVal(s, t) {
    s = String(s).trim();
    if (t === "char") return s.length === 3 ? s.charCodeAt(1) : ({ n: 10, t: 9, "0": 0 }[s[2]] || s.charCodeAt(2));
    if (t === "const char*") return s.slice(1, -1);
    if (t === "bool") return s === "true";
    return parseFloat(s);
  }
  // split "a, b, 'c'" at top-level commas (respecting quotes)
  function splitArgs(s) {
    var out = [], cur = "", q = null, d = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { cur += c; if (c === "\\") { cur += s[++i] || ""; } else if (c === q) q = null; }
      else if (c === "'" || c === '"') { q = c; cur += c; }
      else if ("([{".indexOf(c) >= 0) { d++; cur += c; }
      else if (")]}".indexOf(c) >= 0) { d--; cur += c; }
      else if (c === "," && !d) { out.push(cur.trim()); cur = ""; }
      else cur += c;
    }
    if (cur.trim() || out.length) out.push(cur.trim());
    return out;
  }

  function vbasesOf(cls, C) { var out = []; (function walk(X) { cls[X].bases.forEach(function (b) { walk(b.n); if (b.virt && out.indexOf(b.n) < 0) out.push(b.n); }); })(C); return out; }
  function buildList(cls, C, role) {
    var L = [];
    function sub(X, r) {
      cls[X].bases.forEach(function (b) { if (!b.virt) sub(b.n, "base part of " + X); });
      cls[X].mems.forEach(function (m) { for (var i = 0; i < (m.cnt || 1); i++) full(m.t, "member " + m.n + (m.cnt ? "[" + i + "]" : "") + " of " + X); });
      L.push({ c: X, r: r });
    }
    function full(X, r) { vbasesOf(cls, X).forEach(function (v) { sub(v, "virtual base of " + X + ", built once by " + X); }); sub(X, r); }
    full(C, role); return L;
  }

  /* =====================================================================
     hierarchy: draw an inheritance graph, construction order, sub-objects, name lookup
     ===================================================================== */
  function parseHier(text) {
    var cls = {}, order = [];
    var lines = text.split("\n").map(function (l) { return l.replace(/\/\/.*$/, "").trim(); }).filter(Boolean);
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^([A-Za-z_]\w*)\s*(?::\s*([^{]*))?(?:\{([^}]*)\})?$/);
      if (!m) return { err: "Line " + (i + 1) + " should look like: Car : public Vehicle { display }" };
      if (cls[m[1]]) return { err: "Class " + m[1] + " is listed twice." };
      var c = { n: m[1], bases: [], mems: [], decl: (m[3] || "").split(",").map(function (x) { return x.trim().replace(/\(\)$/, ""); }).filter(Boolean) };
      var bs = (m[2] || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      for (var k = 0; k < bs.length; k++) {
        var w = bs[k].split(/\s+/), bn = w[w.length - 1];
        if (!/^[A-Za-z_]\w*$/.test(bn) || w.some(function (x, j) { return j < w.length - 1 && ["virtual", "public", "protected", "private"].indexOf(x) < 0; })) return { err: "Could not read base " + bs[k] + " on line " + (i + 1) + "." };
        if (!cls[bn]) return { err: "Line " + (i + 1) + ": list base class " + bn + " before " + m[1] + "." };
        if (c.bases.some(function (b) { return b.n === bn; })) return { err: m[1] + " names " + bn + " twice as a direct base. That is not allowed." };
        c.bases.push({ n: bn, virt: w.indexOf("virtual") >= 0 });
      }
      cls[c.n] = c; order.push(c.n);
    }
    if (!order.length) return { err: "List at least one class." };
    return { cls: cls, order: order };
  }
  function subobjects(cls, X) {
    var nodes = {};
    (function mk(C, id) { if (nodes[id]) return; nodes[id] = { c: C, kids: [] }; cls[C].bases.forEach(function (b) { var cid = b.virt ? "V:" + b.n : id + ">" + b.n; mk(b.n, cid); nodes[id].kids.push(cid); }); })(X, X);
    var below = {};
    function sub(id) { if (below[id]) return below[id]; var s = {}; s[id] = 1; nodes[id].kids.forEach(function (k) { Object.keys(sub(k)).forEach(function (x) { s[x] = 1; }); }); return (below[id] = s); }
    Object.keys(nodes).forEach(sub);
    return { nodes: nodes, below: below };
  }
  function lookupName(cls, S, X, name) {
    function look(id) {
      if (cls[S.nodes[id].c].decl.indexOf(name) >= 0) return [id];
      var r = []; S.nodes[id].kids.forEach(function (k) { look(k).forEach(function (x) { if (r.indexOf(x) < 0) r.push(x); }); }); return r;
    }
    var r = look(X);
    return r.filter(function (a) { return !r.some(function (b) { return b !== a && S.below[b][a]; }); });
  }
  function hierSvg(P, X) {
    var cls = P.cls, lv = {}, rows = [];
    function level(n) { if (lv[n] != null) return lv[n]; lv[n] = cls[n].bases.length ? 1 + Math.max.apply(null, cls[n].bases.map(function (b) { return level(b.n); })) : 0; return lv[n]; }
    P.order.forEach(function (n) { var l = level(n); (rows[l] = rows[l] || []).push(n); });
    var anc = {}; (function up(n) { anc[n] = 1; cls[n].bases.forEach(function (b) { up(b.n); }); })(X);
    var bw = function (n) { return Math.max(70, n.length * 7.4 + 18); }, gap = 22, W = 0, pos = {};
    rows.forEach(function (r) { W = Math.max(W, r.reduce(function (s, n) { return s + bw(n) + gap; }, -gap)); });
    W += 20;
    rows.forEach(function (r, l) { var tot = r.reduce(function (s, n) { return s + bw(n) + gap; }, -gap), x = (W - tot) / 2; r.forEach(function (n) { pos[n] = { x: x, y: 12 + l * 74, w: bw(n) }; x += bw(n) + gap; }); });
    var kids = [];
    P.order.forEach(function (n) { cls[n].bases.forEach(function (b) {
      var a = pos[n], c = pos[b.n], x1 = a.x + a.w / 2, y1 = a.y, x2 = c.x + c.w / 2, y2 = c.y + 30;
      var ang = Math.atan2(y2 - y1, x2 - x1), hx = x2 - 11 * Math.cos(ang), hy = y2 - 11 * Math.sin(ang);
      kids.push(LT.svg("line", { x1: x1, y1: y1, x2: hx, y2: hy, class: "lt-edge" + (anc[n] && anc[b.n] ? " on" : ""), "stroke-dasharray": b.virt ? "5 4" : null }));
      kids.push(LT.svg("polygon", { points: [x2, y2, hx - 6 * Math.sin(ang), hy + 6 * Math.cos(ang), hx + 6 * Math.sin(ang), hy - 6 * Math.cos(ang)].join(" "), class: "lt-edge hollow" }));
      if (b.virt) kids.push(LT.svg("text", { x: (x1 + x2) / 2 + 4, y: (y1 + y2) / 2, class: "dim s" }, "virtual"));
    }); });
    P.order.forEach(function (n) { var p = pos[n]; kids.push(LT.svg("rect", { x: p.x, y: p.y, width: p.w, height: 30, rx: 5, class: "lt-node" + (n === X ? " on" : anc[n] ? " ok" : "") }), LT.svg("text", { x: p.x + p.w / 2, y: p.y + 19, "text-anchor": "middle" }, n)); });
    return LT.svg("svg", { viewBox: "0 0 " + W + " " + (rows.length * 74), class: "lt-svgbox lt-oo-svg", role: "img", "aria-label": "Inheritance diagram" }, kids);
  }
  function hierKinds(P) {
    var k = [], cls = P.cls, kidsOf = {};
    P.order.forEach(function (n) { cls[n].bases.forEach(function (b) { kidsOf[b.n] = (kidsOf[b.n] || 0) + 1; }); });
    var depth = 0; P.order.forEach(function (n) { (function d(x, l) { depth = Math.max(depth, l); cls[x].bases.forEach(function (b) { d(b.n, l + 1); }); })(n, 0); });
    if (P.order.some(function (n) { return cls[n].bases.length > 1; })) k.push("multiple");
    if (Object.keys(kidsOf).some(function (n) { return kidsOf[n] > 1; })) k.push("hierarchical");
    if (depth >= 2) k.push("multilevel");
    if (!k.length && depth === 1) k.push("single");
    return k.length > 1 ? k.join(" + ") + " = hybrid" : k[0] || "none (no base classes)";
  }
  LT.register("hierarchy", function (el, cfg) {
    var pres = cfg.presets || [], X = null, P = null;
    var ta = h("textarea.lt-mono", { rows: 5, spellcheck: "false", "aria-label": "Classes" }), err = LT.err(), xSel = h("span"), pic = h("div"), res = h("div");
    ta.addEventListener("input", function () { X = null; go(); });
    var tog = h("div.lt-acts");
    function load(i) { ta.value = pres[i].text; X = pres[i].obj || null; go(); }
    function go() {
      setErr(err); pic.innerHTML = ""; res.innerHTML = ""; xSel.innerHTML = "";
      P = parseHier(ta.value); if (P.err) return setErr(err, P.err);
      if (!X || !P.cls[X]) X = P.order[P.order.length - 1];
      var sel = LT.select(P.order, X, function () { X = sel.value; go(); }, "Object of class"); xSel.appendChild(LT.field("Object of class", sel));
      var cls = P.cls; pic.appendChild(hierSvg(P, X));
      var L = buildList(cls, X, "the object");
      var S = subobjects(cls, X), count = {};
      Object.keys(S.nodes).forEach(function (id) { if (id !== X) count[S.nodes[id].c] = (count[S.nodes[id].c] || 0) + 1; });
      res.appendChild(LT.stats([["Kind of inheritance", hierKinds(P)], ["Constructor calls for one " + X, L.length]]));
      res.appendChild(h("div.lt-split",
        h("div", h("p.lt-note", "Constructors, first to last"), h("ol.lt-oo-log", L.map(function (x) { return h("li", x.c + "()" + (x.c === X ? "" : "  (" + x.r.replace(/, built once by \w+/, "") + ")")); }))),
        h("div", h("p.lt-note", "Destructors, first to last"), h("ol.lt-oo-log", L.slice().reverse().map(function (x) { return h("li", "~" + x.c + "()"); })))));
      var bases = Object.keys(count);
      if (bases.length) res.appendChild(LT.table(["Base class", "Copies inside one " + X], bases.map(function (b) { return [b, count[b] > 1 ? '<span class="lt-badc">' + count[b] + " (duplicate)</span>" : "1"]; })));
      var pathName = function (r) {
        var c = Object.keys(S.nodes).filter(function (n) { return n !== r[0] && S.below[n][r[0]] && !S.below[n][r[1]]; }).sort(function (a, b) { return Object.keys(S.below[b]).length - Object.keys(S.below[a]).length; });
        return S.nodes[c[0] || r[0]].c;
      };
      var names = []; P.order.forEach(function (n) { cls[n].decl.forEach(function (d) { if (names.indexOf(d) < 0) names.push(d); }); });
      if (names.length) res.appendChild(LT.table(["Using x." + "name", "Result for an object x of " + X], names.map(function (nm) {
        var r = lookupName(cls, S, X, nm);
        if (!r.length) return [nm, '<span class="lt-badc">not found: no class in ' + X + "'s family declares it</span>"];
        if (r.length === 1) return [nm, '<span class="lt-good">OK</span>, uses ' + S.nodes[r[0]].c + "::" + nm];
        var cs = r.map(function (id) { return S.nodes[id].c; });
        if (cs.every(function (c) { return c === cs[0]; })) return [nm, '<span class="lt-badc">ambiguous</span>: there are ' + r.length + " " + cs[0] + " parts. Use virtual inheritance, or name the path like x." + pathName(r) + "::" + nm];
        return [nm, '<span class="lt-badc">ambiguous</span>: found in ' + cs.join(" and ") + ". Write x." + cs[0] + "::" + nm + ", or declare " + nm + " in " + X + "."];
      }), { caption: "Name lookup" }));
      if (bases.some(function (b) { return count[b] > 1; })) res.appendChild(LT.note("Duplicate base parts waste memory and make the base's members ambiguous. Add the word virtual to the base lists of the middle classes to share one copy."));
      else if (vbasesOf(cls, X).length) res.appendChild(LT.note("Virtual bases are built first, once, by the most derived class (" + X + "), before any other base."));
    }
    ap(el, pres.length > 1 ? LT.row(LT.field("Example", LT.select(opts(pres), 0, function () { load(+this.value); }, "Example"))) : null,
      LT.field("Classes, one per line: Name : bases { members }", ta, "Write virtual before a base to share it, for example LandVehicle : virtual Vehicle"), xSel, err, pic, res);
    load(0);
  });

  /* =====================================================================
     opover: operator overloading playground (Fraction, Complex, Money ...)
     ===================================================================== */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function frac(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  var num = "(-?\\d+(?:\\.\\d+)?)";
  var OPC = {
    Fraction: { f: "int num, den;", hint: "3/4", parse: function (s) { var m = s.match(/^\s*(-?\d{1,6})\s*(?:\/\s*(-?\d{1,6}))?\s*$/); if (!m) return "Type a fraction like 3/4 or a whole number like 2."; var d = m[2] == null ? 1 : +m[2]; if (!d) return "The denominator cannot be 0."; return frac(+m[1], d); },
      show: function (o) { return o.d === 1 ? String(o.n) : o.n + "/" + o.d; },
      ops: {
        "+": ["bin", "Fraction", ["return Fraction({L}num * {R}den + {R}num * {L}den, {L}den * {R}den);"], function (a, b) { return { v: frac(a.n * b.d + b.n * a.d, a.d * b.d), s: a.n + "×" + b.d + " + " + b.n + "×" + a.d + " over " + a.d + "×" + b.d + " = " + (a.n * b.d + b.n * a.d) + "/" + (a.d * b.d) }; }],
        "-": ["bin", "Fraction", ["return Fraction({L}num * {R}den - {R}num * {L}den, {L}den * {R}den);"], function (a, b) { return { v: frac(a.n * b.d - b.n * a.d, a.d * b.d), s: a.n + "×" + b.d + " - " + b.n + "×" + a.d + " over " + a.d * b.d + " = " + (a.n * b.d - b.n * a.d) + "/" + (a.d * b.d) }; }],
        "*": ["bin", "Fraction", ["return Fraction({L}num * {R}num, {L}den * {R}den);"], function (a, b) { return { v: frac(a.n * b.n, a.d * b.d), s: (a.n * b.n) + "/" + (a.d * b.d) }; }],
        "/": ["bin", "Fraction", ["if ({R}num == 0) throw invalid_argument(\"divide by zero\");", "return Fraction({L}num * {R}den, {L}den * {R}num);"], function (a, b) { if (!b.n) return { err: "The right fraction is 0, so the function throws invalid_argument." }; return { v: frac(a.n * b.d, a.d * b.n), s: "multiply by the flipped fraction: " + (a.n * b.d) + "/" + (a.d * b.n) }; }],
        "==": ["bin", "bool", ["return {L}num * {R}den == {R}num * {L}den;"], function (a, b) { return { v: a.n * b.d === b.n * a.d, s: "cross multiply: " + a.n * b.d + " and " + b.n * a.d }; }],
        "<": ["bin", "bool", ["return {L}num * {R}den < {R}num * {L}den;   // denominators kept positive"], function (a, b) { return { v: a.n * b.d < b.n * a.d, s: "cross multiply: " + a.n * b.d + " and " + b.n * a.d }; }],
        "-a": ["un", "Fraction", ["return Fraction(-{L}num, {L}den);"], function (a) { return { v: { n: -a.n, d: a.d } }; }],
        "++a": ["pre", "Fraction", ["{L}num += {L}den;      // add 1", "return {SELF};"], function (a) { return { v: { n: a.n + a.d, d: a.d }, after: { n: a.n + a.d, d: a.d } }; }],
        "a++": ["post", "Fraction", ["Fraction old = {SELF};", "{L}num += {L}den;", "return old;"], function (a) { return { v: a, after: { n: a.n + a.d, d: a.d } }; }]
      } },
    Complex: { f: "double re, im;", hint: "3, 4", parse: function (s) { var m = s.match(new RegExp("^\\s*" + num + "\\s*[, ]\\s*" + num + "\\s*$")); return m ? { re: +m[1], im: +m[2] } : "Type the real and imaginary parts, like 3, 4 for 3 + 4i."; },
      show: function (o) { var i = LT.fmt(Math.abs(o.im), 4); return LT.fmt(o.re, 4) + (o.im < 0 ? " - " : " + ") + i + "i"; },
      ops: {
        "+": ["bin", "Complex", ["return Complex({L}re + {R}re, {L}im + {R}im);"], function (a, b) { return { v: { re: a.re + b.re, im: a.im + b.im } }; }],
        "-": ["bin", "Complex", ["return Complex({L}re - {R}re, {L}im - {R}im);"], function (a, b) { return { v: { re: a.re - b.re, im: a.im - b.im } }; }],
        "*": ["bin", "Complex", ["return Complex({L}re * {R}re - {L}im * {R}im,", "               {L}re * {R}im + {L}im * {R}re);"], function (a, b) { return { v: { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }, s: "(ac - bd) + (ad + bc)i" }; }],
        "==": ["bin", "bool", ["return {L}re == {R}re && {L}im == {R}im;"], function (a, b) { return { v: a.re === b.re && a.im === b.im }; }],
        "-a": ["un", "Complex", ["return Complex(-{L}re, -{L}im);"], function (a) { return { v: { re: -a.re, im: -a.im } }; }]
      } },
    Money: { f: "int dollars, cents;", hint: "5 75", parse: function (s) { var m = s.match(/^\s*(\d{1,6})\s*[ .,]\s*(\d{1,2})\s*$/); return m ? { c: +m[1] * 100 + +m[2] } : "Type dollars and cents, like 5 75 for $5.75."; },
      show: function (o) { var a = Math.abs(o.c); return (o.c < 0 ? "-$" : "$") + Math.floor(a / 100) + "." + ("0" + a % 100).slice(-2); },
      ops: {
        "+": ["bin", "Money", ["int total = ({L}dollars + {R}dollars) * 100 + {L}cents + {R}cents;", "return Money(total / 100, total % 100);   // carry 100 cents into a dollar"], function (a, b) { return { v: { c: a.c + b.c }, s: "total cents " + (a.c + b.c) }; }],
        "-": ["bin", "Money", ["int total = ({L}dollars - {R}dollars) * 100 + {L}cents - {R}cents;", "return Money(total / 100, total % 100);"], function (a, b) { return { v: { c: a.c - b.c }, s: "total cents " + (a.c - b.c) }; }],
        "==": ["bin", "bool", ["return {L}dollars == {R}dollars && {L}cents == {R}cents;"], function (a, b) { return { v: a.c === b.c }; }]
      } },
    Distance: { f: "int km, m;", hint: "2 750", parse: function (s) { var m = s.match(/^\s*(\d{1,6})\s+(\d{1,6})\s*$/); return m ? { m: +m[1] * 1000 + +m[2] } : "Type kilometres and metres, like 2 750."; },
      show: function (o) { return Math.floor(o.m / 1000) + " km " + o.m % 1000 + " m"; },
      ops: {
        "+": ["bin", "Distance", ["int total = ({L}km + {R}km) * 1000 + {L}m + {R}m;", "return Distance(total / 1000, total % 1000);   // 1000 m makes 1 km"], function (a, b) { return { v: { m: a.m + b.m }, s: "total metres " + (a.m + b.m) }; }],
        "==": ["bin", "bool", ["return {L}km * 1000 + {L}m == {R}km * 1000 + {R}m;"], function (a, b) { return { v: a.m === b.m, s: "compares " + a.m + " m with " + b.m + " m" }; }]
      } },
    Point: { f: "int x, y;", hint: "3 4", parse: function (s) { var m = s.match(/^\s*(-?\d{1,6})\s*[, ]\s*(-?\d{1,6})\s*$/); return m ? { x: +m[1], y: +m[2] } : "Type two whole numbers, like 3 4."; },
      show: function (o) { return "(" + o.x + ", " + o.y + ")"; },
      ops: {
        "==": ["bin", "bool", ["return {L}x == {R}x && {L}y == {R}y;"], function (a, b) { return { v: a.x === b.x && a.y === b.y }; }],
        "+": ["bin", "Point", ["return Point({L}x + {R}x, {L}y + {R}y);"], function (a, b) { return { v: { x: a.x + b.x, y: a.y + b.y } }; }]
      } },
    Counter: { f: "int count;", hint: "5", parse: function (s) { return /^\s*-?\d{1,6}\s*$/.test(s) ? { k: +s } : "Type a whole number."; },
      show: function (o) { return "count = " + o.k; },
      ops: {
        "++a": ["pre", "Counter", ["++{L}count;", "return {SELF};          // the object itself, already increased"], function (a) { return { v: { k: a.k + 1 }, after: { k: a.k + 1 } }; }],
        "a++": ["post", "Counter", ["Counter old = {SELF};   // save a copy", "++{L}count;", "return old;            // the copy from before"], function (a) { return { v: a, after: { k: a.k + 1 } }; }]
      } },
    Temperature: { f: "float degree;", hint: "23.5", parse: function (s) { return new RegExp("^\\s*" + num + "\\s*$").test(s) ? { t: +s } : "Type a number like 23.5."; },
      show: function (o) { return LT.fmt(o.t, 4) + " degrees"; },
      ops: { "-a": ["un", "Temperature", ["return Temperature(-{L}degree);"], function (a) { return { v: { t: -a.t } }; }] } }
  };
  LT.register("opover", function (el, cfg) {
    var names = (cfg.classes || Object.keys(OPC)).filter(function (c) { return OPC[c]; }), C = names[0];
    var cSel = LT.select(names, C, function () { C = cSel.value; fillOps(); }, "Class"), oSel = h("select", { "aria-label": "Operator" });
    var form = LT.select([["member", "member function"], ["friend", "friend function"]], "member", go, "Written as");
    var aIn = LT.input("", { size: 9, on: go }), bIn = LT.input("", { size: 9, on: go }), bWrap = LT.field("b", bIn), err = LT.err(), res = h("div"), codeEl = h("div");
    oSel.addEventListener("change", go);
    function fillOps() {
      var D = OPC[C]; oSel.innerHTML = "";
      Object.keys(D.ops).forEach(function (k) { oSel.appendChild(h("option", { value: k }, D.ops[k][0] === "bin" ? "a " + k + " b" : k)); });
      var pr = (cfg.values || {})[C] || [D.hint, D.hint === "5" ? "2" : D.hint.replace(/\d/, function (d) { return String((+d + 2) % 10); })];
      aIn.value = pr[0]; bIn.value = pr[1]; go();
    }
    function go() {
      setErr(err); res.innerHTML = ""; codeEl.innerHTML = "";
      var D = OPC[C], k = oSel.value, op = D.ops[k]; if (!op) return;
      var bin = op[0] === "bin"; bWrap.hidden = !bin;
      var leftInt = false, a = D.parse(aIn.value);
      if (C === "Fraction" && bin && /^\s*-?\d+\s*$/.test(aIn.value)) leftInt = true;
      if (typeof a === "string") return setErr(err, "a: " + a);
      var b = bin ? D.parse(bIn.value) : null; if (typeof b === "string") return setErr(err, "b: " + b);
      var mem = form.value === "member", sym = k.replace("a", "").replace(/^-$/, "-");
      var L = mem ? "" : "a.", R = mem ? "o." : "b.", SELF = mem ? "*this" : "a";
      var sig = op[0] === "bin" ? (mem ? op[1] + " operator" + k + "(const " + C + " &o) const" : "friend " + op[1] + " operator" + k + "(const " + C + " &a, const " + C + " &b)")
        : op[0] === "un" ? (mem ? C + " operator-() const" : "friend " + C + " operator-(const " + C + " &a)")
        : op[0] === "pre" ? (mem ? C + " &operator++()" : "friend " + C + " &operator++(" + C + " &a)")
        : (mem ? C + " operator++(int)" : "friend " + C + " operator++(" + C + " &a, int)");
      var lines = ["class " + C + " {", "    " + D.f, "public:", "    " + sig + " {"].concat(op[2].map(function (l) { return "        " + l.replace(/\{L\}/g, L).replace(/\{R\}/g, R).replace(/\{SELF\}/g, SELF); }), ["    }", "};"]);
      codeEl.appendChild(codeBox(lines, 3));
      var expr = op[0] === "bin" ? "a " + k + " b" : k, call = op[0] === "bin" ? (mem ? "a.operator" + k + "(b)" : "operator" + k + "(a, b)") : op[0] === "un" ? (mem ? "a.operator-()" : "operator-(a)") : op[0] === "pre" ? (mem ? "a.operator++()" : "operator++(a)") : (mem ? "a.operator++(0)" : "operator++(a, 0)");
      if (leftInt && mem) {
        res.appendChild(h("p", { html: '<b class="lt-badc">Compile error.</b> With a member function, <code>' + esc(aIn.value.trim()) + " " + esc(k) + " b</code> would need <code>" + esc(aIn.value.trim()) + ".operator" + esc(k) + "(b)</code>, but an int has no member functions. Switch to friend function: then the int is converted to a Fraction by the constructor and it works." }));
        return;
      }
      var r = op[3](a, b);
      res.appendChild(LT.stats([["You write", expr], ["The compiler calls", call]]));
      if (r.err) { res.appendChild(h("p.lt-badc", r.err)); return; }
      var val = typeof r.v === "boolean" ? String(r.v) + " (bool)" : D.show(r.v);
      res.appendChild(h("p", { html: "a = <b>" + esc(D.show(a)) + "</b>" + (leftInt ? " (the int was converted to a Fraction)" : "") + (bin ? ", b = <b>" + esc(D.show(b)) + "</b>" : "") + ". Result: <b class=\"lt-good\">" + esc(val) + "</b>" + (r.s ? ' <span class="lt-note">(' + esc(r.s) + (C === "Fraction" && typeof r.v !== "boolean" ? ", then divide top and bottom by their gcd" : "") + ")</span>" : "") }));
      if (r.after) res.appendChild(h("p", { html: "After the expression, a holds <b>" + esc(D.show(r.after)) + "</b>. " + (op[0] === "pre" ? "Prefix returns the increased object itself (by reference)." : "Postfix returns the old copy by value, so the expression's value is the value from before.") }));
      if (op[0] === "un") res.appendChild(LT.note("a itself is not changed: unary minus returns a new object, just like -x does not change an int x."));
    }
    ap(el, LT.row(LT.field("Class", cSel), LT.field("Operator", oSel), LT.field("Written as", form)), LT.row(LT.field("a", aIn), bWrap), err, res, codeEl);
    fillOps();
  });

  /* =====================================================================
     opexpr: which operator functions does an expression call, and in what order?
     ===================================================================== */
  var BIN = { "*": 13, "/": 13, "%": 13, "+": 12, "-": 12, "<<": 11, ">>": 11, "<": 9, "<=": 9, ">": 9, ">=": 9, "==": 8, "!=": 8, "&&": 4, "||": 3, "=": 1, "+=": 1, "-=": 1, "*=": 1, "/=": 1 };
  function lexExpr(s) {
    var t = [], re = /\s*(\d+(?:\.\d+)?|[A-Za-z_]\w*|"[^"]*"|\+\+|--|<<=|>>=|<<|>>|<=|>=|==|!=|&&|\|\||\+=|-=|\*=|\/=|::|->|[-+*\/%<>=!\[\](),.?:~&|^])/y, m;
    s = s.trim(); re.lastIndex = 0;
    while (re.lastIndex < s.length) { var at = re.lastIndex; m = re.exec(s); if (!m) throw new Error("I do not understand the text at: " + s.slice(at, at + 8)); t.push(m[1]); if (re.lastIndex === at) break; }
    return t;
  }
  function parseExpr(tokens) {
    var i = 0;
    function peek() { return tokens[i]; }
    function bad(tk) {
      if (tk === "." || tk === "::" || tk === "?" || tk === ":" || tk === "sizeof") throw new Error("The operator " + tk + " cannot be overloaded, so this tool cannot turn it into a function call.");
      throw new Error(tk == null ? "The expression ends too early." : "Unexpected " + tk + ".");
    }
    function prim() {
      var tk = tokens[i++];
      if (tk == null) bad(tk);
      if (tk === "(") { var e = expr(0); if (tokens[i++] !== ")") throw new Error("A ( has no matching )."); return e; }
      if (["++", "--", "-", "+", "!", "~"].indexOf(tk) >= 0) return { k: "pre", op: tk, a: unary() };
      if (/^(\d|")/.test(tk)) return { k: "lit", v: tk };
      if (/^[A-Za-z_]/.test(tk) && tk !== "sizeof") return { k: "id", v: tk };
      bad(tk);
    }
    function unary() { var e = prim(); return post(e); }
    function post(e) {
      for (;;) {
        var tk = peek();
        if (tk === "++" || tk === "--") { i++; e = { k: "post", op: tk, a: e }; }
        else if (tk === "[") { i++; var ix = expr(0); if (tokens[i++] !== "]") throw new Error("A [ has no matching ]."); e = { k: "bin", op: "[]", a: e, b: ix }; }
        else if (tk === "." || tk === "->" || tk === "::") bad(tk);
        else return e;
      }
    }
    function expr(min) {
      var l = unary();
      for (;;) {
        var tk = peek(); if (tk === "?") bad(tk);
        var p = BIN[tk]; if (p == null || p < min) break;
        i++; var r = expr(p === 1 ? p : p + 1); l = { k: "bin", op: tk, a: l, b: r };
      }
      return l;
    }
    var e = expr(0); if (i < tokens.length) bad(tokens[i]); return e;
  }
  LT.register("opexpr", function (el, cfg) {
    var inp = LT.input(cfg.expr || "c = a + b * c", { size: 28, on: go }), style = LT.select([["member", "member functions where possible"], ["friend", "non-member (friend) functions"]], "member", go, "Style");
    var T = cfg.cls || "Money", err = LT.err(), out = h("div"), chips = h("div.lt-acts");
    (cfg.examples || ["c = a + b * c", "result = b + c - e", "++a == b", "cout << a << b", "2 + a", "x = a++ + ++b", "a[2] = b[0]", "a ? b : c"]).forEach(function (x) { chips.appendChild(LT.btn(x, function () { inp.value = x; go(); }, "ghost")); });
    function typeOf(n) { return n.k === "lit" ? (/^"/.test(n.v) ? "const char*" : "int") : n.k === "id" ? (n.v === "cout" ? "ostream" : n.v === "cin" ? "istream" : T) : n.t; }
    function go() {
      setErr(err); out.innerHTML = "";
      var tree; try { tree = parseExpr(lexExpr(inp.value)); } catch (e) { if (/cannot be overloaded/.test(e.message)) { out.appendChild(h("p.lt-explain", "Not overloadable: " + e.message + " The others that cannot be overloaded are ::, ., .* and sizeof.")); return; } return setErr(err, e.message); }
      var steps = [], n = 0, fr = style.value === "friend";
      function txt(e) { return e.k === "lit" || e.k === "id" ? e.v : "(" + e.call + ")"; }
      function walk(e) {
        if (e.k === "lit" || e.k === "id") { e.call = e.v; return; }
        walk(e.a); if (e.b) walk(e.b);
        var ta = typeOf(e.a), tb = e.b ? typeOf(e.b) : null, cls = ta === T || tb === T;
        var res = /^(==|!=|<|<=|>|>=|&&|\|\||!)$/.test(e.op) ? "bool" : (e.op === "<<" || e.op === ">>") && /stream/.test(ta) ? ta : e.op === "[]" ? "int&" : cls ? T : "int";
        e.t = res;
        if (!cls) { e.call = e.k === "pre" ? e.op + txt(e.a) : e.k === "post" ? txt(e.a) + e.op : txt(e.a) + " " + e.op + " " + txt(e.b); steps.push([e.call, "built in", "no function call: both operands are plain " + ta + (tb && tb !== ta ? " and " + tb : "")]); return; }
        var A = e.a.call, B = e.b ? e.b.call : "", mustMem = e.op === "=" || e.op === "[]";
        var leftCls = ta === T, mem = mustMem || (leftCls && !fr), why;
        if (!leftCls && mustMem) { setErr(err, "operator" + e.op + " must be a member function, but its left operand " + A + " is not " + an(T) + "."); throw 0; }
        if (!leftCls) { mem = false; why = "left operand is " + ta + ", not " + T + ", so it must be a non-member (usually friend)"; }
        else why = mustMem ? "operator" + e.op + " must be a member" : mem ? "member: the left operand is the object" : "non-member: both operands are parameters";
        var nm = "operator" + (e.op === "[]" ? "[]" : e.op);
        if (e.k === "pre") e.call = mem ? A + "." + nm + "()" : nm + "(" + A + ")";
        else if (e.k === "post") e.call = mem ? A + "." + nm + "(0)" : nm + "(" + A + ", 0)";
        else e.call = mem ? (/^\w+$/.test(A) ? A : "(" + A + ")") + "." + nm + "(" + B + ")" : nm + "(" + A + ", " + B + ")";
        steps.push([e.call, ++n + "", why + "; gives " + res]);
      }
      try { walk(tree); } catch (x) { if (x === 0) return; throw x; }
      function show(e, d) { var pad = new Array(d + 1).join("    "); if (e.k === "lit" || e.k === "id") return [pad + e.v]; var r = [pad + (e.k === "post" ? "x" + e.op : e.k === "pre" ? e.op + "x" : e.op)]; r = r.concat(show(e.a, d + 1)); if (e.b) r = r.concat(show(e.b, d + 1)); return r; }
      ap(out, LT.stats([["Operator function calls", n]]), h("p", { html: "The whole expression becomes:<br><code>" + esc(tree.call) + "</code>" }),
        LT.table(["Order", "Call", "Why this form"], steps.map(function (s) { return [s[1], esc(s[0]), esc(s[2])]; })),
        h("p.lt-note", "Expression tree (the deepest operators are called first; precedence decides the shape):"), codeBox(show(tree, 0)));
    }
    ap(el, LT.row(LT.field("Expression (names are " + T + " objects, cout is an ostream)", inp), LT.field("Style", style)), chips, err, out);
    go();
  });

  /* =====================================================================
     vtable: virtual versus non-virtual calls, abstract classes, slicing
     ===================================================================== */
  LT.register("vtable", function (el, cfg) {
    var B = cfg.base || "Shape", Ds = cfg.derived || ["Triangle", "Rectangle"], F = cfg.fns || ["area", "draw"];
    var st = {}, ov = {}; F.forEach(function (f) { st[f] = (cfg.states || {})[f] || "virtual"; });
    Ds.forEach(function (d) { ov[d] = {}; ((cfg.over || {})[d] || F).forEach(function (f) { ov[d][f] = true; }); });
    var all = [B].concat(Ds), setup = h("div"), err = LT.err(), res = h("div"), tables = h("div"), codeEl = h("div");
    var pSel = LT.select(all, B, go, "Pointer type"), oSel = LT.select(all, Ds[0], go, "Object type"), fSel = LT.select(F, F[0], go, "Function");
    var how = LT.select([["ptr", "base pointer: p->f()"], ["ref", "reference: r.f()"], ["val", "copy by value: obj.f()"]], "ptr", go, "Call through");
    function abstractIn(c) { return F.filter(function (f) { return st[f] === "pure" && (c === B || !ov[c][f]); }); }
    function impl(c, f) { return c !== B && ov[c][f] ? c : B; }
    function drawSetup() {
      setup.innerHTML = "";
      var rows = F.map(function (f) {
        var s = LT.select([["normal", "normal"], ["virtual", "virtual"], ["pure", "pure virtual (= 0)"]], st[f], function () { st[f] = s.value; go(); }, f + " in " + B);
        var cells = Ds.map(function (d) { var c = h("input", { type: "checkbox", "aria-label": d + " overrides " + f }); c.checked = !!ov[d][f]; c.addEventListener("change", function () { ov[d][f] = c.checked; go(); }); return h("td", c, st[f] === "normal" && ov[d][f] ? h("small", " hides") : null); });
        return h("tr", h("td", h("code", f + "()")), h("td", s), cells);
      });
      setup.appendChild(h("div.lt-tw", h("table.lt-tbl", h("thead", h("tr", h("th", "Function"), h("th", "In " + B), Ds.map(function (d) { return h("th", d + " has its own"); }))), h("tbody", rows))));
    }
    function go() {
      drawSetup(); setErr(err); res.innerHTML = ""; tables.innerHTML = ""; codeEl.innerHTML = "";
      var P = pSel.value, O = oSel.value, f = fSel.value, w = how.value;
      var code = ["class " + B + " {", "public:"].concat(F.map(function (g) { return "    " + (st[g] === "normal" ? "" : "virtual ") + "void " + g + "()" + (st[g] === "pure" ? " = 0;" : " { ... }"); }), ["};"]);
      Ds.forEach(function (d) { var own = F.filter(function (g) { return ov[d][g]; }); code.push("class " + d + " : public " + B + " {" + (own.length ? " public: " + own.map(function (g) { return "void " + g + "()" + (st[g] !== "normal" ? " override" : ""); }).join("; ") + "; " : " ") + "};"); });
      var decl = w === "ptr" ? P + " *p = new " + O + ";" : w === "ref" ? O + " obj; " + P + " &r = obj;" : O + " obj; " + P + " copy = obj;";
      code.push("", decl, (w === "ptr" ? "p->" : w === "ref" ? "r." : "copy.") + f + "();");
      codeEl.appendChild(codeBox(code, code.length - 1));
      var ab = abstractIn(O);
      if (ab.length) return res.appendChild(h("p.lt-badc", { html: "error: cannot create an object of abstract type <code>" + O + "</code>, because " + ab.map(function (g) { return g + "()"; }).join(", ") + " is still pure virtual in it." }));
      if (P !== O && P !== B) return res.appendChild(h("p.lt-badc", { html: "error: a <code>" + P + "</code> " + (w === "ptr" ? "pointer" : w === "ref" ? "reference" : "variable") + " cannot refer to a <code>" + O + "</code>. They are siblings, not base and derived." }));
      if (w === "val" && abstractIn(P).length) return res.appendChild(h("p.lt-badc", { html: "error: cannot declare a variable of abstract type <code>" + P + "</code>. Use a pointer or a reference instead." }));
      var virt = st[f] !== "normal", runs, why;
      if (w === "val") { runs = impl(P, f); why = P !== O ? "The copy is a plain " + P + ": the " + O + " part was sliced off when copying, so " + P + "'s version runs whatever the function is." : "The object is used directly, so its own class decides."; }
      else if (virt) { runs = impl(O, f); why = f + "() is virtual, so the call looks in the object's vtable at run time. The object is " + (/^[AEIOU]/.test(O) ? "an " : "a ") + O + (runs === O ? ", which has its own version." : ", which did not override it, so it inherits " + B + "'s version."); }
      else { runs = impl(P, f); why = f + "() is not virtual, so the compiler decides from the " + (w === "ptr" ? "pointer" : "reference") + " type " + P + " at compile time (early binding)." + (O !== P && ov[O] && ov[O][f] ? " " + O + "'s own " + f + "() is ignored here." : ""); }
      res.appendChild(LT.stats([["Runs", runs + "::" + f + "()"], ["Binding", w !== "val" && virt ? "late (run time)" : "early (compile time)"]]));
      res.appendChild(h("p", why));
      all.forEach(function (c) {
        var vs = F.filter(function (g) { return st[g] !== "normal"; });
        var abs = abstractIn(c).length > 0;
        var box = h("div.lt-oo-box" + (c === O && w !== "val" && virt ? ".on" : abs ? ".dim" : ""), h("h5", "vtable for " + c + (abs ? " (abstract)" : "")),
          vs.length ? vs.map(function (g) { var pure = st[g] === "pure" && impl(c, g) === B; return h("div" + (c === O && g === f && virt && w !== "val" ? ".lt-good" : ""), g + " → " + (pure ? "pure, no body" : impl(c, g) + "::" + g)); }) : h("small", "no virtual functions, no vtable"));
        tables.appendChild(box);
      });
    }
    ap(el, setup, LT.row(LT.field("Pointer or reference type", pSel), LT.field("Object really is", oSel), LT.field("Call", fSel), LT.field("Call through", how)), err, res,
      h("div.lt-split", codeEl, h("div", h("p.lt-note", "Each object of a class with virtual functions carries a hidden pointer (vptr) to its class's table:"), tables)));
    go();
  });

  /* =====================================================================
     exflow: throw, stack unwinding and choosing the catch handler
     ===================================================================== */
  var EXP = { exception: null, logic_error: "exception", invalid_argument: "logic_error", out_of_range: "logic_error", length_error: "logic_error", runtime_error: "exception", overflow_error: "runtime_error", underflow_error: "runtime_error", bad_alloc: "exception" };
  function exParent(t, user) { return user[t] !== undefined ? user[t] : EXP[t]; }
  function isCls(t, user) { return t in EXP || t in user; }
  function exMatch(thrown, hd, user) {
    if (hd === "...") return [true, "catch (...) catches anything"];
    var H = (/&$/.test(hd) ? hd.replace(/^const\s+/, "").replace(/\s*&$/, "") : hd).replace(/^std::/, "");
    if (isCls(thrown, user) && isCls(H, user)) {
      for (var t = thrown, path = []; t; t = exParent(t, user)) { path.push(t); if (t === H) return [true, t === thrown ? "same type" : thrown + " derives from " + H + " (" + path.join(" → ") + ")"]; }
      return [false, thrown + " is not " + (/^[aeiouAEIOU]/.test(H) ? "an " : "a ") + H];
    }
    if (thrown === H) return [true, "same type"];
    return [false, isCls(thrown, user) || isCls(H, user) ? "different types" : "no conversions are made for exceptions (" + thrown + " is not " + H + ")"];
  }
  LT.register("exflow", function (el, cfg) {
    var user = cfg.user || {}, frames = JSON.parse(JSON.stringify(cfg.frames || [{ fn: "main()", locals: [], handlers: ["const exception&"] }]));
    var types = cfg.types || ["int", "double", "const char*", "string", "exception", "runtime_error", "overflow_error", "out_of_range", "invalid_argument"];
    var hTypes = ["..."].concat(types.map(function (t) { return isCls(t, user) ? "const " + t + "&" : t; })).concat(["const logic_error&", "const runtime_error&", "const exception&"].filter(function (x, i, a) { return types.map(function (t) { return "const " + t + "&"; }).indexOf(x) < 0; }));
    var tSel = LT.select(types, cfg.thrown || types[0], run, "Thrown type"), edit = h("div"), err = LT.err(), warn = h("div"), S = [];
    var codeEl = h("div"), stackEl = h("div.lt-oo-stack"), con = LT.out(), ex = h("div.lt-explain");
    var pl = LT.player({ frames: 1, ms: 900, render: render });
    var msgOf = function (t) { return (cfg.msgs || {})[t] || (isCls(t, user) ? t + " happened" : t === "int" ? "404" : t === "double" ? "3.5" : "\"Something failed\""); };
    function drawEdit() {
      edit.innerHTML = "";
      frames.forEach(function (f, fi) {
        if (!f.handlers) return;
        var box = h("div.lt-oo-box", h("h5", "catch blocks in " + f.fn));
        f.handlers.forEach(function (hd, k) {
          var s = LT.select(hTypes, hd, function () { f.handlers[k] = s.value; drawEdit(); run(); }, "Handler " + (k + 1));
          box.appendChild(h("div", s, LT.btn("↑", function () { if (k) { f.handlers.splice(k - 1, 0, f.handlers.splice(k, 1)[0]); drawEdit(); run(); } }, "ghost"), LT.btn("✕", function () { f.handlers.splice(k, 1); drawEdit(); run(); }, "ghost")));
        });
        var rt = h("input", { type: "checkbox" }); rt.checked = !!f.rethrow; rt.addEventListener("change", function () { f.rethrow = rt.checked; run(); });
        ap(box, LT.btn("Add handler", function () { if (f.handlers.length < 5) { f.handlers.push("..."); drawEdit(); run(); } }, "ghost"), fi ? h("label", { style: { "font-size": ".78rem", display: "block" } }, rt, " handler rethrows with throw;") : null);
        edit.appendChild(box);
      });
    }
    function code(f, fi) {
      var L = [(fi ? "void " : "int ") + f.fn + " {"]; f.locals.forEach(function (l) { L.push("    " + l + ";"); });
      var tv = tSel.value, inner = fi === frames.length - 1 ? "throw " + (isCls(tv, user) ? tv + "(" + msgOf(tv).replace(/^([^"].*)$/, '"$1"') + ")" : tv === "string" ? "string(" + msgOf(tv) + ")" : msgOf(tv)) + ";" : frames[fi + 1].fn.replace(/\(.*$/, "()") + ";";
      if (f.handlers) { L.push("    try {", "        " + inner, "    }"); f.handlers.forEach(function (hd) { L.push("    catch (" + hd + (hd === "..." ? "" : isCls(hd.replace(/^const |&$/g, ""), user) ? " e" : " x") + ") { ... " + (f.rethrow && fi ? "throw; " : "") + "}"); }); }
      else L.push("    " + inner);
      L.push("    cout << \"after\";", "}"); return L;
    }
    function run() {
      var t = tSel.value; S = []; warn.innerHTML = "";
      frames.forEach(function (f) {
        if (!f.handlers) return;
        f.handlers.forEach(function (hd, k) {
          if (hd === "..." && k < f.handlers.length - 1) warn.appendChild(h("p.lt-badc", "Compile error in " + f.fn + ": catch (...) must be the last handler."));
          for (var j = 0; j < k; j++) { var a = f.handlers[j]; if (a !== "..." && isCls(a.replace(/^const |&$/g, ""), user) && isCls(hd.replace(/^const |&$/g, ""), user) && exMatch(hd.replace(/^const |&$/g, ""), a, user)[0]) { warn.appendChild(h("p.lt-badc", "g++ warning in " + f.fn + ": " + hd + " will never be reached, because the earlier " + a + " catches it first. Put derived types before base types.")); break; } }
        });
      });
      var stack = [], out = [];
      function snap(fi, line, msg, cls) { S.push({ st: JSON.parse(JSON.stringify(stack)), fi: fi, line: line, msg: msg, out: out.join("\n"), cls: cls }); }
      frames.forEach(function (f, fi) {
        stack.push({ fn: f.fn, locals: f.locals.slice(), dead: [] });
        snap(fi, 0, fi ? f.fn + " is called and pushed on the stack." : "The program starts in main().");
        f.locals.forEach(function (l, k) { snap(fi, k + 1, l + " is constructed."); });
      });
      var cur = frames.length - 1, lineT = function (fi) { return frames[fi].locals.length + (frames[fi].handlers ? 2 : 1); };
      snap(cur, lineT(cur), "throw: an exception object of type " + t + " is created. Normal flow stops here.", "bad");
      var fi = cur, caught = false, skip = -1;
      while (fi >= 0) {
        var f = frames[fi];
        if (f.handlers && fi !== skip) {
          for (var k = 0; k < f.handlers.length; k++) {
            var m = exMatch(t, f.handlers[k], user), ln = lineT(fi) + 2 + k;
            snap(fi, ln, "Check catch (" + f.handlers[k] + "): " + (m[0] ? "match, " : "no, ") + m[1] + ".", m[0] ? "ok" : null);
            if (m[0]) break;
          }
          if (k < f.handlers.length) {
            var what = msgOf(t).replace(/"/g, "");
            out.push("caught in " + f.fn.replace(/\(.*$/, "()") + ": " + what);
            snap(fi, ln, "This handler runs. The exception is handled.", "ok");
            if (f.rethrow && fi) { snap(fi, ln, "throw; sends the same exception object on to the caller. The other catch blocks here are skipped.", "bad"); skip = fi; }
            else { caught = true; out.push(f.fn.replace(/\(.*$/, "()") + " continues after the try/catch"); snap(fi, lineT(fi) + 2 + f.handlers.length, "Execution continues after the last catch block of " + f.fn + ". Frames above it are already gone.", "ok"); break; }
          } else snap(fi, lineT(fi), "No handler in " + f.fn + " matches.");
        }
        if (!fi) break;
        var top = stack[stack.length - 1];
        for (var j = top.locals.length - 1; j >= 0; j--) { top.dead.push(top.locals[j]); snap(fi, j + 1, "Stack unwinding: " + top.locals[j] + " is destroyed (its destructor runs) as " + f.fn + " is left."); }
        stack.pop(); snap(fi - 1, frames[fi - 1].locals.length + (frames[fi - 1].handlers ? 2 : 1), f.fn + " is popped. The search moves to its caller.");
        fi--;
      }
      if (!caught) { out.push("terminate called after throwing an instance of '" + t + "'"); snap(0, lineT(0), "Nobody caught it, not even main(). std::terminate() ends the program (abort). Whether destructors run first is up to the compiler.", "bad"); }
      pl.reset(S.length);
    }
    function render(i) {
      var s = S[i]; if (!s) return;
      codeEl.innerHTML = ""; codeEl.appendChild(codeBox(code(frames[s.fi], s.fi), s.line));
      stackEl.innerHTML = "";
      s.st.forEach(function (f, k) { stackEl.appendChild(h("div.lt-oo-frame" + (k === s.st.length - 1 ? ".top" : ""), h("b", f.fn), h("div", f.locals.map(function (l) { return h("div" + (f.dead.indexOf(l) >= 0 ? ".lt-badc" : ""), (f.dead.indexOf(l) >= 0 ? "✘ " : "") + l); })))); });
      con.textContent = s.out; ex.innerHTML = (s.cls === "bad" ? '<b class="lt-badc">▲ </b>' : s.cls === "ok" ? '<b class="lt-good">✔ </b>' : "") + esc(s.msg);
    }
    ap(el, LT.row(LT.field("Throw an object of type", tSel), LT.btn("Run", run, "primary")), edit, warn, err, pl.el, ex,
      h("div.lt-split", h("div", h("p.lt-note", "Code of the function in focus"), codeEl), h("div", h("p.lt-note", "Call stack"), stackEl, h("p.lt-note", "Console"), con)));
    drawEdit(); run();
  });
})();
