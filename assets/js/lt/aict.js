/* aict.js: Applications of ICT tools for Word, Excel, PowerPoint, AI chatbots and prompts.
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  LT.css("aict", [
    ".ax-page{background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:4px;margin:.5rem auto;position:relative;font-family:Calibri,Arial,sans-serif;overflow:hidden}",
    ".ax-doc{background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:.8rem 1rem;font-family:Calibri,Arial,sans-serif;min-height:8rem}",
    ".ax-doc p,.ax-doc h1,.ax-doc h2,.ax-doc h3{margin:0;cursor:pointer;border-radius:3px}.ax-doc .sel{outline:2px dashed var(--accent);outline-offset:2px}",
    ".ax-mark{color:var(--violet);font-family:var(--mono);font-size:.8em}",
    ".ax-grid{border-collapse:collapse;font-size:.85rem}.ax-grid td,.ax-grid th{border:1px solid var(--line);padding:0;min-width:3.4rem;height:1.7rem;text-align:left}",
    ".ax-grid th{background:var(--code-bg,var(--ink));font-weight:600;font-size:.75rem;text-align:center;padding:0 .3rem}",
    ".ax-grid td{font-family:var(--mono);font-size:.8rem;padding:0 .3rem;cursor:cell;white-space:nowrap;max-width:9rem;overflow:hidden;text-overflow:ellipsis;position:relative}",
    ".ax-grid td.n{text-align:right}.ax-grid td.sel{outline:2px solid var(--accent);outline-offset:-2px}.ax-grid td.f{background:color-mix(in srgb,var(--teal) 10%,transparent)}.ax-grid td.e{color:var(--rose)}",
    ".ax-grid td.src{background:color-mix(in srgb,var(--accent) 22%,transparent)}.ax-grid td.ref{background:color-mix(in srgb,var(--violet) 20%,transparent)}",
    ".ax-db{position:absolute;left:0;top:3px;bottom:3px;background:color-mix(in srgb,var(--accent) 45%,transparent);pointer-events:none;border-radius:2px}",
    ".ax-fx{display:flex;gap:.4rem;align-items:center;margin:.3rem 0}.ax-fx b{font-family:var(--mono);min-width:3rem;text-align:center;border:1px solid var(--line);border-radius:5px;padding:.2rem}.ax-fx input{flex:1}",
    ".ax-fc{overflow:auto;max-height:560px;border:1px solid var(--line);border-radius:8px;background:var(--code-bg,var(--ink))}",
    ".ax-fc text{font-family:var(--mono);font-size:11px;fill:var(--paper);text-anchor:middle;dominant-baseline:central}",
    ".ax-fc .sh{fill:var(--ink);stroke:var(--paper-dim);stroke-width:1.5}.ax-fc .sh.on{fill:color-mix(in srgb,var(--accent) 40%,var(--ink));stroke:var(--accent);stroke-width:2.5}",
    ".ax-fc .arw{fill:var(--paper-dim)}.ax-fc .io{stroke:var(--teal)}.ax-fc .dc{stroke:var(--violet)}.ax-fc .ln{stroke:var(--paper-dim);fill:none;stroke-width:1.3}.ax-fc .lb{font-size:10px;fill:var(--paper-dim)}",
    ".ax-code{font-family:var(--mono);font-size:.8rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem 0;overflow-x:auto;margin:.3rem 0}",
    ".ax-code div{white-space:pre;padding:0 .7rem}.ax-code div.on{background:color-mix(in srgb,var(--accent) 25%,transparent)}",
    ".ax-con{font-family:var(--mono);font-size:.82rem;background:var(--code-bg,var(--ink));color:var(--paper);border:1px solid var(--line);border-radius:8px;padding:.45rem .7rem;white-space:pre-wrap;min-height:2.2rem;margin:.3rem 0}",
    ".ax-slide{position:relative;aspect-ratio:16/9;max-width:520px;border:1px solid var(--line);border-radius:6px;overflow:hidden;margin:.4rem 0;background:var(--paper);color:var(--ink)}",
    ".ax-slide>div{position:absolute;transition:opacity .5s,transform .5s}.ax-slide .hid{opacity:0}",
    ".ax-chip{display:inline-block;border:1px solid var(--line);border-radius:6px;padding:.1rem .4rem;margin:.12rem;font-family:var(--mono);font-size:.8rem;background:var(--code-bg,var(--ink))}",
    ".ax-chip.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 20%,transparent)}",
    "@keyframes axFly{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}@keyframes axFade{from{opacity:0}to{opacity:1}}",
    "@keyframes axZoom{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}@keyframes axWipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}",
    "@keyframes axPulse{50%{transform:scale(1.15)}}@keyframes axOut{to{opacity:0}}",
    "@media (max-width:560px){.ax-grid td{min-width:2.6rem}}"
  ].join("\n"));
  function num(v) { return typeof v === "number" && isFinite(v); }
  function fmtN(v) { if (typeof v === "boolean") return v ? "TRUE" : "FALSE"; if (!num(v)) return String(v); return String(+v.toFixed(4)); }
  function area(val, rows) { var t = h("textarea.lt-mono", { rows: rows || 4, spellcheck: "false" }); t.value = val || ""; return t; }
  function presetSel(list, on, label) { return LT.field(label || "Example", LT.select(list.map(function (p, i) { return [i, p.name]; }), 0, function () { on(list[+this.value]); }, label || "Example")); }
  var lib = LT.aictLib = LT.aictLib || {};
  /* ===== a small Excel formula engine (shared by the spreadsheet tabs) ===== */
  var XE = function (code) { this.xl = code; };
  function xerr(c) { throw new XE(c); }
  function colN(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n - 1; }
  function colL(n) { var s = ""; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function parseRef(s) { var m = /^(\$?)([A-Z]{1,2})(\$?)(\d+)$/i.exec(s); if (!m) return null; return { ac: !!m[1], c: colN(m[2].toUpperCase()), ar: !!m[3], r: +m[4] }; }
  function refStr(o) { return (o.ac ? "$" : "") + colL(o.c) + (o.ar ? "$" : "") + o.r; }
  function key(c, r) { return colL(c) + r; }
  var TOK = /\s*(?:((?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|("(?:[^"]|"")*")|(\$?[A-Za-z]{1,2}\$?\d+(?::\$?[A-Za-z]{1,2}\$?\d+)?)(?![A-Za-z0-9(])|([A-Za-z][A-Za-z0-9.]*)(?=\s*\()|(TRUE|FALSE)(?![A-Za-z0-9])|(<=|>=|<>|[-+*\/^&=<>(),%]))/y;
  function xlTokens(src) {
    var out = [], m; TOK.lastIndex = 0;
    while (TOK.lastIndex < src.length) {
      if (/^\s*$/.test(src.slice(TOK.lastIndex))) break;
      var at = TOK.lastIndex; m = TOK.exec(src);
      if (!m) throw new Error("I do not understand the formula from: " + src.slice(at, at + 12));
      if (m[1]) out.push({ k: "n", v: +m[1] }); else if (m[2]) out.push({ k: "s", v: m[2].slice(1, -1).replace(/""/g, '"') });
      else if (m[3]) out.push({ k: "ref", v: m[3].toUpperCase() }); else if (m[4]) out.push({ k: "fn", v: m[4].toUpperCase() });
      else if (m[5]) out.push({ k: "b", v: m[5].toUpperCase() === "TRUE" }); else out.push({ k: "op", v: m[6] });
    }
    return out;
  }
  function xlParse(src) {
    src = String(src).replace(/^\s*=/, "");
    var t = xlTokens(src), i = 0;
    function pk(v) { return t[i] && t[i].k === "op" && t[i].v === v; }
    function need(v) { if (!pk(v)) throw new Error("Expected " + v + (t[i] ? " before " + (t[i].v) : " at the end")); i++; }
    function bin(next, ops) { return function () { var l = next(); while (t[i] && t[i].k === "op" && ops.indexOf(t[i].v) >= 0) { var op = t[i++].v; l = { t: "bin", op: op, l: l, r: next() }; } return l; }; }
    var cmp = bin(function () { return cat(); }, ["=", "<>", "<", ">", "<=", ">="]);
    var cat = bin(function () { return add(); }, ["&"]);
    var add = bin(function () { return mul(); }, ["+", "-"]);
    var mul = bin(function () { return pow(); }, ["*", "/"]);
    var pow = bin(function () { return una(); }, ["^"]);
    function una() { if (pk("-")) { i++; return { t: "neg", x: una() }; } if (pk("+")) { i++; return una(); } var p = prim(); while (pk("%")) { i++; p = { t: "pct", x: p }; } return p; }
    function prim() {
      var k = t[i++]; if (!k) throw new Error("The formula ends too early");
      if (k.k === "n") return { t: "n", v: k.v }; if (k.k === "s") return { t: "s", v: k.v }; if (k.k === "b") return { t: "b", v: k.v };
      if (k.k === "ref") { var p = k.v.split(":"); return p.length > 1 ? { t: "rng", a: parseRef(p[0]), b: parseRef(p[1]) } : { t: "ref", a: parseRef(p[0]) }; }
      if (k.k === "fn") { need("("); var args = []; if (!pk(")")) { args.push(cmp()); while (pk(",")) { i++; args.push(cmp()); } } need(")"); return { t: "fn", name: k.v, args: args }; }
      if (k.v === "(") { var x = cmp(); need(")"); return { t: "par", x: x }; }
      throw new Error("Unexpected " + k.v);
    }
    var ast = cmp(); if (i < t.length) throw new Error("Unexpected " + t[i].v + " in the formula");
    return ast;
  }
  function xlText(a) {
    switch (a.t) {
      case "n": return fmtN(a.v); case "s": return '"' + a.v.replace(/"/g, '""') + '"'; case "b": return a.v ? "TRUE" : "FALSE";
      case "ref": return refStr(a.a); case "rng": return refStr(a.a) + ":" + refStr(a.b);
      case "fn": return a.name + "(" + a.args.map(xlText).join(",") + ")"; case "par": return "(" + xlText(a.x) + ")";
      case "neg": return "-" + xlText(a.x); case "pct": return xlText(a.x) + "%";
      case "arr": return "{" + a.v.map(function (v) { return typeof v === "string" ? '"' + v + '"' : fmtN(v); }).join(",") + "}";
      default: var nl = function (x) { var t = xlText(x); return x.t === "n" && x.v < 0 ? "(" + t + ")" : t; }; return nl(a.l) + a.op + nl(a.r);
    }
  }
  function xlShift(a, dr, dc) {
    function sr(o) { var n = { ac: o.ac, ar: o.ar, c: o.ac ? o.c : o.c + dc, r: o.ar ? o.r : o.r + dr }; if (n.c < 0 || n.r < 1) n.bad = true; return n; }
    var b = {}; for (var k in a) b[k] = a[k];
    if (a.t === "ref") b.a = sr(a.a); else if (a.t === "rng") { b.a = sr(a.a); b.b = sr(a.b); }
    if (a.x) b.x = xlShift(a.x, dr, dc); if (a.l) { b.l = xlShift(a.l, dr, dc); b.r = xlShift(a.r, dr, dc); }
    if (a.args) b.args = a.args.map(function (x) { return xlShift(x, dr, dc); });
    return b;
  }
  function xlRefs(a, out) { out = out || []; if (a.t === "ref") out.push([a.a, a.a]); else if (a.t === "rng") out.push([a.a, a.b]);
    if (a.x) xlRefs(a.x, out); if (a.l) { xlRefs(a.l, out); xlRefs(a.r, out); } if (a.args) a.args.forEach(function (x) { xlRefs(x, out); }); return out; }
  function cellsIn(a, b) { var o = [], r0 = Math.min(a.r, b.r), r1 = Math.max(a.r, b.r), c0 = Math.min(a.c, b.c), c1 = Math.max(a.c, b.c);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) o.push(key(c, r)); return o; }
  function toNum(v) { if (typeof v === "number") return v; if (typeof v === "boolean") return v ? 1 : 0; if (v === "" || v == null) return 0;
    var n = +v; if (String(v).trim() !== "" && isFinite(n)) return n; xerr("#VALUE!"); }
  function toStr(v) { return typeof v === "number" ? fmtN(v) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : v == null ? "" : String(v); }
  function crit(c) {
    var m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(String(c)), op = m[1] || "=", rest = m[2];
    if (typeof c === "number") { op = "="; rest = String(c); }
    var isN = rest.trim() !== "" && isFinite(+rest), nv = +rest;
    var re = new RegExp("^" + rest.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
    return function (v) {
      if (isN && typeof v === "number") { return op === "=" ? v === nv : op === "<>" ? v !== nv : op === "<" ? v < nv : op === ">" ? v > nv : op === "<=" ? v <= nv : v >= nv; }
      if (isN) return op === "<>";
      var s = toStr(v);
      if (op === "=") return rest === "" ? s === "" : re.test(s); if (op === "<>") return !re.test(s);
      if (typeof v === "number" || s === "") return false;
      var c2 = s.toLowerCase().localeCompare(rest.toLowerCase()); return op === "<" ? c2 < 0 : op === ">" ? c2 > 0 : op === "<=" ? c2 <= 0 : c2 >= 0;
    };
  }
  function nums(list) { return list.filter(function (v) { return typeof v === "number"; }); }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  var XF = {
    SUM: function (a) { return nums(a.flat).reduce(function (s, x) { return s + x; }, 0); },
    AVERAGE: function (a) { var n = nums(a.flat); if (!n.length) xerr("#DIV/0!"); return mean(n); },
    MIN: function (a) { var n = nums(a.flat); return n.length ? Math.min.apply(null, n) : 0; },
    MAX: function (a) { var n = nums(a.flat); return n.length ? Math.max.apply(null, n) : 0; },
    COUNT: function (a) { return nums(a.flat).length; },
    COUNTA: function (a) { return a.flat.filter(function (v) { return v !== "" && v != null; }).length; },
    MEDIAN: function (a) { var n = nums(a.flat).sort(function (x, y) { return x - y; }), m = n.length >> 1; if (!n.length) xerr("#NUM!"); return n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2; },
    MODE: function (a) { var n = nums(a.flat), best = null, bc = 1; n.forEach(function (x) { var c = n.filter(function (y) { return y === x; }).length; if (c > bc) { bc = c; best = x; } }); if (best === null) xerr("#N/A"); return best; },
    STDEV: function (a) { var n = nums(a.flat); if (n.length < 2) xerr("#DIV/0!"); var m = mean(n); return Math.sqrt(n.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (n.length - 1)); },
    AVEDEV: function (a) { var n = nums(a.flat), m = mean(n); return mean(n.map(function (x) { return Math.abs(x - m); })); },
    ROUND: function (a) { var f = Math.pow(10, toNum(a[1])), x = toNum(a[0]); return Math.sign(x) * Math.round(Math.abs(x) * f) / f; },
    ABS: function (a) { return Math.abs(toNum(a[0])); }, INT: function (a) { return Math.floor(toNum(a[0])); },
    SQRT: function (a) { var x = toNum(a[0]); if (x < 0) xerr("#NUM!"); return Math.sqrt(x); },
    POWER: function (a) { return Math.pow(toNum(a[0]), toNum(a[1])); },
    MOD: function (a) { var d = toNum(a[1]); if (!d) xerr("#DIV/0!"); var x = toNum(a[0]); return x - d * Math.floor(x / d); },
    IF: function (a) { return toBool(a[0]) ? (a.length > 1 ? a[1] : true) : (a.length > 2 ? a[2] : false); },
    AND: function (a) { return a.flat.every(toBool); }, OR: function (a) { return a.flat.some(toBool); }, NOT: function (a) { return !toBool(a[0]); },
    CODE: function (a) { var s = toStr(a[0]); if (!s) xerr("#VALUE!"); return s.charCodeAt(0); },
    UPPER: function (a) { return toStr(a[0]).toUpperCase(); }, LOWER: function (a) { return toStr(a[0]).toLowerCase(); }, LEN: function (a) { return toStr(a[0]).length; },
    COUNTIF: function (a, r) { var f = crit(a[1]); return r[0].filter(f).length; },
    SUMIF: function (a, r) { var f = crit(a[1]), s = r[2] || r[0]; return r[0].reduce(function (t, v, i) { return t + (f(v) && typeof s[i] === "number" ? s[i] : 0); }, 0); },
    AVERAGEIF: function (a, r) { var f = crit(a[1]), s = r[2] || r[0], n = []; r[0].forEach(function (v, i) { if (f(v) && typeof s[i] === "number") n.push(s[i]); }); if (!n.length) xerr("#DIV/0!"); return mean(n); },
    COUNTIFS: function (a, r) { var n = r[0].length, c = 0; for (var i = 0; i < n; i++) { var ok = true; for (var j = 0; j < a.length; j += 2) if (!crit(a[j + 1])(r[j][i])) ok = false; if (ok) c++; } return c; }
  };
  function toBool(v) { if (typeof v === "string") { if (/^true$/i.test(v)) return true; if (/^false$/i.test(v) || v === "") return false; xerr("#VALUE!"); } return !!toNum(v); }
  function xlEval(a, get) {
    switch (a.t) {
      case "n": case "s": case "b": return a.v;
      case "ref": if (a.a.bad) xerr("#REF!"); return get(key(a.a.c, a.a.r));
      case "rng": xerr("#VALUE!"); break;
      case "par": return xlEval(a.x, get);
      case "neg": return -toNum(xlEval(a.x, get)); case "pct": return toNum(xlEval(a.x, get)) / 100;
      case "arr": return a.v[0];
      case "fn":
        var f = XF[a.name]; if (!f) xerr("#NAME?");
        if (a.name === "IF") { var c = toBool(xlEval(a.args[0], get)); var pick = c ? a.args[1] : a.args[2]; return pick ? xlEval(pick, get) : c; }
        var flat = [], raw = [], vals = a.args.map(function (x, i) {
          if (x.t === "rng" || x.t === "arr") { if (x.a && (x.a.bad || x.b.bad)) xerr("#REF!"); var l = x.t === "arr" ? x.v : cellsIn(x.a, x.b).map(get); raw[i] = l; flat.push.apply(flat, l); return l; }
          var v = xlEval(x, get); raw[i] = [v]; flat.push(typeof v === "string" && /^(SUM|AVERAGE|MIN|MAX|MEDIAN|STDEV|AVEDEV|MODE)$/.test(a.name) ? toNum(v) : v); return v;
        });
        vals.flat = flat; var out = f(vals, raw);
        if (typeof out === "number" && !isFinite(out)) xerr("#NUM!"); return out;
      default:
        var l = xlEval(a.l, get), r = xlEval(a.r, get), op = a.op;
        if (op === "&") return toStr(l) + toStr(r);
        if ("=<><=>=".indexOf(op) >= 0 && op !== "-") {
          var x = l, y = r;
          if (typeof x === "string" || typeof y === "string") { x = toStr(x).toLowerCase(); y = toStr(y).toLowerCase(); }
          return op === "=" ? x === y : op === "<>" ? x !== y : op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y;
        }
        l = toNum(l); r = toNum(r);
        if (op === "+") return l + r; if (op === "-") return l - r; if (op === "*") return l * r;
        if (op === "/") { if (r === 0) xerr("#DIV/0!"); return l / r; }
        var p = Math.pow(l, r); if (!isFinite(p)) xerr("#NUM!"); return p;
    }
  }
  /* sheet: raw text per cell, lazy values, cycle check */
  function Sheet(cells) {
    var raw = {}, val = {}, busy = {}, asts = {};
    Object.keys(cells || {}).forEach(function (k) { raw[k.toUpperCase()] = String(cells[k]); });
    function get(k) {
      if (k in val) return val[k];
      var s = raw[k]; if (s == null || s === "") return "";
      if (s[0] !== "=") { var n = s.trim() !== "" && isFinite(+s) ? +s : s; return (val[k] = n); }
      if (busy[k]) xerr("#CIRC!");
      busy[k] = 1;
      try { asts[k] = asts[k] || xlParse(s); val[k] = xlEval(asts[k], get); }
      catch (e) { val[k] = e instanceof XE ? "#" + e.xl.replace(/^#/, "") : "#ERROR"; }
      busy[k] = 0; return val[k];
    }
    return { raw: raw, get: get, set: function (k, v) { raw[k] = String(v); val = {}; asts = {}; }, clear: function () { val = {}; asts = {}; } };
  }
  lib.xlParse = xlParse; lib.xlText = xlText; lib.xlShift = xlShift; lib.Sheet = Sheet; lib.xlEval = xlEval; lib.crit = crit; lib.colL = colL;
  function xlFmt(v) { if (typeof v === "number") return String(+v.toPrecision(10)); return toStr(v); }
  /* draw a grid; opts: rows, cols, sheet, cls(k) -> extra classes, onpick(k), bars {k: fraction} */
  function grid(sh, rows, cols, opt) {
    opt = opt || {};
    var t = h("table.ax-grid"), hr = h("tr", h("th", ""));
    for (var c = 0; c < cols; c++) hr.appendChild(h("th", colL(c))); t.appendChild(hr);
    for (var r = 1; r <= rows; r++) {
      var tr = h("tr", h("th", String(r)));
      for (c = 0; c < cols; c++) (function (k) {
        var v = sh.get(k), rawv = sh.raw[k] || "", td = h("td", { title: rawv[0] === "=" ? k + ": " + rawv : k }, xlFmt(v));
        if (typeof v === "number") td.classList.add("n"); if (rawv[0] === "=") td.classList.add("f"); if (typeof v === "string" && v[0] === "#") td.classList.add("e");
        (opt.cls ? opt.cls(k, v) : "").split(" ").forEach(function (x) { if (x) td.classList.add(x); });
        if (opt.style) { var s = opt.style(k, v); if (s) Object.keys(s).forEach(function (p) { td.style.setProperty(p, s[p]); }); }
        if (opt.bars && opt.bars[k] != null) td.insertBefore(h("i.ax-db", { style: { width: Math.round(opt.bars[k] * 100) + "%" } }), td.firstChild);
        if (opt.onpick) td.addEventListener("click", function () { opt.onpick(k); });
        tr.appendChild(td);
      })(key(c, r));
      t.appendChild(tr);
    }
    return h("div.lt-tw", t);
  }
  /* ===== spreadsheet kinds ===== */
  function cloneCells(c) { var o = {}; Object.keys(c || {}).forEach(function (k) { o[k] = c[k]; }); return o; }
  /* fill handle: how references move when a formula is copied */
  LT.register("fill-refs", function (el, cfg) {
    var rows = cfg.rows || 8, cols = cfg.cols || 6, presets = cfg.presets;
    var fx = LT.input("", { label: "Formula" }), src = LT.input("", { size: 4, label: "Cell" }), er = LT.err(), out = h("div"), list = h("div");
    var dir = LT.select([["down", "Down"], ["right", "Right"]], "down", draw, "Fill direction");
    var cnt = LT.slider("Copies", 1, 8, 1, 3, draw);
    var p = presets[0];
    function load(q) { p = q; fx.value = q.formula; src.value = q.cell; dir.value = q.dir || "down"; cnt.set(q.n || 3); draw(); }
    function f4() {
      var s = fx.value, pos = fx.selectionStart == null ? s.length : fx.selectionStart, re = /\$?[A-Z]{1,2}\$?\d+/gi, m, best = null;
      while ((m = re.exec(s))) { if (m.index <= pos) best = m; }
      if (!best) { re.lastIndex = 0; best = re.exec(s); } if (!best) return;
      var r = parseRef(best[0].toUpperCase()), st = (r.ac ? 2 : 0) + (r.ar ? 1 : 0), nx = { 0: 3, 3: 1, 1: 2, 2: 0 }[st];
      r.ac = !!(nx & 2); r.ar = !!(nx & 1); var t = refStr(r);
      fx.value = s.slice(0, best.index) + t + s.slice(best.index + best[0].length); fx.focus && fx.setSelectionRange && fx.setSelectionRange(best.index + t.length, best.index + t.length); draw();
    }
    function draw() {
      er.textContent = ""; out.textContent = ""; list.textContent = "";
      var a, at = parseRef(src.value.trim().toUpperCase());
      if (!at) { er.textContent = "Type a cell name such as B2."; return; }
      try { a = xlParse(fx.value); } catch (e) { er.textContent = e.message; return; }
      var cells = cloneCells(p.cells), made = [], n = +cnt.input.value, down = dir.value === "down";
      cells[key(at.c, at.r)] = "=" + xlText(a);
      for (var i = 1; i <= n; i++) { var k = down ? key(at.c, at.r + i) : key(at.c + i, at.r), s2 = xlShift(a, down ? i : 0, down ? 0 : i); made.push([k, s2]); cells[k] = "=" + xlText(s2); }
      var sh = Sheet(cells), pick = key(at.c, at.r);
      function show(k) {
        pick = k; var ast = k === key(at.c, at.r) ? a : (made.filter(function (m) { return m[0] === k; })[0] || [])[1], refs = {};
        if (ast) xlRefs(ast).forEach(function (pr) { cellsIn(pr[0], pr[1]).forEach(function (x) { refs[x] = 1; }); });
        out.textContent = "";
        out.appendChild(grid(sh, Math.max(rows, down ? at.r + n : at.r), Math.max(cols, down ? at.c + 1 : at.c + n + 1), { cls: function (x) { return (x === k ? "sel " : "") + (refs[x] ? "ref " : "") + (x === key(at.c, at.r) ? "src" : ""); }, onpick: function (x) { if (sh.raw[x] && sh.raw[x][0] === "=") show(x); } }));
        out.appendChild(LT.note("Cell <b>" + k + "</b> holds <code>" + LT.esc(sh.raw[k] || "") + "</code>. Shaded cells are the cells it uses. Click another filled cell to compare."));
      }
      show(pick);
      list.appendChild(LT.table(["Cell", "Formula after filling", "Value"], [[key(at.c, at.r) + " (start)", "<code>" + LT.esc("=" + xlText(a)) + "</code>", LT.esc(xlFmt(sh.get(key(at.c, at.r))))]].concat(made.map(function (m) { return [m[0], "<code>" + LT.esc("=" + xlText(m[1])) + "</code>", LT.esc(xlFmt(sh.get(m[0])))]; }))));
      if (made.some(function (m) { return /#REF/.test(xlFmt(sh.get(m[0]))); })) list.appendChild(LT.note("#REF! means a moved reference fell off the edge of the sheet."));
    }
    fx.addEventListener("input", draw); src.addEventListener("input", draw);
    el.append(presets.length > 1 ? LT.row(presetSel(presets, load)) : null,
      LT.row(LT.field("Start cell", src), LT.field("Formula", fx), LT.btn("F4: cycle $", f4)), LT.row(dir, cnt), er,
      LT.note("F4 changes the reference at the cursor: A1 → $A$1 → A$1 → $A1 → A1. A $ before the letter locks the column; a $ before the number locks the row."), out, list);
    load(p);
  });
  /* AutoFill: what the fill handle predicts */
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function autofill(a, b, n) {
    function cyc(list, s) { var i = list.findIndex(function (x) { return x.toLowerCase() === s.toLowerCase() || x.slice(0, 3).toLowerCase() === s.toLowerCase(); }); if (i < 0) return null; return { i: i, short: s.length === 3, up: s === s.toUpperCase() }; }
    function dt(s) { var m = /^(\d{1,2})[\/-](\d{1,2}|[A-Za-z]{3})$/.exec(s); if (!m) return null; var mo = isFinite(+m[2]) ? +m[2] - 1 : MONS.findIndex(function (x) { return x.slice(0, 3).toLowerCase() === m[2].toLowerCase(); }); if (mo < 0 || mo > 11) return null; return new Date(Date.UTC(2026, mo, +m[1])); }
    var res = [], why;
    if (a === "") return { list: [], why: "Type something in the first cell." };
    var na = a.trim() !== "" && isFinite(+a), nb = b !== "" && isFinite(+b);
    if (na && (b === "" || nb)) {
      var st = b === "" ? 0 : +b - +a;
      for (var i = 0; i < n; i++) res.push(fmtN(+a + st * i));
      why = b === "" ? "One number on its own is copied. (Hold Ctrl while dragging to count up by 1, or type a second value to set the step.)" : "Two numbers set the step: " + fmtN(st) + " is added each time.";
      return { list: res, why: why };
    }
    var da = dt(a), db = b ? dt(b) : null;
    if (da) { var sd = db ? Math.round((db - da) / 864e5) : 1; for (i = 0; i < n; i++) { var d = new Date(+da + sd * i * 864e5); res.push(d.getUTCDate() + "-" + MONS[d.getUTCMonth()].slice(0, 3)); } return { list: res, why: "A date counts up by " + sd + " day" + (sd === 1 ? "" : "s") + " (shown as day-month)." }; }
    var lists = [[DAYS, "day names"], [MONS, "month names"]];
    for (var L = 0; L < lists.length; L++) { var c = cyc(lists[L][0], a); if (c) { var c2 = b ? cyc(lists[L][0], b) : null, s2 = c2 ? (c2.i - c.i + lists[L][0].length) % lists[L][0].length : 1; for (i = 0; i < n; i++) { var w = lists[L][0][(c.i + s2 * i) % lists[L][0].length]; if (c.short) w = w.slice(0, 3); if (c.up) w = w.toUpperCase(); res.push(w); } return { list: res, why: "Excel knows the " + lists[L][1] + " as a built-in list, so it continues them and wraps round." }; } }
    var m = /^(.*?)(\d+)$/.exec(a);
    if (m) { var mb = b ? /^(.*?)(\d+)$/.exec(b) : null, s3 = mb && mb[1] === m[1] ? +mb[2] - +m[2] : 1; for (i = 0; i < n; i++) res.push(m[1] + (+m[2] + s3 * i)); return { list: res, why: "Text that ends in a number: the text is copied and the number counts on (Quiz 1, Quiz 2, ...)." }; }
    for (i = 0; i < n; i++) res.push(a);
    return { list: res, why: "Plain text with no number is simply copied." };
  }
  lib.autofill = autofill;
  LT.register("autofill", function (el, cfg) {
    var a = LT.input(cfg.a || "", { label: "First cell" }), b = LT.input(cfg.b || "", { label: "Second cell" }), out = h("div");
    var n = LT.slider("Cells to fill", 3, 12, 1, cfg.n || 7, draw);
    function draw() { var r = autofill(a.value.trim(), b.value.trim(), +n.input.value); out.textContent = ""; out.append(h("div.lt-cells", r.list.map(function (x, i) { return h("span.lt-cell" + (i < (b.value.trim() ? 2 : 1) ? ".on" : ""), x); })), LT.note(r.why)); }
    [a, b].forEach(function (x) { x.addEventListener("input", draw); });
    el.append(LT.row(LT.field("First cell", a), LT.field("Second cell (optional)", b), n), (cfg.tries ? LT.row.apply(null, cfg.tries.map(function (t) { return LT.btn(t[0] + (t[1] ? ", " + t[1] : ""), function () { a.value = t[0]; b.value = t[1] || ""; draw(); }); })) : null), out);
    draw();
  });
  /* order of operations: reduce a formula one step at a time */
  function xlReduce(ast, get) {
    var steps = [];
    function lit(x) { return x.t === "n" || x.t === "s" || x.t === "b" || x.t === "arr"; }
    function mkLit(v) { return typeof v === "number" ? { t: "n", v: v } : typeof v === "boolean" ? { t: "b", v: v } : { t: "s", v: String(v) }; }
    function refsOut(a) {
      if (a.t === "ref") { var v = get(key(a.a.c, a.a.r)); return mkLit(v === "" ? 0 : v); }
      if (a.t === "rng") return { t: "arr", v: cellsIn(a.a, a.b).map(get) };
      var b = {}; for (var k in a) b[k] = a[k]; if (a.x) b.x = refsOut(a.x); if (a.l) { b.l = refsOut(a.l); b.r = refsOut(a.r); } if (a.args) b.args = a.args.map(refsOut); return b;
    }
    function one(a) {
      if (lit(a)) return null;
      if (a.t === "fn" && a.name === "IF" && !lit(a.args[0])) { var c = one(a.args[0]); return c && { t: "fn", name: "IF", args: [c].concat(a.args.slice(1)) }; }
      if (a.t === "fn" && a.name === "IF") { var tv; try { tv = xlEval(a.args[0], get); tv = typeof tv === "string" ? /^true$/i.test(tv) : !!tv; } catch (e) { return mkLit("#" + e.xl.replace("#", "")); } return a.args[tv ? 1 : 2] || mkLit(tv); }
      var kids = a.t === "fn" ? a.args : a.l ? [a.l, a.r] : [a.x];
      for (var i = 0; i < kids.length; i++) { var r = one(kids[i]); if (r) { var b = {}; for (var k in a) b[k] = a[k]; if (a.t === "fn") { b.args = a.args.slice(); b.args[i] = r; } else if (a.l) { if (i) b.r = r; else b.l = r; } else b.x = r; return b; } }
      if (a.t === "par") return a.x;
      try { return mkLit(xlEval(a, get)); } catch (e) { if (e instanceof XE) return mkLit("#" + e.xl.replace(/^#/, "")); throw e; }
    }
    var cur = ast; steps.push({ txt: "=" + xlText(cur), why: "The formula as typed." });
    var r0 = refsOut(cur); if (xlText(r0) !== xlText(cur)) { cur = r0; steps.push({ txt: "=" + xlText(cur), why: "Cell references are replaced by the values in those cells (a range becomes a list in { })." }); }
    for (var g = 0; g < 60; g++) { var nx = one(cur); if (!nx) break; cur = nx; steps.push({ txt: "=" + xlText(cur) }); if (cur.t === "s" && cur.v[0] === "#") break; }
    return steps;
  }
  lib.xlReduce = xlReduce;
  LT.register("xl-steps", function (el, cfg) {
    var sh = Sheet(cfg.cells), fx = LT.input(cfg.presets[0].formula, { label: "Formula" }), er = LT.err(), out = h("div");
    function draw() { er.textContent = ""; out.textContent = ""; var a; try { a = xlParse(fx.value); } catch (e) { er.textContent = e.message; return; }
      var st = xlReduce(a, sh.get); out.appendChild(LT.table(["Step", "The formula now", "What happened"], st.map(function (s, i) { return [i, "<code>" + LT.esc(s.txt) + "</code>", s.why || (i === st.length - 1 ? "Result: this is what the cell shows." : "One operation done, the highest priority first, left to right.")]; }), { hi: function (i) { return i === st.length - 1; } })); }
    fx.addEventListener("input", draw);
    var cellsNote = Object.keys(cfg.cells).map(function (k) { return k + " = " + cfg.cells[k]; }).join(", ");
    el.append(LT.row(presetSel(cfg.presets, function (p) { fx.value = p.formula; draw(); }, "Formula")), LT.field("Formula", fx), LT.note("The sheet holds " + LT.esc(cellsNote) + ". Order: brackets, then negation (-), %, ^, * and /, + and -, &amp;, and comparisons last."), er, out);
    draw();
  });
  /* conditional formatting rule manager */
  var CFT = [["ge", "Cell value >="], ["gt", "Cell value >"], ["lt", "Cell value <"], ["le", "Cell value <="], ["between", "Between"], ["eq", "Equal to"], ["top", "Top N items"], ["toppct", "Top N %"], ["bottom", "Bottom N items"], ["above", "Above average"], ["below", "Below average"], ["dup", "Duplicate values"], ["bars", "Data bars"], ["scale", "Colour scale"]];
  var CFF = [["green", "Green fill"], ["red", "Red fill"], ["yellow", "Yellow fill"], ["violet", "Violet fill"], ["bold", "Bold text"]];
  var CFC = { green: "var(--teal)", red: "var(--rose)", yellow: "var(--accent)", violet: "var(--violet)" };
  function cfMatch(rule, vals) {
    var n = vals.length, sorted = vals.slice().sort(function (a, b) { return b - a; }), avg = mean(vals), v1 = +rule.v1, v2 = +rule.v2;
    var k = rule.type === "toppct" ? Math.max(1, Math.floor(n * v1 / 100)) : Math.max(1, Math.round(v1));
    return vals.map(function (v) {
      switch (rule.type) {
        case "ge": return v >= v1; case "gt": return v > v1; case "lt": return v < v1; case "le": return v <= v1; case "eq": return v === v1;
        case "between": return v >= Math.min(v1, v2) && v <= Math.max(v1, v2);
        case "top": case "toppct": return v >= sorted[Math.min(k, n) - 1];
        case "bottom": return v <= sorted[Math.max(0, n - k)];
        case "above": return v > avg; case "below": return v < avg;
        case "dup": return vals.filter(function (x) { return x === v; }).length > 1;
        default: return true;
      }
    });
  }
  lib.cfMatch = cfMatch;
  LT.register("cf-rules", function (el, cfg) {
    var names = cfg.names, heads = cfg.heads, data = cfg.data, rules = JSON.parse(JSON.stringify(cfg.rules || [])), on = cfg.range || "avg";
    var wrap = h("div"), out = h("div");
    var rangeSel = LT.select([["avg", "Average column only"], ["all", "All quiz marks"]], on, function () { on = rangeSel.value; draw(); }, "Apply to");
    function avgOf(r) { return +(mean(r)).toFixed(2); }
    function drawRules() {
      wrap.textContent = "";
      rules.forEach(function (r, i) {
        var t = LT.select(CFT, r.type, function () { r.type = t.value; drawRules(); draw(); }, "Rule type");
        var needs = /^(ge|gt|lt|le|eq|between|top|toppct|bottom)$/.test(r.type), v1 = LT.input(r.v1 == null ? "" : r.v1, { size: 4, label: "Value", on: function () { r.v1 = v1.value; draw(); } });
        var v2 = LT.input(r.v2 == null ? "" : r.v2, { size: 4, label: "Second value", on: function () { r.v2 = v2.value; draw(); } });
        var f = LT.select(CFF, r.fmt || "green", function () { r.fmt = f.value; draw(); }, "Format");
        var stop = h("input", { type: "checkbox", "aria-label": "Stop if true" }); stop.checked = !!r.stop; stop.addEventListener("change", function () { r.stop = stop.checked; draw(); });
        wrap.appendChild(h("div.lt-row", h("b", String(i + 1) + "."), t, needs ? v1 : null, r.type === "between" ? v2 : null, /^(bars|scale)$/.test(r.type) ? null : f, h("label", stop, " Stop if true"),
          LT.btn("Up", function () { if (i) { rules.splice(i - 1, 0, rules.splice(i, 1)[0]); drawRules(); draw(); } }), LT.btn("Delete", function () { rules.splice(i, 1); drawRules(); draw(); })));
      });
    }
    function draw() {
      out.textContent = "";
      var rowsV = data.map(function (r) { return r.concat([avgOf(r)]); }), cells = [];
      rowsV.forEach(function (r, i) { r.forEach(function (v, j) { if (on === "all" ? j < r.length - 1 : j === r.length - 1) cells.push({ i: i, j: j, v: v, fill: null, bold: false, bar: null, scale: null, by: [] }); }); });
      var vals = cells.map(function (c) { return c.v; }), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals), hits = rules.map(function () { return 0; }), stopped = cells.map(function () { return false; });
      rules.forEach(function (r, ri) {
        var m = cfMatch(r, vals);
        cells.forEach(function (c, ci) {
          if (stopped[ci] || !m[ci]) return; hits[ri]++;
          if (r.type === "bars") c.bar = c.bar == null ? Math.max(0, c.v) / Math.max(mx, 1e-9) : c.bar;
          else if (r.type === "scale") c.scale = c.scale == null ? (mx === mn ? 50 : Math.round((c.v - mn) / (mx - mn) * 100)) : c.scale;
          else if (r.fmt === "bold") c.bold = true; else if (!c.fill) { c.fill = r.fmt; c.by.push(ri + 1); } else c.by.push("(" + (ri + 1) + ")");
          if (r.stop) stopped[ci] = true;
        });
      });
      var t = h("table.lt-tbl"); t.appendChild(h("thead", h("tr", ["Name"].concat(heads, ["Average"]).map(function (x) { return h("th", x); }))));
      var tb = h("tbody"); t.appendChild(tb);
      rowsV.forEach(function (r, i) {
        var tr = h("tr", h("td", names[i]));
        r.forEach(function (v, j) {
          var c = cells.filter(function (x) { return x.i === i && x.j === j; })[0], td = h("td.lt-mono", { style: { position: "relative", "text-align": "right" } });
          if (c) { if (c.bar != null) td.appendChild(h("i.ax-db", { style: { width: Math.round(c.bar * 100) + "%" } }));
            if (c.scale != null) td.style.background = "color-mix(in srgb, var(--teal) " + c.scale + "%, var(--rose))";
            if (c.fill) td.style.background = "color-mix(in srgb, " + CFC[c.fill] + " 45%, transparent)"; if (c.bold) td.style.fontWeight = "700";
            if (c.by.length > 1) td.title = "Rules " + c.by.join(", ") + " match; the fill of the higher rule wins"; }
          td.appendChild(h("span", { style: { position: "relative" } }, fmtN(v))); tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
      out.append(h("div.lt-tw", t), LT.table(["Rule", "Cells it matches"], rules.map(function (r, i) { return [(i + 1) + ". " + CFT.filter(function (x) { return x[0] === r.type; })[0][1] + (r.v1 != null && /^(ge|gt|lt|le|eq|between|top|toppct|bottom)$/.test(r.type) ? " " + r.v1 + (r.type === "between" ? " and " + r.v2 : "") : ""), hits[i]]; })));
      var clash = cells.filter(function (c) { return c.by.length > 1; }).length;
      out.append(LT.note(clash ? clash + " cell" + (clash > 1 ? "s match" : " matches") + " two fill rules. Excel uses the fill of the rule higher in the list (hover a cell to see which). Move a rule up to change the winner." : "Rules are checked from the top. When two rules set the same thing (such as the fill), the higher rule wins; formats that do not clash (fill and bold) both show."));
    }
    el.append(LT.row(LT.field("Apply to", rangeSel), LT.btn("Add a rule", function () { rules.push({ type: "gt", v1: 70, fmt: "yellow" }); drawRules(); draw(); })), wrap, out,
      LT.note("Top N % keeps at least one cell and rounds down: 10% of 12 cells is 1 cell, 10% of 48 cells is 4. Cells that tie with the last one are included. Data bars here measure each value against the largest one."));
    drawRules(); draw();
  });
  /* COUNTIF family: which rows match a criterion */
  LT.register("countif-lab", function (el, cfg) {
    var heads = cfg.heads, data = cfg.data, cells = {};
    heads.forEach(function (hd, j) { cells[key(j, 1)] = hd; }); data.forEach(function (r, i) { r.forEach(function (v, j) { cells[key(j, i + 2)] = v; }); });
    var sh = Sheet(cells), fx = LT.input(cfg.presets[0], { label: "Formula" }), er = LT.err(), out = h("div");
    function draw() {
      er.textContent = ""; out.textContent = ""; var a;
      try { a = xlParse(fx.value); } catch (e) { er.textContent = e.message; return; }
      var critCells = {}, sumCells = {}, rowsHit = {};
      if (a.t === "fn" && /^(COUNTIF|SUMIF|AVERAGEIF|COUNTIFS)$/.test(a.name)) {
        var pairs = a.name === "COUNTIFS" ? a.args : [a.args[0], a.args[1]], ok = true, masks = [];
        for (var p = 0; p + 1 < pairs.length; p += 2) { if (pairs[p].t !== "rng") { ok = false; break; } var cs = cellsIn(pairs[p].a, pairs[p].b), cr; try { cr = crit(xlEval(pairs[p + 1], sh.get)); } catch (e) { ok = false; break; } masks.push(cs.map(function (k) { var m2 = cr(sh.get(k)); if (m2) critCells[k] = 1; return m2; })); }
        if (ok && masks.length) masks[0].forEach(function (_, i) { if (masks.every(function (m) { return m[i]; })) rowsHit[i] = 1; });
        if (ok && a.name !== "COUNTIF" && a.name !== "COUNTIFS" && a.args[2] && a.args[2].t === "rng") cellsIn(a.args[2].a, a.args[2].b).forEach(function (k, i) { if (rowsHit[i]) sumCells[k] = 1; });
      }
      var v = (function () { try { return xlEval(a, sh.get); } catch (e) { return e instanceof XE ? e.xl : "#ERROR"; } })();
      out.append(h("p.lt-out", h("b", "Result: "), xlFmt(v)), grid(sh, data.length + 1, heads.length, { cls: function (k) { return (critCells[k] ? "ref " : "") + (sumCells[k] ? "src" : ""); } }),
        LT.note(Object.keys(rowsHit).length + " row(s) match. Violet cells meet the criterion" + (Object.keys(sumCells).length ? "; orange cells are the values that are added or averaged." : ".")));
    }
    fx.addEventListener("input", draw);
    el.append(LT.row(presetSel(cfg.presets.map(function (f) { return { name: f, f: f }; }), function (p) { fx.value = p.f; draw(); }, "Formula")), LT.field("Formula", fx),
      LT.note("Criteria are text in quotes: <code>\"&gt;=16\"</code>, <code>\"&lt;&gt;15\"</code>, <code>\"A*\"</code> (starts with A), <code>\"?li\"</code> (three letters ending in li). A number on its own means equal to."), er, out);
    draw();
  });
  /* Goal Seek: repeat and improve until the formula hits the target */
  function goalSeek(f, target, x0, maxIt) {
    var it = [], x = x0, h0 = 1e-4;
    for (var i = 0; i < (maxIt || 100); i++) {
      var y = f(x); it.push({ x: x, y: y, e: y - target });
      if (!isFinite(y)) return { it: it, fail: "The formula gave an error at " + fmtN(x) + "." };
      if (Math.abs(y - target) < 0.001) return { it: it, x: x };
      var d = (f(x + h0) - f(x - h0)) / (2 * h0);
      if (!isFinite(d) || Math.abs(d) < 1e-12) { x += 1; continue; }
      x = x - (y - target) / d;
    }
    return { it: it, fail: "No answer found after " + it.length + " tries. There may be no value that reaches the target." };
  }
  lib.goalSeek = goalSeek;
  LT.register("goal-seek", function (el, cfg) {
    var pr = cfg.presets, p = pr[0], fx = LT.input("", { label: "Formula" }), cell = LT.input("", { size: 4, label: "Changing cell" }), tg = LT.input("", { size: 6, label: "Target" }), st = LT.input("", { size: 6, label: "Start value" });
    var er = LT.err(), out = h("div");
    function load(q) { p = q; fx.value = q.formula; cell.value = q.cell; tg.value = q.target; st.value = q.start; draw(); }
    function draw() {
      er.textContent = ""; out.textContent = ""; var a, c = parseRef(cell.value.trim().toUpperCase());
      try { a = xlParse(fx.value); } catch (e) { er.textContent = e.message; return; }
      if (!c || !isFinite(+tg.value) || !isFinite(+st.value) || st.value === "" || tg.value === "") { er.textContent = "Give a cell such as B1, a target number and a start value."; return; }
      var ck = key(c.c, c.r);
      function f(x) { var o = {}; o[ck] = x; try { var v = xlEval(a, function (k) { return k === ck ? x : (p.cells && p.cells[k] != null ? p.cells[k] : 0); }); return typeof v === "number" ? v : NaN; } catch (e) { return NaN; } }
      var r = goalSeek(f, +tg.value, +st.value);
      out.append(LT.table(["Try", ck, "Formula gives", "Distance from target"], r.it.map(function (s, i) { return [i + 1, fmtN(s.x), fmtN(s.y), fmtN(s.e)]; }), { hi: function (i) { return i === r.it.length - 1; } }));
      out.append(r.fail ? h("p.lt-errmsg", r.fail) : LT.note("Goal Seek stops when the formula is within 0.001 of the target. It found <b>" + ck + " = " + fmtN(+r.x.toFixed(4)) + "</b> after " + r.it.length + " tries. Each try uses the slope of the formula to guess a better value."));
      var xs = r.it.map(function (s) { return s.x; }).concat([+st.value]), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
      if (p.range) { lo = Math.min(lo, p.range[0]); hi = Math.max(hi, p.range[1]); } if (hi - lo < 1) { lo -= 1; hi += 1; }
      var curve = []; for (var i = 0; i <= 60; i++) { var x = lo + (hi - lo) * i / 60; curve.push([x, f(x)]); }
      out.append(LT.chart([{ name: "formula", pts: curve }, { name: "target", pts: [[lo, +tg.value], [hi, +tg.value]] }, { name: "tries", pts: r.it.map(function (s) { return [s.x, s.y]; }), dots: true, noline: true }], { xl: ck, yl: "value", h: 220 }));
    }
    [fx, cell, tg, st].forEach(function (x) { x.addEventListener("input", draw); });
    el.append(LT.row(presetSel(pr, load)), LT.row(LT.field("Set cell formula", fx), LT.field("To value", tg)), LT.row(LT.field("By changing", cell), LT.field("Start value", st)), er, out);
    load(p);
  });
  /* ===== Word kinds ===== */
  /* formatting marks and default tab stops */
  LT.register("word-marks", function (el, cfg) {
    var ta = area(cfg.text || "", 6), show = h("input", { type: "checkbox", "aria-label": "Show formatting marks" }), out = h("div"), st = h("div");
    var stop = LT.slider("Default tab stop (inches)", 0.25, 1, 0.25, cfg.stop || 0.5, draw);
    show.checked = true; show.addEventListener("change", draw);
    ta.addEventListener("keydown", function (e) { if (e.key === "Tab") { e.preventDefault(); var s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "\t" + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 1; draw(); } });
    ta.addEventListener("input", draw);
    var PX = 56, CH = 0.085;
    function draw() {
      out.textContent = ""; st.textContent = "";
      var paras = ta.value.split("\n"), tabs = +stop.input.value, page = h("div.ax-doc", { style: { position: "relative", "overflow-x": "auto", "font-family": "var(--mono)", "font-size": "13px" } });
      var ruler = h("div", { style: { position: "relative", height: "18px", "border-bottom": "1px solid currentColor", "margin-bottom": "6px", "min-width": (6.5 * PX + 20) + "px" } });
      for (var q = 0; q <= 6.5; q += 0.5) ruler.appendChild(h("span", { style: { position: "absolute", left: q * PX + "px", "font-size": "10px", opacity: ".6" } }, q % 1 ? "\u2502" : String(q)));
      page.appendChild(ruler);
      var maxIn = 0;
      paras.forEach(function (p) {
        var line = h("div", { style: { position: "relative", height: "1.5em", "min-width": (6.5 * PX + 20) + "px" } }), x = 0, segs = p.split("\t");
        segs.forEach(function (sg, i) {
          if (i) { var nx = (Math.floor(x / tabs + 1e-9) + 1) * tabs; if (show.checked) line.appendChild(h("span.ax-mark", { style: { position: "absolute", left: x * PX + "px" } }, "\u2192")); x = nx; }
          var txt = show.checked ? sg.replace(/ /g, "\u00b7") : sg;
          line.appendChild(h("span", { style: { position: "absolute", left: x * PX + "px", "white-space": "pre" } }, txt)); x += sg.length * CH;
        });
        maxIn = Math.max(maxIn, x);
        if (show.checked) line.appendChild(h("span.ax-mark", { style: { position: "absolute", left: x * PX + 2 + "px" } }, "\u00b6"));
        page.appendChild(line);
      });
      out.appendChild(page);
      var t9 = paras.map(function (p) { var m = /^\t*/.exec(p)[0].length; return m; });
      st.append(LT.stats([["Paragraph marks (\u00b6)", paras.length], ["Spaces (\u00b7)", (ta.value.match(/ /g) || []).length], ["Tabs (\u2192)", (ta.value.match(/\t/g) || []).length], ["Start of line 1", fmtN(t9[0] * tabs) + " in"]]),
        LT.note("Every Enter makes one \u00b6. A tab jumps to the next stop, so " + (t9[0] || 9) + " tabs at the start of a line put the text " + fmtN((t9[0] || 9) * tabs) + " inches from the margin. Text widths here are approximate."));
    }
    el.append(LT.field("Type here (Tab and Enter work)", ta), LT.row(h("label", show, " Show/Hide \u00b6"), stop), out, st);
    draw();
  });
  /* styles: change the style once, every paragraph that uses it follows */
  var STY0 = { Title: { font: "Calibri Light", size: 28, color: "", bold: false, italic: false, after: 6, align: "left" }, "Heading 1": { font: "Calibri Light", size: 16, color: "var(--violet)", bold: false, italic: false, after: 4, align: "left" }, "Heading 2": { font: "Calibri Light", size: 13, color: "var(--violet)", bold: false, italic: false, after: 2, align: "left" }, Normal: { font: "Calibri", size: 11, color: "", bold: false, italic: false, after: 8, align: "left" } };
  LT.register("word-styles", function (el, cfg) {
    var sty = JSON.parse(JSON.stringify(STY0)), paras = JSON.parse(JSON.stringify(cfg.paras)), sel = 0, direct = h("input", { type: "checkbox" });
    var doc = h("div.ax-doc"), nav = h("div"), ed = h("div"), msg = h("div");
    function css(p) { var s = sty[p.style], o = p.own || {}; function g(k) { return o[k] != null ? o[k] : s[k]; } return { "font-family": g("font") + ",sans-serif", "font-size": g("size") * 1.25 + "px", color: g("color"), "font-weight": g("bold") ? "700" : "400", "font-style": g("italic") ? "italic" : "normal", "margin-bottom": g("after") + "px", "text-align": g("align"), "line-height": "1.3" }; }
    function draw() {
      doc.textContent = ""; nav.textContent = "";
      paras.forEach(function (p, i) { doc.appendChild(h("p" + (i === sel ? ".sel" : ""), { style: css(p), onclick: function () { sel = i; draw(); editor(); }, title: p.style }, p.text)); });
      var heads = paras.filter(function (p) { return /^Heading/.test(p.style); });
      nav.append(h("b", "Navigation pane / table of contents"), heads.length ? h("ul", heads.map(function (p) { return h("li", { style: { "margin-left": p.style === "Heading 2" ? "1.2em" : "0" } }, p.text); })) : LT.note("No headings yet: give a paragraph the Heading 1 style."));
    }
    function editor() {
      ed.textContent = ""; var p = paras[sel], useDirect = direct.checked, tgt = useDirect ? (p.own = p.own || {}) : sty[p.style], base = sty[p.style];
      function v(k) { return tgt[k] != null ? tgt[k] : base[k]; }
      function set(k, x) { tgt[k] = x; draw(); report(); }
      var styleSel = LT.select(Object.keys(sty), p.style, function () { p.style = styleSel.value; p.own = null; draw(); editor(); report(); }, "Style");
      var font = LT.select(["Calibri", "Calibri Light", "Cambria", "Georgia", "Arial", "Times New Roman", "Verdana"], v("font"), function () { set("font", font.value); }, "Font");
      var size = LT.input(v("size"), { type: "number", size: 3, min: 8, max: 40, label: "Size", on: function () { if (+size.value >= 8 && +size.value <= 40) set("size", +size.value); } });
      var col = LT.select([["", "Automatic"], ["var(--violet)", "Violet"], ["var(--teal)", "Teal"], ["var(--rose)", "Rose"], ["var(--accent)", "Accent"]], v("color"), function () { set("color", col.value); }, "Colour");
      var b = h("input", { type: "checkbox", "aria-label": "Bold" }); b.checked = v("bold"); b.addEventListener("change", function () { set("bold", b.checked); });
      var it = h("input", { type: "checkbox", "aria-label": "Italic" }); it.checked = v("italic"); it.addEventListener("change", function () { set("italic", it.checked); });
      var al = LT.select([["left", "Left"], ["center", "Centre"], ["right", "Right"], ["justify", "Justify"]], v("align"), function () { set("align", al.value); }, "Alignment");
      ed.append(LT.row(LT.field("Paragraph " + (sel + 1) + " style", styleSel)), LT.row(LT.field(useDirect ? "Font (this paragraph only)" : "Font of style " + p.style, font), LT.field("Size", size), LT.field("Colour", col), h("label", b, " Bold"), h("label", it, " Italic"), LT.field("Align", al)));
    }
    function report() {
      msg.textContent = ""; var counts = {}; paras.forEach(function (p) { counts[p.style] = (counts[p.style] || 0) + 1; });
      var hand = paras.filter(function (p) { return p.own && Object.keys(p.own).length; }).length;
      msg.append(LT.note(direct.checked ? "Direct formatting changes only the paragraph you clicked. " + hand + " paragraph(s) now have hand formatting that a style change will not reach." : "Changing a style changes every paragraph that uses it: " + Object.keys(counts).map(function (k) { return counts[k] + " \u00d7 " + k; }).join(", ") + "."));
    }
    direct.addEventListener("change", function () { editor(); report(); });
    el.append(LT.note("Click a paragraph, then change its style or the style's look."), h("label", direct, " Format this paragraph by hand instead (direct formatting)"), ed, h("div.lt-split", doc, nav), msg,
      LT.row(LT.btn("Reset", function () { sty = JSON.parse(JSON.stringify(STY0)); paras = JSON.parse(JSON.stringify(cfg.paras)); draw(); editor(); report(); })));
    draw(); editor(); report();
  });
  /* table builder with merge and split */
  LT.register("word-table", function (el, cfg) {
    var R, C, own, txt, a = null, b = null, er = LT.err(), out = h("div"), info = h("div");
    function reset() { R = cfg.rows; C = cfg.cols; own = []; txt = {}; for (var r = 0; r < R; r++) { own.push([]); for (var c = 0; c < C; c++) own[r].push(r * 100 + c); } (cfg.merges || []).forEach(function (m) { merge(m[0], m[1], m[2], m[3], true); }); Object.keys(cfg.text || {}).forEach(function (k) { txt[k] = cfg.text[k]; }); a = b = null; }
    function rectOf(id) { var r0 = 1e9, c0 = 1e9, r1 = -1, c1 = -1; for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) if (own[r][c] === id) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); } return [r0, c0, r1, c1]; }
    function merge(r0, c0, r1, c1, quiet) {
      var ids = {}; for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) ids[own[r][c]] = 1;
      for (var id in ids) { var q = rectOf(+id); if (q[0] < r0 || q[1] < c0 || q[2] > r1 || q[3] > c1) { if (!quiet) er.textContent = "Word can only merge a rectangle. Your selection cuts through an already merged cell: select all of it or split it first."; return false; } }
      var nid = own[r0][c0], parts = Object.keys(ids).map(Number).map(function (i) { return txt[i]; }).filter(Boolean);
      for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) own[r][c] = nid;
      if (parts.length) txt[nid] = parts.join("\n"); return true;
    }
    function sel() { if (!a) return null; var e = b || a; return [Math.min(a[0], e[0]), Math.min(a[1], e[1]), Math.max(a[0], e[0]), Math.max(a[1], e[1])]; }
    function inSel(r, c) { var s = sel(); return s && r >= s[0] && r <= s[2] && c >= s[1] && c <= s[3]; }
    function draw() {
      out.textContent = ""; var t = h("table.lt-tbl", { style: { "table-layout": "fixed" } }), seen = {}, cells = 0;
      for (var r = 0; r < R; r++) {
        var tr = h("tr");
        for (var c = 0; c < C; c++) {
          var id = own[r][c]; if (seen[id]) continue; seen[id] = 1; cells++;
          var q = rectOf(id);
          (function (r, c, id) {
            var td = h("td", { rowspan: q[2] - q[0] + 1, colspan: q[3] - q[1] + 1, style: { "white-space": "pre-wrap", "vertical-align": "middle", cursor: "pointer", outline: inSel(r, c) ? "2px solid var(--accent)" : "", "min-width": "3.5rem" } }, txt[id] || "\u00a0");
            td.addEventListener("click", function (e) { if (e.shiftKey && a) b = [q[2], q[3]]; else if (a && !b && !(a[0] === r && a[1] === c)) b = [q[2], q[3]]; else { a = [r, c]; b = null; } er.textContent = ""; draw(); });
            td.addEventListener("dblclick", function () { var v = window.prompt ? window.prompt("Cell text", txt[id] || "") : null; if (v != null) { txt[id] = v; draw(); } });
            tr.appendChild(td);
          })(r, c, id);
        }
        t.appendChild(tr);
      }
      out.appendChild(h("div.lt-tw", t));
      var s = sel(); info.textContent = "";
      info.append(LT.stats([["Grid", R + " rows \u00d7 " + C + " columns"], ["Cells after merging", cells], ["Selected", s ? (s[2] - s[0] + 1) + " \u00d7 " + (s[3] - s[1] + 1) : "none"]]));
    }
    el.append(LT.note("Click a cell, then click a second cell to select the rectangle between them. Double-click a cell to change its text."),
      LT.row(LT.btn("Merge cells", function () { var s = sel(); if (!s) { er.textContent = "Select cells first."; return; } if (merge(s[0], s[1], s[2], s[3])) { a = [s[0], s[1]]; b = null; } draw(); }, "primary"),
        LT.btn("Split cell", function () { if (!a) { er.textContent = "Click a merged cell first."; return; } var id = own[a[0]][a[1]], q = rectOf(id); for (var r = q[0]; r <= q[2]; r++) for (var c = q[1]; c <= q[3]; c++) own[r][c] = r * 100 + c + (r === q[0] && c === q[1] ? 0 : 0); own[q[0]][q[1]] = id; b = null; draw(); }),
        LT.btn("Insert row below", function () { var r = a ? rectOf(own[a[0]][a[1]])[2] : R - 1, row = []; for (var c = 0; c < C; c++) { var id = own[r][c], q = rectOf(id); row.push(q[2] > r ? id : 9000 + R * 10 + c); } own.splice(r + 1, 0, row); R++; draw(); }),
        LT.btn("Start again", function () { reset(); draw(); })), er, out, info);
    reset(); draw();
  });
  /* equation linear format to built-up maths */
  var EQS = { pi: "\u03c0", pm: "\u00b1", times: "\u00d7", div: "\u00f7", alpha: "\u03b1", beta: "\u03b2", theta: "\u03b8", infty: "\u221e", le: "\u2264", ge: "\u2265", ne: "\u2260", cdot: "\u22c5", Delta: "\u0394", sigma: "\u03c3", lambda: "\u03bb", mu: "\u03bc" };
  function eqParse(src) {
    var i = 0, s = src;
    function atom() {
      var c = s[i]; if (c == null) return null;
      if (c === "(") { i++; var e = seq(")"); if (s[i] !== ")") throw new Error("missing )"); i++; return { t: "grp", x: e }; }
      if (c === "\\") { var m = /^\\([A-Za-z]+)/.exec(s.slice(i)); if (!m) throw new Error("a \\ must be followed by a name such as \\pi"); i += m[0].length;
        if (m[1] === "sqrt") { while (s[i] === " ") i++; return { t: "sqrt", x: atom() }; }
        if (m[1] === "sum" || m[1] === "int") return { t: "big", v: m[1] === "sum" ? "\u2211" : "\u222b" };
        if (!EQS[m[1]]) throw new Error("unknown name \\" + m[1]); return { t: "sym", v: EQS[m[1]] }; }
      var mm = /^(\d+\.?\d*|[A-Za-z])/.exec(s.slice(i)); if (mm) { i += mm[0].length; return { t: /\d/.test(mm[0]) ? "num" : "var", v: mm[0] }; }
      i++; return { t: "op", v: c === "-" ? "\u2212" : c === "*" ? "\u2217" : c };
    }
    function script(base) {
      for (;;) { if (s[i] === "^" || s[i] === "_") { var k = s[i++]; var arg = atom(); if (!arg) throw new Error("^ or _ needs something after it"); base = { t: k === "^" ? "sup" : "sub", b: base, x: arg }; } else return base; }
    }
    function seq(end) {
      var list = [];
      while (i < s.length && s[i] !== end) {
        if (s[i] === " ") { i++; continue; }
        var a = script(atom());
        if (s[i] === "/" ) { i++; while (s[i] === " ") i++; var d = script(atom()); if (!d) throw new Error("/ needs a bottom part"); a = { t: "frac", n: a, d: d }; }
        list.push(a);
      }
      return list;
    }
    var out = seq(null); if (i < s.length) throw new Error("unexpected ) at position " + (i + 1)); return out;
  }
  function eqHTML(list) {
    function strip(n) { return n.t === "grp" ? n.x.map(one).join("") : one(n); }
    function one(n) {
      switch (n.t) {
        case "num": return n.v; case "var": return "<i>" + n.v + "</i>"; case "sym": case "op": return " " + LT.esc(n.v) + " ".replace(/ /g, n.t === "op" && /[=+\u2212<>\u00b1\u00d7]/.test(n.v) ? " " : "");
        case "big": return '<span style="font-size:1.6em;vertical-align:middle">' + n.v + "</span>";
        case "grp": return "(" + n.x.map(one).join("") + ")";
        case "sup": return one(n.b) + "<sup>" + strip(n.x) + "</sup>"; case "sub": return one(n.b) + "<sub>" + strip(n.x) + "</sub>";
        case "sqrt": return '\u221a<span style="border-top:1px solid currentColor;padding:0 2px">' + strip(n.x) + "</span>";
        case "frac": return '<span style="display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 3px"><span style="border-bottom:1px solid currentColor;padding:0 3px">' + strip(n.n) + '</span><span style="padding:0 3px">' + strip(n.d) + "</span></span>";
      }
      return "";
    }
    return list.map(one).join("");
  }
  lib.eqParse = eqParse; lib.eqHTML = eqHTML;
  LT.register("eq-linear", function (el, cfg) {
    var inp = LT.input(cfg.presets[0].src, { label: "Linear format" }), er = LT.err(), out = h("div.ax-doc", { style: { "font-family": "Cambria Math,Cambria,Georgia,serif", "font-size": "1.35rem", "text-align": "center", "min-height": "4rem", padding: "1rem" } });
    function draw() { er.textContent = ""; try { out.innerHTML = eqHTML(eqParse(inp.value)) || "&nbsp;"; } catch (e) { er.textContent = e.message; } }
    inp.addEventListener("input", draw);
    el.append(LT.row(presetSel(cfg.presets.map(function (p) { return { name: p.name, src: p.src }; }), function (p) { inp.value = p.src; draw(); }, "Equation")), LT.field("Type as in Word's equation box", inp), er, out,
      LT.note("<code>^</code> raises, <code>_</code> lowers, <code>/</code> makes a fraction of the parts next to it, and brackets group parts (the brackets round a top or bottom part disappear). Names such as <code>\\pi</code>, <code>\\pm</code>, <code>\\sqrt</code>, <code>\\sum</code>, <code>\\times</code> become symbols."));
    draw();
  });
  /* page setup: margins, orientation, columns, header and footer */
  LT.register("page-setup", function (el, cfg) {
    var MAR = { Normal: [1, 1, 1, 1], Narrow: [0.5, 0.5, 0.5, 0.5], Moderate: [1, 1, 0.75, 0.75], Wide: [1, 1, 2, 2] };
    var size = LT.select([["Letter", "Letter 8.5 \u00d7 11 in"], ["A4", "A4 8.27 \u00d7 11.69 in"]], "Letter", draw, "Paper"), orient = LT.select(["Portrait", "Landscape"], "Portrait", draw, "Orientation");
    var mar = LT.select(Object.keys(MAR), "Normal", draw, "Margins"), cols = LT.select(["1", "2", "3"], String(cfg.cols || 1), draw, "Columns"), sp = LT.input("0.5", { size: 3, label: "Column spacing (in)", on: draw });
    var hdr = LT.input(cfg.header || "AICT Lab", { label: "Header text", on: draw }), pages = LT.slider("Pages in the document", 1, 6, 1, 3, draw), out = h("div"), er = LT.err();
    function draw() {
      er.textContent = ""; out.textContent = "";
      var dims = size.value === "A4" ? [8.27, 11.69] : [8.5, 11], W = orient.value === "Landscape" ? dims[1] : dims[0], H = orient.value === "Landscape" ? dims[0] : dims[1];
      var m = MAR[mar.value], tw = W - m[2] - m[3], th = H - m[0] - m[1], n = +cols.value, g = +sp.value;
      if (!(g >= 0) || g > 2) { er.textContent = "Column spacing must be between 0 and 2 inches."; return; }
      var cw = (tw - (n - 1) * g) / n; if (cw <= 0.3) { er.textContent = "The columns do not fit: lower the spacing or the number of columns."; return; }
      var sc = 26, pg = h("div.ax-page", { style: { width: W * sc + "px", height: H * sc + "px" } });
      pg.appendChild(h("div", { style: { position: "absolute", left: m[2] * sc + "px", top: m[0] * sc * 0.35 + "px", "font-size": "9px", opacity: ".7" } }, hdr.value));
      for (var c = 0; c < n; c++) { var col = h("div", { style: { position: "absolute", left: (m[2] + c * (cw + g)) * sc + "px", top: m[0] * sc + "px", width: cw * sc + "px", height: th * sc + "px", background: "repeating-linear-gradient(transparent 0 6px,color-mix(in srgb,var(--ink) 18%,transparent) 6px 8px)", outline: "1px dashed color-mix(in srgb,var(--ink) 40%,transparent)" } }); pg.appendChild(col); }
      pg.appendChild(h("div", { style: { position: "absolute", left: 0, right: 0, bottom: m[1] * sc * 0.3 + "px", "text-align": "center", "font-size": "9px", opacity: ".7" } }, "Page 1 of " + pages.input.value));
      out.append(h("div.lt-tw", pg), LT.stats([["Page", fmtN(W) + " \u00d7 " + fmtN(H) + " in"], ["Text area", fmtN(+tw.toFixed(2)) + " \u00d7 " + fmtN(+th.toFixed(2)) + " in"], ["Each column", fmtN(+cw.toFixed(3)) + " in wide"]]),
        LT.note("Text width = page width \u2212 left margin \u2212 right margin. With " + n + " column" + (n > 1 ? "s" : "") + ": (" + fmtN(+tw.toFixed(2)) + " \u2212 " + (n - 1) + " \u00d7 " + g + ") \u00f7 " + n + " = " + fmtN(+cw.toFixed(3)) + " in. The header and the Page X of Y field repeat on every page of the section."));
    }
    el.append(LT.row(LT.field("Paper", size), LT.field("Orientation", orient), LT.field("Margins", mar)), LT.row(LT.field("Columns", cols), LT.field("Spacing (in)", sp), LT.field("Header", hdr), pages), er, out);
    draw();
  });
  /* ===== PowerPoint kinds ===== */
  var EFX = { "Fade": "axFade", "Fly In": "axFly", "Zoom": "axZoom", "Wipe": "axWipe", "Pulse": "axPulse", "Fade Out": "axOut" };
  function animTimes(items) {
    var clicks = [], cur = null, pS = 0, pE = 0;
    items.forEach(function (it, i) {
      if (it.trigger) return;
      var d = +it.delay || 0, du = Math.max(0.1, +it.dur || 0.5), s;
      if (it.start === "click" || !cur) { cur = { n: clicks.length + 1, items: [], end: 0 }; clicks.push(cur); s = d; }
      else s = (it.start === "with" ? pS : pE) + d;
      pS = s; pE = s + du; cur.items.push({ i: i, s: s, e: pE }); cur.end = Math.max(cur.end, pE);
    });
    return clicks;
  }
  lib.animTimes = animTimes;
  LT.register("ppt-anim", function (el, cfg) {
    var items = JSON.parse(JSON.stringify(cfg.items)), list = h("div"), tl = h("div"), slide = h("div.ax-slide"), msg = h("p.lt-note"), step = 0, timers = [];
    function drawList() {
      list.textContent = "";
      items.forEach(function (it, i) {
        var ef = LT.select(Object.keys(EFX), it.effect, function () { it.effect = ef.value; redo(); }, "Effect");
        var st = LT.select([["click", "On Click"], ["with", "With Previous"], ["after", "After Previous"]], it.start, function () { it.start = st.value; redo(); }, "Start");
        var dl = LT.input(it.delay || 0, { size: 3, type: "number", min: 0, step: 0.25, label: "Delay", on: function () { it.delay = Math.max(0, +dl.value || 0); redo(); } });
        var du = LT.input(it.dur || 0.5, { size: 3, type: "number", min: 0.1, step: 0.25, label: "Duration", on: function () { it.dur = Math.max(0.1, +du.value || 0.5); redo(); } });
        list.appendChild(h("div.lt-row", h("b", (i + 1) + ". " + it.obj), ef, st, h("small", "delay"), dl, h("small", "s"), du, it.trigger ? h("span.lt-pill", "trigger: " + it.trigger) : null,
          LT.btn("\u2191", function () { if (i) { items.splice(i - 1, 0, items.splice(i, 1)[0]); redo(); } })));
      });
    }
    function drawTL() {
      tl.textContent = ""; var cl = animTimes(items), rows = [];
      cl.forEach(function (c) { c.items.forEach(function (x) { rows.push({ c: c.n, it: items[x.i], s: x.s, e: x.e }); }); });
      var maxT = Math.max.apply(null, rows.map(function (r) { return r.e; }).concat([1])), S = LT.svg, W = 520, rowH = 22, svg = S("svg", { viewBox: "0 0 " + W + " " + (rows.length * rowH + 24), class: "lt-chart", role: "img", "aria-label": "Animation timeline" });
      rows.forEach(function (r, k) { var x0 = 150 + r.s / maxT * (W - 170), x1 = 150 + r.e / maxT * (W - 170), y = k * rowH + 4;
        svg.appendChild(S("text", { x: 4, y: y + 14, class: "lt-ax" }, "Click " + r.c + ": " + r.it.obj));
        svg.appendChild(S("rect", { x: x0, y: y + 3, width: Math.max(3, x1 - x0), height: rowH - 8, rx: 3, class: "lt-line s" + ((r.c - 1) % 4), style: "fill:currentColor;stroke:none;opacity:.6" })); });
      svg.appendChild(S("text", { x: W - 4, y: rows.length * rowH + 18, "text-anchor": "end", class: "lt-ax" }, "seconds after each click, longest " + fmtN(+maxT.toFixed(2))));
      tl.appendChild(svg);
      var trig = items.filter(function (x) { return x.trigger; });
      msg.textContent = "This slide needs " + cl.length + " click" + (cl.length === 1 ? "" : "s") + " to show everything" + (trig.length ? ", plus a click on the trigger shape for " + trig.map(function (x) { return x.obj; }).join(", ") : "") + ". With Previous starts at the same moment as the item before it; After Previous waits until it ends.";
    }
    function paint() {
      slide.textContent = ""; var cl = animTimes(items);
      items.forEach(function (it, i) {
        var box = h("div", { style: { left: (it.x || 8) + "%", top: (it.y || 10) + "%", width: (it.w || 40) + "%", padding: ".3rem .5rem", border: "1px solid currentColor", "border-radius": "6px", "font-size": ".85rem", background: "var(--paper)" } }, it.obj);
        var shownAt = null; cl.forEach(function (c) { c.items.forEach(function (x) { if (x.i === i) shownAt = c.n; }); });
        var entrance = it.effect !== "Fade Out" && it.effect !== "Pulse";
        if (it.trigger) { if (!it.fired) box.classList.add("hid"); }
        else if (entrance && (shownAt == null || shownAt > step)) box.classList.add("hid");
        if (!entrance && shownAt != null && shownAt <= step && it.effect === "Fade Out") box.classList.add("hid");
        box.dataset.i = i; slide.appendChild(box);
      });
      var trig = items.filter(function (x) { return x.trigger; })[0];
      if (trig) slide.appendChild(h("div", { style: { right: "3%", bottom: "5%", padding: ".2rem .5rem", border: "2px solid var(--accent)", "border-radius": "12px", cursor: "pointer", "font-size": ".8rem" }, onclick: function () { trig.fired = true; var e = slide.querySelector('[data-i="' + items.indexOf(trig) + '"]'); if (e) { e.classList.remove("hid"); e.style.animation = EFX[trig.effect] + " " + (trig.dur || 0.5) + "s both"; } } }, trig.trigger));
    }
    function clickOnce() {
      var cl = animTimes(items); if (step >= cl.length) { msg.textContent = "Everything has played: the next click would go to the next slide."; return; }
      step++; paint(); var c = cl[step - 1];
      c.items.forEach(function (x) { var e = slide.querySelector('[data-i="' + x.i + '"]'), it = items[x.i]; if (!e) return; e.classList.remove("hid"); e.style.animation = EFX[it.effect] + " " + (x.e - x.s) + "s " + x.s + "s both"; });
    }
    function redo() { step = 0; items.forEach(function (x) { x.fired = false; }); drawList(); drawTL(); paint(); }
    el.append(list, msg, tl, LT.row(LT.btn("Click (next animation)", clickOnce, "primary"), LT.btn("Start the slide again", redo)), slide);
    redo();
  });
  /* slide master: edit once, every layout follows (unless a slide was changed by hand) */
  LT.register("ppt-master", function (el, cfg) {
    var M = { font: "Calibri", color: "", logo: true, footer: "AICT Lab 6" }, own = false, out = h("div");
    var font = LT.select(["Calibri", "Georgia", "Verdana", "Times New Roman"], M.font, function () { M.font = font.value; draw(); }, "Master title font");
    var col = LT.select([["", "Automatic"], ["var(--violet)", "Violet"], ["var(--teal)", "Teal"], ["var(--rose)", "Rose"]], "", function () { M.color = col.value; draw(); }, "Master title colour");
    var logo = h("input", { type: "checkbox" }); logo.checked = true; logo.addEventListener("change", function () { M.logo = logo.checked; draw(); });
    var foot = LT.input(M.footer, { label: "Footer", on: function () { M.footer = foot.value; draw(); } });
    var hand = h("input", { type: "checkbox" }); hand.addEventListener("change", function () { own = hand.checked; draw(); });
    var slides = cfg.slides || [{ layout: "Title Slide", title: "Lab 6", body: "PowerPoint" }, { layout: "Title and Content", title: "Agenda", body: "Masters \u2022 Animations \u2022 Transitions" }, { layout: "Title and Content", title: "Summary", body: "Edit the master once" }];
    function draw() {
      out.textContent = ""; var row = h("div.lt-row");
      slides.forEach(function (s, i) {
        var mine = own && i === 1, sl = h("div.ax-slide", { style: { width: "200px", "font-family": M.font + ",sans-serif" } });
        sl.appendChild(h("div", { style: { left: "6%", top: s.layout === "Title Slide" ? "30%" : "6%", right: "6%", "font-size": s.layout === "Title Slide" ? "1.1rem" : ".9rem", "font-weight": "700", color: mine ? "var(--rose)" : M.color, "font-family": mine ? "Comic Sans MS,cursive" : "" } }, s.title));
        sl.appendChild(h("div", { style: { left: "6%", top: s.layout === "Title Slide" ? "55%" : "32%", right: "6%", "font-size": ".7rem" } }, s.body));
        if (M.logo) sl.appendChild(h("div", { style: { right: "4%", top: "4%", "font-size": ".6rem", border: "1px solid currentColor", padding: "0 3px", "border-radius": "3px" } }, "LOGO"));
        sl.appendChild(h("div", { style: { left: "6%", bottom: "4%", "font-size": ".55rem", opacity: ".7" } }, M.footer));
        row.appendChild(h("div", h("small", "Slide " + (i + 1) + ": " + s.layout + (mine ? " (title changed by hand)" : "")), sl));
      });
      out.append(row, LT.note(own ? "Slide 2's title was formatted by hand, so it no longer follows the master's font and colour. Home > Reset puts it back on the master's formatting." : "All slides take their title font, colour, logo and footer from the slide master, so one change on the master updates every slide."));
    }
    el.append(LT.row(LT.field("Title font (master)", font), LT.field("Title colour (master)", col), h("label", logo, " Logo on master"), LT.field("Footer", foot)), h("label", hand, " Format slide 2's title by hand"), out);
    draw();
  });
  /* ===== AI kinds ===== */
  /* a toy next-word predictor built from bigram counts */
  function bigrams(text) {
    var w = text.toLowerCase().replace(/[^a-z0-9' .]/g, " ").replace(/\./g, " . ").split(/\s+/).filter(Boolean), m = {};
    for (var i = 0; i + 1 < w.length; i++) { var a = w[i], b = w[i + 1]; (m[a] = m[a] || {})[b] = (m[a][b] || 0) + 1; }
    return m;
  }
  function nextProbs(m, word, temp) {
    var c = m[word] || {}, ks = Object.keys(c); if (!ks.length) return [];
    var ws = ks.map(function (k) { return Math.pow(c[k], 1 / Math.max(0.05, temp)); }), tot = ws.reduce(function (s, x) { return s + x; }, 0);
    return ks.map(function (k, i) { return [k, ws[i] / tot, c[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  lib.bigrams = bigrams; lib.nextProbs = nextProbs;
  LT.register("next-word", function (el, cfg) {
    var corp = area(cfg.corpus, 5), pr = LT.input(cfg.prompt || "the", { label: "Start text" }), out = h("div"), gen = h("div.ax-con"), seed = 1;
    var temp = LT.slider("Temperature", 0.1, 2, 0.1, cfg.temp || 1, draw, function (v) { return v.toFixed(1); });
    function draw() {
      out.textContent = ""; var m = bigrams(corp.value), words = pr.value.toLowerCase().trim().split(/\s+/), last = words[words.length - 1] || "";
      var p = nextProbs(m, last, +temp.input.value);
      out.append(LT.note("Words seen after <b>" + LT.esc(last) + "</b> in the training text, turned into chances:"), p.length ? LT.bars(p.slice(0, 8).map(function (x) { return [LT.esc(x[0]) + " <small>(" + x[2] + "\u00d7)</small>", x[1] * 100]; }), { max: 100, fmt: function (v) { return v.toFixed(0) + "%"; } }) : h("p.lt-errmsg", "The model never saw a word after \u201c" + last + "\u201d, so it has nothing to predict. Real models avoid this by learning from billions of words."));
    }
    function generate() {
      var m = bigrams(corp.value), r = LT.rng(seed++ * 7919), words = pr.value.trim().split(/\s+/).filter(Boolean), t = +temp.input.value;
      for (var i = 0; i < 12; i++) { var p = nextProbs(m, (words[words.length - 1] || "").toLowerCase(), t); if (!p.length) break; var u = r(), acc = 0, pick = p[p.length - 1][0]; for (var k = 0; k < p.length; k++) { acc += p[k][1]; if (u < acc) { pick = p[k][0]; break; } } words.push(pick); }
      gen.textContent = words.join(" ").replace(/ \./g, ".");
    }
    [corp, pr].forEach(function (x) { x.addEventListener("input", draw); });
    el.append(LT.field("Training text (edit it)", corp), LT.row(LT.field("Start text", pr), temp), out, LT.row(LT.btn("Generate 12 words", generate, "primary")), gen,
      LT.note("Low temperature almost always picks the most likely word; high temperature spreads the chances out, so the text gets more varied and less sensible. The model only knows which words follow which: it has no idea whether a sentence is true."));
    draw();
  });
  /* sort items into categories, then check */
  LT.register("sorter", function (el, cfg) {
    var items = LT.shuffle(cfg.items, LT.rng(cfg.seed || 5)), picks = items.map(function () { return cfg.cols.map(function () { return ""; }); }), out = h("div"), score = h("div");
    function draw(check) {
      out.textContent = ""; var right = 0, total = 0;
      items.forEach(function (it, i) {
        var row = h("div.lt-row", { style: { "align-items": "flex-start", "border-bottom": "1px solid var(--line)", padding: ".3rem 0" } }, h("span", { style: { flex: "1 1 14rem" }, html: it.text }));
        cfg.cols.forEach(function (c, j) {
          var s = LT.select([["", "(" + c.name + ")"]].concat(c.opts), picks[i][j], function () { picks[i][j] = s.value; }, c.name + " for item " + (i + 1));
          if (check) { total++; var ok = picks[i][j] === it.ans[j]; if (ok) right++; s.style.outline = "2px solid " + (ok ? "var(--teal)" : "var(--rose)"); }
          row.appendChild(s);
        });
        out.appendChild(row);
        if (check) out.appendChild(h("p.lt-note", { html: "<b>" + cfg.cols.map(function (c, j) { return it.ans[j]; }).join(", ") + ".</b> " + it.why }));
      });
      score.textContent = check ? "Score: " + right + " of " + total : "";
    }
    el.append(cfg.intro ? LT.note(cfg.intro) : null, out, LT.row(LT.btn("Check my answers", function () { draw(true); }, "primary"), LT.btn("Clear", function () { picks = items.map(function () { return cfg.cols.map(function () { return ""; }); }); draw(false); })), score);
    draw(false);
  });
})();
