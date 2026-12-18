/* ds.js: interactive tools for the Data Science labs (box plot, Bayes, sampling, t-test, matrices, gradient descent, window functions,
   cleaning, scaling, histograms, chart axes, dashboard, ROC, k-fold, multi-GPU schedules, Simpson's paradox, spurious trends, plain words).
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt;
  LT.css("ds", [
    ".ds-svg{width:100%;max-width:560px;height:auto;display:block;margin:.4rem 0}",
    ".ds-svg text{font:11px var(--mono);fill:var(--paper)}.ds-svg .dim{fill:var(--paper-dim)}",
    ".ds-svg .ax{stroke:var(--line);stroke-width:1}.ds-svg .box{fill:color-mix(in srgb,var(--accent) 22%,transparent);stroke:var(--accent);stroke-width:2}",
    ".ds-svg .wh{stroke:var(--paper);stroke-width:1.6}.ds-svg .med{stroke:var(--rose);stroke-width:3}.ds-svg .mean{fill:var(--teal)}",
    ".ds-svg .out{fill:var(--rose)}.ds-svg .pt{fill:var(--paper-dim)}.ds-svg .bar{fill:var(--accent)}.ds-svg .bar2{fill:var(--teal)}.ds-svg .bar3{fill:var(--violet)}",
    ".ds-svg .grey{fill:var(--line)}.ds-svg .hl{fill:var(--teal)}.ds-svg .ln{stroke:var(--accent);stroke-width:2.2;fill:none}.ds-svg .ln2{stroke:var(--teal);stroke-width:2.2;fill:none}",
    ".ds-svg .dash{stroke:var(--paper-dim);stroke-width:1.2;stroke-dasharray:4 4;fill:none}.ds-svg .pos{fill:var(--rose)}.ds-svg .neg{fill:var(--teal)}",
    ".ds-dots{display:grid;grid-template-columns:repeat(40,1fr);gap:2px;max-width:420px;margin:.5rem 0}",
    ".ds-dots i{display:block;aspect-ratio:1;border-radius:50%;background:var(--line)}.ds-dots i.tp{background:var(--rose)}.ds-dots i.fp{background:var(--accent)}.ds-dots i.fn{background:var(--violet)}",
    ".ds-key{display:flex;flex-wrap:wrap;gap:.8rem;font-size:.82rem;margin:.2rem 0}.ds-key span::before{content:'';display:inline-block;width:.75rem;height:.75rem;border-radius:50%;margin-right:.3rem;vertical-align:-1px;background:var(--c)}",
    ".ds-mat{display:inline-grid;gap:3px;margin:.2rem .4rem;vertical-align:middle}.ds-mat span{font:.85rem var(--mono);border:1px solid var(--line);border-radius:5px;padding:.25rem .45rem;text-align:center;min-width:2.2rem}",
    ".ds-mat span.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 20%,transparent)}.ds-mat span.done{background:color-mix(in srgb,var(--teal) 16%,transparent)}",
    ".ds-mats{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem;margin:.4rem 0}.ds-mats b{font-size:1.1rem}",
    ".ds-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:.5rem;margin:.5rem 0}",
    ".ds-kpis div{border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem}.ds-kpis small{display:block;color:var(--paper-dim);font-size:.75rem}.ds-kpis b{font:1.15rem var(--mono)}",
    ".ds-folds{display:grid;gap:3px;margin:.4rem 0}.ds-folds div{display:grid;gap:2px}.ds-folds i{display:block;height:16px;border-radius:3px;background:color-mix(in srgb,var(--teal) 45%,transparent)}",
    ".ds-folds i.te{background:var(--rose)}.ds-folds div.on i{outline:1px solid var(--paper)}.ds-folds b{font:.75rem var(--mono);color:var(--paper-dim)}",
    ".ds-gantt{overflow-x:auto}.ds-gantt svg{min-width:420px}",
    ".ds-flag{font-weight:600}.ds-flag.bad{color:var(--rose)}.ds-flag.ok{color:var(--teal)}"
  ].join(""));

  function nums(s) { return String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number); }
  function S(tag, a, k) { return LT.svg(tag, a, k); }
  function svgBox(w, hgt, label) { return S("svg", { viewBox: "0 0 " + w + " " + hgt, class: "ds-svg", role: "img", "aria-label": label }); }
  function mean(a) { return a.reduce(function (p, v) { return p + v; }, 0) / a.length; }
  function sd(a, ddof) { var m = mean(a); return Math.sqrt(a.reduce(function (p, v) { return p + (v - m) * (v - m); }, 0) / (a.length - (ddof || 0))); }
  function quant(sorted, p) { var pos = (sorted.length - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos); return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo); }
  var core = LT.dsCore = { mean: mean, sd: sd, quant: quant };

  /* ===== statistics functions ===== */
  function lgamma(x) {
    var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    var y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
    var s = 1.000000000190015; for (var j = 0; j < 6; j++) s += c[j] / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; var hh = d;
    for (var m = 1; m <= 300; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; hh *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d;
      var del = d * c; hh *= del; if (Math.abs(del - 1) < 3e-12) break;
    }
    return hh;
  }
  function ibeta(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  core.tTwoSided = function (t, df) { return ibeta(df / 2, 0.5, df / (df + t * t)); };
  core.tcrit = function (df, alpha) { var lo = 0, hi = 50; for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (core.tTwoSided(m, df) > alpha) lo = m; else hi = m; } return (lo + hi) / 2; };
  core.normCdf = function (z) { var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2); var p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
  core.welch = function (a, b) {
    var ma = mean(a), mb = mean(b), va = Math.pow(sd(a, 1), 2) / a.length, vb = Math.pow(sd(b, 1), 2) / b.length;
    var t = (ma - mb) / Math.sqrt(va + vb), df = Math.pow(va + vb, 2) / (va * va / (a.length - 1) + vb * vb / (b.length - 1));
    return { t: t, df: df, p: core.tTwoSided(Math.abs(t), df), ma: ma, mb: mb };
  };
  core.oneSample = function (a, mu) {
    var m = mean(a), se = sd(a, 1) / Math.sqrt(a.length), t = (m - mu) / se, df = a.length - 1;
    return { t: t, df: df, p: core.tTwoSided(Math.abs(t), df), m: m, se: se };
  };

  /* ===== box plot and outliers ===== */
  LT.register("ds-box", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 2, "aria-label": "Numbers" }); ta.value = cfg.data || "";
    var err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var a = nums(ta.value);
      if (a.length < 4 || a.some(function (v) { return !isFinite(v); })) { err.textContent = "Type at least four numbers, separated by spaces or commas."; return; }
      var s = a.slice().sort(function (x, y) { return x - y; }), q1 = quant(s, 0.25), q2 = quant(s, 0.5), q3 = quant(s, 0.75), iqr = q3 - q1;
      var lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, inside = s.filter(function (v) { return v >= lo && v <= hi; }), outs = s.filter(function (v) { return v < lo || v > hi; });
      var m = mean(a), x0 = s[0], x1 = s[s.length - 1]; if (x0 === x1) { x0 -= 1; x1 += 1; }
      var pad = (x1 - x0) * 0.08; x0 -= pad; x1 += pad;
      var W = 520, X = function (v) { return 20 + (v - x0) / (x1 - x0) * (W - 40); };
      var g = svgBox(W, 130, "Box plot of the numbers");
      g.appendChild(S("line", { x1: 20, x2: W - 20, y1: 100, y2: 100, class: "ax" }));
      for (var i = 0; i <= 4; i++) { var v = x0 + (x1 - x0) * i / 4; g.appendChild(S("text", { x: X(v), y: 118, "text-anchor": "middle", class: "dim" }, F(v, 3))); }
      g.appendChild(S("line", { x1: X(inside[0]), x2: X(q1), y1: 50, y2: 50, class: "wh" }));
      g.appendChild(S("line", { x1: X(q3), x2: X(inside[inside.length - 1]), y1: 50, y2: 50, class: "wh" }));
      [inside[0], inside[inside.length - 1]].forEach(function (v) { g.appendChild(S("line", { x1: X(v), x2: X(v), y1: 40, y2: 60, class: "wh" })); });
      g.appendChild(S("rect", { x: X(q1), y: 30, width: Math.max(1, X(q3) - X(q1)), height: 40, class: "box" }));
      g.appendChild(S("line", { x1: X(q2), x2: X(q2), y1: 30, y2: 70, class: "med" }));
      g.appendChild(S("circle", { cx: X(m), cy: 50, r: 5, class: "mean" }));
      outs.forEach(function (v) { g.appendChild(S("circle", { cx: X(v), cy: 50, r: 5, class: "out" })); });
      s.forEach(function (v) { g.appendChild(S("circle", { cx: X(v), cy: 86, r: 2.6, class: "pt" })); });
      g.appendChild(S("text", { x: 20, y: 16, class: "dim" }, "box = Q1 to Q3, red line = median, teal dot = mean, red dots = outliers"));
      var skew = m > q2 + 0.05 * (iqr || 1) ? "The mean is above the median, so the data leans right (a long tail of high values)." :
        m < q2 - 0.05 * (iqr || 1) ? "The mean is below the median, so the data leans left (a long tail of low values)." : "The mean and median are close, so the data is roughly symmetric.";
      out.append(g, LT.stats([["n", a.length], ["mean", F(m, 4)], ["median", F(q2, 4)], ["Q1", F(q1, 4)], ["Q3", F(q3, 4)], ["IQR", F(iqr, 4)], ["fences", F(lo, 4) + " to " + F(hi, 4)], ["outliers", outs.length ? outs.join(", ") : "none"]]), LT.note(skew));
    }
    ta.addEventListener("input", run);
    var pre = (cfg.presets || []).map(function (p) { return LT.btn(p.t, function () { ta.value = p.data; run(); }); });
    el.append(LT.field("Numbers", ta), pre.length ? h("div.lt-acts", pre) : null, err, out,
      LT.note("Quartiles use the same method as pandas <code>quantile</code> and NumPy <code>percentile</code> (linear interpolation)."));
    run();
  });

  /* ===== Bayes with natural frequencies ===== */
  LT.register("ds-prob", function (el, cfg) {
    var st = { prev: cfg.prev || 1, sens: cfg.sens || 99, spec: cfg.spec || 95 }, out = h("div");
    function draw() {
      out.innerHTML = "";
      var N = 1000, sick = st.prev / 100 * N, tp = sick * st.sens / 100, fn = sick - tp, fp = (N - sick) * (1 - st.spec / 100);
      var post = tp + fp > 0 ? tp / (tp + fp) : 0;
      var dots = h("div.ds-dots", { role: "img", "aria-label": "1000 people as dots" }), rtp = Math.round(tp), rfn = Math.round(fn), rfp = Math.round(fp);
      for (var i = 0; i < N; i++) dots.appendChild(h("i" + (i < rtp ? ".tp" : i < rtp + rfn ? ".fn" : i < rtp + rfn + rfp ? ".fp" : "")));
      out.append(dots, h("div.ds-key", h("span", { style: { "--c": "var(--rose)" } }, "sick, test positive"), h("span", { style: { "--c": "var(--violet)" } }, "sick, test negative"),
        h("span", { style: { "--c": "var(--accent)" } }, "healthy, test positive"), h("span", { style: { "--c": "var(--line)" } }, "healthy, test negative")),
        LT.stats([["sick people", F(sick, 4)], ["true positives", F(tp, 4)], ["false positives", F(fp, 4)], ["P(sick | positive)", F(post * 100, 1) + "%"]]),
        LT.note("Of the " + F(tp + fp, 4) + " people who test positive, only " + F(tp, 4) + " are sick. Bayes' rule: P(sick | +) = P(+ | sick) P(sick) / P(+) = " + F(post, 4) + "."));
    }
    el.append(LT.slider("How common the disease is (%)", 0.1, 30, 0.1, st.prev, function (v) { st.prev = v; draw(); }),
      LT.slider("Sensitivity: P(+ | sick) %", 50, 100, 0.5, st.sens, function (v) { st.sens = v; draw(); }),
      LT.slider("Specificity: P(- | healthy) %", 50, 100, 0.5, st.spec, function (v) { st.spec = v; draw(); }), out);
    draw();
  });

  /* ===== sampling distribution of the mean ===== */
  var POPS = {
    uniform: { t: "Uniform 0 to 10", f: function (r) { return r() * 10; }, mu: 5, sigma: 10 / Math.sqrt(12) },
    skewed: { t: "Skewed (exponential, mean 2)", f: function (r) { return -2 * Math.log(1 - r()); }, mu: 2, sigma: 2 },
    dice: { t: "One dice roll", f: function (r) { return 1 + Math.floor(r() * 6); }, mu: 3.5, sigma: Math.sqrt(35 / 12) }
  };
  core.pops = POPS;
  LT.register("ds-clt", function (el, cfg) {
    var pop = cfg.pop || "skewed", n = cfg.n || 5, means = [], rng = LT.rng(cfg.seed || 7), out = h("div");
    var sel = LT.select(Object.keys(POPS).map(function (k) { return [k, POPS[k].t]; }), pop, function () { pop = sel.value; means = []; draw(); }, "Population");
    var sl = LT.slider("Sample size n", 1, 50, 1, n, function (v) { n = v; means = []; draw(); });
    function add(k) { var P = POPS[pop]; for (var j = 0; j < k; j++) { var s = 0; for (var i = 0; i < n; i++) s += P.f(rng); means.push(s / n); } draw(); }
    function draw() {
      out.innerHTML = "";
      var P = POPS[pop];
      if (!means.length) { out.appendChild(LT.note("Press a button to draw samples of size " + n + " and record each sample's mean.")); return; }
      var lo = Math.min.apply(null, means), hi = Math.max.apply(null, means); if (hi === lo) { hi += 0.5; lo -= 0.5; }
      var B = 24, cnt = new Array(B).fill(0); means.forEach(function (m) { cnt[Math.min(B - 1, Math.floor((m - lo) / (hi - lo) * B))]++; });
      var W = 520, H = 170, mx = Math.max.apply(null, cnt), g = svgBox(W, H, "Histogram of sample means");
      cnt.forEach(function (c, i) { var bh = c / mx * (H - 40); g.appendChild(S("rect", { x: 20 + i * (W - 40) / B, y: H - 25 - bh, width: (W - 40) / B - 2, height: bh, class: "bar" })); });
      g.appendChild(S("line", { x1: 20, x2: W - 20, y1: H - 25, y2: H - 25, class: "ax" }));
      [lo, (lo + hi) / 2, hi].forEach(function (v, i) { g.appendChild(S("text", { x: 20 + i * (W - 40) / 2, y: H - 8, "text-anchor": i === 0 ? "start" : i === 2 ? "end" : "middle", class: "dim" }, F(v, 3))); });
      out.append(g, LT.stats([["samples drawn", means.length], ["mean of the means", F(mean(means), 4)], ["population mean", F(P.mu, 4)],
        ["SD of the means", means.length > 1 ? F(sd(means, 1), 4) : "need 2"], ["theory: sigma / sqrt(n)", F(P.sigma / Math.sqrt(n), 4)]]),
        LT.note(n === 1 ? "With n = 1 each 'mean' is a single value, so the histogram has the shape of the population itself." : "The means pile up around the population mean, in a bell shape, even when the population is not a bell. Make n bigger and the bell gets narrower."));
    }
    el.append(LT.row(LT.field("Population", sel), sl), h("div.lt-acts", LT.btn("Draw 1 sample", function () { add(1); }), LT.btn("Draw 100", function () { add(100); }, "primary"), LT.btn("Draw 1000", function () { add(1000); }), LT.btn("Clear", function () { means = []; draw(); })), out);
    draw();
  });

  /* ===== t-tests ===== */
  LT.register("ds-ttest", function (el, cfg) {
    var mode = cfg.mode || "two";
    var a = h("textarea.lt-mono", { rows: 2, "aria-label": "Group A" }), b = h("textarea.lt-mono", { rows: 2, "aria-label": "Group B" });
    a.value = cfg.a || ""; b.value = cfg.b || "";
    var mu = LT.input(cfg.mu == null ? 0 : cfg.mu, { size: 6, label: "Hypothesised mean", on: run }), alpha = LT.select(["0.01", "0.05", "0.10"], "0.05", run, "Significance level");
    var err = LT.err(), out = h("div"), fb = h("div");
    var sel = LT.select([["two", "Two groups (Welch t-test)"], ["one", "One group against a value"]], mode, function () { mode = sel.value; layout(); run(); }, "Test");
    function layout() { fb.innerHTML = ""; fb.append(LT.field(mode === "two" ? "Group A" : "Values", a)); if (mode === "two") fb.append(LT.field("Group B", b)); else fb.append(LT.field("Hypothesised mean", mu)); }
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var A = nums(a.value), Bv = nums(b.value), al = +alpha.value;
      if (A.length < 2 || A.some(function (v) { return !isFinite(v); })) { err.textContent = "Type at least two numbers in each group."; return; }
      var r, rows;
      if (mode === "two") {
        if (Bv.length < 2 || Bv.some(function (v) { return !isFinite(v); })) { err.textContent = "Type at least two numbers in each group."; return; }
        if (sd(A, 1) === 0 && sd(Bv, 1) === 0) { err.textContent = "Both groups have no spread, so the t statistic is not defined."; return; }
        r = core.welch(A, Bv);
        rows = [["mean A", F(r.ma, 4)], ["mean B", F(r.mb, 4)], ["t", F(r.t, 4)], ["df", F(r.df, 4)], ["p-value (two-sided)", F(r.p, 3)]];
      } else {
        var m0 = +mu.value; if (!isFinite(m0) || mu.value === "") { err.textContent = "Type a number for the hypothesised mean."; return; }
        if (sd(A, 1) === 0) { err.textContent = "The values have no spread, so the t statistic is not defined."; return; }
        r = core.oneSample(A, m0);
        var tc = core.tcrit(r.df, al);
        rows = [["mean", F(r.m, 4)], ["standard error", F(r.se, 4)], ["t", F(r.t, 4)], ["df", r.df], ["p-value (two-sided)", F(r.p, 3)], [(100 - al * 100) + "% CI", F(r.m - tc * r.se, 4) + " to " + F(r.m + tc * r.se, 4)]];
      }
      var rej = r.p < al;
      out.append(LT.stats(rows), h("p.ds-flag." + (rej ? "bad" : "ok"), rej ? "p < " + al + ": reject the null hypothesis. A difference this large would be unusual if there were no real difference." : "p >= " + al + ": do not reject the null hypothesis. The data is consistent with no difference (this does not prove there is none)."));
    }
    a.addEventListener("input", run); b.addEventListener("input", run);
    el.append(LT.row(LT.field("Test", sel), LT.field("Significance level", alpha)), fb, err, out,
      LT.note("These match SciPy: <code>stats.ttest_ind(a, b, equal_var=False)</code> and <code>stats.ttest_1samp(a, mu)</code>."));
    layout(); run();
  });

  /* ===== matrix multiplication stepper ===== */
  function parseMat(s) {
    var rows = String(s).trim().split(/\n|;/).map(function (r) { return nums(r); }).filter(function (r) { return r.length; });
    if (!rows.length || rows.some(function (r) { return r.length !== rows[0].length || r.some(function (v) { return !isFinite(v); }); })) return null;
    return rows;
  }
  LT.register("ds-matmul", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 3, "aria-label": "Matrix A" }), tb = h("textarea.lt-mono", { rows: 3, "aria-label": "Matrix B" });
    ta.value = cfg.a || "1 2\n3 4"; tb.value = cfg.b || "5 6\n7 8";
    var err = LT.err(), view = h("div.ds-mats"), ex = h("div.lt-explain"), P = null, A, B, steps = [];
    function mat(M, cls) { var g = h("div.ds-mat", { style: { gridTemplateColumns: "repeat(" + M[0].length + ",auto)" } }); M.forEach(function (r, i) { r.forEach(function (v, j) { g.appendChild(h("span" + (cls ? cls(i, j) : ""), v === null ? "?" : F(v, 4))); }); }); return g; }
    function build() {
      err.textContent = ""; view.innerHTML = ""; ex.textContent = "";
      A = parseMat(ta.value); B = parseMat(tb.value);
      if (!A || !B) { err.textContent = "Type each matrix as rows of numbers, one row per line, all rows the same length."; return; }
      if (A[0].length !== B.length) { err.textContent = "Shapes do not match: A is " + A.length + " x " + A[0].length + " and B is " + B.length + " x " + B[0].length + ". The columns of A must equal the rows of B."; return; }
      steps = []; for (var i = 0; i < A.length; i++) for (var j = 0; j < B[0].length; j++) steps.push([i, j]);
      P.reset(steps.length + 1);
    }
    function render(k) {
      if (!A || !B) return;
      var C = A.map(function () { return B[0].map(function () { return null; }); });
      for (var s = 0; s < Math.min(k, steps.length); s++) { var ij = steps[s], v = 0; for (var t = 0; t < B.length; t++) v += A[ij[0]][t] * B[t][ij[1]]; C[ij[0]][ij[1]] = v; }
      var cur = k > 0 && k <= steps.length ? steps[k - 1] : null;
      view.innerHTML = "";
      view.append(mat(A, function (i) { return cur && i === cur[0] ? ".on" : ""; }), h("b", "x"), mat(B, function (i, j) { return cur && j === cur[1] ? ".on" : ""; }), h("b", "="),
        mat(C, function (i, j) { return cur && i === cur[0] && j === cur[1] ? ".on" : C[i][j] !== null ? ".done" : ""; }));
      if (!cur) { ex.textContent = k === 0 ? "A is " + A.length + " x " + A[0].length + ", B is " + B.length + " x " + B[0].length + ", so the result is " + A.length + " x " + B[0].length + ". Press Next to fill it one cell at a time." : "Done: every cell is a row of A times a column of B."; return; }
      var terms = A[cur[0]].map(function (v, t) { return F(v, 4) + " x " + F(B[t][cur[1]], 4); });
      ex.textContent = "Cell (" + (cur[0] + 1) + ", " + (cur[1] + 1) + ") = row " + (cur[0] + 1) + " of A times column " + (cur[1] + 1) + " of B = " + terms.join(" + ") + " = " + F(C[cur[0]][cur[1]], 4);
    }
    P = LT.player({ frames: 1, render: render, ms: 1100 });
    ta.addEventListener("input", build); tb.addEventListener("input", build);
    el.append(h("div.lt-split", LT.field("Matrix A", ta), LT.field("Matrix B", tb)), err, P.el, view, ex);
    build();
  });

  /* ===== gradient descent ===== */
  var FUNS = {
    bowl: { t: "f(x) = (x - 3)\u00b2 + 1", f: function (x) { return (x - 3) * (x - 3) + 1; }, d: function (x) { return 2 * (x - 3); }, r: [-2, 8], x0: -1 },
    wavy: { t: "f(x) = x\u00b2/10 + 2 sin(x)", f: function (x) { return x * x / 10 + 2 * Math.sin(x); }, d: function (x) { return x / 5 + 2 * Math.cos(x); }, r: [-9, 9], x0: 6 }
  };
  core.gd = function (fun, x0, lr, n) { var xs = [x0]; for (var i = 0; i < n; i++) { var x = xs[xs.length - 1], nx = x - lr * fun.d(x); if (!isFinite(nx) || Math.abs(nx) > 1e6) break; xs.push(nx); } return xs; };
  LT.register("ds-gd", function (el, cfg) {
    var st = { fn: cfg.fn || "bowl", lr: cfg.lr || 0.1, x0: null, n: 20 }, out = h("div"), ex = h("div.lt-explain"), P;
    var sel = LT.select(Object.keys(FUNS).map(function (k) { return [k, FUNS[k].t]; }), st.fn, function () { st.fn = sel.value; st.x0 = null; x0s.set(FUNS[st.fn].x0); go(); }, "Function");
    var lrs = LT.slider("Learning rate", 0.01, 1.1, 0.01, st.lr, function (v) { st.lr = v; go(); });
    var x0s = LT.slider("Start x", -8, 8, 0.5, FUNS[st.fn].x0, function (v) { st.x0 = v; go(); });
    var path = [];
    function go() { var f = FUNS[st.fn]; path = core.gd(f, st.x0 == null ? f.x0 : st.x0, st.lr, st.n); P.reset(path.length); }
    function render(k) {
      var f = FUNS[st.fn], r = f.r, pts = [];
      for (var i = 0; i <= 120; i++) { var x = r[0] + (r[1] - r[0]) * i / 120; pts.push([x, f.f(x)]); }
      var shown = path.slice(0, k + 1).filter(function (x) { return x >= r[0] - 0.01 && x <= r[1] + 0.01; });
      var ys = pts.map(function (p) { return p[1]; });
      var ch = LT.chart([{ name: f.t, pts: pts }, { name: "steps", pts: shown.map(function (x) { return [x, f.f(x)]; }), dots: true, cls: "s1" }], { xl: "x", yl: "f(x)", xr: r, yr: [Math.min.apply(null, ys) - 0.5, Math.max.apply(null, ys)], label: "Gradient descent steps on the curve" });
      out.innerHTML = ""; out.appendChild(ch);
      var x = path[k], gr = f.d(x);
      ex.textContent = "Step " + k + ": x = " + F(x, 4) + ", f(x) = " + F(f.f(x), 4) + ", slope = " + F(gr, 4) + (k < path.length - 1 ? ". Next x = x - " + F(st.lr, 3) + " x slope = " + F(path[k + 1], 4) + "." : ".") +
        (path.length < st.n + 1 ? " The steps grew without limit: the learning rate is too big, so the method diverged." : k === path.length - 1 && Math.abs(gr) > 0.05 ? " Still not at the bottom: try a larger learning rate or more steps." : "");
    }
    P = LT.player({ frames: 1, render: render, ms: 500 });
    el.append(LT.row(LT.field("Function", sel)), lrs, x0s, P.el, out, ex,
      LT.note("For the bowl, rates up to 1.0 converge (1.0 bounces back and forth forever); above 1.0 each step overshoots further. On the wavy curve the start point decides which valley you end in."));
    go();
  });

  /* ===== window functions ===== */
  var WFN = ["ROW_NUMBER", "RANK", "DENSE_RANK", "SUM (running)", "AVG (whole partition)", "LAG"];
  core.windowCol = function (rows, fn, part) {
    var groups = {}, res = new Array(rows.length);
    rows.forEach(function (r, i) { var k = part ? r[0] : "all"; (groups[k] = groups[k] || []).push(i); });
    Object.keys(groups).forEach(function (k) {
      var idx = groups[k].slice().sort(function (a, b) { return rows[b][2] - rows[a][2] || a - b; });
      var rank = 0, dense = 0, prev = null, tot = 0;
      idx.forEach(function (i) { tot += rows[i][2]; });
      idx.forEach(function (i, pos) {
        var v = rows[i][2];
        if (v !== prev) { rank = pos + 1; dense++; prev = v; }
        res[i] = fn === "ROW_NUMBER" ? pos + 1 : fn === "RANK" ? rank : fn === "DENSE_RANK" ? dense : fn === "SUM (running)" ? idx.reduce(function (t, j) { return rows[j][2] >= v ? t + rows[j][2] : t; }, 0) : fn === "AVG (whole partition)" ? +(tot / idx.length).toFixed(2) : (pos ? rows[idx[pos - 1]][2] : "NULL");
      });
    });
    return res;
  };
  LT.register("ds-window", function (el, cfg) {
    var rows = cfg.rows, cols = cfg.cols || ["dept", "name", "salary"], st = { fn: "RANK", part: true }, out = h("div"), sqlb = h("pre.lt-out"), ex = h("div.lt-explain"), P, order = [];
    var sel = LT.select(WFN, st.fn, function () { st.fn = sel.value; go(); }, "Window function");
    var cb = h("input", { type: "checkbox" }); cb.checked = true; cb.addEventListener("change", function () { st.part = cb.checked; go(); });
    function go() {
      var groups = {}; rows.forEach(function (r, i) { var k = st.part ? r[0] : "all"; (groups[k] = groups[k] || []).push(i); });
      order = []; Object.keys(groups).sort().forEach(function (k) { groups[k].slice().sort(function (a, b) { return rows[b][2] - rows[a][2] || a - b; }).forEach(function (i) { order.push(i); }); });
      var f = st.fn.split(" ")[0], over = "OVER (" + (st.part ? "PARTITION BY " + cols[0] + " " : "") + (st.fn.indexOf("AVG") === 0 ? "" : "ORDER BY " + cols[2] + " DESC") + ")";
      sqlb.textContent = "SELECT " + cols.join(", ") + ",\n       " + f + "(" + (f === "SUM" || f === "AVG" || f === "LAG" ? cols[2] : "") + ") " + over.replace(" )", ")") + " AS result\nFROM staff;";
      P.reset(order.length + 1);
    }
    function render(k) {
      var res = core.windowCol(rows, st.fn, st.part), shown = order.slice(0, k);
      out.innerHTML = "";
      out.appendChild(LT.table(cols.concat(["result"]), order.map(function (i) { return [rows[i][0], rows[i][1], rows[i][2], shown.indexOf(i) >= 0 ? "<b>" + res[i] + "</b>" : ""]; }), { hi: function (j) { return j === k - 1; }, caption: "Rows in window order" + (st.part ? " (sorted inside each " + cols[0] + ")" : "") }));
      if (k === 0) { ex.textContent = "Every row stays in the result; the window function adds one column computed from the other rows of its " + (st.part ? "partition." : "window (here the whole table)."); return; }
      var i = order[k - 1];
      ex.textContent = rows[i][1] + " (" + rows[i][0] + ", " + rows[i][2] + ") gets " + res[i] + "." + (st.fn === "RANK" ? " Ties share a rank and the next rank is skipped." : st.fn === "DENSE_RANK" ? " Ties share a rank and no number is skipped." : st.fn === "LAG" ? " LAG returns the value from the row before in the window, or NULL for the first row." : st.fn.indexOf("SUM") === 0 ? " The running total adds this row to all rows before it in the window. Rows with the same value are peers and share one total (the default RANGE frame)." : st.fn.indexOf("AVG") === 0 ? " Without ORDER BY the frame is the whole partition, so every row gets the same average." : "");
    }
    P = LT.player({ frames: 1, render: render, ms: 800 });
    el.append(LT.row(LT.field("Function", sel), h("label.lt-dial", cb, " PARTITION BY " + cols[0])), sqlb, P.el, out, ex);
    go();
  });

  /* ===== cleaning pipeline ===== */
  var CLEAN = [
    ["trim", "Trim spaces and fix case in names and cities"],
    ["types", "Turn text numbers into numbers ('n/a' becomes missing)"],
    ["dups", "Drop duplicate rows"],
    ["fill", "Fill missing ages with the median"],
    ["outlier", "Drop rows whose spend is outside the 1.5 IQR fences"]
  ];
  core.clean = function (rows, on) {
    var r = rows.map(function (x) { return x.slice(); }), log = [];
    if (on.trim) { r.forEach(function (x) { x[0] = String(x[0]).trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); x[1] = String(x[1]).trim().toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }); log.push("names and cities tidied"); }
    if (on.types) { r.forEach(function (x) { [2, 3].forEach(function (j) { var v = x[j]; if (v === null || v === "" || /^(n\/a|na|null|-)$/i.test(String(v).trim())) x[j] = null; else { var n = Number(String(v).replace(/,/g, "")); x[j] = isFinite(n) ? n : null; } }); }); log.push("age and spend are numbers"); }
    if (on.dups) { var seen = {}, before = r.length; r = r.filter(function (x) { var k = JSON.stringify(x); if (seen[k]) return false; seen[k] = 1; return true; }); log.push((before - r.length) + " duplicate rows dropped"); }
    if (on.fill) { var ages = r.map(function (x) { return x[2]; }).filter(function (v) { return typeof v === "number"; }).sort(function (a, b) { return a - b; }); var med = ages.length ? quant(ages, 0.5) : null, nf = 0; r.forEach(function (x) { if (x[2] === null || x[2] === undefined || x[2] === "") { x[2] = med; nf++; } }); log.push(nf + " missing ages filled with the median " + F(med, 4)); }
    if (on.outlier) { var sp = r.map(function (x) { return x[3]; }).filter(function (v) { return typeof v === "number"; }).sort(function (a, b) { return a - b; }); if (sp.length >= 4) { var q1 = quant(sp, 0.25), q3 = quant(sp, 0.75), iq = q3 - q1, lo = q1 - 1.5 * iq, hi = q3 + 1.5 * iq, b2 = r.length; r = r.filter(function (x) { return typeof x[3] !== "number" || (x[3] >= lo && x[3] <= hi); }); log.push((b2 - r.length) + " outlier rows dropped (fences " + F(lo, 4) + " to " + F(hi, 4) + ")"); } }
    return { rows: r, log: log };
  };
  LT.register("ds-clean", function (el, cfg) {
    var on = {}, out = h("div"), boxes = h("div.lt-chips");
    CLEAN.forEach(function (c) { var b = h("input", { type: "checkbox" }); b.addEventListener("change", function () { on[c[0]] = b.checked; draw(); }); boxes.appendChild(h("label.lt-dial", b, " " + c[1])); });
    function cell(v) { return v === null || v === undefined ? "<i class='lt-badc'>missing</i>" : LT.esc(String(v)).replace(/^ | $/g, "&middot;"); }
    function draw() {
      var r = core.clean(cfg.rows, on);
      out.innerHTML = "";
      out.append(LT.table(["name", "city", "age", "spend"], r.rows.map(function (x) { return x.map(cell); }), { caption: r.rows.length + " rows" }),
        LT.note(r.log.length ? r.log.join("; ") + "." : "Raw data: extra spaces (shown as dots), mixed case, numbers stored as text, a duplicate, missing values and one suspicious spend. Tick the steps to clean it."));
    }
    el.append(boxes, out, LT.note("Order matters: numbers must be numbers before you can fill with a median or find outliers, and duplicates only match after the text is tidied."));
    draw();
  });

  /* ===== scaling ===== */
  core.scale = function (a, how) {
    var s = a.slice().sort(function (x, y) { return x - y; }), mn = s[0], mx = s[s.length - 1], m = mean(a), sdv = sd(a, 0), med = quant(s, 0.5), iqr = quant(s, 0.75) - quant(s, 0.25);
    return a.map(function (v) { return how === "minmax" ? (mx === mn ? 0 : (v - mn) / (mx - mn)) : how === "z" ? (sdv ? (v - m) / sdv : 0) : how === "robust" ? (iqr ? (v - med) / iqr : 0) : Math.log1p(v); });
  };
  LT.register("ds-scale", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 2, "aria-label": "Values" }); ta.value = cfg.data || "";
    var how = "minmax", err = LT.err(), out = h("div");
    var sel = LT.select([["minmax", "Min-max to 0..1"], ["z", "Standard (z-score)"], ["robust", "Robust (median and IQR)"], ["log", "Log: log(1 + x)"]], how, function () { how = sel.value; run(); }, "Method");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var a = nums(ta.value);
      if (a.length < 3 || a.some(function (v) { return !isFinite(v); })) { err.textContent = "Type at least three numbers."; return; }
      if (how === "log" && a.some(function (v) { return v <= -1; })) { err.textContent = "log(1 + x) needs every value above -1."; return; }
      var r = core.scale(a, how), W = 520, lo = Math.min.apply(null, r), hi = Math.max.apply(null, r); if (lo === hi) { lo -= 1; hi += 1; }
      var g = svgBox(W, 70, "Scaled values on a line"), X = function (v) { return 20 + (v - lo) / (hi - lo) * (W - 40); };
      g.appendChild(S("line", { x1: 20, x2: W - 20, y1: 35, y2: 35, class: "ax" }));
      r.forEach(function (v) { g.appendChild(S("circle", { cx: X(v), cy: 35, r: 5, class: "bar" })); });
      g.appendChild(S("text", { x: 20, y: 60, class: "dim" }, F(lo, 3))); g.appendChild(S("text", { x: W - 20, y: 60, "text-anchor": "end", class: "dim" }, F(hi, 3)));
      out.append(g, LT.table(["value", "scaled"], a.map(function (v, i) { return [F(v, 4), F(r[i], 4)]; })),
        LT.note(how === "minmax" ? "One extreme value squeezes all the others into a small part of 0..1." : how === "z" ? "Mean 0 and standard deviation 1 (dividing by n, like StandardScaler). An outlier still pulls the mean and SD." : how === "robust" ? "The median and IQR ignore extreme values, so the normal values keep their spread (like RobustScaler)." : "The log pulls in a long right tail, so huge values no longer dominate."));
    }
    ta.addEventListener("input", run);
    el.append(LT.field("Values", ta), LT.field("Method", sel), err, out);
    run();
  });

  /* ===== histogram bins ===== */
  LT.register("ds-hist", function (el, cfg) {
    var data = cfg.data ? nums(cfg.data) : (function () { var r = LT.rng(cfg.seed || 3), a = []; for (var i = 0; i < 200; i++) { var u = r() + r() + r() + r() - 2; a.push(+(cfg.mu + u * cfg.s).toFixed(1)); } for (i = 0; i < 60; i++) { u = r() + r() + r() - 1.5; a.push(+(cfg.mu2 + u * cfg.s2).toFixed(1)); } return a; })();
    var bins = cfg.bins || 10, out = h("div");
    function draw() {
      out.innerHTML = "";
      var lo = Math.min.apply(null, data), hi = Math.max.apply(null, data), cnt = new Array(bins).fill(0);
      data.forEach(function (v) { cnt[Math.min(bins - 1, Math.floor((v - lo) / (hi - lo) * bins))]++; });
      var W = 520, H = 180, mx = Math.max.apply(null, cnt), g = svgBox(W, H, "Histogram with " + bins + " bins");
      cnt.forEach(function (c, i) { var bh = c / mx * (H - 45); g.appendChild(S("rect", { x: 30 + i * (W - 50) / bins, y: H - 25 - bh, width: Math.max(1, (W - 50) / bins - 1), height: bh, class: "bar2" })); });
      g.appendChild(S("line", { x1: 30, x2: W - 20, y1: H - 25, y2: H - 25, class: "ax" }));
      g.appendChild(S("text", { x: 30, y: H - 8, class: "dim" }, F(lo, 3))); g.appendChild(S("text", { x: W - 20, y: H - 8, "text-anchor": "end", class: "dim" }, F(hi, 3)));
      g.appendChild(S("text", { x: 30, y: 14, class: "dim" }, "tallest bin: " + mx + " values, bin width " + F((hi - lo) / bins, 3)));
      out.append(g, LT.note(bins <= 4 ? "Too few bins hide the shape: the two groups merge into one lump." : bins >= 40 ? "Too many bins turn the shape into noise, with gaps and spikes." : "A middle number of bins shows the real shape: a large group and a smaller second group."));
    }
    el.append(LT.slider("Number of bins", 2, 60, 1, bins, function (v) { bins = v; draw(); }), out, LT.note("The data is " + data.length + " " + (cfg.what || "values") + ". In Matplotlib this is <code>plt.hist(x, bins=" + "n)</code>."));
    draw();
  });

  /* ===== misleading axis ===== */
  LT.register("ds-axis", function (el, cfg) {
    var labels = cfg.labels, vals = cfg.values, base = cfg.base == null ? 0 : cfg.base, hl = cfg.highlight || false, out = h("div");
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    function draw() {
      out.innerHTML = "";
      var W = 520, H = 220, n = vals.length, top = mx * 1.05, g = svgBox(W, H, "Bar chart with the axis starting at " + base);
      var Y = function (v) { return H - 30 - (Math.max(v, base) - base) / (top - base) * (H - 60); };
      g.appendChild(S("line", { x1: 40, x2: W - 10, y1: H - 30, y2: H - 30, class: "ax" }));
      g.appendChild(S("text", { x: 36, y: H - 26, "text-anchor": "end", class: "dim" }, F(base, 4)));
      g.appendChild(S("text", { x: 36, y: Y(top) + 4, "text-anchor": "end", class: "dim" }, F(top, 4)));
      vals.forEach(function (v, i) {
        var x = 50 + i * (W - 60) / n, w = (W - 60) / n - 12, best = v === mx;
        g.appendChild(S("rect", { x: x, y: Y(v), width: w, height: H - 30 - Y(v), class: hl ? (best ? "hl" : "grey") : "bar" }));
        g.appendChild(S("text", { x: x + w / 2, y: Y(v) - 4, "text-anchor": "middle" }, F(v, 4)));
        g.appendChild(S("text", { x: x + w / 2, y: H - 14, "text-anchor": "middle", class: "dim" }, labels[i]));
      });
      if (cfg.title) g.appendChild(S("text", { x: 40, y: 14 }, hl ? cfg.title : (cfg.plain || "")));
      var looks = (mx - base) / Math.max(1e-9, mn - base), real = mx / mn;
      out.append(g, LT.stats([["true ratio largest / smallest", F(real, 3)], ["ratio the bar heights show", mn > base ? F(looks, 3) : "smallest bar has no height"]]),
        h("p.ds-flag." + (base > 0 ? "bad" : "ok"), base > 0 ? "Misleading: with the axis cut at " + F(base, 4) + ", the bars exaggerate the differences." : "Honest: bars start at zero, so their heights compare the real values."));
    }
    var hb = h("input", { type: "checkbox" }); hb.checked = hl; hb.addEventListener("change", function () { hl = hb.checked; draw(); });
    el.append(LT.slider("Axis starts at", 0, Math.floor(mn * 0.98), cfg.step || 1, base, function (v) { base = v; draw(); }), cfg.title ? h("label.lt-dial", hb, " Grey the rest, highlight the largest and state the finding") : null, out);
    draw();
  });

  /* ===== mini BI dashboard ===== */
  LT.register("ds-dash", function (el, cfg) {
    var rows = cfg.rows, months = cfg.months, st = { region: "All", product: "All" }, out = h("div");
    function uniq(j) { var s = {}; rows.forEach(function (r) { s[r[j]] = 1; }); return Object.keys(s).sort(); }
    var rs = LT.select(["All"].concat(uniq(1)), "All", function () { st.region = rs.value; draw(); }, "Region slicer");
    var ps = LT.select(["All"].concat(uniq(2)), "All", function () { st.product = ps.value; draw(); }, "Product slicer");
    function draw() {
      out.innerHTML = "";
      var f = rows.filter(function (r) { return (st.region === "All" || r[1] === st.region) && (st.product === "All" || r[2] === st.product); });
      var rev = 0, units = 0, byM = months.map(function () { return 0; }), byR = {};
      f.forEach(function (r) { rev += r[3]; units += r[4]; byM[months.indexOf(r[0])] += r[3]; byR[r[1]] = (byR[r[1]] || 0) + r[3]; });
      var best = byM.indexOf(Math.max.apply(null, byM));
      out.append(h("div.ds-kpis", h("div", h("small", "Revenue (thousands)"), h("b", F(rev, 6))), h("div", h("small", "Units sold"), h("b", String(units))),
        h("div", h("small", "Average price"), h("b", units ? String(Math.round(rev * 1000 / units)) : "none")), h("div", h("small", "Best month"), h("b", f.length ? months[best] : "none"))));
      var W = 520, H = 190, mx = Math.max.apply(null, byM.concat([cfg.target || 0, 1])) * 1.1, g = svgBox(W, H, "Revenue by month");
      byM.forEach(function (v, i) {
        var x = 40 + i * (W - 50) / months.length, w = (W - 50) / months.length - 8, bh = v / mx * (H - 50);
        g.appendChild(S("rect", { x: x, y: H - 25 - bh, width: w, height: bh, class: cfg.target && v >= cfg.target ? "hl" : "bar" }));
        g.appendChild(S("text", { x: x + w / 2, y: H - 10, "text-anchor": "middle", class: "dim" }, months[i]));
        g.appendChild(S("text", { x: x + w / 2, y: H - 29 - bh, "text-anchor": "middle" }, F(v, 4)));
      });
      if (cfg.target) { var ty = H - 25 - cfg.target / mx * (H - 50); g.appendChild(S("line", { x1: 36, x2: W - 6, y1: ty, y2: ty, class: "dash" })); g.appendChild(S("text", { x: W - 8, y: ty - 4, "text-anchor": "end", class: "dim" }, "target " + cfg.target)); }
      g.appendChild(S("line", { x1: 36, x2: W - 6, y1: H - 25, y2: H - 25, class: "ax" }));
      out.append(g, LT.table(["region", "revenue", "share"], Object.keys(byR).sort().map(function (k) { return [k, F(byR[k], 6), (byR[k] / rev * 100).toFixed(1) + "%"]; }), { caption: "Revenue by region for the current slicers" }));
    }
    el.append(LT.row(LT.field("Region", rs), LT.field("Product", ps)), out,
      LT.note("This is what a slicer does in Power BI, a filter in Tableau or a filter control in Looker: every card, chart and table is recalculated from the filtered rows."));
    draw();
  });

  /* ===== ROC and threshold ===== */
  core.roc = function (sc) {
    var P = sc.filter(function (s) { return s[1] === 1; }).length, N = sc.length - P, thr = sc.map(function (s) { return s[0]; }).concat([Infinity]).sort(function (a, b) { return b - a; });
    var pts = [], seen = {};
    thr.forEach(function (t) { if (seen[t]) return; seen[t] = 1; var tp = 0, fp = 0; sc.forEach(function (s) { if (s[0] >= t) { if (s[1]) tp++; else fp++; } }); pts.push([fp / N, tp / P]); });
    var auc = 0, pairs = 0; sc.forEach(function (a) { if (!a[1]) return; sc.forEach(function (b) { if (b[1]) return; pairs++; auc += a[0] > b[0] ? 1 : a[0] === b[0] ? 0.5 : 0; }); });
    return { pts: pts, auc: auc / pairs, P: P, N: N };
  };
  LT.register("ds-roc", function (el, cfg) {
    var sc = cfg.scores, t = cfg.thr || 0.5, R = core.roc(sc), out = h("div");
    function draw() {
      out.innerHTML = "";
      var tp = 0, fp = 0, fn = 0, tn = 0;
      sc.forEach(function (s) { var p = s[0] >= t; if (p && s[1]) tp++; else if (p) fp++; else if (s[1]) fn++; else tn++; });
      var tpr = tp / R.P, fpr = fp / R.N;
      var ch = LT.chart([{ name: "ROC curve, AUC " + F(R.auc, 3), pts: R.pts }, { name: "random guess", pts: [[0, 0], [1, 1]], cls: "s2" }, { name: "this threshold", pts: [[fpr, tpr]], dots: true, noline: true, cls: "s1", r: 6 }],
        { xl: "false positive rate", yl: "true positive rate", xr: [0, 1], yr: [0, 1], w: 420, h: 300, label: "ROC curve with the current threshold" });
      out.append(h("div.lt-split", ch, h("div", LT.table(["", "predicted +", "predicted -"], [["actual +", "<b class='lt-good'>TP " + tp + "</b>", "<b class='lt-badc'>FN " + fn + "</b>"], ["actual -", "<b class='lt-badc'>FP " + fp + "</b>", "<b class='lt-good'>TN " + tn + "</b>"]], { caption: "Confusion matrix at threshold " + F(t, 3) }),
        LT.stats([["accuracy", F((tp + tn) / sc.length, 3)], ["precision", tp + fp ? F(tp / (tp + fp), 3) : "none predicted +"], ["recall (TPR)", F(tpr, 3)], ["FPR", F(fpr, 3)]]))),
        LT.note("Lower the threshold and you catch more positives (recall up) but raise more false alarms (FPR up). The AUC does not depend on the threshold: it is the chance a random positive scores higher than a random negative."));
    }
    el.append(LT.slider("Threshold", 0, 1, 0.01, t, function (v) { t = v; draw(); }, function (v) { return v.toFixed(2); }), out);
    draw();
  });

  /* ===== k-fold cross validation ===== */
  core.stump = function (train) {
    var xs = train.map(function (p) { return p[0]; }).sort(function (a, b) { return a - b; }), best = { acc: -1 };
    for (var i = 0; i <= xs.length; i++) {
      var cut = i === 0 ? xs[0] - 1 : i === xs.length ? xs[xs.length - 1] + 1 : (xs[i - 1] + xs[i]) / 2;
      var c = train.filter(function (p) { return (p[0] > cut ? 1 : 0) === p[1]; }).length;
      if (c > best.acc) best = { acc: c, cut: cut };
    }
    return best.cut;
  };
  core.kfold = function (pts, k) {
    var folds = [];
    for (var f = 0; f < k; f++) {
      var test = [], train = [];
      pts.forEach(function (p, i) { (i % k === f ? test : train).push(p); });
      var cut = core.stump(train), ok = test.filter(function (p) { return (p[0] > cut ? 1 : 0) === p[1]; }).length;
      folds.push({ cut: cut, acc: ok / test.length, n: test.length });
    }
    return folds;
  };
  LT.register("ds-kfold", function (el, cfg) {
    var base = cfg.pts, pts = base.slice(), k = cfg.k || 5, out = h("div"), ex = h("div.lt-explain"), P, folds = [], seed = 1;
    function go() { folds = core.kfold(pts, k); P.reset(k + 1); }
    function render(s) {
      out.innerHTML = "";
      var grid = h("div.ds-folds");
      for (var f = 0; f < k; f++) {
        var row = h("div" + (f === s - 1 ? ".on" : ""), { style: { gridTemplateColumns: "3.2rem repeat(" + pts.length + ",1fr) 3.5rem" } });
        row.appendChild(h("b", "fold " + (f + 1)));
        for (var i = 0; i < pts.length; i++) row.appendChild(h("i" + (i % k === f ? ".te" : ""), { title: "x = " + pts[i][0] + ", class " + pts[i][1] }));
        row.appendChild(h("b", f < s ? F(folds[f].acc * 100, 1) + "%" : ""));
        grid.appendChild(row);
      }
      out.append(grid, h("div.ds-key", h("span", { style: { "--c": "color-mix(in srgb,var(--teal) 45%,transparent)" } }, "training rows"), h("span", { style: { "--c": "var(--rose)" } }, "test rows")));
      if (s === 0) { ex.textContent = pts.length + " rows are split into " + k + " folds. Each fold is the test set once, while the model learns from the others. The model here is a one-split rule: class 1 when x is above a learned cut."; return; }
      if (s <= k) { var fo = folds[s - 1]; ex.textContent = "Fold " + s + ": learn the cut from " + (pts.length - fo.n) + " training rows (cut = " + F(fo.cut, 4) + "), test on the other " + fo.n + " rows: accuracy " + F(fo.acc * 100, 3) + "%."; }
      if (s === k) { var accs = folds.map(function (x) { return x.acc; }); ex.textContent += " Mean over the folds: " + F(mean(accs) * 100, 3) + "%, standard deviation " + F(sd(accs, 0) * 100, 3) + " points."; }
    }
    P = LT.player({ frames: 1, render: render, ms: 900 });
    el.append(LT.slider("k (number of folds)", 2, 10, 1, k, function (v) { k = v; go(); }), h("div.lt-acts", LT.btn("Shuffle rows", function () { pts = LT.shuffle(base, LT.rng(++seed * 97)); go(); }), LT.btn("Original order", function () { pts = base.slice(); go(); })), P.el, out, ex);
    go();
  });

  /* ===== multi-GPU ===== */
  core.gpipe = function (p, m) { var T = 2 * (m + p - 1); return { time: T, busy: 2 * m, bubble: (p - 1) / (m + p - 1) }; };
  LT.register("ds-gpu", function (el, cfg) {
    var mode = cfg.mode || "pipeline", p = cfg.p || 4, m = cfg.m || 4, params = cfg.params || 7, mem = cfg.mem || 80, out = h("div"), ctrl = h("div");
    var sel = LT.select([["pipeline", "Pipeline schedule"], ["memory", "Memory per GPU"]], mode, function () { mode = sel.value; layout(); }, "View");
    function layout() {
      ctrl.innerHTML = "";
      if (mode === "pipeline") ctrl.append(LT.slider("GPUs (pipeline stages)", 1, 8, 1, p, function (v) { p = v; draw(); }), LT.slider("Micro-batches", 1, 16, 1, m, function (v) { m = v; draw(); }));
      else ctrl.append(LT.slider("Model size (billion parameters)", 1, 70, 1, params, function (v) { params = v; draw(); }), LT.slider("GPUs", 1, 16, 1, p, function (v) { p = v; draw(); }),
        LT.field("Memory of one GPU", LT.select([["24", "24 GB"], ["40", "40 GB"], ["80", "80 GB"]], String(mem), function (e) { mem = +e.target.value; draw(); }, "GPU memory")));
      draw();
    }
    function draw() {
      out.innerHTML = "";
      if (mode === "pipeline") {
        var r = core.gpipe(p, m), u = Math.min(28, 480 / r.time), W = 60 + r.time * u, H = 20 + p * 26, g = S("svg", { viewBox: "0 0 " + W + " " + H, class: "ds-svg", role: "img", "aria-label": "Pipeline schedule" });
        for (var s = 0; s < p; s++) {
          g.appendChild(S("text", { x: 2, y: 30 + s * 26, class: "dim" }, "GPU " + s));
          for (var i = 0; i < m; i++) {
            var tf = i + s, tb = (m + p - 1) + i + (p - 1 - s);
            g.appendChild(S("rect", { x: 56 + tf * u, y: 16 + s * 26, width: u - 1, height: 20, class: "bar" }));
            g.appendChild(S("rect", { x: 56 + tb * u, y: 16 + s * 26, width: u - 1, height: 20, class: "bar2" }));
            if (u > 16) { g.appendChild(S("text", { x: 56 + tf * u + u / 2, y: 30 + s * 26, "text-anchor": "middle" }, "F" + (i + 1))); g.appendChild(S("text", { x: 56 + tb * u + u / 2, y: 30 + s * 26, "text-anchor": "middle" }, "B" + (i + 1))); }
          }
        }
        out.append(h("div.ds-gantt", g), LT.stats([["time for one batch", r.time + " slots"], ["busy slots per GPU", r.busy], ["idle (bubble)", F(r.bubble * 100, 1) + "%"]]),
          LT.note("Each GPU holds a slice of the layers. Each forward pass (F) and backward pass (B) of a micro-batch takes one time slot, as in the lab. The idle share is (GPUs - 1) / (micro-batches + GPUs - 1), so more micro-batches shrink the bubble."));
      } else {
        var full = params * 16, split = full / p;
        var rows = [["Data parallel (copy on every GPU)", F(full, 4), full <= mem], ["Tensor or pipeline parallel (split " + p + " ways)", F(split, 4), split <= mem]];
        out.append(LT.table(["strategy", "GB per GPU", "fits?"], rows.map(function (r) { return [r[0], r[1], r[2] ? "<b class='lt-good'>yes</b>" : "<b class='lt-badc'>no</b>"]; }), { caption: "Weights, gradients and Adam state take about 16 bytes per parameter (activations not counted)" }),
          LT.note(full <= mem ? "The whole model fits on one GPU, so data parallelism is the simple choice: each GPU trains on different data and they average gradients." : split <= mem ? "One GPU cannot hold the model, but splitting it across " + p + " GPUs can. That is why model, tensor and pipeline parallelism exist." : "Even split " + p + " ways it does not fit. Add GPUs, or combine splitting with other memory savings."));
      }
    }
    el.append(LT.field("View", sel), ctrl, out);
    layout();
  });

  /* ===== Simpson's paradox ===== */
  core.simpson = function (v) {
    var r = function (s, n) { return n ? s / n : 0; };
    var a1 = r(v[0], v[1]), a2 = r(v[2], v[3]), b1 = r(v[4], v[5]), b2 = r(v[6], v[7]), A = r(v[0] + v[2], v[1] + v[3]), B = r(v[4] + v[6], v[5] + v[7]);
    var groupWin = a1 > b1 && a2 > b2 ? "A" : a1 < b1 && a2 < b2 ? "B" : null, pooled = A > B ? "A" : A < B ? "B" : null;
    return { a1: a1, a2: a2, b1: b1, b2: b2, A: A, B: B, paradox: !!(groupWin && pooled && groupWin !== pooled), groupWin: groupWin, pooled: pooled };
  };
  LT.register("ds-simpson", function (el, cfg) {
    var g = cfg.groups || ["group 1", "group 2"], presets = cfg.presets, cur = presets[0].v.slice(), ins = [], out = h("div"), err = LT.err();
    var grid = h("div.lt-tw"), tbl = h("table.lt-tbl", h("thead", h("tr", h("th", ""), h("th", "A successes"), h("th", "A total"), h("th", "B successes"), h("th", "B total"))));
    var body = h("tbody");
    g.forEach(function (name, gi) {
      var tr = h("tr", h("td", name));
      [0, 1, 4, 5].forEach(function (o) { var idx = o + gi * 2, inp = LT.input(cur[idx], { type: "number", size: 5, min: 0, label: name + " value", on: read }); ins[idx] = inp; tr.appendChild(h("td", inp)); });
      body.appendChild(tr);
    });
    tbl.appendChild(body); grid.appendChild(tbl);
    function read() { ins.forEach(function (inp, i) { cur[i] = +inp.value; }); draw(); }
    function draw() {
      err.textContent = ""; out.innerHTML = "";
      if (cur.some(function (v) { return !isFinite(v) || v < 0; }) || cur[0] > cur[1] || cur[2] > cur[3] || cur[4] > cur[5] || cur[6] > cur[7] || !cur[1] || !cur[3] || !cur[5] || !cur[7]) { err.textContent = "Each total must be above 0 and at least as big as its successes."; return; }
      var r = core.simpson(cur), P = function (x) { return F(x * 100, 1) + "%"; };
      out.append(LT.table(["", "A", "B", "better"], [[g[0], P(r.a1), P(r.b1), r.a1 > r.b1 ? "A" : r.a1 < r.b1 ? "B" : "tie"], [g[1], P(r.a2), P(r.b2), r.a2 > r.b2 ? "A" : r.a2 < r.b2 ? "B" : "tie"], ["<b>all together</b>", "<b>" + P(r.A) + "</b>", "<b>" + P(r.B) + "</b>", "<b>" + (r.pooled || "tie") + "</b>"]], { caption: "Success rates" }),
        h("p.ds-flag." + (r.paradox ? "bad" : "ok"), r.paradox ? "Simpson's paradox: " + r.groupWin + " wins in every group but " + r.pooled + " wins when the groups are pooled, because the groups are of different sizes for A and B." : "No reversal here: the pooled result agrees with the groups (or the groups disagree with each other)."),
        LT.note("A gets " + F(cur[3] / (cur[1] + cur[3]) * 100, 3) + "% of its cases from " + g[1] + ", B gets " + F(cur[7] / (cur[5] + cur[7]) * 100, 3) + "%."));
    }
    el.append(h("div.lt-acts", presets.map(function (p) { return LT.btn(p.t, function () { cur = p.v.slice(); ins.forEach(function (inp, i) { inp.value = cur[i]; }); draw(); }); })), grid, err, out);
    draw();
  });

  /* ===== spurious correlation of trends ===== */
  core.corr = function (a, b) { var ma = mean(a), mb = mean(b), sab = 0, saa = 0, sbb = 0; a.forEach(function (x, i) { sab += (x - ma) * (b[i] - mb); saa += (x - ma) * (x - ma); sbb += (b[i] - mb) * (b[i] - mb); }); return sab / Math.sqrt(saa * sbb); };
  LT.register("ds-spur", function (el, cfg) {
    var rng = LT.rng(cfg.seed || 11), n = cfg.n || 250, tally = { pairs: 0, lev: 0, ch: 0 }, out = h("div"), tl = h("div");
    function gauss() { var u = 1 - rng(), v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    function pair(show) {
      var da = [], db = [], wa = [0], wb = [0];
      for (var i = 0; i < n; i++) { da.push(gauss()); db.push(gauss()); wa.push(wa[i] + da[i]); wb.push(wb[i] + db[i]); }
      var rl = core.corr(wa, wb), rc = core.corr(da, db);
      tally.pairs++; if (Math.abs(rl) > 0.5) tally.lev++; if (Math.abs(rc) > 0.5) tally.ch++;
      if (show) {
        out.innerHTML = "";
        out.append(LT.chart([{ name: "series A", pts: wa.map(function (v, i) { return [i, v]; }) }, { name: "series B", pts: wb.map(function (v, i) { return [i, v]; }), cls: "s1" }], { xl: "day", yl: "value", label: "Two independent random walks" }),
          LT.stats([["correlation of the values", F(rl, 3)], ["correlation of the daily changes", F(rc, 3)]]));
      }
    }
    function showT() { tl.innerHTML = ""; tl.append(LT.stats([["pairs made", tally.pairs], ["|r| > 0.5 for values", tally.lev + " (" + F(tally.lev / tally.pairs * 100, 3) + "%)"], ["|r| > 0.5 for changes", tally.ch]])); }
    el.append(h("div.lt-acts", LT.btn("New pair", function () { pair(true); showT(); }, "primary"), LT.btn("Make 200 more pairs", function () { for (var i = 0; i < 200; i++) pair(false); showT(); })), out, tl,
      LT.note("The two series are generated completely separately, so neither causes the other. Trends make unrelated series look related; their day to day changes do not."));
    pair(true); showT();
  });

  /* ===== metrics in plain words ===== */
  LT.register("ds-plain", function (el, cfg) {
    var v = (cfg.cm || [61, 3, 1, 106]).slice(), names = cfg.names || ["patients", "had cancer", "flagged"], ins = [], err = LT.err(), out = h("div");
    var labels = ["Found (TP)", "Missed (FN)", "False alarms (FP)", "Correct all-clear (TN)"];
    var row = h("div.lt-row"); labels.forEach(function (l, i) { var inp = LT.input(v[i], { type: "number", size: 5, min: 0, label: l, on: draw }); ins.push(inp); row.appendChild(LT.field(l, inp)); });
    function draw() {
      err.textContent = ""; out.innerHTML = "";
      v = ins.map(function (i) { return +i.value; });
      if (v.some(function (x) { return !isFinite(x) || x < 0 || Math.floor(x) !== x; }) || v[0] + v[1] === 0 || v[0] + v[2] === 0) { err.textContent = "Use whole numbers, with at least one real positive and at least one flagged case."; return; }
      var tp = v[0], fn = v[1], fp = v[2], tn = v[3], N = tp + fn + fp + tn;
      out.append(LT.stats([["recall", F(tp / (tp + fn), 3)], ["precision", F(tp / (tp + fp), 3)], ["accuracy", F((tp + tn) / N, 3)]]),
        h("div.lt-out", h("p", "Out of " + N + " " + names[0] + ", " + (tp + fn) + " " + names[1] + ", and the model found " + tp + " of them; " + fn + " were missed."),
          h("p", "Of the " + (tp + fp) + " " + names[0] + " it " + names[2] + ", " + tp + " really " + names[1].replace(/^had /, "had ").replace(/^were /, "were ") + "."),
          h("p", "Overall it was right for " + (tp + tn) + " of " + N + " " + names[0] + " (" + F((tp + tn) / N * 100, 3) + "%).")),
        LT.note("Each metric becomes a count of people. Recall is 'found X of Y', precision is 'X of the Y it flagged were real'."));
    }
    el.append(row, err, out);
    draw();
  });
})();
