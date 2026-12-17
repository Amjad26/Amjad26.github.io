/* ml.js: interactive tools for the Machine Learning labs (statistics and scaling, PCA, random forest voting, confusion matrix, SVM kernels). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt;
  LT.css("ml", [
    ".ml-plane{touch-action:manipulation;cursor:crosshair;user-select:none;max-width:460px}",
    ".ml-plane .gl{stroke:var(--line);stroke-width:1}.ml-plane .tk{font-size:10px;fill:var(--paper-dim)}",
    ".ml-pt{fill:var(--accent)}.ml-ax1{stroke:var(--rose);stroke-width:3}.ml-ax2{stroke:var(--teal);stroke-width:2.5;stroke-dasharray:5 4}",
    ".ml-cm{display:grid;grid-template-columns:auto 1fr 1fr;gap:4px;max-width:340px;font-size:.85rem}",
    ".ml-cm div{border:1px solid var(--line);border-radius:6px;padding:.35rem .4rem;text-align:center}",
    ".ml-cm .ok{background:color-mix(in srgb,var(--teal) 18%,transparent)}.ml-cm .bad{background:color-mix(in srgb,var(--rose) 18%,transparent)}",
    ".ml-cm .hd{border:none;color:var(--paper-dim);font-size:.78rem}",
    ".ml-boot{display:flex;flex-wrap:wrap;gap:4px;margin:.3rem 0}.ml-boot span{font:.8rem var(--mono);border:1px solid var(--line);border-radius:5px;padding:.1rem .35rem}",
    ".ml-boot span.in{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}.ml-boot span.oob{opacity:.55;text-decoration:line-through}"
  ].join(""));

  function nums(s) { return String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number); }
  var core = LT.mlCore = {};

  /* ===== statistics and scaling ===== */
  core.stats = function (a) {
    var n = a.length, s = a.slice().sort(function (x, y) { return x - y; });
    var mean = a.reduce(function (p, v) { return p + v; }, 0) / n;
    var med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    var c = {}, best = 0; a.forEach(function (v) { c[v] = (c[v] || 0) + 1; if (c[v] > best) best = c[v]; });
    var modes = Object.keys(c).filter(function (k) { return c[k] === best; }).map(Number).sort(function (x, y) { return x - y; });
    var ss = a.reduce(function (p, v) { return p + (v - mean) * (v - mean); }, 0);
    function q(p) { var pos = (n - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos); return s[lo] + (s[hi] - s[lo]) * (pos - lo); }
    return { n: n, mean: mean, median: med, modes: best > 1 ? modes : [], min: s[0], max: s[n - 1], pvar: ss / n, svar: n > 1 ? ss / (n - 1) : NaN, q1: q(0.25), q3: q(0.75) };
  };
  LT.register("ml-stats", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 3, "aria-label": "Numbers" }); ta.value = cfg.data || "";
    var err = LT.err(), st = h("div"), tb = h("div");
    function run() {
      err.textContent = ""; st.innerHTML = ""; tb.innerHTML = "";
      var a = nums(ta.value);
      if (a.length < 2 || a.some(function (v) { return !isFinite(v); })) { err.textContent = "Type at least two numbers, separated by spaces or commas."; return; }
      var r = core.stats(a), sd = Math.sqrt(r.pvar);
      st.append(LT.stats([["n", r.n], ["mean", F(r.mean, 4)], ["median", F(r.median, 4)], ["mode", r.modes.length ? r.modes.join(", ") : "none (all values once)"], ["range", F(r.max - r.min, 4)], ["Q1", F(r.q1, 4)], ["Q3", F(r.q3, 4)], ["IQR", F(r.q3 - r.q1, 4)]]),
        LT.stats([["variance (divide by n)", F(r.pvar, 4)], ["variance (divide by n - 1)", F(r.svar, 4)], ["std (n)", F(sd, 4)], ["std (n - 1)", F(Math.sqrt(r.svar), 4)]]));
      var lo = r.q1 - 1.5 * (r.q3 - r.q1), hi = r.q3 + 1.5 * (r.q3 - r.q1);
      tb.append(LT.table(["value", "min-max scaled", "z-score", "outlier by 1.5 IQR?"], a.map(function (v) {
        return [F(v, 4), r.max === r.min ? "0" : F((v - r.min) / (r.max - r.min), 3), sd ? F((v - r.mean) / sd, 3) : "0", v < lo || v > hi ? "<b class='lt-badc'>yes</b>" : "no"];
      }), { caption: "Each value scaled two ways. z-scores use the standard deviation that divides by n, like StandardScaler." }));
    }
    ta.addEventListener("input", run);
    el.append(LT.field("Numbers", ta), err, st, tb, LT.note("NumPy's <code>np.var</code> and <code>np.std</code> divide by n; pandas' <code>.var()</code> and <code>.std()</code> and the <code>statistics</code> module's <code>stdev</code> divide by n &minus; 1."));
    run();
  });

  /* ===== small plane ===== */
  function plane(o) {
    var W = 440, H = 300, L = 40, R = 10, T = 10, B = 30;
    function X(x) { return L + (x - o.x0) / (o.x1 - o.x0) * (W - L - R); }
    function Y(y) { return H - B - (y - o.y0) / (o.y1 - o.y0) * (H - T - B); }
    var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox ml-plane", role: "img", "aria-label": o.label || "plot" });
    for (var i = 0; i <= 5; i++) {
      var xv = o.x0 + (o.x1 - o.x0) * i / 5, yv = o.y0 + (o.y1 - o.y0) * i / 5;
      svg.appendChild(LT.svg("line", { x1: X(xv), x2: X(xv), y1: T, y2: H - B, class: "gl" }));
      svg.appendChild(LT.svg("line", { x1: L, x2: W - R, y1: Y(yv), y2: Y(yv), class: "gl" }));
      svg.appendChild(LT.svg("text", { x: X(xv), y: H - B + 13, "text-anchor": "middle", class: "tk" }, F(xv, 3)));
      svg.appendChild(LT.svg("text", { x: L - 4, y: Y(yv) + 3, "text-anchor": "end", class: "tk" }, F(yv, 3)));
    }
    var g = LT.svg("g"); svg.appendChild(g);
    if (o.click) svg.addEventListener("click", function (e) {
      var r = svg.getBoundingClientRect(); if (!r.width) return;
      var px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
      if (px < L || px > W - R || py < T || py > H - B) return;
      o.click(o.x0 + (px - L) / (W - L - R) * (o.x1 - o.x0), o.y0 + (H - B - py) / (H - T - B) * (o.y1 - o.y0));
    });
    return { svg: svg, X: X, Y: Y, clear: function () { while (g.firstChild) g.removeChild(g.firstChild); }, add: function (t, a, k) { var e = LT.svg(t, a, k); g.appendChild(e); return e; } };
  }

  /* ===== PCA in two dimensions ===== */
  core.pca2 = function (pts) {
    var n = pts.length, mx = 0, my = 0;
    pts.forEach(function (p) { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
    var sxx = 0, syy = 0, sxy = 0;
    pts.forEach(function (p) { var dx = p[0] - mx, dy = p[1] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
    sxx /= n - 1; syy /= n - 1; sxy /= n - 1;
    var tr = sxx + syy, det = sxx * syy - sxy * sxy, d = Math.sqrt(Math.max(0, tr * tr / 4 - det));
    var l1 = tr / 2 + d, l2 = tr / 2 - d, v1;
    if (Math.abs(sxy) > 1e-12) v1 = [l1 - syy, sxy]; else v1 = sxx >= syy ? [1, 0] : [0, 1];
    var len = Math.hypot(v1[0], v1[1]); v1 = [v1[0] / len, v1[1] / len];
    if (v1[0] < 0) v1 = [-v1[0], -v1[1]];
    return { mean: [mx, my], cov: [[sxx, sxy], [sxy, syy]], l: [l1, l2], v1: v1, v2: [-v1[1], v1[0]] };
  };
  LT.register("ml-pca", function (el, cfg) {
    var pts = (cfg.pts || []).map(function (p) { return p.slice(); }), d = cfg.dom || [0, 10, 0, 10];
    var P = plane({ x0: d[0], x1: d[1], y0: d[2], y1: d[3], label: "Points and their principal components", click: function (x, y) { pts.push([+x.toFixed(2), +y.toFixed(2)]); draw(); } });
    var info = h("div"), err = LT.err();
    function draw() {
      P.clear(); info.innerHTML = ""; err.textContent = "";
      pts.forEach(function (p) { P.add("circle", { cx: P.X(p[0]), cy: P.Y(p[1]), r: 4.5, class: "ml-pt" }); });
      if (pts.length < 3) { err.textContent = "Click to add at least three points."; return; }
      var r = core.pca2(pts), m = r.mean, s = Math.sqrt(Math.max(r.l[0], 0)) * 2, s2 = Math.sqrt(Math.max(r.l[1], 0)) * 2;
      P.add("line", { x1: P.X(m[0] - r.v1[0] * s), y1: P.Y(m[1] - r.v1[1] * s), x2: P.X(m[0] + r.v1[0] * s), y2: P.Y(m[1] + r.v1[1] * s), class: "ml-ax1" });
      P.add("line", { x1: P.X(m[0] - r.v2[0] * s2), y1: P.Y(m[1] - r.v2[1] * s2), x2: P.X(m[0] + r.v2[0] * s2), y2: P.Y(m[1] + r.v2[1] * s2), class: "ml-ax2" });
      var tot = r.l[0] + r.l[1];
      info.append(LT.stats([["mean", "(" + F(m[0], 3) + ", " + F(m[1], 3) + ")"], ["PC1 direction", "(" + F(r.v1[0], 3) + ", " + F(r.v1[1], 3) + ")"], ["PC1 variance", F(r.l[0], 4)], ["PC2 variance", F(r.l[1], 4)]]),
        LT.bars([["PC1", tot ? 100 * r.l[0] / tot : 0, "b1"], ["PC2", tot ? 100 * r.l[1] / tot : 0, "b2"]], { max: 100, fmt: function (v) { return F(v, 3) + " %"; } }),
        LT.note("Explained variance ratio: PC1 keeps " + F(tot ? 100 * r.l[0] / tot : 0, 3) + " % of the spread. Projecting every point onto the red line reduces the data from 2 numbers to 1 per point."));
    }
    el.append(P.svg, LT.row(LT.btn("Undo last point", function () { pts.pop(); draw(); }), LT.btn("Reset", function () { pts = (cfg.pts || []).map(function (p) { return p.slice(); }); draw(); }, "ghost"), LT.btn("Clear", function () { pts = []; draw(); }, "ghost")), err, info);
    draw();
  });

  /* ===== random forest: voting and bootstrap ===== */
  core.majority = function (n, p) {
    var tot = 0, need = Math.floor(n / 2) + 1, c = 1;
    for (var k = 0; k <= n; k++) { if (k > 0) c = c * (n - k + 1) / k; if (k >= need) tot += c * Math.pow(p, k) * Math.pow(1 - p, n - k); }
    return tot;
  };
  LT.register("ml-forest", function (el, cfg) {
    var p = cfg.p || 0.65, n = cfg.n || 25, N = cfg.rows || 12, rng = LT.rng(cfg.seed || 7);
    var chartBox = h("div"), st = h("div"), boot = h("div"), bst = h("div");
    var sp = LT.slider("Accuracy of one tree", 0.45, 0.95, 0.01, p, function (v) { p = v; draw(); }, function (v) { return F(v, 2); });
    var sn = LT.slider("Number of trees", 1, 201, 2, n, function (v) { n = v; draw(); });
    function draw() {
      chartBox.innerHTML = ""; st.innerHTML = "";
      var pts = []; for (var k = 1; k <= 201; k += 2) pts.push([k, core.majority(k, p)]);
      chartBox.append(LT.chart([{ name: "majority vote accuracy", pts: pts, cls: "s0" }, { name: "one tree", pts: [[1, p], [201, p]], cls: "s2" }, { pts: [[n, core.majority(n, p)]], cls: "s0", dots: true, noline: true, r: 5 }], { xl: "number of trees", yl: "accuracy", yr: [0, 1], marks: [n], label: "Majority vote accuracy against number of trees" }));
      st.append(LT.stats([["one tree", F(p, 3)], [n + " trees voting", F(core.majority(n, p), 4)]]),
        LT.note(p > 0.5 ? "If the trees made their mistakes independently, the vote would keep improving. Real trees share data, so their mistakes overlap and the gain is smaller; bootstrap samples and random feature choice are there to keep them as different as possible." : "If each tree is no better than a coin, voting cannot help: majority voting only amplifies an accuracy above 0.5."));
    }
    function sample() {
      boot.innerHTML = ""; bst.innerHTML = "";
      var c = new Array(N).fill(0); for (var i = 0; i < N; i++) c[Math.floor(rng() * N)]++;
      var row = h("div.ml-boot"); c.forEach(function (v, i) { row.append(h("span." + (v ? "in" : "oob"), { title: v ? "picked " + v + " times" : "out of bag" }, "row " + (i + 1) + (v > 1 ? " x" + v : ""))); });
      var uniq = c.filter(function (v) { return v; }).length;
      boot.append(row); bst.append(LT.stats([["different rows used", uniq + " of " + N], ["out of bag", N - uniq], ["expected share used", F(100 * (1 - Math.pow(1 - 1 / N, N)), 3) + " %"]]));
    }
    el.append(sp, sn, chartBox, st, h("h4", "Bootstrap sample for one tree"), LT.row(LT.btn("Draw a bootstrap sample", sample, "primary")), boot, bst,
      LT.note("A bootstrap sample picks " + N + " rows with replacement from " + N + ". Some rows come twice and about a third are left out (out of bag); those can test the tree."));
    draw(); sample();
  });

  /* ===== confusion matrix ===== */
  core.metrics = function (tp, fn, fp, tn) {
    function dv(a, b) { return b ? a / b : NaN; }
    var p = dv(tp, tp + fp), r = dv(tp, tp + fn);
    return { acc: dv(tp + tn, tp + fn + fp + tn), prec: p, rec: r, spec: dv(tn, tn + fp), f1: isFinite(p) && isFinite(r) && p + r ? 2 * p * r / (p + r) : NaN };
  };
  LT.register("ml-confusion", function (el, cfg) {
    var v = cfg.cm || [40, 10, 5, 45], ins = ["TP", "FN", "FP", "TN"].map(function (k, i) { return LT.input(v[i], { type: "number", min: 0, size: 5, label: k, on: run }); });
    var thrBox = h("div"), cmBox = h("div"), st = h("div"), err = LT.err(), thr = cfg.thr == null ? 0.5 : cfg.thr;
    function show(tp, fn, fp, tn) {
      cmBox.innerHTML = ""; st.innerHTML = "";
      cmBox.append(h("div.ml-cm", h("div.hd", ""), h("div.hd", "predicted 1"), h("div.hd", "predicted 0"), h("div.hd", "actual 1"), h("div.ok", "TP " + tp), h("div.bad", "FN " + fn), h("div.hd", "actual 0"), h("div.bad", "FP " + fp), h("div.ok", "TN " + tn)));
      var m = core.metrics(tp, fn, fp, tn);
      function f(x) { return isFinite(x) ? F(x, 4) : "not defined (divides by 0)"; }
      st.append(LT.stats([["accuracy", f(m.acc)], ["precision", f(m.prec)], ["recall", f(m.rec)], ["specificity", f(m.spec)], ["F1", f(m.f1)]]));
    }
    function run() {
      err.textContent = "";
      var a = ins.map(function (i) { return +i.value; });
      if (a.some(function (x) { return !(x >= 0) || Math.floor(x) !== x; })) { err.textContent = "Each cell must be a whole number, 0 or more."; return; }
      show(a[0], a[1], a[2], a[3]);
    }
    el.append(LT.row.apply(null, ins.map(function (inp, i) { return LT.field(["TP", "FN", "FP", "TN"][i], inp); })), err, cmBox, st,
      LT.note("Precision = TP / (TP + FP): of the cases called positive, how many were. Recall = TP / (TP + FN): of the real positives, how many were found."));
    if (cfg.scores) {
      var sl = LT.slider("Threshold", 0.05, 0.95, 0.05, thr, function (t) { thr = t; fromScores(); }, function (x) { return F(x, 2); });
      thrBox.append(h("h4", "Change the threshold"), LT.note("These are predicted probabilities with their true labels. Predict 1 when the probability is at least the threshold."), sl);
      el.append(thrBox);
    }
    function fromScores() {
      var c = [0, 0, 0, 0];
      cfg.scores.forEach(function (s) { var pred = s[0] >= thr ? 1 : 0; if (s[1] === 1 && pred) c[0]++; else if (s[1] === 1) c[1]++; else if (pred) c[2]++; else c[3]++; });
      ins.forEach(function (inp, i) { inp.value = c[i]; }); run();
    }
    if (cfg.scores) fromScores(); else run();
  });

  /* ===== SVM kernels ===== */
  core.kernel = function (k, x, z, g, d, c0) {
    var dot = x.reduce(function (s, v, i) { return s + v * z[i]; }, 0), d2 = x.reduce(function (s, v, i) { return s + (v - z[i]) * (v - z[i]); }, 0);
    if (k === "linear") return dot;
    if (k === "poly") return Math.pow(g * dot + c0, d);
    return Math.exp(-g * d2);
  };
  LT.register("ml-kernel", function (el, cfg) {
    var xi = LT.input(cfg.x || "1, 2", { label: "x", on: run }), zi = LT.input(cfg.z || "2, 3", { label: "z", on: run });
    var ks = LT.select([["linear", "linear: x . z"], ["poly", "poly: (gamma x . z + coef0)^degree"], ["rbf", "rbf: exp(-gamma |x - z|^2)"]], cfg.kernel || "rbf", run, "Kernel");
    var g = LT.input(cfg.gamma || 0.5, { type: "number", step: 0.1, size: 5, label: "gamma", on: run }), dg = LT.input(cfg.degree || 3, { type: "number", min: 1, max: 6, size: 3, label: "degree", on: run }), c0 = LT.input(cfg.coef0 == null ? 1 : cfg.coef0, { type: "number", step: 0.5, size: 4, label: "coef0", on: run });
    var err = LT.err(), out = h("div"), ch = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = ""; ch.innerHTML = "";
      var x = nums(xi.value), z = nums(zi.value), G = +g.value, D = +dg.value, C = +c0.value;
      if (!x.length || x.length !== z.length || x.concat(z).some(function (v) { return !isFinite(v); })) { err.textContent = "Type two vectors with the same number of values, like 1, 2 and 2, 3."; return; }
      if (!(G > 0) || !(D >= 1) || Math.floor(D) !== D || !isFinite(C)) { err.textContent = "gamma must be above 0 and degree a whole number from 1."; return; }
      var k = ks.value, v = core.kernel(k, x, z, G, D, C), dist = Math.sqrt(x.reduce(function (s, a, i) { return s + (a - z[i]) * (a - z[i]); }, 0));
      out.append(LT.stats([["x . z", F(core.kernel("linear", x, z), 4)], ["distance |x - z|", F(dist, 4)], ["K(x, z)", "<b>" + F(v, 5) + "</b>"]]));
      if (k === "rbf") {
        var pts = []; for (var r = 0; r <= 5; r += 0.1) pts.push([r, Math.exp(-G * r * r)]);
        ch.append(LT.chart([{ name: "similarity", pts: pts, cls: "s0" }, { pts: [[Math.min(dist, 5), v]], cls: "s0", dots: true, noline: true, r: 5 }], { xl: "distance between points", yl: "K", yr: [0, 1], marks: [Math.min(dist, 5)], label: "RBF kernel against distance" }),
          LT.note("A larger gamma makes the similarity fall faster with distance, so each training point only influences its close neighbours and the boundary gets wigglier."));
      } else if (k === "poly") ch.append(LT.note("A degree " + D + " polynomial kernel equals a dot product in a bigger space that holds all products of up to " + D + " input values, without building that space."));
      else ch.append(LT.note("The linear kernel is the plain dot product, so the SVM draws a straight line (a hyperplane)."));
    }
    el.append(LT.row(LT.field("x", xi), LT.field("z", zi)), LT.field("Kernel", ks), LT.row(LT.field("gamma", g), LT.field("degree", dg), LT.field("coef0", c0)), err, out, ch);
    run();
  });
})();
