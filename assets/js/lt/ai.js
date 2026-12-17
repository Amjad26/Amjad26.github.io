/* ai.js: interactive tools for the Artificial Intelligence labs 1 to 8 (Python, NumPy, pandas, search, games, genetic algorithms, regression). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt;
  LT.css("ai", [
    ".ai-plane{touch-action:manipulation;cursor:crosshair;user-select:none}",
    ".ai-plane .gl{stroke:var(--line);stroke-width:1}.ai-plane .tk{font-size:10px;fill:var(--paper-dim)}",
    ".ai-c0{fill:var(--accent);stroke:var(--accent)}.ai-c1{fill:var(--rose);stroke:var(--rose)}.ai-c2{fill:var(--teal);stroke:var(--teal)}.ai-c3{fill:var(--violet);stroke:var(--violet)}",
    ".ai-q{fill:none;stroke:var(--paper);stroke-width:2}.ai-ln{stroke:var(--paper-dim);stroke-width:1.2;stroke-dasharray:4 3;fill:none}",
    ".ai-fit{stroke:var(--accent);stroke-width:2.5;fill:none}.ai-fit2{stroke:var(--teal);stroke-width:2;stroke-dasharray:6 4;fill:none}",
    ".ai-grid{display:grid;gap:1px;background:var(--line);border:1px solid var(--line);touch-action:none;user-select:none;max-width:100%;width:max-content}",
    ".ai-grid i{width:22px;height:22px;background:var(--code-bg,var(--ink));display:block;font-style:normal;font-size:9px;line-height:22px;text-align:center;color:var(--paper-dim);transition:background .2s}",
    ".ai-grid i.w{background:var(--paper-dim)}.ai-grid i.m{background:color-mix(in srgb,var(--violet) 30%,var(--ink))}",
    ".ai-grid i.x{background:color-mix(in srgb,var(--accent) 30%,var(--ink))}.ai-grid i.f{background:color-mix(in srgb,var(--teal) 35%,var(--ink))}",
    ".ai-grid i.p{background:var(--accent);color:var(--ink)}.ai-grid i.c{outline:2px solid var(--rose);outline-offset:-2px}",
    ".ai-grid i.s,.ai-grid i.g{background:var(--rose);color:var(--ink);font-weight:700}",
    ".ai-tiles{display:grid;grid-template-columns:repeat(3,3.2rem);gap:4px;margin:.4rem 0}",
    ".ai-tiles button{height:3.2rem;font:700 1.3rem var(--mono);border-radius:8px;border:1.5px solid var(--accent);background:var(--code-bg,var(--ink));color:var(--paper);cursor:pointer}",
    ".ai-tiles button.z{visibility:hidden}",
    ".ai-code{font-family:var(--mono);font-size:.84rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.55rem .75rem;white-space:pre;overflow-x:auto;margin:.3rem 0}",
    ".ai-ttt{display:grid;grid-template-columns:repeat(3,4rem);gap:4px;margin:.4rem 0}",
    ".ai-ttt button{height:4rem;font:700 1.6rem var(--mono);border:1.5px solid var(--line);border-radius:8px;background:var(--code-bg,var(--ink));color:var(--paper);cursor:pointer;position:relative}",
    ".ai-ttt button small{position:absolute;bottom:2px;right:4px;font-size:.62rem;color:var(--paper-dim);font-weight:400}",
    ".ai-ttt button.win{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 22%,var(--ink))}",
    ".ai-jug{display:flex;gap:1.2rem;align-items:flex-end;margin:.4rem 0}.ai-jug div{width:3.4rem;border:2px solid var(--paper-dim);border-top:0;border-radius:0 0 8px 8px;position:relative;background:var(--code-bg,var(--ink))}",
    ".ai-jug div i{position:absolute;left:0;right:0;bottom:0;background:color-mix(in srgb,var(--accent) 55%,transparent);transition:height .4s}",
    ".ai-jug div b{position:absolute;top:-1.4rem;left:0;right:0;text-align:center;font:600 .8rem var(--mono)}"
  ].join(""));

  function nums(s) { return String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number); }
  function softmax(z) { var m = Math.max.apply(null, z), e = z.map(function (v) { return Math.exp(v - m); }), s = e.reduce(function (a, b) { return a + b; }, 0); return e.map(function (v) { return v / s; }); }
  // a clickable x-y plane in SVG. o: {x0,x1,y0,y1,w,h,xl,yl,click(x,y)}
  function plane(o) {
    var W = o.w || 440, H = o.h || 300, L = 42, R = 10, T = 10, B = 32;
    function X(x) { return L + (x - o.x0) / (o.x1 - o.x0) * (W - L - R); }
    function Y(y) { return H - B - (y - o.y0) / (o.y1 - o.y0) * (H - T - B); }
    var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox ai-plane", role: "img", "aria-label": o.label || "plot" });
    for (var i = 0; i <= 5; i++) {
      var xv = o.x0 + (o.x1 - o.x0) * i / 5, yv = o.y0 + (o.y1 - o.y0) * i / 5;
      svg.appendChild(LT.svg("line", { x1: X(xv), x2: X(xv), y1: T, y2: H - B, class: "gl" }));
      svg.appendChild(LT.svg("line", { x1: L, x2: W - R, y1: Y(yv), y2: Y(yv), class: "gl" }));
      svg.appendChild(LT.svg("text", { x: X(xv), y: H - B + 13, "text-anchor": "middle", class: "tk" }, F(xv, 3)));
      svg.appendChild(LT.svg("text", { x: L - 4, y: Y(yv) + 3, "text-anchor": "end", class: "tk" }, F(yv, 3)));
    }
    if (o.xl) svg.appendChild(LT.svg("text", { x: (L + W) / 2, y: H - 3, "text-anchor": "middle", class: "tk" }, o.xl));
    if (o.yl) svg.appendChild(LT.svg("text", { x: 10, y: (T + H - B) / 2, "text-anchor": "middle", class: "tk", transform: "rotate(-90 10 " + (T + H - B) / 2 + ")" }, o.yl));
    var g = LT.svg("g"); svg.appendChild(g);
    if (o.click) svg.addEventListener("click", function (e) {
      var r = svg.getBoundingClientRect(); if (!r.width) return;
      var px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
      if (px < L || px > W - R || py < T || py > H - B) return;
      o.click(o.x0 + (px - L) / (W - L - R) * (o.x1 - o.x0), o.y0 + (H - B - py) / (H - T - B) * (o.y1 - o.y0));
    });
    return { svg: svg, g: g, X: X, Y: Y, W: W, H: H, L: L, R: R, T: T, B: B, clear: function () { while (g.firstChild) g.removeChild(g.firstChild); }, add: function (t, a, k) { var e = LT.svg(t, a, k); g.appendChild(e); return e; } };
  }
  function presetRow(list, on) { return h("div.lt-acts", list.map(function (p, i) { return LT.btn(p.name || p[0], function () { on(p, i); }); })); }
  var core = LT.aiCore = LT.aiCore || {};

  /* ===== Lab 1: predict the output ===== */
  LT.register("ai-predict", function (el, cfg) {
    var items = cfg.items || [], i = 0, score = 0, tried = {};
    var head = h("div.lt-qhead"), code = h("pre.ai-code"), box = h("div"), fb = h("div.lt-explain");
    function norm(s) { return String(s).replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, "").replace(/\s+/g, " "); }).join("\n").trim(); }
    function show() {
      var it = items[i]; head.innerHTML = "<span>Snippet " + (i + 1) + " of " + items.length + "</span><span>Score " + score + "</span>";
      code.textContent = it.code; box.innerHTML = ""; fb.innerHTML = "";
      function done(ok, picked) {
        if (!tried[i]) { tried[i] = 1; if (ok) score++; }
        head.lastChild.textContent = "Score " + score;
        fb.innerHTML = '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Right." : "Not this time.") + "</b> Python prints:<pre class=\"ai-code\">" + LT.esc(it.out) + "</pre>" + (it.why || "");
      }
      if (it.opts) box.append(h("div.lt-qopts", it.opts.map(function (o) {
        return h("button.lt-qopt", { type: "button", onclick: function () { [].forEach.call(this.parentNode.children, function (b) { b.disabled = true; if (b.dataset.v === it.out) b.classList.add("ok"); }); if (o !== it.out) this.classList.add("bad"); done(o === it.out); } , "data-v": o }, h("span.lt-mono", o));
      })));
      else {
        var ta = h("textarea.lt-mono", { rows: Math.max(2, it.out.split("\n").length), "aria-label": "Your prediction", placeholder: "Type what Python prints" });
        box.append(ta, h("div.lt-acts", LT.btn("Check", function () { done(norm(ta.value) === norm(it.out)); }, "primary"), LT.btn("Show the answer", function () { tried[i] = 1; done(false); })));
      }
    }
    if (!items.length) { el.textContent = "No snippets."; return; }
    el.append(head, code, box, fb, h("div.lt-acts", LT.btn("◀ Previous", function () { i = (i - 1 + items.length) % items.length; show(); }), LT.btn("Next snippet ▶", function () { i = (i + 1) % items.length; show(); })));
    show();
  });

  /* ===== Lab 1: slicing and range explorer ===== */
  core.slice = function (n, a, b, c) {
    var st = c === "" || c == null ? 1 : +c;
    if (!isFinite(st) || st !== Math.round(st)) throw new Error("The step must be a whole number.");
    if (st === 0) throw new Error("ValueError: slice step cannot be zero");
    function fix(v, def, lo, hi) {
      if (v === "" || v == null) return def; v = +v;
      if (!isFinite(v) || v !== Math.round(v)) throw new Error("Start and stop must be whole numbers.");
      if (v < 0) { v += n; if (v < 0) v = lo; } else if (v >= n) v = hi;
      return v;
    }
    var s = st > 0 ? fix(a, 0, 0, n) : fix(a, n - 1, -1, n - 1), e = st > 0 ? fix(b, n, 0, n) : fix(b, -1, -1, n - 1), out = [];
    for (var k = s; st > 0 ? k < e : k > e; k += st) out.push(k);
    return out;
  };
  LT.register("ai-slice", function (el, cfg) {
    var seq = LT.input(cfg.seq || '"Python"', { label: "Sequence" }), A = LT.input(cfg.start || "", { size: 4, label: "start" }), B = LT.input(cfg.stop || "", { size: 4, label: "stop" }), C = LT.input(cfg.step || "", { size: 4, label: "step" });
    var mode = LT.select([["slice", "seq[start:stop:step]"], ["range", "range(start, stop, step)"]], "slice", run, "Mode");
    var cells = h("div.lt-cells"), out = LT.out(), err = LT.err(), expl = h("div.lt-explain");
    [seq, A, B, C].forEach(function (x) { x.addEventListener("input", run); });
    function parse(s) {
      s = s.trim(); var m = s.match(/^(['"])(.*)\1$/);
      if (m) return { str: true, items: m[2].split("") };
      m = s.match(/^\[(.*)\]$/) || s.match(/^\((.*)\)$/);
      if (m) return { items: m[1].trim() === "" ? [] : m[1].split(",").map(function (x) { return x.trim(); }) };
      throw new Error('Type a string in quotes, like "Python", or a list, like [10, 20, 30].');
    }
    function run() {
      err.textContent = ""; cells.innerHTML = ""; out.textContent = ""; expl.textContent = "";
      try {
        if (mode.value === "range") {
          if (A.value.trim() === "" && B.value.trim() === "") throw new Error("range needs at least a stop value.");
          var st = C.value.trim() === "" ? 1 : +C.value, a = B.value.trim() === "" ? 0 : +A.value, b = B.value.trim() === "" ? +A.value : +B.value;
          if (![a, b, st].every(function (v) { return isFinite(v) && v === Math.round(v); })) throw new Error("range only takes whole numbers.");
          if (st === 0) throw new Error("ValueError: range() arg 3 must not be zero");
          var r = []; for (var k = a; st > 0 ? k < b : k > b; k += st) { r.push(k); if (r.length > 60) break; }
          out.textContent = "list(range(" + [a, b, st].join(", ") + ")) = [" + r.slice(0, 60).join(", ") + (r.length > 60 ? ", ..." : "") + "]";
          expl.textContent = "range starts at " + a + ", adds " + st + " each time and stops before it reaches " + b + ". It gives " + (r.length > 60 ? "more than 60" : r.length) + " numbers.";
          return;
        }
        var p = parse(seq.value), n = p.items.length, idx = core.slice(n, A.value.trim(), B.value.trim(), C.value.trim());
        p.items.forEach(function (v, i) { var k = idx.indexOf(i); cells.appendChild(h("span.lt-cell" + (k >= 0 ? ".on" : ".dim"), h("small", i + " / " + (i - n)), p.str ? v : v, k >= 0 ? h("small", "#" + (k + 1)) : null)); });
        var res = idx.map(function (i) { return p.items[i]; });
        out.textContent = "seq[" + A.value.trim() + ":" + B.value.trim() + (C.value.trim() ? ":" + C.value.trim() : "") + "] = " + (p.str ? "'" + res.join("") + "'" : "[" + res.join(", ") + "]");
        expl.textContent = idx.length ? "Python takes index " + idx.join(", then ") + ". Each cell shows its positive and negative index; #1, #2 ... is the order of the result." : "No index fits, so the result is empty. Check the direction: with a negative step, start must be to the right of stop.";
      } catch (e) { err.textContent = e.message; }
    }
    el.append(LT.row(LT.field("Sequence", seq), mode), LT.row(LT.field("start", A), LT.field("stop", B), LT.field("step", C)),
      presetRow([["[::-1]", "", "", "-1"], ["[1:4]", "1", "4", ""], ["[-3:]", "-3", "", ""], ["[::2]", "", "", "2"], ["[4:1:-1]", "4", "1", "-1"], ["[10:20]", "10", "20", ""]], function (p) { mode.value = "slice"; A.value = p[1]; B.value = p[2]; C.value = p[3]; run(); }),
      err, cells, out, expl);
    run();
  });

  /* ===== Lab 2: NumPy broadcasting and reshape ===== */
  core.broadcast = function (a, b) {
    var n = Math.max(a.length, b.length), res = [], rows = [];
    for (var i = 0; i < n; i++) {
      var x = a[a.length - n + i], y = b[b.length - n + i];
      var xs = x == null ? "(missing, counts as 1)" : x, ys = y == null ? "(missing, counts as 1)" : y; x = x == null ? 1 : x; y = y == null ? 1 : y;
      var ok = x === y || x === 1 || y === 1, r = ok ? Math.max(x, y) : null;
      if (ok && x !== y) r = x === 1 ? y : x;
      rows.push([n - i, xs, ys, ok ? (x === y ? "equal" : "stretch the 1 to " + r) : "<b class=\"lt-badc\">" + x + " and " + y + " do not match</b>", ok ? r : "error"]);
      res.push(r);
    }
    return { ok: res.every(function (r) { return r != null; }), shape: res, rows: rows };
  };
  function shape(s) {
    var t = s.replace(/[()\[\]\s]/g, ""); if (t === "") return [];
    var p = t.split(",").filter(function (x) { return x !== ""; }).map(Number);
    if (!p.every(function (v) { return v === Math.round(v) && (v >= 0 || v === -1); })) throw new Error("A shape is a list of whole numbers, like (2, 3) or (3,).");
    return p;
  }
  function pshape(a) { return "(" + a.join(", ") + (a.length === 1 ? "," : "") + ")"; }
  LT.register("ai-broadcast", function (el, cfg) {
    var A = LT.input(cfg.a || "(2, 3)", { size: 10, label: "Shape of a" }), B = LT.input(cfg.b || "(3,)", { size: 10, label: "Shape of b" });
    var op = LT.select(["+", "*"], "+", run, "Operation"), err = LT.err(), res = h("div");
    var R1 = LT.input("(2, 6)", { size: 10, label: "Shape" }), R2 = LT.input("(3, -1)", { size: 10, label: "New shape" }), rout = LT.out();
    [A, B].forEach(function (x) { x.addEventListener("input", run); }); [R1, R2].forEach(function (x) { x.addEventListener("input", reshape); });
    function grid(arr, sh, cls) {
      if (sh.length === 0) return h("span.lt-cell", String(arr[0]));
      var r = sh.length === 1 ? 1 : sh[0], c = sh[sh.length - 1];
      return h("div", { style: { display: "inline-grid", "grid-template-columns": "repeat(" + c + ", auto)", gap: "3px", "margin-right": "1rem", "vertical-align": "middle" } }, arr.map(function (v, i) { return h("span.lt-cell" + (cls && cls[i] ? "." + cls[i] : ""), String(v)); }));
    }
    function run() {
      err.textContent = ""; res.innerHTML = "";
      try {
        var a = shape(A.value), b = shape(B.value);
        if (a.concat(b).some(function (v) { return v < 0; })) throw new Error("-1 is only allowed in reshape.");
        var r = core.broadcast(a, b);
        res.append(LT.table(["Dimension (from the right)", "a", "b", "Rule", "Result"], r.rows));
        if (!r.ok) { res.append(h("p.lt-errmsg", "ValueError: operands could not be broadcast together with shapes " + pshape(a) + " " + pshape(b))); return; }
        res.append(LT.stats([["a" + pshape(a) + " " + op.value + " b" + pshape(b) + " gives shape", pshape(r.shape)]]));
        var sz = function (s) { return s.reduce(function (x, y) { return x * y; }, 1); };
        if (r.shape.length <= 2 && sz(r.shape) <= 36) {
          var av = [], bv = [], i; for (i = 0; i < sz(a); i++) av.push(i + 1); for (i = 0; i < sz(b); i++) bv.push((i + 1) * 10);
          var rs = r.shape.length === 0 ? [] : r.shape, R = rs.length === 2 ? rs[0] : 1, C = rs.length ? rs[rs.length - 1] : 1, out = [], bc = [];
          var pick = function (v, s, rr, cc) { var sr = s.length === 2 ? (s[0] === 1 ? 0 : rr) : 0, sc = s.length ? (s[s.length - 1] === 1 ? 0 : cc) : 0, sC = s.length ? s[s.length - 1] : 1; return v[sr * sC + sc]; };
          for (var rr = 0; rr < R; rr++) for (var cc = 0; cc < C; cc++) { var x = pick(av, a, rr, cc), y = pick(bv, b, rr, cc); out.push(op.value === "+" ? x + y : x * y); }
          res.append(h("p.lt-note", "With a = 1, 2, 3 ... and b = 10, 20, 30 ... laid out in their shapes:"), h("div", grid(av, a), op.value + " ", grid(bv, b), " = ", grid(out, rs)));
        }
      } catch (e) { err.textContent = e.message; }
    }
    function reshape() {
      try {
        var a = shape(R1.value), b = shape(R2.value), n = a.reduce(function (x, y) { return x * y; }, 1), m1 = b.filter(function (v) { return v === -1; }).length;
        if (a.some(function (v) { return v < 0; })) throw new Error("The starting shape cannot have -1.");
        if (m1 > 1) throw new Error("ValueError: can only specify one unknown dimension");
        var known = b.filter(function (v) { return v !== -1; }).reduce(function (x, y) { return x * y; }, 1);
        if (m1) { if (known === 0 || n % known) throw new Error("ValueError: cannot reshape array of size " + n + " into shape " + pshape(b)); b = b.map(function (v) { return v === -1 ? n / known : v; }); }
        else if (known !== n) throw new Error("ValueError: cannot reshape array of size " + n + " into shape " + pshape(b));
        rout.textContent = "size " + n + " → shape " + pshape(b) + (m1 ? "   (NumPy worked out the -1 as " + n + " ÷ " + known + ")" : "");
      } catch (e) { rout.textContent = e.message; }
    }
    el.append(LT.row(LT.field("Shape of a", A), op, LT.field("Shape of b", B)),
      presetRow([["(2,3) and (3,)", "(2, 3)", "(3,)"], ["(3,1) and (1,4)", "(3, 1)", "(1, 4)"], ["(2,3) and (2,)", "(2, 3)", "(2,)"], ["(2,3) and (2,1)", "(2, 3)", "(2, 1)"], ["(4,) and ()", "(4,)", "()"]], function (p) { A.value = p[1]; B.value = p[2]; run(); }),
      err, res, h("h4", "Reshape check"), LT.row(LT.field("Shape", R1), LT.field("New shape (-1 allowed)", R2)), rout);
    run(); reshape();
  });
  /* ===== Lab 2: DataFrame playground ===== */
  LT.register("ai-frame", function (el, cfg) {
    var cols = cfg.cols || [], rows = (cfg.rows || []).map(function (r) { return r.slice(); }), name = cfg.name || "df";
    var numc = cols.filter(function (c, i) { return rows.every(function (r) { return r[i] === null || typeof r[i] === "number"; }); });
    var catc = cols.filter(function (c) { return numc.indexOf(c) < 0; });
    var miss = LT.select([["keep", "keep missing values"], ["drop", "dropna()"], ["fill", "fillna(column mean)"]], "keep", run, "Missing values");
    var fc = LT.select([["", "(no filter)"]].concat(cols), "", run, "Filter column"), fo = LT.select([">", ">=", "<", "<=", "==", "!="], ">", run, "Operator"), fv = LT.input(cfg.fv || "", { size: 9, label: "Value", on: run });
    var gb = LT.select([["", "(no groupby)"]].concat(catc), cfg.group || "", run, "Group by"), vc = LT.select(numc, cfg.value || numc[0], run, "Value column"), ag = LT.select(["mean", "sum", "count", "min", "max"], cfg.agg || "mean", run, "Aggregate");
    var so = LT.select([["none", "no sort"], ["desc", "sort, largest first"], ["asc", "sort, smallest first"]], "none", run, "Sort");
    var code = h("pre.ai-code"), out = h("div"), err = LT.err();
    function q(s) { return '"' + s + '"'; }
    function val(v) { return v === null ? "(missing)" : typeof v === "number" ? F(v, 2) : v; }
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var data = rows.map(function (r) { return r.slice(); }), lines = [], expr = name;
      if (miss.value === "drop") { data = data.filter(function (r) { return r.indexOf(null) < 0; }); lines.push(name + " = " + name + ".dropna()"); }
      if (miss.value === "fill") numc.forEach(function (c) { var i = cols.indexOf(c), v = data.map(function (r) { return r[i]; }).filter(function (x) { return x !== null; }), m = v.reduce(function (a, b) { return a + b; }, 0) / (v.length || 1); data.forEach(function (r) { if (r[i] === null) r[i] = +m.toFixed(2); }); });
      if (miss.value === "fill") lines.push(name + " = " + name + ".fillna(" + name + ".mean(numeric_only=True))");
      if (fc.value) {
        var ci = cols.indexOf(fc.value), isn = numc.indexOf(fc.value) >= 0, raw = fv.value.trim(), x = isn ? parseFloat(raw) : raw;
        if (isn && !isFinite(x)) { err.textContent = "Type a number to compare " + fc.value + " with."; return; }
        data = data.filter(function (r) { var v = r[ci]; if (v === null) return fo.value === "!="; return { ">": v > x, ">=": v >= x, "<": v < x, "<=": v <= x, "==": v === x, "!=": v !== x }[fo.value]; });
        expr = name + "[" + name + "[" + q(fc.value) + "] " + fo.value + " " + (isn ? raw : q(raw)) + "]";
      }
      var vi = cols.indexOf(vc.value), agg = function (list) {
        var v = list.filter(function (x) { return x !== null; });
        if (ag.value === "count") return v.length; if (!v.length) return null;
        if (ag.value === "sum") return v.reduce(function (a, b) { return a + b; }, 0);
        if (ag.value === "mean") return v.reduce(function (a, b) { return a + b; }, 0) / v.length;
        return Math[ag.value].apply(null, v);
      };
      if (gb.value) {
        var gi = cols.indexOf(gb.value), keys = [], grp = {};
        data.forEach(function (r) { var k = r[gi]; if (!(k in grp)) { grp[k] = []; keys.push(k); } grp[k].push(r[vi]); });
        keys.sort();
        var res = keys.map(function (k) { return [k, agg(grp[k])]; });
        if (so.value !== "none") res.sort(function (a, b) { return (so.value === "desc" ? -1 : 1) * ((a[1] === null ? -1e18 : a[1]) - (b[1] === null ? -1e18 : b[1])); });
        expr += ".groupby(" + q(gb.value) + ")[" + q(vc.value) + "]." + ag.value + "()" + (so.value !== "none" ? ".sort_values(ascending=" + (so.value === "asc" ? "True" : "False") + ")" : "");
        lines.push("print(" + expr + ")"); code.textContent = lines.join("\n");
        if (!res.length) { out.append(LT.note("No rows are left after the filter.")); return; }
        out.append(LT.table([gb.value, vc.value + " (" + ag.value + ")"], res.map(function (r) { return [r[0], val(r[1])]; })),
          LT.bars(res.filter(function (r) { return r[1] !== null; }).map(function (r, i) { return [r[0], r[1], "b" + (i % 4)]; }), { fmt: function (v) { return F(v, 2); } }));
      } else {
        if (so.value !== "none") data.sort(function (a, b) { return (so.value === "desc" ? -1 : 1) * ((a[vi] === null ? -1e18 : a[vi]) - (b[vi] === null ? -1e18 : b[vi])); });
        if (so.value !== "none") expr += ".sort_values(" + q(vc.value) + ", ascending=" + (so.value === "asc" ? "True" : "False") + ")";
        lines.push("print(" + expr + ")", "print(" + expr + "[" + q(vc.value) + "]." + ag.value + "())"); code.textContent = lines.join("\n");
        out.append(LT.stats([["Rows", data.length], [vc.value + " " + ag.value, val(agg(data.map(function (r) { return r[vi]; })))]]),
          LT.table(cols, data.map(function (r) { return r.map(val); })));
      }
    }
    el.append(LT.row(LT.field("Missing values", miss)), LT.row(LT.field("Filter", fc), fo, LT.field("value", fv)), LT.row(LT.field("Group by", gb), LT.field("Column", vc), LT.field("Aggregate", ag), LT.field("Sort", so)), err, h("p.lt-note", "The pandas code for what you chose:"), code, out);
    run();
  });

  /* ===== Labs 3 and 4: grid path finding ===== */
  function heap(less) {
    var a = [];
    return { size: function () { return a.length; }, all: function () { return a; },
      push: function (x) { a.push(x); var i = a.length - 1; while (i) { var p = (i - 1) >> 1; if (!less(a[i], a[p])) break; var t = a[i]; a[i] = a[p]; a[p] = t; i = p; } },
      pop: function () { var top = a[0], last = a.pop(); if (a.length) { a[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && less(a[l], a[m])) m = l; if (r < a.length && less(a[r], a[m])) m = r; if (m === i) break; var t = a[i]; a[i] = a[m]; a[m] = t; i = m; } } return top; } };
  }
  core.heap = heap;
  // generic best-first/graph search. nb(n) -> [[m, cost]], hf(n) -> h. alg: bfs dfs ucs greedy astar
  core.search = function (start, goal, nb, hf, alg, cap, quiet) {
    cap = cap || 1e6; var seq = 0, trace = [], par = {}, g = {}, closed = {}, nodes = 0, maxF = 1;
    var pri = function (n, gg) { return alg === "ucs" ? gg : alg === "greedy" ? hf(n) : alg === "astar" ? gg + hf(n) : 0; };
    var fr = alg === "bfs" || alg === "dfs" ? [] : heap(function (a, b) { return a.p < b.p || (a.p === b.p && a.s < b.s); });
    var head = 0, push = function (x) { x.s = seq++; if (fr.push) fr.push(x); }, size = function () { return fr.size ? fr.size() : fr.length - head; };
    var inFr = {};
    g[start] = 0; par[start] = null; push({ n: start, g: 0, p: pri(start, 0) }); inFr[start] = 1;
    while (size()) {
      maxF = Math.max(maxF, size());
      var cur = alg === "bfs" ? fr[head++] : fr.pop();
      if (closed[cur.n]) continue;
      if (cur.g > g[cur.n]) continue;
      closed[cur.n] = 1; nodes++; delete inFr[cur.n];
      if (cur.n === goal) { if (!quiet) trace.push({ cur: cur.n, done: true, closed: Object.keys(closed), front: Object.keys(inFr) }); break; }
      var kids = nb(cur.n);
      if (alg === "dfs") kids = kids.slice().reverse();
      kids.forEach(function (k) {
        var m = k[0], ng = cur.g + k[1];
        if (closed[m]) return;
        if (alg === "bfs" || alg === "dfs") { if (inFr[m] && alg === "bfs") return; par[m] = cur.n; g[m] = ng; inFr[m] = 1; var it = { n: m, g: ng }; if (alg === "bfs") fr.push(it); else fr.push(it); return; }
        if (g[m] == null || ng < g[m]) { g[m] = ng; par[m] = cur.n; inFr[m] = 1; push({ n: m, g: ng, p: pri(m, ng) }); }
      });
      if (!quiet) trace.push({ cur: cur.n, closed: Object.keys(closed), front: Object.keys(inFr) });
      if (nodes >= cap) break;
    }
    var path = null;
    if (closed[goal]) { path = []; for (var n = goal; n != null; n = par[n]) path.unshift(n); }
    return { path: path, cost: path ? g[goal] : null, expanded: nodes, trace: trace, maxFrontier: maxF };
  };
  LT.register("ai-grid", function (el, cfg) {
    var R = cfg.rows || 10, C = cfg.cols || 14, algs = cfg.algs || ["bfs", "dfs", "ucs", "greedy", "astar"];
    var names = { bfs: "Breadth-first", dfs: "Depth-first", ucs: "Uniform cost", greedy: "Greedy best-first", astar: "A*" };
    var cell = [], S = [R - 2, 1], G = [1, C - 2], down = false, tool = "w";
    function preset(kind) {
      cell = []; for (var r = 0; r < R; r++) { cell.push([]); for (var c = 0; c < C; c++) cell[r].push(0); }
      if (kind === "wall") for (var r2 = 1; r2 < R - 1; r2++) cell[r2][Math.floor(C / 2)] = r2 === 1 ? 0 : 1;
      if (kind === "maze") { var rnd = LT.rng(7); for (var a = 0; a < R; a++) for (var b = 0; b < C; b++) if (rnd() < 0.28) cell[a][b] = 1; }
      if (kind === "mud") for (var a2 = 2; a2 < R - 2; a2++) for (var b2 = 3; b2 < C - 3; b2++) cell[a2][b2] = 2;
      if (kind === "u") { for (var c3 = 3; c3 < C - 3; c3++) cell[3][c3] = 1; for (var r3 = 3; r3 < R - 2; r3++) { cell[r3][3] = 1; cell[r3][C - 4] = 1; } }
      cell[S[0]][S[1]] = 0; cell[G[0]][G[1]] = 0; draw(); run();
    }
    var alg = LT.select(algs.map(function (a) { return [a, names[a]]; }), cfg.alg || algs[0], run, "Algorithm");
    var hs = LT.select([["man", "Manhattan"], ["euc", "Euclidean"]], "man", run, "Heuristic");
    var toolSel = LT.select([["w", "Draw walls"], ["m", "Draw mud (cost 5)"], ["e", "Erase"], ["s", "Move start"], ["g", "Move goal"]], "w", function () { tool = toolSel.value; }, "Tool");
    var gridEl = h("div.ai-grid", { style: { "grid-template-columns": "repeat(" + C + ", 22px)" } }), st = h("div"), expl = h("div.lt-explain"), cmp = h("div");
    var cells = [];
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) { var i = h("i", { "data-r": r, "data-c": c }); cells.push(i); gridEl.appendChild(i); }
    function paint(t) {
      if (!t || t.tagName !== "I" || !gridEl.contains(t)) return;
      var r = +t.dataset.r, c = +t.dataset.c;
      if (tool === "s") { if (r !== G[0] || c !== G[1]) { S = [r, c]; cell[r][c] = 0; } }
      else if (tool === "g") { if (r !== S[0] || c !== S[1]) { G = [r, c]; cell[r][c] = 0; } }
      else if ((r !== S[0] || c !== S[1]) && (r !== G[0] || c !== G[1])) cell[r][c] = tool === "w" ? 1 : tool === "m" ? 2 : 0;
      draw();
    }
    gridEl.addEventListener("pointerdown", function (e) { down = true; if (gridEl.releasePointerCapture && e.pointerId != null) try { gridEl.releasePointerCapture(e.pointerId); } catch (x) {} paint(e.target); e.preventDefault(); });
    gridEl.addEventListener("pointermove", function (e) { if (down && tool !== "s" && tool !== "g") paint(document.elementFromPoint ? document.elementFromPoint(e.clientX, e.clientY) : e.target); });
    document.addEventListener("pointerup", function () { if (down) { down = false; run(); } });
    function key(r, c) { return r + "," + c; }
    function nb(k) { var p = k.split(",").map(Number), o = []; [[-1, 0], [0, 1], [1, 0], [0, -1]].forEach(function (d) { var r = p[0] + d[0], c = p[1] + d[1]; if (r >= 0 && r < R && c >= 0 && c < C && cell[r][c] !== 1) o.push([key(r, c), cell[r][c] === 2 ? 5 : 1]); }); return o; }
    function hf(k) { var p = k.split(",").map(Number), dr = Math.abs(p[0] - G[0]), dc = Math.abs(p[1] - G[1]); return hs.value === "man" ? dr + dc : Math.sqrt(dr * dr + dc * dc); }
    function draw(fr) {
      cells.forEach(function (x) { var r = +x.dataset.r, c = +x.dataset.c; x.className = cell[r][c] === 1 ? "w" : cell[r][c] === 2 ? "m" : ""; x.textContent = ""; });
      if (fr) {
        fr.closed && fr.closed.forEach(function (k) { var p = k.split(","); cells[+p[0] * C + +p[1]].classList.add("x"); });
        fr.front && fr.front.forEach(function (k) { var p = k.split(","); cells[+p[0] * C + +p[1]].classList.add("f"); });
        fr.path && fr.path.forEach(function (k) { var p = k.split(","); cells[+p[0] * C + +p[1]].className = "p"; });
        if (fr.cur) { var p = fr.cur.split(","); cells[+p[0] * C + +p[1]].classList.add("c"); }
      }
      var s = cells[S[0] * C + S[1]], g = cells[G[0] * C + G[1]]; s.className = "s"; s.textContent = "S"; g.className = "g"; g.textContent = "G";
    }
    var res, pl = LT.player({ frames: 1, ms: 120, render: function (i) {
      if (!res) return; var last = i === res.trace.length, t = res.trace[Math.min(i, res.trace.length - 1)];
      if (last) { draw({ closed: t.closed || res.trace[Math.max(0, res.trace.length - 2)].closed, path: res.path }); expl.textContent = res.path ? "Done: the path (orange) has " + (res.path.length - 1) + " moves and costs " + F(res.cost, 3) + ". " + res.expanded + " nodes were expanded." : "The frontier ran out: the goal cannot be reached."; return; }
      draw({ closed: t.closed, front: t.front, cur: t.cur });
      var p = t.cur.split(","); expl.textContent = t.done ? "The goal comes out of the frontier, so the search stops." : "Expand (" + p.join(", ") + "): " + (t.closed || []).length + " explored (blue), " + (t.front || []).length + " waiting in the frontier (green).";
    } });
    function run() {
      var a = alg.value; hs.disabled = !(a === "greedy" || a === "astar");
      res = core.search(key(S[0], S[1]), key(G[0], G[1]), nb, hf, a);
      st.innerHTML = ""; st.append(LT.stats([["Nodes expanded", res.expanded], ["Largest frontier", res.maxFrontier], ["Path moves", res.path ? res.path.length - 1 : "none"], ["Path cost", res.path ? F(res.cost, 3) : "none"]]));
      pl.reset(res.trace.length + 1); pl.set(res.trace.length);
    }
    function compare() {
      cmp.innerHTML = ""; var rows = algs.map(function (a) { var r = core.search(key(S[0], S[1]), key(G[0], G[1]), nb, hf, a); return [names[a], r.expanded, r.path ? r.path.length - 1 : "-", r.path ? F(r.cost, 3) : "-"]; });
      var best = Math.min.apply(null, rows.map(function (r) { return typeof r[3] === "string" && r[3] !== "-" ? +r[3] : Infinity; }));
      cmp.append(LT.table(["Algorithm", "Expanded", "Moves", "Cost"], rows, { hi: function (i, r) { return +r[3] === best; } }), LT.note("Highlighted rows found the cheapest path. Fewer expanded nodes means less work."));
    }
    el.append(LT.row(LT.field("Algorithm", alg), LT.field("Heuristic", hs), LT.field("Tool", toolSel)),
      presetRow([["Empty"], ["Wall"], ["U trap"], ["Mud"], ["Random maze"]], function (p) { preset({ Empty: "", Wall: "wall", "U trap": "u", Mud: "mud", "Random maze": "maze" }[p[0]]); }),
      h("div.lt-tw", gridEl), st, pl.el, expl, h("div.lt-acts", LT.btn("Compare all algorithms", compare, "primary")), cmp);
    preset(cfg.preset || "wall");
  });

  /* ===== Lab 3: water jug with BFS ===== */
  core.jug = function (A, B, T, which) {
    var start = "0,0", par = {}, q = [start], seen = {}; seen[start] = 1; par[start] = null; var cnt = 0;
    function goal(x, y) { return which === "x" ? x === T : which === "y" ? y === T : x === T || y === T; }
    while (q.length) {
      var s = q.shift(), p = s.split(",").map(Number), x = p[0], y = p[1]; cnt++;
      if (goal(x, y)) { var path = []; for (var k = s; k; k = par[k] && par[k].s) path.unshift({ s: k, how: par[k] ? par[k].how : "Start" }); return { path: path, explored: cnt }; }
      var px = Math.min(x, B - y), py = Math.min(y, A - x);
      [[A, y, "Fill X"], [x, B, "Fill Y"], [0, y, "Empty X"], [x, 0, "Empty Y"], [x - px, y + px, "Pour X into Y"], [x + py, y - py, "Pour Y into X"]].forEach(function (m) {
        var k = m[0] + "," + m[1]; if (!seen[k]) { seen[k] = 1; par[k] = { s: s, how: m[2] }; q.push(k); }
      });
    }
    return { path: null, explored: cnt };
  };
  LT.register("ai-jug", function (el, cfg) {
    var A = LT.input(cfg.a || 4, { type: "number", min: 1, max: 20, label: "Jug X" }), B = LT.input(cfg.b || 3, { type: "number", min: 1, max: 20, label: "Jug Y" }), T = LT.input(cfg.t || 2, { type: "number", min: 0, max: 20, label: "Target" });
    var W = LT.select([["x", "in jug X"], ["y", "in jug Y"], ["any", "in either jug"]], cfg.w || "x", run, "Where"), err = LT.err(), st = h("div"), vis = h("div.ai-jug"), expl = h("div.lt-explain"), tbl = h("div"), res;
    var jx = h("div", h("i"), h("b")), jy = h("div", h("i"), h("b")); vis.append(jx, jy);
    var pl = LT.player({ frames: 1, ms: 900, render: function (i) {
      if (!res || !res.path) return; var p = res.path[i], v = p.s.split(",").map(Number), a = +A.value, b = +B.value;
      [[jx, v[0], a, "X"], [jy, v[1], b, "Y"]].forEach(function (j) { j[0].style.height = (j[2] * 1.4 + 1) + "rem"; j[0].firstChild.style.height = (j[1] / j[2] * 100) + "%"; j[0].lastChild.textContent = j[3] + ": " + j[1] + "/" + j[2]; });
      expl.textContent = i === 0 ? "Both jugs start empty." : "Step " + i + ": " + p.how + " → (" + v.join(", ") + ")" + (i === res.path.length - 1 ? ". Goal reached." : ".");
    } });
    function run() {
      err.textContent = ""; st.innerHTML = ""; tbl.innerHTML = "";
      var a = +A.value, b = +B.value, t = +T.value;
      if (![a, b, t].every(function (v) { return v === Math.round(v) && v >= 0; }) || a < 1 || b < 1 || a > 20 || b > 20) { err.textContent = "Use whole numbers: capacities 1 to 20 and a target of 0 or more."; return; }
      res = core.jug(a, b, t, W.value);
      if (!res.path) { err.textContent = "No sequence of moves gives " + t + ". (A target is reachable only if it is a multiple of the greatest common divisor of the two capacities and fits in a jug.)"; pl.reset(1); return; }
      st.append(LT.stats([["Fewest moves", res.path.length - 1], ["States taken from the queue", res.explored]]));
      tbl.append(LT.table(["Step", "Rule", "(X, Y)"], res.path.map(function (p, i) { return [i, p.how, "(" + p.s.replace(",", ", ") + ")"]; })));
      pl.reset(res.path.length);
    }
    [A, B, T].forEach(function (x) { x.addEventListener("input", run); });
    el.append(LT.row(LT.field("Jug X holds", A), LT.field("Jug Y holds", B), LT.field("Target amount", T), LT.field("Target", W)), err, st, vis, pl.el, expl, tbl);
    run();
  });
  /* ===== Lab 4: heuristic checker on the Romania map ===== */
  var ROM = "Arad Zerind 75|Arad Sibiu 140|Arad Timisoara 118|Zerind Oradea 71|Oradea Sibiu 151|Timisoara Lugoj 111|Lugoj Mehadia 70|Mehadia Drobeta 75|Drobeta Craiova 120|Craiova Rimnicu_Vilcea 146|Craiova Pitesti 138|Sibiu Fagaras 99|Sibiu Rimnicu_Vilcea 80|Rimnicu_Vilcea Pitesti 97|Fagaras Bucharest 211|Pitesti Bucharest 101|Bucharest Giurgiu 90|Bucharest Urziceni 85|Urziceni Hirsova 98|Hirsova Eforie 86|Urziceni Vaslui 142|Vaslui Iasi 92|Iasi Neamt 87";
  var SLD = { Arad: 366, Bucharest: 0, Craiova: 160, Drobeta: 242, Eforie: 161, Fagaras: 176, Giurgiu: 77, Hirsova: 151, Iasi: 226, Lugoj: 244, Mehadia: 241, Neamt: 234, Oradea: 380, Pitesti: 100, Rimnicu_Vilcea: 193, Sibiu: 253, Timisoara: 329, Urziceni: 80, Vaslui: 199, Zerind: 374 };
  function graphOf(text, directed) {
    var G = {}, E = [];
    text.split(/[|\n]/).forEach(function (l) {
      var p = l.trim().split(/[\s,]+/); if (p.length < 2 || p[0] === "") return;
      var w = p.length > 2 ? +p[2] : 1; if (!isFinite(w) || w < 0) throw new Error("Bad edge cost in: " + l.trim());
      (G[p[0]] = G[p[0]] || []).push([p[1], w]); G[p[1]] = G[p[1]] || [];
      if (!directed) G[p[1]].push([p[0], w]); E.push([p[0], p[1], w]);
    });
    return { G: G, E: E };
  }
  core.graphOf = graphOf;
  function dijkstra(G, src) { var d = {}, hp = heap(function (a, b) { return a[0] < b[0]; }); d[src] = 0; hp.push([0, src]); while (hp.size()) { var t = hp.pop(); if (t[0] > d[t[1]]) continue; (G[t[1]] || []).forEach(function (e) { var nd = t[0] + e[1]; if (d[e[0]] == null || nd < d[e[0]]) { d[e[0]] = nd; hp.push([nd, e[0]]); } }); } return d; }
  core.dijkstra = dijkstra;
  LT.register("ai-heur", function (el, cfg) {
    var gr = graphOf(ROM), cities = Object.keys(SLD).sort(), hv = {}, inputs = {}, truth = dijkstra(gr.G, "Bucharest");
    var tb = h("div"), cons = h("div"), runOut = h("div"), start = LT.select(cities.map(function (c) { return [c, c.replace("_", " ")]; }), cfg.start || "Arad", astar, "Start city");
    function load(f) { cities.forEach(function (c) { hv[c] = f(c); if (inputs[c]) inputs[c].value = hv[c]; }); check(); }
    function check() {
      cities.forEach(function (c) { var v = parseFloat(inputs[c] ? inputs[c].value : hv[c]); hv[c] = isFinite(v) ? v : 0; });
      var bad = 0; [].forEach.call(tb.querySelectorAll("tr[data-c]"), function (tr) { var c = tr.dataset.c, ok = hv[c] <= truth[c]; if (!ok) bad++; tr.lastChild.innerHTML = ok ? '<span class="lt-good">yes</span>' : '<span class="lt-badc">no, too big</span>'; });
      var viol = [];
      gr.E.forEach(function (e) { [[e[0], e[1]], [e[1], e[0]]].forEach(function (p) { if (hv[p[0]] > e[2] + hv[p[1]] + 1e-9) viol.push(p[0].replace("_", " ") + " → " + p[1].replace("_", " ") + ": " + hv[p[0]] + " > " + e[2] + " + " + hv[p[1]]); }); });
      cons.innerHTML = ""; cons.append(LT.stats([["Admissible", bad ? "no (" + bad + " cities overestimate)" : "yes"], ["Consistent", viol.length ? "no (" + viol.length + " edge checks fail)" : "yes"]]),
        viol.length ? LT.out() : LT.note("Every edge passes h(n) ≤ c(n, n') + h(n'), so A* never has to reopen a city."));
      if (viol.length) cons.lastChild.textContent = viol.slice(0, 12).join("\n") + (viol.length > 12 ? "\n..." : "");
      astar();
    }
    function astar() {
      var nb = function (n) { return gr.G[n]; }, hf = function (n) { return hv[n] || 0; };
      var a = core.search(start.value, "Bucharest", nb, hf, "astar"), u = core.search(start.value, "Bucharest", nb, hf, "ucs");
      runOut.innerHTML = ""; runOut.append(LT.table(["Search", "Path", "Cost", "Expanded"], [["A* with your h", a.path.join(" → ").replace(/_/g, " "), a.cost, a.expanded], ["Uniform cost (h = 0)", u.path.join(" → ").replace(/_/g, " "), u.cost, u.expanded]], { hi: function (i, r) { return r[2] > truth[start.value]; } }),
        LT.note(a.cost > truth[start.value] ? "A* returned a path that is not the cheapest: your heuristic misled it." : "A* found the cheapest path (" + truth[start.value] + " km)."));
    }
    var rows = cities.map(function (c) { inputs[c] = LT.input(SLD[c], { type: "number", size: 5, label: "h of " + c }); inputs[c].addEventListener("input", check); return c; });
    var t = h("table.lt-tbl", h("thead", h("tr", ["City", "h(n)", "True cost h*(n)", "h ≤ h*?"].map(function (x) { return h("th", x); }))), h("tbody", rows.map(function (c) { return h("tr", { "data-c": c }, h("td", c.replace("_", " ")), h("td", inputs[c]), h("td", String(truth[c])), h("td")); })));
    tb.append(h("div.lt-tw", { style: { "max-height": "20rem", overflow: "auto" } }, t));
    el.append(h("div.lt-acts", LT.btn("Straight-line distances", function () { load(function (c) { return SLD[c]; }); }), LT.btn("All zero", function () { load(function () { return 0; }); }), LT.btn("Double them", function () { load(function (c) { return SLD[c] * 2; }); }), LT.btn("Exact h*", function () { load(function (c) { return truth[c]; }); })),
      h("div.lt-split", tb, h("div", cons, LT.field("Run A* from", start), runOut)));
    load(function (c) { return SLD[c]; });
  });

  /* ===== Lab 5: best-first search on a graph you type ===== */
  core.pq = function (gr, H, s, goal, alg) {
    var G = gr.G, seq = 0, fr = [], g = {}, par = {}, closed = {}, order = [], frames = [];
    if (!G[s] || !G[goal]) throw new Error("The start and the goal must both appear in the edge list.");
    var hf = function (n) { return H[n] || 0; }, pri = function (n, gg, ec) { return alg === "edge" ? ec : alg === "greedy" ? hf(n) : alg === "astar" ? gg + hf(n) : alg === "ucs" ? gg : 0; };
    var push = function (n, gg, ec, p) { fr.push({ n: n, g: gg, p: pri(n, gg, ec), s: seq++, from: p }); };
    var sorted = function () { return fr.slice().sort(function (a, b) { return alg === "bfs" ? a.s - b.s : a.p - b.p || a.s - b.s; }); };
    push(s, 0, 0, null); g[s] = 0; par[s] = null; if (alg === "edge") closed[s] = 1;
    frames.push({ q: sorted(), note: "Put the start " + s + " in the frontier." });
    while (fr.length) {
      var q = sorted(), cur = q[0]; fr.splice(fr.indexOf(cur), 1);
      if (alg !== "edge" && (closed[cur.n] || cur.g > g[cur.n])) { frames.push({ q: sorted(), cur: cur.n, order: order.slice(), note: "Take " + cur.n + " out, but it was already expanded (or a cheaper copy exists), so skip it." }); continue; }
      if (alg !== "edge") closed[cur.n] = 1;
      order.push(cur.n);
      if (cur.n === goal) { frames.push({ q: sorted(), cur: cur.n, order: order.slice(), done: true, note: "Take " + cur.n + " out: it is the goal, so stop." }); break; }
      var added = [];
      (G[cur.n] || []).forEach(function (e) {
        var m = e[0], ng = cur.g + e[1];
        if (alg === "edge") { if (!closed[m]) { closed[m] = 1; par[m] = cur.n; g[m] = ng; push(m, ng, e[1], cur.n); added.push(m); } return; }
        if (closed[m]) return;
        if (alg === "bfs") { if (g[m] != null) return; }
        else if (g[m] != null && ng >= g[m]) return;
        g[m] = ng; par[m] = cur.n; push(m, ng, e[1], cur.n); added.push(m);
      });
      frames.push({ q: sorted(), cur: cur.n, order: order.slice(), note: "Expand " + cur.n + (added.length ? " and add " + added.join(", ") + " to the frontier." : ": nothing new to add.") });
    }
    var path = null; if (order.indexOf(goal) >= 0) { path = []; for (var n = goal; n != null; n = par[n]) path.unshift(n); }
    return { frames: frames, order: order, path: path, cost: path ? g[goal] : null };
  };
  LT.register("ai-graphsearch", function (el, cfg) {
    var ps = cfg.presets || [], P = ps[0] || { edges: "A B 1", h: "", start: "A", goal: "B" };
    var ed = h("textarea.lt-mono", { rows: 6, "aria-label": "Edges" }), hh = LT.input("", { label: "Heuristic", size: 30 }), S = LT.input("", { size: 5, label: "Start" }), Gl = LT.input("", { size: 5, label: "Goal" });
    var alg = LT.select([["astar", "A*: f = g + h"], ["greedy", "Greedy: f = h"], ["ucs", "Uniform cost: f = g"], ["bfs", "Breadth-first"], ["edge", "Task 1 program: priority = edge cost"]], cfg.alg || "astar", run, "Algorithm");
    var dir = h("input", { type: "checkbox", "aria-label": "Directed" }), err = LT.err(), pic = h("div"), qv = h("div"), expl = h("div.lt-explain"), sum = h("div"), res, svgN = {}, svgE = [];
    function load(p) { ed.value = p.edges; hh.value = p.h || ""; S.value = p.start; Gl.value = p.goal; if (p.alg) alg.value = p.alg; dir.checked = !!p.directed; run(); }
    function draw(gr) {
      pic.innerHTML = ""; svgN = {}; svgE = [];
      var ns = Object.keys(gr.G), n = ns.length, W = 420, H = 300, pos = {};
      ns.forEach(function (k, i) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; pos[k] = [W / 2 + 175 * Math.cos(a), H / 2 + 125 * Math.sin(a)]; });
      var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox" });
      gr.E.forEach(function (e) { var a = pos[e[0]], b = pos[e[1]], l = LT.svg("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "lt-edge" }); svg.append(l, LT.svg("text", { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 - 3, "text-anchor": "middle", class: "dim" }, e[2])); svgE.push([e, l]); });
      ns.forEach(function (k) { var c = LT.svg("circle", { cx: pos[k][0], cy: pos[k][1], r: 15, class: "lt-node" }); svgN[k] = c; svg.append(c, LT.svg("text", { x: pos[k][0], y: pos[k][1] + 4, "text-anchor": "middle" }, k)); });
      pic.append(svg);
    }
    var pl = LT.player({ frames: 1, ms: 900, render: function (i) {
      if (!res) return; var f = res.frames[i], inq = {};
      f.q.forEach(function (x) { inq[x.n] = 1; });
      Object.keys(svgN).forEach(function (k) { svgN[k].setAttribute("class", "lt-node" + (k === f.cur ? " on" : (f.order || []).indexOf(k) >= 0 ? " ok" : inq[k] ? " bad" : "")); });
      var onPath = f.done && res.path ? res.path : [];
      svgE.forEach(function (x) { var a = onPath.indexOf(x[0][0]), b = onPath.indexOf(x[0][1]); x[1].setAttribute("class", "lt-edge" + (a >= 0 && b >= 0 && Math.abs(a - b) === 1 ? " ok" : "")); });
      qv.innerHTML = ""; qv.append(LT.table(["Frontier (next first)", "g", alg.value === "edge" ? "edge cost" : "priority"], f.q.map(function (x) { return [x.n + (x.from ? " (from " + x.from + ")" : ""), x.g, x.p]; }), { hi: function (k) { return k === 0; } }), LT.note("Expanded so far: " + ((f.order || []).join(" ") || "none")));
      expl.textContent = f.note;
    } });
    function run() {
      err.textContent = ""; sum.innerHTML = "";
      try {
        var gr = graphOf(ed.value, dir.checked), H = {};
        hh.value.split(/[,;\s]+/).forEach(function (t) { var m = t.match(/^([^=:]+)[=:](-?[\d.]+)$/); if (m) H[m[1]] = +m[2]; });
        if (Object.keys(gr.G).length > 16) throw new Error("Keep the graph to 16 nodes or fewer so it can be drawn.");
        draw(gr); res = core.pq(gr, H, S.value.trim(), Gl.value.trim(), alg.value);
        sum.append(LT.stats([["Order of expansion", res.order.join(" ")], ["Path", res.path ? res.path.join(" → ") : "goal not reached"], ["Cost", res.path ? res.cost : "-"]]));
        if ((alg.value === "astar" || alg.value === "greedy") && Object.keys(H).length === 0) sum.append(LT.note("No heuristic typed, so every h is 0."));
        pl.reset(res.frames.length);
      } catch (e) { err.textContent = e.message; res = null; }
    }
    ed.addEventListener("change", run); hh.addEventListener("change", run); S.addEventListener("change", run); Gl.addEventListener("change", run); dir.addEventListener("change", run);
    el.append(ps.length > 1 ? presetRow(ps, load) : null, LT.field("Edges, one per line: from to cost", ed), LT.row(LT.field("Heuristic, like A=11 B=6", hh), LT.field("Start", S), LT.field("Goal", Gl), LT.field("Algorithm", alg), h("label.lt-field", h("span", "Directed"), dir)),
      h("div.lt-acts", LT.btn("Run search", run, "primary")), err, sum, h("div.lt-split", pic, qv), pl.el, expl);
    load(P);
  });

  /* ===== Lab 5: the 8-puzzle ===== */
  var GOAL = "123456780";
  core.p8h = function (s, kind) { var t = 0; for (var i = 0; i < 9; i++) { var v = +s[i]; if (!v) continue; if (kind === "mis") t += v - 1 !== i ? 1 : 0; else t += Math.abs(Math.floor(i / 3) - Math.floor((v - 1) / 3)) + Math.abs(i % 3 - (v - 1) % 3); } return t; };
  core.p8nb = function (s) { var z = s.indexOf("0"), r = Math.floor(z / 3), c = z % 3, o = []; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { var rr = r + d[0], cc = c + d[1]; if (rr < 0 || rr > 2 || cc < 0 || cc > 2) return; var j = rr * 3 + cc, a = s.split(""); a[z] = a[j]; a[j] = "0"; o.push([a.join(""), 1]); }); return o; };
  core.p8solvable = function (s) { var a = s.replace("0", "").split("").map(Number), inv = 0; for (var i = 0; i < 8; i++) for (var j = i + 1; j < 8; j++) if (a[i] > a[j]) inv++; return inv % 2 === 0; };
  core.p8 = function (s, alg) { var hk = alg === "amis" ? "mis" : "man", a = alg === "amis" || alg === "aman" ? "astar" : alg; var t0 = Date.now(), r = core.search(s, GOAL, core.p8nb, function (x) { return core.p8h(x, hk); }, a, 400000, true); r.ms = Date.now() - t0; r.trace = null; return r; };
  LT.register("ai-8puzzle", function (el, cfg) {
    var state = cfg.start || "123406758", names = { aman: "A* with Manhattan", amis: "A* with misplaced tiles", greedy: "Greedy (Manhattan)", bfs: "Breadth-first" };
    var tiles = h("div.ai-tiles"), alg = LT.select(Object.keys(names).map(function (k) { return [k, names[k]]; }), "aman", null, "Algorithm"), info = h("div"), expl = h("div.lt-explain"), cmp = h("div"), sol = null;
    function drawB(s) { tiles.innerHTML = ""; s.split("").forEach(function (v, i) { tiles.append(h("button" + (v === "0" ? ".z" : ""), { type: "button", "aria-label": v === "0" ? "blank" : "tile " + v, onclick: function () { move(i); } }, v === "0" ? "" : v)); }); }
    function move(i) { var z = state.indexOf("0"); if (Math.abs(Math.floor(i / 3) - Math.floor(z / 3)) + Math.abs(i % 3 - z % 3) !== 1) return; var a = state.split(""); a[z] = a[i]; a[i] = "0"; set(a.join("")); }
    function set(s) { state = s; sol = null; pl.reset(1); drawB(s); info.innerHTML = ""; info.append(LT.stats([["Misplaced tiles", core.p8h(s, "mis")], ["Manhattan distance", core.p8h(s, "man")], ["Solvable", core.p8solvable(s) ? "yes" : "no (odd number of inversions)"]])); expl.textContent = s === GOAL ? "This is the goal state." : "Click a tile next to the blank to slide it, or press Solve."; }
    var pl = LT.player({ frames: 1, ms: 700, render: function (i) { if (!sol || !sol.path) return; var s = sol.path[i]; drawB(s); expl.textContent = "Move " + i + " of " + (sol.path.length - 1) + ": g = " + i + ", h = " + core.p8h(s, alg.value === "amis" ? "mis" : "man") + (alg.value[0] === "a" ? ", f = " + (i + core.p8h(s, alg.value === "amis" ? "mis" : "man")) : "") + "."; } });
    function solve() {
      if (!core.p8solvable(state)) { expl.textContent = "This arrangement cannot reach the goal: half of all arrangements are unsolvable."; return; }
      sol = core.p8(state, alg.value); var st = state;
      if (!sol.path) { expl.textContent = "The search stopped after " + sol.expanded + " expansions without reaching the goal."; return; }
      info.innerHTML = ""; info.append(LT.stats([["Moves", sol.path.length - 1], ["Nodes expanded", sol.expanded], ["Time", sol.ms + " ms"], ["Effectiveness", F((sol.path.length - 1) / sol.expanded * 100, 3) + "%"]]));
      pl.reset(sol.path.length); state = st;
    }
    function compare() {
      if (!core.p8solvable(state)) return;
      cmp.innerHTML = ""; cmp.append(LT.table(["Algorithm", "Moves", "Expanded", "Effectiveness"], Object.keys(names).map(function (k) { var r = core.p8(state, k); return [names[k], r.path ? r.path.length - 1 : "-", r.expanded, r.path ? F((r.path.length - 1) / r.expanded * 100, 3) + "%" : "-"]; })), LT.note("Effectiveness = moves in the solution ÷ nodes expanded × 100, as defined in the lab. Breadth-first and both A* runs find the fewest moves; greedy may not."));
    }
    function shuffle(n) { var s = GOAL, prev = null, r = LT.rng((Date.now() % 100000) + 1); for (var k = 0; k < n; k++) { var o = core.p8nb(s).filter(function (x) { return x[0] !== prev; }); prev = s; s = o[Math.floor(r() * o.length)][0]; } set(s); }
    el.append(h("div.lt-acts", LT.btn("Lab start", function () { set("123406758"); }), LT.btn("Harder start", function () { set("813402765"); }), LT.btn("Shuffle 20 moves", function () { shuffle(20); }), LT.btn("Goal", function () { set(GOAL); })),
      h("div.lt-split", h("div", tiles), h("div", info, LT.row(LT.field("Algorithm", alg), LT.btn("Solve", solve, "primary"), LT.btn("Compare all", compare)))), pl.el, expl, cmp);
    set(state);
  });
  /* ===== Lab 6: minimax and alpha-beta ===== */
  core.abTrace = function (b, d, leaves, rootMax, prune) {
    var nodes = [], frames = [], val = {}, pruned = {}, evals = 0;
    (function build(id, dep) { var n = { id: id, d: dep, kids: [] }; nodes[id] = n; if (dep < d) for (var i = 0; i < b; i++) { var k = nodes.length; nodes.push(null); n.kids.push(k); build(k, dep + 1); } })(0, 0);
    var leafIds = nodes.filter(function (n) { return !n.kids.length; }).map(function (n) { return n.id; });
    leafIds.forEach(function (id, i) { nodes[id].leaf = leaves[i]; });
    function snap(cur, a, bb, note) { frames.push({ cur: cur, a: a, b: bb, note: note, val: Object.assign({}, val), pruned: Object.assign({}, pruned) }); }
    function fmt(x) { return x === Infinity ? "+∞" : x === -Infinity ? "-∞" : String(x); }
    function cut(id) { pruned[id] = 1; nodes[id].kids.forEach(cut); }
    function go(id, a, bb, isMax) {
      var n = nodes[id];
      if (!n.kids.length) { evals++; val[id] = n.leaf; snap(id, a, bb, "Leaf value " + n.leaf + "."); return n.leaf; }
      snap(id, a, bb, "Visit a " + (isMax ? "MAX" : "MIN") + " node" + (prune ? " with α = " + fmt(a) + ", β = " + fmt(bb) : "") + ".");
      var best = isMax ? -Infinity : Infinity;
      for (var i = 0; i < n.kids.length; i++) {
        var v = go(n.kids[i], a, bb, !isMax);
        best = isMax ? Math.max(best, v) : Math.min(best, v);
        if (isMax) a = Math.max(a, best); else bb = Math.min(bb, best);
        val[id] = best;
        if (prune && a >= bb && i < n.kids.length - 1) {
          for (var j = i + 1; j < n.kids.length; j++) cut(n.kids[j]);
          snap(id, a, bb, "Child gave " + v + ". Now α = " + fmt(a) + " ≥ β = " + fmt(bb) + ": the other " + (isMax ? "MIN" : "MAX") + " player will never let play reach here, so the remaining " + (n.kids.length - 1 - i) + " branch(es) are pruned.");
          return best;
        }
        snap(id, a, bb, "Child gave " + v + ", so this " + (isMax ? "MAX" : "MIN") + " node's best so far is " + best + (prune ? " (α = " + fmt(a) + ", β = " + fmt(bb) + ")" : "") + ".");
      }
      return best;
    }
    var root = go(0, -Infinity, Infinity, rootMax);
    frames[frames.length - 1].note += " The root value is " + root + ".";
    return { nodes: nodes, frames: frames, root: root, evals: evals, leafIds: leafIds };
  };
  LT.register("ai-minimax", function (el, cfg) {
    var bS = LT.select([["2", "2 children"], ["3", "3 children"]], String(cfg.b || 2), run, "Branching"), dS = LT.select([["2", "depth 2"], ["3", "depth 3"]], String(cfg.d || 3), run, "Depth");
    var lv = LT.input((cfg.leaves || [3, 5, 6, 9, 1, 2, 0, -1]).join(", "), { size: 30, label: "Leaf values", on: run }), rootS = LT.select([["max", "MAX at the root"], ["min", "MIN at the root"]], "max", run, "Root");
    var pr = LT.select([["ab", "Alpha-beta"], ["mm", "Plain minimax"]], "ab", run, "Algorithm"), err = LT.err(), pic = h("div"), st = h("div"), expl = h("div.lt-explain"), T, els;
    var pl = LT.player({ frames: 1, ms: 800, render: function (i) {
      if (!T) return; var f = T.frames[i];
      T.nodes.forEach(function (n) {
        var e = els[n.id], v = f.val[n.id];
        e.shape.setAttribute("class", "lt-node" + (n.id === f.cur ? " on" : f.pruned[n.id] ? " bad" : v != null ? " ok" : ""));
        e.txt.textContent = v != null ? v : n.kids.length ? "?" : n.leaf;
        if (e.edge) e.edge.setAttribute("class", "lt-edge" + (f.pruned[n.id] ? " bad" : ""));
      });
      expl.textContent = f.note;
    } });
    function run() {
      err.textContent = ""; var b = +bS.value, d = +dS.value, need = Math.pow(b, d), L = nums(lv.value);
      if (L.some(function (x) { return !isFinite(x); })) { err.textContent = "Leaf values must be numbers separated by commas."; return; }
      if (L.length !== need) { err.textContent = "This tree has " + need + " leaves: type exactly " + need + " values (you typed " + L.length + ")."; return; }
      T = core.abTrace(b, d, L, rootS.value === "max", pr.value === "ab");
      var other = core.abTrace(b, d, L, rootS.value === "max", pr.value !== "ab");
      var W = Math.max(420, need * 30), H = 60 + d * 70, svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox", style: "max-width:" + W + "px" }); els = {};
      var pos = {}, li = 0;
      (function place(id) { var n = T.nodes[id]; if (!n.kids.length) { pos[id] = [(li++ + 0.5) * W / need, 30 + n.d * 70]; return; } n.kids.forEach(place); pos[id] = [(pos[n.kids[0]][0] + pos[n.kids[n.kids.length - 1]][0]) / 2, 30 + n.d * 70]; })(0);
      T.nodes.forEach(function (n) { n.kids.forEach(function (k) { var ln = LT.svg("line", { x1: pos[n.id][0], y1: pos[n.id][1], x2: pos[k][0], y2: pos[k][1], class: "lt-edge" }); svg.appendChild(ln); els[k] = { edge: ln }; }); });
      T.nodes.forEach(function (n) {
        var x = pos[n.id][0], y = pos[n.id][1], isMax = (n.d % 2 === 0) === (rootS.value === "max"), e = els[n.id] || (els[n.id] = {});
        e.shape = n.kids.length && !isMax ? LT.svg("rect", { x: x - 14, y: y - 14, width: 28, height: 28, rx: 4, class: "lt-node" }) : LT.svg("circle", { cx: x, cy: y, r: 14, class: "lt-node" });
        e.txt = LT.svg("text", { x: x, y: y + 4, "text-anchor": "middle" }, "");
        svg.append(e.shape, e.txt);
      });
      pic.innerHTML = ""; pic.append(h("div.lt-tw", svg), LT.note("Circles are MAX nodes, squares are MIN nodes, the bottom row holds the leaves. Red dashed branches are pruned."));
      var ab = pr.value === "ab" ? T : other, mm = pr.value === "ab" ? other : T;
      st.innerHTML = ""; st.append(LT.stats([["Root value", T.root], ["Leaves evaluated, alpha-beta", ab.evals + " of " + need], ["Leaves evaluated, minimax", mm.evals + " of " + need]]));
      pl.reset(T.frames.length);
    }
    function order(best) { var L = nums(lv.value), b = +bS.value; if (L.length !== Math.pow(b, +dS.value)) return; var out = []; for (var i = 0; i < L.length; i += b) { var g = L.slice(i, i + b).sort(function (x, y) { return x - y; }); out = out.concat(best ? g.reverse() : g); } lv.value = out.join(", "); run(); }
    el.append(LT.row(LT.field("Branching", bS), LT.field("Depth", dS), LT.field("Root", rootS), LT.field("Algorithm", pr)), LT.field("Leaf values, left to right", lv),
      h("div.lt-acts", LT.btn("Lab tree", function () { bS.value = "2"; dS.value = "3"; lv.value = "3, 5, 6, 9, 1, 2, 0, -1"; rootS.value = "max"; run(); }), LT.btn("Sort leaf pairs high first", function () { order(true); }), LT.btn("Sort leaf pairs low first", function () { order(false); }), LT.btn("Random leaves", function () { var n = Math.pow(+bS.value, +dS.value), r = []; for (var i = 0; i < n; i++) r.push(Math.floor(Math.random() * 19) - 9); lv.value = r.join(", "); run(); })),
      err, st, pic, pl.el, expl);
    run();
  });

  /* ===== Lab 6: tic-tac-toe against minimax ===== */
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function winner(b) { for (var i = 0; i < 8; i++) { var l = LINES[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l }; } return b.indexOf("") < 0 ? { p: "draw" } : null; }
  core.ttt = function (b, me, prune) {
    var nodes = 0, them = me === "X" ? "O" : "X";
    function mm(turn, depth, a, bb) {
      nodes++; var w = winner(b);
      if (w) return w.p === me ? 10 - depth : w.p === them ? depth - 10 : 0;
      var isMe = turn === me, best = isMe ? -99 : 99;
      for (var i = 0; i < 9; i++) if (!b[i]) {
        b[i] = turn; var v = mm(turn === "X" ? "O" : "X", depth + 1, a, bb); b[i] = "";
        if (isMe) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); bb = Math.min(bb, v); }
        if (prune && a >= bb) break;
      }
      return best;
    }
    var scores = {}, bestI = -1, bestV = -99;
    for (var i = 0; i < 9; i++) if (!b[i]) { b[i] = me; var v = mm(them, 1, prune ? bestV : -99, 99); b[i] = ""; scores[i] = v; if (v > bestV) { bestV = v; bestI = i; } }
    return { move: bestI, value: bestV, scores: scores, nodes: nodes };
  };
  LT.register("ai-ttt", function (el) {
    var b, human = "X", comp = "O", over, boardEl = h("div.ai-ttt"), st = h("div"), msg = h("div.lt-explain"), showS = h("input", { type: "checkbox", "aria-label": "Show scores" });
    var side = LT.select([["X", "I play X (first)"], ["O", "I play O (second)"]], "X", reset, "Side");
    function lab(v) { return v > 0 ? "win" : v < 0 ? "loss" : "draw"; }
    function draw(sc) {
      var w = winner(b); boardEl.innerHTML = "";
      b.forEach(function (v, i) { boardEl.append(h("button" + (w && w.line && w.line.indexOf(i) >= 0 ? ".win" : ""), { type: "button", "aria-label": "Square " + (i + 1), onclick: function () { play(i); } }, v, sc && sc[i] != null ? h("small", lab(sc[i])) : null)); });
    }
    function end() { var w = winner(b); if (!w) return false; over = true; msg.textContent = w.p === "draw" ? "A draw. Against perfect play that is the best anyone can do." : w.p === human ? "You win. (The computer should never allow this: check your settings.)" : "The computer wins. Minimax never misses a forced win."; return true; }
    function compMove() {
      var ab = core.ttt(b, comp, true), mm = core.ttt(b, comp, false);
      b[ab.move] = comp;
      st.innerHTML = ""; st.append(LT.stats([["Computer played square", ab.move + 1], ["Its value", lab(ab.value)], ["Positions searched with alpha-beta", ab.nodes], ["with plain minimax", mm.nodes]]));
      if (!end()) { msg.textContent = "Your move."; hint(); }
    }
    function hint() { draw(showS.checked && !over ? core.ttt(b, human, false).scores : null); }
    function play(i) { if (over || b[i]) return; b[i] = human; if (!end()) compMove(); hint(); if (over) draw(); }
    function reset() { b = ["", "", "", "", "", "", "", "", ""]; over = false; human = side.value; comp = human === "X" ? "O" : "X"; st.innerHTML = ""; msg.textContent = "Your move."; if (comp === "X") compMove(); hint(); }
    showS.addEventListener("change", hint);
    el.append(LT.row(LT.field("Side", side), h("label.lt-field", h("span", "Show the value of each square for me"), showS), LT.btn("New game", reset, "primary")), boardEl, msg, st,
      LT.note("Values assume both sides play perfectly from then on. The computer scores a win as 10 minus the moves needed, so it prefers quick wins and slow losses."));
    reset();
  });

  /* ===== Lab 7: genetic algorithm playground ===== */
  core.ga = function (o) {
    var r = LT.rng(o.seed || 1), n = o.bits, pop = [], hist = [], gens = [];
    function fit(c) {
      if (o.prob === "x2") { var x = parseInt(c.join(""), 2); return x * x; }
      if (o.prob === "onemax") return c.reduce(function (a, b) { return a + b; }, 0);
      var w = 0, v = 0; c.forEach(function (bit, i) { if (bit) { w += o.items[i][0]; v += o.items[i][1]; } }); return w <= o.cap ? v : 0;
    }
    for (var i = 0; i < o.pop; i++) { var c = []; for (var j = 0; j < n; j++) c.push(r() < 0.5 ? 1 : 0); pop.push(c); }
    function pick(f) {
      if (o.sel === "tour") { var best = -1; for (var k = 0; k < 3; k++) { var t = Math.floor(r() * pop.length); if (best < 0 || f[t] > f[best]) best = t; } return pop[best]; }
      var tot = f.reduce(function (a, b) { return a + b; }, 0); if (tot <= 0) return pop[Math.floor(r() * pop.length)];
      var x = r() * tot; for (var q = 0; q < pop.length; q++) { x -= f[q]; if (x < 0) return pop[q]; } return pop[pop.length - 1];
    }
    for (var g = 0; g <= o.gens; g++) {
      var f = pop.map(fit), best = Math.max.apply(null, f), avg = f.reduce(function (a, b) { return a + b; }, 0) / f.length;
      hist.push([g, best, avg]); gens.push(pop.map(function (c, k) { return [c.join(""), f[k]]; }));
      if (g === o.gens) break;
      var idx = f.map(function (v, k) { return k; }).sort(function (a, b) { return f[b] - f[a]; }), next = [];
      for (var e = 0; e < Math.min(o.elite, pop.length); e++) next.push(pop[idx[e]].slice());
      while (next.length < o.pop) {
        var p1 = pick(f), p2 = pick(f), c1 = p1.slice(), c2 = p2.slice();
        if (r() < o.pc && n > 1) { var cp = 1 + Math.floor(r() * (n - 1)); c1 = p1.slice(0, cp).concat(p2.slice(cp)); c2 = p2.slice(0, cp).concat(p1.slice(cp)); }
        [c1, c2].forEach(function (c) { for (var m = 0; m < n; m++) if (r() < o.pm) c[m] = 1 - c[m]; if (next.length < o.pop) next.push(c); });
      }
      pop = next;
    }
    return { hist: hist, gens: gens };
  };
  core.knapBest = function (items, cap) { var dp = []; for (var w = 0; w <= cap; w++) dp.push(0); items.forEach(function (it) { for (var w2 = cap; w2 >= it[0]; w2--) dp[w2] = Math.max(dp[w2], dp[w2 - it[0]] + it[1]); }); return dp[cap]; };
  LT.register("ai-ga", function (el, cfg) {
    var items = cfg.items || [[12, 4], [2, 2], [1, 1], [4, 10], [1, 2], [3, 6], [5, 7], [7, 8]], cap = cfg.cap || 15;
    var o = { prob: cfg.prob || "x2", pop: 6, gens: 20, pc: 0.8, pm: 0.05, sel: "roulette", elite: 0, seed: 1, bits: 5 };
    var prob = LT.select([["x2", "Maximise x² (5 bits)"], ["onemax", "OneMax (count the 1s)"], ["knap", "Knapsack"]], o.prob, function () { o.prob = prob.value; run(); }, "Problem");
    var sel = LT.select([["roulette", "Roulette wheel"], ["tour", "Tournament of 3"]], "roulette", function () { o.sel = sel.value; run(); }, "Selection");
    var sl = [["Population", 2, 40, 2, "pop"], ["Generations", 1, 100, 1, "gens"], ["Crossover rate", 0, 1, 0.05, "pc"], ["Mutation rate per bit", 0, 0.3, 0.01, "pm"], ["Elites kept", 0, 4, 1, "elite"], ["OneMax bits", 6, 40, 1, "bits1"], ["Random seed", 1, 50, 1, "seed"]].map(function (s) { return LT.slider(s[0], s[1], s[2], s[3], s[4] === "bits1" ? 20 : o[s[4]], function (v) { o[s[4]] = v; run(); }); });
    o.bits1 = 20;
    var chart = h("div"), st = h("div"), tbl = h("div"), kn = h("p.lt-note"), res;
    function run() {
      var n = o.prob === "x2" ? 5 : o.prob === "onemax" ? o.bits1 : items.length;
      res = core.ga(Object.assign({}, o, { bits: n, items: items, cap: cap }));
      var opt = o.prob === "x2" ? 961 : o.prob === "onemax" ? n : core.knapBest(items, cap), last = res.hist[res.hist.length - 1];
      var bestEver = Math.max.apply(null, res.hist.map(function (x) { return x[1]; })), first = res.hist.filter(function (x) { return x[1] === opt; })[0];
      kn.textContent = o.prob === "knap" ? "Knapsack items (weight, value): " + items.map(function (x) { return "(" + x[0] + ", " + x[1] + ")"; }).join(" ") + ", capacity " + cap + ". Bit i = 1 means item i goes in the bag; an overweight bag scores 0." : o.prob === "x2" ? "Each chromosome is x written with 5 bits (0 to 31); fitness is x squared." : "Fitness is the number of 1 bits, so the best chromosome is all 1s.";
      chart.innerHTML = ""; chart.append(LT.chart([{ name: "best", pts: res.hist.map(function (x) { return [x[0], x[1]]; }), cls: "s0", dots: res.hist.length < 40 }, { name: "average", pts: res.hist.map(function (x) { return [x[0], x[2]]; }), cls: "s2" }], { xl: "generation", yl: "fitness", h: 230 }));
      st.innerHTML = ""; st.append(LT.stats([["Best ever", bestEver], ["Best possible", opt], ["Optimum first found", first ? "generation " + first[0] : "not found"], ["Final average", F(last[2], 3)]]));
      gs.input.max = res.gens.length - 1; gs.set(Math.min(+gs.input.value, res.gens.length - 1)); showGen(+gs.input.value);
    }
    var gs = LT.slider("Show generation", 0, 20, 1, 0, showGen);
    function showGen(g) { if (!res) return; var p = res.gens[g]; if (!p) return; tbl.innerHTML = ""; var mx = Math.max.apply(null, p.map(function (x) { return x[1]; })); tbl.append(LT.table(["#", "Chromosome", o.prob === "x2" ? "x" : "", "Fitness"], p.map(function (x, i) { return [i + 1, x[0], o.prob === "x2" ? parseInt(x[0], 2) : "", x[1]]; }), { hi: function (i, r) { return r[3] === mx; } })); }
    el.append(LT.row(LT.field("Problem", prob), LT.field("Selection", sel)), h("div.lt-row", sl), kn, st, chart, gs, tbl);
    run();
  });

  /* ===== Lab 7: roulette wheel and tournament selection ===== */
  core.tourProb = function (f, k) { var n = f.length, cnt = f.map(function () { return 0; }), tot = Math.pow(n, k); for (var c = 0; c < tot; c++) { var x = c, best = -1; for (var j = 0; j < k; j++) { var t = x % n; x = Math.floor(x / n); if (best < 0 || f[t] > f[best]) best = t; } cnt[best]++; } return cnt.map(function (v) { return v / tot; }); };
  LT.register("ai-select", function (el, cfg) {
    var fin = LT.input((cfg.fit || [169, 576, 64, 361]).join(", "), { size: 28, label: "Fitness values", on: run }), k = 2, err = LT.err(), wheel = h("div"), tbl = h("div"), counts = [], spins = 0, rnd = LT.rng(3), arrowA = 0;
    var ks = LT.slider("Tournament size k", 2, 4, 1, 2, function (v) { k = v; draw(); });
    function vals() { var f = nums(fin.value); if (!f.length || f.length > 8 || f.some(function (x) { return !isFinite(x) || x < 0; })) throw new Error("Type 1 to 8 fitness values, none negative."); return f; }
    function run() { counts = []; spins = 0; draw(); }
    function spin(n) { try { var f = vals(), tot = f.reduce(function (a, b) { return a + b; }, 0); if (!tot) throw new Error("All fitness values are 0, so the wheel has no slices."); for (var s = 0; s < n; s++) { var x = rnd() * tot, a = x / tot * 360; for (var i = 0; i < f.length; i++) { x -= f[i]; if (x < 0) break; } i = Math.min(i, f.length - 1); counts[i] = (counts[i] || 0) + 1; arrowA = a; } spins += n; draw(); } catch (e) { err.textContent = e.message; } }
    function draw() {
      err.textContent = ""; wheel.innerHTML = ""; tbl.innerHTML = "";
      try {
        var f = vals(), tot = f.reduce(function (a, b) { return a + b; }, 0), svg = LT.svg("svg", { viewBox: "0 0 220 220", class: "lt-svgbox", style: "max-width:240px" }), a0 = 0;
        if (tot > 0) f.forEach(function (v, i) {
          var a1 = a0 + v / tot * 360, rad = function (a) { return (a - 90) * Math.PI / 180; }, big = a1 - a0 > 180 ? 1 : 0;
          var p = v / tot >= 0.9999 ? LT.svg("circle", { cx: 110, cy: 110, r: 95, class: "ai-c" + (i % 4), "fill-opacity": 0.5 }) : LT.svg("path", { d: "M110 110 L" + (110 + 95 * Math.cos(rad(a0))) + " " + (110 + 95 * Math.sin(rad(a0))) + " A95 95 0 " + big + " 1 " + (110 + 95 * Math.cos(rad(a1))) + " " + (110 + 95 * Math.sin(rad(a1))) + " Z", class: "ai-c" + (i % 4), "fill-opacity": 0.5 });
          svg.appendChild(p); var m = rad((a0 + a1) / 2); if (v / tot > 0.04) svg.appendChild(LT.svg("text", { x: 110 + 60 * Math.cos(m), y: 114 + 60 * Math.sin(m), "text-anchor": "middle" }, "#" + (i + 1)));
          a0 = a1;
        });
        if (spins) { var ra = (arrowA - 90) * Math.PI / 180; svg.appendChild(LT.svg("line", { x1: 110, y1: 110, x2: 110 + 100 * Math.cos(ra), y2: 110 + 100 * Math.sin(ra), class: "ai-q" })); }
        wheel.append(svg);
        var tp = core.tourProb(f, k);
        tbl.append(LT.table(["#", "Fitness", "Roulette chance", "Tournament (k = " + k + ") chance", "Your spins"], f.map(function (v, i) { return [i + 1, v, tot ? F(v / tot * 100, 3) + "%" : "-", F(tp[i] * 100, 3) + "%", (counts[i] || 0) + (spins ? " (" + F((counts[i] || 0) / spins * 100, 3) + "%)" : "")]; })),
          LT.note("Roulette: chance = fitness ÷ total fitness. Tournament: pick k at random (with replacement) and keep the fittest, so only the rank matters. Ties go to the first one picked."));
      } catch (e) { err.textContent = e.message; }
    }
    el.append(LT.field("Fitness of each chromosome", fin), ks, h("div.lt-acts", LT.btn("Spin once", function () { spin(1); }, "primary"), LT.btn("Spin 100 times", function () { spin(100); }), LT.btn("Clear spins", run)), err, h("div.lt-split", wheel, tbl));
    run();
  });
  /* ===== Lab 8: linear regression with gradient descent ===== */
  core.ols = function (P) { var n = P.length, mx = 0, my = 0; P.forEach(function (p) { mx += p[0] / n; my += p[1] / n; }); var sxy = 0, sxx = 0; P.forEach(function (p) { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) * (p[0] - mx); }); var m = sxx ? sxy / sxx : 0; return { m: m, c: my - m * mx }; };
  core.mse = function (P, m, c) { return P.reduce(function (s, p) { var e = p[1] - (m * p[0] + c); return s + e * e; }, 0) / P.length; };
  core.r2 = function (P, m, c) { var my = P.reduce(function (s, p) { return s + p[1]; }, 0) / P.length, ss = P.reduce(function (s, p) { return s + (p[1] - my) * (p[1] - my); }, 0); return ss ? 1 - core.mse(P, m, c) * P.length / ss : 0; };
  LT.register("ai-linreg", function (el, cfg) {
    var dom = cfg.dom || [0, 12, 0, 120], P = (cfg.pts || []).map(function (p) { return p.slice(); }), m = 0, c = 0, ep = 0, hist = [], lr = cfg.lr || 0.01;
    var pl = plane({ x0: dom[0], x1: dom[1], y0: dom[2], y1: dom[3], xl: cfg.xl || "x", yl: cfg.yl || "y", click: function (x, y) { P.push([+x.toFixed(2), +y.toFixed(2)]); reset(); } });
    var st = h("div"), ch = h("div"), err = LT.err();
    var lrS = LT.slider("Learning rate", 0.001, cfg.lrMax || 0.05, 0.001, lr, function (v) { lr = v; }, function (v) { return v.toFixed(3); });
    function reset() { m = 0; c = 0; ep = 0; hist = []; draw(); }
    function train(n) {
      err.textContent = ""; if (P.length < 2) { err.textContent = "Add at least two points."; return; }
      for (var k = 0; k < n; k++) {
        var dm = 0, dc = 0; P.forEach(function (p) { var e = p[1] - (m * p[0] + c); dm += -2 * p[0] * e / P.length; dc += -2 * e / P.length; });
        m -= lr * dm; c -= lr * dc; ep++;
        if (!isFinite(m) || !isFinite(c) || Math.abs(m) > 1e9) { err.textContent = "The loss blew up: each step overshot the minimum and the numbers grew without limit. Lower the learning rate and press Reset."; m = 0; c = 0; draw(); return; }
        if (ep <= 2000) hist.push([ep, core.mse(P, m, c)]);
      }
      draw();
    }
    function draw() {
      err.textContent = err.textContent && ep ? err.textContent : ""; pl.clear();
      P.forEach(function (p) { pl.add("circle", { cx: pl.X(p[0]), cy: pl.Y(p[1]), r: 4.5, class: "ai-c1" }); });
      var line = function (mm, cc, cls) { pl.add("line", { x1: pl.X(dom[0]), y1: pl.Y(mm * dom[0] + cc), x2: pl.X(dom[1]), y2: pl.Y(mm * dom[1] + cc), class: cls }); };
      var cf = P.length >= 2 ? core.ols(P) : null;
      if (cf) line(cf.m, cf.c, "ai-fit2"); line(m, c, "ai-fit");
      pl.svg.setAttribute("aria-label", "Points and fitted lines");
      st.innerHTML = ""; st.append(LT.stats([["Epochs", ep], ["Gradient descent", "m = " + F(m, 4) + ", c = " + F(c, 4)], ["MSE", P.length ? F(core.mse(P, m, c), 4) : "-"]].concat(cf ? [["Closed form", "m = " + F(cf.m, 4) + ", c = " + F(cf.c, 4)], ["Best MSE", F(core.mse(P, cf.m, cf.c), 4)], ["R²", F(core.r2(P, cf.m, cf.c), 4)]] : [])));
      ch.innerHTML = ""; if (hist.length > 1) ch.append(LT.chart([{ name: "MSE", pts: hist, cls: "s0" }], { xl: "epoch", yl: "MSE", h: 200 }));
    }
    el.append(lrS, h("div.lt-acts", LT.btn("Train 1 epoch", function () { train(1); }), LT.btn("Train 10", function () { train(10); }), LT.btn("Train 100", function () { train(100); }, "primary"), LT.btn("Reset m and c", reset), LT.btn("Remove last point", function () { P.pop(); reset(); }), LT.btn("Lab data", function () { P = (cfg.pts || []).map(function (p) { return p.slice(); }); reset(); }), LT.btn("Clear points", function () { P = []; reset(); })),
      err, h("div.lt-split", pl.svg, h("div", st, ch)), LT.note("Solid orange: the line gradient descent has learned so far. Dashed teal: the exact least-squares line. Click the plot to add a point."));
    reset();
  });

  /* ===== Lab 8: logistic regression ===== */
  function sig(z) { return 1 / (1 + Math.exp(-z)); }
  core.sig = sig;
  core.conf = function (y, p) { var tp = 0, tn = 0, fp = 0, fn = 0; y.forEach(function (t, i) { if (t && p[i]) tp++; else if (!t && !p[i]) tn++; else if (p[i]) fp++; else fn++; }); var pr = tp + fp ? tp / (tp + fp) : 0, rc = tp + fn ? tp / (tp + fn) : 0; return { tp: tp, tn: tn, fp: fp, fn: fn, acc: (tp + tn) / (y.length || 1), prec: pr, rec: rc, f1: pr + rc ? 2 * pr * rc / (pr + rc) : 0 }; };
  LT.register("ai-logreg", function (el, cfg) {
    var D = (cfg.pts || []).map(function (p) { return p.slice(); }), w = 0, b = 0, ep = 0, lr = 0.1, th = 0.5, hist = [], xr = cfg.xr || [0, 9];
    var pl = plane({ x0: xr[0], x1: xr[1], y0: -0.1, y1: 1.1, xl: cfg.xl || "x", yl: "P(class 1)", click: function (x, y) { D.push([+x.toFixed(2), y > 0.5 ? 1 : 0]); draw(); } });
    var st = h("div"), cm = h("div"), ch = h("div");
    var lrS = LT.slider("Learning rate", 0.01, 1, 0.01, lr, function (v) { lr = v; });
    var thS = LT.slider("Threshold", 0.05, 0.95, 0.05, th, function (v) { th = v; draw(); });
    function loss() { return D.reduce(function (s, d) { var p = Math.min(Math.max(sig(w * d[0] + b), 1e-12), 1 - 1e-12); return s - (d[1] ? Math.log(p) : Math.log(1 - p)); }, 0) / (D.length || 1); }
    function train(n) { if (!D.length) return; for (var k = 0; k < n; k++) { var gw = 0, gb = 0; D.forEach(function (d) { var e = sig(w * d[0] + b) - d[1]; gw += e * d[0] / D.length; gb += e / D.length; }); w -= lr * gw; b -= lr * gb; ep++; if (ep <= 5000 && (ep < 200 || ep % 10 === 0)) hist.push([ep, loss()]); } draw(); }
    function draw() {
      pl.clear(); var pts = []; for (var x = xr[0]; x <= xr[1] + 1e-9; x += (xr[1] - xr[0]) / 80) pts.push(pl.X(x).toFixed(1) + "," + pl.Y(sig(w * x + b)).toFixed(1));
      pl.add("polyline", { points: pts.join(" "), class: "ai-fit" });
      pl.add("line", { x1: pl.X(xr[0]), x2: pl.X(xr[1]), y1: pl.Y(th), y2: pl.Y(th), class: "ai-ln" });
      var bx = w ? (Math.log(th / (1 - th)) - b) / w : null;
      if (bx != null && bx >= xr[0] && bx <= xr[1]) pl.add("line", { x1: pl.X(bx), x2: pl.X(bx), y1: pl.Y(-0.1), y2: pl.Y(1.1), class: "ai-fit2" });
      D.forEach(function (d) { pl.add("circle", { cx: pl.X(d[0]), cy: pl.Y(d[1]), r: 4.5, class: d[1] ? "ai-c2" : "ai-c1", "fill-opacity": 0.7 }); });
      var pred = D.map(function (d) { return sig(w * d[0] + b) >= th ? 1 : 0; }), c = core.conf(D.map(function (d) { return d[1]; }), pred);
      st.innerHTML = ""; st.append(LT.stats([["Epochs", ep], ["w", F(w, 4)], ["b", F(b, 4)], ["Log loss", F(loss(), 4)], ["Boundary", bx == null ? "none yet" : (cfg.xl || "x") + " = " + F(bx, 3)]]));
      cm.innerHTML = ""; cm.append(LT.table(["", "Predicted 0", "Predicted 1"], [["Actual 0", "TN " + c.tn, "FP " + c.fp], ["Actual 1", "FN " + c.fn, "TP " + c.tp]]), LT.stats([["Accuracy", F(c.acc, 3)], ["Precision", F(c.prec, 3)], ["Recall", F(c.rec, 3)], ["F1", F(c.f1, 3)]]));
      ch.innerHTML = ""; if (hist.length > 1) ch.append(LT.chart([{ name: "log loss", pts: hist, cls: "s0" }], { xl: "epoch", h: 170 }));
    }
    el.append(lrS, thS, h("div.lt-acts", LT.btn("Train 10 epochs", function () { train(10); }), LT.btn("Train 200", function () { train(200); }, "primary"), LT.btn("Train 2000", function () { train(2000); }), LT.btn("Reset", function () { w = 0; b = 0; ep = 0; hist = []; draw(); }), LT.btn("Lab data", function () { D = (cfg.pts || []).map(function (p) { return p.slice(); }); w = 0; b = 0; ep = 0; hist = []; draw(); })),
      h("div.lt-split", pl.svg, h("div", st, cm)), ch, LT.note("Click above the dashed line to add a class 1 point, below it for class 0. The teal dashed line is where the probability equals the threshold."));
    draw();
  });

})();
