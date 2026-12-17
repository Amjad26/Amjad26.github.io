/* pf.js: Programming Fundamentals (C++) tools: a small C++ stepper, cin reader, flowchart runner,
   type explorer, expression steps, loop tracer, patterns, overloads, arrays, matrices, strings, structs.
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;

  /* ================= a small C++ subset interpreter ================= */
  function CErr(msg, line) { this.msg = msg; this.line = line; }
  var TYPES = { int: 1, long: 1, short: 1, unsigned: 1, signed: 1, char: 1, float: 1, double: 1, bool: 1, void: 1, string: 1, const: 1, auto: 1, ofstream: 1, ifstream: 1, fstream: 1, inline: 1, static: 1 };
  var KW = { if: 1, else: 1, while: 1, do: 1, for: 1, switch: 1, case: 1, default: 1, break: 1, continue: 1, return: 1, struct: 1, true: 1, false: 1, using: 1, namespace: 1, sizeof: 1, static_cast: 1, goto: 1 };
  var OPS = ["<<=", ">>=", "::", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "|=", "&="];
  var ESC = { n: 10, t: 9, "\\": 92, '"': 34, "'": 39, 0: 0, a: 7, b: 8, r: 13, "?": 63 };
  function lex(src) {
    var t = [], i = 0, line = 1, n = src.length, mac = {};
    function esc(j) { var c = src[j + 1]; if (!(c in ESC)) throw new CErr("Unknown escape sequence \\" + c, line); return ESC[c]; }
    while (i < n) {
      var c = src[i], p = i;
      if (c === "\n") { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") { var e = src.indexOf("*/", i + 2); if (e < 0) throw new CErr("A /* comment is never closed with */", line); for (var k = i; k < e; k++) if (src[k] === "\n") line++; i = e + 2; continue; }
      if (c === "#") {
        var e2 = src.indexOf("\n", i); if (e2 < 0) e2 = n;
        var d = src.slice(i, e2).replace(/\/\/.*$/, "").trim(), m = d.match(/^#\s*define\s+(\w+)\s+(.+)$/);
        if (m) mac[m[1]] = lex(m[2]).map(function (x) { x.line = line; return x; });
        else if (!/^#\s*include\s*[<"][\w.\/+]+[>"]$/.test(d) && !/^#\s*(define|pragma|ifndef|endif|ifdef)\b/.test(d)) throw new CErr("This preprocessor line is not right: " + d, line);
        i = e2; continue;
      }
      if (/[\u201c\u201d\u2018\u2019]/.test(c)) throw new CErr("Curly quote found. Type straight quotes \" or ' in code", line);
      var mm = src.slice(i).match(/^(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?([fFlLuU]*)/);
      if (mm) {
        var fl = /[.eE]/.test(mm[1] + (mm[2] || "")), suf = mm[3].toLowerCase();
        t.push({ k: "num", v: +(mm[1] + (mm[2] || "")), t: fl ? (suf === "f" ? "float" : "double") : (/l/.test(suf) ? "long" : "int"), line: line, p: p, e: i + mm[0].length });
        i += mm[0].length; continue;
      }
      if (c === "'") {
        var v, j = i + 1;
        if (src[j] === "\\") { v = esc(j); j += 2; } else { v = src.charCodeAt(j); j++; }
        if (src[j] !== "'") throw new CErr("A character literal holds one character, in single quotes", line);
        t.push({ k: "chr", v: v, line: line, p: p, e: j + 1 }); i = j + 1; continue;
      }
      if (c === '"') {
        var s = "", j2 = i + 1;
        while (j2 < n && src[j2] !== '"') { if (src[j2] === "\n") throw new CErr("A string is not closed with \"", line); if (src[j2] === "\\") { s += String.fromCharCode(esc(j2)); j2 += 2; } else s += src[j2++]; }
        if (j2 >= n) throw new CErr("A string is not closed with \"", line);
        t.push({ k: "str", v: s, line: line, p: p, e: j2 + 1 }); i = j2 + 1; continue;
      }
      var w = src.slice(i).match(/^[A-Za-z_]\w*/);
      if (w) {
        i += w[0].length;
        if (mac[w[0]]) { mac[w[0]].forEach(function (x) { t.push({ k: x.k, v: x.v, t: x.t, line: line, p: p, e: i }); }); continue; }
        t.push({ k: "id", v: w[0], line: line, p: p, e: i }); continue;
      }
      var op = null;
      for (var q = 0; q < OPS.length; q++) if (src.substr(i, OPS[q].length) === OPS[q]) { op = OPS[q]; break; }
      if (!op) { if ("+-*/%=<>!&|?:;,.()[]{}~^".indexOf(c) < 0) throw new CErr("Unexpected character " + c, line); op = c; }
      t.push({ k: "op", v: op, line: line, p: p, e: i + op.length }); i += op.length;
    }
    // drop std:: prefixes
    var out = [];
    for (var z = 0; z < t.length; z++) { if (t[z].k === "id" && t[z].v === "std" && t[z + 1] && t[z + 1].v === "::") { z++; continue; } out.push(t[z]); }
    return out;
  }

  function parse(src) {
    var T = lex(src), i = 0, structs = {}, P = { funcs: [], globals: [], structs: structs, src: src };
    var END = { k: "end", v: "end of program", line: T.length ? T[T.length - 1].line : 1 };
    function pk(o) { return T[i + (o || 0)] || END; }
    function is(v, o) { var x = pk(o); return x.k !== "str" && x.k !== "chr" && x.v === v; }
    function nx() { return T[i++] || END; }
    function want(v, what) { if (!is(v)) throw new CErr("Expected " + (what || v) + " but found " + show(pk()), pk().line); return nx(); }
    function show(x) { return x.k === "end" ? "the end of the code" : x.k === "str" ? '"' + x.v + '"' : String(x.k === "chr" ? "'" + String.fromCharCode(x.v) + "'" : x.v); }
    function isType(o) { var x = pk(o); return x.k === "id" && (TYPES[x.v] || structs[x.v] || (x.v === "struct" && pk(o + 1).k === "id" && structs[pk(o + 1).v])); }
    function ident() { var x = nx(); if (x.k !== "id" || KW[x.v] || TYPES[x.v]) throw new CErr("Expected a name but found " + show(x), x.line); return x.v; }
    function type() {
      var ty = { b: "int", cst: false }, seen = 0, u = false, base = null, lng = 0, line = pk().line;
      while (pk().k === "id" && (TYPES[pk().v] || (!seen && !base && (structs[pk().v] || pk().v === "struct")))) {
        var w = nx().v; seen = 1;
        if (w === "struct") { base = "struct:" + ident(); continue; }
        if (structs[w]) { base = "struct:" + w; continue; }
        if (w === "const") ty.cst = true; else if (w === "inline" || w === "static" || w === "signed") { /* nothing */ }
        else if (w === "int" && (base === "short" || lng)) { /* short int, long int */ }
        else if (w === "unsigned") u = true; else if (w === "long") lng++; else if (w === "short") base = "short";
        else { if (base && base !== "short") throw new CErr("Two types in one declaration", line); base = w === "auto" ? "auto" : w; }
      }
      if (!seen) throw new CErr("Expected a type", line);
      if (!base || base === "int") base = lng ? "long" : (base || "int");
      if (u) base = base === "char" ? "uchar" : base === "int" ? "uint" : base === "long" ? "ulong" : base;
      if (base === "double" && lng) base = "double";
      ty.b = base; return ty;
    }
    // expressions
    var BIN = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", "<=", ">", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
    function expr() { var a = asg(); while (is(",")) { var l = nx().line; a = { k: "comma", a: a, b: asg(), line: l }; } return a; }
    function asg() {
      var a = tern();
      if (pk().k === "op" && /^(=|\+=|-=|\*=|\/=|%=|<<=|>>=|\|=|&=)$/.test(pk().v)) { var o = nx(); return { k: "asg", op: o.v, a: a, b: asg(), line: o.line }; }
      return a;
    }
    function tern() { var c = bin(0); if (is("?")) { var l = nx().line, a = asg(); want(":"); return { k: "tern", c: c, a: a, b: asg(), line: l }; } return c; }
    function bin(lv) {
      if (lv >= BIN.length) return unary();
      var a = bin(lv + 1);
      while (pk().k === "op" && BIN[lv].indexOf(pk().v) >= 0) { var o = nx(); a = { k: "bin", op: o.v, a: a, b: bin(lv + 1), line: o.line }; }
      return a;
    }
    function unary() {
      var x = pk();
      if (x.k === "op" && /^(\+\+|--)$/.test(x.v)) { nx(); return { k: "pre", op: x.v, a: unary(), line: x.line }; }
      if (x.k === "op" && /^[-+!~*&]$/.test(x.v)) { nx(); return { k: "un", op: x.v, a: unary(), line: x.line }; }
      if (is("(") && isType(1)) { var l = nx().line, ty = type(); var pt = 0; while (is("*")) { nx(); pt++; } want(")"); return { k: "cast", ty: ty, pt: pt, a: unary(), line: l }; }
      if (x.v === "sizeof" && x.k === "id") {
        nx(); if (is("(") && isType(1)) { nx(); var st = type(); want(")"); return { k: "sizeof", ty: st, line: x.line }; }
        return { k: "sizeof", a: unary(), line: x.line };
      }
      return post();
    }
    function args() { var a = []; want("("); if (!is(")")) { a.push(asg()); while (is(",")) { nx(); a.push(asg()); } } want(")", ") to close the call"); return a; }
    function post() {
      var a = prim();
      for (;;) {
        var x = pk();
        if (is("[")) { nx(); var ix = expr(); want("]"); a = { k: "idx", a: a, i: ix, line: x.line }; }
        else if (is("(") && a.k === "id") { a = { k: "call", f: a.n, args: args(), line: x.line }; }
        else if (is(".") || is("->")) { nx(); var m = nx(); if (m.k !== "id") throw new CErr("Expected a member name after " + x.v, m.line); if (is("(")) a = { k: "mcall", o: a, m: m.v, args: args(), arrow: x.v === "->", line: x.line }; else a = { k: "mem", a: a, n: m.v, arrow: x.v === "->", line: x.line }; }
        else if (x.k === "op" && (x.v === "++" || x.v === "--")) { nx(); a = { k: "post", op: x.v, a: a, line: x.line }; }
        else return a;
      }
    }
    function prim() {
      var x = nx();
      if (x.k === "num") return { k: "num", v: x.v, t: x.t, line: x.line };
      if (x.k === "chr") return { k: "chr", v: x.v, line: x.line };
      if (x.k === "str") { var s = x.v; while (pk().k === "str") s += nx().v; return { k: "str", v: s, line: x.line }; }
      if (x.k === "op" && x.v === "(") { var e = expr(); want(")", ") to close the bracket"); return { k: "paren", a: e, line: x.line }; }
      if (x.k === "op" && x.v === "{") { var it = []; if (!is("}")) { it.push(asg()); while (is(",")) { nx(); if (is("}")) break; it.push(asg()); } } want("}"); return { k: "init", items: it, line: x.line }; }
      if (x.k === "id") {
        if (x.v === "true" || x.v === "false") return { k: "num", v: x.v === "true" ? 1 : 0, t: "bool", line: x.line };
        if (x.v === "static_cast") { want("<"); var ty = type(); want(">"); want("("); var a = expr(); want(")"); return { k: "cast", ty: ty, pt: 0, a: a, line: x.line }; }
        if (is("::")) { nx(); var m2 = nx(); return { k: "scope", n: x.v + "::" + m2.v, line: x.line }; }
        if (KW[x.v] || TYPES[x.v]) throw new CErr("Did not expect " + x.v + " here", x.line);
        return { k: "id", n: x.v, line: x.line };
      }
      throw new CErr("Did not expect " + show(x) + " here", x.line);
    }
    function cond() { want("(", "( after the keyword"); var p0 = pk().p, e = expr(), p1 = T[i - 1].e; want(")", ") to close the condition"); e.src = src.slice(p0, p1); return e; }
    function srcOf(f) { var p0 = pk().p, e = f(), p1 = T[i - 1].e; if (e) e.src = src.slice(p0, p1); return e; }
    function declarators(ty, line) {
      var vs = [];
      do {
        var pt = 0, ref = false; while (is("*")) { nx(); pt++; } if (is("&")) { nx(); ref = true; }
        var nm = ident(), dims = [];
        while (is("[")) { nx(); dims.push(is("]") ? null : asg()); want("]"); }
        var init = null, ctor = null;
        if (is("=")) { nx(); init = asg(); }
        else if (is("(")) ctor = args();
        else if (is("{")) init = prim();
        vs.push({ n: nm, pt: pt, ref: ref, dims: dims, init: init, ctor: ctor });
      } while (is(",") && nx());
      want(";", "; at the end of the declaration");
      return { k: "decl", ty: ty, vars: vs, line: line };
    }
    function structDef() {
      var line = nx().line, nm = ident(); structs[nm] = { name: nm, fields: [] };
      want("{");
      while (!is("}")) { var ty = type(); var d = declarators(ty, pk().line); d.vars.forEach(function (v) { structs[nm].fields.push({ ty: ty, n: v.n, dims: v.dims, pt: v.pt }); }); }
      want("}");
      if (!is(";")) return declarators({ b: "struct:" + nm }, line);
      nx(); return null;
    }
    function stmt() {
      var x = pk(), line = x.line;
      if (is("{")) { nx(); var ss = []; while (!is("}")) { if (pk().k === "end") throw new CErr("A { is never closed with }", line); var s = stmt(); if (s) ss.push(s); } nx(); return { k: "block", ss: ss, line: line };}
      if (is(";")) { nx(); return { k: "empty", line: line }; }
      if (x.k === "id") switch (x.v) {
        case "if": nx(); var c = cond(), a = stmt(), b = null; if (is("else")) { nx(); b = stmt(); } return { k: "if", c: c, a: a, b: b, line: line };
        case "while": nx(); var c2 = cond(); return { k: "while", c: c2, s: stmt(), line: line };
        case "do": nx(); var body = stmt(); want("while", "while after the do body"); var c3 = cond(); want(";", "; after while (...)"); return { k: "do", s: body, c: c3, line: line, cl: c3.line || line };
        case "for":
          nx(); want("(");
          var init = null; if (isType()) init = declarators(type(), line); else if (is(";")) nx(); else { init = { k: "expr", e: srcOf(expr), line: line }; want(";"); }
          var fc = is(";") ? null : srcOf(expr); want(";", "; between the parts of for");
          var up = is(")") ? null : srcOf(expr); want(")");
          return { k: "for", init: init, c: fc, u: up, s: stmt(), line: line };
        case "switch":
          nx(); var se = cond(); want("{"); var cs = [];
          while (!is("}")) {
            if (is("case")) { nx(); var cv = tern(); want(":", ": after the case value"); cs.push({ v: cv, ss: [], line: x.line }); }
            else if (is("default")) { nx(); want(":"); cs.push({ def: true, ss: [] }); }
            else { if (!cs.length) throw new CErr("Statements in a switch must come after a case label", pk().line); var s2 = stmt(); if (s2) cs[cs.length - 1].ss.push(s2); }
          }
          nx(); return { k: "switch", e: se, cs: cs, line: line };
        case "break": nx(); want(";"); return { k: "break", line: line };
        case "continue": nx(); want(";"); return { k: "cont", line: line };
        case "return": nx(); var re = is(";") ? null : expr(); want(";", "; after return"); return { k: "ret", e: re, line: line };
        case "struct": if (pk(2).v === "{") return structDef(); break;
        case "goto": throw new CErr("goto is not supported in this stepper", line);
        case "using": while (!is(";")) nx(); nx(); return null;
      }
      if (isType()) return declarators(type(), line);
      var e = srcOf(expr); want(";", "; at the end of the statement");
      return { k: "expr", e: e, line: line };
    }
    while (pk().k !== "end") {
      if (is("using")) { while (!is(";")) nx(); nx(); continue; }
      if (is(";")) { nx(); continue; }
      if (is("struct") && pk(2).v === "{") { var sd = structDef(); if (sd) P.globals.push(sd); continue; }
      var line = pk().line, ty = type(), pt = 0;
      while (is("*")) { nx(); pt++; }
      if (pk(1).v === "(" && pk().k === "id") {
        var nm = ident(); nx(); var ps = [];
        if (!is(")") && !(is("void") && pk(1).v === ")")) do {
          var pty = type(), ppt = 0, ref = false; while (is("*")) { nx(); ppt++; } if (is("&")) { nx(); ref = true; }
          var pn = pk().k === "id" && !TYPES[pk().v] ? ident() : null, arr = false;
          while (is("[")) { nx(); if (!is("]")) asg(); want("]"); arr = true; }
          var def = null; if (is("=")) { nx(); def = asg(); }
          ps.push({ ty: pty, n: pn, pt: ppt + (arr ? 1 : 0), ref: ref, def: def, arr: arr });
        } while (is(",") && nx());
        if (is("void")) nx();
        want(")");
        if (is(";")) { nx(); P.protos = (P.protos || []).concat([{ n: nm, ps: ps }]); continue; }
        if (!is("{")) throw new CErr("Expected { to start the body of " + nm + "()", pk().line);
        P.funcs.push({ n: nm, ty: ty, pt: pt, ps: ps, body: stmt(), line: line });
      } else { while (pt-- > 0) i--; P.globals.push(declarators(ty, line)); }
    }
    // default arguments may sit on the prototype
    (P.protos || []).forEach(function (pr) { P.funcs.forEach(function (f) { if (f.n === pr.n && f.ps.length === pr.ps.length) pr.ps.forEach(function (q, k) { if (q.def && !f.ps[k].def) f.ps[k].def = q.def; }); }); });
    return P;
  }

  /* ---------- runtime ---------- */
  var SZ = { char: 1, uchar: 1, bool: 1, short: 2, int: 4, uint: 4, long: 8, ulong: 8, float: 4, double: 8, ptr: 8, string: 32 };
  var RANK = { bool: 1, char: 1, uchar: 1, short: 1, int: 2, uint: 3, long: 4, ulong: 5, float: 6, double: 7 };
  function isNum(t) { return RANK[t] != null; }
  function isInt(t) { return RANK[t] != null && RANK[t] < 6; }
  function fmtG(x, p) {
    if (!isFinite(x)) return isNaN(x) ? "nan" : x < 0 ? "-inf" : "inf";
    if (x === 0) return Object.is(x, -0) ? "-0" : "0";
    p = p || 6; var ex = x.toExponential(p - 1), e = +ex.split("e")[1];
    if (e < -4 || e >= p) { var mnt = ex.split("e")[0]; if (mnt.indexOf(".") >= 0) mnt = mnt.replace(/0+$/, "").replace(/\.$/, ""); return mnt + "e" + (e < 0 ? "-" : "+") + (Math.abs(e) < 10 ? "0" : "") + Math.abs(e); }
    var s = x.toFixed(Math.max(0, p - 1 - e)); if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, ""); return s;
  }
  function wrap(t, v) {
    switch (t) {
      case "int": return v | 0; case "uint": return v >>> 0; case "short": return (v << 16) >> 16;
      case "char": return (v << 24) >> 24; case "uchar": return v & 255; case "bool": return v ? 1 : 0;
      case "long": case "ulong": return Math.trunc(v); case "float": return Math.fround(v); default: return v;
    }
  }
  function hex(a) { return "0x" + a.toString(16); }
  function Run(prog, opts) {
    opts = opts || {};
    var R = { steps: [], out: "", err: null, files: {} }, MAX = opts.max || 3000;
    Object.keys(opts.files || {}).forEach(function (k) { R.files[k] = opts.files[k]; });
    var inp = opts.input || "", ip = 0, frames = [], addr = 0x7ffe1000, prev = {}, glob = [{}], fmt = { prec: 6, fixed: false, w: 0 };
    var funcs = {}; prog.funcs.forEach(function (f) { (funcs[f.n] = funcs[f.n] || []).push(f); });
    function E(m, l) { throw new CErr(m, l); }
    function sizeOf(t, s) { return t.indexOf("struct:") === 0 ? structSize(t.slice(7)) : SZ[t] || 8; }
    function structSize(n) { var st = prog.structs[n], s = 0, al = 1; st.fields.forEach(function (f) { var es = f.pt ? 8 : sizeOf(f.ty.b), a = Math.min(es, 8), cnt = 1; (f.dims || []).forEach(function (d) { cnt *= d ? constInt(d) : 1; }); s = Math.ceil(s / a) * a + es * cnt; al = Math.max(al, a); }); return Math.ceil(s / al) * al; }
    function constInt(e) { var v = ev(e); if (!isInt(v.t)) E("An array size must be a whole number", e.line); return v.v; }
    function alloc(sz) { var a = Math.ceil(addr / Math.min(sz, 8)) * Math.min(sz, 8); addr = a + sz; return a; }
    // make storage: returns a cell
    function mk(t, nm, dims, pt, init, line) {
      if (dims && dims.length) {
        var n = dims[0], items = [], base = null;
        for (var k = 0; k < n; k++) { var c = mk(t, nm + "[" + k + "]", dims.slice(1), pt, undefined, line); items.push(c); c.home = [items, k]; }
        return { t: "arr", el: dims.length > 1 ? "arr" : (pt ? "ptr" : t), v: items, nm: nm, addr: items.length ? items[0].addr : addr, dims: dims };
      }
      if (pt) return { t: "ptr", el: pt > 1 ? "ptr" : t, v: undefined, nm: nm, addr: alloc(8) };
      if (t.indexOf("struct:") === 0) {
        var st = prog.structs[t.slice(7)], f = {}, a0 = addr;
        st.fields.forEach(function (fd) { var d = (fd.dims || []).map(constInt); f[fd.n] = mk(fd.ty.b, nm + "." + fd.n, d, fd.pt, undefined, line); f[fd.n].home = [[f[fd.n]], 0]; });
        return { t: t, v: f, nm: nm, addr: a0, st: st };
      }
      if (t === "ofstream" || t === "ifstream" || t === "fstream") return { t: t, v: { name: null, pos: 0, fail: false, eof: false, open: false, mode: t }, nm: nm, addr: alloc(16) };
      return { t: t, v: undefined, nm: nm, addr: alloc(SZ[t] || 8) };
    }
    function scope() { return frames.length ? frames[frames.length - 1].sc : glob; }
    function find(n, line) {
      if (frames.length) { var sc = frames[frames.length - 1].sc; for (var k = sc.length - 1; k >= 0; k--) if (sc[k][n]) return sc[k][n]; }
      if (glob[0][n]) return glob[0][n];
      E("'" + n + "' was not declared. Check the spelling, or declare it before use", line);
    }
    function snap(line, note) {
      if (R.steps.length >= MAX) E("Stopped after " + MAX + " steps. Is there a loop that never ends?", line);
      var fs = [], gl = { fn: "globals", vars: [] };
      Object.keys(glob[0]).forEach(function (n) { gl.vars.push(vrow(n, glob[0][n], "g")); });
      if (gl.vars.length) fs.push(gl);
      frames.forEach(function (f, fi) {
        var vs = [];
        f.sc.forEach(function (s) { Object.keys(s).forEach(function (n) { vs.push(vrow(n, s[n], fi + ":" + n)); }); });
        fs.push({ fn: f.fn, vars: vs });
      });
      var fl = {}; Object.keys(R.files).forEach(function (k) { fl[k] = R.files[k]; });
      R.steps.push({ line: line, note: note || "", frames: fs, out: R.out, files: fl, inp: ip });
    }
    function vrow(n, c, key) {
      var cell = c.ref || c, s = showVal(cell), ch = prev[key] !== undefined && prev[key] !== s; prev[key] = s;
      return { n: n, t: tyName(cell), v: s, a: hex(cell.addr || 0), ch: ch, ref: c.ref ? c.refOf : null };
    }
    function tyName(c) { if (c.t === "arr") return (c.dims && c.dims.length ? tyBase(c) + c.dims.map(function (d) { return "[" + d + "]"; }).join("") : "array"); if (c.t === "ptr") return (c.el === "ptr" ? "?" : c.el.replace("struct:", "")) + "*"; return c.t.replace("struct:", "").replace("uint", "unsigned int").replace("uchar", "unsigned char"); }
    function tyBase(c) { var x = c; while (x.t === "arr" && x.v.length) x = x.v[0]; return x.t === "arr" ? "?" : x.t === "ptr" ? x.el + "*" : x.t.replace("struct:", ""); }
    function showVal(c, d) {
      d = d || 0;
      if (c.t === "arr") {
        if (c.el === "char") { var s = ""; for (var k = 0; k < c.v.length; k++) { var cv = c.v[k].v; if (cv === undefined) { s += "?"; continue; } if (cv === 0) break; s += String.fromCharCode(cv); } return '"' + s + '"'; }
        if (d > 2) return "{…}";
        return "{" + c.v.map(function (x) { return showVal(x, d + 1); }).join(", ") + "}";
      }
      if (c.t.indexOf("struct:") === 0) return "{" + Object.keys(c.v).map(function (k) { return k + ": " + showVal(c.v[k], d + 1); }).join(", ") + "}";
      if (/stream$/.test(c.t)) return c.v.open ? "open " + c.v.name : "closed";
      if (c.v === undefined) return "?";
      return showScalar({ t: c.t, v: c.v, el: c.el });
    }
    function ptrAddr(p) { var L = p.list; if (!L || !L.length) return 0; var b = L[0].addr, s = L.length > 1 ? L[1].addr - L[0].addr : sizeOf(p.el === "ptr" ? "ptr" : L[0].t === "arr" ? "int" : L[0].t); return b + p.i * (s || 4); }
    function showScalar(x) {
      switch (x.t) {
        case "char": case "uchar": return x.v >= 32 && x.v < 127 ? "'" + String.fromCharCode(x.v) + "' (" + x.v + ")" : x.v === 0 ? "'\\0' (0)" : x.v === 10 ? "'\\n' (10)" : String(x.v);
        case "bool": return x.v ? "true" : "false";
        case "double": case "float": return fmtG(x.v);
        case "string": return '"' + x.v + '"';
        case "cstr": return '"' + x.v + '"';
        case "ptr": if (!x.v || !x.v.list) return "nullptr"; var L = x.v.list, tg = L[x.v.i]; return hex(ptrAddr(x.v)) + (tg ? " → " + tg.nm : " (past the end)");
        default: return String(x.v);
      }
    }
    // value helpers
    function rv(c, line) {
      if (c.t === "arr") return { t: "ptr", v: { list: c.v, i: 0, el: c.el }, el: c.el };
      if (c.v === undefined && !/stream$/.test(c.t)) E("'" + c.nm + "' is used before it has a value (in C++ it would hold garbage)", line);
      if (c.t.indexOf("struct:") === 0) return { t: c.t, v: c.v, st: true };
      return { t: c.t, v: c.v, el: c.el, cell: c };
    }
    function conv(v, t, line) {
      if (t === "auto") return v;
      if (v.t === "void") E("A void function gives no value to use", line);
      if (isNum(t)) {
        if (v.t === "ptr" && t === "bool") return { t: t, v: v.v && v.v.list ? 1 : 0 };
        if (!isNum(v.t)) E("Cannot turn a " + nice(v.t) + " into " + t, line);
        var x = v.v; if (isInt(t) && !isInt(v.t)) { if (!isFinite(x)) E("A non-finite value cannot be stored in an " + t, line); x = Math.trunc(x); }
        return { t: t, v: wrap(t, x) };
      }
      if (t === "string") { if (v.t === "string" || v.t === "cstr") return { t: t, v: v.v }; if (v.t === "ptr" && v.el === "char") return { t: t, v: cstrOf(v) }; E("Cannot store a " + nice(v.t) + " in a string", line); }
      if (t === "ptr") { if (v.t === "ptr") return v; if (isInt(v.t) && v.v === 0) return { t: "ptr", v: null }; if (v.t === "cstr") return { t: "ptr", el: "char", v: { list: strCells(v.v), i: 0, el: "char" } }; E("Cannot store a " + nice(v.t) + " in a pointer", line); }
      if (t.indexOf("struct:") === 0) { if (v.t !== t) E("Cannot store a " + nice(v.t) + " in a " + t.slice(7), line); return v; }
      return v;
    }
    function nice(t) { return t === "cstr" ? "text in quotes" : t.replace("struct:", ""); }
    function strCells(s) { var L = []; for (var k = 0; k <= s.length; k++) { var c = { t: "char", v: k < s.length ? s.charCodeAt(k) : 0, nm: '"' + s + '"[' + k + "]", addr: 0x404000 + k }; c.home = [L, k]; L.push(c); } return L; }
    function cstrOf(p, line) { if (p.t === "cstr") return p.v; var s = "", L = p.v.list, k = p.v.i; for (;;) { if (k >= L.length) E("The text has no '\\0' at its end", line); var c = L[k].v; if (c === undefined) E("Reading a char array that was never filled", line); if (c === 0) return s; s += String.fromCharCode(c); k++; } }
    function store(c, v, line) {
      if (c.t === "arr") E("You cannot assign to a whole array. Copy it element by element (or use strcpy for text)", line);
      if (c.cst && c.v !== undefined) E("'" + c.nm + "' is const and cannot be changed", line);
      if (c.t.indexOf("struct:") === 0) { var w = conv(v, c.t, line); Object.keys(c.v).forEach(function (k) { copyCell(c.v[k], w.v[k], line); }); return; }
      if (/stream$/.test(c.t)) E("A stream cannot be copied", line);
      var x = conv(v, c.t, line); c.v = x.v; if (c.t === "ptr" && x.v) c.el = x.v.el || x.el;
    }
    function copyCell(dst, src, line) { if (dst.t === "arr") { dst.v.forEach(function (d, k) { copyCell(d, src.v[k], line); }); return; } if (dst.t.indexOf("struct:") === 0) { Object.keys(dst.v).forEach(function (k) { copyCell(dst.v[k], src.v[k], line); }); return; } dst.v = src.v; if (dst.t === "ptr") dst.el = src.el; }
    function initCell(c, e, line) {
      if (c.t === "arr") {
        if (e.k === "str") { if (c.el !== "char") E("Only a char array can be filled from text", line); if (e.v.length + 1 > c.v.length) E("The text \"" + e.v + "\" needs " + (e.v.length + 1) + " chars with its '\\0', but the array has " + c.v.length, line); for (var k = 0; k < c.v.length; k++) c.v[k].v = k < e.v.length ? e.v.charCodeAt(k) : 0; return; }
        if (e.k !== "init") E("An array is filled with a list in braces { }", line);
        var items = e.items;
        if (c.dims.length > 1 && items.length && items[0].k !== "init") { // flat list for 2D
          var flat = []; (function walk(x) { x.v.forEach(function (y) { if (y.t === "arr") walk(y); else flat.push(y); }); })(c);
          if (items.length > flat.length) E("Too many values for the array", line);
          flat.forEach(function (fc, k) { if (k < items.length) store(fc, ev(items[k]), line); else zero(fc); }); return;
        }
        if (items.length > c.v.length) E("Too many values: the array holds " + c.v.length, line);
        c.v.forEach(function (x, k) { if (k < items.length) initCell(x, items[k], line); else zero(x); });
        return;
      }
      if (c.t.indexOf("struct:") === 0 && e.k === "init") { var ks = Object.keys(c.v); if (e.items.length > ks.length) E("Too many values for the structure", line); ks.forEach(function (k, j) { if (j < e.items.length) initCell(c.v[k], e.items[j], line); else zero(c.v[k]); }); return; }
      if (e.k === "init") { if (e.items.length > 1) E("Too many values in braces", line); if (!e.items.length) { zero(c); return; } e = e.items[0]; }
      store(c, ev(e), line);
    }
    function zero(c) { if (c.t === "arr") c.v.forEach(zero); else if (c.t.indexOf("struct:") === 0) Object.keys(c.v).forEach(function (k) { zero(c.v[k]); }); else if (c.t === "string") c.v = ""; else if (c.t === "ptr") c.v = null; else if (!/stream$/.test(c.t)) c.v = 0; }
    function truth(v, line) { if (v.t === "ptr") return !!(v.v && v.v.list); if (/stream$/.test(v.t)) return !v.v.fail; if (!isNum(v.t)) E("A " + nice(v.t) + " cannot be used as a condition", line); return v.v !== 0; }
    function num(v, line) { if (!isNum(v.t)) E("Expected a number but got a " + nice(v.t), line); return v; }
    function arith(op, a, b, line) {
      if (op === "+" || op === "-") {
        if (a.t === "ptr" && isInt(b.t)) return { t: "ptr", v: { list: a.v.list, i: a.v.i + (op === "+" ? b.v : -b.v), el: a.v.el }, el: a.v.el };
        if (b.t === "ptr" && isInt(a.t) && op === "+") return arith(op, b, a, line);
        if (a.t === "ptr" && b.t === "ptr" && op === "-") { if (a.v.list !== b.v.list) E("Subtracting pointers into different arrays", line); return { t: "long", v: a.v.i - b.v.i }; }
      }
      if (op === "+" && (a.t === "string" || b.t === "string")) {
        var sa = a.t === "char" ? String.fromCharCode(a.v) : a.t === "cstr" || a.t === "string" ? a.v : null, sb = b.t === "char" ? String.fromCharCode(b.v) : b.t === "cstr" || b.t === "string" ? b.v : null;
        if (sa == null || sb == null) E("A string can be joined only with text or a char", line);
        return { t: "string", v: sa + sb };
      }
      if (a.t === "cstr" && b.t === "cstr") E("Two quoted texts cannot be added with +. Use a string variable", line);
      num(a, line); num(b, line);
      var rt = RANK[a.t] >= RANK[b.t] ? a.t : b.t; if (RANK[rt] < 2) rt = "int";
      if (rt === "float" && (a.t === "double" || b.t === "double")) rt = "double";
      var x = a.v, y = b.v, r;
      switch (op) {
        case "+": r = x + y; break; case "-": r = x - y; break; case "*": r = rt === "int" ? Math.imul(x, y) : x * y; break;
        case "/": if (isInt(rt)) { if (y === 0) E("Division by zero: the program would crash here", line); r = Math.trunc(x / y); } else r = x / y; break;
        case "%": if (!isInt(rt)) E("% works only on whole numbers (int, long, char). Use fmod() for doubles", line); if (y === 0) E("% by zero: the program would crash here", line); r = x % y; break;
        case "|": r = x | y; break; case "&": r = x & y; break; case "^": r = x ^ y; break;
      }
      return { t: rt, v: wrap(rt, r) };
    }
    function compare(op, a, b, line) {
      var x, y;
      if ((a.t === "string" || a.t === "cstr") && (b.t === "string" || b.t === "cstr")) { if (a.t === "cstr" && b.t === "cstr") E("Comparing two quoted texts compares addresses. Use strcmp or string", line); x = a.v; y = b.v; }
      else if (a.t === "ptr" || b.t === "ptr") { x = a.t === "ptr" ? (a.v ? ptrAddr(a.v) : 0) : a.v; y = b.t === "ptr" ? (b.v ? ptrAddr(b.v) : 0) : b.v; }
      else { num(a, line); num(b, line); x = a.v; y = b.v; }
      var r = op === "==" ? x === y : op === "!=" ? x !== y : op === "<" ? x < y : op === "<=" ? x <= y : op === ">" ? x > y : x >= y;
      return { t: "bool", v: r ? 1 : 0 };
    }
    function deref(p, line) {
      if (p.t !== "ptr") E("* needs a pointer", line);
      if (!p.v || !p.v.list) E("Dereferencing a null pointer: the program would crash", line);
      var c = p.v.list[p.v.i]; if (!c) E("The pointer points outside its array (index " + p.v.i + ")", line);
      return c;
    }
    function lv(e) {
      switch (e.k) {
        case "id": var c = find(e.n, e.line); return c.ref || c;
        case "paren": return lv(e.a);
        case "idx": {
          var b = e.a, ix = ev(e.i); if (!isInt(ix.t)) E("An index must be a whole number", e.line);
          if (b.k === "id" || b.k === "idx" || b.k === "mem") {
            var bc = lv(b);
            if (bc.t === "arr") { if (ix.v < 0 || ix.v >= bc.v.length) E("Index " + ix.v + " is outside " + bc.nm + "[0.." + (bc.v.length - 1) + "]. C++ would not stop you, but this is a bug", e.line); return bc.v[ix.v]; }
            if (bc.t === "string") { if (bc.v === undefined) E("'" + bc.nm + "' has no value yet", e.line); var k = ix.v; if (k < 0 || k >= bc.v.length) E("Index " + k + " is outside the string (length " + bc.v.length + ")", e.line); return { t: "char", nm: bc.nm + "[" + k + "]", addr: bc.addr + k, get v() { return bc.v.charCodeAt(k); }, set v(x) { bc.v = bc.v.slice(0, k) + String.fromCharCode(x) + bc.v.slice(k + 1); } }; }
          }
          var pv = ev(b); if (pv.t !== "ptr") E("[ ] needs an array, a pointer or a string", e.line);
          return deref({ t: "ptr", v: { list: pv.v && pv.v.list, i: (pv.v ? pv.v.i : 0) + ix.v, el: pv.el } }, e.line);
        }
        case "mem": { var o = e.arrow ? deref(ev(e.a), e.line) : lv(e.a); if (o.t.indexOf("struct:") !== 0) E("'." + e.n + "' needs a structure variable", e.line); if (!o.v[e.n]) E(o.t.slice(7) + " has no member '" + e.n + "'", e.line); return o.v[e.n]; }
        case "un": if (e.op === "*") return deref(ev(e.a), e.line); break;
        case "pre": ev(e); return lv(e.a);
        case "asg": ev(e); return lv(e.a);
      }
      E("This needs a variable (something that can be changed) here", e.line);
    }
    function ev(e) {
      switch (e.k) {
        case "num": return { t: e.t, v: e.v };
        case "chr": return { t: "char", v: e.v };
        case "str": return { t: "cstr", v: e.v };
        case "paren": return ev(e.a);
        case "comma": ev(e.a); return ev(e.b);
        case "scope": var F = { "ios::app": 1, "ios::out": 2, "ios::in": 4, "ios::trunc": 8, "ios::binary": 16, "ios::ate": 32 }; if (F[e.n] == null) E("Unknown name " + e.n, e.line); return { t: "int", v: F[e.n] };
        case "init": E("A list in braces can only start a declaration", e.line);
        case "id":
          if (e.n === "cout" || e.n === "cerr") return { t: "ostream" };
          if (e.n === "cin") return { t: "istream", v: R.cin = R.cin || { fail: false } };
          if (e.n === "endl") return { t: "manip", m: "endl" };
          if (/^(fixed|left|right|showpoint|oct|hex|dec)$/.test(e.n)) return { t: "manip", m: e.n };
          if (e.n === "NULL" || e.n === "nullptr") return { t: "ptr", v: null };
          if (e.n === "INT_MAX") return { t: "int", v: 2147483647 }; if (e.n === "INT_MIN") return { t: "int", v: -2147483648 };
          if (e.n === "M_PI") return { t: "double", v: Math.PI };
          var c = find(e.n, e.line); c = c.ref || c;
          if (/stream$/.test(c.t)) return { t: c.t, v: c.v, cell: c };
          return rv(c, e.line);
        case "idx": case "mem": return rv(lv(e), e.line);
        case "tern": return truth(ev(e.c), e.line) ? ev(e.a) : ev(e.b);
        case "cast": { var v = ev(e.a); if (e.pt) return conv(v, "ptr", e.line); return conv(v, e.ty.b, e.line); }
        case "sizeof": {
          if (e.ty) return { t: "long", v: sizeOf(e.ty.b) };
          if (e.a.k === "id" || e.a.k === "paren" && e.a.a.k === "id") { var sc = lv(e.a.k === "paren" ? e.a.a : e.a); return { t: "long", v: cellSize(sc) }; }
          var sv = ev(e.a); return { t: "long", v: sv.t === "cstr" ? sv.v.length + 1 : sizeOf(sv.t) };
        }
        case "un": {
          if (e.op === "&") { var tc = lv(e.a); var hm = tc.home || [[tc], 0]; tc.home = hm; return { t: "ptr", v: { list: hm[0], i: hm[1], el: tc.t === "arr" ? "arr" : tc.t }, el: tc.t }; }
          if (e.op === "*") return rv(deref(ev(e.a), e.line), e.line);
          var a = ev(e.a);
          if (e.op === "!") return { t: "bool", v: truth(a, e.line) ? 0 : 1 };
          num(a, e.line);
          var t = RANK[a.t] < 2 ? "int" : a.t;
          if (e.op === "-") return { t: t, v: wrap(t, -a.v) };
          if (e.op === "~") return { t: t, v: wrap(t, ~a.v) };
          return { t: t, v: a.v };
        }
        case "pre": case "post": {
          var pc = lv(e.a); if (pc.v === undefined) E("'" + pc.nm + "' is used before it has a value", e.line);
          var old = { t: pc.t, v: pc.v, el: pc.el }, d = e.op === "++" ? 1 : -1;
          if (pc.t === "ptr") pc.v = { list: pc.v.list, i: pc.v.i + d, el: pc.v.el };
          else { if (!isNum(pc.t)) E(e.op + " needs a number", e.line); if (pc.t === "bool") E("++ and -- cannot be used on a bool", e.line); pc.v = wrap(pc.t, pc.v + d); }
          return e.k === "pre" ? { t: pc.t, v: pc.v, el: pc.el } : old;
        }
        case "asg": {
          var ac = lv(e.a);
          if (e.op === "=") { var rvv = ev(e.b); store(ac, rvv, e.line); return ac.t.indexOf("struct:") === 0 ? { t: ac.t, v: ac.v } : { t: ac.t, v: ac.v, el: ac.el }; }
          var cur = rv(ac, e.line), rhs = ev(e.b), o = e.op.slice(0, -1);
          if (ac.t === "string" && o === "+") { ac.v = arith("+", cur, rhs, e.line).v; return { t: "string", v: ac.v }; }
          store(ac, arith(o, cur, rhs, e.line), e.line); return { t: ac.t, v: ac.v, el: ac.el };
        }
        case "bin": {
          if (e.op === "&&") return { t: "bool", v: truth(ev(e.a), e.line) && truth(ev(e.b), e.line) ? 1 : 0 };
          if (e.op === "||") return { t: "bool", v: truth(ev(e.a), e.line) || truth(ev(e.b), e.line) ? 1 : 0 };
          var l = ev(e.a);
          if (e.op === "<<" && (l.t === "ostream" || l.t === "ofstream" || l.t === "fstream")) { write(l, ev(e.b), e.line); return l; }
          if (e.op === ">>" && (l.t === "istream" || l.t === "ifstream" || l.t === "fstream")) { read(l, e.b, e.line); return l; }
          var r = ev(e.b);
          if (/^(==|!=|<|<=|>|>=)$/.test(e.op)) return compare(e.op, l, r, e.line);
          if (e.op === "<<" || e.op === ">>") { num(l, e.line); num(r, e.line); var st = RANK[l.t] < 2 ? "int" : l.t; return { t: st, v: wrap(st, e.op === "<<" ? l.v << r.v : l.v >> r.v) }; }
          return arith(e.op, l, r, e.line);
        }
        case "call": return call(e);
        case "mcall": return mcall(e);
      }
      E("Cannot work out this expression", e.line);
    }
    function cellSize(c) { if (c.t === "arr") return c.v.length * cellSize(c.v[0]); return sizeOf(c.t); }
    // ---- streams
    function write(s, v, line) {
      var txt;
      if (v.t === "manip") { if (v.m === "endl") txt = "\n"; else { if (v.m === "fixed") fmt.fixed = true; if (/^(oct|hex|dec)$/.test(v.m)) fmt.base = { oct: 8, hex: 16, dec: 10 }[v.m]; return; } }
      else if (v.t === "setw") { fmt.w = v.v; return; }
      else if (v.t === "setp") { fmt.prec = v.v; return; }
      else if (v.t === "ostream" || v.t === "istream") E("Cannot print a stream", line);
      else if (v.t === "void") E("This function returns nothing (void), so there is nothing to print", line);
      else if (v.t === "ptr" && v.el === "char" && v.v) txt = cstrOf(v, line);
      else if (v.t === "ptr") txt = v.v && v.v.list ? hex(ptrAddr(v.v)) : "0";
      else if (v.st) E("A whole structure cannot be printed with <<. Print its members", line);
      else if (v.t === "char" || v.t === "uchar") txt = String.fromCharCode(v.v & 255);
      else if (v.t === "double" || v.t === "float") txt = fmt.fixed ? v.v.toFixed(fmt.prec) : fmtG(v.v, fmt.prec || 6);
      else txt = fmt.base && fmt.base !== 10 && isInt(v.t) && v.t !== "bool" ? (v.v < 0 ? (v.v >>> 0) : v.v).toString(fmt.base) : String(v.v);
      if (fmt.w && txt.length < fmt.w) txt = " ".repeat(fmt.w - txt.length) + txt; fmt.w = 0;
      if (s.t === "ostream") R.out += txt;
      else { var f = s.v; if (!f.open || f.mode === "ifstream") { f.fail = true; return; } R.files[f.name] = (R.files[f.name] || "") + txt; }
    }
    function srcText(s) { return s.t === "istream" ? inp : (R.files[s.v.name] || ""); }
    function getPos(s) { return s.t === "istream" ? ip : s.v.pos; }
    function setPos(s, p) { if (s.t === "istream") ip = p; else s.v.pos = p; }
    function flags(s) { return s.t === "istream" ? (R.cin = R.cin || { fail: false }) : s.v; }
    function read(s, target, line) {
      var st = flags(s); if (st.fail) return;
      if (s.t !== "istream" && (!s.v.open || s.v.mode === "ofstream")) { st.fail = true; return; }
      var c = lv(target), txt = srcText(s), p = getPos(s);
      while (p < txt.length && /\s/.test(txt[p])) p++;
      if (p >= txt.length) { setPos(s, p); st.eof = true; st.fail = true; if (s.t === "istream") E("The program waits for input here. Type more values in the input box", line); return; }
      var t = c.t, m;
      if (t === "char" || t === "uchar") { c.v = txt.charCodeAt(p); setPos(s, p + 1); return; }
      if (t === "string" || (t === "arr" && c.el === "char")) {
        m = txt.slice(p).match(/^\S+/)[0];
        if (t === "string") c.v = m; else { if (m.length >= c.v.length) E("The word \"" + m + "\" does not fit in " + c.nm + " (it needs " + (m.length + 1) + " chars)", line); for (var k = 0; k < c.v.length; k++) c.v[k].v = k < m.length ? m.charCodeAt(k) : 0; }
        setPos(s, p + m.length); if (p + m.length >= txt.length) st.eof = true; return;
      }
      if (isNum(t)) {
        m = txt.slice(p).match(isInt(t) ? /^[+-]?\d+/ : /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/);
        if (!m) { st.fail = true; c.v = 0; if (s.t === "istream") E("cin expected a number for '" + c.nm + "' but found \"" + txt.slice(p).split(/\s/)[0] + "\"", line); return; }
        store(c, { t: isInt(t) ? "long" : "double", v: +m[0] }, line); setPos(s, p + m[0].length); if (p + m[0].length >= txt.length) st.eof = true; return;
      }
      E("cin >> cannot read into this", line);
    }
    function getline(s, c, line, n) {
      var st = flags(s); if (st.fail) return;
      var txt = srcText(s), p = getPos(s);
      if (p >= txt.length) { st.eof = true; st.fail = true; if (s.t === "istream") E("The program waits for a line of input here. Type it in the input box", line); return; }
      var e = txt.indexOf("\n", p), ln = e < 0 ? txt.slice(p) : txt.slice(p, e);
      setPos(s, e < 0 ? txt.length : e + 1); if (e < 0) st.eof = true;
      if (c.t === "string") c.v = ln;
      else if (c.t === "arr" && c.el === "char") { var lim = Math.min(n || c.v.length, c.v.length) - 1; ln = ln.slice(0, lim); for (var k = 0; k < c.v.length; k++) c.v[k].v = k < ln.length ? ln.charCodeAt(k) : 0; }
      else E("getline needs a string or a char array", line);
    }
    // ---- calls
    function strArg(v, line) { if (v.t === "cstr" || v.t === "string") return v.v; if (v.t === "ptr" && v.el === "char") return cstrOf(v, line); E("Expected text (a char array)", line); }
    function fillStr(p, s, line, what) { if (p.t !== "ptr" || p.el !== "char") E(what + " needs a char array to write into", line); var L = p.v.list, i0 = p.v.i; if (i0 + s.length + 1 > L.length) E(what + " overflow: \"" + s + "\" needs " + (s.length + 1) + " chars but only " + (L.length - i0) + " fit. Real C++ would overwrite other memory", line); for (var k = 0; k <= s.length; k++) L[i0 + k].v = k < s.length ? s.charCodeAt(k) : 0; }
    var BUILT = {
      pow: function (a) { return { t: "double", v: Math.pow(a[0].v, a[1].v) }; }, sqrt: function (a, l) { if (a[0].v < 0) return { t: "double", v: NaN }; return { t: "double", v: Math.sqrt(a[0].v) }; },
      fabs: function (a) { return { t: "double", v: Math.abs(a[0].v) }; }, abs: function (a) { return { t: isInt(a[0].t) ? "int" : "double", v: Math.abs(a[0].v) }; },
      floor: function (a) { return { t: "double", v: Math.floor(a[0].v) }; }, ceil: function (a) { return { t: "double", v: Math.ceil(a[0].v) }; },
      round: function (a) { return { t: "double", v: Math.sign(a[0].v) * Math.round(Math.abs(a[0].v)) }; }, fmod: function (a) { return { t: "double", v: a[0].v % a[1].v }; },
      log: function (a) { return { t: "double", v: Math.log(a[0].v) }; }, log10: function (a) { return { t: "double", v: Math.log10(a[0].v) }; }, exp: function (a) { return { t: "double", v: Math.exp(a[0].v) }; },
      sin: function (a) { return { t: "double", v: Math.sin(a[0].v) }; }, cos: function (a) { return { t: "double", v: Math.cos(a[0].v) }; },
      max: function (a) { return a[0].v >= a[1].v ? a[0] : a[1]; }, min: function (a) { return a[0].v <= a[1].v ? a[0] : a[1]; },
      toupper: function (a) { var c = a[0].v; return { t: "int", v: c >= 97 && c <= 122 ? c - 32 : c }; }, tolower: function (a) { var c = a[0].v; return { t: "int", v: c >= 65 && c <= 90 ? c + 32 : c }; },
      isupper: function (a) { return { t: "bool", v: a[0].v >= 65 && a[0].v <= 90 ? 1 : 0 }; }, islower: function (a) { return { t: "bool", v: a[0].v >= 97 && a[0].v <= 122 ? 1 : 0 }; },
      isdigit: function (a) { return { t: "bool", v: a[0].v >= 48 && a[0].v <= 57 ? 1 : 0 }; }, isalpha: function (a) { var c = a[0].v | 32; return { t: "bool", v: c >= 97 && c <= 122 ? 1 : 0 }; },
      isspace: function (a) { return { t: "bool", v: /\s/.test(String.fromCharCode(a[0].v)) ? 1 : 0 }; },
      setw: function (a) { return { t: "setw", v: a[0].v }; }, setprecision: function (a) { return { t: "setp", v: a[0].v }; },
      strlen: function (a, l) { return { t: "long", v: strArg(a[0], l).length }; },
      strcpy: function (a, l) { fillStr(a[0], strArg(a[1], l), l, "strcpy"); return a[0]; },
      strcat: function (a, l) { fillStr(a[0], strArg(a[0], l) + strArg(a[1], l), l, "strcat"); return a[0]; },
      strcmp: function (a, l) { var x = strArg(a[0], l), y = strArg(a[1], l); return { t: "int", v: x === y ? 0 : x < y ? -1 : 1 }; }
    };
    var NARGS = { pow: 2, fmod: 2, max: 2, min: 2, strcpy: 2, strcat: 2, strcmp: 2 };
    function call(e) {
      var fs = funcs[e.f];
      if (!fs) {
        if (e.f === "getline") { if (e.args.length < 2) E("getline needs a stream and a string", e.line); var s = ev(e.args[0]); getline(s, lv(e.args[1]), e.line); return s; }
        if (e.f === "exit") throw { exit: true };
        if (e.f === "system") return { t: "int", v: 0 };
        var b = BUILT[e.f]; if (!b) E("There is no function called " + e.f + "(). Check the spelling, or write it above main", e.line);
        var n = NARGS[e.f] || 1; if (e.args.length !== n) E(e.f + "() needs " + n + " argument" + (n > 1 ? "s" : ""), e.line);
        var av = e.args.map(ev);
        if (!/^str/.test(e.f) && e.f !== "setw" && e.f !== "setprecision") av.forEach(function (x) { num(x, e.line); });
        return b(av, e.line);
      }
      var avs = e.args.map(function (a) { return a; });
      var f = pick(fs, e), vals = [];
      if (frames.length > 250) E("Too many calls inside calls. Does the recursion reach its base case?", e.line);
      var sc = {}, args0 = [];
      f.ps.forEach(function (p, k) {
        var ae = k < avs.length ? avs[k] : p.def;
        if (p.ref) { var rc = lv(ae); sc[p.n || "_" + k] = { ref: rc, refOf: rc.nm, t: rc.t, nm: p.n }; args0.push(rc.nm); return; }
        var v = ev(ae), c = mk(p.ty.b, p.n || "_" + k, null, p.pt);
        if (p.pt && v.t === "ptr") { c.v = v.v; c.el = v.el || p.ty.b; } else store(c, v, e.line);
        sc[p.n || "_" + k] = c; vals.push(v); args0.push(showScalar(v.st ? { t: "int", v: 0 } : v));
      });
      frames.push({ fn: f.n + "()", sc: [sc] });
      snap(f.line, "Call " + f.n + "(" + args0.join(", ") + "): a new frame is pushed on the call stack");
      var r = execBody(f.body), out;
      if (r && r.r) out = f.ty.b === "void" && !f.pt ? { t: "void" } : conv(r.r, f.pt ? "ptr" : f.ty.b, e.line);
      else { if (f.ty.b !== "void" && f.n !== "main") E(f.n + "() reached its end without a return value", f.line); out = { t: "void" }; }
      snap(e.line, f.n + "() returns" + (out.t === "void" ? "" : " " + showScalar(out)) + " and its frame is removed");
      frames.pop();
      return out;
    }
    function argType(a) {
      if (a.k === "num") return a.t; if (a.k === "chr") return "char"; if (a.k === "str") return "cstr";
      if (a.k === "id") { try { var c = find(a.n, a.line); c = c.ref || c; return c.t === "arr" ? "ptr" : c.t; } catch (x) { return "?"; } }
      if (a.k === "cast") return a.ty.b;
      return "?";
    }
    function rankConv(f, t) {
      if (f === t || f === "?") return f === "?" ? 2 : 0;
      if (t === "ptr" || f === "ptr") return f === t ? 0 : 9;
      if (t === "string") return f === "cstr" ? 3 : 9;
      if (f === "cstr" || f === "string") return 9;
      if (t.indexOf("struct:") === 0 || f.indexOf("struct:") === 0) return 9;
      if (t === "int" && RANK[f] === 1) return 1;
      if (t === "double" && f === "float") return 1;
      return isNum(f) && isNum(t) ? 2 : 9;
    }
    function pick(fs, e) {
      var n = e.args.length, ok = fs.filter(function (f) { var need = f.ps.filter(function (p) { return !p.def; }).length; return n >= need && n <= f.ps.length; });
      if (!ok.length) E(e.f + "() is called with " + n + " argument" + (n === 1 ? "" : "s") + " but no version of it takes that many", e.line);
      if (ok.length === 1) return ok[0];
      var at = e.args.map(argType), best = null, bs = null, tie = false;
      ok.forEach(function (f) {
        var sc = at.map(function (t, k) { var pt = f.ps[k].pt ? "ptr" : f.ps[k].ty.b; return rankConv(t, pt); });
        if (sc.some(function (x) { return x > 3; })) return;
        if (!best) { best = f; bs = sc; return; }
        var better = sc.every(function (x, k) { return x <= bs[k]; }) && sc.some(function (x, k) { return x < bs[k]; }), worse = bs.every(function (x, k) { return x <= sc[k]; }) && bs.some(function (x, k) { return x < sc[k]; });
        if (better) { best = f; bs = sc; tie = false; } else if (!worse) tie = true;
      });
      if (!best) E("No version of " + e.f + "() fits these arguments", e.line);
      if (tie) E("The call " + e.f + "(...) is ambiguous: two versions fit equally well", e.line);
      return best;
    }
    function execBody(b) { var r = exec(b); return r && r.r ? r : null; }
    function mcall(e) {
      var o = e.o, av;
      if (o.k === "id" && (o.n === "cin")) {
        var cs = { t: "istream" };
        if (e.m === "getline") { getline(cs, lv(e.args[0]), e.line, e.args[1] ? ev(e.args[1]).v : 0); return cs; }
        if (e.m === "get") { var cc = lv(e.args[0]); var st = flags(cs); if (ip >= inp.length) { st.fail = true; E("The program waits for input here", e.line); } cc.v = inp.charCodeAt(ip++); return cs; }
        if (e.m === "ignore") { var k = inp.indexOf("\n", ip); ip = k < 0 ? inp.length : k + 1; return { t: "void" }; }
        if (e.m === "fail") return { t: "bool", v: flags(cs).fail ? 1 : 0 };
        E("cin." + e.m + "() is not supported here", e.line);
      }
      var c = lv(o); if (c.ref) c = c.ref;
      if (c.t === "string") {
        if (c.v === undefined) E("'" + c.nm + "' has no value yet", e.line);
        av = e.args.map(ev); var s = c.v;
        switch (e.m) {
          case "length": case "size": return { t: "long", v: s.length };
          case "empty": return { t: "bool", v: s.length ? 0 : 1 };
          case "substr": var p0 = av[0] ? av[0].v : 0, ln = av[1] ? av[1].v : s.length; if (p0 > s.length) E("substr start is past the end of the string", e.line); return { t: "string", v: s.substr(p0, ln) };
          case "find": var f = s.indexOf(av[0].t === "char" ? String.fromCharCode(av[0].v) : av[0].v, av[1] ? av[1].v : 0); return { t: "long", v: f };
          case "at": if (av[0].v < 0 || av[0].v >= s.length) E("at(" + av[0].v + ") is out of range", e.line); return { t: "char", v: s.charCodeAt(av[0].v) };
          case "append": c.v = s + (av[0].t === "char" ? String.fromCharCode(av[0].v) : av[0].v); return { t: "string", v: c.v };
          case "c_str": return { t: "cstr", v: s };
        }
        E("string." + e.m + "() is not supported here", e.line);
      }
      if (/stream$/.test(c.t)) {
        var f2 = c.v;
        switch (e.m) {
          case "open": var nm = strArg(ev(e.args[0]), e.line), mode = e.args[1] ? ev(e.args[1]).v : 0; openF(c, nm, mode, e.line); return { t: "void" };
          case "close": f2.open = false; return { t: "void" };
          case "is_open": return { t: "bool", v: f2.open ? 1 : 0 };
          case "eof": return { t: "bool", v: f2.eof ? 1 : 0 };
          case "fail": return { t: "bool", v: f2.fail ? 1 : 0 };
          case "get": { var gc = lv(e.args[0]), txt = R.files[f2.name] || ""; if (!f2.open || f2.pos >= txt.length) { f2.eof = f2.fail = true; return { t: c.t, v: f2 }; } gc.v = txt.charCodeAt(f2.pos++); return { t: c.t, v: f2 }; }
          case "put": write({ t: c.t, v: f2 }, { t: "char", v: ev(e.args[0]).v }, e.line); return { t: "void" };
          case "getline": getline({ t: c.t, v: f2 }, lv(e.args[0]), e.line, e.args[1] ? ev(e.args[1]).v : 0); return { t: c.t, v: f2 };
        }
        E("." + e.m + "() is not supported on a file stream here", e.line);
      }
      E("." + e.m + "() is not supported here", e.line);
    }
    function openF(c, nm, mode, line) {
      var f = c.v; f.name = nm; f.pos = 0; f.eof = false; f.fail = false;
      var reading = c.t === "ifstream" || (c.t === "fstream" && (mode & 4) && !(mode & 3));
      if (reading) { if (R.files[nm] == null) { f.open = false; f.fail = true; return; } f.mode = "ifstream"; }
      else { f.mode = "ofstream"; if (!(mode & 1) || (mode & 8)) R.files[nm] = ""; else if (R.files[nm] == null) R.files[nm] = ""; }
      f.open = true;
    }
    // ---- statements
    function declare(s) {
      s.vars.forEach(function (d) {
        var dims = d.dims.map(function (x, k) { return x ? constInt(x) : null; });
        if (dims.some(function (x, k) { return x == null && k > 0; })) E("Only the first size of an array may be left out", s.line);
        if (dims.length && dims[0] == null) { if (!d.init) E("An array with no size needs a list of values", s.line); dims[0] = d.init.k === "str" ? d.init.v.length + 1 : d.init.items.length; }
        if (dims.some(function (x) { return x <= 0; })) E("An array size must be at least 1", s.line);
        var sc = scope()[scope().length - 1];
        if (sc[d.n]) E("'" + d.n + "' is already declared in this block", s.line);
        if (d.ref) { if (!d.init) E("A reference must be given a variable to refer to", s.line); var rc = lv(d.init); sc[d.n] = { ref: rc, refOf: rc.nm, t: rc.t, nm: d.n }; return; }
        var t = s.ty.b; if (t === "auto") { if (!d.init) E("auto needs a starting value", s.line); t = ev(d.init).t; if (t === "cstr") t = "ptr"; }
        if (t === "void" && !d.pt) E("A variable cannot have type void", s.line);
        var c = mk(t, d.n, dims, d.pt, null, s.line); c.home = [[c], 0];
        if (d.ctor) { if (/stream$/.test(t)) { var nm = strArg(ev(d.ctor[0]), s.line); openF(c, nm, d.ctor[1] ? ev(d.ctor[1]).v : 0, s.line); } else if (d.ctor.length === 1) store(c, ev(d.ctor[0]), s.line); else if (d.ctor.length) E("Too many values in ( )", s.line); }
        else if (d.init) initCell(c, d.init, s.line);
        else if (!frames.length || t === "string") zero(c);
        sc[d.n] = c;
        if (s.ty.cst) { if (!d.init && !d.ctor) E("A const must be given its value when it is declared", s.line); c.cst = true; }
      });
    }
    var BRK = { b: 1 }, CNT = { c: 1 };
    function lineSrc(l) { return (prog.src.split("\n")[l - 1] || "").trim(); }
    function exec(s) {
      var r, sc;
      switch (s.k) {
        case "empty": return;
        case "block": sc = scope(); sc.push({}); try { for (var k = 0; k < s.ss.length; k++) { r = exec(s.ss[k]); if (r) return r; } } finally { sc.pop(); } return;
        case "decl": snap(s.line, lineSrc(s.line)); declare(s); return;
        case "expr": snap(s.line, lineSrc(s.line)); ev(s.e); return;
        case "if": { var c = truth(ev(s.c), s.line); snap(s.line, "Test (" + s.c.src + ") is " + c + (c ? ": run the if part" : s.b ? ": run the else part" : ": skip the if part")); if (c) return exec(s.a); if (s.b) return exec(s.b); return; }
        case "while": for (;;) { var w = truth(ev(s.c), s.line); snap(s.line, "Test (" + s.c.src + ") is " + w + (w ? ": run the body" : ": leave the loop")); if (!w) return; r = exec(s.s); if (r === BRK) return; if (r && r !== CNT) return r; }
        case "do": for (;;) { r = exec(s.s); if (r === BRK) return; if (r && r !== CNT) return r; var dw = truth(ev(s.c), s.cl); snap(s.cl, "Test (" + s.c.src + ") is " + dw + (dw ? ": go round again" : ": leave the loop")); if (!dw) return; }
        case "for":
          sc = scope(); sc.push({});
          try {
            if (s.init) { if (s.init.k === "decl") { snap(s.line, "Start: " + lineSrc(s.line).replace(/^for\s*\(\s*/, "").split(";")[0]); declare(s.init); } else { snap(s.line, "Start: " + s.init.e.src); ev(s.init.e); } }
            for (;;) {
              var fc = s.c ? truth(ev(s.c), s.line) : true;
              snap(s.line, s.c ? "Test (" + s.c.src + ") is " + fc + (fc ? ": run the body" : ": leave the loop") : "No condition: loop again");
              if (!fc) return;
              r = exec(s.s); if (r === BRK) return; if (r && r !== CNT) return r;
              if (s.u) { ev(s.u); snap(s.line, "Update: " + s.u.src); }
            }
          } finally { sc.pop(); }
        case "switch": {
          var v = ev(s.e); if (!isInt(v.t)) E("switch works only on whole numbers and chars", s.line);
          var at = -1; s.cs.forEach(function (cs, k) { if (at < 0 && !cs.def && ev(cs.v).v === v.v) at = k; });
          if (at < 0) s.cs.forEach(function (cs, k) { if (cs.def) at = k; });
          snap(s.line, "switch on (" + s.e.src + ") = " + showScalar(v) + (at < 0 ? ": no case matches and there is no default" : s.cs[at].def ? ": no case matches, jump to default" : ": jump to case " + showScalar(ev(s.cs[at].v))));
          if (at < 0) return;
          sc = scope(); sc.push({});
          try { for (var q = at; q < s.cs.length; q++) for (var z = 0; z < s.cs[q].ss.length; z++) { r = exec(s.cs[q].ss[z]); if (r === BRK) return; if (r) return r; } } finally { sc.pop(); }
          return;
        }
        case "break": snap(s.line, "break: jump out of the loop or switch"); return BRK;
        case "cont": snap(s.line, "continue: skip to the next round"); return CNT;
        case "ret": snap(s.line, lineSrc(s.line)); return { r: s.e ? ev(s.e) : { t: "void" } };
      }
    }
    try {
      prog.globals.forEach(function (g) { declare(g); });
      var mains = funcs.main; if (!mains) E("There is no main() function. Every program starts in main()", 1);
      var m = mains[0];
      frames.push({ fn: "main()", sc: [{}] });
      snap(m.line, "The program starts in main()");
      var rr = execBody(m.body);
      snap(m.body.ss.length ? m.body.ss[m.body.ss.length - 1].line : m.line, "main() ends" + (rr && rr.r && rr.r.t !== "void" ? " and returns " + rr.r.v : "") + ": the program is finished");
    } catch (x) {
      if (x && x.exit) { R.steps.push({ line: 0, note: "exit() ends the program", frames: [], out: R.out, files: R.files }); }
      else if (x instanceof CErr) { R.err = x; var last = R.steps[R.steps.length - 1]; R.steps.push({ line: x.line, note: "Error: " + x.msg, frames: last ? last.frames : [], out: R.out, files: R.files, err: true }); }
      else throw x;
    }
    return R;
  }
  function runSrc(src, opts) {
    try { return Run(parse(src), opts); }
    catch (x) { if (x instanceof CErr) return { steps: [], out: "", err: x, parse: true, files: {} }; return { steps: [], out: "", err: new CErr("Internal error: " + x.message, 0), files: {} }; }
  }
  LT._pf = { lex: lex, parse: parse, run: runSrc, fmtG: fmtG, CErr: CErr, wrap: wrap };
  /* ================= shared UI bits ================= */
  LT.css("pf", ".pf-code{font-family:var(--mono);font-size:.8rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;max-height:22rem;overflow:auto;padding:.3rem 0;margin:.3rem 0 .6rem}" +
    ".pf-code div{white-space:pre;padding-right:.6rem;min-height:1.2em}.pf-code div b{display:inline-block;width:2.1rem;text-align:right;color:var(--paper-dim);margin-right:.6rem;font-weight:400;user-select:none}" +
    ".pf-code div.on{background:color-mix(in srgb,var(--accent) 24%,transparent)}.pf-code div.bad{background:color-mix(in srgb,var(--rose) 24%,transparent)}" +
    ".pf-fr{border:1px solid var(--line);border-radius:8px;padding:.25rem .5rem;margin:.3rem 0}.pf-fr>b{font-family:var(--mono);font-size:.8rem;color:var(--accent)}.pf-fr .lt-tw{margin:.2rem 0}" +
    ".pf-sec{font-size:.78rem;font-weight:600;color:var(--paper-dim);margin:.4rem 0 .1rem}" +
    ".pf-fc{display:flex;flex-direction:column;align-items:center;width:100%;min-width:0}.pf-fn{border:1.5px solid var(--paper-dim);padding:.28rem .7rem;font-family:var(--mono);font-size:.76rem;background:var(--code-bg,var(--ink));max-width:100%;text-align:center;border-radius:3px;overflow-wrap:anywhere;transition:background .25s,border-color .25s}" +
    ".pf-fn.st{border-radius:999px}.pf-fn.io{transform:skewX(-14deg)}.pf-fn.io>span{display:inline-block;transform:skewX(14deg)}.pf-fn.dl{border-left-width:5px}.pf-fn.dc{border-color:var(--violet);border-radius:14px/50%;padding:.3rem 1.1rem}" +
    ".pf-fn.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 28%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 20%,transparent)}" +
    ".pf-arw{color:var(--paper-dim);font-size:.75rem;line-height:1.1}.pf-br{display:flex;gap:.5rem;width:100%;justify-content:center}.pf-br>div{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;border-top:1.5px dashed var(--line);padding-top:.15rem}" +
    ".pf-br small,.pf-lp>small{font-size:.68rem;color:var(--paper-dim)}.pf-lp{border:1.5px dashed var(--violet);border-radius:10px;padding:.3rem;display:flex;flex-direction:column;align-items:center;width:100%;margin:.1rem 0}" +
    ".pf-buf{display:flex;flex-wrap:wrap;gap:2px;margin:.3rem 0 .5rem}.pf-buf span{font-family:var(--mono);font-size:.8rem;min-width:1.3rem;text-align:center;border:1px solid var(--line);border-radius:4px;padding:.1rem .15rem;transition:background .25s}" +
    ".pf-buf span.used{opacity:.4}.pf-buf span.on{background:color-mix(in srgb,var(--accent) 30%,transparent);border-color:var(--accent)}.pf-buf span.ws{color:var(--paper-dim)}.pf-buf span.bad{border-color:var(--rose)}" +
    ".pf-bits{font-family:var(--mono);font-size:.82rem;letter-spacing:.04em;overflow-wrap:anywhere}.pf-bits i{font-style:normal;color:var(--rose)}.pf-bits u{text-decoration:none;color:var(--teal)}" +
    ".pf-mt{border-collapse:collapse;font-family:var(--mono);font-size:.85rem;margin:.2rem .4rem .2rem 0;display:inline-table;vertical-align:middle}.pf-mt td{border:1px solid var(--line);min-width:2.2rem;padding:.2rem .35rem;text-align:center;transition:background .25s}" +
    ".pf-mt td.cmp{background:color-mix(in srgb,var(--accent) 26%,transparent)}.pf-mt td.swap{background:color-mix(in srgb,var(--rose) 26%,transparent)}.pf-mt td.done{background:color-mix(in srgb,var(--teal) 24%,transparent)}" +
    ".pf-bytes{display:flex;flex-wrap:wrap;gap:1px;margin:.3rem 0}.pf-bytes span{width:1.35rem;height:1.6rem;font-size:.6rem;font-family:var(--mono);display:flex;align-items:center;justify-content:center;border-radius:2px;color:var(--ink)}" +
    ".pf-bytes span.pad{background:repeating-linear-gradient(45deg,var(--line),var(--line) 3px,transparent 3px,transparent 6px);color:var(--paper-dim)}" +
    ".pf-pre{font-family:var(--mono);font-size:.82rem;white-space:pre;overflow-x:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;margin:.3rem 0 .6rem;line-height:1.35}");
  var C4 = ["--accent", "--teal", "--violet", "--rose"];
  function codeView(src) {
    var el = h("div.pf-code", { role: "region", "aria-label": "Code" }), rows = [];
    src.split("\n").forEach(function (l, k) { var d = h("div", h("b", String(k + 1)), l); rows.push(d); el.appendChild(d); });
    return { el: el, mark: function (line, cls) { rows.forEach(function (r, k) { r.className = k + 1 === line ? cls || "on" : ""; }); var r = rows[line - 1]; if (r) { var top = r.offsetTop - el.offsetTop; if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - 30) el.scrollTop = Math.max(0, top - 60); } } };
  }
  function framesView(st, mem) {
    var box = h("div");
    if (!st || !st.frames.length) { box.appendChild(LT.note("No variables yet.")); return box; }
    st.frames.slice().reverse().forEach(function (f, k) {
      var rows = f.vars.map(function (v) { var val = LT.esc(v.v) + (v.ref ? ' <span class="lt-note">(another name for ' + LT.esc(v.ref) + ")</span>" : ""); return mem ? [v.n, v.t, v.a, val] : [v.n, val]; });
      box.appendChild(h("div.pf-fr", h("b", f.fn + (k === 0 && f.fn !== "globals" ? "  (running now)" : "")),
        rows.length ? LT.table(mem ? ["Name", "Type", "Address", "Value"] : ["Name", "Value"], rows, { hi: function (i) { return f.vars[i].ch; } }) : LT.note("no variables")));
    });
    return box;
  }
  function showWS(s, on) { return on ? s.replace(/\t/g, "\u2192\t").replace(/\n/g, "\u21b5\n") : s; }

  /* ---------- pf-run: step through a C++ program ---------- */
  LT.register("pf-run", function (el, cfg) {
    var P = cfg.presets || [{ name: "Program", code: "int main() {\n    return 0;\n}" }], pi = 0, R = null, cv = null, src = "";
    var ta = h("textarea.lt-mono", { rows: 12, spellcheck: "false", "aria-label": "C++ code" });
    var inp = h("textarea.lt-mono", { rows: 2, spellcheck: "false", "aria-label": "Keyboard input", style: { "min-height": "2.6rem" } });
    var err = LT.err(), ex = h("div.lt-explain"), out = LT.out(), vars = h("div"), files = h("div"), wsOn = false;
    var edit = h("div", LT.field("Your code (edit it, then press Run)", ta), LT.field("Keyboard input for cin (values separated by spaces or new lines)", inp));
    var codeBox = h("div"), trace = h("div");
    var pl = LT.player({ frames: 1, render: show, ms: cfg.ms || 700 });
    var ws = h("label.lt-note", h("input", { type: "checkbox", onchange: function () { wsOn = this.checked; if (R) show(pl.i); } }), " show tabs and line ends");
    function load(i) { pi = i; ta.value = P[i].code; inp.value = P[i].input || ""; go(); }
    function go() {
      src = ta.value; R = LT._pf.run(src, { input: inp.value, files: P[pi].files });
      err.textContent = R.err ? (R.parse ? "Compile error on line " + R.err.line + ": " : "Line " + R.err.line + ": ") + R.err.msg : "";
      cv = codeView(src); codeBox.innerHTML = ""; codeBox.appendChild(cv.el);
      if (R.parse) { cv.mark(R.err.line, "bad"); trace.hidden = true; edit.hidden = false; return; }
      trace.hidden = false; pl.reset(R.steps.length);
      if (cfg.end) pl.set(R.steps.length - 1);
    }
    function show(i) {
      var st = R.steps[i]; if (!st) return;
      cv.mark(st.line, st.err ? "bad" : "on");
      ex.textContent = (st.line ? "Line " + st.line + ": " : "") + st.note;
      out.textContent = showWS(st.out, wsOn);
      vars.innerHTML = ""; vars.appendChild(framesView(st, cfg.mem));
      files.innerHTML = "";
      Object.keys(st.files || {}).forEach(function (k) { files.appendChild(h("div.pf-sec", "File " + k)); files.appendChild(h("div.lt-out", showWS(st.files[k], wsOn))); });
    }
    var sel = P.length > 1 ? LT.field("Example", LT.select(P.map(function (p, k) { return [k, p.name]; }), 0, function () { load(+this.value); }, "Example")) : null;
    el.append(LT.row(sel, LT.btn("Run", function () { edit.hidden = true; go(); }, "primary"), LT.btn("Edit the code", function () { edit.hidden = !edit.hidden; })), edit, err,
      trace, h("div.lt-split", h("div", codeBox), h("div", h("div.pf-sec", "Output"), out, ws, files, h("div.pf-sec", cfg.mem ? "Memory (call stack, newest frame on top)" : "Variables (call stack, newest frame on top)"), vars)));
    trace.append(pl.el, ex);
    edit.hidden = true; load(0);
  });

  /* ---------- pf-predict: predict the output, then check ---------- */
  LT.register("pf-predict", function (el, cfg) {
    var items = cfg.items || [], k = 0, score = 0, tried = {};
    var head = h("div.lt-qhead"), code = h("div"), info = h("p.lt-note"), ans = h("textarea.lt-mono", { rows: 4, spellcheck: "false", "aria-label": "Your predicted output" });
    var fb = h("div.lt-qfb", { role: "status" }), real = h("div");
    function norm(s) { return s.replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }).join("\n").replace(/\n+$/, ""); }
    function draw() {
      var it = items[k]; head.innerHTML = ""; head.append(h("span", "Program " + (k + 1) + " of " + items.length), h("span", "Correct " + score));
      code.innerHTML = ""; code.appendChild(codeView(it.code).el);
      info.innerHTML = (it.q || "What does this program print? Type the output exactly, one line per line.") + (it.input ? " The user types: <code>" + LT.esc(it.input) + "</code>" : "");
      ans.value = ""; fb.innerHTML = ""; real.innerHTML = "";
    }
    function result() { var r = LT._pf.run(items[k].code, { input: items[k].input || "" }); return r.err ? null : r.out; }
    function check() {
      var o = result(); if (o == null) { fb.innerHTML = '<b class="lt-badc">This program has an error.</b>'; return; }
      var ok = norm(ans.value) === norm(o);
      if (ok && !tried[k]) score++; tried[k] = 1;
      fb.innerHTML = ok ? '<b class="lt-good">Correct.</b> ' + (items[k].why || "") : '<b class="lt-badc">Not quite.</b> Compare your lines with the real output below.' + (items[k].why ? " " + items[k].why : "");
      var a = norm(ans.value).split("\n"), b = norm(o).split("\n");
      real.innerHTML = ""; real.appendChild(LT.table(["Line", "You wrote", "Real output"], b.map(function (l, i) { return [i + 1, LT.esc(a[i] == null ? "" : a[i]), LT.esc(l)]; }).concat(a.length > b.length ? [["+", LT.esc(a.slice(b.length).join(" / ")), "(no more lines)"]] : []), { hi: function (i) { return a[i] !== b[i]; } }));
      head.lastChild.textContent = "Correct " + score;
    }
    if (!items.length) { el.textContent = "No programs."; return; }
    el.append(head, code, info, LT.field("Your answer", ans), LT.row(LT.btn("Check", check, "primary"), LT.btn("Show the output", function () { ans.value = result() || ""; fb.innerHTML = "Here is the real output. Read the code again and see why."; real.innerHTML = ""; tried[k] = 1; }),
      LT.btn("◀ Previous", function () { k = (k - 1 + items.length) % items.length; draw(); }), LT.btn("Next ▶", function () { k = (k + 1) % items.length; draw(); })), fb, real);
    draw();
  });

  /* ---------- pf-build: bug hunter and build steps ---------- */
  function lint(src) {
    var L = src.split("\n"), P = [];
    function add(i, m) { P.push({ line: i + 1, msg: m }); }
    var usesCout = /\b(cout|cin|endl)\b/.test(src), hasStd = /using\s+namespace\s+std\s*;/.test(src);
    L.forEach(function (l, i) {
      var c = l.replace(/\/\/.*$/, "");
      if (/^\s*[Ii]nclude\b/.test(c)) add(i, "A preprocessor line starts with #: write #include <iostream>.");
      if (/^\s*#\s*include\s*$/.test(c)) add(i, "#include needs a header name, for example #include <iostream>.");
      var m = c.match(/\b(Int|Main|Cout|Cin|Return|Void|Float|Double|Char|Endl|Using|Namespace|INT|MAIN|COUT)\b/);
      if (m) add(i, "C++ is case sensitive: write " + m[1].toLowerCase() + ", not " + m[1] + ".");
      if (/\bstd\s*:\s*[a-z]/.test(c) && !/std\s*::/.test(c)) add(i, "Use two colons: std::cout, not std:cout.");
      if (/\bcout\s*>>/.test(c)) add(i, "cout uses the insertion operator <<, not >>.");
      if (/\bcin\s*<</.test(c)) add(i, "cin uses the extraction operator >>, not <<.");
      if (/[\u201c\u201d\u2018\u2019]/.test(c)) add(i, "Curly quotes (from a word processor) are not allowed. Type straight quotes \".");
      if (/\bendline\b/.test(c)) add(i, "The name is endl (end line), not endline.");
    });
    if (usesCout && !/#\s*include\s*<iostream>/.test(src)) add(0, "cout and cin need #include <iostream> at the top.");
    if (/\b(pow|sqrt|fabs)\s*\(/.test(src) && !/#\s*include\s*<cmath>/.test(src)) P.push({ line: 1, msg: "pow, sqrt and fabs need #include <cmath>. Some compilers accept it without, but do not count on that.", warn: true });
    if (usesCout && !hasStd && /(^|[^:\w])(cout|cin|endl)\b/.test(src.replace(/std\s*::\s*(cout|cin|endl)/g, ""))) add(0, "cout, cin and endl live in the namespace std: write std::cout, or add using namespace std; after the #include lines.");
    if (!/\bmain\s*\(/.test(src)) add(0, "Every program needs a main() function. Execution starts there.");
    var hard = P.filter(function (p) { return !p.warn; });
    if (!hard.length) { var r = LT._pf.run(src, { input: "5" }); if (r.parse) P.push({ line: r.err.line, msg: r.err.msg }); return { probs: P, run: r.parse ? null : r }; }
    return { probs: P, run: null };
  }
  LT.register("pf-build", function (el, cfg) {
    var P = cfg.presets || [], ta = h("textarea.lt-mono", { rows: 10, spellcheck: "false", "aria-label": "C++ code" }), res = h("div"), err = LT.err();
    var bugs = cfg.mode !== "steps", ex = h("div.lt-explain"), stage = h("div"), frames = [];
    var pl = LT.player({ frames: 1, render: function (i) { var f = frames[i]; if (!f) return; ex.innerHTML = f.t; stage.innerHTML = ""; stage.appendChild(f.el); }, ms: 1400 });
    function check() {
      var r = lint(ta.value); res.innerHTML = "";
      var cv = codeView(ta.value); r.probs.forEach(function (p) { if (!p.warn) cv.mark(p.line, "bad"); });
      if (r.probs.length) res.appendChild(LT.table(["Line", "Problem"], r.probs.map(function (p) { return [p.line, (p.warn ? "Warning: " : "") + LT.esc(p.msg)]; })));
      if (r.run) { res.appendChild(LT.note(r.run.err ? "It compiles, but stops while running: " + LT.esc(r.run.err.msg) : "<b class=\"lt-good\">No errors found.</b> It compiles and runs. Output:")); res.appendChild(h("div.lt-out", r.run.out)); }
      else res.appendChild(LT.note("Fix the lines above, then check again. The compiler often reports the line after a missing ;."));
      res.appendChild(cv.el);
    }
    function steps() {
      var src = ta.value, r = lint(src), mac = {}, pre;
      src.replace(/^\s*#\s*define\s+(\w+)\s+(.+)$/gm, function (_, a, b) { mac[a] = b.trim(); });
      pre = src.split("\n").map(function (l) {
        if (/^\s*#\s*include/.test(l)) return "// " + l.trim() + " was replaced by the header's text (thousands of lines)";
        if (/^\s*#\s*define/.test(l)) return "// " + l.trim() + " was used and removed";
        Object.keys(mac).forEach(function (k) { l = l.replace(new RegExp("\\b" + k + "\\b", "g"), mac[k]); }); return l;
      }).join("\n");
      var bad = r.probs.filter(function (p) { return !p.warn; });
      frames = [
        { t: "1. Edit: you type the source code and save it as a .cpp file.", el: codeView(src).el },
        { t: "2. Preprocess: lines that start with # are handled first. #include pastes in a header; #define swaps a name for its value." + (Object.keys(mac).length ? " Here " + Object.keys(mac).join(", ") + " was replaced." : ""), el: codeView(pre).el },
        { t: "3. Compile: the compiler checks the grammar and the types, then turns the code into machine code in an object file (.o)." + (bad.length ? " <b class=\"lt-badc\">It found errors, so the build stops here.</b>" : " <b class=\"lt-good\">No errors.</b>"), el: bad.length ? LT.table(["Line", "Error"], bad.map(function (p) { return [p.line, LT.esc(p.msg)]; })) : h("div.lt-out", "program.cpp  →  program.o  (machine code, not readable)") }
      ];
      if (!bad.length) frames.push({ t: "4. Link: the linker joins your object file with the library code for cout, cin and the maths functions, and makes the program file.", el: h("div.lt-out", "program.o + C++ library  →  program.exe") },
        { t: "5. Run: the operating system loads the program and starts it in main(). Whatever main() prints goes to the console.", el: h("div.lt-out", r.run ? (r.run.err ? "Stopped: " + r.run.err.msg : r.run.out) : "") });
      pl.reset(frames.length);
    }
    var sel = P.length > 1 ? LT.field("Program", LT.select(P.map(function (p, k) { return [k, p.name]; }), 0, function () { ta.value = P[+this.value].code; bugs ? (res.innerHTML = "") : steps(); }, "Program")) : null;
    if (P[0]) ta.value = P[0].code;
    if (bugs) el.append(LT.row(sel, LT.btn("Check my code", check, "primary"), LT.btn("Show a fixed version", function () { var p = P[sel ? +sel.querySelector("select").value : 0]; if (p && p.fix) { ta.value = p.fix; check(); } })), ta, err, res);
    else { el.append(LT.row(sel, LT.btn("Build", steps, "primary")), ta, pl.el, ex, stage); steps(); }
  });

  /* ---------- pf-cin: how cin >> reads the input buffer ---------- */
  LT.register("pf-cin", function (el, cfg) {
    var dec = LT.input(cfg.vars || "int a; double b; char c; string s;", { label: "Variables" }), inp = h("textarea.lt-mono", { rows: 2, "aria-label": "Input" }), err = LT.err();
    inp.value = cfg.input || "12 3.5 xyz";
    var buf = h("div.pf-buf"), tbl = h("div"), ex = h("div.lt-explain"), F = [];
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = F[i]; if (!f) return; ex.innerHTML = f.t; buf.innerHTML = "";
      var s = inp.value;
      for (var k = 0; k <= s.length; k++) { var ch = k < s.length ? s[k] : "end", w = ch === " " ? "\u2423" : ch === "\n" ? "\u21b5" : ch === "\t" ? "\u2192" : ch; buf.appendChild(h("span" + (k < f.p0 ? ".used" : k < f.p1 && k >= f.p0 ? ".on" : "") + (/\s/.test(ch) || ch === "end" ? ".ws" : ""), w)); }
      tbl.innerHTML = ""; tbl.appendChild(LT.table(["Variable", "Type", "Value"], f.vals.map(function (v) { return [v.n, v.t, v.v]; }), { hi: function (k) { return k === f.cur; } }));
    } });
    function build() {
      var vs = [], s = inp.value, p = 0, fail = false; err.textContent = ""; F = [];
      dec.value.split(";").forEach(function (d) { d = d.trim(); if (!d) return; var m = d.match(/^(int|long|short|double|float|char|string|line)\s+(.+)$/); if (!m) { err.textContent = "Write declarations like: int a; double b; char c; string s;  (use line s; for getline)"; return; } m[2].split(",").forEach(function (n) { n = n.trim(); if (/^[A-Za-z_]\w*$/.test(n)) vs.push({ n: n, t: m[1], v: "?" }); }); });
      if (!vs.length) return;
      function snapv() { return vs.map(function (v) { return { n: v.n, t: v.t === "line" ? "string (getline)" : v.t, v: v.v }; }); }
      F.push({ t: "The input waits in the buffer. Each <code>cin &gt;&gt;</code> takes what it needs from the front.", p0: 0, p1: 0, vals: snapv(), cur: -1 });
      vs.forEach(function (v, k) {
        if (fail) { F.push({ t: "<code>cin</code> is in the fail state, so reading <code>" + v.n + "</code> is skipped. Its value does not change.", p0: p, p1: p, vals: snapv(), cur: k }); return; }
        if (v.t === "line") { var e = s.indexOf("\n", p), ln = e < 0 ? s.slice(p) : s.slice(p, e); var q = e < 0 ? s.length : e + 1; v.v = '"' + ln + '"'; F.push({ t: "<code>getline(cin, " + v.n + ")</code> takes everything up to the end of the line, spaces included" + (ln === "" ? ". The line was empty: this is the leftover newline problem after <code>cin &gt;&gt;</code>. Use <code>cin.ignore()</code> first." : ", and throws the newline away."), p0: p, p1: q, vals: snapv(), cur: k }); p = q; return; }
        var p0 = p; while (p < s.length && /\s/.test(s[p])) p++;
        var rest = s.slice(p), m, why;
        if (!rest.length) { fail = true; F.push({ t: "Reading <code>" + v.n + "</code>: the input is used up. The program would wait for more typing.", p0: p0, p1: p, vals: snapv(), cur: k }); return; }
        if (v.t === "char") { m = rest[0]; v.v = "'" + m + "'"; why = "A char takes exactly one character (after skipping spaces)."; }
        else if (v.t === "string") { m = rest.match(/^\S+/)[0]; v.v = '"' + m + '"'; why = "A string with &gt;&gt; stops at the first space, so it reads one word."; }
        else { m = (rest.match(/^int|long|short/.test(v.t) ? /^[+-]?\d+/ : /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/) || [""])[0];
          if (/int|long|short/.test(v.t)) { if (!m) { fail = true; v.v = "0"; F.push({ t: "Reading <code>" + v.n + "</code>: \"" + LT.esc(rest.split(/\s/)[0]) + "\" does not start with a digit. cin fails, stores 0 and every later read is skipped.", p0: p0, p1: p, vals: snapv(), cur: k }); return; } v.v = String(+m); why = "An " + v.t + " takes digits and stops at the first character that cannot be part of a whole number" + (/^\./.test(rest.slice(m.length)) ? ", so the . and what follows stay in the buffer" : "") + "."; }
          else { if (!m) { fail = true; v.v = "0"; F.push({ t: "Reading <code>" + v.n + "</code>: no number here. cin fails and stores 0.", p0: p0, p1: p, vals: snapv(), cur: k }); return; } v.v = LT._pf.fmtG(+m); why = "A " + v.t + " takes a number with an optional decimal point."; } }
        p += m.length; F.push({ t: "<code>cin &gt;&gt; " + v.n + "</code>: skip spaces, then take \"" + LT.esc(m) + "\". " + why, p0: p - m.length, p1: p, vals: snapv(), cur: k });
      });
      F.push({ t: fail ? "Finished. cin failed on the way, so some variables kept their old values." : "All variables are read." + (p < s.length && s.slice(p).trim() ? " Left in the buffer for the next cin: \"" + LT.esc(s.slice(p).trim()) + "\"." : ""), p0: p, p1: p, vals: snapv(), cur: -1 });
      pl.reset(F.length);
    }
    el.append(LT.row(LT.field("Variables, read in this order", dec), LT.btn("Read", build, "primary")), LT.field("What the user types", inp), err, h("div.pf-sec", "Input buffer"), buf, pl.el, ex, tbl);
    (cfg.presets || []).length && el.insertBefore(LT.row.apply(null, cfg.presets.map(function (p) { return LT.btn(p.name, function () { dec.value = p.vars; inp.value = p.input; build(); }); })), el.firstChild);
    build();
  });

  /* ---------- pf-flow: run a program as a flowchart ---------- */
  LT.register("pf-flow", function (el, cfg) {
    var P = cfg.presets || [], pi = 0, R, map = {}, chart = h("div"), out = LT.out(), vars = h("div"), ex = h("div.lt-explain"), err = LT.err();
    var inp = LT.input("", { label: "Input" }), ta = h("textarea.lt-mono", { rows: 8, spellcheck: "false", "aria-label": "Code" });
    var pl = LT.player({ frames: 1, render: show, ms: 900 });
    function lab(st, src) {
      var l = (src.split("\n")[st.line - 1] || "").trim().replace(/;\s*$/, "").replace(/\/\/.*$/, "").trim();
      if (st.k === "decl") return ["Declare " + l, "dl"];
      if (st.k === "expr") { if (/^cin\s*>>/.test(l)) return ["Input " + l.replace(/^cin\s*>>\s*/, "").replace(/\s*>>\s*/g, ", "), "io"]; if (/^cout\s*<</.test(l)) return ["Output " + l.replace(/^cout\s*<<\s*/, "").replace(/\s*<<\s*endl/g, "").replace(/\s*<<\s*/g, " & "), "io"]; return [l, ""]; }
      if (st.k === "ret") return ["End", "st"];
      return [l, ""];
    }
    function node(t, cls, line) { var n = h("div.pf-fn" + (cls ? "." + cls : ""), cls === "io" ? h("span", t) : t); (map[line] = map[line] || []).push(n); return n; }
    function draw(ss, src) {
      var box = h("div.pf-fc");
      ss.forEach(function (st, k) {
        if (k) box.appendChild(h("div.pf-arw", "↓"));
        if (st.k === "block") { box.appendChild(draw(st.ss, src)); return; }
        if (st.k === "if") {
          box.appendChild(node(st.c.src + " ?", "dc", st.line));
          box.appendChild(h("div.pf-br", h("div", h("small", "true"), draw([st.a], src)), h("div", h("small", "false"), st.b ? draw([st.b], src) : h("small", "(nothing)"))));
          return;
        }
        if (st.k === "while" || st.k === "for" || st.k === "do") {
          var lp = h("div.pf-lp");
          if (st.k === "for" && st.init) lp.appendChild(node(st.init.k === "decl" ? "Start: " + (src.split("\n")[st.line - 1].match(/\(([^;]*);/) || ["", ""])[1].trim() : "Start: " + st.init.e.src, "", st.line + 0.1)), lp.appendChild(h("div.pf-arw", "↓"));
          if (st.k !== "do") lp.appendChild(node((st.c ? st.c.src : "true") + " ?", "dc", st.line)), lp.appendChild(h("small", "true ↓   false: leave the loop"));
          lp.appendChild(draw([st.s], src));
          if (st.k === "for" && st.u) lp.appendChild(h("div.pf-arw", "↓")), lp.appendChild(node(st.u.src, "", st.line + 0.2));
          if (st.k === "do") lp.appendChild(h("div.pf-arw", "↓")), lp.appendChild(node(st.c.src + " ?", "dc", st.cl)), lp.appendChild(h("small", "true: go back to the top   false ↓"));
          else lp.appendChild(h("small", "↺ back to the test"));
          box.appendChild(lp); return;
        }
        var lb = lab(st, src); box.appendChild(node(lb[0], lb[1], st.line));
      });
      return box;
    }
    function go() {
      var src = ta.value; map = {}; chart.innerHTML = ""; err.textContent = "";
      var prog; try { prog = LT._pf.parse(src); } catch (x) { err.textContent = "Line " + x.line + ": " + x.msg; return; }
      var m = prog.funcs.filter(function (f) { return f.n === "main"; })[0]; if (!m) { err.textContent = "The code needs int main() { ... }"; return; }
      var fc = h("div.pf-fc", node("Start", "st", m.line), h("div.pf-arw", "↓"), draw(m.body.ss.filter(function (s) { return s.k !== "ret"; }), src), h("div.pf-arw", "↓"), node("End", "st", -1));
      chart.appendChild(fc);
      R = LT._pf.run(src, { input: inp.value }); if (R.err) err.textContent = "Line " + R.err.line + ": " + R.err.msg;
      pl.reset(R.steps.length);
    }
    function show(i) {
      var st = R.steps[i]; if (!st) return;
      Object.keys(map).forEach(function (k) { map[k].forEach(function (n) { n.classList.remove("on"); }); });
      var key = st.line; if (/^Start:/.test(st.note)) key = st.line + 0.1; if (/^Update:/.test(st.note)) key = st.line + 0.2; if (i === R.steps.length - 1 && !st.err) key = -1;
      (map[key] || map[st.line] || []).forEach(function (n) { n.classList.add("on"); });
      ex.textContent = st.note; out.textContent = st.out; vars.innerHTML = ""; vars.appendChild(framesView(st));
    }
    function load(k) { pi = k; ta.value = P[k].code; inp.value = P[k].input || ""; go(); }
    var sel = P.length > 1 ? LT.field("Flowchart", LT.select(P.map(function (p, k) { return [k, p.name]; }), 0, function () { load(+this.value); }, "Flowchart")) : null;
    var ed = h("details", h("summary", "See or edit the C++ code behind the chart"), ta);
    el.append(LT.row(sel, LT.field("Input values", inp), LT.btn("Run", go, "primary")), ed, err, pl.el, ex, h("div.lt-split", chart, h("div", h("div.pf-sec", "Output"), out, h("div.pf-sec", "Variables"), vars)));
    load(0);
  });
  /* ---------- pf-types: sizes, ranges, overflow and bits ---------- */
  var TY = [["bool", 1, 0, 1], ["char", 1, -128, 127], ["unsigned char", 1, 0, 255], ["short", 2, -32768, 32767], ["int", 4, -2147483648, 2147483647], ["unsigned int", 4, 0, 4294967295], ["long long", 8, "-9223372036854775808", "9223372036854775807"], ["float", 4, "about 1.2e-38", "about 3.4e+38"], ["double", 8, "about 2.2e-308", "about 1.8e+308"]];
  function bitsOf(x, f32) { var dv = new DataView(new ArrayBuffer(8)), s = ""; if (f32) dv.setFloat32(0, x); else dv.setFloat64(0, x); for (var k = 0; k < (f32 ? 4 : 8); k++) s += ("0000000" + dv.getUint8(k).toString(2)).slice(-8); return s; }
  LT.register("pf-types", function (el, cfg) {
    var ascii = cfg.mode === "ascii", err = LT.err(), res = h("div");
    if (ascii) {
      var ai = LT.input(cfg.value || "95", { label: "Number or character" }), cnt = LT.input(cfg.count || 5, { type: "number", min: 1, max: 30, label: "How many" });
      var draw = function () {
        res.innerHTML = ""; err.textContent = "";
        var v = ai.value.trim(), n; if (/^-?\d+$/.test(v)) n = +v; else if (v.length === 1) n = v.charCodeAt(0); else if (/^'.'$/.test(v)) n = v.charCodeAt(1); else { err.textContent = "Type a whole number like 65, or one character like A."; return; }
        if (n < 0 || n > 255) { err.textContent = "Use a code from 0 to 255 (one byte)."; return; }
        function ch(c) { return c < 32 ? "(control)" : c === 32 ? "(space)" : c === 127 ? "(delete)" : c > 127 ? "(extended)" : LT.esc(String.fromCharCode(c)); }
        res.appendChild(LT.stats([["decimal", n], ["octal (cout &lt;&lt; oct)", n.toString(8)], ["hex (cout &lt;&lt; hex)", n.toString(16)], ["binary", ("0000000" + n.toString(2)).slice(-8)], ["as a char", ch(n)]]));
        var k = Math.max(1, Math.min(30, +cnt.value || 5)), rows = [];
        for (var c = n + 1; c <= Math.min(255, n + k); c++) rows.push([c, ch(c), c.toString(8), c.toString(16)]);
        res.appendChild(LT.table(["Code", "Character", "Octal", "Hex"], rows, { caption: "The next " + rows.length + " characters after code " + n }));
        res.appendChild(LT.note("A char is stored as a small number. <code>char c = " + n + ";</code> prints " + ch(n) + ", and <code>(int)'" + (n >= 33 && n < 127 ? LT.esc(String.fromCharCode(n)) : "?") + "'</code> gives back " + n + "."));
      };
      el.append(LT.row(LT.field("Number or character", ai), LT.field("Characters to list", cnt), LT.btn("Show", draw, "primary")), err, res); draw(); return;
    }
    var ts = LT.select(TY.map(function (t) { return t[0]; }), cfg.type || "int", function () { draw(); }, "Type"), vi = LT.input(cfg.value || "2147483647", { label: "Value" });
    function draw() {
      res.innerHTML = ""; err.textContent = "";
      var t = TY.filter(function (x) { return x[0] === ts.value; })[0], raw = vi.value.trim();
      res.appendChild(LT.stats([["sizeof", t[1] + " byte" + (t[1] > 1 ? "s" : "")], ["bits", t[1] * 8], ["smallest", t[2]], ["largest", t[3]]]));
      if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(raw)) { err.textContent = "Type a number, for example 300 or -1 or 3.75."; return; }
      var note = "", stored, bits = "";
      if (t[0] === "float" || t[0] === "double") {
        var x = +raw, sv = t[0] === "float" ? Math.fround(x) : x, b = bitsOf(sv, t[0] === "float"), e = t[0] === "float" ? 8 : 11;
        stored = isFinite(sv) ? sv.toPrecision(17).replace(/\.?0+(e|$)/, "$1") : "inf";
        bits = '<span class="pf-bits"><i>' + b[0] + "</i> <u>" + b.slice(1, 1 + e) + "</u> " + b.slice(1 + e) + "</span>";
        note = (sv === x ? "This value is stored exactly." : "The value cannot be stored exactly in binary, so the nearest " + t[0] + " is kept. ") + (t[0] === "float" ? " A float keeps about 7 significant digits." : " A double keeps about 15 to 16 significant digits.") + " cout shows 6 significant digits: " + LT._pf.fmtG(sv) + ".";
        res.appendChild(LT.stats([["stored value", stored], ["cout prints", LT._pf.fmtG(sv)]]));
        res.appendChild(LT.note("Bits: " + bits + " (sign in red, exponent in teal, then the fraction)"));
      } else {
        var big = BigInt(raw.replace(/\..*$/, "").replace(/[eE].*$/, "")), frac = /\./.test(raw) && !/\.0*$/.test(raw);
        if (/[eE]/.test(raw)) big = BigInt(Math.trunc(+raw));
        var n = BigInt(t[1] * 8), M = 1n << n, w = ((big % M) + M) % M, sg = !/unsigned|bool/.test(t[0]), sv2 = w;
        if (t[0] === "bool") { sv2 = big !== 0n || frac ? 1n : 0n; w = sv2; }
        else if (sg && w >= M / 2n) sv2 = w - M;
        stored = sv2.toString(); bits = '<span class="pf-bits">' + w.toString(2).padStart(Number(n), "0").replace(/(\d{8})(?=\d)/g, "$1 ") + "</span>";
        if (t[0] === "bool") note = "Any value other than 0 becomes true (1). Only 0 is false.";
        else if (sv2 !== big) note = "The value " + big + " does not fit, so it wraps around: only the lowest " + n + " bits are kept. This is overflow, and C++ gives no warning at run time.";
        else note = "It fits, so it is stored as it is.";
        if (frac) note = "The fraction is dropped when a number is stored in an integer type (" + raw + " becomes " + big + "). " + note;
        res.appendChild(LT.stats([["stored value", stored]].concat(/char/.test(t[0]) && +stored >= 32 && +stored < 127 ? [["as a character", "'" + LT.esc(String.fromCharCode(+stored)) + "'"]] : [])));
        res.appendChild(LT.note("Bits in memory: " + bits));
      }
      res.appendChild(LT.note(note));
      res.appendChild(LT.bars(TY.map(function (q) { return [q[0], q[1], q[0] === t[0] ? "b2" : ""]; }), { fmt: function (v) { return v + " B"; } }));
    }
    function nudge(d) { var t = ts.value; if (/float|double/.test(t)) vi.value = String(+vi.value + d); else { try { vi.value = (BigInt(vi.value.replace(/\..*$/, "")) + BigInt(d)).toString(); } catch (x) { vi.value = "0"; } } draw(); }
    function lim(k) { var t = TY.filter(function (x) { return x[0] === ts.value; })[0]; if (typeof t[k] === "string") { vi.value = k === 3 ? (/float/.test(t[0]) ? "3.4e38" : /double/.test(t[0]) ? "1.7e308" : t[3]) : (/float/.test(t[0]) ? "1.2e-38" : /double/.test(t[0]) ? "2.3e-308" : t[2]); } else vi.value = t[k]; draw(); }
    vi.addEventListener("input", draw);
    el.append(LT.row(LT.field("Type", ts), LT.field("Value to store", vi), LT.btn("−1", function () { nudge(-1); }), LT.btn("+1", function () { nudge(1); }), LT.btn("Smallest", function () { lim(2); }), LT.btn("Largest", function () { lim(3); })), err, res);
    draw();
  });

  /* ---------- pf-expr: evaluate an expression one step at a time ---------- */
  LT.register("pf-expr", function (el, cfg) {
    var P = cfg.presets || [{ e: "2 + 3 * 4", vars: "" }], ei = LT.input(P[0].e, { label: "Expression" }), vi = LT.input(P[0].vars || "", { label: "Variables" }), err = LT.err();
    var F = [], ex = h("div.lt-explain"), view = h("div.lt-out", { style: { "font-size": ".95rem" } }), env = h("div");
    var pl = LT.player({ frames: 1, render: function (i) { var f = F[i]; if (!f) return; view.innerHTML = f.html; ex.innerHTML = f.t; env.innerHTML = ""; if (f.env) env.appendChild(LT.stats(f.env)); }, ms: 1200 });
    function E(m) { throw new LT._pf.CErr(m, 0); }
    function show(v) { return v.t === "bool" ? (v.v ? "true" : "false") : v.t === "char" ? "'" + String.fromCharCode(v.v) + "'" : v.t === "double" ? LT._pf.fmtG(v.v) + (Number.isInteger(v.v) && Math.abs(v.v) < 1e6 ? ".0" : "") : String(v.v); }
    function lit(v) { return { k: "lit", val: v }; }
    function isL(n) { return n.k === "lit" || n.k === "num" || n.k === "chr"; }
    function val(n) { return n.k === "lit" ? n.val : n.k === "chr" ? { t: "char", v: n.v } : { t: n.t === "float" ? "double" : n.t === "long" ? "int" : n.t, v: n.v }; }
    function rd(n) { if (n.k === "paren" && isL(n.a)) return n.a; return n; }
    var vars = {};
    function arith(op, a, b) {
      var dbl = a.t === "double" || b.t === "double", x = a.v, y = b.v, why = "";
      if (/^(==|!=|<|<=|>|>=)$/.test(op)) { var r = op === "==" ? x === y : op === "!=" ? x !== y : op === "<" ? x < y : op === "<=" ? x <= y : op === ">" ? x > y : x >= y; return [{ t: "bool", v: r ? 1 : 0 }, show(a) + " " + op + " " + show(b) + " is " + r + "."]; }
      if (a.t === "char" || b.t === "char") why = " A char takes part as its ASCII code.";
      if (dbl && (a.t !== "double" || b.t !== "double")) why += " One side is a double, so the other is changed to double first.";
      var v;
      switch (op) {
        case "+": v = x + y; break; case "-": v = x - y; break; case "*": v = dbl ? x * y : Math.imul(x, y); break;
        case "/": if (!dbl && y === 0) E("Integer division by zero: the program would crash."); v = dbl ? x / y : Math.trunc(x / y); if (!dbl) why += " Both sides are whole numbers, so this is integer division: the fraction is dropped" + (x % y ? " (" + x + " / " + y + " is really " + LT._pf.fmtG(x / y) + ")" : "") + "."; break;
        case "%": if (dbl) E("% works only on whole numbers. " + show(a) + " % " + show(b) + " does not compile."); if (y === 0) E("% by zero: the program would crash."); v = x % y; why += " % gives the remainder" + (x < 0 ? "; it takes the sign of the left number" : "") + "."; break;
      }
      if (!dbl) v |= 0;
      return [{ t: dbl ? "double" : "int", v: v }, show(a) + " " + op + " " + show(b) + " = " + show({ t: dbl ? "double" : "int", v: v }) + "." + why];
    }
    function conv(v, t) { if (t === "int") return { t: t, v: Math.trunc(v.v) | 0 }; if (t === "char") return { t: t, v: ((Math.trunc(v.v) << 24) >> 24) }; if (t === "bool") return { t: t, v: v.v ? 1 : 0 }; return { t: "double", v: v.v }; }
    var FN = { pow: function (a) { return { t: "double", v: Math.pow(a[0].v, a[1].v) }; }, sqrt: function (a) { return { t: "double", v: Math.sqrt(a[0].v) }; }, abs: function (a) { return { t: a[0].t === "double" ? "double" : "int", v: Math.abs(a[0].v) }; }, fabs: function (a) { return { t: "double", v: Math.abs(a[0].v) }; }, floor: function (a) { return { t: "double", v: Math.floor(a[0].v) }; }, ceil: function (a) { return { t: "double", v: Math.ceil(a[0].v) }; }, round: function (a) { return { t: "double", v: Math.sign(a[0].v) * Math.round(Math.abs(a[0].v)) }; }, max: function (a) { return a[0].v >= a[1].v ? a[0] : a[1]; }, min: function (a) { return a[0].v <= a[1].v ? a[0] : a[1]; } };
    // one reduction: returns [newNode, text] or null when done
    function step(n) {
      n = rd(n);
      if (isL(n)) return null;
      var r, k;
      switch (n.k) {
        case "paren": r = step(n.a); return [rd({ k: "paren", a: r[0] }), r[1], r[2]];
        case "id": if (!vars[n.n]) E("'" + n.n + "' has no value. Give it one in the variables box."); return [lit(vars[n.n].val), n.n + " holds " + show(vars[n.n].val) + ".", 1];
        case "bin":
          if (n.op === "&&" || n.op === "||") {
            if (!isL(rd(n.a))) { r = step(n.a); return [{ k: "bin", op: n.op, a: r[0], b: n.b }, r[1], r[2]]; }
            var lv = val(rd(n.a)).v !== 0;
            if (n.op === "&&" ? !lv : lv) return [lit({ t: "bool", v: lv ? 1 : 0 }), "The left side is " + lv + ", so " + n.op + " is already " + lv + ". The right side is skipped (short-circuit).", 1];
            if (!isL(rd(n.b))) { r = step(n.b); return [{ k: "bin", op: n.op, a: rd(n.a), b: r[0] }, r[1], r[2]]; }
            var rv2 = val(rd(n.b)).v !== 0; return [lit({ t: "bool", v: rv2 ? 1 : 0 }), lv + " " + n.op + " " + rv2 + " is " + rv2 + ".", 1];
          }
          if (!isL(rd(n.a))) { r = step(n.a); return [{ k: "bin", op: n.op, a: r[0], b: n.b }, r[1], r[2]]; }
          if (!isL(rd(n.b))) { r = step(n.b); return [{ k: "bin", op: n.op, a: rd(n.a), b: r[0] }, r[1], r[2]]; }
          if (/^[|&^]$|^<<$|^>>$/.test(n.op)) E("The operator " + n.op + " is not covered by this tool.");
          r = arith(n.op, val(rd(n.a)), val(rd(n.b))); return [lit(r[0]), r[1], 1];
        case "un":
          if (!isL(rd(n.a))) { r = step(n.a); return [{ k: "un", op: n.op, a: r[0] }, r[1], r[2]]; }
          var u = val(rd(n.a));
          if (n.op === "!") return [lit({ t: "bool", v: u.v ? 0 : 1 }), "!" + show(u) + " is " + !u.v + ".", 1];
          if (n.op === "-") return [lit({ t: u.t === "double" ? "double" : "int", v: -u.v }), "Unary minus: -" + show(u) + ".", 1];
          return [lit(u), "Unary plus changes nothing.", 1];
        case "cast": if (!isL(rd(n.a))) { r = step(n.a); return [{ k: "cast", ty: n.ty, a: r[0] }, r[1], r[2]]; } var cv = conv(val(rd(n.a)), n.ty.b); return [lit(cv), "The cast turns " + show(val(rd(n.a))) + " into the " + n.ty.b + " " + show(cv) + ".", 1];
        case "tern": if (!isL(rd(n.c))) { r = step(n.c); return [{ k: "tern", c: r[0], a: n.a, b: n.b }, r[1], r[2]]; } var tc = val(rd(n.c)).v !== 0; return [tc ? n.a : n.b, "The condition is " + tc + ", so ?: picks the " + (tc ? "first" : "second") + " choice.", 1];
        case "call":
          for (k = 0; k < n.args.length; k++) if (!isL(rd(n.args[k]))) { r = step(n.args[k]); var na = n.args.slice(); na[k] = r[0]; return [{ k: "call", f: n.f, args: na }, r[1], r[2]]; }
          if (!FN[n.f]) E(n.f + "() is not covered here. Try pow, sqrt, abs, fabs, floor, ceil, round, max, min.");
          var av = n.args.map(function (a) { return val(rd(a)); }), fr = FN[n.f](av); return [lit(fr), n.f + "(" + av.map(show).join(", ") + ") = " + show(fr) + ".", 1];
        case "asg": case "pre": case "post":
          var tg = rd(n.a); if (tg.k !== "id") E("Only a variable can be on the left of " + (n.op) + ".");
          if (!vars[tg.n]) E("'" + tg.n + "' has no value. Give it one in the variables box.");
          var V = vars[tg.n];
          if (n.k !== "asg") { var old = V.val, nv = conv({ t: V.t, v: old.v + (n.op === "++" ? 1 : -1) }, V.t); V.val = nv; return [lit(n.k === "pre" ? nv : old), n.k === "pre" ? n.op + tg.n + " changes " + tg.n + " first (to " + show(nv) + ") and then uses the new value." : tg.n + n.op + " uses the old value " + show(old) + ", then " + tg.n + " becomes " + show(nv) + ".", 1]; }
          if (!isL(rd(n.b))) { r = step(n.b); return [{ k: "asg", op: n.op, a: n.a, b: r[0] }, r[1], r[2]]; }
          var rhs = val(rd(n.b)), res = rhs, t2 = "";
          if (n.op !== "=") { var ar = arith(n.op.slice(0, -1), V.val, rhs); res = ar[0]; t2 = tg.n + " " + n.op + " " + show(rhs) + " means " + tg.n + " = " + tg.n + " " + n.op.slice(0, -1) + " " + show(rhs) + ": " + ar[1] + " "; }
          V.val = conv(res, V.t); return [lit(V.val), t2 + tg.n + " gets " + show(V.val) + (V.t !== res.t && res.t !== "bool" ? " (changed to " + V.t + ")" : "") + ". An assignment also has a value: " + show(V.val) + ".", 1];
        case "str": E("Text in quotes is not a number.");
      }
      E("This tool cannot work out that part.");
    }
    function rend(n, hot) {
      n = n === hot ? n : n; var s;
      switch (n.k) {
        case "lit": case "num": case "chr": s = LT.esc(show(val(n))); break;
        case "id": s = n.n; break;
        case "paren": s = "(" + rend(n.a, hot) + ")"; break;
        case "bin": case "asg": s = rend(n.a, hot) + " " + LT.esc(n.op) + " " + rend(n.b, hot); break;
        case "un": s = LT.esc(n.op) + rend(n.a, hot); break;
        case "pre": s = n.op + rend(n.a, hot); break;
        case "post": s = rend(n.a, hot) + n.op; break;
        case "cast": s = "(" + n.ty.b + ")" + rend(n.a, hot); break;
        case "tern": s = rend(n.c, hot) + " ? " + rend(n.a, hot) + " : " + rend(n.b, hot); break;
        case "call": s = n.f + "(" + n.args.map(function (a) { return rend(a, hot); }).join(", ") + ")"; break;
        default: s = "?";
      }
      return n === hot ? '<b class="lt-good">' + s + "</b>" : s;
    }
    function envRows() { return Object.keys(vars).map(function (k) { return [vars[k].t + " " + k, show(vars[k].val)]; }); }
    function build() {
      F = []; err.textContent = ""; vars = {};
      try {
        if (vi.value.trim()) {
          var pv = LT._pf.parse("int main() { " + vi.value + " }").funcs[0].body.ss;
          pv.forEach(function (d) { if (d.k !== "decl") E("Write the variables as declarations, for example: int a = 5, b = 2; double c = 2.5;"); var t = d.ty.b === "float" ? "double" : d.ty.b === "long" ? "int" : d.ty.b; if (!/^(int|double|char|bool)$/.test(t)) E("Use int, double, char or bool variables here."); d.vars.forEach(function (v) { if (!v.init) E("Give " + v.n + " a starting value."); var e = v.init; var g = 0; while (!isL(rd(e)) && g++ < 50) e = step(e)[0]; vars[v.n] = { t: t, val: conv(val(rd(e)), t) }; }); });
        }
        var body = LT._pf.parse("int main() { " + ei.value + "; }").funcs[0].body.ss;
        if (body.length !== 1 || body[0].k !== "expr") E("Type one expression, without a semicolon.");
        var n = body[0].e, g2 = 0, r, hot;
        F.push({ html: rend(n), t: "Start. C++ follows precedence: brackets, then unary operators, then * / %, then + -, then comparisons, then &&, then ||, and assignment last.", env: envRows() });
        while (!isL(rd(n)) && g2++ < 200) {
          r = step(n); n = rd(r[0]);
          // find the new literal to highlight: the first lit node that was not there before is hard to track, so mark by text
          F.push({ html: rend(n, findHot(n)), t: r[1], env: envRows() });
        }
        F.push({ html: '<b class="lt-good">' + LT.esc(show(val(rd(n)))) + "</b>", t: "The value of the whole expression is " + show(val(rd(n))) + " (type " + val(rd(n)).t + ").", env: envRows() });
      } catch (x) { if (x instanceof LT._pf.CErr) { err.textContent = (x.line ? "" : "") + x.msg; if (!F.length) return; } else throw x; }
      pl.reset(F.length);
    }
    var lastLits = [];
    function findHot(n) { var found = null; (function walk(x) { if (!x || found) return; if (x.k === "lit" && lastLits.indexOf(x) < 0) found = x; ["a", "b", "c"].forEach(function (k) { if (x[k] && typeof x[k] === "object") walk(x[k]); }); (x.args || []).forEach(walk); })(n); lastLits = []; (function walk2(x) { if (!x) return; if (x.k === "lit") lastLits.push(x); ["a", "b", "c"].forEach(function (k) { if (x[k] && typeof x[k] === "object") walk2(x[k]); }); (x.args || []).forEach(walk2); })(n); return found; }
    var sel = P.length > 1 ? LT.field("Example", LT.select(P.map(function (p, k) { return [k, p.e]; }), 0, function () { var p = P[+this.value]; ei.value = p.e; vi.value = p.vars || ""; lastLits = []; build(); }, "Example")) : null;
    ei.addEventListener("keydown", function (e) { if (e.key === "Enter") { lastLits = []; build(); } });
    ei.style.minWidth = "16rem";
    el.append(LT.row(sel), LT.row(LT.field("Expression", ei), LT.field("Variables (C++ declarations)", vi), LT.btn("Evaluate", function () { lastLits = []; build(); }, "primary")), err, pl.el, view, ex, env);
    build();
  });

  /* ---------- pf-loop: the same loop as for, while and do-while ---------- */
  LT.register("pf-loop", function (el, cfg) {
    var P = cfg.presets || [], pi = 0, fi = {}, err = LT.err(), form = cfg.form || "for", out = h("div");
    ["pre", "init", "cond", "upd", "body", "post"].forEach(function (k) { fi[k] = k === "body" || k === "pre" || k === "post" ? h("textarea.lt-mono", { rows: 2, spellcheck: "false", "aria-label": k, style: { "min-height": "2.4rem" } }) : LT.input("", { label: k }); });
    var inp = LT.input("", { label: "Input" });
    var fs = LT.select([["for", "for"], ["while", "while"], ["do", "do-while"]], form, function () { form = fs.value; go(); }, "Loop form");
    function ind(s) { return s.split("\n").map(function (l) { return "    " + l; }).join("\n"); }
    function gen() {
      var pre = fi.pre.value.trim(), init = fi.init.value.trim(), c = fi.cond.value.trim() || "true", u = fi.upd.value.trim(), b = fi.body.value.trim(), post = fi.post.value.trim(), L = ["#include <iostream>", "using namespace std;", "", "int main() {"];
      if (pre) L.push(ind(pre));
      var head;
      if (form === "for") { head = L.length + 1; L.push("    for (" + init + "; " + c + "; " + u + ") {", ind(ind(b)), "    }"); }
      else { if (init) L.push("    " + init + ";"); if (form === "while") { head = L.length + 1; L.push("    while (" + c + ") {", ind(ind(b))); if (u) L.push("        " + u + ";"); L.push("    }"); } else { L.push("    do {", ind(ind(b))); if (u) L.push("        " + u + ";"); head = L.length + 1; L.push("    } while (" + c + ");"); } }
      if (post) L.push(ind(post));
      L.push("    return 0;", "}");
      return { src: L.join("\n"), head: head };
    }
    function go() {
      out.innerHTML = ""; err.textContent = "";
      var g = gen(), R = LT._pf.run(g.src, { input: inp.value, max: 4000 }), rows = [], names = [], lastOut = "", tests = 0, trues = 0;
      out.appendChild(codeView(g.src).el);
      if (R.err) err.textContent = "Line " + R.err.line + ": " + R.err.msg;
      R.steps.forEach(function (st) {
        if (st.line !== g.head || !/^Test/.test(st.note)) return;
        tests++; var ok = / is true/.test(st.note); if (ok) trues++;
        var mf = st.frames.filter(function (f) { return f.fn === "main()"; })[0], vs = {};
        (mf ? mf.vars : []).forEach(function (v) { if (names.indexOf(v.n) < 0) names.push(v.n); vs[v.n] = v.v; });
        rows.push({ vs: vs, ok: ok, o: st.out.slice(lastOut.length) }); lastOut = st.out;
      });
      var body = form === "do" ? tests : trues;
      out.insertBefore(LT.stats([["condition tested", tests], ["body ran", body + " time" + (body === 1 ? "" : "s")], ["output lines", R.out ? R.out.replace(/\n$/, "").split("\n").length : 0]]), out.firstChild);
      out.appendChild(LT.table(["Test"].concat(names).concat(["Condition", form === "do" ? "Printed before this test" : "Printed since last test"]), rows.map(function (r, k) { return [k + 1].concat(names.map(function (n) { return LT.esc(r.vs[n] || "-"); })).concat([r.ok ? '<span class="lt-good">true</span>' : '<span class="lt-badc">false</span>', LT.esc(r.o.replace(/\n/g, "↵"))]); }), { caption: "Values at each test of the condition", hi: function (k) { return !rows[k].ok; } }));
      out.appendChild(h("div.pf-sec", "Output"), h("div.lt-out", R.out));
      if (form === "do" && rows.length && !rows[0].ok) out.appendChild(LT.note("The condition was false at the first test, yet the body ran once: a do-while always runs its body at least once."));
    }
    function load(k) { pi = k; var p = P[k]; ["pre", "init", "cond", "upd", "body", "post"].forEach(function (q) { fi[q].value = p[q] || ""; }); inp.value = p.input || ""; if (p.form) { form = p.form; fs.value = form; } go(); }
    var sel = P.length > 1 ? LT.field("Example", LT.select(P.map(function (p, k) { return [k, p.name]; }), 0, function () { load(+this.value); }, "Example")) : null;
    el.append(LT.row(sel, LT.field("Loop form", fs), LT.btn("Run", go, "primary")),
      h("div.lt-split", h("div", LT.field("Before the loop", fi.pre), LT.row(LT.field("Start", fi.init), LT.field("Condition", fi.cond), LT.field("Update", fi.upd))), h("div", LT.field("Body", fi.body), LT.field("After the loop", fi.post), LT.field("Keyboard input", inp))), err, out);
    if (P.length) load(0); else go();
  });

  /* ---------- pf-pattern: nested loop patterns ---------- */
  var PAT = {
    rect: ["Rectangle", "for (int i = 1; i <= N; i++) {\n        for (int j = 1; j <= M; j++)\n            cout << 'C';\n        cout << endl;\n    }"],
    tri: ["Right triangle", "for (int i = 1; i <= N; i++) {\n        for (int j = 1; j <= i; j++)\n            cout << 'C';\n        cout << endl;\n    }"],
    inv: ["Upside-down triangle", "for (int i = N; i >= 1; i--) {\n        for (int j = 1; j <= i; j++)\n            cout << 'C';\n        cout << endl;\n    }"],
    num: ["Number triangle 1 12 123", "for (int i = 1; i <= N; i++) {\n        for (int j = 1; j <= i; j++)\n            cout << j;\n        cout << endl;\n    }"],
    rep: ["Repeated digits 1 22 333", "for (int i = 1; i <= N; i++) {\n        for (int j = 1; j <= i; j++)\n            cout << i;\n        cout << endl;\n    }"],
    down: ["Count down rows", "for (int i = 1; i <= N; i++) {\n        for (int j = i; j >= 1; j--)\n            cout << j << ' ';\n        cout << endl;\n    }"],
    pyr: ["Centred pyramid", "for (int i = 1; i <= N; i++) {\n        for (int s = 1; s <= N - i; s++)\n            cout << ' ';\n        for (int j = 1; j <= 2 * i - 1; j++)\n            cout << 'C';\n        cout << endl;\n    }"],
    box: ["Hollow box", "for (int i = 1; i <= N; i++) {\n        for (int j = 1; j <= M; j++) {\n            if (i == 1 || i == N || j == 1 || j == M)\n                cout << 'C';\n            else\n                cout << ' ';\n        }\n        cout << endl;\n    }"],
    tab: ["Times tables", "for (int i = 1; i <= N; i++) {\n        for (int j = 1; j <= M; j++)\n            cout << i * j << '\\t';\n        cout << endl;\n    }"]
  };
  LT.register("pf-pattern", function (el, cfg) {
    var shape = cfg.shape || "tri", N = cfg.n || 5, M = cfg.m || 8, chv = cfg.ch || "*", res = h("div"), err = LT.err();
    var ks = cfg.shapes || Object.keys(PAT);
    var ss = LT.select(ks.map(function (k) { return [k, PAT[k][0]]; }), shape, function () { shape = ss.value; draw(); }, "Shape");
    var sn = LT.slider("Rows N", 1, 12, 1, N, function (v) { N = v; draw(); }), sm = LT.slider("Columns M", 1, 20, 1, M, function (v) { M = v; draw(); });
    var ci = LT.input(chv, { size: 2, label: "Character", on: function () { draw(); } }); ci.maxLength = 1;
    function draw() {
      res.innerHTML = ""; err.textContent = "";
      var c = ci.value || "*"; if (c === "'" || c === "\\") { err.textContent = "Pick another character."; return; }
      var body = PAT[shape][1].replace(/'C'/g, "'" + c + "'");
      var src = "#include <iostream>\nusing namespace std;\n\nint main() {\n    int N = " + N + (/\bM\b/.test(body) ? ", M = " + M : "") + ";\n    " + body + "\n    return 0;\n}";
      var R = LT._pf.run(src, { max: 6000 }), inner = 0, lines = src.split("\n");
      var innerLine = 0; lines.forEach(function (l, k) { if (/for \(int j/.test(l)) innerLine = k + 1; });
      R.steps.forEach(function (st) { if (st.line === innerLine && / is true/.test(st.note)) inner++; });
      if (R.err) { err.textContent = R.err.msg; return; }
      res.append(LT.stats([["rows (outer loop rounds)", N], ["inner loop rounds in total", inner]]), h("div.lt-split", h("div", h("div.pf-sec", "Output"), h("div.pf-pre", R.out || " ")), h("div", h("div.pf-sec", "The code"), codeView(src).el)));
      res.appendChild(LT.note("The outer loop picks the row (i). The inner loop prints the characters of that row (j), and <code>cout &lt;&lt; endl;</code> ends the row."));
    }
    el.append(LT.row(LT.field("Shape", ss), LT.field("Character", ci)), LT.row(sn, sm), err, res);
    draw();
  });
  /* ---------- pf-overload: which version of an overloaded function is called ---------- */
  LT.register("pf-overload", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 5, spellcheck: "false", "aria-label": "Function headers" }), ci = LT.input(cfg.call || "", { label: "Call" }), res = h("div"), err = LT.err();
    ta.value = (cfg.sigs || []).join("\n"); ci.style.minWidth = "12rem";
    var RK = ["exact match", "promotion", "conversion"], TN = { "long long": "long", "unsigned int": "int", short: "short" };
    function norm(t) { t = t.replace(/\bconst\b|&/g, "").trim().replace(/\s+/g, " "); return TN[t] || t; }
    function argT(a) {
      a = a.trim();
      if (/^'(\\.|[^'])'$/.test(a)) return "char"; if (/^(true|false)$/.test(a)) return "bool"; if (/^".*"$/.test(a)) return "text";
      if (/^-?\d+[lL]{1,2}$/.test(a)) return "long"; if (/^-?\d+$/.test(a)) return "int";
      if (/^-?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?[fF]$/.test(a)) return "float"; if (/^-?(\d+\.\d*|\.\d+)([eE][+-]?\d+)?$/.test(a)) return "double";
      return null;
    }
    function rk(f, t) { if (f === t) return 0; var num = /^(bool|char|short|int|long|float|double)$/; if (f === "text") return t === "string" ? 2 : 9; if (!num.test(f) || !num.test(t)) return 9; if (t === "int" && /^(bool|char|short)$/.test(f)) return 1; if (t === "double" && f === "float") return 1; return 2; }
    function go() {
      res.innerHTML = ""; err.textContent = "";
      var sigs = [];
      ta.value.split("\n").forEach(function (l) { l = l.trim().replace(/[;{].*$/, ""); if (!l) return; var m = l.match(/^([\w\s]+?)\s+(\w+)\s*\(([^)]*)\)$/); if (!m) { err.textContent = "Could not read: " + l + ". Write headers like: int square(int x)"; return; }
        var ps = m[3].trim() && m[3].trim() !== "void" ? m[3].split(",").map(function (p) { var d = p.split("="), tn = d[0].trim().match(/^(.*?)(\w+)$/); var ty = tn && tn[1].trim() ? tn[1] : d[0]; return { t: norm(ty), def: d[1] ? d[1].trim() : null, txt: p.trim() }; }) : [];
        sigs.push({ ret: m[1].trim(), n: m[2], ps: ps, txt: l }); });
      var cm = ci.value.trim().replace(/;$/, "").match(/^(\w+)\s*\((.*)\)$/); if (!cm) { err.textContent = "Write a call like square(5) or power(2.5, 3)."; return; }
      var args = cm[2].trim() ? cm[2].split(/,(?=(?:[^']*'[^']*')*[^']*$)/) : [], at = args.map(argT);
      if (at.some(function (t) { return !t; })) { err.textContent = "Use plain values as arguments: 5, 5L, 2.5, 2.5f, 'a', true."; return; }
      var rows = [], best = null, bs = null, tie = false;
      sigs.forEach(function (s) {
        var why, sc = null;
        if (s.n !== cm[1]) why = "different name";
        else if (at.length > s.ps.length) why = "takes at most " + s.ps.length + " argument" + (s.ps.length === 1 ? "" : "s");
        else if (s.ps.slice(at.length).some(function (p) { return !p.def; })) why = "needs " + s.ps.filter(function (p) { return !p.def; }).length + " arguments";
        else { sc = at.map(function (t, k) { return rk(t, s.ps[k].t); }); if (sc.some(function (x) { return x > 2; })) { why = "an argument cannot be converted"; sc = null; } }
        var detail = sc ? at.map(function (t, k) { return t + " → " + s.ps[k].t + ": " + RK[sc[k]]; }).concat(s.ps.slice(at.length).map(function (p) { return p.txt + " (default used)"; })).join("<br>") : "";
        rows.push({ s: s, sc: sc, why: why, detail: detail });
        if (!sc) return;
        if (!best) { best = s; bs = sc; return; }
        var better = sc.every(function (x, k) { return x <= bs[k]; }) && sc.some(function (x, k) { return x < bs[k]; }), worse = bs.every(function (x, k) { return x <= sc[k]; }) && bs.some(function (x, k) { return x < sc[k]; });
        if (better) { best = s; bs = sc; tie = false; } else if (!worse) tie = true;
      });
      res.appendChild(LT.table(["Version", "Argument checks", "Result"], rows.map(function (r) { return [LT.esc(r.s.txt), r.sc ? r.detail : "", r.sc ? (r.s === best && !tie ? '<b class="lt-good">chosen</b>' : "possible") : '<span class="lt-badc">not possible: ' + r.why + "</span>"]; }), { hi: function (k) { return rows[k].s === best && !tie; } }));
      res.appendChild(LT.note(!best ? '<b class="lt-badc">Compile error:</b> no version of ' + cm[1] + "() accepts these arguments." : tie ? '<b class="lt-badc">Compile error: ambiguous call.</b> Two versions fit equally well, so the compiler refuses to guess. Add a cast, for example <code>' + cm[1] + "((int) " + (args[0] || "x").trim() + ")</code>." : "The compiler calls <code>" + LT.esc(best.txt) + "</code>. It prefers an exact match, then a promotion (char, short or bool to int; float to double), then any other conversion." + (best.ps.length > at.length ? " The missing argument takes its default value." : "")));
    }
    var calls = cfg.calls || [];
    el.append(LT.field("Function headers, one per line", ta), LT.row(LT.field("Call", ci), LT.btn("Which one runs?", go, "primary")), calls.length ? LT.row.apply(null, calls.map(function (c) { return LT.btn(c, function () { ci.value = c; go(); }); })) : null, err, res);
    if (!ci.value && calls[0]) ci.value = calls[0];
    go();
  });

  /* ---------- pf-array: one-dimensional array operations ---------- */
  var AOPS = {
    sum: ["Sum", ["int sum = 0;", "for (int i = 0; i < n; i++)", "    sum += a[i];", "cout << \"Sum = \" << sum;"]],
    avg: ["Average, above and below", ["double sum = 0;", "for (int i = 0; i < n; i++) sum += a[i];", "double avg = sum / n;", "for (int i = 0; i < n; i++)", "    if (a[i] > avg) cout << a[i] << \" is above\";", "    else if (a[i] < avg) cout << a[i] << \" is below\";"]],
    max: ["Largest and its index", ["int mx = a[0], pos = 0;", "for (int i = 1; i < n; i++)", "    if (a[i] > mx)", "        { mx = a[i]; pos = i; }", "cout << mx << \" at index \" << pos;"]],
    min: ["Smallest and its index", ["int mn = a[0], pos = 0;", "for (int i = 1; i < n; i++)", "    if (a[i] < mn)", "        { mn = a[i]; pos = i; }", "cout << mn << \" at index \" << pos;"]],
    lin: ["Linear search", ["int found = -1;", "for (int i = 0; i < n; i++)", "    if (a[i] == key)", "        { found = i; break; }", "if (found == -1) cout << \"Number Not Found\";", "else cout << \"Number Found at \" << found;"]],
    rev: ["Reverse in place", ["for (int i = 0, j = n - 1; i < j; i++, j--) {", "    int t = a[i];", "    a[i] = a[j];", "    a[j] = t;", "}"]],
    bin: ["Binary search", ["int lo = 0, hi = n - 1, found = -1;", "while (lo <= hi) {", "    int mid = (lo + hi) / 2;", "    if (a[mid] == key) { found = mid; break; }", "    else if (a[mid] < key) lo = mid + 1;", "    else hi = mid - 1;", "}"]],
    bub: ["Bubble sort", ["for (int p = 0; p < n - 1; p++)", "    for (int i = 0; i < n - 1 - p; i++)", "        if (a[i] > a[i + 1]) {", "            int t = a[i]; a[i] = a[i + 1]; a[i + 1] = t;", "        }"]],
    cpy: ["Copy into b", ["int b[n];", "for (int i = 0; i < n; i++)", "    b[i] = a[i];"]]
  };
  function nums(s) { var v = s.split(/[\s,]+/).filter(Boolean); if (!v.length || v.some(function (x) { return !/^-?\d+$/.test(x); })) return null; return v.map(Number); }
  LT.register("pf-array", function (el, cfg) {
    var op = cfg.op || "sum", vi = LT.input((cfg.vals || [12, 45, 7, 23, 56, 9]).join(", "), { label: "Values" }), ki = LT.input(cfg.key != null ? cfg.key : 23, { type: "number", label: "Key" }), err = LT.err();
    var F = [], cells = h("div.lt-cells"), cells2 = h("div.lt-cells"), cv, ex = h("div.lt-explain"), st = h("div"), codeBox = h("div");
    var ks = cfg.ops || Object.keys(AOPS), os = LT.select(ks.map(function (k) { return [k, AOPS[k][0]]; }), op, function () { op = os.value; build(); }, "Operation");
    vi.style.minWidth = "14rem";
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = F[i]; if (!f) return; cells.innerHTML = "";
      f.a.forEach(function (v, k) { cells.appendChild(h("div.lt-cell" + (f.c[k] ? "." + f.c[k] : ""), String(v), h("small", "a[" + k + "]"))); });
      cells2.innerHTML = ""; cells2.hidden = !f.b; if (f.b) f.b.forEach(function (v, k) { cells2.appendChild(h("div.lt-cell" + (v === "?" ? ".dim" : ".done"), String(v), h("small", "b[" + k + "]"))); });
      cv.mark(f.l + 1); ex.innerHTML = f.t; st.innerHTML = ""; if (f.v) st.appendChild(LT.stats(f.v));
    } });
    function build() {
      var a = nums(vi.value); err.textContent = ""; F = [];
      if (!a) { err.textContent = "Type whole numbers separated by commas."; return; }
      if (a.length > 16) { err.textContent = "Use at most 16 values."; return; }
      codeBox.innerHTML = ""; cv = codeView(AOPS[op][1].join("\n")); codeBox.appendChild(cv.el);
      var n = a.length, key = +ki.value, cls = function () { return a.map(function () { return ""; }); };
      function fr(l, c, t, v, extra) { F.push({ a: a.slice(), c: c, l: l, t: t, v: v, b: extra }); }
      var i, c;
      if (op === "sum") { var s = 0; fr(0, cls(), "Start the total at 0.", [["sum", 0]]); for (i = 0; i < n; i++) { s += a[i]; c = cls(); for (var q = 0; q < i; q++) c[q] = "done"; c[i] = "cmp"; fr(2, c, "Add a[" + i + "] = " + a[i] + ": sum is now " + s + ".", [["i", i], ["sum", s]]); } fr(3, a.map(function () { return "done"; }), "The loop has visited every element once. The sum is " + s + ".", [["sum", s]]); }
      if (op === "avg") { var t = a.reduce(function (x, y) { return x + y; }, 0), avg = t / n; fr(1, cls(), "Add up all " + n + " values: the sum is " + t + ".", [["sum", t]]); fr(2, cls(), "avg = " + t + " / " + n + " = " + LT._pf.fmtG(avg) + ". sum is a double, so the division keeps the fraction.", [["avg", LT._pf.fmtG(avg)]]); c = cls(); for (i = 0; i < n; i++) { c = c.slice(); c[i] = a[i] > avg ? "done" : a[i] < avg ? "swap" : "dim"; fr(a[i] > avg ? 4 : 5, c, a[i] + (a[i] > avg ? " is above" : a[i] < avg ? " is below" : " equals") + " the average " + LT._pf.fmtG(avg) + ".", [["i", i], ["avg", LT._pf.fmtG(avg)]]); } }
      if (op === "max" || op === "min") { var big = op === "max", m = a[0], p = 0; c = cls(); c[0] = "done"; fr(0, c, "Take a[0] = " + m + " as the " + (big ? "largest" : "smallest") + " so far.", [[big ? "mx" : "mn", m], ["pos", 0]]); for (i = 1; i < n; i++) { c = cls(); c[p] = "done"; c[i] = "cmp"; var better = big ? a[i] > m : a[i] < m; fr(2, c, "Is a[" + i + "] = " + a[i] + (big ? " > " : " < ") + m + "? " + (better ? "Yes." : "No, keep " + m + "."), [["i", i], [big ? "mx" : "mn", m], ["pos", p]]); if (better) { m = a[i]; p = i; c = cls(); c[p] = "done"; fr(3, c, "New " + (big ? "largest" : "smallest") + ": " + m + " at index " + p + ".", [["i", i], [big ? "mx" : "mn", m], ["pos", p]]); } } c = cls(); c[p] = "done"; fr(4, c, "Done after " + (n - 1) + " comparisons. The " + (big ? "largest" : "smallest") + " value is " + m + " at index " + p + ".", [[big ? "mx" : "mn", m], ["pos", p]]); }
      if (op === "lin") { var fd = -1; fr(0, cls(), "Search for " + key + " from the start.", [["key", key]]); for (i = 0; i < n; i++) { c = cls(); for (var q2 = 0; q2 < i; q2++) c[q2] = "dim"; c[i] = "cmp"; fr(2, c, "Compare a[" + i + "] = " + a[i] + " with " + key + ": " + (a[i] === key ? "equal." : "not equal."), [["i", i], ["comparisons", i + 1]]); if (a[i] === key) { fd = i; c = c.slice(); c[i] = "done"; fr(3, c, "Found it at index " + i + ". break stops the loop.", [["found", i]]); break; } } if (fd < 0) fr(4, a.map(function () { return "dim"; }), key + " is not in the array. All " + n + " elements were checked.", [["found", -1], ["comparisons", n]]); else fr(5, (function () { var cc = cls(); cc[fd] = "done"; return cc; })(), "Number Found at " + fd + " after " + (fd + 1) + " comparison" + (fd ? "s" : "") + ".", [["found", fd]]); }
      if (op === "rev") { fr(0, cls(), "Two indexes: i from the front and j from the back.", []); for (i = 0; i < Math.floor(n / 2); i++) { var j = n - 1 - i; c = cls(); c[i] = c[j] = "cmp"; fr(0, c, "i = " + i + ", j = " + j + ": swap a[" + i + "] and a[" + j + "].", [["i", i], ["j", j]]); var tt = a[i]; a[i] = a[j]; a[j] = tt; c = c.slice(); c[i] = c[j] = "swap"; fr(3, c, "Swapped with a temporary variable t. Now i moves right and j moves left.", [["i", i], ["j", j], ["t", tt]]); } fr(4, a.map(function () { return "done"; }), "i is no longer less than j, so the loop stops. The array is reversed after " + Math.floor(n / 2) + " swaps.", []); }
      if (op === "bin") {
        var sorted = a.every(function (x, k) { return !k || a[k - 1] <= x; });
        if (!sorted) { a.sort(function (x, y) { return x - y; }); vi.value = a.join(", "); fr(0, cls(), "Binary search needs a sorted array, so the values were sorted first.", []); }
        var lo = 0, hi = n - 1, fb = -1, cnt = 0; if (sorted) fr(0, cls(), "lo = 0 and hi = " + (n - 1) + ": the whole array is the search range.", [["lo", lo], ["hi", hi]]);
        while (lo <= hi) { var mid = Math.floor((lo + hi) / 2); cnt++; c = a.map(function (_, k) { return k < lo || k > hi ? "dim" : ""; }); c[mid] = "cmp"; fr(2, c, "mid = (" + lo + " + " + hi + ") / 2 = " + mid + ". Compare a[" + mid + "] = " + a[mid] + " with " + key + ".", [["lo", lo], ["hi", hi], ["mid", mid]]); if (a[mid] === key) { fb = mid; c = c.slice(); c[mid] = "done"; fr(3, c, "Found at index " + mid + " after " + cnt + " comparison" + (cnt > 1 ? "s" : "") + ".", [["found", mid]]); break; } if (a[mid] < key) { lo = mid + 1; fr(4, a.map(function (_, k) { return k < lo || k > hi ? "dim" : ""; }), a[mid] + " < " + key + ", so the key can only be on the right: lo = " + lo + ".", [["lo", lo], ["hi", hi]]); } else { hi = mid - 1; fr(5, a.map(function (_, k) { return k < lo || k > hi ? "dim" : ""; }), a[mid] + " > " + key + ", so the key can only be on the left: hi = " + hi + ".", [["lo", lo], ["hi", hi]]); } }
        if (fb < 0) fr(6, a.map(function () { return "dim"; }), "lo > hi: the range is empty, so " + key + " is not in the array. Only " + cnt + " comparisons were needed.", [["found", -1]]);
      }
      if (op === "bub") { var cmp = 0, sw = 0, done = []; for (var pp = 0; pp < n - 1; pp++) { for (i = 0; i < n - 1 - pp; i++) { cmp++; c = a.map(function (_, k) { return done[k] ? "done" : ""; }); c[i] = c[i + 1] = "cmp"; var sws = a[i] > a[i + 1]; fr(2, c, "Pass " + (pp + 1) + ": is " + a[i] + " > " + a[i + 1] + "? " + (sws ? "Yes, swap them." : "No."), [["pass", pp + 1], ["comparisons", cmp], ["swaps", sw]]); if (sws) { sw++; var t3 = a[i]; a[i] = a[i + 1]; a[i + 1] = t3; c = c.slice(); c[i] = c[i + 1] = "swap"; fr(3, c, "Swapped.", [["pass", pp + 1], ["comparisons", cmp], ["swaps", sw]]); } } done[n - 1 - pp] = 1; fr(0, a.map(function (_, k) { return done[k] ? "done" : ""; }), "End of pass " + (pp + 1) + ": the largest remaining value " + a[n - 1 - pp] + " has bubbled to the end.", [["comparisons", cmp], ["swaps", sw]]); } fr(0, a.map(function () { return "done"; }), "Sorted with " + cmp + " comparisons and " + sw + " swaps.", [["comparisons", cmp], ["swaps", sw]]); }
      if (op === "cpy") { var b = a.map(function () { return "?"; }); fr(0, cls(), "b has the same size as a but no values yet.", [], b.slice()); for (i = 0; i < n; i++) { b[i] = a[i]; c = cls(); c[i] = "cmp"; fr(2, c, "b[" + i + "] = a[" + i + "] = " + a[i] + ".", [["i", i]], b.slice()); } fr(2, a.map(function () { return "done"; }), "Every element is copied. Writing b = a; would not compile: arrays are copied element by element.", [], b.slice()); }
      pl.reset(F.length);
    }
    el.append(LT.row(LT.field("Operation", os), LT.field("Values", vi), LT.field("Key (for searches)", ki), LT.btn("Go", build, "primary")), err, pl.el, cells, cells2, ex, st, codeBox);
    build();
  });

  /* ---------- pf-matrix: two-dimensional arrays ---------- */
  function mparse(s) { var rows = s.split(/;|\n/).map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) { return r.split(/[\s,]+/).map(Number); }); if (!rows.length || rows.some(function (r) { return r.length !== rows[0].length || r.some(function (x) { return !isFinite(x); }); })) return null; return rows; }
  LT.register("pf-matrix", function (el, cfg) {
    var op = cfg.op || "rows", ai = LT.input(cfg.a || "1 2 3; 4 5 6", { label: "Matrix a" }), bi = LT.input(cfg.b || "7 8 9; 1 2 3", { label: "Matrix b" }), base = LT.input(cfg.base || 1000, { type: "number", label: "Base address" }), err = LT.err();
    var F = [], view = h("div"), ex = h("div.lt-explain"), st = h("div");
    var OPS = [["rows", "Row and column sums"], ["tr", "Transpose"], ["add", "Add a + b"], ["mul", "Multiply a × b"], ["mm", "Largest and smallest"], ["det", "Determinant (2×2 or 3×3)"], ["sort", "Sort all values"], ["mem", "Memory layout (row major)"]].filter(function (o) { return !cfg.ops || cfg.ops.indexOf(o[0]) >= 0; });
    var os = LT.select(OPS, op, function () { op = os.value; build(); }, "Operation");
    function tbl(M, cls, name, extra) {
      var t = h("table.pf-mt"); M.forEach(function (r, i) { var tr = h("tr"); r.forEach(function (v, j) { tr.appendChild(h("td" + (cls && cls[i + "," + j] ? "." + cls[i + "," + j] : ""), { title: name + "[" + i + "][" + j + "]" }, v === null ? "?" : String(typeof v === "number" ? LT.fmt(v, 4) : v))); }); if (extra && extra.r) tr.appendChild(h("td.done", String(extra.r[i]))); t.appendChild(tr); });
      if (extra && extra.c) { var tr2 = h("tr"); extra.c.forEach(function (v) { tr2.appendChild(h("td.done", String(v))); }); t.appendChild(tr2); }
      return h("div", { style: { display: "inline-block", "vertical-align": "top", margin: "0 .6rem .4rem 0" } }, h("div.pf-sec", name), t);
    }
    var pl = LT.player({ frames: 1, render: function (i) { var f = F[i]; if (!f) return; view.innerHTML = ""; f.m.forEach(function (m) { view.appendChild(tbl(m[0], m[1], m[2], m[3])); }); ex.innerHTML = f.t; st.innerHTML = ""; if (f.v) st.appendChild(LT.stats(f.v)); } });
    function blank(r, c) { var M = []; for (var i = 0; i < r; i++) { M.push([]); for (var j = 0; j < c; j++) M[i].push(null); } return M; }
    function cp(M) { return M.map(function (r) { return r.slice(); }); }
    function det2(m) { return m[0][0] * m[1][1] - m[0][1] * m[1][0]; }
    function build() {
      F = []; err.textContent = ""; var A = mparse(ai.value), B = mparse(bi.value);
      if (!A) { err.textContent = "Matrix a: write rows separated by ; with the same number of values in each, like 1 2 3; 4 5 6"; return; }
      var R = A.length, C = A[0].length, i, j, k, c, M;
      function fr(ms, t, v) { F.push({ m: ms, t: t, v: v }); }
      if (op === "rows") { var rs = A.map(function () { return 0; }), cs = A[0].map(function () { return 0; }); for (i = 0; i < R; i++) for (j = 0; j < C; j++) { rs[i] += A[i][j]; cs[j] += A[i][j]; c = {}; c[i + "," + j] = "cmp"; fr([[A, c, "a", { r: rs.slice(), c: cs.slice() }]], "a[" + i + "][" + j + "] = " + A[i][j] + " is added to row sum " + i + " and column sum " + j + ".", [["i", i], ["j", j]]); } fr([[A, {}, "a", { r: rs, c: cs }]], "Row sums are on the right, column sums at the bottom. The outer loop runs over rows (i), the inner loop over columns (j).", [["total", rs.reduce(function (x, y) { return x + y; }, 0)]]); }
      if (op === "tr") { M = blank(C, R); for (i = 0; i < R; i++) for (j = 0; j < C; j++) { M[j][i] = A[i][j]; c = {}; c[i + "," + j] = "cmp"; var c2 = {}; c2[j + "," + i] = "done"; fr([[A, c, "a"], [cp(M), c2, "t"]], "t[" + j + "][" + i + "] = a[" + i + "][" + j + "] = " + A[i][j] + ". Rows become columns.", [["i", i], ["j", j]]); } fr([[A, {}, "a"], [M, {}, "t"]], "A " + R + "×" + C + " matrix gives a " + C + "×" + R + " transpose.", []); }
      if (op === "add") { if (!B) { err.textContent = "Matrix b is not valid."; return; } if (B.length !== R || B[0].length !== C) { err.textContent = "Addition needs two matrices of the same size: a is " + R + "×" + C + ", b is " + B.length + "×" + B[0].length + "."; return; } M = blank(R, C); for (i = 0; i < R; i++) for (j = 0; j < C; j++) { M[i][j] = A[i][j] + B[i][j]; c = {}; c[i + "," + j] = "cmp"; var c3 = {}; c3[i + "," + j] = "done"; fr([[A, c, "a"], [B, c, "b"], [cp(M), c3, "sum"]], "sum[" + i + "][" + j + "] = " + A[i][j] + " + " + B[i][j] + " = " + M[i][j] + ".", [["i", i], ["j", j]]); } }
      if (op === "mul") { if (!B) { err.textContent = "Matrix b is not valid."; return; } if (B.length !== C) { err.textContent = "a is " + R + "×" + C + " and b is " + B.length + "×" + B[0].length + ". To multiply, the columns of a (" + C + ") must equal the rows of b (" + B.length + ")."; return; } var P = B[0].length, cnt = 0; M = blank(R, P); for (i = 0; i < R; i++) for (j = 0; j < P; j++) { var s = 0, parts = []; for (k = 0; k < C; k++) { s += A[i][k] * B[k][j]; cnt++; parts.push(A[i][k] + "×" + B[k][j]); var ca = {}, cb = {}; for (var q = 0; q < C; q++) { ca[i + "," + q] = q === k ? "swap" : "cmp"; cb[q + "," + j] = q === k ? "swap" : "cmp"; } var cc = {}; cc[i + "," + j] = "cmp"; var tmp = cp(M); tmp[i][j] = s; fr([[A, ca, "a"], [B, cb, "b"], [tmp, cc, "c"]], "c[" + i + "][" + j + "] += a[" + i + "][" + k + "] × b[" + k + "][" + j + "]: " + parts.join(" + ") + " = " + s + ".", [["i", i], ["j", j], ["k", k], ["multiplications", cnt]]); } M[i][j] = s; } fr([[A, {}, "a"], [B, {}, "b"], [M, {}, "c"]], "Done: c is " + R + "×" + P + ". It took " + R + "×" + P + "×" + C + " = " + cnt + " multiplications.", [["multiplications", cnt]]); }
      if (op === "mm") { var mx = A[0][0], mn = A[0][0], px = "0,0", pn = "0,0"; for (i = 0; i < R; i++) for (j = 0; j < C; j++) { if (A[i][j] > mx) { mx = A[i][j]; px = i + "," + j; } if (A[i][j] < mn) { mn = A[i][j]; pn = i + "," + j; } c = {}; c[pn] = "swap"; c[px] = "done"; c[i + "," + j] = "cmp"; fr([[A, c, "a"]], "Check a[" + i + "][" + j + "] = " + A[i][j] + ". Largest so far " + mx + ", smallest so far " + mn + ".", [["max", mx], ["min", mn]]); } }
      if (op === "det") {
        if (R !== C) { err.textContent = "A determinant exists only for a square matrix."; return; }
        if (R === 1) fr([[A, {}, "a"]], "For a 1×1 matrix the determinant is the value itself: " + A[0][0] + ".", [["det", A[0][0]]]);
        else if (R === 2) { var cx = { "0,0": "done", "1,1": "done" }; fr([[A, cx, "a"]], "Main diagonal: " + A[0][0] + " × " + A[1][1] + " = " + A[0][0] * A[1][1] + ".", []); fr([[A, { "0,1": "swap", "1,0": "swap" }, "a"]], "Other diagonal: " + A[0][1] + " × " + A[1][0] + " = " + A[0][1] * A[1][0] + ".", []); var d = det2(A); fr([[A, {}, "a"]], "det = " + A[0][0] * A[1][1] + " − " + A[0][1] * A[1][0] + " = " + d + (d === 0 ? ". It is 0, so the matrix is singular (it has no inverse)." : "."), [["det", d]]); }
        else if (R === 3) { var tot = 0, terms = []; for (j = 0; j < 3; j++) { var mi = [0, 1, 2].filter(function (x) { return x !== j; }), minor = [[A[1][mi[0]], A[1][mi[1]]], [A[2][mi[0]], A[2][mi[1]]]], md = det2(minor), sg = j % 2 ? -1 : 1; tot += sg * A[0][j] * md; terms.push((sg < 0 ? "− " : terms.length ? "+ " : "") + A[0][j] + "×(" + md + ")"); c = {}; c["0," + j] = "swap"; for (i = 1; i < 3; i++) mi.forEach(function (q) { c[i + "," + q] = "cmp"; }); fr([[A, c, "a"], [minor, {}, "minor"]], "Take a[0][" + j + "] = " + A[0][j] + " with sign " + (sg > 0 ? "+" : "−") + ". Cross out its row and column; the minor's determinant is " + minor[0][0] + "×" + minor[1][1] + " − " + minor[0][1] + "×" + minor[1][0] + " = " + md + ".", [["running total", tot]]); } fr([[A, {}, "a"]], "det = " + terms.join(" ") + " = " + tot + (tot === 0 ? ". It is 0, so the matrix is singular." : ". It is not 0, so the matrix is non-singular."), [["det", tot]]); }
        else { err.textContent = "This tool works out determinants for 2×2 and 3×3 matrices."; return; }
      }
      if (op === "sort") { var flat = []; A.forEach(function (r) { flat = flat.concat(r); }); var sorted = flat.slice().sort(function (x, y) { return x - y; }); M = blank(R, C); sorted.forEach(function (v, q) { M[Math.floor(q / C)][q % C] = v; c = {}; c[Math.floor(q / C) + "," + (q % C)] = "done"; fr([[A, {}, "a (before)"], [cp(M), c, "a (ascending)"]], "Position " + q + " in row-major order gets the " + (q + 1) + (q === 0 ? "st" : q === 1 ? "nd" : q === 2 ? "rd" : "th") + " smallest value, " + v + ". Treat the 2-D array as one long row: index q is a[q / " + C + "][q % " + C + "].", [["q", q]]); }); fr([[M, {}, "ascending"], [sorted.slice().reverse().reduce(function (acc, v, q) { acc[Math.floor(q / C)][q % C] = v; return acc; }, blank(R, C)), {}, "descending"]], "Sorted. Reading the descending order is the same list backwards.", []); }
      if (op === "mem") { var b0 = +base.value || 0, rows = []; for (i = 0; i < R; i++) for (j = 0; j < C; j++) { var ad = b0 + (i * C + j) * 4; rows.push([i, j, ad]); c = {}; c[i + "," + j] = "cmp"; fr([[A, c, "a"]], "a[" + i + "][" + j + "] is at " + b0 + " + (" + i + "×" + C + " + " + j + ")×4 = " + ad + ". Row " + i + " starts after " + i + " full row" + (i === 1 ? "" : "s") + " of " + C + " ints.", [["offset", (i * C + j) * 4], ["address", ad]]); } fr([[A, {}, "a"]], "C++ stores a 2-D array row after row (row major). sizeof(a) = " + R + " × " + C + " × 4 = " + R * C * 4 + " bytes.", [["sizeof(a)", R * C * 4]]); }
      pl.reset(F.length);
    }
    ai.style.minWidth = bi.style.minWidth = "11rem";
    el.append(LT.row(LT.field("Operation", os), LT.btn("Go", build, "primary")), LT.row(LT.field("Matrix a (rows split by ;)", ai), LT.field("Matrix b", bi), LT.field("Base address (mem)", base)), err, pl.el, view, ex, st);
    build();
  });

  /* ---------- pf-str: C-string functions on char arrays ---------- */
  LT.register("pf-str", function (el, cfg) {
    var op = cfg.op || "strlen", s1 = LT.input(cfg.s1 != null ? cfg.s1 : "I like C", { label: "s1" }), s2 = LT.input(cfg.s2 != null ? cfg.s2 : "Hello", { label: "s2" }), sz = LT.input(cfg.size || 20, { type: "number", min: 1, max: 40, label: "size" }), ci = LT.input(cfg.ch || "a", { size: 2, label: "char" });
    var err = LT.err(), F = [], b1 = h("div.lt-cells"), b2 = h("div.lt-cells"), ex = h("div.lt-explain"), st = h("div"), out = h("div");
    var OPS = [["strlen", "strlen(s1)"], ["strcpy", "strcpy(s1, s2)"], ["strcat", "strcat(s1, s2)"], ["strcmp", "strcmp(s1, s2)"], ["rev", "Print s1 in reverse"], ["vow", "Count vowels in s1"], ["case", "Count upper and lower case"], ["cap", "First letter capital, rest lower"], ["upper", "toupper on every char"], ["find", "Find a char (strchr)"], ["words", "Words in reverse order"]].filter(function (o) { return !cfg.ops || cfg.ops.indexOf(o[0]) >= 0; });
    var os = LT.select(OPS, op, function () { op = os.value; build(); }, "Function");
    function cells(box, s, n, cls, name) {
      box.innerHTML = ""; for (var k = 0; k < Math.max(n, s.length + 1); k++) { var ch = k < s.length ? s[k] : k === s.length ? "\\0" : "?"; var over = k >= n; box.appendChild(h("div.lt-cell" + (cls[k] ? "." + cls[k] : over ? ".swap" : k > s.length ? ".dim" : ""), ch === " " ? "\u2423" : ch, h("small", name + "[" + k + "]"))); }
    }
    var pl = LT.player({ frames: 1, render: function (i) { var f = F[i]; if (!f) return; cells(b1, f.a, f.n, f.c1 || {}, "s1"); b2.hidden = f.b == null; if (f.b != null) cells(b2, f.b, f.b.length + 1, f.c2 || {}, "s2"); ex.innerHTML = f.t; st.innerHTML = ""; if (f.v) st.appendChild(LT.stats(f.v)); out.innerHTML = ""; if (f.o != null) out.appendChild(h("div.lt-out", f.o)); } });
    function build() {
      F = []; err.textContent = ""; var a = s1.value, b = s2.value, n = Math.max(1, Math.min(40, +sz.value || 20)), i, c;
      if (a.length + 1 > n) { err.textContent = "char s1[" + n + "] cannot hold \"" + a + "\": it needs " + (a.length + 1) + " chars with the '\\0'. Make the size bigger."; return; }
      function fr(t, o) { o = o || {}; F.push({ a: o.a != null ? o.a : a, n: n, b: o.b, c1: o.c1, c2: o.c2, t: t, v: o.v, o: o.o }); }
      function one(k, cl) { var x = {}; x[k] = cl || "cmp"; return x; }
      if (op === "strlen") { for (i = 0; i <= a.length; i++) fr(i < a.length ? "s1[" + i + "] is '" + a[i] + "', not '\\0', so count it." : "s1[" + i + "] is '\\0': stop. strlen(s1) = " + a.length + ". The '\\0' is not counted, but it does use a cell.", { c1: one(i, i < a.length ? "cmp" : "done"), v: [["count", Math.min(i, a.length)], ["sizeof(s1)", n]] }); }
      if (op === "strcpy" || op === "strcat") {
        var start = op === "strcpy" ? 0 : a.length, res = (op === "strcpy" ? "" : a) + b;
        fr(op === "strcpy" ? "strcpy copies s2 into s1 from index 0, including the '\\0'. The old text is overwritten." : "strcat first finds the '\\0' of s1 (index " + a.length + "), then copies s2 from there.", { b: b, c1: one(start, "cmp") });
        for (i = 0; i <= b.length; i++) { var cur = res.slice(0, start + i) + (op === "strcpy" ? a.slice(start + i) : ""); var shown = op === "strcpy" ? res.slice(0, start + i) + (i < b.length ? a.slice(start + i) : "") : res.slice(0, start + i); fr("Copy s2[" + i + "] = '" + (i < b.length ? b[i] : "\\0") + "' into s1[" + (start + i) + "]." + (start + i >= n ? " <b class=\"lt-badc\">This cell is outside s1: buffer overflow!</b>" : ""), { a: i === b.length ? res : shown, b: b, c1: one(start + i, start + i >= n ? "swap" : "done"), c2: one(i) }); }
        fr(res.length + 1 > n ? '<b class="lt-badc">Overflow:</b> the result needs ' + (res.length + 1) + " chars but s1 has only " + n + ". C++ does not check this; it silently overwrites other memory. Make s1 bigger." : "Done. s1 is now \"" + res + "\" (length " + res.length + ", " + (n - res.length - 1) + " spare cells).", { a: res, b: b, v: [["strlen(s1)", res.length], ["size", n]] });
      }
      if (op === "strcmp") { fr("strcmp compares the two strings char by char, by ASCII code, until they differ or both end.", { b: b }); var r = 0; for (i = 0; ; i++) { var x = i < a.length ? a.charCodeAt(i) : 0, y = i < b.length ? b.charCodeAt(i) : 0; var same = x === y; fr("Index " + i + ": '" + (x ? String.fromCharCode(x) : "\\0") + "' (" + x + ") vs '" + (y ? String.fromCharCode(y) : "\\0") + "' (" + y + ")" + (same ? (x ? ": equal, go on." : ": both strings end together.") : ": different."), { b: b, c1: one(i, same ? "cmp" : "swap"), c2: one(i, same ? "cmp" : "swap") }); if (!same) { r = x < y ? -1 : 1; break; } if (!x) break; } fr("strcmp(s1, s2) " + (r === 0 ? "returns 0: the strings are equal." : r < 0 ? "returns a negative number: s1 comes first in dictionary (ASCII) order." : "returns a positive number: s1 comes after s2.") + " Capital letters have smaller codes than small letters.", { b: b, v: [["result", r === 0 ? "0" : r < 0 ? "negative" : "positive"]] }); }
      if (op === "rev") { var o = ""; for (i = a.length - 1; i >= 0; i--) { o += a[i]; fr("i = " + i + ": print s1[" + i + "] = '" + a[i] + "'. The loop starts at strlen(s1) − 1 and counts down to 0.", { c1: one(i), o: o, v: [["i", i]] }); } fr("Done. The array itself is not changed; only the printing order is reversed.", { o: o }); }
      if (op === "vow" || op === "case") { var v = 0, u = 0, l = 0; for (i = 0; i < a.length; i++) { var ch = a[i], isV = /[aeiou]/i.test(ch); if (op === "vow") { if (isV) v++; fr("'" + ch + "' " + (isV ? "is a vowel." : "is not a vowel."), { c1: one(i, isV ? "done" : "cmp"), v: [["vowels", v]] }); } else { if (/[A-Z]/.test(ch)) u++; else if (/[a-z]/.test(ch)) l++; fr("'" + ch + "' is " + (/[A-Z]/.test(ch) ? "upper case (isupper)." : /[a-z]/.test(ch) ? "lower case (islower)." : "not a letter."), { c1: one(i, /[A-Z]/.test(ch) ? "done" : /[a-z]/.test(ch) ? "cmp" : "dim"), v: [["upper", u], ["lower", l]] }); } } fr(op === "vow" ? "There are " + v + " vowels. Check both cases, or use tolower first." : "Upper case: " + u + ", lower case: " + l + ".", { v: op === "vow" ? [["vowels", v]] : [["upper", u], ["lower", l]] }); }
      if (op === "cap" || op === "upper") { var w = a.split(""); for (i = 0; i < w.length; i++) { var old = w[i]; w[i] = op === "upper" || i === 0 ? w[i].toUpperCase() : w[i].toLowerCase(); fr("s1[" + i + "] = " + (op === "upper" || i === 0 ? "toupper" : "tolower") + "('" + old + "') = '" + w[i] + "'." + (old === w[i] ? " No change." : ""), { a: w.join(""), c1: one(i, old === w[i] ? "cmp" : "done") }); } fr("Result: \"" + w.join("") + "\". toupper and tolower leave non-letters as they are.", { a: w.join("") }); }
      if (op === "find") { var t = (ci.value || "a")[0], f = -1; for (i = 0; i < a.length; i++) { fr("Is s1[" + i + "] = '" + a[i] + "' equal to '" + t + "'? " + (a[i] === t ? "Yes." : "No."), { c1: one(i, a[i] === t ? "done" : "cmp") }); if (a[i] === t) { f = i; break; } } fr(f < 0 ? "'" + t + "' is not in s1. strchr returns NULL." : "Found '" + t + "' at index " + f + ". strchr returns a pointer to that cell (s1 + " + f + ").", { c1: f < 0 ? {} : one(f, "done"), v: [["index", f]] }); }
      if (op === "words") { var ws = a.split(/\s+/).filter(Boolean), oo = []; for (i = ws.length - 1; i >= 0; i--) { oo.push(ws[i]); fr("Take word " + (i + 1) + " of " + ws.length + ": \"" + ws[i] + "\".", { o: oo.join(" ") }); } fr("Words in reverse order: \"" + oo.join(" ") + "\". Compare: reversing every character gives \"" + a.split("").reverse().join("") + "\".", { o: oo.join(" ") }); }
      pl.reset(F.length);
    }
    el.append(LT.row(LT.field("Function", os), LT.btn("Go", build, "primary")), LT.row(LT.field("s1", s1), LT.field("char s1[size]", sz), LT.field("s2", s2), LT.field("char to find", ci)), err, pl.el, b1, b2, ex, st, out);
    build();
  });

  /* ---------- pf-struct: memory layout and records ---------- */
  var SZT = { char: 1, bool: 1, short: 2, int: 4, float: 4, long: 8, double: 8 };
  LT.register("pf-struct", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 5, spellcheck: "false", "aria-label": "Members" }), rec = h("textarea.lt-mono", { rows: 4, spellcheck: "false", "aria-label": "Records" }), nm = LT.input(cfg.name || "student", { label: "Name" }), err = LT.err(), res = h("div"), res2 = h("div");
    ta.value = cfg.members || "int roll;\nchar name[20];\nfloat marks;\nchar grade;"; rec.value = (cfg.records || []).join("\n");
    function members(txt) {
      var ms = [], bad = null;
      txt.split(/;|\n/).forEach(function (l) { l = l.trim(); if (!l) return; var m = l.match(/^(unsigned\s+)?(char|bool|short|int|long|float|double)\s+(\w+)\s*(?:\[(\d+)\])?$/); if (!m) { bad = l; return; } ms.push({ t: m[2], n: m[3], cnt: m[4] ? +m[4] : 0, sz: SZT[m[2]] }); });
      return bad ? bad : ms;
    }
    function layout(ms) { var off = 0, al = 1, L = []; ms.forEach(function (m) { var o = Math.ceil(off / m.sz) * m.sz; L.push({ m: m, off: o, pad: o - off, size: m.sz * (m.cnt || 1) }); off = o + m.sz * (m.cnt || 1); al = Math.max(al, m.sz); }); var tot = Math.ceil(off / al) * al; return { L: L, tot: tot, tail: tot - off, al: al }; }
    function go() {
      res.innerHTML = ""; res2.innerHTML = ""; err.textContent = "";
      var ms = members(ta.value); if (typeof ms === "string") { err.textContent = "Could not read the member \"" + ms + "\". Use lines like: int roll;  char name[20];  double marks;"; return; }
      if (!ms.length) { err.textContent = "Add at least one member."; return; }
      var lay = layout(ms), strip = h("div.pf-bytes"), sum = 0;
      lay.L.forEach(function (x, k) {
        for (var p = 0; p < x.pad; p++) strip.appendChild(h("span.pad", { title: "padding" }, "·"));
        for (var b = 0; b < x.size; b++) strip.appendChild(h("span", { style: { background: "var(" + C4[k % 4] + ")" }, title: x.m.n }, b === 0 ? x.m.n.slice(0, 2) : ""));
        sum += x.size;
      });
      for (var t = 0; t < lay.tail; t++) strip.appendChild(h("span.pad", { title: "padding" }, "·"));
      res.append(LT.stats([["sizeof(" + LT.esc(nm.value) + ")", lay.tot + " bytes"], ["members add up to", sum + " bytes"], ["padding", lay.tot - sum + " bytes"]]),
        LT.table(["Member", "Type", "Size", "Offset", "Padding before"], lay.L.map(function (x) { return [x.m.n + (x.m.cnt ? "[" + x.m.cnt + "]" : ""), x.m.t, x.size, x.off, x.pad]; }).concat(lay.tail ? [["(end)", "", "", lay.tot - lay.tail, lay.tail]] : [])),
        h("div.pf-sec", "Bytes in memory (striped = padding)"), strip,
        LT.note("Each member starts at a multiple of its own size, so the compiler may add padding. The whole struct is rounded up to a multiple of its largest member (" + lay.al + "). Exact sizes can differ between compilers; these are the usual ones on a 64-bit PC."));
      var sorted = ms.slice().sort(function (x, y) { return y.sz - x.sz; }), l2 = layout(sorted);
      if (l2.tot < lay.tot) res.appendChild(LT.note("Listing the members from largest to smallest type would make it " + l2.tot + " bytes instead of " + lay.tot + "."));
      // records
      var lines = rec.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) return;
      var rows = [], numCols = ms.map(function (m) { return !m.cnt && m.t !== "char" && m.t !== "bool"; }), tot = ms.map(function () { return 0; }), b0 = 1000, ok = true;
      lines.forEach(function (l, k) { var f = l.split(",").map(function (x) { return x.trim(); }); if (f.length !== ms.length) { err.textContent = "Record " + (k + 1) + " needs " + ms.length + " values separated by commas."; ok = false; return; } f.forEach(function (v, q) { if (numCols[q]) { if (!isFinite(+v) || v === "") { err.textContent = "Record " + (k + 1) + ": " + ms[q].n + " must be a number."; ok = false; } tot[q] += +v; } else if (ms[q].cnt && v.length + 1 > ms[q].cnt) { err.textContent = "Record " + (k + 1) + ": \"" + v + "\" does not fit in " + ms[q].n + "[" + ms[q].cnt + "]."; ok = false; } else if (!ms[q].cnt && ms[q].t === "char" && v.length !== 1) { err.textContent = "Record " + (k + 1) + ": " + ms[q].n + " is one char."; ok = false; } }); rows.push(["b[" + k + "]", b0 + k * lay.tot].concat(f.map(LT.esc))); });
      if (!ok) return;
      var q0 = numCols.lastIndexOf(true), best = -1;
      if (q0 >= 0) lines.forEach(function (l, k) { var v = +l.split(",")[q0]; if (best < 0 || v > +lines[best].split(",")[q0]) best = k; });
      res2.append(h("div.pf-sec", "Array of structures: " + LT.esc(nm.value) + " b[" + lines.length + "] (starting at address 1000)"),
        LT.table(["Element", "Address"].concat(ms.map(function (m) { return m.n; })), rows.concat([["total", ""].concat(tot.map(function (t, q) { return numCols[q] ? LT.fmt(t, 4) : ""; }))]), { hi: function (k) { return k === best; } }),
        LT.note("Each element is sizeof = " + lay.tot + " bytes after the one before it." + (best >= 0 ? " The highlighted row has the largest " + ms[q0].n + "." : "")));
    }
    el.append(LT.row(LT.field("struct name", nm), LT.btn("Build", go, "primary")), h("div.lt-split", LT.field("Members, one per line", ta), LT.field("Records, one per line, values split by commas", rec)), err, res, res2);
    go();
  });

  /* ---------- pf-fcount: reading a file char by char, word by word or line by line ---------- */
  LT.register("pf-fcount", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 4, spellcheck: "false", "aria-label": "File contents" }), mode = cfg.mode || "get", F = [], buf = h("div.pf-buf"), ex = h("div.lt-explain"), st = h("div"), code = h("div"), got = LT.out();
    ta.value = cfg.text != null ? cfg.text : "This is a cat.\nIt sat on the mat.";
    var CODE = { get: "ifstream in(\"test.txt\");\nchar ch;\nwhile (in.get(ch)) {\n    count++;\n    if (ch is a vowel) vowels++;\n}", word: "ifstream in(\"test.txt\");\nstring w;\nwhile (in >> w)\n    words++;", line: "ifstream in(\"test.txt\");\nstring line;\nwhile (getline(in, line))\n    lines++;" };
    var ms = LT.select([["get", "in.get(ch): char by char"], ["word", "in >> w: word by word"], ["line", "getline(in, line): line by line"]], mode, function () { mode = ms.value; build(); }, "How to read");
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = F[i]; if (!f) return; var s = ta.value; buf.innerHTML = "";
      for (var k = 0; k <= s.length; k++) { var ch = k < s.length ? s[k] : "EOF"; buf.appendChild(h("span" + (k < f.p0 ? ".used" : k >= f.p0 && k < f.p1 ? ".on" : "") + (/\s/.test(ch) || ch === "EOF" ? ".ws" : ""), ch === " " ? "\u2423" : ch === "\n" ? "\u21b5" : ch)); }
      ex.innerHTML = f.t; st.innerHTML = ""; st.appendChild(LT.stats(f.v)); got.textContent = f.got;
    } });
    function build() {
      var s = ta.value, p = 0, n = 0, vw = 0, wd = 0, ln = 0, inw = false, all = [];
      F = [{ p0: 0, p1: 0, t: "The file is opened and the read position is at the start.", v: [["eof()", "false"]], got: "" }];
      if (mode === "get") {
        for (p = 0; p < s.length; p++) { var ch = s[p]; n++; if (/[aeiouAEIOU]/.test(ch)) vw++; if (/\s/.test(ch)) inw = false; else if (!inw) { inw = true; wd++; } if (ch === "\n") ln++; F.push({ p0: p, p1: p + 1, t: "get reads '" + (ch === "\n" ? "\\n" : ch) + "'. get does not skip spaces or newlines, so they are counted too.", v: [["characters", n], ["vowels", vw], ["words so far", wd], ["eof()", "false"]], got: JSON.stringify(ch) }); }
        F.push({ p0: s.length, p1: s.length + 1, t: "get finds no more characters: eof() becomes true and the loop ends. Total " + n + " characters, " + vw + " vowels.", v: [["characters", n], ["vowels", vw], ["words", wd], ["eof()", "true"]], got: "(nothing)" });
      } else {
        while (true) {
          var q = p; if (mode === "word") while (q < s.length && /\s/.test(s[q])) q++;
          if (q >= s.length) { F.push({ p0: q, p1: s.length + 1, t: (mode === "word" ? "&gt;&gt; skips the spaces and finds the end of the file" : "getline finds the end of the file") + ": the read fails, eof() is true and the loop stops.", v: [[mode === "word" ? "words" : "lines", mode === "word" ? wd : ln], ["eof()", "true"]], got: "(read failed)" }); break; }
          var e2; if (mode === "word") { e2 = q; while (e2 < s.length && !/\s/.test(s[e2])) e2++; wd++; all.push(s.slice(q, e2)); F.push({ p0: q, p1: e2, t: "&gt;&gt; skips spaces and newlines, then reads up to the next space: \"" + LT.esc(s.slice(q, e2)) + "\".", v: [["words", wd], ["eof()", e2 >= s.length ? "true" : "false"]], got: s.slice(q, e2) }); p = e2; }
          else { e2 = s.indexOf("\n", q); var end = e2 < 0 ? s.length : e2; ln++; F.push({ p0: q, p1: e2 < 0 ? end : end + 1, t: "getline reads the whole line, spaces included, and throws away the newline: \"" + LT.esc(s.slice(q, end)) + "\".", v: [["lines", ln], ["eof()", e2 < 0 ? "true" : "false"]], got: s.slice(q, end) }); p = e2 < 0 ? s.length : e2 + 1; }
        }
      }
      code.innerHTML = ""; code.appendChild(codeView(CODE[mode]).el);
      pl.reset(F.length);
    }
    el.append(LT.row(LT.field("How to read", ms), LT.btn("Read the file", build, "primary")), LT.field("Contents of test.txt", ta), pl.el, buf, ex, h("div.pf-sec", "Value just read"), got, st, code);
    build();
  });
})();
