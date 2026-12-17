/* IoT lab simulator: compiles Arduino C and Raspberry Pi Python in the browser and runs them against a virtual circuit. */
(function () {
/* IoT simulator: Arduino C/C++ subset compiler.
   Source text -> tokens -> AST -> JavaScript generator functions that run on the simulator runtime ($).
   Supported: the Arduino language as used in beginner sketches (see SUPPORTED_C below). */
"use strict";

var SUPPORTED_C = "Types int, long, unsigned, byte, bool, float, double, char, String, arrays and enums; " +
  "#define and #include; functions; if, for, while, do, switch; all C operators; " +
  "pinMode, digitalWrite, digitalRead, analogRead, analogWrite, delay, delayMicroseconds, millis, micros, " +
  "pulseIn, tone, noTone, map, constrain, min, max, abs, random, isnan, math functions, attachInterrupt, " +
  "Serial, Servo, LiquidCrystal and DHT. Not supported: pointers, structs, classes, sprintf.";

function SimError(msg, line, kind) { this.message = msg; this.line = line || 0; this.kind = kind || "error"; }
SimError.prototype.toString = function () { return (this.line ? "line " + this.line + ": " : "") + this.message; };

/* ---------------------------------------------------------------- lexer */
var C_KEYWORDS = ("if else for while do switch case default break continue return const volatile static " +
  "unsigned signed long short int float double char bool boolean byte word void enum struct class typedef " +
  "sizeof true false HIGH LOW INPUT OUTPUT INPUT_PULLUP").split(" ");
var C_PUNCT = ["<<=", ">>=", "...", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=",
  "%=", "&=", "|=", "^=", "::", "+", "-", "*", "/", "%", "<", ">", "=", "!", "~", "&", "|", "^", "?", ":", ";", ",",
  ".", "(", ")", "[", "]", "{", "}"];

function cLex(src) {
  var toks = [], i = 0, line = 1, n = src.length, defines = {}, includes = [];
  function err(m) { throw new SimError(m, line, "compile"); }
  var atLineStart = true;
  while (i < n) {
    var c = src[i];
    if (c === "\n") { line++; i++; atLineStart = true; continue; }
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") {
      var e = src.indexOf("*/", i + 2); if (e < 0) err("a /* comment is never closed with */");
      for (var k = i; k < e; k++) if (src[k] === "\n") line++;
      i = e + 2; continue;
    }
    if (c === "#" && atLineStart) {
      var j = i; while (j < n && src[j] !== "\n") { if (src[j] === "\\" && src[j + 1] === "\n") { j += 2; line++; continue; } j++; }
      var dir = src.slice(i + 1, j).replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "").trim();
      var m;
      if ((m = /^include\s*[<"]([^>"]+)[>"]/.exec(dir))) includes.push({ name: m[1], line: line });
      else if ((m = /^define\s+([A-Za-z_]\w*)(\(.*?\))?\s*(.*)$/.exec(dir))) {
        if (m[2]) err("#define with parameters (a macro function) is not supported here; write a normal function instead");
        var body = cLex(m[3]); body.toks.pop();
        body.toks.forEach(function (t) { t.line = line; });
        defines[m[1]] = body.toks;
      } else if (/^(ifndef|ifdef|endif|if|else|pragma|undef)\b/.test(dir)) { /* ignored */ }
      else if (dir) err("unknown preprocessor line #" + dir.split(/\s/)[0]);
      i = j; continue;
    }
    atLineStart = false;
    var start = i;
    if (/[A-Za-z_]/.test(c)) {
      while (i < n && /\w/.test(src[i])) i++;
      var w = src.slice(start, i);
      if (defines[w]) { defines[w].forEach(function (t) { toks.push({ t: t.t, v: t.v, line: line, num: t.num, ty: t.ty }); }); continue; }
      toks.push({ t: "id", v: w, line: line }); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1]))) {
      var s, isFloat = false, val;
      if (c === "0" && /[xX]/.test(src[i + 1])) { i += 2; while (/[0-9a-fA-F]/.test(src[i])) i++; val = parseInt(src.slice(start + 2, i), 16); }
      else if (c === "0" && /[bB]/.test(src[i + 1])) { i += 2; while (/[01]/.test(src[i])) i++; val = parseInt(src.slice(start + 2, i), 2); }
      else {
        while (/[0-9]/.test(src[i])) i++;
        if (src[i] === "." && /[0-9eE]/.test(src[i + 1] || "")) { isFloat = true; i++; while (/[0-9]/.test(src[i])) i++; }
        else if (src[i] === ".") { isFloat = true; i++; }
        if (/[eE]/.test(src[i]) && /[0-9+-]/.test(src[i + 1])) { isFloat = true; i++; if (/[+-]/.test(src[i])) i++; while (/[0-9]/.test(src[i])) i++; }
        s = src.slice(start, i);
        val = isFloat ? parseFloat(s) : (s.length > 1 && s[0] === "0" ? parseInt(s, 8) : parseInt(s, 10));
      }
      var suf = ""; while (/[uUlLfF]/.test(src[i] || "")) suf += src[i++].toLowerCase();
      var ty;
      if (isFloat || suf.indexOf("f") >= 0) ty = T.float;
      else {
        var u = suf.indexOf("u") >= 0, l = suf.indexOf("l") >= 0;
        if (l) ty = u ? T.ulong : (val > 2147483647 ? T.ulong : T.long);
        else if (u) ty = val > 65535 ? T.ulong : T.uint;
        else ty = val > 32767 ? (val > 2147483647 ? T.ulong : T.long) : T.int;
      }
      toks.push({ t: "num", v: val, ty: ty, line: line }); continue;
    }
    if (c === "'") {
      i++; var ch;
      if (src[i] === "\\") { ch = cEsc(src, i); i = ch.next; ch = ch.code; } else { ch = src.charCodeAt(i); i++; }
      if (src[i] !== "'") err("a character literal needs a closing ' (use double quotes for text)");
      i++; toks.push({ t: "num", v: ch, ty: T.char, line: line }); continue;
    }
    if (c === '"') {
      i++; var str = "";
      while (i < n && src[i] !== '"') {
        if (src[i] === "\n") err('a text string is missing its closing "');
        if (src[i] === "\\") { var e2 = cEsc(src, i); str += String.fromCharCode(e2.code); i = e2.next; }
        else str += src[i++];
      }
      if (i >= n) err('a text string is missing its closing "');
      i++;
      var prev = toks[toks.length - 1];
      if (prev && prev.t === "str") prev.v += str; else toks.push({ t: "str", v: str, line: line });
      continue;
    }
    var p = null;
    for (var q = 0; q < C_PUNCT.length; q++) if (src.substr(i, C_PUNCT[q].length) === C_PUNCT[q]) { p = C_PUNCT[q]; break; }
    if (!p) err("unexpected character '" + c + "'");
    toks.push({ t: "op", v: p, line: line }); i += p.length;
  }
  toks.push({ t: "eof", v: "", line: line });
  return { toks: toks, includes: includes };
}
function cEsc(src, i) {
  var c = src[i + 1], map = { n: 10, t: 9, r: 13, "0": 0, "\\": 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11 };
  if (c === "x") { var m = /^[0-9a-fA-F]{1,2}/.exec(src.slice(i + 2)); return { code: parseInt(m[0], 16), next: i + 2 + m[0].length }; }
  if (/[0-7]/.test(c) && c !== "0" || (c === "0" && /[0-7]/.test(src[i + 2]))) { var m2 = /^[0-7]{1,3}/.exec(src.slice(i + 1)); return { code: parseInt(m2[0], 8), next: i + 1 + m2[0].length }; }
  return { code: map[c] !== undefined ? map[c] : c.charCodeAt(0), next: i + 2 };
}

/* ---------------------------------------------------------------- types */
var T = {
  void: { k: "void", n: "void" }, bool: { k: "bool", n: "bool" },
  char: { k: "int", bits: 8, u: false, ch: true, n: "char" }, byte: { k: "int", bits: 8, u: true, n: "byte" },
  int: { k: "int", bits: 16, u: false, n: "int" }, uint: { k: "int", bits: 16, u: true, n: "unsigned int" },
  long: { k: "int", bits: 32, u: false, n: "long" }, ulong: { k: "int", bits: 32, u: true, n: "unsigned long" },
  float: { k: "float", n: "float" }, str: { k: "str", n: "char*" }, String: { k: "String", n: "String" }
};
function cIsNum(t) { return t.k === "int" || t.k === "float" || t.k === "bool"; }
function arith(a, b) {
  if (a.k === "float" || b.k === "float") return T.float;
  var pa = promote(a), pb = promote(b);
  if (pa.bits !== pb.bits) return pa.bits > pb.bits ? pa : pb;
  return pa.u || pb.u ? (pa.bits === 32 ? T.ulong : T.uint) : pa;
}
function promote(t) { if (t.k === "bool" || (t.k === "int" && t.bits < 16)) return T.int; return t; }
function wrapFn(t) {
  if (t.k !== "int") return null;
  if (t.bits === 8) return t.u ? "$.u8" : "$.s8";
  if (t.bits === 16) return t.u ? "$.u16" : "$.s16";
  return t.u ? "$.u32" : "$.s32";
}

/* ---------------------------------------------------------------- parser */
var BASE_TYPES = { int: 1, long: 1, short: 1, unsigned: 1, signed: 1, float: 1, double: 1, char: 1, bool: 1, boolean: 1,
  byte: 1, word: 1, void: 1, uint8_t: 1, int8_t: 1, uint16_t: 1, int16_t: 1, uint32_t: 1, int32_t: 1, size_t: 1, String: 1 };
var CLASSES = { Servo: 1, LiquidCrystal: 1, DHT: 1, LiquidCrystal_I2C: 1 };

function CParser(lex) { this.toks = lex.toks; this.p = 0; this.enums = {}; this.enumConsts = {}; }
CParser.prototype = {
  peek: function (o) { return this.toks[this.p + (o || 0)]; },
  next: function () { return this.toks[this.p++]; },
  is: function (v, o) { var t = this.peek(o); return (t.t === "op" || t.t === "id") && t.v === v; },
  eat: function (v) { if (this.is(v)) { this.p++; return true; } return false; },
  err: function (m, t) { throw new SimError(m, (t || this.peek()).line, "compile"); },
  expect: function (v, what) {
    if (!this.eat(v)) {
      var t = this.peek(), prev = this.toks[this.p - 1];
      if (v === ";" && prev) this.err("missing ; after '" + prev.v + "'", prev);
      this.err("expected '" + v + "'" + (what ? " " + what : "") + " but found " + (t.t === "eof" ? "the end of the code" : "'" + t.v + "'"));
    }
  },
  ident: function (what) { var t = this.peek(); if (t.t !== "id" || C_KEYWORDS.indexOf(t.v) >= 0 && !BASE_TYPES[t.v]) this.err("expected a name" + (what ? " for " + what : "") + " but found '" + t.v + "'"); this.p++; return t.v; },
  isTypeStart: function (o) {
    var t = this.peek(o || 0); if (t.t !== "id") return false;
    return !!(BASE_TYPES[t.v] || CLASSES[t.v] || this.enums[t.v] || t.v === "const" || t.v === "volatile" || t.v === "static" || t.v === "enum" || t.v === "unsigned" || t.v === "struct" || t.v === "class" || t.v === "typedef");
  },
  parseType: function () {
    var t0 = this.peek(), q = { cnst: false, stat: false }, words = [];
    for (;;) {
      var t = this.peek();
      if (t.t !== "id") break;
      if (t.v === "const") { q.cnst = true; this.p++; continue; }
      if (t.v === "volatile") { this.p++; continue; }
      if (t.v === "static") { q.stat = true; this.p++; continue; }
      if (t.v === "struct" || t.v === "class" || t.v === "typedef") this.err("'" + t.v + "' is not supported in this simulator");
      if (t.v === "enum") {
        this.p++; var en = this.peek().t === "id" ? this.ident() : null;
        if (this.is("{")) { this.parseEnumBody(en, t); }
        else if (!en || !this.enums[en]) this.err("unknown enum '" + en + "'");
        words.push("int"); q.enumName = en; break;
      }
      if (BASE_TYPES[t.v] || CLASSES[t.v] || this.enums[t.v]) {
        if (words.length && (CLASSES[t.v] || this.enums[t.v] || t.v === "String")) break;
        words.push(t.v); this.p++;
        if (CLASSES[t.v] || this.enums[t.v] || t.v === "String") break;
        continue;
      }
      break;
    }
    if (!words.length) this.err("expected a type such as int or float", t0);
    var w = words.join(" "), ty;
    if (CLASSES[w]) ty = { k: "obj", cls: w, n: w };
    else if (this.enums[w]) ty = T.int;
    else if (w === "String") ty = T.String;
    else {
      var u = /unsigned/.test(w) || /^u?int\d+_t$/.test(w) && w[0] === "u" || w === "size_t";
      if (/^(byte|uint8_t|unsigned char)$/.test(w)) ty = T.byte;
      else if (/char|int8_t/.test(w)) ty = T.char;
      else if (/bool/.test(w)) ty = T.bool;
      else if (/float|double/.test(w)) ty = T.float;
      else if (w === "void") ty = T.void;
      else if (/long|int32_t|size_t/.test(w)) ty = u ? T.ulong : T.long;
      else ty = u ? T.uint : T.int;  // int, short, word, unsigned, int16_t
      if (w === "word") ty = T.uint;
    }
    return { ty: ty, cnst: q.cnst, stat: q.stat };
  },
  parseEnumBody: function (name, tok) {
    this.expect("{"); var v = 0, names = [];
    while (!this.is("}")) {
      var id = this.ident("an enum value");
      if (this.eat("=")) { var e = this.expr(); v = constEval(e, this); }
      this.enumConsts[id] = v; names.push(id); v++;
      if (!this.eat(",")) break;
    }
    this.expect("}");
    if (name) this.enums[name] = names;
  },
  program: function () {
    var items = [];
    while (this.peek().t !== "eof") {
      if (this.eat(";")) continue;
      var line = this.peek().line;
      if (this.is("enum") && (this.is("{", 1) || (this.peek(1).t === "id" && this.is("{", 2)))) {
        this.p++; var en = this.peek().t === "id" ? this.ident() : null; this.parseEnumBody(en);
        if (this.eat(";")) continue;
        this.p--; // a variable follows: rewind into a declaration of type enum
        while (!this.is("enum")) this.p--;
      }
      if (!this.isTypeStart()) {
        var t = this.peek();
        this.err(t.t === "id" ? "'" + t.v + "' outside a function: put statements inside setup() or loop()" : "unexpected '" + t.v + "'");
      }
      var ty = this.parseType();
      var name = this.ident("a variable or function");
      if (this.is("(") && ty.ty.k !== "obj") {
        this.p++; var params = [];
        if (!this.is(")")) {
          if (this.is("void") && this.is(")", 1)) this.p++;
          else for (;;) {
            var pt = this.parseType(); var ref = this.eat("&"); var pn = this.peek().t === "id" ? this.ident() : "_p" + params.length;
            var dims = [];
            while (this.eat("[")) { if (!this.is("]")) this.expr(); this.expect("]"); dims.push(0); }
            params.push({ name: pn, ty: dims.length ? { k: "arr", of: pt.ty, dims: dims } : pt.ty, ref: ref });
            if (!this.eat(",")) break;
          }
        }
        this.expect(")", "after the parameters");
        if (this.eat(";")) { items.push({ k: "proto", name: name, ret: ty.ty, params: params, line: line }); continue; }
        if (!this.is("{")) this.err("expected { to start the body of " + name + "()");
        var body = this.block();
        items.push({ k: "func", name: name, ret: ty.ty, params: params, body: body, line: line });
        continue;
      }
      this.p--;
      items.push(this.declRest(ty, line));
    }
    return items;
  },
  declRest: function (ty, line) {
    var decls = [];
    for (;;) {
      var nt = this.peek(); var name = this.ident("a variable");
      var d = { name: name, ty: ty.ty, cnst: ty.cnst, stat: ty.stat, line: nt.line, dims: [] };
      while (this.eat("[")) { d.dims.push(this.is("]") ? null : this.expr()); this.expect("]"); }
      if (ty.ty.k === "obj" && this.is("(")) { this.p++; d.ctor = this.args(); }
      if (this.eat("=")) d.init = this.is("{") ? this.initList() : this.assign();
      decls.push(d);
      if (!this.eat(",")) break;
    }
    this.expect(";");
    return { k: "decl", decls: decls, line: line };
  },
  initList: function () {
    var line = this.peek().line; this.expect("{"); var items = [];
    while (!this.is("}")) { items.push(this.is("{") ? this.initList() : this.assign()); if (!this.eat(",")) break; }
    this.expect("}"); return { k: "list", items: items, line: line };
  },
  block: function () {
    var line = this.peek().line; this.expect("{"); var body = [];
    while (!this.is("}")) { if (this.peek().t === "eof") this.err("a { is never closed with }"); body.push(this.stmt()); }
    this.expect("}"); return { k: "block", body: body, line: line };
  },
  stmt: function () {
    var t = this.peek(), line = t.line;
    if (t.t === "op" && t.v === "{") return this.block();
    if (t.t === "op" && t.v === ";") { this.p++; return { k: "empty", line: line }; }
    if (t.t === "id") {
      switch (t.v) {
        case "if": {
          this.p++; this.expect("(", "after if"); var c = this.expr(); this.expect(")", "to close the if condition");
          var th = this.stmt(), el = null; if (this.eat("else")) el = this.stmt();
          return { k: "if", c: c, th: th, el: el, line: line };
        }
        case "while": { this.p++; this.expect("("); var c2 = this.expr(); this.expect(")"); return { k: "while", c: c2, body: this.stmt(), line: line }; }
        case "do": {
          this.p++; var b = this.stmt(); if (!this.eat("while")) this.err("expected while after the do body");
          this.expect("("); var c3 = this.expr(); this.expect(")"); this.expect(";"); return { k: "do", c: c3, body: b, line: line };
        }
        case "for": {
          this.p++; this.expect("(", "after for"); var init = null, cond = null, upd = null;
          if (!this.is(";")) { if (this.isTypeStart()) { init = this.declRest(this.parseType(), line); this.p--; } else init = { k: "expr", e: this.expr(), line: line }; }
          this.expect(";", "in the for header"); if (!this.is(";")) cond = this.expr(); this.expect(";", "in the for header");
          if (!this.is(")")) upd = this.expr(); this.expect(")", "to close the for header");
          return { k: "for", init: init, c: cond, upd: upd, body: this.stmt(), line: line };
        }
        case "switch": {
          this.p++; this.expect("("); var sv = this.expr(); this.expect(")"); this.expect("{"); var cases = [], cur = null;
          while (!this.is("}")) {
            if (this.eat("case")) { var ce = this.condExpr(); this.expect(":"); cur = { v: ce, body: [] }; cases.push(cur); continue; }
            if (this.eat("default")) { this.expect(":"); cur = { v: null, body: [] }; cases.push(cur); continue; }
            if (!cur) this.err("a statement in a switch must come after a case label");
            cur.body.push(this.stmt());
          }
          this.expect("}"); return { k: "switch", v: sv, cases: cases, line: line };
        }
        case "break": this.p++; this.expect(";"); return { k: "break", line: line };
        case "continue": this.p++; this.expect(";"); return { k: "continue", line: line };
        case "return": { this.p++; var e = this.is(";") ? null : this.expr(); this.expect(";"); return { k: "return", e: e, line: line }; }
        case "goto": this.err("goto is not supported");
      }
      if (this.isTypeStart() && !(this.peek(1).t === "op" && this.peek(1).v === "(" && (BASE_TYPES[t.v] && t.v !== "String"))) {
        return this.declRest(this.parseType(), line);
      }
    }
    var ex = this.expr(); this.expect(";");
    return { k: "expr", e: ex, line: line };
  },
  args: function () { var a = []; if (!this.is(")")) for (;;) { a.push(this.assign()); if (!this.eat(",")) break; } this.expect(")", "to close the call"); return a; },
  expr: function () { var e = this.assign(); while (this.is(",")) { var line = this.next().line; e = { k: "comma", a: e, b: this.assign(), line: line }; } return e; },
  assign: function () {
    var l = this.condExpr(), t = this.peek();
    if (t.t === "op" && /^([+\-*/%&|^]|<<|>>)?=$/.test(t.v)) {
      this.p++; var r = this.assign();
      return { k: "assign", op: t.v, l: l, r: r, line: t.line };
    }
    return l;
  },
  condExpr: function () {
    var c = this.bin(0);
    if (this.is("?")) { var line = this.next().line; var a = this.assign(); this.expect(":", "in the ? : expression"); var b = this.condExpr(); return { k: "cond", c: c, a: a, b: b, line: line }; }
    return c;
  },
  bin: function (lvl) {
    var LV = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
    if (lvl >= LV.length) return this.unary();
    var l = this.bin(lvl + 1);
    for (;;) {
      var t = this.peek();
      if (t.t === "op" && LV[lvl].indexOf(t.v) >= 0) { this.p++; l = { k: "bin", op: t.v, a: l, b: this.bin(lvl + 1), line: t.line }; }
      else return l;
    }
  },
  unary: function () {
    var t = this.peek();
    if (t.t === "op") {
      if (t.v === "++" || t.v === "--") { this.p++; return { k: "pre", op: t.v, e: this.unary(), line: t.line }; }
      if (t.v === "-" || t.v === "+" || t.v === "!" || t.v === "~") { this.p++; return { k: "un", op: t.v, e: this.unary(), line: t.line }; }
      if (t.v === "&" || t.v === "*") this.err("pointers (" + t.v + ") are not supported in this simulator");
      if (t.v === "(" && this.isTypeStart(1)) {
        var save = this.p; this.p++;
        var ty = this.parseType();
        if (this.eat(")")) return { k: "cast", ty: ty.ty, e: this.unary(), line: t.line };
        this.p = save;
      }
    }
    if (t.t === "id" && t.v === "sizeof") {
      this.p++; this.expect("(");
      var r;
      if (this.isTypeStart()) r = { k: "sizeofT", ty: this.parseType().ty, line: t.line }; else r = { k: "sizeof", e: this.expr(), line: t.line };
      this.expect(")"); return r;
    }
    return this.postfix();
  },
  postfix: function () {
    var e = this.primary();
    for (;;) {
      var t = this.peek();
      if (t.t !== "op") return e;
      if (t.v === "(") { this.p++; e = { k: "call", f: e, args: this.args(), line: t.line }; }
      else if (t.v === "[") { this.p++; var ix = this.expr(); this.expect("]"); e = { k: "index", a: e, i: ix, line: t.line }; }
      else if (t.v === ".") { this.p++; e = { k: "member", o: e, name: this.ident("a member"), line: t.line }; }
      else if (t.v === "->") this.err("pointers (->) are not supported in this simulator");
      else if (t.v === "++" || t.v === "--") { this.p++; e = { k: "post", op: t.v, e: e, line: t.line }; }
      else return e;
    }
  },
  primary: function () {
    var t = this.next();
    if (t.t === "num") return { k: "num", v: t.v, ty: t.ty, line: t.line };
    if (t.t === "str") return { k: "str", v: t.v, line: t.line };
    if (t.t === "op" && t.v === "(") { var e = this.expr(); this.expect(")", "to close the bracket"); return e; }
    if (t.t === "id") {
      if (t.v === "true" || t.v === "false") return { k: "num", v: t.v === "true" ? 1 : 0, ty: T.bool, line: t.line };
      if (BASE_TYPES[t.v] && t.v !== "String" && this.is("(")) {   // int(x), float(x), byte(x)
        this.p--; var ty = this.parseType(); this.expect("("); var x = this.expr(); this.expect(")"); return { k: "cast", ty: ty.ty, e: x, line: t.line };
      }
      if (t.v === "String" && this.is("(")) { this.p++; return { k: "call", f: { k: "id", name: "String", line: t.line }, args: this.args(), line: t.line }; }
      if (this.enumConsts[t.v] !== undefined) return { k: "num", v: this.enumConsts[t.v], ty: T.int, line: t.line };
      return { k: "id", name: t.v, line: t.line };
    }
    this.p--;
    this.err(t.t === "eof" ? "the code ends in the middle of an expression" : "unexpected '" + t.v + "'");
  }
};
function constEval(e, p) {
  if (e.k === "num") return e.v;
  if (e.k === "un" && e.op === "-") return -constEval(e.e, p);
  if (e.k === "bin") { var a = constEval(e.a, p), b = constEval(e.b, p); return ({ "+": a + b, "-": a - b, "*": a * b, "/": Math.trunc(a / b), "<<": a << b, "|": a | b })[e.op]; }
  p.err("this value must be a constant number", { line: e.line });
}

/* ---------------------------------------------------------------- code generator */
var CONST_NAMES = { HIGH: [1, T.int], LOW: [0, T.int], INPUT: [0, T.int], OUTPUT: [1, T.int], INPUT_PULLUP: [2, T.int],
  LED_BUILTIN: [13, T.int], A0: [14, T.int], A1: [15, T.int], A2: [16, T.int], A3: [17, T.int], A4: [18, T.int], A5: [19, T.int],
  CHANGE: [1, T.int], FALLING: [2, T.int], RISING: [3, T.int], DEC: [10, T.int], HEX: [16, T.int], OCT: [8, T.int], BIN: [2, T.int],
  DHT11: [11, T.int], DHT22: [22, T.int], PI: [Math.PI, T.float], HALF_PI: [Math.PI / 2, T.float], TWO_PI: [Math.PI * 2, T.float],
  DEG_TO_RAD: [Math.PI / 180, T.float], RAD_TO_DEG: [180 / Math.PI, T.float], NAN: [NaN, T.float], INFINITY: [Infinity, T.float] };

function CGen(items, includes, src) {
  this.items = items; this.includes = includes; this.funcs = {}; this.globals = {}; this.out = []; this.tmp = 0; this.scopes = [];
  this.statics = []; this.warnings = [];
}
CGen.prototype = {
  err: function (m, line) { throw new SimError(m, line, "compile"); },
  lookup: function (name) {
    for (var i = this.scopes.length - 1; i >= 0; i--) if (this.scopes[i][name]) return this.scopes[i][name];
    return this.globals[name] || null;
  },
  declare: function (d, global, line) {
    var sc = global ? this.globals : this.scopes[this.scopes.length - 1];
    if (sc[d.name] && sc[d.name].kind !== "fn") this.err("'" + d.name + "' is declared twice", line);
    var js = (global ? "g_" : "v_") + d.name;
    if (d.stat && !global) js = "s" + (this.statics.length) + "_" + d.name;
    var info = { kind: "var", js: js, ty: d.ty, cnst: d.cnst, line: line };
    sc[d.name] = info; return info;
  },
  compile: function () {
    var self = this;
    this.items.forEach(function (it) {
      if (it.k === "func" || it.k === "proto") {
        var prev = self.funcs[it.name];
        if (prev && prev.body && it.k === "func") self.err(it.name + "() is defined twice", it.line);
        if (!prev || it.k === "func") self.funcs[it.name] = { name: it.name, ret: it.ret, params: it.params, body: it.k === "func" ? it.body : null, line: it.line };
        self.globals[it.name] = { kind: "fn", js: "f_" + it.name, ty: it.ret, fn: self.funcs[it.name] };
      }
    });
    var glob = [], init = [];
    this.items.forEach(function (it) {
      if (it.k !== "decl") return;
      it.decls.forEach(function (d) { var r = self.compileDecl(d, true); glob.push("let " + r.js + ";"); init.push(r.init); });
    });
    var fnsrc = [];
    Object.keys(this.funcs).forEach(function (n) {
      var f = self.funcs[n];
      if (!f.body) { if (n !== "setup" && n !== "loop") self.err(n + "() is declared but never written", f.line); return; }
      fnsrc.push(self.compileFunc(f));
    });
    if (!this.funcs.setup || !this.funcs.setup.body) this.err("the sketch needs a setup() function", 1);
    if (!this.funcs.loop || !this.funcs.loop.body) this.err("the sketch needs a loop() function", 1);
    var statics = this.statics.map(function (s) { return "let " + s + ";"; }).join("\n");
    return "\"use strict\";\n" + glob.join("\n") + "\n" + statics + "\n" + fnsrc.join("\n") +
      "\nreturn {init:function*(){" + init.join("\n") + "}, setup:f_setup, loop:f_loop};";
  },
  compileDecl: function (d, global) {
    var line = d.line, ty = d.ty, self = this;
    if (ty.k === "void") this.err("a variable cannot have type void", line);
    if (d.dims.length) {
      var dims = d.dims.map(function (x) { return x ? constEval(x, { err: function (m) { self.err(m, line); } }) : null; });
      if (dims[0] === null) {
        if (!d.init || d.init.k !== "list") { if (d.init && d.init.k === "str" && ty === T.char) dims[0] = d.init.v.length + 1; else this.err("the array '" + d.name + "' needs a size", line); }
        else dims[0] = d.init.items.length;
      }
      var aty = { k: "arr", of: ty, dims: dims };
      var info = this.declare({ name: d.name, ty: aty, cnst: d.cnst, stat: d.stat }, global, line);
      var initjs = this.arrayInit(aty, d.init, line);
      if (d.stat && !global) { this.statics.push(info.js + "=" + initjs); return { js: info.js, init: "", stat: true }; }
      return { js: info.js, init: info.js + "=" + initjs + ";" };
    }
    if (ty.k === "obj") {
      var inf = this.declare(d, global, line);
      var ctor = (d.ctor || []).map(function (a) { return self.expr(a).js; });
      return { js: inf.js, init: inf.js + "=$.newObj(" + JSON.stringify(ty.cls) + ",[" + ctor.join(",") + "]," + line + ");" };
    }
    var initExpr = d.init ? this.conv(this.expr(d.init), ty, line) : (ty.k === "float" ? "0" : ty.k === "String" ? '""' : "0");
    if (d.init && d.init.k === "list") this.err("only arrays can be set with { }", line);
    var info2 = this.declare(d, global, line);
    if (d.cnst && d.init && d.init.k === "num") info2.constVal = d.init.v;
    if (d.stat && !global) { this.statics.push(info2.js + "=" + initExpr); return { js: info2.js, init: "", stat: true }; }
    return { js: info2.js, init: info2.js + "=" + initExpr + ";" };
  },
  arrayInit: function (aty, init, line) {
    var self = this, dims = aty.dims;
    function build(level, node) {
      var n = dims[level], parts = [];
      if (node && node.k === "str") { var s = node.v; for (var i = 0; i < n; i++) parts.push(i < s.length ? s.charCodeAt(i) : 0); return "[" + parts.join(",") + "]"; }
      if (node && node.k !== "list") self.err("use { } to give an array its values", line);
      var items = node ? node.items : [];
      if (items.length > n) self.err("too many values for an array of size " + n, line);
      for (var j = 0; j < n; j++) {
        if (level < dims.length - 1) parts.push(build(level + 1, items[j] || null));
        else parts.push(items[j] ? self.conv(self.expr(items[j]), aty.of, line) : (aty.of.k === "String" ? '""' : "0"));
      }
      return "[" + parts.join(",") + "]";
    }
    return build(0, init);
  },
  compileFunc: function (f) {
    var self = this; this.scopes = [{}]; this.tmp = 0; this.curFn = f;
    var ps = f.params.map(function (p) {
      var inf = self.declare({ name: p.name, ty: p.ty }, false, f.line); return inf.js;
    });
    var body = this.blockBody(f.body.body);
    var tmps = []; for (var i = 0; i < this.tmp; i++) tmps.push("$t" + i);
    var conv = f.params.map(function (p, i) { return p.ty.k === "arr" ? "" : ps[i] + "=" + self.conv({ js: ps[i], ty: p.ty }, p.ty, f.line) + ";"; }).join("");
    this.scopes = [];
    return "function* f_" + f.name + "(" + ps.join(",") + "){" + (tmps.length ? "let " + tmps.join(",") + ";" : "") + conv + body + "}";
  },
  tick: function (line) { return "$.ln=" + line + ";$.t+=4;if($.t>=$.ya)yield 0;"; },
  blockBody: function (stmts) {
    var self = this; this.scopes.push({});
    var out = stmts.map(function (s) { return self.stmt(s); }).join("\n");
    this.scopes.pop(); return out;
  },
  stmt: function (s) {
    var self = this;
    switch (s.k) {
      case "block": return "{" + this.blockBody(s.body) + "}";
      case "empty": return "";
      case "decl": return s.decls.map(function (d) {
        var r = self.compileDecl(d, false);
        if (r.stat) return "";
        return self.tick(d.line) + "let " + r.init;
      }).join("");
      case "expr": return this.tick(s.line) + this.expr(s.e, true).js + ";";
      case "if": return this.tick(s.line) + "if(" + this.cond(s.c) + "){" + this.sub(s.th) + "}" + (s.el ? "else{" + this.sub(s.el) + "}" : "");
      case "while": return "while(true){" + this.tick(s.line) + "if(!(" + this.cond(s.c) + "))break;" + this.loopBody(s.body) + "}";
      case "do": return "do{" + this.tick(s.line) + this.loopBody(s.body) + "}while(" + this.cond(s.c) + ");";
      case "for": {
        this.scopes.push({});
        var init = s.init ? (s.init.k === "decl" ? s.init.decls.map(function (d) { return "let " + self.compileDecl(d, false).init; }).join("") : this.expr(s.init.e, true).js + ";") : "";
        var c = s.c ? "if(!(" + this.cond(s.c) + "))break;" : "";
        var upd = s.upd ? this.expr(s.upd, true).js : "";
        var body = this.loopBody(s.body);
        this.scopes.pop();
        return "{" + this.tick(s.line) + init + "for(;;" + upd + "){" + this.tick(s.line) + c + body + "}}";
      }
      case "switch": {
        var v = this.expr(s.v);
        if (v.ty.k !== "int" && v.ty.k !== "bool") this.err("switch needs a whole number (int or char)", s.line);
        var cs = s.cases.map(function (c) {
          return (c.v ? "case " + constEval(c.v, { err: function (m) { self.err(m, s.line); } }) + ":" : "default:") +
            "{" + self.blockBody(c.body) + "}";
        });
        return this.tick(s.line) + "switch(" + v.js + "){" + cs.join("") + "}";
      }
      case "break": return "break;";
      case "continue": return "continue;";
      case "return": {
        var f = this.curFn;
        if (!s.e) { if (f.ret.k !== "void") this.err(f.name + "() must return a value", s.line); return this.tick(s.line) + "return;"; }
        if (f.ret.k === "void") this.err(f.name + "() is void, so it cannot return a value", s.line);
        return this.tick(s.line) + "return " + this.conv(this.expr(s.e), f.ret, s.line) + ";";
      }
    }
    this.err("this statement is not supported", s.line);
  },
  sub: function (s) { return s.k === "block" ? this.blockBody(s.body) : this.stmt(s); },
  loopBody: function (s) { return this.sub(s); },
  cond: function (e) { return this.truth(this.expr(e)); },
  truth: function (r) {
    if (r.ty.k === "bool") return r.js;
    if (r.ty.k === "float") return "(" + r.js + "!==0)";
    if (r.ty.k === "int") return "(" + r.js + "!==0)";
    if (r.ty.k === "obj") return "true";
    return "(" + r.js + ")";
  },
  conv: function (r, ty, line) {
    var from = r.ty;
    if (ty.k === "String") { if (from.k === "str" || from.k === "String") return r.js; return "$.str(" + r.js + "," + JSON.stringify(tyTag(from)) + ")"; }
    if (ty.k === "arr" || ty.k === "obj") { if (from.k !== ty.k) this.err("cannot use this value here (expected " + (ty.n || ty.k) + ")", line); return r.js; }
    if (from.k === "str" || from.k === "String") this.err("cannot store text in a number variable (" + ty.n + ")", line);
    if (from.k === "void") this.err("this function returns nothing (void), so its result cannot be used", line);
    if (from.k === "obj" || from.k === "arr") this.err("cannot use " + (from.n || "an array") + " as a number", line);
    if (ty.k === "bool") return from.k === "bool" ? r.js : "(" + this.truth(r) + ")";
    if (ty.k === "float") return from.k === "bool" ? "(" + r.js + "?1:0)" : (from.k === "float" ? r.js : "Math.fround(" + r.js + ")");
    if (ty.k === "int") {
      var w = wrapFn(ty), x = r.js;
      if (from.k === "bool") return "(" + x + "?1:0)";
      if (from.k === "float") return w + "($.ftoi(" + x + "))";
      if (from.k === "int" && from.bits <= ty.bits && (from.u === ty.u || (from.u && from.bits < ty.bits))) return x;
      return w + "(" + x + ")";
    }
    return r.js;
  },
  newTmp: function () { return "$t" + (this.tmp++); },
  lval: function (e) {
    var self = this;
    if (e.k === "id") {
      var v = this.lookup(e.name);
      if (!v) this.err("'" + e.name + "' was not declared", e.line);
      if (v.kind === "fn") this.err("cannot assign to the function " + e.name + "()", e.line);
      if (v.cnst) this.err("'" + e.name + "' is const, so it cannot be changed", e.line);
      if (v.ty.k === "arr") this.err("cannot assign a whole array at once; set one element, like " + e.name + "[0] = ...", e.line);
      return { get: v.js, set: function (x) { return v.js + "=" + x; }, ty: v.ty, pre: "" };
    }
    if (e.k === "index") {
      var a = this.expr(e.a); if (a.ty.k !== "arr") this.err("only arrays can be indexed with [ ]", e.line);
      var ix = this.expr(e.i), ta = this.newTmp(), ti = this.newTmp();
      var ety = a.ty.dims.length > 1 ? { k: "arr", of: a.ty.of, dims: a.ty.dims.slice(1) } : a.ty.of;
      if (ety.k === "arr") this.err("cannot assign a whole row of an array", e.line);
      return { pre: "(" + ta + "=" + a.js + "," + ti + "=$.ix(" + ix.js + "," + ta + ".length)),", get: ta + "[" + ti + "]", set: function (x) { return ta + "[" + ti + "]=" + x; }, ty: ety };
    }
    this.err("the left side of = must be a variable or an array element", e.line);
  },
  expr: function (e, stmtCtx) {
    var self = this, r;
    switch (e.k) {
      case "num": return { js: numLit(e.v), ty: e.ty };
      case "str": return { js: JSON.stringify(e.v), ty: T.str };
      case "id": {
        var v = this.lookup(e.name);
        if (v) { if (v.kind === "fn") return { js: v.js, ty: { k: "fn", fn: v.fn } }; return { js: v.js, ty: v.ty }; }
        if (CONST_NAMES[e.name]) return { js: numLit(CONST_NAMES[e.name][0]), ty: CONST_NAMES[e.name][1] };
        if (e.name === "Serial") return { js: "$.Serial", ty: { k: "obj", cls: "Serial" } };
        if (/^D\d+$/.test(e.name)) this.err("'" + e.name + "' is not an Arduino name: use the number " + e.name.slice(1), e.line);
        this.err("'" + e.name + "' was not declared" + (BUILTINS[e.name] ? " (it is a function: add brackets, like " + e.name + "())" : ""), e.line);
      }
      case "comma": return { js: "(" + this.expr(e.a).js + "," + (r = this.expr(e.b)).js + ")", ty: r.ty };
      case "cond": {
        var a = this.expr(e.a), b = this.expr(e.b), ty;
        if (cIsNum(a.ty) && cIsNum(b.ty)) ty = (a.ty.k === "bool" && b.ty.k === "bool") ? T.bool : arith(a.ty, b.ty);
        else ty = a.ty;
        return { js: "(" + this.cond(e.c) + "?" + (cIsNum(ty) ? this.conv(a, ty) : a.js) + ":" + (cIsNum(ty) ? this.conv(b, ty) : b.js) + ")", ty: ty };
      }
      case "assign": {
        var lv = this.lval(e.l), rhs = this.expr(e.r), val;
        if (e.op === "=") val = this.conv(rhs, lv.ty, e.line);
        else {
          var op = e.op.slice(0, -1);
          if (lv.ty.k === "String" && op === "+") val = "$.cat(" + lv.get + "," + this.toStr(rhs) + ")";
          else val = this.conv(this.binop(op, { js: lv.get, ty: lv.ty }, rhs, e.line), lv.ty, e.line);
        }
        return { js: "(" + lv.pre + lv.set(val) + ")", ty: lv.ty };
      }
      case "pre": case "post": {
        var l2 = this.lval(e.e); if (!cIsNum(l2.ty) || l2.ty.k === "bool") this.err(e.op + " needs a number variable", e.line);
        var one = e.op === "++" ? "+1" : "-1", nv = l2.ty.k === "float" ? "Math.fround(" + l2.get + one + ")" : wrapFn(l2.ty) + "(" + l2.get + one + ")";
        if (e.k === "pre" || stmtCtx) return { js: "(" + l2.pre + l2.set(nv) + ")", ty: l2.ty };
        var t = this.newTmp();
        return { js: "(" + l2.pre + t + "=" + l2.get + "," + l2.set(nv) + "," + t + ")", ty: l2.ty };
      }
      case "un": {
        var x = this.expr(e.e);
        if (e.op === "!") return { js: "!" + this.truth(x), ty: T.bool };
        if (!cIsNum(x.ty)) this.err("'" + e.op + "' needs a number", e.line);
        if (e.op === "+") return { js: x.js, ty: x.ty.k === "float" ? T.float : promote(x.ty) };
        if (e.op === "-") { if (x.ty.k === "float") return { js: "(-" + x.js + ")", ty: T.float }; var pt = promote(x.ty); return { js: wrapFn(pt) + "(-" + x.js + ")", ty: pt }; }
        if (e.op === "~") { if (x.ty.k === "float") this.err("~ needs a whole number", e.line); var pt2 = promote(x.ty); return { js: wrapFn(pt2) + "(~" + x.js + ")", ty: pt2 }; }
        break;
      }
      case "cast": {
        var cx = this.expr(e.e);
        return { js: this.conv(cx, e.ty, e.line), ty: e.ty };
      }
      case "sizeof": { var sx = this.expr(e.e); return { js: String(sizeOf(sx.ty)), ty: T.uint }; }
      case "sizeofT": return { js: String(sizeOf(e.ty)), ty: T.uint };
      case "bin": {
        if (e.op === "&&" || e.op === "||") return { js: "(" + this.cond(e.a) + e.op + this.cond(e.b) + ")", ty: T.bool };
        return this.binop(e.op, this.expr(e.a), this.expr(e.b), e.line);
      }
      case "index": {
        var arr = this.expr(e.a), ii = this.expr(e.i);
        if (arr.ty.k === "String" || arr.ty.k === "str") return { js: "$.chAt(" + arr.js + "," + ii.js + ")", ty: T.char };
        if (arr.ty.k !== "arr") this.err("only arrays can be indexed with [ ]", e.line);
        if (ii.ty.k === "float") this.err("an array index must be a whole number", e.line);
        var ety = arr.ty.dims.length > 1 ? { k: "arr", of: arr.ty.of, dims: arr.ty.dims.slice(1) } : arr.ty.of;
        return { js: "$.at(" + arr.js + "," + ii.js + ")", ty: ety };
      }
      case "member": this.err("'." + e.name + "' must be followed by ( ) here", e.line);
      case "call": return this.call(e);
    }
    this.err("this expression is not supported", e.line);
  },
  toStr: function (r) { return (r.ty.k === "str" || r.ty.k === "String") ? r.js : "$.str(" + r.js + "," + JSON.stringify(tyTag(r.ty)) + ")"; },
  binop: function (op, a, b, line) {
    if (op === "+" && (a.ty.k === "String" || b.ty.k === "String")) return { js: "$.cat(" + this.toStr(a) + "," + this.toStr(b) + ")", ty: T.String };
    if ((op === "==" || op === "!=") && (a.ty.k === "String" || b.ty.k === "String")) return { js: "(" + this.toStr(a) + (op === "==" ? "===" : "!==") + this.toStr(b) + ")", ty: T.bool };
    if (!cIsNum(a.ty) || !cIsNum(b.ty)) {
      if (a.ty.k === "str" || b.ty.k === "str") this.err("cannot use '" + op + "' with text in double quotes; for one character use single quotes, like '1'", line);
      this.err("'" + op + "' needs numbers on both sides", line);
    }
    var ty = arith(a.ty, b.ty);
    if (op === "<<" || op === ">>") {
      if (ty.k === "float") this.err(op + " needs whole numbers", line);
      var lt = promote(a.ty);
      if (op === "<<") return { js: wrapFn(lt) + "(" + a.js + "<<" + b.js + ")", ty: lt };
      return { js: wrapFn(lt) + "(" + a.js + (lt.u ? ">>>" : ">>") + b.js + ")", ty: lt };
    }
    var A = this.conv(a, ty, line), B = this.conv(b, ty, line);
    if (/^(==|!=|<|>|<=|>=)$/.test(op)) return { js: "(" + A + (op === "==" ? "===" : op === "!=" ? "!==" : op) + B + ")", ty: T.bool };
    if (ty.k === "float") {
      if (op === "%") this.err("% only works on whole numbers; use fmod() for floats", line);
      if (/^[&|^]$/.test(op)) this.err(op + " only works on whole numbers", line);
      return { js: "Math.fround(" + A + op + B + ")", ty: T.float };
    }
    var w = wrapFn(ty);
    if (op === "*") return { js: w + "(Math.imul(" + A + "," + B + "))", ty: ty };
    if (op === "/") return { js: w + "($.idiv(" + A + "," + B + "))", ty: ty };
    if (op === "%") return { js: w + "($.imod(" + A + "," + B + "))", ty: ty };
    return { js: w + "(" + A + op + B + ")", ty: ty };
  },
  call: function (e) {
    var self = this, line = e.line;
    if (e.f.k === "member") {
      var o = e.f.o, name = e.f.name, obj;
      if (o.k === "id" && o.name === "Serial" && !this.lookup("Serial")) obj = { js: "$.Serial", ty: { k: "obj", cls: "Serial" } };
      else obj = this.expr(o);
      if (obj.ty.k === "String") return this.stringMethod(obj, name, e.args, line);
      if (obj.ty.k !== "obj") this.err("'." + name + "()' needs an object such as Serial, a Servo or an LCD", line);
      var spec = METHODS[obj.ty.cls] && METHODS[obj.ty.cls][name];
      if (!spec) this.err(obj.ty.cls + " has no function ." + name + "()" + methodHint(obj.ty.cls), line);
      var args = e.args.map(function (a) { return self.expr(a); });
      if (args.length < spec[1] || args.length > spec[2]) this.err(obj.ty.cls + "." + name + "() takes " + argCount(spec) + ", not " + args.length, line);
      var js;
      if (spec[3] === "print") {
        js = obj.js + "." + name + "(" + (args.length ? this.printArg(args[0], line) : "\"\"") + (args[1] ? "," + this.conv(args[1], T.int, line) : "") + ")";
      } else js = obj.js + "." + name + "(" + args.map(function (a, i) { return self.argConv(a, spec[4] && spec[4][i], line); }).join(",") + ")";
      return { js: js, ty: spec[0] };
    }
    if (e.f.k !== "id") this.err("only named functions can be called", line);
    var fname = e.f.name, local = this.lookup(fname);
    if (local && local.kind === "fn") {
      var fn = local.fn;
      if (e.args.length !== fn.params.length) this.err(fname + "() takes " + fn.params.length + " value" + (fn.params.length === 1 ? "" : "s") + ", not " + e.args.length, line);
      var as = e.args.map(function (a, i) {
        var p = fn.params[i], r = self.expr(a);
        if (p.ty.k === "arr") { if (r.ty.k !== "arr") self.err("argument " + (i + 1) + " of " + fname + "() must be an array", line); return r.js; }
        return self.conv(r, p.ty, line);
      });
      return { js: "(yield* " + local.js + "(" + as.join(",") + "))", ty: fn.ret };
    }
    if (local) this.err("'" + fname + "' is a variable, not a function", line);
    var b = BUILTINS[fname];
    if (!b) this.err("'" + fname + "' was not declared" + (fname === "sprintf" ? " (sprintf is not supported: print the parts one by one)" : ""), line);
    var ar = e.args.map(function (a) { return self.expr(a); });
    if (ar.length < b.min || ar.length > b.max) this.err(fname + "() takes " + (b.min === b.max ? b.min : b.min + " to " + b.max) + " value" + (b.max === 1 ? "" : "s") + ", not " + ar.length, line);
    return b.gen(this, ar, line);
  },
  argConv: function (a, kind, line) {
    if (kind === "f") return this.conv(a, T.float, line);
    if (kind === "s") return this.toStr(a);
    if (kind === "any") return a.js;
    return this.conv(a, T.long, line);
  },
  printArg: function (a, line) {
    if (a.ty.k === "void") this.err("this function returns nothing, so it cannot be printed", line);
    if (a.ty.k === "obj" || a.ty.k === "arr") this.err("cannot print a whole " + (a.ty.k === "arr" ? "array; print one element at a time" : "object"), line);
    return "$.P(" + a.js + "," + JSON.stringify(tyTag(a.ty)) + ")";
  },
  stringMethod: function (obj, name, args, line) {
    var self = this, a = args.map(function (x) { return self.expr(x); });
    var M = { length: [T.uint, "$.sLen(" + obj.js + ")"], toInt: [T.long, "$.sToInt(" + obj.js + ")"], toFloat: [T.float, "$.sToFloat(" + obj.js + ")"],
      trim: [T.void, null], toUpperCase: [T.void, null], toLowerCase: [T.void, null] };
    if (name === "equals") return { js: "(" + obj.js + "===" + this.toStr(a[0]) + ")", ty: T.bool };
    if (name === "charAt") return { js: "$.chAt(" + obj.js + "," + a[0].js + ")", ty: T.char };
    if (name === "indexOf") return { js: "(" + obj.js + ").indexOf(" + (a[0].ty.k === "int" && a[0].ty.ch ? "String.fromCharCode(" + a[0].js + ")" : this.toStr(a[0])) + ")", ty: T.int };
    if (name === "substring") return { js: "(" + obj.js + ").substring(" + a.map(function (x) { return x.js; }).join(",") + ")", ty: T.String };
    if (name === "startsWith" || name === "endsWith") return { js: "(" + obj.js + ")." + name + "(" + this.toStr(a[0]) + ")", ty: T.bool };
    if (M[name] && M[name][1]) return { js: M[name][1], ty: M[name][0] };
    if (M[name]) {
      var lv = this.lval(e2id(name, line, obj)); var fnm = name === "trim" ? "trim" : name === "toUpperCase" ? "toUpperCase" : "toLowerCase";
      return { js: "(" + lv.set("(" + lv.get + ")." + fnm + "()") + ",undefined)", ty: T.void };
    }
    this.err("String has no function ." + name + "() in this simulator", line);
  }
};
function e2id(name, line, obj) { return { k: "id", name: obj.js.replace(/^[gv]_/, ""), line: line }; }
function numLit(v) { if (v !== v) return "NaN"; if (v === Infinity) return "Infinity"; return String(v); }
function sizeOf(t) {
  if (t.k === "arr") return t.dims.reduce(function (a, d) { return a * d; }, 1) * sizeOf(t.of);
  if (t.k === "int") return t.bits / 8; if (t.k === "bool") return 1; if (t.k === "float") return 4; if (t.k === "String") return 6; return 2;
}
function tyTag(t) { if (t.k === "float") return "f"; if (t.k === "bool") return "b"; if (t.k === "int") return t.ch ? "c" : (t.u ? "u" : "i"); return "s"; }
function argCount(s) { return s[1] === s[2] ? s[1] + " value" + (s[1] === 1 ? "" : "s") : s[1] + " to " + s[2] + " values"; }
function methodHint(cls) { var m = METHODS[cls]; return m ? " (it has " + Object.keys(m).slice(0, 8).map(function (k) { return "." + k + "()"; }).join(", ") + ")" : ""; }

/* method table: [return type, min args, max args, special, arg kinds] */
var METHODS = {
  Serial: { begin: [T.void, 1, 2], end: [T.void, 0, 0], print: [T.uint, 0, 2, "print"], println: [T.uint, 0, 2, "print"],
    write: [T.uint, 1, 1, null, ["any"]], available: [T.int, 0, 0], read: [T.int, 0, 0], peek: [T.int, 0, 0], flush: [T.void, 0, 0],
    parseInt: [T.long, 0, 0], parseFloat: [T.float, 0, 0], readString: [T.String, 0, 0], readStringUntil: [T.String, 1, 1], setTimeout: [T.void, 1, 1] },
  Servo: { attach: [T.uint, 1, 3], write: [T.void, 1, 1], writeMicroseconds: [T.void, 1, 1], read: [T.int, 0, 0], attached: [T.bool, 0, 0], detach: [T.void, 0, 0] },
  LiquidCrystal: { begin: [T.void, 2, 2], print: [T.uint, 1, 2, "print"], setCursor: [T.void, 2, 2], clear: [T.void, 0, 0], home: [T.void, 0, 0],
    write: [T.uint, 1, 1, null, ["any"]], display: [T.void, 0, 0], noDisplay: [T.void, 0, 0], cursor: [T.void, 0, 0], noCursor: [T.void, 0, 0],
    blink: [T.void, 0, 0], noBlink: [T.void, 0, 0], scrollDisplayLeft: [T.void, 0, 0], scrollDisplayRight: [T.void, 0, 0] },
  DHT: { begin: [T.void, 0, 0], readTemperature: [T.float, 0, 1], readHumidity: [T.float, 0, 0], computeHeatIndex: [T.float, 2, 3, null, ["f", "f", "any"]] }
};
METHODS.LiquidCrystal_I2C = Object.assign({ init: [T.void, 0, 0], backlight: [T.void, 0, 0], noBacklight: [T.void, 0, 0] }, METHODS.LiquidCrystal);

function bf(ret, min, max, fn) { return { min: min, max: max, gen: function (g, a, line) { return { js: fn(g, a, line), ty: typeof ret === "function" ? ret(a) : ret }; } }; }
function L(g, a, line) { return g.conv(a, T.long, line); }
function cF(g, a, line) { return g.conv(a, T.float, line); }
function sameTy(a) { return a.length === 1 ? (a[0].ty.k === "float" ? T.float : promote(a[0].ty)) : arith(a[0].ty, a[1].ty); }
var BUILTINS = {
  pinMode: bf(T.void, 2, 2, function (g, a, l) { return "$.pinMode(" + L(g, a[0], l) + "," + L(g, a[1], l) + ")"; }),
  digitalWrite: bf(T.void, 2, 2, function (g, a, l) { return "$.dw(" + L(g, a[0], l) + "," + g.truth(a[1]) + ")"; }),
  digitalRead: bf(T.int, 1, 1, function (g, a, l) { return "$.dr(" + L(g, a[0], l) + ")"; }),
  analogRead: bf(T.int, 1, 1, function (g, a, l) { return "$.ar(" + L(g, a[0], l) + ")"; }),
  analogWrite: bf(T.void, 2, 2, function (g, a, l) { return "$.aw(" + L(g, a[0], l) + "," + L(g, a[1], l) + ")"; }),
  delay: bf(T.void, 1, 1, function (g, a, l) { return "(yield* $.delay(" + g.conv(a[0], T.ulong, l) + "))"; }),
  delayMicroseconds: bf(T.void, 1, 1, function (g, a, l) { return "(yield* $.delayUs(" + g.conv(a[0], T.uint, l) + "))"; }),
  millis: bf(T.ulong, 0, 0, function () { return "$.millis()"; }),
  micros: bf(T.ulong, 0, 0, function () { return "$.micros()"; }),
  pulseIn: bf(T.ulong, 2, 3, function (g, a, l) { return "(yield* $.pulseIn(" + L(g, a[0], l) + "," + L(g, a[1], l) + (a[2] ? "," + g.conv(a[2], T.ulong, l) : "") + "))"; }),
  tone: bf(T.void, 2, 3, function (g, a, l) { return "$.tone(" + L(g, a[0], l) + "," + g.conv(a[1], T.uint, l) + (a[2] ? "," + g.conv(a[2], T.ulong, l) : "") + ")"; }),
  noTone: bf(T.void, 1, 1, function (g, a, l) { return "$.noTone(" + L(g, a[0], l) + ")"; }),
  map: bf(T.long, 5, 5, function (g, a, l) { return "$.map(" + a.map(function (x) { return L(g, x, l); }).join(",") + ")"; }),
  constrain: bf(function (a) { return sameTy(a.slice(0, 1).concat(a.slice(1, 2))); }, 3, 3, function (g, a, l) { var t = arith(a[0].ty, a[1].ty); return "$.constrain(" + a.map(function (x) { return g.conv(x, t, l); }).join(",") + ")"; }),
  min: bf(sameTy, 2, 2, function (g, a, l) { var t = sameTy(a); return "Math.min(" + g.conv(a[0], t, l) + "," + g.conv(a[1], t, l) + ")"; }),
  max: bf(sameTy, 2, 2, function (g, a, l) { var t = sameTy(a); return "Math.max(" + g.conv(a[0], t, l) + "," + g.conv(a[1], t, l) + ")"; }),
  abs: bf(sameTy, 1, 1, function (g, a, l) { return "Math.abs(" + g.conv(a[0], sameTy(a), l) + ")"; }),
  sq: bf(sameTy, 1, 1, function (g, a, l) { var x = g.conv(a[0], sameTy(a), l); return a[0].ty.k === "float" ? "Math.fround(" + x + "*" + x + ")" : "$.s32(Math.imul(" + x + "," + x + "))"; }),
  isnan: bf(T.bool, 1, 1, function (g, a, l) { return "isNaN(" + cF(g, a[0], l) + ")"; }),
  isinf: bf(T.bool, 1, 1, function (g, a, l) { var x = cF(g, a[0], l); return "(Math.abs(" + x + ")===Infinity)"; }),
  random: bf(T.long, 1, 2, function (g, a, l) { return "$.random(" + a.map(function (x) { return L(g, x, l); }).join(",") + ")"; }),
  randomSeed: bf(T.void, 1, 1, function (g, a, l) { return "$.randomSeed(" + L(g, a[0], l) + ")"; }),
  attachInterrupt: { min: 3, max: 3, gen: function (g, a, l) {
    if (a[1].ty.k !== "fn") g.err("the second value of attachInterrupt() must be the name of a function", l);
    return { js: "$.attachInterrupt(" + L(g, a[0], l) + "," + a[1].js + "," + L(g, a[2], l) + ")", ty: T.void };
  } },
  detachInterrupt: bf(T.void, 1, 1, function (g, a, l) { return "$.detachInterrupt(" + L(g, a[0], l) + ")"; }),
  digitalPinToInterrupt: bf(T.int, 1, 1, function (g, a, l) { return "$.pinToInt(" + L(g, a[0], l) + ")"; }),
  noInterrupts: bf(T.void, 0, 0, function () { return "$.noInterrupts()"; }),
  interrupts: bf(T.void, 0, 0, function () { return "$.interrupts()"; }),
  cli: bf(T.void, 0, 0, function () { return "$.noInterrupts()"; }),
  sei: bf(T.void, 0, 0, function () { return "$.interrupts()"; }),
  bitRead: bf(T.int, 2, 2, function (g, a, l) { return "((" + L(g, a[0], l) + ">>" + L(g, a[1], l) + ")&1)"; }),
  bit: bf(T.long, 1, 1, function (g, a, l) { return "(1<<" + L(g, a[0], l) + ")"; }),
  highByte: bf(T.byte, 1, 1, function (g, a, l) { return "((" + L(g, a[0], l) + ">>8)&255)"; }),
  lowByte: bf(T.byte, 1, 1, function (g, a, l) { return "(" + L(g, a[0], l) + "&255)"; }),
  String: { min: 0, max: 2, gen: function (g, a, l) {
    if (!a.length) return { js: '""', ty: T.String };
    if (a[1]) return { js: "$.strBase(" + a[0].js + "," + JSON.stringify(tyTag(a[0].ty)) + "," + L(g, a[1], l) + ")", ty: T.String };
    return { js: g.toStr(a[0]), ty: T.String };
  } }
};
["sqrt", "sin", "cos", "tan", "asin", "acos", "atan", "exp", "log", "log10", "floor", "ceil", "fabs", "round", "trunc"].forEach(function (n) {
  var js = n === "fabs" ? "abs" : n;
  BUILTINS[n] = bf(n === "round" ? T.long : T.float, 1, 1, function (g, a, l) {
    return n === "round" ? "$.s32(Math.round(" + cF(g, a[0], l) + "))" : "Math.fround(Math." + js + "(" + cF(g, a[0], l) + "))";
  });
});
BUILTINS.pow = bf(T.float, 2, 2, function (g, a, l) { return "Math.fround(Math.pow(" + cF(g, a[0], l) + "," + cF(g, a[1], l) + "))"; });
BUILTINS.atan2 = bf(T.float, 2, 2, function (g, a, l) { return "Math.fround(Math.atan2(" + cF(g, a[0], l) + "," + cF(g, a[1], l) + "))"; });
BUILTINS.fmod = bf(T.float, 2, 2, function (g, a, l) { return "Math.fround(" + cF(g, a[0], l) + "%" + cF(g, a[1], l) + ")"; });

function compileC(src) {
  var lex = cLex(src);
  var ps = new CParser(lex);
  var items = ps.program();
  var g = new CGen(items, lex.includes, src);
  var js = g.compile();
  var factory;
  try { factory = new Function("$", js); }
  catch (e) { throw new SimError("internal compiler error: " + e.message, 0, "compile"); }
  return { factory: factory, js: js, includes: lex.includes.map(function (x) { return x.name; }), warnings: g.warnings };
}

/* IoT simulator: virtual-time runtime, pins, devices and the Arduino library.
   Time is in microseconds of simulated time (this.t). Compiled programs are generator functions:
   they add a small cost to this.t per statement and yield when this.t passes this.ya, so the
   scheduler can fire timers (sensor signals), interrupts and other threads at the right moment. */
"use strict";

var UNO_PWM = { 3: 1, 5: 1, 6: 1, 9: 1, 10: 1, 11: 1 };
function pinName(board, p) {
  if (board === "pi") return "GPIO" + p;
  return p >= 14 && p <= 19 ? "A" + (p - 14) : "D" + p;
}
function normPin(board, p) {
  if (typeof p === "number") return p;
  var m;
  if ((m = /^A(\d)$/.exec(p))) return 14 + +m[1];
  if ((m = /^(D|GPIO)(\d+)$/.exec(p))) return +m[2];
  return +p;
}
function fmtNum(x, d) { return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); }

/* ---------------------------------------------------------------- Arduino number printing */
function arduinoFloat(num, digits) {
  if (num !== num) return "nan";
  if (num === Infinity || num === -Infinity) return "inf";
  if (num > 4294967040.0 || num < -4294967040.0) return "ovf";
  var s = "";
  if (num < 0) { s = "-"; num = -num; }
  var rounding = 0.5;
  for (var i = 0; i < digits; i++) rounding = Math.fround(rounding / 10);
  num = Math.fround(num + rounding);
  var ip = Math.floor(num), rem = Math.fround(num - ip);
  s += String(ip);
  if (digits > 0) s += ".";
  while (digits-- > 0) { rem = Math.fround(rem * 10); var tp = Math.floor(rem); s += tp; rem = Math.fround(rem - tp); }
  return s;
}
function arduinoText(p, arg) {
  if (!p || typeof p !== "object") return String(p);
  var v = p.v;
  switch (p.tag) {
    case "f": return arduinoFloat(v, arg === undefined ? 2 : arg);
    case "c": return String.fromCharCode(v & 255);
    case "b": return v ? "1" : "0";
    case "i": case "u": {
      var base = arg === undefined ? 10 : arg;
      if (base === 0) return String.fromCharCode(v & 255);
      if (base < 2) base = 10;
      if (base === 10) return String(v);
      return (v < 0 ? (v >>> 0) : v).toString(base).toUpperCase();
    }
    default: return String(v);
  }
}

/* ---------------------------------------------------------------- PRNG (Arduino random() is repeatable) */
function Rng(seed) { this.s = seed >>> 0 || 1; }
Rng.prototype.next = function () { var t = (this.s += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------------------------------------------------------------- the simulator */
function Sim(cfg) {
  this.board = cfg.board || "uno";
  this.t = 0; this.ya = 0; this.ln = 0;
  this.pins = {}; this.devices = []; this.byPin = {};
  this.timers = []; this.tseq = 0;
  this.tasks = []; this.taskSeq = 0; this.cur = null;
  this.io = {};             // data-flow counters for the UI: key -> {n, v, dir, pin, dev}
  this.out = [];            // text for the serial monitor / terminal
  this.logs = []; this.warned = {};
  this.serialIn = [];       // bytes typed in the serial monitor
  this.serialOn = false; this.baud = 0;
  this.isr = {}; this.irqOn = true; this.irqPending = [];
  this.inIsr = false; this.rng = new Rng(1);
  this.ended = false; this.error = null; this.running = false;
  this.files = {};          // Pi: files written by the program
  this.clock0 = cfg.clock0 || Date.UTC(2026, 0, 12, 9, 0, 0); // wall clock shown to Python at t = 0 (ms, local-as-UTC)
  this.cost = this.board === "pi" ? 3 : 4;
  var self = this;
  (cfg.devices || []).forEach(function (d) { self.addDevice(d); });
}
Sim.prototype = {
  /* ---- helpers used by compiled code */
  u8: function (x) { return x & 255; }, s8: function (x) { return x << 24 >> 24; },
  u16: function (x) { return x & 65535; }, s16: function (x) { return x << 16 >> 16; },
  u32: function (x) { return x >>> 0; }, s32: function (x) { return x | 0; },
  ftoi: function (x) { if (x !== x) return 0; if (x > 2147483647) return 2147483647; if (x < -2147483648) return -2147483648; return Math.trunc(x); },
  idiv: function (a, b) { if (b === 0) this.fail("division by zero"); return Math.trunc(a / b); },
  imod: function (a, b) { if (b === 0) this.fail("division by zero (the % operator)"); return a % b; },
  ix: function (i, n) { if (i < 0 || i >= n || i !== (i | 0)) this.fail("array index " + i + " is outside the array (valid: 0 to " + (n - 1) + ")"); return i; },
  at: function (a, i) { if (i < 0 || i >= a.length || i !== (i | 0)) this.fail("array index " + i + " is outside the array (valid: 0 to " + (a.length - 1) + ")"); return a[i]; },
  P: function (v, tag) { return { v: v, tag: tag }; },
  str: function (v, tag) { return arduinoText({ v: v, tag: tag }); },
  strBase: function (v, tag, base) { return arduinoText({ v: v, tag: tag }, base); },
  cat: function (a, b) { return String(a) + String(b); },
  chAt: function (s, i) { return i >= 0 && i < s.length ? s.charCodeAt(i) : 0; },
  sLen: function (s) { return s.length; },
  sToInt: function (s) { var m = /^\s*[-+]?\d+/.exec(s); return m ? parseInt(m[0], 10) | 0 : 0; },
  sToFloat: function (s) { var x = parseFloat(s); return x === x ? Math.fround(x) : 0; },
  map: function (x, a, b, c, d) { if (b === a) this.fail("map() with the same low and high input would divide by zero"); return (Math.trunc((x - a) * (d - c) / (b - a)) + c) | 0; },
  constrain: function (x, a, b) { return x < a ? a : x > b ? b : x; },
  random: function (a, b) { if (b === undefined) { b = a; a = 0; } if (b <= a) return a; return a + Math.floor(this.rng.next() * (b - a)); },
  randomSeed: function (s) { if (s) this.rng = new Rng(s); },
  millis: function () { return Math.floor(this.t / 1000) >>> 0; },
  micros: function () { return (Math.floor(this.t / 4) * 4) >>> 0; },

  fail: function (msg) { throw new SimError(msg, this.ln, "runtime"); },
  warnOnce: function (key, msg) { if (this.warned[key]) return; this.warned[key] = 1; this.logs.push({ kind: "warn", msg: msg, line: this.ln }); },
  info: function (msg) { this.logs.push({ kind: "info", msg: msg }); },
  write: function (s) { if (s) this.out.push(s); },

  /* ---- devices and pins */
  addDevice: function (cfg) {
    var kind = DEVICES[cfg.kind]; if (!kind) throw new Error("unknown device " + cfg.kind);
    var d = { cfg: cfg, kind: cfg.kind, id: cfg.id || cfg.kind + this.devices.length, label: cfg.label || kind.label, pins: {}, st: {}, sim: this };
    var self = this;
    Object.keys(cfg.pins || {}).forEach(function (role) {
      var p = cfg.pins[role];
      if (Array.isArray(p)) { d.pins[role] = p.map(function (x) { return normPin(self.board, x); }); d.pins[role].forEach(function (x) { (self.byPin[x] = self.byPin[x] || []).push({ dev: d, role: role }); }); }
      else { p = normPin(self.board, p); d.pins[role] = p; (self.byPin[p] = self.byPin[p] || []).push({ dev: d, role: role }); }
    });
    if (kind.init) kind.init(d, cfg);
    this.devices.push(d); return d;
  },
  dev: function (id) { for (var i = 0; i < this.devices.length; i++) if (this.devices[i].id === id) return this.devices[i]; return null; },
  devOf: function (kind) { for (var i = 0; i < this.devices.length; i++) if (this.devices[i].kind === kind) return this.devices[i]; return null; },
  pin: function (p) { return this.pins[p] || (this.pins[p] = { mode: null, pull: 0, out: 0, pwm: null, tone: 0, last: null, used: false }); },
  inputLevel: function (p) {
    var list = this.byPin[p], v = null;
    if (list) for (var i = 0; i < list.length; i++) { var k = DEVICES[list[i].dev.kind]; if (k.level) { var x = k.level(list[i].dev, list[i].role, this); if (x !== null && x !== undefined) v = x; } }
    return v;
  },
  level: function (p) {
    var st = this.pin(p);
    if (st.mode === "out") return st.out;
    var v = this.inputLevel(p);
    if (v === null) {
      if (st.pull === "up") return 1;
      if (st.pull === "down") return 0;
      return null;
    }
    return v;
  },
  /* brightness 0..1 that an output pin drives into a load */
  drive: function (p) {
    var st = this.pins[p]; if (!st) return 0;
    if (st.mode !== "out") return st.pull === "up" && st.weak ? 0.06 : 0;
    if (st.pwm !== null) return st.pwm;
    return st.out;
  },
  notifyOut: function (p) {
    var list = this.byPin[p];
    if (list) for (var i = 0; i < list.length; i++) { var k = DEVICES[list[i].dev.kind]; if (k.onPin) k.onPin(list[i].dev, list[i].role, this); }
    this.levelChanged(p);
  },
  levelChanged: function (p) {
    var st = this.pin(p), lv = this.level(p);
    if (lv === null) lv = 0;
    var old = st.last; st.last = lv;
    if (old === null || old === lv) return;
    var rising = lv === 1;
    var h = this.isr[p];
    if (h) {
      var fire = h.mode === 1 || (h.mode === 2 && !rising) || (h.mode === 3 && rising) || (h.mode === 0 && !rising);
      if (fire) { if (this.irqOn) this.runIsr(h.fn); else if (this.irqPending.indexOf(h.fn) < 0) this.irqPending.push(h.fn); }
    }
    if (this.onEdge) this.onEdge(p, rising);
  },
  flow: function (key, dir, pin, text, dev) {
    var r = this.io[key];
    if (!r) r = this.io[key] = { n: 0, v: "", dir: dir, pin: pin, dev: dev || null, t: 0 };
    r.n++; r.v = text; r.dir = dir; r.t = this.t;
  },
  pinFlow: function (p, dir, text) { this.flow("p" + p + dir, dir, p, text); },

  /* ---- timers (sensor signals, tone durations) */
  at2: function (t, fn) { var tm = { t: t, fn: fn, s: this.tseq++ }; var a = this.timers, i = a.length; a.push(tm); while (i > 0 && (a[i - 1].t > t || (a[i - 1].t === t && a[i - 1].s > tm.s))) { a[i] = a[i - 1]; i--; } a[i] = tm; if (t < this.ya) this.ya = t; return tm; },
  cancel: function (tm) { var i = this.timers.indexOf(tm); if (i >= 0) this.timers.splice(i, 1); },
  nextTimer: function () { return this.timers.length ? this.timers[0].t : Infinity; },
  runTimers: function () { while (this.timers.length && this.timers[0].t <= this.t) { var tm = this.timers.shift(); tm.fn.call(this); } },

  /* ---- tasks and the scheduler */
  spawn: function (gen, name, main) { var task = { gen: gen, wake: this.t, name: name, main: !!main, seq: this.taskSeq++ }; this.tasks.push(task); return task; },
  sleepUs: function* (us) {
    if (this.inIsr) { this.warnOnce("isrdelay", "delay() does not work inside an interrupt function"); return; }
    if (!(us > 0)) { if (this.t >= this.ya) yield 0; return; }
    this.cur.wake = this.t + us; yield 1;
  },
  sleepUntil: function* (t) { if (this.inIsr) return; if (t <= this.t) return; this.cur.wake = t; yield 1; },
  runIsr: function (fn) {
    var save = this.inIsr, saveLn = this.ln; this.inIsr = true;
    try { var g = fn(), r; do { r = g.next(); } while (!r.done); }
    finally { this.inIsr = save; this.ln = saveLn; }
  },
  stopAll: function (why) { this.tasks = []; this.ended = true; if (why) this.endReason = why; },
  run: function (targetT, wallDeadline) {
    if (this.ended) return;
    var guard = 0, now = typeof performance !== "undefined" ? function () { return performance.now(); } : function () { return Date.now(); };
    for (;;) {
      this.runTimers();
      if (!this.tasks.length) { if (!this.ended) this.stopAll(); break; }
      var best = null, i, tk;
      for (i = 0; i < this.tasks.length; i++) { tk = this.tasks[i]; if (!best || tk.wake < best.wake || (tk.wake === best.wake && tk.seq < best.seq)) best = tk; }
      var nt = this.nextTimer();
      if (best.wake > this.t) {
        var to = Math.min(best.wake, nt, targetT);
        if (to > this.t) this.t = to;
        if (nt <= this.t) continue;
        if (best.wake > this.t) break;
      }
      if (this.t >= targetT && best.wake >= targetT && guard > 0) break;
      var ya = Math.min(targetT, nt), others = false;
      for (i = 0; i < this.tasks.length; i++) { tk = this.tasks[i]; if (tk !== best) { if (tk.wake <= this.t) others = true; else ya = Math.min(ya, tk.wake); } }
      if (others) ya = Math.min(ya, this.t + 2000);
      if (ya <= this.t) ya = this.t + 1;
      this.ya = ya; this.cur = best; best.seq = this.taskSeq++;
      var r;
      if (best.ln !== undefined) this.ln = best.ln;
      try { if (best.thr) { var thx = best.thr; best.thr = null; r = best.gen.throw(thx); } else r = best.gen.next(); }
      catch (e) { this.cur = null; this.handleError(e, best); if (this.ended) break; continue; }
      this.cur = null; best.ln = this.ln;
      if (r.done) {
        this.tasks.splice(this.tasks.indexOf(best), 1);
        if (best.main) { this.stopAll(this.board === "pi" ? "finished" : "finished"); break; }
      } else if (r.value !== 1) best.wake = this.t;
      if (++guard % 64 === 0 && now() > wallDeadline) break;
      if (this.t >= targetT && !this.tasks.some(function (x) { return x.wake < targetT; })) { this.runTimers(); break; }
    }
  },
  handleError: function (e, task) {
    if (this.pyError && this.pyError(e, task)) return;
    if (e instanceof SimError) { this.error = e; }
    else if (e instanceof RangeError && /call stack/i.test(e.message)) this.error = new SimError("too many nested function calls (a function that calls itself without stopping?)", this.ln, "runtime");
    else this.error = new SimError("internal error: " + (e && e.message || e), this.ln, "runtime");
    this.stopAll("error");
  },

  /* ---- Arduino core */
  checkPin: function (p, what) {
    if (this.board === "uno" && !(p >= 0 && p <= 19)) this.fail(what + ": pin " + p + " does not exist on the Uno (D0 to D13, A0 to A5)");
    var st = this.pin(p); st.used = true; return st;
  },
  pinMode: function (p, m) {
    var st = this.checkPin(p, "pinMode");
    if (p === 0 || p === 1) this.warnOnce("rx" + p, "D" + p + " is used by Serial (USB); avoid it for parts");
    st.mode = m === 1 ? "out" : "in"; st.pull = m === 2 ? "up" : 0; st.pwm = null; st.weak = false;
    if (st.mode === "out") st.out = st.out || 0;
    this.notifyOut(p);
  },
  dw: function (p, v) {
    var st = this.checkPin(p, "digitalWrite"); v = v ? 1 : 0;
    if (st.mode !== "out") {
      st.pull = v ? "up" : 0; st.weak = !!v;
      if (v && this.byPin[p] && this.byPin[p].some(function (x) { return DEVICES[x.dev.kind].output; }))
        this.warnOnce("nomode" + p, "digitalWrite(" + pinName(this.board, p) + ") without pinMode(" + pinName(this.board, p) + ", OUTPUT): the pin is still an input, so it only turns on its weak pull-up and the part barely works");
    } else st.out = v;
    st.pwm = null;
    if (st.tone) { st.tone = 0; }
    this.pinFlow(p, "out", v ? "HIGH" : "LOW");
    this.notifyOut(p);
  },
  dr: function (p) {
    var st = this.checkPin(p, "digitalRead");
    var v = this.level(p);
    if (v === null) {
      this.warnOnce("float" + p, pinName(this.board, p) + " is floating: nothing pulls it HIGH or LOW, so digitalRead() gives random values. Use INPUT_PULLUP or a pull-down resistor.");
      v = this.rng.next() < 0.5 ? 1 : 0;
    }
    if (st.mode === null && this.board === "uno") st.mode = "in";
    this.pinFlow(p, "in", v ? "HIGH" : "LOW");
    return v;
  },
  ar: function (p) {
    if (p >= 0 && p <= 5) p += 14;
    if (this.board === "uno" && (p < 14 || p > 19)) this.fail("analogRead(" + p + "): only A0 to A5 can read voltages");
    var st = this.checkPin(p, "analogRead");
    var list = this.byPin[p], v = null;
    if (list) for (var i = 0; i < list.length; i++) { var k = DEVICES[list[i].dev.kind]; if (k.analog) v = k.analog(list[i].dev, list[i].role, this); }
    if (v === null) { this.warnOnce("afloat" + p, pinName(this.board, p) + " has nothing connected, so analogRead() gives noise"); v = 200 + Math.floor(this.rng.next() * 300); }
    v = Math.max(0, Math.min(1023, Math.round(v)));
    st.analog = v;
    this.pinFlow(p, "in", String(v));
    this.t += 100; // an ADC conversion takes about 0.1 ms
    return v;
  },
  aw: function (p, v) {
    var st = this.checkPin(p, "analogWrite");
    v = Math.max(0, Math.min(255, v | 0));
    st.mode = "out"; st.pull = 0; st.tone = 0;
    if (!UNO_PWM[p]) {
      this.warnOnce("nopwm" + p, "D" + p + " has no PWM, so analogWrite() can only switch it fully on (128 or more) or off. PWM pins are 3, 5, 6, 9, 10 and 11.");
      st.pwm = null; st.out = v >= 128 ? 1 : 0;
    } else if (v === 0) { st.pwm = null; st.out = 0; }
    else if (v === 255) { st.pwm = null; st.out = 1; }
    else { st.pwm = v / 255; st.out = 1; }
    st.pwmRaw = v;
    this.pinFlow(p, "out", "PWM " + v);
    this.notifyOut(p);
  },
  delay: function* (ms) { yield* this.sleepUs(ms * 1000); },
  delayUs: function* (us) { if (us < 3) { this.t += us; return; } yield* this.sleepUs(us); },
  waitChange: function* (lim) {
    var nt = Math.min(this.nextTimer(), lim);
    if (nt <= this.t) nt = this.t + 1;
    yield* this.sleepUntil(nt);
    return this.t < lim;
  },
  pulseIn: function* (p, state, timeout) {
    this.checkPin(p, "pulseIn"); state = state ? 1 : 0;
    if (timeout === undefined) timeout = 1000000;
    var lim = this.t + timeout, self = this;
    function lv() { var v = self.level(p); return v === null ? 0 : v; }
    while (lv() === state) if (!(yield* this.waitChange(lim))) return 0;
    while (lv() !== state) if (!(yield* this.waitChange(lim))) { this.pinFlow(p, "in", "no pulse"); return 0; }
    var start = this.t;
    while (lv() === state) if (!(yield* this.waitChange(lim))) { this.pinFlow(p, "in", "no pulse"); return 0; }
    var d = Math.round(this.t - start);
    this.pinFlow(p, "in", "pulse " + d + " µs");
    return d >>> 0;
  },
  tone: function (p, f, dur) {
    var st = this.checkPin(p, "tone");
    if (f < 31) { this.warnOnce("tonelow", "tone() cannot play below 31 Hz"); f = 31; }
    st.mode = "out"; st.tone = f; st.pwm = 0.5; st.out = 1;
    if (st.toneTimer) { this.cancel(st.toneTimer); st.toneTimer = null; }
    var self = this;
    if (dur) st.toneTimer = this.at2(this.t + dur * 1000, function () { st.tone = 0; st.pwm = null; st.out = 0; st.toneTimer = null; self.notifyOut(p); });
    this.pinFlow(p, "out", f + " Hz");
    this.notifyOut(p);
  },
  noTone: function (p) {
    var st = this.checkPin(p, "noTone");
    if (st.toneTimer) { this.cancel(st.toneTimer); st.toneTimer = null; }
    st.tone = 0; st.pwm = null; st.out = 0;
    this.pinFlow(p, "out", "silent");
    this.notifyOut(p);
  },
  pinToInt: function (p) { return p === 2 ? 0 : p === 3 ? 1 : -1; },
  attachInterrupt: function (n, fn, mode) {
    if (n !== 0 && n !== 1) { this.warnOnce("int" + n, "attachInterrupt(" + n + "): the Uno has only interrupts 0 (pin D2) and 1 (pin D3)"); return; }
    var p = n === 0 ? 2 : 3; this.isr[p] = { fn: fn, mode: mode };
    var st = this.pin(p); st.used = true; if (st.last === null) { var lv = this.level(p); st.last = lv === null ? 0 : lv; }
  },
  detachInterrupt: function (n) { delete this.isr[n === 0 ? 2 : 3]; },
  noInterrupts: function () { this.irqOn = false; },
  interrupts: function () {
    this.irqOn = true;
    var pend = this.irqPending; this.irqPending = [];
    for (var i = 0; i < pend.length; i++) this.runIsr(pend[i]);
  },
  newObj: function (cls, args, line) {
    var L = LIBS[cls]; if (!L) this.fail("the " + cls + " library is not available in this simulator");
    return new L(this, args, line);
  },

  /* ---- running a C sketch */
  loadC: function (src) {
    var c = compileC(src);
    var prog = c.factory(this);
    var self = this;
    this.Serial = new SerialPort(this);
    this.spawn((function* () {
      yield* prog.init.call(self);
      yield* prog.setup();
      for (;;) { yield* prog.loop(); self.t += 6; if (self.t >= self.ya) yield 0; }
    })(), "main", true);
    return c;
  }
};

/* ---------------------------------------------------------------- Serial */
function SerialPort(sim) { this.sim = sim; }
SerialPort.prototype = {
  begin: function (baud) { this.sim.serialOn = true; this.sim.baud = baud; },
  end: function () { this.sim.serialOn = false; },
  out: function (s) {
    var sim = this.sim;
    if (!sim.serialOn) { sim.warnOnce("serialbegin", "Serial.begin(9600) was not called in setup(), so nothing reaches the Serial Monitor"); return 0; }
    sim.write(s); sim.flow("serial-out", "out", "usb", s.replace(/\r?\n$/, "") || "\\n", "serial");
    sim.t += s.length * (sim.baud ? 10e6 / sim.baud / 10 : 0) * 0.0; // writing is buffered: no wait
    return s.length;
  },
  print: function (p, a) { return this.out(arduinoText(p, a)); },
  println: function (p, a) { return this.out((p === "" ? "" : arduinoText(p, a)) + "\r\n"); },
  write: function (v) { return this.out(typeof v === "string" ? v : String.fromCharCode(v & 255)); },
  available: function () { return this.sim.serialIn.length; },
  read: function () { var b = this.sim.serialIn.shift(); if (b === undefined) return -1; this.sim.flow("serial-in", "in", "usb", JSON.stringify(String.fromCharCode(b)).slice(1, -1), "serial"); return b; },
  peek: function () { var b = this.sim.serialIn[0]; return b === undefined ? -1 : b; },
  flush: function () {},
  setTimeout: function () {},
  readString: function () { var s = ""; while (this.sim.serialIn.length) s += String.fromCharCode(this.sim.serialIn.shift()); if (s) this.sim.flow("serial-in", "in", "usb", s.trim(), "serial"); return s; },
  readStringUntil: function (ch) { var s = "", b; while ((b = this.sim.serialIn.shift()) !== undefined && b !== ch) s += String.fromCharCode(b); if (s) this.sim.flow("serial-in", "in", "usb", s, "serial"); return s; },
  parseInt: function () {
    var q = this.sim.serialIn, s = "";
    while (q.length && !/[-0-9]/.test(String.fromCharCode(q[0]))) q.shift();
    if (q.length && q[0] === 45) s += String.fromCharCode(q.shift());
    while (q.length && /[0-9]/.test(String.fromCharCode(q[0]))) s += String.fromCharCode(q.shift());
    return s && s !== "-" ? parseInt(s, 10) | 0 : 0;
  },
  parseFloat: function () { var s = "", q = this.sim.serialIn; while (q.length && !/[-0-9.]/.test(String.fromCharCode(q[0]))) q.shift(); while (q.length && /[-0-9.]/.test(String.fromCharCode(q[0]))) s += String.fromCharCode(q.shift()); return Math.fround(parseFloat(s) || 0); }
};

/* ---------------------------------------------------------------- Arduino libraries */
function findDev(sim, kind, test) {
  for (var i = 0; i < sim.devices.length; i++) { var d = sim.devices[i]; if (d.kind === kind && (!test || test(d))) return d; }
  return null;
}
function ServoLib(sim) { this.sim = sim; this.pin = -1; this.angle = 90; this.dev = null; }
ServoLib.prototype = {
  attach: function (p) {
    this.pin = p; this.dev = findDev(this.sim, "servo", function (d) { return d.pins.sig === p; });
    var st = this.sim.checkPin(p, "attach"); st.mode = "out"; st.servo = true;
    if (!this.dev) this.sim.warnOnce("servo" + p, "no servo is wired to " + pinName(this.sim.board, p) + " in this circuit");
    return 1;
  },
  write: function (a) {
    if (a >= 544) { this.writeMicroseconds(a); return; }
    a = Math.max(0, Math.min(180, a | 0)); this.angle = a;
    if (this.pin < 0) { this.sim.warnOnce("servoattach", "myServo.write() before myServo.attach(pin): the servo does not move"); return; }
    var st = this.sim.pin(this.pin); st.servoAngle = a;
    if (this.dev) DEVICES.servo.target(this.dev, a, this.sim);
    this.sim.pinFlow(this.pin, "out", a + "°");
  },
  writeMicroseconds: function (us) { this.write(Math.round((Math.max(544, Math.min(2400, us)) - 544) * 180 / (2400 - 544))); },
  read: function () { return this.angle; },
  attached: function () { return this.pin >= 0; },
  detach: function () { this.pin = -1; }
};
function LcdLib(sim, args) {
  this.sim = sim; this.args = args;
  var rs = args[0], e = args.length === 7 || args.length === 11 ? args[2] : args[1];
  this.dev = findDev(sim, "lcd", function (d) { return d.pins.rs === rs && d.pins.e === e; });
  if (!this.dev) {
    var any = findDev(sim, "lcd");
    sim.warnOnce("lcdpins", any ? "the LCD in this circuit has RS on " + pinName(sim.board, any.pins.rs) + " and E on " + pinName(sim.board, any.pins.e) + ", but the code says RS " + rs + ", E " + e + ": the display stays blank" : "there is no LCD in this circuit");
  }
  this.begun = false;
}
LcdLib.prototype = {
  d: function () { return this.dev; },
  begin: function (c, r) { this.begun = true; if (this.dev) DEVICES.lcd.reset(this.dev); },
  check: function () { if (!this.begun) this.sim.warnOnce("lcdbegin", "call lcd.begin(16, 2) in setup() before printing"); return this.dev && this.begun; },
  text: function (s) {
    if (!this.check()) return s.length;
    var lcd = this.dev; for (var i = 0; i < s.length; i++) DEVICES.lcd.put(lcd, s.charCodeAt(i));
    this.sim.flow("lcd-" + lcd.id, "out", lcd.pins.rs, JSON.stringify(s).slice(1, -1).replace(/\u00df|\u00b0/g, "°"), lcd.id);
    return s.length;
  },
  print: function (p, a) { return this.text(arduinoText(p, a)); },
  write: function (v) { return this.text(typeof v === "string" ? v : String.fromCharCode(v & 255)); },
  setCursor: function (c, r) { if (this.check()) DEVICES.lcd.goto(this.dev, c, r); },
  clear: function () { if (this.check()) { DEVICES.lcd.clear(this.dev); this.sim.flow("lcd-" + this.dev.id, "out", this.dev.pins.rs, "clear", this.dev.id); } this.sim.t += 1600; },
  home: function () { if (this.check()) DEVICES.lcd.goto(this.dev, 0, 0); },
  display: function () { if (this.dev) this.dev.st.on = true; }, noDisplay: function () { if (this.dev) this.dev.st.on = false; },
  cursor: function () {}, noCursor: function () {}, blink: function () {}, noBlink: function () {},
  scrollDisplayLeft: function () { if (this.dev) this.dev.st.shift = (this.dev.st.shift + 1) % 40; },
  scrollDisplayRight: function () { if (this.dev) this.dev.st.shift = (this.dev.st.shift + 39) % 40; },
  init: function () { this.begin(16, 2); }, backlight: function () {}, noBacklight: function () {}
};
function DhtLib(sim, args) {
  this.sim = sim; this.pin = args[0]; this.type = args[1];
  this.dev = findDev(sim, "dht", function (d) { return d.pins.data === args[0]; });
  if (!this.dev) sim.warnOnce("dhtpin", "no DHT sensor is wired to " + pinName(sim.board, args[0]) + " in this circuit");
  this.began = false; this.lastRead = -1e12; this.cache = null;
}
DhtLib.prototype = {
  begin: function () { this.began = true; var st = this.sim.pin(this.pin); st.used = true; st.mode = "in"; },
  read: function () {
    var sim = this.sim;
    if (!this.began) sim.warnOnce("dhtbegin", "call dht.begin() in setup() before reading");
    if (!this.dev) return null;
    if (sim.t - this.lastRead < 2000000 && this.cache) return this.cache;
    this.lastRead = sim.t; sim.t += 5000;
    var st = this.dev.st;
    if (st.fail || sim.t < 1000000) { this.cache = { t: NaN, h: NaN }; sim.pinFlow(this.pin, "in", "no reply (NaN)"); return this.cache; }
    this.cache = { t: st.temp, h: st.hum };
    sim.pinFlow(this.pin, "in", "40 bits: " + st.hum + "% " + st.temp + "°C");
    return this.cache;
  },
  readTemperature: function (f) { var r = this.read(); if (!r) return NaN; return Math.fround(f ? r.t * 1.8 + 32 : r.t); },
  readHumidity: function () { var r = this.read(); return r ? Math.fround(r.h) : NaN; },
  computeHeatIndex: function (t, h) { return Math.fround(t); }
};
var LIBS = { Servo: ServoLib, LiquidCrystal: LcdLib, LiquidCrystal_I2C: LcdLib, DHT: DhtLib };

/* ---------------------------------------------------------------- devices */
function ldrOhms(lux) { return Math.round(10000 * Math.pow(Math.max(lux, 0.1) / 10, -0.75)); }
function dsRaw(temp) { var r = Math.round(temp * 16); return r < 0 ? r + 65536 : r; }
function crc8(bytes) {
  var crc = 0;
  for (var i = 0; i < bytes.length; i++) { var b = bytes[i]; for (var j = 0; j < 8; j++) { var mix = (crc ^ b) & 1; crc >>= 1; if (mix) crc ^= 0x8C; b >>= 1; } }
  return crc;
}
var DEVICES = {
  led: { label: "LED", output: true },
  rgb: { label: "RGB LED", output: true },
  leds: { label: "LEDs", output: true },
  traffic: { label: "Traffic light", output: true },
  button: {
    label: "Push button", input: true,
    init: function (d, c) { d.st.pressed = false; d.st.raw = false; d.wiring = c.wiring || "gnd"; d.st.bounce = !!c.bounce; },
    level: function (d) { var on = d.st.raw; if (d.wiring === "vcc") return on ? 1 : (d.cfg.pulldown === false ? null : 0); return on ? 0 : null; },
    set: function (d, on) {
      var sim = d.sim; if (d.st.pressed === on) return; d.st.pressed = on;
      if (d.st.bounce) {
        var steps = [300, 700, 1300, 2100, 3000], cur = d.st.raw;
        steps.forEach(function (dt, i) { var v = i % 2 === 0 ? on : !on; if (i === steps.length - 1) v = on; sim.at2(sim.t + dt, function () { d.st.raw = v; sim.levelChanged(d.pins.s); }); });
        d.st.raw = on; sim.levelChanged(d.pins.s);
      } else { d.st.raw = on; sim.levelChanged(d.pins.s); }
    }
  },
  switch: {
    label: "Toggle switch", input: true,
    init: function (d, c) { d.st.on = !!c.on; d.wiring = c.wiring || "gnd"; },
    level: function (d) { if (d.wiring === "vcc") return d.st.on ? 1 : 0; return d.st.on ? 0 : null; },
    set: function (d, on) { d.st.on = on; d.sim.levelChanged(d.pins.s); }
  },
  pot: {
    label: "Potentiometer", input: true,
    init: function (d, c) { d.st.v = c.value !== undefined ? c.value : 512; },
    analog: function (d) { return d.st.v; },
    set: function (d, v) { d.st.v = v; }
  },
  ldr: {
    label: "Light sensor (LDR)", input: true,
    init: function (d, c) { d.st.lux = c.lux || 300; d.wiring = c.wiring || "ldrTop"; d.fixed = c.fixed || 10000; },
    volts: function (d) { var r = ldrOhms(d.st.lux), f = d.fixed; return d.wiring === "ldrTop" ? 5 * f / (f + r) : 5 * r / (f + r); },
    analog: function (d) { return DEVICES.ldr.volts(d) / 5 * 1023; },
    set: function (d, lux) { d.st.lux = lux; }
  },
  lm35: {
    label: "LM35 temperature sensor", input: true,
    init: function (d, c) { d.st.temp = c.temp !== undefined ? c.temp : 25; },
    analog: function (d) { return d.st.temp * 0.01 / 5 * 1024; },
    set: function (d, v) { d.st.temp = v; }
  },
  dht: {
    label: "DHT11 sensor", input: true,
    init: function (d, c) { d.st.temp = c.temp !== undefined ? c.temp : 27; d.st.hum = c.hum !== undefined ? c.hum : 61; d.st.fail = false; },
    set: function (d, k, v) { d.st[k] = v; }
  },
  ds18b20: {
    label: "DS18B20 1-Wire sensor", input: true,
    init: function (d, c) { d.st.temp = c.temp !== undefined ? c.temp : 23.125; d.st.crcFail = false; d.addr = c.addr || "28-0316a2797aff"; },
    text: function (d) {
      var raw = dsRaw(d.st.temp), b = [raw & 255, raw >> 8, 0x4b, 0x46, 0x7f, 0xff, 0x0c, 0x10];
      var crc = crc8(b); var hex = b.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(" ");
      var bad = d.st.crcFail, shown = bad ? (crc ^ 0x5a) : crc;
      var tval = Math.round((raw >= 32768 ? raw - 65536 : raw) * 62.5);
      return hex + " " + ("0" + shown.toString(16)).slice(-2) + " : crc=" + ("0" + shown.toString(16)).slice(-2) + " " + (bad ? "NO" : "YES") + "\n" +
        hex + " " + ("0" + shown.toString(16)).slice(-2) + " t=" + tval + "\n";
    },
    set: function (d, k, v) { d.st[k] = v; }
  },
  pir: {
    label: "PIR motion sensor", input: true,
    init: function (d, c) { d.st.high = false; d.st.hold = false; d.st.until = 0; d.holdUs = (c.holdS || 3) * 1e6; d.timer = null; },
    level: function (d) { return d.st.high ? 1 : 0; },
    trigger: function (d) {
      var sim = d.sim; d.st.until = sim.t + d.holdUs;
      if (!d.st.high) { d.st.high = true; sim.levelChanged(d.pins.out); }
      if (d.timer) sim.cancel(d.timer);
      d.timer = sim.at2(d.st.until, function () { d.timer = null; if (!d.st.hold) { d.st.high = false; sim.levelChanged(d.pins.out); } });
    },
    setHold: function (d, on) { d.st.hold = on; if (on) DEVICES.pir.trigger(d); else if (d.st.high && !d.timer) { d.st.high = false; d.sim.levelChanged(d.pins.out); } }
  },
  hcsr04: {
    label: "HC-SR04 ultrasonic sensor", input: true,
    init: function (d, c) { d.st.cm = c.cm !== undefined ? c.cm : 50; d.st.echo = 0; d.st.trigRise = -1; d.st.busy = false; d.maxCm = 400; },
    level: function (d, role) { return role === "echo" ? d.st.echo : null; },
    onPin: function (d, role, sim) {
      if (role !== "trig") return;
      var lv = sim.drive(d.pins.trig) >= 0.5 ? 1 : 0;
      if (lv && d.st.trigRise < 0) d.st.trigRise = sim.t;
      else if (!lv && d.st.trigRise >= 0) {
        var w = sim.t - d.st.trigRise; d.st.trigRise = -1;
        if (w < 8) { sim.warnOnce("trig", "the TRIG pulse was only " + Math.round(w) + " µs; the HC-SR04 needs at least 10 µs"); return; }
        if (d.st.busy) return;
        d.st.busy = true;
        var cm = d.st.cm, dur = cm > d.maxCm ? 38000 : cm * 2 / 0.0343, t0 = sim.t + 460;
        sim.pinFlow(d.pins.trig, "out", "10 µs pulse");
        sim.at2(t0, function () { d.st.echo = 1; sim.levelChanged(d.pins.echo); });
        sim.at2(t0 + dur, function () { d.st.echo = 0; d.st.busy = false; sim.levelChanged(d.pins.echo); });
      }
    },
    set: function (d, cm) { d.st.cm = cm; }
  },
  flow: {
    label: "Water flow sensor", input: true,
    init: function (d, c) { d.st.lpm = c.lpm || 0; d.st.lv = 1; d.ppl = c.ppl || 4.5; d.timer = null; d.st.pulses = 0; DEVICES.flow.schedule(d); },
    level: function (d) { return d.st.lv; },
    schedule: function (d) {
      var sim = d.sim; if (d.timer) { sim.cancel(d.timer); d.timer = null; }
      if (!(d.st.lpm > 0)) return;
      var half = 1e6 / (d.st.lpm * d.ppl) / 2;
      d.timer = sim.at2(sim.t + half, function () {
        d.timer = null; d.st.lv = d.st.lv ? 0 : 1; if (!d.st.lv) d.st.pulses++;
        sim.levelChanged(d.pins.sig);
        if (!d.st.lv && d.st.pulses % 5 === 0) sim.pinFlow(d.pins.sig, "in", "pulse " + d.st.pulses);
        DEVICES.flow.schedule(d);
      });
    },
    set: function (d, lpm) { d.st.lpm = lpm; DEVICES.flow.schedule(d); }
  },
  servo: {
    label: "Servo motor", output: true,
    init: function (d) { d.st.angle = 90; d.st.target = 90; d.st.t = 0; },
    target: function (d, a, sim) { DEVICES.servo.pos(d, sim); d.st.target = a; },
    pos: function (d, sim) {  /* moves at about 60 degrees per 0.15 s */
      var dt = (sim.t - d.st.t) / 1e6, max = dt * 400; d.st.t = sim.t;
      var diff = d.st.target - d.st.angle;
      d.st.angle += Math.abs(diff) <= max ? diff : (diff > 0 ? max : -max);
      return d.st.angle;
    }
  },
  buzzer: {
    label: "Buzzer", output: true,
    init: function (d, c) { d.type = c.type || "active"; d.st.lastRise = -1; d.st.freq = 0; d.st.edgeT = -1e12; },
    onPin: function (d, role, sim) {
      var st = sim.pins[d.pins.p]; if (!st) return;
      if (st.tone) { d.st.freq = st.tone; return; }
      var lv = st.mode === "out" && st.out && st.pwm === null ? 1 : 0;
      if (lv && !d.st.lv) { if (d.st.lastRise >= 0 && sim.t - d.st.lastRise < 60000) d.st.freq = 1e6 / (sim.t - d.st.lastRise); d.st.lastRise = sim.t; d.st.edgeT = sim.t; }
      d.st.lv = lv;
    },
    /* what the buzzer does now: {on, freq} */
    sound: function (d, sim) {
      var st = sim.pins[d.pins.p] || {};
      if (st.tone) return { on: true, freq: st.tone };
      if (st.pwm && st.pwmRaw) return { on: true, freq: st.pwmFreq || 490, pwm: true };
      if (sim.t - d.st.edgeT < 40000 && d.st.freq > 20) return { on: true, freq: Math.round(d.st.freq) };
      if (d.type === "active" && sim.drive(d.pins.p) >= 0.5) return { on: true, freq: 2300 };
      return { on: false, freq: 0 };
    }
  },
  relay: { label: "Relay module", output: true, init: function (d, c) { d.load = c.load || "lamp"; d.st.clicks = 0; d.st.on = false; },
    onPin: function (d, role, sim) { var on = sim.drive(d.pins.in) >= 0.5; if (on !== d.st.on) { d.st.on = on; d.st.clicks++; } } },
  lcd: {
    label: "16x2 LCD", output: true,
    init: function (d, c) { d.cols = c.cols || 16; d.rows = c.rows || 2; DEVICES.lcd.reset(d); d.st.on = true; },
    reset: function (d) { d.st.ram = [[], []]; for (var r = 0; r < 2; r++) for (var i = 0; i < 40; i++) d.st.ram[r][i] = 32; d.st.r = 0; d.st.c = 0; d.st.shift = 0; d.st.on = true; },
    clear: function (d) { DEVICES.lcd.reset(d); },
    goto: function (d, c, r) { d.st.r = Math.max(0, Math.min(1, r)); d.st.c = Math.max(0, Math.min(39, c)); },
    put: function (d, code) {
      d.st.ram[d.st.r][d.st.c] = code;
      d.st.c++; if (d.st.c >= 40) { d.st.c = 0; d.st.r = d.st.r ? 0 : 1; }
    },
    lines: function (d) {
      var out = [];
      for (var r = 0; r < d.rows; r++) { var s = ""; for (var i = 0; i < d.cols; i++) { var ch = d.st.ram[r][(i + d.st.shift) % 40]; s += ch === 223 ? "°" : ch < 32 || ch > 126 && ch !== 176 ? (ch === 176 ? "°" : "\u2588") : String.fromCharCode(ch); } out.push(s); }
      return out;
    }
  },
  l293d: {
    label: "L293D motor driver + DC motor", output: true,
    state: function (d, sim) {
      var en = sim.drive(d.pins.en), a = sim.drive(d.pins.in1) >= 0.5, b = sim.drive(d.pins.in2) >= 0.5;
      var dir = a && !b ? 1 : !a && b ? -1 : 0;
      return { en: en, dir: dir, brake: a === b && en > 0, power: dir * en };
    }
  },
  dcmotor: { label: "DC motor (transistor)", output: true, state: function (d, sim) { var x = sim.drive(d.pins.gate); return { en: x, dir: x > 0 ? 1 : 0, power: x }; } },
  stepper: {
    label: "Stepper motor", output: true,
    init: function (d, c) { d.st.pos = 0; d.st.phase = -1; d.steps = c.steps || 200; },
    onPin: function (d, role, sim) {
      var on = ["a", "b", "c", "d"].map(function (k) { return sim.drive(d.pins[k]) >= 0.5 ? 1 : 0; });
      var key = on.join(""), PH = { "1000": 0, "1100": 1, "0100": 2, "0110": 3, "0010": 4, "0011": 5, "0001": 6, "1001": 7 };
      var ph = PH[key]; d.st.coils = key;
      if (ph === undefined) return;
      if (d.st.phase >= 0) {
        var delta = ((ph - d.st.phase) % 8 + 8) % 8;
        if (delta === 4) { sim.warnOnce("stepjump", "the stepper coils jumped to the opposite side, so the rotor cannot tell which way to turn"); }
        else d.st.pos += (delta > 4 ? delta - 8 : delta) / 2;
      }
      d.st.phase = ph;
    }
  },
  phone: { label: "Phone (Bluetooth)", input: true, init: function (d) { d.st.connected = false; d.st.inbox = []; d.st.log = []; d.st.paired = true; } }
};

/* IoT simulator: Python 3 subset for the Raspberry Pi labs.
   Source -> tokens (with INDENT/DEDENT) -> AST -> JavaScript generator functions on the shared runtime. */
"use strict";

var SUPPORTED_PY = "Python 3 statements (if, for, while, def, lambda, try/except/finally, with, global, import), " +
  "int, float, str, bytes, list, tuple, dict and set, comprehensions, f-strings and % formatting; modules RPi.GPIO, gpiozero, " +
  "time, datetime, signal, adafruit_dht, board, RPLCD, glob, csv, statistics, math, random, json, os, threading, socket (Bluetooth) and open(). No classes.";

/* ---------------------------------------------------------------- tokenizer */
var PY_KW = { False: 1, None: 1, True: 1, and: 1, as: 1, assert: 1, async: 1, await: 1, break: 1, class: 1, continue: 1, def: 1, del: 1,
  elif: 1, else: 1, except: 1, finally: 1, for: 1, from: 1, global: 1, if: 1, import: 1, in: 1, is: 1, lambda: 1, nonlocal: 1, not: 1,
  or: 1, pass: 1, raise: 1, return: 1, try: 1, while: 1, with: 1, yield: 1 };
var PY_OPS = ["**=", "//=", ">>=", "<<=", "...", "->", "**", "//", "<<", ">>", "<=", ">=", "==", "!=", "+=", "-=", "*=", "/=", "%=", "&=",
  "|=", "^=", ":=", "+", "-", "*", "/", "%", "@", "<", ">", "&", "|", "^", "~", "(", ")", "[", "]", "{", "}", ",", ":", ".", ";", "="];

function pyErr(msg, line, kind) { return new SimError(msg, line, kind || "syntax"); }

function pyLex(src) {
  var toks = [], i = 0, n = src.length, line = 1, indents = [0], depth = 0, atStart = true;
  src = src.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
  n = src.length;
  function push(t, v, extra) { var o = { t: t, v: v, line: line }; if (extra) for (var k in extra) o[k] = extra[k]; toks.push(o); return o; }
  while (i < n) {
    if (atStart && depth === 0) {
      var col = 0, j = i;
      while (j < n && src[j] === " ") { col++; j++; }
      if (j >= n) break;
      if (src[j] === "\n" || src[j] === "#") {
        while (j < n && src[j] !== "\n") j++;
        i = j + 1; line++; continue;
      }
      i = j; atStart = false;
      if (col > indents[indents.length - 1]) { indents.push(col); push("INDENT", ""); }
      else {
        while (col < indents[indents.length - 1]) { indents.pop(); push("DEDENT", ""); }
        if (col !== indents[indents.length - 1]) throw pyErr("IndentationError: unindent does not match any outer indentation level", line);
      }
    }
    var c = src[i];
    if (c === "\n") { if (depth === 0) { push("NEWLINE", ""); atStart = true; } i++; line++; continue; }
    if (c === " ") { i++; continue; }
    if (c === "#") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "\\" && src[i + 1] === "\n") { i += 2; line++; continue; }
    var m = /^([rRbBfFuU]{0,2})('''|"""|'|")/.exec(src.slice(i, i + 5));
    if (m && (m[1] === "" || /^[A-Za-z]+$/.test(m[1])) && (!m[1] || !/\w/.test(src[i - 1] || ""))) {
      var pre = m[1].toLowerCase(), q = m[2], startLine = line;
      if (pre && !/^(r|b|f|u|rb|br|fr|rf)$/.test(pre)) { /* not a string prefix: fall through to name */ }
      else {
        i += pre.length + q.length;
        var raw = pre.indexOf("r") >= 0, s = "", closed = false;
        while (i < n) {
          if (src.substr(i, q.length) === q) { i += q.length; closed = true; break; }
          var ch = src[i];
          if (ch === "\n") { if (q.length === 1) throw pyErr("SyntaxError: unterminated string literal", line); line++; s += ch; i++; continue; }
          if (ch === "\\" && !raw) {
            var e = src[i + 1], map = { n: "\n", t: "\t", r: "\r", "0": "\0", "\\": "\\", "'": "'", '"': '"', a: "\x07", b: "\b", f: "\f", v: "\v" };
            if (e === "\n") { i += 2; line++; continue; }
            if (e === "x") { s += String.fromCharCode(parseInt(src.substr(i + 2, 2), 16)); i += 4; continue; }
            if (e === "u" && pre.indexOf("b") < 0) { s += String.fromCharCode(parseInt(src.substr(i + 2, 4), 16)); i += 6; continue; }
            if (map[e] !== undefined) { s += map[e]; i += 2; continue; }
            s += "\\"; i++; continue;
          }
          if (ch === "\\" && raw) { s += ch + (src[i + 1] || ""); i += 2; continue; }
          s += ch; i++;
        }
        if (!closed) throw pyErr("SyntaxError: unterminated string literal", startLine);
        var kind = pre.indexOf("b") >= 0 ? "bytes" : pre.indexOf("f") >= 0 ? "fstr" : "str";
        push("STR", s, { kind: kind, line: startLine });
        continue;
      }
    }
    if (/[A-Za-z_\u00c0-\uffff]/.test(c)) {
      var st = i; while (i < n && /[\w\u00c0-\uffff]/.test(src[i])) i++;
      push("NAME", src.slice(st, i)); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1]))) {
      var mm = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.?\d*(?:[eE][+-]?\d+)?)j?/.exec(src.slice(i));
      var txt = mm[0]; i += txt.length;
      var clean = txt.replace(/_/g, "");
      if (/^0[xX]/.test(clean)) push("NUM", parseInt(clean.slice(2), 16), { isInt: true });
      else if (/^0[bB]/.test(clean)) push("NUM", parseInt(clean.slice(2), 2), { isInt: true });
      else if (/^0[oO]/.test(clean)) push("NUM", parseInt(clean.slice(2), 8), { isInt: true });
      else if (/[.eE]/.test(clean)) push("NUM", parseFloat(clean), { isInt: false });
      else push("NUM", parseInt(clean, 10), { isInt: true });
      continue;
    }
    var op = null;
    for (var k = 0; k < PY_OPS.length; k++) if (src.substr(i, PY_OPS[k].length) === PY_OPS[k]) { op = PY_OPS[k]; break; }
    if (!op) {
      if (c === "!") throw pyErr("SyntaxError: invalid syntax ('!' is not Python: use 'not' or '!=')", line);
      throw pyErr("SyntaxError: invalid character '" + c + "'", line);
    }
    if (op === "(" || op === "[" || op === "{") depth++;
    if (op === ")" || op === "]" || op === "}") depth = Math.max(0, depth - 1);
    push("OP", op); i += op.length;
  }
  if (toks.length && toks[toks.length - 1].t !== "NEWLINE") push("NEWLINE", "");
  while (indents.length > 1) { indents.pop(); push("DEDENT", ""); }
  push("EOF", "");
  return toks;
}

/* ---------------------------------------------------------------- parser */
function PyParser(toks) { this.toks = toks; this.p = 0; }
PyParser.prototype = {
  peek: function (o) { return this.toks[this.p + (o || 0)]; },
  next: function () { return this.toks[this.p++]; },
  isOp: function (v, o) { var t = this.peek(o); return t.t === "OP" && t.v === v; },
  isKw: function (v, o) { var t = this.peek(o); return t.t === "NAME" && t.v === v; },
  eatOp: function (v) { if (this.isOp(v)) { this.p++; return true; } return false; },
  eatKw: function (v) { if (this.isKw(v)) { this.p++; return true; } return false; },
  err: function (m, t) { throw pyErr("SyntaxError: " + m, (t || this.peek()).line); },
  expectOp: function (v, why) {
    if (!this.eatOp(v)) {
      var t = this.peek();
      if (v === ":" && t.t === "OP" && t.v === "=") this.err("invalid syntax. Maybe you meant '==' instead of '='?");
      if (v === ":" ) this.err("expected ':'" + (why ? " " + why : ""));
      if (v === ")" || v === "]" || v === "}") this.err("'" + this.openFor(v) + "' was never closed");
      this.err("invalid syntax" + (t.t === "NEWLINE" ? " (the line ends too early)" : " near '" + (t.v || t.t) + "'"));
    }
  },
  openFor: function (v) { return v === ")" ? "(" : v === "]" ? "[" : "{"; },
  name: function () { var t = this.peek(); if (t.t !== "NAME" || PY_KW[t.v]) this.err("invalid syntax: expected a name, found '" + (t.v || t.t) + "'"); this.p++; return t.v; },
  newline: function () { var t = this.peek(); if (t.t === "NEWLINE") { this.p++; return; } if (t.t === "EOF") return; this.err("invalid syntax near '" + t.v + "'"); },
  module: function () { var body = []; while (this.peek().t !== "EOF") { if (this.peek().t === "NEWLINE") { this.p++; continue; } body.push.apply(body, this.stmt()); } return body; },
  block: function () {
    var t = this.peek();
    if (t.t !== "NEWLINE") { var s = this.simple(); return s; }
    this.p++;
    if (this.peek().t !== "INDENT") throw pyErr("IndentationError: expected an indented block", this.peek().line);
    this.p++; var body = [];
    while (this.peek().t !== "DEDENT" && this.peek().t !== "EOF") { if (this.peek().t === "NEWLINE") { this.p++; continue; } body.push.apply(body, this.stmt()); }
    if (this.peek().t === "DEDENT") this.p++;
    return body;
  },
  stmt: function () {
    var t = this.peek(), line = t.line;
    if (t.t === "INDENT") throw pyErr("IndentationError: unexpected indent", line);
    if (t.t === "NAME") {
      switch (t.v) {
        case "if": {
          this.p++; var c = this.test(); this.expectOp(":", "after the if condition"); var body = this.block(), node = { k: "if", c: c, body: body, orelse: [], line: line }, cur = node;
          for (;;) {
            if (this.isKw("elif")) { var l2 = this.next().line; var c2 = this.test(); this.expectOp(":", "after the elif condition"); var nn = { k: "if", c: c2, body: this.block(), orelse: [], line: l2 }; cur.orelse = [nn]; cur = nn; continue; }
            if (this.isKw("else")) { this.p++; this.expectOp(":", "after else"); cur.orelse = this.block(); }
            break;
          }
          return [node];
        }
        case "while": { this.p++; var wc = this.test(); this.expectOp(":", "after the while condition"); var wb = this.block(), we = []; if (this.eatKw("else")) { this.expectOp(":"); we = this.block(); } return [{ k: "while", c: wc, body: wb, orelse: we, line: line }]; }
        case "for": {
          this.p++; var tg = this.targetList(); if (!this.eatKw("in")) this.err("expected 'in' in the for loop");
          var it = this.testList(); this.expectOp(":", "after the for loop header"); var fb = this.block(), fe = [];
          if (this.eatKw("else")) { this.expectOp(":"); fe = this.block(); }
          return [{ k: "for", target: tg, iter: it, body: fb, orelse: fe, line: line }];
        }
        case "try": {
          this.p++; this.expectOp(":", "after try"); var tb = this.block(), handlers = [], orelse = [], fin = null;
          while (this.isKw("except")) {
            var hl = this.next().line, ty = null, nm = null;
            if (!this.isOp(":")) { ty = this.test(); if (this.eatKw("as")) nm = this.name(); else if (this.eatOp(",")) this.err("use 'except (A, B):' or 'except A as e:'"); }
            this.expectOp(":", "after except"); handlers.push({ type: ty, name: nm, body: this.block(), line: hl });
          }
          if (this.eatKw("else")) { this.expectOp(":"); orelse = this.block(); }
          if (this.eatKw("finally")) { this.expectOp(":"); fin = this.block(); }
          if (!handlers.length && !fin) this.err("try needs an except or a finally block");
          return [{ k: "try", body: tb, handlers: handlers, orelse: orelse, fin: fin, line: line }];
        }
        case "with": {
          this.p++; var items = [];
          do { var ce = this.test(), as = null; if (this.eatKw("as")) as = this.targetAtom(); items.push({ e: ce, as: as }); } while (this.eatOp(","));
          this.expectOp(":", "after with"); var wbody = this.block();
          for (var w = items.length - 1; w >= 0; w--) wbody = [{ k: "with", e: items[w].e, as: items[w].as, body: wbody, line: line }];
          return wbody;
        }
        case "def": {
          this.p++; var fname = this.name(); this.expectOp("("); var params = this.params(")"); this.expectOp(")");
          if (this.eatOp("->")) this.test();
          this.expectOp(":", "after the def line"); var db = this.block();
          return [{ k: "def", name: fname, params: params, body: db, line: line }];
        }
        case "class": throw pyErr("class definitions are not supported in this simulator", line, "unsupported");
        case "async": throw pyErr("async is not supported in this simulator", line, "unsupported");
      }
    }
    if (t.t === "OP" && t.v === "@") throw pyErr("decorators are not supported in this simulator", line, "unsupported");
    return this.simple();
  },
  params: function (close) {
    var ps = [];
    while (!this.isOp(close)) {
      if (this.eatOp("**")) { ps.push({ name: this.name(), kind: "kw" }); }
      else if (this.eatOp("*")) { if (this.isOp(",")) ps.push({ name: null, kind: "star" }); else ps.push({ name: this.name(), kind: "var" }); }
      else {
        var nm = this.name(), d = null;
        if (close === ")" && this.eatOp(":")) this.test();
        if (this.eatOp("=")) d = this.test();
        ps.push({ name: nm, def: d, kind: "pos" });
      }
      if (!this.eatOp(",")) break;
    }
    return ps;
  },
  simple: function () {
    var out = [];
    for (;;) { out.push(this.small()); if (!this.eatOp(";")) break; if (this.peek().t === "NEWLINE") break; }
    this.newline(); return out;
  },
  small: function () {
    var t = this.peek(), line = t.line;
    if (t.t === "NAME") {
      switch (t.v) {
        case "pass": this.p++; return { k: "pass", line: line };
        case "break": this.p++; return { k: "break", line: line };
        case "continue": this.p++; return { k: "continue", line: line };
        case "return": this.p++; return { k: "return", e: this.atEnd() ? null : this.testList(), line: line };
        case "raise": { this.p++; var e = null, cause = null; if (!this.atEnd()) { e = this.test(); if (this.eatKw("from")) cause = this.test(); } return { k: "raise", e: e, line: line }; }
        case "global": case "nonlocal": { this.p++; var names = [this.name()]; while (this.eatOp(",")) names.push(this.name()); return { k: t.v, names: names, line: line }; }
        case "del": { this.p++; var tg = [this.expr()]; while (this.eatOp(",")) tg.push(this.expr()); return { k: "del", targets: tg, line: line }; }
        case "assert": { this.p++; var ae = this.test(), am = null; if (this.eatOp(",")) am = this.test(); return { k: "assert", e: ae, msg: am, line: line }; }
        case "import": {
          this.p++; var items = [];
          do { var dn = this.dotted(), as = null; if (this.eatKw("as")) as = this.name(); items.push({ mod: dn, as: as }); } while (this.eatOp(","));
          return { k: "import", items: items, line: line };
        }
        case "from": {
          this.p++; var dots = ""; while (this.eatOp(".")) dots += ".";
          var mod = dots + (this.isKw("import") ? "" : this.dotted());
          if (!this.eatKw("import")) this.err("expected 'import' after 'from " + mod + "'");
          if (this.eatOp("*")) return { k: "from", mod: mod, star: true, line: line };
          var paren = this.eatOp("("), names = [];
          do { if (paren && this.isOp(")")) break; var nm = this.name(), as2 = null; if (this.eatKw("as")) as2 = this.name(); names.push({ name: nm, as: as2 }); } while (this.eatOp(","));
          if (paren) this.expectOp(")");
          return { k: "from", mod: mod, names: names, line: line };
        }
        case "yield": throw pyErr("yield (generator functions) is not supported in this simulator", line, "unsupported");
      }
    }
    var first = this.testListStar();
    var tt = this.peek();
    if (tt.t === "OP" && /^([+\-*/%&|^@]|\*\*|\/\/|<<|>>)=$/.test(tt.v)) {
      this.p++; var rhs = this.testList(); checkTarget(first, this, true);
      return { k: "aug", op: tt.v.slice(0, -1), target: first, e: rhs, line: line };
    }
    if (tt.t === "OP" && tt.v === ":" && first.k === "name") { this.p++; this.test(); if (this.eatOp("=")) return { k: "assign", targets: [first], e: this.testList(), line: line }; return { k: "pass", line: line }; }
    if (this.isOp("=")) {
      var targets = [first], val;
      while (this.eatOp("=")) { val = this.isKw("yield") ? this.err("yield is not supported") : this.testListStar(); targets.push(val); }
      val = targets.pop(); targets.forEach(function (x) { checkTarget(x, this); }, this);
      return { k: "assign", targets: targets, e: val, line: line };
    }
    return { k: "expr", e: first, line: line };
  },
  atEnd: function () { var t = this.peek(); return t.t === "NEWLINE" || t.t === "EOF" || (t.t === "OP" && t.v === ";"); },
  dotted: function () { var n = this.name(); while (this.isOp(".")) { this.p++; n += "." + this.name(); } return n; },
  targetList: function () {
    var line = this.peek().line, items = [this.targetAtom()], tuple = false;
    while (this.isOp(",")) { this.p++; tuple = true; if (this.isKw("in") || this.isOp("=")) break; items.push(this.targetAtom()); }
    return tuple ? { k: "tuple", items: items, line: line } : items[0];
  },
  targetAtom: function () { var e = this.orExpr(); checkTarget(e, this); return e; },
  testListStar: function () { return this.testList(true); },
  testList: function (star) {
    var line = this.peek().line, first = this.starOr(star);
    if (!this.isOp(",")) return first;
    var items = [first];
    while (this.eatOp(",")) { if (this.atEnd() || this.isOp("=") || this.isOp(")") || this.isOp(":") || this.peek().t === "OP" && /^[+\-*/%&|^]?=$/.test(this.peek().v)) break; items.push(this.starOr(star)); }
    return { k: "tuple", items: items, line: line };
  },
  starOr: function (star) { if (this.isOp("*")) { var l = this.next().line; return { k: "starred", e: this.orExpr(), line: l }; } return this.test(); },
  test: function () {
    var line = this.peek().line;
    if (this.isKw("lambda")) {
      this.p++; var params = this.params(":"); this.expectOp(":", "in the lambda"); var body = this.test();
      return { k: "lambda", params: params, body: body, line: line };
    }
    var a = this.orTest();
    if (this.isKw("if")) {
      this.p++; var c = this.orTest(); if (!this.eatKw("else")) this.err("expected 'else' in the conditional expression");
      return { k: "ifexp", c: c, a: a, b: this.test(), line: line };
    }
    return a;
  },
  orTest: function () { var a = this.andTest(); while (this.isKw("or")) { var l = this.next().line; a = { k: "bool", op: "or", a: a, b: this.andTest(), line: l }; } return a; },
  andTest: function () { var a = this.notTest(); while (this.isKw("and")) { var l = this.next().line; a = { k: "bool", op: "and", a: a, b: this.notTest(), line: l }; } return a; },
  notTest: function () { if (this.isKw("not")) { var l = this.next().line; return { k: "not", e: this.notTest(), line: l }; } return this.comparison(); },
  comparison: function () {
    var line = this.peek().line, a = this.orExpr(), ops = [], rest = [];
    for (;;) {
      var t = this.peek(), op = null;
      if (t.t === "OP" && /^(<|>|==|>=|<=|!=)$/.test(t.v)) { op = t.v; this.p++; }
      else if (this.isKw("in")) { op = "in"; this.p++; }
      else if (this.isKw("not") && this.isKw("in", 1)) { op = "not in"; this.p += 2; }
      else if (this.isKw("is")) { this.p++; op = this.eatKw("not") ? "is not" : "is"; }
      else break;
      ops.push(op); rest.push(this.orExpr());
    }
    if (!ops.length) return a;
    return { k: "cmp", first: a, ops: ops, rest: rest, line: line };
  },
  orExpr: function () { return this.binLevel(0); },
  binLevel: function (lvl) {
    var LV = [["|"], ["^"], ["&"], ["<<", ">>"], ["+", "-"], ["*", "/", "//", "%", "@"]];
    if (lvl >= LV.length) return this.factor();
    var a = this.binLevel(lvl + 1);
    for (;;) { var t = this.peek(); if (t.t === "OP" && LV[lvl].indexOf(t.v) >= 0) { this.p++; a = { k: "bin", op: t.v, a: a, b: this.binLevel(lvl + 1), line: t.line }; } else return a; }
  },
  factor: function () {
    var t = this.peek();
    if (t.t === "OP" && (t.v === "-" || t.v === "+" || t.v === "~")) { this.p++; return { k: "unary", op: t.v, e: this.factor(), line: t.line }; }
    return this.power();
  },
  power: function () {
    var a = this.atomExpr();
    if (this.isOp("**")) { var l = this.next().line; return { k: "bin", op: "**", a: a, b: this.factor(), line: l }; }
    return a;
  },
  atomExpr: function () {
    if (this.isKw("await")) this.err("await is not supported");
    var e = this.atom();
    for (;;) {
      var t = this.peek();
      if (t.t !== "OP") return e;
      if (t.v === "(") { this.p++; var a = this.callArgs(); this.expectOp(")"); e = { k: "call", f: e, args: a.args, kw: a.kw, line: t.line }; }
      else if (t.v === "[") { this.p++; var s = this.subscript(); this.expectOp("]"); e = { k: "sub", e: e, s: s, line: t.line }; }
      else if (t.v === ".") { this.p++; e = { k: "attr", e: e, name: this.name(), line: t.line }; }
      else return e;
    }
  },
  callArgs: function () {
    var args = [], kw = [];
    while (!this.isOp(")")) {
      var line = this.peek().line;
      if (this.eatOp("**")) kw.push({ name: null, e: this.test() });
      else if (this.eatOp("*")) args.push({ k: "starred", e: this.test(), line: line });
      else if (this.peek().t === "NAME" && this.isOp("=", 1)) { var n = this.name(); this.p++; kw.push({ name: n, e: this.test() }); }
      else {
        var e = this.test();
        if (this.isKw("for")) { e = this.compFor("gen", e, null, line); }
        else if (kw.length) this.err("positional argument follows keyword argument");
        args.push(e);
      }
      if (!this.eatOp(",")) break;
    }
    return { args: args, kw: kw };
  },
  subscript: function () {
    var line = this.peek().line, items = [];
    do {
      if (this.isOp("]")) break;
      var lo = null, hi = null, st = null, isSlice = false;
      if (!this.isOp(":")) lo = this.test();
      if (this.eatOp(":")) { isSlice = true; if (!this.isOp(":") && !this.isOp("]") && !this.isOp(",")) hi = this.test(); if (this.eatOp(":")) { if (!this.isOp("]") && !this.isOp(",")) st = this.test(); } }
      items.push(isSlice ? { k: "slice", lo: lo, hi: hi, st: st, line: line } : lo);
    } while (this.eatOp(","));
    return items.length === 1 ? items[0] : { k: "tuple", items: items, line: line };
  },
  compFor: function (kind, elt, val, line) {
    var gens = [];
    while (this.isKw("for")) {
      this.p++; var tg = this.targetList(); if (!this.eatKw("in")) this.err("expected 'in'");
      var it = this.orTest(), ifs = [];
      while (this.isKw("if")) { this.p++; ifs.push(this.orTestNoCond()); }
      gens.push({ target: tg, iter: it, ifs: ifs });
    }
    return { k: "comp", kind: kind, elt: elt, val: val, gens: gens, line: line };
  },
  orTestNoCond: function () { return this.orTest(); },
  atom: function () {
    var t = this.next(), line = t.line;
    if (t.t === "NUM") return { k: "num", v: t.v, isInt: t.isInt, line: line };
    if (t.t === "STR") {
      var parts = [t];
      while (this.peek().t === "STR") parts.push(this.next());
      var isBytes = parts[0].kind === "bytes";
      if (parts.some(function (p) { return (p.kind === "bytes") !== isBytes; })) this.err("cannot mix bytes and text strings");
      if (isBytes) return { k: "bytes", v: parts.map(function (p) { return p.v; }).join(""), line: line };
      if (parts.every(function (p) { return p.kind === "str"; })) return { k: "str", v: parts.map(function (p) { return p.v; }).join(""), line: line };
      var segs = [], self = this;
      parts.forEach(function (p) { if (p.kind === "fstr") segs.push.apply(segs, self.fstring(p.v, p.line)); else segs.push({ lit: p.v }); });
      return { k: "fstr", segs: segs, line: line };
    }
    if (t.t === "NAME") {
      if (t.v === "None") return { k: "const", v: "null", line: line };
      if (t.v === "True") return { k: "const", v: "true", line: line };
      if (t.v === "False") return { k: "const", v: "false", line: line };
      if (PY_KW[t.v]) { this.p--; this.err("invalid syntax near '" + t.v + "'"); }
      return { k: "name", id: t.v, line: line };
    }
    if (t.t === "OP") {
      if (t.v === "(") {
        if (this.eatOp(")")) return { k: "tuple", items: [], line: line };
        var first = this.starOr(true);
        if (this.isKw("for")) { var g = this.compFor("gen", first, null, line); this.expectOp(")"); return g; }
        if (this.eatOp(")")) return first.k === "starred" ? this.err("cannot use starred expression here") : { k: "paren", e: first, line: line };
        var items = [first];
        while (this.eatOp(",")) { if (this.isOp(")")) break; items.push(this.starOr(true)); }
        this.expectOp(")");
        return { k: "tuple", items: items, line: line };
      }
      if (t.v === "[") {
        if (this.eatOp("]")) return { k: "list", items: [], line: line };
        var f1 = this.starOr(true);
        if (this.isKw("for")) { var lc = this.compFor("list", f1, null, line); this.expectOp("]"); return lc; }
        var li = [f1]; while (this.eatOp(",")) { if (this.isOp("]")) break; li.push(this.starOr(true)); }
        this.expectOp("]"); return { k: "list", items: li, line: line };
      }
      if (t.v === "{") {
        if (this.eatOp("}")) return { k: "dict", keys: [], vals: [], line: line };
        var k1 = this.test();
        if (this.eatOp(":")) {
          var v1 = this.test();
          if (this.isKw("for")) { var dc = this.compFor("dict", k1, v1, line); this.expectOp("}"); return dc; }
          var keys = [k1], vals = [v1];
          while (this.eatOp(",")) { if (this.isOp("}")) break; keys.push(this.test()); this.expectOp(":"); vals.push(this.test()); }
          this.expectOp("}"); return { k: "dict", keys: keys, vals: vals, line: line };
        }
        if (this.isKw("for")) { var sc = this.compFor("set", k1, null, line); this.expectOp("}"); return sc; }
        var si = [k1]; while (this.eatOp(",")) { if (this.isOp("}")) break; si.push(this.test()); }
        this.expectOp("}"); return { k: "set", items: si, line: line };
      }
      if (t.v === "...") return { k: "const", v: "null", line: line };
    }
    this.p--;
    if (t.t === "NEWLINE" || t.t === "EOF") this.err("invalid syntax (the line ends too early)");
    if (t.t === "INDENT") throw pyErr("IndentationError: unexpected indent", line);
    this.err("invalid syntax near '" + (t.v || t.t) + "'");
  },
  fstring: function (s, line) {
    var segs = [], i = 0, lit = "";
    while (i < s.length) {
      var c = s[i];
      if (c === "{" && s[i + 1] === "{") { lit += "{"; i += 2; continue; }
      if (c === "}" && s[i + 1] === "}") { lit += "}"; i += 2; continue; }
      if (c === "}") throw pyErr("SyntaxError: f-string: single '}' is not allowed", line);
      if (c !== "{") { lit += c; i++; continue; }
      if (lit) { segs.push({ lit: lit }); lit = ""; }
      var depth = 0, j = i + 1, inStr = null;
      for (; j < s.length; j++) {
        var d = s[j];
        if (inStr) { if (d === inStr) inStr = null; continue; }
        if (d === "'" || d === '"') { inStr = d; continue; }
        if (d === "(" || d === "[" || d === "{") depth++;
        else if (d === ")" || d === "]" || (d === "}" && depth > 0)) depth--;
        else if (depth === 0 && (d === "}" || d === ":" || d === "!" && s[j + 1] !== "=")) break;
      }
      var exprSrc = s.slice(i + 1, j), conv = null, spec = "";
      if (s[j] === "!") { conv = s[j + 1]; j += 2; }
      if (s[j] === ":") { var k = j + 1, dd = 0; for (; k < s.length; k++) { if (s[k] === "{") dd++; else if (s[k] === "}") { if (dd === 0) break; dd--; } } spec = s.slice(j + 1, k); j = k; }
      if (s[j] !== "}") throw pyErr("SyntaxError: f-string: expecting '}'", line);
      var selfDoc = /=\s*$/.test(exprSrc) && !/[=!<>]=\s*$/.test(exprSrc);
      if (selfDoc) { segs.push({ lit: exprSrc }); exprSrc = exprSrc.replace(/=\s*$/, ""); if (!conv && !spec) conv = "r"; }
      var sub = pyLex(exprSrc.trim()); sub.forEach(function (tk) { tk.line = line; });
      var pp = new PyParser(sub), e = pp.testList();
      var specParts = /\{/.test(spec) ? this.fstring(spec, line) : null;
      segs.push({ e: e, conv: conv, spec: spec, specParts: specParts });
      i = j + 1;
    }
    if (lit) segs.push({ lit: lit });
    return segs;
  }
};
function checkTarget(e, p, aug) {
  if (e.k === "name" || e.k === "attr" || e.k === "sub") return;
  if (!aug && (e.k === "tuple" || e.k === "list")) { e.items.forEach(function (x) { checkTarget(x.k === "starred" ? x.e : x, p); }); return; }
  if (e.k === "paren") return checkTarget(e.e, p, aug);
  var what = e.k === "call" ? "a function call" : e.k === "num" || e.k === "str" ? "a literal" : "this expression";
  throw pyErr("SyntaxError: cannot assign to " + what + (e.k === "cmp" ? " (did you mean '==' ?)" : ""), e.line);
}

/* ---------------------------------------------------------------- scope analysis */
function collectScope(body, params) {
  var assigned = {}, globals = {}, nonlocals = {};
  (params || []).forEach(function (p) { if (p.name) assigned[p.name] = 1; });
  function tgt(e) {
    if (!e) return;
    if (e.k === "name") assigned[e.id] = 1;
    else if (e.k === "tuple" || e.k === "list") e.items.forEach(function (x) { tgt(x.k === "starred" ? x.e : x); });
    else if (e.k === "paren") tgt(e.e);
  }
  function walk(list) {
    list.forEach(function (s) {
      switch (s.k) {
        case "assign": s.targets.forEach(tgt); break;
        case "aug": tgt(s.target); break;
        case "for": tgt(s.target); walk(s.body); walk(s.orelse); break;
        case "while": walk(s.body); walk(s.orelse); break;
        case "if": walk(s.body); walk(s.orelse); break;
        case "try": walk(s.body); s.handlers.forEach(function (h) { if (h.name) assigned[h.name] = 1; walk(h.body); }); walk(s.orelse); if (s.fin) walk(s.fin); break;
        case "with": tgt(s.as); walk(s.body); break;
        case "def": assigned[s.name] = 1; break;
        case "import": s.items.forEach(function (it) { assigned[it.as || it.mod.split(".")[0]] = 1; }); break;
        case "from": if (s.names) s.names.forEach(function (it) { assigned[it.as || it.name] = 1; }); break;
        case "global": s.names.forEach(function (n) { globals[n] = 1; }); break;
        case "nonlocal": s.names.forEach(function (n) { nonlocals[n] = 1; }); break;
        case "del": s.targets.forEach(tgt); break;
      }
    });
  }
  walk(body);
  Object.keys(globals).concat(Object.keys(nonlocals)).forEach(function (n) { delete assigned[n]; });
  return { locals: assigned, globals: globals, nonlocals: nonlocals };
}

/* ---------------------------------------------------------------- code generator */
function PyGen(src) { this.tmp = 0; this.scopes = []; this.lines = src.split("\n"); this.loopDepth = 0; this.excVars = []; this.starImports = []; }
PyGen.prototype = {
  err: function (m, line) { throw pyErr(m, line); },
  T: function () { return "$t" + (this.tmp++); },
  tick: function (line) { return "$.ln=" + line + ";$.t+=$.cost;if($.t>=$.ya)yield 0;"; },
  compileModule: function (body) {
    var sc = collectScope(body, []);
    var modNames = Object.assign({}, sc.locals);
    // names declared global inside functions also live in the module
    (function scan(list) { list.forEach(function (s) {
      if (s.k === "def") { var inner = collectScope(s.body, s.params); Object.keys(inner.globals).forEach(function (n) { modNames[n] = 1; }); scan(s.body); }
      ["body", "orelse"].forEach(function (k) { if (Array.isArray(s[k])) scan(s[k]); });
      if (s.handlers) s.handlers.forEach(function (h) { scan(h.body); });
      if (s.fin) scan(s.fin);
    }); })(body);
    this.module = { names: modNames };
    this.scopes = [{ kind: "module", names: modNames }];
    var code = this.stmts(body);
    var decl = Object.keys(modNames).map(function (n) { return "g_" + n + "=$U"; });
    decl.push("g___name__=\"__main__\"");
    var tmps = []; for (var i = 0; i < this.tmp; i++) tmps.push("$t" + i);
    return "\"use strict\";const $U=$p.U;let " + decl.join(",") + ";\nreturn function*(){" + (tmps.length ? "let " + tmps.join(",") + ";" : "") + code + "};";
  },
  resolve: function (name) {
    for (var i = this.scopes.length - 1; i >= 0; i--) {
      var s = this.scopes[i];
      if (s.kind === "module") { if (s.names[name] || name === "__name__") return "g_" + name; break; }
      if (s.globals && s.globals[name]) return this.module.names[name] ? "g_" + name : null;
      if (s.names[name]) return s.prefix + name;
    }
    return null;
  },
  load: function (name, line) {
    var js = this.resolve(name);
    if (js) return "(" + js + "===$U?$p.unb(" + JSON.stringify(name) + (js.indexOf("g_") === 0 ? "" : ",1") + "):" + js + ")";
    return "$p.bi(" + JSON.stringify(name) + ")";
  },
  store: function (name, val) {
    var js = this.resolve(name);
    if (!js) js = "g_" + name;
    return js + "=" + val;
  },
  stmts: function (list) { var self = this; return list.map(function (s) { return self.stmt(s); }).join("\n"); },
  stmt: function (s) {
    var self = this, L = s.line;
    switch (s.k) {
      case "pass": return this.tick(L);
      case "expr": return this.tick(L) + this.expr(s.e) + ";";
      case "assign": {
        if (s.targets.length === 1) return this.tick(L) + this.assignTo(s.targets[0], this.expr(s.e));
        var t = this.T();
        return this.tick(L) + t + "=" + this.expr(s.e) + ";" + s.targets.map(function (x) { return self.assignTo(x, t); }).join("");
      }
      case "aug": {
        var tg = s.target, fn = "$p.iop(" + JSON.stringify(s.op) + ",";
        if (tg.k === "name") return this.tick(L) + this.store(tg.id, fn + this.load(tg.id) + "," + this.expr(s.e) + ")") + ";";
        if (tg.k === "attr") { var o = this.T(); return this.tick(L) + o + "=" + this.expr(tg.e) + ";$p.sa(" + o + "," + JSON.stringify(tg.name) + "," + fn + "$p.ga(" + o + "," + JSON.stringify(tg.name) + ")," + this.expr(s.e) + "));"; }
        var a = this.T(), k = this.T();
        return this.tick(L) + a + "=" + this.expr(tg.e) + ";" + k + "=" + this.subKey(tg.s) + ";$p.setitem(" + a + "," + k + "," + fn + "$p.getitem(" + a + "," + k + ")," + this.expr(s.e) + "));";
      }
      case "if": {
        var out = this.tick(L) + "if($p.tr(" + this.expr(s.c) + ")){" + this.stmts(s.body) + "}";
        if (s.orelse.length) out += "else{" + this.stmts(s.orelse) + "}";
        return out;
      }
      case "while": {
        var flag = s.orelse.length ? this.T() : null;
        var w = (flag ? flag + "=false;" : "") + "while(true){" + this.tick(L) + "if(!$p.tr(" + this.expr(s.c) + "))break;";
        this.loopDepth++; var wb = this.stmts(s.body); this.loopDepth--;
        if (flag) wb = wb.replace(/\bbreak;/g, function (m) { return m; });
        w += (flag ? "{" + flag + "=true;" : "") + "" + (flag ? "}" : "") + wb + "}";
        if (flag) return this.whileElse(s, L);
        return w;
      }
      case "for": {
        if (s.orelse.length) return this.forElse(s, L);
        var it = this.T(), nx = this.T();
        this.loopDepth++; var body = this.stmts(s.body); this.loopDepth--;
        return this.tick(L) + it + "=$p.iter(" + this.expr(s.iter) + ");for(;;){" + this.tick(L) + nx + "=" + it + ".next();if(" + nx + ".done)break;" + this.assignTo(s.target, nx + ".value") + body + "}";
      }
      case "break": if (!this.loopDepth) this.err("SyntaxError: 'break' outside loop", L); return "break;";
      case "continue": if (!this.loopDepth) this.err("SyntaxError: 'continue' not properly in loop", L); return "continue;";
      case "return": {
        if (this.scopes[this.scopes.length - 1].kind === "module") this.err("SyntaxError: 'return' outside function", L);
        return this.tick(L) + "return " + (s.e ? this.expr(s.e) : "null") + ";";
      }
      case "global": case "nonlocal": return "";
      case "del": return this.tick(L) + s.targets.map(function (t) {
        if (t.k === "name") return self.store(t.id, "$U") + ";";
        if (t.k === "sub") return "$p.delitem(" + self.expr(t.e) + "," + self.subKey(t.s) + ");";
        return "";
      }).join("");
      case "assert": return this.tick(L) + "if(!$p.tr(" + this.expr(s.e) + "))throw $p.mkExc(\"AssertionError\"" + (s.msg ? ",[" + this.expr(s.msg) + "]" : ",[]") + ");";
      case "raise": {
        if (!s.e) { if (!this.excVars.length) return this.tick(L) + "throw $p.mkExc(\"RuntimeError\",[\"No active exception to reraise\"]);"; return this.tick(L) + "throw " + this.excVars[this.excVars.length - 1] + ";"; }
        return this.tick(L) + "throw $p.toExc(" + this.expr(s.e) + ");";
      }
      case "import": return this.tick(L) + s.items.map(function (it) {
        if (it.as) return self.store(it.as, "$p.imp(" + JSON.stringify(it.mod) + ",true)") + ";";
        var top = it.mod.split(".")[0];
        return "$p.imp(" + JSON.stringify(it.mod) + ",true);" + self.store(top, "$p.imp(" + JSON.stringify(top) + ",false)") + ";";
      }).join("");
      case "from": {
        if (s.star) { var mv = this.T(); this.err("'from " + s.mod + " import *' is not supported here: import the names you need, like 'from " + s.mod + " import sleep'", L); }
        var m = this.T();
        return this.tick(L) + m + "=$p.imp(" + JSON.stringify(s.mod) + ",true);" + s.names.map(function (it) {
          return self.store(it.as || it.name, "$p.fromImp(" + m + "," + JSON.stringify(it.name) + ")") + ";";
        }).join("");
      }
      case "def": return this.tick(L) + this.store(s.name, this.func(s.name, s.params, s.body, L, false)) + ";";
      case "try": return this.tryStmt(s, L);
      case "with": {
        var c = this.T(), v = this.T();
        var wb2 = this.stmts(s.body);
        return this.tick(L) + c + "=" + this.expr(s.e) + ";" + v + "=yield* $p.enter(" + c + ");" + (s.as ? this.assignTo(s.as, v) : "") +
          "try{" + wb2 + "}finally{yield* $p.exit(" + c + ");}";
      }
    }
    this.err("this statement is not supported", L);
  },
  whileElse: function (s, L) {
    var broke = this.T();
    this.loopDepth++; var body = this.stmts(s.body); this.loopDepth--;
    body = markBreaks(body, broke);
    return broke + "=false;while(true){" + this.tick(L) + "if(!$p.tr(" + this.expr(s.c) + "))break;" + body + "}if(!" + broke + "){" + this.stmts(s.orelse) + "}";
  },
  forElse: function (s, L) {
    var it = this.T(), nx = this.T(), broke = this.T();
    this.loopDepth++; var body = this.stmts(s.body); this.loopDepth--;
    body = markBreaks(body, broke);
    return this.tick(L) + broke + "=false;" + it + "=$p.iter(" + this.expr(s.iter) + ");for(;;){" + this.tick(L) + nx + "=" + it + ".next();if(" + nx + ".done)break;" + this.assignTo(s.target, nx + ".value") + body + "}if(!" + broke + "){" + this.stmts(s.orelse) + "}";
  },
  tryStmt: function (s, L) {
    var self = this, e = this.T(), ok = this.T(), out = "";
    var inner = "try{" + this.stmts(s.body) + (s.orelse.length ? ok + "=true;" : "") + "}";
    if (s.handlers.length) {
      var hs = s.handlers.map(function (h, i) {
        var cond = h.type ? "$p.excMatch(" + e + "," + self.expr(h.type) + ")" : "true";
        self.excVars.push(e);
        var body = (h.name ? self.store(h.name, e) + ";" : "") + self.stmts(h.body);
        self.excVars.pop();
        return (i ? "else " : "") + "if(" + cond + "){" + body + "}";
      }).join("") + "else throw " + e + ";";
      inner += "catch(" + e + "$){" + e + "=$p.mark(" + e + "$);" + hs + "}";
    } else inner += "finally{}";
    out = (s.orelse.length ? ok + "=false;" : "") + inner + (s.orelse.length ? "if(" + ok + "){" + this.stmts(s.orelse) + "}" : "");
    if (s.fin) out = "try{" + out + "}catch(" + e + "$){throw $p.mark(" + e + "$);}finally{" + this.stmts(s.fin) + "}";
    return this.tick(L) + out;
  },
  func: function (name, params, body, L, isLambda) {
    var self = this, sc = collectScope(isLambda ? [] : body, params);
    var prefix = "l" + this.scopes.length + "_";
    var names = sc.locals;
    var scope = { kind: "func", names: names, globals: sc.globals, prefix: prefix };
    var seenDefault = false;
    var defaults = params.map(function (p) {
      if (p.kind === "pos" && p.def) { seenDefault = true; return self.expr(p.def); }
      if (p.kind === "pos" && seenDefault) self.err("SyntaxError: non-default argument follows default argument", L);
      return "undefined";
    });
    this.scopes.push(scope);
    var saveTmp = this.tmp; this.tmp = 0; var saveLoop = this.loopDepth; this.loopDepth = 0; var saveExc = this.excVars; this.excVars = [];
    var code = isLambda ? "return " + this.expr(body) + ";" : this.stmts(body) + "return null;";
    var tmps = []; for (var i = 0; i < this.tmp; i++) tmps.push("$t" + i);
    this.tmp = saveTmp; this.loopDepth = saveLoop; this.excVars = saveExc;
    this.scopes.pop();
    var pnames = params.filter(function (p) { return p.name; }).map(function (p) { return prefix + p.name; });
    var localDecl = Object.keys(names).filter(function (n) { return !params.some(function (p) { return p.name === n; }); }).map(function (n) { return prefix + n + "=$U"; });
    var spec = JSON.stringify(params.map(function (p) { return [p.name, p.kind]; }));
    return "$p.mkFunc(" + JSON.stringify(name) + "," + spec + ",[" + defaults.join(",") + "],function*(" + pnames.join(",") + "){" +
      (localDecl.length || tmps.length ? "let " + localDecl.concat(tmps).join(",") + ";" : "") + code + "})";
  },
  assignTo: function (t, val) {
    var self = this;
    switch (t.k) {
      case "name": return this.store(t.id, val) + ";";
      case "paren": return this.assignTo(t.e, val);
      case "attr": return "$p.sa(" + this.expr(t.e) + "," + JSON.stringify(t.name) + "," + val + ");";
      case "sub": return "$p.setitem(" + this.expr(t.e) + "," + this.subKey(t.s) + "," + val + ");";
      case "tuple": case "list": {
        var tmp = this.T(), star = -1;
        t.items.forEach(function (x, i) { if (x.k === "starred") star = i; });
        var out = tmp + "=$p.unpack(" + val + "," + t.items.length + "," + star + ");";
        t.items.forEach(function (x, i) { out += self.assignTo(x.k === "starred" ? x.e : x, tmp + "[" + i + "]"); });
        return out;
      }
    }
    this.err("SyntaxError: cannot assign to this", t.line);
  },
  subKey: function (s) {
    if (s.k === "slice") return "$p.slice(" + (s.lo ? this.expr(s.lo) : "null") + "," + (s.hi ? this.expr(s.hi) : "null") + "," + (s.st ? this.expr(s.st) : "null") + ")";
    return this.expr(s);
  },
  args: function (args, kw) {
    var self = this, hasStar = args.some(function (a) { return a.k === "starred"; });
    var a = hasStar ? "$p.spread([" + args.map(function (x) { return x.k === "starred" ? "$p.Star(" + self.expr(x.e) + ")" : self.expr(x); }).join(",") + "])"
      : "[" + args.map(function (x) { return self.expr(x); }).join(",") + "]";
    var k = "null";
    if (kw.length) k = "$p.kwargs([" + kw.map(function (x) { return x.name === null ? "[null," + self.expr(x.e) + "]" : "[" + JSON.stringify(x.name) + "," + self.expr(x.e) + "]"; }).join(",") + "])";
    return { a: a, k: k };
  },
  expr: function (e) {
    var self = this;
    switch (e.k) {
      case "num": return e.isInt ? String(e.v) : "$p.F(" + numLitPy(e.v) + ")";
      case "str": return JSON.stringify(e.v);
      case "bytes": return "$p.B_(" + JSON.stringify(e.v) + ")";
      case "const": return e.v;
      case "name": return this.load(e.id, e.line);
      case "paren": return this.expr(e.e);
      case "fstr": return "(" + e.segs.map(function (s) {
        if (s.lit !== undefined) return JSON.stringify(s.lit);
        var v = self.expr(s.e);
        if (s.conv === "r") v = "$p.repr(" + v + ")"; else if (s.conv === "s") v = "$p.str(" + v + ")";
        var spec = s.specParts ? "(" + s.specParts.map(function (q) { return q.lit !== undefined ? JSON.stringify(q.lit) : "$p.str(" + self.expr(q.e) + ")"; }).join("+") + ")" : JSON.stringify(s.spec);
        return "$p.format(" + v + "," + spec + ")";
      }).join("+") + ")";
      case "tuple": return e.items.some(function (x) { return x.k === "starred"; }) ? "$p.tupleOf($p.spread([" + e.items.map(function (x) { return x.k === "starred" ? "$p.Star(" + self.expr(x.e) + ")" : self.expr(x); }).join(",") + "]))" : "$p.tup([" + e.items.map(function (x) { return self.expr(x); }).join(",") + "])";
      case "list": return e.items.some(function (x) { return x.k === "starred"; }) ? "$p.spread([" + e.items.map(function (x) { return x.k === "starred" ? "$p.Star(" + self.expr(x.e) + ")" : self.expr(x); }).join(",") + "])" : "[" + e.items.map(function (x) { return self.expr(x); }).join(",") + "]";
      case "set": return "$p.mkSet([" + e.items.map(function (x) { return self.expr(x); }).join(",") + "])";
      case "dict": return "$p.mkDict([" + e.keys.map(function (k, i) { return "[" + self.expr(k) + "," + self.expr(e.vals[i]) + "]"; }).join(",") + "])";
      case "starred": this.err("SyntaxError: can't use starred expression here", e.line);
      case "bool": {
        var t = this.T();
        if (e.op === "and") return "($p.tr(" + t + "=" + this.expr(e.a) + ")?" + this.expr(e.b) + ":" + t + ")";
        return "($p.tr(" + t + "=" + this.expr(e.a) + ")?" + t + ":" + this.expr(e.b) + ")";
      }
      case "not": return "!$p.tr(" + this.expr(e.e) + ")";
      case "ifexp": return "($p.tr(" + this.expr(e.c) + ")?" + this.expr(e.a) + ":" + this.expr(e.b) + ")";
      case "cmp": {
        if (e.ops.length === 1) return "$p.cmp(" + JSON.stringify(e.ops[0]) + "," + this.expr(e.first) + "," + this.expr(e.rest[0]) + ")";
        var parts = [], prev = this.expr(e.first);
        e.ops.forEach(function (op, i) {
          var tt = self.T(); var cur = tt + "=" + self.expr(e.rest[i]);
          parts.push("$p.cmp(" + JSON.stringify(op) + "," + prev + ",(" + cur + "))"); prev = tt;
        });
        return "(" + parts.join("&&") + ")";
      }
      case "bin": return "$p.op(" + JSON.stringify(e.op) + "," + this.expr(e.a) + "," + this.expr(e.b) + ")";
      case "unary": return "$p.un(" + JSON.stringify(e.op) + "," + this.expr(e.e) + ")";
      case "attr": return "$p.ga(" + this.expr(e.e) + "," + JSON.stringify(e.name) + ")";
      case "sub": return "$p.getitem(" + this.expr(e.e) + "," + this.subKey(e.s) + ")";
      case "call": {
        var a = this.args(e.args, e.kw);
        if (e.f.k === "attr") return "(yield* $p.callm(" + this.expr(e.f.e) + "," + JSON.stringify(e.f.name) + "," + a.a + "," + a.k + "))";
        return "(yield* $p.call(" + this.expr(e.f) + "," + a.a + "," + a.k + "))";
      }
      case "lambda": return this.func("<lambda>", e.params, e.body, e.line, true);
      case "comp": return this.comp(e);
    }
    this.err("this expression is not supported", e.line);
  },
  comp: function (e) {
    var self = this, names = {};
    e.gens.forEach(function (g) { (function tg(t) { if (t.k === "name") names[t.id] = 1; else if (t.items) t.items.forEach(tg); else if (t.k === "paren") tg(t.e); })(g.target); });
    var prefix = "c" + this.scopes.length + "_";
    var firstIter = this.expr(e.gens[0].iter);
    this.scopes.push({ kind: "func", names: names, globals: {}, prefix: prefix });
    var r = this.T(), body;
    if (e.kind === "dict") body = "$p.setitem(" + r + "," + this.expr(e.elt) + "," + this.expr(e.val) + ");";
    else if (e.kind === "set") body = r + ".add(" + this.expr(e.elt) + ");";
    else body = r + ".push(" + this.expr(e.elt) + ");";
    for (var gi = e.gens.length - 1; gi >= 0; gi--) {
      var g = e.gens[gi], it = this.T(), nx = this.T();
      var conds = g.ifs.map(function (c) { return "if(!$p.tr(" + self.expr(c) + "))continue;"; }).join("");
      var src = gi === 0 ? "$cI" : this.expr(g.iter);
      body = it + "=$p.iter(" + src + ");for(;;){$.t+=$.cost;if($.t>=$.ya)yield 0;" + nx + "=" + it + ".next();if(" + nx + ".done)break;" + this.assignTo(g.target, nx + ".value") + conds + body + "}";
    }
    this.scopes.pop();
    var decl = Object.keys(names).map(function (n) { return prefix + n + "=$U"; });
    var init = e.kind === "dict" ? "$p.mkDict([])" : e.kind === "set" ? "$p.mkSet([])" : "[]";
    var res = e.kind === "gen" ? "$p.genOf(" + r + ")" : r;
    return "(yield* (function*($cI){let " + decl.concat([]).join(",") + (decl.length ? ";" : "") + r + "=" + init + ";" + body + "return " + res + ";}).call(this," + firstIter + "))";
  }
};
function markBreaks(code, flag) {
  // only breaks of this loop level: compiled inner loops are wrapped in their own for/while, so we mark every
  // "break;" that is not inside a nested loop by scanning braces.
  var out = "", depth = 0, i = 0, stack = [];
  while (i < code.length) {
    if (code.startsWith("while(true){", i) || code.startsWith("for(;;){", i)) {
      var len = code.startsWith("while(true){", i) ? 12 : 8; out += code.substr(i, len); stack.push(depth); depth++; i += len; continue;
    }
    var c = code[i];
    if (c === '"') { var j = i + 1; while (j < code.length && code[j] !== '"') { if (code[j] === "\\") j++; j++; } out += code.slice(i, j + 1); i = j + 1; continue; }
    if (c === "{") { depth++; out += c; i++; continue; }
    if (c === "}") { depth--; if (stack.length && stack[stack.length - 1] === depth) stack.pop(); out += c; i++; continue; }
    if (code.startsWith("break;", i) && !stack.length) { out += flag + "=true;break;"; i += 6; continue; }
    out += c; i++;
  }
  return out;
}
function numLitPy(v) { if (v !== v) return "NaN"; if (v === Infinity) return "Infinity"; return String(v); }

function compilePy(src) {
  var toks = pyLex(src);
  var ast = new PyParser(toks).module();
  var g = new PyGen(src);
  var js = g.compileModule(ast);
  var factory;
  try { factory = new Function("$", "$p", js); }
  catch (e) { throw new SimError("internal compiler error: " + e.message, 0, "compile"); }
  return { factory: factory, js: js };
}

/* IoT simulator: Python runtime objects, operators, formatting and builtins. */
"use strict";

function PyFloat(v) { this.v = v; }
function PyBytes(s) { this.s = s; }
function PyDict() { this.m = new Map(); }
function PySet() { this.m = new Map(); }
function PyRange(a, b, c) { this.a = a; this.b = b; this.c = c; }
function PyIter(next, tn) { this.next = next; this.$tn = tn || "iterator"; }
function PySlice(lo, hi, st) { this.lo = lo; this.hi = hi; this.st = st; }
function PyFunc(name, spec, defaults, gen) { this.name = name; this.spec = spec; this.defaults = defaults; this.gen = gen; this.attrs = null; }
function PyExcType(name, base) { this.name = name; this.base = base; }
function PyExc(cls, args) { this.cls = cls; this.args = args; this.tb = null; this.line = 0; }
function PyModule(name, d) { this.name = name; this.d = d || {}; }
function Star(v) { this.v = v; }
var PY_UNBOUND = { unbound: true };
var GEN_PROTO = Object.getPrototypeOf(function* () {});
function isGenFn(f) { if (f.$gen !== undefined) return f.$gen; return (f.$gen = Object.getPrototypeOf(f) === GEN_PROTO); }

/* exception classes */
var EXC = {};
(function () {
  function def(name, base) { EXC[name] = new PyExcType(name, base ? EXC[base] : null); }
  def("BaseException"); def("Exception", "BaseException"); def("KeyboardInterrupt", "BaseException"); def("SystemExit", "BaseException"); def("GeneratorExit", "BaseException");
  def("ArithmeticError", "Exception"); def("ZeroDivisionError", "ArithmeticError"); def("OverflowError", "ArithmeticError"); def("FloatingPointError", "ArithmeticError");
  def("AssertionError", "Exception"); def("AttributeError", "Exception"); def("EOFError", "Exception");
  def("ImportError", "Exception"); def("ModuleNotFoundError", "ImportError");
  def("LookupError", "Exception"); def("IndexError", "LookupError"); def("KeyError", "LookupError");
  def("NameError", "Exception"); def("UnboundLocalError", "NameError");
  def("OSError", "Exception"); def("FileNotFoundError", "OSError"); def("FileExistsError", "OSError"); def("PermissionError", "OSError");
  def("IsADirectoryError", "OSError"); def("NotADirectoryError", "OSError"); def("TimeoutError", "OSError");
  def("ConnectionError", "OSError"); def("ConnectionResetError", "ConnectionError"); def("BrokenPipeError", "ConnectionError");
  def("ConnectionRefusedError", "ConnectionError"); def("ConnectionAbortedError", "ConnectionError");
  def("RuntimeError", "Exception"); def("NotImplementedError", "RuntimeError"); def("RecursionError", "RuntimeError");
  def("StopIteration", "Exception"); def("TypeError", "Exception"); def("ValueError", "Exception");
  def("UnicodeError", "ValueError"); def("UnicodeDecodeError", "UnicodeError"); def("UnicodeEncodeError", "UnicodeError");
  def("SystemError", "Exception"); def("Warning", "Exception"); def("UserWarning", "Warning"); def("RuntimeWarning", "Warning");
  def("StatisticsError", "ValueError");
  EXC.IOError = EXC.OSError; EXC.EnvironmentError = EXC.OSError;
})();
function excIsA(cls, t) { for (var c = cls; c; c = c.base) if (c === t) return true; return false; }

/* ---------------------------------------------------------------- basic helpers */
function isIntLike(x) { return typeof x === "number" || typeof x === "boolean"; }
function isNum(x) { return typeof x === "number" || typeof x === "boolean" || x instanceof PyFloat; }
function num(x) { return typeof x === "number" ? x : typeof x === "boolean" ? (x ? 1 : 0) : x.v; }
function F(v) { return new PyFloat(v); }
function tup(a) { a.$t = 1; return a; }
function isTup(x) { return Array.isArray(x) && x.$t === 1; }
function isList(x) { return Array.isArray(x) && x.$t !== 1; }

function typeName(x) {
  if (x === null || x === undefined) return "NoneType";
  switch (typeof x) {
    case "boolean": return "bool"; case "number": return "int"; case "string": return "str"; case "function": return x.$tname ? "type" : "builtin_function_or_method";
  }
  if (Array.isArray(x)) return x.$t === 1 ? "tuple" : "list";
  if (x instanceof PyFloat) return "float";
  if (x instanceof PyDict) return "dict";
  if (x instanceof PySet) return "set";
  if (x instanceof PyBytes) return "bytes";
  if (x instanceof PyRange) return "range";
  if (x instanceof PyFunc) return "function";
  if (x instanceof PyExc) return x.cls.name;
  if (x instanceof PyExcType) return "type";
  if (x instanceof PyModule) return "module";
  if (x instanceof PySlice) return "slice";
  if (x.$tn) return x.$tn;
  return "object";
}

function pyErrorObj(name, msg) { var e = new PyExc(EXC[name] || EXC.RuntimeError, msg === undefined ? [] : [msg]); return e; }

function floatRepr(x) {
  if (x !== x) return "nan";
  if (x === Infinity) return "inf"; if (x === -Infinity) return "-inf";
  if (x === 0) return 1 / x < 0 ? "-0.0" : "0.0";
  var m = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(x.toExponential());
  var sign = m[1], digits = m[2] + (m[3] || ""), e = +m[4];
  if (e >= -5 + 1 && e < 16) {
    if (e >= 0) {
      var ip = digits.slice(0, e + 1); while (ip.length < e + 1) ip += "0";
      var fp = digits.slice(e + 1) || "0";
      return sign + ip + "." + fp;
    }
    return sign + "0." + "0".repeat(-e - 1) + digits;
  }
  return sign + m[2] + (m[3] ? "." + m[3] : "") + "e" + (e < 0 ? "-" : "+") + (Math.abs(e) < 10 ? "0" : "") + Math.abs(e);
}
function strRepr(s) {
  var q = s.indexOf("'") >= 0 && s.indexOf('"') < 0 ? '"' : "'";
  var out = q;
  for (var i = 0; i < s.length; i++) {
    var c = s[i], code = s.charCodeAt(i);
    if (c === q || c === "\\") out += "\\" + c;
    else if (c === "\n") out += "\\n"; else if (c === "\r") out += "\\r"; else if (c === "\t") out += "\\t";
    else if (code < 32 || code === 127) out += "\\x" + ("0" + code.toString(16)).slice(-2);
    else out += c;
  }
  return out + q;
}
function bytesRepr(s) {
  var q = s.indexOf("'") >= 0 && s.indexOf('"') < 0 ? '"' : "'", out = "b" + q;
  for (var i = 0; i < s.length; i++) {
    var c = s[i], code = s.charCodeAt(i);
    if (c === q || c === "\\") out += "\\" + c;
    else if (c === "\n") out += "\\n"; else if (c === "\r") out += "\\r"; else if (c === "\t") out += "\\t";
    else if (code < 32 || code >= 127) out += "\\x" + ("0" + code.toString(16)).slice(-2);
    else out += c;
  }
  return out + q;
}
function utf8Encode(s) { return unescape(encodeURIComponent(s)); }
function utf8Decode(b, ignore) {
  try { return decodeURIComponent(escape(b)); }
  catch (e) {
    if (ignore) return b.replace(/[\x80-\xff]/g, "");
    throw pyErrorObj("UnicodeDecodeError", "'utf-8' codec can't decode bytes: invalid start byte");
  }
}

function repr(x, seen) {
  if (x === null || x === undefined) return "None";
  switch (typeof x) {
    case "boolean": return x ? "True" : "False";
    case "number": return String(x);
    case "string": return strRepr(x);
    case "function": return x.$tname ? "<class '" + x.$tname + "'>" : "<built-in function " + (x.$name || "f") + ">";
  }
  if (x instanceof PyFloat) return floatRepr(x.v);
  seen = seen || [];
  if (seen.indexOf(x) >= 0) return Array.isArray(x) ? "[...]" : "{...}";
  if (Array.isArray(x)) {
    seen.push(x);
    var inner = x.map(function (v) { return repr(v, seen); }).join(", ");
    seen.pop();
    if (x.$t === 1) return "(" + inner + (x.length === 1 ? ",)" : ")");
    return "[" + inner + "]";
  }
  if (x instanceof PyDict) {
    seen.push(x); var parts = []; x.m.forEach(function (kv) { parts.push(repr(kv[0], seen) + ": " + repr(kv[1], seen)); }); seen.pop();
    return "{" + parts.join(", ") + "}";
  }
  if (x instanceof PySet) { if (!x.m.size) return "set()"; return "{" + setItems(x).map(function (k) { return repr(k, seen); }).join(", ") + "}"; }
  if (x instanceof PyBytes) return bytesRepr(x.s);
  if (x instanceof PyRange) return "range(" + x.a + ", " + x.b + (x.c !== 1 ? ", " + x.c : "") + ")";
  if (x instanceof PyFunc) return "<function " + x.name + " at 0x7f3a1c" + ((x.$id || (x.$id = ++objIds)) * 48).toString(16) + ">";
  if (x instanceof PyExc) return x.cls.name + "(" + x.args.map(function (a) { return repr(a); }).join(", ") + ")";
  if (x instanceof PyExcType) return "<class '" + x.name + "'>";
  if (x instanceof PyModule) return "<module '" + x.name + "'>";
  if (x instanceof PySlice) return "slice(" + repr(x.lo) + ", " + repr(x.hi) + ", " + repr(x.st) + ")";
  if (x.$repr) return x.$repr();
  if (x.$tn) return "<" + x.$tn + " object>";
  return "<object>";
}
function str(x) {
  if (typeof x === "string") return x;
  if (x instanceof PyExc) { if (x.cls === EXC.KeyError && x.args.length === 1) return repr(x.args[0]); return x.args.length === 0 ? "" : x.args.length === 1 ? str(x.args[0]) : repr(tup(x.args.slice())); }
  if (x && typeof x === "object" && x.$str) return x.$str();
  return repr(x);
}
var objIds = 0;

/* ---------------------------------------------------------------- hashing, equality, ordering */
function hkey(k) {
  if (k === null || k === undefined) return "N";
  switch (typeof k) {
    case "boolean": return "i" + (k ? 1 : 0);
    case "number": return "i" + k;
    case "string": return "s" + k;
  }
  if (k instanceof PyFloat) return Number.isInteger(k.v) ? "i" + k.v : "f" + k.v;
  if (Array.isArray(k)) { if (k.$t !== 1) throw pyErrorObj("TypeError", "unhashable type: 'list'"); return "t[" + k.map(hkey).join(",") + "]"; }
  if (k instanceof PyBytes) return "b" + k.s;
  if (k instanceof PyDict || k instanceof PySet) throw pyErrorObj("TypeError", "unhashable type: '" + typeName(k) + "'");
  if (k.$hash) return k.$hash();
  if (typeof k === "function") return "o" + (k.$id || (k.$id = ++objIds));
  return "o" + (k.$id || (k.$id = ++objIds));
}
function eq(a, b) {
  if (a === b) return !(a instanceof PyFloat && a.v !== a.v);
  if (isNum(a) && isNum(b)) return num(a) === num(b);
  if (typeof a === "string" || typeof b === "string") return false;
  if (a === null || b === null || a === undefined || b === undefined) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if ((a.$t === 1) !== (b.$t === 1) || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false;
    return true;
  }
  if (a instanceof PyDict && b instanceof PyDict) {
    if (a.m.size !== b.m.size) return false;
    var ok = true; a.m.forEach(function (kv, h) { var o = b.m.get(h); if (!o || !eq(kv[1], o[1])) ok = false; }); return ok;
  }
  if (a instanceof PySet && b instanceof PySet) { if (a.m.size !== b.m.size) return false; var ok2 = true; a.m.forEach(function (v, h) { if (!b.m.has(h)) ok2 = false; }); return ok2; }
  if (a instanceof PyBytes && b instanceof PyBytes) return a.s === b.s;
  if (a.$eq) return a.$eq(b);
  return false;
}
function lt(a, b, opname) {
  if (isNum(a) && isNum(b)) return num(a) < num(b);
  if (typeof a === "string" && typeof b === "string") return a < b;
  if (Array.isArray(a) && Array.isArray(b) && (a.$t === 1) === (b.$t === 1)) {
    for (var i = 0; i < a.length && i < b.length; i++) { if (!eq(a[i], b[i])) return lt(a[i], b[i], opname); }
    return a.length < b.length;
  }
  if (a instanceof PyBytes && b instanceof PyBytes) return a.s < b.s;
  if (a instanceof PySet && b instanceof PySet) { if (a.m.size >= b.m.size) return false; var ok = true; a.m.forEach(function (v, h) { if (!b.m.has(h)) ok = false; }); return ok; }
  if (a && a.$lt && b && b.$tn === a.$tn) return a.$lt(b);
  throw pyErrorObj("TypeError", "'" + (opname || "<") + "' not supported between instances of '" + typeName(a) + "' and '" + typeName(b) + "'");
}
function contains(c, x) {
  if (typeof c === "string") { if (typeof x !== "string") throw pyErrorObj("TypeError", "'in <string>' requires string as left operand, not " + typeName(x)); return c.indexOf(x) >= 0; }
  if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) if (eq(c[i], x)) return true; return false; }
  if (c instanceof PyDict) return c.m.has(hkey(x));
  if (c instanceof PySet) return c.m.has(hkey(x));
  if (c instanceof PyBytes) { if (typeof x === "number") return c.s.indexOf(String.fromCharCode(x)) >= 0; if (x instanceof PyBytes) return c.s.indexOf(x.s) >= 0; throw pyErrorObj("TypeError", "a bytes-like object is required, not '" + typeName(x) + "'"); }
  if (c instanceof PyRange) { if (!isIntLike(x)) return false; var v = num(x); return c.c > 0 ? v >= c.a && v < c.b && (v - c.a) % c.c === 0 : v <= c.a && v > c.b && (c.a - v) % -c.c === 0; }
  if (c && c.$contains) return c.$contains(x);
  var it = pyIter(c), r; while (!(r = it.next()).done) if (eq(r.value, x)) return true; return false;
}

/* ---------------------------------------------------------------- truth, iteration */
function truth(x) {
  if (x === null || x === undefined || x === false) return false;
  if (x === true) return true;
  switch (typeof x) { case "number": return x !== 0; case "string": return x.length > 0; case "function": return true; }
  if (x instanceof PyFloat) return x.v !== 0;
  if (Array.isArray(x)) return x.length > 0;
  if (x instanceof PyDict || x instanceof PySet) return x.m.size > 0;
  if (x instanceof PyBytes) return x.s.length > 0;
  if (x instanceof PyRange) return rangeLen(x) > 0;
  if (x.$bool) return x.$bool();
  return true;
}
function rangeLen(r) { if (r.c > 0) return Math.max(0, Math.ceil((r.b - r.a) / r.c)); return Math.max(0, Math.ceil((r.a - r.b) / -r.c)); }
function pyIter(x) {
  if (Array.isArray(x)) { var i = 0; return { next: function () { return i < x.length ? { done: false, value: x[i++] } : { done: true }; } }; }
  if (typeof x === "string") { var j = 0; return { next: function () { return j < x.length ? { done: false, value: x[j++] } : { done: true }; } }; }
  if (x instanceof PyIter) return x;
  if (x instanceof PyRange) { var v = x.a, st = x.c, end = x.b; return { next: function () { if (st > 0 ? v < end : v > end) { var r = v; v += st; return { done: false, value: r }; } return { done: true }; } }; }
  if (x instanceof PyDict) { var ks = []; x.m.forEach(function (kv) { ks.push(kv[0]); }); return pyIter(ks); }
  if (x instanceof PySet) return pyIter(setItems(x));
  if (x instanceof PyBytes) { var b = 0; return { next: function () { return b < x.s.length ? { done: false, value: x.s.charCodeAt(b++) } : { done: true }; } }; }
  if (x && x.$iter) return x.$iter();
  throw pyErrorObj("TypeError", "'" + typeName(x) + "' object is not iterable");
}
function toList(x) {
  if (Array.isArray(x)) return x.slice();
  if (typeof x === "string") return x.split("");
  if (x instanceof PyRange && rangeLen(x) > 5e6) throw pyErrorObj("MemoryError" in EXC ? "MemoryError" : "RuntimeError", "range is too long to turn into a list in the simulator");
  var out = [], it = pyIter(x), r;
  while (!(r = it.next()).done) { out.push(r.value); if (out.length > 5e6) throw pyErrorObj("RuntimeError", "too many items for the simulator"); }
  return out;
}

/* ---------------------------------------------------------------- indexing and slicing */
function toIndex(k, what) {
  if (typeof k === "number") return k;
  if (typeof k === "boolean") return k ? 1 : 0;
  if (k && k.$index) return k.$index();
  throw pyErrorObj("TypeError", what + " indices must be integers or slices, not " + typeName(k));
}
function sliceIdx(len, sl) {
  var st = sl.st === null ? 1 : toIndex(sl.st, "slice");
  if (st === 0) throw pyErrorObj("ValueError", "slice step cannot be zero");
  var lo, hi;
  if (st > 0) {
    lo = sl.lo === null ? 0 : toIndex(sl.lo, "slice"); hi = sl.hi === null ? len : toIndex(sl.hi, "slice");
    if (lo < 0) lo = Math.max(0, lo + len); if (lo > len) lo = len;
    if (hi < 0) hi = Math.max(0, hi + len); if (hi > len) hi = len;
  } else {
    lo = sl.lo === null ? len - 1 : toIndex(sl.lo, "slice"); hi = sl.hi === null ? -1 : toIndex(sl.hi, "slice");
    if (sl.lo !== null) { if (lo < 0) lo = Math.max(-1, lo + len); if (lo >= len) lo = len - 1; }
    if (sl.hi !== null) { if (hi < 0) hi = Math.max(-1, hi + len); if (hi >= len) hi = len - 1; }
  }
  var idx = [];
  if (st > 0) for (var i = lo; i < hi; i += st) idx.push(i); else for (var j = lo; j > hi; j += st) idx.push(j);
  return idx;
}
function getitem(o, k) {
  if (Array.isArray(o)) {
    if (k instanceof PySlice) { var r = sliceIdx(o.length, k).map(function (i) { return o[i]; }); return o.$t === 1 ? tup(r) : r; }
    var i = toIndex(k, o.$t === 1 ? "tuple" : "list"); if (i < 0) i += o.length;
    if (i < 0 || i >= o.length) throw pyErrorObj("IndexError", (o.$t === 1 ? "tuple" : "list") + " index out of range");
    return o[i];
  }
  if (typeof o === "string") {
    if (k instanceof PySlice) { var ix = sliceIdx(o.length, k); if (k.st === null || k.st === 1) return ix.length ? o.slice(ix[0], ix[ix.length - 1] + 1) : ""; return ix.map(function (q) { return o[q]; }).join(""); }
    if (!isIntLike(k)) throw pyErrorObj("TypeError", "string indices must be integers, not '" + typeName(k) + "'");
    var n = num(k); if (n < 0) n += o.length;
    if (n < 0 || n >= o.length) throw pyErrorObj("IndexError", "string index out of range");
    return o[n];
  }
  if (o instanceof PyDict) { var e = o.m.get(hkey(k)); if (!e) { if (o.$missing) return o.$missing(k); throw new PyExc(EXC.KeyError, [k]); } return e[1]; }
  if (o instanceof PyBytes) {
    if (k instanceof PySlice) return new PyBytes(sliceIdx(o.s.length, k).map(function (q) { return o.s[q]; }).join(""));
    var b = toIndex(k, "byte"); if (b < 0) b += o.s.length; if (b < 0 || b >= o.s.length) throw pyErrorObj("IndexError", "index out of range");
    return o.s.charCodeAt(b);
  }
  if (o instanceof PyRange) {
    var len = rangeLen(o); if (k instanceof PySlice) return toList(o).filter(function () { return true; }).slice(0, 0).concat(sliceIdx(len, k).map(function (q) { return o.a + q * o.c; }));
    var ri = toIndex(k, "range"); if (ri < 0) ri += len; if (ri < 0 || ri >= len) throw pyErrorObj("IndexError", "range object index out of range"); return o.a + ri * o.c;
  }
  if (o && o.$getitem) return o.$getitem(k);
  throw pyErrorObj("TypeError", "'" + typeName(o) + "' object is not subscriptable");
}
function setitem(o, k, v) {
  if (Array.isArray(o) && o.$t !== 1) {
    if (k instanceof PySlice) {
      var vals = toList(v), idx = sliceIdx(o.length, k);
      if (k.st === null || k.st === 1) { var lo = idx.length ? idx[0] : Math.min(o.length, Math.max(0, k.lo === null ? 0 : (num(k.lo) < 0 ? num(k.lo) + o.length : num(k.lo)))); o.splice.apply(o, [lo, idx.length].concat(vals)); return; }
      if (vals.length !== idx.length) throw pyErrorObj("ValueError", "attempt to assign sequence of size " + vals.length + " to extended slice of size " + idx.length);
      idx.forEach(function (q, n) { o[q] = vals[n]; }); return;
    }
    var i = toIndex(k, "list"); if (i < 0) i += o.length;
    if (i < 0 || i >= o.length) throw pyErrorObj("IndexError", "list assignment index out of range");
    o[i] = v; return;
  }
  if (o instanceof PyDict) { var h = hkey(k), e = o.m.get(h); if (e) e[1] = v; else o.m.set(h, [k, v]); return; }
  if (o && o.$setitem) return o.$setitem(k, v);
  throw pyErrorObj("TypeError", "'" + typeName(o) + "' object does not support item assignment");
}
function delitem(o, k) {
  if (Array.isArray(o) && o.$t !== 1) {
    if (k instanceof PySlice) { var idx = sliceIdx(o.length, k).sort(function (a, b) { return b - a; }); idx.forEach(function (q) { o.splice(q, 1); }); return; }
    var i = toIndex(k, "list"); if (i < 0) i += o.length;
    if (i < 0 || i >= o.length) throw pyErrorObj("IndexError", "list assignment index out of range");
    o.splice(i, 1); return;
  }
  if (o instanceof PyDict) { var h = hkey(k); if (!o.m.has(h)) throw new PyExc(EXC.KeyError, [k]); o.m.delete(h); return; }
  throw pyErrorObj("TypeError", "'" + typeName(o) + "' object doesn't support item deletion");
}
function mkDict(pairs) { var d = new PyDict(); for (var i = 0; i < pairs.length; i++) setitem(d, pairs[i][0], pairs[i][1]); return d; }
function mkSet(items) { var s = new PySet(); for (var i = 0; i < items.length; i++) s.m.set(hkey(items[i]), items[i]); return s; }
function setItems(s) { var v = []; s.m.forEach(function (x) { v.push(x); }); if (v.length && v.every(function (x) { return typeof x === "number" && x >= 0 && x < 1e6; })) v.sort(function (a, b) { return a - b; }); return v; }
function dictGet(d, k, dflt) { var e = d.m.get(hkey(k)); return e ? e[1] : dflt; }

/* ---------------------------------------------------------------- arithmetic */
function unsupported(o, a, b) { return pyErrorObj("TypeError", "unsupported operand type(s) for " + o + ": '" + typeName(a) + "' and '" + typeName(b) + "'"); }
function bigOp(o, a, b) {
  var A = BigInt(a), B = BigInt(b), r;
  switch (o) { case "&": r = A & B; break; case "|": r = A | B; break; case "^": r = A ^ B; break; case "<<": r = A << B; break; case ">>": r = A >> B; break; }
  return Number(r);
}
function repeatSeq(s, n) {
  n = num(n);
  if (typeof s === "string") return n > 0 ? s.repeat(n) : "";
  if (s instanceof PyBytes) return new PyBytes(n > 0 ? s.s.repeat(n) : "");
  var out = []; for (var i = 0; i < n; i++) out.push.apply(out, s);
  return s.$t === 1 ? tup(out) : out;
}
function binop(o, a, b) {
  var na, nb;
  if (isNum(a) && isNum(b)) {
    na = num(a); nb = num(b);
    var ints = isIntLike(a) && isIntLike(b);
    switch (o) {
      case "+": return ints ? na + nb : F(na + nb);
      case "-": return ints ? na - nb : F(na - nb);
      case "*": return ints ? na * nb : F(na * nb);
      case "/": if (nb === 0) throw pyErrorObj("ZeroDivisionError", ints ? "division by zero" : "float division by zero"); return F(na / nb);
      case "//": if (nb === 0) throw pyErrorObj("ZeroDivisionError", ints ? "integer division or modulo by zero" : "float floor division by zero"); return ints ? Math.floor(na / nb) : F(Math.floor(na / nb));
      case "%": {
        if (nb === 0) throw pyErrorObj("ZeroDivisionError", ints ? "integer modulo by zero" : "float modulo");
        var r = na % nb; if (r !== 0 && (r < 0) !== (nb < 0)) r += nb; return ints ? r : F(r);
      }
      case "**":
        if (ints && nb >= 0) return Math.pow(na, nb);
        if (na === 0 && nb < 0) throw pyErrorObj("ZeroDivisionError", "0.0 cannot be raised to a negative power");
        if (na < 0 && !Number.isInteger(nb)) throw pyErrorObj("ValueError", "negative number cannot be raised to a fractional power in the simulator");
        return F(Math.pow(na, nb));
      case "&": case "|": case "^":
        if (!ints) throw unsupported(o, a, b);
        if (typeof a === "boolean" && typeof b === "boolean") return o === "&" ? a && b : o === "|" ? a || b : a !== b;
        return (Math.abs(na) < 2147483648 && Math.abs(nb) < 2147483648) ? (o === "&" ? na & nb : o === "|" ? na | nb : na ^ nb) : bigOp(o, na, nb);
      case "<<": case ">>":
        if (!ints) throw unsupported(o, a, b);
        if (nb < 0) throw pyErrorObj("ValueError", "negative shift count");
        return o === ">>" ? Math.floor(na / Math.pow(2, nb)) : na * Math.pow(2, nb);
    }
    throw unsupported(o, a, b);
  }
  switch (o) {
    case "+":
      if (typeof a === "string") { if (typeof b === "string") return a + b; throw pyErrorObj("TypeError", 'can only concatenate str (not "' + typeName(b) + '") to str'); }
      if (Array.isArray(a) && Array.isArray(b) && (a.$t === 1) === (b.$t === 1)) { var c = a.concat(b); return a.$t === 1 ? tup(c) : c; }
      if (Array.isArray(a)) throw pyErrorObj("TypeError", 'can only concatenate ' + typeName(a) + ' (not "' + typeName(b) + '") to ' + typeName(a));
      if (a instanceof PyBytes && b instanceof PyBytes) return new PyBytes(a.s + b.s);
      if (a && a.$add) { var r1 = a.$add(b); if (r1 !== undefined) return r1; }
      if (b && b.$radd) { var r2 = b.$radd(a); if (r2 !== undefined) return r2; }
      break;
    case "-":
      if (a instanceof PySet && b instanceof PySet) { var s = new PySet(); a.m.forEach(function (v, h) { if (!b.m.has(h)) s.m.set(h, v); }); return s; }
      if (a && a.$sub) { var r3 = a.$sub(b); if (r3 !== undefined) return r3; }
      break;
    case "*":
      if ((typeof a === "string" || Array.isArray(a) || a instanceof PyBytes) && isIntLike(b)) return repeatSeq(a, b);
      if ((typeof b === "string" || Array.isArray(b) || b instanceof PyBytes) && isIntLike(a)) return repeatSeq(b, a);
      if (typeof a === "string" && b instanceof PyFloat) throw pyErrorObj("TypeError", "can't multiply sequence by non-int of type 'float'");
      if (a && a.$mul) { var r4 = a.$mul(b); if (r4 !== undefined) return r4; }
      if (b && b.$mul) { var r5 = b.$mul(a); if (r5 !== undefined) return r5; }
      break;
    case "/": if (a && a.$div) { var r6 = a.$div(b); if (r6 !== undefined) return r6; } break;
    case "%":
      if (typeof a === "string") return pctFormat(a, b);
      if (a instanceof PyBytes) return new PyBytes(pctFormat(a.s, b));
      break;
    case "&": case "|": case "^":
      if (a instanceof PySet && b instanceof PySet) {
        var out = new PySet();
        if (o === "|") { a.m.forEach(function (v, h) { out.m.set(h, v); }); b.m.forEach(function (v, h) { out.m.set(h, v); }); }
        else if (o === "&") a.m.forEach(function (v, h) { if (b.m.has(h)) out.m.set(h, v); });
        else { a.m.forEach(function (v, h) { if (!b.m.has(h)) out.m.set(h, v); }); b.m.forEach(function (v, h) { if (!a.m.has(h)) out.m.set(h, v); }); }
        return out;
      }
      if (o === "|" && a instanceof PyDict && b instanceof PyDict) { var d = new PyDict(); a.m.forEach(function (kv, h) { d.m.set(h, [kv[0], kv[1]]); }); b.m.forEach(function (kv, h) { d.m.set(h, [kv[0], kv[1]]); }); return d; }
      break;
  }
  if (typeof a === "string" && isNum(b) && o === "+") throw pyErrorObj("TypeError", 'can only concatenate str (not "' + typeName(b) + '") to str');
  if (isNum(a) && typeof b === "string" && o === "+") throw pyErrorObj("TypeError", "unsupported operand type(s) for +: '" + typeName(a) + "' and 'str' (use str() or an f-string to join text and numbers)");
  throw unsupported(o === "**" ? "** or pow()" : o, a, b);
}
function unop(o, a) {
  if (o === "-") { if (isIntLike(a)) return -num(a); if (a instanceof PyFloat) return F(-a.v); if (a && a.$neg) return a.$neg(); }
  if (o === "+") { if (isIntLike(a)) return num(a); if (a instanceof PyFloat) return a; }
  if (o === "~") { if (isIntLike(a)) return -num(a) - 1; }
  throw pyErrorObj("TypeError", "bad operand type for unary " + o + ": '" + typeName(a) + "'");
}
function compare(o, a, b) {
  switch (o) {
    case "==": return eq(a, b);
    case "!=": return !eq(a, b);
    case "<": return lt(a, b, "<");
    case ">": return lt(b, a, ">");
    case "<=": return isNum(a) && isNum(b) ? num(a) <= num(b) : (eq(a, b) || lt(a, b, "<="));
    case ">=": return isNum(a) && isNum(b) ? num(a) >= num(b) : (eq(a, b) || lt(b, a, ">="));
    case "in": return contains(b, a);
    case "not in": return !contains(b, a);
    case "is": return a === b || (a === null && b === undefined) || (a === undefined && b === null) || (typeof a === "number" && a === b);
    case "is not": return !compare("is", a, b);
  }
}

/* ---------------------------------------------------------------- format specs */
function groupDigits(s, sep) { var neg = s[0] === "-" ? "-" : ""; if (neg) s = s.slice(1); return neg + s.replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
function expFix(s) { return s.replace(/e([+-])(\d)$/, "e$10$2"); }
function fmtG(x, p, alt, upper, noType) {
  if (x !== x) return upper ? "NAN" : "nan";
  if (!isFinite(x)) return (x < 0 ? "-" : "") + (upper ? "INF" : "inf");
  if (p === 0) p = 1;
  if (x === 0) { var z = noType ? "0.0" : "0"; return (1 / x < 0 ? "-" : "") + (alt ? (0).toFixed(p - 1) : z); }
  var e = +/e([+-]\d+)$/.exec(x.toExponential(p - 1))[1];
  var s;
  if (e >= -4 && e < p) {
    s = x.toFixed(Math.max(0, p - 1 - e));
    if (!alt && s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, noType ? ".0" : "");
    else if (noType && s.indexOf(".") < 0) s += ".0";
  } else {
    s = x.toExponential(p - 1);
    if (!alt) s = s.replace(/\.?0+e/, "e");
    s = expFix(s);
  }
  return upper ? s.toUpperCase() : s;
}
function formatSpec(v, spec) {
  if (v && typeof v === "object" && v.$format) return v.$format(spec);
  var m = /^(?:([\s\S])?([<>=^]))?([+\- ])?(z)?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
  if (!m) throw pyErrorObj("ValueError", "Invalid format specifier '" + spec + "' for object of type '" + typeName(v) + "'");
  var fill = m[1] || (m[6] && !m[2] ? "0" : " "), align = m[2] || (m[6] ? "=" : null), sign = m[3] || "-", alt = !!m[5];
  var width = m[7] ? +m[7] : 0, group = m[8] || "", prec = m[9] !== undefined ? +m[9] : null, type = m[10] || "";
  var body, neg = false, prefix = "";
  if (typeof v === "string") {
    if (type && type !== "s") throw pyErrorObj("ValueError", "Unknown format code '" + type + "' for object of type 'str'");
    if (sign !== "-" || m[3]) throw pyErrorObj("ValueError", "Sign not allowed in string format specifier");
    body = prec !== null ? v.slice(0, prec) : v;
    align = align || "<";
  } else if (isNum(v)) {
    var isInt = isIntLike(v), x = num(v);
    if (typeof v === "boolean" && !type) { body = v ? "True" : "False"; align = align || "<"; return pad(body, fill, align, width, ""); }
    if (!type) type = isInt ? "d" : "";
    if (type && "bcdoxX".indexOf(type) >= 0 && !isInt) throw pyErrorObj("ValueError", "Unknown format code '" + type + "' for object of type 'float'");
    if (type === "s") throw pyErrorObj("ValueError", "Unknown format code 's' for object of type '" + typeName(v) + "'");
    if (isInt && prec !== null && type && "dbcoxX".indexOf(type) >= 0) throw pyErrorObj("ValueError", "Precision not allowed in integer format specifier");
    neg = x < 0 || (x === 0 && 1 / x < 0 && !isInt); var ax = Math.abs(x);
    switch (type) {
      case "d": case "n": body = isInt ? String(ax) : fmtG(ax, prec === null ? 6 : prec, alt, false, false); break;
      case "b": body = ax.toString(2); if (alt) prefix = "0b"; break;
      case "o": body = ax.toString(8); if (alt) prefix = "0o"; break;
      case "x": body = ax.toString(16); if (alt) prefix = "0x"; break;
      case "X": body = ax.toString(16).toUpperCase(); if (alt) prefix = "0X"; break;
      case "c": body = String.fromCharCode(ax); neg = false; break;
      case "f": case "F": body = !isFinite(ax) ? (ax !== ax ? "nan" : "inf") : ax.toFixed(prec === null ? 6 : prec); if (alt && body.indexOf(".") < 0) body += "."; if (type === "F") body = body.toUpperCase(); break;
      case "e": case "E": body = !isFinite(ax) ? (ax !== ax ? "nan" : "inf") : expFix(ax.toExponential(prec === null ? 6 : prec)); if (type === "E") body = body.toUpperCase(); break;
      case "g": case "G": body = fmtG(ax, prec === null ? 6 : prec, alt, type === "G", false); break;
      case "%": body = (ax * 100).toFixed(prec === null ? 6 : prec) + "%"; break;
      case "": body = prec === null ? floatRepr(ax) : fmtG(ax, prec, alt, false, true); break;
    }
    if (group && (type === "" || "dfF%".indexOf(type) >= 0)) { var parts = body.split("."); parts[0] = groupDigits(parts[0], group); body = parts.join("."); }
    else if (group && type && "bxXo".indexOf(type) >= 0) body = body.replace(/\B(?=(\w{4})+(?!\w))/g, "_");
    var sgn = neg ? "-" : sign === "+" ? "+" : sign === " " ? " " : "";
    align = align || ">";
    if (align === "=") return sgn + prefix + pad(body, fill, ">", width - sgn.length - prefix.length, "");
    return pad(sgn + prefix + body, fill, align, width, "");
  } else {
    if (spec === "") return str(v);
    throw pyErrorObj("TypeError", "unsupported format string passed to " + typeName(v) + ".__format__");
  }
  return pad(body, fill, align, width, "");
}
function pad(s, fill, align, width) {
  if (s.length >= width) return s;
  var n = width - s.length;
  if (align === "<") return s + fill.repeat(n);
  if (align === "^") return fill.repeat(Math.floor(n / 2)) + s + fill.repeat(n - Math.floor(n / 2));
  return fill.repeat(n) + s;
}
function pctFormat(fmt, args) {
  var list, mapping = null, ai = 0;
  if (Array.isArray(args) && args.$t === 1) list = args; else if (args instanceof PyDict) { mapping = args; list = [args]; } else list = [args];
  var out = fmt.replace(/%(\([^)]*\))?([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?([diouxXeEfFgGcrsa%])/g, function (all, key, flags, w, p, conv) {
    if (conv === "%") return "%";
    function nextArg() { if (ai >= list.length) throw pyErrorObj("TypeError", "not enough arguments for format string"); return list[ai++]; }
    var v;
    if (key) { if (!mapping) throw pyErrorObj("TypeError", "format requires a mapping"); v = getitem(mapping, key.slice(1, -1)); }
    if (w === "*") w = num(nextArg()); if (p === "*") p = num(nextArg());
    if (!key) v = nextArg();
    var spec = "";
    var left = flags.indexOf("-") >= 0, zero = flags.indexOf("0") >= 0 && !left;
    if (left) spec += "<";
    if (flags.indexOf("+") >= 0) spec += "+"; else if (flags.indexOf(" ") >= 0) spec += " ";
    if (flags.indexOf("#") >= 0) spec += "#";
    if (zero) spec += "0";
    if (w) spec += w;
    if (conv === "s" || conv === "r" || conv === "a") {
      var sv = conv === "s" ? str(v) : repr(v);
      if (p !== undefined) sv = sv.slice(0, +p);
      return pad(sv, " ", left ? "<" : ">", w ? +w : 0);
    }
    if (!isNum(v)) throw pyErrorObj("TypeError", "%" + conv + " format: a real number is required, not " + typeName(v));
    if ("diu".indexOf(conv) >= 0) return formatSpec(Math.trunc(num(v)), spec + "d");
    if ("oxX".indexOf(conv) >= 0) { if (!isIntLike(v)) throw pyErrorObj("TypeError", "%" + conv + " format: an integer is required, not float"); return formatSpec(v, spec + conv); }
    if (conv === "c") return String.fromCharCode(num(v));
    if (p !== undefined) spec += "." + p;
    else if ("eEfFgG".indexOf(conv) >= 0) spec += ".6";
    return formatSpec(isIntLike(v) ? F(num(v)) : v, spec + conv);
  });
  if (ai < list.length && !mapping) throw pyErrorObj("TypeError", "not all arguments converted during string formatting");
  return out;
}

/* ---------------------------------------------------------------- str.format */
function strFormat(rt, s, args, kw) {
  var auto = 0, out = "", i = 0;
  while (i < s.length) {
    var c = s[i];
    if (c === "{" && s[i + 1] === "{") { out += "{"; i += 2; continue; }
    if (c === "}" && s[i + 1] === "}") { out += "}"; i += 2; continue; }
    if (c === "}") throw pyErrorObj("ValueError", "Single '}' encountered in format string");
    if (c !== "{") { out += c; i++; continue; }
    var depth = 1, j = i + 1;
    while (j < s.length && depth) { if (s[j] === "{") depth++; else if (s[j] === "}") depth--; if (depth) j++; }
    if (depth) throw pyErrorObj("ValueError", "Single '{' encountered in format string");
    var field = s.slice(i + 1, j), spec = "", conv = null, ci = -1, d2 = 0;
    for (var q = 0; q < field.length; q++) { var ch = field[q]; if (ch === "[") d2++; else if (ch === "]") d2--; else if (d2 === 0 && (ch === ":" || ch === "!")) { ci = q; break; } }
    var name = ci >= 0 ? field.slice(0, ci) : field, rest = ci >= 0 ? field.slice(ci) : "";
    if (rest[0] === "!") { conv = rest[1]; rest = rest.slice(2); }
    if (rest[0] === ":") spec = rest.slice(1);
    if (/\{/.test(spec)) spec = strFormat(rt, spec, args, kw);
    var m = /^([^.[]*)(.*)$/.exec(name), base = m[1], v;
    if (base === "") { v = args[auto++]; if (auto > args.length) throw pyErrorObj("IndexError", "Replacement index " + (auto - 1) + " out of range for positional args tuple"); }
    else if (/^\d+$/.test(base)) { if (+base >= args.length) throw pyErrorObj("IndexError", "Replacement index " + base + " out of range for positional args tuple"); v = args[+base]; }
    else { if (!kw || !(base in kw)) throw new PyExc(EXC.KeyError, [base]); v = kw[base]; }
    var acc = m[2], am;
    while (acc && (am = /^(?:\.(\w+)|\[([^\]]*)\])/.exec(acc))) {
      if (am[1]) v = rt.ga(v, am[1]); else v = getitem(v, /^\d+$/.test(am[2]) ? +am[2] : am[2]);
      acc = acc.slice(am[0].length);
    }
    if (conv === "r") v = repr(v); else if (conv === "s") v = str(v);
    out += formatSpec(v, spec);
    i = j + 1;
  }
  return out;
}

/* ---------------------------------------------------------------- string / list / dict methods */
function argN(args, n, name, min) { if (args.length < (min === undefined ? n : min) || args.length > n) throw pyErrorObj("TypeError", name + "() takes " + (min !== undefined && min !== n ? "from " + min + " to " + n : "exactly " + n) + " argument" + (n === 1 ? "" : "s") + " (" + args.length + " given)"); }
function needStr(x, what) { if (typeof x !== "string") throw pyErrorObj("TypeError", what + " must be str, not " + typeName(x)); return x; }
function pyStrip(s, chars, l, r) {
  if (chars === null || chars === undefined) { if (l) s = s.replace(/^\s+/, ""); if (r) s = s.replace(/\s+$/, ""); return s; }
  var a = 0, b = s.length; if (l) while (a < b && chars.indexOf(s[a]) >= 0) a++; if (r) while (b > a && chars.indexOf(s[b - 1]) >= 0) b--; return s.slice(a, b);
}
function pySplit(s, sep, max) {
  if (max === undefined || max === null) max = -1;
  if (sep === null || sep === undefined) {
    var parts = [], t = s.replace(/^\s+/, "");
    while (t.length) {
      if (max >= 0 && parts.length === max) { parts.push(t.replace(/\s+$/, "")); break; }
      var m = /\s+/.exec(t); if (!m) { parts.push(t); break; }
      parts.push(t.slice(0, m.index)); t = t.slice(m.index + m[0].length);
    }
    return parts;
  }
  if (sep === "") throw pyErrorObj("ValueError", "empty separator");
  var out = [], rest = s;
  while (true) { var i = rest.indexOf(sep); if (i < 0 || (max >= 0 && out.length === max)) { out.push(rest); break; } out.push(rest.slice(0, i)); rest = rest.slice(i + sep.length); }
  return out;
}
var STR_M = {
  upper: function (s) { return s.toUpperCase(); }, lower: function (s) { return s.toLowerCase(); }, casefold: function (s) { return s.toLowerCase(); },
  swapcase: function (s) { return s.replace(/[a-zA-Z]/g, function (c) { return c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(); }); },
  title: function (s) { return s.toLowerCase().replace(/(^|[^a-zA-Z])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); },
  capitalize: function (s) { return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); },
  strip: function (s, a) { return pyStrip(s, a[0], true, true); }, lstrip: function (s, a) { return pyStrip(s, a[0], true, false); }, rstrip: function (s, a) { return pyStrip(s, a[0], false, true); },
  split: function (s, a, kw) { return pySplit(s, kw && "sep" in kw ? kw.sep : a[0], kw && "maxsplit" in kw ? kw.maxsplit : a[1]); },
  rsplit: function (s, a, kw) { var sep = kw && "sep" in kw ? kw.sep : a[0], max = kw && "maxsplit" in kw ? kw.maxsplit : a[1]; if (max === undefined || max < 0) return pySplit(s, sep); var parts = pySplit(s, sep); if (parts.length <= max + 1) return parts; var j = sep === null || sep === undefined ? " " : sep; return [parts.slice(0, parts.length - max).join(j)].concat(parts.slice(parts.length - max)); },
  splitlines: function (s, a) { var p = s.split(/\r\n|\r|\n/); if (p.length && p[p.length - 1] === "") p.pop(); return p; },
  join: function (s, a) { var items = toList(a[0]); items.forEach(function (x, i) { if (typeof x !== "string") throw pyErrorObj("TypeError", "sequence item " + i + ": expected str instance, " + typeName(x) + " found"); }); return items.join(s); },
  replace: function (s, a) { needStr(a[0], "replace() argument 1"); var n = a[2] === undefined ? -1 : num(a[2]); if (n < 0) return s.split(a[0]).join(str(a[1])); var parts = s.split(a[0]); if (parts.length - 1 <= n) return parts.join(a[1]); return parts.slice(0, n + 1).join(a[1]) + a[0] + parts.slice(n + 1).join(a[0]); },
  startswith: function (s, a) { var p = a[0]; if (Array.isArray(p)) return p.some(function (x) { return s.startsWith(x); }); return s.startsWith(needStr(p, "startswith first arg"), a[1] || 0); },
  endswith: function (s, a) { var p = a[0]; if (Array.isArray(p)) return p.some(function (x) { return s.endsWith(x); }); return s.endsWith(needStr(p, "endswith first arg")); },
  find: function (s, a) { return s.indexOf(a[0], a[1] || 0); }, rfind: function (s, a) { return s.lastIndexOf(a[0]); },
  index: function (s, a) { var i = s.indexOf(a[0], a[1] || 0); if (i < 0) throw pyErrorObj("ValueError", "substring not found"); return i; },
  count: function (s, a) { if (a[0] === "") return s.length + 1; return s.split(a[0]).length - 1; },
  isdigit: function (s) { return /^[0-9]+$/.test(s); }, isdecimal: function (s) { return /^[0-9]+$/.test(s); }, isnumeric: function (s) { return /^[0-9]+$/.test(s); },
  isalpha: function (s) { return /^[a-zA-Z\u00c0-\uffff]+$/.test(s); }, isalnum: function (s) { return /^[a-zA-Z0-9\u00c0-\uffff]+$/.test(s); },
  isspace: function (s) { return /^\s+$/.test(s); }, isupper: function (s) { return /[A-Z]/.test(s) && s === s.toUpperCase(); }, islower: function (s) { return /[a-z]/.test(s) && s === s.toLowerCase(); },
  isidentifier: function (s) { return /^[A-Za-z_]\w*$/.test(s); },
  ljust: function (s, a) { return pad(s, a[1] || " ", "<", num(a[0])); }, rjust: function (s, a) { return pad(s, a[1] || " ", ">", num(a[0])); }, center: function (s, a) { return pad(s, a[1] || " ", "^", num(a[0])); },
  zfill: function (s, a) { var w = num(a[0]), sg = /^[+-]/.test(s) ? s[0] : ""; var b = sg ? s.slice(1) : s; return sg + pad(b, "0", ">", w - sg.length); },
  encode: function (s) { return new PyBytes(utf8Encode(s)); },
  partition: function (s, a) { var i = s.indexOf(a[0]); return i < 0 ? tup([s, "", ""]) : tup([s.slice(0, i), a[0], s.slice(i + a[0].length)]); },
  rpartition: function (s, a) { var i = s.lastIndexOf(a[0]); return i < 0 ? tup(["", "", s]) : tup([s.slice(0, i), a[0], s.slice(i + a[0].length)]); },
  removeprefix: function (s, a) { return s.startsWith(a[0]) ? s.slice(a[0].length) : s; }, removesuffix: function (s, a) { return a[0] && s.endsWith(a[0]) ? s.slice(0, -a[0].length) : s; },
  expandtabs: function (s) { return s.replace(/\t/g, "        "); }
};
var BYTES_M = {
  decode: function (b, a, kw) { var errors = (kw && kw.errors) || a[1]; return utf8Decode(b.s, errors === "ignore" || errors === "replace"); },
  strip: function (b, a) { return new PyBytes(pyStrip(b.s, a[0] ? a[0].s : null, true, true)); },
  rstrip: function (b, a) { return new PyBytes(pyStrip(b.s, a[0] ? a[0].s : null, false, true)); },
  lstrip: function (b, a) { return new PyBytes(pyStrip(b.s, a[0] ? a[0].s : null, true, false)); },
  split: function (b, a) { return pySplit(b.s, a[0] ? a[0].s : null).map(function (x) { return new PyBytes(x); }); },
  startswith: function (b, a) { return b.s.startsWith(a[0].s); }, endswith: function (b, a) { return b.s.endsWith(a[0].s); },
  upper: function (b) { return new PyBytes(b.s.toUpperCase()); }, lower: function (b) { return new PyBytes(b.s.toLowerCase()); },
  hex: function (b) { return b.s.split("").map(function (c) { return ("0" + c.charCodeAt(0).toString(16)).slice(-2); }).join(""); },
  find: function (b, a) { return b.s.indexOf(a[0] instanceof PyBytes ? a[0].s : String.fromCharCode(a[0])); },
  replace: function (b, a) { return new PyBytes(b.s.split(a[0].s).join(a[1].s)); },
  isdigit: function (b) { return /^[0-9]+$/.test(b.s); }
};
var LIST_M = {
  append: function (l, a) { argN(a, 1, "list.append"); l.push(a[0]); return null; },
  extend: function (l, a) { l.push.apply(l, toList(a[0])); return null; },
  insert: function (l, a) { var i = num(a[0]); if (i < 0) i = Math.max(0, i + l.length); l.splice(Math.min(i, l.length), 0, a[1]); return null; },
  pop: function (l, a) { if (!l.length) throw pyErrorObj("IndexError", "pop from empty list"); var i = a.length ? num(a[0]) : l.length - 1; if (i < 0) i += l.length; if (i < 0 || i >= l.length) throw pyErrorObj("IndexError", "pop index out of range"); return l.splice(i, 1)[0]; },
  remove: function (l, a) { for (var i = 0; i < l.length; i++) if (eq(l[i], a[0])) { l.splice(i, 1); return null; } throw pyErrorObj("ValueError", "list.remove(x): x not in list"); },
  index: function (l, a) { for (var i = a[1] ? num(a[1]) : 0; i < l.length; i++) if (eq(l[i], a[0])) return i; throw pyErrorObj("ValueError", repr(a[0]) + " is not in list"); },
  count: function (l, a) { var n = 0; l.forEach(function (x) { if (eq(x, a[0])) n++; }); return n; },
  reverse: function (l) { l.reverse(); return null; },
  clear: function (l) { l.length = 0; return null; },
  copy: function (l) { return l.slice(); }
};
var TUPLE_M = { index: LIST_M.index, count: LIST_M.count };
var DICT_M = {
  get: function (d, a) { var e = d.m.get(hkey(a[0])); return e ? e[1] : (a.length > 1 ? a[1] : null); },
  keys: function (d) { return dictView(d, 0); }, values: function (d) { return dictView(d, 1); }, items: function (d) { return dictView(d, 2); },
  pop: function (d, a) { var h = hkey(a[0]), e = d.m.get(h); if (!e) { if (a.length > 1) return a[1]; throw new PyExc(EXC.KeyError, [a[0]]); } d.m.delete(h); return e[1]; },
  popitem: function (d) { if (!d.m.size) throw new PyExc(EXC.KeyError, ["popitem(): dictionary is empty"]); var last; d.m.forEach(function (kv, h) { last = h; }); var e = d.m.get(last); d.m.delete(last); return tup([e[0], e[1]]); },
  setdefault: function (d, a) { var h = hkey(a[0]), e = d.m.get(h); if (e) return e[1]; var v = a.length > 1 ? a[1] : null; d.m.set(h, [a[0], v]); return v; },
  update: function (d, a, kw) {
    if (a[0] instanceof PyDict) a[0].m.forEach(function (kv) { setitem(d, kv[0], kv[1]); });
    else if (a[0] !== undefined) toList(a[0]).forEach(function (p) { var pr = toList(p); setitem(d, pr[0], pr[1]); });
    if (kw) for (var k in kw) setitem(d, k, kw[k]);
    return null;
  },
  clear: function (d) { d.m.clear(); return null; },
  copy: function (d) { var c = new PyDict(); d.m.forEach(function (kv, h) { c.m.set(h, [kv[0], kv[1]]); }); return c; }
};
function DictView(d, kind) { this.d = d; this.kind = kind; }
DictView.prototype = {
  $tn: "dict_view",
  $iter: function () { var out = [], k = this.kind; this.d.m.forEach(function (kv) { out.push(k === 0 ? kv[0] : k === 1 ? kv[1] : tup([kv[0], kv[1]])); }); return pyIter(out); },
  $len: function () { return this.d.m.size; },
  $bool: function () { return this.d.m.size > 0; },
  $contains: function (x) { if (this.kind === 0) return this.d.m.has(hkey(x)); return contains(toList(this), x); },
  $repr: function () { var n = ["dict_keys", "dict_values", "dict_items"][this.kind]; return n + "(" + repr(toList(this)) + ")"; }
};
function dictView(d, k) { return new DictView(d, k); }
var SET_M = {
  add: function (s, a) { s.m.set(hkey(a[0]), a[0]); return null; },
  remove: function (s, a) { var h = hkey(a[0]); if (!s.m.has(h)) throw new PyExc(EXC.KeyError, [a[0]]); s.m.delete(h); return null; },
  discard: function (s, a) { s.m.delete(hkey(a[0])); return null; },
  pop: function (s) { if (!s.m.size) throw new PyExc(EXC.KeyError, ["pop from an empty set"]); var h = s.m.keys().next().value, v = s.m.get(h); s.m.delete(h); return v; },
  clear: function (s) { s.m.clear(); return null; },
  copy: function (s) { var c = new PySet(); s.m.forEach(function (v, h) { c.m.set(h, v); }); return c; },
  update: function (s, a) { a.forEach(function (it) { toList(it).forEach(function (x) { s.m.set(hkey(x), x); }); }); return null; },
  union: function (s, a) { var c = SET_M.copy(s); SET_M.update(c, a); return c; },
  intersection: function (s, a) { return binop("&", s, mkSet(toList(a[0]))); },
  difference: function (s, a) { return binop("-", s, mkSet(toList(a[0]))); },
  symmetric_difference: function (s, a) { return binop("^", s, mkSet(toList(a[0]))); },
  issubset: function (s, a) { var o = mkSet(toList(a[0])), ok = true; s.m.forEach(function (v, h) { if (!o.m.has(h)) ok = false; }); return ok; },
  issuperset: function (s, a) { var o = mkSet(toList(a[0])), ok = true; o.m.forEach(function (v, h) { if (!s.m.has(h)) ok = false; }); return ok; },
  isdisjoint: function (s, a) { var o = mkSet(toList(a[0])), ok = true; o.m.forEach(function (v, h) { if (s.m.has(h)) ok = false; }); return ok; }
};
var FLOAT_M = { is_integer: function (f) { return Number.isInteger(f.v); }, hex: function (f) { return f.v.toString(16); } };
var INT_M = { bit_length: function (i) { return i === 0 ? 0 : Math.floor(Math.log2(Math.abs(i))) + 1; }, to_bytes: function (i, a) { var n = num(a[0]), s = ""; var be = a[1] !== "little"; for (var k = 0; k < n; k++) s += String.fromCharCode(Math.floor(i / Math.pow(256, k)) & 255); return new PyBytes(be ? s.split("").reverse().join("") : s); } };
function methodTable(o) {
  if (typeof o === "string") return STR_M;
  if (Array.isArray(o)) return o.$t === 1 ? TUPLE_M : LIST_M;
  if (o instanceof PyDict) return DICT_M;
  if (o instanceof PySet) return SET_M;
  if (o instanceof PyBytes) return BYTES_M;
  if (o instanceof PyFloat) return FLOAT_M;
  if (typeof o === "number") return INT_M;
  return null;
}

/* IoT simulator: the Python interpreter state ($p in compiled code), builtins, threads and tracebacks. */
"use strict";

function PyRuntime(sim, opts) {
  this.sim = sim; this.U = PY_UNBOUND; this.mods = {}; this.file = (opts && opts.file) || "main.py";
  this.srcLines = []; this.topStack = []; this.edgeFns = []; this.threads = []; this.exitHooks = []; this.cbQueue = []; this.cbTask = null;
  this.builtins = makeBuiltins(this);
}
PyRuntime.prototype = {
  F: F, tup: tup, repr: repr, str: str, Star: function (v) { return new Star(v); },
  B_: function (s) { return new PyBytes(s); },
  tr: truth, iter: pyIter, getitem: getitem, setitem: setitem, delitem: delitem,
  slice: function (lo, hi, st) { return new PySlice(lo, hi, st); },
  op: binop, un: unop, cmp: compare,
  mkDict: mkDict, mkSet: mkSet,
  format: function (v, spec) { return spec === "" ? str(v) : formatSpec(v, spec); },
  tupleOf: function (a) { return tup(a); },
  spread: function (items) { var out = []; for (var i = 0; i < items.length; i++) { var x = items[i]; if (x instanceof Star) out.push.apply(out, toList(x.v)); else out.push(x); } return out; },
  kwargs: function (list) {
    var kw = Object.create(null);
    for (var i = 0; i < list.length; i++) {
      var k = list[i][0], v = list[i][1];
      if (k === null) { if (!(v instanceof PyDict)) throw this.exc("TypeError", "argument after ** must be a mapping, not " + typeName(v)); v.m.forEach(function (kv) { kw[str(kv[0])] = kv[1]; }); }
      else { if (k in kw) throw this.exc("SyntaxError", "keyword argument repeated: " + k); kw[k] = v; }
    }
    return kw;
  },
  genOf: function (arr) { var it = pyIter(arr); return new PyIter(function () { return it.next(); }, "generator"); },
  exc: function (name, msg) { return pyErrorObj(name, msg); },
  unb: function (name, local) {
    if (local) throw this.exc("UnboundLocalError", "cannot access local variable '" + name + "' where it is not associated with a value");
    throw this.exc("NameError", "name '" + name + "' is not defined");
  },
  bi: function (name) {
    var b = this.builtins[name];
    if (b !== undefined) return b;
    var hint = "";
    var MODS = { time: "import time", GPIO: "import RPi.GPIO as GPIO", math: "import math", random: "import random", csv: "import csv", glob: "import glob", os: "import os", sys: "import sys", socket: "import socket", datetime: "from datetime import datetime", sleep: "from time import sleep", statistics: "import statistics", board: "import board", adafruit_dht: "import adafruit_dht", pause: "from signal import pause", LED: "from gpiozero import LED", Button: "from gpiozero import Button" };
    if (MODS[name]) hint = ". Did you forget to import it? (" + MODS[name] + ")";
    else if (name === "true" || name === "false" || name === "null" || name === "none") hint = ". Did you mean: '" + (name === "null" || name === "none" ? "None" : name[0].toUpperCase() + name.slice(1)) + "'?";
    else {
      var near = Object.keys(this.builtins).filter(function (k) { return k.toLowerCase() === name.toLowerCase(); })[0];
      if (near) hint = ". Did you mean: '" + near + "'?";
    }
    throw this.exc("NameError", "name '" + name + "' is not defined" + hint);
  },
  iop: function (o, a, b) {
    if (o === "+" && Array.isArray(a) && a.$t !== 1) { a.push.apply(a, toList(b)); return a; }
    if (o === "|" && a instanceof PyDict && b instanceof PyDict) { b.m.forEach(function (kv, h) { a.m.set(h, [kv[0], kv[1]]); }); return a; }
    if (o === "|" && a instanceof PySet && b instanceof PySet) { b.m.forEach(function (v, h) { a.m.set(h, v); }); return a; }
    return binop(o, a, b);
  },
  unpack: function (v, n, star) {
    var arr = Array.isArray(v) ? v : toList(v);
    if (star < 0) {
      if (arr.length < n) throw this.exc("ValueError", "not enough values to unpack (expected " + n + ", got " + arr.length + ")");
      if (arr.length > n) throw this.exc("ValueError", "too many values to unpack (expected " + n + ")");
      return arr;
    }
    if (arr.length < n - 1) throw this.exc("ValueError", "not enough values to unpack (expected at least " + (n - 1) + ", got " + arr.length + ")");
    var after = n - 1 - star, out = arr.slice(0, star);
    out.push(arr.slice(star, arr.length - after));
    return out.concat(arr.slice(arr.length - after));
  },
  /* exceptions */
  mkExc: function (name, args) { return new PyExc(EXC[name], args); },
  toExc: function (v) {
    if (v instanceof PyExc) return v;
    if (v instanceof PyExcType) return new PyExc(v, []);
    throw this.exc("TypeError", "exceptions must derive from BaseException");
  },
  /* the traceback is taken where the exception first passes a try, before finally blocks run */
  mark: function (e) { var x = this.wrapExc(e); if (!x.tb && !(x.cls === EXC.SystemExit)) x.tb = this.snap(this.stack()); return x; },
  wrapExc: function (e) {
    if (e instanceof PyExc) return e;
    if (e instanceof SimError) { var x = this.exc(e.pyName || "RuntimeError", e.message); x.tb = null; return x; }
    if (e instanceof RangeError && /call stack/i.test(e.message)) return this.exc("RecursionError", "maximum recursion depth exceeded");
    if (typeof console !== "undefined" && this.sim.debug) console.error(e);
    return this.exc("SystemError", "simulator problem: " + (e && e.message || e));
  },
  excMatch: function (e, t) {
    if (Array.isArray(t)) { for (var i = 0; i < t.length; i++) if (this.excMatch(e, t[i])) return true; return false; }
    if (!(t instanceof PyExcType)) throw this.exc("TypeError", "catching classes that do not inherit from BaseException is not allowed");
    return excIsA(e.cls, t);
  },
  stack: function () { var t = this.sim.cur; if (!t) return this.topStack; return t.pyStack || (t.pyStack = []); },
  snap: function (st, task) {
    var frames = [], thread = task ? task.pyThread : (this.sim.cur && this.sim.cur.pyThread);
    var names = thread ? st.map(function (f) { return f.name; }) : ["<module>"].concat(st.map(function (f) { return f.name; }));
    var lines = (thread ? st.slice(1) : st).map(function (f) { return f.line; }).concat([this.sim.ln]);
    for (var i = 0; i < names.length; i++) frames.push({ fn: names[i], line: lines[i] });
    return frames;
  },
  tbText: function (x) {
    var self = this, out = "Traceback (most recent call last):\n";
    (x.tb || []).forEach(function (f) {
      out += '  File "' + self.file + '", line ' + f.line + ", in " + f.fn + "\n";
      var src = self.srcLines[f.line - 1]; if (src && src.trim()) out += "    " + src.trim() + "\n";
    });
    var msg = str(x);
    return out + x.cls.name + (msg ? ": " + msg : "") + "\n";
  },
  lastLine: function (x) { return x.tb && x.tb.length ? x.tb[x.tb.length - 1].line : this.sim.ln; },
  /* functions */
  mkFunc: function (name, spec, defaults, gen) { return new PyFunc(name, spec, defaults, gen); },
  bind: function (f, args, kw) {
    var spec = f.spec, out = [], ai = 0, kwOnly = false, used = kw ? Object.create(null) : null, missing = [], npos = 0, hasVar = false, fname = f.name + "()";
    for (var j = 0; j < spec.length; j++) {
      var name = spec[j][0], kind = spec[j][1];
      if (kind === "pos") {
        if (!kwOnly) npos++;
        if (!kwOnly && ai < args.length) {
          if (kw && name in kw) throw this.exc("TypeError", fname + " got multiple values for argument '" + name + "'");
          out.push(args[ai++]);
        } else if (kw && name in kw) { out.push(kw[name]); used[name] = 1; }
        else if (f.defaults[j] !== undefined) out.push(f.defaults[j]);
        else { missing.push(name); out.push(undefined); }
      } else if (kind === "var") { out.push(tup(args.slice(ai))); ai = args.length; kwOnly = true; hasVar = true; }
      else if (kind === "star") kwOnly = true;
      else if (kind === "kw") {
        var d = new PyDict(); if (kw) for (var k in kw) if (!used[k]) { setitem(d, k, kw[k]); used[k] = 1; }
        out.push(d);
      }
    }
    if (ai < args.length) throw this.exc("TypeError", fname + " takes " + npos + " positional argument" + (npos === 1 ? "" : "s") + " but " + args.length + (args.length === 1 ? " was" : " were") + " given");
    if (missing.length) throw this.exc("TypeError", fname + " missing " + missing.length + " required positional argument" + (missing.length === 1 ? "" : "s") + ": " + missing.map(function (m) { return "'" + m + "'"; }).join(" and "));
    if (kw) for (var k2 in kw) if (!used[k2]) throw this.exc("TypeError", fname + " got an unexpected keyword argument '" + k2 + "'");
    return out;
  },
  call: function* (f, args, kw) {
    if (f instanceof PyFunc) {
      var a = this.bind(f, args, kw), sim = this.sim, st = this.stack();
      if (st.length > 300) throw this.exc("RecursionError", "maximum recursion depth exceeded");
      var line = sim.ln; st.push({ name: f.name, line: line });
      try { return yield* f.gen.apply(null, a); }
      catch (e) { e = this.wrapExc(e); if (!e.tb) e.tb = this.snap(st); throw e; }
      finally { st.pop(); sim.ln = line; }
    }
    if (typeof f === "function") return isGenFn(f) ? yield* f(args, kw || null) : f(args, kw || null);
    if (f instanceof PyExcType) { if (kw) throw this.exc("TypeError", f.name + "() takes no keyword arguments"); return new PyExc(f, args.slice()); }
    if (f && f.$call) return yield* f.$call(args, kw);
    throw this.exc("TypeError", "'" + typeName(f) + "' object is not callable" + (typeof f === "number" || f instanceof PyFloat ? " (missing * between two values?)" : ""));
  },
  callm: function* (o, name, args, kw) {
    var tbl = methodTable(o);
    if (tbl) {
      if (typeof o === "string" && name === "format") return strFormat(this, o, args, kw);
      if (Array.isArray(o) && o.$t !== 1 && name === "sort") return yield* this.sortList(o, kw);
      var m = tbl[name];
      if (m) return m(o, args, kw);
      throw this.attrErr(o, name);
    }
    if (o instanceof PyModule) { var v = o.d[name]; if (v === undefined) throw this.attrErr(o, name); return yield* this.call(v, args, kw); }
    if (o !== null && typeof o === "object" && !(o instanceof PyFunc) && !(o instanceof PyExc)) {
      var m2 = o[name];
      if (typeof m2 === "function" && !m2.$tname && name[0] !== "_" && name[0] !== "$") return isGenFn(m2) ? yield* m2.call(o, args, kw || null) : m2.call(o, args, kw || null);
    }
    return yield* this.call(this.ga(o, name), args, kw);
  },
  attrErr: function (o, name) {
    if (o instanceof PyModule) return this.exc("AttributeError", "module '" + o.name + "' has no attribute '" + name + "'");
    if (o === null) return this.exc("AttributeError", "'NoneType' object has no attribute '" + name + "' (the value is None: did a function forget to return something?)");
    return this.exc("AttributeError", "'" + typeName(o) + "' object has no attribute '" + name + "'");
  },
  ga: function (o, name) {
    if (o instanceof PyModule) {
      var v = o.d[name];
      if (v === undefined && PY_MODULES[o.name + "." + name]) v = this.imp(o.name + "." + name, true);
      if (v === undefined) throw this.attrErr(o, name);
      return v;
    }
    var tbl = methodTable(o), self = this;
    if (tbl) {
      if (typeof o === "string" && name === "format") return function (a, k) { return strFormat(self, o, a, k); };
      if (Array.isArray(o) && name === "sort" && o.$t !== 1) { var g = function* (a, k) { return yield* self.sortList(o, k); }; return g; }
      if (tbl[name]) return function (a, k) { return tbl[name](o, a, k); };
      if (o instanceof PyFloat && (name === "real")) return o;
      if (typeof o === "number" && (name === "real" || name === "numerator")) return o;
      throw this.attrErr(o, name);
    }
    if (o instanceof PyExc) { if (name === "args") return tup(o.args.slice()); if (name === "errno" && o.errno !== undefined) return o.errno; throw this.attrErr(o, name); }
    if (o instanceof PyFunc) { if (name === "__name__") return o.name; if (o.attrs && name in o.attrs) return o.attrs[name]; throw this.attrErr(o, name); }
    if (o instanceof PyExcType) { if (name === "__name__") return o.name; throw this.attrErr(o, name); }
    if (typeof o === "function") {
      if (name === "__name__") return o.$tname || o.$name || "f";
      if (o.$static && o.$static[name] !== undefined) return o.$static[name];
      throw this.exc("AttributeError", "type object '" + (o.$tname || o.$name) + "' has no attribute '" + name + "'");
    }
    if (o !== null && typeof o === "object" && name[0] !== "_" && name[0] !== "$") {
      var x = o[name];
      if (x !== undefined) {
        if (typeof x === "function" && !x.$tname) { var fn = x, b = isGenFn(fn) ? function* (a, k) { return yield* fn.call(o, a, k); } : function (a, k) { return fn.call(o, a, k); }; b.$name = name; b.$self = o; b.$fn = fn; return b; }
        return x;
      }
    }
    if (name === "__class__") return this.builtins.type([o]);
    throw this.attrErr(o, name);
  },
  sa: function (o, name, v) {
    if (o instanceof PyModule) { o.d[name] = v; return; }
    if (o instanceof PyFunc) { (o.attrs || (o.attrs = {}))[name] = v; return; }
    if (o !== null && typeof o === "object" && !methodTable(o) && !(o instanceof PyExc) && name[0] !== "_" && name[0] !== "$") {
      var p = o, desc;
      while (p && !(desc = Object.getOwnPropertyDescriptor(p, name))) p = Object.getPrototypeOf(p);
      if (desc && desc.set) { o[name] = v; return; }
      if (desc && desc.get) throw this.exc("AttributeError", "property '" + name + "' of '" + typeName(o) + "' object has no setter (it can only be read)");
      if (o.$open || (desc && Object.prototype.hasOwnProperty.call(o, name) && typeof desc.value !== "function")) { o[name] = v; return; }
    }
    if (o instanceof PyExc) { o[name] = v; return; }
    throw this.exc("AttributeError", "'" + typeName(o) + "' object has no attribute '" + name + "'" + (o !== null && typeof o === "object" && !methodTable(o) ? " (check the spelling)" : ""));
  },
  sortList: function* (l, kw) {
    var key = kw && kw.key !== undefined ? kw.key : null, rev = kw && kw.reverse !== undefined ? truth(kw.reverse) : false;
    if (kw) for (var k in kw) if (k !== "key" && k !== "reverse") throw this.exc("TypeError", "'" + k + "' is an invalid keyword argument for sort()");
    var dec = [];
    for (var i = 0; i < l.length; i++) dec.push({ k: key === null ? l[i] : yield* this.call(key, [l[i]], null), v: l[i], i: i });
    dec.sort(function (a, b) { var c = lt(a.k, b.k) ? -1 : lt(b.k, a.k) ? 1 : 0; if (rev) c = -c; return c || a.i - b.i; });
    for (var j = 0; j < dec.length; j++) l[j] = dec[j].v;
    return null;
  },
  /* modules */
  imp: function (name, full) {
    if (this.mods[name]) return this.mods[name];
    var parts = name.split(".");
    if (!PY_MODULES[name]) {
      if (parts.length > 1 && PY_MODULES[parts[0]] && !full) return this.imp(parts[0], true);
      var e = this.exc("ModuleNotFoundError", "No module named '" + name + "'" + (PY_MISSING_HINT[name] ? " (" + PY_MISSING_HINT[name] + ")" : " (this simulator has: RPi.GPIO, gpiozero, time, datetime, math, random, csv, glob, os, sys, signal, socket, statistics, board, adafruit_dht, RPLCD)"));
      throw e;
    }
    if (parts.length > 1) { var parent = this.imp(parts.slice(0, -1).join("."), true); }
    var m = PY_MODULES[name](this, name);
    if (!(m instanceof PyModule)) m = new PyModule(name, m);
    this.mods[name] = m;
    if (parts.length > 1) this.mods[parts.slice(0, -1).join(".")].d[parts[parts.length - 1]] = m;
    if (!full && parts.length > 1) return this.mods[parts[0]];
    return m;
  },
  fromImp: function (m, name) {
    var v = m.d[name];
    if (v === undefined && PY_MODULES[m.name + "." + name]) v = this.imp(m.name + "." + name, true);
    if (v === undefined) throw this.exc("ImportError", "cannot import name '" + name + "' from '" + m.name + "'");
    return v;
  },
  enter: function* (c) {
    if (c && c.$enter) return isGenFn(c.$enter) ? yield* c.$enter() : c.$enter();
    throw this.exc("TypeError", "'" + typeName(c) + "' object does not support the context manager protocol");
  },
  exit: function* (c) { if (c && c.$exit) { if (isGenFn(c.$exit)) yield* c.$exit(); else c.$exit(); } },
  /* threads: callbacks from GPIO events and background jobs */
  spawnThread: function (genFactory, name) {
    var self = this, sim = this.sim, task;
    task = sim.spawn((function* () {
      try { yield* genFactory(); }
      catch (e) {
        var x = self.wrapExc(e); if (!x.tb) x.tb = self.snap(task.pyStack || [], task);
        if (x.cls !== EXC.SystemExit && x.cls !== EXC.KeyboardInterrupt) sim.write("Exception in thread " + name + ":\n" + self.tbText(x));
      }
    })(), name, false);
    task.pyStack = []; task.pyThread = true;
    return task;
  },
  queueCallback: function (fn, args) {
    var self = this, sim = this.sim;
    this.cbQueue.push({ fn: fn, args: args });
    if (!this.cbTask || sim.tasks.indexOf(this.cbTask) < 0) {
      this.cbTask = this.spawnThread(function* () {
        for (;;) {
          if (!self.cbQueue.length) { sim.cur.wake = Infinity; yield 1; continue; }
          var it = self.cbQueue.shift();
          try { yield* self.call(it.fn, it.args, null); }
          catch (e) {
            var x = self.wrapExc(e); if (!x.tb) x.tb = self.snap(sim.cur.pyStack || [], sim.cur);
            if (x.cls === EXC.SystemExit) continue;
            sim.write("Exception in thread Thread-1 (callback):\n" + self.tbText(x));
          }
        }
      }, "Thread-1");
    }
    if (this.cbTask.wake > sim.t) this.cbTask.wake = sim.t;
  },
  /* how many positional parameters a callback takes (gpiozero passes the device only if it takes one) */
  arity: function (f) {
    if (f instanceof PyFunc) return f.spec.filter(function (p) { return p[1] === "pos" || p[1] === "var"; }).length;
    if (typeof f === "function" && f.$fn) return 0;
    return 1;
  },
  atExit: function () { var h = this.exitHooks; this.exitHooks = []; h.forEach(function (fn) { try { fn(); } catch (e) {} }); },
  /* wait without busy looping: the task sleeps until woken or the deadline */
  waitUntil: function* (cond, deadline, pollUs) {
    var sim = this.sim;
    while (!cond()) {
      if (sim.t >= deadline) return false;
      sim.cur.wake = pollUs ? Math.min(deadline, sim.t + pollUs) : deadline; yield 1;
    }
    return true;
  }
};

/* ---------------------------------------------------------------- builtins */
var PY_MISSING_HINT = {
  "RPi": "", Adafruit_DHT: "this simulator uses the newer adafruit_dht library: import board, adafruit_dht",
  smbus: "I2C is not simulated here", smbus2: "I2C is not simulated here", spidev: "SPI is not simulated here", picamera: "the camera is not simulated", picamera2: "the camera is not simulated",
  numpy: "numpy is not available in the simulator", requests: "the simulated Pi has no internet", serial: "pyserial is not simulated here", pigpio: "use RPi.GPIO or gpiozero in the simulator"
};
function makeType(name, fn, is) { fn.$tname = name; fn.$is = is; return fn; }
function parseIntStr(s, base, orig) {
  var t = s.trim().replace(/_/g, ""), m;
  if (base === 0) { if (/^[+-]?0[xX]/.test(t)) base = 16; else if (/^[+-]?0[bB]/.test(t)) base = 2; else if (/^[+-]?0[oO]/.test(t)) base = 8; else base = 10; }
  var sign = 1; if (t[0] === "-" || t[0] === "+") { if (t[0] === "-") sign = -1; t = t.slice(1); }
  if (base === 16) t = t.replace(/^0[xX]/, ""); if (base === 2) t = t.replace(/^0[bB]/, ""); if (base === 8) t = t.replace(/^0[oO]/, "");
  var digits = "0123456789abcdefghijklmnopqrstuvwxyz".slice(0, base);
  if (!t.length || t.toLowerCase().split("").some(function (c) { return digits.indexOf(c) < 0; }))
    throw pyErrorObj("ValueError", "invalid literal for int() with base " + base + ": " + repr(orig));
  return sign * parseInt(t, base);
}
function makeBuiltins(rt) {
  var sim = rt.sim, B = {};
  function kwv(kw, name, dflt) { return kw && kw[name] !== undefined ? kw[name] : dflt; }
  B.print = function (a, kw) {
    var sep = kwv(kw, "sep", " "), end = kwv(kw, "end", "\n");
    if (sep === null) sep = " "; if (end === null) end = "\n";
    if (kw) for (var k in kw) if (["sep", "end", "file", "flush"].indexOf(k) < 0) throw rt.exc("TypeError", "'" + k + "' is an invalid keyword argument for print()");
    var f = kwv(kw, "file", null);
    var text = a.map(str).join(str(sep)) + str(end);
    if (f && f.$write) { f.$write(text); return null; }
    sim.write(text); sim.t += 20;
    return null;
  };
  B.input = function* (a) {
    if (a.length) sim.write(str(a[0]));
    sim.waitingInput = true;
    while (!sim.stdin.length) { sim.cur.wake = sim.t + 20000; yield 1; }
    sim.waitingInput = false;
    var line = sim.stdin.shift(); sim.write(line + "\n");
    sim.flow("stdin", "in", "keyboard", line, "terminal");
    return line;
  };
  B.int = makeType("int", function (a, kw) {
    if (!a.length) return 0;
    var x = a[0], base = a.length > 1 ? num(a[1]) : kwv(kw, "base", null);
    if (base !== null) { if (typeof x !== "string" && !(x instanceof PyBytes)) throw rt.exc("TypeError", "int() can't convert non-string with explicit base"); return parseIntStr(x instanceof PyBytes ? x.s : x, num(base), x); }
    if (typeof x === "number") return x;
    if (typeof x === "boolean") return x ? 1 : 0;
    if (x instanceof PyFloat) { if (x.v !== x.v) throw rt.exc("ValueError", "cannot convert float NaN to integer"); if (!isFinite(x.v)) throw rt.exc("OverflowError", "cannot convert float infinity to integer"); return Math.trunc(x.v); }
    if (typeof x === "string") return parseIntStr(x, 10, x);
    if (x instanceof PyBytes) return parseIntStr(x.s, 10, x);
    if (x && x.$int) return x.$int();
    throw rt.exc("TypeError", "int() argument must be a string, a bytes-like object or a real number, not '" + typeName(x) + "'");
  }, function (x) { return typeof x === "number" || typeof x === "boolean"; });
  B.float = makeType("float", function (a) {
    if (!a.length) return F(0);
    var x = a[0];
    if (isNum(x)) return F(num(x));
    if (typeof x === "string" || x instanceof PyBytes) {
      var s = (x instanceof PyBytes ? x.s : x).trim().replace(/_/g, "").toLowerCase();
      if (/^[+-]?(inf|infinity)$/.test(s)) return F(s[0] === "-" ? -Infinity : Infinity);
      if (/^[+-]?nan$/.test(s)) return F(NaN);
      if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) return F(parseFloat(s));
      throw rt.exc("ValueError", "could not convert string to float: " + repr(x instanceof PyBytes ? x : x));
    }
    if (x && x.$float) return F(x.$float());
    throw rt.exc("TypeError", "float() argument must be a string or a real number, not '" + typeName(x) + "'");
  }, function (x) { return x instanceof PyFloat; });
  B.str = makeType("str", function (a, kw) {
    if (!a.length) return "";
    if (a[0] instanceof PyBytes && (a.length > 1 || kw)) return utf8Decode(a[0].s, (kwv(kw, "errors", a[2])) === "ignore");
    return str(a[0]);
  }, function (x) { return typeof x === "string"; });
  B.bool = makeType("bool", function (a) { return a.length ? truth(a[0]) : false; }, function (x) { return typeof x === "boolean"; });
  B.list = makeType("list", function (a) { return a.length ? toList(a[0]) : []; }, isList);
  B.tuple = makeType("tuple", function (a) { return tup(a.length ? toList(a[0]) : []); }, isTup);
  B.dict = makeType("dict", function (a, kw) { var d = new PyDict(); DICT_M.update(d, a, kw); return d; }, function (x) { return x instanceof PyDict; });
  B.set = makeType("set", function (a) { return mkSet(a.length ? toList(a[0]) : []); }, function (x) { return x instanceof PySet; });
  B.frozenset = B.set;
  B.bytes = makeType("bytes", function (a) {
    if (!a.length) return new PyBytes("");
    var x = a[0];
    if (typeof x === "string") { if (a.length < 2) throw rt.exc("TypeError", "string argument without an encoding"); return new PyBytes(utf8Encode(x)); }
    if (typeof x === "number") return new PyBytes("\0".repeat(x));
    if (x instanceof PyBytes) return x;
    return new PyBytes(toList(x).map(function (n) { n = num(n); if (n < 0 || n > 255) throw rt.exc("ValueError", "bytes must be in range(0, 256)"); return String.fromCharCode(n); }).join(""));
  }, function (x) { return x instanceof PyBytes; });
  B.bytearray = B.bytes;
  B.range = makeType("range", function (a) {
    a.forEach(function (x) { if (!isIntLike(x)) throw rt.exc("TypeError", "'" + typeName(x) + "' object cannot be interpreted as an integer"); });
    var n = a.map(num);
    if (!n.length) throw rt.exc("TypeError", "range expected at least 1 argument, got 0");
    if (n.length === 1) return new PyRange(0, n[0], 1);
    if (n[2] === 0) throw rt.exc("ValueError", "range() arg 3 must not be zero");
    return new PyRange(n[0], n[1], n.length > 2 ? n[2] : 1);
  }, function (x) { return x instanceof PyRange; });
  B.object = makeType("object", function () { return { $tn: "object" }; }, function () { return true; });
  B.type = makeType("type", function (a) {
    var x = a[0];
    if (x === null || x === undefined) return NONE_TYPE;
    if (typeof x === "boolean") return B.bool; if (typeof x === "number") return B.int; if (typeof x === "string") return B.str;
    if (x instanceof PyFloat) return B.float; if (Array.isArray(x)) return x.$t === 1 ? B.tuple : B.list;
    if (x instanceof PyDict) return B.dict; if (x instanceof PySet) return B.set; if (x instanceof PyBytes) return B.bytes; if (x instanceof PyRange) return B.range;
    if (x instanceof PyExc) return x.cls;
    if (x && x.$type) return x.$type;
    var t = makeType(typeName(x), function () { throw rt.exc("TypeError", "cannot create '" + typeName(x) + "' instances"); }, function (y) { return typeName(y) === typeName(x); });
    return t;
  }, function (x) { return typeof x === "function" && !!x.$tname || x instanceof PyExcType; });
  var NONE_TYPE = makeType("NoneType", function () { return null; }, function (x) { return x === null; });
  Object.keys(EXC).forEach(function (k) { B[k] = EXC[k]; });
  B.MemoryError = EXC.RuntimeError;
  B.isinstance = function (a) {
    if (a.length !== 2) throw rt.exc("TypeError", "isinstance expected 2 arguments, got " + a.length);
    var o = a[0], t = a[1];
    function one(t) {
      if (t instanceof PyExcType) return o instanceof PyExc && excIsA(o.cls, t);
      if (typeof t === "function" && t.$is) return !!t.$is(o);
      if (Array.isArray(t)) return t.some(one);
      throw rt.exc("TypeError", "isinstance() arg 2 must be a type, a tuple of types, or a union");
    }
    return one(t);
  };
  B.issubclass = function (a) { if (a[0] instanceof PyExcType && a[1] instanceof PyExcType) return excIsA(a[0], a[1]); if (a[0] === B.bool && a[1] === B.int) return true; return a[0] === a[1]; };
  B.len = function (a) {
    argN(a, 1, "len");
    var x = a[0];
    if (typeof x === "string" || Array.isArray(x)) return x.length;
    if (x instanceof PyDict || x instanceof PySet) return x.m.size;
    if (x instanceof PyBytes) return x.s.length;
    if (x instanceof PyRange) return rangeLen(x);
    if (x && x.$len) return x.$len();
    throw rt.exc("TypeError", "object of type '" + typeName(x) + "' has no len()");
  };
  B.abs = function (a) { var x = a[0]; if (isIntLike(x)) return Math.abs(num(x)); if (x instanceof PyFloat) return F(Math.abs(x.v)); if (x && x.$abs) return x.$abs(); throw rt.exc("TypeError", "bad operand type for abs(): '" + typeName(x) + "'"); };
  B.round = function (a, kw) {
    var x = a[0], nd = a.length > 1 ? a[1] : kwv(kw, "ndigits", null);
    if (!isNum(x)) throw rt.exc("TypeError", "type " + typeName(x) + " doesn't define __round__ method");
    var v = num(x);
    if (nd === null) {
      if (!isFinite(v)) throw rt.exc(v !== v ? "ValueError" : "OverflowError", "cannot convert float " + (v !== v ? "NaN" : "infinity") + " to integer");
      var r = Math.round(v); if (Math.abs(v % 1) === 0.5) r = 2 * Math.round(v / 2); return r;
    }
    nd = num(nd);
    if (isIntLike(x)) { if (nd >= 0) return v; var p = Math.pow(10, -nd); return Math.round(v / p) * p; }
    if (!isFinite(v)) return x;
    if (nd > 15) return x;
    if (nd < 0) { var q = Math.pow(10, -nd); return F(Math.round(v / q) * q); }
    var s = v.toFixed(nd);
    var bigger = v.toFixed(Math.min(100, nd + 25));
    if (/50*$/.test(bigger.slice(bigger.indexOf(".") + nd + 1)) && /^50*$/.test(bigger.slice(bigger.indexOf(".") + 1 + nd))) {
      var down = Number(v < 0 ? bigger.slice(0, bigger.indexOf(".") + 1 + nd) : bigger.slice(0, bigger.indexOf(".") + 1 + nd));
      var lastDigit = Math.round(Math.abs(down) * Math.pow(10, nd)) % 10;
      if (lastDigit % 2 === 0) return F(down);
    }
    return F(parseFloat(s));
  };
  function minmax(isMax, name) {
    var g = function* (a, kw) {
      var key = kwv(kw, "key", null), has = kw && kw["default"] !== undefined, dflt = kwv(kw, "default", null);
      var items = a.length === 1 ? toList(a[0]) : a.slice();
      if (!a.length) throw rt.exc("TypeError", name + " expected at least 1 argument, got 0");
      if (!items.length) { if (has) return dflt; throw rt.exc("ValueError", name + "() arg is an empty sequence"); }
      var best = items[0], bk = key === null ? best : yield* rt.call(key, [best], null);
      for (var i = 1; i < items.length; i++) {
        var k = key === null ? items[i] : yield* rt.call(key, [items[i]], null);
        if (isMax ? lt(bk, k, ">") : lt(k, bk, "<")) { best = items[i]; bk = k; }
      }
      return best;
    };
    return g;
  }
  B.max = minmax(true, "max"); B.min = minmax(false, "min");
  B.sum = function (a, kw) {
    var start = a.length > 1 ? a[1] : kwv(kw, "start", 0);
    if (typeof start === "string") throw rt.exc("TypeError", "sum() can't sum strings [use ''.join(seq) instead]");
    var items = toList(a[0]), acc = start;
    for (var i = 0; i < items.length; i++) { if (typeof items[i] === "string") throw rt.exc("TypeError", "unsupported operand type(s) for +: '" + typeName(acc) + "' and 'str'"); acc = binop("+", acc, items[i]); }
    return acc;
  };
  B.sorted = function* (a, kw) { if (a.length !== 1) throw rt.exc("TypeError", "sorted expected 1 argument, got " + a.length); var l = toList(a[0]); yield* rt.sortList(l, kw); return l; };
  B.reversed = function (a) {
    var x = a[0];
    if (!(Array.isArray(x) || typeof x === "string" || x instanceof PyRange || x instanceof PyDict || x instanceof PyBytes)) throw rt.exc("TypeError", "'" + typeName(x) + "' object is not reversible");
    var l = toList(x).reverse(), it = pyIter(l); return new PyIter(function () { return it.next(); }, "reversed");
  };
  B.enumerate = function (a, kw) { var it = pyIter(a[0]), i = a.length > 1 ? num(a[1]) : kwv(kw, "start", 0); return new PyIter(function () { var r = it.next(); if (r.done) return r; return { done: false, value: tup([i++, r.value]) }; }, "enumerate"); };
  B.zip = function (a) { var its = a.map(pyIter); return new PyIter(function () { var out = []; for (var i = 0; i < its.length; i++) { var r = its[i].next(); if (r.done) return { done: true }; out.push(r.value); } return its.length ? { done: false, value: tup(out) } : { done: true }; }, "zip"); };
  B.map = function* (a) {
    if (a.length < 2) throw rt.exc("TypeError", "map() must have at least two arguments.");
    var f = a[0], lists = a.slice(1).map(toList), n = Math.min.apply(null, lists.map(function (l) { return l.length; })), out = [];
    for (var i = 0; i < n; i++) out.push(yield* rt.call(f, lists.map(function (l) { return l[i]; }), null));
    return rt.genOf(out);
  };
  B.filter = function* (a) {
    var f = a[0], l = toList(a[1]), out = [];
    for (var i = 0; i < l.length; i++) if (f === null ? truth(l[i]) : truth(yield* rt.call(f, [l[i]], null))) out.push(l[i]);
    return rt.genOf(out);
  };
  B.any = function (a) { var it = pyIter(a[0]), r; while (!(r = it.next()).done) if (truth(r.value)) return true; return false; };
  B.all = function (a) { var it = pyIter(a[0]), r; while (!(r = it.next()).done) if (!truth(r.value)) return false; return true; };
  B.chr = function (a) { if (!isIntLike(a[0])) throw rt.exc("TypeError", "'" + typeName(a[0]) + "' object cannot be interpreted as an integer"); return String.fromCodePoint(num(a[0])); };
  B.ord = function (a) {
    var x = a[0]; if (x instanceof PyBytes) x = x.s;
    if (typeof x !== "string") throw rt.exc("TypeError", "ord() expected string of length 1, but " + typeName(x) + " found");
    if (x.length !== 1) throw rt.exc("TypeError", "ord() expected a character, but string of length " + x.length + " found");
    return x.charCodeAt(0);
  };
  function radix(r, p) { return function (a) { var x = a[0]; if (!isIntLike(x)) throw rt.exc("TypeError", "'" + typeName(x) + "' object cannot be interpreted as an integer"); var v = num(x); return (v < 0 ? "-" : "") + p + Math.abs(v).toString(r); }; }
  B.hex = radix(16, "0x"); B.bin = radix(2, "0b"); B.oct = radix(8, "0o");
  B.divmod = function (a) { return tup([binop("//", a[0], a[1]), binop("%", a[0], a[1])]); };
  B.pow = function (a) { if (a.length === 3) { var b = num(a[0]), e = num(a[1]), m = num(a[2]), r = 1; b %= m; while (e > 0) { if (e & 1) r = (r * b) % m; b = (b * b) % m; e >>= 1; } return r; } return binop("**", a[0], a[1]); };
  B.hash = function (a) { var h = hkey(a[0]), x = 0; for (var i = 0; i < h.length; i++) x = (x * 31 + h.charCodeAt(i)) | 0; return isIntLike(a[0]) ? num(a[0]) : x; };
  B.id = function (a) { var x = a[0]; if (x === null || typeof x !== "object" && typeof x !== "function") return 9788000 + (hkey(x).length * 7919); return 140230000000 + (x.$id || (x.$id = ++objIds)) * 48; };
  B.callable = function (a) { var x = a[0]; return typeof x === "function" || x instanceof PyFunc || x instanceof PyExcType; };
  B.repr = function (a) { return repr(a[0]); };
  B.ascii = function (a) { return repr(a[0]).replace(/[^\x00-\x7f]/g, function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); }); };
  B.format = function (a) { return formatSpec(a[0], a.length > 1 ? a[1] : ""); };
  B.iter = function (a) { var it = pyIter(a[0]); return it instanceof PyIter ? it : new PyIter(function () { return it.next(); }); };
  B.next = function (a) {
    var it = a[0];
    if (!(it instanceof PyIter) && !(it && it.$next)) throw rt.exc("TypeError", "'" + typeName(it) + "' object is not an iterator");
    var r = it instanceof PyIter ? it.next() : it.$next();
    if (r.done) { if (a.length > 1) return a[1]; throw rt.exc("StopIteration"); }
    return r.value;
  };
  B.exit = B.quit = function (a) { throw new PyExc(EXC.SystemExit, a.length ? [a[0]] : []); };
  B.hasattr = function (a) { try { rt.ga(a[0], str(a[1])); return true; } catch (e) { if (e instanceof PyExc && excIsA(e.cls, EXC.AttributeError)) return false; throw e; } };
  B.getattr = function (a) { try { return rt.ga(a[0], str(a[1])); } catch (e) { if (a.length > 2 && e instanceof PyExc && excIsA(e.cls, EXC.AttributeError)) return a[2]; throw e; } };
  B.setattr = function (a) { rt.sa(a[0], str(a[1]), a[2]); return null; };
  B.help = function () { sim.write("help() is not available in the simulator.\n"); return null; };
  B.dir = function (a) { var x = a[0], t = methodTable(x); if (t) return Object.keys(t).sort(); if (x instanceof PyModule) return Object.keys(x.d).sort(); if (x && typeof x === "object") { var ks = []; for (var k in x) if (k[0] !== "_" && k[0] !== "$") ks.push(k); return ks.sort(); } return []; };
  B.open = function* (a, kw) { return yield* pyOpen(rt, a, kw); };
  B.None = null; B.True = true; B.False = false;
  B.NotImplemented = null; B.Ellipsis = null;
  B.__name__ = "__main__";
  B.globals = function () { return new PyDict(); };
  B.locals = function () { return new PyDict(); };
  for (var k in B) if (typeof B[k] === "function" && !B[k].$tname) B[k].$name = k;
  return B;
}

/* ---------------------------------------------------------------- loading a Python program into the simulator */
Sim.prototype.loadPy = function (src, opts) {
  opts = opts || {};
  var sim = this, c = compilePy(src);
  var rt = new PyRuntime(this, opts);
  rt.srcLines = src.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  this.py = rt; this.stdin = []; this.waitingInput = false;
  var prog = c.factory(this, rt);
  this.onEdge = function (p, rising) { for (var i = 0; i < rt.edgeFns.length; i++) rt.edgeFns[i](p, rising); };
  var main = this.spawn((function* () {
    yield* prog();
    while (rt.threads.some(function (t) { return !t.daemon && sim.tasks.indexOf(t.task) >= 0; })) { sim.cur.wake = sim.t + 10000; yield 1; }
    rt.atExit();
  })(), "main", true);
  main.pyStack = rt.topStack;
  this.pyError = function (e, task) {
    var x = rt.wrapExc(e);
    if (!x.tb) x.tb = rt.snap(task.pyStack || [], task);
    rt.atExit();
    if (x.cls === EXC.SystemExit) {
      var code = x.args.length ? x.args[0] : null;
      if (typeof code === "string") sim.write(code + "\n");
      sim.exitCode = code === null ? 0 : code; sim.stopAll("finished"); return true;
    }
    if (x.cls === EXC.KeyboardInterrupt) { sim.write("^C" + rt.tbText(x)); sim.stopAll("stopped"); return true; }
    sim.write(rt.tbText(x));
    var msg = str(x);
    sim.error = new SimError(x.cls.name + (msg ? ": " + msg : ""), rt.lastLine(x), "runtime");
    sim.error.py = true;
    sim.stopAll("error");
    return true;
  };
  return c;
};
/* Stop button: Ctrl+C for Python (runs finally blocks and GPIO.cleanup) */
Sim.prototype.interrupt = function () {
  if (!this.py || this.ended) { this.stopAll("stopped"); return; }
  var main = this.tasks.filter(function (t) { return t.main; })[0];
  if (!main || this.interrupted) { this.py.atExit(); this.stopAll("stopped"); return; }
  this.interrupted = true;
  main.thr = new PyExc(EXC.KeyboardInterrupt, []);
  main.wake = this.t;
};

/* IoT simulator: Python modules for the Raspberry Pi labs (GPIO libraries, sensors, LCD, files, Bluetooth). */

var PY_MODULES = {};
var BOARD_TO_BCM = { 3: 2, 5: 3, 7: 4, 8: 14, 10: 15, 11: 17, 12: 18, 13: 27, 15: 22, 16: 23, 18: 24, 19: 10, 21: 9, 22: 25, 23: 11, 24: 8, 26: 7, 27: 0, 28: 1, 29: 5, 31: 6, 32: 12, 33: 13, 35: 19, 36: 16, 37: 26, 38: 20, 40: 21 };

/* a Python class backed by a JS constructor: new Ctor(rt, args, kw) */
function pyClass(rt, name, Ctor, statics) {
  var f = function (a, kw) { return new Ctor(rt, a || [], kw || null); };
  f.$tname = name; f.$is = function (x) { return x instanceof Ctor; }; f.$static = statics || null;
  if (!Object.prototype.hasOwnProperty.call(Ctor.prototype, "$tn")) Ctor.prototype.$tn = name;
  return f;
}
function pmArg(a, kw, i, name, dflt) { if (a.length > i) return a[i]; if (kw && kw[name] !== undefined) return kw[name]; return dflt; }
function pmNoKw(rt, kw, allowed, fname) { if (kw) for (var k in kw) if (allowed.indexOf(k) < 0) throw rt.exc("TypeError", fname + "() got an unexpected keyword argument '" + k + "'"); }
function pmProp(proto, name, get, set) { Object.defineProperty(proto, name, { get: get, set: set, configurable: true, enumerable: false }); }
function pmErrno(rt, name, no, msg, file) { var e = rt.exc(name, "[Errno " + no + "] " + msg + (file !== undefined ? ": " + repr(file) : "")); e.errno = no; return e; }

/* ---------------------------------------------------------------- shared Pi pin helpers */
function piRead(rt, p) {
  var sim = rt.sim, v = sim.level(p);
  if (v === null) {
    sim.warnOnce("float" + p, "GPIO" + p + " is floating: nothing pulls it HIGH or LOW, so it reads random values. Use pull_up_down=GPIO.PUD_UP (or PUD_DOWN).");
    v = sim.rng.next() < 0.5 ? 1 : 0;
  }
  sim.pinFlow(p, "in", v ? "HIGH" : "LOW");
  sim.t += 1;
  return v;
}
function piWrite(rt, p, v) {
  var sim = rt.sim, st = sim.pin(p);
  st.used = true; st.mode = "out"; st.pull = 0; st.pwm = null; st.out = v ? 1 : 0;
  if (!sim.byPin[p]) sim.warnOnce("nc" + p, "GPIO" + p + ": nothing is connected to this pin in the circuit");
  sim.pinFlow(p, "out", v ? "HIGH" : "LOW");
  sim.notifyOut(p);
  sim.t += 1;
}
function piPwm(rt, p, dc, freq) {
  var sim = rt.sim, st = sim.pin(p);
  st.used = true; st.mode = "out"; st.pull = 0; st.pwmFreq = freq;
  if (dc <= 0) { st.pwm = null; st.out = 0; st.pwmRaw = 0; }
  else if (dc >= 100) { st.pwm = null; st.out = 1; st.pwmRaw = 255; }
  else { st.pwm = dc / 100; st.out = 1; st.pwmRaw = Math.round(dc * 2.55); }
  sim.pinFlow(p, "out", "PWM " + (Math.round(dc * 10) / 10) + "%");
  sim.notifyOut(p);
}
function piInput(rt, p, pull) {
  var sim = rt.sim, st = sim.pin(p);
  st.used = true; st.mode = "in"; st.pull = pull; st.pwm = null;
  sim.notifyOut(p);
}
function gpioState(rt) { return rt.gpio || (rt.gpio = { mode: null, chans: {}, pwm: {}, ev: {}, waiters: [], edgeOn: false }); }

/* ---------------------------------------------------------------- RPi.GPIO */
PY_MODULES.RPi = function () { return {}; };
PY_MODULES["RPi.GPIO"] = function (rt) {
  var sim = rt.sim, G = gpioState(rt), d = {};
  var C = { BOARD: 10, BCM: 11, OUT: 0, IN: 1, HIGH: 1, LOW: 0, PUD_OFF: 20, PUD_DOWN: 21, PUD_UP: 22, RISING: 31, FALLING: 32, BOTH: 33, HARD_PWM: 43, SERIAL: 40, I2C: 42, SPI: 41, UNKNOWN: -1 };
  for (var k in C) d[k] = C[k];
  d.VERSION = "0.7.1"; d.RPI_REVISION = 3;
  d.RPI_INFO = mkDict([["P1_REVISION", 3], ["REVISION", "c03114"], ["TYPE", "Pi 4 Model B"], ["MANUFACTURER", "Sony"], ["PROCESSOR", "BCM2711"], ["RAM", "4G"]]);
  function E(n, m) { return rt.exc(n, m); }
  function bcm(ch) {
    if (!isIntLike(ch)) throw E("ValueError", "Channel must be an integer or list/tuple of integers");
    ch = num(ch);
    if (G.mode === null) throw E("RuntimeError", "Please set pin numbering mode using GPIO.setmode(GPIO.BOARD) or GPIO.setmode(GPIO.BCM)");
    if (G.mode === 10) { var b = BOARD_TO_BCM[ch]; if (b === undefined) throw E("ValueError", "The channel sent is invalid on a Raspberry Pi"); return b; }
    if (ch < 0 || ch > 27) throw E("ValueError", "The channel sent is invalid on a Raspberry Pi");
    return ch;
  }
  function list(x) { return Array.isArray(x) ? x.slice() : [x]; }
  if (!G.edgeOn) {
    G.edgeOn = true;
    rt.edgeFns.push(function (p, rising) {
      var st = sim.pins[p]; if (!st || st.mode !== "in") return;
      var ev = G.ev[p];
      if (ev && (ev.edge === 33 || (ev.edge === 31) === rising)) {
        if (!(ev.bt > 0 && sim.t - ev.last < ev.bt * 1000)) {
          ev.last = sim.t; ev.flag = true;
          sim.flow("ev" + p, "in", p, (rising ? "rising" : "falling") + " edge", null);
          ev.cbs.forEach(function (cb) { rt.queueCallback(cb, [ev.ch]); });
        }
      }
      G.waiters.forEach(function (w) {
        if (w.p === p && !w.hit && (w.edge === 33 || (w.edge === 31) === rising)) { w.hit = true; w.task.wake = sim.t; }
      });
    });
  }
  d.setmode = function (a) {
    var m = num(a[0]);
    if (m !== 10 && m !== 11) throw E("ValueError", "An invalid mode was passed to setmode()");
    if (G.mode !== null && G.mode !== m) throw E("ValueError", "A different mode has already been set!");
    G.mode = m; return null;
  };
  d.getmode = function () { return G.mode; };
  d.setwarnings = function () { return null; };
  d.setup = function (a, kw) {
    pmNoKw(rt, kw, ["pull_up_down", "initial"], "setup");
    if (a.length < 2) throw E("TypeError", "setup() needs a channel and a direction, like GPIO.setup(18, GPIO.OUT)");
    var dir = num(a[1]), pud = num(pmArg(a, kw, 2, "pull_up_down", 20)), init = pmArg(a, kw, 3, "initial", -1);
    if (dir !== 0 && dir !== 1) throw E("ValueError", "An invalid direction was passed to setup()");
    if (dir === 0 && pud !== 20) throw E("ValueError", "pull_up_down parameter is not valid for outputs");
    if (dir === 1 && init !== -1 && init !== null) throw E("ValueError", "initial parameter is not valid for inputs");
    if ([20, 21, 22].indexOf(pud) < 0) throw E("ValueError", "Invalid value for pull_up_down - should be either PUD_OFF, PUD_UP or PUD_DOWN");
    list(a[0]).forEach(function (ch) {
      var p = bcm(ch);
      if (dir === 0) {
        var st = sim.pin(p), v = init !== -1 && init !== null ? (truth(init) ? 1 : 0) : (st.mode === "out" ? st.out : 0);
        piWrite(rt, p, v);
      } else piInput(rt, p, pud === 22 ? "up" : pud === 21 ? "down" : 0);
      G.chans[p] = dir;
    });
    sim.t += 50;
    return null;
  };
  d.output = function (a) {
    if (a.length < 2) throw E("TypeError", "output() needs a channel and a value, like GPIO.output(18, GPIO.HIGH)");
    var chs = list(a[0]), vals = Array.isArray(a[1]) ? a[1].slice() : chs.map(function () { return a[1]; });
    if (chs.length !== vals.length) throw E("RuntimeError", "Number of channels != number of values");
    chs.forEach(function (ch, i) {
      var p = bcm(ch);
      if (G.chans[p] !== 0) throw E("RuntimeError", "The GPIO channel has not been set up as an OUTPUT");
      if (!isNum(vals[i])) throw E("ValueError", "Value must be an integer or boolean (like GPIO.HIGH, GPIO.LOW, 1 or 0)");
      piWrite(rt, p, truth(vals[i]) ? 1 : 0);
    });
    return null;
  };
  d.input = function (a) {
    var p = bcm(a[0]);
    if (G.chans[p] === undefined) throw E("RuntimeError", "You must setup() the GPIO channel first");
    if (G.chans[p] === 0) return sim.pin(p).out;
    return piRead(rt, p);
  };
  d.cleanup = function (a, kw) {
    var which = pmArg(a, kw, 0, "channel", null);
    var pins = which === null ? Object.keys(G.chans).map(Number) : list(which).map(bcm);
    pins.forEach(function (p) {
      if (G.pwm[p]) { G.pwm[p]._running = false; delete G.pwm[p]; }
      delete G.ev[p]; delete G.chans[p];
      piInput(rt, p, 0);
    });
    if (which === null) G.mode = null;
    return null;
  };
  d.gpio_function = function (a) { var p = bcm(a[0]), st = sim.pins[p]; return st && st.mode === "out" ? 0 : 1; };
  d.add_event_detect = function (a, kw) {
    pmNoKw(rt, kw, ["callback", "bouncetime"], "add_event_detect");
    var p = bcm(a[0]), edge = num(pmArg(a, kw, 1, "edge", 0)), cb = pmArg(a, kw, 2, "callback", null), bt = pmArg(a, kw, 3, "bouncetime", null);
    if (G.chans[p] !== 1) throw E("RuntimeError", "You must setup() the GPIO channel as an input first");
    if ([31, 32, 33].indexOf(edge) < 0) throw E("ValueError", "The edge must be set to RISING, FALLING or BOTH");
    if (bt !== null && num(bt) <= 0) throw E("ValueError", "Bouncetime must be greater than 0");
    if (G.ev[p]) throw E("RuntimeError", "Conflicting edge detection already enabled for this GPIO channel");
    G.ev[p] = { edge: edge, cbs: cb !== null ? [cb] : [], bt: bt === null ? 0 : num(bt), last: -1e15, flag: false, ch: a[0] };
    return null;
  };
  d.add_event_callback = function (a, kw) {
    var p = bcm(a[0]), cb = pmArg(a, kw, 1, "callback", null);
    if (!G.ev[p]) throw E("RuntimeError", "Add event detection using add_event_detect first before adding a callback");
    G.ev[p].cbs.push(cb); return null;
  };
  d.remove_event_detect = function (a) { delete G.ev[bcm(a[0])]; return null; };
  d.event_detected = function (a) { var ev = G.ev[bcm(a[0])]; if (!ev) return false; var f = ev.flag; ev.flag = false; return f; };
  d.wait_for_edge = function* (a, kw) {
    var p = bcm(a[0]), edge = num(pmArg(a, kw, 1, "edge", 0)), to = kw && kw.timeout !== undefined ? kw.timeout : null;
    if (G.chans[p] !== 1) throw E("RuntimeError", "You must setup() the GPIO channel as an input first");
    if ([31, 32, 33].indexOf(edge) < 0) throw E("ValueError", "The edge must be set to RISING, FALLING or BOTH");
    if (G.ev[p]) throw E("RuntimeError", "Conflicting edge detection already enabled for this GPIO channel");
    var w = { p: p, edge: edge, hit: false, task: sim.cur };
    G.waiters.push(w);
    var deadline = to === null ? Infinity : sim.t + num(to) * 1000;
    try { while (!w.hit && sim.t < deadline) { sim.cur.wake = deadline; yield 1; } }
    finally { G.waiters.splice(G.waiters.indexOf(w), 1); }
    return w.hit ? a[0] : null;
  };
  function PWM(r, a) {
    if (a.length < 2) throw E("TypeError", "PWM() needs a channel and a frequency, like GPIO.PWM(18, 100)");
    var p = bcm(a[0]), f = num(a[1]);
    if (G.chans[p] !== 0) throw E("RuntimeError", "You must setup() the GPIO channel as an output first");
    if (!(f > 0)) throw E("ValueError", "frequency must be greater than 0.0");
    if (G.pwm[p]) throw E("RuntimeError", "A PWM object already exists for this GPIO channel");
    this._p = p; this._f = f; this._dc = 0; this._running = false;
    G.pwm[p] = this;
  }
  function checkDc(dc) { if (!isNum(dc)) throw E("TypeError", "dutycycle must be a number"); dc = num(dc); if (!(dc >= 0 && dc <= 100)) throw E("ValueError", "dutycycle must have a value from 0.0 to 100.0"); return dc; }
  PWM.prototype = {
    $tn: "PWM",
    start: function (a) { this._dc = checkDc(a[0]); this._running = true; piPwm(rt, this._p, this._dc, this._f); return null; },
    ChangeDutyCycle: function (a) { this._dc = checkDc(a[0]); if (this._running) piPwm(rt, this._p, this._dc, this._f); return null; },
    ChangeFrequency: function (a) { var f = num(a[0]); if (!(f > 0)) throw E("ValueError", "frequency must be greater than 0.0"); this._f = f; if (this._running) piPwm(rt, this._p, this._dc, f); return null; },
    stop: function () { if (this._running) { this._running = false; piPwm(rt, this._p, 0, this._f); } if (G.pwm[this._p] === this) delete G.pwm[this._p]; return null; },
    $repr: function () { return "<RPi.GPIO.PWM object>"; }
  };
  d.PWM = pyClass(rt, "PWM", PWM);
  return d;
};

/* ---------------------------------------------------------------- gpiozero */
PY_MODULES.gpiozero = function (rt) {
  var sim = rt.sim, d = {}, Z = rt.gz = rt.gz || { pins: {}, devs: [] };
  var GPIOZeroError = new PyExcType("GPIOZeroError", EXC.Exception);
  var PinInvalidPin = new PyExcType("PinInvalidPin", GPIOZeroError);
  var GPIOPinInUse = new PyExcType("GPIOPinInUse", GPIOZeroError);
  var GPIODeviceClosed = new PyExcType("GPIODeviceClosed", GPIOZeroError);
  var BadWaitTime = new PyExcType("BadWaitTime", GPIOZeroError);
  d.GPIOZeroError = GPIOZeroError; d.PinInvalidPin = PinInvalidPin; d.GPIOPinInUse = GPIOPinInUse; d.GPIODeviceClosed = GPIODeviceClosed; d.BadWaitTime = BadWaitTime;
  rt.exitHooks.push(function () { Z.devs.slice().forEach(function (dv) { try { dv._close(); } catch (e) {} }); });
  function parsePin(x) {
    var p = null, m;
    if (x === null || x === undefined) throw new PyExc(EXC.TypeError, ["you need to give a pin number, like LED(17)"]);
    if (isIntLike(x)) p = num(x);
    else if (typeof x === "string") {
      if ((m = /^(?:GPIO|BCM)?(\d+)$/i.exec(x.trim()))) p = +m[1];
      else if ((m = /^(?:BOARD|J8:)(\d+)$/i.exec(x.trim()))) { p = BOARD_TO_BCM[+m[1]]; if (p === undefined) throw new PyExc(PinInvalidPin, [x + " is not a GPIO pin (it is power or ground)"]); }
    }
    if (p === null || p < 0 || p > 27) throw new PyExc(PinInvalidPin, [repr(x) + " is not a valid pin"]);
    return p;
  }
  function PinObj(p) { this.number = p; }
  PinObj.prototype = { $tn: "Pin", $repr: function () { return "GPIO" + this.number; }, $str: function () { return "GPIO" + this.number; } };
  function reserve(dev, p) {
    var other = Z.pins[p];
    if (other && !other._closed) throw new PyExc(GPIOPinInUse, ["pin GPIO" + p + " is already in use by " + other.$repr()]);
    Z.pins[p] = dev; dev._pins = dev._pins || []; dev._pins.push(p);
  }
  function Base() {}
  Base.prototype = {
    $tn: "Device",
    _init: function (pins) { var self = this; this._closed = false; pins.forEach(function (p) { reserve(self, p); }); Z.devs.push(this); },
    _check: function () { if (this._closed) throw new PyExc(GPIODeviceClosed, [this.$tn + " is closed or uninitialized"]); },
    _close: function () {
      if (this._closed) return;
      this._stopJob(); this._closed = true;
      (this._pins || []).forEach(function (p) { if (Z.pins[p]) delete Z.pins[p]; piInput(rt, p, 0); });
      var i = Z.devs.indexOf(this); if (i >= 0) Z.devs.splice(i, 1);
      if (this._kids) this._kids.forEach(function (k) { k._close(); });
    },
    _stopJob: function () { if (this._job) { var i = sim.tasks.indexOf(this._job); if (i >= 0 && this._job !== sim.cur) sim.tasks.splice(i, 1); this._job = null; } },
    close: function () { this._close(); return null; },
    $enter: function () { return this; }, $exit: function () { this._close(); },
    $repr: function () {
      if (this._closed) return "<gpiozero." + this.$tn + " object closed>";
      var s = "<gpiozero." + this.$tn + " object on pin GPIO" + this._pin;
      if (this._ah !== undefined) s += ", active_high=" + (this._ah ? "True" : "False");
      if (this._pull !== undefined) s += ", pull_up=" + (this._pull === "up" ? "True" : "False");
      return s + ", is_active=" + (this._active() ? "True" : "False") + ">";
    }
  };
  pmProp(Base.prototype, "closed", function () { return this._closed; });
  pmProp(Base.prototype, "pin", function () { return this._closed ? null : new PinObj(this._pin); });
  pmProp(Base.prototype, "is_active", function () { this._check(); return this._active(); });

  /* outputs */
  function OutputDevice(r, a, kw) {
    pmNoKw(rt, kw, ["pin", "active_high", "initial_value", "pin_factory", "frequency"], this.$tn);
    this._pin = parsePin(pmArg(a, kw, 0, "pin", null));
    this._ah = truth(pmArg(a, kw, 1, "active_high", true));
    this._init([this._pin]);
    this._val = 0;
    this._set(truth(pmArg(a, kw, 2, "initial_value", false)) ? 1 : 0);
  }
  OutputDevice.prototype = Object.create(Base.prototype);
  OutputDevice.prototype.$tn = "OutputDevice";
  OutputDevice.prototype._set = function (v) { this._val = v; piWrite(rt, this._pin, (v ? 1 : 0) === (this._ah ? 1 : 0) ? 1 : 0); };
  OutputDevice.prototype._active = function () { return !!this._val; };
  OutputDevice.prototype.on = function () { this._check(); this._stopJob(); this._set(1); return null; };
  OutputDevice.prototype.off = function () { this._check(); this._stopJob(); this._set(0); return null; };
  OutputDevice.prototype.toggle = function () { this._check(); this._stopJob(); this._set(this._val ? 0 : 1); return null; };
  pmProp(OutputDevice.prototype, "value", function () { this._check(); return this._val ? 1 : 0; }, function (v) { this._check(); this._stopJob(); this._set(truth(v) ? 1 : 0); });
  pmProp(OutputDevice.prototype, "active_high", function () { return this._ah; });
  OutputDevice.prototype._blinkJob = function* (onT, offT, n) {
    for (var i = 0; n === null || i < n; i++) {
      this._set(1); yield* sim.sleepUs(onT * 1e6);
      this._set(0); yield* sim.sleepUs(offT * 1e6);
    }
  };
  OutputDevice.prototype._runJob = function* (gen, background) {
    this._stopJob();
    if (truth(background)) {
      var self = this;
      this._job = rt.spawnThread(function* () { yield* gen; if (self._job === sim.cur) self._job = null; }, this.$tn.toLowerCase() + "-blink");
      return null;
    }
    yield* gen; return null;
  };
  OutputDevice.prototype.blink = function* (a, kw) {
    this._check();
    var onT = num(pmArg(a, kw, 0, "on_time", 1)), offT = num(pmArg(a, kw, 1, "off_time", 1)), n = pmArg(a, kw, 2, "n", null), bg = pmArg(a, kw, 3, "background", true);
    if (onT < 0 || offT < 0) throw new PyExc(BadWaitTime, ["on_time and off_time must be 0 or more"]);
    return yield* this._runJob(this._blinkJob(onT, offT, n === null ? null : num(n)), bg);
  };
  function DigitalOutputDevice(r, a, kw) { OutputDevice.call(this, r, a, kw); }
  DigitalOutputDevice.prototype = Object.create(OutputDevice.prototype); DigitalOutputDevice.prototype.$tn = "DigitalOutputDevice";
  function LED(r, a, kw) { OutputDevice.call(this, r, a, kw); }
  LED.prototype = Object.create(OutputDevice.prototype); LED.prototype.$tn = "LED";
  pmProp(LED.prototype, "is_lit", function () { this._check(); return !!this._val; });
  function Buzzer(r, a, kw) { OutputDevice.call(this, r, a, kw); }
  Buzzer.prototype = Object.create(OutputDevice.prototype); Buzzer.prototype.$tn = "Buzzer";
  Buzzer.prototype.beep = OutputDevice.prototype.blink;

  function PWMLED(r, a, kw) {
    pmNoKw(rt, kw, ["pin", "active_high", "initial_value", "frequency", "pin_factory"], this.$tn);
    this._pin = parsePin(pmArg(a, kw, 0, "pin", null)); this._ah = truth(pmArg(a, kw, 1, "active_high", true));
    this._freq = num(pmArg(a, kw, 3, "frequency", 100));
    this._init([this._pin]); this._val = 0; this._set(num(pmArg(a, kw, 2, "initial_value", 0)));
  }
  PWMLED.prototype = Object.create(OutputDevice.prototype); PWMLED.prototype.$tn = "PWMLED";
  PWMLED.prototype._set = function (v) {
    if (!(v >= 0 && v <= 1)) throw rt.exc("ValueError", "PWM value must be between 0 and 1 (you gave " + str(v) + ")");
    this._val = v; piPwm(rt, this._pin, (this._ah ? v : 1 - v) * 100, this._freq);
  };
  PWMLED.prototype.toggle = function () { this._check(); this._stopJob(); this._set(1 - this._val); return null; };
  pmProp(PWMLED.prototype, "value", function () { this._check(); return F(this._val); }, function (v) { this._check(); this._stopJob(); this._set(num(v)); });
  pmProp(PWMLED.prototype, "is_lit", function () { this._check(); return this._val > 0; });
  PWMLED.prototype.pulse = function* (a, kw) {
    this._check();
    var fin = num(pmArg(a, kw, 0, "fade_in_time", 1)), fout = num(pmArg(a, kw, 1, "fade_out_time", 1)), n = pmArg(a, kw, 2, "n", null), bg = pmArg(a, kw, 3, "background", true), self = this;
    var job = (function* () { for (var i = 0; n === null || i < num(n); i++) { var s; for (s = 0; s <= 25; s++) { self._set(s / 25); yield* sim.sleepUs(fin * 1e6 / 26); } for (s = 25; s >= 0; s--) { self._set(s / 25); yield* sim.sleepUs(fout * 1e6 / 26); } } })();
    return yield* this._runJob(job, bg);
  };
  PWMLED.prototype.blink = function* (a, kw) {
    this._check();
    var onT = num(pmArg(a, kw, 0, "on_time", 1)), offT = num(pmArg(a, kw, 1, "off_time", 1)), n = pmArg(a, kw, 4, "n", null), bg = pmArg(a, kw, 5, "background", true);
    return yield* this._runJob(this._blinkJob(onT, offT, n === null ? null : num(n)), bg);
  };

  function TrafficLights(r, a, kw) {
    pmNoKw(rt, kw, ["red", "amber", "yellow", "green", "pwm", "initial_value", "pin_factory"], "TrafficLights");
    var red = pmArg(a, kw, 0, "red", null), amber = pmArg(a, kw, 1, "amber", null), green = pmArg(a, kw, 2, "green", null);
    if (amber === null && kw && kw.yellow !== undefined) amber = kw.yellow;
    if (red === null || amber === null || green === null) throw new PyExc(GPIOZeroError, ["TrafficLights needs red, amber and green pins"]);
    var usePwm = kw && truth(kw.pwm);
    this.red = usePwm ? new PWMLED(rt, [red], null) : new LED(rt, [red], null);
    this.amber = usePwm ? new PWMLED(rt, [amber], null) : new LED(rt, [amber], null);
    this.green = usePwm ? new PWMLED(rt, [green], null) : new LED(rt, [green], null);
    this.yellow = this.amber;
    this._kids = [this.red, this.amber, this.green]; this._closed = false; this._pin = this.red._pin;
    Z.devs.push(this);
  }
  TrafficLights.prototype = Object.create(Base.prototype); TrafficLights.prototype.$tn = "TrafficLights";
  TrafficLights.prototype._active = function () { return this._kids.some(function (k) { return k._active(); }); };
  TrafficLights.prototype._stopJob = function () { if (this._kids) this._kids.forEach(function (k) { k._stopJob(); }); };
  TrafficLights.prototype.$repr = function () { return "<gpiozero.TrafficLights object containing 3 devices: " + this._kids.map(function (k) { return k.$repr(); }).join(", ") + ">"; };
  TrafficLights.prototype.on = function () { this._check(); this._kids.forEach(function (k) { k._stopJob(); k._set(1); }); return null; };
  TrafficLights.prototype.off = function () { this._check(); this._kids.forEach(function (k) { k._stopJob(); k._set(0); }); return null; };
  TrafficLights.prototype.toggle = function () { this._check(); this._kids.forEach(function (k) { k._stopJob(); k._set(k._val ? 0 : 1); }); return null; };
  TrafficLights.prototype.blink = function* (a, kw) { this._check(); for (var i = 0; i < 3; i++) { var k2 = Object.assign({}, kw || {}); k2.background = true; yield* this._kids[i].blink(a.slice(0, 3), k2); } return null; };
  pmProp(TrafficLights.prototype, "value", function () { this._check(); return tup(this._kids.map(function (k) { return k instanceof PWMLED ? F(k._val) : k._val; })); },
    function (v) { this._check(); var vals = toList(v); if (vals.length !== 3) throw rt.exc("ValueError", "TrafficLights.value needs 3 values (red, amber, green)"); this._kids.forEach(function (k, i) { k._stopJob(); k._set(k instanceof PWMLED ? num(vals[i]) : (truth(vals[i]) ? 1 : 0)); }); });
  pmProp(TrafficLights.prototype, "lit_count", function () { return this._kids.filter(function (k) { return k._val; }).length; });

  function Motor(r, a, kw) {
    pmNoKw(rt, kw, ["forward", "backward", "enable", "pwm", "pin_factory"], "Motor");
    var f = parsePin(pmArg(a, kw, 0, "forward", null)), b = parsePin(pmArg(a, kw, 1, "backward", null)), en = pmArg(a, kw, 2, "enable", null);
    this._f = f; this._b = b; this._pwm = truth(pmArg(a, kw, 3, "pwm", true)); this._pin = f; this._v = 0;
    var pins = [f, b]; if (en !== null) { this._en = parsePin(en); pins.push(this._en); }
    this._init(pins);
    if (this._en !== undefined) piWrite(rt, this._en, 1);
    this._apply(0);
  }
  Motor.prototype = Object.create(Base.prototype); Motor.prototype.$tn = "Motor";
  Motor.prototype._active = function () { return this._v !== 0; };
  Motor.prototype._apply = function (v) {
    this._v = v;
    var fw = v > 0 ? v : 0, bw = v < 0 ? -v : 0;
    if (this._pwm) { piPwm(rt, this._f, fw * 100, 100); piPwm(rt, this._b, bw * 100, 100); }
    else { piWrite(rt, this._f, fw > 0 ? 1 : 0); piWrite(rt, this._b, bw > 0 ? 1 : 0); }
  };
  function speed(a, kw) { var s = num(pmArg(a, kw, 0, "speed", 1)); if (!(s >= 0 && s <= 1)) throw rt.exc("ValueError", "speed must be between 0 and 1"); return s; }
  Motor.prototype.forward = function (a, kw) { this._check(); this._apply(speed(a, kw)); return null; };
  Motor.prototype.backward = function (a, kw) { this._check(); this._apply(-speed(a, kw)); return null; };
  Motor.prototype.stop = function () { this._check(); this._apply(0); return null; };
  Motor.prototype.reverse = function () { this._check(); this._apply(-this._v); return null; };
  pmProp(Motor.prototype, "value", function () { return Number.isInteger(this._v) ? this._v : F(this._v); }, function (v) { this._check(); var x = num(v); if (!(x >= -1 && x <= 1)) throw rt.exc("ValueError", "Motor value must be between -1 and 1"); this._apply(x); });

  /* inputs */
  function InputDevice(r, a, kw, pullDefault) {
    pmNoKw(rt, kw, ["pin", "pull_up", "active_state", "bounce_time", "hold_time", "hold_repeat", "pin_factory", "queue_len", "sample_rate", "threshold", "partial", "sample_wait"], this.$tn);
    this._pin = parsePin(pmArg(a, kw, 0, "pin", null));
    var pu = pmArg(a, kw, 1, "pull_up", pullDefault);
    this._pull = pu === null ? 0 : truth(pu) ? "up" : "down";
    if (pu === null && pmArg(a, kw, 2, "active_state", null) === null) throw new PyExc(GPIOZeroError, ["when pull_up is None, active_state must be True or False"]);
    this._activeHigh = pu === null ? truth(pmArg(a, kw, 2, "active_state", true)) : this._pull !== "up";
    var bt = pmArg(a, kw, 3, "bounce_time", null);
    this._bounce = bt === null ? 0 : num(bt) * 1e6;
    this._holdT = num(kw && kw.hold_time !== undefined ? kw.hold_time : 1) * 1e6; this._holdRep = !!(kw && truth(kw.hold_repeat));
    this._init([this._pin]);
    piInput(rt, this._pin, this._pull);
    this._last = this._readActive(false); this._lastT = -1e15; this._holdTimer = null; this._held = false;
    var self = this;
    rt.edgeFns.push(function (p) { if (p === self._pin && !self._closed) self._edge(); });
  }
  InputDevice.prototype = Object.create(Base.prototype); InputDevice.prototype.$tn = "InputDevice";
  InputDevice.prototype._readActive = function (flow) {
    var v = sim.level(this._pin);
    if (v === null) v = 0;
    if (flow) sim.pinFlow(this._pin, "in", v ? "HIGH" : "LOW");
    return (v === 1) === this._activeHigh;
  };
  InputDevice.prototype._active = function () { return this._readActive(true); };
  InputDevice.prototype._fire = function (name) {
    var cb = this[name];
    if (cb === null || cb === undefined) return;
    rt.queueCallback(cb, rt.arity(cb) >= 1 ? [this] : []);
  };
  InputDevice.prototype._edge = function () {
    var act = this._readActive(false);
    if (act === this._last) return;
    if (this._bounce && sim.t - this._lastT < this._bounce) return;
    this._last = act; this._lastT = sim.t;
    sim.flow("ev" + this._pin, "in", this._pin, act ? "activated" : "deactivated", null);
    var self = this;
    if (act) {
      this._fire(this._onName);
      if (this._hasHeld) {
        var schedule = function () { self._holdTimer = sim.at2(sim.t + self._holdT, function () { self._holdTimer = null; if (self._last && !self._closed) { self._held = true; self._fire("when_held"); if (self._holdRep) schedule(); } }); };
        schedule();
      }
    } else {
      this._held = false;
      if (this._holdTimer) { sim.cancel(this._holdTimer); this._holdTimer = null; }
      this._fire(this._offName);
    }
  };
  InputDevice.prototype._onName = "when_activated"; InputDevice.prototype._offName = "when_deactivated";
  pmProp(InputDevice.prototype, "value", function () { this._check(); return this._readActive(true) ? 1 : 0; });
  pmProp(InputDevice.prototype, "pull_up", function () { return this._pull === "up"; });
  InputDevice.prototype._wait = function* (want, a, kw) {
    this._check();
    var to = pmArg(a, kw, 0, "timeout", null), self = this;
    var ok = yield* rt.waitUntil(function () { return self._readActive(false) === want; }, to === null ? Infinity : sim.t + num(to) * 1e6, 1000);
    if (ok) sim.pinFlow(this._pin, "in", sim.level(this._pin) ? "HIGH" : "LOW");
    return ok;
  };
  InputDevice.prototype.wait_for_active = function* (a, kw) { return yield* this._wait(true, a, kw); };
  InputDevice.prototype.wait_for_inactive = function* (a, kw) { return yield* this._wait(false, a, kw); };
  function DigitalInputDevice(r, a, kw) { this.when_activated = null; this.when_deactivated = null; InputDevice.call(this, r, a, kw, false); }
  DigitalInputDevice.prototype = Object.create(InputDevice.prototype); DigitalInputDevice.prototype.$tn = "DigitalInputDevice";
  DigitalInputDevice.prototype.$open = true;
  function Button(r, a, kw) { this.when_pressed = null; this.when_released = null; this.when_held = null; InputDevice.call(this, r, a, kw, true); }
  Button.prototype = Object.create(InputDevice.prototype); Button.prototype.$tn = "Button";
  Button.prototype._onName = "when_pressed"; Button.prototype._offName = "when_released"; Button.prototype._hasHeld = true; Button.prototype.$open = true;
  pmProp(Button.prototype, "is_pressed", function () { this._check(); return this._readActive(true); });
  pmProp(Button.prototype, "is_held", function () { this._check(); return this._held; });
  Button.prototype.wait_for_press = InputDevice.prototype.wait_for_active;
  Button.prototype.wait_for_release = InputDevice.prototype.wait_for_inactive;
  function MotionSensor(r, a, kw) { this.when_motion = null; this.when_no_motion = null; InputDevice.call(this, r, a, kw, false); }
  MotionSensor.prototype = Object.create(InputDevice.prototype); MotionSensor.prototype.$tn = "MotionSensor";
  MotionSensor.prototype._onName = "when_motion"; MotionSensor.prototype._offName = "when_no_motion"; MotionSensor.prototype.$open = true;
  pmProp(MotionSensor.prototype, "motion_detected", function () { this._check(); return this._readActive(true); });
  MotionSensor.prototype.wait_for_motion = InputDevice.prototype.wait_for_active;
  MotionSensor.prototype.wait_for_no_motion = InputDevice.prototype.wait_for_inactive;

  function DistanceSensor(r, a, kw) {
    pmNoKw(rt, kw, ["echo", "trigger", "queue_len", "max_distance", "threshold_distance", "partial", "pin_factory"], "DistanceSensor");
    this._echo = parsePin(pmArg(a, kw, 0, "echo", null)); this._trig = parsePin(pmArg(a, kw, 1, "trigger", null));
    this._max = num(pmArg(a, kw, 3, "max_distance", 1)); this._thr = num(pmArg(a, kw, 4, "threshold_distance", 0.3));
    if (!(this._max > 0)) throw rt.exc("ValueError", "invalid maximum distance (must be positive)");
    this._pin = this._echo;
    this._init([this._echo, this._trig]);
    piInput(rt, this._echo, 0); piWrite(rt, this._trig, 0);
    var self = this;
    this._dev = sim.devices.filter(function (dv) { return dv.kind === "hcsr04" && dv.pins.trig === self._trig && dv.pins.echo === self._echo; })[0] || null;
    if (!this._dev) sim.warnOnce("dsnodev", "DistanceSensor(echo=" + this._echo + ", trigger=" + this._trig + "): no HC-SR04 is wired to those pins, so no echo comes back");
    this.when_in_range = null; this.when_out_of_range = null;
  }
  DistanceSensor.prototype = Object.create(Base.prototype); DistanceSensor.prototype.$tn = "DistanceSensor"; DistanceSensor.prototype.$open = true;
  DistanceSensor.prototype._measure = function () {
    sim.pinFlow(this._trig, "out", "10 µs pulse");
    if (!this._dev) { sim.t += 38000; return this._max; }
    var cm = this._dev.st.cm; sim.t += Math.min(cm, 400) * 2 / 0.0343 + 500;
    sim.pinFlow(this._echo, "in", "echo " + Math.round(Math.min(cm, 400) * 2 / 0.0343) + " µs");
    return Math.min(cm / 100, this._max);
  };
  DistanceSensor.prototype._active = function () { return this._measure() < this._thr; };
  pmProp(DistanceSensor.prototype, "distance", function () { this._check(); return F(this._measure()); });
  pmProp(DistanceSensor.prototype, "value", function () { this._check(); return F(this._measure() / this._max); });
  pmProp(DistanceSensor.prototype, "max_distance", function () { return F(this._max); });
  pmProp(DistanceSensor.prototype, "threshold_distance", function () { return F(this._thr); });
  pmProp(DistanceSensor.prototype, "in_range", function () { return this._measure() < this._thr; });

  function CPUTemperature() { this._closed = false; }
  CPUTemperature.prototype = { $tn: "CPUTemperature" };
  pmProp(CPUTemperature.prototype, "temperature", function () { return F(48.3 + Math.round(sim.rng.next() * 20) / 10); });

  d.OutputDevice = pyClass(rt, "OutputDevice", OutputDevice); d.DigitalOutputDevice = pyClass(rt, "DigitalOutputDevice", DigitalOutputDevice);
  d.LED = pyClass(rt, "LED", LED); d.PWMLED = pyClass(rt, "PWMLED", PWMLED); d.PWMOutputDevice = d.PWMLED;
  d.Buzzer = pyClass(rt, "Buzzer", Buzzer); d.TrafficLights = pyClass(rt, "TrafficLights", TrafficLights); d.Motor = pyClass(rt, "Motor", Motor);
  d.InputDevice = pyClass(rt, "InputDevice", DigitalInputDevice); d.DigitalInputDevice = pyClass(rt, "DigitalInputDevice", DigitalInputDevice);
  d.Button = pyClass(rt, "Button", Button); d.MotionSensor = pyClass(rt, "MotionSensor", MotionSensor);
  d.DistanceSensor = pyClass(rt, "DistanceSensor", DistanceSensor); d.CPUTemperature = pyClass(rt, "CPUTemperature", CPUTemperature);
  return d;
};

/* ---------------------------------------------------------------- time, datetime */
var PM_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
var PM_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function pm2(n) { return (n < 10 ? "0" : "") + n; }
/* us: microseconds since 1970, local time stored as UTC */
function strftimeUs(us, fmt) {
  var ms = Math.floor(us / 1000), dt = new Date(ms), micro = ((us % 1e6) + 1e6) % 1e6;
  var wd = (dt.getUTCDay() + 6) % 7, h = dt.getUTCHours(), Y = dt.getUTCFullYear(), mo = dt.getUTCMonth(), D = dt.getUTCDate(), mi = dt.getUTCMinutes(), s = dt.getUTCSeconds();
  var yday = Math.floor((ms - Date.UTC(Y, 0, 1)) / 864e5) + 1;
  return fmt.replace(/%([a-zA-Z%])/g, function (m, c) {
    switch (c) {
      case "Y": return String(Y); case "y": return pm2(Y % 100);
      case "m": return pm2(mo + 1); case "d": return pm2(D); case "e": return (D < 10 ? " " : "") + D;
      case "H": return pm2(h); case "I": return pm2(h % 12 || 12); case "M": return pm2(mi); case "S": return pm2(s);
      case "f": return ("00000" + Math.floor(micro)).slice(-6); case "p": return h < 12 ? "AM" : "PM";
      case "A": return PM_DAYS[wd]; case "a": return PM_DAYS[wd].slice(0, 3); case "B": return PM_MONTHS[mo]; case "b": case "h": return PM_MONTHS[mo].slice(0, 3);
      case "j": return ("00" + yday).slice(-3); case "w": return String(dt.getUTCDay()); case "u": return String(wd + 1);
      case "Z": return "PKT"; case "z": return "+0500";
      case "c": return PM_DAYS[wd].slice(0, 3) + " " + PM_MONTHS[mo].slice(0, 3) + " " + (D < 10 ? " " : "") + D + " " + pm2(h) + ":" + pm2(mi) + ":" + pm2(s) + " " + Y;
      case "x": case "D": return pm2(mo + 1) + "/" + pm2(D) + "/" + pm2(Y % 100);
      case "X": case "T": return pm2(h) + ":" + pm2(mi) + ":" + pm2(s);
      case "F": return Y + "-" + pm2(mo + 1) + "-" + pm2(D);
      case "R": return pm2(h) + ":" + pm2(mi);
      case "%": return "%";
    }
    return m;
  });
}
function nowUs(sim) { return sim.clock0 * 1000 + Math.floor(sim.t); }
function StructTime(us) {
  this._us = us; var dt = new Date(Math.floor(us / 1000));
  this.tm_year = dt.getUTCFullYear(); this.tm_mon = dt.getUTCMonth() + 1; this.tm_mday = dt.getUTCDate(); this.tm_hour = dt.getUTCHours(); this.tm_min = dt.getUTCMinutes(); this.tm_sec = dt.getUTCSeconds();
  this.tm_wday = (dt.getUTCDay() + 6) % 7; this.tm_yday = +strftimeUs(us, "%j"); this.tm_isdst = 0;
}
StructTime.prototype = {
  $tn: "struct_time",
  _a: function () { return [this.tm_year, this.tm_mon, this.tm_mday, this.tm_hour, this.tm_min, this.tm_sec, this.tm_wday, this.tm_yday, 0]; },
  $repr: function () { var s = this; return "time.struct_time(tm_year=" + s.tm_year + ", tm_mon=" + s.tm_mon + ", tm_mday=" + s.tm_mday + ", tm_hour=" + s.tm_hour + ", tm_min=" + s.tm_min + ", tm_sec=" + s.tm_sec + ", tm_wday=" + s.tm_wday + ", tm_yday=" + s.tm_yday + ", tm_isdst=0)"; },
  $getitem: function (k) { return getitem(this._a(), k); },
  $iter: function () { return pyIter(this._a()); }
};
PY_MODULES.time = function (rt) {
  var sim = rt.sim, d = {};
  d.sleep = function* (a) {
    if (a.length !== 1) throw rt.exc("TypeError", "time.sleep() takes exactly one argument (" + a.length + " given)");
    if (!isNum(a[0])) throw rt.exc("TypeError", "'" + typeName(a[0]) + "' object cannot be interpreted as a number (sleep needs seconds, like time.sleep(0.5))");
    var s = num(a[0]); if (s < 0) throw rt.exc("ValueError", "sleep length must be non-negative");
    yield* sim.sleepUs(s * 1e6); return null;
  };
  d.time = function () { return F(nowUs(sim) / 1e6); };
  d.time_ns = function () { return nowUs(sim) * 1000; };
  d.monotonic = function () { return F(1234.5 + sim.t / 1e6); };
  d.perf_counter = d.monotonic; d.process_time = d.monotonic;
  d.monotonic_ns = function () { return Math.round(1234.5e9 + sim.t * 1000); }; d.perf_counter_ns = d.monotonic_ns;
  function tsUs(a) { return a.length && a[0] !== null ? (a[0] instanceof StructTime ? a[0]._us : num(a[0]) * 1e6) : nowUs(sim); }
  d.localtime = function (a) { return new StructTime(tsUs(a)); };
  d.gmtime = function (a) { return new StructTime(tsUs(a) - 5 * 3600e6); };
  d.strftime = function (a) { var us = a.length > 1 && a[1] instanceof StructTime ? a[1]._us : nowUs(sim); return strftimeUs(us, needStr(a[0], "strftime() argument 1")); };
  d.ctime = function (a) { return strftimeUs(tsUs(a), "%c"); };
  d.asctime = function (a) { return strftimeUs(a.length ? a[0]._us : nowUs(sim), "%c"); };
  d.mktime = function (a) { return F(a[0]._us / 1e6); };
  d.timezone = -18000; d.tzname = tup(["PKT", "PKT"]);
  return d;
};
function TimeDelta(us) { this._us = Math.round(us); }
TimeDelta.prototype = {
  $tn: "timedelta",
  _parts: function () { var days = Math.floor(this._us / 864e8), rem = this._us - days * 864e8; return { days: days, secs: Math.floor(rem / 1e6), micro: rem % 1e6 }; },
  $str: function () {
    var p = this._parts(), h = Math.floor(p.secs / 3600), m = Math.floor(p.secs % 3600 / 60), s = p.secs % 60;
    var out = (p.days ? p.days + " day" + (Math.abs(p.days) !== 1 ? "s" : "") + ", " : "") + h + ":" + pm2(m) + ":" + pm2(s);
    if (p.micro) out += "." + ("00000" + p.micro).slice(-6);
    return out;
  },
  $repr: function () { var p = this._parts(), parts = []; if (p.days) parts.push("days=" + p.days); if (p.secs) parts.push("seconds=" + p.secs); if (p.micro) parts.push("microseconds=" + p.micro); return "datetime.timedelta(" + (parts.join(", ") || "0") + ")"; },
  total_seconds: function () { return F(this._us / 1e6); },
  $add: function (o) { if (o instanceof TimeDelta) return new TimeDelta(this._us + o._us); if (o instanceof DateTime) return new DateTime(o._us + this._us, o._date); },
  $sub: function (o) { if (o instanceof TimeDelta) return new TimeDelta(this._us - o._us); },
  $neg: function () { return new TimeDelta(-this._us); },
  $mul: function (o) { if (isNum(o)) return new TimeDelta(this._us * num(o)); },
  $div: function (o) { if (o instanceof TimeDelta) return F(this._us / o._us); if (isNum(o)) return new TimeDelta(this._us / num(o)); },
  $eq: function (o) { return o instanceof TimeDelta && o._us === this._us; }, $lt: function (o) { return this._us < o._us; },
  $hash: function () { return "td" + this._us; }, $bool: function () { return this._us !== 0; }, $abs: function () { return new TimeDelta(Math.abs(this._us)); }
};
pmProp(TimeDelta.prototype, "days", function () { return this._parts().days; });
pmProp(TimeDelta.prototype, "seconds", function () { return this._parts().secs; });
pmProp(TimeDelta.prototype, "microseconds", function () { return this._parts().micro; });
function DateTime(us, dateOnly) { this._us = us; this._date = !!dateOnly; }
DateTime.prototype = {
  $tn: "datetime",
  _f: function () { return new Date(Math.floor(this._us / 1000)); },
  strftime: function (a) { return strftimeUs(this._us, needStr(a[0], "strftime() argument 1")); },
  isoformat: function (a, kw) {
    if (this._date) return strftimeUs(this._us, "%Y-%m-%d");
    var sep = pmArg(a || [], kw, 0, "sep", "T"), ts = pmArg(a || [], kw, 1, "timespec", "auto"), micro = ((this._us % 1e6) + 1e6) % 1e6;
    var base = strftimeUs(this._us, "%Y-%m-%d") + sep;
    if (ts === "hours") return base + strftimeUs(this._us, "%H");
    if (ts === "minutes") return base + strftimeUs(this._us, "%H:%M");
    var t = strftimeUs(this._us, "%H:%M:%S");
    if (ts === "milliseconds") return base + t + "." + ("00" + Math.floor(micro / 1000)).slice(-3);
    if (ts === "microseconds" || (ts === "auto" && micro)) return base + t + "." + ("00000" + micro).slice(-6);
    return base + t;
  },
  $str: function () { return this.isoformat([" "], null); },
  $repr: function () {
    var dt = this._f(), args = [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()], micro = ((this._us % 1e6) + 1e6) % 1e6;
    if (!this._date) { args.push(dt.getUTCHours(), dt.getUTCMinutes()); if (dt.getUTCSeconds() || micro) args.push(dt.getUTCSeconds()); if (micro) args.push(micro); }
    return (this._date ? "datetime.date(" : "datetime.datetime(") + args.join(", ") + ")";
  },
  $format: function (spec) { return spec ? strftimeUs(this._us, spec) : this.$str(); },
  weekday: function () { return (this._f().getUTCDay() + 6) % 7; }, isoweekday: function () { return (this._f().getUTCDay() + 6) % 7 + 1; },
  date: function () { return new DateTime(Math.floor(this._us / 864e8) * 864e8, true); },
  timestamp: function () { return F(this._us / 1e6); },
  replace: function (a, kw) {
    var dt = this._f(), f = { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate(), hour: dt.getUTCHours(), minute: dt.getUTCMinutes(), second: dt.getUTCSeconds(), microsecond: ((this._us % 1e6) + 1e6) % 1e6 };
    if (kw) for (var k in kw) f[k] = num(kw[k]);
    return new DateTime(Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second) * 1000 + f.microsecond, this._date);
  },
  $sub: function (o) { if (o instanceof DateTime) return new TimeDelta(this._us - o._us); if (o instanceof TimeDelta) return new DateTime(this._us - o._us, this._date); },
  $add: function (o) { if (o instanceof TimeDelta) return new DateTime(this._us + o._us, this._date); },
  $eq: function (o) { return o instanceof DateTime && o._us === this._us; }, $lt: function (o) { return this._us < o._us; }, $hash: function () { return "dt" + this._us; }
};
pmProp(DateTime.prototype, "year", function () { return this._f().getUTCFullYear(); });
pmProp(DateTime.prototype, "month", function () { return this._f().getUTCMonth() + 1; });
pmProp(DateTime.prototype, "day", function () { return this._f().getUTCDate(); });
pmProp(DateTime.prototype, "hour", function () { return this._f().getUTCHours(); });
pmProp(DateTime.prototype, "minute", function () { return this._f().getUTCMinutes(); });
pmProp(DateTime.prototype, "second", function () { return this._f().getUTCSeconds(); });
pmProp(DateTime.prototype, "microsecond", function () { return ((this._us % 1e6) + 1e6) % 1e6; });
PY_MODULES.datetime = function (rt) {
  var sim = rt.sim, d = {};
  function mk(a, kw, dateOnly) {
    var names = ["year", "month", "day", "hour", "minute", "second", "microsecond"], v = [];
    names.forEach(function (n, i) {
      var x = pmArg(a, kw, i, n, i < 3 ? undefined : 0);
      if (x === undefined) throw rt.exc("TypeError", "function missing required argument '" + n + "' (pos " + (i + 1) + ")");
      v.push(num(x));
    });
    if (v[1] < 1 || v[1] > 12) throw rt.exc("ValueError", "month must be in 1..12");
    var dim = new Date(Date.UTC(v[0], v[1], 0)).getUTCDate();
    if (v[2] < 1 || v[2] > dim) throw rt.exc("ValueError", "day is out of range for month");
    if (v[3] < 0 || v[3] > 23) throw rt.exc("ValueError", "hour must be in 0..23");
    if (v[4] < 0 || v[4] > 59) throw rt.exc("ValueError", "minute must be in 0..59");
    if (v[5] < 0 || v[5] > 59) throw rt.exc("ValueError", "second must be in 0..59");
    return new DateTime(Date.UTC(v[0], v[1] - 1, v[2], v[3], v[4], v[5]) * 1000 + v[6], dateOnly);
  }
  function strptime(a) {
    var s = needStr(a[0], "strptime() argument 1"), fmt = needStr(a[1], "strptime() argument 2"), f = { Y: 1900, m: 1, d: 1, H: 0, M: 0, S: 0, f: 0 };
    var order = [], re = fmt.replace(/%([YmdHMSf%])|([.*+?^${}()|[\]\\])/g, function (m, c, sp) {
      if (sp) return "\\" + sp; if (c === "%") return "%"; order.push(c); return c === "Y" ? "(\\d{4})" : c === "f" ? "(\\d{1,6})" : "(\\d{1,2})";
    });
    var m = new RegExp("^" + re + "$").exec(s);
    if (!m) throw rt.exc("ValueError", "time data " + repr(s) + " does not match format " + repr(fmt));
    order.forEach(function (c, i) { f[c] = +m[i + 1]; });
    return new DateTime(Date.UTC(f.Y, f.m - 1, f.d, f.H, f.M, f.S) * 1000 + f.f);
  }
  d.datetime = pyClass(rt, "datetime", function (r, a, kw) { return mk(a, kw, false); }, {
    now: function () { return new DateTime(nowUs(sim)); }, today: function () { return new DateTime(nowUs(sim)); },
    fromtimestamp: function (a) { return new DateTime(Math.round(num(a[0]) * 1e6)); }, strptime: strptime,
    combine: function (a) { return new DateTime(a[0]._us); }
  });
  d.datetime.$is = function (x) { return x instanceof DateTime && !x._date; };
  d.date = pyClass(rt, "date", function (r, a, kw) { return mk(a, kw, true); }, { today: function () { return new DateTime(Math.floor(nowUs(sim) / 864e8) * 864e8, true); } });
  d.date.$is = function (x) { return x instanceof DateTime; };
  d.timedelta = pyClass(rt, "timedelta", function (r, a, kw) {
    var names = ["days", "seconds", "microseconds", "milliseconds", "minutes", "hours", "weeks"], mul = [864e8, 1e6, 1, 1e3, 6e7, 36e8, 6048e8], us = 0;
    names.forEach(function (n, i) { us += num(pmArg(a, kw, i, n, 0)) * mul[i]; });
    return new TimeDelta(us);
  });
  d.timedelta.$is = function (x) { return x instanceof TimeDelta; };
  return d;
};

/* ---------------------------------------------------------------- math, random, statistics */
PY_MODULES.math = function (rt) {
  var d = { pi: F(Math.PI), e: F(Math.E), tau: F(2 * Math.PI), inf: F(Infinity), nan: F(NaN) };
  function n1(x) { if (!isNum(x)) throw rt.exc("TypeError", "must be real number, not " + typeName(x)); return num(x); }
  function f1(fn, check) { return function (a) { var x = n1(a[0]); if (check && !check(x)) throw rt.exc("ValueError", "math domain error"); return F(fn(x)); }; }
  var pos = function (x) { return x > 0; }, unit = function (x) { return x >= -1 && x <= 1; };
  d.sqrt = f1(Math.sqrt, function (x) { return x >= 0; });
  d.sin = f1(Math.sin); d.cos = f1(Math.cos); d.tan = f1(Math.tan); d.asin = f1(Math.asin, unit); d.acos = f1(Math.acos, unit); d.atan = f1(Math.atan);
  d.exp = f1(Math.exp); d.fabs = f1(Math.abs); d.log10 = f1(Math.log10, pos); d.log2 = f1(Math.log2, pos);
  d.degrees = f1(function (x) { return x * 180 / Math.PI; }); d.radians = f1(function (x) { return x * Math.PI / 180; });
  d.log = function (a) { var x = n1(a[0]); if (!(x > 0)) throw rt.exc("ValueError", "math domain error"); return F(a.length > 1 ? Math.log(x) / Math.log(n1(a[1])) : Math.log(x)); };
  d.floor = function (a) { return Math.floor(n1(a[0])); }; d.ceil = function (a) { return Math.ceil(n1(a[0])); }; d.trunc = function (a) { return Math.trunc(n1(a[0])); };
  d.pow = function (a) { return F(Math.pow(n1(a[0]), n1(a[1]))); }; d.atan2 = function (a) { return F(Math.atan2(n1(a[0]), n1(a[1]))); };
  d.hypot = function (a) { return F(Math.hypot.apply(null, a.map(n1))); }; d.fmod = function (a) { return F(n1(a[0]) % n1(a[1])); };
  d.isnan = function (a) { var x = n1(a[0]); return x !== x; }; d.isinf = function (a) { var x = n1(a[0]); return x === Infinity || x === -Infinity; }; d.isfinite = function (a) { return isFinite(n1(a[0])); };
  d.isclose = function (a, kw) { var x = n1(a[0]), y = n1(a[1]), rel = kw && kw.rel_tol !== undefined ? num(kw.rel_tol) : 1e-9, ab = kw && kw.abs_tol !== undefined ? num(kw.abs_tol) : 0; return Math.abs(x - y) <= Math.max(rel * Math.max(Math.abs(x), Math.abs(y)), ab); };
  d.fsum = function (a) { return F(toList(a[0]).reduce(function (s, v) { return s + n1(v); }, 0)); };
  d.copysign = function (a) { var x = Math.abs(n1(a[0])), y = n1(a[1]); return F(y < 0 || (y === 0 && 1 / y < 0) ? -x : x); };
  d.factorial = function (a) { var n = n1(a[0]), r = 1; if (n < 0 || !Number.isInteger(n)) throw rt.exc("ValueError", "factorial() not defined for negative values"); for (var i = 2; i <= n; i++) r *= i; return r; };
  d.gcd = function (a) { var x = Math.abs(n1(a[0])), y = Math.abs(n1(a[1])); while (y) { var t = y; y = x % y; x = t; } return x; };
  return d;
};
PY_MODULES.random = function (rt) {
  var sim = rt.sim, d = {};
  function r() { return sim.rng.next(); }
  d.random = function () { return F(r()); };
  d.seed = function (a) { var s = a.length && a[0] !== null ? (isNum(a[0]) ? num(a[0]) : String(hkey(a[0])).length * 7919) : 1; sim.rng = new Rng((s | 0) + 1); return null; };
  d.randint = function (a) { var lo = num(a[0]), hi = num(a[1]); if (hi < lo) throw rt.exc("ValueError", "empty range in randrange(" + lo + ", " + (hi + 1) + ")"); return lo + Math.floor(r() * (hi - lo + 1)); };
  d.randrange = function (a) { var lo = a.length > 1 ? num(a[0]) : 0, hi = a.length > 1 ? num(a[1]) : num(a[0]), st = a.length > 2 ? num(a[2]) : 1, n = Math.ceil((hi - lo) / st); if (n <= 0) throw rt.exc("ValueError", "empty range for randrange()"); return lo + st * Math.floor(r() * n); };
  d.uniform = function (a) { var lo = num(a[0]), hi = num(a[1]); return F(lo + (hi - lo) * r()); };
  d.choice = function (a) { var l = toList(a[0]); if (!l.length) throw rt.exc("IndexError", "Cannot choose from an empty sequence"); return l[Math.floor(r() * l.length)]; };
  d.shuffle = function (a) { var l = a[0]; for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return null; };
  d.sample = function (a) { var l = toList(a[0]).slice(), k = num(a[1]); if (k > l.length || k < 0) throw rt.exc("ValueError", "Sample larger than population or is negative"); d.shuffle([l]); return l.slice(0, k); };
  d.gauss = function (a) { var u = r() || 1e-9, v = r(); return F(num(a[0]) + num(a[1]) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)); };
  return d;
};
PY_MODULES.statistics = function (rt) {
  var d = { StatisticsError: EXC.StatisticsError };
  function data(a, fname, min) {
    var l = toList(a[0]);
    if (l.length < (min || 1)) throw new PyExc(EXC.StatisticsError, [fname + " requires at least " + (min === 2 ? "two data points" : "one data point")]);
    l.forEach(function (x) { if (!isNum(x)) throw rt.exc("TypeError", "can't convert type '" + typeName(x) + "' to numerator/denominator"); });
    return l;
  }
  function sorted(l) { return l.slice().sort(function (x, y) { return num(x) - num(y); }); }
  d.mean = function (a) { var l = data(a, "mean"), m = l.reduce(function (t, x) { return t + num(x); }, 0) / l.length; return l.every(isIntLike) && Number.isInteger(m) ? m : F(m); };
  d.fmean = function (a) { var l = data(a, "fmean"); return F(l.reduce(function (t, x) { return t + num(x); }, 0) / l.length); };
  d.median = function (a) {
    var l = toList(a[0]); if (!l.length) throw new PyExc(EXC.StatisticsError, ["no median for empty data"]);
    l = sorted(l); var n = l.length;
    if (n % 2) return l[(n - 1) / 2];
    return F((num(l[n / 2 - 1]) + num(l[n / 2])) / 2);
  };
  d.median_low = function (a) { var l = sorted(data(a, "median_low")); return l[Math.floor((l.length - 1) / 2)]; };
  d.median_high = function (a) { var l = sorted(data(a, "median_high")); return l[Math.floor(l.length / 2)]; };
  d.mode = function (a) { var l = toList(a[0]); if (!l.length) throw new PyExc(EXC.StatisticsError, ["no mode for empty data"]); var c = new Map(), best = null, bn = 0; l.forEach(function (x) { var h = hkey(x), n = (c.get(h) || 0) + 1; c.set(h, n); if (n > bn) { bn = n; best = x; } }); return best; };
  function vr(l, sample) { var m = l.reduce(function (t, x) { return t + num(x); }, 0) / l.length; return l.reduce(function (t, x) { return t + Math.pow(num(x) - m, 2); }, 0) / (l.length - (sample ? 1 : 0)); }
  d.variance = function (a) { return F(vr(data(a, "variance", 2), true)); }; d.pvariance = function (a) { return F(vr(data(a, "pvariance"), false)); };
  d.stdev = function (a) { return F(Math.sqrt(vr(data(a, "stdev", 2), true))); }; d.pstdev = function (a) { return F(Math.sqrt(vr(data(a, "pstdev"), false))); };
  return d;
};

/* ---------------------------------------------------------------- files: a small virtual file system */
var W1_BASE = "/sys/bus/w1/devices/";
function vfsNorm(path) {
  var p = String(path);
  if (p.indexOf("/home/pi/") === 0) p = p.slice(9);
  while (p.indexOf("./") === 0) p = p.slice(2);
  return p;
}
function vfsEntries(sim) {
  var files = {}, dirs = { "/sys": 1, "/sys/bus": 1, "/sys/bus/w1": 1, "/sys/bus/w1/devices": 1, "/home": 1, "/home/pi": 1, "/sys/class": 1, "/sys/class/thermal": 1, "/sys/class/thermal/thermal_zone0": 1, "/tmp": 1 };
  var w1 = sim.devices.filter(function (d) { return d.kind === "ds18b20"; });
  if (w1.length) dirs[W1_BASE + "w1_bus_master1"] = 1;
  w1.forEach(function (d) {
    dirs[W1_BASE + d.addr] = 1;
    files[W1_BASE + d.addr + "/w1_slave"] = { dev: d };
    files[W1_BASE + d.addr + "/temperature"] = { dev: d, kind: "temp" };
    files[W1_BASE + d.addr + "/name"] = { text: d.addr + "\n" };
  });
  files["/sys/class/thermal/thermal_zone0/temp"] = { text: "48312\n" };
  Object.keys(sim.files).forEach(function (k) { files[k] = { user: k }; });
  return { files: files, dirs: dirs };
}
function vfsIsDir(sim, path) { var p = String(path).replace(/\/+$/, ""); return p === "" || p === "." || !!vfsEntries(sim).dirs[p]; }
function PyFile(rt, name, mode, text, binary) {
  this._rt = rt; this.name = name; this.mode = mode; this.closed = false; this._bin = binary; this._pos = 0;
  this._read = mode.indexOf("r") >= 0 || mode.indexOf("+") >= 0; this._write = /[wax+]/.test(mode);
  this._text = text;
}
PyFile.prototype = {
  $tn: "TextIOWrapper",
  _chk: function (r) {
    if (this.closed) throw this._rt.exc("ValueError", "I/O operation on closed file.");
    if (r && !this._read) throw this._rt.exc("OSError", "not readable (the file was opened for writing)");
    if (!r && !this._write) throw this._rt.exc("OSError", "not writable (open the file with \"w\" or \"a\" to write)");
  },
  _out: function (s) { return this._bin ? new PyBytes(s) : s; },
  read: function (a) { this._chk(true); var n = a && a.length && a[0] !== null ? num(a[0]) : -1; var s = n < 0 ? this._text.slice(this._pos) : this._text.slice(this._pos, this._pos + n); this._pos += s.length; return this._out(s); },
  readline: function () { this._chk(true); var i = this._text.indexOf("\n", this._pos), e = i < 0 ? this._text.length : i + 1; var s = this._text.slice(this._pos, e); this._pos = e; return this._out(s); },
  readlines: function () { this._chk(true); var out = []; while (this._pos < this._text.length) out.push(this.readline()); return out; },
  $iter: function () { this._chk(true); var self = this; return new PyIter(function () { if (self._pos >= self._text.length) return { done: true }; return { done: false, value: self.readline() }; }, "file"); },
  write: function (a) {
    this._chk(false);
    var s = a[0];
    if (this._bin) { if (!(s instanceof PyBytes)) throw this._rt.exc("TypeError", "a bytes-like object is required, not '" + typeName(s) + "'"); s = s.s; }
    else if (typeof s !== "string") throw this._rt.exc("TypeError", "write() argument must be str, not " + typeName(s));
    this._text = this._text.slice(0, this._pos) + s + this._text.slice(this._pos + s.length); this._pos += s.length;
    this._save(); return s.length;
  },
  $write: function (s) { this.write([s]); },
  writelines: function (a) { var self = this; toList(a[0]).forEach(function (s) { self.write([s]); }); return null; },
  _save: function () {
    var sim = this._rt.sim; sim.files[this._key] = this._text; sim.filesRev = (sim.filesRev || 0) + 1;
    var last = this._text.replace(/\r?\n$/, "").split(/\r?\n/).pop();
    sim.flow("file:" + this._key, "out", null, this._key + ": " + last, "files");
  },
  flush: function () { return null; },
  seek: function (a) { this._pos = num(a[0]); return this._pos; }, tell: function () { return this._pos; },
  close: function () { this.closed = true; return null; },
  readable: function () { return this._read; }, writable: function () { return this._write; },
  $enter: function () { return this; }, $exit: function () { this.closed = true; },
  $repr: function () { return "<_io.TextIOWrapper name=" + repr(this.name) + " mode=" + repr(this.mode) + " encoding='UTF-8'>"; }
};
pmProp(PyFile.prototype, "encoding", function () { return "UTF-8"; });
function pyOpen(rt, a, kw) {
  return (function* () {
    var sim = rt.sim, file = pmArg(a, kw, 0, "file", null), mode = pmArg(a, kw, 1, "mode", "r");
    if (typeof file !== "string") throw rt.exc("TypeError", "expected str, bytes or os.PathLike object, not " + typeName(file));
    if (typeof mode !== "string" || !/^(?=[^rwxa]*[rwxa][^rwxa]*$)[rwxab+t]{1,3}$/.test(mode)) throw rt.exc("ValueError", "invalid mode: " + repr(mode));
    var bin = mode.indexOf("b") >= 0, path = vfsNorm(file), kind = mode.replace(/[bt+]/g, "");
    if (path === "" || vfsIsDir(sim, path)) throw pmErrno(rt, path === "" ? "FileNotFoundError" : "IsADirectoryError", path === "" ? 2 : 21, path === "" ? "No such file or directory" : "Is a directory", file);
    var f;
    if (path.indexOf("/sys/") === 0 || path.indexOf("/proc/") === 0) {
      var ent = vfsEntries(sim).files[path];
      if (!ent) throw pmErrno(rt, "FileNotFoundError", 2, "No such file or directory", file);
      if (kind !== "r") throw pmErrno(rt, "PermissionError", 13, "Permission denied", file);
      var text;
      if (ent.dev) {
        if (!ent.dev.st.unplugged) yield* sim.sleepUs(750000); /* the DS18B20 takes about 0.75 s to measure */
        text = ent.kind === "temp" ? Math.round(ent.dev.st.temp * 1000) + "\n" : DEVICES.ds18b20.text(ent.dev);
        sim.flow("w1-" + ent.dev.id, "in", ent.dev.pins.dq, ent.dev.addr + " t=" + /t=(-?\d+)/.exec(DEVICES.ds18b20.text(ent.dev))[1], ent.dev.id);
      } else text = ent.text;
      f = new PyFile(rt, file, mode, text, bin); f._key = path; return f;
    }
    if (path[0] === "/" && path.indexOf("/tmp/") !== 0 && !Object.prototype.hasOwnProperty.call(sim.files, path)) {
      throw pmErrno(rt, kind === "r" ? "FileNotFoundError" : "PermissionError", kind === "r" ? 2 : 13, kind === "r" ? "No such file or directory" : "Permission denied", file);
    }
    var exists = Object.prototype.hasOwnProperty.call(sim.files, path);
    if (kind === "r") { if (!exists) throw pmErrno(rt, "FileNotFoundError", 2, "No such file or directory", file); f = new PyFile(rt, file, mode, sim.files[path], bin); }
    else if (kind === "x" && exists) throw pmErrno(rt, "FileExistsError", 17, "File exists", file);
    else { f = new PyFile(rt, file, mode, kind === "a" && exists ? sim.files[path] : "", bin); if (kind === "a") f._pos = f._text.length; }
    f._key = path;
    if (kind !== "r") f._save();
    return f;
  })();
}
PY_MODULES.glob = function (rt) {
  function g(a) {
    var pat = needStr(a[0], "glob() argument"), ents = vfsEntries(rt.sim);
    var re = new RegExp("^" + pat.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]") + "$");
    return Object.keys(ents.files).concat(Object.keys(ents.dirs)).filter(function (n) { return re.test(n); }).sort();
  }
  return { glob: g, iglob: function (a) { return rt.genOf(g(a)); } };
};
PY_MODULES.os = function (rt) {
  var sim = rt.sim, d = {}, path = new PyModule("os.path", {});
  function nf(x) { return pmErrno(rt, "FileNotFoundError", 2, "No such file or directory", x); }
  function bump() { sim.filesRev = (sim.filesRev || 0) + 1; }
  d.name = "posix"; d.sep = "/"; d.linesep = "\n";
  d.system = function (a) { var cmd = str(a[0]).trim(); if (cmd !== "clear") sim.info("os.system(" + repr(cmd) + ") does nothing in the simulator"); return 0; };
  d.getcwd = function () { return "/home/pi"; };
  d.listdir = function (a) {
    var dir = a.length ? String(a[0]).replace(/\/+$/, "") : "/home/pi", ents = vfsEntries(sim), out = {};
    if (dir === "." || dir === "/home/pi" || dir === "") Object.keys(sim.files).forEach(function (k) { if (k.indexOf("/") < 0) out[k] = 1; });
    Object.keys(ents.files).concat(Object.keys(ents.dirs)).forEach(function (n) { if (n.indexOf(dir + "/") === 0) { var rest = n.slice(dir.length + 1); if (rest && rest.indexOf("/") < 0) out[rest] = 1; } });
    if (!vfsIsDir(sim, dir)) throw nf(a[0]);
    return Object.keys(out).sort();
  };
  d.remove = function (a) { var p = vfsNorm(a[0]); if (!Object.prototype.hasOwnProperty.call(sim.files, p)) throw nf(a[0]); delete sim.files[p]; bump(); return null; };
  d.unlink = d.remove;
  d.rename = function (a) { var p = vfsNorm(a[0]), q = vfsNorm(a[1]); if (!Object.prototype.hasOwnProperty.call(sim.files, p)) throw nf(a[0]); sim.files[q] = sim.files[p]; delete sim.files[p]; bump(); return null; };
  d.mkdir = function () { return null; }; d.makedirs = d.mkdir;
  d.getpid = function () { return 1427; };
  d.environ = mkDict([["HOME", "/home/pi"], ["USER", "pi"], ["PATH", "/usr/local/bin:/usr/bin:/bin"]]);
  d.getenv = function (a) { return dictGet(d.environ, a[0], a.length > 1 ? a[1] : null); };
  path.d.exists = function (a) { var p = vfsNorm(a[0]), e = vfsEntries(sim); return !!(e.files[p] || vfsIsDir(sim, p)); };
  path.d.isfile = function (a) { return !!vfsEntries(sim).files[vfsNorm(a[0])]; };
  path.d.isdir = function (a) { return vfsIsDir(sim, vfsNorm(a[0])); };
  path.d.join = function (a) { return a.map(str).reduce(function (acc, s) { if (s[0] === "/") return s; return acc === "" ? s : acc.replace(/\/$/, "") + "/" + s; }, ""); };
  path.d.basename = function (a) { return str(a[0]).split("/").pop(); };
  path.d.dirname = function (a) { var s = str(a[0]), i = s.lastIndexOf("/"); return i < 0 ? "" : s.slice(0, i) || "/"; };
  path.d.splitext = function (a) { var s = str(a[0]), i = s.lastIndexOf("."); return i <= s.lastIndexOf("/") + 1 ? tup([s, ""]) : tup([s.slice(0, i), s.slice(i)]); };
  path.d.getsize = function (a) { var p = vfsNorm(a[0]); if (!Object.prototype.hasOwnProperty.call(sim.files, p)) throw nf(a[0]); return utf8Encode(sim.files[p]).length; };
  path.d.abspath = function (a) { var s = str(a[0]); return s[0] === "/" ? s : "/home/pi/" + vfsNorm(s); };
  path.d.expanduser = function (a) { return str(a[0]).replace(/^~/, "/home/pi"); };
  d.path = path;
  return d;
};
PY_MODULES["os.path"] = function (rt) { return rt.imp("os", true).d.path; };
PY_MODULES.sys = function (rt) {
  var sim = rt.sim, d = {};
  var out = { $tn: "TextIOWrapper", write: function (a) { var s = str(a[0]); sim.write(s); return s.length; }, flush: function () { return null; }, $write: function (s) { sim.write(s); } };
  d.stdout = out; d.stderr = out;
  d.exit = function (a) { throw new PyExc(EXC.SystemExit, a.length ? [a[0]] : []); };
  d.argv = [rt.file]; d.version = "3.11.2 (main, Mar 13 2023, 12:18:29) [GCC 12.2.0]"; d.platform = "linux";
  d.version_info = tup([3, 11, 2, "final", 0]); d.maxsize = 9007199254740991; d.path = ["/home/pi", "/usr/lib/python3.11"];
  d.getrecursionlimit = function () { return 300; }; d.setrecursionlimit = function () { return null; };
  return d;
};
PY_MODULES.csv = function (rt) {
  var d = { QUOTE_MINIMAL: 0, QUOTE_ALL: 1, QUOTE_NONNUMERIC: 2, QUOTE_NONE: 3 };
  function opts(kw) { return { delim: kw && kw.delimiter !== undefined ? kw.delimiter : ",", q: kw && kw.quotechar !== undefined ? kw.quotechar : '"', lt: kw && kw.lineterminator !== undefined ? kw.lineterminator : "\r\n", quoting: kw && kw.quoting !== undefined ? num(kw.quoting) : 0 }; }
  function fmtRow(o, row) {
    if (!Array.isArray(row) && !(row instanceof PyIter) && typeof row !== "string") throw rt.exc("csv.Error" in EXC ? "csv.Error" : "TypeError", "iterable expected, not " + typeName(row) + " (writerow needs a list, like writer.writerow([a, b]))");
    return toList(row).map(function (v) {
      var s = v === null ? "" : str(v), need = o.quoting === 1 || (o.quoting === 2 && !isNum(v)) || s.indexOf(o.delim) >= 0 || s.indexOf(o.q) >= 0 || /[\r\n]/.test(s);
      return need && o.quoting !== 3 ? o.q + s.split(o.q).join(o.q + o.q) + o.q : s;
    }).join(o.delim) + o.lt;
  }
  function needFile(f) { if (!f || typeof f.$write !== "function") throw rt.exc("TypeError", "argument 1 must have a \"write\" method"); }
  function Writer(r, a, kw) { this._f = a[0]; needFile(this._f); this._o = opts(kw); }
  Writer.prototype = {
    $tn: "_csv.writer",
    writerow: function (a) { if (a.length !== 1) throw rt.exc("TypeError", "writerow() takes exactly one argument (" + a.length + " given)"); var line = fmtRow(this._o, a[0]); this._f.$write(line); return line.length; },
    writerows: function (a) { var self = this; toList(a[0]).forEach(function (r) { self.writerow([r]); }); return null; }
  };
  function DictWriter(r, a, kw) { this._f = pmArg(a, kw, 0, "f", null); needFile(this._f); this.fieldnames = toList(pmArg(a, kw, 1, "fieldnames", [])); this._o = opts(kw); this._extra = kw && kw.extrasaction !== undefined ? kw.extrasaction : "raise"; this._rest = kw && kw.restval !== undefined ? kw.restval : ""; }
  DictWriter.prototype = {
    $tn: "DictWriter",
    writeheader: function () { var line = fmtRow(this._o, this.fieldnames); this._f.$write(line); return line.length; },
    writerow: function (a) {
      var dct = a[0], self = this;
      if (!(dct instanceof PyDict)) throw rt.exc("TypeError", "DictWriter.writerow() needs a dict, not " + typeName(dct));
      if (this._extra === "raise") { var bad = []; dct.m.forEach(function (kv) { if (!self.fieldnames.some(function (f) { return eq(f, kv[0]); })) bad.push(repr(kv[0])); }); if (bad.length) throw rt.exc("ValueError", "dict contains fields not in fieldnames: " + bad.join(", ")); }
      var line = fmtRow(this._o, this.fieldnames.map(function (f) { return dictGet(dct, f, self._rest); })); this._f.$write(line); return line.length;
    },
    writerows: function (a) { var self = this; toList(a[0]).forEach(function (r) { self.writerow([r]); }); return null; }
  };
  function parseLine(o, line) {
    line = line.replace(/\r?\n$/, ""); var out = [], cur = "", inq = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (inq) { if (c === o.q && line[i + 1] === o.q) { cur += c; i++; } else if (c === o.q) inq = false; else cur += c; }
      else if (c === o.q) inq = true; else if (c === o.delim) { out.push(cur); cur = ""; } else cur += c;
    }
    out.push(cur); return out;
  }
  d.writer = pyClass(rt, "writer", Writer);
  d.DictWriter = pyClass(rt, "DictWriter", DictWriter);
  d.reader = function (a, kw) { var o = opts(kw), it = pyIter(a[0]); return new PyIter(function () { var r; do { r = it.next(); } while (!r.done && str(r.value).replace(/\r?\n$/, "") === ""); if (r.done) return r; return { done: false, value: parseLine(o, str(r.value)) }; }, "_csv.reader"); };
  d.DictReader = function (a, kw) {
    var o = opts(kw), it = pyIter(a[0]), fields = kw && kw.fieldnames !== undefined ? toList(kw.fieldnames) : null;
    var obj = new PyIter(function () {
      if (!fields) { var h = it.next(); if (h.done) return h; fields = parseLine(o, str(h.value)); obj.fieldnames = fields; }
      var r; do { r = it.next(); } while (!r.done && str(r.value).replace(/\r?\n$/, "") === "");
      if (r.done) return r;
      var vals = parseLine(o, str(r.value)); return { done: false, value: mkDict(fields.map(function (f, i) { return [f, vals[i] !== undefined ? vals[i] : null]; })) };
    }, "DictReader");
    if (fields) obj.fieldnames = fields;
    return obj;
  };
  return d;
};
PY_MODULES.json = function (rt) {
  function dump(v, ind, lvl) {
    var nl = ind === null ? "" : "\n" + " ".repeat(ind * (lvl + 1)), end = ind === null ? "" : "\n" + " ".repeat(ind * lvl), sep = ind === null ? ", " : ",";
    if (v === null) return "null"; if (v === true) return "true"; if (v === false) return "false";
    if (typeof v === "number") return String(v); if (v instanceof PyFloat) return isFinite(v.v) ? floatRepr(v.v) : (v.v !== v.v ? "NaN" : v.v > 0 ? "Infinity" : "-Infinity");
    if (typeof v === "string") return JSON.stringify(v);
    if (Array.isArray(v)) return v.length ? "[" + nl + v.map(function (x) { return dump(x, ind, lvl + 1); }).join(sep + nl) + end + "]" : "[]";
    if (v instanceof PyDict) { var parts = []; v.m.forEach(function (kv) { parts.push(JSON.stringify(str(kv[0])) + ": " + dump(kv[1], ind, lvl + 1)); }); return parts.length ? "{" + nl + parts.join(sep + nl) + end + "}" : "{}"; }
    throw rt.exc("TypeError", "Object of type " + typeName(v) + " is not JSON serializable");
  }
  function load(x) { if (x === null) return null; if (typeof x === "number") return Number.isInteger(x) ? x : F(x); if (Array.isArray(x)) return x.map(load); if (typeof x === "object") return mkDict(Object.keys(x).map(function (k) { return [k, load(x[k])]; })); return x; }
  return {
    dumps: function (a, kw) { return dump(a[0], kw && kw.indent !== undefined && kw.indent !== null ? num(kw.indent) : null, 0); },
    loads: function (a) { var s = a[0] instanceof PyBytes ? a[0].s : str(a[0]); try { return load(JSON.parse(s)); } catch (e) { throw rt.exc("ValueError", "Expecting value: line 1 column 1 (char 0)"); } },
    dump: function (a, kw) { a[1].$write(dump(a[0], kw && kw.indent !== undefined && kw.indent !== null ? num(kw.indent) : null, 0)); return null; },
    load: function (a) { return load(JSON.parse(a[0].read([]))); },
    JSONDecodeError: EXC.ValueError
  };
};
PY_MODULES.signal = function (rt) {
  var sim = rt.sim;
  return {
    SIGINT: 2, SIGTERM: 15, SIG_DFL: 0, SIG_IGN: 1,
    pause: function* () { for (;;) { sim.cur.wake = Infinity; yield 1; } },
    signal: function () { return 0; }
  };
};
PY_MODULES.threading = function (rt) {
  var sim = rt.sim, d = {};
  function plainKw(x) { if (!x) return null; var o = {}; x.m.forEach(function (kv) { o[str(kv[0])] = kv[1]; }); return o; }
  function Thread(r, a, kw) {
    this._target = kw && kw.target !== undefined ? kw.target : null; this._args = kw && kw.args !== undefined ? toList(kw.args) : [];
    this._kw = kw && kw.kwargs ? plainKw(kw.kwargs) : null; this.daemon = kw && kw.daemon !== undefined ? truth(kw.daemon) : false;
    this.name = kw && kw.name !== undefined ? kw.name : "Thread-" + (rt.threads.length + 2); this._task = null;
  }
  Thread.prototype = {
    $tn: "Thread", $open: true,
    start: function () {
      if (this._task) throw rt.exc("RuntimeError", "threads can only be started once");
      var self = this; this._task = rt.spawnThread(function* () { if (self._target !== null) yield* rt.call(self._target, self._args, self._kw); }, this.name);
      rt.threads.push({ task: this._task, daemon: this.daemon }); return null;
    },
    join: function* (a, kw) { var to = pmArg(a, kw, 0, "timeout", null), self = this; if (!this._task) throw rt.exc("RuntimeError", "cannot join thread before it is started"); yield* rt.waitUntil(function () { return sim.tasks.indexOf(self._task) < 0; }, to === null ? Infinity : sim.t + num(to) * 1e6, 2000); return null; },
    is_alive: function () { return !!this._task && sim.tasks.indexOf(this._task) >= 0; }
  };
  function Lock() { this._held = false; }
  Lock.prototype = {
    $tn: "lock",
    acquire: function* () { var self = this; yield* rt.waitUntil(function () { return !self._held; }, Infinity, 1000); this._held = true; return true; },
    release: function () { if (!this._held) throw rt.exc("RuntimeError", "release unlocked lock"); this._held = false; return null; },
    locked: function () { return this._held; },
    $enter: function* () { yield* this.acquire([], null); return true; }, $exit: function () { this._held = false; }
  };
  function Event() { this._f = false; }
  Event.prototype = {
    $tn: "Event",
    set: function () { this._f = true; return null; }, clear: function () { this._f = false; return null; }, is_set: function () { return this._f; },
    wait: function* (a, kw) { var to = pmArg(a, kw, 0, "timeout", null), self = this; return yield* rt.waitUntil(function () { return self._f; }, to === null ? Infinity : sim.t + num(to) * 1e6, 1000); }
  };
  d.Thread = pyClass(rt, "Thread", Thread); d.Lock = pyClass(rt, "Lock", Lock); d.RLock = d.Lock; d.Event = pyClass(rt, "Event", Event);
  d.current_thread = function () { return { $tn: "Thread", name: sim.cur && !sim.cur.main ? sim.cur.name : "MainThread" }; };
  d.active_count = function () { return 1 + rt.threads.filter(function (t) { return sim.tasks.indexOf(t.task) >= 0; }).length; };
  return d;
};

/* ---------------------------------------------------------------- board, DHT11, LCD */
function BoardPin(n) { this.id = n; }
BoardPin.prototype = { $tn: "Pin", $repr: function () { return "board.D" + this.id; }, $str: function () { return "D" + this.id; }, $eq: function (o) { return o instanceof BoardPin && o.id === this.id; }, $hash: function () { return "pin" + this.id; } };
PY_MODULES.board = function () {
  var d = {};
  for (var i = 0; i <= 27; i++) d["D" + i] = new BoardPin(i);
  d.SDA = d.D2; d.SCL = d.D3; d.SCK = d.D11; d.MOSI = d.D10; d.MISO = d.D9; d.CE0 = d.D8; d.CE1 = d.D7; d.TXD = d.D14; d.RXD = d.D15;
  d.board_id = "RASPBERRY_PI_4B";
  return d;
};
function dhtFind(sim, pin) { return sim.devices.filter(function (d) { return d.kind === "dht" && d.pins.data === pin; })[0] || null; }
function dhtRead(rt, dev, kind) {
  var sim = rt.sim;
  sim.t += 5000;
  if (!dev || dev.st.fail) { if (dev) sim.pinFlow(dev.pins.data, "in", "no reply"); return { err: "DHT sensor not found, check wiring" }; }
  var r = sim.rng.next();
  if (r < 0.1) { sim.pinFlow(dev.pins.data, "in", "bad read"); return { err: r < 0.05 ? "Checksum did not validate. Try again." : "A full buffer was not returned. Try again." }; }
  var t = dev.st.temp, h = dev.st.hum;
  var tv = kind === 11 ? Math.round(t) : F(Math.round(t * 10) / 10), hv = kind === 11 ? Math.round(h) : F(Math.round(h * 10) / 10);
  sim.flow("dht-" + dev.id, "in", dev.pins.data, "40 bits: " + str(hv) + "% " + str(tv) + "°C", dev.id);
  return { t: tv, h: hv };
}
PY_MODULES.adafruit_dht = function (rt) {
  var sim = rt.sim;
  function make(kind) {
    function DHT(r, a, kw) {
      var pin = pmArg(a, kw, 0, "pin", null);
      if (!(pin instanceof BoardPin)) throw rt.exc("TypeError", "DHT" + kind + "() needs a board pin, like adafruit_dht.DHT" + kind + "(board.D17)");
      this._pin = pin.id; this._dev = dhtFind(sim, pin.id); this._last = -1e15; this._t = null; this._h = null; this._closed = false;
      sim.pin(pin.id).used = true;
      if (!this._dev) sim.warnOnce("dhtpin", "there is no DHT sensor on GPIO" + pin.id + " in this circuit");
    }
    DHT.prototype = {
      $tn: "DHT" + kind,
      measure: function () {
        if (this._closed) throw rt.exc("RuntimeError", "the sensor was closed with exit()");
        if (sim.t - this._last < 2e6) return null;  /* the sensor gives a new reading at most every 2 seconds */
        this._last = sim.t;
        var res = dhtRead(rt, this._dev, kind);
        if (res.err) throw rt.exc("RuntimeError", res.err);
        this._t = res.t; this._h = res.h; return null;
      },
      exit: function () { this._closed = true; return null; }
    };
    pmProp(DHT.prototype, "temperature", function () { this.measure(); return this._t; });
    pmProp(DHT.prototype, "humidity", function () { this.measure(); return this._h; });
    return pyClass(rt, "DHT" + kind, DHT);
  }
  return { DHT11: make(11), DHT22: make(22), DHT21: make(22) };
};
PY_MODULES.Adafruit_DHT = function (rt) {
  var sim = rt.sim;
  function fl(x) { return x instanceof PyFloat ? x : F(x); }
  function read(a) { var res = dhtRead(rt, dhtFind(sim, num(a[1])), num(a[0])); return res.err ? tup([null, null]) : tup([fl(res.h), fl(res.t)]); }
  return {
    DHT11: 11, DHT22: 22, AM2302: 22, read: read,
    read_retry: function* (a, kw) {
      var tries = num(pmArg(a, kw, 2, "retries", 15)), delay = num(pmArg(a, kw, 3, "delay_seconds", 2));
      for (var i = 0; i < tries; i++) { var r = read(a); if (r[0] !== null) return r; yield* sim.sleepUs(delay * 1e6); }
      return tup([null, null]);
    }
  };
};
function lcdCharCode(ch) { var c = ch.charCodeAt(0); if (ch === "°") return 223; if (c >= 32 && c <= 126) return c; if (c < 8) return c; return 255; }
function CharLCDObj() {}
CharLCDObj.prototype = {
  $tn: "CharLCD",
  _put: function (s) {
    var dv = this._dev;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === "\n") { this._r = (this._r + 1) % this._rows; if (this._auto) this._c = 0; continue; }
      if (ch === "\r") { this._c = 0; continue; }
      if (this._c >= this._cols && this._auto) { this._c = 0; this._r = (this._r + 1) % this._rows; }
      if (dv && this._c < 40 && this._r < 2) { DEVICES.lcd.goto(dv, this._c, this._r); DEVICES.lcd.put(dv, lcdCharCode(ch)); }
      this._c++;
    }
  },
  write_string: function (a) {
    var s = a[0], rt = this._rt;
    if (typeof s !== "string") throw rt.exc("TypeError", "write_string() needs text (str), not " + typeName(s) + ": use str() or an f-string");
    this._put(s); rt.sim.t += 50 * s.length;
    if (this._dev) rt.sim.flow("lcd-" + this._dev.id, "out", this._dev.pins.rs, JSON.stringify(s).slice(1, -1), this._dev.id);
    return null;
  },
  clear: function () { var sim = this._rt.sim; if (this._dev) { DEVICES.lcd.clear(this._dev); sim.flow("lcd-" + this._dev.id, "out", this._dev.pins.rs, "clear", this._dev.id); } this._r = 0; this._c = 0; sim.t += 2000; return null; },
  home: function () { this._r = 0; this._c = 0; this._rt.sim.t += 2000; return null; },
  crlf: function () { this._r = (this._r + 1) % this._rows; this._c = 0; return null; },
  cr: function () { this._c = 0; return null; }, lf: function () { this._r = (this._r + 1) % this._rows; return null; },
  close: function (a, kw) { if (truth(pmArg(a, kw, 0, "clear", false))) this.clear(); return null; },
  create_char: function () { return null; },
  $repr: function () { return "<RPLCD.CharLCD " + this._rows + "x" + this._cols + ">"; }
};
pmProp(CharLCDObj.prototype, "cursor_pos", function () { return tup([this._r, this._c]); }, function (v) {
  var p = toList(v), r = num(p[0]), c = num(p[1]);
  if (r < 0 || r >= this._rows || c < 0 || c >= this._cols) throw this._rt.exc("ValueError", "Cursor position " + repr(tup([r, c])) + " invalid on a " + this._rows + "x" + this._cols + " LCD.");
  this._r = r; this._c = c;
});
pmProp(CharLCDObj.prototype, "display_enabled", function () { return this._dev ? this._dev.st.on : true; }, function (v) { if (this._dev) this._dev.st.on = truth(v); });
pmProp(CharLCDObj.prototype, "cursor_mode", function () { return "hide"; }, function () {});
pmProp(CharLCDObj.prototype, "backlight_enabled", function () { return true; }, function () {});
function makeCharLCD(rt, dev, kw) {
  var o = new CharLCDObj(), sim = rt.sim;
  o._rt = rt; o._cols = num(kw && kw.cols !== undefined ? kw.cols : 20); o._rows = num(kw && kw.rows !== undefined ? kw.rows : 4); o._r = 0; o._c = 0;
  o._auto = kw && kw.auto_linebreaks !== undefined ? truth(kw.auto_linebreaks) : true;
  o._dev = dev;
  if (dev) { DEVICES.lcd.reset(dev); if (dev.cols !== o._cols || dev.rows !== o._rows) sim.warnOnce("lcdsize", "the LCD in this circuit is " + dev.cols + "x" + dev.rows + " but the code says cols=" + o._cols + ", rows=" + o._rows); }
  sim.t += 20000;
  return o;
}
PY_MODULES.RPLCD = function (rt) { return { CharLCD: function (a, kw) { return rt.imp("RPLCD.gpio", true).d.CharLCD(a, kw); } }; };
PY_MODULES["RPLCD.gpio"] = function (rt) {
  var sim = rt.sim;
  return {
    CharLCD: function (a, kw) {
      pmNoKw(rt, kw, ["numbering_mode", "pin_rs", "pin_rw", "pin_e", "pins_data", "pin_backlight", "backlight_mode", "backlight_enabled", "pin_e2", "cols", "rows", "dotsize", "charmap", "auto_linebreaks", "compat_mode"], "CharLCD");
      var G = gpioState(rt), nm = kw && kw.numbering_mode !== undefined ? kw.numbering_mode : null;
      if (nm === null) nm = G.mode;
      if (nm === null) throw rt.exc("ValueError", "Please set the numbering_mode parameter, like CharLCD(numbering_mode=GPIO.BCM, ...)");
      nm = num(nm);
      if (G.mode !== null && G.mode !== nm) throw rt.exc("ValueError", "A different mode has already been set!");
      G.mode = nm;
      var toBcm = function (p) { if (p === null || p === undefined) return null; p = num(p); if (nm === 10) { var b = BOARD_TO_BCM[p]; if (b === undefined) throw rt.exc("ValueError", "The channel sent is invalid on a Raspberry Pi"); return b; } return p; };
      var rs = toBcm(kw && kw.pin_rs), e = toBcm(kw && kw.pin_e), data = kw && kw.pins_data ? toList(kw.pins_data).map(toBcm) : null;
      if (rs === null || e === null || !data) throw rt.exc("TypeError", "CharLCD needs pin_rs, pin_e and pins_data");
      if (data.length !== 4 && data.length !== 8) throw rt.exc("ValueError", "pins_data must contain 4 or 8 pins");
      [rs, e].concat(data).forEach(function (p) { piWrite(rt, p, 0); G.chans[p] = 0; });
      var dv = sim.devices.filter(function (x) { return x.kind === "lcd" && x.pins.rs === rs && x.pins.e === e; })[0] || null;
      if (!dv) { var any = sim.devOf("lcd"); sim.warnOnce("lcdpins", any ? "the LCD in this circuit has RS on GPIO" + any.pins.rs + " and E on GPIO" + any.pins.e + ", but the code says RS " + rs + ", E " + e + ", so the display stays blank" : "there is no LCD in this circuit"); }
      else if (dv.pins.d4 !== undefined && data.length === 4 && [dv.pins.d4, dv.pins.d5, dv.pins.d6, dv.pins.d7].join() !== data.join()) {
        sim.warnOnce("lcddata", "the LCD data pins in the circuit are GPIO " + [dv.pins.d4, dv.pins.d5, dv.pins.d6, dv.pins.d7].join(", ") + " but the code says " + data.join(", ") + ", so the display would show garbage");
        dv = null;
      }
      return makeCharLCD(rt, dv, kw);
    }
  };
};
PY_MODULES["RPLCD.i2c"] = function (rt) {
  var sim = rt.sim;
  return {
    CharLCD: function (a, kw) {
      var addr = num(pmArg(a, kw, 1, "address", 0x27));
      var dv = sim.devices.filter(function (x) { return x.kind === "lcd" && x.cfg.i2c === addr; })[0];
      if (!dv) throw pmErrno(rt, "OSError", 121, "Remote I/O error (no I2C LCD at that address in this circuit)");
      return makeCharLCD(rt, dv, kw);
    }
  };
};

/* ---------------------------------------------------------------- Bluetooth RFCOMM sockets (the phone panel) */
var PHONE_ADDR = "4C:1D:96:7A:0B:21";
/* the phone panel in the page calls these */
DEVICES.phone.connect = function (d) {
  if (d.st.connected) return "already connected";
  if (!d.st.listening) { d.st.log.push({ dir: "sys", text: "No answer: the Pi is not listening yet" }); return "not listening"; }
  d.st.pending = true; d.st.log.push({ dir: "sys", text: "Connecting to raspberrypi..." }); return "connecting";
};
DEVICES.phone.send = function (d, text) {
  if (!d.st.connected) { d.st.log.push({ dir: "sys", text: "Not connected" }); return false; }
  d.st.toPi = d.st.toPi || []; d.st.toPi.push(text); d.st.log.push({ dir: "tx", text: text.replace(/\r?\n$/, "") }); return true;
};
DEVICES.phone.disconnect = function (d) {
  if (!d.st.connected && !d.st.pending) return;
  d.st.connected = false; d.st.pending = false; d.st.log.push({ dir: "sys", text: "Disconnected" });
};
function PySocket(rt, family, type) { this._rt = rt; this._fam = family; this._type = type; this._ch = null; this._listen = false; this._closed = false; this._peer = null; this._timeout = null; this._buf = ""; }
PySocket.prototype = {
  $tn: "socket",
  _err: function (no, msg, name) { return pmErrno(this._rt, name || "OSError", no, msg); },
  _chk: function () { if (this._closed) throw this._err(9, "Bad file descriptor"); },
  bind: function (a) {
    this._chk();
    var addr = toList(a[0]);
    if (this._fam !== 31) throw this._err(101, "Network is unreachable (the simulated Pi has no network: use Bluetooth)");
    var ch = num(addr[1]); if (ch === 0) ch = 1;
    if (ch < 1 || ch > 30) throw this._err(22, "Invalid argument");
    this._ch = ch; return null;
  },
  listen: function () {
    this._chk(); if (this._ch === null) throw this._err(22, "Invalid argument (call bind() before listen())");
    this._listen = true; var ph = this._rt.sim.devOf("phone");
    if (ph) { ph.st.listening = this._ch; ph.st.server = this; ph.st.log.push({ dir: "sys", text: "raspberrypi is waiting for a connection" }); }
    return null;
  },
  accept: function* () {
    this._chk(); var sim = this._rt.sim, self = this;
    if (!this._listen) throw this._err(22, "Invalid argument (call listen() before accept())");
    var ph = sim.devOf("phone"), deadline = this._timeout === null ? Infinity : sim.t + this._timeout * 1e6;
    sim.flow("bt-wait", "in", "bt", "waiting for a phone", "phone");
    var ok = yield* this._rt.waitUntil(function () { return self._closed || (ph && ph.st.pending); }, deadline, 20000);
    if (!ok) throw this._rt.exc("TimeoutError", "timed out");
    this._chk();
    ph.st.pending = false; ph.st.connected = true; ph.st.toPi = [];
    var c = new PySocket(this._rt, 31, 1); c._peer = ph; c._ch = this._ch; ph.st.client = c;
    ph.st.log.push({ dir: "sys", text: "Connected to raspberrypi" });
    sim.flow("bt-conn", "in", "bt", "connected", "phone");
    return tup([c, tup([ph.cfg.addr || PHONE_ADDR, this._ch])]);
  },
  connect: function () { throw this._err(111, "Connection refused (in this lab the Pi is the server: use bind, listen and accept)", "ConnectionRefusedError"); },
  recv: function* (a) {
    this._chk(); var sim = this._rt.sim, self = this, ph = this._peer;
    if (!ph) throw this._err(107, "Transport endpoint is not connected");
    var n = a.length ? num(a[0]) : 1024;
    var deadline = this._timeout === null ? Infinity : sim.t + this._timeout * 1e6;
    var ok = yield* this._rt.waitUntil(function () { return self._closed || self._buf.length || ph.st.toPi.length || ph.st.client !== self || !ph.st.connected; }, deadline, 10000);
    if (!ok) throw this._rt.exc("TimeoutError", "timed out");
    this._chk();
    if (!this._buf.length && ph.st.toPi.length) this._buf = utf8Encode(ph.st.toPi.shift());
    if (!this._buf.length) throw this._err(104, "Connection reset by peer", "ConnectionResetError");
    var out = this._buf.slice(0, n); this._buf = this._buf.slice(n);
    sim.flow("bt-in", "in", "bt", JSON.stringify(utf8Decode(out, true)).slice(1, -1), "phone");
    return new PyBytes(out);
  },
  send: function (a) {
    this._chk(); var ph = this._peer, sim = this._rt.sim, b = a[0];
    if (typeof b === "string") throw this._rt.exc("TypeError", "a bytes-like object is required, not 'str' (send bytes: b\"text\" or \"text\".encode())");
    if (!(b instanceof PyBytes)) throw this._rt.exc("TypeError", "a bytes-like object is required, not '" + typeName(b) + "'");
    if (!ph || ph.st.client !== this || !ph.st.connected) throw this._err(107, "Transport endpoint is not connected");
    var text = utf8Decode(b.s, true); ph.st.log.push({ dir: "rx", text: text.replace(/\r?\n$/, "") });
    sim.flow("bt-out", "out", "bt", JSON.stringify(text).slice(1, -1), "phone");
    sim.t += 200 + 80 * b.s.length;
    return b.s.length;
  },
  sendall: function (a) { this.send(a); return null; },
  close: function () {
    if (this._closed) return null;
    this._closed = true; var ph = this._rt.sim.devOf("phone");
    if (ph && this._peer && ph.st.client === this) { if (ph.st.connected) ph.st.log.push({ dir: "sys", text: "The Pi closed the connection" }); ph.st.connected = false; ph.st.client = null; }
    if (ph && this._listen && ph.st.server === this) { ph.st.listening = null; ph.st.server = null; ph.st.pending = false; }
    return null;
  },
  settimeout: function (a) { this._timeout = a[0] === null ? null : num(a[0]); return null; },
  setblocking: function (a) { this._timeout = truth(a[0]) ? null : 0; return null; },
  setsockopt: function () { return null; }, fileno: function () { return 3; },
  getsockname: function () { return tup(["B8:27:EB:12:34:56", this._ch || 0]); },
  getpeername: function () { if (!this._peer) throw this._err(107, "Transport endpoint is not connected"); return tup([this._peer.cfg.addr || PHONE_ADDR, this._ch]); },
  $enter: function () { return this; }, $exit: function () { this.close(); },
  $repr: function () { return "<socket.socket fd=3, family=" + this._fam + ", type=" + this._type + ">"; }
};
PY_MODULES.socket = function (rt) {
  var d = { AF_BLUETOOTH: 31, AF_INET: 2, AF_INET6: 10, SOCK_STREAM: 1, SOCK_DGRAM: 2, BTPROTO_RFCOMM: 3, BDADDR_ANY: "00:00:00:00:00:00", SOL_SOCKET: 1, SO_REUSEADDR: 2, SHUT_RDWR: 2 };
  d.socket = pyClass(rt, "socket", function (r, a, kw) { return new PySocket(rt, num(pmArg(a, kw, 0, "family", 2)), num(pmArg(a, kw, 1, "type", 1))); });
  d.socket.$is = function (x) { return x instanceof PySocket; };
  d.timeout = EXC.TimeoutError; d.error = EXC.OSError;
  d.gethostname = function () { return "raspberrypi"; };
  return d;
};
PY_MODULES.bluetooth = function (rt) {
  var d = { RFCOMM: 3, L2CAP: 0, PORT_ANY: 0, SERIAL_PORT_CLASS: "1101", SERIAL_PORT_PROFILE: "1101", BluetoothError: EXC.OSError };
  d.BluetoothSocket = pyClass(rt, "BluetoothSocket", function () { return new PySocket(rt, 31, 1); });
  d.advertise_service = function () { return null; };
  d.discover_devices = function () { var ph = rt.sim.devOf("phone"); return ph ? [ph.cfg.addr || PHONE_ADDR] : []; };
  d.lookup_name = function () { return "Phone"; };
  return d;
};

/* IoT simulator: the page widget (editor, circuit, wires with moving data, serial monitor). */

var PI_PHYS = {}; (function () { for (var k in BOARD_TO_BCM) PI_PHYS[BOARD_TO_BCM[k]] = +k; })();
function isimEl(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
function isimSvg(tag, attrs) { var e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); return e; }
function isimPinLabel(board, p) { return board === "pi" ? "GPIO" + p + (PI_PHYS[p] ? " · pin " + PI_PHYS[p] : "") : pinName(board, p); }
function isimClone(x) { return JSON.parse(JSON.stringify(x)); }
function isimNow() { return typeof performance !== "undefined" ? performance.now() : Date.now(); }

/* ---------------------------------------------------------------- a small syntax highlighter */
var ISIM_KW = {
  c: "void int long float double char bool byte unsigned signed short const static volatile if else for while do switch case default break continue return true false HIGH LOW INPUT OUTPUT INPUT_PULLUP String struct sizeof boolean word uint8_t uint16_t uint32_t int8_t int16_t int32_t LED_BUILTIN RISING FALLING CHANGE DEC HEX BIN".split(" "),
  py: "False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" ")
};
var ISIM_BI = {
  c: "pinMode digitalWrite digitalRead analogRead analogWrite delay delayMicroseconds millis micros map constrain tone noTone pulseIn attachInterrupt detachInterrupt digitalPinToInterrupt random randomSeed abs min max Serial Servo LiquidCrystal DHT setup loop".split(" "),
  py: "print range len int float str bool list dict tuple set open input round abs min max sum sorted enumerate zip isinstance super self GPIO time sleep".split(" ")
};
function isimHighlight(src, lang) {
  var kw = ISIM_KW[lang], bi = ISIM_BI[lang], out = "", i = 0, n = src.length;
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function span(c, s) { out += '<span class="tk-' + c + '">' + esc(s) + "</span>"; }
  while (i < n) {
    var ch = src[i], rest = src.slice(i), m;
    if (lang === "py" && ch === "#") { m = /^#[^\n]*/.exec(rest); span("com", m[0]); i += m[0].length; continue; }
    if (lang === "c" && rest.indexOf("//") === 0) { m = /^\/\/[^\n]*/.exec(rest); span("com", m[0]); i += m[0].length; continue; }
    if (lang === "c" && rest.indexOf("/*") === 0) { var e = src.indexOf("*/", i + 2); e = e < 0 ? n : e + 2; span("com", src.slice(i, e)); i = e; continue; }
    if (lang === "c" && ch === "#" && (i === 0 || src[i - 1] === "\n")) { m = /^#[^\n]*/.exec(rest); span("pre", m[0]); i += m[0].length; continue; }
    if (lang === "py" && (m = /^([rRbBfF]{0,2})("""|''')/.exec(rest))) { var q = m[2], e2 = src.indexOf(q, i + m[0].length); e2 = e2 < 0 ? n : e2 + 3; span("str", src.slice(i, e2)); i = e2; continue; }
    if ((m = /^([rRbBfF]{0,2})?("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)/.exec(rest)) && (m[1] || ch === '"' || ch === "'")) { span("str", m[0]); i += m[0].length; continue; }
    if ((m = /^(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+\.?\d*(?:[eE][-+]?\d+)?[uUlLfF]*)/.exec(rest)) && !/[\w$]/.test(src[i - 1] || "")) { span("num", m[0]); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_]\w*/.exec(rest))) {
      var w = m[0];
      if (kw.indexOf(w) >= 0) span("kw", w);
      else if (bi.indexOf(w) >= 0) span("bi", w);
      else if (src[i + w.length] === "(") span("fn", w);
      else out += esc(w);
      i += w.length; continue;
    }
    out += esc(ch); i++;
  }
  return out + "\n";
}

/* ---------------------------------------------------------------- device cards */
var ISIM_LED_COL = { red: "#ff4b3e", green: "#3ee37a", yellow: "#ffd43b", blue: "#4aa3ff", white: "#f4f4f4", orange: "#ff9a3c" };
function isimSlider(ui, dev, key, o) {
  var wrap = isimEl("label", "isim-sl"), top = isimEl("span", "isim-sl-top"), name = isimEl("span", "isim-sl-name", o.label), val = isimEl("b", "isim-sl-val");
  var inp = isimEl("input"); inp.type = "range"; inp.min = o.min; inp.max = o.max; inp.step = o.step || 1;
  var toPos = o.log ? function (v) { return Math.log(v) / Math.log(o.max) * 1000; } : function (v) { return v; };
  var fromPos = o.log ? function (p) { return Math.round(Math.pow(o.max, p / 1000)); } : function (p) { return +p; };
  if (o.log) { inp.min = 0; inp.max = 1000; inp.step = 1; }
  var cur = ui.ctrl(dev.id, key, o.value);
  inp.value = toPos(cur);
  inp.setAttribute("aria-label", dev.label + ": " + o.label);
  function show(v) { val.textContent = o.fmt ? o.fmt(v) : v + (o.unit || ""); }
  show(cur);
  inp.addEventListener("input", function () { var v = fromPos(inp.value); ui.setCtrl(dev.id, key, v); show(v); });
  top.appendChild(name); top.appendChild(val); wrap.appendChild(top); wrap.appendChild(inp);
  return wrap;
}
function isimCheck(ui, dev, key, label, dflt) {
  var l = isimEl("label", "isim-ck"), c = isimEl("input"); c.type = "checkbox"; c.checked = !!ui.ctrl(dev.id, key, dflt);
  c.addEventListener("change", function () { ui.setCtrl(dev.id, key, c.checked); });
  l.appendChild(c); l.appendChild(document.createTextNode(" " + label)); return l;
}
function isimMotor(el) {
  var s = isimSvg("svg", { viewBox: "0 0 60 60", class: "isim-motor" });
  s.appendChild(isimSvg("circle", { cx: 30, cy: 30, r: 27, class: "isim-motor-body" }));
  var g = isimSvg("g", { class: "isim-rot" });
  for (var k = 0; k < 3; k++) g.appendChild(isimSvg("path", { d: "M30 30 L30 6 A10 10 0 0 1 40 14 Z", transform: "rotate(" + k * 120 + " 30 30)", class: "isim-blade" }));
  s.appendChild(g); s.appendChild(isimSvg("circle", { cx: 30, cy: 30, r: 4, class: "isim-hub" }));
  el.appendChild(s); return g;
}
var DEV_UI = {
  led: { side: "out", build: function (ui, dev, body) { var c = isimEl("span", "isim-led"); c.style.setProperty("--c", ISIM_LED_COL[dev.cfg.color || "red"] || dev.cfg.color); body.appendChild(c); dev.ui = { c: c }; },
    update: function (ui, dev, sim) { var b = sim.drive(dev.pins.a); dev.ui.c.style.setProperty("--b", b.toFixed(3)); dev.ui.c.classList.toggle("on", b > 0.02); } },
  rgb: { side: "out", build: function (ui, dev, body) { var c = isimEl("span", "isim-led isim-rgb"); body.appendChild(c); var t = isimEl("span", "isim-note"); body.appendChild(t); dev.ui = { c: c, t: t }; },
    update: function (ui, dev, sim) {
      var v = ["r", "g", "b"].map(function (k) { var x = sim.drive(dev.pins[k]); return dev.cfg.anode ? 1 - x : x; });
      var on = v.some(function (x) { return x > 0.02; });
      dev.ui.c.style.setProperty("--c", "rgb(" + v.map(function (x) { return Math.round(40 + 215 * x); }).join(",") + ")");
      dev.ui.c.style.setProperty("--b", Math.max(v[0], v[1], v[2]).toFixed(3)); dev.ui.c.classList.toggle("on", on);
      dev.ui.t.textContent = "R " + Math.round(v[0] * 255) + " G " + Math.round(v[1] * 255) + " B " + Math.round(v[2] * 255);
    } },
  leds: { side: "out", build: function (ui, dev, body) {
      var row = isimEl("span", "isim-ledrow"), cs = [];
      dev.pins.list.forEach(function (p, i) { var c = isimEl("span", "isim-led sm"); c.style.setProperty("--c", ISIM_LED_COL[(dev.cfg.colors || [])[i] || dev.cfg.color || "red"]); row.appendChild(c); cs.push(c); });
      body.appendChild(row); dev.ui = { cs: cs };
    },
    update: function (ui, dev, sim) { dev.pins.list.forEach(function (p, i) { var b = sim.drive(p); dev.ui.cs[i].style.setProperty("--b", b.toFixed(3)); dev.ui.cs[i].classList.toggle("on", b > 0.02); }); } },
  traffic: { side: "out", build: function (ui, dev, body) {
      var box = isimEl("span", "isim-traffic"), cs = {};
      [["r", "red"], ["y", "yellow"], ["g", "green"]].forEach(function (x) { var c = isimEl("span", "isim-led"); c.style.setProperty("--c", ISIM_LED_COL[x[1]]); box.appendChild(c); cs[x[0]] = c; });
      body.appendChild(box); dev.ui = { cs: cs };
    },
    update: function (ui, dev, sim) { ["r", "y", "g"].forEach(function (k) { var b = sim.drive(dev.pins[k]); dev.ui.cs[k].style.setProperty("--b", b.toFixed(3)); dev.ui.cs[k].classList.toggle("on", b > 0.02); }); } },
  button: { side: "in", build: function (ui, dev, body) {
      var b = isimEl("button", "isim-push", "Press"); b.type = "button"; b.setAttribute("aria-label", "Press " + dev.label);
      var down = function (e) { e.preventDefault(); ui.setCtrl(dev.id, "pressed", true); b.classList.add("down"); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
      var up = function () { if (hold.querySelector("input").checked) return; ui.setCtrl(dev.id, "pressed", false); b.classList.remove("down"); };
      b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
      b.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); ui.setCtrl(dev.id, "pressed", true); b.classList.add("down"); } });
      b.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
      var hold = isimEl("label", "isim-ck"), c = isimEl("input"); c.type = "checkbox"; hold.appendChild(c); hold.appendChild(document.createTextNode(" keep pressed"));
      c.addEventListener("change", function () { ui.setCtrl(dev.id, "pressed", c.checked); b.classList.toggle("down", c.checked); });
      body.appendChild(b); body.appendChild(hold); dev.ui = { b: b };
    } },
  switch: { side: "in", build: function (ui, dev, body) { body.appendChild(isimCheck(ui, dev, "on", "switch on", dev.cfg.on)); } },
  pot: { side: "in", build: function (ui, dev, body) { body.appendChild(isimSlider(ui, dev, "v", { label: "knob", min: 0, max: 1023, value: dev.cfg.value !== undefined ? dev.cfg.value : 512, fmt: function (v) { return v + " (" + (v * 5 / 1023).toFixed(2) + " V)"; } })); } },
  ldr: { side: "in", build: function (ui, dev, body) { body.appendChild(isimSlider(ui, dev, "lux", { label: "light", min: 1, max: 10000, log: true, value: dev.cfg.lux || 300, fmt: function (v) { return v + " lux " + (v < 20 ? "(dark)" : v < 150 ? "(dim)" : v < 1500 ? "(room)" : "(bright)"); } })); } },
  lm35: { side: "in", build: function (ui, dev, body) { body.appendChild(isimSlider(ui, dev, "temp", { label: "temperature", min: -10, max: 100, step: 0.5, value: dev.cfg.temp !== undefined ? dev.cfg.temp : 25, unit: " °C" })); } },
  dht: { side: "in", build: function (ui, dev, body) {
      body.appendChild(isimSlider(ui, dev, "temp", { label: "temperature", min: 0, max: 50, value: dev.cfg.temp !== undefined ? dev.cfg.temp : 27, unit: " °C" }));
      body.appendChild(isimSlider(ui, dev, "hum", { label: "humidity", min: 20, max: 90, value: dev.cfg.hum !== undefined ? dev.cfg.hum : 61, unit: " %" }));
      body.appendChild(isimCheck(ui, dev, "fail", "unplug the sensor", false));
    } },
  ds18b20: { side: "in", build: function (ui, dev, body) {
      body.appendChild(isimSlider(ui, dev, "temp", { label: "temperature", min: -20, max: 100, step: 0.0625, value: dev.cfg.temp !== undefined ? dev.cfg.temp : 23.125, fmt: function (v) { return (+v).toFixed(3).replace(/0+$/, "").replace(/\.$/, ".0") + " °C"; } }));
      body.appendChild(isimCheck(ui, dev, "crcFail", "bad reading (CRC fails)", false));
    } },
  pir: { side: "in", build: function (ui, dev, body) {
      var b = isimEl("button", "isim-push wide", "Walk past"); b.type = "button";
      b.addEventListener("click", function () { ui.devAction(dev.id, "trigger"); });
      var ind = isimEl("span", "isim-dot"); body.appendChild(b); body.appendChild(isimCheck(ui, dev, "hold", "keep moving", false)); body.appendChild(ind); dev.ui = { ind: ind };
    },
    update: function (ui, dev) { dev.ui.ind.classList.toggle("on", !!dev.st.high); dev.ui.ind.textContent = dev.st.high ? "output HIGH: motion" : "output LOW: no motion"; } },
  hcsr04: { side: "in", build: function (ui, dev, body) { body.appendChild(isimSlider(ui, dev, "cm", { label: "object distance", min: 2, max: 450, value: dev.cfg.cm !== undefined ? dev.cfg.cm : 50, fmt: function (v) { return v > 400 ? v + " cm (out of range)" : v + " cm"; } })); } },
  flow: { side: "in", build: function (ui, dev, body) { body.appendChild(isimSlider(ui, dev, "lpm", { label: "water flow", min: 0, max: 30, step: 0.5, value: dev.cfg.lpm || 0, unit: " L/min" })); } },
  servo: { side: "out", build: function (ui, dev, body) {
      var s = isimSvg("svg", { viewBox: "0 0 120 70", class: "isim-servo" });
      s.appendChild(isimSvg("path", { d: "M10 62 A50 50 0 0 1 110 62", class: "isim-arc" }));
      [0, 90, 180].forEach(function (a) { var r = a * Math.PI / 180; var t = isimSvg("text", { x: 60 - Math.cos(r) * 56, y: 66 - Math.sin(r) * 56 + (a === 90 ? 4 : 0), class: "isim-tick" }); t.textContent = a + "°"; s.appendChild(t); });
      var arm = isimSvg("g", { class: "isim-arm" }); arm.appendChild(isimSvg("rect", { x: 57, y: 18, width: 6, height: 46, rx: 3 })); arm.appendChild(isimSvg("circle", { cx: 60, cy: 62, r: 7 }));
      s.appendChild(arm); body.appendChild(s); var t2 = isimEl("span", "isim-note"); body.appendChild(t2); dev.ui = { arm: arm, t: t2 };
    },
    update: function (ui, dev, sim) { var a = DEVICES.servo.pos(dev, sim); dev.ui.arm.setAttribute("transform", "rotate(" + (a - 90).toFixed(1) * -1 + " 60 62)"); dev.ui.t.textContent = Math.round(a) + "°"; } },
  buzzer: { side: "out", build: function (ui, dev, body) { var b = isimEl("span", "isim-buzz"); b.innerHTML = '<span class="isim-buzz-core"></span><span class="isim-wave w1"></span><span class="isim-wave w2"></span>'; var t = isimEl("span", "isim-note", "silent"); body.appendChild(b); body.appendChild(t); dev.ui = { b: b, t: t }; },
    update: function (ui, dev, sim) { var s = DEVICES.buzzer.sound(dev, sim); dev.ui.b.classList.toggle("on", s.on); dev.ui.t.textContent = s.on ? "beeping " + s.freq + " Hz" : "silent"; ui.beep(dev, s); } },
  relay: { side: "out", build: function (ui, dev, body) { var r = isimEl("span", "isim-relay"), lamp = isimEl("span", "isim-lamp"); var t = isimEl("span", "isim-note"); body.appendChild(r); body.appendChild(lamp); body.appendChild(t); dev.ui = { r: r, lamp: lamp, t: t }; r.textContent = "relay"; },
    update: function (ui, dev) { dev.ui.r.classList.toggle("on", dev.st.on); dev.ui.lamp.classList.toggle("on", dev.st.on); dev.ui.t.textContent = (dev.st.on ? (dev.load || "load") + " ON" : (dev.load || "load") + " OFF") + " · " + dev.st.clicks + " clicks"; } },
  lcd: { side: "out", build: function (ui, dev, body) {
      var box = isimEl("span", "isim-lcd"), rows = [];
      for (var r = 0; r < dev.rows; r++) { var row = isimEl("span", "isim-lcd-row"); var cells = []; for (var i = 0; i < dev.cols; i++) { var c = isimEl("span", "isim-lcd-c", " "); row.appendChild(c); cells.push(c); } box.appendChild(row); rows.push(cells); }
      body.appendChild(box); dev.ui = { rows: rows, last: "" };
    },
    update: function (ui, dev) {
      var lines = dev.st.on === false ? ["", ""] : DEVICES.lcd.lines(dev), key = lines.join("\n");
      if (key === dev.ui.last) return; dev.ui.last = key;
      dev.ui.rows.forEach(function (cells, r) { var s = lines[r] || ""; for (var i = 0; i < cells.length; i++) cells[i].textContent = s[i] || " "; });
    } },
  l293d: { side: "out", build: function (ui, dev, body) { dev.ui = { g: isimMotor(body), t: body.appendChild(isimEl("span", "isim-note")), ang: 0 }; },
    update: function (ui, dev, sim, dt) { var s = DEVICES[dev.kind].state(dev, sim); dev.ui.ang += s.power * dt * 0.9; dev.ui.g.setAttribute("transform", "rotate(" + (dev.ui.ang % 360).toFixed(1) + " 30 30)"); dev.ui.t.textContent = s.dir === 0 ? (s.brake ? "brake" : "stopped") : (s.dir > 0 ? "forward " : "reverse ") + Math.round(Math.abs(s.power) * 100) + "%"; } },
  dcmotor: { side: "out" },
  stepper: { side: "out", build: function (ui, dev, body) {
      var s = isimSvg("svg", { viewBox: "0 0 60 60", class: "isim-motor" }); s.appendChild(isimSvg("circle", { cx: 30, cy: 30, r: 27, class: "isim-motor-body" }));
      var g = isimSvg("g", { class: "isim-rot" }); g.appendChild(isimSvg("path", { d: "M30 30 L30 5", class: "isim-needle" })); s.appendChild(g); s.appendChild(isimSvg("circle", { cx: 30, cy: 30, r: 4, class: "isim-hub" }));
      body.appendChild(s); dev.ui = { g: g, t: body.appendChild(isimEl("span", "isim-note")) };
    },
    update: function (ui, dev) { var a = dev.st.pos / dev.steps * 360; dev.ui.g.setAttribute("transform", "rotate(" + a.toFixed(1) + " 30 30)"); dev.ui.t.textContent = "step " + Math.round(dev.st.pos) + " · " + (Math.round(((a % 360) + 360) % 360 * 10) / 10) + "° · coils " + (dev.st.coils || "0000"); } },
  phone: { side: "in", build: function (ui, dev, body) {
      var scr = isimEl("div", "isim-phone"), log = isimEl("div", "isim-phone-log"), bar = isimEl("div", "isim-phone-bar");
      var conn = isimEl("button", "isim-btn sm", "Connect"); conn.type = "button";
      conn.addEventListener("click", function () { ui.devAction(dev.id, dev.st.connected || dev.st.pending ? "disconnect" : "connect"); });
      var quick = isimEl("div", "isim-phone-quick");
      (dev.cfg.quick || []).forEach(function (q) { var b = isimEl("button", "isim-btn sm", q); b.type = "button"; b.addEventListener("click", function () { ui.devAction(dev.id, "send", q + (dev.cfg.eol || "")); }); quick.appendChild(b); });
      var form = isimEl("form", "isim-phone-send"), inp = isimEl("input"); inp.placeholder = "type a command"; inp.setAttribute("aria-label", "Message to send from the phone");
      var send = isimEl("button", "isim-btn sm", "Send"); form.appendChild(inp); form.appendChild(send);
      form.addEventListener("submit", function (e) { e.preventDefault(); if (inp.value) { ui.devAction(dev.id, "send", inp.value + (dev.cfg.eol || "")); inp.value = ""; } });
      bar.appendChild(isimEl("span", "isim-phone-title", "Bluetooth terminal")); bar.appendChild(conn);
      scr.appendChild(bar); scr.appendChild(log); scr.appendChild(quick); scr.appendChild(form); body.appendChild(scr);
      dev.ui = { log: log, conn: conn, n: 0 };
    },
    update: function (ui, dev) {
      var st = dev.st, L = st.log || [];
      dev.ui.conn.textContent = st.connected ? "Disconnect" : st.pending ? "Cancel" : "Connect";
      if (L.length === dev.ui.n) return;
      for (var i = dev.ui.n; i < L.length; i++) { var m = isimEl("div", "isim-msg " + L[i].dir, L[i].text); dev.ui.log.appendChild(m); }
      dev.ui.n = L.length; dev.ui.log.scrollTop = dev.ui.log.scrollHeight;
    } }
};
DEV_UI.dcmotor.build = DEV_UI.l293d.build; DEV_UI.dcmotor.update = DEV_UI.l293d.update;

/* control values move into the running simulation through these */
var DEV_APPLY = {
  button: function (d, k, v) { DEVICES.button.set(d, !!v); },
  switch: function (d, k, v) { DEVICES.switch.set(d, !!v); },
  pot: function (d, k, v) { d.st.v = +v; },
  ldr: function (d, k, v) { d.st.lux = +v; },
  lm35: function (d, k, v) { d.st.temp = +v; },
  dht: function (d, k, v) { d.st[k] = k === "fail" ? !!v : +v; },
  ds18b20: function (d, k, v) { d.st[k] = k === "crcFail" ? !!v : +v; },
  pir: function (d, k, v) { if (k === "hold") DEVICES.pir.setHold(d, !!v); },
  hcsr04: function (d, k, v) { d.st.cm = +v; },
  flow: function (d, k, v) { DEVICES.flow.set(d, +v); }
};

/* ---------------------------------------------------------------- the widget */
function IoTSimUI(root, lab) {
  this.root = root; this.lab = lab; this.board = lab.board; this.lang = lab.board === "pi" ? "py" : "c";
  this.speed = 1; this.ctrlVals = {}; this.sim = null; this.state = "idle"; this.packets = []; this.lastN = {}; this.wireTags = {};
  this.taskIdx = 0; this.audio = null; this.sound = false; this.lastFrame = 0;
  this.build();
  this.selectTask(0, true);
  var self = this;
  this.raf = function (t) { self.frame(t); requestAnimationFrame(self.raf); };
  requestAnimationFrame(this.raf);
}
IoTSimUI.prototype = {
  task: function () { return this.lab.tasks[this.taskIdx]; },
  key: function () { return "iotsim:" + this.lab.slug + ":" + this.task().id; },
  ctrl: function (id, k, dflt) { var c = this.ctrlVals[id] || (this.ctrlVals[id] = {}); if (!(k in c)) c[k] = dflt; return c[k]; },
  setCtrl: function (id, k, v) {
    (this.ctrlVals[id] || (this.ctrlVals[id] = {}))[k] = v;
    var d = this.sim && this.sim.dev(id);
    if (d && DEV_APPLY[d.kind]) DEV_APPLY[d.kind](d, k, v);
  },
  devAction: function (id, act, arg) {
    var d = this.sim && this.sim.dev(id); if (!d) return;
    if (d.kind === "pir" && act === "trigger") { DEVICES.pir.trigger(d); if (this.state !== "run") this.hint("Press Run first, so the program can see the motion."); }
    if (d.kind === "phone") {
      if (this.state !== "run" && act !== "disconnect") { d.st.log.push({ dir: "sys", text: "The Pi is not running a program yet: press Run" }); return; }
      DEVICES.phone[act](d, arg);
    }
  },
  hint: function (s) { this.statusMsg.textContent = s; },

  /* ---- building the page parts */
  build: function () {
    var self = this, r = this.root; r.innerHTML = ""; r.classList.add("isim", "isim-" + this.board);
    var bar = isimEl("div", "isim-bar");
    this.sel = isimEl("select", "isim-sel"); this.sel.setAttribute("aria-label", "Task to simulate");
    this.lab.tasks.forEach(function (t, i) { var o = isimEl("option", null, t.title); o.value = i; self.sel.appendChild(o); });
    this.sel.addEventListener("change", function () { self.selectTask(+self.sel.value); });
    function btn(label, cls, fn, title) { var b = isimEl("button", "isim-btn " + (cls || ""), label); b.type = "button"; if (title) b.title = title; b.addEventListener("click", fn); return b; }
    this.bRun = btn("▶ Run", "run", function () { self.run(); }, "Compile and run the code (Ctrl+Enter)");
    this.bStop = btn("■ Stop", "stop", function () { self.stop(); }, this.board === "pi" ? "Stop the program, like Ctrl+C" : "Stop the board");
    this.bReset = btn("↺ Reset", "", function () { self.reset(); }, "Stop and reset the circuit");
    var spd = isimEl("select", "isim-sel sm"); spd.setAttribute("aria-label", "Simulation speed");
    [["0.1", "Slow ×0.1"], ["0.25", "Slow ×0.25"], ["1", "Real time"], ["5", "Fast ×5"], ["20", "Fast ×20"], ["60", "Fast ×60"]].forEach(function (x) { var o = isimEl("option", null, x[1]); o.value = x[0]; if (x[0] === "1") o.selected = true; spd.appendChild(o); });
    spd.addEventListener("change", function () { self.speed = +spd.value; });
    this.bSound = btn("🔇", "icon", function () { self.sound = !self.sound; self.bSound.textContent = self.sound ? "🔊" : "🔇"; self.bSound.setAttribute("aria-pressed", self.sound); if (!self.sound) self.silence(); }, "Buzzer sound on or off");
    this.bSound.setAttribute("aria-pressed", "false");
    this.bFull = btn("⛶", "icon", function () { self.toggleFull(); }, "Full screen");
    var left = isimEl("div", "isim-bar-l"), right = isimEl("div", "isim-bar-r");
    left.appendChild(this.sel); [this.bRun, this.bStop, this.bReset].forEach(function (b) { left.appendChild(b); });
    right.appendChild(spd); right.appendChild(this.bSound); right.appendChild(this.bFull);
    bar.appendChild(left); bar.appendChild(right); r.appendChild(bar);

    this.goal = isimEl("div", "isim-goal"); r.appendChild(this.goal);

    var stage = isimEl("div", "isim-stage"); r.appendChild(stage);
    this.circuit = isimEl("div", "isim-circuit"); stage.appendChild(this.circuit);
    var side = isimEl("div", "isim-side"); stage.appendChild(side);

    /* editor */
    var edWrap = isimEl("div", "isim-edwrap");
    var edBar = isimEl("div", "isim-edbar");
    this.fileName = isimEl("span", "isim-file"); edBar.appendChild(this.fileName);
    var edBtns = isimEl("span", "isim-edbtns");
    edBtns.appendChild(btn("Starter code", "sm", function () { self.loadCode("starter"); }, "Put the starter code back in the editor"));
    edBtns.appendChild(btn("Solution", "sm", function () { self.loadCode("solution"); }, "Load the worked solution"));
    edBtns.appendChild(btn("Copy", "sm", function () { self.copyCode(); }, "Copy the code"));
    edBar.appendChild(edBtns); edWrap.appendChild(edBar);
    var ed = isimEl("div", "isim-ed");
    this.gutter = isimEl("div", "isim-gutter"); this.gutter.setAttribute("aria-hidden", "true");
    var area = isimEl("div", "isim-area");
    this.hl = isimEl("pre", "isim-hl"); this.hl.setAttribute("aria-hidden", "true");
    this.ta = isimEl("textarea", "isim-ta"); this.ta.spellcheck = false; this.ta.setAttribute("autocapitalize", "off"); this.ta.setAttribute("autocomplete", "off"); this.ta.setAttribute("aria-label", "Code editor");
    this.ta.wrap = "off";
    area.appendChild(this.hl); area.appendChild(this.ta); ed.appendChild(this.gutter); ed.appendChild(area); edWrap.appendChild(ed);
    this.msg = isimEl("div", "isim-msgs"); this.msg.setAttribute("role", "status"); edWrap.appendChild(this.msg);
    side.appendChild(edWrap);
    this.ta.addEventListener("input", function () { self.onEdit(); });
    this.ta.addEventListener("scroll", function () { self.hl.scrollTop = self.ta.scrollTop; self.hl.scrollLeft = self.ta.scrollLeft; self.gutter.scrollTop = self.ta.scrollTop; });
    this.ta.addEventListener("keydown", function (e) { self.onKey(e); });

    /* console */
    var con = isimEl("div", "isim-con");
    var tabs = isimEl("div", "isim-tabs"); this.tabs = {};
    var tabNames = this.board === "pi" ? [["out", "Terminal"], ["files", "Files"]] : [["out", "Serial monitor"], ["plot", "Plotter"]];
    if (this.board === "pi") tabNames.splice(1, 0, ["plot", "Plotter"]);
    tabNames.forEach(function (x) { var b = isimEl("button", "isim-tab", x[1]); b.type = "button"; b.addEventListener("click", function () { self.showTab(x[0]); }); tabs.appendChild(b); self.tabs[x[0]] = b; });
    this.status = isimEl("span", "isim-status"); tabs.appendChild(this.status);
    con.appendChild(tabs);
    this.out = isimEl("pre", "isim-out"); this.out.setAttribute("aria-live", "off"); con.appendChild(this.out);
    this.plot = isimEl("canvas", "isim-plot"); this.plot.width = 600; this.plot.height = 160; con.appendChild(this.plot);
    this.filesBox = isimEl("div", "isim-files"); con.appendChild(this.filesBox);
    var form = isimEl("form", "isim-in"); this.inp = isimEl("input"); this.inp.setAttribute("aria-label", this.board === "pi" ? "Type input for the program" : "Send text to the Arduino");
    this.inp.placeholder = this.board === "pi" ? "input() for the program: type and press Enter" : "send text to the Arduino (Serial.read)";
    var sb = isimEl("button", "isim-btn sm", "Send"); form.appendChild(this.inp); form.appendChild(sb);
    form.addEventListener("submit", function (e) { e.preventDefault(); self.sendInput(); });
    con.appendChild(form);
    this.statusMsg = isimEl("div", "isim-hint"); con.appendChild(this.statusMsg);
    side.appendChild(con);
    this.showTab("out");
    if (typeof ResizeObserver !== "undefined") { this.ro = new ResizeObserver(function () { self.layoutWires(); }); this.ro.observe(this.circuit); }
    window.addEventListener("resize", function () { self.layoutWires(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && self.root.classList.contains("isim-full")) self.toggleFull(); });
  },
  showTab: function (k) {
    for (var t in this.tabs) this.tabs[t].classList.toggle("on", t === k);
    this.tab = k;
    this.out.hidden = k !== "out"; this.plot.hidden = k !== "plot"; this.filesBox.hidden = k !== "files";
    if (k === "files") this.renderFiles(true);
  },
  toggleFull: function () {
    var on = this.root.classList.toggle("isim-full");
    document.documentElement.classList.toggle("isim-noscroll", on);
    this.bFull.textContent = on ? "✕" : "⛶"; this.bFull.title = on ? "Leave full screen (Esc)" : "Full screen";
    var self = this; setTimeout(function () { self.layoutWires(); }, 30);
  },

  /* ---- tasks and code */
  selectTask: function (i, first) {
    this.stop(true);
    this.taskIdx = i; this.sel.value = i;
    var t = this.task();
    this.goal.innerHTML = "";
    var g1 = isimEl("div", "isim-g"); g1.appendChild(isimEl("b", null, "What should happen: ")); g1.appendChild(document.createTextNode(t.watch || ""));
    this.goal.appendChild(g1);
    if (t.tryThis && t.tryThis.length) {
      var g2 = isimEl("div", "isim-g"); g2.appendChild(isimEl("b", null, "Try this: "));
      var ul = isimEl("ul"); t.tryThis.forEach(function (x) { ul.appendChild(isimEl("li", null, x)); }); g2.appendChild(ul); this.goal.appendChild(g2);
    }
    var saved = null; try { saved = localStorage.getItem(this.key()); } catch (e) {}
    this.setCode(saved !== null ? saved : t.starter);
    this.fileName.textContent = t.file || (this.board === "pi" ? "main.py" : "sketch.ino");
    this.ctrlVals = {};
    this.reset();
  },
  setCode: function (s) { this.ta.value = s; this.refresh(); this.clearMarks(); },
  loadCode: function (which) {
    var t = this.task(), src = t[which];
    if (this.ta.value !== src && this.ta.value !== t.starter && this.ta.value !== t.solution && this.pendingLoad !== which) {
      var self = this; this.pendingLoad = which; clearTimeout(this.pendingT);
      this.pendingT = setTimeout(function () { self.pendingLoad = null; }, 5000);
      this.hint("This replaces your edited code. Click " + (which === "solution" ? "Solution" : "Starter") + " again within 5 seconds to go ahead.");
      return;
    }
    this.pendingLoad = null;
    this.setCode(src); this.save();
    this.hint(which === "solution" ? "Solution loaded: press Run to see it work." : "Starter code loaded.");
  },
  copyCode: function () {
    var self = this, s = this.ta.value;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(function () { self.hint("Code copied."); }, function () { self.ta.select(); document.execCommand("copy"); self.hint("Code copied."); });
    else { this.ta.select(); document.execCommand("copy"); this.hint("Code copied."); }
  },
  save: function () { try { localStorage.setItem(this.key(), this.ta.value); } catch (e) {} },
  onEdit: function () { this.refresh(); this.clearMarks(); var self = this; clearTimeout(this.saveT); this.saveT = setTimeout(function () { self.save(); }, 400); },
  refresh: function () {
    var src = this.ta.value;
    this.hl.innerHTML = isimHighlight(src, this.lang);
    var n = src.split("\n").length, g = "";
    if (n !== this.lines) { for (var i = 1; i <= n; i++) g += '<span data-l="' + i + '">' + i + "</span>"; this.gutter.innerHTML = g; this.lines = n; this.runLine = 0; this.markLine(this.errLine, "err"); }
    this.hl.scrollTop = this.ta.scrollTop;
  },
  onKey: function (e) {
    var ta = this.ta, s = ta.selectionStart, en = ta.selectionEnd, v = ta.value, ind = this.lang === "py" ? "    " : "  ";
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); this.run(); return; }
    if (e.key === "Tab" && !e.ctrlKey && !e.altKey) {
      if (e.shiftKey) {
        e.preventDefault();
        var ls = v.lastIndexOf("\n", s - 1) + 1, seg = v.slice(ls, en), out = seg.replace(new RegExp("^ {1," + ind.length + "}", "gm"), "");
        ta.setRangeText(out, ls, en, "select"); this.onEdit(); return;
      }
      if (s === en) { e.preventDefault(); ta.setRangeText(ind, s, en, "end"); this.onEdit(); return; }
      if (v.slice(s, en).indexOf("\n") >= 0) { e.preventDefault(); var ls2 = v.lastIndexOf("\n", s - 1) + 1, seg2 = v.slice(ls2, en); ta.setRangeText(seg2.replace(/^/gm, ind), ls2, en, "select"); this.onEdit(); return; }
    }
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var lineStart = v.lastIndexOf("\n", s - 1) + 1, line = v.slice(lineStart, s), lead = /^[ \t]*/.exec(line)[0];
      var trimmed = line.replace(/\s+$/, "");
      if (this.lang === "py" ? /:$/.test(trimmed.replace(/#.*$/, "").replace(/\s+$/, "")) : /\{$/.test(trimmed)) lead += ind;
      e.preventDefault(); ta.setRangeText("\n" + lead, s, en, "end"); this.onEdit();
      return;
    }
    if (e.key === "}" && this.lang === "c" && s === en) {
      var ls3 = v.lastIndexOf("\n", s - 1) + 1;
      if (/^[ \t]+$/.test(v.slice(ls3, s))) { e.preventDefault(); var cur = v.slice(ls3, s); ta.setRangeText(cur.slice(0, Math.max(0, cur.length - ind.length)) + "}", ls3, s, "end"); this.onEdit(); }
    }
  },
  markLine: function (n, cls) {
    var old = this.gutter.querySelector("." + cls); if (old) old.classList.remove(cls);
    if (n) { var s = this.gutter.querySelector('[data-l="' + n + '"]'); if (s) s.classList.add(cls); }
  },
  clearMarks: function () { this.errLine = 0; this.markLine(0, "err"); this.msg.innerHTML = ""; this.msg.className = "isim-msgs"; this.root.querySelectorAll(".isim-edwrap")[0].classList.remove("has-err"); },
  showError: function (kind, text, line) {
    this.errLine = line || 0; this.markLine(this.errLine, "err");
    var box = isimEl("div", "isim-err"); box.appendChild(isimEl("b", null, kind + (line ? " on line " + line : "") + ": ")); box.appendChild(document.createTextNode(text));
    this.msg.appendChild(box); this.root.querySelector(".isim-edwrap").classList.add("has-err");
    if (line) this.scrollToLine(line);
  },
  scrollToLine: function (line) {
    var lh = parseFloat(getComputedStyle(this.ta).lineHeight) || 20, top = (line - 1) * lh;
    if (top < this.ta.scrollTop || top > this.ta.scrollTop + this.ta.clientHeight - lh * 2) this.ta.scrollTop = Math.max(0, top - this.ta.clientHeight / 3);
  },

  /* ---- the circuit */
  newSim: function () {
    var t = this.task(), sim = new Sim({ board: this.board, devices: isimClone(t.devices || []), clock0: t.clock0 });
    if (t.files) for (var f in t.files) sim.files[f] = t.files[f];
    var self = this;
    sim.devices.forEach(function (d) {
      var c = self.ctrlVals[d.id]; if (!c || !DEV_APPLY[d.kind]) return;
      for (var k in c) DEV_APPLY[d.kind](d, k, c[k]);
    });
    return sim;
  },
  buildCircuit: function () {
    var self = this, sim = this.sim, c = this.circuit; c.innerHTML = "";
    this.svg = isimSvg("svg", { class: "isim-wires", "aria-hidden": "true" }); c.appendChild(this.svg);
    var colIn = isimEl("div", "isim-col c-in"), colB = isimEl("div", "isim-col c-board"), colOut = isimEl("div", "isim-col c-out");
    c.appendChild(colIn); c.appendChild(colB); c.appendChild(colOut);
    /* the board card */
    var bd = isimEl("div", "isim-board");
    bd.appendChild(isimEl("div", "isim-board-name", this.board === "pi" ? "Raspberry Pi 4" : "Arduino Uno"));
    bd.appendChild(isimEl("div", "isim-chip", this.board === "pi" ? "BCM2711" : "ATmega328P"));
    var pinsL = isimEl("div", "isim-pins l"), pinsR = isimEl("div", "isim-pins r");
    bd.appendChild(pinsL); bd.appendChild(pinsR);
    var nodes = isimEl("div", "isim-nodes"); bd.appendChild(nodes);
    colB.appendChild(bd);
    this.pinRows = {}; this.wires = []; this.devCards = {};
    var rows = {};
    sim.devices.forEach(function (d) {
      var ui = DEV_UI[d.kind] || { side: "out" };
      var card = isimEl("div", "isim-dev " + d.kind), head = isimEl("div", "isim-dev-head"), body = isimEl("div", "isim-dev-body");
      var dot = isimEl("span", "isim-jack"); head.appendChild(dot);
      head.appendChild(isimEl("span", "isim-dev-name", d.label));
      var pins = [];
      Object.keys(d.pins).forEach(function (role) { var p = d.pins[role]; (Array.isArray(p) ? p : [p]).forEach(function (x) { pins.push({ role: role, p: x }); }); });
      head.appendChild(isimEl("span", "isim-dev-pins", pins.map(function (x) { return pinName(self.board, x.p).replace("GPIO", "GPIO "); }).join(", ")));
      card.appendChild(head); card.appendChild(body);
      if (ui.build) ui.build(self, d, body);
      (ui.side === "in" ? colIn : colOut).appendChild(card);
      self.devCards[d.id] = { card: card, dot: dot, side: ui.side };
      pins.forEach(function (x) {
        var key = x.p;
        if (!rows[key]) {
          var row = isimEl("div", "isim-pin"), pd = isimEl("span", "isim-pdot"), nm = isimEl("span", "isim-pname", isimPinLabel(self.board, x.p)), val = isimEl("span", "isim-pval", "");
          if (ui.side === "in") { row.appendChild(pd); row.appendChild(nm); row.appendChild(val); pinsL.appendChild(row); }
          else { row.appendChild(val); row.appendChild(nm); row.appendChild(pd); pinsR.appendChild(row); }
          rows[key] = { row: row, dot: pd, val: val, side: ui.side };
        }
        self.wires.push({ p: x.p, dev: d.id, role: x.role, from: rows[key], to: self.devCards[d.id] });
      });
      if (d.kind === "phone") self.wires.push({ p: "bt", dev: d.id, role: "bt", node: "bt", to: self.devCards[d.id] });
    });
    this.pinRows = rows;
    /* the serial / terminal node */
    var sn = isimEl("div", "isim-node"); sn.appendChild(isimEl("span", "isim-ndot")); sn.appendChild(isimEl("span", null, this.board === "pi" ? "print() → Terminal" : "USB → Serial monitor"));
    nodes.appendChild(sn); this.serialNode = sn;
    if (sim.devOf("phone")) { var bn = isimEl("div", "isim-node bt"); bn.appendChild(isimEl("span", "isim-ndot")); bn.appendChild(isimEl("span", null, "Bluetooth")); nodes.appendChild(bn); this.btNode = bn; } else this.btNode = null;
    if (this.board === "pi") { var fn = isimEl("div", "isim-node files"); fn.appendChild(isimEl("span", "isim-ndot")); fn.appendChild(isimEl("span", null, "Files")); nodes.appendChild(fn); this.filesNode = fn; }
    if (!sim.devices.length) colIn.appendChild(isimEl("p", "isim-empty", "No parts are wired for this task: the program only uses the " + (this.board === "pi" ? "terminal" : "serial monitor") + "."));
    this.paths = [];
    this.layoutWires();
  },
  layoutSig: function () {
    var c = this.circuit, b = c && c.querySelector(".isim-board"); if (!b) return "";
    var r = c.getBoundingClientRect(), q = b.getBoundingClientRect();
    return [Math.round(r.width), Math.round(r.height), Math.round(q.left - r.left), Math.round(q.top - r.top), Math.round(q.height)].join(",");
  },
  layoutWires: function () {
    this.sig = this.layoutSig();
    if (!this.svg || !this.wires) return;
    var self = this, base = this.circuit.getBoundingClientRect(), svg = this.svg;
    svg.setAttribute("width", base.width); svg.setAttribute("height", base.height); svg.setAttribute("viewBox", "0 0 " + base.width + " " + base.height);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var stacked = this.circuit.offsetWidth < 620;
    function pt(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top }; }
    this.wires.forEach(function (w) {
      var a = w.node === "bt" ? pt(self.btNode.querySelector(".isim-ndot")) : pt(w.from.dot), b = pt(w.to.dot), d;
      if (stacked) { var my = (a.y + b.y) / 2; d = "M" + a.x + " " + a.y + " C" + a.x + " " + my + " " + b.x + " " + my + " " + b.x + " " + b.y; }
      else { var dx = Math.max(30, Math.abs(b.x - a.x) * 0.5) * (b.x < a.x ? -1 : 1); d = "M" + a.x + " " + a.y + " C" + (a.x + dx) + " " + a.y + " " + (b.x - dx) + " " + b.y + " " + b.x + " " + b.y; }
      var path = isimSvg("path", { d: d, class: "isim-wire" + (w.node ? " bt" : "") });
      svg.appendChild(path); w.path = path; w.len = path.getTotalLength();
    });
    this.packLayer = isimSvg("g", { class: "isim-packs" }); svg.appendChild(this.packLayer);
    this.packets.forEach(function (p) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); });
    this.packets = [];
  },
  updateDevices: function (dt) {
    var self = this, sim = this.sim;
    sim.devices.forEach(function (d) { var u = DEV_UI[d.kind]; if (u && u.update && d.ui !== undefined) u.update(self, d, sim, dt); });
    for (var p in this.pinRows) {
      var row = this.pinRows[p], st = sim.pins[p], txt = "";
      if (st && st.mode === "out") txt = st.servo ? (st.servoAngle !== undefined ? st.servoAngle + "°" : "") : st.tone ? st.tone + " Hz" : st.pwm !== null && st.pwm !== undefined ? "PWM " + Math.round(st.pwm * 100) + "%" : st.out ? "HIGH" : "LOW";
      else if (st && st.mode === "in") { var lv = sim.level(+p); txt = lv === null ? "floating" : lv ? "HIGH" : "LOW"; }
      var io = sim.io["p" + p + "in"];
      if (io && /^\d+$/.test(io.v)) txt = io.v;
      if (row.last !== txt) { row.val.textContent = txt; row.last = txt; row.row.classList.toggle("hi", txt === "HIGH"); }
    }
  },
  /* moving data along the wires */
  flows: function () {
    var sim = this.sim, now = isimNow(), self = this;
    for (var k in sim.io) {
      var r = sim.io[k]; if (this.lastN[k] === r.n) continue;
      this.lastN[k] = r.n;
      if (r.pin === "usb" || r.pin === "keyboard" || r.dev === "serial" || r.dev === "terminal") { this.pulseNode(this.serialNode, r.dir); continue; }
      if (r.dev === "files") { if (this.filesNode) this.pulseNode(this.filesNode, "out"); continue; }
      var ws = this.wires.filter(function (w) { return r.pin === "bt" ? w.node === "bt" : w.p === r.pin && (!r.dev || r.dev === w.dev || !sim.dev(r.dev)); });
      ws.forEach(function (w) {
        if (!w.path) return;
        var tag = self.wireTags[k + w.dev];
        if (tag && now - tag.t < 110) { tag.v = r.v; return; }
        self.wireTags[k + w.dev] = { t: now, v: r.v };
        self.spawn(w, r.dir === "in" ? (w.node ? 1 : -1) : (w.node ? -1 : 1), r.v);
      });
    }
  },
  pulseNode: function (n, dir) { if (!n) return; n.classList.remove("ping"); void n.offsetWidth; n.classList.add("ping"); },
  spawn: function (w, dir, text) {
    if (!this.packLayer || this.packets.length > 60) return;
    var g = isimSvg("g", { class: "isim-pk " + (dir > 0 ? "pk-out" : "pk-in") });
    g.appendChild(isimSvg("circle", { r: 4.5 }));
    var label = String(text || ""); if (label.length > 22) label = label.slice(0, 21) + "…";
    var t = isimSvg("text", { x: 7, y: -6 }); t.textContent = label; g.appendChild(t);
    this.packLayer.appendChild(g);
    this.packets.push({ el: g, w: w, dir: dir, t0: isimNow(), dur: 520 });
  },
  animPackets: function () {
    var now = isimNow(), keep = [];
    for (var i = 0; i < this.packets.length; i++) {
      var p = this.packets[i], f = (now - p.t0) / p.dur;
      if (f >= 1 || !p.w.path) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); continue; }
      var at = p.dir > 0 ? f : 1 - f, pt = p.w.path.getPointAtLength(at * p.w.len);
      p.el.setAttribute("transform", "translate(" + pt.x.toFixed(1) + "," + pt.y.toFixed(1) + ")");
      p.el.style.opacity = f > 0.85 ? (1 - f) / 0.15 : 1;
      keep.push(p);
    }
    this.packets = keep;
  },

  /* ---- running */
  reset: function () {
    this.stop(true);
    this.sim = this.newSim(); this.state = "idle";
    this.out.textContent = ""; this.outLen = 0; this.plotData = []; this.lastN = {}; this.wireTags = {}; this.filesRev = -1; this.logN = 0;
    this.buildCircuit(); this.updateDevices(0); this.renderFiles(true); this.drawPlot();
    this.setState("idle");
  },
  run: function () {
    this.stop(true);
    this.clearMarks();
    this.sim = this.newSim();
    this.out.textContent = ""; this.outLen = 0; this.plotData = []; this.lastN = {}; this.wireTags = {}; this.logN = 0; this.filesRev = -1; this.lineBuf = "";
    this.buildCircuit();
    var src = this.ta.value;
    try { if (this.board === "pi") this.sim.loadPy(src, { file: this.task().file || "main.py" }); else this.sim.loadC(src); }
    catch (e) {
      if (e instanceof SimError || (e && e.line !== undefined)) { this.showError(this.board === "pi" && /Indentation/.test(e.message) ? "IndentationError" : this.board === "pi" ? "SyntaxError" : "Compile error", e.message.replace(/^(SyntaxError|IndentationError): /, ""), e.line); this.setState("error"); return; }
      this.showError("Problem", String(e && e.message || e), 0); this.setState("error"); return;
    }
    if (this.sim.devices.some(function (d) { return d.kind === "pir"; }) && /pir|motion/i.test(src)) this.hint("Press “Walk past” on the PIR sensor to make motion.");
    else this.hint("");
    this.state = "run"; this.lastFrame = 0; this.setState("run");
    this.save();
  },
  stop: function (quiet) {
    if (!this.sim) return;
    this.silence();
    if (this.state === "run") {
      if (this.board === "pi" && !quiet) { this.sim.interrupt(); this.sim.run(this.sim.t + 5e6, isimNow() + 50); this.drain(); if (!this.sim.ended) { this.sim.interrupt(); } }
      else this.sim.stopAll("stopped");
      this.state = "stopped"; this.setState("stopped");
    }
    this.markLine(0, "run");
  },
  setState: function (s) {
    var labels = { idle: "Ready: press Run", run: "Running", stopped: "Stopped", finished: "Program finished", error: "Stopped with an error" };
    this.root.setAttribute("data-state", s);
    this.stateText = labels[s] || s;
    this.bRun.textContent = s === "run" ? "↻ Restart" : "▶ Run";
    this.bStop.disabled = s !== "run";
    this.renderStatus();
  },
  renderStatus: function () {
    var t = this.sim ? this.sim.t / 1e6 : 0, m = Math.floor(t / 60), s = t - m * 60;
    this.status.textContent = this.stateText + " · " + (m ? m + ":" + (s < 10 ? "0" : "") + s.toFixed(1) : s.toFixed(1) + " s");
  },
  sendInput: function () {
    var v = this.inp.value; this.inp.value = "";
    if (!this.sim || this.state !== "run") { this.hint("Run the program first, then type here."); return; }
    if (this.board === "pi") { this.sim.stdin.push(v); }
    else { var bytes = v + "\n"; for (var i = 0; i < bytes.length; i++) this.sim.serialIn.push(bytes.charCodeAt(i) & 255); this.appendOut("» " + v + "\n", "echo"); }
  },
  drain: function () {
    var sim = this.sim;
    if (sim.out.length) {
      var s = sim.out.join(""); sim.out.length = 0;
      this.appendOut(s);
      this.collectPlot(s);
    }
    while (this.logN < sim.logs.length) {
      var l = sim.logs[this.logN++];
      var box = isimEl("div", "isim-warn " + l.kind); box.appendChild(isimEl("b", null, l.kind === "warn" ? "Check" + (l.line ? " line " + l.line : "") + ": " : "Note: ")); box.appendChild(document.createTextNode(l.msg));
      this.msg.appendChild(box);
    }
  },
  appendOut: function (s, cls) {
    var o = this.out, atEnd = o.scrollTop + o.clientHeight >= o.scrollHeight - 30;
    if (s.indexOf("\f") >= 0) { o.textContent = ""; s = s.slice(s.lastIndexOf("\f") + 1); }
    if (cls) { var sp = isimEl("span", "isim-" + cls, s); o.appendChild(sp); }
    else if (o.lastChild && o.lastChild.nodeType === 3) o.lastChild.appendData(s); else o.appendChild(document.createTextNode(s));
    this.outLen += s.length;
    if (this.outLen > 60000) { var txt = o.textContent; o.textContent = txt.slice(-40000); this.outLen = 40000; }
    if (atEnd) o.scrollTop = o.scrollHeight;
  },
  /* numbers printed on one line become plotter series */
  collectPlot: function (s) {
    this.lineBuf = (this.lineBuf || "") + s;
    var parts = this.lineBuf.split(/\r?\n/); this.lineBuf = parts.pop();
    var self = this;
    parts.forEach(function (line) {
      var nums = line.match(/-?\d+(?:\.\d+)?/g);
      if (!nums || nums.length > 6) return;
      var labels = line.replace(/-?\d+(?:\.\d+)?/g, "#").split("#").map(function (x) { return x.replace(/[=:,]/g, " ").trim(); });
      self.plotData.push({ t: self.sim.t, v: nums.map(Number), labels: labels });
      if (self.plotData.length > 300) self.plotData.shift();
    });
    if (this.tab === "plot") this.drawPlot();
  },
  drawPlot: function () {
    var cv = this.plot, ctx = cv.getContext && cv.getContext("2d"); if (!ctx) return;
    var w = cv.clientWidth || 600, h = cv.clientHeight || 160, dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    var cs = getComputedStyle(this.root), ink = cs.getPropertyValue("--paper-dim") || "#999", cols = [cs.getPropertyValue("--teal"), cs.getPropertyValue("--accent"), cs.getPropertyValue("--rose"), cs.getPropertyValue("--violet")];
    var d = this.plotData || [];
    ctx.font = "11px " + (cs.getPropertyValue("--mono") || "monospace"); ctx.fillStyle = ink;
    if (d.length < 2) { ctx.fillText("Numbers printed one line at a time appear here as a live graph.", 10, h / 2); return; }
    var n = Math.max.apply(null, d.map(function (x) { return x.v.length; })), lo = Infinity, hi = -Infinity;
    d.forEach(function (x) { x.v.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); });
    if (hi === lo) { hi += 1; lo -= 1; }
    var pad = (hi - lo) * 0.1; hi += pad; lo -= pad;
    var X = function (i) { return 40 + (w - 50) * i / (d.length - 1); }, Y = function (v) { return 8 + (h - 24) * (1 - (v - lo) / (hi - lo)); };
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.moveTo(40, 8); ctx.lineTo(40, h - 16); ctx.lineTo(w - 10, h - 16); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillText(String(+hi.toPrecision(4)), 2, 14); ctx.fillText(String(+lo.toPrecision(4)), 2, h - 18);
    for (var s = 0; s < n; s++) {
      ctx.strokeStyle = (cols[s % 4] || "#6cc1b2").trim(); ctx.lineWidth = 1.8; ctx.beginPath(); var started = false;
      d.forEach(function (x, i) { if (x.v[s] === undefined) return; var px = X(i), py = Y(x.v[s]); if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py); });
      ctx.stroke();
      var last = d[d.length - 1], lab = (last.labels[s] || "value " + (s + 1)).slice(0, 20);
      ctx.fillStyle = ctx.strokeStyle; ctx.fillText(lab + " " + (last.v[s] !== undefined ? last.v[s] : ""), 48 + s * 150, h - 3);
    }
  },
  renderFiles: function (force) {
    var sim = this.sim; if (!sim || this.board !== "pi") return;
    if (!force && this.filesRev === (sim.filesRev || 0)) return;
    this.filesRev = sim.filesRev || 0;
    if (this.tab !== "files" && !force) { if (this.tabs.files) this.tabs.files.textContent = "Files (" + Object.keys(sim.files).length + ")"; return; }
    if (this.tabs.files) this.tabs.files.textContent = "Files (" + Object.keys(sim.files).length + ")";
    var box = this.filesBox; box.innerHTML = "";
    var names = Object.keys(sim.files).sort();
    if (!names.length) { box.appendChild(isimEl("p", "isim-empty", "Files that the program writes (for example a CSV log) appear here.")); return; }
    names.forEach(function (n) {
      var f = isimEl("details", "isim-file-item"); f.open = names.length === 1;
      var sm = isimEl("summary"); sm.appendChild(isimEl("b", null, n)); sm.appendChild(document.createTextNode(" · " + sim.files[n].length + " bytes"));
      var dl = isimEl("a", "isim-dl", "download"); dl.href = "data:text/plain;charset=utf-8," + encodeURIComponent(sim.files[n]); dl.download = n.split("/").pop(); sm.appendChild(dl);
      f.appendChild(sm); var pre = isimEl("pre", null, sim.files[n].slice(-4000)); f.appendChild(pre); box.appendChild(f);
    });
  },
  /* the buzzer through the speakers (off unless the 🔇 button is pressed) */
  beep: function (dev, s) {
    if (!this.sound || this.state !== "run") return;
    var ctx = this.audio;
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = this.audio = new AC(); this.osc = {}; }
    var o = this.osc[dev.id];
    var freq = Math.min(5000, Math.max(30, s.freq / Math.max(1, this.speed)));
    if (s.on && this.speed >= 0.99 && this.speed <= 1.01) {
      if (!o) { o = this.osc[dev.id] = { osc: ctx.createOscillator(), gain: ctx.createGain() }; o.osc.type = "square"; o.gain.gain.value = 0.04; o.osc.connect(o.gain); o.gain.connect(ctx.destination); o.osc.start(); }
      o.osc.frequency.value = freq;
    } else if (o) { o.osc.stop(); delete this.osc[dev.id]; }
  },
  silence: function () { if (this.osc) { for (var k in this.osc) { try { this.osc[k].osc.stop(); } catch (e) {} } this.osc = {}; } },
  frame: function (t) {
    if (!this.sim) return;
    var dt = this.lastFrame ? Math.min(60, t - this.lastFrame) : 16; this.lastFrame = t;
    if (this.root.offsetParent === null && !this.root.classList.contains("isim-full")) return;
    var sim = this.sim;
    if (this.state === "run") {
      try { sim.run(sim.t + dt * 1000 * this.speed, isimNow() + 14); }
      catch (e) { sim.error = new SimError("simulator problem: " + (e && e.message || e), sim.ln, "runtime"); sim.stopAll("error"); }
      this.drain();
      if (sim.ended) {
        this.state = sim.endReason === "error" || sim.error ? "error" : sim.endReason === "stopped" ? "stopped" : "finished";
        if (sim.error) { var m = sim.error.message, k = "Error"; var mm = /^(\w+(?:Error|Exception|Interrupt)):\s*([\s\S]*)$/.exec(m); if (mm) { k = mm[1]; m = mm[2]; } this.showError(this.board === "pi" ? k : "Runtime error", m, sim.error.line); }
        if (this.state === "finished" && this.board === "pi") this.appendOut("\n[program finished" + (sim.exitCode ? " with exit code " + sim.exitCode : "") + "]\n", "echo");
        this.setState(this.state); this.silence(); this.markLine(0, "run");
      } else if (this.speed <= 0.25 && sim.ln !== this.runLine) { this.runLine = sim.ln; this.markLine(sim.ln, "run"); }
      else if (this.speed > 0.25 && this.runLine) { this.runLine = 0; this.markLine(0, "run"); }
      this.inp.classList.toggle("want", !!sim.waitingInput);
      this.renderStatus();
    }
    if (t - (this.lastSig || 0) > 300) { this.lastSig = t; var sg = this.layoutSig(); if (sg !== this.sig) { this.sig = sg; this.layoutWires(); } }
    this.flows();
    this.updateDevices(dt * (this.state === "run" ? Math.min(this.speed, 3) : 0));
    this.animPackets();
    this.renderFiles(false);
  }
};

/* ---------------------------------------------------------------- start-up */
var IoTSim = {
  ui: null,
  init: function () {
    var data = document.getElementById("iotsim-data"), mount = document.getElementById("iotsim-mount");
    if (!data || !mount) return;
    var lab; try { lab = JSON.parse(data.textContent); } catch (e) { mount.textContent = "The simulator could not start."; return; }
    IoTSim.ui = new IoTSimUI(mount, lab);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("[data-iotsim-task]"); if (!a) return;
      e.preventDefault(); IoTSim.open(a.getAttribute("data-iotsim-task"));
    });
    var m = /[#&]sim=([\w-]+)/.exec(location.hash); if (m) setTimeout(function () { IoTSim.open(m[1], true); }, 250);
  },
  open: function (taskId, instant) {
    var ui = IoTSim.ui; if (!ui) return;
    var i = ui.lab.tasks.map(function (t) { return t.id; }).indexOf(taskId);
    if (i >= 0 && i !== ui.taskIdx) ui.selectTask(i);
    var sec = document.getElementById("simulator") || ui.root;
    sec.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "start" });
    setTimeout(function () { ui.layoutWires(); }, 400);
  }
};
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", IoTSim.init); else IoTSim.init();
}

if (typeof window !== "undefined") window.IoTSim = IoTSim;
})();
