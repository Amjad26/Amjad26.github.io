/* oop3.js: OOP in C++ lab tools, part 3 (templates, file streams, binary records, STL, serialization).
   Original code for amjad26.github.io. */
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

  var TSZ = { char: 1, bool: 1, short: 2, int: 4, float: 4, "long long": 8, double: 8, string: 32, ptr: 8 };
  function layoutOf(text) {
    var mem = [], notes = [];
    var lines = text.split(/\n|;/).map(function (l) { return l.replace(/\/\/.*$/, "").trim(); }).filter(Boolean);
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].replace(/^(public|private|protected)\s*:\s*/, "");
      if (!l) continue;
      if (/\(/.test(l)) { notes.push("member function " + l.replace(/\s*\{.*$/, "") + " takes no space in the object"); continue; }
      if (/^static\b/.test(l)) { notes.push(l + " is static: stored once for the class, not in each object"); continue; }
      var m = l.replace(/^const\s+/, "").replace(/^std::/, "").match(/^(unsigned\s+)?(char|bool|short|int|float|double|long long|string|[A-Za-z_]\w*\s*\*)\s*(\*?)\s*(\w+)\s*(?:\[(\d+)\])?(?:\s*=.*)?$/);
      if (!m) return { err: "Could not read: " + l + ". Use lines like int id or char name[20]." };
      var t = m[2].replace(/\s+/g, " "), ptr = /\*/.test(t) || m[3] === "*";
      var key = ptr ? "ptr" : t; if (!TSZ[key]) return { err: "Unknown type in: " + l };
      var n = m[5] ? +m[5] : 1; if (n < 1 || n > 256) return { err: "Array size must be 1 to 256." };
      mem.push({ t: ptr ? t.replace(/\s*\*$/, "") + "*" : (m[1] ? "unsigned " : "") + t, n: m[4], cnt: m[5] ? n : 0, sz: TSZ[key] * n, al: Math.min(TSZ[key], 8) });
    }
    var off = 0, al = 1, rows = [];
    mem.forEach(function (x) { var pad = (x.al - off % x.al) % x.al; x.pad = pad; off += pad; x.off = off; off += x.sz; al = Math.max(al, x.al); });
    var tail = mem.length ? (al - off % al) % al : 0, size = mem.length ? off + tail : 1;
    return { mem: mem, size: size, tail: tail, al: al, raw: mem.reduce(function (s, x) { return s + x.sz; }, 0), notes: notes };
  }

  /* =====================================================================
     template: instantiate function and class templates
     ===================================================================== */
  function g6(x) {
    if (x === 0) return "0"; if (!isFinite(x)) return x > 0 ? "inf" : "-inf";
    var e = Math.floor(Math.log10(Math.abs(x)));
    if (e < -4 || e >= 6) return x.toExponential(5).replace(/\.?0+e/, "e").replace(/e([+-])(\d)$/, "e$10$2");
    return String(Number(x.toPrecision(6)));
  }
  function toT(v, from, T) {
    if (T === "string") return from === "const char*" || from === "string" ? { v: v } : { err: "no conversion from " + from + " to string" };
    if (from === "const char*" || from === "string") return { err: "invalid conversion from '" + from + "' to '" + T + "'" };
    var x = from === "bool" ? (v ? 1 : 0) : v;
    if (T === "int" || T === "long") return { v: Math.trunc(x) };
    if (T === "char") return { v: ((Math.trunc(x) + 128) % 256 + 256) % 256 - 128 };
    if (T === "bool") return { v: x !== 0 };
    if (T === "float") return { v: Math.fround(x) };
    return { v: x };
  }
  function coutT(v, T) {
    if (T === "char") return v >= 32 && v < 127 ? String.fromCharCode(v) : "(char code " + v + ", not a printable letter)";
    if (T === "bool") return v ? "1" : "0";
    if (T === "string" || T === "const char*") return v;
    if (T === "int" || T === "long") return String(v);
    return g6(v);
  }
  var FTPL = {
    displayValue: { n: 1, code: ["template <typename T>", "void displayValue(T value) {", "    cout << \"Value: \" << value << endl;", "}"], ret: "void",
      f: function (a, T) { return { out: "Value: " + coutT(a[0], T) }; } },
    findMax: { n: 2, code: ["template <typename T>", "T findMax(T a, T b) {", "    return (a > b) ? a : b;", "}"],
      f: function (a, T) { if (T === "const char*") return { out: "?", note: "T is const char*, so a > b compares two memory addresses, not the letters. The answer depends on where the strings happen to be stored. Call findMax<string>(...) to compare text." }; var r = a[0] > a[1] ? a[0] : a[1]; return { out: coutT(r, T), note: T === "char" ? "chars are compared by their character codes." : "" }; } },
    add: { n: [2, 3], code: ["template <typename T>", "T add(T a, T b) {", "    return a + b;", "}", "", "template <typename T>", "T add(T a, T b, T c) {", "    return a + b + c;", "}"],
      f: function (a, T) {
        if (T === "const char*") return { err: "error: invalid operands of types 'const char*' and 'const char*' to binary 'operator+'" };
        if (T === "string") return { out: a.join("") };
        var s = a.reduce(function (x, y) { return x + (T === "bool" ? (y ? 1 : 0) : y); }, 0), r = toT(s, "double", T).v;
        if (T === "float") r = a.reduce(function (x, y) { return Math.fround(x + y); });
        return { out: coutT(r, T), note: T === "char" ? "char + char is worked out as int (" + s + "), then squeezed back into a char for the return type." : T === "bool" ? "bool values add as 0 and 1, and any non-zero total becomes true (printed as 1)." : "" };
      } },
    square: { n: 1, code: ["template <typename T>", "T square(T x) {", "    return x * x;", "}"],
      f: function (a, T) { if (T === "string" || T === "const char*") return { err: "error: no match for 'operator*' (operand types are '" + T + "' and '" + T + "')" }; var r = T === "float" ? Math.fround(a[0] * a[0]) : toT(a[0] * a[0], "double", T).v; return { out: coutT(r, T) }; } }
  };
  LT.register("template", function (el, cfg) {
    if (cfg.mode === "class") return classTpl(el, cfg);
    var call = LT.input(cfg.call || "findMax(3, 7)", { size: 30, on: go }), err = LT.err(), res = h("div"), made = [], madeEl = h("div"), chips = h("div.lt-acts");
    (cfg.examples || ["displayValue(42)", "displayValue('A')", "findMax(3.5, 2.25)", "findMax(3, 7.5)", "findMax<double>(3, 7.5)", "add(1, 2, 3)", "findMax(\"pear\", \"apple\")", "add<string>(\"Hi \", \"there\")"]).forEach(function (x) { chips.appendChild(LT.btn(x, function () { call.value = x; go(); }, "ghost")); });
    function go() {
      setErr(err); res.innerHTML = "";
      var m = call.value.trim().replace(/;$/, "").match(/^(\w+)\s*(?:<\s*([\w:]+)\s*>)?\s*\((.*)\)$/);
      if (!m) return setErr(err, "Type a call like findMax(3, 7) or findMax<double>(3, 7.5).");
      var tp = FTPL[m[1]]; if (!tp) return setErr(err, "Known templates: " + Object.keys(FTPL).join(", ") + ".");
      var args = m[3].trim() ? splitArgs(m[3]) : [], ns = [].concat(tp.n);
      if (ns.indexOf(args.length) < 0) return res.appendChild(h("p.lt-badc", "error: no matching function: " + m[1] + " takes " + ns.join(" or ") + " argument" + (ns[0] === 1 && ns.length === 1 ? "" : "s") + "."));
      var at = [], T = m[2] ? m[2].replace(/^std::/, "") : null, why;
      for (var i = 0; i < args.length; i++) { var t = litType(args[i]); if (!t) return setErr(err, "Use literal arguments like 3, 2.5, 'a', \"text\" or true. Not a literal: " + args[i]); at.push(t); }
      if (T) { if (["int", "long", "float", "double", "char", "bool", "string"].indexOf(T) < 0) return setErr(err, "Pick T from int, long, float, double, char, bool or string."); why = "T was given explicitly as " + T + ", so the arguments are converted to it."; }
      else {
        T = at[0];
        for (i = 1; i < at.length; i++) if (at[i] !== T) return res.appendChild(h("p", { html: '<b class="lt-badc">Compile error:</b> deduced conflicting types for parameter \'T\' (\'' + T + "' and '" + at[i] + "'). Every parameter is a T, so all arguments must have the same type. Fix it with <code>" + esc(m[1]) + "&lt;double&gt;(...)</code> or by changing a literal." }));
        why = "Every argument is " + an(T) + ", so the compiler deduces T = " + T + (T === "const char*" ? " (a string literal decays to a pointer)." : ".");
      }
      var vals = [];
      for (i = 0; i < args.length; i++) { var c = toT(litVal(args[i], at[i]), at[i], T); if (c.err) return res.appendChild(h("p.lt-badc", "error: " + c.err + " for argument " + (i + 1) + ".")); vals.push(c.v); }
      var r = tp.f(vals, T), sig = (tp.ret || T) + " " + m[1] + "<" + T + ">(" + args.map(function () { return T; }).join(", ") + ")";
      var gen = tp.code.slice(tp.code.length === 9 ? (args.length === 2 ? 0 : 5) : 0, tp.code.length === 9 ? (args.length === 2 ? 4 : 9) : 4).slice(1).map(function (l) { return l.replace(/\bT\b/g, T); });
      gen[0] = gen[0].replace(m[1] + "(", m[1] + "<" + T + ">(");
      if (made.indexOf(sig) < 0) made.push(sig);
      ap(res, h("p", why), h("div.lt-split", h("div", h("p.lt-note", "The template"), codeBox(tp.code)), h("div", h("p.lt-note", "What the compiler generates"), codeBox(["// instantiated for T = " + T].concat(gen)))));
      if (r.err) res.appendChild(h("p", { html: '<b class="lt-badc">Compile error in the generated code:</b> ' + esc(r.err) + ". The template is fine; this type just does not support the operation." }));
      else ap(res, LT.stats([["Output", r.out]]), r.note ? LT.note(esc(r.note)) : null);
      madeEl.innerHTML = ""; madeEl.appendChild(h("p.lt-note", "Functions generated so far: " + made.join(", ")));
    }
    ap(el, LT.row(LT.field("Call", call), LT.btn("Instantiate", go, "primary")), chips, err, res, madeEl);
    go();
  });
  function classTpl(el, cfg) {
    var CT = {
      Storage: { n: 1, code: ["template <typename T>", "class Storage {", "    T item;", "public:", "    void setItem(T v) { item = v; }", "    T getItem() const { return item; }", "};"], use: function (T, v) { return ["Storage<" + T + "> s;", "s.setItem(" + v[0] + ");", "cout << s.getItem();"]; }, out: function (T, v) { return coutT(v[0], T); } },
      Pair: { n: 2, code: ["template <typename T>", "class Pair {", "    T first, second;", "public:", "    void setPair(T a, T b) { first = a; second = b; }", "    void displayPair() const {", "        cout << \"(\" << first << \", \" << second << \")\";", "    }", "};"], use: function (T, v) { return ["Pair<" + T + "> p;", "p.setPair(" + v.join(", ") + ");", "p.displayPair();"]; }, out: function (T, v) { return "(" + coutT(v[0], T) + ", " + coutT(v[1], T) + ")"; } }
    };
    var names = cfg.classes || Object.keys(CT), C = names[0], made = [];
    var cSel = LT.select(names, C, function () { C = cSel.value; go(); }, "Template"), tSel = LT.select(["int", "float", "double", "char", "string", "bool"], "int", retype, "T");
    var v1 = LT.input("42", { size: 10, on: go }), v2 = LT.input("7", { size: 10, on: go }), w2 = LT.field("Second value", v2), err = LT.err(), res = h("div"), madeEl = h("div");
    function retype() {
      var T = tSel.value, d = { int: ["42", "7"], float: ["2.5", "1.25"], double: ["3.14159", "2.5"], char: ["A", "z"], string: ["Ali", "Sara"], bool: ["true", "false"] }[T];
      if (!lit(v1.value, T)) v1.value = d[0];
      if (!lit(v2.value, T)) v2.value = d[1];
      go();
    }
    function lit(s, T) {
      s = s.trim();
      if (T === "string") return s.length <= 30 && !/["\\]/.test(s) ? ['"' + s + '"', s] : null;
      if (T === "char") return s.length === 1 && s !== "'" && s !== "\\" ? ["'" + s + "'", s.charCodeAt(0)] : null;
      if (T === "bool") return s === "true" || s === "false" ? [s, s === "true"] : null;
      if (T === "int") return /^-?\d{1,9}$/.test(s) ? [s, +s] : null;
      return /^-?\d{1,9}(\.\d{1,9})?$/.test(s) ? [s + (T === "float" ? (/\./.test(s) ? "f" : ".0f") : ""), T === "float" ? Math.fround(+s) : +s] : null;
    }
    function go() {
      setErr(err); res.innerHTML = ""; var D = CT[C], T = tSel.value; w2.hidden = D.n < 2;
      var raw = [v1.value].concat(D.n > 1 ? [v2.value] : []), L = [], V = [];
      for (var i = 0; i < raw.length; i++) { var l = lit(raw[i], T); if (!l) return setErr(err, "Value " + (i + 1) + " is not a valid " + T + ({ char: " (type one character)", bool: " (type true or false)", int: " (type a whole number)", string: " (up to 30 characters, no quotes)" }[T] || " (type a number)") + "."); L.push(l[0]); V.push(l[1]); }
      var nm = C + "<" + T + ">"; if (made.indexOf(nm) < 0) made.push(nm);
      ap(res, h("div.lt-split", h("div", h("p.lt-note", "Class template"), codeBox(D.code)), h("div", h("p.lt-note", "Generated class " + nm), codeBox(D.code.slice(1).map(function (x) { return x.replace(/\bT\b/g, T).replace("class " + C, "class " + nm); })))),
        h("p.lt-note", "main()"), codeBox(D.use(T, L)), LT.stats([["Output", D.out(T, V)], ["Classes generated so far", made.join(", ")]]));
      if (made.length > 1) res.appendChild(LT.note("Each type makes a separate class: " + made.join(" and ") + " share no code and you cannot assign one to another."));
    }
    ap(el, LT.row(LT.field("Class template", cSel), LT.field("T", tSel), LT.field("Value", v1), w2), err, res);
    go();
  }

  /* =====================================================================
     filesim: open modes, writing, reading, positions and stream state
     ===================================================================== */
  var FMODE = { "out": "w", "out trunc": "w", "app out": "a", "app": "a", "in": "r", "in out": "r+", "in out trunc": "w+", "app in out": "a+", "app in": "a+" };
  LT.register("filesim", function (el, cfg) {
    var files = JSON.parse(JSON.stringify(cfg.files || { "students.txt": "Ali 101\nSara 102\n" })), S = null, log = [];
    var tSel = LT.select(["ifstream", "ofstream", "fstream"], cfg.type || "ofstream", draw, "Stream type"), fname = LT.input(cfg.file || "students.txt", { size: 14 });
    var flags = {}; ["in", "out", "app", "trunc", "ate", "binary"].forEach(function (f) { flags[f] = h("input", { type: "checkbox", "aria-label": "ios::" + f }); flags[f].checked = (cfg.flags || []).indexOf(f) >= 0; flags[f].addEventListener("change", draw); });
    var text = LT.input(cfg.text || "Hamza 103", { size: 14 }), seekN = LT.input("0", { size: 4, type: "number", min: 0 });
    var view = h("div"), stat = h("div"), con = LT.out(), codeLine = h("div"), btns = h("div.lt-acts");
    function say(code, msg) { log.push(code + "    // " + msg); if (log.length > 9) log.shift(); con.textContent = log.join("\n"); }
    function modeStr() { var m = ["in", "out", "app", "trunc", "ate", "binary"].filter(function (f) { return flags[f].checked; }); return m; }
    function open() {
      if (S && S.open) { S.fail = true; say("f.open(...)", "already open: open() fails and sets failbit. Close it first."); return draw(); }
      var t = tSel.value, nm = fname.value.trim(), m = modeStr();
      if (!/^[\w.-]{1,24}$/.test(nm)) { say("open", "type a simple file name such as data.txt"); return draw(); }
      var eff = m.filter(function (f) { return f !== "ate" && f !== "binary"; });
      if (!m.length && t === "fstream") eff = ["in", "out"];
      if (t === "ifstream" && eff.indexOf("in") < 0) eff.push("in");
      if (t === "ofstream" && eff.indexOf("out") < 0) eff.push("out");
      var key = eff.slice().sort().join(" "), fm = FMODE[key];
      var code = t + " f(\"" + nm + "\"" + (m.length ? ", " + m.map(function (f) { return "ios::" + f; }).join(" | ") : "") + ");";
      S = { t: t, nm: nm, open: false, fail: false, eof: false, pos: 0, fm: fm, mode: key };
      if (!fm) { S.fail = true; say(code, "this mix of flags (" + key + ") is not allowed: the open fails"); return draw(); }
      var exists = Object.prototype.hasOwnProperty.call(files, nm);
      if ((fm === "r" || fm === "r+") && !exists) { S.fail = true; say(code, "the file does not exist and this mode does not create it: open fails, is_open() is false"); return draw(); }
      if (fm === "w" || fm === "w+") { files[nm] = ""; }
      else if (!exists) files[nm] = "";
      S.open = true; S.inOk = /r|\+/.test(fm); S.outOk = /w|a|\+/.test(fm); S.app = fm[0] === "a";
      if (m.indexOf("ate") >= 0) S.pos = files[nm].length;
      say(code, { w: "created or emptied (truncated)", "w+": "created or emptied, read and write", a: "opened for appending, created if missing", "a+": "read anywhere, writes always go to the end", r: "opened for reading", "r+": "read and write, nothing erased" }[fm] + (m.indexOf("ate") >= 0 ? ", position starts at the end" : ""));
      draw();
    }
    function need(dir) {
      if (!S || !S.open) { say("f...", "no open file: the operation fails"); if (S) S.fail = true; return false; }
      if (dir === "out" && S.t === "ifstream") { say("f << ...", "compile error: ifstream has no operator<<"); return false; }
      if (dir === "in" && S.t === "ofstream") { say("f >> ...", "compile error: ofstream has no operator>> or getline"); return false; }
      if (S.fail) { say("f...", "failbit is set, so every operation does nothing until you call f.clear()"); return false; }
      if (dir === "out" && !S.outOk) { S.fail = true; say("f << ...", "not opened for output: the write fails and sets failbit"); return false; }
      if (dir === "in" && !S.inOk) { S.fail = true; say("f >> ...", "not opened for input: the read fails and sets failbit"); return false; }
      return true;
    }
    function write(s, label) {
      if (!need("out")) return draw();
      var c = files[S.nm]; if (S.app) S.pos = c.length;
      files[S.nm] = c.slice(0, S.pos) + s + c.slice(S.pos + s.length); S.pos += s.length;
      say("f << " + label + ";", S.app ? "appended at the end" : S.pos - s.length < c.length ? "written at position " + (S.pos - s.length) + ", replacing bytes there" : "written at position " + (S.pos - s.length));
      draw();
    }
    function readLine() {
      if (!need("in")) return draw();
      var c = files[S.nm];
      if (S.pos >= c.length) { S.eof = S.fail = true; say("getline(f, line);", "nothing left: eofbit and failbit are set, the loop should stop"); return draw(); }
      var k = c.indexOf("\n", S.pos), line = c.slice(S.pos, k < 0 ? c.length : k);
      S.pos = k < 0 ? c.length : k + 1; if (k < 0) S.eof = true;
      say("getline(f, line);", "line = \"" + line + "\"" + (k < 0 ? " (hit the end, eofbit set)" : ""));
      draw();
    }
    function readWord() {
      if (!need("in")) return draw();
      var c = files[S.nm], p = S.pos; while (p < c.length && /\s/.test(c[p])) p++;
      if (p >= c.length) { S.pos = p; S.eof = S.fail = true; say("f >> word;", "only spaces or nothing left: eofbit and failbit are set"); return draw(); }
      var q = p; while (q < c.length && !/\s/.test(c[q])) q++;
      S.pos = q; if (q >= c.length) S.eof = true;
      say("f >> word;", "word = \"" + c.slice(p, q) + "\" (spaces skipped)"); draw();
    }
    function seek() {
      if (!S || !S.open) { say("f.seekg(...)", "no open file"); return draw(); }
      var n = +seekN.value; S.eof = false;
      if (S.fail) { say("f.seekg(" + n + ");", "clears eofbit, but failbit is still set so seekg does nothing. Call f.clear() first"); return draw(); }
      if (!(n >= 0) || Math.floor(n) !== n || n > files[S.nm].length) { S.fail = true; say("f.seekg(" + seekN.value + ");", "outside the file: seekg fails and sets failbit"); return draw(); }
      S.pos = n; say("f.seekg(" + n + ");", "position moved to byte " + n); draw();
    }
    function draw() {
      btns.innerHTML = "";
      var c = S && files[S.nm] != null ? files[S.nm] : null;
      view.innerHTML = "";
      Object.keys(files).forEach(function (n) {
        var body = files[n], cur = S && S.open && S.nm === n;
        var cells = h("div.lt-oo-bytes"); for (var i = 0; i <= body.length && i < 160; i++) { var ch = body[i]; cells.appendChild(h("span" + (cur && i === S.pos ? ".cur" : "") + (i === body.length ? ".pad" : ch === "\n" ? ".k2" : ".k1"), { title: "byte " + i }, i === body.length ? "end" : ch === "\n" ? "↵" : ch === " " ? "·" : ch)); }
        view.appendChild(h("div.lt-oo-box" + (cur ? ".on" : ""), { style: { display: "block" } }, h("h5", n + " (" + body.length + " bytes)"), cells));
      });
      if (!Object.keys(files).length) view.appendChild(h("p.lt-note", "No files yet."));
      stat.innerHTML = "";
      stat.appendChild(LT.stats(S ? [["Stream", S.t], ["is_open()", S.open ? "true" : "false"], ["Mode", S.mode + (S.fm ? " (" + S.fm + ")" : "")], ["Position", S.open && !S.fail ? S.pos : "-1"], ["good()", !S.fail && !S.eof ? "true" : "false"], ["eof()", S.eof ? "true" : "false"], ["fail()", S.fail ? "true" : "false"]] : [["Stream", "none open"]]));
      codeLine.innerHTML = "";
      var m = modeStr(); codeLine.appendChild(h("code", tSel.value + " f(\"" + fname.value + "\"" + (m.length ? ", " + m.map(function (f) { return "ios::" + f; }).join(" | ") : "") + ");"));
    }
    ap(el, LT.row(LT.field("Stream", tSel), LT.field("File name", fname)),
      h("div.lt-acts", ["in", "out", "app", "trunc", "ate", "binary"].map(function (f) { return h("label", { style: { "font-size": ".82rem" } }, flags[f], " ios::" + f); })),
      LT.row(codeLine, LT.btn("Open", open, "primary"), LT.btn("Close", function () { if (S && S.open) { S.open = false; say("f.close();", "data is saved and the file is released"); } else say("f.close();", "nothing open"); draw(); }, "ghost")),
      LT.row(LT.field("Text", text), LT.btn("f << text", function () { var s = text.value; if (s.length > 40) return say("f << ...", "keep it under 40 characters"); write(s, "\"" + s + "\""); }), LT.btn("f << endl", function () { write("\n", "endl"); }),
        LT.btn("getline(f, line)", readLine), LT.btn("f >> word", readWord)),
      LT.row(LT.field("Byte", seekN), LT.btn("f.seekg(byte)", seek), LT.btn("f.tellg()", function () { say("f.tellg();", !S || !S.open || S.fail ? "returns -1 (stream failed or closed)" : "returns " + S.pos); draw(); }), LT.btn("f.clear()", function () { if (S) { S.fail = S.eof = false; say("f.clear();", "error flags reset"); } draw(); }, "ghost"),
        LT.btn("Reset files", function () { files = JSON.parse(JSON.stringify(cfg.files || {})); S = null; log = []; con.textContent = ""; draw(); }, "ghost")),
      stat, view, h("p.lt-note", "What each call did"), con);
    draw();
  });

  /* =====================================================================
     seekview: fixed-size binary records, seekg/seekp/tellg on a byte view
     ===================================================================== */
  function encRec(r, L) {
    var buf = new ArrayBuffer(L.size), dv = new DataView(buf), u = new Uint8Array(buf), kinds = new Array(L.size).fill("pad");
    L.mem.forEach(function (m, i) {
      for (var k = 0; k < m.sz; k++) kinds[m.off + k] = "k" + i;
      var v = r[i];
      if (m.t === "int") dv.setInt32(m.off, v, true);
      else if (m.t === "double") dv.setFloat64(m.off, v, true);
      else if (m.t === "float") dv.setFloat32(m.off, v, true);
      else for (var c = 0; c < m.sz - 1 && c < v.length; c++) u[m.off + c] = v.charCodeAt(c) & 127;
    });
    return { u: u, kinds: kinds };
  }
  LT.register("seekview", function (el, cfg) {
    var L = layoutOf(cfg.fields || "int productID\nchar productName[24]\ndouble price"), recs = JSON.parse(JSON.stringify(cfg.records || [[11, "USB keyboard", 2400], [12, "Optical mouse", 950], [13, "27 inch monitor", 48500]]));
    var R = cfg.name || "Product", idx = LT.input("1", { size: 3, type: "number", min: 0 }), np = LT.input("999.5", { size: 8 }), err = LT.err(), out = h("div"), bytes = h("div"), tbl = h("div"), hi = null, ex = h("div.lt-explain");
    var adds = L.mem.map(function (m) { return LT.input("", { size: m.t === "char" ? 12 : 6, ph: m.n }); });
    var priceI = L.mem.length - 1;
    function fillNext() {
      var last = recs[recs.length - 1] || [];
      L.mem.forEach(function (m, i) { adds[i].value = m.t === "char" ? ("Item " + (recs.length + 1)).slice(0, m.sz - 1) : i === 0 && typeof last[0] === "number" ? String(last[0] + 1) : m.t === "int" ? "1" : "1500"; });
    }
    fillNext();
    function draw() {
      bytes.innerHTML = ""; tbl.innerHTML = "";
      var all = [], kinds = [];
      recs.forEach(function (r) { var e = encRec(r, L); all = all.concat([].slice.call(e.u)); kinds = kinds.concat(e.kinds); });
      for (var row = 0; row < all.length; row += 8) {
        var line = h("div.lt-oo-bytes", h("span", { style: { width: "3.2rem", border: "none" } }, String(row)));
        for (var k = row; k < Math.min(row + 8, all.length); k++) line.appendChild(h("span." + kinds[k] + (hi && k >= hi[0] && k < hi[1] ? ".cur" : ""), { title: "byte " + k }, ("0" + all[k].toString(16)).slice(-2)));
        bytes.appendChild(line);
      }
      if (!recs.length) bytes.appendChild(h("p.lt-note", "The file is empty."));
      tbl.appendChild(LT.table(["Record", "Starts at byte"].concat(L.mem.map(function (m) { return m.n; })), recs.map(function (r, i) { return [i, i + " × " + L.size + " = " + i * L.size].concat(r.map(function (x) { return esc(String(x)); })); })));
    }
    function getI() { var i = +idx.value; if (!/^\d+$/.test(idx.value.trim())) { setErr(err, "Type a record number: 0, 1, 2 ..."); return null; } return i; }
    function read() {
      setErr(err); var i = getI(); if (i == null) return;
      var off = i * L.size; out.innerHTML = "";
      if (i >= recs.length) { hi = null; draw(); out.appendChild(h("p.lt-badc", "seekg(" + off + ") is at or past the end (the file has " + recs.length * L.size + " bytes). read() gets nothing: eofbit and failbit are set.")); return; }
      hi = [off, off + L.size]; draw();
      ap(out, codeBox(["in.seekg(" + i + " * sizeof(" + R + "));   // byte " + off, "in.read((char*)&p, sizeof(" + R + "));", "// in.tellg() is now " + (off + L.size)]), h("p", { html: "Record " + i + ": <b>" + recs[i].map(function (x) { return esc(String(x)); }).join(", ") + "</b>" }));
      ex.textContent = "Every record is exactly " + L.size + " bytes, so record " + i + " starts at " + i + " × " + L.size + " = " + off + ". No need to read the ones before it.";
    }
    function update() {
      setErr(err); var i = getI(); if (i == null) return;
      var v = +np.value; if (!/^-?\d+(\.\d+)?$/.test(np.value.trim())) return setErr(err, "Type a number for the new " + L.mem[priceI].n + ".");
      if (i >= recs.length) return setErr(err, "There is no record " + i + ".");
      var m = L.mem[priceI], off = i * L.size + m.off; recs[i][priceI] = v; hi = [off, off + m.sz]; draw();
      out.innerHTML = ""; out.appendChild(codeBox(["f.seekp(" + i + " * sizeof(" + R + ") + " + m.off + ");   // byte " + off + ": where " + m.n + " sits inside record " + i, "f.write((char*)&newValue, sizeof(" + m.t + "));      // overwrite " + m.sz + " bytes only"]));
      ex.textContent = "Only the " + m.sz + " bytes of " + m.n + " changed. The rest of the file was not rewritten.";
    }
    function size() { setErr(err); hi = null; draw(); var n = recs.length * L.size; out.innerHTML = ""; out.appendChild(codeBox(["in.seekg(0, ios::end);", "long bytes = in.tellg();          // " + n, "int count = bytes / sizeof(" + R + ");   // " + n + " / " + L.size + " = " + recs.length])); ex.textContent = "tellg() at the end gives the file size. Dividing by the record size gives the number of records."; }
    function add() {
      setErr(err); var r = [];
      for (var i = 0; i < L.mem.length; i++) {
        var m = L.mem[i], s = adds[i].value.trim();
        if (m.t === "char") { if (!s || s.length >= m.sz || /[^\x20-\x7e]/.test(s)) return setErr(err, m.n + " needs 1 to " + (m.sz - 1) + " plain characters (one byte is kept for the closing \\0)."); r.push(s); }
        else { if (!/^-?\d{1,9}(\.\d+)?$/.test(s) || (m.t === "int" && /\./.test(s))) return setErr(err, m.n + " needs " + (m.t === "int" ? "a whole number." : "a number.")); r.push(+s); }
      }
      if (recs.length >= 8) return setErr(err, "Eight records are plenty here.");
      recs.push(r); hi = [(recs.length - 1) * L.size, recs.length * L.size]; draw(); fillNext();
      out.innerHTML = ""; out.appendChild(codeBox(["ofstream out(\"products.dat\", ios::binary | ios::app);", "out.write((char*)&p, sizeof(" + R + "));   // " + L.size + " bytes added at the end"])); ex.textContent = "The new record is appended as " + L.size + " raw bytes.";
    }
    ap(el, LT.stats([["sizeof(" + R + ")", L.size + " bytes"]].concat(L.mem.map(function (m) { return [m.n, "bytes " + m.off + " to " + (m.off + m.sz - 1)]; }))),
      LT.row(LT.field("Record number", idx), LT.btn("seekg and read", read, "primary"), LT.field("New " + L.mem[priceI].n, np), LT.btn("seekp and update", update), LT.btn("File size with tellg", size, "ghost")),
      LT.row.apply(null, adds.map(function (a, i) { return LT.field(L.mem[i].n, a); }).concat([LT.btn("Append record", add)])), err, ex, out,
      h("p.lt-note", "Bytes of the file in hex, 8 per row (offset on the left). Colours: " + L.mem.map(function (m) { return m.n; }).join(", ") + "; dashed cells are padding."), bytes, tbl);
    draw();
  });

  /* =====================================================================
     stl: containers with drawn state, return values and cost of each operation
     ===================================================================== */
  var STLOPS = {
    vector: [["push_back(x)", "x", "amortised O(1)"], ["pop_back()", "", "O(1)"], ["insert(begin()+i, x)", "ix", "O(n): later elements shift right"], ["erase(begin()+i)", "i", "O(n): later elements shift left"], ["at(i)", "i", "O(1), checks the index"], ["v[i]", "i", "O(1), no check"], ["sort(begin(), end())", "", "O(n log n)"], ["reverse(begin(), end())", "", "O(n)"], ["find(begin(), end(), x)", "x", "O(n): looks at each element"], ["count(begin(), end(), x)", "x", "O(n)"], ["clear()", "", "O(n)"]],
    list: [["push_back(x)", "x", "O(1)"], ["push_front(x)", "x", "O(1)"], ["pop_front()", "", "O(1)"], ["pop_back()", "", "O(1)"], ["insert(it, x)", "ix", "O(1) once the iterator is there, but walking to position i is O(n)"], ["remove(x)", "x", "O(n)"], ["sort()", "", "O(n log n), list has its own sort"], ["reverse()", "", "O(n)"]],
    set: [["insert(x)", "x", "O(log n), kept sorted"], ["erase(x)", "x", "O(log n)"], ["find(x)", "x", "O(log n)"], ["count(x)", "x", "O(log n), 0 or 1"]],
    map: [["m[k] = v", "kv", "O(log n), adds or replaces"], ["insert({k, v})", "kv", "O(log n), does not replace"], ["m.at(k)", "k", "O(log n), throws if missing"], ["m[k] (just read)", "k", "O(log n), adds the key if missing!"], ["erase(k)", "k", "O(log n)"], ["find(k)", "k", "O(log n)"]],
    stack: [["push(x)", "x", "O(1)"], ["pop()", "", "O(1)"], ["top()", "", "O(1)"], ["empty()", "", "O(1)"]],
    queue: [["push(x)", "x", "O(1), joins at the back"], ["pop()", "", "O(1), leaves from the front"], ["front()", "", "O(1)"], ["back()", "", "O(1)"]],
    priority_queue: [["push(x)", "x", "O(log n)"], ["pop()", "", "O(log n), removes the largest"], ["top()", "", "O(1), the largest"]]
  };
  LT.register("stl", function (el, cfg) {
    var names = cfg.containers || Object.keys(STLOPS), C = names[0], st = {}, log = [];
    names.forEach(function (n) { st[n] = n === "map" ? [[101, "Ali"], [205, "Sara"]] : (cfg.start || [40, 10, 30]).slice(); });
    if (st.set) st.set = st.set.slice().sort(function (a, b) { return a - b; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var cSel = LT.select(names.map(function (n) { return [n, n === "map" ? "map<int, string>" : n + "<int>"]; }), C, function () { C = cSel.value; ops(); draw(); }, "Container");
    var xIn = LT.input("20", { size: 5 }), iIn = LT.input("1", { size: 3 }), vIn = LT.input("Hamza", { size: 8 }), opsEl = h("div.lt-acts"), pic = h("div"), con = LT.out(), err = LT.err();
    function num(inp, what) { var s = inp.value.trim(); if (!/^-?\d{1,6}$/.test(s)) { setErr(err, "Type a whole number for " + what + "."); return null; } return +s; }
    function say(s, cost) { log.push(s + (cost ? "   [" + cost + "]" : "")); if (log.length > 7) log.shift(); con.textContent = log.join("\n"); }
    function ops() { opsEl.innerHTML = ""; STLOPS[C].forEach(function (o) { opsEl.appendChild(LT.btn(o[0], function () { act(o); })); }); }
    function act(o) {
      setErr(err); var a = st[C], nm = o[0], need = o[1], x, i, k, v = vIn.value.trim();
      if (/x/.test(need) && (x = num(xIn, "x")) == null) return;
      if (/i/.test(need) && (i = num(iIn, "i")) == null) return;
      if (/k/.test(need)) { if ((k = num(xIn, "the key k")) == null) return; }
      if (/v/.test(need) && (!v || v.length > 12)) return setErr(err, "Type a short value v (1 to 12 characters).");
      var show = nm.replace(/\bx\b/, x).replace(/\bi\b/, i).replace(/\bk\b/, k).replace(/\bv\b/, '"' + v + '"');
      var big = a.length >= 12 && /push|insert|\[k\] =/.test(nm);
      if (big) return setErr(err, "Twelve elements are enough to see the idea. Remove some first.");
      var empty = !a.length, ub = function (what) { say(show + "  → undefined behaviour: " + what + " on an empty container. Check empty() first."); };
      var res = "";
      switch (C + ":" + nm) {
        case "vector:push_back(x)": case "list:push_back(x)": a.push(x); break;
        case "list:push_front(x)": a.unshift(x); break;
        case "vector:pop_back()": case "list:pop_back()": if (empty) return ub("pop_back()"); a.pop(); break;
        case "list:pop_front()": if (empty) return ub("pop_front()"); a.shift(); break;
        case "vector:insert(begin()+i, x)": case "list:insert(it, x)": if (i > a.length || i < 0) return say(show + "  → undefined behaviour: position " + i + " is outside 0.." + a.length); a.splice(i, 0, x); break;
        case "vector:erase(begin()+i)": if (i >= a.length || i < 0) return say(show + "  → undefined behaviour: there is no element " + i); a.splice(i, 1); break;
        case "vector:at(i)": res = i >= 0 && i < a.length ? "returns " + a[i] : "throws std::out_of_range (index " + i + ", size " + a.length + ")"; break;
        case "vector:v[i]": res = i >= 0 && i < a.length ? "returns " + a[i] : "undefined behaviour: [] does not check, it reads whatever memory is there"; break;
        case "vector:sort(begin(), end())": case "list:sort()": a.sort(function (p, q) { return p - q; }); break;
        case "vector:reverse(begin(), end())": case "list:reverse()": a.reverse(); break;
        case "vector:find(begin(), end(), x)": var f = a.indexOf(x); res = f >= 0 ? "iterator to index " + f + " (after " + (f + 1) + " comparisons)" : "end(): not found after " + a.length + " comparisons"; break;
        case "vector:count(begin(), end(), x)": res = "returns " + a.filter(function (y) { return y === x; }).length; break;
        case "vector:clear()": a.length = 0; break;
        case "list:remove(x)": var n0 = a.length; st[C] = a = a.filter(function (y) { return y !== x; }); res = "removed " + (n0 - a.length) + " element(s)"; break;
        case "set:insert(x)": if (a.indexOf(x) >= 0) res = "returns {iterator, false}: " + x + " is already there, sets keep one copy"; else { a.push(x); a.sort(function (p, q) { return p - q; }); res = "returns {iterator, true}"; } break;
        case "set:erase(x)": var j = a.indexOf(x); res = "returns " + (j >= 0 ? 1 : 0); if (j >= 0) a.splice(j, 1); break;
        case "set:find(x)": res = a.indexOf(x) >= 0 ? "iterator to " + x : "end(): not found"; break;
        case "set:count(x)": res = "returns " + (a.indexOf(x) >= 0 ? 1 : 0); break;
        case "map:m[k] = v": var e = a.filter(function (p) { return p[0] === k; })[0]; if (e) { res = "key " + k + " existed: value replaced"; e[1] = v; } else { a.push([k, v]); res = "new key " + k + " added"; } break;
        case "map:insert({k, v})": if (a.some(function (p) { return p[0] === k; })) res = "returns {iterator, false}: key " + k + " exists, nothing changed"; else { a.push([k, v]); res = "returns {iterator, true}"; } break;
        case "map:m.at(k)": var e2 = a.filter(function (p) { return p[0] === k; })[0]; res = e2 ? 'returns "' + e2[1] + '"' : "throws std::out_of_range: no key " + k; break;
        case "map:m[k] (just read)": var e3 = a.filter(function (p) { return p[0] === k; })[0]; if (e3) res = 'returns "' + e3[1] + '"'; else { a.push([k, ""]); res = 'key ' + k + ' was missing, so [] quietly added it with an empty string ""'; } break;
        case "map:erase(k)": var n1 = a.length; st[C] = a = a.filter(function (p) { return p[0] !== k; }); res = "returns " + (n1 - a.length); break;
        case "map:find(k)": res = a.some(function (p) { return p[0] === k; }) ? "iterator to the pair with key " + k : "end(): not found"; break;
        case "stack:push(x)": case "queue:push(x)": case "priority_queue:push(x)": a.push(x); break;
        case "stack:pop()": if (empty) return ub("pop()"); a.pop(); res = "removes the top, returns nothing (read top() first)"; break;
        case "stack:top()": if (empty) return ub("top()"); res = "returns " + a[a.length - 1]; break;
        case "stack:empty()": res = "returns " + (empty ? "true" : "false"); break;
        case "queue:pop()": if (empty) return ub("pop()"); a.shift(); res = "removes the front, returns nothing"; break;
        case "queue:front()": if (empty) return ub("front()"); res = "returns " + a[0]; break;
        case "queue:back()": if (empty) return ub("back()"); res = "returns " + a[a.length - 1]; break;
        case "priority_queue:pop()": if (empty) return ub("pop()"); a.splice(a.indexOf(Math.max.apply(null, a)), 1); res = "removes the largest"; break;
        case "priority_queue:top()": if (empty) return ub("top()"); res = "returns " + Math.max.apply(null, a); break;
      }
      if (C === "map") a.sort(function (p, q) { return p[0] - q[0]; });
      say(show + (res ? "  → " + res : ""), o[2]); draw();
    }
    function draw() {
      var a = st[C]; pic.innerHTML = "";
      var cells = h("div.lt-cells");
      if (C === "map") a.forEach(function (p) { cells.appendChild(h("span.lt-cell", p[0] + " → \"" + p[1] + "\"")); });
      else if (C === "stack") a.slice().reverse().forEach(function (x, j) { cells.appendChild(h("span.lt-cell" + (j ? "" : ".cmp"), String(x), h("small", j ? "" : "top"))); });
      else if (C === "priority_queue") a.slice().sort(function (p, q) { return q - p; }).forEach(function (x, j) { cells.appendChild(h("span.lt-cell" + (j ? "" : ".cmp"), String(x), h("small", j ? "" : "top"))); });
      else a.forEach(function (x, j) { if (C === "list" && j) cells.appendChild(h("span.lt-oo-arrow", "⇄")); cells.appendChild(h("span.lt-cell", String(x), h("small", C === "queue" ? (j === 0 ? "front" : j === a.length - 1 ? "back" : "") : C === "list" || C === "set" ? "" : "[" + j + "]"))); });
      if (!a.length) cells.appendChild(h("span.lt-note", "empty"));
      var note = { vector: "One block of memory. begin() points at [0], end() one past the last element.", list: "Separate nodes linked both ways. No [] access.", set: "Always sorted, no duplicates.", map: "Pairs sorted by key, keys are unique.", stack: "Last in, first out. Only the top is reachable.", queue: "First in, first out.", priority_queue: "Drawn largest first. Inside it is a heap: only the top is in a known place." }[C];
      ap(pic, LT.stats([["size()", a.length]]), cells, LT.note(note));
    }
    ap(el, LT.row(LT.field("Container", cSel), LT.field("x or key k", xIn), LT.field("index i", iIn), LT.field("value v (map)", vIn)), opsEl, err, pic, h("p.lt-note", "Last operations"), con);
    ops(); draw();
  });

  /* =====================================================================
     serial: object to text line / bytes and back
     ===================================================================== */
  LT.register("serial", function (el, cfg) {
    var F = cfg.fields || [["id", "int", 4127], ["name", "string", "Rimsha Kanwal"], ["marks", "double", 88.5]], C = cfg.cls || "Student";
    var ins = F.map(function (f) { return LT.input(String(f[2]), { size: f[1] === "string" ? 16 : 7, on: go }); });
    var dSel = LT.select([[",", "comma , (CSV)"], ["|", "bar |"], ["len", "length + text"]], ",", go, "Text format");
    var txt = LT.out(), bin = h("div"), err = LT.err(), back = h("textarea.lt-mono", { rows: 2, spellcheck: "false", "aria-label": "Line to read back" }), backRes = h("div"), info = h("div");
    function vals() {
      var o = [];
      for (var i = 0; i < F.length; i++) {
        var s = ins[i].value, t = F[i][1];
        if (t === "int" && !/^-?\d{1,9}$/.test(s.trim())) return "Field " + F[i][0] + " needs a whole number.";
        if (t === "double" && !/^-?\d{1,9}(\.\d{1,6})?$/.test(s.trim())) return "Field " + F[i][0] + " needs a number.";
        if (t === "bool" && !/^(true|false|1|0)$/.test(s.trim())) return "Field " + F[i][0] + " needs true or false.";
        if (t === "string" && (s.length > 30 || /[\n\\"]/.test(s))) return "Field " + F[i][0] + ": up to 30 characters, no quotes or backslashes.";
        o.push(t === "string" ? s : t === "bool" ? /^(true|1)$/.test(s.trim()) : +s);
      }
      return o;
    }
    function ser(o, d) {
      if (d === "len") return o.map(function (v, i) { return F[i][1] === "string" ? v.length + " " + v : F[i][1] === "bool" ? (v ? 1 : 0) : F[i][1] === "double" ? g6(v) : v; }).join(" ");
      return o.map(function (v, i) { return F[i][1] === "bool" ? (v ? 1 : 0) : F[i][1] === "double" ? g6(v) : v; }).join(d);
    }
    function des(line, d) {
      var o = [], p = 0, s = line;
      if (d !== "len") {
        var parts = s.split(d);
        if (parts.length !== F.length) return "Expected " + F.length + " fields separated by " + d + " but found " + parts.length + "." + (parts.length > F.length ? " A text field probably contains the separator itself." : "");
        for (var i = 0; i < F.length; i++) { var r = conv(parts[i], F[i][1]); if (r.err) return F[i][0] + ": " + r.err; o.push(r.v); }
        return o;
      }
      for (i = 0; i < F.length; i++) {
        while (s[p] === " ") p++;
        if (F[i][1] === "string") {
          var m = s.slice(p).match(/^(\d+) /); if (!m) return F[i][0] + ": expected a length, then a space, then the text.";
          var n = +m[1]; p += m[0].length; if (p + n > s.length) return F[i][0] + ": the length says " + n + " characters but the line is shorter.";
          o.push(s.substr(p, n)); p += n;
        } else { var w = s.slice(p).match(/^\S+/); if (!w) return "Missing " + F[i][0] + "."; var r2 = conv(w[0], F[i][1]); if (r2.err) return F[i][0] + ": " + r2.err; o.push(r2.v); p += w[0].length; }
      }
      if (s.slice(p).trim()) return "Extra text at the end: " + s.slice(p).trim();
      return o;
    }
    function conv(s, t) {
      s = t === "string" ? s : s.trim();
      if (t === "int") return /^-?\d+$/.test(s) ? { v: +s } : { err: "\"" + s + "\" is not a whole number" };
      if (t === "double") return /^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(s) ? { v: +s } : { err: "\"" + s + "\" is not a number" };
      if (t === "bool") return s === "0" || s === "1" ? { v: s === "1" } : { err: "expected 0 or 1" };
      return { v: s };
    }
    function bytesOf(o) {
      var out = [];
      o.forEach(function (v, i) {
        var t = F[i][1], b;
        if (t === "int") { b = new DataView(new ArrayBuffer(4)); b.setInt32(0, v, true); out.push([F[i][0] + " (int, 4 bytes)", b, i]); }
        else if (t === "double") { b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, v, true); out.push([F[i][0] + " (double, 8 bytes)", b, i]); }
        else if (t === "bool") { b = new DataView(new ArrayBuffer(1)); b.setUint8(0, v ? 1 : 0); out.push([F[i][0] + " (bool, 1 byte)", b, i]); }
        else { b = new DataView(new ArrayBuffer(8)); b.setUint32(0, v.length, true); out.push([F[i][0] + " length (size_t, 8 bytes)", b, i]); var c = new DataView(new ArrayBuffer(v.length)); for (var k = 0; k < v.length; k++) c.setUint8(k, v.charCodeAt(k) & 255); out.push([F[i][0] + " text (" + v.length + " bytes)", c, i]); }
      });
      return out;
    }
    function go() {
      setErr(err); var o = vals(); if (typeof o === "string") { setErr(err, o); return; }
      var d = dSel.value, line = ser(o, d); txt.textContent = line; back.value = line;
      bin.innerHTML = ""; var total = 0, row = h("div.lt-oo-bytes");
      bytesOf(o).forEach(function (p) { for (var k = 0; k < p[1].byteLength; k++) row.appendChild(h("span.k" + (p[2] % 4), { title: p[0] }, ("0" + p[1].getUint8(k).toString(16)).slice(-2))); total += p[1].byteLength; });
      ap(bin, row, LT.note("Fields in order: " + bytesOf(o).map(function (p) { return p[0]; }).join(", ") + ". Total: <b>" + total + " bytes</b>."));
      var wrong = layoutOf(F.map(function (f) { return f[1] + " " + f[0]; }).join("\n"));
      info.innerHTML = ""; info.appendChild(LT.note("Writing the whole object with <code>write((char*)this, sizeof(*this))</code> would store " + wrong.size + " bytes" + (F.some(function (f) { return f[1] === "string"; }) ? ", and each string part would be its internal pointer, not the letters. Read back later, that pointer means nothing." : ". That works here only because there is no string or pointer member.")));
      if (d !== "len" && o.some(function (v, i) { return F[i][1] === "string" && v.indexOf(d) >= 0; })) info.appendChild(h("p.lt-badc", "A text field contains the separator " + d + ". Reading this line back will split it in the wrong place. Try the length + text format."));
      readBack();
    }
    function readBack() {
      backRes.innerHTML = ""; var r = des(back.value, dSel.value);
      if (typeof r === "string") return backRes.appendChild(h("p.lt-badc", "Could not rebuild the object: " + r));
      backRes.appendChild(LT.table(["Member", "Restored value"], r.map(function (v, i) { return [F[i][0], esc(F[i][1] === "string" ? '"' + v + '"' : F[i][1] === "bool" ? String(v) : F[i][1] === "double" ? g6(v) : String(v))]; }), { caption: C + " rebuilt by deserialize()" }));
    }
    back.addEventListener("input", readBack);
    ap(el, h("div.lt-acts", F.map(function (f, i) { return LT.field(f[1] + " " + f[0], ins[i]); })), err, LT.row(LT.field("Text format", dSel)),
      h("p.lt-note", "Text file line written by serialize()"), txt, info, h("p.lt-note", "Binary file bytes (hex), each member written separately"), bin,
      LT.field("Read a line back (edit it to test deserialize())", back), backRes);
    go();
  });

})();
