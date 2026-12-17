/* aict-code.js: Applications of ICT tools for pseudo-code, flowcharts and first C++ programs.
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
  /* ===== pseudo-code and small C++ programs: parse, run, trace ===== */
  var OPS = ["<<", ">>", "<=", ">=", "==", "!=", "<>", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "<-", ":=", "\u2190", "\u2264", "\u2265", "\u2260"];
  function lex(src, cpp) {
    var out = [], i = 0, ln = 0, n = src.length;
    while (i < n) {
      var c = src[i];
      if (c === "\n") { ln++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (src.substr(i, 2) === "//") { while (i < n && src[i] !== "\n") i++; continue; }
      if (cpp && src.substr(i, 2) === "/*") { var e = src.indexOf("*/", i + 2); if (e < 0) e = n; ln += (src.slice(i, e).match(/\n/g) || []).length; i = e + 2; continue; }
      if (cpp && c === "#") { var j = src.indexOf("\n", i); if (j < 0) j = n; out.push({ k: "pp", v: src.slice(i, j).trim(), ln: ln }); i = j; continue; }
      if (c === '"' || (c === "'" && !cpp) || (c === "'" && cpp)) {
        var q = c, s = "", k = i + 1;
        while (k < n && src[k] !== q && src[k] !== "\n") { if (src[k] === "\\" && cpp) { k++; s += { n: "\n", t: "\t", "\\": "\\", '"': '"', "'": "'", "0": "\0" }[src[k]] || src[k]; } else s += src[k]; k++; }
        if (src[k] !== q) throw err(ln, "missing closing " + q);
        out.push({ k: cpp && q === "'" ? "chr" : "str", v: s, ln: ln }); i = k + 1; continue;
      }
      var m = /^(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?[fF]?/.exec(src.slice(i, i + 40));
      if (m && /\d|\./.test(c) && (c !== "." || /\d/.test(src[i + 1]))) { out.push({ k: "num", v: +m[0].replace(/f$/i, ""), dbl: /[.eE]/.test(m[0]), ln: ln }); i += m[0].length; continue; }
      m = /^[A-Za-z_]\w*/.exec(src.slice(i, i + 60));
      if (m) { out.push({ k: "id", v: m[0], ln: ln }); i += m[0].length; continue; }
      var op = null; for (var o = 0; o < OPS.length; o++) if (src.substr(i, OPS[o].length) === OPS[o]) { op = OPS[o]; break; }
      if (!op) op = c;
      if (!/^[-+*\/%^&!<>=(){};,.:\[\]|?~\u2190\u2264\u2265\u2260]+$/.test(op)) throw err(ln, "stray " + op + " in program");
      out.push({ k: "op", v: { "\u2190": "<-", "\u2264": "<=", "\u2265": ">=", "\u2260": "<>" }[op] || op, ln: ln }); i += op.length;
    }
    return out;
  }
  function err(ln, msg, kind) { var e = new Error(msg); e.ln = ln; e.kind = kind || "syntax"; return e; }
  var CTYPES = { int: "int", double: "double", float: "float", char: "char", bool: "bool", string: "str", long: "int", short: "int" };
  var PTYPES = { integer: "int", int: "int", real: "double", float: "double", double: "double", string: "str", boolean: "bool", bool: "bool", char: "char" };
  var SIZES = { char: 1, bool: 1, short: 2, int: 4, long: 8, float: 4, double: 8 };
  var MATH = { sqrt: Math.sqrt, abs: Math.abs, fabs: Math.abs, pow: Math.pow, exp: Math.exp, log: Math.log, log10: Math.log10, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, floor: Math.floor, ceil: Math.ceil, round: Math.round, int: Math.trunc };
  /* expression parser over a token array; P = {t, i, cpp} */
  function pExpr(P) {
    var t = P.t, cpp = P.cpp;
    function pk(v) { var x = t[P.i]; return x && (x.k === "op" || (!cpp && x.k === "id")) && (cpp ? x.v === v : String(x.v).toUpperCase() === v); }
    function eat(v) { if (pk(v)) { P.i++; return true; } return false; }
    function lnow() { return (t[P.i] || t[t.length - 1] || { ln: 0 }).ln; }
    function B(op, l, r, sym) { return { t: "bin", op: op, l: l, r: r, sym: sym || op }; }
    function or() { var l = and(); for (;;) { if (eat("||")) l = B("||", l, and(), "||"); else if (!cpp && eat("OR")) l = B("||", l, and(), "OR"); else return l; } }
    function and() { var l = not(); for (;;) { if (eat("&&")) l = B("&&", l, not(), "&&"); else if (!cpp && eat("AND")) l = B("&&", l, not(), "AND"); else return l; } }
    function not() { if (!cpp && eat("NOT")) return { t: "un", op: "!", x: not(), sym: "NOT " }; return cmp(); }
    function cmp() {
      var l = cat(), x = t[P.i];
      if (x && x.k === "op" && /^(==|!=|<>|=|<|>|<=|>=)$/.test(x.v)) {
        if (cpp && x.v === "=") throw err(x.ln, "= stores a value; use == to compare");
        if (cpp && x.v === "<>") throw err(x.ln, "<> is not a C++ operator; use !=");
        P.i++; var op = { "=": "==", "<>": "!=" }[x.v] || x.v; return B(op, l, cat(), x.v);
      }
      return l;
    }
    function cat() { var l = add(); while (!cpp && eat("&")) l = B("&", l, add(), "&"); return l; }
    function add() { var l = mul(); for (;;) { if (eat("+")) l = B("+", l, mul()); else if (eat("-")) l = B("-", l, mul()); else return l; } }
    function mul() { var l = pw(); for (;;) {
      if (eat("*")) l = B("*", l, pw()); else if (eat("/")) l = B("/", l, pw()); else if (eat("%")) l = B("%", l, pw(), "%");
      else if (!cpp && eat("MOD")) l = B("%", l, pw(), "MOD"); else if (!cpp && eat("DIV")) l = B("div", l, pw(), "DIV"); else return l; } }
    function pw() { var b = un(); if (!cpp && eat("^")) return B("^", b, pw(), "^"); return b; }
    function un() { if (eat("-")) return { t: "un", op: "-", x: un(), sym: "-" }; if (eat("+")) return un(); if (cpp && eat("!")) return { t: "un", op: "!", x: un(), sym: "!" }; return prim(); }
    function prim() {
      var x = t[P.i++]; if (!x) throw err(lnow(), "the expression ends too early");
      if (x.k === "num") return { t: "num", v: x.v, ty: x.dbl ? "double" : "int" };
      if (x.k === "str") return { t: "str", v: x.v }; if (x.k === "chr") return { t: "chr", v: x.v };
      if (x.k === "op" && x.v === "(") {
        if (cpp && t[P.i] && t[P.i].k === "id" && CTYPES[t[P.i].v] && t[P.i + 1] && t[P.i + 1].v === ")") { var ty = t[P.i].v; P.i += 2; return { t: "cast", ty: ty, x: un() }; }
        var e = or(); if (!eat(")")) throw err(x.ln, "missing )"); return { t: "par", x: e };
      }
      if (x.k === "id") {
        var low = x.v.toLowerCase();
        if (cpp ? (x.v === "true" || x.v === "false") : (low === "true" || low === "false")) return { t: "bool", v: low === "true" };
        if (cpp && x.v === "sizeof") { if (!eat("(")) throw err(x.ln, "sizeof needs ( )"); var tn = t[P.i++]; if (!eat(")")) throw err(x.ln, "missing )"); return { t: "num", v: SIZES[tn.v] || 0, ty: "int", src: "sizeof(" + tn.v + ")" }; }
        if (cpp && x.v === "static_cast") { eat("<"); var st = t[P.i++].v; eat(">"); eat("("); var se = or(); if (!eat(")")) throw err(x.ln, "missing )"); return { t: "cast", ty: st, x: se }; }
        if (pk("(")) { P.i++; var args = []; if (!pk(")")) { args.push(or()); while (eat(",")) args.push(or()); } if (!eat(")")) throw err(x.ln, "missing ) after the arguments of " + x.v); return { t: "call", name: x.v, args: args }; }
        if (!cpp && /^(AND|OR|NOT|MOD|DIV|THEN|DO|TO|STEP)$/i.test(x.v)) throw err(x.ln, x.v + " is in the wrong place");
        return { t: "var", name: x.v };
      }
      throw err(x.ln, "unexpected " + x.v);
    }
    return or();
  }
  /* ---------- pseudo-code front end (line based) ---------- */
  function parsePseudo(src) {
    var lines = src.split("\n"), prog = [], stack = [{ body: prog }], id = 0, decl = {};
    function top() { return stack[stack.length - 1]; }
    function ex(s, ln) { var t; try { t = lex(s, false); } catch (e) { e.ln = ln; throw e; } t.forEach(function (x) { x.ln = ln; }); var P = { t: t, i: 0, cpp: false }; var e = pExpr(P); if (P.i < t.length) throw err(ln, "I do not understand: " + t[P.i].v); return e; }
    function add(n) { n.id = ++id; top().body.push(n); return n; }
    function splitTop(s) { var parts = [], d = 0, q = false, cur = ""; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === '"') q = !q; if (!q && c === "(") d++; if (!q && c === ")") d--; if (!q && d === 0 && c === ",") { parts.push(cur); cur = ""; } else cur += c; } parts.push(cur); return parts.map(function (x) { return x.trim(); }).filter(Boolean); }
    lines.forEach(function (raw, ln) {
      var s = raw.replace(/\/\/.*$/, "").replace(/\s+$/, "").replace(/^\s+/, ""), m; if (!s) return;
      var u = s.toUpperCase();
      if (/^(START|BEGIN|END|STOP|MAIN|END MAIN)$/.test(u)) { if (/^END/.test(u)) prog.endLn = ln; else prog.startLn = ln; return; }
      if ((m = /^DECLARE\s+(\w+)\s+(.+)$/i.exec(s))) {
        var ty = PTYPES[m[1].toLowerCase()]; if (!ty) throw err(ln, "unknown type " + m[1] + " (use Integer, Real, String or Boolean)");
        var names = m[2].split(",").map(function (x) { return x.trim(); });
        names.forEach(function (nm) { if (!/^[A-Za-z_]\w*$/.test(nm)) throw err(ln, "bad variable name " + nm); decl[nm] = ty; });
        add({ t: "dec", ln: ln, ty: ty, tyName: m[1], names: names.map(function (nm) { return { name: nm }; }), src: s }); return;
      }
      if ((m = /^(INPUT|READ|GET)\s+(.+)$/i.exec(s))) { add({ t: "in", ln: ln, names: m[2].split(",").map(function (x) { x = x.trim(); if (!/^[A-Za-z_]\w*$/.test(x)) throw err(ln, "INPUT needs variable names, not " + x); return x; }), src: s }); return; }
      if ((m = /^(OUTPUT|DISPLAY|PRINT|WRITE)\s+(.+)$/i.exec(s))) { add({ t: "out", ln: ln, items: splitTop(m[2]).map(function (p) { return ex(p, ln); }), sep: " ", nl: true, src: s }); return; }
      if ((m = /^ELSE\s*IF\s+(.+?)(\s+THEN)?$/i.exec(s))) { var f = top(); if (f.t !== "if" || f.inElse) throw err(ln, "ELSE IF without IF"); var arm = { cond: ex(m[1], ln), body: [], ln: ln }; f.node.arms.push(arm); f.body = arm.body; return; }
      if (/^ELSE$/i.test(s)) { var g = top(); if (g.t !== "if" || g.inElse) throw err(ln, "ELSE without IF"); g.inElse = true; g.node.els = []; g.node.elsLn = ln; g.body = g.node.els; return; }
      if (/^END\s*IF$/i.test(s)) { if (top().t !== "if") throw err(ln, "END IF without IF"); top().node.endLn = ln; stack.pop(); return; }
      if ((m = /^IF\s+(.+?)(\s+THEN)?$/i.exec(s))) { var n = add({ t: "if", ln: ln, arms: [{ cond: ex(m[1], ln), body: [], ln: ln }], els: null }); stack.push({ t: "if", node: n, body: n.arms[0].body }); return; }
      if ((m = /^WHILE\s+(.+?)(\s+DO)?$/i.exec(s))) { var w = add({ t: "while", ln: ln, cond: ex(m[1], ln), body: [] }); stack.push({ t: "while", node: w, body: w.body }); return; }
      if (/^END\s*WHILE$/i.test(s)) { if (top().t !== "while") throw err(ln, "END WHILE without WHILE"); top().node.endLn = ln; stack.pop(); return; }
      if ((m = /^FOR\s+(\w+)\s*(?:=|<-|\u2190|:=)\s*(.+?)\s+TO\s+(.+?)(?:\s+STEP\s+(.+?))?(?:\s+DO)?$/i.exec(s))) {
        var v = m[1], st = m[4] ? ex(m[4], ln) : { t: "num", v: 1, ty: "int" }, neg = st.t === "un" && st.op === "-";
        var fn = add({ t: "for", ln: ln, v: v, from: ex(m[2], ln), to: ex(m[3], ln), step: st, body: [], src: s });
        fn.init = { t: "set", name: v, e: fn.from, ln: ln }; fn.cond = { t: "bin", op: neg ? ">=" : "<=", sym: neg ? ">=" : "<=", l: { t: "var", name: v }, r: fn.to };
        fn.upd = { t: "set", name: v, e: { t: "bin", op: "+", sym: "+", l: { t: "var", name: v }, r: st }, ln: ln };
        stack.push({ t: "for", node: fn, body: fn.body }); return;
      }
      if (/^(END\s*FOR|NEXT(\s+\w+)?)$/i.test(s)) { if (top().t !== "for") throw err(ln, "END FOR without FOR"); top().node.endLn = ln; stack.pop(); return; }
      if ((m = /^(?:SET\s+)?(\w+)\s+TO\s+(.+)$/i.exec(s)) && /^SET\s/i.test(s)) { add({ t: "set", ln: ln, name: m[1], e: ex(m[2], ln), src: s }); return; }
      if ((m = /^(?:ASSIGN\s+|SET\s+|LET\s+)?([A-Za-z_]\w*)\s*(?:<-|\u2190|:=|=)\s*(.+)$/i.exec(s))) { add({ t: "set", ln: ln, name: m[1], e: ex(m[2], ln), src: s }); return; }
      throw err(ln, "I do not understand this line: " + s);
    });
    if (stack.length > 1) { var o = top(); throw err(o.node.ln, (o.t === "if" ? "IF" : o.t === "while" ? "WHILE" : "FOR") + " has no END " + o.t.toUpperCase()); }
    prog.decl = decl; prog.lang = "pseudo"; return prog;
  }
  /* ---------- C++ front end (the subset used in these labs) ---------- */
  function parseCpp(src) {
    var t = lex(src, true), P = { t: t, i: 0, cpp: true }, id = 0, inc = {}, hasMain = false, mainName = null, decl = {};
    t.filter(function (x) { return x.k === "pp"; }).forEach(function (x) { var m = /#\s*include\s*<(\w+)>/.exec(x.v); if (m) inc[m[1]] = 1; else throw err(x.ln, "unknown line " + x.v); });
    t = P.t = t.filter(function (x) { return x.k !== "pp"; });
    function pk(v, k) { var x = t[P.i]; return x && x.v === v && (!k || x.k === k); }
    function eat(v) { if (pk(v)) { P.i++; return true; } return false; }
    function need(v, what) { if (!eat(v)) { var x = t[P.i] || t[P.i - 1]; var at = t[P.i] ? t[P.i] : null; throw err(at ? at.ln : x.ln, "expected '" + v + "'" + (at ? " before '" + at.v + "'" : " at end of input") + (v === ";" && at && at.ln !== t[P.i - 1].ln ? " (the ; is missing at the end of line " + (t[P.i - 1].ln + 1) + ")" : "") + (what ? " " + what : "")); } }
    function E() { return pExpr(P); }
    eat("using") && (need("namespace"), need("std"), need(";"));
    var progStart = t[P.i];
    if (pk("void") && t[P.i + 1] && t[P.i + 1].v === "main") throw err(t[P.i].ln, "'::main' must return 'int'");
    if (!eat("int")) throw err(progStart ? progStart.ln : 0, "expected int main()");
    var mn = t[P.i++]; mainName = mn && mn.v; need("("); need(")");
    if (mainName !== "main") throw err(mn.ln, "undefined reference to `main' (the function is called " + mainName + ")", "link");
    var startLn = mn.ln; need("{");
    function block() { var list = []; while (!pk("}")) { if (P.i >= t.length) throw err(t[t.length - 1].ln, "expected '}' at end of input"); stmt(list); } P.i++; return list; }
    function body() { if (eat("{")) return block(); var l = []; stmt(l); return l; }
    function simple(list, endTok) {
      var x = t[P.i], ln = x.ln, n;
      var isConst = false; if (pk("const")) { isConst = true; P.i++; x = t[P.i]; }
      if (x.k === "id" && CTYPES[x.v] && !(t[P.i + 1] && t[P.i + 1].v === "(")) {
        var ty = x.v; P.i++; while (pk("long") || pk("int")) P.i++;
        var names = [];
        do { var nm = t[P.i++]; if (!nm || nm.k !== "id") throw err(ln, "expected a variable name"); var init = null; if (eat("=")) init = E(); else if (isConst) throw err(ln, "uninitialized 'const " + nm.v + "'"); names.push({ name: nm.v, init: init, cst: isConst }); decl[nm.v] = CTYPES[ty]; } while (eat(","));
        n = { t: "dec", ty: CTYPES[ty], tyName: (isConst ? "const " : "") + ty, names: names, cst: isConst };
      } else if (x.v === "cout") {
        P.i++; var items = [];
        while (eat("<<")) { if (pk("endl")) { P.i++; items.push({ nl: 1 }); } else if (pk("boolalpha") || pk("fixed") || pk("noboolalpha")) items.push({ man: t[P.i++].v });
          else if (pk("setprecision")) { P.i += 2; items.push({ man: "prec", e: E() }); need(")"); } else items.push({ e: pShift() }); }
        n = { t: "out", items: items, cpp: true };
      } else if (x.v === "cin") {
        P.i++; var vs = []; while (eat(">>")) { var vn = t[P.i++]; if (!vn || vn.k !== "id") throw err(ln, "cin >> needs a variable"); vs.push(vn.v); }
        if (!vs.length) throw err(ln, "cin needs >> and a variable");
        n = { t: "in", names: vs };
      } else if (x.v === "getline") { P.i++; need("("); need("cin"); need(","); var gv = t[P.i++].v; need(")"); n = { t: "in", names: [gv], line: true };
      } else if (x.k === "id" && (pk("++", "op") || (t[P.i + 1] && /^(\+\+|--)$/.test(t[P.i + 1].v)))) {
        var vv = x.v, op = t[P.i + 1].v; P.i += 2; n = { t: "set", name: vv, e: { t: "bin", op: op[0], sym: op[0], l: { t: "var", name: vv }, r: { t: "num", v: 1, ty: "int" } }, src: vv + op };
      } else if (x.k === "op" && /^(\+\+|--)$/.test(x.v)) { var v2 = t[P.i + 1].v; P.i += 2; n = { t: "set", name: v2, e: { t: "bin", op: x.v[0], sym: x.v[0], l: { t: "var", name: v2 }, r: { t: "num", v: 1, ty: "int" } }, src: x.v + v2 };
      } else if (x.k === "id" && t[P.i + 1] && /^([-+*\/%]?=)$/.test(t[P.i + 1].v)) {
        var an = x.v, aop = t[P.i + 1].v; P.i += 2; var rhs = E();
        n = { t: "set", name: an, e: aop === "=" ? rhs : { t: "bin", op: aop[0], sym: aop[0], l: { t: "var", name: an }, r: { t: "par", x: rhs } } };
      } else if (x.k === "id" && !(t[P.i + 1] && t[P.i + 1].v === "(") && !CTYPES[x.v] && !/^(if|while|for|else|return)$/.test(x.v)) {
        throw err(ln, "'" + x.v + "' does not name a type, or a statement is missing");
      } else { n = { t: "expr", e: E() }; }
      n.ln = ln; n.id = ++id; list.push(n); if (endTok !== false) need(";"); return n;
    }
    function pShift() { var e = pExpr(P); return e; }
    function stmt(list) {
      var x = t[P.i], ln = x.ln;
      if (eat(";")) return;
      if (pk("{")) { P.i++; block().forEach(function (s) { list.push(s); }); return; }
      if (pk("return")) { P.i++; if (!pk(";")) E(); need(";"); list.push({ t: "ret", ln: ln, id: ++id }); return; }
      if (pk("if")) {
        P.i++; need("("); var n = { t: "if", ln: ln, id: ++id, arms: [], els: null }; var c = E(); need(")"); n.arms.push({ cond: c, body: body(), ln: ln });
        while (pk("else")) { var el = t[P.i].ln; P.i++; if (pk("if")) { var l2 = t[P.i].ln; P.i++; need("("); var c2 = E(); need(")"); n.arms.push({ cond: c2, body: body(), ln: l2 }); } else { n.elsLn = el; n.els = body(); break; } }
        list.push(n); return;
      }
      if (pk("while")) { P.i++; need("("); var w = { t: "while", ln: ln, id: ++id, cond: E() }; need(")"); w.body = body(); list.push(w); return; }
      if (pk("for")) {
        P.i++; need("("); var tmp = []; var f = { t: "for", ln: ln, id: ++id };
        if (!pk(";")) simple(tmp, false); need(";"); f.init = tmp[0]; if (f.init && f.init.t === "dec") { var d = f.init; f.v = d.names[0].name; f.init = { t: "set", name: f.v, e: d.names[0].init, ln: ln, dec: d.ty }; } else if (f.init) f.v = f.init.name;
        f.cond = pk(";") ? { t: "bool", v: true } : E(); need(";");
        var u = []; if (!pk(")")) simple(u, false); f.upd = u[0]; need(")"); f.body = body();
        f.src = "for"; list.push(f); return;
      }
      if (pk("else")) throw err(ln, "'else' without a previous 'if'");
      simple(list);
    }
    var prog = block();
    if (P.i < t.length) throw err(t[P.i].ln, "unexpected " + t[P.i].v + " after the end of main");
    prog.startLn = startLn; prog.inc = inc; prog.decl = decl; prog.lang = "cpp";
    /* static checks a compiler would do */
    var known = {}, cons = {};
    function chkE(e, ln) { if (!e) return; if (e.t === "var" && !known[e.name]) { if (e.name === "endl" || e.name === "cout" || e.name === "cin") throw err(ln, "'" + e.name + "' cannot be used here"); throw err(ln, "'" + e.name + "' was not declared in this scope"); }
      if (e.t === "call" && !MATH[e.name]) throw err(ln, "'" + e.name + "' was not declared in this scope"); ["x", "l", "r"].forEach(function (k) { chkE(e[k], ln); }); (e.args || []).forEach(function (a) { chkE(a, ln); }); }
    function chk(list) { list.forEach(function (s) {
      if (s.t === "dec") s.names.forEach(function (d) { chkE(d.init, s.ln); known[d.name] = s.ty; if (d.cst) cons[d.name] = 1; });
      if (s.t === "out") { if (!inc.iostream) throw err(s.ln, "'cout' was not declared in this scope (add #include <iostream>)"); s.items.forEach(function (it) { chkE(it.e, s.ln); }); }
      if (s.t === "in") { if (!inc.iostream) throw err(s.ln, "'cin' was not declared in this scope (add #include <iostream>)"); s.names.forEach(function (v) { chkE({ t: "var", name: v }, s.ln); if (cons[v]) throw err(s.ln, "cin cannot store into the constant '" + v + "'"); }); }
      if (s.t === "set") { chkE({ t: "var", name: s.name }, s.ln); chkE(s.e, s.ln); if (cons[s.name]) throw err(s.ln, "assignment of read-only variable '" + s.name + "'"); }
      if (s.t === "expr") chkE(s.e, s.ln);
      if (s.t === "if") { s.arms.forEach(function (a) { chkE(a.cond, a.ln); chk(a.body); }); if (s.els) chk(s.els); }
      if (s.t === "while") { chkE(s.cond, s.ln); chk(s.body); }
      if (s.t === "for") { if (s.init && s.init.dec) known[s.v] = s.init.dec; if (s.init) { chkE({ t: "var", name: s.init.name }, s.ln); chkE(s.init.e, s.ln); } chkE(s.cond, s.ln); if (s.upd) chkE(s.upd.e, s.ln); chk(s.body); }
    }); }
    chk(prog);
    return prog;
  }
  /* ---------- values ---------- */
  function fmtG(x, prec) {
    prec = prec || 6;
    if (x !== x) return "nan"; if (!isFinite(x)) return x > 0 ? "inf" : "-inf"; if (x === 0) return "0";
    var e = +x.toExponential(prec - 1).split("e")[1];
    if (e < -4 || e >= prec) { var p = x.toExponential(prec - 1).split("e"); var mant = p[0].indexOf(".") >= 0 ? p[0].replace(/0+$/, "").replace(/\.$/, "") : p[0]; var ex2 = +p[1]; return mant + "e" + (ex2 < 0 ? "-" : "+") + (Math.abs(ex2) < 10 ? "0" : "") + Math.abs(ex2); }
    var s = x.toFixed(Math.max(0, prec - 1 - e)); if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, ""); return s;
  }
  function show(v, o) {
    o = o || {};
    if (v.ty === "str") return v.v; if (v.ty === "char") return String.fromCharCode(v.v);
    if (v.ty === "bool") return o.alpha || o.pseudo ? (v.v ? (o.pseudo ? "True" : "true") : (o.pseudo ? "False" : "false")) : (v.v ? "1" : "0");
    if (v.ty === "int") return String(v.v);
    if (o.fixed) return v.v.toFixed(o.prec == null ? 6 : o.prec);
    return fmtG(v.v, o.prec || 6);
  }
  function lit(v) { return v.ty === "str" ? '"' + v.v + '"' : v.ty === "char" ? "'" + String.fromCharCode(v.v) + "'" : show(v, { pseudo: true }); }
  lib.fmtG = fmtG; lib.parsePseudo = parsePseudo; lib.parseCpp = parseCpp;
  function run(prog, input, opt) {
    opt = opt || {};
    var cpp = prog.lang === "cpp", vars = {}, order = [], steps = [], out = "", pure = "", hits = {}, fmt = { prec: 6 }, LIMIT = opt.limit || 600;
    var lines = String(input || "").split("\n"), toks = [];
    lines.forEach(function (l, li) { l.split(/[\s,]+/).filter(Boolean).forEach(function (w, k) { toks.push({ w: w, li: li, first: k === 0 }); }); });
    var echoed = {}, failed = false;
    function Halt(msg, kind, ln) { this.msg = msg; this.kind = kind || "run"; this.ln = ln; }
    function V(v, ty) { return { v: v, ty: ty }; }
    function isNum(x) { return x.ty === "int" || x.ty === "double" || x.ty === "float" || x.ty === "char" || x.ty === "bool"; }
    function snap() { var o = {}; order.forEach(function (n) { var x = vars[n]; o[n] = x.set ? (x.ty === "str" ? '"' + x.v + '"' : x.ty === "char" ? "'" + String.fromCharCode(x.v) + "'" : show(x, { pseudo: !cpp, alpha: fmt.alpha })) : "?"; }); return o; }
    function step(s, note, changed, br) {
      if (steps.length >= LIMIT) throw new Halt("Stopped after " + LIMIT + " steps: a loop may never end.", "loop", s.ln);
      steps.push({ id: s.id, ln: s.ln, note: note, vars: snap(), ch: changed || [], out: out.length, br: br });
    }
    function mk(name, ty, ln) { if (!vars[name]) { order.push(name); vars[name] = { ty: ty, v: ty === "str" ? "" : 0, set: false }; } else if (ty) vars[name].ty = ty; return vars[name]; }
    function getVar(name, ln) {
      var x = vars[name];
      if (!x) throw new Halt("'" + name + "' has no value yet (it was never given one).", "run", ln);
      if (!x.set) { if (cpp) return V(x.ty === "str" ? "" : 0, x.ty); throw new Halt("'" + name + "' is used before it has a value.", "run", ln); }
      return V(x.v, x.ty);
    }
    function conv(val, ty, ln, name) {
      if (ty === "str") { if (val.ty === "str") return V(val.v, "str"); if (val.ty === "char") return V(String.fromCharCode(val.v), "str"); if (!cpp) return V(show(val, { pseudo: true }), "str"); throw new Halt("cannot store a number in the string '" + name + "'", "syntax", ln); }
      if (val.ty === "str") { if (ty === "char" && val.v.length === 1) return V(val.v.charCodeAt(0), "char"); throw new Halt("cannot store text in the " + ty + " variable '" + name + "'", cpp ? "syntax" : "run", ln); }
      var n = +val.v;
      if (ty === "int") { n = Math.trunc(n); if (cpp) n = n | 0; return V(n, "int"); }
      if (ty === "float") return V(Math.fround(n), "float");
      if (ty === "bool") return V(n !== 0, "bool");
      if (ty === "char") return V(n & 255, "char");
      return V(n, "double");
    }
    function arith(op, a, b, ln) {
      if (op === "&") return V(show(a, { pseudo: true }) + show(b, { pseudo: true }), "str");
      if (op === "+" && (a.ty === "str" || b.ty === "str")) { if (cpp && (a.ty !== "str" && a.ty !== "char" || b.ty !== "str" && b.ty !== "char")) throw new Halt("cannot add a number to a string", "syntax", ln); return V(show(a, {}) + show(b, {}), "str"); }
      if (a.ty === "str" || b.ty === "str") {
        if (/^(==|!=|<|>|<=|>=)$/.test(op) && a.ty === b.ty) { var c = a.v < b.v ? -1 : a.v > b.v ? 1 : 0; return V(op === "==" ? c === 0 : op === "!=" ? c !== 0 : op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0, "bool"); }
        throw new Halt("cannot use " + op + " with text", cpp ? "syntax" : "run", ln);
      }
      var x = +a.v, y = +b.v, real = !cpp || a.ty === "double" || a.ty === "float" || b.ty === "double" || b.ty === "float";
      var ints = !(a.ty === "double" || a.ty === "float" || b.ty === "double" || b.ty === "float");
      switch (op) {
        case "==": return V(x === y, "bool"); case "!=": return V(x !== y, "bool"); case "<": return V(x < y, "bool"); case ">": return V(x > y, "bool");
        case "<=": return V(x <= y, "bool"); case ">=": return V(x >= y, "bool");
        case "&&": return V(!!x && !!y, "bool"); case "||": return V(!!x || !!y, "bool");
        case "^": var p = Math.pow(x, y); return V(p, ints && y >= 0 && Number.isInteger(p) ? "int" : "double");
        case "div": if (y === 0) throw new Halt("division by zero", "run", ln); return V(Math.trunc(x / y), "int");
        case "%":
          if (cpp && !ints) throw new Halt("invalid operands to % (both sides must be whole numbers)", "syntax", ln);
          if (y === 0) throw new Halt(cpp ? "Floating point exception: % by zero crashed the program" : "MOD by zero", "run", ln);
          return V(x % y, ints ? "int" : "double");
        case "/":
          if (cpp && ints) { if (y === 0) throw new Halt("Floating point exception: whole-number division by zero crashed the program", "run", ln); return V(Math.trunc(x / y) | 0, "int"); }
          if (!cpp && y === 0) throw new Halt("division by zero", "run", ln);
          return V(x / y, "double");
      }
      var r = op === "+" ? x + y : op === "-" ? x - y : x * y;
      if (ints && !real) return V(cpp ? (op === "*" ? Math.imul(x, y) : r | 0) : r, "int");
      if (ints && !cpp) return V(r, "int");
      return V(r, "double");
    }
    function ev(e, ln) {
      switch (e.t) {
        case "num": return V(e.v, e.ty); case "str": return V(e.v, "str"); case "chr": return V(e.v.charCodeAt(0) || 0, "char"); case "bool": return V(e.v, "bool");
        case "var": return getVar(e.name, ln); case "par": return ev(e.x, ln);
        case "cast": return conv(ev(e.x, ln), CTYPES[e.ty] || e.ty, ln, "cast");
        case "un": var x = ev(e.x, ln); if (e.op === "!") return V(!x.v, "bool"); if (x.ty === "str") throw new Halt("cannot negate text", "run", ln); return V(-x.v, x.ty === "bool" || x.ty === "char" ? "int" : x.ty);
        case "call":
          var f = MATH[e.name.toLowerCase()]; if (!f) throw new Halt("unknown function " + e.name, "syntax", ln);
          var args = e.args.map(function (a) { var v = ev(a, ln); if (!isNum(v)) throw new Halt(e.name + " needs a number", "run", ln); return +v.v; });
          var r = f.apply(null, args);
          if (cpp && e.name === "abs" && e.args.length && ev(e.args[0], ln).ty === "int") return V(r, "int");
          if (!cpp && /^(int|round|floor|ceil)$/i.test(e.name)) return V(r, "int");
          return V(r, "double");
        case "bin":
          if (e.op === "&&" || e.op === "||") { var l = ev(e.l, ln); var lb = l.ty === "str" ? l.v !== "" : !!l.v; if (e.op === "&&" ? !lb : lb) return V(lb, "bool"); var rr = ev(e.r, ln); return V(rr.ty === "str" ? rr.v !== "" : !!rr.v, "bool"); }
          return arith(e.op, ev(e.l, ln), ev(e.r, ln), ln);
      }
      throw new Halt("cannot work out this expression", "run", ln);
    }
    function sub(e) {
      switch (e.t) {
        case "num": return e.src || (e.ty === "double" && Number.isInteger(e.v) ? e.v.toFixed(1) : String(e.v)); case "str": return '"' + e.v + '"'; case "chr": return "'" + e.v + "'";
        case "bool": return cpp ? String(e.v) : e.v ? "True" : "False";
        case "var": var x = vars[e.name]; return x && x.set ? lit(V(x.v, x.ty)) : e.name;
        case "par": return "(" + sub(e.x) + ")"; case "cast": return "(" + e.ty + ")" + sub(e.x);
        case "un": return e.sym + sub(e.x); case "call": return e.name + "(" + e.args.map(sub).join(", ") + ")";
        case "bin": return sub(e.l) + " " + (cpp ? e.sym : e.sym === "==" ? "=" : e.sym === "!=" ? "<>" : e.sym) + " " + sub(e.r);
      }
      return "?";
    }
    function src(e) { var keep = vars; vars = {}; var s = sub(e); vars = keep; return s; }
    function tf(b) { return cpp ? (b ? "true" : "false") : (b ? "True" : "False"); }
    function truth(v) { return v.ty === "str" ? v.v !== "" : !!v.v; }
    function write(s) { out += s; pure += s; }
    function readTok(name, ln, line) {
      if (!toks.length) throw new Halt("The program waits for input" + (name ? " for " + name : "") + ", but no more values were given. Add values in the Input box.", "input", ln);
      var tk = toks.shift();
      if (opt.echo !== false) { if (!cpp) { if (out && out[out.length - 1] !== "\n") out += "\n"; out += (line ? lines[tk.li].trim() : tk.w) + "\n"; } else if (!echoed[tk.li]) { echoed[tk.li] = 1; out += lines[tk.li].trim() + "\n"; } }
      if (line) { var w = [tk.w]; while (toks.length && toks[0].li === tk.li) w.push(toks.shift().w); return w.join(" "); }
      return tk.w;
    }
    function assign(name, val, ln, dty) {
      var x = vars[name];
      if (!x) { x = mk(name, dty || (val.ty === "float" ? "double" : val.ty === "char" && !cpp ? "str" : val.ty), ln); }
      var c = conv(val, x.ty, ln, name); x.v = c.v; x.set = true; return c;
    }
    function exec(list) {
      for (var k = 0; k < list.length; k++) {
        var s = list[k], i, v;
        switch (s.t) {
          case "dec":
            var nm = [];
            s.names.forEach(function (d) { var x = mk(d.name, s.ty, s.ln); x.set = false; if (cpp) { x.v = s.ty === "str" ? "" : 0; } if (d.init) { var vv = assign(d.name, ev(d.init, s.ln), s.ln); nm.push(d.name + " = " + lit(vv)); } else nm.push(d.name); });
            step(s, (cpp ? s.tyName + " " : "Declare " + s.tyName + " ") + nm.join(", "), s.names.filter(function (d) { return d.init; }).map(function (d) { return d.name; }));
            break;
          case "in":
            var got = [];
            s.names.forEach(function (n) {
              if (failed) { got.push(n + " unchanged (cin is in a failed state)"); return; }
              var x = vars[n], ty = x ? x.ty : null, w = readTok(n, s.ln, s.line), val;
              if (ty === "str" || (!ty && !isFinite(+w))) val = V(w, "str");
              else if (ty === "char") val = V(w.charCodeAt(0), "char");
              else if (ty === "bool") val = V(w === "1" || /^true$/i.test(w), "bool");
              else { if (!isFinite(+w) || w === "") { if (!cpp) throw new Halt("The input '" + w + "' is not a number, but " + n + " needs a number.", "input", s.ln); toks.unshift({ w: w, li: -1 }); failed = true; val = V(0, ty || "double"); var c0 = assign(n, val, s.ln); got.push(n + " = 0 (cin failed: '" + w + "' is not a number; later reads are skipped)"); return; } val = V(+w, ty || (/[.eE]/.test(w) ? "double" : cpp ? "double" : "int")); }
              var c = assign(n, val, s.ln); got.push(n + " = " + lit(c));
            });
            step(s, (cpp ? "cin: " : "Input: ") + got.join(", "), s.names);
            break;
          case "out":
            var txt = "";
            if (s.cpp) s.items.forEach(function (it) { if (it.nl) txt += "\n"; else if (it.man === "boolalpha") fmt.alpha = true; else if (it.man === "noboolalpha") fmt.alpha = false; else if (it.man === "fixed") fmt.fixed = true; else if (it.man === "prec") fmt.prec = +ev(it.e, s.ln).v; else txt += show(ev(it.e, s.ln), fmt); });
            else txt = s.items.map(function (e) { return show(ev(e, s.ln), { pseudo: true }); }).join(s.sep) + "\n";
            write(txt);
            step(s, "Output: " + (txt.replace(/\n$/, "").replace(/\n/g, " \u21b5 ") || "(nothing)"));
            break;
          case "set":
            v = ev(s.e, s.ln); var before = sub(s.e); var c2 = assign(s.name, v, s.ln, s.dec);
            step(s, s.name + " = " + (before === lit(c2) ? lit(c2) : before + " = " + lit(c2)), [s.name]);
            break;
          case "expr": ev(s.e, s.ln); step(s, "evaluate " + src(s.e)); break;
          case "ret": step(s, "return 0: the program ends"); return "ret";
          case "if":
            var done = false;
            for (i = 0; i < s.arms.length && !done; i++) {
              var a = s.arms[i], txt2 = sub(a.cond), r = truth(ev(a.cond, a.ln));
              step({ id: s.id + (i ? "." + i : ""), ln: a.ln }, (i ? "else if " : "if ") + src(a.cond) + "? " + txt2 + " is " + tf(r), [], r ? s.id + ":" + i : null);
              if (r) { hits[s.id + ":" + i] = 1; done = true; if (exec(a.body) === "ret") return "ret"; }
            }
            if (!done) { hits[s.id + ":e"] = 1; if (s.els) { if (exec(s.els) === "ret") return "ret"; } }
            break;
          case "while": case "for":
            if (s.t === "for" && s.init) { var iv = assign(s.init.name, ev(s.init.e, s.ln), s.ln, s.init.dec || (cpp ? null : "int")); step(s, s.init.name + " = " + lit(iv) + " (start the loop)", [s.init.name]); }
            var first = true;
            for (;;) {
              var cv = truth(ev(s.cond, s.ln));
              step(s, (s.t === "for" ? "repeat while " : "while ") + src(s.cond) + "? " + sub(s.cond) + " is " + tf(cv));
              if (!cv) { if (first) hits[s.id + ":z"] = 1; break; }
              hits[s.id + ":b"] = 1; first = false;
              if (exec(s.body) === "ret") return "ret";
              if (s.t === "for" && s.upd) { var uv = assign(s.upd.name, ev(s.upd.e, s.ln), s.ln); step(s, s.upd.name + " = " + lit(uv) + " (next round)", [s.upd.name]); }
            }
            break;
        }
      }
    }
    var res = { steps: steps, hits: hits };
    try {
      if (prog.decl && !cpp) { /* nothing: Declare lines run in order */ }
      step({ id: "start", ln: prog.startLn != null ? prog.startLn : 0 }, cpp ? "The program starts in main()" : "Start");
      exec(prog);
      step({ id: "end", ln: prog.endLn != null ? prog.endLn : (steps.length ? steps[steps.length - 1].ln : 0) }, "End: the program has finished");
    } catch (e) {
      if (!(e instanceof Halt)) throw e;
      res.halt = e;
      steps.push({ id: steps.length ? steps[steps.length - 1].id : "start", ln: e.ln, note: "Stopped: " + e.msg, vars: snap(), ch: [], out: out.length, stop: true });
    }
    res.out = out; res.pure = pure; res.order = order.slice();
    return res;
  }
  /* list every branch so tests can show which ones were tried */
  function branches(prog) {
    var list = [], cpp = prog.lang === "cpp";
    function S(e) { return exprText(e, cpp); }
    (function walk(l) { l.forEach(function (s) {
      if (s.t === "if") { s.arms.forEach(function (a, i) { list.push({ k: s.id + ":" + i, ln: a.ln, label: S(a.cond) + " is true" }); walk(a.body); });
        list.push({ k: s.id + ":e", ln: s.elsLn != null ? s.elsLn : s.ln, label: s.els ? (s.arms.length > 1 ? "every condition false (else)" : S(s.arms[0].cond) + " is false (else)") : "condition false, nothing runs" }); if (s.els) walk(s.els); }
      if (s.t === "while" || s.t === "for") { list.push({ k: s.id + ":b", ln: s.ln, label: "loop body runs at least once" }); list.push({ k: s.id + ":z", ln: s.ln, label: "loop body never runs" }); walk(s.body); }
    }); })(prog);
    return list;
  }
  function exprText(e, cpp) {
    switch (e.t) {
      case "num": return e.src || (e.ty === "double" && Number.isInteger(e.v) ? e.v.toFixed(1) : String(e.v)); case "str": return '"' + e.v + '"'; case "chr": return "'" + e.v + "'";
      case "bool": return cpp ? String(e.v) : e.v ? "True" : "False"; case "var": return e.name;
      case "par": return "(" + exprText(e.x, cpp) + ")"; case "cast": return "(" + e.ty + ")" + exprText(e.x, cpp);
      case "un": return e.sym + exprText(e.x, cpp); case "call": return e.name + "(" + e.args.map(function (a) { return exprText(a, cpp); }).join(", ") + ")";
      case "bin": return exprText(e.l, cpp) + " " + e.sym + " " + exprText(e.r, cpp);
    }
    return "?";
  }
  /* translate a pseudo-code program into C++ (one line per statement where possible) */
  function toCpp(prog) {
    var L = [], map = {}, used = {}, types = {}, intish = {}, needMath = false, needStr = false;
    var CT = { int: "int", double: "double", str: "string", bool: "bool", char: "char" };
    (function scan(l) { l.forEach(function (s) {
      if (s.t === "dec") s.names.forEach(function (d) { types[d.name] = s.ty; });
      if (s.t === "for") types[s.v] = types[s.v] || "int";
      (function ints(e) { if (!e || typeof e !== "object") return; if (e.t === "bin" && (e.op === "%" || e.op === "div")) [e.l, e.r].forEach(function (x) { if (x.t === "var") intish[x.name] = 1; }); ["x", "l", "r", "cond", "e", "from", "to"].forEach(function (k) { ints(e[k]); }); (e.items || e.args || []).forEach(ints); if (e.arms) e.arms.forEach(function (a) { ints(a.cond); }); })(s);
      if ((s.t === "set" || s.t === "in") && !types[s.name || s.names[0]]) (s.names || [s.name]).forEach(function (n) { if (!types[n]) types[n] = s.t === "set" && (s.e.t === "str" || (s.e.t === "bin" && s.e.op === "&")) ? "str" : "double"; });
      if (s.arms) { s.arms.forEach(function (a) { scan(a.body); }); if (s.els) scan(s.els); } if (s.body) scan(s.body);
    }); })(prog);
    function X(e, top) {
      switch (e.t) {
        case "num": return e.ty === "double" && Number.isInteger(e.v) ? e.v.toFixed(1) : String(e.v);
        case "str": return '"' + e.v + '"'; case "bool": return String(e.v); case "var": return e.name; case "par": return "(" + X(e.x) + ")";
        case "un": return (e.op === "!" ? "!" : "-") + X(e.x);
        case "call": needMath = true; return e.name.toLowerCase() + "(" + e.args.map(function (a) { return X(a); }).join(", ") + ")";
        case "bin":
          if (e.op === "^") { needMath = true; return "pow(" + X(e.l) + ", " + X(e.r) + ")"; }
          if (e.op === "&") { needStr = true; return X(e.l) + " + " + X(e.r); }
          var op = { "%": "%", div: "/", "==": "==", "!=": "!=", "&&": "&&", "||": "||" }[e.op] || e.op;
          return X(e.l) + " " + op + " " + X(e.r);
      }
      return "?";
    }
    function line(s, txt, ind) { map[s && s.id != null ? s.id : "x" + L.length] = L.length; L.push(new Array(ind + 1).join("    ") + txt); }
    function at(id, ind, txt) { map[id] = L.length; L.push(new Array(ind + 1).join("    ") + txt); }
    var head = L.length;
    function body(list, ind) { list.forEach(function (s) {
      switch (s.t) {
        case "dec": used.dec = 1; line(s, CT[s.ty] + " " + s.names.map(function (d) { return d.name; }).join(", ") + ";", ind); if (s.ty === "str") needStr = true; break;
        case "in": line(s, "cin >> " + s.names.join(" >> ") + ";", ind); break;
        case "out":
          var parts = []; s.items.forEach(function (e, i) { var sp = i > 0; (function flat(x) { if (x.t === "bin" && x.op === "&") { flat(x.l); flat(x.r); } else if (sp && x.t === "str") { parts.push('" ' + x.v + '"'); sp = false; } else { if (sp) { parts.push('" "'); sp = false; } parts.push(X(x)); } })(e); });
          line(s, "cout << " + parts.join(" << ") + " << endl;", ind); break;
        case "set": line(s, s.name + " = " + X(s.e) + ";", ind); break;
        case "if":
          s.arms.forEach(function (a, i) { at(i ? s.id + "." + i : s.id, ind, (i ? "} else if (" : "if (") + X(a.cond) + ") {"); body(a.body, ind + 1); });
          if (s.els) { at(s.id + ":else", ind, "} else {"); body(s.els, ind + 1); }
          at(s.id + ":end", ind, "}"); break;
        case "while": line(s, "while (" + X(s.cond) + ") {", ind); body(s.body, ind + 1); at(s.id + ":end", ind, "}"); break;
        case "for":
          var neg = s.step.t === "un", stp = X(s.step), upd = stp === "1" ? s.v + "++" : neg ? s.v + " -= " + X(s.step.x) : s.v + " += " + stp;
          line(s, "for (" + s.v + " = " + X(s.from) + "; " + s.v + (neg ? " >= " : " <= ") + X(s.to) + "; " + upd + ") {", ind); body(s.body, ind + 1); at(s.id + ":end", ind, "}"); break;
      }
    }); }
    var inner = [];
    var undeclared = Object.keys(types).filter(function (n) { return !(prog.decl || {})[n]; });
    body(prog, 1);
    var pre = ["#include <iostream>"];
    if (needMath) pre.push("#include <cmath>"); if (needStr || Object.keys(types).some(function (n) { return types[n] === "str"; })) pre.push("#include <string>");
    pre.push("using namespace std;", "", "int main()", "{");
    undeclared.forEach(function (n) { if (intish[n] && types[n] === "double") types[n] = "int"; });
    var groups = {}; undeclared.forEach(function (n) { (groups[types[n]] = groups[types[n]] || []).push(n); });
    Object.keys(groups).forEach(function (ty) { pre.push("    " + CT[ty] + " " + groups[ty].join(", ") + ";"); });
    var off = pre.length; Object.keys(map).forEach(function (k) { map[k] += off; });
    map.start = 4; var all = pre.concat(L, ["    return 0;", "}"]); map.end = all.length - 2;
    return { lines: all, map: map };
  }
  lib.run = run; lib.toCpp = toCpp; lib.branches = branches;
  /* ===== flowchart drawing (Flowgorithm style shapes) ===== */
  function flowText(s, cpp) {
    var X = function (e) { return exprText(e, cpp); };
    switch (s.t) {
      case "dec": return (cpp ? s.tyName : (s.tyName.charAt(0).toUpperCase() + s.tyName.slice(1))) + " " + s.names.map(function (d) { return d.name + (d.init ? " = " + X(d.init) : ""); }).join(", ");
      case "in": return "Input " + s.names.join(", ");
      case "out": return "Output " + (s.cpp ? s.items.filter(function (i) { return i.e; }).map(function (i) { return X(i.e); }).join(" & ") : s.items.map(X).join(", "));
      case "set": return s.name + " = " + X(s.e);
      case "expr": return X(s.e);
      case "ret": return "return 0";
    }
    return "";
  }
  function flowchart(prog) {
    var cpp = prog.lang === "cpp", S = LT.svg, G = 18, shapes = {};
    function tw(txt) { return Math.min(250, Math.max(110, txt.length * 6.8 + 24)); }
    function clip(txt, w) { var n = Math.floor((w - 16) / 6.8); return txt.length > n ? txt.slice(0, n - 1) + "\u2026" : txt; }
    function line(g, pts, arrow) { g.appendChild(S("polyline", { points: pts.map(function (p) { return p.join(","); }).join(" "), class: "ln", "marker-end": arrow ? "url(#axArr)" : null })); }
    function label(g, x, y, t) { g.appendChild(S("text", { x: x, y: y, class: "lb" }, t)); }
    function box(id, kind, txt) {
      var w = kind === "dia" ? Math.min(330, Math.max(130, txt.length * 9 + 30)) : tw(txt), hh = kind === "dia" ? 44 : 34;
      return { w: w, h: hh, cx: w / 2, draw: function (g, x, y) {
        var el, m = x + w / 2, cls = "sh" + (kind === "io" ? " io" : kind === "dia" || kind === "hex" ? " dc" : "");
        if (kind === "oval") el = S("rect", { x: x, y: y, width: w, height: hh, rx: 17, class: cls });
        else if (kind === "io") el = S("polygon", { points: [[x + 12, y], [x + w, y], [x + w - 12, y + hh], [x, y + hh]].join(" "), class: cls });
        else if (kind === "dia") el = S("polygon", { points: [[m, y], [x + w, y + hh / 2], [m, y + hh], [x, y + hh / 2]].join(" "), class: cls });
        else if (kind === "hex") el = S("polygon", { points: [[x + 12, y], [x + w - 12, y], [x + w, y + hh / 2], [x + w - 12, y + hh], [x + 12, y + hh], [x, y + hh / 2]].join(" "), class: cls });
        else if (kind === "dec") { el = S("g", { class: "decl" }); el.appendChild(S("rect", { x: x, y: y, width: w, height: hh, class: cls })); el.appendChild(S("line", { x1: x + 6, x2: x + 6, y1: y, y2: y + hh, class: "ln" })); }
        else el = S("rect", { x: x, y: y, width: w, height: hh, class: cls });
        g.appendChild(el); g.appendChild(S("text", { x: m, y: y + hh / 2 }, clip(txt, kind === "dia" ? w * 0.78 : w)));
        var t = S("title", null, txt); el.appendChild(t);
        (shapes[id] = shapes[id] || []).push(el.tagName === "g" ? el.firstChild : el);
      } };
    }
    function seq(list) {
      var parts = list.map(node).filter(Boolean);
      if (!parts.length) return { w: 40, h: 0, cx: 20, draw: function () {} };
      var cx = Math.max.apply(null, parts.map(function (p) { return p.cx; })), w = Math.max.apply(null, parts.map(function (p) { return cx - p.cx + p.w; }));
      var hh = parts.reduce(function (s, p) { return s + p.h; }, 0) + G * (parts.length - 1);
      return { w: w, h: hh, cx: cx, draw: function (g, x, y) { parts.forEach(function (p, i) { if (i) { line(g, [[x + cx, y - G], [x + cx, y]], true); } p.draw(g, x + cx - p.cx, y); y += p.h + G; }); } };
    }
    function node(s) {
      if (s.t === "if") return ifb(s, 0);
      if (s.t === "while" || s.t === "for") {
        var txt = s.t === "for" && !cpp ? "For " + s.v + " = " + exprText(s.from) + " to " + exprText(s.to) + (s.step && !(s.step.t === "num" && s.step.v === 1) ? " step " + exprText(s.step) : "") : s.t === "for" ? "for " + (s.init ? s.init.name + " = " + exprText(s.init.e, cpp) : "") + "; " + exprText(s.cond, cpp) : "While " + exprText(s.cond, cpp);
        var hx = box(s.id, "hex", txt), b = seq(s.body), le = Math.max(b.cx, hx.w / 2) + 22, re = Math.max(b.w - b.cx, hx.w / 2) + 22;
        var hh = 36 + G + b.h + 30;
        return { w: le + re, h: hh, cx: le, draw: function (g, x, y) {
          var a = x + le; hx.draw(g, a - hx.w / 2, y); var by = y + 36 + G;
          line(g, [[a, y + 34], [a, by]], true); label(g, a + 16, y + 44, "True"); b.draw(g, a - b.cx, by);
          var be = by + b.h; line(g, [[a, be], [a, be + 10], [x + 6, be + 10], [x + 6, y + 17], [a - hx.w / 2, y + 17]], true);
          line(g, [[a + hx.w / 2, y + 17], [x + le + re - 6, y + 17], [x + le + re - 6, be + 24], [a, be + 24], [a, y + hh]], false); label(g, a + hx.w / 2 + 18, y + 9, "False");
        } };
      }
      var kind = s.t === "in" || s.t === "out" ? "io" : s.t === "dec" ? "dec" : "rect";
      return box(s.id, kind, flowText(s, cpp));
    }
    function ifb(s, k) {
      var arm = s.arms[k], d = box(k ? s.id + "." + k : s.id, "dia", (cpp ? "" : "") + exprText(arm.cond, cpp));
      var R = seq(arm.body), Lb = k + 1 < s.arms.length ? { w: 0, h: 0, cx: 0, draw: null, sub: ifb(s, k + 1) } : seq(s.els || []);
      if (Lb.sub) Lb = Lb.sub;
      var lw = Math.max(Lb.w, 50), lcx = Lb.cx || 25, rcx0 = lw + 24 + R.cx, gap = rcx0 - lcx, pad = Math.max(0, d.w + 30 - gap);
      var rcx = rcx0 + pad, axis = (lcx + rcx) / 2, w = lw + 24 + pad + Math.max(R.w, 50), body = Math.max(Lb.h, R.h);
      return { w: w, h: 44 + 14 + body + 22, cx: axis, draw: function (g, x, y) {
        var a = x + axis; d.draw(g, a - d.w / 2, y); var by = y + 44 + 14, my = by + body + 14;
        line(g, [[a - d.w / 2, y + 22], [x + lcx, y + 22], [x + lcx, by]], true); label(g, x + lcx + 20, y + 14, "False");
        line(g, [[a + d.w / 2, y + 22], [x + rcx, y + 22], [x + rcx, by]], true); label(g, x + rcx - 18, y + 14, "True");
        if (Lb.draw) Lb.draw(g, x + lcx - Lb.cx, by); R.draw(g, x + rcx - R.cx, by);
        line(g, [[x + lcx, by + Lb.h], [x + lcx, my], [x + rcx, my], [x + rcx, by + R.h]]); line(g, [[a, my], [a, y + 44 + 14 + body + 22]]);
        g.appendChild(S("circle", { cx: a, cy: my, r: 3, class: "sh" }));
      } };
    }
    var st = box("start", "oval", cpp ? "main()" : "Main"), en = box("end", "oval", "End"), mid = seq(prog);
    var cx = Math.max(st.cx, mid.cx, en.cx), W = Math.max(cx + st.w / 2, cx - mid.cx + mid.w, cx + en.w / 2) + 20, H = 34 + G + (mid.h ? mid.h + G : 0) + 34 + 20;
    var svg = S("svg", { viewBox: "0 0 " + (W + 10) + " " + H, width: W + 10, height: H, role: "img", "aria-label": "Flowchart" });
    var defs = S("defs"); var mk = S("marker", { id: "axArr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }); mk.appendChild(S("path", { d: "M0,0 L10,5 L0,10 z", fill: "currentColor", class: "arw" })); defs.appendChild(mk); svg.appendChild(defs);
    var g = S("g", { transform: "translate(10,10)" }); svg.appendChild(g);
    st.draw(g, cx - st.w / 2, 0); var y = 34 + G; line(g, [[cx, 34], [cx, y]], true);
    if (mid.h) { mid.draw(g, cx - mid.cx, y); y += mid.h + G; line(g, [[cx, y - G], [cx, y]], true); }
    en.draw(g, cx - en.w / 2, y);
    svg.shapes = shapes;
    return svg;
  }
  lib.flowchart = flowchart;
  /* ===== kind "algo": edit, run, trace, flowchart, C++ view, test cases ===== */
  LT.register("algo", function (el, cfg) {
    var cpp = cfg.lang === "cpp", presets = cfg.presets || [{ name: "Program", code: cfg.code, input: cfg.input, tests: cfg.tests }];
    var views = cfg.views || ["trace", "flow"], view = cfg.view || views[0], cur = presets[0], prog = null, res = null;
    var NAMES = { trace: "Trace table", flow: "Flowchart", cpp: "C++ code", tests: "Test cases", code: "Code" };
    var ta = area(cur.code, Math.min(16, Math.max(6, cur.code.split("\n").length + 1))), inp = area(cur.input || "", 2);
    var er = LT.err(), stage = h("div"), pl = null, vbtns = {};
    var bar = h("div.lt-row");
    views.forEach(function (v) { vbtns[v] = LT.btn(NAMES[v], function () { view = v; mark(); draw(); }); bar.appendChild(vbtns[v]); });
    function mark() { views.forEach(function (v) { vbtns[v].classList.toggle("primary", v === view); vbtns[v].setAttribute("aria-pressed", v === view); }); }
    function load(p) { cur = p; ta.value = p.code; ta.rows = Math.min(16, Math.max(6, p.code.split("\n").length + 1)); inp.value = p.input || ""; go(); }
    function go() {
      er.textContent = ""; prog = null; res = null;
      try { prog = cpp ? parseCpp(ta.value) : parsePseudo(ta.value); }
      catch (e) {
        if (e.ln == null) { er.textContent = "Problem: " + e.message; stage.textContent = ""; return; }
        var what = cpp ? (e.kind === "link" ? "Linker error" : "Compile error") : "Problem";
        er.textContent = what + " on line " + (e.ln + 1) + ": " + e.message + (cpp ? ". The program does not run until this is fixed." : ".");
        stage.textContent = ""; return;
      }
      try { res = run(prog, inp.value); } catch (e) { er.textContent = "Problem: " + e.message; stage.textContent = ""; return; }
      draw();
    }
    function listing(lines, hl) { var box = h("div.ax-code"); lines.forEach(function (l, i) { box.appendChild(h("div", { "data-ln": i }, l || " ")); }); box.hl = function (n) { [].forEach.call(box.children, function (d, i) { d.classList.toggle("on", i === n); }); var o = box.children[n]; if (o && o.scrollIntoView && box.scrollHeight > box.clientHeight) box.scrollTop = Math.max(0, o.offsetTop - 40); }; return box; }
    function draw() {
      stage.textContent = ""; if (!res) return;
      if (view === "tests") return drawTests();
      var steps = res.steps, con = h("div.ax-con"), varsBox = h("div"), lines = ta.value.split("\n");
      var code = null, svg = null, tbl = null, cppv = null;
      if (view === "trace") { code = listing(lines); tbl = h("div"); stage.append(code, h("div.lt-tw", tbl)); }
      if (view === "flow") { svg = flowchart(prog); stage.append(h("div.ax-fc", svg), varsBox); }
      if (view === "cpp") { if (cpp) cppv = { lines: lines, map: null }; else cppv = toCpp(prog); code = listing(cppv.lines); stage.append(LT.note(cpp ? "The C++ program, line by line." : "C++ written from the pseudo-code: each shape or line becomes one C++ statement. Undeclared variables are declared at the top, as numbers (double), or int when MOD or DIV uses them."), code, varsBox); }
      stage.append(h("p.lt-note", "Console"), con);
      if (res.halt) stage.append(h("p.lt-errmsg", (res.halt.kind === "syntax" ? "Compile error" : "Stopped") + " on line " + (res.halt.ln + 1) + ": " + res.halt.msg));
      var t = h("table.lt-tbl"), heads = ["#", "Line", "What happens"].concat(res.order, ["Output"]);
      t.appendChild(h("thead", h("tr", heads.map(function (x) { return h("th", x); })))); var tb = h("tbody"); t.appendChild(tb);
      var rowsDone = 0;
      function row(i) {
        var s = steps[i], prevOut = i ? steps[i - 1].out : 0, o = res.out.slice(prevOut, s.out).replace(/\n$/, "");
        var tr = h("tr", h("td", String(i + 1)), h("td", String(s.ln + 1)), h("td", s.note));
        res.order.forEach(function (n) { var td = h("td.lt-mono", s.vars[n] == null ? "" : s.vars[n]); if (s.ch.indexOf(n) >= 0) td.style.fontWeight = "700"; tr.appendChild(td); });
        tr.appendChild(h("td.lt-mono", o)); return tr;
      }
      if (tbl) tbl.appendChild(t);
      pl = LT.player({ frames: steps.length, ms: 650, render: function (i) {
        var s = steps[i];
        if (tbl) { while (rowsDone > i + 1) { tb.removeChild(tb.lastChild); rowsDone--; } while (rowsDone <= i) { tb.appendChild(row(rowsDone)); rowsDone++; } [].forEach.call(tb.children, function (r, k) { r.className = k === i ? "hi" : ""; }); }
        if (code) code.hl(cppv && cppv.map ? (cppv.map[s.id] != null ? cppv.map[s.id] : cppv.map[String(s.id).split(".")[0]]) : s.ln);
        if (svg) { Object.keys(svg.shapes).forEach(function (k) { svg.shapes[k].forEach(function (e) { e.classList.toggle("on", String(k) === String(s.id)); }); }); }
        if (!tbl) { varsBox.textContent = ""; varsBox.appendChild(h("p.lt-note", s.note)); res.order.forEach(function (n) { if (s.vars[n] == null) return; varsBox.appendChild(h("span.ax-chip" + (s.ch.indexOf(n) >= 0 ? ".on" : ""), n + " = " + s.vars[n])); }); }
        con.textContent = res.out.slice(0, s.out) || " ";
      } });
      stage.insertBefore(pl.el, stage.firstChild);
      pl.set(cfg.startAt === "end" ? steps.length - 1 : 0);
    }
    function drawTests() {
      var tests = cur.tests || cfg.tests || [];
      var brs = branches(prog), hitBy = {}, rows = [];
      var tin = area(tests.map(function (x) { return x.input + (x.expect != null ? "  =>  " + x.expect.replace(/\n/g, " | ") : ""); }).join("\n"), Math.max(4, tests.length + 1));
      stage.append(LT.note("One test per line: the input values, then optionally <code>=&gt;</code> and the output you expect (use <code>|</code> between output lines)."), tin, LT.btn("Run all tests", function () { cur = Object.assign({}, cur, { tests: tin.value.split("\n").filter(function (l) { return l.trim(); }).map(function (l) { var p = l.split("=>"); return { input: p[0].trim(), expect: p[1] != null ? p[1].trim() : null }; }) }); draw(); }, "primary"));
      var pass = 0, withExp = 0;
      tests.forEach(function (tc, i) {
        var r = run(prog, tc.input, { echo: false }), outT = r.pure.replace(/\n+$/, "").split("\n").join(" | ");
        Object.keys(r.hits).forEach(function (k) { (hitBy[k] = hitBy[k] || []).push(i + 1); });
        var ok = tc.expect == null ? null : outT.replace(/\s+/g, " ").trim() === tc.expect.replace(/\s+/g, " ").trim();
        if (ok !== null) { withExp++; if (ok) pass++; }
        rows.push([i + 1, LT.esc(tc.input || "(none)"), LT.esc(outT) + (r.halt ? " <b>[" + LT.esc(r.halt.msg) + "]</b>" : ""), tc.expect == null ? "" : LT.esc(tc.expect), ok === null ? "" : ok ? "pass" : "<b>FAIL</b>"]);
      });
      stage.append(LT.table(["Test", "Input", "Output", "Expected", "Result"], rows, { hi: function (i, r) { return /FAIL/.test(r[4]); } }));
      var covered = brs.filter(function (b) { return hitBy[b.k]; }).length;
      stage.append(LT.stats([["Tests passed", withExp ? pass + " of " + withExp : "no expected output given"], ["Paths tried", covered + " of " + brs.length]]));
      if (brs.length) stage.append(LT.table(["Line", "Path", "Tried by test"], brs.map(function (b) { return [b.ln + 1, LT.esc(b.label), hitBy[b.k] ? hitBy[b.k].join(", ") : "<b>none yet</b>"]; })));
      if (brs.length && covered < brs.length) stage.append(LT.note("Add a test that reaches each path marked <b>none yet</b>. Values on a boundary (such as exactly 50) are the best tests."));
    }
    el.append(
      presets.length > 1 ? LT.row(presetSel(presets, load, "Program")) : null,
      LT.field(cpp ? "C++ program (you can edit it)" : "Pseudo-code (you can edit it)", ta),
      LT.row(LT.field("Input values", inp, "spaces, commas or new lines between values"), LT.btn("Run", go, "primary")),
      er, bar, stage);
    mark(); go();
  });
  /* ===== C++ kinds ===== */
  /* predict the output, then reveal */
  LT.register("predict", function (el, cfg) {
    var i = 0, box = h("div"), score = {}, cnt = h("span.lt-count");
    function draw() {
      box.textContent = ""; var it = cfg.items[i], ans = area("", 2), res = h("div");
      box.append(h("pre.ax-code", { style: { padding: ".5rem .7rem" } }, it.code), LT.field("What does it print?", ans),
        LT.row(LT.btn("Check", function () {
          var norm = function (s) { return s.replace(/\s+/g, " ").trim(); }, ok = norm(ans.value) === norm(it.ans); score[i] = ok;
          res.textContent = ""; res.append(h("p", h("b", ok ? "Right. " : "Not quite. "), "It prints:"), h("div.ax-con", it.ans), LT.note(it.why)); upd();
        }, "primary"), LT.btn("Show answer", function () { res.textContent = ""; res.append(h("div.ax-con", it.ans), LT.note(it.why)); })), res);
      upd();
    }
    function upd() { cnt.textContent = "Program " + (i + 1) + " of " + cfg.items.length + " \u00b7 right so far: " + Object.keys(score).filter(function (k) { return score[k]; }).length; }
    el.append(LT.row(LT.btn("\u25c0 Back", function () { if (i) { i--; draw(); } }), LT.btn("Next \u25b6", function () { if (i < cfg.items.length - 1) { i++; draw(); } }), cnt), box);
    draw();
  });
  /* edit, compile, link, run: which stage catches which mistake */
  LT.register("cpp-build", function (el, cfg) {
    var p = cfg.presets[0], ta = area("", 10), inp = area("", 2), pipe = h("div.lt-row"), out = h("div");
    var ST = [["Edit", "hello.cpp"], ["Preprocess", "#include copied in"], ["Compile", "machine code (.o)"], ["Link", "program (.exe)"], ["Run", "output"]];
    function load(q) { p = q; ta.value = q.code; ta.rows = Math.min(18, q.code.split("\n").length + 1); inp.value = q.input || ""; go(); }
    function go() {
      out.textContent = ""; pipe.textContent = ""; var fail = -1, msg = "", res = null;
      try { var prog = parseCpp(ta.value); res = run(prog, inp.value, { limit: 3000 }); if (res.halt) { fail = res.halt.kind === "syntax" ? 2 : 4; msg = res.halt.msg; } }
      catch (e) { fail = e.kind === "link" ? 3 : 2; msg = (e.ln != null ? "line " + (e.ln + 1) + ": " : "") + "error: " + e.message; }
      ST.forEach(function (s, i) { var cls = fail < 0 || i < fail ? "on" : i === fail ? "bad" : "dim"; pipe.appendChild(h("span.lt-pill", { style: { "border-color": cls === "bad" ? "var(--rose)" : cls === "on" ? "var(--teal)" : "var(--line)", opacity: cls === "dim" ? ".5" : "1" } }, (i ? "\u2192 " : "") + s[0] + ": " + (cls === "bad" ? "stopped here" : cls === "dim" ? "not reached" : s[1]))); });
      if (fail === 2) out.append(h("p.lt-errmsg", "Compiler: " + msg), LT.note("A syntax error: the compiler cannot understand the code, so no program is made. Fix the line it names (or the line just before it)."));
      else if (fail === 3) out.append(h("p.lt-errmsg", "Linker: " + msg), LT.note("The code compiled, but the linker could not find a function called exactly <code>main</code>, which is where every C++ program starts."));
      if (res && fail !== 2) {
        out.append(h("p.lt-note", "Console"), h("div.ax-con", res.out || " "));
        if (fail === 4) out.append(h("p.lt-errmsg", "Run-time error: " + msg));
        if (p.expect != null && ta.value === p.code && fail < 0) { var same = res.pure.trim() === p.expect.trim(); out.append(LT.note(same ? "The output is what we wanted." : "The program runs, but the output is wrong: a <b>logical error</b>. We wanted: <code>" + LT.esc(p.expect) + "</code>. The compiler cannot find this kind of mistake; only testing can.")); }
      }
    }
    el.append(LT.row(presetSel(cfg.presets, load, "Program")), LT.field("C++ program (edit it and press Build and run)", ta), LT.row(LT.field("Input (what the user types, one line each)", inp), LT.btn("Build and run", go, "primary")), pipe, out,
      LT.note("This page checks and runs a small part of C++ (the parts used in these labs). Its messages are shortened versions of what g++ prints."));
    load(p);
  });
  /* data types: what a variable of each type really stores */
  var TINFO = { char: [1, "-128 to 127 (one character)"], bool: [1, "true or false"], short: [2, "-32,768 to 32,767"], int: [4, "-2,147,483,648 to 2,147,483,647"], "long long": [8, "about \u00b19.2 \u00d7 10^18"], float: [4, "about 7 significant digits"], double: [8, "about 15 significant digits"] };
  function store(ty, s) {
    s = String(s).trim();
    if (ty === "char") { if (/^'.'$/.test(s)) s = s[1]; var code = s.length === 1 && !/\d/.test(s) ? s.charCodeAt(0) : +s; if (!isFinite(code)) return { err: "Type one character such as H, or a number." }; var c = ((Math.trunc(code) % 256) + 384) % 256 - 128; return { v: c >= 32 ? String.fromCharCode(c) : "(code " + c + ")", note: "A char stores a small number: '" + (c >= 32 ? String.fromCharCode(c) : "?") + "' is code " + c + "." }; }
    if (ty === "bool") { var b = /^true$/i.test(s) ? 1 : /^false$/i.test(s) ? 0 : +s; if (!isFinite(b)) return { err: "Type true, false or a number." }; return { v: b ? "1 (true)" : "0 (false)", note: "Any number other than 0 becomes true. cout prints 1 or 0 unless you use boolalpha." }; }
    var x = +s; if (s === "" || !isFinite(x)) return { err: "Type a number, such as 7.9 or 3000000000." };
    if (ty === "float") { var f = Math.fround(x); return { v: fmtG(f, 9), shown: fmtG(f), note: "A float keeps about 7 significant digits, so " + s + " is stored as " + fmtG(f, 9) + " (cout shows " + fmtG(f) + ")." }; }
    if (ty === "double") return { v: fmtG(x, 17).replace(/(\.\d*?)0+$/, "$1"), shown: fmtG(x), note: "A double keeps about 15 to 17 significant digits; cout shows 6 unless you ask for more." };
    var t = Math.trunc(x), bits = ty === "short" ? 16 : ty === "int" ? 32 : 64, lost = t !== x ? "The part after the point is cut off (not rounded). " : "";
    if (bits === 64) return { v: String(t), note: lost || "Fits easily." };
    var m = Math.pow(2, bits), w = ((t % m) + m) % m; if (w >= m / 2) w -= m;
    return { v: String(w), note: lost + (w !== t ? "Too big for " + ty + ": it wraps round (overflow) and becomes " + w + "." : "It fits.") };
  }
  lib.store = store;
  LT.register("types-lab", function (el, cfg) {
    var ty = LT.select(Object.keys(TINFO), cfg.type || "int", draw, "Type"), val = LT.input(cfg.value || "7.9", { label: "Value", on: draw }), er = LT.err(), out = h("div");
    var a = LT.input(cfg.a || "10", { size: 5, label: "a", on: draw }), b = LT.input(cfg.b || "3", { size: 5, label: "b", on: draw }), div = h("div");
    function draw() {
      er.textContent = ""; out.textContent = ""; div.textContent = "";
      var r = store(ty.value, val.value), info = TINFO[ty.value];
      if (r.err) er.textContent = r.err; else out.append(LT.stats([["Stored", LT.esc(r.v)], ["sizeof", info[0] + " byte" + (info[0] > 1 ? "s" : "")], ["Range", info[1]]]), LT.note(LT.esc(r.note)));
      var x = +a.value, y = +b.value;
      if (!isFinite(x) || !isFinite(y) || a.value === "" || b.value === "") { div.append(h("p.lt-errmsg", "Give two numbers.")); return; }
      var xi = Math.trunc(x), yi = Math.trunc(y);
      div.append(LT.table(["Written as", "Result", "Why"], [
        ["int / int: <code>" + xi + " / " + yi + "</code>", yi === 0 ? "crash" : String(Math.trunc(xi / yi)), "both whole numbers: the remainder is thrown away"],
        ["int % int: <code>" + xi + " % " + yi + "</code>", yi === 0 ? "crash" : String(xi % yi), "the remainder"],
        ["double / int: <code>" + fmtG(x) + ".0 / " + yi + "</code>".replace(/(\.\d+)\.0/, "$1"), yi === 0 ? "inf" : fmtG(x / yi), "one double makes the division exact"],
        ["float: <code>float c = " + fmtG(x) + " / " + fmtG(y) + "</code>", y === 0 ? "inf" : fmtG(Math.fround(Math.fround(x) / Math.fround(y))), "float keeps about 7 digits, cout shows 6"]]));
    }
    el.append(LT.row(LT.field("Type", ty), LT.field("Value to store", val)), er, out, h("p.lt-note", "Division with different types:"), LT.row(LT.field("a", a), LT.field("b", b)), div);
    draw();
  });
  /* is this a valid C++ name? */
  var KW = "alignas alignof and asm auto bool break case catch char class const constexpr continue default delete do double else enum explicit extern false float for friend goto if inline int long namespace new not nullptr operator or private protected public register return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while".split(" ");
  function identCheck(s) {
    if (s === "") return [false, "empty"];
    if (/\s/.test(s)) return [false, "spaces are not allowed (try " + s.trim().replace(/\s+/g, "_") + ")"];
    if (/^\d/.test(s)) return [false, "a name cannot start with a digit"];
    if (/[^A-Za-z0-9_]/.test(s)) return [false, "only letters, digits and _ are allowed (" + s.replace(/[A-Za-z0-9_]/g, "")[0] + " is not)"];
    if (KW.indexOf(s) >= 0) return [false, s + " is a C++ keyword"];
    if (/^_[A-Z]|__/.test(s)) return [true, "allowed, but names starting with _ and a capital, or containing __, are reserved for the compiler: avoid them"];
    return [true, s === s.toUpperCase() && /[A-Z]/.test(s) ? "valid; all capitals is the usual style for a constant" : "valid"];
  }
  lib.identCheck = identCheck;
  LT.register("ident-check", function (el, cfg) {
    var ta = area((cfg.names || []).join("\n"), 6), out = h("div");
    function draw() { var names = ta.value.split("\n").map(function (x) { return x.replace(/\r/, ""); }).filter(function (x) { return x !== ""; });
      out.textContent = ""; out.append(LT.table(["Name", "Valid?", "Reason"], names.map(function (n) { var r = identCheck(n); return ["<code>" + LT.esc(n) + "</code>", r[0] ? "yes" : "<b>no</b>", LT.esc(r[1])]; }), { hi: function (i, r) { return /no/.test(r[1]); } }),
        LT.note("C++ is case sensitive: <code>total</code>, <code>Total</code> and <code>TOTAL</code> are three different variables.")); }
    ta.addEventListener("input", draw);
    el.append(LT.field("One name per line", ta), out); draw();
  });
  LT.register("analyzer", function (el, cfg) {
    var ta = area(cfg.marks || "", 2), pass = LT.input(cfg.pass || 50, { size: 4, type: "number", label: "Pass mark", on: draw }), dist = LT.input(cfg.dist || 80, { size: 4, type: "number", label: "Distinction", on: draw }), er = LT.err(), out = h("div");
    function draw() {
      er.textContent = ""; out.textContent = ""; var raw = ta.value.split(/[\s,]+/).filter(Boolean), ms = raw.map(Number);
      if (ms.some(function (m) { return !isFinite(m) || m < 0 || m > 100; })) { er.textContent = "Marks must be numbers from 0 to 100."; return; }
      if (!ms.length) { out.append(h("div.ax-con", "No students to analyse.")); return; }
      var P = +pass.value, D = +dist.value, tot = ms.reduce(function (s, x) { return s + x; }, 0), pc = ms.filter(function (m) { return m >= P; }).length;
      out.append(LT.stats([["Students", ms.length], ["Passed", pc], ["Failed", ms.length - pc], ["Average", fmtG(tot / ms.length)], ["Highest", Math.max.apply(null, ms)], ["Lowest", Math.min.apply(null, ms)], ["Distinctions", ms.filter(function (m) { return m >= D; }).length]]),
        LT.bars(ms.map(function (m, i) { return ["Student " + (i + 1) + (m >= D ? " \u2605" : ""), m, m >= P ? "" : "neg"]; }), { max: 100 }),
        LT.note("This is what the finished program should report. Use it to work out the expected output of your own test cases before you run your pseudo-code."));
    }
    ta.addEventListener("input", draw);
    el.append(LT.field("Marks, separated by spaces or commas", ta), LT.row(LT.field("Pass mark (>=)", pass), LT.field("Distinction (>=)", dist)), er, out); draw();
  });
})();
