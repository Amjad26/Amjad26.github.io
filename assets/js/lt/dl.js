/* dl.js: interactive tools for the Deep Learning labs (activations, parameter counts, layer shapes, batch normalisation, dropout, augmentation, padding, LSTM steps). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt;
  LT.css("dl", [
    ".dl-mask{display:flex;flex-wrap:wrap;gap:5px;margin:.4rem 0}.dl-mask span{width:2.6rem;text-align:center;font:.78rem var(--mono);border:1px solid var(--line);border-radius:6px;padding:.2rem 0}",
    ".dl-mask span.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}.dl-mask span.off{opacity:.45;text-decoration:line-through}",
    ".dl-imgs{display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start}.dl-imgs figure{margin:0;text-align:center;font-size:.8rem;color:var(--paper-dim)}",
    ".dl-imgs svg{width:150px;height:150px;border:1px solid var(--line);border-radius:6px;display:block}",
    ".dl-pad td.p{opacity:.45}"
  ].join(""));
  function nums(s) { return String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number); }
  var core = LT.dlCore = {};

  /* ===== activations ===== */
  var ACT = {
    sigmoid: { f: function (x) { return 1 / (1 + Math.exp(-x)); }, d: function (x) { var s = 1 / (1 + Math.exp(-x)); return s * (1 - s); }, note: "Output between 0 and 1. The slope is never more than 0.25, so gradients shrink when many sigmoid layers are stacked." },
    tanh: { f: Math.tanh, d: function (x) { var t = Math.tanh(x); return 1 - t * t; }, note: "Output between -1 and 1 and centred on 0. The slope is at most 1, but it still flattens for large inputs." },
    relu: { f: function (x) { return Math.max(0, x); }, d: function (x) { return x > 0 ? 1 : 0; }, note: "Zero for negative inputs, the input itself otherwise. The slope is 1 for every positive input, so gradients pass through deep networks." },
    "leaky relu": { f: function (x) { return x > 0 ? x : 0.2 * x; }, d: function (x) { return x > 0 ? 1 : 0.2; }, note: "Like ReLU but negative inputs keep a small slope (0.2 here), so a unit never stops learning completely. The GAN in Lab 15 uses it." },
    elu: { f: function (x) { return x > 0 ? x : Math.exp(x) - 1; }, d: function (x) { return x > 0 ? 1 : Math.exp(x); }, note: "Like ReLU for positive inputs and a smooth curve down to -1 for negative ones." }
  };
  core.act = ACT;
  LT.register("dl-act", function (el, cfg) {
    var name = cfg.act || "sigmoid", x = cfg.x == null ? 1 : cfg.x, depth = cfg.depth || 5;
    var sel = LT.select(Object.keys(ACT), name, function () { name = sel.value; draw(); }, "Activation");
    var box = h("div"), st = h("div"), nt = h("div");
    function draw() {
      var A = ACT[name], f = [], d = [];
      for (var i = -60; i <= 60; i++) { var v = i / 10; f.push([v, A.f(v)]); d.push([v, A.d(v)]); }
      box.innerHTML = "";
      box.append(LT.chart([{ name: name + "(x)", pts: f }, { name: "slope (derivative)", pts: d }, { pts: [[x, A.f(x)]], noline: true, dots: true, r: 5 }], { xl: "input x", marks: [x], label: name + " and its derivative" }));
      var g = A.d(x), maxd = Math.max.apply(null, d.map(function (p) { return p[1]; }));
      st.innerHTML = "";
      st.append(LT.stats([["f(x)", F(A.f(x), 4)], ["slope at x", F(g, 4)], ["largest slope", F(maxd, 4)], ["largest slope after " + depth + " layers", F(Math.pow(maxd, depth), 6)]]));
      nt.innerHTML = ""; nt.append(LT.note(A.note));
    }
    el.append(LT.row(LT.field("Activation", sel)), LT.slider("Input x", -6, 6, 0.1, x, function (v) { x = v; draw(); }, function (v) { return v.toFixed(1); }),
      LT.slider("Layers stacked", 1, 20, 1, depth, function (v) { depth = v; draw(); }), box, st, nt);
    draw();
  });

  /* ===== dense parameter counter ===== */
  core.dense = function (sizes) {
    var rows = [], tot = 0;
    for (var i = 1; i < sizes.length; i++) { var w = sizes[i - 1] * sizes[i], b = sizes[i]; tot += w + b; rows.push([i, sizes[i - 1] + " to " + sizes[i], w, b, w + b]); }
    return { rows: rows, total: tot };
  };
  LT.register("dl-params", function (el, cfg) {
    var inp = LT.input(cfg.sizes || "4 16 8 3", { size: 28, label: "Layer sizes", on: run }), err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var s = nums(inp.value);
      if (s.length < 2 || s.some(function (v) { return !(v >= 1) || v % 1; })) { err.textContent = "Type at least two whole numbers: the input size, then the units in each Dense layer."; return; }
      var r = core.dense(s);
      out.append(LT.table(["layer", "connects", "weights", "biases", "parameters"], r.rows.map(function (x) { return [x[0], x[1], x[2].toLocaleString("en"), x[3].toLocaleString("en"), x[4].toLocaleString("en")]; }), { caption: "Each Dense layer has inputs x units weights and one bias per unit." }),
        LT.stats([["total parameters", r.total.toLocaleString("en")]]));
    }
    el.append(LT.field("Input size, then the units in each layer", inp, "For example 784 128 10 is MNIST with one hidden layer."), err, out);
    run();
  });

  /* ===== layer shapes and parameters ===== */
  function shp(s) { return "(" + s.join(", ") + ")"; }
  core.layers = function (text) {
    var shape = null, rows = [], tr = 0, nt = 0;
    var lines = String(text).split("\n");
    for (var li = 0; li < lines.length; li++) {
      var raw = lines[li].replace(/#.*/, "").trim(); if (!raw) continue;
      var t = raw.toLowerCase().split(/\s+/), op = t[0], bi = false;
      if (op === "bi") { bi = true; t.shift(); op = t[0]; }
      var flag = function (f) { return t.indexOf(f) >= 0; };
      var num = t.slice(1).filter(function (x) { return /^-?\d+(\.\d+)?$/.test(x); }).map(Number);
      var sIdx = t.indexOf("stride"), stride = sIdx >= 0 ? +t[sIdx + 1] : 1;
      if (sIdx >= 0) num = num.slice(0, num.length - 1);
      var p = 0, pn = 0, ns, name = raw;
      function err(m) { throw new Error("Line " + (li + 1) + " (" + raw + "): " + m); }
      if (op !== "input" && !shape) err("start with an input line, for example: input 28 28 1");
      if (op === "input") { if (!num.length) err("give the input size"); ns = num; }
      else if (op === "conv" || op === "convt") {
        if (shape.length !== 3) err("needs a 3-D input (height, width, channels)");
        var f = num[0], k = num[1] || 3, same = flag("same"), cin = shape[2];
        if (!f) err("give the number of filters and the kernel size");
        p = k * k * cin * f + (flag("nobias") ? 0 : f);
        if (op === "conv") ns = same ? [Math.ceil(shape[0] / stride), Math.ceil(shape[1] / stride), f] : [Math.floor((shape[0] - k) / stride) + 1, Math.floor((shape[1] - k) / stride) + 1, f];
        else ns = same ? [shape[0] * stride, shape[1] * stride, f] : [(shape[0] - 1) * stride + k, (shape[1] - 1) * stride + k, f];
        if (ns[0] < 1 || ns[1] < 1) err("the kernel is bigger than the image");
      } else if (op === "pool" || op === "maxpool" || op === "avgpool") {
        if (shape.length !== 3) err("needs a 3-D input");
        var q = num[0] || 2;
        ns = flag("same") ? [Math.ceil(shape[0] / q), Math.ceil(shape[1] / q), shape[2]] : [Math.floor(shape[0] / q), Math.floor(shape[1] / q), shape[2]];
      } else if (op === "upsample") { var u = num[0] || 2; ns = [shape[0] * u, shape[1] * u, shape[2]]; }
      else if (op === "flatten") ns = [shape.reduce(function (a, b) { return a * b; }, 1)];
      else if (op === "gap") { if (shape.length !== 3) err("needs a 3-D input"); ns = [shape[2]]; }
      else if (op === "dense") {
        if (!num[0]) err("give the number of units");
        var inF = shape[shape.length - 1]; p = inF * num[0] + (flag("nobias") ? 0 : num[0]); ns = shape.slice(0, -1).concat([num[0]]);
      } else if (op === "bn") { var c = shape[shape.length - 1]; p = 2 * c; pn = 2 * c; ns = shape; }
      else if (op === "dropout" || op === "act" || op === "relu" || op === "leakyrelu") ns = shape;
      else if (op === "reshape") { var a = num.reduce(function (x, y) { return x * y; }, 1), b = shape.reduce(function (x, y) { return x * y; }, 1); if (a !== b) err("reshape needs " + b + " numbers in all, not " + a); ns = num; }
      else if (op === "embedding") { if (shape.length !== 1) err("needs a sequence of word ids, for example: input 200"); p = num[0] * num[1]; ns = [shape[0], num[1]]; }
      else if (op === "rnn" || op === "lstm" || op === "gru") {
        if (shape.length !== 2) err("needs a sequence (time steps, features); put an embedding first");
        var n = num[0], fi = shape[1], g = op === "rnn" ? 1 : op === "lstm" ? 4 : 3;
        p = op === "gru" ? 3 * n * (fi + n + 2) : g * n * (fi + n + 1);
        var outU = bi ? 2 * n : n; if (bi) p *= 2;
        ns = flag("seq") ? [shape[0], outU] : [outU];
      } else err("unknown layer. Use input, conv, convt, pool, avgpool, upsample, flatten, gap, dense, bn, dropout, reshape, embedding, rnn, lstm, gru or bi lstm");
      tr += p; nt += pn;
      rows.push({ name: name, shape: ns, params: p + pn });
      shape = ns;
    }
    return { rows: rows, trainable: tr, nontrainable: nt, total: tr + nt };
  };
  var PRESETS = {
    "LeNet-5 (Lab 11)": "input 28 28 1\nconv 6 5 same\navgpool 2\nconv 16 5\navgpool 2\nflatten\ndense 120\ndense 84\ndense 10",
    "Two-layer CNN (Lab 5)": "input 28 28 1\nconv 32 3\npool 2\nconv 64 3\npool 2\nflatten\ndense 64\ndense 10",
    "VGG16 convolution base (Lab 12)": "input 150 150 3\nconv 64 3 same\nconv 64 3 same\npool 2\nconv 128 3 same\nconv 128 3 same\npool 2\nconv 256 3 same\nconv 256 3 same\nconv 256 3 same\npool 2\nconv 512 3 same\nconv 512 3 same\nconv 512 3 same\npool 2\nconv 512 3 same\nconv 512 3 same\nconv 512 3 same\npool 2",
    "VGG19 convolution base (Lab 12)": "input 150 150 3\nconv 64 3 same\nconv 64 3 same\npool 2\nconv 128 3 same\nconv 128 3 same\npool 2\nconv 256 3 same\nconv 256 3 same\nconv 256 3 same\nconv 256 3 same\npool 2\nconv 512 3 same\nconv 512 3 same\nconv 512 3 same\nconv 512 3 same\npool 2\nconv 512 3 same\nconv 512 3 same\nconv 512 3 same\nconv 512 3 same\npool 2",
    "RNN for reviews (Lab 13)": "input 200\nembedding 10000 32\nrnn 32\ndense 1",
    "Bidirectional LSTM (Lab 14)": "input 200\nembedding 10000 64\nbi lstm 32\ndense 1",
    "GAN generator (Lab 15)": "input 100\ndense 6272 nobias\nbn\nreshape 7 7 128\nconvt 64 5 same stride 2 nobias\nbn\nconvt 1 5 same stride 2",
    "GAN discriminator (Lab 15)": "input 28 28 1\nconv 64 5 same stride 2\ndropout 0.3\nconv 128 5 same stride 2\ndropout 0.3\nflatten\ndense 1",
    "Denoising autoencoder (Lab 16)": "input 28 28 1\nconv 32 3 same\npool 2 same\nconv 16 3 same\npool 2 same\nconvt 16 3 same stride 2\nconvt 32 3 same stride 2\nconv 1 3 same"
  };
  core.presets = PRESETS;
  LT.register("dl-shapes", function (el, cfg) {
    var names = (cfg.presets || Object.keys(PRESETS)).filter(function (n) { return PRESETS[n]; });
    var ta = h("textarea.lt-mono", { rows: 9, "aria-label": "Layers" });
    ta.value = cfg.spec || PRESETS[cfg.preset || names[0]] || "";
    var sel = LT.select([["", "Load a model"]].concat(names.map(function (n) { return [n, n]; })), "", function () { if (sel.value) { ta.value = PRESETS[sel.value]; run(); } }, "Model");
    var err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      try {
        var r = core.layers(ta.value);
        out.append(LT.table(["layer", "output shape", "parameters"], r.rows.map(function (x) { return [LT.esc(x.name), shp(x.shape), x.params.toLocaleString("en")]; }), { caption: "Shapes leave out the batch size, as Keras shows it with None." }),
          LT.stats([["total", r.total.toLocaleString("en")], ["trainable", r.trainable.toLocaleString("en")], ["non-trainable", r.nontrainable.toLocaleString("en")]]));
      } catch (e) { err.textContent = e.message; }
    }
    ta.addEventListener("input", run);
    el.append(LT.row(LT.field("Model", sel)), LT.field("One layer per line", ta, "conv F K [same] [stride S], convt, pool K, avgpool K, flatten, dense N, bn, dropout R, reshape, embedding V D, rnn / lstm / gru N [seq], bi lstm N. Add nobias to drop the bias."), err, out);
    run();
  });

  /* ===== batch normalisation ===== */
  core.bn = function (a, gamma, beta, eps) {
    var n = a.length, m = a.reduce(function (p, v) { return p + v; }, 0) / n;
    var v = a.reduce(function (p, x) { return p + (x - m) * (x - m); }, 0) / n, sd = Math.sqrt(v + eps);
    return { mean: m, variance: v, xhat: a.map(function (x) { return (x - m) / sd; }), y: a.map(function (x) { return gamma * (x - m) / sd + beta; }) };
  };
  LT.register("dl-bn", function (el, cfg) {
    var g = cfg.gamma == null ? 1 : cfg.gamma, b = cfg.beta || 0;
    var inp = LT.input(cfg.data || "12 30 7 21 45 3 18 24", { size: 34, label: "Batch values", on: run }), err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var a = nums(inp.value);
      if (a.length < 2 || a.some(function (v) { return !isFinite(v); })) { err.textContent = "Type at least two numbers: one feature's value for each sample in the batch."; return; }
      var r = core.bn(a, g, b, 0.001);
      out.append(LT.stats([["batch mean", F(r.mean, 4)], ["batch variance", F(r.variance, 4)]]),
        LT.table(["x", "x hat = (x - mean) / sqrt(var + 0.001)", "y = gamma x hat + beta"], a.map(function (x, i) { return [F(x, 4), F(r.xhat[i], 4), F(r.y[i], 4)]; }), { caption: "Keras uses epsilon = 0.001. During training the layer also keeps a moving mean and variance for use at test time." }));
    }
    el.append(LT.field("One feature across a batch", inp), LT.slider("gamma (scale, learned)", 0, 3, 0.1, g, function (v) { g = v; run(); }, function (v) { return v.toFixed(1); }),
      LT.slider("beta (shift, learned)", -3, 3, 0.1, b, function (v) { b = v; run(); }, function (v) { return v.toFixed(1); }), err, out);
    run();
  });

  /* ===== dropout ===== */
  core.dropMask = function (n, rate, seed) { var r = LT.rng(seed); var m = []; for (var i = 0; i < n; i++) m.push(r() >= rate); return m; };
  LT.register("dl-dropout", function (el, cfg) {
    var rate = cfg.rate == null ? 0.5 : cfg.rate, n = cfg.n || 20, seed = 1, train = true;
    var vals = []; var rr = LT.rng(7); for (var i = 0; i < n; i++) vals.push(Math.round(rr() * 20) / 10);
    var box = h("div"), st = h("div");
    var mode = LT.select([["train", "Training (fit)"], ["test", "Testing (predict)"]], "train", function () { train = mode.value === "train"; draw(); }, "Mode");
    function draw() {
      var m = core.dropMask(n, rate, seed), kept = 0, sIn = 0, sOut = 0;
      box.innerHTML = "";
      var wrap = h("div.dl-mask");
      vals.forEach(function (v, i) {
        var on = !train || m[i], o = train ? (m[i] ? v / (1 - rate) : 0) : v;
        if (on) kept++; sIn += v; sOut += o;
        wrap.append(h("span" + (on ? ".on" : ".off"), { title: "unit " + (i + 1) }, F(o, 2)));
      });
      box.append(wrap);
      st.innerHTML = "";
      st.append(LT.stats([["units kept", kept + " of " + n], ["sum before", F(sIn, 3)], ["sum after", F(sOut, 3)], ["scale on kept units", train ? F(1 / (1 - rate), 3) : "1 (no dropout)"]]));
    }
    el.append(LT.row(LT.field("Mode", mode), LT.btn("New random mask", function () { seed++; draw(); })),
      LT.slider("Dropout rate", 0, 0.9, 0.05, rate, function (v) { rate = v; draw(); }, function (v) { return v.toFixed(2); }), box, st,
      LT.note("Keras uses inverted dropout: during training the kept units are divided by (1 - rate), so the expected sum stays the same and nothing changes at test time."));
    draw();
  });

  /* ===== augmentation on a small picture ===== */
  var PIC = ["............", "....####....", "...######...", "..##....##..", "..##....##..", "........##..", ".......##...", "......##....", ".....##.....", "....##......", "...########.", "............"];
  core.augment = function (img, o) {
    var N = img.length, c = (N - 1) / 2, out = [], ang = (o.rot || 0) * Math.PI / 180, z = o.zoom || 1;
    for (var y = 0; y < N; y++) {
      var row = [];
      for (var x = 0; x < N; x++) {
        var dx = x - c - (o.dx || 0), dy = y - c - (o.dy || 0);
        var sx = (Math.cos(ang) * dx + Math.sin(ang) * dy) / z, sy = (-Math.sin(ang) * dx + Math.cos(ang) * dy) / z;
        var px = Math.round(sx + c), py = Math.round(sy + c);
        if (o.flip) px = N - 1 - px;
        var v = px >= 0 && py >= 0 && px < N && py < N ? img[py][px] : (o.fill === "nearest" ? img[Math.min(N - 1, Math.max(0, py))][Math.min(N - 1, Math.max(0, px))] : 0);
        v = v * (o.bright || 1) + (o.noise ? o.noise[y * N + x] : 0);
        row.push(Math.max(0, Math.min(1, v)));
      }
      out.push(row);
    }
    return out;
  };
  function drawImg(img, cap) {
    var N = img.length, s = LT.svg("svg", { viewBox: "0 0 " + N + " " + N, role: "img", "aria-label": cap, "shape-rendering": "crispEdges" });
    img.forEach(function (r, y) { r.forEach(function (v, x) { var g = Math.round(255 * v); s.appendChild(LT.svg("rect", { x: x, y: y, width: 1, height: 1, fill: "rgb(" + g + "," + g + "," + g + ")" })); }); });
    return h("figure", s, h("figcaption", cap));
  }
  LT.register("dl-aug", function (el, cfg) {
    var img = PIC.map(function (r) { return r.split("").map(function (ch) { return ch === "#" ? 0.9 : 0.05; }); });
    var o = { rot: 0, dx: 0, dy: 0, zoom: 1, bright: 1, flip: false, fill: cfg.fill || "constant" }, seed = 1, noiseAmt = 0;
    var box = h("div.dl-imgs"), sl = {};
    function draw() {
      var nz = null;
      if (noiseAmt) { var r = LT.rng(seed + 99); nz = []; for (var i = 0; i < 144; i++) nz.push((r() * 2 - 1) * noiseAmt); }
      o.noise = nz;
      box.innerHTML = "";
      box.append(drawImg(img, "original"), drawImg(core.augment(img, o), "augmented"));
    }
    function S(key, label, a, b, st, fmt) { sl[key] = LT.slider(label, a, b, st, o[key], function (v) { o[key] = v; draw(); }, fmt); return sl[key]; }
    var fl = h("input", { type: "checkbox", "aria-label": "Horizontal flip" }); fl.addEventListener("change", function () { o.flip = fl.checked; draw(); });
    var fill = LT.select([["constant", "constant (black)"], ["nearest", "nearest (copy the edge)"]], o.fill, function () { o.fill = fill.value; draw(); }, "fill_mode");
    function rnd() {
      var r = LT.rng(seed++);
      o.rot = Math.round((r() * 2 - 1) * 30); o.dx = Math.round((r() * 2 - 1) * 2); o.dy = Math.round((r() * 2 - 1) * 2);
      o.zoom = Math.round((0.8 + r() * 0.4) * 100) / 100; o.flip = r() < 0.5; fl.checked = o.flip;
      ["rot", "dx", "dy", "zoom"].forEach(function (k) { sl[k].set(o[k]); });
      draw();
    }
    el.append(LT.row(LT.btn("Random transform", rnd, "primary"), LT.field("fill_mode", fill), h("label", fl, " horizontal flip")),
      S("rot", "Rotation (degrees)", -45, 45, 5), S("dx", "Shift right (pixels)", -3, 3, 1), S("dy", "Shift down (pixels)", -3, 3, 1),
      S("zoom", "Zoom", 0.6, 1.6, 0.05, function (v) { return v.toFixed(2); }), S("bright", "Brightness", 0.3, 1.5, 0.05, function (v) { return v.toFixed(2); }),
      LT.slider("Noise", 0, 0.5, 0.05, 0, function (v) { noiseAmt = v; draw(); }, function (v) { return v.toFixed(2); }), box,
      LT.note("Random transform picks values in ranges like <code>rotation_range=30</code>, <code>width_shift_range</code>, <code>zoom_range=0.2</code> and <code>horizontal_flip=True</code>. A flipped 2 is no longer a 2, so flips suit photos of cats more than digits."));
    draw();
  });

  /* ===== tokenizer and padding ===== */
  core.tokenize = function (texts, numWords, oov) {
    var counts = {}, order = [];
    var toks = texts.map(function (t) { return t.toLowerCase().replace(/[!"#$%&()*+,\-./:;<=>?@\[\\\]^_`{|}~\t\n]/g, " ").split(/\s+/).filter(Boolean); });
    toks.forEach(function (ws) { ws.forEach(function (w) { if (!(w in counts)) { counts[w] = 0; order.push(w); } counts[w]++; }); });
    var sorted = order.slice().sort(function (a, b) { return counts[b] - counts[a]; });
    if (oov) sorted.unshift(oov);
    var index = {}; sorted.forEach(function (w, i) { index[w] = i + 1; });
    var seqs = toks.map(function (ws) {
      var s = [];
      ws.forEach(function (w) { var i = index[w]; if (numWords && i >= numWords) i = oov ? index[oov] : null; if (i) s.push(i); });
      return s;
    });
    return { index: index, counts: counts, words: sorted, seqs: seqs };
  };
  core.pad = function (seqs, maxlen, padding, truncating) {
    if (!maxlen) maxlen = Math.max.apply(null, seqs.map(function (s) { return s.length; }).concat([0]));
    return seqs.map(function (s) {
      var t = s.length > maxlen ? (truncating === "post" ? s.slice(0, maxlen) : s.slice(s.length - maxlen)) : s.slice();
      var z = []; for (var i = t.length; i < maxlen; i++) z.push(0);
      return padding === "post" ? t.concat(z) : z.concat(t);
    });
  };
  LT.register("dl-pad", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 4, "aria-label": "Sentences" }); ta.value = (cfg.texts || ["the movie was great", "the plot was slow and the acting was poor", "great acting"]).join("\n");
    var st = { nw: cfg.numWords || 0, ml: cfg.maxlen || 6, pad: "pre", tr: "pre", oov: !!cfg.oov };
    var nw = LT.input(st.nw || "", { type: "number", size: 5, min: 0, label: "num_words", on: function () { st.nw = +nw.value || 0; run(); } });
    var ml = LT.input(st.ml, { type: "number", size: 5, min: 1, label: "maxlen", on: function () { st.ml = +ml.value || 0; run(); } });
    var pd = LT.select(["pre", "post"], "pre", function () { st.pad = pd.value; run(); }, "padding"), tr = LT.select(["pre", "post"], "pre", function () { st.tr = tr.value; run(); }, "truncating");
    var oo = h("input", { type: "checkbox", "aria-label": "Use an out-of-vocabulary token" }); oo.checked = st.oov; oo.addEventListener("change", function () { st.oov = oo.checked; run(); });
    var out = h("div");
    function run() {
      out.innerHTML = "";
      var texts = ta.value.split("\n").filter(function (x) { return x.trim(); });
      if (!texts.length) return;
      var r = core.tokenize(texts, st.nw, st.oov ? "&lt;OOV&gt;" : null), P = core.pad(r.seqs, st.ml, st.pad, st.tr);
      out.append(LT.table(["word", "index", "count"], r.words.slice(0, 14).map(function (w) { return [w, r.index[w] + (st.nw && r.index[w] >= st.nw ? " (dropped)" : ""), r.counts[w] == null ? "-" : r.counts[w]]; }), { caption: "word_index: the most frequent word gets 1. Index 0 is kept for padding." }),
        LT.table(["sentence", "sequence", "padded"], texts.map(function (t, i) { return [LT.esc(t), "[" + r.seqs[i].join(", ") + "]", "[" + P[i].join(", ") + "]"]; }), { cls: "dl-pad" }));
    }
    ta.addEventListener("input", run);
    el.append(LT.field("One text per line", ta), LT.row(LT.field("num_words", nw), LT.field("maxlen", ml), LT.field("padding", pd), LT.field("truncating", tr), h("label", oo, " oov_token")), out,
      LT.note("Keras pads and truncates at the front (<code>pre</code>) by default, so the last words of a long review are the ones kept."));
    run();
  });

  /* ===== LSTM steps ===== */
  function sg(x) { return 1 / (1 + Math.exp(-x)); }
  core.lstm = function (xs, w, h0, c0) {
    var hh = h0 || 0, c = c0 || 0, rows = [];
    xs.forEach(function (x, t) {
      var f = sg(w.wf * x + w.uf * hh + w.bf), i = sg(w.wi * x + w.ui * hh + w.bi), o = sg(w.wo * x + w.uo * hh + w.bo), g = Math.tanh(w.wc * x + w.uc * hh + w.bc);
      c = f * c + i * g; hh = o * Math.tanh(c);
      rows.push({ t: t + 1, x: x, f: f, i: i, o: o, g: g, c: c, h: hh });
    });
    return rows;
  };
  LT.register("dl-lstm", function (el, cfg) {
    var w = Object.assign({ wf: 0, uf: 0, bf: 1, wi: 1, ui: 0, bi: 0, wo: 0, uo: 0, bo: 2, wc: 1, uc: 0, bc: 0 }, cfg.w || {});
    var xs = LT.input((cfg.xs || [1, 0, 0, 0, 0, 0, 0, 0]).join(", "), { size: 30, label: "Inputs", on: run }), err = LT.err(), tb = h("div"), gr = h("div");
    function run() {
      err.textContent = ""; tb.innerHTML = ""; gr.innerHTML = "";
      var a = nums(xs.value);
      if (!a.length || a.some(function (v) { return !isFinite(v); })) { err.textContent = "Type the inputs as numbers separated by commas."; return; }
      var r = core.lstm(a, w);
      tb.append(LT.table(["t", "x", "forget f", "input i", "output o", "candidate", "cell c", "h"], r.map(function (q) { return [q.t, F(q.x, 3), F(q.f, 3), F(q.i, 3), F(q.o, 3), F(q.g, 3), F(q.c, 3), F(q.h, 3)]; })));
      gr.append(LT.chart([{ name: "cell state c", pts: r.map(function (q) { return [q.t, q.c]; }), dots: true }, { name: "output h", pts: r.map(function (q) { return [q.t, q.h]; }), dots: true }], { xl: "time step", label: "LSTM cell state over time" }));
    }
    el.append(LT.field("Input at each time step", xs), LT.slider("Forget gate bias", -4, 6, 0.5, w.bf, function (v) { w.bf = v; run(); }, function (v) { return v.toFixed(1); }),
      LT.slider("Input gate bias", -4, 4, 0.5, w.bi, function (v) { w.bi = v; run(); }, function (v) { return v.toFixed(1); }), err, tb, gr,
      LT.note("A large forget bias keeps f near 1, so the cell keeps the first input for many steps. Make it negative and the memory fades at once. A plain RNN has no such gate."));
    run();
  });
})();
