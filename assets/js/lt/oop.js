/* oop.js: OOP in C++ lab tools, part 1 (call stack, overloads, object layout, class designer, access rules,
   static and const members, object lifetime, copies, relationships). Original code for amjad26.github.io. */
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

  /* =====================================================================
     callstack: frames pushed and popped, by value / reference / pointer, defaults, recursion
     ===================================================================== */
  function Rec() { this.st = []; this.snaps = []; this.out = ""; this.calls = 0; this.depth = 0; this.ch = null; }
  Rec.prototype = {
    push: function (fn, vars) {
      this.st.push({ fn: fn, vars: vars.map(function (v) { return { n: v[0], v: v[1], k: v[2] || "val", t: v[3], note: v[4] || "" }; }) });
      this.calls++; this.depth = Math.max(this.depth, this.st.length); this.ch = null;
    },
    pop: function () { this.st.pop(); this.ch = null; },
    find: function (n, fi) { var f = this.st[fi == null ? this.st.length - 1 : fi]; for (var i = 0; i < f.vars.length; i++) if (f.vars[i].n === n) return { f: fi == null ? this.st.length - 1 : fi, v: f.vars[i] }; return null; },
    cell: function (n) { var r = this.find(n); if (r && r.v.k === "ref") return this.find(r.v.t.n, r.v.t.f); return r; },
    get: function (n) { return this.cell(n).v.v; },
    set: function (n, val) { var r = this.cell(n); r.v.v = val; this.ch = r.f + ":" + r.v.n; },
    deref: function (n) { var p = this.find(n).v; return this.find(p.t.n, p.t.f); },
    setp: function (n, val) { var r = this.deref(n); r.v.v = val; this.ch = r.f + ":" + r.v.n; },
    add: function (n, val, note) { var f = this.st[this.st.length - 1]; f.vars.push({ n: n, v: val, k: "val", note: note || "" }); this.ch = (this.st.length - 1) + ":" + n; },
    print: function (s) { this.out += s; },
    snap: function (line, msg) {
      this.snaps.push({ st: JSON.parse(JSON.stringify(this.st)), out: this.out, line: line, msg: msg, ch: this.ch });
    }
  };
  function fmtNum(v) { return typeof v === "number" ? LT.fmt(v, 4) : v; }
  var STACKS = {
    swapval: { name: "swapByValue (copies)", ins: [["x", 10], ["y", 20]], code: function (x, y) {
      return ["void swapByValue(int a, int b) {", "    int temp = a;", "    a = b;", "    b = temp;", "}", "int main() {", "    int x = " + x + ", y = " + y + ";", "    swapByValue(x, y);", "    cout << x << \" \" << y;", "}"]; },
      run: function (R, x, y) {
        R.push("main()", [["x", x], ["y", y]]); R.snap(6, "main() starts. x and y live in main's frame.");
        R.push("swapByValue(int a, int b)", [["a", x, "val", null, "copy of x"], ["b", y, "val", null, "copy of y"]]);
        R.snap(0, "A new frame is pushed. a and b are fresh copies of x and y.");
        R.add("temp", R.get("a")); R.snap(1, "temp gets the value of a.");
        R.set("a", R.get("b")); R.snap(2, "a = b changes only the copy a.");
        R.set("b", R.find("temp").v.v); R.snap(3, "b = temp. Inside the function the copies are swapped.");
        R.pop(); R.snap(4, "The function returns. Its frame is popped and the copies are gone.");
        R.print(R.get("x") + " " + R.get("y")); R.snap(8, "x and y in main never changed.");
      } },
    swapref: { name: "swapByReference (&)", ins: [["x", 10], ["y", 20]], code: function (x, y) {
      return ["void swapByReference(int &a, int &b) {", "    int temp = a;", "    a = b;", "    b = temp;", "}", "int main() {", "    int x = " + x + ", y = " + y + ";", "    swapByReference(x, y);", "    cout << x << \" \" << y;", "}"]; },
      run: function (R, x, y) {
        R.push("main()", [["x", x], ["y", y]]); R.snap(6, "main() starts. x and y live in main's frame.");
        R.push("swapByReference(int &a, int &b)", [["a", null, "ref", { f: 0, n: "x" }, "another name for x"], ["b", null, "ref", { f: 0, n: "y" }, "another name for y"]]);
        R.snap(0, "A new frame is pushed, but a and b hold no values of their own: they are other names for x and y.");
        R.add("temp", R.get("a")); R.snap(1, "temp copies the value of a, which is x.");
        R.set("a", R.get("b")); R.snap(2, "a = b writes into x itself.");
        R.set("b", R.find("temp").v.v); R.snap(3, "b = temp writes into y itself.");
        R.pop(); R.snap(4, "The frame is popped, but the changes were made to x and y directly.");
        R.print(R.get("x") + " " + R.get("y")); R.snap(8, "main sees the swapped values.");
      } },
    swapptr: { name: "swapByPointer (*)", ins: [["x", 10], ["y", 20]], code: function (x, y) {
      return ["void swapByPointer(int *a, int *b) {", "    int temp = *a;", "    *a = *b;", "    *b = temp;", "}", "int main() {", "    int x = " + x + ", y = " + y + ";", "    swapByPointer(&x, &y);", "    cout << x << \" \" << y;", "}"]; },
      run: function (R, x, y) {
        R.push("main()", [["x", x], ["y", y]]); R.snap(6, "main() starts. x and y live in main's frame.");
        R.push("swapByPointer(int *a, int *b)", [["a", "&x", "ptr", { f: 0, n: "x" }, "holds the address of x"], ["b", "&y", "ptr", { f: 0, n: "y" }, "holds the address of y"]]);
        R.snap(0, "a and b are copies of two addresses. The addresses point back into main's frame.");
        R.add("temp", R.deref("a").v.v); R.snap(1, "*a reads the int that a points to (x).");
        R.setp("a", R.deref("b").v.v); R.snap(2, "*a = *b writes through the pointer into x.");
        R.setp("b", R.find("temp").v.v); R.snap(3, "*b = temp writes into y.");
        R.pop(); R.snap(4, "The pointer copies vanish, but x and y were changed through them.");
        R.print(R.get("x") + " " + R.get("y")); R.snap(8, "main sees the swapped values.");
      } },
    bill: { name: "calculateBill (default tax)", ins: [["price", 250], ["qty", 4], ["tax (blank = default)", ""]], code: function (p, q, t) {
      return ["double calculateBill(double price, int qty, double taxRate = 0.05) {", "    double subtotal = price * qty;", "    return subtotal + subtotal * taxRate;", "}", "int main() {", "    double bill = calculateBill(" + p + ", " + q + (t === "" ? "" : ", " + t) + ");", "    cout << bill;", "}"]; },
      check: function (p, q, t) { if (Math.floor(q) !== q) return "qty is an int: type a whole number."; return null; },
      run: function (R, p, q, t) {
        var def = t === "";
        R.push("main()", [["bill", "?"]]); R.snap(5, "main() calls calculateBill with " + (def ? "two arguments." : "three arguments."));
        R.push("calculateBill(...)", [["price", p], ["qty", q], ["taxRate", def ? 0.05 : t, "val", null, def ? "default value used" : "argument replaces the default"]]);
        R.snap(0, def ? "The third argument is missing, so the compiler filled in the default 0.05." : "The caller gave a tax rate, so the default is not used.");
        R.add("subtotal", p * q); R.snap(1, "subtotal = " + fmtNum(p) + " x " + q + " = " + fmtNum(p * q) + ".");
        var res = p * q + p * q * (def ? 0.05 : t); R.snap(2, "The function returns " + fmtNum(res) + ".");
        R.pop(); R.set("bill", +res.toFixed(6)); R.snap(5, "The frame is popped and the returned value lands in bill.");
        R.print(fmtNum(res)); R.snap(6, "bill is printed.");
      } },
    countdown: { name: "printDown(n) recursion", ins: [["n", 4]], max: 12, code: function (n) {
      return ["void printDown(int n) {", "    if (n <= 0) return;      // base case", "    cout << n << \" \";", "    printDown(n - 1);        // recursive call", "}", "int main() {", "    printDown(" + n + ");", "}"]; },
      run: function (R, n) {
        R.push("main()", []); R.snap(6, "main() calls printDown(" + n + ").");
        (function go(k) {
          R.push("printDown(" + k + ")", [["n", k]]); R.snap(0, "A frame for printDown(" + k + ") is pushed. Depth is now " + R.st.length + ".");
          if (k <= 0) { R.snap(1, "n <= 0: the base case. This call returns without printing."); R.pop(); R.snap(4, "printDown(" + k + ") returns and its frame is popped."); return; }
          R.snap(1, "n is " + k + ", not the base case.");
          R.print(k + " "); R.snap(2, "Print " + k + ".");
          R.snap(3, "Call printDown(" + (k - 1) + ") on a smaller problem.");
          go(k - 1);
          R.pop(); R.snap(4, "printDown(" + k + ") finishes and is popped.");
        })(n);
        R.snap(7, "Back in main. The stack has unwound to one frame.");
      } },
    fact: { name: "factorial(n) recursion", ins: [["n", 4]], max: 10, code: function (n) {
      return ["int factorial(int n) {", "    if (n <= 1) return 1;          // base case", "    return n * factorial(n - 1);", "}", "int main() {", "    int f = factorial(" + n + ");", "    cout << f;", "}"]; },
      run: function (R, n) {
        R.push("main()", [["f", "?"]]); R.snap(5, "main() calls factorial(" + n + ").");
        var r = (function go(k) {
          R.push("factorial(" + k + ")", [["n", k]]); R.snap(0, "Frame for factorial(" + k + ") pushed.");
          if (k <= 1) { R.snap(1, "Base case: factorial(" + k + ") returns 1."); R.pop(); return 1; }
          R.find("n").v.note = "waiting for factorial(" + (k - 1) + ")"; R.snap(2, "It needs factorial(" + (k - 1) + ") first, so it waits and calls it.");
          var sub = go(k - 1);
          R.find("n").v.note = "got " + sub; R.snap(2, "factorial(" + (k - 1) + ") returned " + sub + ", so this call returns " + k + " x " + sub + " = " + k * sub + ".");
          R.pop(); return k * sub;
        })(n);
        R.set("f", r); R.snap(5, "The last frame returns " + r + " to main.");
        R.print(String(r)); R.snap(6, "Printed " + r + ".");
      } },
    fib: { name: "fib(n) two calls each", ins: [["n", 4]], max: 6, code: function (n) {
      return ["int fib(int n) {", "    if (n <= 1) return n;               // base cases fib(0), fib(1)", "    return fib(n - 1) + fib(n - 2);", "}", "int main() {", "    cout << fib(" + n + ");", "}"]; },
      run: function (R, n) {
        R.push("main()", []); R.snap(5, "main() calls fib(" + n + ").");
        var r = (function go(k) {
          R.push("fib(" + k + ")", [["n", k]]); R.snap(0, "Frame for fib(" + k + ") pushed.");
          if (k <= 1) { R.snap(1, "Base case: fib(" + k + ") returns " + k + "."); R.pop(); return k; }
          R.snap(2, "First call fib(" + (k - 1) + ").");
          var a = go(k - 1); R.find("n").v.note = "left = " + a; R.snap(2, "fib(" + (k - 1) + ") gave " + a + ". Now call fib(" + (k - 2) + ").");
          var b = go(k - 2); R.find("n").v.note = a + " + " + b; R.snap(2, "fib(" + (k - 2) + ") gave " + b + ". Return " + a + " + " + b + " = " + (a + b) + ".");
          R.pop(); return a + b;
        })(n);
        R.print(String(r)); R.snap(5, "fib(" + n + ") = " + r + ". Count the calls: the same values are worked out again and again.");
      } },
    countchar: { name: "countChar(c, s, i)", ins: [["character", "a"], ["string", "banana"]], text: true, code: function (c, s) {
      return ["int countChar(char c, const char s[], int i) {", "    if (s[i] == '\\0') return 0;        // end of string", "    int here = (s[i] == c) ? 1 : 0;", "    return here + countChar(c, s, i + 1);", "}", "int main() {", "    cout << countChar('" + c + "', \"" + s + "\", 0);", "}"]; },
      check: function (c, s) { if (String(c).length !== 1) return "Type exactly one character."; if (!s.length || s.length > 12) return "Type a string of 1 to 12 characters."; if (/["\\]/.test(s + c)) return "Leave out quotes and backslashes."; return null; },
      run: function (R, c, s) {
        R.push("main()", []); R.snap(6, "main() calls countChar('" + c + "', \"" + s + "\", 0).");
        var r = (function go(i) {
          R.push("countChar(i = " + i + ")", [["i", i], ["s[i]", i < s.length ? "'" + s[i] + "'" : "'\\0'"]]); R.snap(0, "Frame for index " + i + " pushed.");
          if (i >= s.length) { R.snap(1, "Reached the null character: return 0."); R.pop(); return 0; }
          var hh = s[i] === c ? 1 : 0; R.add("here", hh); R.snap(2, "s[" + i + "] is '" + s[i] + "', so here = " + hh + ".");
          var sub = go(i + 1); R.find("here").v.note = "+ " + sub; R.snap(3, "Return " + hh + " + " + sub + " = " + (hh + sub) + ".");
          R.pop(); return hh + sub;
        })(0);
        R.print(String(r)); R.snap(6, "'" + c + "' appears " + r + " time" + (r === 1 ? "" : "s") + ".");
      } },
    nobase: { name: "No base case (crash)", ins: [["n", 3]], max: 50, code: function (n) {
      return ["void countDown(int n) {", "    cout << n << \" \";", "    countDown(n - 1);    // no base case!", "}", "int main() {", "    countDown(" + n + ");", "}"]; },
      run: function (R, n) {
        R.push("main()", []); R.snap(5, "main() calls countDown(" + n + ").");
        for (var k = n; k > n - 9; k--) { R.push("countDown(" + k + ")", [["n", k]]); R.print(k + " "); R.snap(2, "countDown(" + k + ") prints and calls again. Nothing ever stops it."); }
        R.snap(2, "Only 10 frames are drawn here. A real program keeps pushing frames until the stack memory runs out and it crashes (stack overflow, often a segmentation fault).");
      } }
  };
  LT.register("callstack", function (el, cfg) {
    var keys = (cfg.presets || Object.keys(STACKS)).filter(function (k) { return STACKS[k]; });
    var cur = 0, vals = {}, snaps = [];
    var inRow = h("div.lt-row"), err = LT.err(), stats = h("div");
    var codeEl = h("div"), stackEl = h("div.lt-oo-stack"), outEl = LT.out(), ex = h("div.lt-explain");
    var pl = LT.player({ frames: 1, ms: 900, render: render });
    var pick = LT.select(keys.map(function (k, i) { return [String(i), STACKS[k].name]; }), 0, function () { cur = +pick.value; build(); }, "Program");
    function P() { return STACKS[keys[cur]]; }
    function build() {
      inRow.innerHTML = ""; vals = {};
      P().ins.forEach(function (d) {
        var i = LT.input(d[1], { size: 8, on: run, change: true }); vals[d[0]] = i;
        inRow.appendChild(LT.field(d[0], i));
      });
      inRow.appendChild(LT.btn("Run", run, "primary"));
      run();
    }
    function run() {
      var p = P(), args = [];
      setErr(err);
      for (var k = 0; k < p.ins.length; k++) {
        var raw = vals[p.ins[k][0]].value.trim();
        if (p.text || (p.ins[k][1] === "" && raw === "")) { args.push(raw === "" ? "" : (p.text ? raw : +raw)); continue; }
        if (!/^-?\d+(\.\d+)?$/.test(raw)) return setErr(err, "Type a number for " + p.ins[k][0] + ".");
        args.push(+raw);
      }
      if (p.max != null) { var n = args[0]; if (Math.floor(n) !== n || n < 0 || n > p.max) return setErr(err, "Pick a whole number n from 0 to " + p.max + " (bigger makes too many frames to step through)."); }
      if (p.check) { var m = p.check.apply(null, args); if (m) return setErr(err, m); }
      if (!p.text) for (var j = 0; j < args.length; j++) if (args[j] !== "" && Math.abs(args[j]) > 1e9) return setErr(err, "Keep numbers below one billion.");
      var R = new Rec(); p.run.apply(null, [R].concat(args)); snaps = R.snaps; R.code = p.code.apply(null, args); codeLines = R.code;
      stats.innerHTML = ""; stats.appendChild(LT.stats([["Function calls", R.calls - 1], ["Deepest stack", R.depth + " frames"], ["Steps", snaps.length]]));
      pl.reset(snaps.length);
    }
    var codeLines = [];
    function render(i) {
      var s = snaps[i]; if (!s) return;
      codeEl.innerHTML = ""; codeEl.appendChild(codeBox(codeLines, s.line));
      stackEl.innerHTML = "";
      s.st.forEach(function (f, fi) {
        stackEl.appendChild(h("div.lt-oo-frame" + (fi === s.st.length - 1 ? ".top" : ""), h("b", f.fn), f.vars.length ? h("table", f.vars.map(function (v) {
          var val = v.k === "ref" ? "→ " + v.t.n + " (" + s.st[v.t.f].vars.filter(function (w) { return w.n === v.t.n; })[0].v + ")" : v.k === "ptr" ? v.v + " → " + v.t.n : fmtNum(v.v);
          return h("tr", h("td", v.n), h("td" + (s.ch === fi + ":" + v.n ? ".ch" : ""), String(val)), h("td", h("small", v.note)));
        })) : h("small", " (no local variables)")));
      });
      outEl.textContent = s.out; ex.textContent = s.msg;
    }
    ap(el, LT.row(LT.field("Program", pick)), inRow, err, stats, pl.el, ex,
      h("div.lt-split", h("div", h("p.lt-note", "Code (the running line is marked)"), codeEl), h("div", h("p.lt-note", "Call stack (top frame is the running function)"), stackEl, h("p.lt-note", "Console"), outEl)));
    build();
  });

  /* =====================================================================
     overload: which overload does the compiler pick?
     ===================================================================== */
  var ARITH = ["bool", "char", "int", "long", "float", "double"];
  function normType(t) {
    t = t.replace(/\bconst\b|&/g, " ").replace(/\bstd::/g, "").replace(/\s+/g, " ").trim();
    if (t === "long long") return "long";
    return ["int", "long", "float", "double", "char", "bool", "string", "void"].indexOf(t) >= 0 ? t : null;
  }
  function convRank(from, to) {
    if (from === to) return 0;
    if (to === "string") return from === "const char*" ? 3 : -1;
    if (from === "string") return -1;
    if (from === "const char*") return to === "bool" ? 2 : -1;
    if (ARITH.indexOf(from) < 0 || ARITH.indexOf(to) < 0) return -1;
    if (to === "int" && (from === "char" || from === "bool")) return 1;
    if (from === "float" && to === "double") return 1;
    return 2;
  }
  var RANKN = ["exact match", "promotion", "standard conversion", "user-defined (to string)"];
  function parseSig(line) {
    var m = line.replace(/\/\/.*$/, "").trim().match(/^(?:inline\s+|static\s+)*([\w:]+(?:\s+[\w:]+)?\s*[*&]?)\s+(\w+)\s*\(([^)]*)\)\s*(?:const\s*)?(?:[;{].*)?$/);
    if (!m) return null;
    var ps = m[3].trim() ? splitArgs(m[3]) : [], params = [];
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], def = null, k = p.indexOf("=");
      if (k >= 0) { def = p.slice(k + 1).trim(); p = p.slice(0, k).trim(); }
      var tt = p.replace(/&/g, " & ").trim().split(/\s+/);
      if (tt.length > 1 && /^\w+$/.test(tt[tt.length - 1]) && ["int", "long", "float", "double", "char", "bool", "string", "const"].indexOf(tt[tt.length - 1]) < 0) tt.pop();
      var t = normType(tt.join(" "));
      if (!t || t === "void") return { bad: "Unknown parameter type in: " + ps[i] };
      params.push({ t: t, def: def });
    }
    for (var j = 0, seen = false; j < params.length; j++) { if (params[j].def != null) seen = true; else if (seen) return { bad: "Defaults must come from the right: " + line.trim() }; }
    return { ret: m[1].trim(), name: m[2], params: params, text: line.trim().replace(/\s*[;{].*$/, "") };
  }
  function shown(v, from, to) {
    if (from === to || to === "string") return null;
    if (to === "bool") return String(from === "const char*" ? true : v !== 0);
    if (to === "int" || to === "long" || to === "char") { var n = from === "char" ? v : from === "bool" ? (v ? 1 : 0) : Math.trunc(v); return to === "char" ? "char code " + n : String(n); }
    if (from === "char") return LT.fmt(v, 6) + ".0";
    if (from === "bool") return v ? "1.0" : "0.0";
    var s = String(v); return /\./.test(s) || /e/.test(s) ? s : s + ".0";
  }
  LT.register("overload", function (el, cfg) {
    var pres = cfg.presets || [], cur = 0;
    var ta = h("textarea.lt-mono", { rows: 4, spellcheck: "false", "aria-label": "Overloads" });
    var call = LT.input("", { size: 26, on: go });
    var err = LT.err(), res = h("div"), chips = h("div.lt-acts");
    ta.addEventListener("input", go);
    function load(i) {
      cur = i; var p = pres[i] || { sigs: "", calls: [] };
      ta.value = p.sigs; call.value = p.calls[0] || "";
      chips.innerHTML = ""; (p.calls || []).forEach(function (c) { chips.appendChild(LT.btn(c, function () { call.value = c; go(); }, "ghost")); });
      go();
    }
    function go() {
      setErr(err); res.innerHTML = "";
      var sigs = [], lines = ta.value.split("\n").filter(function (l) { return l.trim(); });
      for (var i = 0; i < lines.length; i++) { var s = parseSig(lines[i]); if (!s) return setErr(err, "Could not read this line as a function: " + lines[i].trim()); if (s.bad) return setErr(err, s.bad); sigs.push(s); }
      for (i = 0; i < sigs.length; i++) for (var j = 0; j < i; j++) if (sigs[i].name === sigs[j].name && sigs[i].params.map(function (p) { return p.t; }).join() === sigs[j].params.map(function (p) { return p.t; }).join())
        return res.appendChild(h("p.lt-badc", { html: "Compile error before any call: <code>" + esc(sigs[i].text) + "</code> has the same parameter list as <code>" + esc(sigs[j].text) + "</code>. " + (sigs[i].ret !== sigs[j].ret ? "A different return type is not enough to overload." : "That is a redefinition.") }));
      var m = call.value.trim().replace(/;$/, "").match(/^(\w+)\s*\((.*)\)$/);
      if (!m) return setErr(err, "Type a call such as area(5.0) or multiply(2, 3.5f).");
      var args = m[2].trim() ? splitArgs(m[2]) : [], at = [];
      for (i = 0; i < args.length; i++) { var t = litType(args[i]); if (!t) return setErr(err, "Use literal values as arguments: 5, 2.5, 2.5f, 'a', \"text\", true. This one is not a literal: " + args[i]); at.push(t); }
      var cands = sigs.filter(function (s) { return s.name === m[1]; });
      if (!cands.length) return res.appendChild(h("p.lt-badc", { html: "error: <code>" + esc(m[1]) + "</code> was not declared. No function has that name." }));
      var rows = [], viable = [];
      cands.forEach(function (c) {
        var req = c.params.filter(function (p) { return p.def == null; }).length, why = "", ranks = [];
        if (args.length < req || args.length > c.params.length) why = "needs " + (req === c.params.length ? req : req + " to " + c.params.length) + " argument" + (c.params.length === 1 ? "" : "s");
        else for (var k = 0; k < args.length; k++) { var r = convRank(at[k], c.params[k].t); if (r < 0) { why = "argument " + (k + 1) + " (" + at[k] + ") cannot become " + c.params[k].t; break; } ranks.push(r); }
        if (!why) viable.push({ c: c, r: ranks });
        rows.push([esc(c.text), why ? '<span class="lt-badc">not viable: ' + esc(why) + "</span>" : ranks.map(function (r, k) { return "arg " + (k + 1) + ": " + at[k] + " → " + c.params[k].t + " (" + RANKN[r] + ")"; }).join("<br>") + (args.length < c.params.length ? "<br>default used for the rest" : "")]);
      });
      function better(a, b) { var lt = false; for (var k = 0; k < a.r.length; k++) { if (a.r[k] > b.r[k]) return false; if (a.r[k] < b.r[k]) lt = true; } return lt; }
      var best = viable.filter(function (v) { return viable.every(function (w) { return w === v || better(v, w); }); });
      var verdict;
      if (!viable.length) verdict = h("p.lt-badc", { html: "error: no matching function for call to <code>" + esc(m[1]) + "(" + at.join(", ") + ")</code>." });
      else if (best.length !== 1) verdict = h("p.lt-badc", { html: "error: call of overloaded <code>" + esc(m[1]) + "(" + at.join(", ") + ")</code> is ambiguous. No candidate is better than every other one for all arguments, so the compiler refuses to guess." });
      else {
        var b = best[0], notes = [];
        args.forEach(function (a, k) { var sv = shown(litVal(a, at[k]), at[k], b.c.params[k].t); if (sv != null) notes.push(esc(a) + " becomes " + esc(sv)); });
        b.c.params.slice(args.length).forEach(function (p) { notes.push("parameter uses its default " + esc(p.def)); });
        verdict = h("p", { html: '<b class="lt-good">Calls</b> <code>' + esc(b.c.text) + "</code>" + (notes.length ? ". " + notes.join("; ") + "." : ". Every argument is an exact match.") });
      }
      ap(res, verdict, LT.table(["Candidate", "How each argument fits"], rows, { hi: function (i) { return best.length === 1 && cands[i] === best[0].c; } }));
      if (best.length === 1 && at.indexOf("const char*") >= 0 && best[0].c.params[at.indexOf("const char*")].t === "bool")
        res.appendChild(LT.note("Surprise: a string literal is a <code>const char*</code>, and turning a pointer into bool is a standard conversion, which beats the user-defined conversion to string."));
    }
    ap(el, pres.length > 1 ? LT.row(LT.field("Example", LT.select(opts(pres), 0, function () { load(+this.value); }, "Example"))) : null,
      LT.field("Overloaded functions (one per line, edit freely)", ta), LT.row(LT.field("Call", call), LT.btn("Resolve", go, "primary")), chips, err, res);
    load(0);
  });

  /* =====================================================================
     layout: sizeof, alignment and padding of a class or struct
     ===================================================================== */
  LT.register("layout", function (el, cfg) {
    var pres = cfg.presets || [{ name: "Example", body: "int a\nchar c\ndouble d" }];
    var ta = h("textarea.lt-mono", { rows: 5, spellcheck: "false", "aria-label": "Members" }), err = LT.err(), res = h("div");
    var kw = cfg.kw || "class";
    ta.addEventListener("input", go);
    function load(i) { ta.value = pres[i].body; go(); }
    function draw(L, into) {
      var bytes = h("div.lt-oo-bytes"), k = 0;
      L.mem.forEach(function (x, i) {
        for (var p = 0; p < x.pad; p++) bytes.appendChild(h("span.pad", { title: "padding" }, "pad"));
        for (var b = 0; b < Math.min(x.sz, 64); b++) bytes.appendChild(h("span.k" + (i % 4), { title: x.n }, b === 0 ? x.n.slice(0, 3) : ""));
        if (x.sz > 64) bytes.appendChild(h("span.k" + (i % 4), "…"));
      });
      for (var p = 0; p < L.tail; p++) bytes.appendChild(h("span.pad", { title: "tail padding" }, "pad"));
      into.appendChild(bytes);
    }
    function go() {
      setErr(err); res.innerHTML = "";
      var L = layoutOf(ta.value); if (L.err) return setErr(err, L.err);
      if (!L.mem.length) { ap(res, LT.stats([["sizeof", "1 byte"]]), LT.note("An object with no data members still takes 1 byte, so that two different objects never share an address.")); }
      else {
        res.appendChild(LT.stats([["sizeof", L.size + " bytes"], ["Data", L.raw + " bytes"], ["Padding", (L.size - L.raw) + " bytes"], ["Alignment", L.al]]));
        draw(L, res);
        res.appendChild(LT.table(["Member", "Type", "Offset", "Size", "Padding before"], L.mem.map(function (x) { return [x.n + (x.cnt ? "[" + x.cnt + "]" : ""), x.t, x.off, x.sz, x.pad || ""]; }).concat(L.tail ? [["(end)", "", L.size - L.tail, "", L.tail + " (tail)"]] : [])));
        var sorted = L.mem.slice().sort(function (a, b) { return b.al - a.al; });
        var L2 = layoutOf(sorted.map(function (x) { return x.t.replace(/^unsigned /, "") + " " + x.n + (x.cnt ? "[" + x.cnt + "]" : ""); }).join("\n"));
        if (L2.size < L.size) res.appendChild(h("p", { html: "Ordering the members from largest alignment to smallest gives <b>" + L2.size + " bytes</b> instead of " + L.size + ". " }, LT.btn("Reorder", function () { ta.value = sorted.map(function (x) { return x.t + " " + x.n + (x.cnt ? "[" + x.cnt + "]" : ""); }).join("\n"); go(); }, "ghost")));
        else res.appendChild(LT.note("This order already has the least padding possible."));
      }
      L.notes.forEach(function (n) { res.appendChild(LT.note(esc(n) + ".")); });
      res.appendChild(LT.note("Sizes are for g++ on a 64-bit system: pointers 8 bytes, std::string 32 bytes. Each member starts at a multiple of its own size (up to 8), and the total is rounded up to the largest alignment so arrays of objects stay aligned."));
    }
    ap(el, pres.length > 1 ? LT.row(LT.field("Example", LT.select(opts(pres), 0, function () { load(+this.value); }, "Example"))) : null,
      LT.field(kw + " members, one per line", ta, "Types: char, bool, short, int, float, double, long long, string, pointers (int*), arrays (char name[20]), static members"), err, res);
    load(0);
  });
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
     classdesign: UML members -> class box drawing + C++ code
     ===================================================================== */
  var SIGN = { "-": "private", "+": "public", "#": "protected" };
  function parseUml(cls, text) {
    var at = [], me = [];
    var lines = text.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^([+\-#])\s*(static\s+)?(~?[A-Za-z_]\w*)\s*(\(([^)]*)\))?\s*(const)?\s*(?::\s*([\w:<>]+\s*[*&]?))?$/);
      if (!m) return { err: "Line " + (i + 1) + " is not in UML form. Examples: - name : string, + display() : void, + Student(id : int)." };
      var x = { acc: SIGN[m[1]], st: !!m[2], n: m[3], t: m[7] ? m[7].replace(/\s+/g, "") : "", c: !!m[6] };
      if (!m[4]) {
        if (!x.t) return { err: "Attribute " + x.n + " needs a type, like - " + x.n + " : int." };
        if (x.n[0] === "~") return { err: "A ~ name must be a function: + " + x.n + "()" };
        at.push(x); continue;
      }
      x.ps = [];
      var ps = m[5].trim() ? m[5].split(",") : [];
      for (var k = 0; k < ps.length; k++) {
        var pm = ps[k].trim().match(/^(\w+)\s*:\s*([\w:<>]+\s*[*&]?)$/) || ps[k].trim().match(/^()([\w:<>]+)$/);
        if (!pm) return { err: "Write each parameter as name : type. Problem in " + lines[i] };
        x.ps.push({ n: pm[1] || "p" + (k + 1), t: pm[2].replace(/\s+/g, "") });
      }
      x.ctor = x.n === cls; x.dtor = x.n === "~" + cls;
      if (x.n[0] === "~" && !x.dtor) return { err: "A destructor must be named ~" + cls + "." };
      if ((x.ctor || x.dtor) && x.t) return { err: (x.ctor ? "Constructors" : "Destructors") + " have no return type, not even void. Remove : " + x.t + "." };
      if (x.dtor && x.ps.length) return { err: "A destructor takes no parameters." };
      if (!x.ctor && !x.dtor && !x.t) return { err: "Function " + x.n + "() needs a return type, like : void." };
      if (x.st && (x.ctor || x.dtor)) return { err: "Constructors and destructors cannot be static." };
      if (x.st && x.c) return { err: "A static function has no object, so it cannot be const." };
      me.push(x);
    }
    var seen = {};
    for (i = 0; i < at.length; i++) { if (seen[at[i].n]) return { err: "Two attributes are called " + at[i].n + "." }; seen[at[i].n] = 1; }
    if (me.filter(function (x) { return x.dtor; }).length > 1) return { err: "A class has only one destructor." };
    return { at: at, me: me };
  }
  function umlSvg(cls, U) {
    var rev = { private: "-", public: "+", protected: "#" };
    var A = U.at.map(function (a) { return { s: rev[a.acc] + " " + a.n + " : " + a.t, u: a.st }; });
    var M = U.me.map(function (m) { return { s: rev[m.acc] + " " + m.n + "(" + m.ps.map(function (p) { return p.n + " : " + p.t; }).join(", ") + ")" + (m.c ? " const" : "") + (m.t ? " : " + m.t : ""), u: m.st }; });
    var w = Math.max(140, 7.3 * Math.max.apply(null, [cls.length + 4].concat(A.concat(M).map(function (x) { return x.s.length; }))) + 20), lh = 17;
    var hA = Math.max(1, A.length) * lh + 10, hM = Math.max(1, M.length) * lh + 10, H = 30 + hA + hM;
    var kids = [LT.svg("rect", { x: 1, y: 1, width: w, height: H, class: "lt-node", rx: 3 }),
      LT.svg("text", { x: w / 2 + 1, y: 21, "text-anchor": "middle", class: "ttl" }, cls),
      LT.svg("line", { x1: 1, x2: w + 1, y1: 30, y2: 30, class: "lt-edge" }), LT.svg("line", { x1: 1, x2: w + 1, y1: 30 + hA, y2: 30 + hA, class: "lt-edge" })];
    A.forEach(function (a, i) { kids.push(LT.svg("text", { x: 9, y: 30 + 17 + i * lh, "text-decoration": a.u ? "underline" : null }, a.s)); });
    M.forEach(function (a, i) { kids.push(LT.svg("text", { x: 9, y: 30 + hA + 17 + i * lh, "text-decoration": a.u ? "underline" : null }, a.s)); });
    var svg = LT.svg("svg", { viewBox: "0 0 " + (w + 3) + " " + (H + 3), class: "lt-svgbox lt-oo-svg", role: "img", "aria-label": "UML class diagram of " + cls, style: "max-width:" + Math.round(w + 3) + "px" }, kids);
    return svg;
  }
  function genClass(cls, U, outside) {
    var L = ["#include <iostream>"]; if (/string/.test(JSON.stringify(U))) L.push("#include <string>"); L.push("using namespace std;", "", "class " + cls + " {");
    function decl(m) { return (m.st ? "static " : "") + (m.t ? m.t + " " : "") + m.n + "(" + m.ps.map(function (p) { return p.t + " " + p.n; }).join(", ") + ")" + (m.c ? " const" : ""); }
    function attrFor(n) { n = n.toLowerCase(); return U.at.filter(function (a) { return a.n.toLowerCase() === n; })[0]; }
    function body(m) {
      if (m.ctor) {
        var init = [], rest = [];
        m.ps.forEach(function (p) { var a = attrFor(p.n); if (a && !a.st) init.push(a.n + "(" + p.n + ")"); else rest.push(p.n); });
        if (!m.ps.length) U.at.filter(function (a) { return !a.st; }).forEach(function (a) { init.push(a.n + "(" + ({ int: "0", double: "0.0", float: "0.0f", string: '"unknown"', bool: "false", char: "' '" }[a.t] || "") + ")"); });
        var st = U.at.filter(function (a) { return a.st && /count|total/i.test(a.n); }).map(function (a) { return "    " + a.n + "++;"; });
        return { init: init, lines: st.concat(rest.length ? ["    // use " + rest.join(", ") + " here"] : []) };
      }
      if (m.dtor) return { lines: ['    cout << "' + cls + ' object destroyed" << endl;'] };
      var sm = m.n.match(/^set([A-Z]\w*)$/), gm = m.n.match(/^get([A-Z]\w*)$/);
      if (sm && m.ps.length === 1 && attrFor(sm[1])) return { lines: ["    " + attrFor(sm[1]).n + " = " + m.ps[0].n + ";"] };
      if (sm && m.ps.length && m.ps.every(function (p, i) { return U.at[i]; })) return { lines: m.ps.map(function (p, i) { return "    " + U.at[i].n + " = " + p.n + ";"; }) };
      if (gm && !m.ps.length && attrFor(gm[1])) return { lines: ["    return " + attrFor(gm[1]).n + ";"] };
      if (/^(display|show|print)/i.test(m.n) && m.t === "void") return { lines: U.at.filter(function (a) { return !m.st || a.st; }).map(function (a) { return '    cout << "' + a.n + ': " << ' + a.n + " << endl;"; }) };
      return { lines: ["    // your code here"].concat(m.t && m.t !== "void" ? ["    return " + ({ int: "0", double: "0.0", float: "0.0f", bool: "false", string: '""', char: "' '" }[m.t] || m.t + "()") + ";"] : []) };
    }
    ["private", "protected", "public"].forEach(function (acc) {
      var A = U.at.filter(function (a) { return a.acc === acc; }), M = U.me.filter(function (m) { return m.acc === acc; });
      if (!A.length && !M.length) return;
      L.push(acc + ":");
      A.forEach(function (a) { L.push("    " + (a.st ? "static " : "") + a.t + " " + a.n + ";"); });
      M.forEach(function (m) {
        var b = body(m);
        if (outside) L.push("    " + decl(m) + ";");
        else { L.push("    " + decl(m) + (b.init && b.init.length ? " : " + b.init.join(", ") : "") + " {"); b.lines.forEach(function (x) { L.push("    " + x); }); L.push("    }"); }
      });
    });
    L.push("};");
    U.at.filter(function (a) { return a.st; }).forEach(function (a) { L.push(a.t + " " + cls + "::" + a.n + " = " + ({ string: '""', bool: "false" }[a.t] || "0") + ";   // static member defined once, outside"); });
    if (outside) U.me.forEach(function (m) {
      var b = body(m);
      L.push("", (m.t ? m.t + " " : "") + cls + "::" + m.n + "(" + m.ps.map(function (p) { return p.t + " " + p.n; }).join(", ") + ")" + (m.c ? " const" : "") + (b.init && b.init.length ? " : " + b.init.join(", ") : "") + " {");
      b.lines.forEach(function (x) { L.push(x); }); L.push("}");
    });
    return L;
  }
  LT.register("classdesign", function (el, cfg) {
    var pres = cfg.presets || [], name = LT.input("", { size: 14, on: go }), ta = h("textarea.lt-mono", { rows: 7, spellcheck: "false", "aria-label": "Members in UML form" });
    var outside = h("input", { type: "checkbox" }), err = LT.err(), pic = h("div"), code = h("div"), sum = h("div");
    ta.addEventListener("input", go); outside.addEventListener("change", go);
    function load(i) { name.value = pres[i].cls; ta.value = pres[i].uml; outside.checked = !!pres[i].outside; go(); }
    function go() {
      setErr(err); pic.innerHTML = ""; code.innerHTML = ""; sum.innerHTML = "";
      var cls = name.value.trim();
      if (!/^[A-Z_a-z]\w*$/.test(cls)) return setErr(err, "The class name must be one word of letters, digits or _, starting with a letter.");
      var U = parseUml(cls, ta.value); if (U.err) return setErr(err, U.err);
      pic.appendChild(umlSvg(cls, U));
      code.appendChild(codeBox(genClass(cls, U, outside.checked)));
      var c = U.me.filter(function (m) { return m.ctor; }).length;
      sum.appendChild(LT.stats([["Attributes", U.at.length], ["Operations", U.me.length], ["Constructors", c], ["Destructor", U.me.some(function (m) { return m.dtor; }) ? "yes" : "no (compiler makes one)"]]));
      if (!c) sum.appendChild(LT.note("No constructor listed, so the compiler supplies a default one that leaves int and double members uninitialised."));
      if (U.at.some(function (a) { return a.acc === "public"; })) sum.appendChild(LT.note("Some data is public (+). Encapsulation usually keeps data private (-) and gives public functions to use it."));
    }
    ap(el, pres.length > 1 ? LT.row(LT.field("Example", LT.select(opts(pres), 0, function () { load(+this.value); }, "Example"))) : null,
      LT.row(LT.field("Class name", name), h("label.lt-field", h("span", "Functions"), h("span", outside, " define outside with ::"))),
      LT.field("Members in UML form (- private, + public, # protected; add static before the name for a static member)", ta), err, sum,
      h("div.lt-split", h("div", h("p.lt-note", "UML class box"), pic), h("div", h("p.lt-note", "Generated C++"), code)));
    load(0);
  });

  /* =====================================================================
     access: who can use which member? (predict, then check)
     ===================================================================== */
  var PLACES = {
    base: ["Inside {B}'s own function", function (s) { return [true, "A class can always use its own members."]; }],
    derived: ["Inside {D} (derived)", function (s) { return s === "private" ? [false, "Private members of {B} are inherited but hidden: {D} cannot touch them, it must use {B}'s public or protected functions."] : [true, "A derived class can use the " + s + " members it inherits, whatever the inheritance mode."]; }],
    grand: ["Inside a class derived from {D}", function (s, m) { return s === "private" ? [false, "Private members of {B} are hidden from every derived class."] : m === "private" ? [false, "{D} inherits privately, so in {D} the member became private and further classes cannot reach it."] : [true, "With " + m + " inheritance the member is " + (m === "public" ? s : "protected") + " in {D}, so its children can still use it."]; }],
    mainB: ["main() with a {B} object", function (s) { return s === "public" ? [true, "Public members are open to everyone."] : [false, s[0].toUpperCase() + s.slice(1) + " members cannot be used from outside the class."]; }],
    mainD: ["main() with a {D} object", function (s, m) { return s !== "public" ? [false, "Outside code never sees " + s + " members."] : m === "public" ? [true, "Public inheritance keeps public members public."] : [false, "With " + m + " inheritance the public member becomes " + m + " in {D}, so main() loses access."]; }],
    friendF: ["Friend function of {B}", function (s, m, f) { return f ? [true, "A friend function may use every member, even private ones."] : [s === "public", "There is no friend declaration, so it is an ordinary outside function."]; }],
    friendC: ["Member of friend class {F}", function (s, m, f) { return f ? [true, "Every member function of a friend class may use the private members."] : [s === "public", "There is no friend declaration, so {F} is just an outside class."]; }],
    friendSub: ["Class derived from {F}", function (s) { return [s === "public", s === "public" ? "Public members are open to everyone." : "Friendship is not inherited: a child of the friend class gets no special access."]; }],
    friendD: ["Friend function of {D}", function (s) { return s === "private" ? [false, "A friend of {D} gets {D}'s rights, and {D} itself cannot see {B}'s private members."] : [true, "A friend of {D} can use whatever {D} can use."]; }]
  };
  LT.register("access", function (el, cfg) {
    var N = { B: cfg.base || "Base", D: cfg.derived || "Derived", F: cfg.friendClass || "Report" };
    var mem = cfg.members || [["private", "secret"], ["protected", "shared"], ["public", "open"]];
    var cols = cfg.cols || ["base", "derived", "mainB", "mainD"], mode = cfg.mode || "public", fr = cfg.friend !== false;
    function T(s) { return s.replace(/\{(\w)\}/g, function (_, k) { return N[k]; }); }
    var grid = h("div"), msg = h("div.lt-explain"), code = h("div"), score = h("div"), guess = {}, checked = false;
    var modeSel = LT.select(["public", "protected", "private"], mode, function () { mode = modeSel.value; reset(); }, "Inheritance mode");
    var frBox = h("input", { type: "checkbox" }); frBox.checked = fr; frBox.addEventListener("change", function () { fr = frBox.checked; reset(); });
    var uses = function (k) { return cols.indexOf(k) >= 0; };
    function ans(r, c) { return PLACES[c][1](mem[r][0], mode, fr); }
    function showCode() {
      var L = ["class " + N.B + " {"];
      if (fr && uses("friendF")) L.push("    friend void show(" + N.B + " &obj);");
      if (fr && uses("friendC")) L.push("    friend class " + N.F + ";");
      ["private", "protected", "public"].forEach(function (a) { var m = mem.filter(function (x) { return x[0] === a; }); if (m.length) { L.push(a + ":"); m.forEach(function (x) { L.push("    int " + x[1] + ";"); }); } });
      L.push("};");
      if (uses("derived") || uses("mainD") || uses("grand") || uses("friendD")) L.push("class " + N.D + " : " + mode + " " + N.B + " { ... };");
      if (uses("grand")) L.push("class Next : public " + N.D + " { ... };");
      if (uses("friendSub")) L.push("class Child : public " + N.F + " { ... };   // friendship is not inherited");
      code.innerHTML = ""; code.appendChild(codeBox(L));
    }
    function reset() { guess = {}; checked = false; score.innerHTML = ""; msg.textContent = "Click a cell to guess Yes or No, then press Check."; draw(); showCode(); }
    function draw() {
      grid.innerHTML = "";
      var t = h("table.lt-tbl.lt-oo-grid", h("thead", h("tr", h("th", "Member"), cols.map(function (c) { return h("th", T(PLACES[c][0])); }))));
      var b = h("tbody");
      mem.forEach(function (m, r) {
        b.appendChild(h("tr", h("td", m[0] + " " + m[1]), cols.map(function (c) {
          var k = r + c, a = ans(r, c), g = guess[k];
          var lab = checked ? (a[0] ? "Yes" : "No") : g == null ? "?" : g ? "Yes" : "No";
          var bt = h("button" + (checked && g != null ? (g === a[0] ? ".ok" : ".bad") : ""), { type: "button", "aria-label": m[1] + " from " + T(PLACES[c][0]), onclick: function () {
            if (checked) { msg.innerHTML = "<b>" + esc(m[1]) + "</b>, " + esc(T(PLACES[c][0])) + ": " + (a[0] ? "allowed. " : "compile error. ") + esc(T(a[1])); return; }
            guess[k] = guess[k] == null ? true : guess[k] ? false : null; if (guess[k] == null) delete guess[k]; draw();
          } }, lab);
          return h("td", bt);
        })));
      });
      t.appendChild(b); grid.appendChild(h("div.lt-tw", t));
    }
    function check() {
      checked = true; var ok = 0, n = 0;
      mem.forEach(function (m, r) { cols.forEach(function (c) { n++; if (guess[r + c] === ans(r, c)[0]) ok++; }); });
      score.innerHTML = ""; score.appendChild(LT.stats([["Right", ok + " of " + n]]));
      msg.textContent = "Green cells were right, red ones wrong, plain ones you skipped. Click any cell to read why.";
      draw();
    }
    ap(el, LT.row(cfg.modes === false ? null : LT.field("Inheritance mode", modeSel), uses("friendF") || uses("friendC") ? h("label.lt-field", h("span", "Friend declarations"), h("span", frBox, " present")) : null,
      LT.btn("Check", check, "primary"), LT.btn("Start again", reset, "ghost")), code, grid, score, msg);
    reset();
  });

  /* =====================================================================
     staticcount: one shared static counter versus a copy in every object
     ===================================================================== */
  LT.register("staticcount", function (el, cfg) {
    var C = cfg.cls || "TimePortal", F = cfg.field || "destination", S = cfg.counter || "portalCount", fn = cfg.fn || "showTotalPortals";
    var names = cfg.values || ["1947", "2050", "Jurassic era", "Mars", "Ice age"];
    var objs = [], shared = 0, made = 0, out = [], isStatic = true, dec = false;
    var stBox = h("input", { type: "checkbox" }), decBox = h("input", { type: "checkbox" }); stBox.checked = true;
    var val = LT.input(names[0], { size: 12 }), area = h("div"), con = LT.out(), code = h("div"), ex = h("div.lt-explain");
    stBox.addEventListener("change", function () { isStatic = stBox.checked; restart("Changed the class. All objects were cleared."); });
    decBox.addEventListener("change", function () { dec = decBox.checked; restart("Changed the destructor. All objects were cleared."); });
    function restart(m) { objs = []; shared = 0; made = 0; out = []; ex.textContent = m; draw(); }
    function create() {
      var v = val.value.trim(); if (!v || v.length > 20) { ex.textContent = "Type a short value (1 to 20 characters) for " + F + "."; return; }
      if (objs.length >= 8) { ex.textContent = "Eight objects are enough to see the idea. Destroy one first."; return; }
      made++; var o = { id: made, v: v, own: isStatic ? null : 0 };
      if (isStatic) shared++; else o.own++;
      objs.push(o); out.push(C + " p" + made + " created (" + v + ")");
      ex.textContent = isStatic ? "The constructor ran " + S + "++ on the one shared variable. It is now " + shared + "." : "The constructor ran " + S + "++ on this object's own copy, which started at 0, so it is 1. The other objects are not affected.";
      val.value = names[made % names.length]; draw();
    }
    function destroy(o) {
      objs.splice(objs.indexOf(o), 1); out.push("p" + o.id + " destroyed");
      if (dec && isStatic) shared--;
      ex.textContent = dec ? (isStatic ? "The destructor ran " + S + "--, so the shared count is " + shared + ": it now counts objects that are alive." : "The destructor decreased p" + o.id + "'s own copy, which vanished with the object anyway.") : "The destructor does not change the counter, so it still counts every object ever created.";
      draw();
    }
    function show() {
      if (isStatic) { out.push(C + "::" + fn + "() prints " + shared); ex.textContent = "A static function is called with the class name. It needs no object and reads the shared " + S + "."; }
      else { out.push("error: cannot call " + fn + "() without an object"); ex.textContent = "With a non-static counter there is nothing class-wide to report: each object has its own " + S + ", and a static function has no object to read it from."; }
      draw();
    }
    function draw() {
      area.innerHTML = "";
      area.appendChild(h("div.lt-oo-box.on", h("h5", isStatic ? "static int " + S + " (one for the class)" : "no shared counter"), isStatic ? h("b", { style: { "font-size": "1.3rem" } }, String(shared)) : h("small", "each object holds its own copy")));
      objs.forEach(function (o) {
        area.appendChild(h("div.lt-oo-box", h("h5", "p" + o.id), h("div", F + " = \"" + o.v + "\""), isStatic ? h("small", S + " lives in the class") : h("div", S + " = " + o.own), h("div", LT.btn("Destroy", function () { destroy(o); }, "ghost"))));
      });
      if (!objs.length) area.appendChild(h("p.lt-note", "No objects yet. The static member already exists, before any object is made."));
      con.textContent = out.slice(-8).join("\n");
      code.innerHTML = "";
      code.appendChild(codeBox(["class " + C + " {", "    string " + F + ";", "    " + (isStatic ? "static " : "") + "int " + S + (isStatic ? ";" : " = 0;"), "public:", "    " + C + "(string d) : " + F + "(d) { " + S + "++; }", "    ~" + C + "() {" + (dec ? " " + S + "--; " : " ") + "}", "    static void " + fn + "() { cout << " + (isStatic ? S : "/* which object? */ 0") + "; }", "};", isStatic ? "int " + C + "::" + S + " = 0;   // defined once, outside the class" : "// nothing to define outside"]));
    }
    ap(el, LT.row(LT.field(F, val), LT.btn("Create object", create, "primary"), LT.btn(C + "::" + fn + "()", show), LT.btn("Clear", function () { restart("Cleared."); }, "ghost")),
      LT.row(h("label.lt-field", h("span", "Counter"), h("span", stBox, " static")), h("label.lt-field", h("span", "Destructor"), h("span", decBox, " does " + S + "--"))),
      ex, h("div.lt-split", h("div", area, h("p.lt-note", "Console"), con), code));
    restart("Create a few objects and watch the counter.");
  });

  /* =====================================================================
     constcheck: const objects, const and static member functions
     ===================================================================== */
  var CSTMT = [
    ["read", "cout << happiness;", "read a data member"],
    ["write", "happiness = 10;", "change a data member"],
    ["mut", "viewCount++;", "change a mutable member"],
    ["stat", "totalPets++;", "change a static member"],
    ["cmem", "species = \"cat\";", "change a const data member"],
    ["callc", "getName();", "call a const member function"],
    ["calln", "feed();", "call a non-const member function"],
    ["this", "cout << this->name;", "use this"]
  ];
  var CFN = [["const", "void show() const"], ["plain", "void update()"], ["static", "static void report()"]];
  function constBody(fk, sk) {
    var P = "VirtualPet::";
    if (fk === "static") {
      if (sk === "stat") return [true, "A static function may use static members: they belong to the class, not to an object."];
      if (sk === "this") return [false, "error: 'this' is unavailable for static member functions"];
      if (sk === "callc" || sk === "calln") return [false, "error: cannot call member function '" + (sk === "callc" ? "string " + P + "getName() const" : "void " + P + "feed()") + "' without object"];
      return [false, "error: invalid use of member '" + P + ({ read: "happiness", write: "happiness", mut: "viewCount", cmem: "species" }[sk]) + "' in static member function"];
    }
    if (sk === "cmem") return [false, "error: assignment of read-only member '" + P + "species' (a const data member can only be set in the constructor's initializer list)"];
    if (fk === "plain") return [true, "A normal member function may read and change the object."];
    if (sk === "write") return [false, "error: assignment of member '" + P + "happiness' in read-only object"];
    if (sk === "calln") return [false, "error: passing 'const VirtualPet' as 'this' argument discards qualifiers (feed() might change the object)"];
    if (sk === "mut") return [true, "mutable members may change even inside a const function (useful for counters and caches)."];
    if (sk === "stat") return [true, "A static member is not part of the object, so a const function may change it."];
    if (sk === "this") return [true, "Inside a const function this has type const VirtualPet*, so reading through it is fine."];
    return [true, "Reading is always allowed in a const function."];
  }
  function constCall(ok, fk) {
    if (ok === "const" && fk === "plain") return [false, "error: passing 'const VirtualPet' as 'this' argument discards qualifiers. A const object may only call const (or static) functions."];
    return [true, fk === "static" ? "A static function can be called through any object, or as VirtualPet::report()." : "This call is allowed."];
  }
  LT.register("constcheck", function (el, cfg) {
    var oSel = LT.select([["plain", "VirtualPet p(\"Tom\");"], ["const", "const VirtualPet p(\"Tom\");"]], "const", go, "Object");
    var fSel = LT.select(CFN.map(function (f) { return [f[0], f[1]]; }), "const", go, "Function");
    var sSel = LT.select(CSTMT.map(function (s) { return [s[0], s[2] + ": " + s[1]]; }), "write", go, "Statement");
    var code = h("div"), res = h("div"), grid = h("div");
    function go() {
      var ok = oSel.value, fk = fSel.value, sk = sSel.value, st = CSTMT.filter(function (s) { return s[0] === sk; })[0], fn = CFN.filter(function (f) { return f[0] === fk; })[0];
      var b = constBody(fk, sk), c = constCall(ok, fk), call = "p." + fn[1].replace(/^.*void /, "").replace(/ const$/, "") + ";";
      code.innerHTML = ""; code.appendChild(codeBox(["class VirtualPet {", "    string name;", "    int happiness = 5;", "    mutable int viewCount = 0;", "    static int totalPets;", "    const string species;", "public:", "    VirtualPet(string n) : name(n), species(\"dog\") {}", "    string getName() const { return name; }", "    void feed() { happiness++; }", "    " + fn[1] + " {", "        " + st[1] + (b[0] ? "" : "      // ✘"), "    }", "};", "int VirtualPet::totalPets = 0;", "", "int main() {", "    " + oSel.options[oSel.selectedIndex].text, "    " + call + (c[0] ? "" : "      // ✘"), "}"], b[0] ? (c[0] ? -1 : 18) : 11));
      res.innerHTML = "";
      ap(res, h("p", { html: "<b>Inside the function:</b> " + (b[0] ? '<span class="lt-good">compiles.</span> ' : '<span class="lt-badc">does not compile.</span> ') + esc(b[1]) }),
        h("p", { html: "<b>The call in main():</b> " + (c[0] ? '<span class="lt-good">compiles.</span> ' : '<span class="lt-badc">does not compile.</span> ') + esc(c[1]) }));
    }
    function table() {
      grid.innerHTML = "";
      grid.appendChild(LT.table(["Statement inside the function"].concat(CFN.map(function (f) { return "<code>" + esc(f[1]) + "</code>"; })), CSTMT.map(function (s) {
        return ["<code>" + esc(s[1]) + "</code>"].concat(CFN.map(function (f) { return constBody(f[0], s[0])[0] ? '<span class="lt-good">✔ ok</span>' : '<span class="lt-badc">✘ error</span>'; }));
      }), { caption: "Every statement in every kind of function" }));
    }
    ap(el, LT.row(LT.field("Object in main()", oSel), LT.field("Member function", fSel), LT.field("Statement in its body", sSel)), res, code, LT.btn("Show the full table", table, "ghost"), grid);
    go();
  });

  /* =====================================================================
     lifetime engine: parse a small C++ program, list constructor and destructor calls in order
     ===================================================================== */
  function stripBlocks(s) { var t; do { t = s; s = s.replace(/\{[^{}]*\}/g, ";"); } while (s !== t); return s; }
  function matchBrace(s, i) { var d = 0; for (var k = i; k < s.length; k++) { if (s[k] === "{") d++; else if (s[k] === "}") { d--; if (!d) return k; } } return -1; }
  function parseClasses(src) {
    var cls = {}, order = [], re = /\b(class|struct)\s+(\w+)\s*(?::\s*([^{;]+))?\{/g, m;
    while ((m = re.exec(src))) {
      var open = src.indexOf("{", m.index + m[0].length - 1), close = matchBrace(src, open);
      if (close < 0) return { err: "The braces of class " + m[2] + " do not match." };
      var body = src.slice(open + 1, close), flat = stripBlocks(body);
      var c = { n: m[2], bases: [], mems: [], vd: /virtual\s+~\s*\w+/.test(body), poly: /\bvirtual\b/.test(body) };
      (m[3] || "").split(",").forEach(function (b) { b = b.trim(); if (!b) return; var w = b.split(/\s+/); c.bases.push({ n: w[w.length - 1], virt: w.indexOf("virtual") >= 0 }); });
      cls[c.n] = c; order.push(c.n); c.flat = flat;
    }
    order.forEach(function (n) {
      var c = cls[n];
      c.flat.split(/[;:]/).forEach(function (st) {
        var mm = st.trim().match(/^(?:const\s+)?(\w+)\s+(\w+)\s*(?:\[(\d+)\])?\s*(?:=.*)?$/);
        if (mm && cls[mm[1]] && mm[1] !== n) c.mems.push({ t: mm[1], n: mm[2], cnt: mm[3] ? +mm[3] : 0 });
      });
      delete c.flat;
    });
    for (var n in cls) for (var i = 0; i < cls[n].bases.length; i++) if (!cls[cls[n].bases[i].n]) return { err: "Base class " + cls[n].bases[i].n + " of " + n + " is not defined above." };
    function cyc(n, seen) { if (seen[n]) return true; seen[n] = 1; var r = cls[n].bases.some(function (b) { return cyc(b.n, seen); }) || cls[n].mems.some(function (m) { return cyc(m.t, seen); }); delete seen[n]; return r; }
    for (n in cls) if (cyc(n, {})) return { err: "Class " + n + " contains or derives from itself." };
    return { cls: cls, order: order };
  }
  function isBase(cls, B, D) { return B === D || cls[D].bases.some(function (b) { return isBase(cls, B, b.n); }); }
  function virtDtor(cls, C) { return cls[C].vd || cls[C].bases.some(function (b) { return virtDtor(cls, b.n); }); }
  function runLifetime(src) {
    var P = parseClasses(src); if (P.err) return P;
    var cls = P.cls, ev = [], live = [], lines = src.split("\n"), scopes = [[]], ptrs = {}, notes = [];
    function snap() { return live.map(function (o) { return o; }); }
    function E(k, txt, line, d) { ev.push({ k: k, t: txt, line: line, d: d || 0, live: snap() }); }
    function make(C, name, line, where, cnt) {
      var label = name + " (" + C + (cnt ? "[" + cnt + "]" : "") + ", " + where + ")";
      for (var i = 0; i < (cnt || 1); i++) buildList(cls, C, cnt ? name.replace(/^\*/, "") + "[" + i + "]" : name).forEach(function (x, k, a) { if (k === a.length - 1 && i === 0) live.push(label); E("ctor", x.c + "()  ←  " + x.r, line, k === a.length - 1 ? 0 : 1); });
      return label;
    }
    function kill(C, name, line, label, cnt, as) {
      for (var i = (cnt || 1) - 1; i >= 0; i--) {
        var L = buildList(cls, as || C, cnt ? name.replace(/^\*/, "") + "[" + i + "]" : name).reverse();
        L.forEach(function (x, k) { if (k === L.length - 1 && i === 0) { var j = live.indexOf(label); if (j >= 0) live.splice(j, 1); } E("dtor", "~" + x.c + "()  ←  " + x.r, line, k === 0 ? 0 : 1); });
      }
    }
    function leave(line, why) { var s = scopes.pop(); if (s.length) E("note", why, line); for (var i = s.length - 1; i >= 0; i--) kill(s[i].c, s[i].n, line, s[i].label, s[i].cnt); }
    // globals: statements at file level outside classes and functions
    var top = stripBlocks(src);
    var globals = [];
    top.split(";").forEach(function (st) { var m = st.trim().match(/^(\w+)\s+(\w+)\s*(\(.*\))?$/); if (m && cls[m[1]]) globals.push({ c: m[1], n: m[2] }); });
    var mi = src.search(/\bint\s+main\s*\(/);
    if (mi < 0) return { err: "Write an int main() { ... } so there is something to run." };
    var open = src.indexOf("{", mi), close = matchBrace(src, open); if (close < 0) return { err: "The braces of main() do not match." };
    var lineOf = function (pos) { return src.slice(0, pos).split("\n").length - 1; };
    var mainLine = lineOf(mi);
    globals.forEach(function (g) { var ln = lines.findIndex(function (l) { return new RegExp("^\\s*" + g.c + "\\s+" + g.n + "\\b").test(l); }); g.label = make(g.c, g.n, ln, "global"); });
    if (globals.length) E("note", "Global objects are built before main() starts.", mainLine);
    E("note", "main() starts.", mainLine);
    var buf = "", ended = false, loopWarn = false;
    for (var p = open + 1; p < close && !ended; p++) {
      var ch = src[p];
      if (ch === "{") { if (/\b(for|while|do)\b/.test(buf) && !loopWarn) { notes.push("Loops are not simulated: a loop body is run once here."); loopWarn = true; } buf = ""; scopes.push([]); E("note", "Enter a new block { }.", lineOf(p)); continue; }
      if (ch === "}") { if (scopes.length > 1) leave(lineOf(p), "Leave the block: its objects die, newest first."); buf = ""; continue; }
      if (ch === '"') { var q = src.indexOf('"', p + 1); buf += src.slice(p, q + 1); p = q; continue; }
      if (ch !== ";") { buf += ch; continue; }
      var st = buf.replace(/\s+/g, " ").trim(), ln = lineOf(p), m; buf = "";
      if (!st) continue;
      if (/^return\b/.test(st)) { ended = true; break; }
      if ((m = st.match(/^cout\s*<<(.*)$/))) { var s = (m[1].match(/"([^"]*)"/g) || []).map(function (x) { return x.slice(1, -1); }).join(""); if (s) E("out", "prints: " + s.replace(/\\n/g, ""), ln); continue; }
      if ((m = st.match(/^(\w+)\s*\*\*\s*(\w+)\s*=\s*new\s+(\w+)\s*\*\s*\[\s*(\d+)\s*\]$/)) && cls[m[1]]) { ptrs[m[2]] = { arr: true, st: m[1] }; E("note", "new " + m[1] + "*[" + m[4] + "] makes an array of pointers only. No object is built yet.", ln); continue; }
      if ((m = st.match(/^(?:(\w+)\s*\*\s*)?(\w+(?:\[\d+\])?)\s*=\s*new\s+(\w+)\s*(?:\[\s*(\d+)\s*\]|\(.*\))?$/))) {
        var stt = m[1] || (ptrs[m[2]] && ptrs[m[2]].st) || (ptrs[m[2].replace(/\[.*/, "")] || {}).st, dyn = m[3], key = m[2];
        if (!cls[dyn]) { E("warn", "Class " + dyn + " is not defined above, so this line is skipped.", ln); continue; }
        if (!stt || !cls[stt]) stt = dyn;
        if (!isBase(cls, stt, dyn)) return { err: "Line " + (ln + 1) + ": " + an(stt) + "* cannot point to " + an(dyn) + ", because " + dyn + " does not derive from " + stt + "." };
        if (ptrs[key] && ptrs[key].label && live.indexOf(ptrs[key].label) >= 0) E("warn", key + " is pointed somewhere new, but the old object was never deleted: memory leak.", ln);
        E("note", "new allocates heap memory, then the constructors run.", ln);
        ptrs[key] = { st: stt, dyn: dyn, cnt: m[4] ? +m[4] : 0, line: ln };
        ptrs[key].label = make(dyn, "*" + key, ln, "heap", ptrs[key].cnt); continue;
      }
      if ((m = st.match(/^delete\s*(\[\s*\])?\s*(\w+(?:\[\d+\])?)$/))) {
        var pp = ptrs[m[2]];
        if (pp && pp.arr) { E("note", "delete[] " + m[2] + " frees the array of pointers only. The objects it pointed to must be deleted one by one first.", ln); continue; }
        if (!pp || live.indexOf(pp.label) < 0) { E("warn", "delete " + m[2] + ": nothing live to delete here (deleting twice is undefined behaviour).", ln); continue; }
        if (!!m[1] !== !!pp.cnt) E("warn", m[1] ? "delete[] used on a single object: undefined behaviour." : "delete (without []) used on an array from new[]: undefined behaviour, usually only one destructor runs.", ln);
        if (pp.st !== pp.dyn && !virtDtor(cls, pp.st)) {
          E("warn", "Deleting " + an(pp.dyn) + " through " + an(pp.st) + "* whose destructor is not virtual: undefined behaviour. In practice only ~" + pp.st + "() runs and the " + pp.dyn + " part is never cleaned up.", ln);
          kill(pp.dyn, "*" + m[2], ln, pp.label, 0, pp.st);
        } else kill(pp.dyn, "*" + m[2], ln, pp.label, m[1] ? pp.cnt : 0);
        E("note", "Then the heap memory is released.", ln); continue;
      }
      if ((m = st.match(/^(?:const\s+)?(\w+)\s+(.+)$/)) && cls[m[1]]) {
        splitArgs(m[2].replace(/=\s*\w+\s*\(.*?\)/g, "")).forEach(function (d) {
          var dm = d.trim().match(/^(\w+)\s*(?:\[\s*(\d+)\s*\])?\s*(?:\(.*\)|\{.*\})?$/);
          if (!dm) return;
          var cnt = dm[2] ? +dm[2] : 0;
          if (cnt > 6) { E("warn", "Arrays are drawn up to 6 objects. Only 6 are shown.", ln); cnt = 6; }
          var label = make(m[1], dm[1], ln, "stack", cnt);
          scopes[scopes.length - 1].push({ c: m[1], n: dm[1], label: label, cnt: cnt });
        });
      }
    }
    while (scopes.length) leave(close >= 0 ? lineOf(close) : 0, scopes.length > 1 ? "Leave the block." : "main() ends: its local objects die in reverse order of creation.");
    for (var k in ptrs) if (ptrs[k].label && live.indexOf(ptrs[k].label) >= 0) E("warn", ptrs[k].label + " was never deleted: its destructor never runs (memory leak).", lineOf(close));
    for (var g = globals.length - 1; g >= 0; g--) kill(globals[g].c, globals[g].n, lineOf(close), globals[g].label);
    if (globals.length) E("note", "Global objects die after main() returns.", lineOf(close));
    return { ev: ev, lines: lines, notes: notes, n: ev.filter(function (e) { return e.k === "ctor"; }).length, d: ev.filter(function (e) { return e.k === "dtor"; }).length };
  }
  LT.register("lifetime", function (el, cfg) {
    var pres = cfg.presets || [], cur = 0, R = null;
    var ta = h("textarea.lt-mono", { rows: 10, spellcheck: "false", "aria-label": "Program" }), err = LT.err(), stats = h("div");
    var codeEl = h("div"), logEl = h("ol.lt-oo-log"), liveEl = h("div"), ex = h("div.lt-explain"), edit = h("details", h("summary", "Edit the program"), ta, LT.btn("Run my version", run, "primary"));
    var pl = LT.player({ frames: 1, ms: 800, render: render });
    var tog = h("div.lt-acts");
    function load(i) { cur = i; ta.value = pres[i].code; tog.innerHTML = ""; (pres[i].toggles || []).forEach(function (t0) { var t = t0.slice(); tog.appendChild(LT.btn(t[0], function () { ta.value = ta.value.split(t[1]).join(t[2]); var x = t[1]; t[1] = t[2]; t[2] = x; run(); }, "ghost")); }); run(); }
    function run() {
      setErr(err); R = runLifetime(ta.value);
      if (R.err) { setErr(err, R.err); R = null; pl.reset(1); return; }
      if (!R.ev.length) { setErr(err, "No objects were made. Declare objects of the classes inside main()."); R = null; pl.reset(1); return; }
      stats.innerHTML = ""; stats.appendChild(LT.stats([["Constructor calls", R.n], ["Destructor calls", R.d], ["Steps", R.ev.length]]));
      R.notes.forEach(function (n) { stats.appendChild(LT.note(n)); });
      pl.reset(R.ev.length);
    }
    function render(i) {
      if (!R) { codeEl.innerHTML = ""; logEl.innerHTML = ""; liveEl.innerHTML = ""; ex.textContent = ""; return; }
      var e = R.ev[i];
      codeEl.innerHTML = ""; codeEl.appendChild(codeBox(R.lines, e.line));
      logEl.innerHTML = "";
      R.ev.forEach(function (x, k) {
        if (x.k === "note") return;
        var li = h("li" + (k === i ? ".now" : k > i ? ".dim" : ""), { style: { "margin-left": x.d * 1.1 + "rem" } }, x.k === "warn" ? "⚠ " + x.t : x.t);
        if (x.k === "warn") li.classList.add("lt-badc"); if (x.k === "out") li.classList.add("lt-good");
        logEl.appendChild(li);
      });
      liveEl.innerHTML = "";
      e.live.forEach(function (o) { liveEl.appendChild(h("div.lt-oo-box" + (/heap/.test(o) ? ".on" : /global/.test(o) ? ".ok" : ""), o)); });
      if (!e.live.length) liveEl.appendChild(h("p.lt-note", "No objects alive."));
      ex.textContent = e.k === "ctor" ? "Constructor: " + e.t.replace("  ←  ", " runs for ") + "." : e.k === "dtor" ? "Destructor: " + e.t.replace("  ←  ", " runs for ") + "." : e.t;
    }
    ap(el, pres.length > 1 ? LT.row(LT.field("Example", LT.select(opts(pres), 0, function () { load(+this.value); }, "Example"))) : null, tog, err, stats, pl.el, ex,
      h("div.lt-split", h("div", h("p.lt-note", "Program"), codeEl, edit), h("div", h("p.lt-note", "Calls in order (indented: parts built for a bigger object)"), logEl, h("p.lt-note", "Objects alive now"), liveEl)));
    load(0);
  });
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
     copydiagram: shallow versus deep copy of an object that owns heap memory
     ===================================================================== */
  function copySteps(mode, kind, vals, nv) {
    var S = [], A = "0x1a40", B = "0x1a80";
    var b1 = kind === "ptr" ? { title: "\"C++\"", n: vals.length, p: A } : { title: "\"C++\"", pages: vals[0] };
    var heap = {}, b2 = null, out = "";
    function snap(line, msg, bad) { S.push({ b1: JSON.parse(JSON.stringify(b1)), b2: b2 && JSON.parse(JSON.stringify(b2)), heap: JSON.parse(JSON.stringify(heap)), line: line, msg: msg, out: out, bad: bad }); }
    if (kind === "ptr") {
      heap[A] = { v: vals.slice(), free: false };
      snap(0, "b1 is built. Its constructor allocates an int array on the heap and b1.reviews holds its address.");
      if (mode === "shallow") { b2 = { title: b1.title, n: b1.n, p: A }; snap(1, "The default copy constructor copies every member as it is. b2.reviews gets the same address: both objects now point at one array."); }
      else { heap[B] = { v: vals.slice(), free: false }; b2 = { title: b1.title, n: b1.n, p: B }; snap(1, "The deep copy constructor allocates a new array and copies the numbers into it. b2 has its own memory."); }
      heap[b2.p].v[0] = nv; snap(2, "b2.reviews[0] = " + nv + " writes into " + (mode === "shallow" ? "the shared array, so b1 sees the change too." : "b2's own array only."));
      out = "b1 reviews: " + heap[A].v.join(" "); snap(3, mode === "shallow" ? "b1 prints the changed value even though we only changed b2." : "b1 still prints its original values.");
      heap[b2.p].free = true; snap(4, "b2 is destroyed first (reverse order). Its destructor runs delete[] reviews." + (mode === "shallow" ? " That frees the array b1 still points to: b1.reviews is now a dangling pointer." : ""), mode === "shallow");
      if (mode === "shallow") snap(4, "Then b1's destructor runs delete[] on the same address again. Freeing memory twice is undefined behaviour: the program usually crashes (double free).", true);
      else { heap[A].free = true; snap(4, "Then b1's destructor frees b1's own array. Each block was freed exactly once."); }
    } else {
      snap(0, "b1 is built with a title and a page count. Nothing lives on the heap.");
      b2 = { title: b1.title, pages: b1.pages }; snap(1, "The default copy copies each member. A string copies its own text, so b2 is fully separate.");
      b2.pages = nv; snap(2, "b2.pages = " + nv + " changes only b2.");
      out = "b1 pages: " + b1.pages; snap(3, "b1 keeps its value. With no pointer members the default (member-wise) copy is already safe.");
      snap(4, "Both objects are destroyed at the closing brace, b2 first. Nothing is freed twice.");
    }
    return S;
  }
  LT.register("copydiagram", function (el, cfg) {
    var mode = cfg.mode || "shallow", kind = cfg.kind || "ptr";
    var mSel = LT.select([["shallow", "Default copy (shallow)"], ["deep", "My copy constructor (deep)"]], mode, function () { mode = mSel.value; run(); }, "Copy");
    var kSel = LT.select([["ptr", "Book with int* reviews"], ["plain", "Book with string title, int pages"]], kind, function () { kind = kSel.value; mSel.disabled = kind === "plain"; run(); }, "Members");
    var vIn = LT.input(cfg.values || "4 5 3", { size: 10, on: run, change: true }), nIn = LT.input("9", { size: 4, on: run, change: true });
    var err = LT.err(), codeEl = h("div"), mem = h("div"), ex = h("div.lt-explain"), con = LT.out(), S = [];
    var pl = LT.player({ frames: 1, ms: 1200, render: render });
    function code() {
      var ptr = kind === "ptr", deep = mode === "deep";
      return [ptr ? "Book b1(\"C++\", {" + vIn.value.trim().split(/\s+/).join(", ") + "});" : "Book b1(\"C++\", " + (vIn.value.trim().split(/\s+/)[0]) + ");",
        "Book b2 = b1;            // " + (ptr ? (deep ? "Book(const Book &o): new int[n], copy values" : "default copy: reviews = o.reviews") : "member-wise copy"),
        ptr ? "b2.reviews[0] = " + nIn.value.trim() + ";" : "b2.pages = " + nIn.value.trim() + ";", ptr ? "b1.show();" : "cout << b1.pages;", "}                        // ~Book(): " + (ptr ? "delete[] reviews;" : "nothing to free")];
    }
    function run() {
      setErr(err);
      var v = vIn.value.trim().split(/[\s,]+/).filter(Boolean), nv = nIn.value.trim();
      if (!v.length || v.length > 6 || v.some(function (x) { return !/^-?\d{1,6}$/.test(x); })) return setErr(err, "Type 1 to 6 whole numbers for the starting values.");
      if (kind === "plain") v = v.slice(0, 1);
      if (!/^-?\d{1,6}$/.test(nv)) return setErr(err, "The new value must be a whole number.");
      S = copySteps(kind === "plain" ? "shallow" : mode, kind, v.map(Number), +nv); pl.reset(S.length);
    }
    function obj(name, o, s) {
      var rows = [h("div", "title = " + o.title)];
      if (o.pages != null) rows.push(h("div", "pages = " + o.pages));
      else { var blk = s.heap[o.p]; rows.push(h("div", "n = " + o.n), h("div", { class: blk.free ? "lt-badc" : (o.p === "0x1a40" ? "lt-good" : "") }, "reviews = " + o.p + (blk.free ? " (dangling)" : " →"))); }
      return h("div.lt-oo-box", h("h5", name), rows);
    }
    function render(i) {
      var s = S[i]; if (!s) return;
      codeEl.innerHTML = ""; codeEl.appendChild(codeBox(code(), s.line));
      mem.innerHTML = "";
      var stack = h("div", h("p.lt-note", "Stack"), obj("b1", s.b1, s), s.b2 ? obj("b2", s.b2, s) : null);
      var heap = h("div", h("p.lt-note", "Heap"));
      Object.keys(s.heap).forEach(function (a) { var b = s.heap[a]; heap.appendChild(h("div.lt-oo-box" + (b.free ? ".bad.dim" : a === "0x1a40" ? ".ok" : ".on"), h("h5", a + (b.free ? " (freed)" : "")), h("div.lt-cells", b.v.map(function (x, k) { return h("span.lt-cell", String(x), h("small", "[" + k + "]")); })))); });
      if (!Object.keys(s.heap).length) heap.appendChild(h("p.lt-note", "Empty"));
      mem.appendChild(h("div.lt-split", stack, heap));
      ex.innerHTML = (s.bad ? '<b class="lt-badc">Problem. </b>' : "") + esc(s.msg); con.textContent = s.out;
    }
    ap(el, LT.row(LT.field("Members", kSel), LT.field("Copy", mSel), LT.field("Starting values", vIn), LT.field("New value for the copy", nIn), LT.btn("Run", run, "primary")), err, pl.el, ex,
      h("div.lt-split", h("div", codeEl, h("p.lt-note", "Console"), con), mem));
    mSel.disabled = kind === "plain"; run();
  });

  /* =====================================================================
     relations: association, aggregation, composition
     ===================================================================== */
  var REL = {
    association: { sym: "plain line (often with an arrow)", own: "Neither object owns the other. They only know each other, usually through a pointer or reference passed in.", die: "survive", code: function (W, P) { return ["class " + W + " {", "public:", "    void work(" + P + " &p) {   // uses p for a while", "        ...", "    }", "};"]; } },
    aggregation: { sym: "hollow diamond at the whole", own: "The whole holds the part (a pointer to an outside object) but does not own it.", die: "survive", code: function (W, P) { return ["class " + W + " {", "    vector<" + P + "*> list;     // pointers to outside objects", "public:", "    void add(" + P + " *p) { list.push_back(p); }", "    // no delete here: " + W + " does not own them", "};"]; } },
    composition: { sym: "filled diamond at the whole", own: "The whole owns the part: it creates it, and the part cannot exist on its own.", die: "die", code: function (W, P) { return ["class " + W + " {", "    " + P + " part;              // member object, built with " + W, "public:", "    " + W + "() : part() {}", "    // part is destroyed automatically with " + W, "};"]; } }
  };
  function relSvg(W, P, type, dead) {
    var k = [], wW = Math.max(90, W.length * 8 + 24), pW = Math.max(90, P.length * 8 + 24), x2 = 300 - pW + 10;
    k.push(LT.svg("rect", { x: 10, y: 20, width: wW, height: 40, rx: 4, class: "lt-node" + (dead ? " bad" : "") }), LT.svg("text", { x: 10 + wW / 2, y: 45, "text-anchor": "middle" }, W));
    var pDead = dead && type === "composition";
    k.push(LT.svg("rect", { x: x2, y: 20, width: pW, height: 40, rx: 4, class: "lt-node" + (pDead ? " bad" : dead ? " ok" : "") }), LT.svg("text", { x: x2 + pW / 2, y: 45, "text-anchor": "middle" }, P));
    var a = 10 + wW, b = x2;
    if (type === "association") { k.push(LT.svg("line", { x1: a, y1: 40, x2: b, y2: 40, class: "lt-edge" }), LT.svg("polyline", { points: (b - 10) + ",34 " + b + ",40 " + (b - 10) + ",46", class: "lt-edge" })); }
    else { k.push(LT.svg("polygon", { points: a + ",40 " + (a + 12) + ",33 " + (a + 24) + ",40 " + (a + 12) + ",47", class: "lt-edge " + (type === "composition" ? "fillm" : "hollow") }), LT.svg("line", { x1: a + 24, y1: 40, x2: b, y2: 40, class: "lt-edge" })); }
    k.push(LT.svg("text", { x: a + 30, y: 33, class: "dim s" }, "1"), LT.svg("text", { x: b - 14, y: 33, class: "dim s" }, "*"));
    if (dead) k.push(LT.svg("text", { x: 10 + wW / 2, y: 76, "text-anchor": "middle", class: "dim s" }, "destroyed"), LT.svg("text", { x: x2 + pW / 2, y: 76, "text-anchor": "middle", class: "dim s" }, pDead ? "destroyed too" : "still alive"));
    return LT.svg("svg", { viewBox: "0 0 " + (x2 + pW + 12) + " 86", class: "lt-svgbox lt-oo-svg", role: "img", "aria-label": W + " and " + P + ": " + type, style: "max-width:460px" }, k);
  }
  LT.register("relations", function (el, cfg) {
    var sc = cfg.scenarios || [], cur = 0, shown = null, dead = false;
    var story = h("p.lt-qtext"), btns = h("div.lt-acts"), res = h("div"), pic = h("div"), codeEl = h("div"), ex = h("div.lt-explain"), score = { ok: 0, n: 0 }, sc2 = h("div");
    function load(i) { cur = i; shown = null; dead = false; draw(); }
    function guess(t) {
      var s = sc[cur]; if (shown) return;
      shown = t; score.n++; if (t === s.type) score.ok++;
      ex.innerHTML = (t === s.type ? '<b class="lt-good">Right.</b> ' : '<b class="lt-badc">Not quite.</b> It is ' + s.type + ". ") + esc(s.why || REL[s.type].own);
      draw();
    }
    function draw() {
      var s = sc[cur]; story.innerHTML = esc(s.story);
      btns.innerHTML = "";
      ["association", "aggregation", "composition"].forEach(function (t) { var b = LT.btn(t[0].toUpperCase() + t.slice(1), function () { guess(t); }); if (shown && t === s.type) b.classList.add("on"); btns.appendChild(b); });
      if (!shown) { ex.textContent = "Which relationship is it? Pick one."; res.innerHTML = ""; pic.innerHTML = ""; codeEl.innerHTML = ""; sc2.innerHTML = ""; return; }
      var R = REL[s.type];
      pic.innerHTML = ""; pic.appendChild(relSvg(s.whole, s.part, s.type, dead));
      res.innerHTML = ""; ap(res, LT.stats([["UML symbol", R.sym], ["If the " + s.whole + " is destroyed, the " + s.part + " objects", R.die]]),
        LT.btn(dead ? "Bring it back" : "Destroy the " + s.whole, function () { dead = !dead; draw(); }, dead ? "ghost" : "primary"));
      codeEl.innerHTML = ""; codeEl.appendChild(codeBox(R.code(s.whole, s.part)));
      sc2.innerHTML = ""; sc2.appendChild(LT.stats([["Score", score.ok + " of " + score.n]]));
    }
    var pick = LT.select(sc.map(function (s, i) { return [String(i), s.whole + " and " + s.part]; }), 0, function () { load(+pick.value); }, "Scenario");
    ap(el, LT.row(LT.field("Scenario", pick), LT.btn("Next scenario", function () { load((cur + 1) % sc.length); pick.value = String(cur); }, "ghost")), story, btns, ex, sc2, res, h("div.lt-split", pic, codeEl));
    if (!sc.length) { el.textContent = "No scenarios."; return; }
    load(0);
  });
})();
