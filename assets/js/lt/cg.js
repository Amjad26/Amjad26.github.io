/* cg.js: interactive tools for the Computer Graphics labs (line and circle drawing, 2D transforms, clipping,
   window to viewport, 3D views, colour models, tweening and flood fill). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, S = LT.svg;
  function pick(o, v, fn, l) { var s = LT.select(o, v, function () { fn(s.value); }, l); return s; }
  LT.css("cg", ".cg-grid{display:grid;gap:1px;background:var(--line);border:1px solid var(--line);width:max-content;max-width:100%;margin:.5rem 0;overflow:auto}" +
    ".cg-grid span{width:14px;height:14px;background:var(--paper);display:block}" +
    ".cg-grid span.on{background:var(--accent)}.cg-grid span.now{background:var(--rose)}.cg-grid span.ax{background:var(--paper-dim);opacity:.35}" +
    ".cg-grid span.w{background:var(--ink)}.cg-grid span.f{background:var(--teal)}.cg-grid span.q{background:var(--violet)}" +
    ".cg-fill{display:grid;gap:2px;width:max-content;max-width:100%;margin:.5rem 0}" +
    ".cg-fill button{width:28px;height:28px;border:1px solid var(--line);border-radius:4px;font:600 .72rem var(--mono);cursor:pointer;padding:0;color:var(--ink);background:var(--paper)}" +
    ".cg-fill button.f{outline:3px solid var(--teal);outline-offset:-3px}.cg-fill button.now{outline:3px solid var(--rose);outline-offset:-3px}.cg-fill button.s{box-shadow:0 0 0 2px var(--accent)}" +
    ".cg-svg{width:100%;max-width:520px;height:auto;display:block;border:1px solid var(--line);border-radius:8px;background:var(--paper);margin:.5rem 0}" +
    ".cg-svg text{font:11px var(--sans);fill:var(--paper-dim)}" +
    ".cg-ta{width:100%;font-family:var(--mono);font-size:.82rem;background:var(--code-bg,var(--ink));color:var(--paper);border:1px solid var(--line);border-radius:8px;padding:.5rem;box-sizing:border-box;resize:vertical}" +
    ".cg-lbl{font-size:.8rem;color:var(--paper-dim);margin:.5rem 0 .15rem}" +
    ".cg-swatch{width:100%;max-width:520px;height:64px;border-radius:8px;border:1px solid var(--line);margin:.5rem 0}" +
    ".cg-mat{font-family:var(--mono);font-size:.8rem;white-space:pre;overflow:auto;background:var(--code-bg,var(--ink));color:var(--paper);padding:.5rem .7rem;border-radius:8px;border:1px solid var(--line);margin:.35rem 0}");

  /* ---------- small helpers ---------- */
  function lround(x) { return x < 0 ? -Math.round(-x) : Math.round(x); } // C lround: halves go away from zero
  function fx(x, d) { // like C printf: an exact half rounds to the even digit, and no "-0.0"
    x = Number(x);
    var ex = Math.abs(x).toFixed(d + 30), dot = ex.indexOf("."), tail = ex.slice(dot + 1 + d), s = x.toFixed(d);
    if (/^50*$/.test(tail)) { // an exact tie: drop the tail, then round up only if that makes the last digit even
      var head = ex.slice(0, dot + 1 + d).replace(/\.$/, ""), last = Number(head.charAt(head.length - 1));
      s = (last % 2 === 0 ? head : (Math.abs(x) + 0.5 * Math.pow(10, -d)).toFixed(d));
      if (x < 0) s = "-" + s;
    }
    return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
  }
  function f1(x) { return fx(x, 1); }
  function f2(x) { return fx(x, 2); }
  function f3(x) { return fx(x, 3); }
  function nums(s) {
    var m = String(s).match(/-?\d+(\.\d+)?/g);
    return m ? m.map(Number) : [];
  }
  function ints(inputs) { return inputs.map(function (i) { var v = Number(String(i.value).trim()); return v; }); }
  function lbl(t) { return h("div.cg-lbl", t); }
  function ta(v, rows, label) { var t = h("textarea.cg-ta", { rows: rows, spellcheck: "false", "aria-label": label }); t.value = v || ""; return t; }
  function num(v, label, size) { return LT.input(String(v), { size: size || 4, label: label }); }

  // an SVG in maths coordinates: (0, 0) bottom left, y grows upwards
  function plane(x0, y0, x1, y1) {
    var w = x1 - x0, hh = y1 - y0, sv = S("svg", { viewBox: "0 0 " + w + " " + hh, class: "cg-svg", role: "img" });
    sv.X = function (x) { return x - x0; }; sv.Y = function (y) { return y1 - y; };
    sv.line = function (a, b, c, d, st) { sv.appendChild(S("line", Object.assign({ x1: sv.X(a), y1: sv.Y(b), x2: sv.X(c), y2: sv.Y(d) }, st))); };
    sv.poly = function (pts, st) { sv.appendChild(S("polygon", Object.assign({ points: pts.map(function (p) { return sv.X(p[0]) + "," + sv.Y(p[1]); }).join(" ") }, st))); };
    sv.rect = function (a, b, c, d, st) { sv.appendChild(S("rect", Object.assign({ x: sv.X(Math.min(a, c)), y: sv.Y(Math.max(b, d)), width: Math.abs(c - a), height: Math.abs(d - b) }, st))); };
    sv.dot = function (x, y, r, st) { sv.appendChild(S("circle", Object.assign({ cx: sv.X(x), cy: sv.Y(y), r: r }, st))); };
    sv.text = function (x, y, t, st) { sv.appendChild(S("text", Object.assign({ x: sv.X(x), y: sv.Y(y) }, st), t)); };
    return sv;
  }
  var STROKE = { accent: "var(--accent)", teal: "var(--teal)", rose: "var(--rose)", violet: "var(--violet)", dim: "var(--paper-dim)", ink: "var(--ink)", line: "var(--line)" };
  function st(c, w, dash, fill) { var o = { stroke: STROKE[c] || c, "stroke-width": w || 2, fill: fill || "none" }; if (dash) o["stroke-dasharray"] = dash; return o; }
  function bbox(sets, pad) {
    var xs = [], ys = [];
    sets.forEach(function (ps) { ps.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var a = Math.min.apply(null, xs), b = Math.min.apply(null, ys), c = Math.max.apply(null, xs), d = Math.max.apply(null, ys);
    var sz = Math.max(c - a, d - b, 10), p = pad == null ? sz * 0.12 : pad;
    return [a - p, b - p, c + p, d + p];
  }

  /* ---------- line drawing ---------- */
  function dda(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, steps = Math.max(Math.abs(dx), Math.abs(dy));
    var xi = dx / steps, yi = dy / steps, x = x1, y = y1, out = [];
    for (var k = 0; k <= steps; k++) { out.push({ k: k, x: x, y: y, px: lround(x), py: lround(y) }); x += xi; y += yi; }
    return { steps: steps, xinc: xi, yinc: yi, pts: out };
  }
  function bres(x1, y1, x2, y2) {
    var dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1), sx = x2 >= x1 ? 1 : -1, sy = y2 >= y1 ? 1 : -1, steep = dy > dx;
    if (steep) { var t = dx; dx = dy; dy = t; }
    var p = 2 * dy - dx, x = x1, y = y1, out = [];
    for (var k = 0; k <= dx; k++) {
      out.push({ k: k, p: p, px: x, py: y });
      if (p >= 0) { if (steep) x += sx; else y += sy; p -= 2 * dx; }
      if (steep) y += sy; else x += sx;
      p += 2 * dy;
    }
    return { dx: dx, dy: dy, steep: steep, p0: 2 * dy - dx, pts: out };
  }
  function pixGrid(W, H, lit, now, axes) {
    var g = h("div.cg-grid", { style: "grid-template-columns:repeat(" + W + ",14px)", role: "img", "aria-label": "Pixel grid" });
    for (var y = H - 1; y >= 0; y--) for (var x = 0; x < W; x++) {
      var k = x + "," + y, c = lit[k] ? (now === k ? "now" : "on") : axes && axes(x, y) ? "ax" : "";
      g.appendChild(h("span" + (c ? "." + c : ""), { title: "(" + x + ", " + y + ")" }));
    }
    return g;
  }
  LT.register("cg-line", function (el, cfg) {
    var algo = cfg.algo || "dda", W = 26, H = 18;
    var ins = [num(cfg.x1 != null ? cfg.x1 : 2, "x1", 3), num(cfg.y1 != null ? cfg.y1 : 3, "y1", 3), num(cfg.x2 != null ? cfg.x2 : 17, "x2", 3), num(cfg.y2 != null ? cfg.y2 : 11, "y2", 3)];
    var err = LT.err(), out = h("div");
    var sel = pick([["dda", "DDA"], ["bres", "Bresenham"], ["both", "Both, side by side"]], algo, function (v) { algo = v; run(); }, "Algorithm");
    el.append(LT.row(LT.field("x1", ins[0]), LT.field("y1", ins[1]), LT.field("x2", ins[2]), LT.field("y2", ins[3])), LT.row(sel, LT.btn("Draw", run, "primary")),
      LT.note("Points go from 0 to " + (W - 1) + " across and 0 to " + (H - 1) + " up."), err, out);
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var v = ints(ins);
      if (v.some(function (n) { return !Number.isInteger(n); })) { err.textContent = "Type whole numbers for the two end points."; return; }
      if (v[0] < 0 || v[2] < 0 || v[0] >= W || v[2] >= W || v[1] < 0 || v[3] < 0 || v[1] >= H || v[3] >= H) { err.textContent = "Keep x between 0 and " + (W - 1) + " and y between 0 and " + (H - 1) + "."; return; }
      if (v[0] === v[2] && v[1] === v[3]) { err.textContent = "The two end points are the same, so there is no line to draw."; return; }
      var D = dda(v[0], v[1], v[2], v[3]), B = bres(v[0], v[1], v[2], v[3]);
      var n = algo === "bres" ? B.pts.length : D.pts.length;
      var view = h("div"), info = h("div.lt-explain");
      var pl = LT.player({ frames: n, render: function (i) {
        view.innerHTML = "";
        var panels = [];
        if (algo !== "bres") panels.push(["DDA", D.pts]);
        if (algo !== "dda") panels.push(["Bresenham", B.pts]);
        var wrap = h("div.lt-split");
        panels.forEach(function (pn) {
          var lit = {}, now = null;
          pn[1].slice(0, i + 1).forEach(function (q, j) { lit[q.px + "," + q.py] = 1; if (j === i) now = q.px + "," + q.py; });
          wrap.appendChild(h("div", lbl(pn[0]), pixGrid(W, H, lit, now)));
        });
        view.appendChild(wrap);
        var d = D.pts[Math.min(i, D.pts.length - 1)], b = B.pts[Math.min(i, B.pts.length - 1)], txt = [];
        if (algo !== "bres") txt.push("DDA step " + d.k + ": x = " + f3(d.x) + ", y = " + f3(d.y) + ", rounded to pixel (" + d.px + ", " + d.py + ").");
        if (algo !== "dda") txt.push("Bresenham step " + b.k + ": p = " + b.p + ", pixel (" + b.px + ", " + b.py + "). " + (b.p >= 0 ? "p is 0 or more, so the next pixel also steps along the short axis and p drops by 2dx." : "p is negative, so the next pixel stays on the same row (or column) and p grows by 2dy."));
        info.textContent = txt.join(" ");
      } });
      var sum = [];
      if (algo !== "bres") sum.push(["DDA steps", D.steps], ["x increment", f3(D.xinc)], ["y increment", f3(D.yinc)]);
      if (algo !== "dda") sum.push(["Bresenham p0 = 2dy - dx", B.p0], ["steps along", B.steep ? "y" : "x"]);
      out.append(LT.stats(sum), pl.el, view, info);
      if (algo === "both") {
        var diff = D.pts.filter(function (q, j) { var r = B.pts[j]; return !r || r.px !== q.px || r.py !== q.py; }).length;
        out.append(LT.note(diff ? "The two methods pick " + diff + " different pixel(s) here, because DDA rounds a decimal value and Bresenham uses whole numbers only." : "Both methods pick exactly the same pixels for this line. Bresenham gets there with whole numbers only."));
      } else {
        var rows = algo === "dda" ? D.pts.map(function (q) { return [q.k, f3(q.x), f3(q.y), "(" + q.px + ", " + q.py + ")"]; }) : B.pts.map(function (q) { return [q.k, q.p, "(" + q.px + ", " + q.py + ")"]; });
        out.append(LT.table(algo === "dda" ? ["k", "x", "y", "pixel"] : ["k", "p", "pixel"], rows, { caption: "Every step" }));
      }
    }
    run();
  });

  /* ---------- circle and ellipse ---------- */
  function midCircle(r) {
    var x = 0, y = r, p = 1 - r, out = [];
    while (x <= y) {
      out.push({ x: x, y: y, p: p });
      x++;
      if (p < 0) p += 2 * x + 1; else { y--; p += 2 * (x - y) + 1; }
    }
    return out;
  }
  function midEllipse(rx, ry) {
    var rx2 = rx * rx, ry2 = ry * ry, x = 0, y = ry, px = 0, py = 2 * rx2 * y, out = [];
    var p = ry2 - rx2 * ry + 0.25 * rx2;
    while (px < py) {
      out.push({ x: x, y: y, p: p, reg: 1 });
      x++; px += 2 * ry2;
      if (p < 0) p += ry2 + px; else { y--; py -= 2 * rx2; p += ry2 + px - py; }
    }
    p = ry2 * (x + 0.5) * (x + 0.5) + rx2 * (y - 1) * (y - 1) - rx2 * ry2;
    while (y >= 0) {
      out.push({ x: x, y: y, p: p, reg: 2 });
      y--; py -= 2 * rx2;
      if (p > 0) p += rx2 - py; else { x++; px += 2 * ry2; p += rx2 - py + px; }
    }
    return out;
  }
  LT.register("cg-circle", function (el, cfg) {
    var shape = cfg.shape || "circle";
    var r = num(cfg.r || 8, "Radius", 3), rx = num(cfg.rx || 8, "rx", 3), ry = num(cfg.ry || 6, "ry", 3);
    var err = LT.err(), out = h("div"), fields = h("div");
    var sel = pick([["circle", "Midpoint circle"], ["ellipse", "Midpoint ellipse"]], shape, function (v) { shape = v; layout(); run(); }, "Shape");
    function layout() { fields.innerHTML = ""; fields.append(shape === "circle" ? LT.row(LT.field("Radius r (1 to 12)", r)) : LT.row(LT.field("rx (1 to 12)", rx), LT.field("ry (1 to 12)", ry))); }
    el.append(LT.row(sel), fields, LT.row(LT.btn("Draw", run, "primary")), err, out);
    layout();
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var a = Number(r.value), b = Number(rx.value), c = Number(ry.value);
      if (shape === "circle" ? !(Number.isInteger(a) && a >= 1 && a <= 12) : !(Number.isInteger(b) && Number.isInteger(c) && b >= 1 && c >= 1 && b <= 12 && c <= 12)) { err.textContent = "Use whole numbers from 1 to 12."; return; }
      var steps = shape === "circle" ? midCircle(a) : midEllipse(b, c), R = shape === "circle" ? a : Math.max(b, c), N = 2 * R + 3, C0 = R + 1;
      var view = h("div"), info = h("div.lt-explain");
      var pl = LT.player({ frames: steps.length, render: function (i) {
        var lit = {}, now = null;
        steps.slice(0, i + 1).forEach(function (q, j) {
          var pts = shape === "circle" ? [[q.x, q.y], [q.y, q.x], [-q.x, q.y], [-q.y, q.x], [q.x, -q.y], [q.y, -q.x], [-q.x, -q.y], [-q.y, -q.x]] : [[q.x, q.y], [-q.x, q.y], [q.x, -q.y], [-q.x, -q.y]];
          pts.forEach(function (pp) { lit[(C0 + pp[0]) + "," + (C0 + pp[1])] = 1; });
          if (j === i) now = (C0 + q.x) + "," + (C0 + q.y);
        });
        view.innerHTML = ""; view.appendChild(pixGrid(N, N, lit, now, function (x, y) { return x === C0 || y === C0; }));
        var q = steps[i];
        info.textContent = shape === "circle"
          ? "Step " + i + ": pixel (" + q.x + ", " + q.y + ") with p = " + q.p + ". It is copied into all 8 octants (" + (i + 1) * 8 + " points so far, some may overlap). " + (q.p < 0 ? "p < 0: the midpoint is inside the circle, so the next pixel keeps y." : "p >= 0: the midpoint is on or outside the circle, so the next pixel steps y down.")
          : "Region " + q.reg + ", pixel (" + q.x + ", " + q.y + ") with p" + q.reg + " = " + f2(q.p) + ". It is copied into the 4 quadrants. " + (q.reg === 1 ? "In region 1 x always grows; y drops when p1 is 0 or more." : "In region 2 y always drops; x grows when p2 is 0 or less.");
      } });
      out.append(LT.stats(shape === "circle" ? [["p0 = 1 - r", 1 - a], ["steps in one octant", steps.length]] : [["region 1 steps", steps.filter(function (q) { return q.reg === 1; }).length], ["region 2 steps", steps.filter(function (q) { return q.reg === 2; }).length]]), pl.el, view, info,
        LT.table(shape === "circle" ? ["p", "pixel (x, y)"] : ["region", "p", "pixel (x, y)"], steps.map(function (q) { return shape === "circle" ? [q.p, "(" + q.x + ", " + q.y + ")"] : [q.reg, f2(q.p), "(" + q.x + ", " + q.y + ")"]; }), { caption: shape === "circle" ? "First octant, from the top" : "First quadrant, from the top" }));
    }
    run();
  });

  /* ---------- 2D transformations ---------- */
  function mul(A, B) { var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; }
  var I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function T2(tx, ty) { return [[1, 0, tx], [0, 1, ty], [0, 0, 1]]; }
  function about(M, px, py) { return mul(T2(px, py), mul(M, T2(-px, -py))); }
  function parseOps(text) {
    var ops = [];
    String(text).split("\n").forEach(function (line, ln) {
      var w = line.trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
      if (!w.length) return;
      var n = w.slice(1).map(Number), bad = n.some(isNaN), M, d;
      function need(k) { if (n.length < k || bad) throw new Error("Line " + (ln + 1) + ": " + w[0] + " needs " + k + " numbers."); }
      if (w[0] === "translate") { need(2); M = T2(n[0], n[1]); d = "translate by (" + n[0] + ", " + n[1] + ")"; }
      else if (w[0] === "rotate") { need(1); var a = n[0] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); M = [[c, -s, 0], [s, c, 0], [0, 0, 1]]; d = "rotate " + n[0] + " degrees"; if (n.length >= 3) { M = about(M, n[1], n[2]); d += " about (" + n[1] + ", " + n[2] + ")"; } else d += " about the origin"; }
      else if (w[0] === "scale") { need(2); M = [[n[0], 0, 0], [0, n[1], 0], [0, 0, 1]]; d = "scale by (" + n[0] + ", " + n[1] + ")"; if (n.length >= 4) { M = about(M, n[2], n[3]); d += " about (" + n[2] + ", " + n[3] + ")"; } else d += " about the origin"; }
      else if (w[0] === "reflect") {
        var ax = w[1];
        if (ax === "x") { M = [[1, 0, 0], [0, -1, 0], [0, 0, 1]]; d = "reflect in the x axis"; }
        else if (ax === "y") { M = [[-1, 0, 0], [0, 1, 0], [0, 0, 1]]; d = "reflect in the y axis"; }
        else if (ax === "origin") { M = [[-1, 0, 0], [0, -1, 0], [0, 0, 1]]; d = "reflect through the origin"; }
        else if (ax === "y=x") { M = [[0, 1, 0], [1, 0, 0], [0, 0, 1]]; d = "reflect in the line y = x"; }
        else if (/^x=-?\d/.test(ax || "")) { var c0 = Number(ax.slice(2)); M = about([[-1, 0, 0], [0, 1, 0], [0, 0, 1]], c0, 0); d = "reflect in the line x = " + c0; }
        else if (/^y=-?\d/.test(ax || "")) { var c1 = Number(ax.slice(2)); M = about([[1, 0, 0], [0, -1, 0], [0, 0, 1]], 0, c1); d = "reflect in the line y = " + c1; }
        else throw new Error("Line " + (ln + 1) + ": reflect needs x, y, origin, y=x, x=number or y=number.");
      }
      else if (w[0] === "shear") {
        var k = Number(w[2]), ref = w.length > 3 ? Number(w[3]) : 0;
        if (!(w[1] === "x" || w[1] === "y") || isNaN(k) || isNaN(ref)) throw new Error("Line " + (ln + 1) + ": write shear x 0.5, or shear x 0.5 100 to shear relative to the line y = 100.");
        M = w[1] === "x" ? [[1, k, -k * ref], [0, 1, 0], [0, 0, 1]] : [[1, 0, 0], [k, 1, -k * ref], [0, 0, 1]];
        d = "shear in " + w[1] + " by " + k + (ref ? " relative to the line " + (w[1] === "x" ? "y" : "x") + " = " + ref : "");
      }
      else throw new Error("Line " + (ln + 1) + ": I do not know \"" + w[0] + "\". Use translate, rotate, scale, reflect or shear.");
      ops.push({ M: M, d: d });
    });
    return ops;
  }
  function apply2(M, p) { return [M[0][0] * p[0] + M[0][1] * p[1] + M[0][2], M[1][0] * p[0] + M[1][1] * p[1] + M[1][2]]; }
  function matStr(M) { return M.map(function (r) { return "| " + r.map(function (v) { var s = f3(v); return ("        " + s).slice(-9); }).join(" ") + " |"; }).join("\n"); }
  function parsePts(s) { var n = nums(s), out = []; for (var i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]); return out; }
  LT.register("cg-xform2d", function (el, cfg) {
    var shape = num(cfg.shape || "100 100, 200 100, 150 200", "Shape", 30), ops = ta(cfg.ops || "rotate 90 150 150", 4, "Transformations");
    var modeV = cfg.each ? "each" : "combine", err = LT.err(), out = h("div");
    var mode = pick([["combine", "Apply in order, one after another"], ["each", "Apply each one to the original"]], modeV, function (v) { modeV = v; run(); }, "How");
    el.append(LT.field("Shape: corner points x y, x y, ...", shape), lbl("Transformations, one per line: translate tx ty, rotate angle [px py], scale sx sy [px py], reflect x | y | origin | y=x | x=c | y=c, shear x k [line]"), ops, LT.row(mode, LT.btn("Apply", run, "primary")), err, out);
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var P = parsePts(shape.value), O;
      if (P.length < 2) { err.textContent = "Give at least two points, for example 100 100, 200 100, 150 200."; return; }
      try { O = parseOps(ops.value); } catch (e) { err.textContent = e.message; return; }
      if (!O.length) { err.textContent = "Add at least one transformation."; return; }
      var results = [], M = I3;
      if (modeV === "combine") { O.forEach(function (o) { M = mul(o.M, M); }); results.push({ d: O.map(function (o) { return o.d; }).join(", then "), M: M }); }
      else O.forEach(function (o) { results.push({ d: o.d, M: o.M }); });
      var sets = [P].concat(results.map(function (r) { return P.map(function (p) { return apply2(r.M, p); }); }));
      var bb = bbox(sets.concat([[[0, 0]]])), sv = plane(bb[0], bb[1], bb[2], bb[3]);
      if (bb[0] < 0 && bb[2] > 0) sv.line(0, bb[1], 0, bb[3], st("line", 1));
      if (bb[1] < 0 && bb[3] > 0) sv.line(bb[0], 0, bb[2], 0, st("line", 1));
      var cols = ["teal", "rose", "violet", "accent"];
      sv.poly(P, st("dim", 2, "6 4"));
      sets.slice(1).forEach(function (ps, i) { sv.poly(ps, st(cols[i % 4], 2.5)); sv.dot(ps[0][0], ps[0][1], 4, { fill: STROKE[cols[i % 4]] }); });
      sv.dot(P[0][0], P[0][1], 4, { fill: STROKE.dim });
      out.append(sv, LT.note("Dashed: the original shape. The dot marks the first corner, so you can see where it moved."));
      results.forEach(function (r, i) {
        out.append(lbl((modeV === "combine" ? "Combined matrix for " : (i + 1) + ". ") + r.d), h("div.cg-mat", matStr(r.M)));
      });
      out.append(LT.table(["corner"].concat(["original"], results.map(function (r, i) { return modeV === "combine" ? "after all" : "after " + (i + 1); })),
        P.map(function (p, k) { return [k + 1, "(" + f1(p[0]) + ", " + f1(p[1]) + ")"].concat(sets.slice(1).map(function (ps) { return "(" + f1(ps[k][0]) + ", " + f1(ps[k][1]) + ")"; })); }), { caption: "Corner points" }));
    }
    run();
  });

  /* ---------- Cohen Sutherland ---------- */
  var LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
  function outcode(W, x, y) { var c = 0; if (x < W[0]) c |= LEFT; else if (x > W[2]) c |= RIGHT; if (y < W[1]) c |= BOTTOM; else if (y > W[3]) c |= TOP; return c; }
  function bits(c) { return [8, 4, 2, 1].map(function (b) { return c & b ? "1" : "0"; }).join(""); }
  function cohen(W, x1, y1, x2, y2) {
    var c1 = outcode(W, x1, y1), c2 = outcode(W, x2, y2), steps = [], guard = 0;
    while (guard++ < 10) {
      var s = { a: [x1, y1], b: [x2, y2], c1: c1, c2: c2 };
      if (!(c1 | c2)) { s.act = "both codes are 0000: accept"; s.done = "in"; steps.push(s); break; }
      if (c1 & c2) { s.act = "AND = " + bits(c1 & c2) + ": the line is fully outside one edge, reject"; s.done = "out"; steps.push(s); break; }
      var o = c1 ? c1 : c2, x, y, edge;
      if (o & TOP) { x = x1 + (x2 - x1) * (W[3] - y1) / (y2 - y1); y = W[3]; edge = "top"; }
      else if (o & BOTTOM) { x = x1 + (x2 - x1) * (W[1] - y1) / (y2 - y1); y = W[1]; edge = "bottom"; }
      else if (o & RIGHT) { y = y1 + (y2 - y1) * (W[2] - x1) / (x2 - x1); x = W[2]; edge = "right"; }
      else { y = y1 + (y2 - y1) * (W[0] - x1) / (x2 - x1); x = W[0]; edge = "left"; }
      s.act = "the " + (o === c1 ? "first" : "second") + " end is outside; cut at the " + edge + " edge, new point (" + f1(x) + ", " + f1(y) + ")";
      s.cut = [x, y];
      steps.push(s);
      if (o === c1) { x1 = x; y1 = y; c1 = outcode(W, x1, y1); } else { x2 = x; y2 = y; c2 = outcode(W, x2, y2); }
    }
    return steps;
  }
  LT.register("cg-clip", function (el, cfg) {
    var W0 = cfg.win || [150, 100, 450, 350], L0 = cfg.lines || [[100, 50, 500, 400]];
    var win = num(W0.join(" "), "Window", 18), ln = num(L0[0].join(" "), "Line", 18), err = LT.err(), out = h("div");
    var row = [LT.btn("Clip", run, "primary")];
    if (L0.length > 1) row.unshift(pick(L0.map(function (l, i) { return [String(i), "Line " + (i + 1) + ": (" + l[0] + ", " + l[1] + ") to (" + l[2] + ", " + l[3] + ")"]; }), "0", function (v) { ln.value = L0[+v].join(" "); run(); }, "Example"));
    el.append(LT.row(LT.field("Window: xmin ymin xmax ymax", win), LT.field("Line: x1 y1 x2 y2", ln)), LT.row.apply(null, row),
      LT.note("Region code bits, left to right: top, bottom, right, left."), err, out);
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var W = nums(win.value), Lv = nums(ln.value);
      if (W.length !== 4 || !(W[0] < W[2] && W[1] < W[3])) { err.textContent = "The window needs 4 numbers with xmin < xmax and ymin < ymax."; return; }
      if (Lv.length !== 4) { err.textContent = "The line needs 4 numbers: x1 y1 x2 y2."; return; }
      var steps = cohen(W, Lv[0], Lv[1], Lv[2], Lv[3]);
      var bb = bbox([[[W[0], W[1]], [W[2], W[3]], [Lv[0], Lv[1]], [Lv[2], Lv[3]]]]);
      var view = h("div"), info = h("div.lt-explain");
      var pl = LT.player({ frames: steps.length, render: function (i) {
        var s = steps[i], sv = plane(bb[0], bb[1], bb[2], bb[3]);
        sv.line(W[0], bb[1], W[0], bb[3], st("line", 1, "3 4")); sv.line(W[2], bb[1], W[2], bb[3], st("line", 1, "3 4"));
        sv.line(bb[0], W[1], bb[2], W[1], st("line", 1, "3 4")); sv.line(bb[0], W[3], bb[2], W[3], st("line", 1, "3 4"));
        sv.rect(W[0], W[1], W[2], W[3], st("ink", 2));
        sv.line(Lv[0], Lv[1], Lv[2], Lv[3], st("dim", 1.5, "6 4"));
        if (s.done !== "out") sv.line(s.a[0], s.a[1], s.b[0], s.b[1], st(s.done === "in" ? "teal" : "accent", 3));
        sv.dot(s.a[0], s.a[1], 4, { fill: STROKE.rose }); sv.dot(s.b[0], s.b[1], 4, { fill: STROKE.rose });
        if (s.cut) sv.dot(s.cut[0], s.cut[1], 5, { fill: STROKE.violet });
        view.innerHTML = ""; view.appendChild(sv);
        info.textContent = "(" + f1(s.a[0]) + ", " + f1(s.a[1]) + ") code " + bits(s.c1) + ", (" + f1(s.b[0]) + ", " + f1(s.b[1]) + ") code " + bits(s.c2) + ": " + s.act + ".";
      } });
      var last = steps[steps.length - 1];
      out.append(pl.el, view, info, LT.note(last.done === "in" ? "Visible part: (" + f1(last.a[0]) + ", " + f1(last.a[1]) + ") to (" + f1(last.b[0]) + ", " + f1(last.b[1]) + "), found in " + steps.length + " step(s)." : "Nothing of this line is visible."));
    }
    run();
  });

  /* ---------- Sutherland Hodgman ---------- */
  function shClip(W, P) {
    var names = ["left", "right", "bottom", "top"], stages = [{ name: "original", pts: P }];
    function inside(p, e) { return e === 0 ? p[0] >= W[0] : e === 1 ? p[0] <= W[2] : e === 2 ? p[1] >= W[1] : p[1] <= W[3]; }
    function cross(s, p, e) {
      if (e < 2) { var x = e === 0 ? W[0] : W[2]; return [x, s[1] + (p[1] - s[1]) * (x - s[0]) / (p[0] - s[0])]; }
      var y = e === 2 ? W[1] : W[3]; return [s[0] + (p[0] - s[0]) * (y - s[1]) / (p[1] - s[1]), y];
    }
    var cur = P;
    for (var e = 0; e < 4; e++) {
      var res = [], notes = [];
      for (var i = 0; i < cur.length; i++) {
        var s = cur[(i + cur.length - 1) % cur.length], p = cur[i], si = inside(s, e), pi = inside(p, e);
        if (si && pi) { res.push(p); notes.push("in to in: keep P"); }
        else if (si && !pi) { res.push(cross(s, p, e)); notes.push("in to out: keep the crossing"); }
        else if (!si && pi) { res.push(cross(s, p, e)); res.push(p); notes.push("out to in: keep the crossing and P"); }
        else notes.push("out to out: keep nothing");
      }
      cur = res;
      stages.push({ name: "after the " + names[e] + " edge", pts: res, notes: notes, edge: e });
    }
    return stages;
  }
  LT.register("cg-poly", function (el, cfg) {
    var win = num((cfg.win || [150, 100, 450, 350]).join(" "), "Window", 18), poly = num(cfg.poly || "100 220, 300 420, 540 260, 380 40, 200 60", "Polygon", 36), err = LT.err(), out = h("div");
    el.append(LT.field("Window: xmin ymin xmax ymax", win), LT.field("Polygon corners in order: x y, x y, ...", poly), LT.row(LT.btn("Clip", run, "primary")), err, out);
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var W = nums(win.value), P = parsePts(poly.value);
      if (W.length !== 4 || !(W[0] < W[2] && W[1] < W[3])) { err.textContent = "The window needs 4 numbers with xmin < xmax and ymin < ymax."; return; }
      if (P.length < 3) { err.textContent = "A polygon needs at least 3 corners."; return; }
      var stages = shClip(W, P), bb = bbox([P, [[W[0], W[1]], [W[2], W[3]]]]);
      var view = h("div"), info = h("div.lt-explain"), tbl = h("div");
      var pl = LT.player({ frames: 5, render: function (i) {
        var g = stages[i], sv = plane(bb[0], bb[1], bb[2], bb[3]);
        sv.rect(W[0], W[1], W[2], W[3], st("ink", 2));
        if (i > 0) { var e = g.edge; if (e === 0) sv.line(W[0], bb[1], W[0], bb[3], st("rose", 2, "6 4")); if (e === 1) sv.line(W[2], bb[1], W[2], bb[3], st("rose", 2, "6 4")); if (e === 2) sv.line(bb[0], W[1], bb[2], W[1], st("rose", 2, "6 4")); if (e === 3) sv.line(bb[0], W[3], bb[2], W[3], st("rose", 2, "6 4")); }
        sv.poly(P, st("dim", 1.5, "5 4"));
        if (g.pts.length) { sv.poly(g.pts, st("teal", 2.5, null, "var(--teal)")); sv.lastChild.setAttribute("fill-opacity", "0.18"); g.pts.forEach(function (p) { sv.dot(p[0], p[1], 3.5, { fill: STROKE.teal }); }); }
        view.innerHTML = ""; view.appendChild(sv);
        info.textContent = i === 0 ? "The original polygon has " + P.length + " corners. It is clipped against one window edge at a time: left, right, bottom, top." : "Clipped " + g.name + ": " + g.pts.length + " corners. For each edge S to P of the previous polygon: " + g.notes.join("; ") + ".";
        tbl.innerHTML = ""; tbl.appendChild(LT.table(["#", "x", "y"], g.pts.map(function (p, k) { return [k + 1, f1(p[0]), f1(p[1])]; }), { caption: "Corners " + g.name }));
      } });
      out.append(pl.el, view, info, tbl);
      if (!stages[4].pts.length) out.append(LT.note("The polygon is completely outside the window."));
    }
    run();
  });

  /* ---------- window to viewport ---------- */
  function wv(W, V, p) { var sx = (V[2] - V[0]) / (W[2] - W[0]), sy = (V[3] - V[1]) / (W[3] - W[1]); return [V[0] + (p[0] - W[0]) * sx, V[1] + (p[1] - W[1]) * sy]; }
  LT.register("cg-viewport", function (el, cfg) {
    var win = num((cfg.win || [40, 40, 240, 200]).join(" "), "Window", 18), vp = num((cfg.vp || [320, 60, 470, 140]).join(" "), "Viewport", 18), pts = num(cfg.pts || "80 70, 200 90, 140 180", "Points", 30), err = LT.err(), out = h("div");
    el.append(LT.row(LT.field("Window: xmin ymin xmax ymax", win), LT.field("Viewport: xmin ymin xmax ymax", vp)), LT.field("Shape in the window: x y, x y, ...", pts), LT.row(LT.btn("Map", run, "primary")), err, out);
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var W = nums(win.value), V = nums(vp.value), P = parsePts(pts.value);
      if (W.length !== 4 || V.length !== 4 || !(W[0] < W[2] && W[1] < W[3] && V[0] < V[2] && V[1] < V[3])) { err.textContent = "Window and viewport each need 4 numbers with xmin < xmax and ymin < ymax."; return; }
      if (!P.length) { err.textContent = "Give at least one point."; return; }
      var sx = (V[2] - V[0]) / (W[2] - W[0]), sy = (V[3] - V[1]) / (W[3] - W[1]), Q = P.map(function (p) { return wv(W, V, p); });
      var bb = bbox([[[W[0], W[1]], [W[2], W[3]], [V[0], V[1]], [V[2], V[3]]], P]), sv = plane(bb[0], bb[1], bb[2], bb[3]);
      sv.rect(W[0], W[1], W[2], W[3], st("violet", 2)); sv.rect(V[0], V[1], V[2], V[3], st("accent", 2));
      sv.text(W[0], W[3] + 6, "window"); sv.text(V[0], V[3] + 6, "viewport");
      if (P.length > 2) { sv.poly(P, st("violet", 2, null, "var(--violet)")); sv.lastChild.setAttribute("fill-opacity", ".15"); sv.poly(Q, st("accent", 2, null, "var(--accent)")); sv.lastChild.setAttribute("fill-opacity", ".15"); }
      P.forEach(function (p, i) { sv.dot(p[0], p[1], 3.5, { fill: STROKE.violet }); sv.dot(Q[i][0], Q[i][1], 3.5, { fill: STROKE.accent }); });
      out.append(LT.stats([["sx", f3(sx)], ["sy", f3(sy)]]), sv,
        LT.table(["window point", "viewport point"], P.map(function (p, i) { return ["(" + f1(p[0]) + ", " + f1(p[1]) + ")", "(" + f1(Q[i][0]) + ", " + f1(Q[i][1]) + ")"]; }), { caption: "x' = vxmin + (x - wxmin) * sx, y' = vymin + (y - wymin) * sy" }),
        LT.note(Math.abs(sx - sy) < 1e-9 ? "sx and sy are equal, so the shape keeps its proportions." : "sx and sy differ, so the shape is stretched. Make the window and the viewport the same shape (same width to height ratio) to avoid this."));
    }
    run();
  });

  /* ---------- 3D views ---------- */
  var OBJ = {
    cube: { v: [[0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0], [0, 0, 100], [100, 0, 100], [100, 100, 100], [0, 100, 100]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]], c: [50, 50, 50], pc: [50, 50] },
    house: { v: [[0, 0, 0], [120, 0, 0], [120, 80, 0], [0, 80, 0], [0, 0, 80], [120, 0, 80], [120, 80, 80], [0, 80, 80], [60, 120, 0], [60, 120, 80]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7], [3, 8], [2, 8], [7, 9], [6, 9], [8, 9]], c: [60, 40, 40], pc: [60, 60] }
  };
  function rot3(p, c, ax, ay, az) {
    var x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], t, cs, sn;
    if (ax) { cs = Math.cos(ax); sn = Math.sin(ax); t = y * cs - z * sn; z = y * sn + z * cs; y = t; }
    if (ay) { cs = Math.cos(ay); sn = Math.sin(ay); t = z * sn + x * cs; z = z * cs - x * sn; x = t; }
    if (az) { cs = Math.cos(az); sn = Math.sin(az); t = x * cs - y * sn; y = x * sn + y * cs; x = t; }
    return [x + c[0], y + c[1], z + c[2]];
  }
  function project(p, view, d, c) {
    if (view === "front") return [p[0], p[1]];
    if (view === "top") return [p[0], p[2]];
    if (view === "side") return [p[2], p[1]];
    if (view === "iso") { var a = Math.PI / 6; return [(p[0] - p[2]) * Math.cos(a), p[1] + (p[0] + p[2]) * Math.sin(a) * 0.5]; }
    var k = d / (d + p[2]); return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k];
  }
  LT.register("cg-cube", function (el, cfg) {
    var objN = cfg.obj || "cube", view = cfg.view || "iso", ang = { x: cfg.rx || 0, y: cfg.ry || 0, z: cfg.rz || 0 }, d = cfg.d || 200, out = h("div");
    var views = cfg.views || [["iso", "Slanted view (to see depth)"], ["front", "Front (drop z)"], ["top", "Top (drop y)"], ["side", "Side (drop x)"], ["persp", "Perspective"]];
    var sObj = pick([["cube", "Cube"], ["house", "House"]], objN, function (v) { objN = v; run(); }, "Object");
    var sView = pick(views, view, function (v) { view = v; run(); }, "View");
    var sl = ["x", "y", "z"].map(function (a) { return LT.slider("Rotate about " + a, -180, 180, 15, ang[a], function (v) { ang[a] = v; run(); }, function (v) { return v + "\u00b0"; }); });
    var sd = LT.slider("Distance d", 60, 600, 20, d, function (v) { d = v; run(); });
    el.append(LT.row(sObj, sView), cfg.noRotate ? h("span") : h("div", sl), sd, out);
    function run() {
      out.innerHTML = "";
      var O = OBJ[objN], R = O.v.map(function (p) { return rot3(p, O.c, ang.x * Math.PI / 180, ang.y * Math.PI / 180, ang.z * Math.PI / 180); });
      var P = R.map(function (p) { return project(p, view, d, O.pc); });
      var bb = bbox([P], 30), sv = plane(bb[0], bb[1], bb[2], bb[3]);
      O.e.forEach(function (e) { var back = view === "persp" && (O.v[e[0]][2] > 0 && O.v[e[1]][2] > 0) && !ang.x && !ang.y && !ang.z; sv.line(P[e[0]][0], P[e[0]][1], P[e[1]][0], P[e[1]][1], st(back ? "violet" : "teal", 2.2, back ? "5 4" : null)); });
      P.forEach(function (p, i) { sv.dot(p[0], p[1], 3, { fill: STROKE.rose }); sv.text(p[0] + 4, p[1] + 4, String(i + 1)); });
      sd.style.display = view === "persp" ? "" : "none";
      var notes = [];
      if (ang.x || ang.y || ang.z) notes.push("Rotations turn the object about its own centre (" + O.c.join(", ") + "), first about x, then y, then z.");
      if (view === "persp") notes.push("Perspective: x' = xc + (x - xc) d / (d + z), same for y. A face at depth z = " + (objN === "cube" ? 100 : 80) + " is drawn at " + Math.round(100 * d / (d + (objN === "cube" ? 100 : 80))) + "% of its size. A bigger d means less shrinking.");
      else if (view !== "iso") notes.push("A parallel view simply drops one coordinate, so edges that point straight at you shrink to a dot.");
      out.append(sv, LT.note(notes.join(" ") || "Drag the sliders to turn the object."),
        LT.table(["#", "(x, y, z)", "after rotating", "on screen"], O.v.map(function (p, i) { return [i + 1, "(" + p.join(", ") + ")", "(" + R[i].map(f1).join(", ") + ")", "(" + f1(P[i][0]) + ", " + f1(P[i][1]) + ")"]; }), { caption: "Vertices" }));
    }
    run();
  });

  /* ---------- colour models ---------- */
  function rgb2hsv(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, hh = 0;
    if (d > 0) { if (mx === r) hh = ((g - b) / d) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360; }
    return [hh, mx === 0 ? 0 : d / mx, mx];
  }
  function hsv2rgb(hh, s, v) {
    var c = v * s, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0, k = Math.floor(hh / 60) % 6;
    if (k === 0) { r = c; g = x; } else if (k === 1) { r = x; g = c; } else if (k === 2) { g = c; b = x; } else if (k === 3) { g = x; b = c; } else if (k === 4) { r = x; b = c; } else { r = c; b = x; }
    return [r + m, g + m, b + m];
  }
  function hex(r, g, b) { return "#" + [r, g, b].map(function (v) { return ("0" + Math.round(LT.clamp(v, 0, 1) * 255).toString(16).toUpperCase()).slice(-2); }).join(""); }
  LT.register("cg-colour", function (el, cfg) {
    var mode = cfg.mode || "rgb", c = cfg.rgb || [0.2, 0.4, 0.6], hsv = rgb2hsv(c[0], c[1], c[2]), out = h("div"), box = h("div");
    var sMode = pick([["rgb", "Set RGB"], ["hsv", "Set HSV"], ["cmy", "Set CMY"]], mode, function (v) { mode = v; build(); }, "Sliders");
    el.append(LT.row(sMode), box, out);
    function build() {
      box.innerHTML = "";
      var lab = mode === "rgb" ? ["R", "G", "B"] : mode === "cmy" ? ["C", "M", "Y"] : ["H (degrees)", "S", "V"];
      var vals = mode === "rgb" ? c.slice() : mode === "cmy" ? c.map(function (v) { return 1 - v; }) : hsv.slice();
      lab.forEach(function (l, i) {
        var isH = mode === "hsv" && i === 0;
        box.appendChild(LT.slider(l, 0, isH ? 359 : 1, isH ? 1 : 0.01, isH ? Math.round(vals[i]) : Math.round(vals[i] * 100) / 100, function (v) {
          vals[i] = v;
          if (mode === "rgb") c = vals.slice(); else if (mode === "cmy") c = vals.map(function (x) { return 1 - x; }); else c = hsv2rgb(vals[0], vals[1], vals[2]);
          if (mode !== "hsv") hsv = rgb2hsv(c[0], c[1], c[2]); else hsv = vals.slice();
          show();
        }, function (v) { return isH ? v + "\u00b0" : v.toFixed(2); }));
      });
      show();
    }
    function show() {
      out.innerHTML = "";
      var hx = hex(c[0], c[1], c[2]), sw = h("div.cg-swatch", { style: "background:" + hx });
      var wheel = S("svg", { viewBox: "-60 -60 120 120", class: "cg-svg", style: "max-width:180px" });
      for (var a = 0; a < 360; a += 30) { var p = hsv2rgb(a, 1, 1), r1 = a * Math.PI / 180, r2 = (a + 30) * Math.PI / 180; wheel.appendChild(S("path", { d: "M0 0L" + 50 * Math.cos(r1) + " " + -50 * Math.sin(r1) + "A50 50 0 0 0 " + 50 * Math.cos(r2) + " " + -50 * Math.sin(r2) + "Z", fill: hex(p[0], p[1], p[2]) })); }
      var hr = hsv[0] * Math.PI / 180;
      wheel.appendChild(S("circle", { cx: 50 * hsv[1] * Math.cos(hr), cy: -50 * hsv[1] * Math.sin(hr), r: 5, fill: hx, stroke: "var(--ink)", "stroke-width": 2 }));
      out.append(sw, LT.stats([["hex", hx], ["RGB 0 to 255", c.map(function (v) { return Math.round(v * 255); }).join(", ")]]),
        LT.table(["model", "values"], [
          ["RGB (0 to 1)", c.map(f3).join(", ")],
          ["CMY = 1 - RGB", c.map(function (v) { return f3(1 - v); }).join(", ")],
          ["HSV", Math.round(hsv[0]) + "\u00b0 (" + f3(hsv[0] / 360) + " of a turn), " + f3(hsv[1]) + ", " + f3(hsv[2])]
        ], { caption: "The same colour in three models" }), h("div.lt-split", wheel, LT.note("The dot shows the hue as an angle on the wheel and the saturation as the distance from the centre. V is how bright the colour is: at V = 0 every hue is black.")));
    }
    build();
  });

  /* ---------- tweening and curves ---------- */
  var EASE = { linear: function (t) { return t; }, "in": function (t) { return t * t; }, out: function (t) { return 1 - (1 - t) * (1 - t); }, inout: function (t) { return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); } };
  var EN = { linear: "linear", "in": "ease in", out: "ease out", inout: "ease in and out" };
  function bez(P, t) { var u = 1 - t; return [0, 1].map(function (k) { return u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]; }); }
  LT.register("cg-tween", function (el, cfg) {
    var mode = cfg.mode || "ease", out = h("div");
    if (mode === "ease") {
      var ease = cfg.ease || "linear", from = num(cfg.from != null ? cfg.from : 50, "Start x", 5), to = num(cfg.to != null ? cfg.to : 420, "End x", 5), fr = num(cfg.frames || 12, "Frames", 4), err = LT.err();
      var sE = pick(Object.keys(EN).map(function (k) { return [k, EN[k]]; }), ease, function (v) { ease = v; run(); }, "Easing");
      el.append(LT.row(LT.field("Start x (first keyframe)", from), LT.field("End x (last keyframe)", to), LT.field("Frames between them", fr)), LT.row(sE, LT.btn("Make frames", run, "primary")), err, out);
      function run() {
        err.textContent = ""; out.innerHTML = "";
        var a = Number(from.value), b = Number(to.value), n = Number(fr.value);
        if (isNaN(a) || isNaN(b) || !Number.isInteger(n) || n < 2 || n > 48) { err.textContent = "Type two numbers and a whole number of frames from 2 to 48."; return; }
        var sv = plane(-0.08, -0.12, 1.08, 1.12);
        sv.rect(0, 0, 1, 1, st("line", 1));
        Object.keys(EASE).forEach(function (k) { var pts = []; for (var i = 0; i <= 40; i++) pts.push([i / 40, EASE[k](i / 40)]); sv.appendChild(S("polyline", Object.assign({ points: pts.map(function (p) { return sv.X(p[0]) + "," + sv.Y(p[1]); }).join(" ") }, st(k === ease ? "accent" : "line", k === ease ? 0.02 : 0.008)))); });
        for (var f = 0; f <= n; f++) sv.dot(f / n, EASE[ease](f / n), 0.018, { fill: STROKE.rose });
        sv.text(0, -0.08, "time"); sv.text(-0.06, 1.05, "progress");
        sv.querySelectorAll("text").forEach(function (t) { t.setAttribute("style", "font-size:.05px"); });
        var rows = [];
        for (var k = 0; k <= n; k++) { var t = k / n, e = EASE[ease](t); rows.push([k, f3(t), f3(e), f1(a + (b - a) * e), k ? f1((b - a) * (e - EASE[ease]((k - 1) / n))) : ""]); }
        out.append(sv, LT.note("Each dot is a frame. Where the curve is steep the object moves a lot between frames, so it looks fast."),
          LT.table(["frame", "t", "eased t", "x", "moved since last"], rows, { caption: "x = start + (end - start) * eased t" }));
      }
      run();
      return;
    }
    // bezier mode: a motion guide path
    var P = cfg.points || [[40, 40], [120, 260], [360, 260], [440, 60]], tv = cfg.t != null ? cfg.t : 0.5;
    var pin = num(P.map(function (p) { return p.join(" "); }).join(", "), "Control points", 34), err2 = LT.err();
    var tsl = LT.slider("t", 0, 1, 0.05, tv, function (v) { tv = v; draw(); }, function (v) { return v.toFixed(2); });
    el.append(LT.field("Four control points P0, P1, P2, P3: x y, x y, x y, x y", pin), tsl, LT.row(LT.btn("Draw", draw, "primary")), err2, out);
    function draw() {
      err2.textContent = ""; out.innerHTML = "";
      var Q = parsePts(pin.value);
      if (Q.length !== 4) { err2.textContent = "Give exactly four points."; return; }
      var curve = []; for (var i = 0; i <= 60; i++) curve.push(bez(Q, i / 60));
      var bb = bbox([Q, curve], 20), sv = plane(bb[0], bb[1], bb[2], bb[3]);
      sv.appendChild(S("polyline", Object.assign({ points: Q.map(function (p) { return sv.X(p[0]) + "," + sv.Y(p[1]); }).join(" ") }, st("line", 1.5, "5 4"))));
      sv.appendChild(S("polyline", Object.assign({ points: curve.map(function (p) { return sv.X(p[0]) + "," + sv.Y(p[1]); }).join(" ") }, st("teal", 2.5))));
      function lerp(a, b) { return [a[0] + (b[0] - a[0]) * tv, a[1] + (b[1] - a[1]) * tv]; }
      var A = [lerp(Q[0], Q[1]), lerp(Q[1], Q[2]), lerp(Q[2], Q[3])], B = [lerp(A[0], A[1]), lerp(A[1], A[2])], C = lerp(B[0], B[1]);
      sv.line(A[0][0], A[0][1], A[1][0], A[1][1], st("violet", 1.5)); sv.line(A[1][0], A[1][1], A[2][0], A[2][1], st("violet", 1.5)); sv.line(B[0][0], B[0][1], B[1][0], B[1][1], st("accent", 1.5));
      Q.forEach(function (p, i) { sv.dot(p[0], p[1], 4, { fill: STROKE.dim }); sv.text(p[0] + 6, p[1] + 6, "P" + i); });
      sv.dot(C[0], C[1], 6, { fill: STROKE.rose });
      var sp = 0; for (var k = 1; k < curve.length; k++) sp += Math.hypot(curve[k][0] - curve[k - 1][0], curve[k][1] - curve[k - 1][1]);
      out.append(sv, LT.stats([["point at t", "(" + f1(C[0]) + ", " + f1(C[1]) + ")"], ["path length", f1(sp)]]),
        LT.note("The point is found by mixing in steps: the violet lines mix P0 to P3 at t, the orange line mixes those, and the red dot mixes once more. A guide layer moves the object along this curve as t goes from 0 to 1."));
    }
    draw();
  });

  /* ---------- flood fill ---------- */
  function floodFill(G, r0, c0, tol, eight) {
    var R = G.length, C = G[0].length, start = G[r0][c0], seen = {}, order = [], queue = [[r0, c0]];
    seen[r0 + "," + c0] = 1;
    var nb = eight ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (queue.length) {
      var q = queue.shift();
      order.push(q);
      nb.forEach(function (d) {
        var r = q[0] + d[0], c = q[1] + d[1], k = r + "," + c;
        if (r < 0 || c < 0 || r >= R || c >= C || seen[k]) return;
        if (Math.abs(G[r][c] - start) > tol) return;
        seen[k] = 1; queue.push([r, c]);
      });
    }
    return order;
  }
  LT.register("cg-fill", function (el, cfg) {
    var rows = (cfg.grid || ["1111199999", "1111190000", "1122190000", "1122219000", "9999991000", "0000009111", "0000000911", "0000000091"]).map(function (s) { return s.split("").map(Number); });
    var start = cfg.start || [1, 1], tol = cfg.tol || 0, eight = !!cfg.eight, out = h("div");
    var sConn = pick([["4", "4 neighbours (up, down, left, right)"], ["8", "8 neighbours (diagonals too)"]], eight ? "8" : "4", function (v) { eight = v === "8"; run(); }, "Neighbours");
    var sTol = LT.slider("Tolerance", 0, 9, 1, tol, function (v) { tol = v; run(); });
    el.append(LT.row(sConn), sTol, LT.note("Each number is a shade from 0 (dark) to 9 (light). Tap a cell to start the fill there. A cell is filled when its shade is within the tolerance of the start cell's shade."), out);
    function run() {
      out.innerHTML = "";
      var order = floodFill(rows, start[0], start[1], tol, eight), view = h("div"), info = h("div.lt-explain");
      var pl = LT.player({ frames: order.length, ms: 250, render: function (i) {
        var filled = {}; order.slice(0, i + 1).forEach(function (q) { filled[q[0] + "," + q[1]] = 1; });
        var g = h("div.cg-fill", { style: "grid-template-columns:repeat(" + rows[0].length + ",28px)" });
        rows.forEach(function (row, r) { row.forEach(function (v, c) {
          var k = r + "," + c, cls = (filled[k] ? (order[i][0] === r && order[i][1] === c ? ".now" : ".f") : "") + (r === start[0] && c === start[1] ? ".s" : "");
          var shade = Math.round(25 + v * 7.5);
          var b = h("button" + cls, { type: "button", title: "row " + (r + 1) + ", column " + (c + 1), style: "background:color-mix(in srgb, var(--paper) " + shade + "%, var(--ink))" + (v < 5 ? ";color:var(--paper)" : "") }, String(v));
          b.onclick = function () { start = [r, c]; run(); };
          g.appendChild(b);
        }); });
        view.innerHTML = ""; view.appendChild(g);
        info.textContent = "Step " + (i + 1) + ": filled row " + (order[i][0] + 1) + ", column " + (order[i][1] + 1) + ". " + (i + 1) + " of " + order.length + " cells done.";
      } });
      pl.set(order.length - 1);
      out.append(pl.el, view, info, LT.stats([["start shade", rows[start[0]][start[1]]], ["cells filled", order.length], ["of", rows.length * rows[0].length]]));
    }
    run();
  });

  LT.cg = { fx: fx, dda: dda, bres: bres, midCircle: midCircle, midEllipse: midEllipse, parseOps: parseOps, apply2: apply2, mul: mul, cohen: cohen, bits: bits, shClip: shClip, wv: wv, rot3: rot3, project: project, OBJ: OBJ, rgb2hsv: rgb2hsv, hsv2rgb: hsv2rgb, hex: hex, EASE: EASE, bez: bez, floodFill: floodFill, lround: lround };
})();
