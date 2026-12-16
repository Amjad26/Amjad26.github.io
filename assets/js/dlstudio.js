/* Lab studios for the AI course deep learning labs (17 to 24).
   <div class="dlstudio" data-kind="nn|cnn|seq|ngram|transformer|gallery" data-spec='{"cell":"lstm"}'></div>
   A studio placed right after a .dllab wraps it in a "Step by step" tab and adds more views:
   training with a live loss curve, a gradient check (backpropagation against finite differences),
   a custom builder, the architecture, and for some labs memory charts, a playground or a quiz.
   Every number is computed in the browser with a small reverse-mode autodiff. No network calls. */
(function () {
  "use strict";

  /* ---------- helpers ---------- */
  function n(x, d) {
    if (d === undefined) d = 4;
    if (typeof x !== "number" || !isFinite(x)) return String(x);
    var a = Math.abs(x);
    if (a !== 0 && (a < 1e-4 || a >= 1e6)) return x.toExponential(2);
    var s = x.toFixed(d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s === "-0" ? "0" : s;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function h(tag, attrs, inner) { var s = "<" + tag; for (var k in attrs) if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) s += " " + k + (attrs[k] === true ? "" : '="' + esc(attrs[k]) + '"'); return s + ">" + (inner || "") + "</" + tag + ">"; }
  function btn(act, label, cls) { return '<button type="button" class="btn ' + (cls || "ghost") + '" data-act="' + act + '">' + label + "</button>"; }
  function selHtml(name, val, opts, label) {
    return '<label class="dl-f"><span>' + label + '</span><select data-k="' + name + '">' + opts.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></label>";
  }
  function numHtml(name, val, label, step) { return '<label class="dl-f"><span>' + label + '</span><input type="number" step="' + (step || "0.1") + '" data-k="' + name + '" value="' + esc(val) + '"></label>'; }
  function txtHtml(name, val, label, rows) {
    return rows ? '<label class="dl-f dl-wide"><span>' + label + '</span><textarea data-k="' + name + '" rows="' + rows + '" spellcheck="false">' + esc(val) + "</textarea></label>"
      : '<label class="dl-f dl-wide"><span>' + label + '</span><input type="text" data-k="' + name + '" value="' + esc(val) + '" spellcheck="false"></label>';
  }
  function parseNums(s, min, max, what) {
    var v = String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number);
    if (v.length < min || v.length > max || v.some(function (x) { return !isFinite(x); })) throw new Error((what || "Type") + " " + (min === max ? min : min + " to " + max) + " numbers separated by commas.");
    return v;
  }

  /* ---------- reverse-mode autodiff on scalars ---------- */
  function V(d, kids) { this.d = d; this.g = 0; this.k = kids; this.b = null; }
  function leaf(x) { return new V(x, null); }
  function w(x) { return x instanceof V ? x : new V(x, null); }
  function mk(d, kids, f) { var o = new V(d, kids); o.b = function () { f(o.g); }; return o; }
  var A = {
    add: function (a, b) { a = w(a); b = w(b); return mk(a.d + b.d, [a, b], function (g) { a.g += g; b.g += g; }); },
    sub: function (a, b) { a = w(a); b = w(b); return mk(a.d - b.d, [a, b], function (g) { a.g += g; b.g -= g; }); },
    mul: function (a, b) { a = w(a); b = w(b); return mk(a.d * b.d, [a, b], function (g) { a.g += g * b.d; b.g += g * a.d; }); },
    tanh: function (a) { a = w(a); var t = Math.tanh(a.d); return mk(t, [a], function (g) { a.g += g * (1 - t * t); }); },
    sig: function (a) { a = w(a); var s = 1 / (1 + Math.exp(-a.d)); return mk(s, [a], function (g) { a.g += g * s * (1 - s); }); },
    relu: function (a) { a = w(a); return mk(a.d > 0 ? a.d : 0, [a], function (g) { if (a.d > 0) a.g += g; }); },
    exp: function (a) { a = w(a); var e = Math.exp(a.d); return mk(e, [a], function (g) { a.g += g * e; }); },
    log: function (a) { a = w(a); return mk(Math.log(a.d), [a], function (g) { a.g += g / a.d; }); },
    sq: function (a) { a = w(a); return mk(a.d * a.d, [a], function (g) { a.g += 2 * a.d * g; }); },
    max: function (a, b) { a = w(a); b = w(b); var first = a.d >= b.d; return mk(first ? a.d : b.d, [a, b], function (g) { if (first) a.g += g; else b.g += g; }); },
    scale: function (a, c) { a = w(a); return mk(a.d * c, [a], function (g) { a.g += g * c; }); },
    sum: function (arr) { var s = w(0); arr.forEach(function (x) { s = A.add(s, x); }); return s; },
    dot: function (a, b) { var s = w(0); for (var i = 0; i < a.length; i++) s = A.add(s, A.mul(a[i], b[i])); return s; }
  };
  var ACTS = { sigmoid: A.sig, tanh: A.tanh, relu: A.relu };
  function backward(root) {
    var order = [], seen = new Set(), stack = [[root, false]];
    while (stack.length) {
      var top = stack.pop(), node = top[0];
      if (top[1]) { order.push(node); continue; }
      if (seen.has(node)) continue;
      seen.add(node); stack.push([node, true]);
      if (node.k) for (var i = 0; i < node.k.length; i++) if (!seen.has(node.k[i])) stack.push([node.k[i], false]);
    }
    root.g = 1;
    for (var j = order.length - 1; j >= 0; j--) if (order[j].b) order[j].b();
  }
  function grads(model, vals) { var P = vals.map(leaf); var L = model.loss(P); backward(L); return { L: L.d, g: P.map(function (p) { return p.g; }) }; }
  function lossOf(model, vals) { return model.loss(vals.map(leaf)).d; }

  /* ---------- charts ---------- */
  function lineChart(series, o) {
    o = o || {};
    var W = 520, H = 190, l = 46, r = 12, t = 12, b = 26;
    var all = []; series.forEach(function (s) { all = all.concat(s.y); });
    all = all.filter(isFinite);
    if (!all.length) return '<svg viewBox="0 0 ' + W + " " + H + '" class="ds-chart"><text x="' + W / 2 + '" y="' + H / 2 + '" class="ds-ax">' + esc(o.empty || "No data yet") + "</text></svg>";
    var lo = o.min !== undefined ? o.min : Math.min.apply(null, all), hi = Math.max.apply(null, all);
    if (hi - lo < 1e-12) { hi = lo + 1; }
    var nmax = Math.max.apply(null, series.map(function (s) { return s.y.length; }));
    var X = function (i) { return l + (nmax <= 1 ? 0 : i / (nmax - 1)) * (W - l - r); }, Y = function (v) { return t + (1 - (v - lo) / (hi - lo)) * (H - t - b); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="ds-chart" role="img" aria-label="' + esc(o.label || "chart") + '">';
    for (var k = 0; k <= 4; k++) { var v = lo + (hi - lo) * k / 4, y = Y(v); s += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y + '" y2="' + y + '" class="ds-grid"/><text x="' + (l - 5) + '" y="' + (y + 4) + '" class="ds-ax" text-anchor="end">' + n(v, 3) + "</text>"; }
    s += '<text x="' + (W - r) + '" y="' + (H - 6) + '" class="ds-ax" text-anchor="end">' + esc(o.xlab || "") + "</text>";
    series.forEach(function (se, si) {
      var pts = se.y.map(function (v, i) { return isFinite(v) ? X(i).toFixed(1) + "," + Y(v).toFixed(1) : null; }).filter(Boolean);
      if (pts.length === 1) s += '<circle cx="' + pts[0].split(",")[0] + '" cy="' + pts[0].split(",")[1] + '" r="3" class="ds-line s' + si + '"/>';
      else s += '<polyline points="' + pts.join(" ") + '" class="ds-line s' + si + '"/>';
    });
    if (series.length > 1) s += series.map(function (se, si) { return '<text x="' + (l + 8 + si * 150) + '" y="' + (t + 12) + '" class="ds-key s' + si + '">● ' + esc(se.name) + "</text>"; }).join("");
    return s + "</svg>";
  }
  function bars(labels, vals, o) {
    o = o || {};
    var mx = Math.max.apply(null, vals.map(Math.abs).concat([1e-12]));
    return '<div class="ds-bars" role="img" aria-label="' + esc(o.label || "bar chart") + '">' + labels.map(function (lb, i) {
      return '<div class="ds-bar"><span>' + lb + '</span><i style="--w:' + (Math.abs(vals[i]) / mx).toFixed(3) + '"></i><b>' + n(vals[i], o.d || 4) + "</b></div>";
    }).join("") + "</div>";
  }
  function heat(M, o) {
    o = o || {};
    var mx = o.max || Math.max.apply(null, [].concat.apply([], M).map(Math.abs).concat([1e-9]));
    return '<table class="ds-heat' + (o.small ? " sm" : "") + '"' + (o.label ? ' aria-label="' + esc(o.label) + '"' : "") + ">" + M.map(function (r, i) {
      return "<tr>" + r.map(function (v, j) {
        var a = Math.min(1, Math.abs(v) / mx), c = v >= 0 ? "pos" : "neg";
        return '<td class="' + c + '" style="--a:' + a.toFixed(3) + '"' + (o.click ? ' data-cell="' + i + "," + j + '"' : "") + ">" + (o.nums === false ? "" : n(v, o.d === undefined ? 2 : o.d)) + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</table>";
  }
  function table(head, rows, o) {
    o = o || {};
    return '<div class="ds-tw"><table class="ds-tbl">' + (o.cap ? "<caption>" + o.cap + "</caption>" : "") + "<thead><tr>" + head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r, i) { var c = o.rowCls ? o.rowCls(r, i) : ""; return "<tr" + (c ? ' class="' + c + '"' : "") + ">" + r.map(function (x) { return "<td>" + (typeof x === "number" ? n(x, o.d || 4) : x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }

  /* =====================================================================
     Shared training and gradient check panels
     ===================================================================== */
  function trainer(S) {
    // S: { model(), vals, setVals(v), extra(vals)->html, toStep: fn or null, lr }
    var st = { epoch: 0, hist: [], start: S.vals.slice(), timer: null, lr: S.lr || 0.5 };
    function step(k) {
      for (var i = 0; i < k; i++) {
        var G = grads(S.model(), S.vals);
        if (!st.hist.length) st.hist.push(G.L);
        var lim = 5;
        S.vals = S.vals.map(function (v, j) { var g = Math.max(-lim, Math.min(lim, G.g[j])); return v - st.lr * g; });
        st.epoch++;
        st.hist.push(lossOf(S.model(), S.vals));
        if (st.hist.length > 4000) st.hist.splice(1, 1);
      }
    }
    return { st: st, step: step, reset: function (v) { st.epoch = 0; st.hist = []; st.start = v.slice(); S.vals = v.slice(); } };
  }
  function lrToSlider(lr) { return Math.round((Math.log10(lr) + 3) / 4 * 100); }
  function sliderToLr(v) { return Math.pow(10, -3 + 4 * v / 100); }

  function makeStudio(el, cfg) {
    // cfg: { tabs: [{id, label, render(), bind(panel)}], stepEl }
    var tabs = cfg.tabs;
    var bar = '<div class="ds-tabs" role="tablist">' + tabs.map(function (t, i) {
      return '<button type="button" role="tab" class="ds-tab' + (i === 0 ? " on" : "") + '" data-tab="' + t.id + '" aria-selected="' + (i === 0) + '">' + t.label + "</button>"; }).join("") + "</div>";
    el.innerHTML = bar + tabs.map(function (t, i) { return '<div class="ds-panel" role="tabpanel" data-panel="' + t.id + '"' + (i === 0 ? "" : " hidden") + "></div>"; }).join("");
    var api = {
      show: function (id) {
        tabs.forEach(function (t) {
          var on = t.id === id, b = el.querySelector('[data-tab="' + t.id + '"]'), p = el.querySelector('[data-panel="' + t.id + '"]');
          b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); p.hidden = !on;
          if (on && t.render) { t.render(p); }
          if (!on && t.leave) t.leave();
        });
      },
      panel: function (id) { return el.querySelector('[data-panel="' + id + '"]'); }
    };
    el.querySelector(".ds-tabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (b) api.show(b.dataset.tab); });
    tabs.forEach(function (t) { if (t.init) t.init(api.panel(t.id), api); });
    if (tabs[0].render) tabs[0].render(api.panel(tabs[0].id));
    return api;
  }
  function adoptStep(el) {
    // the .dllab right before the studio becomes the first tab
    var prev = el.previousElementSibling;
    while (prev && !prev.classList.contains("dllab")) { if (prev.classList.contains("dlstudio")) return null; prev = prev.previousElementSibling; }
    return prev;
  }
  function stepTab(stepEl) {
    if (!stepEl) return null;
    return {
      id: "step", label: "Step by step",
      init: function (p) { p.appendChild(stepEl); stepEl.classList.add("ds-inside"); }
    };
  }
  function showAllTab(stepEl) {
    return {
      id: "all", label: "Show all",
      render: function (p) {
        var steps = stepEl && stepEl.dlSteps ? stepEl.dlSteps() : [];
        p.innerHTML = '<p class="ds-note">Every step of the step-by-step view on one page, for the inputs set there. Change the inputs in Step by step and come back.</p>' +
          steps.map(function (s, i) { return '<div class="ds-all"><h4>' + (i + 1) + ". " + s.t + "</h4>" + s.m.map(function (x) { return "<p>" + x + "</p>"; }).join("") + '<div class="ds-allv">' + s.v + "</div></div>"; }).join("");
      }
    };
  }

  function trainTab(T, opt) {
    // T: trainer state holder {S, tr}; opt: {extra(), toStep, note}
    var panel = null, timer = null;
    function draw() {
      if (!panel) return;
      var S = T.S, st = T.tr.st, M = S.model();
      var cur = st.hist.length ? st.hist[st.hist.length - 1] : lossOf(M, S.vals);
      panel.querySelector(".ds-stat").innerHTML = '<span>epoch <b>' + st.epoch + '</b></span><span>loss <b>' + n(cur, 6) + '</b></span><span>learning rate <b>' + n(st.lr, 4) + "</b></span>";
      panel.querySelector(".ds-curve").innerHTML = lineChart([{ name: "loss", y: st.hist }], { min: 0, xlab: "epochs", label: "Loss curve", empty: "Press Train to start" });
      panel.querySelector(".ds-extra").innerHTML = opt.extra ? opt.extra() : "";
      var names = M.names;
      panel.querySelector(".ds-params").innerHTML = '<details><summary>All ' + names.length + " parameters, start and now</summary>" +
        table(["parameter", "start", "now", "change"], names.map(function (nm, i) { return [esc(nm), st.start[i], S.vals[i], S.vals[i] - st.start[i]]; })) + "</details>";
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } if (panel) panel.querySelector('[data-act="run"]').textContent = "▶ Run"; }
    return {
      id: "train", label: "Training",
      init: function (p) {
        panel = p;
        p.innerHTML = '<p class="ds-note">' + (opt.note || "Gradient descent on the training data. Each epoch computes the gradient of the loss for every parameter and takes one step against it.") + "</p>" +
          '<div class="ds-acts">' + btn("t1", "Train 1 epoch", "") + btn("t10", "+10 epochs") + btn("t100", "+100 epochs") + btn("run", "▶ Run") + btn("treset", "Reset") + (opt.toStep ? btn("tostep", "Load these weights into Step by step") : "") + "</div>" +
          '<label class="ds-lr"><span>learning rate (log scale)</span><input type="range" min="0" max="100" value="' + lrToSlider(T.tr.st.lr) + '" aria-label="Learning rate"></label>' +
          '<div class="ds-stat" aria-live="polite"></div><div class="ds-curve"></div><div class="ds-extra"></div><div class="ds-params"></div>';
        p.addEventListener("click", function (e) {
          var b = e.target.closest("[data-act]"); if (!b) return;
          var a = b.dataset.act;
          if (a === "t1" || a === "t10" || a === "t100") { stop(); T.tr.step(a === "t1" ? 1 : a === "t10" ? 10 : 100); draw(); }
          if (a === "run") {
            if (timer) { stop(); return; }
            b.textContent = "❚❚ Pause";
            timer = setInterval(function () { T.tr.step(5); draw(); if (T.tr.st.epoch >= 20000) stop(); }, 60);
          }
          if (a === "treset") { stop(); T.tr.reset(T.init()); draw(); }
          if (a === "tostep" && opt.toStep) { stop(); opt.toStep(); }
        });
        p.querySelector(".ds-lr input").addEventListener("input", function () { T.tr.st.lr = sliderToLr(+this.value); draw(); });
      },
      render: function () { draw(); },
      leave: stop,
      redraw: draw
    };
  }

  function gradTab(T, opt) {
    var hstep = 1e-4, panel;
    function draw() {
      var M = T.S.model(), vals = T.S.vals, G = grads(M, vals), rows = [], worst = 0;
      vals.forEach(function (v, i) {
        var up = vals.slice(), dn = vals.slice(); up[i] = v + hstep; dn[i] = v - hstep;
        var num = (lossOf(M, up) - lossOf(M, dn)) / (2 * hstep), bp = G.g[i];
        var rel = Math.abs(bp - num) / Math.max(1e-12, Math.abs(bp) + Math.abs(num));
        if (Math.abs(bp) + Math.abs(num) < 1e-10) rel = 0;
        worst = Math.max(worst, rel);
        rows.push([esc(M.names[i]), bp, num, rel === 0 ? "0" : rel.toExponential(2), rel < 1e-5 ? '<span class="ds-ok">match</span>' : rel < 1e-2 ? '<span class="ds-warn">close</span>' : '<span class="ds-bad">differs</span>']);
      });
      panel.querySelector(".ds-gres").innerHTML =
        '<div class="ds-stat"><span>loss <b>' + n(G.L, 6) + '</b></span><span>largest relative difference <b>' + worst.toExponential(2) + "</b></span><span>" +
        (worst < 1e-5 ? "Backpropagation is correct for these numbers." : worst < 1e-2 ? "Close: the step h is large or the function bends sharply here." : "Some gradients differ. Try another h, or a ReLU may sit exactly at 0.") + "</span></div>" +
        table(["parameter", "backpropagation", "numerical (L(w+h) − L(w−h)) / 2h", "relative difference", ""], rows, { d: 6 });
    }
    return {
      id: "grad", label: "Gradient check",
      init: function (p) {
        panel = p;
        p.innerHTML = '<p class="ds-note">Backpropagation gives every gradient in one backward pass. To trust it, nudge one parameter up and down by a small h and measure how the loss changes. The two numbers should agree to many digits. Very large h is inaccurate; very small h loses digits to rounding.</p>' +
          '<div class="ds-acts"><label class="dl-f"><span>step size h</span><select class="ds-h">' + [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-9].map(function (x) {
            return '<option value="' + x + '"' + (x === hstep ? " selected" : "") + ">" + x.toExponential(0) + "</option>"; }).join("") + "</select></label>" + btn("grecheck", "Check again") + "</div>" +
          '<p class="ds-note">' + (opt && opt.note ? opt.note : "The check uses the weights the Training tab has now.") + '</p><div class="ds-gres"></div>';
        p.querySelector(".ds-h").addEventListener("change", function () { hstep = +this.value; draw(); });
        p.addEventListener("click", function (e) { if (e.target.closest('[data-act="grecheck"]')) draw(); });
      },
      render: draw
    };
  }

  function holder(makeModel, init, lr, cfg) {
    var T = { cfg: cfg, init: init, S: { vals: [], lr: lr } };
    T.S.vals = init();
    T.S.model = function () { return makeModel(T.cfg); };
    T.tr = trainer(T.S);
    return T;
  }
  function goStep(api, stepEl, params) { if (stepEl && stepEl.dlSet) { stepEl.dlSet(params); api.show("step"); stepEl.scrollIntoView({ behavior: "smooth", block: "start" }); } }

  /* =====================================================================
     1. Neural network studio
     ===================================================================== */
  var NN_DATA = {
    one: { label: "One example from the step-by-step view (x₁ = 1, x₂ = 0.5, t = 1)", rows: [[1, 0.5, 1]] },
    and: { label: "AND", rows: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]] },
    or: { label: "OR", rows: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]] },
    xor: { label: "XOR (needs the hidden layer)", rows: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]] }
  };
  var NN_START = { w11: 0.4, w21: -0.2, b1: 0.1, w12: 0.3, w22: 0.6, b2: -0.1, v1: 0.7, v2: -0.5, bo: 0.2 };
  function nnNames(H) { var a = []; for (var j = 1; j <= H; j++) a.push("w1" + j, "w2" + j, "b" + j); for (j = 1; j <= H; j++) a.push("v" + j); a.push("bo"); return a; }
  function nnModel(c) {
    var H = c.H, act = ACTS[c.act], names = nnNames(H);
    function fwd(P, x1, x2) {
      var hs = [];
      for (var j = 0; j < H; j++) hs.push(act(A.add(A.add(A.mul(P[3 * j], x1), A.mul(P[3 * j + 1], x2)), P[3 * j + 2])));
      var z = P[4 * H];
      for (j = 0; j < H; j++) z = A.add(z, A.mul(P[3 * H + j], hs[j]));
      return { hs: hs, y: A.sig(z) };
    }
    return {
      names: names,
      fwd: fwd,
      loss: function (P) {
        var tot = w(0);
        c.rows.forEach(function (r) { tot = A.add(tot, A.scale(A.sq(A.sub(fwd(P, r[0], r[1]).y, r[2])), 0.5)); });
        return A.scale(tot, 1 / c.rows.length);
      }
    };
  }
  function nnInit(c, seed) {
    var names = nnNames(c.H);
    if (c.H === 2 && !seed) return names.map(function (k) { return NN_START[k]; });
    var r = rng(seed || 7);
    return names.map(function () { return +((r() * 2 - 1) * 0.9).toFixed(3); });
  }
  function nnArch(c, vals) {
    var H = c.H, Wd = 500, Ht = 60 + H * 55, s = '<svg viewBox="0 0 ' + Wd + " " + Ht + '" class="dl-svg" role="img" aria-label="Network diagram: 2 inputs, ' + H + ' hidden neurons, 1 output">';
    var ys = function (k, m) { return Ht / 2 + (k - (m - 1) / 2) * 55; };
    var ins = [[60, ys(0, 2)], [60, ys(1, 2)]], hid = [], out = [440, Ht / 2];
    for (var j = 0; j < H; j++) hid.push([250, ys(j, H)]);
    var mx = Math.max.apply(null, vals.map(Math.abs).concat([1e-9]));
    function edge(a, b, val) { var wd = 0.6 + 4 * Math.abs(val) / mx; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="ds-w ' + (val >= 0 ? "pos" : "neg") + '" style="stroke-width:' + wd.toFixed(2) + '"><title>' + n(val) + "</title></line>"; }
    for (j = 0; j < H; j++) { s += edge(ins[0], hid[j], vals[3 * j]) + edge(ins[1], hid[j], vals[3 * j + 1]) + edge(hid[j], out, vals[3 * H + j]); }
    function node(p, t) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="20" class="dl-node"/><text x="' + p[0] + '" y="' + (p[1] + 5) + '" class="dl-nl">' + t + "</text>"; }
    s += node(ins[0], "x₁") + node(ins[1], "x₂"); hid.forEach(function (p, k) { s += node(p, "h" + (k + 1)); }); s += node(out, "ŷ");
    s += '<text x="60" y="16" class="dl-bl">input</text><text x="250" y="16" class="dl-bl">hidden (' + esc(c.act) + ')</text><text x="440" y="16" class="dl-bl">output (sigmoid)</text>';
    return s + "</svg>";
  }
  function nnStudio(el, spec) {
    var stepEl = adoptStep(el);
    var c = { H: 2, act: "sigmoid", data: "one", rows: NN_DATA.one.rows };
    var T = holder(nnModel, function () { return nnInit(c); }, 2, c);
    var api;
    function preds() {
      var M = nnModel(c), P = T.S.vals.map(leaf);
      return c.rows.map(function (r) { var y = M.fwd(P, r[0], r[1]).y.d; return [r[0], r[1], r[2], y, Math.abs(y - r[2]) < 0.5 ? '<span class="ds-ok">right side</span>' : '<span class="ds-bad">wrong side</span>']; });
    }
    function surface() {
      var M = nnModel(c), P = T.S.vals.map(leaf), G = [];
      for (var i = 0; i < 11; i++) { var r = []; for (var j = 0; j < 11; j++) r.push(M.fwd(P, j / 10, 1 - i / 10).y.d); G.push(r); }
      return '<div class="ds-surf"><div class="ds-cap">Prediction ŷ over the square 0 ≤ x₁, x₂ ≤ 1 (x₂ up, x₁ right)</div>' + heat(G, { max: 1, nums: false, small: true, label: "prediction map" }) + "</div>";
    }
    function stepParams() {
      var q = { act: c.act, lr: +n(T.tr.st.lr, 3), x1: c.rows[0][0], x2: c.rows[0][1], t: c.rows[0][2] };
      nnNames(2).forEach(function (k, i) { q[k] = +T.S.vals[i].toFixed(4); });
      return q;
    }
    var train = trainTab(T, {
      note: "Gradient descent on the training data. Each epoch computes the gradient of the loss for every parameter and takes one step against it. If the loss stops falling above 0.1 on XOR, the network is stuck on a flat region: press Random weights in Custom network, or raise the learning rate.",
      extra: function () { return '<div class="dl-row">' + table(["x₁", "x₂", "target", "prediction ŷ", ""], preds(), { cap: "Training data: " + esc(NN_DATA[c.data] ? NN_DATA[c.data].label : "your own") }) + surface() + "</div>"; },
      toStep: function () { if (c.H !== 2) { alert("The step-by-step view has exactly 2 hidden neurons. Set 2 hidden neurons in Custom network first."); return; } goStep(api, stepEl, stepParams()); }
    });
    var arch = {
      id: "arch", label: "Architecture",
      render: function (p) {
        var H = c.H, np = 3 * H + H + 1;
        p.innerHTML = '<p class="ds-note">Line thickness shows the size of each weight; teal lines are positive, orange negative. Hover a line to see its value.</p>' + nnArch(c, T.S.vals) +
          table(["layer", "shape", "parameters"], [["input", "2 numbers", "0"], ["hidden, " + esc(c.act), H + " neurons", "2 × " + H + " weights + " + H + " biases = " + (3 * H)], ["output, sigmoid", "1 neuron", H + " weights + 1 bias = " + (H + 1)], ["<b>total</b>", "", "<b>" + np + "</b>"]]);
      }
    };
    var custom = {
      id: "custom", label: "Custom network",
      render: function (p) {
        var rowsTxt = c.rows.map(function (r) { return r.join(", "); }).join("\n");
        p.innerHTML = '<p class="ds-note">Choose the size, the activation and the data, then train it in the Training tab. With 2 hidden neurons you can open your network in the step-by-step view.</p>' +
          '<div class="dl-fs">' + selHtml("H", c.H, [[1, "1"], [2, "2"], [3, "3"], [4, "4"]], "hidden neurons") + selHtml("act", c.act, [["sigmoid", "sigmoid"], ["tanh", "tanh"], ["relu", "ReLU"]], "hidden activation") +
          selHtml("data", c.data, Object.keys(NN_DATA).map(function (k) { return [k, NN_DATA[k].label]; }).concat([["own", "My own data (below)"]]), "training data") + "</div>" +
          '<div class="dl-fs">' + txtHtml("rows", rowsTxt, "data rows: x₁, x₂, target (one per line, targets between 0 and 1)", 4) + "</div>" +
          '<div class="ds-wts"></div><p class="ds-err" hidden></p>' +
          '<div class="ds-acts">' + btn("apply", "Apply and go to Training", "") + btn("rand", "Random weights") + btn("def", "Starting weights") + btn("open", "Open in Step by step") + "</div>";
        function wtsTable() {
          var names = nnNames(c.H);
          p.querySelector(".ds-wts").innerHTML = '<div class="ds-cap">Weights and biases</div><div class="dl-fs">' + names.map(function (k, i) { return numHtml("w:" + i, +T.S.vals[i].toFixed(4), esc(k), "0.1"); }).join("") + "</div>";
        }
        wtsTable();
        function read() {
          var H = +p.querySelector('[data-k="H"]').value, act = p.querySelector('[data-k="act"]').value, data = p.querySelector('[data-k="data"]').value, rows;
          if (data === "own") {
            rows = p.querySelector('[data-k="rows"]').value.split(/\n+/).filter(function (s) { return s.trim(); }).map(function (s) { var v = parseNums(s, 3, 3, "Each row needs"); if (v[2] < 0 || v[2] > 1) throw new Error("Targets must be between 0 and 1 because the output is a sigmoid."); return v; });
            if (!rows.length || rows.length > 12) throw new Error("Type 1 to 12 data rows.");
          } else rows = NN_DATA[data].rows;
          return { H: H, act: act, data: data, rows: rows };
        }
        function err(m) { var e = p.querySelector(".ds-err"); e.hidden = !m; e.textContent = m || ""; }
        p.querySelector('[data-k="data"]').onchange = function () { if (this.value !== "own") p.querySelector('[data-k="rows"]').value = NN_DATA[this.value].rows.map(function (r) { return r.join(", "); }).join("\n"); };
        p.querySelector('[data-k="H"]').onchange = function () { c.H = +this.value; T.tr.reset(nnInit(c)); wtsTable(); };
        p.onclick = function (e) {
          var b = e.target.closest("[data-act]"); if (!b) return;
          try {
            var nc = read(), a = b.dataset.act;
            var sizeChanged = nc.H !== c.H; Object.assign(c, nc);
            if (a === "rand") { T.tr.reset(nnInit(c, Math.floor(Math.random() * 1e6) + 1)); wtsTable(); err(""); return; }
            if (a === "def") { T.tr.reset(nnInit(c)); wtsTable(); err(""); return; }
            var vals = nnNames(c.H).map(function (k, i) { var inp = p.querySelector('[data-k="w:' + i + '"]'); var v = inp ? parseFloat(inp.value) : NaN; return isFinite(v) ? v : nnInit(c)[i]; });
            if (sizeChanged) vals = nnInit(c);
            T.tr.reset(vals); err("");
            if (a === "apply") api.show("train");
            if (a === "open") { if (c.H !== 2) { err("The step-by-step view has exactly 2 hidden neurons."); return; } goStep(api, stepEl, stepParams()); }
          } catch (x) { err(x.message); }
        };
      }
    };
    var tabs = [stepTab(stepEl), arch, showAllTab(stepEl), gradTab(T), train, custom].filter(Boolean);
    api = makeStudio(el, { tabs: tabs });
  }

  /* =====================================================================
     2. CNN studio: 6 × 6 image → 3 × 3 kernel → ReLU → 2 × 2 max pool → 2 classes
     ===================================================================== */
  function bar6(kind, pos, seed) {
    // a 2-pixel-wide bar with slightly uneven brightness, so that no two pixels tie exactly
    var r = rng(seed || 1), M = [];
    for (var i = 0; i < 6; i++) { M.push([]); for (var j = 0; j < 6; j++) M[i].push(seed ? +(r() * 0.12).toFixed(2) : 0); }
    for (var k = 0; k < 6; k++) {
      var a = seed ? +(0.8 + r() * 0.2).toFixed(2) : 1, b = seed ? +(0.65 + r() * 0.2).toFixed(2) : 1;
      if (kind === "v") { M[k][pos] = a; M[k][pos + 1] = b; } else { M[pos][k] = a; M[pos + 1][k] = b; }
    }
    return M;
  }
  var CNN_DATA = [[bar6("v", 0, 1), 0], [bar6("v", 2, 2), 0], [bar6("v", 4, 3), 0], [bar6("h", 0, 4), 1], [bar6("h", 2, 5), 1], [bar6("h", 4, 6), 1]];
  var CLASSES = ["vertical bar", "horizontal bar"];
  function cnnNames() { var a = []; for (var u = 0; u < 3; u++) for (var v = 0; v < 3; v++) a.push("k" + u + v); a.push("kb"); for (var c = 0; c < 2; c++) { for (var j = 0; j < 4; j++) a.push("W" + c + j); } a.push("c0", "c1"); return a; }
  function cnnModel(cf) {
    function fwd(P, img) {
      var F = [];
      for (var r = 0; r < 4; r++) { F.push([]); for (var c = 0; c < 4; c++) { var s = P[9]; for (var u = 0; u < 3; u++) for (var v = 0; v < 3; v++) if (img[r + u][c + v]) s = A.add(s, A.mul(P[u * 3 + v], img[r + u][c + v])); F[r].push(A.relu(s)); } }
      var pool = [];
      for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) pool.push(A.max(A.max(F[2 * a][2 * b], F[2 * a][2 * b + 1]), A.max(F[2 * a + 1][2 * b], F[2 * a + 1][2 * b + 1])));
      var z = [0, 1].map(function (k) { return A.add(A.dot(P.slice(10 + 4 * k, 14 + 4 * k), pool), P[18 + k]); });
      var m = Math.max(z[0].d, z[1].d), e = z.map(function (x) { return A.exp(A.sub(x, m)); }), Z = A.add(e[0], e[1]);
      return { F: F, pool: pool, z: z, e: e, Z: Z, p: e.map(function (x) { return x.d / Z.d; }) };
    }
    return {
      names: cnnNames(), fwd: fwd,
      loss: function (P) {
        var tot = w(0);
        cf.data.forEach(function (d) { var o = fwd(P, d[0]); tot = A.add(tot, A.sub(A.log(o.Z), A.log(o.e[d[1]]))); });
        return A.scale(tot, 1 / cf.data.length);
      }
    };
  }
  function cnnInit(seed) {
    var r = rng(seed || 2);
    return cnnNames().map(function (nm) { return nm === "c0" || nm === "c1" ? 0 : nm === "kb" ? 0.05 : +((r() * 2 - 1) * 0.5).toFixed(3); });
  }
  function kernelOf(vals) { return [[vals[0], vals[1], vals[2]], [vals[3], vals[4], vals[5]], [vals[6], vals[7], vals[8]]]; }
  function cnnStudio(el) {
    var stepEl = adoptStep(el), api;
    var cf = { data: CNN_DATA.slice() };
    var T = holder(cnnModel, function () { return cnnInit(); }, 0.3, cf);
    var test = bar6("v", 1);
    function probsTable() {
      var M = cnnModel(cf), P = T.S.vals.map(leaf);
      return '<div class="ds-thumbs">' + cf.data.map(function (d) {
        var o = M.fwd(P, d[0]), ok = o.p[d[1]] > 0.5;
        return '<div class="ds-thumb">' + heat(d[0], { max: 1, nums: false, small: true }) + "<span>" + esc(CLASSES[d[1]]) + "</span><b class='" + (ok ? "ds-ok" : "ds-bad") + "'>p = " + n(o.p[d[1]], 3) + "</b></div>";
      }).join("") + "</div>";
    }
    function stepParams() {
      var k = kernelOf(T.S.vals).map(function (r) { return r.map(function (x) { return +x.toFixed(2); }); });
      return { img: test.map(function (r) { return r.map(function (x) { return Math.round(x * 9); }); }), ker: k, stride: 1, pad: 0, bias: +T.S.vals[9].toFixed(2), pool: "max" };
    }
    var train = trainTab(T, {
      note: "The network learns its own 3 × 3 filter and a small classifier to tell vertical bars from horizontal bars. Loss: cross-entropy of the softmax probabilities. If the loss stays at 0.693 (that is ln 2, a coin toss), the filter has gone dead and ReLU outputs only zeros: press Random filter and classifier in Custom example.",
      extra: function () {
        var st = T.tr.st;
        return '<div class="dl-row"><div><div class="ds-cap">Filter at the start</div>' + heat(kernelOf(st.start), { d: 2 }) + '</div><div><div class="ds-cap">Filter now</div>' + heat(kernelOf(T.S.vals), { d: 2 }) + "</div></div>" +
          '<div class="ds-cap">Probability of the correct class for each training image</div>' + probsTable();
      },
      toStep: function () { goStep(api, stepEl, stepParams()); }
    });
    var arch = {
      id: "arch", label: "Architecture",
      render: function (p) {
        p.innerHTML = '<div class="ds-pipe">' + [["input", "6 × 6 image", "0"], ["convolution", "3 × 3 kernel + bias → 4 × 4", "10"], ["ReLU", "4 × 4", "0"], ["max pool 2 × 2", "2 × 2", "0"], ["flatten", "4 numbers", "0"], ["fully connected", "4 → 2 scores", "8 + 2 = 10"], ["softmax", "2 probabilities", "0"]].map(function (s, i) {
          return '<div class="ds-stage" style="--i:' + i + '"><b>' + s[0] + "</b><span>" + s[1] + "</span><small>" + s[2] + " parameters</small></div>"; }).join('<span class="ds-arrow" aria-hidden="true">→</span>') + "</div>" +
          '<p class="ds-note">20 parameters in total. The same 9 kernel weights are reused at all 16 positions: this weight sharing is why convolution needs so few parameters compared with a fully connected layer (36 × 16 = 576 weights for the same map).</p>';
      }
    };
    var custom = {
      id: "custom", label: "Custom example",
      render: function (p) {
        function draw() {
          var M = cnnModel(cf), P = T.S.vals.map(leaf), o = M.fwd(P, test);
          p.innerHTML = '<p class="ds-note">Click pixels to draw your own image, then see what the network you trained thinks it is. You can add it to the training data or open it in the step-by-step view with the learned filter.</p>' +
            '<div class="dl-row"><div><div class="ds-cap">Your image (click to toggle)</div><div class="ds-draw">' + heat(test, { max: 1, nums: false, click: true, label: "drawing grid" }) + "</div></div>" +
            '<div><div class="ds-cap">Feature map after ReLU</div>' + heat(o.F.map(function (r) { return r.map(function (x) { return x.d; }); }), { d: 2 }) + '</div><div><div class="ds-cap">After max pooling</div>' + heat([[o.pool[0].d, o.pool[1].d], [o.pool[2].d, o.pool[3].d]], { d: 2 }) + "</div></div>" +
            bars(CLASSES, o.p, { d: 3, label: "class probabilities" }) +
            '<div class="ds-acts">' + btn("addv", "Add as a vertical bar") + btn("addh", "Add as a horizontal bar") + btn("clear", "Clear image") + btn("rand", "Random filter and classifier") + btn("data", "Back to the 6 starting images") + btn("open", "Open in Step by step") + "</div>" +
            '<p class="ds-note">Training images: ' + cf.data.length + ".</p>";
        }
        draw();
        p.onclick = function (e) {
          var cell = e.target.closest("[data-cell]");
          if (cell) { var ij = cell.dataset.cell.split(","); test[+ij[0]][+ij[1]] = test[+ij[0]][+ij[1]] ? 0 : 1; draw(); return; }
          var b = e.target.closest("[data-act]"); if (!b) return;
          var a = b.dataset.act;
          if (a === "addv" || a === "addh") { if (cf.data.length < 16) cf.data.push([test.map(function (r) { return r.slice(); }), a === "addv" ? 0 : 1]); }
          if (a === "clear") test = bar6("v", 0).map(function (r) { return r.map(function () { return 0; }); });
          if (a === "rand") T.tr.reset(cnnInit(Math.floor(Math.random() * 1e6) + 1));
          if (a === "data") { cf.data = CNN_DATA.slice(); T.tr.reset(T.S.vals); }
          if (a === "open") { goStep(api, stepEl, stepParams()); return; }
          draw();
        };
      }
    };
    api = makeStudio(el, { tabs: [stepTab(stepEl), arch, showAllTab(stepEl), gradTab(T, { note: "20 parameters: 9 kernel weights, the kernel bias, 8 classifier weights and 2 classifier biases." }), train, custom].filter(Boolean) });
  }

  /* =====================================================================
     3. Sequence studio: plain RNN, LSTM or GRU
     ===================================================================== */
  var GATES = { rnn: ["h"], lstm: ["f", "i", "g", "o"], gru: ["z", "r", "c"] };
  var CELLNAME = { rnn: "plain RNN", lstm: "LSTM", gru: "GRU" };
  function seqNames(cell, H) {
    var a = [];
    GATES[cell].forEach(function (gt) {
      var p = cell === "rnn" ? "" : gt + ".";
      for (var j = 0; j < H; j++) a.push(p + "Wx[" + (j + 1) + "]");
      for (j = 0; j < H; j++) for (var k = 0; k < H; k++) a.push(p + "Wh[" + (j + 1) + "," + (k + 1) + "]");
      for (j = 0; j < H; j++) a.push(p + "b[" + (j + 1) + "]");
    });
    for (var j = 0; j < H; j++) a.push("Wy[" + (j + 1) + "]");
    a.push("by");
    return a;
  }
  function seqTasks(task, T, nseq, seed) {
    var r = rng(seed || 5), out = [];
    for (var s = 0; s < nseq; s++) {
      var xs = [], ys = [];
      if (task === "sine") { var ph = r() * 6.28; for (var t = 0; t <= T; t++) xs.push(+Math.sin(ph + t * 0.7).toFixed(3)); ys = xs.slice(1); xs = xs.slice(0, T); }
      else {
        for (t = 0; t < T; t++) xs.push(r() < 0.5 ? -1 : 1);
        if (task === "delay") ys = xs.map(function (x, t) { return t === 0 ? null : xs[t - 1] * 0.8; });
        if (task === "first") ys = xs.map(function (x, t) { return t === T - 1 ? xs[0] * 0.8 : null; });
      }
      out.push({ xs: xs, ys: ys });
    }
    return out;
  }
  var TASKS = { delay: "Echo: output the previous input (× 0.8)", first: "Remember the first input until the last step", sine: "Predict the next value of a sine wave" };
  function seqModel(c) {
    var H = c.H, cell = c.cell, names = seqNames(cell, H), G = GATES[cell];
    function unpack(P) {
      var o = {}, i = 0;
      G.forEach(function (gt) {
        var g = { Wx: [], Wh: [], b: [] };
        for (var j = 0; j < H; j++) g.Wx.push(P[i++]);
        for (j = 0; j < H; j++) { g.Wh.push([]); for (var k = 0; k < H; k++) g.Wh[j].push(P[i++]); }
        for (j = 0; j < H; j++) g.b.push(P[i++]);
        o[gt] = g;
      });
      o.Wy = []; for (var j = 0; j < H; j++) o.Wy.push(P[i++]);
      o.by = P[i++];
      return o;
    }
    function pre(g, x, hv) { var out = []; for (var j = 0; j < H; j++) out.push(A.add(A.add(A.mul(g.Wx[j], x), A.dot(g.Wh[j], hv)), g.b[j])); return out; }
    function run(P, xs) {
      var W = unpack(P), hv = [], cv = [], hs = [], ys = [];
      for (var j = 0; j < H; j++) { hv.push(w(0)); cv.push(w(0)); }
      xs.forEach(function (x) {
        if (cell === "rnn") hv = pre(W.h, x, hv).map(A.tanh);
        else if (cell === "lstm") {
          var f = pre(W.f, x, hv).map(A.sig), ii = pre(W.i, x, hv).map(A.sig), gg = pre(W.g, x, hv).map(A.tanh), oo = pre(W.o, x, hv).map(A.sig);
          cv = cv.map(function (cj, j) { return A.add(A.mul(f[j], cj), A.mul(ii[j], gg[j])); });
          hv = cv.map(function (cj, j) { return A.mul(oo[j], A.tanh(cj)); });
        } else {
          var z = pre(W.z, x, hv).map(A.sig), rr = pre(W.r, x, hv).map(A.sig);
          var rh = hv.map(function (hj, j) { return A.mul(rr[j], hj); }), cand = pre(W.c, x, rh).map(A.tanh);
          hv = hv.map(function (hj, j) { return A.add(A.mul(A.sub(1, z[j]), hj), A.mul(z[j], cand[j])); });
        }
        hs.push(hv);
        ys.push(A.add(A.dot(W.Wy, hv), W.by));
      });
      return { hs: hs, ys: ys };
    }
    function seqLoss(P, seq, X) {
      var o = run(P, X || seq.xs), tot = w(0), cnt = 0;
      seq.ys.forEach(function (t, i) { if (t !== null && t !== undefined) { tot = A.add(tot, A.scale(A.sq(A.sub(o.ys[i], t)), 0.5)); cnt++; } });
      return { L: cnt ? A.scale(tot, 1 / cnt) : tot, o: o };
    }
    return {
      names: names, run: run, seqLoss: seqLoss,
      loss: function (P) { var tot = w(0); c.data.forEach(function (s) { tot = A.add(tot, seqLoss(P, s).L); }); return A.scale(tot, 1 / c.data.length); }
    };
  }
  var RNN_START = { Wxh: [0.5, -0.3], Whh: [[0.4, -0.2], [0.3, 0.8]], bh: [0, 0.1], Why: [1.0, -0.6], by: 0 };
  var LSTM_START = { f: { w: 0.5, u: 0.3, b: 1.0 }, i: { w: 1.2, u: 0.2, b: -0.5 }, g: { w: 1.5, u: 0.4, b: 0 }, o: { w: 0.8, u: 0.3, b: 0.2 } };
  var GRU_START = { z: { w: 1.0, u: 0.5, b: -1.0 }, r: { w: 0.6, u: 0.4, b: 0.5 }, c: { w: 1.5, u: 0.8, b: 0 } };
  function seqInit(c, seed) {
    var names = seqNames(c.cell, c.H);
    if (!seed && c.cell === "rnn" && c.H === 2) { var s = RNN_START; return [s.Wxh[0], s.Wxh[1], s.Whh[0][0], s.Whh[0][1], s.Whh[1][0], s.Whh[1][1], s.bh[0], s.bh[1], s.Why[0], s.Why[1], s.by]; }
    if (!seed && c.H === 1 && c.cell !== "rnn") {
      var S0 = c.cell === "lstm" ? LSTM_START : GRU_START, v = [];
      GATES[c.cell].forEach(function (g) { v.push(S0[g].w, S0[g].u, S0[g].b); });
      return v.concat([1, 0]);
    }
    var r = rng(seed || 3), sc = 1 / Math.sqrt(c.H + 1);
    return names.map(function (nm) { return /^b|\.b\[|^by/.test(nm) ? (/^f\.b/.test(nm) ? 1 : 0) : +((r() * 2 - 1) * sc).toFixed(3); });
  }
  function seqStepParams(c, vals) {
    var xs = c.data[0].xs.map(function (x) { return +(+x).toFixed(3); }).slice(0, 8).join(", ");
    if (c.cell === "rnn" && c.H === 2) { var v = vals.map(function (x) { return +x.toFixed(4); }); return { xs: xs, Wxh: [[v[0]], [v[1]]], Whh: [[v[2], v[3]], [v[4], v[5]]], bh: [[v[6]], [v[7]]], Why: [[v[8], v[9]]], by: v[10] }; }
    if (c.H === 1 && c.cell !== "rnn") {
      var q = { xs: xs }, i = 0;
      GATES[c.cell].forEach(function (g) { q[g] = { w: +vals[i].toFixed(4), u: +vals[i + 1].toFixed(4), b: +vals[i + 2].toFixed(4) }; i += 3; });
      return q;
    }
    return null;
  }
  function seqStudio(el, spec) {
    var stepEl = adoptStep(el), api;
    var cell = spec.cell || "rnn";
    var c = { cell: cell, H: cell === "rnn" ? 2 : 1, task: cell === "rnn" ? "delay" : "first", T: cell === "rnn" ? 5 : 6, nseq: 6, seed: 5 };
    c.data = seqTasks(c.task, c.T, c.nseq, c.seed);
    var T = holder(seqModel, function () { return seqInit(c); }, cell === "rnn" ? 0.3 : 0.5, c);
    var canStep = function () { return !!seqStepParams(c, T.S.vals) && c.cell === cell; };
    function outTable() {
      var M = seqModel(c), P = T.S.vals.map(leaf), s = c.data[0], o = M.run(P, s.xs);
      return table(["t"].concat(s.xs.map(function (_, i) { return i + 1; })), [
        ["input x"].concat(s.xs.map(function (x) { return n(x, 3); })),
        ["target"].concat(s.ys.map(function (y) { return y === null ? "–" : n(y, 3); })),
        ["output y"].concat(o.ys.map(function (y) { return n(y.d, 3); }))], { cap: "First training sequence" });
    }
    function memory() {
      var M = seqModel(c), P = T.S.vals.map(leaf), s = c.data[0], X = s.xs.map(leaf), r = M.seqLoss(P, s, X);
      backward(r.L);
      var eh = r.o.hs.map(function (hv) { return Math.sqrt(hv.reduce(function (a, x) { return a + x.g * x.g; }, 0)); });
      var ex = X.map(function (x) { return Math.abs(x.g); });
      return { eh: eh, ex: ex };
    }
    var train = trainTab(T, {
      note: "Backpropagation through time: the loss of every step flows back through the whole unrolled sequence. Task: " + esc(TASKS[c.task]) + ". Change the task and the cell in Custom network.",
      extra: function () { return outTable(); },
      toStep: function () {
        var q = seqStepParams(c, T.S.vals);
        if (!q || c.cell !== cell) { alert("The step-by-step view here shows a " + CELLNAME[cell] + " with hidden size " + (cell === "rnn" ? 2 : 1) + ". Set that in Custom network first."); return; }
        goStep(api, stepEl, q);
      }
    });
    var mem = {
      id: "memory", label: "Memory and gradients",
      render: function (p) {
        var m = memory(), s = c.data[0];
        p.innerHTML = '<p class="ds-note">How far back can the error reach? Left: the size of the error signal ‖∂L/∂h<sub>t</sub>‖ at each hidden state of the first training sequence. Right: how much each input x<sub>t</sub> changes the loss, |∂L/∂x<sub>t</sub>|. With the task “Remember the first input”, the loss only looks at the last step, so the bars show how much of x₁ survives the trip.</p>' +
          '<div class="dl-row"><div class="ds-half"><div class="ds-cap">Error signal per time step (' + CELLNAME[c.cell] + ")</div>" + lineChart([{ name: "‖∂L/∂h‖", y: m.eh }], { min: 0, xlab: "time step 1 … " + s.xs.length, label: "Error signal per time step" }) + "</div>" +
          '<div class="ds-half"><div class="ds-cap">Influence of each input on the loss</div>' + bars(s.xs.map(function (_, i) { return "x<sub>" + (i + 1) + "</sub>"; }), m.ex, { d: 5, label: "input influence" }) + "</div></div>" +
          '<div class="ds-acts">' + btn("cmp", "Compare plain RNN, LSTM and GRU on this task") + "</div><div class='ds-cmp'></div>";
        p.onclick = function (e) {
          if (!e.target.closest('[data-act="cmp"]')) return;
          var out = [], names = [];
          ["rnn", "lstm", "gru"].forEach(function (ce) {
            var cc = Object.assign({}, c, { cell: ce }), M = seqModel(cc), v = seqInit(cc, 99), hist = [];
            for (var e2 = 0; e2 <= 150; e2++) {
              var G = grads(M, v); if (e2 % 5 === 0) hist.push(G.L);
              v = v.map(function (x, j) { return x - 0.5 * Math.max(-5, Math.min(5, G.g[j])); });
            }
            out.push({ name: CELLNAME[ce], y: hist });
          });
          p.querySelector(".ds-cmp").innerHTML = '<div class="ds-cap">Loss over 150 epochs, same task, same hidden size ' + c.H + ", same random start, learning rate 0.5</div>" + lineChart(out, { min: 0, xlab: "epochs (every 5th)", label: "Loss comparison" });
        };
      }
    };
    var arch = {
      id: "arch", label: "Architecture",
      render: function (p) {
        var Hh = c.H, G = GATES[c.cell].length, per = Hh + Hh * Hh + Hh;
        var eq = c.cell === "rnn" ? "h<sub>t</sub> = tanh(W<sub>x</sub>x<sub>t</sub> + W<sub>h</sub>h<sub>t−1</sub> + b)" :
          c.cell === "lstm" ? "f, i, o = σ(…),  g = tanh(…),  c<sub>t</sub> = f·c<sub>t−1</sub> + i·g,  h<sub>t</sub> = o·tanh(c<sub>t</sub>)" :
          "z, r = σ(…),  h̃ = tanh(W<sub>x</sub>x + W<sub>h</sub>(r·h<sub>t−1</sub>) + b),  h<sub>t</sub> = (1 − z)·h<sub>t−1</sub> + z·h̃";
        var cells = "", Tn = Math.min(c.T, 6);
        for (var t = 0; t < Tn; t++) cells += '<div class="ds-cell" style="--i:' + t + '"><small>x<sub>' + (t + 1) + "</sub></small><b>" + CELLNAME[c.cell] + "</b><small>y<sub>" + (t + 1) + "</sub></small></div>" + (t < Tn - 1 ? '<span class="ds-arrow">h →</span>' : "");
        p.innerHTML = '<div class="ds-pipe ds-unroll">' + cells + "</div><p class='ds-note'>" + eq + "</p>" +
          table(["part", "parameters"], [[G + " gate" + (G > 1 ? "s" : "") + " × (W<sub>x</sub>: " + Hh + " + W<sub>h</sub>: " + Hh + "×" + Hh + " + b: " + Hh + ")", G * per], ["output layer W<sub>y</sub> and b<sub>y</sub>", Hh + 1], ["<b>total</b>", "<b>" + (G * per + Hh + 1) + "</b>"]]) +
          '<p class="ds-note">Every time step uses the same weights. That is why the parameter count does not depend on the length of the sequence.</p>';
      }
    };
    var custom = {
      id: "custom", label: "Custom network",
      render: function (p) {
        var own = c.task === "own";
        p.innerHTML = '<p class="ds-note">Pick the cell, the hidden size and the task, or type your own sequence and targets. Then train it and look at the memory charts.</p>' +
          '<div class="dl-fs">' + selHtml("cell", c.cell, [["rnn", "plain RNN"], ["lstm", "LSTM"], ["gru", "GRU"]], "cell") + selHtml("H", c.H, [[1, "1"], [2, "2"], [3, "3"]], "hidden size") +
          selHtml("task", c.task, Object.keys(TASKS).map(function (k) { return [k, TASKS[k]]; }).concat([["own", "My own sequence (below)"]]), "task") + numHtml("T", c.T, "sequence length (3 to 10)", "1") + "</div>" +
          '<div class="dl-fs">' + txtHtml("xs", own ? c.data[0].xs.join(", ") : "1, -1, 1, 1, -1", "my own inputs", 0) + txtHtml("ys", own ? c.data[0].ys.map(function (y) { return y === null ? "-" : y; }).join(", ") : "-, -, -, -, 1", "my own targets (use - for no target)", 0) + "</div>" +
          '<p class="ds-err" hidden></p><div class="ds-acts">' + btn("apply", "Apply and go to Training", "") + btn("rand", "Random weights") + btn("open", "Open in Step by step") + "</div>" +
          '<p class="ds-note">The step-by-step view on this page shows a ' + CELLNAME[cell] + " with hidden size " + (cell === "rnn" ? 2 : 1) + ". Networks of that shape can be opened in it.</p>";
        function err(m) { var e = p.querySelector(".ds-err"); e.hidden = !m; e.textContent = m || ""; }
        p.onclick = function (e) {
          var b = e.target.closest("[data-act]"); if (!b) return;
          try {
            var nc = { cell: p.querySelector('[data-k="cell"]').value, H: +p.querySelector('[data-k="H"]').value, task: p.querySelector('[data-k="task"]').value, T: Math.round(+p.querySelector('[data-k="T"]').value) };
            if (!(nc.T >= 3 && nc.T <= 10)) throw new Error("Sequence length must be 3 to 10.");
            var data;
            if (nc.task === "own") {
              var xs = parseNums(p.querySelector('[data-k="xs"]').value, 2, 10, "Type");
              var ys = p.querySelector('[data-k="ys"]').value.split(/[\s,;]+/).filter(Boolean).map(function (s) { return s === "-" ? null : Number(s); });
              if (ys.length !== xs.length || ys.some(function (y) { return y !== null && !isFinite(y); })) throw new Error("Give one target per input, numbers or -.");
              if (!ys.some(function (y) { return y !== null; })) throw new Error("Give at least one target.");
              data = [{ xs: xs, ys: ys }]; nc.T = xs.length;
            } else data = seqTasks(nc.task, nc.T, c.nseq, c.seed);
            var reshape = nc.cell !== c.cell || nc.H !== c.H;
            Object.assign(c, nc); c.data = data;
            if (b.dataset.act === "rand") { T.tr.reset(seqInit(c, Math.floor(Math.random() * 1e6) + 1)); err("Random weights set. Press Apply to keep them and train."); return; }
            if (reshape || b.dataset.act === "apply") T.tr.reset(reshape ? seqInit(c) : T.S.vals);
            err("");
            if (b.dataset.act === "apply") api.show("train");
            if (b.dataset.act === "open") { var q = seqStepParams(c, T.S.vals); if (!q || c.cell !== cell) { err("Set the cell to " + CELLNAME[cell] + " and hidden size " + (cell === "rnn" ? 2 : 1) + " to open it in the step-by-step view."); return; } goStep(api, stepEl, q); }
          } catch (x) { err(x.message); }
        };
      }
    };
    api = makeStudio(el, { tabs: [stepTab(stepEl), arch, showAllTab(stepEl), gradTab(T), mem, train, custom].filter(Boolean) });
  }

  /* =====================================================================
     4. N-gram studio: playground and quiz
     ===================================================================== */
  function toks(s) { return String(s).toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/).filter(Boolean); }
  function ngramModel(text, N, k) {
    var lines = String(text).split(/\n+/).map(toks).filter(function (l) { return l.length; });
    var vocab = {}, counts = {}, ctx = {};
    lines.forEach(function (l) { l.forEach(function (w) { vocab[w] = 1; }); });
    vocab["</s>"] = 1;
    lines.forEach(function (l) {
      var s = []; for (var i = 1; i < N; i++) s.push("<s>"); s = s.concat(l, ["</s>"]);
      for (i = N - 1; i < s.length; i++) { var c = s.slice(i - N + 1, i).join(" "), g = (c ? c + " " : "") + s[i]; counts[g] = (counts[g] || 0) + 1; ctx[c] = (ctx[c] || 0) + 1; }
    });
    var V = Object.keys(vocab).length;
    function prob(c, wd) { var cg = (c ? c + " " : "") + wd, num = (counts[cg] || 0) + k, den = (ctx[c] || 0) + k * V; return den > 0 ? num / den : 0; }
    return { lines: lines, vocab: Object.keys(vocab), V: V, counts: counts, ctx: ctx, prob: prob, N: N, k: k };
  }
  function ngramStudio(el) {
    var stepEl = adoptStep(el), api;
    var pg = { text: "the cat sat on the mat\nthe dog sat on the rug\nthe cat saw the dog\na dog ran to the cat\nthe mat was red", N: 2, k: 0, ctx: "the", sent: "the dog sat on the mat", seed: 1 };
    var play = {
      id: "play", label: "Playground",
      render: function (p) {
        p.innerHTML = '<p class="ds-note">Type your own text and explore the model: which words follow a context, how likely a sentence is, and what the model writes by itself.</p>' +
          '<div class="dl-row">' + txtHtml("text", pg.text, "training text (one sentence per line)", 6) + '<div class="dl-fs dl-col">' +
          selHtml("N", pg.N, [[1, "unigram"], [2, "bigram"], [3, "trigram"], [4, "4-gram"]], "model") + numHtml("k", pg.k, "add-k smoothing (0 = none, 1 = add-one)", "0.1") +
          txtHtml("ctx", pg.ctx, "context: the previous word(s)", 0) + txtHtml("sent", pg.sent, "sentence to score", 0) + "</div></div><div class='ds-out'></div>";
        function draw() {
          var out = p.querySelector(".ds-out");
          try {
            var M = ngramModel(pg.text, pg.N, Math.max(0, pg.k));
            if (!M.lines.length) throw new Error("Type at least one sentence.");
            var cw = toks(pg.ctx); while (cw.length < pg.N - 1) cw.unshift("<s>"); cw = cw.slice(cw.length - (pg.N - 1));
            var c = cw.join(" ");
            var nexts = M.vocab.map(function (wd) { return [wd, M.prob(c, wd)]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
            var st = toks(pg.sent), s = []; for (var i = 1; i < pg.N; i++) s.push("<s>"); s = s.concat(st, ["</s>"]);
            var lp = 0, rows = [], zero = false;
            for (i = pg.N - 1; i < s.length; i++) { var cc = s.slice(i - pg.N + 1, i).join(" "), pr = M.prob(cc, s[i]); rows.push(["P(" + esc(s[i]) + (cc ? " | " + esc(cc) : "") + ")", n(pr, 4)]); if (pr === 0) zero = true; else lp += Math.log(pr); }
            var ppl = zero ? Infinity : Math.exp(-lp / (s.length - pg.N + 1));
            var top = Object.keys(M.counts).sort(function (a, b) { return M.counts[b] - M.counts[a]; }).slice(0, 8).map(function (g) { return [esc(g), M.counts[g]]; });
            out.innerHTML = '<div class="ds-stat"><span>vocabulary <b>' + M.V + '</b> words (with &lt;/s&gt;)</span><span>distinct ' + pg.N + "-grams <b>" + Object.keys(M.counts).length + "</b></span></div>" +
              '<div class="dl-row"><div class="ds-half"><div class="ds-cap">Most likely next words after “' + esc(c || "(no context)") + "”</div>" + (nexts.length ? bars(nexts.map(function (x) { return esc(x[0]); }), nexts.map(function (x) { return x[1]; }), { d: 3 }) : "<p>This context never appears. Add smoothing (k &gt; 0).</p>") + "</div>" +
              '<div class="ds-half">' + table(["most frequent " + pg.N + "-grams", "count"], top) + "</div></div>" +
              table(["factor", "probability"], rows, { cap: "Sentence probability, word by word" }) +
              '<div class="ds-stat"><span>log probability <b>' + (zero ? "−∞" : n(lp, 4)) + "</b></span><span>perplexity <b>" + (zero ? "∞ (a factor is 0: try k &gt; 0)" : n(ppl, 3)) + "</b></span></div>" +
              '<div class="ds-acts">' + btn("gen", "Generate a sentence") + "</div><p class='ds-gen'></p>";
          } catch (e) { out.innerHTML = '<p class="ds-err">' + esc(e.message) + "</p>"; }
        }
        function gen() {
          var M = ngramModel(pg.text, pg.N, Math.max(0, pg.k)), r = rng(pg.seed++ * 7919), s = []; for (var i = 1; i < pg.N; i++) s.push("<s>");
          var words = [];
          for (var t = 0; t < 20; t++) {
            var c = s.slice(s.length - (pg.N - 1)).join(""); c = s.slice(s.length - (pg.N - 1)).join(" ");
            var pr = M.vocab.map(function (wd) { return M.prob(pg.N === 1 ? "" : c, wd); }), tot = pr.reduce(function (a, b) { return a + b; }, 0);
            if (tot <= 0) break;
            var u = r() * tot, j = 0; while (j < pr.length - 1 && u > pr[j]) { u -= pr[j]; j++; }
            var wd = M.vocab[j]; if (wd === "</s>") break; words.push(wd); s.push(wd);
          }
          p.querySelector(".ds-gen").innerHTML = "<b>Generated:</b> " + esc(words.join(" ") || "(the model ended the sentence at once)");
        }
        p.oninput = function (e) { var k = e.target.dataset.k; if (!k) return; pg[k] = k === "N" ? +e.target.value : k === "k" ? (+e.target.value || 0) : e.target.value; draw(); };
        p.onclick = function (e) { if (e.target.closest('[data-act="gen"]')) gen(); };
        draw();
      }
    };
    var quiz = (function () {
      var score = 0, asked = 0, qn = null, seed = 1;
      var corpus = "i like green tea\ni like black tea\nyou like green apples\ni eat green apples\nyou eat red apples";
      function make() {
        var r = rng(seed++ * 104729), M = ngramModel(corpus, 2, 0), M1 = ngramModel(corpus, 2, 1);
        var bigrams = Object.keys(M.counts).filter(function (g) { return g.indexOf("<s>") < 0 && g.indexOf("</s>") < 0; });
        var g = bigrams[Math.floor(r() * bigrams.length)], parts = g.split(" "), a = parts[0], b = parts[1];
        var type = Math.floor(r() * 5), q = {};
        function opts(right, cands) { var o = [right]; cands.forEach(function (x) { if (o.indexOf(x) < 0 && o.length < 4) o.push(x); }); for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = o[i]; o[i] = o[j]; o[j] = t; } return o; }
        if (type === 0) { var c = M.counts[g]; q = { q: "How many times does the bigram “" + a + " " + b + "” appear in the corpus?", right: String(c), opts: opts(String(c), [String(c + 1), String(Math.max(0, c - 1)), String(c + 2), "0"]), why: "Count it directly: “" + a + " " + b + "” appears " + c + " time(s)." }; }
        if (type === 1) { var pr = M.counts[g] / M.ctx[a]; q = { q: "With no smoothing, what is P(" + b + " | " + a + ")?", right: n(pr, 3), opts: opts(n(pr, 3), [n(1 / M.ctx[a] / 2, 3), n(Math.min(1, pr + 0.25), 3), n(M.counts[g] / M.V, 3), "1"]), why: "count(" + a + " " + b + ") / count(" + a + " as a context) = " + M.counts[g] + " / " + M.ctx[a] + "." }; }
        if (type === 2) { var p1 = (M.counts[g] + 1) / (M.ctx[a] + M.V); q = { q: "With add-one smoothing (V = " + M.V + " including &lt;/s&gt;), what is P(" + b + " | " + a + ")?", right: n(p1, 3), opts: opts(n(p1, 3), [n(M.counts[g] / M.ctx[a], 3), n((M.counts[g] + 1) / (M.ctx[a] + 1), 3), n(1 / M.V, 3)]), why: "(count + 1) / (context count + V) = (" + M.counts[g] + " + 1) / (" + M.ctx[a] + " + " + M.V + ")." }; }
        if (type === 3) {
          var foll = M.vocab.map(function (wd) { return [wd, M.counts[a + " " + wd] || 0]; }).sort(function (x, y) { return y[1] - x[1]; });
          var best = foll[0][0];
          q = { q: "With a bigram model, which word is most likely to follow “" + a + "”?", right: best, opts: opts(best, M.vocab.filter(function (x) { return x !== best && x !== "</s>"; }).slice(0, 6)), why: "“" + a + " " + best + "” has the highest count after “" + a + "” (" + foll[0][1] + ")." };
          if (foll[1] && foll[1][1] === foll[0][1]) { q.q += " (Ties go to the word listed first.)"; }
        }
        if (type === 4) { var unseen = M.vocab.filter(function (wd) { return wd !== "</s>" && !M.counts[a + " " + wd]; })[0] || "tea"; q = { q: "Without smoothing, what is P(" + unseen + " | " + a + ")?", right: "0", opts: opts("0", [n(1 / M.V, 3), n(1 / M1.V, 3), "1"]), why: "“" + a + " " + unseen + "” never appears, so its maximum-likelihood probability is 0. That is the problem smoothing solves." }; }
        return q;
      }
      return {
        id: "quiz", label: "Quiz",
        render: function (p) {
          function draw(feedback) {
            if (!qn) qn = make();
            p.innerHTML = '<p class="ds-note">Questions are made from this small corpus, so there is always a new one:</p><pre class="ds-corpus">' + esc(corpus) + "</pre>" +
              '<div class="ds-q"><p><b>' + qn.q + '</b></p><div class="ds-opts">' + qn.opts.map(function (o) { return '<button type="button" class="btn ghost" data-ans="' + esc(o) + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
              (feedback || "") + '</div><div class="ds-stat"><span>score <b>' + score + " / " + asked + "</b></span></div>" + '<div class="ds-acts">' + btn("next", "New question") + btn("zero", "Reset score") + "</div>";
          }
          draw();
          p.onclick = function (e) {
            var a = e.target.closest("[data-ans]");
            if (a && qn && !qn.done) { qn.done = true; asked++; var ok = a.dataset.ans === qn.right; if (ok) score++; draw('<p class="' + (ok ? "ds-ok" : "ds-bad") + '">' + (ok ? "Correct. " : "Not quite: the answer is " + esc(qn.right) + ". ") + qn.why + "</p>"); return; }
            var b = e.target.closest("[data-act]"); if (!b) return;
            if (b.dataset.act === "next") { qn = make(); draw(); }
            if (b.dataset.act === "zero") { score = 0; asked = 0; draw(); }
          };
        }
      };
    })();
    api = makeStudio(el, { tabs: [stepTab(stepEl), showAllTab(stepEl), play, quiz].filter(Boolean) });
  }

  /* =====================================================================
     5. Transformer studio: clickable architecture and a size calculator
     ===================================================================== */
  var TBLOCKS = [
    { id: "tok", label: "Tokens", y: 520, step: /tokenise/i, d: "The text is split into tokens and each token gets an id from the vocabulary. Real models use sub-word pieces, so a rare word becomes several tokens.", shape: "L ids" },
    { id: "emb", label: "Token embedding", y: 470, step: /embedding/i, d: "Each id picks one row of a learned table. The row is a vector of d_model numbers that the model adjusts during training.", shape: "L × d_model", par: function (c) { return c.vocab * c.d; } },
    { id: "pos", label: "+ Positional encoding", y: 420, step: /positional/i, d: "Attention treats its input as a set, so the position of each token is added to its vector. Fixed sine and cosine waves, or learned position vectors, both work.", shape: "L × d_model", par: function (c) { return c.learnedPos ? c.ctx * c.d : 0; } },
    { id: "attn", label: "Masked multi-head attention", y: 350, block: true, step: /quer|attention|score/i, d: "Every token builds a query, a key and a value. Each token's query is compared with every key; softmax turns the scores into weights, and the token's new vector is the weighted sum of the values. Several heads do this in parallel on smaller slices and their outputs are joined. In a decoder, the mask stops a token from looking at later tokens.", shape: "L × d_model (weights L × L per head)", par: function (c) { return 4 * c.d * c.d + 4 * c.d; } },
    { id: "an1", label: "Add & layer norm", y: 300, block: true, step: /residual|norm/i, d: "The attention output is added back to its input (the grey skip line), then each vector is normalised to mean 0 and variance 1 and rescaled by learned gain and bias. The skip line lets gradients reach early layers easily.", shape: "L × d_model", par: function (c) { return 2 * c.d; } },
    { id: "ffn", label: "Feed-forward network", y: 240, block: true, step: /feed|ffn/i, d: "The same two-layer network is applied to each token on its own: expand to 4 × d_model with a ReLU or GELU, then project back. Most of a Transformer's parameters live here.", shape: "L × d_model (inside: L × 4·d_model)", par: function (c) { return 2 * 4 * c.d * c.d + 4 * c.d + c.d; } },
    { id: "an2", label: "Add & layer norm", y: 190, block: true, step: /second residual/i, d: "A second skip line and normalisation, exactly as after attention. The block's output has the same shape as its input, so blocks can be stacked N times.", shape: "L × d_model", par: function (c) { return 2 * c.d; } },
    { id: "lin", label: "Linear to vocabulary", y: 120, step: null, d: "The final vector of each position is multiplied by a d_model × vocabulary matrix to give one score (logit) per word. Many models reuse the embedding table here (weight tying).", shape: "L × vocab", par: function (c) { return c.tie ? 0 : c.vocab * c.d; } },
    { id: "soft", label: "Softmax → next token", y: 70, step: null, d: "Softmax turns the logits into probabilities. During generation the model picks the next token from the last position's distribution, appends it and runs again.", shape: "L × vocab probabilities" }
  ];
  function transformerStudio(el) {
    var stepEl = adoptStep(el), api, sel = "attn";
    var calc = { d: 768, heads: 12, layers: 12, vocab: 50257, ctx: 1024, learnedPos: true, tie: true };
    function diagram() {
      var s = '<svg viewBox="40 20 460 560" class="ds-tf" role="group" aria-label="Transformer architecture, read from bottom to top">';
      s += '<rect x="110" y="170" width="300" height="225" rx="14" class="ds-tfn"/><text x="415" y="164" class="ds-ax" text-anchor="end">× N layers</text>';
      s += '<path d="M120 390 H100 V310 H120" class="ds-skip"/><path d="M120 280 H100 V200 H120" class="ds-skip"/>';
      for (var i = TBLOCKS.length - 1; i > 0; i--) s += '<line x1="260" x2="260" y1="' + (TBLOCKS[i].y - 6) + '" y2="' + (TBLOCKS[i - 1].y + 32) + '" class="ds-flow"/>';
      TBLOCKS.forEach(function (b) {
        s += '<g class="ds-tfb' + (b.id === sel ? " on" : "") + '" data-b="' + b.id + '" tabindex="0" role="button" aria-label="' + esc(b.label) + '"><rect x="130" y="' + (b.y - 6) + '" width="260" height="36" rx="9"/><text x="260" y="' + (b.y + 17) + '">' + esc(b.label) + "</text></g>";
      });
      return s + '<text x="260" y="572" class="ds-ax" text-anchor="middle">input text</text><text x="260" y="40" class="ds-ax" text-anchor="middle">next-token probabilities</text></svg>';
    }
    function detail() {
      var b = TBLOCKS.filter(function (x) { return x.id === sel; })[0];
      var toy = { d: 4, vocab: 9, ctx: 6, learnedPos: false, tie: false };
      return "<h4>" + esc(b.label) + "</h4><p>" + b.d + "</p>" + table(["", "parameters"], [["toy model in this lab (d_model = 4)", b.par ? Math.round(b.par(toy)).toLocaleString("en") : "0"], ["size set in Model size (d_model = " + calc.d + ")", b.par ? Math.round(b.par(calc)).toLocaleString("en") : "0"]]) + '<p class="ds-note">Shape of the output: ' + b.shape + ".</p>" +
        (b.step ? '<div class="ds-acts">' + btn("see", "See it in Step by step") + "</div>" : '<p class="ds-note">The step-by-step demo on this page stops at the block output, so this part is described here only.</p>');
    }
    var arch = {
      id: "arch", label: "Architecture",
      render: function (p) {
        p.innerHTML = '<p class="ds-note">Read from the bottom up. Click a block to open it; the grey side lines are the skip (residual) connections.</p><div class="dl-row"><div class="ds-tfw">' + diagram() + '</div><div class="ds-tfd" aria-live="polite">' + detail() + "</div></div>";
        p.onclick = function (e) {
          var g = e.target.closest("[data-b]");
          if (g) { sel = g.dataset.b; p.querySelector(".ds-tfw").innerHTML = diagram(); p.querySelector(".ds-tfd").innerHTML = detail(); return; }
          if (e.target.closest('[data-act="see"]') && stepEl && stepEl.dlSteps) {
            var b = TBLOCKS.filter(function (x) { return x.id === sel; })[0], steps = stepEl.dlSteps(), k = -1;
            for (var i = 0; b.step && i < steps.length; i++) if (b.step.test(steps[i].t)) { k = i; break; }
            api.show("step"); if (k >= 0 && stepEl.dlGo) stepEl.dlGo(k);
            stepEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        };
        p.onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-b]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } };
      }
    };
    var size = {
      id: "size", label: "Model size",
      render: function (p) {
        p.innerHTML = '<p class="ds-note">How many numbers does a Transformer learn? Set the sizes; the defaults are those of a small GPT-2 model.</p><div class="dl-fs">' +
          numHtml("d", calc.d, "d_model", "64") + numHtml("heads", calc.heads, "attention heads", "1") + numHtml("layers", calc.layers, "layers N", "1") + numHtml("vocab", calc.vocab, "vocabulary", "1000") + numHtml("ctx", calc.ctx, "context length", "128") +
          '<label class="dl-f dl-chk"><input type="checkbox" data-k="learnedPos"' + (calc.learnedPos ? " checked" : "") + '><span>learned positions</span></label><label class="dl-f dl-chk"><input type="checkbox" data-k="tie"' + (calc.tie ? " checked" : "") + "><span>output shares the embedding table</span></label></div><div class='ds-sz'></div>";
        function draw() {
          var c = calc, out = p.querySelector(".ds-sz");
          if (!(c.d > 0 && c.heads > 0 && c.layers > 0 && c.vocab > 0 && c.ctx > 0)) { out.innerHTML = '<p class="ds-err">Every size must be a positive number.</p>'; return; }
          var per = TBLOCKS[3].par(c) + TBLOCKS[4].par(c) + TBLOCKS[5].par(c) + TBLOCKS[6].par(c);
          var emb = c.vocab * c.d + (c.learnedPos ? c.ctx * c.d : 0), head = c.tie ? 0 : c.vocab * c.d, fin = 2 * c.d, tot = emb + c.layers * per + fin + head;
          var fmt = function (x) { return x >= 1e9 ? n(x / 1e9, 2) + " billion" : x >= 1e6 ? n(x / 1e6, 1) + " million" : Math.round(x).toLocaleString("en"); };
          out.innerHTML = (c.d % c.heads ? '<p class="ds-warn">d_model should divide evenly by the number of heads (now ' + n(c.d / c.heads, 2) + " per head).</p>" : "") +
            table(["part", "parameters"], [["embeddings (tokens" + (c.learnedPos ? " and positions" : "") + ")", fmt(emb)], ["one block: attention " + fmt(TBLOCKS[3].par(c)) + ", feed-forward " + fmt(TBLOCKS[5].par(c)) + ", 2 norms", fmt(per)], [c.layers + " blocks", fmt(c.layers * per)], ["final norm", fmt(fin)], ["output layer", c.tie ? "shared with embeddings" : fmt(head)], ["<b>total</b>", "<b>" + fmt(tot) + "</b>"]]) +
            '<p class="ds-note">Attention weights per head per layer: a ' + c.ctx + " × " + c.ctx + " table, " + fmt(c.ctx * c.ctx) + " numbers, recomputed for every input. Each head works on " + n(c.d / c.heads, 1) + " of the " + c.d + " dimensions.</p>";
        }
        p.oninput = function (e) { var k = e.target.dataset.k; if (!k) return; calc[k] = e.target.type === "checkbox" ? e.target.checked : +e.target.value; draw(); };
        draw();
      }
    };
    api = makeStudio(el, { tabs: [stepTab(stepEl), arch, showAllTab(stepEl), size].filter(Boolean) });
  }

  /* =====================================================================
     6. Concept gallery: animated diagrams for RAG and agents
     ===================================================================== */
  var CONCEPTS = [
    { id: "chunk", t: "Chunking", lv: "beginner", s: ["document", "split", "chunks"], d: "Long documents are cut into overlapping pieces small enough to embed and to fit in a prompt.", u: "Always, before indexing. Chunk size trades context for precision." },
    { id: "embed", t: "Embeddings", lv: "beginner", s: ["text", "encoder", "vector"], d: "An encoder turns each chunk into a vector, so that texts with similar meaning sit close together.", u: "For semantic search, when the words of the question and the answer differ." },
    { id: "vsearch", t: "Vector search", lv: "beginner", s: ["question", "vector", "nearest chunks"], d: "The question is embedded too, and the chunks with the highest cosine similarity are returned.", u: "The core retrieval step of most RAG systems." },
    { id: "kw", t: "Keyword search (BM25)", lv: "beginner", s: ["question", "word match", "ranked chunks"], d: "Scores chunks by how often the question's rare words appear in them. Fast and exact for names and codes.", u: "When users search for exact terms, ids or error messages." },
    { id: "hybrid", t: "Hybrid search", lv: "intermediate", s: ["keyword list", "vector list", "fused ranking"], d: "Runs both searches and merges the two ranked lists, for example with reciprocal rank fusion.", u: "When both exact terms and meaning matter, which is most real questions." },
    { id: "rerank", t: "Re-ranking", lv: "intermediate", s: ["top 20", "cross-encoder", "top 3"], d: "A slower, more accurate model reads the question with each candidate and re-orders the short list.", u: "When the first search finds the right chunk but ranks it too low." },
    { id: "prompt", t: "Prompt assembly", lv: "beginner", s: ["chunks", "template", "prompt"], d: "The best chunks are pasted into a template with the question and an instruction to answer only from them.", u: "Every RAG answer. The instruction reduces made-up answers." },
    { id: "cite", t: "Citations", lv: "intermediate", s: ["answer", "source ids", "checked claims"], d: "Each chunk carries an id; the model cites the ids it used, so a reader can check every claim.", u: "Whenever answers must be trusted or audited." },
    { id: "tool", t: "Tool calling", lv: "intermediate", s: ["request", "choose tool", "result"], d: "The model writes a structured call such as calculator(12*7); the program runs it and returns the result.", u: "For maths, live data or actions the model cannot do in text." },
    { id: "react", t: "Reason–act loop", lv: "intermediate", s: ["think", "act", "observe"], d: "The agent alternates a short plan, one tool call and reading the result, until it can answer.", u: "Multi-step tasks where the next step depends on the last result." },
    { id: "planner", t: "Planner and workers", lv: "advanced", s: ["planner", "workers", "merger"], d: "A planner splits the task, specialised workers solve the parts in parallel, and a merger combines their answers.", u: "Large tasks with independent parts, such as research across sources." },
    { id: "memory", t: "Memory", lv: "advanced", s: ["conversation", "summary store", "recall"], d: "Older turns are summarised and stored; relevant memories are retrieved into later prompts.", u: "Long conversations that outgrow the context window." },
    { id: "guard", t: "Guardrails", lv: "advanced", s: ["input check", "model", "output check"], d: "Rules or classifiers check inputs and outputs: block unsafe requests, remove private data, require citations.", u: "Any system that faces the public or handles private data." },
    { id: "eval", t: "Evaluation", lv: "advanced", s: ["test questions", "system", "scores"], d: "A fixed set of questions with known answers measures retrieval hit rate and answer faithfulness after every change.", u: "Before and after changing chunk size, models or prompts." }
  ];
  function conceptSvg(c, i) {
    var x = [2, 108, 214], s = '<svg viewBox="0 0 300 64" class="ds-anim" role="img" aria-label="' + esc(c.s.join(" to ")) + '">';
    s += '<path d="M86 32 H108 M192 32 H214" class="ds-apath"/>';
    c.s.forEach(function (lab, k) {
      var lines = [lab];
      if (lab.length > 9) { var sp = lab.indexOf(" "), hy = lab.indexOf("-"); if (sp > 0) lines = [lab.slice(0, sp), lab.slice(sp + 1)]; else if (hy > 0) lines = [lab.slice(0, hy + 1), lab.slice(hy + 1)]; }
      var long = Math.max.apply(null, lines.map(function (ln) { return ln.length; })) > 10;
      s += '<g class="ds-astage" style="--k:' + k + '"><rect x="' + x[k] + '" y="6" width="84" height="52" rx="9"/>' + lines.map(function (ln, j) { return '<text x="' + (x[k] + 42) + '" y="' + (lines.length === 1 ? 36.5 : 29 + j * 15) + '"' + (long ? ' style="font-size:11px"' : "") + ">" + esc(ln) + "</text>"; }).join("") + "</g>";
    });
    s += '<circle r="4" class="ds-adot a1" style="--h:' + (i * 37 % 360) + '"/><circle r="4" class="ds-adot a2" style="--h:' + (i * 37 % 360) + '"/>';
    return s + "</svg>";
  }
  function galleryStudio(el) {
    var key = "dlstudio-bookmarks", marks = {};
    try { marks = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { marks = {}; }
    var st = { lv: "all", only: false, paused: false, speed: 1 };
    el.innerHTML = '<div class="ds-ghead"><p class="ds-note">' + CONCEPTS.length + " ideas behind retrieval-augmented generation and agents, each with a moving diagram. Filter by level, bookmark the ones to revise, and slow the animations down.</p>" +
      '<div class="ds-acts ds-filt" role="group" aria-label="Filter by level">' + ["all", "beginner", "intermediate", "advanced"].map(function (l) { return '<button type="button" class="btn ghost" data-lv="' + l + '">' + (l === "all" ? "All levels" : l[0].toUpperCase() + l.slice(1)) + "</button>"; }).join("") + "</div>" +
      '<div class="ds-acts">' + btn("pause", "❚❚ Pause animations") + btn("restart", "Restart animations") + '<label class="dl-f"><span>speed</span><select class="ds-spd"><option value="2">slow</option><option value="1" selected>normal</option><option value="0.5">fast</option></select></label>' +
      btn("only", "Bookmarked only (<span class='ds-bc'>0</span>)") + btn("clear", "Clear filters") + "</div></div><div class='ds-cards'></div>" +
      '<p class="ds-note">These are teaching animations, not a live AI system. The step-by-step demos above compute real numbers for a tiny RAG pipeline and a planner with workers.</p>';
    var box = el.querySelector(".ds-cards");
    function draw() {
      var list = CONCEPTS.filter(function (c) { return (st.lv === "all" || c.lv === st.lv) && (!st.only || marks[c.id]); });
      box.innerHTML = list.length ? list.map(function (c) {
        var i = CONCEPTS.indexOf(c);
        return '<article class="ds-card"><div class="ds-cardh"><h4>' + esc(c.t) + '</h4><span class="ds-lv ' + c.lv + '">' + c.lv + '</span><button type="button" class="ds-mark' + (marks[c.id] ? " on" : "") + '" data-mark="' + c.id + '" aria-pressed="' + !!marks[c.id] + '" aria-label="Bookmark ' + esc(c.t) + '">' + (marks[c.id] ? "★" : "☆") + "</button></div>" +
          conceptSvg(c, i) + "<p>" + esc(c.d) + '</p><p class="ds-use"><b>Use it:</b> ' + esc(c.u) + "</p></article>";
      }).join("") : '<p class="ds-note">No ideas match. Clear the filters.</p>';
      el.querySelector(".ds-bc").textContent = Object.keys(marks).filter(function (k) { return marks[k]; }).length;
      Array.prototype.forEach.call(el.querySelectorAll("[data-lv]"), function (b) { b.classList.toggle("on", b.dataset.lv === st.lv); });
      el.querySelector('[data-act="only"]').classList.toggle("on", st.only);
      el.classList.toggle("ds-paused", st.paused);
      el.style.setProperty("--spd", st.speed);
    }
    el.addEventListener("click", function (e) {
      var l = e.target.closest("[data-lv]"); if (l) { st.lv = l.dataset.lv; draw(); return; }
      var m = e.target.closest("[data-mark]");
      if (m) { marks[m.dataset.mark] = !marks[m.dataset.mark]; try { localStorage.setItem(key, JSON.stringify(marks)); } catch (x) {} draw(); return; }
      var b = e.target.closest("[data-act]"); if (!b) return;
      var a = b.dataset.act;
      if (a === "pause") { st.paused = !st.paused; b.textContent = st.paused ? "▶ Play animations" : "❚❚ Pause animations"; }
      if (a === "restart") { box.innerHTML = ""; }
      if (a === "only") st.only = !st.only;
      if (a === "clear") { st.lv = "all"; st.only = false; }
      draw();
    });
    el.querySelector(".ds-spd").addEventListener("change", function () { st.speed = +this.value; draw(); });
    draw();
  }

  /* ---------- mount ---------- */
  var KINDS = { nn: nnStudio, cnn: cnnStudio, seq: seqStudio, ngram: ngramStudio, transformer: transformerStudio, gallery: galleryStudio };
  function mount(el) {
    var f = KINDS[el.dataset.kind]; if (!f || el.dataset.ready) return;
    el.dataset.ready = "1";
    var spec = {}; try { spec = el.dataset.spec ? JSON.parse(el.dataset.spec) : {}; } catch (e) {}
    try { f(el, spec); } catch (e) { el.innerHTML = '<p class="ds-err">This interactive part could not start: ' + esc(e.message) + "</p>"; if (typeof console !== "undefined") console.error(e); }
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { A: A, backward: backward, grads: grads, lossOf: lossOf, nnModel: nnModel, nnInit: nnInit, cnnModel: cnnModel, cnnInit: cnnInit, seqModel: seqModel, seqInit: seqInit, seqTasks: seqTasks, ngramModel: ngramModel, NN_DATA: NN_DATA, CNN_DATA: CNN_DATA };
  if (typeof document !== "undefined") {
    var init = function () { Array.prototype.forEach.call(document.querySelectorAll(".dlstudio"), mount); };
    // after dllab.js has mounted the step-by-step views
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  }
})();
