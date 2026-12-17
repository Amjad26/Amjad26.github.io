/* dsa.js: interactive tools for the Data Structures and Algorithms labs. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  LT.css("dsa", ".dsa-term{background:var(--code-bg,var(--ink));color:var(--paper);font-family:var(--mono);font-size:.82rem;border:1px solid var(--line);border-radius:8px;padding:.6rem .7rem;white-space:pre-wrap;word-break:break-word;min-height:7rem;max-height:20rem;overflow:auto;margin:.4rem 0}" +
    ".dsa-term b{color:var(--teal);font-weight:600}.dsa-term i{color:var(--rose);font-style:normal}.dsa-term em{color:var(--paper-dim);font-style:normal}" +
    ".dsa-m{display:inline-grid;gap:3px;margin:.3rem .6rem .3rem 0;vertical-align:middle}.dsa-m span{min-width:2.2rem;padding:.3rem .35rem;text-align:center;font-family:var(--mono);font-size:.82rem;border:1.5px solid var(--line);border-radius:6px;background:var(--code-bg,var(--ink))}" +
    ".dsa-m span.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)}.dsa-m span.ok{border-color:var(--teal)}.dsa-m span.dim{opacity:.45}" +
    ".dsa-mw{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem}.dsa-mw>b{font-family:var(--mono)}" +
    ".dsa-stk{display:inline-flex;flex-direction:column-reverse;gap:3px;min-width:4.5rem;border:1.5px solid var(--line);border-top:none;padding:4px;border-radius:0 0 8px 8px;vertical-align:bottom;margin:.3rem .6rem .3rem 0}" +
    ".dsa-stk span{font-family:var(--mono);font-size:.8rem;text-align:center;padding:.2rem .3rem;border:1px solid var(--line);border-radius:5px}.dsa-stk span:last-child{border-color:var(--accent)}" +
    ".dsa-q{display:inline-flex;flex-wrap:wrap;gap:3px;align-items:center;font-family:var(--mono);font-size:.8rem}.dsa-q span{padding:.2rem .4rem;border:1px solid var(--line);border-radius:5px}" +
    ".dsa-lbl{font-size:.8rem;color:var(--paper-dim);margin:.4rem 0 .1rem}.dsa-big{font-family:var(--mono);font-size:1.05rem}.dsa-tw svg{max-width:100%}");

  /* ---------- small helpers ---------- */
  function list(s) { return String(s == null ? "" : s).split(/[\s,]+/).filter(Boolean); }
  function nums(s) { var a = list(s), r = []; for (var i = 0; i < a.length; i++) { var v = Number(a[i]); if (!isFinite(v)) return null; r.push(v); } return r; }
  function vals(s) { var a = list(s), n = nums(s); return n || a; }
  function cells(a, cls, labels) {
    return h("div.lt-cells", a.map(function (v, i) {
      var c = cls && cls[i] ? "." + cls[i].split(" ").join(".") : "";
      return h("div.lt-cell" + c, v == null ? "\u00a0" : String(v), h("small", labels ? labels[i] : String(i)));
    }));
  }
  function vbars(a, cls) {
    var mx = Math.max.apply(null, a.map(Math.abs).concat([1]));
    return h("div.lt-vbars", a.map(function (v, i) { return h("i" + (cls && cls[i] ? "." + cls[i] : ""), { style: { height: Math.max(4, Math.abs(v) / mx * 92) + "%" } }, h("span", String(v))); }));
  }
  function stack(items, label) { return h("div", h("div.dsa-lbl", label || "Stack (top at the top)"), h("div.dsa-stk", items.length ? items.map(function (x) { return h("span", String(x)); }) : h("span", { style: { opacity: .5 } }, "empty"))); }
  function queue(items, label) { return h("div", h("div.dsa-lbl", label || "Queue (front on the left)"), h("div.dsa-q", items.length ? items.map(function (x) { return h("span", String(x)); }) : h("em", "empty"))); }
  function mat(m, cls) { // m: 2D array, cls(i,j) -> class
    var c = m[0] ? m[0].length : 0, g = h("div.dsa-m", { style: { "grid-template-columns": "repeat(" + Math.max(1, c) + ",auto)" } });
    m.forEach(function (r, i) { r.forEach(function (v, j) { var k = cls ? cls(i, j) : ""; g.appendChild(h("span" + (k ? "." + k : ""), v == null ? "\u00b7" : String(v))); }); });
    return g;
  }
  function parseMat(s) {
    var rows = String(s).split(/;|\n/).map(function (r) { return r.trim(); }).filter(Boolean).map(nums);
    if (!rows.length || rows.some(function (r) { return !r || !r.length; })) return "Type numbers, with rows split by ; (for example 1 2; 3 4).";
    if (rows.some(function (r) { return r.length !== rows[0].length; })) return "Every row needs the same number of values.";
    return rows;
  }
  function fx(x) { return LT.fmt(x, 4); }
  function txt(el, s) { el.textContent = s || ""; return el; }

  /* ---------- tiny expression parser for f(n): numbers, n, + - * / ^, log, log2, sqrt, implicit multiply ---------- */
  function parseF(src) {
    var s = String(src).replace(/\u00b2/g, "^2").replace(/\u00b3/g, "^3").replace(/\s+/g, ""), i = 0;
    function peek() { return s[i]; }
    function num() { var m = s.slice(i).match(/^\d+(\.\d+)?(e[+-]?\d+)?/i); if (!m) return null; i += m[0].length; var v = +m[0]; return function () { return v; }; }
    function atom() {
      var c = peek(), f;
      if (c === "(") { i++; f = add(); if (s[i] !== ")") throw "Missing )"; i++; return f; }
      if (c === "-") { i++; var u = pow(); return function (n) { return -u(n); }; }
      if (/[\d.]/.test(c || "")) return num();
      var m = s.slice(i).match(/^(log2|log10|log|ln|sqrt|n!|n)/);
      if (!m) throw "I do not understand \"" + s.slice(i, i + 6) + "\"";
      i += m[0].length;
      if (m[0] === "n") return function (n) { return n; };
      if (m[0] === "n!") return function (n) { var r = 1; for (var k = 2; k <= n && r < 1e300; k++) r *= k; return r; };
      var a = s[i] === "(" ? atom() : pow(), fn = { log2: Math.log2, log: Math.log2, ln: Math.log, log10: Math.log10, sqrt: Math.sqrt }[m[0]];
      return function (n) { return fn(a(n)); };
    }
    function pow() { var b = atom(); if (s[i] === "^") { i++; var e = pow(); return function (n) { return Math.pow(b(n), e(n)); }; } return b; }
    function mul() {
      var a = pow();
      for (;;) {
        var c = peek();
        if (c === "*" || c === "/") { i++; var b = pow(); a = (function (a, b, c) { return c === "*" ? function (n) { return a(n) * b(n); } : function (n) { return a(n) / b(n); }; })(a, b, c); }
        else if (c && /[a-z(\d]/.test(c)) { var d = pow(); a = (function (a, b) { return function (n) { return a(n) * b(n); }; })(a, d); }
        else return a;
      }
    }
    function add() {
      var a = mul();
      while (peek() === "+" || peek() === "-") { var c = s[i++], b = mul(); a = (function (a, b, c) { return c === "+" ? function (n) { return a(n) + b(n); } : function (n) { return a(n) - b(n); }; })(a, b, c); }
      return a;
    }
    if (!s) throw "Type a function of n";
    var f = add(); if (i < s.length) throw "Unexpected \"" + s.slice(i) + "\"";
    return f;
  }
  LT._dsaParseF = parseF;

  /* ---------- dsa-cli: a pretend terminal for javac, java, g++ and python3 ---------- */
  var BIN = { "/usr/lib/jvm/jdk-21/bin": ["javac", "java", "jar"], "/usr/bin": ["g++", "python3", "ls", "cat", "echo"], "/bin": ["ls", "cat", "echo"], "/usr/local/bin": [] };
  function strs(code, re) { var out = [], m; re.lastIndex = 0; while ((m = re.exec(code))) out.push(m[1].replace(/\\n/g, "\n").replace(/\\"/g, "\"")); return out; }
  LT.register("dsa-cli", function (el, cfg) {
    var P = cfg.presets || [{ name: "Hello World in Java", path: "/usr/bin:/bin", files: { "HelloWorld.java": "class HelloWorld {\n  public static void main(String[] args) {\n    System.out.println(\"Hello World!\");\n  }\n}" }, cmds: ["javac HelloWorld.java", "java HelloWorld"] }];
    var st, term = h("div.dsa-term", { "aria-live": "polite" }), cmd = LT.input("", { label: "Command", ph: "type a command, for example ls" }), fsel = h("select", { "aria-label": "File" }), ta = h("textarea.lt-mono", { rows: 6, spellcheck: "false", "aria-label": "File contents" }), quick = h("div.lt-row"), pathOut = h("div.lt-note"), err = LT.err();
    cmd.style.minWidth = "14rem";
    function envs(s) { return s.replace(/\$\{?(\w+)\}?/g, function (_, k) { return st.env[k] != null ? st.env[k] : ""; }); }
    function find(c) { var dirs = st.env.PATH.split(":").filter(Boolean); for (var k = 0; k < dirs.length; k++) if ((BIN[dirs[k]] || []).indexOf(c) >= 0) return dirs[k]; return null; }
    function showPath() { pathOut.innerHTML = "PATH = <code>" + LT.esc(st.env.PATH || "(empty)") + "</code>" + (st.env.JAVA_HOME ? " &nbsp; JAVA_HOME = <code>" + LT.esc(st.env.JAVA_HOME) + "</code>" : ""); }
    function files() { var cur = fsel.value; fsel.innerHTML = ""; Object.keys(st.files).forEach(function (f) { fsel.appendChild(h("option", { value: f }, f)); }); if (st.files[cur] != null) fsel.value = cur; ta.value = st.files[fsel.value] || ""; ta.disabled = /\.class$|^[^.]+$/.test(fsel.value); }
    function say(line, cls) { term.appendChild(cls ? h(cls, line + "\n") : document.createTextNode(line + "\n")); term.scrollTop = 1e6; }
    function run(line) {
      line = line.trim(); if (!line) return;
      say("$ " + line, "b");
      var w = envs(line).split(/\s+/), c = w[0];
      if (c === "clear") { term.textContent = ""; return; }
      if (c === "help") return say("Try: ls, cat FILE, echo $PATH, which javac, export PATH=$PATH:/usr/lib/jvm/jdk-21/bin, javac FILE.java, java CLASS, g++ FILE.cpp -o NAME, ./NAME, python3 FILE.py", "em");
      if (c === "export") {
        var m = line.match(/^export\s+(\w+)=(.*)$/); if (!m) return say("usage: export NAME=value", "i");
        st.env[m[1]] = envs(m[2].replace(/^["']|["']$/g, "")); showPath(); return say("(" + m[1] + " is now " + (st.env[m[1]] || "empty") + ")", "em");
      }
      if (/^\.\//.test(c)) {
        var exe = c.slice(2); if (st.files[exe] == null) return say("bash: " + c + ": No such file or directory", "i");
        if (!st.bins[exe]) return say("bash: " + c + ": Permission denied (not a program)", "i");
        st.bins[exe].forEach(function (s) { say(s); }); return;
      }
      if (["javac", "java", "g++", "python3", "ls", "cat", "echo", "which"].indexOf(c) < 0) {
        if (st.bins[c]) return say(c + ": command not found  (the current folder is not on PATH: type ./" + c + ")", "i");
        return say(c + ": command not found", "i");
      }
      var where = c === "which" ? "/usr/bin" : find(c);
      if (!where) return say(c + ": command not found  (no folder on PATH holds " + c + ")", "i");
      var a = w.slice(1);
      if (c === "which") { var r = find(a[0] || ""); return r ? say(r + "/" + a[0]) : say("which: no " + (a[0] || "") + " in (" + st.env.PATH + ")", "i"); }
      if (c === "ls") return say(Object.keys(st.files).join("  ") || "(no files)");
      if (c === "echo") return say(a.join(" "));
      if (c === "cat") return st.files[a[0]] != null ? say(st.files[a[0]]) : say("cat: " + (a[0] || "") + ": No such file or directory", "i");
      if (a[0] === "-version" || a[0] === "--version") return say(c === "javac" ? "javac 21.0.2" : c === "java" ? "java version \"21.0.2\" 2024-01-16 LTS" : c === "g++" ? "g++ (GCC) 13.2.0" : "Python 3.12.1");
      if (c === "javac") {
        var f = a[0]; if (!f) return say("error: no source files", "i");
        if (!/\.java$/.test(f)) return say("error: Class names, '" + f + "', are only accepted if annotation processing is explicitly requested  (add .java)", "i");
        var src = st.files[f]; if (src == null) return say("error: file not found: " + f, "i");
        var cls = strs(src, /class\s+(\w+)/g); if (!cls.length) return say(f + ":1: error: class, interface, enum, or record expected", "i");
        var pub = src.match(/public\s+class\s+(\w+)/); if (pub && pub[1] + ".java" !== f) return say(f + ":1: error: class " + pub[1] + " is public, should be declared in a file named " + pub[1] + ".java\n1 error", "i");
        if (/\bsystem\.out/.test(src)) return say(f + ": error: package system does not exist  (Java is case sensitive: System)", "i");
        if (/System\.out\.println\([^;]*\)\s*\n/.test(src)) return say(f + ": error: ';' expected\n1 error", "i");
        cls.forEach(function (k) { st.files[k + ".class"] = "(bytecode for " + k + ")"; st.main[k] = /static\s+void\s+main/.test(src) ? strs(src, /System\.out\.println\("((?:[^"\\]|\\.)*)"\)/g) : null; });
        files(); return say("(no message means it compiled: created " + cls.map(function (k) { return k + ".class"; }).join(", ") + ")", "em");
      }
      if (c === "java") {
        var k = a[0]; if (!k) return say("Usage: java [options] <mainclass> [args...]", "i");
        if (/\.(class|java)$/.test(k) && !/\.java$/.test(k)) return say("Error: Could not find or load main class " + k + "\nCaused by: java.lang.ClassNotFoundException: " + k + "  (leave off .class)", "i");
        if (/\.java$/.test(k)) { var sc = st.files[k]; if (sc == null) return say("error: file not found: " + k, "i"); strs(sc, /System\.out\.println\("((?:[^"\\]|\\.)*)"\)/g).forEach(function (s) { say(s); }); return say("(java ran the source file directly without making a .class file)", "em"); }
        if (st.files[k + ".class"] == null) return say("Error: Could not find or load main class " + k + "\nCaused by: java.lang.ClassNotFoundException: " + k + "  (compile it first with javac)", "i");
        if (!st.main[k]) return say("Error: Main method not found in class " + k + ", please define the main method as:\n   public static void main(String[] args)", "i");
        st.main[k].forEach(function (s) { say(s); }); return;
      }
      if (c === "g++") {
        var srcF = a.filter(function (x) { return /\.(cpp|cc)$/.test(x); })[0], oi = a.indexOf("-o"), out = oi >= 0 ? a[oi + 1] : "a.out";
        if (!srcF) return say("g++: fatal error: no input files", "i");
        var cs = st.files[srcF]; if (cs == null) return say("g++: error: " + srcF + ": No such file or directory", "i");
        if (/cout/.test(cs) && !/#include\s*<iostream>/.test(cs)) return say(srcF + ": error: 'cout' was not declared in this scope  (add #include <iostream>)", "i");
        if (/[^:]cout/.test(cs) && !/using\s+namespace\s+std/.test(cs) && !/std::cout/.test(cs)) return say(srcF + ": error: 'cout' was not declared in this scope; did you mean 'std::cout'?", "i");
        if (!/int\s+main\s*\(/.test(cs)) return say("undefined reference to `main'\ncollect2: error: ld returned 1 exit status", "i");
        st.files[out] = "(program)"; st.bins[out] = strs(cs, /cout\s*<<\s*"((?:[^"\\]|\\.)*)"/g); files();
        return say("(no message means it worked: created the program " + out + ")", "em");
      }
      if (c === "python3") {
        var pf = a[0]; if (!pf) return say("Python 3.12.1 (the interactive prompt is not part of this demo: give a file name)", "em");
        var ps = st.files[pf]; if (ps == null) return say("python3: can't open file '" + pf + "': [Errno 2] No such file or directory", "i");
        if (/^\s*print\s+"/m.test(ps)) return say("  File \"" + pf + "\", line 1\nSyntaxError: Missing parentheses in call to 'print'. Did you mean print(...)?", "i");
        strs(ps, /print\(\s*["']((?:[^"'\\]|\\.)*)["']\s*\)/g).forEach(function (s) { say(s); }); return;
      }
    }
    function load(p) {
      st = { env: { PATH: p.path != null ? p.path : "/usr/bin:/bin", JAVA_HOME: p.home || "" }, files: {}, bins: {}, main: {} };
      Object.keys(p.files || {}).forEach(function (f) { st.files[f] = p.files[f]; });
      term.textContent = ""; say("Ready. Type help to see the commands this demo knows.", "em");
      quick.innerHTML = ""; (p.cmds || []).forEach(function (c) { quick.appendChild(LT.btn(c, function () { run(c); })); });
      files(); showPath();
    }
    ta.addEventListener("input", function () { if (!ta.disabled) st.files[fsel.value] = ta.value; });
    fsel.addEventListener("change", files);
    cmd.addEventListener("keydown", function (e) { if (e.key === "Enter") { run(cmd.value); cmd.value = ""; } });
    var ps = LT.select(P.map(function (p, k) { return [k, p.name]; }), 0, function () { load(P[+ps.value]); }, "Example");
    el.append(LT.row(LT.field("Example", ps)), pathOut, h("div.lt-split", h("div", LT.field("File", fsel), ta), h("div", h("div.dsa-lbl", "Quick commands"), quick, LT.row(cmd, LT.btn("Run", function () { run(cmd.value); cmd.value = ""; }, "primary")), term)), err);
    load(P[0]);
  });

  /* ---------- dsa-count: count how many times each line runs ---------- */
  function rounds(n, f) { var r = 0, guard = 0; for (var i = f.s(n); f.t(i, n) && guard < 1e6; i = f.u(i), guard++) r++; return r; }
  var CNT = {
    single: { name: "Simple loop (Task 1)", lines: ["for (i = 0; i <= n; i++)", "    m = 5;"], tags: ["test: n + 2", "body: n + 1"],
      sim: function (n) { var t = 0, b = 0; for (var i = 0; ; i++) { t++; if (!(i <= n)) break; b++; } return [t, b]; }, T: "2n + 3", f: function (n) { return 2 * n + 3; }, O: "O(n)", it: { s: function () { return 0; }, t: function (i, n) { return i <= n; }, u: function (i) { return i + 1; } } },
    nested: { name: "Nested loops (Task 2)", lines: ["sum = 0;", "for (i = 0; i < n; i++)", "    for (j = 0; j < n; j++)", "        sum++;"], tags: ["1", "n + 1", "n(n + 1)", "n\u00b2"],
      sim: function (n) { var c = [1, 0, 0, 0]; for (var i = 0; ; i++) { c[1]++; if (!(i < n)) break; for (var j = 0; ; j++) { c[2]++; if (!(j < n)) break; c[3]++; } } return c; }, T: "2n\u00b2 + 2n + 2", f: function (n) { return 2 * n * n + 2 * n + 2; }, O: "O(n\u00b2)", it: { s: function () { return 0; }, t: function (i, n) { return i < n; }, u: function (i) { return i + 1; } } },
    double: { name: "Doubling loop (Task 3)", lines: ["i = 1, count++;", "i <= n   (test, not counted)", "    count++;   (body)", "i = i * 2, count++;"], tags: ["1", "-", "R", "R"], skip: [1],
      sim: function (n) { var c = [1, 0, 0, 0]; for (var i = 1; ; i *= 2) { c[1]++; if (!(i <= n)) break; c[2]++; c[3]++; } return c; }, T: "2(\u230alog\u2082 n\u230b + 1) + 1", f: function (n) { return n < 1 ? 1 : 2 * (Math.floor(Math.log2(n) + 1e-9) + 1) + 1; }, O: "O(log n)", it: { s: function () { return 1; }, t: function (i, n) { return i <= n; }, u: function (i) { return i * 2; } } },
    const15: { name: "Fixed 15 rounds (Task 4a)", lines: ["sum = 0;", "for (int i = 1; i <= 15; i++)", "    sum++;"], tags: ["1", "16", "15"],
      sim: function () { var c = [1, 0, 0]; for (var i = 1; ; i++) { c[1]++; if (!(i <= 15)) break; c[2]++; } return c; }, T: "32", f: function () { return 32; }, O: "O(1)", it: { s: function () { return 1; }, t: function (i) { return i <= 15; }, u: function (i) { return i + 1; } } },
    halve: { name: "Halving loop (Task 4b)", lines: ["sum = 0;", "for (int i = n; i >= 1; i = i / 2)", "    sum++;"], tags: ["1", "R + 1", "R"],
      sim: function (n) { var c = [1, 0, 0]; for (var i = n; ; i = Math.floor(i / 2)) { c[1]++; if (!(i >= 1)) break; c[2]++; } return c; }, T: "2(\u230alog\u2082 n\u230b + 1) + 2", f: function (n) { return n < 1 ? 2 : 2 * (Math.floor(Math.log2(n) + 1e-9) + 1) + 2; }, O: "O(log n)", it: { s: function (n) { return n; }, t: function (i) { return i >= 1; }, u: function (i) { return Math.floor(i / 2); } } }
  };
  LT._dsaCount = CNT;
  LT.register("dsa-count", function (el, cfg) {
    var ks = cfg.presets || Object.keys(CNT), key = cfg.preset || ks[0], n = cfg.n || 12, res = h("div"), err = LT.err();
    var sel = LT.select(ks.map(function (k) { return [k, CNT[k].name]; }), key, function () { key = sel.value; draw(); }, "Code");
    var ni = LT.input(n, { type: "number", min: 0, max: 100000, label: "n", on: function () { draw(); } }); ni.style.width = "7rem";
    function draw() {
      var P = CNT[key], v = Math.floor(+ni.value);
      res.innerHTML = ""; txt(err);
      if (!isFinite(v) || v < 0 || v > 100000) return txt(err, "Pick n between 0 and 100000.");
      var c = P.sim(v), tot = 0;
      c.forEach(function (x, k) { if (!P.skip || P.skip.indexOf(k) < 0) tot += x; });
      var R = rounds(v, P.it);
      res.append(LT.table(["Line", "Times (formula)", "Times (counted)"], P.lines.map(function (l, k) { return ["<code>" + LT.esc(l) + "</code>", P.tags[k], P.skip && P.skip.indexOf(k) >= 0 ? "(" + c[k] + ", not counted)" : c[k]]; })),
        LT.stats([["rounds of the loop", R], ["counted total", tot], ["T(n) = " + P.T, P.f(v)], ["growth", P.O]]),
        h("p.lt-explain", { html: tot === P.f(v) ? "The count matches T(n) for n = " + v + "." : "The count and T(n) differ for n = " + v + ": check the formula." }));
      var vals = [], i = P.it.s(v), g = 0;
      for (; P.it.t(i, v) && g < 16; i = P.it.u(i), g++) vals.push(i);
      if (vals.length) res.append(h("div.dsa-lbl", "Loop counter value in each round" + (R > 16 ? " (first 16)" : "")), cells(vals, null, vals.map(function (_, k) { return "r" + (k + 1); })));
      var pts = [], top = Math.max(10, Math.min(64, v * 2 || 10));
      for (var m = 1; m <= top; m++) pts.push([m, P.f(m)]);
      res.append(LT.chart([{ name: "T(n)", pts: pts }], { xl: "n", yl: "lines run", marks: [v <= top ? v : top] }));
    }
    el.append(LT.row(LT.field("Code", sel), LT.field("n", ni)), err, res);
    draw();
  });

  /* ---------- dsa-growth: compare growth rates, time on a machine, and check Theta by definition ---------- */
  var GF = [["1", function () { return 1; }], ["log n", function (n) { return Math.log2(n); }], ["n", function (n) { return n; }], ["n log n", function (n) { return n * Math.log2(n); }], ["n\u00b2", function (n) { return n * n; }], ["n\u00b3", function (n) { return n * n * n; }], ["2\u207f", function (n) { return Math.pow(2, n); }], ["n!", function (n) { var r = 1; for (var k = 2; k <= n; k++) r *= k; return r; }]];
  function big(x) { return !isFinite(x) ? "too big" : Math.abs(x) >= 1e7 ? x.toExponential(3).replace("e+", " \u00d7 10^") : LT.fmt(x, 6); }
  LT.register("dsa-growth", function (el, cfg) {
    var err = LT.err(), res = h("div");
    if (cfg.mode === "theta") {
      var fi = LT.input(cfg.f || "15n^2 + n", { label: "f(n)" }), gi = LT.input(cfg.g || "n^2", { label: "g(n)" });
      var c1 = LT.input(cfg.c1 != null ? cfg.c1 : 15, { type: "number", step: "any", label: "c1" }), c2 = LT.input(cfg.c2 != null ? cfg.c2 : 16, { type: "number", step: "any", label: "c2" }), n0 = LT.input(cfg.n0 || 1, { type: "number", min: 1, label: "n0" });
      [c1, c2, n0].forEach(function (x) { x.style.width = "5.5rem"; });
      var go = function () {
        res.innerHTML = ""; txt(err);
        var f, g; try { f = parseF(fi.value); g = parseF(gi.value); } catch (e) { return txt(err, String(e)); }
        var a = +c1.value, b = +c2.value, s = Math.floor(+n0.value);
        if (!(a > 0) || !(b > 0) || !(s >= 1)) return txt(err, "c1 and c2 must be positive and n0 at least 1.");
        var ns = []; for (var k = 0; k < 10; k++) ns.push(s + k); [15, 20, 50, 100, 1000, 100000].forEach(function (x) { if (x > s + 9) ns.push(x); });
        var lowBad = null, upBad = null;
        var rows = ns.map(function (n) { var F = f(n), G = g(n), lo = a * G <= F + 1e-9 * Math.abs(F), up = F <= b * G + 1e-9 * Math.abs(F); if (!lo && lowBad == null) lowBad = n; if (!up && upBad == null) upBad = n; return [n, big(a * G), big(F), big(b * G), lo ? "<span class=lt-good>yes</span>" : "<span class=lt-badc>no</span>", up ? "<span class=lt-good>yes</span>" : "<span class=lt-badc>no</span>"]; });
        var r1 = f(1e6) / g(1e6), r2 = f(1e7) / g(1e7), lim = Math.abs(r2) < 1e-3 || r2 < r1 * 0.5 ? 0 : r2 > r1 * 1.5 ? Infinity : r2;
        var msg = lowBad == null && upBad == null ? "Both bounds hold for every n tested, so these constants support f(n) = \u0398(g(n))." : (lowBad != null ? "The lower bound c1\u00b7g(n) \u2264 f(n) fails at n = " + lowBad + ". " : "") + (upBad != null ? "The upper bound f(n) \u2264 c2\u00b7g(n) fails at n = " + upBad + ". " : "");
        msg += lim === 0 ? " For large n, f(n)/g(n) shrinks toward 0, so no positive c1 can work: f is O(g) but not \u0398(g)." : lim === Infinity ? " For large n, f(n)/g(n) keeps growing, so no c2 can work: f is \u03a9(g) but not \u0398(g)." : " For large n, f(n)/g(n) settles near " + LT.fmt(lim, 4) + ", so \u0398 holds with c1 a bit below and c2 a bit above that.";
        res.append(LT.table(["n", "c1\u00b7g(n)", "f(n)", "c2\u00b7g(n)", "lower ok", "upper ok"], rows), h("p.lt-explain", msg));
        var pts = function (fn) { var p = []; for (var n = s; n <= s + 19; n++) p.push([n, fn(n)]); return p; };
        res.append(LT.chart([{ name: "c1\u00b7g(n)", pts: pts(function (n) { return a * g(n); }) }, { name: "f(n)", pts: pts(f) }, { name: "c2\u00b7g(n)", pts: pts(function (n) { return b * g(n); }) }], { xl: "n" }));
      };
      [fi, gi, c1, c2, n0].forEach(function (x) { x.addEventListener("change", go); });
      el.append(LT.row(LT.field("f(n)", fi), LT.field("g(n)", gi)), LT.row(LT.field("c1", c1), LT.field("c2", c2), LT.field("n0", n0), LT.btn("Check", go, "primary")), err, res);
      return go();
    }
    var on = {}, top = cfg.n || 16, logy = !!cfg.log;
    (cfg.funcs || ["log n", "n", "n log n", "n\u00b2", "2\u207f"]).forEach(function (k) { on[k] = 1; });
    var boxes = h("div.lt-row", GF.map(function (g) { var b = h("input", { type: "checkbox", checked: !!on[g[0]], onchange: function () { on[g[0]] = b.checked ? 1 : 0; draw(); } }); return h("label", b, " " + g[0]); }));
    var lg = h("input", { type: "checkbox", checked: logy, onchange: function () { logy = lg.checked; draw(); } });
    var sl = LT.slider("largest n", 2, 64, 1, top, function (v) { top = v; draw(); });
    function draw() {
      res.innerHTML = "";
      var ser = GF.filter(function (g) { return on[g[0]]; }).map(function (g, k) { var p = []; for (var n = 1; n <= top; n++) { var y = g[1](n); p.push([n, logy ? Math.log10(Math.max(y, 1e-9)) : y]); } return { name: g[0], pts: p, cls: "s" + (k % 4) }; });
      if (!ser.length) return res.append(LT.note("Tick at least one function."));
      res.append(LT.chart(ser, { xl: "n", yl: logy ? "log10 of steps" : "steps" }));
      var rows = GF.filter(function (g) { return on[g[0]]; }).map(function (g) { return [g[0], big(g[1](top)), big(g[1](top) / 1e9) + " s"]; });
      res.append(LT.table(["f(n)", "steps at n = " + top, "time at 10\u2079 steps/s"], rows));
    }
    var ei = LT.input(cfg.expr || "n^2 log2 n", { label: "Steps" }), nn = LT.input(cfg.at || "1e7", { label: "n" }), sp = LT.input(cfg.speed || "1e10", { label: "Speed" }), tout = h("div");
    function time() {
      tout.innerHTML = "";
      var f; try { f = parseF(ei.value); } catch (e) { return tout.append(h("p.lt-errmsg", String(e))); }
      var n = Number(nn.value), s = Number(sp.value);
      if (!(n > 0) || !(s > 0)) return tout.append(h("p.lt-errmsg", "n and the speed must be positive numbers (1e7 means 10 million)."));
      var steps = f(n), sec = steps / s;
      tout.append(LT.stats([["steps", big(steps)], ["seconds", big(sec)], ["minutes", big(sec / 60)], ["hours", big(sec / 3600)], ["days", big(sec / 86400)]]));
    }
    [ei, nn, sp].forEach(function (x) { x.addEventListener("change", time); });
    el.append(boxes, LT.row(sl, h("label", lg, " log scale")), res, h("h4", "How long on a real machine?"), LT.row(LT.field("Steps f(n)", ei), LT.field("n", nn), LT.field("Steps per second", sp), LT.btn("Work it out", time, "primary")), tout, err);
    draw(); time();
  });

  /* ---------- dsa-addr: address of an array element ---------- */
  LT.register("dsa-addr", function (el, cfg) {
    var P = cfg.presets || [{ name: "1D", dim: 1, base: "1000", radix: 10, size: 4, n: 10, i: 3 }], err = LT.err(), res = h("div");
    var dim = LT.select([["1", "1D array"], ["2", "2D array"]], 1, draw, "Dimensions"), base = LT.input("", { label: "Base address", on: draw }), bin = h("input", { type: "checkbox", onchange: draw });
    var sz = LT.input(1, { type: "number", min: 1, label: "Element size", on: draw }), N = LT.input(10, { type: "number", min: 1, label: "Elements", on: draw }), R = LT.input(3, { type: "number", min: 1, label: "Rows", on: draw }), C = LT.input(4, { type: "number", min: 1, label: "Columns", on: draw });
    var ord = LT.select([["row", "Row major"], ["col", "Column major"]], "row", draw, "Order"), I = LT.input(0, { type: "number", label: "i", on: draw }), J = LT.input(0, { type: "number", label: "j", on: draw });
    [sz, N, R, C, I, J].forEach(function (x) { x.style.width = "5rem"; }); base.style.width = "8rem";
    var fI = LT.field("Index i", I), fJ = LT.field("Column j", J), r2 = h("div.lt-row", LT.field("Rows", R), LT.field("Columns", C), LT.field("Order", ord)), r1 = h("div.lt-row", LT.field("Elements", N)), r3 = h("div.lt-row", fI, fJ);
    function set(p) { dim.value = String(p.dim || 1); base.value = p.base; bin.checked = p.radix === 2; sz.value = p.size || 1; N.value = p.n || 10; R.value = p.rows || 3; C.value = p.cols || 4; ord.value = p.order || "row"; I.value = p.i || 0; J.value = p.j || 0; draw(); }
    function draw() {
      res.innerHTML = ""; txt(err);
      var two = dim.value === "2"; r2.style.display = two ? "" : "none"; r1.style.display = two ? "none" : "";
      fI.firstChild.textContent = two ? "Row i" : "Index i"; fJ.style.display = two ? "" : "none";
      var bs = String(base.value).trim(), b = bin.checked ? (/^[01]+$/.test(bs) ? parseInt(bs, 2) : NaN) : Number(bs);
      if (!isFinite(b) || bs === "") return txt(err, bin.checked ? "A binary base may only use the digits 0 and 1." : "Type the base address as a whole number.");
      var w = +sz.value, i = Math.floor(+I.value), j = Math.floor(+J.value), bt = bin.checked ? bs + "\u2082 = " + b : String(b);
      if (!(w >= 1)) return txt(err, "The element size must be at least 1.");
      if (!two) {
        var n = Math.floor(+N.value);
        if (!(n >= 1) || n > 100000) return txt(err, "The array needs between 1 and 100000 elements.");
        if (i < 0 || i >= n) return res.append(h("p.lt-explain", { html: "<b>Out of range.</b> The valid indexes are 0 to " + (n - 1) + ", so arr[" + i + "] has no address inside the array." }));
        var ad = b + i * w;
        res.append(h("p.dsa-big", { html: "address(arr[" + i + "]) = base + i \u00d7 size = " + bt + " + " + i + " \u00d7 " + w + " = <b>" + ad + "</b>" }));
        var lo = Math.max(0, i - 4), hi = Math.min(n - 1, lo + 9), a = [], cl = [], lb = [];
        for (var k = lo; k <= hi; k++) { a.push("[" + k + "]"); cl.push(k === i ? "swap" : ""); lb.push(String(b + k * w)); }
        return res.append(h("div.dsa-lbl", "Memory near the element (address under each cell)"), cells(a, cl, lb));
      }
      var rr = Math.floor(+R.value), cc = Math.floor(+C.value), rm = ord.value === "row";
      if (!(rr >= 1 && cc >= 1) || rr * cc > 100000) return txt(err, "Rows and columns must be at least 1.");
      if (i < 0 || i >= rr || j < 0 || j >= cc) return res.append(h("p.lt-explain", { html: "<b>Out of range.</b> Rows go from 0 to " + (rr - 1) + " and columns from 0 to " + (cc - 1) + ", so arr[" + i + "][" + j + "] is not in the array." }));
      var off = rm ? i * cc + j : j * rr + i;
      res.append(h("p.dsa-big", { html: (rm ? "row major: base + (i \u00d7 columns + j) \u00d7 size = " + bt + " + (" + i + " \u00d7 " + cc + " + " + j + ") \u00d7 " + w : "column major: base + (j \u00d7 rows + i) \u00d7 size = " + bt + " + (" + j + " \u00d7 " + rr + " + " + i + ") \u00d7 " + w) + " = <b>" + (b + off * w) + "</b>" }));
      if (rr <= 12 && cc <= 12) {
        var m = []; for (var x = 0; x < rr; x++) { m.push([]); for (var y = 0; y < cc; y++) m[x].push(rm ? x * cc + y : y * rr + x); }
        res.append(h("div.dsa-lbl", "Offset of every element (the order it is stored in)"), mat(m, function (x, y) { return x === i && y === j ? "on" : (rm ? x === i && y < j : y === j && x < i) ? "ok" : ""; }));
      }
    }
    var ps = LT.select(P.map(function (p, k) { return [k, p.name]; }), 0, function () { set(P[+ps.value]); }, "Example");
    el.append(LT.row(LT.field("Example", ps)), LT.row(LT.field("Array", dim), LT.field("Base address", base), h("label", bin, " base is binary"), LT.field("Element size", sz)), r1, r2, r3, err, res);
    set(P[0]);
  });

  /* ---------- sorting engine: every algorithm records frames ---------- */
  var SORTS = { bubble: "Bubble sort", selection: "Selection sort", insertion: "Insertion sort", quick: "Quick sort (middle pivot)", merge: "Merge sort", heap: "Heap sort", radix: "Radix sort (LSD, 10 queues)", tree: "Tree sort (BST)" };
  function sortRun(algo, a0, desc, rec) {
    var a = a0.slice(), n = a.length, fr = [], cmp = 0, mov = 0, done = {};
    function lt(x, y) { return desc ? x > y : x < y; }
    function F(cl, m, x) { if (!rec) return; var c = {}; Object.keys(done).forEach(function (k) { c[k] = "done"; }); Object.keys(cl || {}).forEach(function (k) { c[k] = cl[k]; }); fr.push({ a: a.slice(), c: c, m: m, cmp: cmp, mov: mov, x: x }); }
    function sw(i, j) { var t = a[i]; a[i] = a[j]; a[j] = t; mov++; }
    function o(i, j, k1, k2) { var c = {}; c[i] = k1; if (j != null) c[j] = k2 || k1; return c; }
    F({}, "Start: " + n + " values. Goal: " + (desc ? "largest first." : "smallest first."));
    if (algo === "bubble") {
      for (var p = 0; p < n - 1; p++) {
        var any = false;
        for (var j = 0; j < n - 1 - p; j++) {
          cmp++; F(o(j, j + 1, "cmp"), "Pass " + (p + 1) + ": compare a[" + j + "] = " + a[j] + " and a[" + (j + 1) + "] = " + a[j + 1] + ".");
          if (lt(a[j + 1], a[j])) { sw(j, j + 1); any = true; F(o(j, j + 1, "swap"), "Out of order, so swap them."); }
        }
        done[n - 1 - p] = 1;
        if (!any) { for (var q = 0; q < n; q++) done[q] = 1; F({}, "Pass " + (p + 1) + " made no swaps, so the array is sorted. Stop early."); break; }
        F({}, "End of pass " + (p + 1) + ": a[" + (n - 1 - p) + "] = " + a[n - 1 - p] + " is in its final place.");
      }
    } else if (algo === "selection") {
      for (var i = 0; i < n - 1; i++) {
        var m = i;
        for (var k = i + 1; k < n; k++) { cmp++; F(o(k, m, "cmp", "on"), "Pass " + (i + 1) + ": is a[" + k + "] = " + a[k] + (desc ? " larger" : " smaller") + " than the best so far, a[" + m + "] = " + a[m] + "?"); if (lt(a[k], a[m])) m = k; }
        if (m !== i) { sw(i, m); F(o(i, m, "swap"), "Swap the " + (desc ? "largest" : "smallest") + " value into a[" + i + "]."); } else F(o(i, null, "on"), "a[" + i + "] is already the " + (desc ? "largest" : "smallest") + " left.");
        done[i] = 1;
      }
      done[n - 1] = 1;
    } else if (algo === "insertion") {
      for (var i2 = 1; i2 < n; i2++) {
        var key = a[i2], j2 = i2 - 1;
        F(o(i2, null, "on"), "Take key = " + key + " and slide it left into the sorted part a[0.." + (i2 - 1) + "].");
        while (j2 >= 0) { cmp++; if (!lt(key, a[j2])) break; a[j2 + 1] = a[j2]; mov++; F(o(j2, j2 + 1, "cmp", "swap"), a[j2] + " moves right one place."); j2--; }
        a[j2 + 1] = key; mov++; F(o(j2 + 1, null, "swap"), "Put the key " + key + " in a[" + (j2 + 1) + "].");
      }
      for (var q2 = 0; q2 < n; q2++) done[q2] = 1;
    } else if (algo === "quick") {
      (function qs(lo, hi) {
        if (lo >= hi) { if (lo === hi) done[lo] = 1; return; }
        var mid = Math.floor((lo + hi) / 2), pv = a[mid], i = lo, j = hi;
        F(o(mid, null, "on"), "Sort a[" + lo + ".." + hi + "]. Pivot = middle value a[" + mid + "] = " + pv + ".");
        while (i <= j) {
          while (cmp++, lt(a[i], pv)) i++;
          while (cmp++, lt(pv, a[j])) j--;
          F(o(i, j, "cmp"), "i stops at a[" + i + "] = " + a[i] + ", j stops at a[" + j + "] = " + a[j] + ".");
          if (i <= j) { if (i !== j) sw(i, j); F(o(i, j, "swap"), i === j ? "i and j meet: move both on." : "Swap them, then move i right and j left."); i++; j--; }
        }
        qs(lo, j); qs(i, hi); for (var t = lo; t <= hi; t++) done[t] = 1;
      })(0, n - 1);
    } else if (algo === "merge") {
      (function ms(lo, hi) {
        if (lo >= hi) return;
        var mid = Math.floor((lo + hi) / 2); ms(lo, mid); ms(mid + 1, hi);
        var L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1), i = 0, j = 0, k = lo;
        F({}, "Merge a[" + lo + ".." + mid + "] = [" + L.join(" ") + "] with a[" + (mid + 1) + ".." + hi + "] = [" + R.join(" ") + "].");
        while (i < L.length && j < R.length) { cmp++; a[k] = lt(R[j], L[i]) ? R[j++] : L[i++]; mov++; F(o(k, null, "swap"), "Take " + a[k] + " (the " + (desc ? "larger" : "smaller") + " front value) into a[" + k + "]."); k++; }
        while (i < L.length) { a[k] = L[i++]; mov++; F(o(k, null, "swap"), "Copy the rest: " + a[k] + "."); k++; }
        while (j < R.length) { a[k] = R[j++]; mov++; F(o(k, null, "swap"), "Copy the rest: " + a[k] + "."); k++; }
      })(0, n - 1);
      for (var q3 = 0; q3 < n; q3++) done[q3] = 1;
    } else if (algo === "heap") {
      var big = desc ? "min" : "max";
      for (var s = 1; s < n; s++) {
        var c = s; F(o(c, null, "on"), "Insert a[" + s + "] = " + a[s] + " into the " + big + "-heap a[0.." + s + "].", { heap: s + 1 });
        while (c > 0) { var par = Math.floor((c - 1) / 2); cmp++; if (!lt(a[par], a[c])) break; sw(par, c); F(o(par, c, "swap"), "Bigger than its parent" .replace("Bigger", desc ? "Smaller" : "Bigger") + ": swap up.", { heap: s + 1 }); c = par; }
      }
      F({}, "The heap is built: the " + (desc ? "smallest" : "largest") + " value is at the root a[0].", { heap: n });
      for (var e = n - 1; e > 0; e--) {
        sw(0, e); done[e] = 1; F(o(0, e, "swap"), "Move the root " + a[e] + " to the end, a[" + e + "].", { heap: e });
        var r = 0;
        for (;;) {
          var l2 = 2 * r + 1, r2 = l2 + 1, b = r;
          if (l2 < e) { cmp++; if (lt(a[b], a[l2])) b = l2; }
          if (r2 < e) { cmp++; if (lt(a[b], a[r2])) b = r2; }
          if (b === r) break;
          sw(r, b); F(o(r, b, "swap"), "Sift down: swap with the " + (desc ? "smaller" : "larger") + " child.", { heap: e }); r = b;
        }
      }
      done[0] = 1;
    } else if (algo === "radix") {
      var mx = Math.max.apply(null, a.concat([0])), pl = 1, pass = 0;
      while (true) {
        pass++; var bk = []; for (var d = 0; d < 10; d++) bk.push([]);
        for (var t2 = 0; t2 < n; t2++) { var dg = Math.floor(a[t2] / pl) % 10; bk[dg].push(a[t2]); mov++; F(o(t2, null, "on"), "Pass " + pass + ": digit at place " + pl + " of " + a[t2] + " is " + dg + ", so it joins queue " + dg + ".", { b: bk.map(function (x) { return x.slice(); }), pl: pl }); }
        var idx = 0, order = desc ? [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        order.forEach(function (d) { bk[d].forEach(function (v) { a[idx++] = v; mov++; }); });
        F({}, "Collect the queues in order " + (desc ? "9 to 0" : "0 to 9") + ".", { b: bk.map(function (x) { return x.slice(); }), pl: pl });
        pl *= 10; if (pl > mx) break;
      }
      for (var q4 = 0; q4 < n; q4++) done[q4] = 1;
    } else if (algo === "tree") {
      var root = null;
      function cp(nd) { return nd && { k: nd.k, l: cp(nd.l), r: cp(nd.r) }; }
      a.forEach(function (v, i) {
        var nd = { k: v }; if (!root) root = nd; else { var cur = root; for (;;) { cmp++; var go = lt(v, cur.k) ? "l" : "r"; if (!cur[go]) { cur[go] = nd; break; } cur = cur[go]; } }
        F(o(i, null, "on"), "Insert " + v + " into the binary search tree.", { t: cp(root) });
      });
      var out = [];
      (function ino(nd) { if (!nd) return; ino(nd.l); out.push(nd.k); a[out.length - 1] = nd.k; mov++; done[out.length - 1] = 1; F(o(out.length - 1, null, "swap"), "In-order walk: next value is " + nd.k + ".", { t: cp(root) }); ino(nd.r); })(root);
    }
    F({}, "Sorted. " + cmp + " comparisons and " + mov + " moves.");
    return { a: a, fr: fr, cmp: cmp, mov: mov };
  }
  LT._dsaSort = sortRun;
  function sortCheck(algo, v) {
    if (!v.length) return "Type some values.";
    if (v.length > 60) return "Use at most 60 values here so each step stays readable.";
    if (algo === "radix" && v.some(function (x) { return typeof x !== "number" || x < 0 || x % 1; })) return "Radix sort here needs whole numbers that are 0 or more.";
    return "";
  }
  LT.register("dsa-sort", function (el, cfg) {
    var algos = cfg.algos || Object.keys(SORTS), algo = cfg.algo || algos[0], err = LT.err(), view = h("div"), msg = h("p.lt-explain"), st = h("div"), extra = h("div"), run;
    if (cfg.race) {
      var vi = LT.input((cfg.vals || [65, 35, 15, 90, 75, 45, 40, 60, 95, 25, 85, 55]).join(" "), { label: "Values" }), kind = LT.select([["rand", "Random"], ["sorted", "Already sorted"], ["rev", "Reversed"], ["few", "Few different values"]], "rand", null, "Data"), nsl = LT.slider("n", 5, 300, 1, cfg.n || 100, function () {}), res = h("div");
      var race = function (useTyped) {
        res.innerHTML = ""; txt(err);
        var v;
        if (useTyped) { v = nums(vi.value); if (!v || !v.length) return txt(err, "Type whole numbers 0 or more, split by spaces."); }
        else { var n = +nsl.input.value, r = LT.rng(n * 7 + 3); v = []; for (var i = 0; i < n; i++) v.push(kind.value === "few" ? Math.floor(r() * 5) * 10 : Math.floor(r() * 1000)); if (kind.value === "sorted") v.sort(function (x, y) { return x - y; }); if (kind.value === "rev") v.sort(function (x, y) { return y - x; }); }
        var rows = algos.map(function (k) { var ok = !(k === "radix" && v.some(function (x) { return x < 0 || x % 1; })); var r = ok ? sortRun(k, v, false, false) : null; return [SORTS[k], r ? r.cmp : "-", r ? r.mov : "-", r ? r.cmp + r.mov : 0]; });
        res.append(LT.note(v.length + " values" + (useTyped ? " (typed)" : "") + ". Radix sort makes no comparisons: it counts how many times it moves a value."), LT.table(["Algorithm", "Comparisons", "Moves"], rows.map(function (r) { return r.slice(0, 3); })), LT.bars(rows.map(function (r) { return [r[0], r[3]]; }), { fmt: function (x) { return x + " steps"; } }));
      };
      el.append(LT.row(LT.field("Data", kind), nsl, LT.btn("Race", function () { race(false); }, "primary")), LT.row(LT.field("Or your own values", vi), LT.btn("Race these", function () { race(true); })), err, res);
      return race(!!cfg.vals);
    }
    var vi2 = LT.input((cfg.vals || [5, 3, 8, 1, 9, 2]).join(" "), { label: "Values" }), dsc = h("input", { type: "checkbox", checked: !!cfg.desc });
    var as = LT.select(algos.map(function (k) { return [k, SORTS[k]]; }), algo, function () { algo = as.value; if (cfg.data && cfg.data[algo]) vi2.value = cfg.data[algo].join(" "); build(); }, "Algorithm");
    if (cfg.data && cfg.data[algo] && !cfg.vals) vi2.value = cfg.data[algo].join(" ");
    var pl = LT.player({ frames: 1, render: function (i) { show(i); } });
    function show(i) {
      var f = run && run.fr[i]; if (!f) return;
      view.innerHTML = ""; extra.innerHTML = "";
      var cl = f.a.map(function (_, k) { var c = f.c[k] || ""; if (f.x && f.x.heap != null && k >= f.x.heap && c !== "swap") c = c || "dim"; return c; });
      view.append(f.a.length <= 16 || typeof f.a[0] !== "number" ? cells(f.a, cl) : vbars(f.a, cl));
      msg.textContent = f.m; st.innerHTML = ""; st.append(LT.stats([["comparisons", f.cmp], ["moves", f.mov]]));
      if (f.x && f.x.b) extra.append(h("div.dsa-lbl", "Queues for place value " + f.x.pl), LT.table(["Queue", "Values"], f.x.b.map(function (q, d) { return [d, q.join(" ")]; })));
      if (f.x && f.x.heap != null) { var hp = f.x.heap; extra.append(h("div.dsa-lbl", "The heap part a[0.." + (hp - 1) + "] drawn as a tree"), treeSvg(arrTree(f.a.slice(0, hp)), {})); }
      if (f.x && f.x.t) extra.append(h("div.dsa-lbl", "The binary search tree"), treeSvg(f.x.t, {}));
    }
    function build() {
      txt(err); var v = vals(vi2.value), m = sortCheck(algo, v);
      if (m) { run = null; view.innerHTML = ""; extra.innerHTML = ""; msg.textContent = ""; return txt(err, m); }
      run = sortRun(algo, v, dsc.checked, true); pl.reset(run.fr.length);
    }
    vi2.addEventListener("change", build); dsc.addEventListener("change", build);
    el.append(LT.row(LT.field("Algorithm", as), LT.field("Values", vi2), h("label", dsc, " largest first"), LT.btn("Load", build, "primary")), err, pl.el, view, msg, st, extra);
    build();
  });

  /* ---------- dsa-search: linear and binary search ---------- */
  LT.register("dsa-search", function (el, cfg) {
    var vi = LT.input((cfg.vals || [11, 22, 33, 44, 55, 66, 77]).join(" "), { label: "Values" }), ki = LT.input(cfg.key != null ? cfg.key : 55, { label: "Key" }), mode = cfg.mode || "binary";
    var ms = LT.select([["linear", "Linear search"], ["binary", "Binary search"]], mode, function () { mode = ms.value; build(); }, "Method");
    var err = LT.err(), view = h("div"), msg = h("p.lt-explain"), fr = [];
    ki.style.width = "6rem";
    var pl = LT.player({ frames: 1, render: function (i) { var f = fr[i]; if (!f) return; view.innerHTML = ""; view.append(cells(f.a, f.c), LT.stats([["comparisons", f.n]].concat(f.p || []))); msg.textContent = f.m; } });
    function build() {
      txt(err); fr = [];
      var a = vals(vi.value), kv = ki.value.trim(), key = typeof a[0] === "number" ? Number(kv) : kv, n = 0;
      if (!a.length || a.length > 40) return txt(err, "Type between 1 and 40 values.");
      if (kv === "" || (typeof a[0] === "number" && !isFinite(key))) return txt(err, "Type the key to look for.");
      function F(c, m, p) { var cl = a.map(function (_, i) { return c[i] || ""; }); fr.push({ a: a, c: cl, m: m, n: n, p: p }); }
      if (mode === "linear") {
        for (var i = 0; i < a.length; i++) { n++; if (a[i] == key) { var c = {}; c[i] = "done"; F(c, "a[" + i + "] = " + a[i] + " equals the key. Found at index " + i + " after " + n + " comparisons."); break; } var d = {}; d[i] = "cmp"; F(d, "a[" + i + "] = " + a[i] + " is not " + key + ". Move on."); }
        if (i === a.length) F({}, key + " is not in the array: all " + a.length + " values were checked.");
      } else {
        for (var t = 1; t < a.length; t++) if (a[t] < a[t - 1]) return txt(err, "Binary search needs sorted values. a[" + t + "] = " + a[t] + " is smaller than a[" + (t - 1) + "] = " + a[t - 1] + ".");
        var lo = 0, hi = a.length - 1;
        while (lo <= hi) {
          var mid = Math.floor((lo + hi) / 2), c2 = {}; n++;
          for (var k = 0; k < a.length; k++) if (k < lo || k > hi) c2[k] = "dim";
          c2[mid] = a[mid] == key ? "done" : "cmp";
          var p = [["low", lo], ["mid", mid], ["high", hi]];
          if (a[mid] == key) { F(c2, "mid = (" + lo + " + " + hi + ") / 2 = " + mid + ". a[" + mid + "] = " + a[mid] + " is the key. Found after " + n + " comparisons.", p); break; }
          if (a[mid] < key) { F(c2, "a[" + mid + "] = " + a[mid] + " is less than " + key + ", so the key can only be to the right: low = " + (mid + 1) + ".", p); lo = mid + 1; }
          else { F(c2, "a[" + mid + "] = " + a[mid] + " is greater than " + key + ", so the key can only be to the left: high = " + (mid - 1) + ".", p); hi = mid - 1; }
        }
        if (lo > hi) { var c3 = {}; for (var q = 0; q < a.length; q++) c3[q] = "dim"; F(c3, "low (" + lo + ") passed high (" + hi + "): " + key + " is not in the array.", [["low", lo], ["high", hi]]); }
      }
      pl.reset(fr.length);
    }
    [vi, ki].forEach(function (x) { x.addEventListener("change", build); });
    el.append(LT.row(LT.field("Method", ms), LT.field("Values", vi), LT.field("Key", ki), LT.btn("Search", build, "primary")), err, pl.el, view, msg);
    build();
  });

  /* ---------- dsa-minmax: largest and smallest with counted comparisons ---------- */
  var MM = { manual: "Lab method (first two, then if / else if)", naive: "Two separate loops", pairs: "Compare in pairs", dc: "Divide and conquer" };
  function minmax(m, a, rec) {
    var fr = [], c = 0, mn, mx, calls = [];
    function F(cl, msg) { if (rec) fr.push({ c: cl, m: msg, n: c, mn: mn, mx: mx, calls: calls.slice() }); }
    function o(i, j, k) { var r = {}; r[i] = k || "cmp"; if (j != null) r[j] = k || "cmp"; return r; }
    var n = a.length;
    if (m === "naive") {
      mn = a[0]; F(o(0, null, "on"), "Loop 1 finds the smallest. Start with min = a[0] = " + a[0] + ".");
      for (var i = 1; i < n; i++) { c++; if (a[i] < mn) mn = a[i]; F(o(i), "Is a[" + i + "] = " + a[i] + " < min? min = " + mn + "."); }
      mx = a[0]; F(o(0, null, "on"), "Loop 2 finds the largest. Start with max = a[0] = " + a[0] + ".");
      for (var j = 1; j < n; j++) { c++; if (a[j] > mx) mx = a[j]; F(o(j), "Is a[" + j + "] = " + a[j] + " > max? max = " + mx + "."); }
    } else if (m === "manual") {
      if (n === 1) { mn = mx = a[0]; F(o(0, null, "on"), "One value: it is both min and max."); }
      else {
        c++; if (a[0] > a[1]) { mx = a[0]; mn = a[1]; } else { mx = a[1]; mn = a[0]; }
        F(o(0, 1), "Compare the first two: max = " + mx + ", min = " + mn + ".");
        for (var k = 2; k < n; k++) {
          c++; if (a[k] > mx) { mx = a[k]; F(o(k), "a[" + k + "] = " + a[k] + " > max, so max = " + mx + ". One comparison."); continue; }
          c++; if (a[k] < mn) mn = a[k];
          F(o(k), "a[" + k + "] = " + a[k] + " is not > max, so test < min too (2 comparisons). min = " + mn + ".");
        }
      }
    } else if (m === "pairs") {
      var s;
      if (n % 2) { mn = mx = a[0]; s = 1; F(o(0, null, "on"), "Odd count: start with min = max = a[0] = " + a[0] + "."); }
      else { c++; if (a[0] < a[1]) { mn = a[0]; mx = a[1]; } else { mn = a[1]; mx = a[0]; } s = 2; F(o(0, 1), "Even count: compare a[0] and a[1] once. min = " + mn + ", max = " + mx + "."); }
      for (var p = s; p + 1 < n; p += 2) {
        var lo, hi; c++; if (a[p] < a[p + 1]) { lo = a[p]; hi = a[p + 1]; } else { lo = a[p + 1]; hi = a[p]; }
        c++; if (hi > mx) mx = hi; c++; if (lo < mn) mn = lo;
        F(o(p, p + 1), "Pair " + a[p] + ", " + a[p + 1] + ": 1 comparison inside the pair, then the larger against max and the smaller against min. min = " + mn + ", max = " + mx + ".");
      }
    } else {
      (function g(lo, hi, d) {
        var cl = {}; for (var q = lo; q <= hi; q++) cl[q] = "on";
        if (lo === hi) { calls.push([d, "a[" + lo + "]", a[lo], a[lo], 0]); F(cl, "One value a[" + lo + "] = " + a[lo] + ": min = max = " + a[lo] + ", no comparison."); return [a[lo], a[lo]]; }
        if (hi === lo + 1) { c++; var r2 = a[lo] < a[hi] ? [a[lo], a[hi]] : [a[hi], a[lo]]; calls.push([d, "a[" + lo + ".." + hi + "]", r2[0], r2[1], 1]); F(o(lo, hi), "Two values: one comparison gives min = " + r2[0] + ", max = " + r2[1] + "."); return r2; }
        var mid = Math.floor((lo + hi) / 2); F(cl, "Split a[" + lo + ".." + hi + "] at " + mid + " and solve each half.");
        var L = g(lo, mid, d + 1), R = g(mid + 1, hi, d + 1); c += 2;
        var r = [Math.min(L[0], R[0]), Math.max(L[1], R[1])]; calls.push([d, "a[" + lo + ".." + hi + "]", r[0], r[1], 2]);
        F(cl, "Combine a[" + lo + ".." + hi + "]: 2 comparisons (min with min, max with max) give min = " + r[0] + ", max = " + r[1] + "."); return r;
      })(0, n - 1, 0);
      mn = Math.min.apply(null, a); mx = Math.max.apply(null, a);
    }
    F({}, "Done: min = " + mn + ", max = " + mx + " using " + c + " comparisons.");
    return { fr: fr, c: c, mn: mn, mx: mx };
  }
  LT._dsaMinMax = minmax;
  LT.register("dsa-minmax", function (el, cfg) {
    var err = LT.err(), res = h("div");
    if (cfg.mode === "count") {
      var ns = cfg.ns || [2, 4, 8, 16, 17, 32, 100, 1000];
      var rows = ns.map(function (n) { var r = LT.rng(n), a = []; for (var i = 0; i < n; i++) a.push(Math.floor(r() * 1000)); var inc = a.slice().sort(function (x, y) { return x - y; }); return [n, minmax("naive", a).c, minmax("manual", inc).c + " to " + minmax("manual", inc.slice().reverse()).c, minmax("pairs", a).c, minmax("dc", a).c, Math.ceil(3 * n / 2) - 2]; });
      el.append(LT.note("Comparisons needed for n values. The lab method depends on the data: sorted ascending needs the fewest, sorted descending the most."), LT.table(["n", "Two loops", "Lab method", "Pairs", "Divide and conquer", "\u23083n/2\u2309 \u2212 2"], rows),
        LT.chart([{ name: "two loops", pts: rows.slice(0, 6).map(function (r) { return [r[0], r[1]]; }), dots: true }, { name: "pairs", pts: rows.slice(0, 6).map(function (r) { return [r[0], r[3]]; }), dots: true }, { name: "divide and conquer", pts: rows.slice(0, 6).map(function (r) { return [r[0], r[4]]; }), dots: true }], { xl: "n", yl: "comparisons" }));
      return;
    }
    var vi = LT.input((cfg.vals || [1000, 11, 445, 1, 330, 3000]).join(" "), { label: "Values" }), m = cfg.method || "manual", R;
    var ms = LT.select(Object.keys(MM).map(function (k) { return [k, MM[k]]; }), m, function () { m = ms.value; build(); }, "Method");
    var view = h("div"), msg = h("p.lt-explain"), calls = h("div");
    var pl = LT.player({ frames: 1, render: function (i) { var f = R && R.fr[i], a = nums(vi.value); if (!f) return; view.innerHTML = ""; view.append(cells(a, a.map(function (_, k) { return f.c[k] || ""; })), LT.stats([["comparisons", f.n], ["min", f.mn == null ? "-" : f.mn], ["max", f.mx == null ? "-" : f.mx]])); msg.textContent = f.m; calls.innerHTML = ""; if (f.calls.length) calls.append(LT.table(["Depth", "Part", "Min", "Max", "Comparisons"], f.calls)); } });
    function build() {
      txt(err); var a = nums(vi.value);
      if (!a || !a.length || a.length > 40) { R = null; return txt(err, "Type between 1 and 40 numbers."); }
      R = minmax(m, a, true); pl.reset(R.fr.length);
    }
    vi.addEventListener("change", build);
    el.append(LT.row(LT.field("Method", ms), LT.field("Values", vi), LT.btn("Load", build, "primary")), err, pl.el, view, msg, calls, res);
    build();
  });

  /* ---------- dsa-matrix: multiply, add, scale and transpose step by step ---------- */
  LT.register("dsa-matrix", function (el, cfg) {
    var ai = LT.input(cfg.a || "2 3 4; 4 5 6", { label: "Matrix A" }), bi = LT.input(cfg.b || "5 4; 4 3; 3 2", { label: "Matrix B" }), ki = LT.input(cfg.k != null ? cfg.k : 2, { type: "number", label: "k" }), op = cfg.op || "mul";
    var ops = [["mul", "A \u00d7 B"], ["add", "A + B"], ["sub", "A \u2212 B"], ["scalar", "k \u00d7 A"], ["tr", "Transpose of A"]].filter(function (o) { return !cfg.ops || cfg.ops.indexOf(o[0]) >= 0; });
    var os = LT.select(ops, op, function () { op = os.value; build(); }, "Operation"), err = LT.err(), view = h("div"), msg = h("p.lt-explain"), fr = [], A, B, C;
    ki.style.width = "5rem";
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = fr[i]; if (!f) return; view.innerHTML = "";
      var w = h("div.dsa-mw"), sym = { mul: "\u00d7", add: "+", sub: "\u2212" }[op];
      if (op === "scalar") w.append(h("b", ki.value + " \u00d7"));
      w.append(mat(A, function (x, y) { return f.A && f.A(x, y) ? "on" : ""; }));
      if (sym) w.append(h("b", sym), mat(B, function (x, y) { return f.B && f.B(x, y) ? "on" : ""; }));
      w.append(h("b", "="), mat(f.C, function (x, y) { return x === f.i && y === f.j ? "on" : f.C[x][y] == null ? "dim" : "ok"; }));
      view.append(w); msg.innerHTML = f.m;
    } });
    function build() {
      txt(err); fr = []; view.innerHTML = ""; msg.textContent = "";
      A = parseMat(ai.value); if (typeof A === "string") return txt(err, "Matrix A: " + A);
      var need = op === "mul" || op === "add" || op === "sub";
      if (need) { B = parseMat(bi.value); if (typeof B === "string") return txt(err, "Matrix B: " + B); }
      var r = A.length, c = A[0].length, k = +ki.value;
      if (op === "mul" && c !== B.length) return txt(err, "A is " + r + " \u00d7 " + c + " and B is " + B.length + " \u00d7 " + B[0].length + ". To multiply, A's columns (" + c + ") must equal B's rows (" + B.length + ").");
      if ((op === "add" || op === "sub") && (r !== B.length || c !== B[0].length)) return txt(err, "To add or subtract, A and B must have the same shape. A is " + r + " \u00d7 " + c + ", B is " + B.length + " \u00d7 " + B[0].length + ".");
      if (op === "scalar" && !isFinite(k)) return txt(err, "Type a number for k.");
      var R = op === "mul" ? r : op === "tr" ? c : r, Cn = op === "mul" ? B[0].length : op === "tr" ? r : c, mults = 0;
      C = []; for (var x = 0; x < R; x++) { C.push([]); for (var y = 0; y < Cn; y++) C[x].push(null); }
      fr.push({ C: C.map(function (row) { return row.slice(); }), m: op === "mul" ? "A is " + r + " \u00d7 " + c + ", B is " + B.length + " \u00d7 " + B[0].length + ", so the result is " + r + " \u00d7 " + B[0].length + "." : "The result is " + R + " \u00d7 " + Cn + "." });
      for (var i = 0; i < R; i++) for (var j = 0; j < Cn; j++) {
        var v, m, fa, fb;
        if (op === "mul") { v = 0; var terms = []; for (var t = 0; t < c; t++) { v += A[i][t] * B[t][j]; mults++; terms.push(A[i][t] + "\u00b7" + B[t][j]); } m = "C[" + i + "][" + j + "] = row " + i + " of A times column " + j + " of B = " + terms.join(" + ") + " = <b>" + v + "</b>"; fa = (function (i) { return function (x) { return x === i; }; })(i); fb = (function (j) { return function (x, y) { return y === j; }; })(j); }
        else if (op === "tr") { v = A[j][i]; m = "C[" + i + "][" + j + "] = A[" + j + "][" + i + "] = <b>" + v + "</b>: rows become columns."; fa = (function (i, j) { return function (x, y) { return x === j && y === i; }; })(i, j); }
        else if (op === "scalar") { v = k * A[i][j]; m = "C[" + i + "][" + j + "] = " + k + " \u00d7 " + A[i][j] + " = <b>" + v + "</b>"; fa = (function (i, j) { return function (x, y) { return x === i && y === j; }; })(i, j); }
        else { v = op === "add" ? A[i][j] + B[i][j] : A[i][j] - B[i][j]; m = "C[" + i + "][" + j + "] = " + A[i][j] + (op === "add" ? " + " : " \u2212 ") + B[i][j] + " = <b>" + v + "</b>"; fa = fb = (function (i, j) { return function (x, y) { return x === i && y === j; }; })(i, j); }
        C[i][j] = v; fr.push({ C: C.map(function (row) { return row.slice(); }), i: i, j: j, A: fa, B: fb, m: m });
      }
      fr.push({ C: C, m: "Done." + (op === "mul" ? " That took " + mults + " multiplications (" + r + " \u00d7 " + c + " \u00d7 " + B[0].length + ")." : "") });
      pl.reset(fr.length);
    }
    [ai, bi, ki].forEach(function (x) { x.addEventListener("change", build); });
    el.append(LT.row(LT.field("Operation", os), LT.field("Matrix A (rows split by ;)", ai), LT.field("Matrix B", bi), LT.field("k", ki), LT.btn("Load", build, "primary")), err, pl.el, view, msg);
    build();
  });

  /* ---------- drawing helpers for trees and linked lists ---------- */
  function arrTree(a) { function b(i) { return i < a.length && a[i] != null ? { k: a[i], i: i, l: b(2 * i + 1), r: b(2 * i + 2) } : null; } return b(0); }
  function treeSvg(root, o) {
    o = o || {}; var pos = [], at = new Map(), x = 0, md = 0;
    (function w(n, d) { if (!n) return; w(n.l, d + 1); var p = { n: n, x: x++, d: d }; pos.push(p); at.set(n, p); if (d > md) md = d; w(n.r, d + 1); })(root, 0);
    if (!pos.length) return h("p.lt-note", "(empty tree)");
    var W = pos.length * 42 + 24, H = (md + 1) * 56 + (o.sub ? 34 : 22), X = function (p) { return 12 + p.x * 42 + 21; }, Y = function (p) { return 22 + p.d * 56; };
    var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox", role: "img", "aria-label": o.label || "tree", style: "max-width:" + Math.max(220, W) + "px" });
    pos.forEach(function (p) { ["l", "r"].forEach(function (s) { var c = p.n[s] && at.get(p.n[s]); if (c) svg.appendChild(LT.svg("line", { x1: X(p), y1: Y(p), x2: X(c), y2: Y(c), class: "lt-edge" + (o.ecls ? " " + (o.ecls(p.n, p.n[s]) || "") : "") })); }); });
    pos.forEach(function (p) {
      var k = String(p.n.k), g = LT.svg("g");
      g.appendChild(LT.svg("circle", { cx: X(p), cy: Y(p), r: 16, class: "lt-node " + (o.cls ? o.cls(p.n) || "" : p.n.cls || "") }));
      g.appendChild(LT.svg("text", { x: X(p), y: Y(p) + 4, "text-anchor": "middle", style: k.length > 3 ? "font-size:9px" : null }, k));
      if (o.sub) { var sb = o.sub(p.n); if (sb != null) g.appendChild(LT.svg("text", { x: X(p), y: Y(p) + 30, "text-anchor": "middle", class: "dim", style: "font-size:10px" }, String(sb))); }
      svg.appendChild(g);
    });
    return h("div.dsa-tw", svg);
  }
  function arrowDefs(svg) { var id = LT.uid("dsaar"); svg.appendChild(LT.svg("defs", null, LT.svg("marker", { id: id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, LT.svg("path", { d: "M0,0 L10,5 L0,10 z", style: "fill:var(--paper-dim)" })))); return "url(#" + id + ")"; }
  function listSvg(v, type, o) {
    o = o || {}; var n = v.length, dbl = /d/.test(type), circ = /^c/.test(type), W = Math.max(1, n) * 84 + 70, H = circ ? 118 : 92;
    var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox", role: "img", "aria-label": "linked list", style: "max-width:" + Math.max(260, W) + "px" }), mk = arrowDefs(svg);
    if (!n) { svg.appendChild(LT.svg("text", { x: 14, y: 50 }, (o.head || "head") + " = null (the list is empty)")); return svg; }
    v.forEach(function (val, i) {
      var x = 14 + i * 84, y = 34;
      svg.appendChild(LT.svg("rect", { x: x, y: y, width: 56, height: 28, rx: 5, class: "lt-node " + (o.hi === i ? "on" : "") }));
      svg.appendChild(LT.svg("line", { x1: x + 40, y1: y, x2: x + 40, y2: y + 28, class: "lt-edge" }));
      if (dbl) svg.appendChild(LT.svg("line", { x1: x + 14, y1: y, x2: x + 14, y2: y + 28, class: "lt-edge" }));
      svg.appendChild(LT.svg("text", { x: x + (dbl ? 27 : 20), y: y + 18, "text-anchor": "middle", style: String(val).length > 3 ? "font-size:9px" : null }, String(val)));
      if (i < n - 1) {
        svg.appendChild(LT.svg("line", { x1: x + 48, y1: y + 10, x2: x + 84, y2: y + 10, class: "lt-edge", "marker-end": mk }));
        if (dbl) svg.appendChild(LT.svg("line", { x1: x + 84 + 7, y1: y + 20, x2: x + 57, y2: y + 20, class: "lt-edge", "marker-end": mk }));
      } else if (!circ) svg.appendChild(LT.svg("text", { x: x + 62, y: y + 18, class: "dim" }, "null"));
      if (i === 0) svg.appendChild(LT.svg("text", { x: x, y: y - 10, class: "dim" }, o.head || "head"));
      if (i === n - 1 && o.tail !== null && (o.tail || n > 1)) svg.appendChild(LT.svg("text", { x: x + (i === 0 ? 34 : 0), y: y - 10, class: "dim" }, o.tail || "tail"));
    });
    if (circ) {
      var lx = 14 + (n - 1) * 84 + 48;
      svg.appendChild(LT.svg("path", { d: "M" + lx + ",48 C" + (lx + 30) + ",48 " + (lx + 30) + ",100 " + (lx - 10) + ",100 L34,100 C10,100 4,80 20,63", class: "lt-edge", "marker-end": mk }));
      if (dbl) svg.appendChild(LT.svg("text", { x: W / 2, y: 114, "text-anchor": "middle", class: "dim", style: "font-size:10px" }, "and head.prev points back to the last node"));
    }
    return h("div.dsa-tw", svg);
  }

  /* ---------- dsa-list: singly, doubly and circular linked lists ---------- */
  var LTYPES = { sll: "Singly linked", dll: "Doubly linked", csll: "Circular singly linked", cdll: "Circular doubly linked" };
  function listShow(v, t) { if (!v.length) return "(empty)"; if (/^c/.test(t)) return v.join(/d/.test(t) ? " \u21c4 " : " \u2192 ") + " \u2192 (back to " + v[0] + ")"; return /d/.test(t) ? "null \u2190 " + v.join(" \u21c4 ") + " \u2192 null" : v.join(" \u2192 ") + " \u2192 null"; }
  function listOp(v, t, op, x) {
    var d = /d/.test(t), c = /^c/.test(t), n = v.length, r = { hi: -1 };
    if (op === "is") { v.unshift(x); r.hi = 0; r.m = n === 0 ? "The list was empty: head" + (d ? " and tail" : "") + " now point to the new node" + (c ? ", whose next points to itself" + (d ? " and prev too" : "") : "") + "." : "new.next = head" + (d ? "; head.prev = new" : "") + (c ? "; the last node's next = new" + (d ? "; new.prev = last" : "") : "") + "; head = new. " + (c && !d ? "Finding the last node means walking the whole list, unless a tail pointer is kept." : "No walking needed: O(1)."); }
    else if (op === "ie") { v.push(x); r.hi = v.length - 1; r.m = n === 0 ? "The list was empty: the new node is the only node." : d ? "tail.next = new; new.prev = tail; tail = new" + (c ? "; new.next = head; head.prev = new" : "") + ". O(1) with a tail pointer." : "Walk from head to the last node (" + (n - 1) + " steps), then last.next = new" + (c ? " and new.next = head" : "") + ". O(n) without a tail pointer."; }
    else if (op === "ds") { if (!n) { r.m = "The list is empty: nothing to delete."; r.res = "empty"; return r; } r.res = v.shift(); r.m = "Removed " + r.res + ": head = head.next" + (d && v.length ? "; head.prev = " + (c ? "last" : "null") : "") + (c && v.length ? "; the last node's next = new head" : "") + "."; }
    else if (op === "de") { if (!n) { r.m = "The list is empty: nothing to delete."; r.res = "empty"; return r; } r.res = v.pop(); r.m = "Removed " + r.res + (d ? ": tail = tail.prev; tail.next = " + (c ? "head" : "null") + ". O(1)." : ": walk to the second-last node (" + Math.max(0, n - 2) + " steps) and set its next to " + (c ? "head" : "null") + ". O(n)."); }
    else if (op === "del") { var i = v.map(String).indexOf(String(x)); if (i < 0) { r.res = "not found"; r.m = x + " is not in the list."; return r; } v.splice(i, 1); r.res = x; r.m = "Walked " + i + " steps to find " + x + ", then linked its previous node to its next node" + (d ? " in both directions" : "") + "."; }
    else if (op === "find") { var j = v.map(String).indexOf(String(x)); r.hi = j; r.res = j < 0 ? "not found" : "found at position " + j; r.m = j < 0 ? "Checked all " + n + " nodes: " + x + " is not there." : "Found " + x + " after visiting " + (j + 1) + " node" + (j ? "s" : "") + "."; }
    else { r.res = listShow(v, t); r.m = "Traverse from head" + (c ? " until we are back at head" : " until next is null") + "."; }
    return r;
  }
  var LOPS = { is: "Insert at start", ie: "Insert at end", ds: "Delete from start", de: "Delete from end", del: "Delete a value", find: "Search", show: "Display" };
  function script(s) { return String(s || "").split(/;|\n/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { var w = x.split(/\s+/); return [w[0], w.slice(1).join(" ")]; }); }
  LT.register("dsa-list", function (el, cfg) {
    var t = cfg.type || "sll", v = [], log = [], err = LT.err(), pic = h("div"), msg = h("p.lt-explain"), tb = h("div"), shown = h("p.dsa-big");
    var ts = LT.select(Object.keys(LTYPES).map(function (k) { return [k, LTYPES[k]]; }), t, function () { t = ts.value; reset(); }, "List type"), xi = LT.input(cfg.x != null ? cfg.x : "", { label: "Value", size: 6 });
    function apply(op, x) {
      txt(err);
      if (["is", "ie", "del", "find"].indexOf(op) >= 0 && !String(x).trim()) return txt(err, "Type a value first.");
      if (v.length >= 12 && (op === "is" || op === "ie")) return txt(err, "This demo keeps at most 12 nodes.");
      var r = listOp(v, t, op, String(x).trim());
      log.push([LOPS[op] + (x && ["is", "ie", "del", "find"].indexOf(op) >= 0 ? " " + LT.esc(x) : ""), r.res != null ? LT.esc(r.res) : "", LT.esc(listShow(v, t))]);
      pic.innerHTML = ""; pic.append(listSvg(v, t, { hi: r.hi })); msg.textContent = r.m; shown.textContent = listShow(v, t);
      tb.innerHTML = ""; tb.append(LT.table(["Operation", "Result", "List after"], log.slice(-12)));
    }
    function reset() { v = []; log = []; var sc = script(cfg.script); sc.forEach(function (s) { if (LOPS[s[0]]) apply(s[0], s[1]); }); if (!sc.length) { pic.innerHTML = ""; pic.append(listSvg(v, t)); shown.textContent = listShow(v, t); tb.innerHTML = ""; } if (sc.length) msg.textContent = "The example script ran " + sc.length + " operations. Try your own with the buttons."; }
    var bs = h("div.lt-row", Object.keys(LOPS).map(function (k) { return LT.btn(LOPS[k], function () { apply(k, xi.value); }); }));
    el.append(LT.row(LT.field("List type", ts), LT.field("Value", xi), LT.btn("Start again", function () { cfg = Object.assign({}, cfg, { script: "" }); reset(); })), bs, err, pic, shown, msg, tb);
    reset();
  });

  /* ---------- dsa-sq: stacks and queues on arrays and linked lists ---------- */
  var SQN = { astack: "Array stack", aqueue: "Circular array queue", lstack: "Linked stack", lqueue: "Linked queue" };
  function sqMake(impl, cap) { return { impl: impl, cap: cap, a: impl[0] === "a" ? new Array(cap).fill(null) : [], top: -1, front: 0, rear: -1, n: 0 }; }
  function sqShow(s) { if (s.impl === "aqueue") return s.a.map(function (x) { return x == null ? "null" : x; }).join(" "); if (s.impl === "astack") return s.top < 0 ? "(empty)" : s.a.slice(0, s.top + 1).join(" ") + "   (bottom to top)"; if (s.impl === "lstack") return "[" + s.a.slice().reverse().join(" ") + "]"; return s.a.length ? s.a.join(" ") : "(empty)"; }
  function sqOp(s, op, x) {
    var st = s.impl === "astack" || s.impl === "lstack", r = {};
    if (op === "push" || op === "insert") {
      if (s.impl === "astack") { if (s.top === s.cap - 1) { r.res = "Stack is full"; r.m = "top = " + s.top + " = capacity \u2212 1, so there is no room for " + x + ". This is an overflow."; return r; } s.a[++s.top] = x; r.m = "top goes up to " + s.top + " and a[" + s.top + "] = " + x + "."; r.hi = s.top; }
      else if (s.impl === "aqueue") { if (s.n === s.cap) { r.res = "Queue is full"; r.m = "All " + s.cap + " slots are in use."; return r; } s.rear = (s.rear + 1) % s.cap; s.a[s.rear] = x; s.n++; r.hi = s.rear; r.m = "rear = (rear + 1) % " + s.cap + " = " + s.rear + ", so " + x + " goes into que[" + s.rear + "]" + (s.rear === 0 && s.n > 1 ? ": it wrapped round to the start." : "."); }
      else if (s.impl === "lstack") { s.a.push(x); r.m = "New node " + x + ": new.next = top; top = new. O(1)."; }
      else { s.a.push(x); r.m = "New node " + x + " joins at the rear: rear.next = new; rear = new" + (s.a.length === 1 ? " (and front = new, as the queue was empty)." : ". O(1)."); }
      r.res = ""; return r;
    }
    if (op === "pop" || op === "remove" || op === "peek") {
      var pk = op === "peek";
      if (st) {
        var empty = s.impl === "astack" ? s.top < 0 : !s.a.length; if (empty) { r.res = "Stack is empty"; r.m = "There is nothing to " + op + ". Popping an empty stack is an underflow."; return r; }
        if (s.impl === "astack") { r.res = s.a[s.top]; r.hi = s.top; if (!pk) { s.a[s.top] = null; s.top--; } }
        else { r.res = s.a[s.a.length - 1]; if (!pk) s.a.pop(); }
        r.m = pk ? "peek returns the top value " + r.res + " and leaves it there." : "pop returns " + r.res + " from the top" + (s.impl === "astack" ? "; top goes down to " + s.top + "." : "; top = top.next.");
        return r;
      }
      if (s.impl === "aqueue") {
        if (!s.n) { r.res = "Queue is empty"; r.m = "There is nothing to " + op + "."; return r; }
        r.res = s.a[s.front]; r.hi = s.front;
        if (!pk) { s.a[s.front] = null; s.front = (s.front + 1) % s.cap; s.n--; r.m = "remove returns que[" + r.hi + "] = " + r.res + ", sets that slot to null, and front = " + s.front + "."; } else r.m = "peek returns the front value que[" + s.front + "] = " + r.res + ".";
        return r;
      }
      if (!s.a.length) { r.res = "Queue is empty"; r.m = "There is nothing to " + op + "."; return r; }
      r.res = s.a[0]; if (!pk) s.a.shift(); r.m = pk ? "peek returns the front value " + r.res + "." : "remove returns " + r.res + " from the front: front = front.next.";
      return r;
    }
    var size = s.impl === "astack" ? s.top + 1 : s.impl === "aqueue" ? s.n : s.a.length;
    if (op === "size") { r.res = size; r.m = s.impl === "astack" ? "size = top + 1 = " + size + "." : s.impl === "aqueue" ? "The queue keeps a count of its items: " + size + "." : "Counting the nodes gives " + size + " (or keep a counter)."; return r; }
    if (op === "empty") { r.res = String(size === 0); r.m = "isEmpty is " + (size === 0) + "."; return r; }
    if (op === "full") { r.res = s.impl[0] === "a" ? String(size === s.cap) : "false"; r.m = s.impl[0] === "a" ? "Capacity is " + s.cap + ", size is " + size + "." : "A linked structure is only full when memory runs out."; return r; }
    r.res = sqShow(s); r.m = "Display the contents."; return r;
  }
  LT._dsaSQ = { make: sqMake, op: sqOp, show: sqShow };
  LT.register("dsa-sq", function (el, cfg) {
    var impl = cfg.impl || "astack", cap = cfg.cap || 5, s, log, err = LT.err(), pic = h("div"), msg = h("p.lt-explain"), tb = h("div");
    var isS = function () { return impl === "astack" || impl === "lstack"; };
    var is = LT.select(Object.keys(SQN).map(function (k) { return [k, SQN[k]]; }), impl, function () { impl = is.value; cfg = Object.assign({}, cfg, { script: "" }); reset(); }, "Structure"), xi = LT.input(cfg.x != null ? cfg.x : "", { label: "Value", size: 6 });
    var cs = LT.input(cap, { type: "number", min: 1, max: 12, label: "Capacity" }); cs.style.width = "4.5rem"; cs.addEventListener("change", function () { var c = Math.floor(+cs.value); if (!(c >= 1 && c <= 12)) return txt(err, "Pick a capacity from 1 to 12."); cap = c; reset(); });
    var bs = h("div.lt-row");
    function draw(r) {
      pic.innerHTML = "";
      if (impl === "astack") pic.append(cells(s.a, s.a.map(function (_, i) { return i === r.hi ? "swap" : i <= s.top ? "" : "dim"; })), LT.stats([["top", s.top], ["capacity", s.cap]]));
      else if (impl === "aqueue") pic.append(cells(s.a.map(function (x) { return x == null ? "null" : x; }), s.a.map(function (x, i) { return i === r.hi ? "swap" : x == null ? "dim" : ""; })), LT.stats([["front", s.front], ["rear", s.rear], ["count", s.n]]));
      else pic.append(listSvg(impl === "lstack" ? s.a.slice().reverse() : s.a, "sll", { head: impl === "lstack" ? "top" : "front", tail: impl === "lstack" ? null : "rear", hi: r.hi }));
    }
    function apply(op, x) {
      txt(err);
      if ((op === "push" || op === "insert") && !String(x).trim()) return txt(err, "Type a value first.");
      if (impl[0] === "l" && (op === "push" || op === "insert") && s.a.length >= 10) return txt(err, "This demo keeps at most 10 nodes.");
      var r = sqOp(s, op, String(x).trim());
      log.push([op + (x && (op === "push" || op === "insert") ? " " + LT.esc(x) : ""), LT.esc(r.res == null ? "" : r.res), LT.esc(sqShow(s))]);
      draw(r); msg.textContent = r.m; tb.innerHTML = ""; tb.append(LT.table(["Operation", "Returns", "Contents after"], log.slice(-20)));
    }
    function reset() {
      s = sqMake(impl, cap); log = []; bs.innerHTML = "";
      (isS() ? ["push", "pop", "peek", "size", "empty", "full", "show"] : ["insert", "remove", "peek", "size", "empty", "full", "show"]).forEach(function (op) { bs.appendChild(LT.btn(op, function () { apply(op, xi.value); })); });
      cs.parentNode && (cs.parentNode.style.display = impl[0] === "a" ? "" : "none");
      var sc = script(cfg.script); sc.forEach(function (o) { apply(o[0], o[1]); });
      if (!sc.length) { draw({}); msg.textContent = "Empty " + SQN[impl].toLowerCase() + ". Use the buttons to add and remove values."; tb.innerHTML = ""; }
      else msg.textContent = "The lab's example ran " + sc.length + " operations (see the table). Carry on with the buttons.";
    }
    el.append(LT.row(LT.field("Structure", is), LT.field("Capacity", cs), LT.field("Value", xi), LT.btn("Start again", function () { cfg = Object.assign({}, cfg, { script: "" }); reset(); })), bs, err, pic, msg, tb);
    reset();
  });

  /* ---------- dsa-expr: infix to postfix or prefix, evaluation and bracket matching ---------- */
  var PREC = { "^": 3, "*": 2, "/": 2, "%": 2, "+": 1, "-": 1 };
  function toks(s) { var t = [], re = /\s*([A-Za-z_]\w*|\d+(?:\.\d+)?|[-+*\/%^()\[\]{}]|\S)/g, m; while ((m = re.exec(s)) && m[0].trim() !== "") t.push(m[1]); return t; }
  function convert(s, pre) {
    var t = toks(s), rows = [], st = [], out = [], OPEN = "([{", CLOSE = ")]}", bad = null;
    if (!t.length) return { err: "Type an expression, for example a+b*c." };
    if (pre) { t = t.reverse().map(function (x) { var i = OPEN.indexOf(x), j = CLOSE.indexOf(x); return i >= 0 ? CLOSE[i] : j >= 0 ? OPEN[j] : x; }); rows.push(["", "Reverse the expression and swap ( and ): " + t.join(" "), "", ""]); }
    t.forEach(function (c) {
      if (bad) return;
      if (/^\w/.test(c)) { out.push(c); rows.push([c, "Operand: send it to the output.", st.join(" "), out.join(" ")]); }
      else if (OPEN.indexOf(c) >= 0) { st.push(c); rows.push([c, "Opening bracket: push it.", st.join(" "), out.join(" ")]); }
      else if (CLOSE.indexOf(c) >= 0) {
        var popped = []; while (st.length && OPEN.indexOf(st[st.length - 1]) < 0) { var p = st.pop(); out.push(p); popped.push(p); }
        if (!st.length) { bad = "There is a " + c + " with no matching opening bracket."; return; }
        st.pop(); rows.push([c, "Closing bracket: pop " + (popped.length ? popped.join(" ") + " to the output, then " : "") + "drop the opening bracket.", st.join(" "), out.join(" ")]);
      } else if (PREC[c]) {
        var pp = [];
        while (st.length && PREC[st[st.length - 1]] && (PREC[st[st.length - 1]] > PREC[c] || (PREC[st[st.length - 1]] === PREC[c] && (pre ? c === "^" : c !== "^")))) { var q = st.pop(); out.push(q); pp.push(q); }
        st.push(c); rows.push([c, (pp.length ? "Pop " + pp.join(" ") + " (" + (pre ? "higher precedence, or equal for ^" : "higher or equal precedence" + (c === "^" ? ", but ^ only pops higher because it groups right to left" : "")) + "), then push " + c + "." : "Push " + c + " (nothing on top outranks it)."), st.join(" "), out.join(" ")]);
      } else bad = "I do not understand \"" + c + "\". Use letters, numbers, + - * / % ^ and brackets.";
    });
    if (bad) return { err: bad };
    if (st.some(function (x) { return OPEN.indexOf(x) >= 0; })) return { err: "An opening bracket is never closed." };
    var rest = st.slice().reverse(); while (st.length) out.push(st.pop());
    rows.push(["end", rest.length ? "End of input: pop the rest, " + rest.join(" ") + "." : "End of input: the stack is empty.", "", out.join(" ")]);
    if (pre) { out.reverse(); rows.push(["", "Reverse the result to get the prefix form.", "", out.join(" ")]); }
    return { rows: rows, out: out.join(" ") };
  }
  function evalPost(s, pre) {
    var raw = s.trim(), t = /\s/.test(raw) ? raw.split(/\s+/) : raw.split(""), st = [], rows = [];
    if (!raw) return { err: "Type an expression with numbers, for example 2 3 4 * +." };
    if (pre) t.reverse();
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (/^-?\d+(\.\d+)?$/.test(c)) { st.push(+c); rows.push([c, "Number: push it.", st.join(" ")]); continue; }
      if (!PREC[c]) return { err: /^[A-Za-z]/.test(c) ? "Use numbers here, not letters (\"" + c + "\")." : "I do not understand \"" + c + "\"." };
      if (st.length < 2) return { err: "Not enough values on the stack for " + c + ": the expression is not valid " + (pre ? "prefix." : "postfix.") };
      var A = st.pop(), B = st.pop(), x = pre ? A : B, y = pre ? B : A, r;
      if ((c === "/" || c === "%") && y === 0) return { err: "Division by zero at " + x + " " + c + " " + y + "." };
      r = c === "+" ? x + y : c === "-" ? x - y : c === "*" ? x * y : c === "/" ? Math.trunc(x / y) : c === "%" ? x % y : Math.pow(x, y);
      st.push(r); rows.push([c, "Pop " + A + " then " + B + "; work out " + x + " " + c + " " + y + " = " + r + " and push it.", st.join(" ")]);
    }
    if (st.length !== 1) return { err: "At the end the stack holds " + st.length + " values, not 1: some operator is missing." };
    return { rows: rows, out: st[0] };
  }
  function brackets(s) {
    var st = [], rows = [], P = { ")": "(", "]": "[", "}": "{" };
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if ("([{".indexOf(c) >= 0) { st.push(c); rows.push([c, "Opening: push.", st.join(" ")]); }
      else if (P[c]) {
        if (!st.length) { rows.push([c, "Closing, but the stack is empty.", ""]); return { rows: rows, ok: false, m: "Not balanced: the " + c + " at position " + i + " has nothing to match." }; }
        var top = st.pop(); if (top !== P[c]) { rows.push([c, "Closing " + c + " but the top is " + top + ".", st.join(" ")]); return { rows: rows, ok: false, m: "Not balanced: " + top + " is closed by " + c + " at position " + i + "." }; }
        rows.push([c, "Matches the " + top + " on top: pop.", st.join(" ")]);
      }
    }
    return { rows: rows, ok: !st.length, m: st.length ? "Not balanced: " + st.join(" ") + " never closed." : "Balanced: every bracket has its partner." };
  }
  LT._dsaExpr = { convert: convert, evalPost: evalPost, brackets: brackets };
  LT.register("dsa-expr", function (el, cfg) {
    var mode = cfg.mode || "post", P = cfg.presets || [], err = LT.err(), res = h("div");
    var ms = LT.select([["post", "Infix to postfix"], ["pre", "Infix to prefix"], ["evalpost", "Evaluate postfix"], ["evalpre", "Evaluate prefix"], ["br", "Check brackets"]].filter(function (o) { return !cfg.modes || cfg.modes.indexOf(o[0]) >= 0; }), mode, function () { mode = ms.value; go(); }, "Task");
    var ei = LT.input(P[0] || "a+b*c", { label: "Expression" }); ei.style.minWidth = "16rem";
    function go() {
      res.innerHTML = ""; txt(err);
      var s = ei.value, r;
      if (mode === "post" || mode === "pre") { r = convert(s, mode === "pre"); if (r.err) return txt(err, r.err); res.append(h("p.dsa-big", { html: (mode === "pre" ? "Prefix: " : "Postfix: ") + "<b>" + LT.esc(r.out) + "</b>" }), LT.table(["Symbol", "What happens", "Stack (top on the right)", "Output"], r.rows.map(function (x) { return x.map(LT.esc); }))); }
      else if (mode === "br") { r = brackets(s); res.append(h("p.dsa-big", { html: "<span class=" + (r.ok ? "lt-good" : "lt-badc") + ">" + LT.esc(r.m) + "</span>" }), r.rows.length ? LT.table(["Bracket", "What happens", "Stack after"], r.rows.map(function (x) { return x.map(LT.esc); })) : LT.note("There are no brackets in this text.")); }
      else { r = evalPost(s, mode === "evalpre"); if (r.err) return txt(err, r.err); res.append(h("p.dsa-big", { html: "Value: <b>" + LT.esc(r.out) + "</b>" }), LT.note(mode === "evalpre" ? "Prefix is read from right to left. The first value popped is the left operand." : "The first value popped is the right operand. Division keeps the whole part, as int division does."), LT.table(["Token", "What happens", "Stack (top on the right)"], r.rows.map(function (x) { return x.map(LT.esc); }))); }
    }
    ei.addEventListener("change", go);
    var row = LT.row(LT.field("Task", ms), LT.field("Expression", ei), LT.btn("Go", go, "primary"));
    var pr = P.length > 1 ? h("div.lt-row", P.map(function (p) { return LT.btn(p, function () { ei.value = p; go(); }); })) : null;
    el.append(row, pr, err, res);
    go();
  });

  /* ---------- dsa-rec: recursion trees and the call stack ---------- */
  var RF = {
    fib: { name: "fib(n): fib(n-1) + fib(n-2)", d: 6, sig: "fib", body: function (n, call, out) { if (n <= 1) return n; return call(n - 1) + call(n - 2); } },
    fact: { name: "fact(n): n \u00d7 fact(n-1)", d: 5, sig: "fact", body: function (n, call) { if (n <= 1) return 1; return n * call(n - 1); } },
    fun3: { name: "fun3(i): fun3(i+1); fun3(i+2); print i", d: 6, sig: "fun3", body: function (i, call, out) { if (i < 10) { call(i + 1); call(i + 2); out(i); } } },
    fun: { name: "fun(i): print i; fun(i-1); print i", d: 4, sig: "fun", body: function (i, call, out) { if (i < 0) return; out(i); call(i - 1); out(i); } },
    sum: { name: "sum(n): n + sum(n-1)", d: 5, sig: "sum", body: function (n, call) { if (n <= 0) return 0; return n + call(n - 1); } },
    pow2: { name: "power(2, n): 2 \u00d7 power(2, n-1)", d: 5, sig: "power", body: function (n, call) { if (n === 0) return 1; return 2 * call(n - 1); } }
  };
  function recRun(f, arg, limit) {
    var ev = [], outs = [], stack = [], calls = 0, root = null, over = false;
    function call(a, parent) {
      calls++; if (calls > limit) { over = true; throw "over"; }
      var nd = { k: a, id: calls, l: null, r: null, kids: [] }; if (parent) parent.kids.push(nd); else root = nd;
      stack.push(f.sig + "(" + a + ")"); ev.push({ t: "call", nd: nd, s: stack.slice(), o: outs.slice(), m: "Call " + f.sig + "(" + a + "): push a new frame." });
      var v = f.body(a, function (b) { return call(b, nd); }, function (x) { outs.push(x); ev.push({ t: "print", nd: nd, s: stack.slice(), o: outs.slice(), m: f.sig + "(" + a + ") prints " + x + "." }); });
      nd.v = v; stack.pop(); ev.push({ t: "ret", nd: nd, s: stack.slice(), o: outs.slice(), m: f.sig + "(" + a + ") returns" + (v != null ? " " + v : "") + ": pop its frame." });
      return v;
    }
    var res; try { res = call(arg, null); } catch (e) { if (e !== "over") throw e; }
    (function fix(n) { if (!n) return; if (n.kids.length === 1) n.l = n.kids[0]; else { n.l = n.kids[0] || null; n.r = n.kids[1] || null; } n.kids.forEach(fix); })(root);
    return { ev: ev, calls: calls, over: over, res: res, out: outs, root: root };
  }
  LT._dsaRec = function (k, a) { return recRun(RF[k], a, 5000); };
  LT.register("dsa-rec", function (el, cfg) {
    var fk = cfg.fn || "fib", fs = cfg.fns || Object.keys(RF), err = LT.err(), view = h("div"), msg = h("p.lt-explain"), info = h("div"), R;
    var sel = LT.select(fs.map(function (k) { return [k, RF[k].name]; }), fk, function () { fk = sel.value; ai.value = RF[fk].d; build(); }, "Function"), ai = LT.input(cfg.arg != null ? cfg.arg : RF[fk].d, { type: "number", label: "Argument" });
    ai.style.width = "5rem";
    var pl = LT.player({ frames: 1, render: function (i) {
      var e = R && R.ev[i]; if (!e) return; view.innerHTML = "";
      var id = e.nd.id, seen = function (n) { return n.id <= Math.max.apply(null, R.ev.slice(0, i + 1).filter(function (x) { return x.t === "call"; }).map(function (x) { return x.nd.id; })); };
      function cp(n) { if (!n || !seen(n)) return null; var done = R.ev.slice(0, i + 1).some(function (x) { return x.t === "ret" && x.nd === n; }); return { k: n.k, cls: n.id === id ? "on" : done ? "ok" : "", l: cp(n.l), r: cp(n.r) }; }
      view.append(h("div.lt-split", h("div", h("div.dsa-lbl", "Call tree (each circle is one call, showing its argument)"), treeSvg(cp(R.root), {})), h("div", stack(e.s, "Call stack (top call at the top)"), h("div.dsa-lbl", "Printed so far"), h("div.dsa-term", { style: { "min-height": "2rem" } }, e.o.join(" ") || " "))));
      msg.textContent = e.m;
    } });
    function build() {
      txt(err); info.innerHTML = ""; view.innerHTML = ""; msg.textContent = "";
      var a = Math.floor(+ai.value);
      if (!isFinite(a) || a < -5 || a > 30) return txt(err, "Pick an argument from -5 to 30.");
      R = recRun(RF[fk], a, 2000);
      if (R.over) { R = null; return txt(err, "That makes more than 2000 calls, too many to show. Try a smaller argument."); }
      info.append(LT.stats([["calls", R.calls], ["deepest stack", Math.max.apply(null, [0].concat(R.ev.map(function (x) { return x.s.length; })))], ["result", R.res != null ? R.res : "(prints only)"]]));
      if (R.out.length) info.append(LT.note("Output: " + R.out.join(" ")));
      if (R.calls > 120) { R.ev = []; info.append(LT.note("Too many calls to draw step by step (more than 120). Pick a smaller argument to watch the tree grow.")); pl.reset(1); return; }
      pl.reset(R.ev.length);
    }
    ai.addEventListener("change", build);
    el.append(LT.row(LT.field("Function", sel), LT.field("Argument", ai), LT.btn("Run", build, "primary")), err, info, pl.el, view, msg);
    build();
  });

  /* ---------- dsa-master: T(n) = a T(n/b) + n^k log^p n ---------- */
  LT.register("dsa-master", function (el, cfg) {
    var P = cfg.presets || [[2, 2, 1, 0]], err = LT.err(), res = h("div");
    var A = LT.input(P[0][0], { type: "number", label: "a" }), B = LT.input(P[0][1], { type: "number", label: "b" }), K = LT.input(P[0][2], { type: "number", step: "any", label: "k" }), Q = LT.input(P[0][3] || 0, { type: "number", label: "p" });
    [A, B, K, Q].forEach(function (x) { x.style.width = "4.5rem"; x.addEventListener("change", go); });
    function pw(e) { e = +e.toFixed(3); return e === 0 ? "1" : e === 1 ? "n" : "n^" + e; }
    function f(k, p) { var s = pw(k); if (p) s = (s === "1" ? "" : s + " ") + "log" + (p > 1 ? "^" + p : "") + " n"; return s; }
    function go() {
      res.innerHTML = ""; txt(err);
      var a = +A.value, b = +B.value, k = +K.value, p = Math.floor(+Q.value);
      if (!(a >= 1) || !(b > 1) || !(k >= 0) || !(p >= 0)) return txt(err, "Use a \u2265 1, b > 1, k \u2265 0 and p \u2265 0.");
      var e = Math.log(a) / Math.log(b), ans, why, cs;
      if (Math.abs(e - k) < 1e-9) { cs = 2; ans = f(k, p + 1); why = "log_b a = " + LT.fmt(e, 4) + " equals k, so every level of the tree does about the same work. Multiply by the log n levels."; }
      else if (e > k) { cs = 1; ans = pw(e); why = "log_b a = " + LT.fmt(e, 4) + " is bigger than k = " + k + ", so the leaves win: there are n^" + LT.fmt(e, 4) + " of them."; }
      else { cs = 3; ans = f(k, p); why = "log_b a = " + LT.fmt(e, 4) + " is smaller than k = " + k + ", so the work at the top level wins."; }
      res.append(h("p.dsa-big", { html: "T(n) = " + a + "T(n/" + b + ") + " + LT.esc(f(k, p)) + " &nbsp;\u21d2&nbsp; <b>\u0398(" + LT.esc(ans) + ")</b>" }), h("p.lt-explain", "Case " + cs + ". " + why));
      var n = Math.pow(b, 6), rows = [], ws = [];
      for (var i = 0; i <= 6; i++) { var cnt = Math.pow(a, i), sz = n / Math.pow(b, i), w = cnt * Math.pow(sz, k) * Math.pow(sz > 1 ? Math.log2(sz) : 0, p); ws.push(w); rows.push([i, LT.fmt(cnt, 6), LT.fmt(sz, 6), LT.fmt(w, 6)]); }
      res.append(h("div.dsa-lbl", "Recursion tree for n = " + LT.fmt(n, 8) + " (" + b + "^6)"), LT.table(["Level", "Calls", "Size of each", "Work at this level"], rows), LT.bars(ws.map(function (w, i) { return ["level " + i, w]; })));
    }
    var pr = h("div.lt-row", P.map(function (q) { return LT.btn("T(n) = " + q[0] + "T(n/" + q[1] + ") + " + f(q[2], q[3] || 0), function () { A.value = q[0]; B.value = q[1]; K.value = q[2]; Q.value = q[3] || 0; go(); }); }));
    el.append(pr, LT.row(LT.field("a (calls)", A), LT.field("b (shrink)", B), LT.field("k in n^k", K), LT.field("p in log^p n", Q), LT.btn("Solve", go, "primary")), err, res);
    go();
  });

  /* ---------- binary trees: array form, BST and AVL ---------- */
  function ht(n) { return n ? n.h : -1; }
  function upd(n) { n.h = 1 + Math.max(ht(n.l), ht(n.r)); return n; }
  function bf(n) { return ht(n.l) - ht(n.r); }
  function rotR(y) { var x = y.l; y.l = x.r; x.r = y; upd(y); return upd(x); }
  function rotL(x) { var y = x.r; x.r = y.l; y.l = x; upd(x); return upd(y); }
  function cmpK(a, b) { return typeof a === "number" && typeof b === "number" ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0; }
  function bal(n, log) {
    upd(n); var b = bf(n);
    if (b > 1) { if (bf(n.l) < 0) { log.push("LR case at " + n.k + ": left rotation at " + n.l.k + ", then right rotation at " + n.k + "."); n.l = rotL(n.l); } else log.push("LL case at " + n.k + ": right rotation at " + n.k + "."); return rotR(n); }
    if (b < -1) { if (bf(n.r) > 0) { log.push("RL case at " + n.k + ": right rotation at " + n.r.k + ", then left rotation at " + n.k + "."); n.r = rotR(n.r); } else log.push("RR case at " + n.k + ": left rotation at " + n.k + "."); return rotL(n); }
    return n;
  }
  function tIns(n, k, avl, log, path) {
    if (!n) return upd({ k: k, l: null, r: null });
    path.push(n.k); var c = cmpK(k, n.k);
    if (c === 0) { log.dup = true; return n; }
    if (c < 0) n.l = tIns(n.l, k, avl, log, path); else n.r = tIns(n.r, k, avl, log, path);
    return avl ? bal(n, log) : upd(n);
  }
  function tDel(n, k, avl, log) {
    if (!n) { log.miss = true; return null; }
    var c = cmpK(k, n.k);
    if (c < 0) n.l = tDel(n.l, k, avl, log); else if (c > 0) n.r = tDel(n.r, k, avl, log);
    else {
      if (!n.l || !n.r) { log.push(!n.l && !n.r ? n.k + " is a leaf: just remove it." : n.k + " has one child: link its parent straight to that child."); return n.l || n.r; }
      var s = n.r; while (s.l) s = s.l;
      log.push(n.k + " has two children: copy its in-order successor " + s.k + " (smallest in the right subtree) into its place, then delete " + s.k + " from the right subtree.");
      n.k = s.k; var sub = []; n.r = tDel(n.r, s.k, avl, sub); sub.forEach(function (x) { if (!/leaf|one child/.test(x)) log.push(x); });
    }
    return avl ? bal(n, log) : upd(n);
  }
  function tOrder(n, o) { var r = []; (function w(x) { if (!x) return; if (o === "pre") r.push(x.k); w(x.l); if (o === "in") r.push(x.k); w(x.r); if (o === "post") r.push(x.k); })(n); if (o === "level") { var q = n ? [n] : []; while (q.length) { var x = q.shift(); r.push(x.k); if (x.l) q.push(x.l); if (x.r) q.push(x.r); } } return r; }
  function leaves(n) { return !n ? 0 : !n.l && !n.r ? 1 : leaves(n.l) + leaves(n.r); }
  function count(n) { return n ? 1 + count(n.l) + count(n.r) : 0; }
  function heightOf(n) { return n ? 1 + Math.max(heightOf(n.l), heightOf(n.r)) : -1; }
  LT._dsaTree = { ins: function (r, k, avl) { var l = []; return { r: tIns(r, k, avl, l, []), log: l }; }, del: function (r, k, avl) { var l = []; return { r: tDel(r, k, avl, l), log: l }; }, order: tOrder, leaves: leaves, height: heightOf };
  function travFrames(root, o) {
    var fr = [], out = [];
    function F(n, m, aux) { fr.push({ n: n, out: out.slice(), aux: aux.slice(), m: m }); }
    if (!root) return fr;
    if (o === "level") {
      var q = [root]; F(null, "Start with the root in the queue.", q.map(function (x) { return x.k; }));
      while (q.length) { var x = q.shift(); out.push(x.k); if (x.l) q.push(x.l); if (x.r) q.push(x.r); F(x, "Take " + x.k + " from the front of the queue, visit it, and add its children" + (x.l || x.r ? " (" + [x.l, x.r].filter(Boolean).map(function (c) { return c.k; }).join(", ") + ")" : ": it has none") + ".", q.map(function (y) { return y.k; })); }
      return fr;
    }
    var path = [];
    (function w(x) {
      if (!x) return; path.push(x.k);
      if (o === "pre") { out.push(x.k); F(x, "Visit " + x.k + " first, then its left subtree, then its right.", path); }
      w(x.l);
      if (o === "in") { out.push(x.k); F(x, "Left subtree of " + x.k + " is done: visit " + x.k + ", then go right.", path); }
      w(x.r);
      if (o === "post") { out.push(x.k); F(x, "Both subtrees of " + x.k + " are done: visit " + x.k + " last.", path); }
      path.pop();
    })(root);
    return fr;
  }
  var TORD = { pre: "Preorder (root, left, right)", in: "Inorder (left, root, right)", post: "Postorder (left, right, root)", level: "Level order (by rows)" };
  LT.register("dsa-tree", function (el, cfg) {
    var mode = cfg.mode || "bst", avl = mode === "avl", root = null, err = LT.err(), pic = h("div"), stats = h("div"), msg = h("p.lt-explain"), tb = h("div"), log = [], ord = cfg.order || "in", fr = [], hiNode = null, path = [];
    var ai = LT.input(cfg.arr || "E C G A D F H - B", { label: "Array" }), xi = LT.input(cfg.x != null ? cfg.x : "", { label: "Value", size: 6 }), arrView = h("div");
    var os = LT.select(Object.keys(TORD).map(function (k) { return [k, TORD[k]]; }), ord, function () { ord = os.value; trav(); }, "Traversal"), tv = h("div"), tmsg = h("p.lt-explain");
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = fr[i]; if (!f) return; tv.innerHTML = "";
      var seen = f.out.map(String);
      tv.append(treeSvg(root, { cls: function (n) { return n === f.n ? "on" : seen.indexOf(String(n.k)) >= 0 ? "ok" : ""; } }), ord === "level" ? queue(f.aux, "Queue (front on the left)") : h("div.dsa-q", h("span.dsa-lbl", "Path from the root: "), f.aux.join(" \u2192 ") || "-"), h("p.dsa-big", "Output: " + f.out.join(" ")));
      tmsg.textContent = f.m;
    } });
    function trav() { fr = travFrames(root, ord); if (!fr.length) { tv.innerHTML = ""; tmsg.textContent = "The tree is empty."; pl.reset(1); return; } pl.reset(fr.length); pl.set(fr.length - 1); }
    function draw() {
      pic.innerHTML = ""; stats.innerHTML = "";
      pic.append(treeSvg(root, { cls: function (n) { return n === hiNode ? "ok" : path.indexOf(n) >= 0 ? "on" : ""; }, sub: avl ? function (n) { return "bf " + bf(n); } : null }));
      stats.append(LT.stats([["nodes", count(root)], ["height (edges)", root ? heightOf(root) : "-"], ["leaves", leaves(root)], ["root", root ? root.k : "-"]]));
      tb.innerHTML = ""; if (log.length) tb.append(LT.table(["Operation", "What happened"], log.slice(-10)));
      trav();
    }
    function key(x) { x = String(x).trim(); return x !== "" && isFinite(+x) ? +x : x; }
    function op(o, x, quiet) {
      txt(err); var k = key(x); hiNode = null; path = [];
      if (k === "") return txt(err, "Type a value first.");
      var l = [];
      if (o === "ins") {
        if (count(root) >= 40) return txt(err, "This demo keeps at most 40 nodes.");
        var p = []; root = tIns(root, k, avl, l, p);
        var m = l.dup ? k + " is already in the tree, so nothing changes." : "Insert " + k + (p.length ? ": path " + p.join(" \u2192 ") + ", then attach it as a " + (cmpK(k, p[p.length - 1]) < 0 ? "left" : "right") + " child of " + p[p.length - 1] + "." : " as the root.") + (l.length ? " " + l.join(" ") : avl ? " All balance factors stay between \u22121 and 1." : "");
        log.push(["insert " + LT.esc(k), LT.esc(m)]); if (!quiet) msg.textContent = m;
      } else if (o === "del") {
        var before = count(root); root = tDel(root, k, avl, l);
        var m2 = l.miss || count(root) === before ? k + " is not in the tree." : l.join(" ") + (avl && !l.some(function (s) { return /case/.test(s); }) ? " No rotation was needed." : "");
        log.push(["delete " + LT.esc(k), LT.esc(m2)]); if (!quiet) msg.textContent = m2;
      } else {
        var c = root, steps = [];
        while (c && cmpK(k, c.k) !== 0) { steps.push(c.k); path.push(c); c = cmpK(k, c.k) < 0 ? c.l : c.r; }
        hiNode = c; var m3 = c ? "Found " + k + " after " + (steps.length + 1) + " comparisons" + (steps.length ? " (path " + steps.concat([k]).join(" \u2192 ") + ")." : " (it is the root).") : "Node " + k + " not found. Path tried: " + (steps.join(" \u2192 ") || "(empty tree)") + ", then an empty child.";
        log.push(["search " + LT.esc(k), LT.esc(m3)]); if (!quiet) msg.textContent = m3;
      }
      if (!quiet) draw();
    }
    function reset() {
      root = null; log = []; hiNode = null; path = []; txt(err);
      if (mode === "array") {
        var a = list(ai.value).map(function (x) { return /^(-|null|none|nil|_)$/i.test(x) ? null : key(x); });
        if (!a.length || a[0] == null) return txt(err, "Type the array with the root first. Use - for an empty place.");
        if (a.length > 31) return txt(err, "Use at most 31 places (5 levels).");
        txt(err); root = arrTree(a);
        var lost = a.filter(function (v, i) { if (v == null || i === 0) return false; var p = Math.floor((i - 1) / 2); return a[p] == null; });
        arrView.innerHTML = ""; arrView.append(h("div.dsa-lbl", "The array: children of index i are at 2i + 1 and 2i + 2"), cells(a.map(function (v) { return v == null ? "-" : v; }), a.map(function (v) { return v == null ? "dim" : ""; })));
        if (lost.length) arrView.append(LT.note("These values have no parent in the array, so they are not in the tree: " + lost.join(", ")));
        pic.innerHTML = ""; stats.innerHTML = ""; stats.append(LT.stats([["nodes", count(root)], ["height (edges)", heightOf(root)], ["leaves", leaves(root)]]));
        return trav();
      }
      list(cfg.vals).forEach(function (v) { op("ins", v, true); });
      script(cfg.ops).forEach(function (s) { op(s[0], s[1], true); });
      msg.textContent = cfg.vals ? "Built from the lab's values" + (cfg.ops ? " and operations" : "") + ". Use the buttons to change it." : "Insert some values to start.";
      draw();
    }
    if (mode === "array") {
      ai.style.minWidth = "14rem"; ai.addEventListener("change", reset);
      el.append(LT.row(LT.field("Array (root first, - for empty)", ai), LT.btn("Build", reset, "primary")), err, arrView, stats, LT.row(LT.field("Traversal", os)), pl.el, tv, tmsg);
    } else {
      el.append(LT.row(LT.field("Value", xi), LT.btn("Insert", function () { op("ins", xi.value); }, "primary"), LT.btn("Delete", function () { op("del", xi.value); }), LT.btn("Search", function () { op("search", xi.value); }), LT.btn("Start again", function () { cfg = Object.assign({}, cfg, { vals: "", ops: "" }); reset(); })), err, pic, stats, msg, tb, h("h4", "Walk the tree"), LT.row(LT.field("Traversal", os)), pl.el, tv, tmsg);
    }
    reset();
  });

  /* ---------- dsa-graph: BFS, DFS, Dijkstra and Prim on an adjacency matrix ---------- */
  var GA = { bfs: "Breadth-first search", dfs: "Depth-first search", dij: "Dijkstra shortest paths", prim: "Prim's minimum spanning tree" };
  function gRun(M, algo, s) {
    var n = M.length, fr = [], vis = [], i, dir = M.some(function (r, a) { return r.some(function (w, b) { return w !== M[b][a]; }); });
    for (i = 0; i < n; i++) vis.push(false);
    function nb(u) { var r = []; for (var v = 0; v < n; v++) if (M[u][v]) r.push(v); return r; }
    function F(o) { o.vis = vis.slice(); fr.push(o); }
    var order = [];
    if (algo === "bfs") {
      var q = [s]; vis[s] = true; F({ cur: s, q: q.slice(), order: [], m: "Mark " + s + " as visited and put it in the queue.", e: [] });
      var used = [];
      while (q.length) {
        var u = q.shift(); order.push(u); F({ cur: u, q: q.slice(), order: order.slice(), m: "Take " + u + " from the front of the queue and visit it.", e: used.slice() });
        nb(u).forEach(function (v) { if (!vis[v]) { vis[v] = true; q.push(v); used.push(u + "-" + v); F({ cur: v, q: q.slice(), order: order.slice(), m: v + " is a new neighbour of " + u + ": mark it and add it to the queue.", e: used.slice() }); } });
      }
      return { fr: fr, order: order, dir: dir };
    }
    if (algo === "dfs") {
      var cs = [], used2 = [];
      (function d(u, from) {
        vis[u] = true; order.push(u); cs.push(u); if (from != null) used2.push(from + "-" + u);
        F({ cur: u, q: cs.slice(), order: order.slice(), m: (from == null ? "Start at " + u : "Go deeper from " + from + " to " + u) + ": visit it.", e: used2.slice(), stack: true });
        nb(u).forEach(function (v) { if (!vis[v]) d(v, u); });
        cs.pop(); F({ cur: cs[cs.length - 1], q: cs.slice(), order: order.slice(), m: "All neighbours of " + u + " are visited: go back" + (cs.length ? " to " + cs[cs.length - 1] + "." : ". Done."), e: used2.slice(), stack: true });
      })(s, null);
      return { fr: fr, order: order, dir: dir };
    }
    var D = [], P = [], tot = 0, mst = [];
    for (i = 0; i < n; i++) { D.push(Infinity); P.push(-1); }
    D[s] = 0;
    function tbl() { return D.map(function (d, v) { return [v, d === Infinity ? "\u221e" : d, P[v] < 0 ? "-" : P[v], vis[v] ? "yes" : "no"]; }); }
    function edges() { var e = []; P.forEach(function (p, v) { if (p >= 0 && (algo === "prim" ? vis[v] : true)) e.push(p + "-" + v); }); return e; }
    F({ cur: s, t: tbl(), m: (algo === "dij" ? "Distance to " + s + " is 0; every other distance starts at \u221e." : "Start the tree at " + s + ": its key is 0, every other key is \u221e."), e: [] });
    for (var step = 0; step < n; step++) {
      var u2 = -1; for (i = 0; i < n; i++) if (!vis[i] && D[i] < Infinity && (u2 < 0 || D[i] < D[u2])) u2 = i;
      if (u2 < 0) { F({ t: tbl(), m: "The vertices left cannot be reached from " + s + ".", e: edges() }); break; }
      vis[u2] = true; if (algo === "prim" && P[u2] >= 0) { mst.push([P[u2], u2, M[P[u2]][u2]]); tot += M[P[u2]][u2]; }
      F({ cur: u2, t: tbl(), m: algo === "dij" ? "Pick " + u2 + ": it has the smallest distance (" + D[u2] + ") among vertices not yet done." : "Pick " + u2 + " with the smallest key (" + D[u2] + ")" + (P[u2] >= 0 ? ": add edge " + P[u2] + "-" + u2 + " to the tree." : "."), e: edges() });
      var ch = [];
      nb(u2).forEach(function (v) { if (vis[v]) return; var nd = algo === "dij" ? D[u2] + M[u2][v] : M[u2][v]; if (nd < D[v]) { ch.push(v + ": " + (D[v] === Infinity ? "\u221e" : D[v]) + " \u2192 " + nd); D[v] = nd; P[v] = u2; } });
      if (ch.length) F({ cur: u2, t: tbl(), m: (algo === "dij" ? "Relax the edges out of " + u2 + ": " : "Update keys through " + u2 + ": ") + ch.join(", ") + ".", e: edges() });
    }
    return { fr: fr, D: D, P: P, mst: mst, tot: tot, dir: dir };
  }
  LT._dsaGraph = gRun;
  LT.register("dsa-graph", function (el, cfg) {
    var algo = cfg.algo || "bfs", al = cfg.algos || [algo], err = LT.err(), view = h("div"), msg = h("p.lt-explain"), sum = h("div"), R, M;
    var ta = h("textarea.lt-mono", { rows: 6, spellcheck: "false", "aria-label": "Adjacency matrix" }); ta.value = (cfg.adj || "0 1 1; 1 0 1; 1 1 0").split(/\s*;\s*/).join("\n");
    var as = LT.select(al.map(function (k) { return [k, GA[k]]; }), algo, function () { algo = as.value; build(); }, "Algorithm"), si = LT.input(cfg.start || 0, { type: "number", min: 0, label: "Start" });
    si.style.width = "4.5rem";
    function pic(f) {
      var n = M.length, W = 340, Hh = 300, cx = 170, cy = 150, rr = n > 1 ? 115 : 0;
      var P = M.map(function (_, i) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
      var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + Hh, class: "lt-svgbox", role: "img", "aria-label": "graph", style: "max-width:420px" }), mk = R.dir ? arrowDefs(svg) : null, wt = M.some(function (r) { return r.some(function (w) { return w > 1; }); });
      M.forEach(function (r, a) { r.forEach(function (w, b) {
        if (!w || (!R.dir && b < a)) return;
        var x1 = P[a][0], y1 = P[a][1], x2 = P[b][0], y2 = P[b][1], dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
        var on = f.e && (f.e.indexOf(a + "-" + b) >= 0 || (!R.dir && f.e.indexOf(b + "-" + a) >= 0));
        svg.appendChild(LT.svg("line", { x1: x1 + ux * 17, y1: y1 + uy * 17, x2: x2 - ux * 19, y2: y2 - uy * 19, class: "lt-edge" + (on ? " ok" : ""), "marker-end": mk }));
        if (wt) svg.appendChild(LT.svg("text", { x: (x1 + x2) / 2 + uy * 9, y: (y1 + y2) / 2 - ux * 9 + 4, "text-anchor": "middle", class: "dim" }, String(w)));
      }); });
      P.forEach(function (p, i) { svg.appendChild(LT.svg("circle", { cx: p[0], cy: p[1], r: 16, class: "lt-node " + (i === f.cur ? "on" : f.vis[i] ? "ok" : "") })); svg.appendChild(LT.svg("text", { x: p[0], y: p[1] + 4, "text-anchor": "middle" }, String(i))); });
      return svg;
    }
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = R && R.fr[i]; if (!f) return; view.innerHTML = "";
      var side = h("div");
      if (f.t) side.append(LT.table([algo === "dij" ? "Vertex" : "Vertex", algo === "dij" ? "Distance" : "Key", algo === "dij" ? "Previous" : "Parent", "Done"], f.t, { hi: function (k) { return k === f.cur; } }));
      else side.append(f.stack ? stack(f.q, "Call stack (top at the top)") : queue(f.q), h("p.dsa-big", "Visit order: " + f.order.join(" ")));
      view.append(h("div.lt-split", h("div", pic(f)), side)); msg.textContent = f.m;
    } });
    function build() {
      txt(err); sum.innerHTML = ""; view.innerHTML = "";
      var m = parseMat(ta.value); if (typeof m === "string") { R = null; return txt(err, m); }
      if (m.length !== m[0].length) return txt(err, "The matrix must be square: " + m.length + " rows but " + m[0].length + " columns.");
      if (m.length > 10) return txt(err, "Use at most 10 vertices.");
      if (m.some(function (r) { return r.some(function (w) { return w < 0; }); })) return txt(err, "Weights must be 0 (no edge) or positive.");
      var s = Math.floor(+si.value); if (!(s >= 0 && s < m.length)) return txt(err, "The start vertex must be from 0 to " + (m.length - 1) + ".");
      M = m; R = gRun(M, algo, s);
      if (algo === "dij") sum.append(LT.note("Shortest distances from " + s + ": " + R.D.map(function (d, v) { return v + " = " + (d === Infinity ? "\u221e" : d); }).join(", ") + "."));
      else if (algo === "prim") { if (R.dir) sum.append(LT.note("Prim's algorithm is meant for undirected graphs, but this matrix is not symmetric.")); sum.append(LT.note("Tree edges: " + R.mst.map(function (e) { return e[0] + "-" + e[1] + " (" + e[2] + ")"; }).join(", ") + ". Total weight " + R.tot + ".")); }
      else sum.append(LT.note((algo === "bfs" ? "BFS" : "DFS") + " order from " + s + ": " + R.order.join(" ") + ". Neighbours are taken in increasing order." + (R.dir ? " The matrix is not symmetric, so edges are one way." : "")));
      pl.reset(R.fr.length);
    }
    ta.addEventListener("change", build); si.addEventListener("change", build);
    el.append(h("div.lt-split", h("div", LT.field("Adjacency matrix (0 = no edge)", ta)), h("div", LT.field("Algorithm", as), LT.field("Start vertex", si), LT.btn("Run", build, "primary"))), err, sum, pl.el, view, msg);
    build();
  });
})();
