/* Deep learning step-by-step labs (AI course, labs 17 to 24).
   <div class="dllab" data-kind="nn|cnn|rnn|lstm|gru|ngram|transformer|rag|agents" data-spec='{"params":{...}}'></div>
   Every kind has defaults(), controls(params) -> html, compute(params) -> {steps:[{t, m:[html lines], v:html}]}.
   All numbers on screen are computed here from the reader's inputs. No network calls. */
(function () {
  "use strict";

  /* ---------- small helpers ---------- */
  function n(x, d) {
    if (d === undefined) d = 4;
    if (typeof x !== "number" || !isFinite(x)) return String(x);
    var s = x.toFixed(d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    if (s === "-0") s = "0";
    return s;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function p(x, d) { var s = n(x, d); return x < 0 ? "(" + s + ")" : s; }   // wrap negatives in a product
  var sig = function (z) { return 1 / (1 + Math.exp(-z)); };
  function dot(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  function matvec(M, v) { return M.map(function (r) { return dot(r, v); }); }
  function matmul(A, B) { return A.map(function (r) { return B[0].map(function (_, j) { var s = 0; for (var k = 0; k < r.length; k++) s += r[k] * B[k][j]; return s; }); }); }
  function T(A) { return A[0].map(function (_, j) { return A.map(function (r) { return r[j]; }); }); }
  function add(a, b) { return a.map(function (x, i) { return Array.isArray(x) ? add(x, b[i]) : x + b[i]; }); }
  function parseList(s, max) {
    var v = String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number);
    if (!v.length || v.some(function (x) { return !isFinite(x); })) throw new Error("Type numbers separated by commas, for example 1, 0.5, -1");
    if (v.length > max) throw new Error("Use at most " + max + " numbers.");
    return v;
  }
  function S(t, m, v) { return { t: t, m: m || [], v: v || "" }; }
  function sub(a, b) { return a + "<sub>" + b + "</sub>"; }
  function num(name, val, label, step) {
    return '<label class="dl-f"><span>' + label + '</span><input type="number" step="' + (step || "0.1") + '" data-p="' + name + '" value="' + esc(val) + '"></label>';
  }
  function txt(name, val, label, wide) {
    return '<label class="dl-f' + (wide ? " dl-wide" : "") + '"><span>' + label + '</span><input type="text" data-p="' + name + '" value="' + esc(val) + '" spellcheck="false"></label>';
  }
  function sel(name, val, label, opts) {
    return '<label class="dl-f"><span>' + label + '</span><select data-p="' + name + '">' + opts.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") + "</select></label>";
  }
  function chk(name, val, label) {
    return '<label class="dl-f dl-chk"><input type="checkbox" data-p="' + name + '"' + (val ? " checked" : "") + "><span>" + label + "</span></label>";
  }
  function btn(preset, label) { return '<button type="button" class="btn ghost dl-pre" data-preset="' + preset + '">' + label + "</button>"; }
  function gridInputs(name, M, label) {
    var h = '<div class="dl-gin"><span>' + label + '</span><table class="dl-ginp">';
    M.forEach(function (r, i) { h += "<tr>" + r.map(function (x, j) { return '<td><input type="number" step="1" data-p="' + name + "." + i + "." + j + '" value="' + esc(x) + '" aria-label="' + esc(label) + " row " + (i + 1) + " column " + (j + 1) + '"></td>'; }).join("") + "</tr>"; });
    return h + "</table></div>";
  }
  /* matrix shown as a table. o: {hi: Set "r,c", hi2: Set, dim: Set, rows: [labels], cols: [labels], d: decimals, blank: fn(r,c) -> true to hide, cls: fn(v) -> class, cap} */
  function mat(M, o) {
    o = o || {};
    var d = o.d === undefined ? 3 : o.d;
    var h = '<div class="dl-matw">' + (o.cap ? '<div class="dl-cap">' + o.cap + "</div>" : "") + '<table class="dl-mat">';
    if (o.cols) h += "<tr>" + (o.rows ? "<th></th>" : "") + o.cols.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr>";
    M.forEach(function (r, i) {
      h += "<tr>" + (o.rows ? "<th>" + o.rows[i] + "</th>" : "");
      r.forEach(function (x, j) {
        var k = i + "," + j, c = [];
        if (o.hi && o.hi.has(k)) c.push("hi");
        if (o.hi2 && o.hi2.has(k)) c.push("hi2");
        if (o.dim && o.dim.has(k)) c.push("dim");
        if (o.cls) { var cc = o.cls(x, i, j); if (cc) c.push(cc); }
        var blank = o.blank && o.blank(i, j);
        var style = "";
        if (o.heat && !blank && typeof x === "number") style = ' style="--w:' + Math.max(0, Math.min(1, x)).toFixed(3) + '"';
        h += "<td" + (c.length ? ' class="' + c.join(" ") + '"' : "") + style + ">" + (blank ? "" : typeof x === "number" ? n(x, d) : esc(x)) + "</td>";
      });
      h += "</tr>";
    });
    return h + "</table></div>";
  }
  function setOf(list) { return new Set(list); }
  function row(cells) { return '<div class="dl-row">' + cells.join("") + "</div>"; }

  var KINDS = {};

  /* =====================================================================
     1. Neural network: 2 inputs, 2 hidden neurons, 1 output, one training step
     ===================================================================== */
  var ACT = {
    sigmoid: { f: sig, d: function (z, a) { return a * (1 - a); }, name: "σ", dtxt: function (a) { return "σ'(z) = h(1 − h) = " + n(a) + " × " + p(1 - a) ; } },
    tanh: { f: Math.tanh, d: function (z, a) { return 1 - a * a; }, name: "tanh", dtxt: function (a) { return "tanh'(z) = 1 − h² = 1 − " + p(a) + "²"; } },
    relu: { f: function (z) { return Math.max(0, z); }, d: function (z) { return z > 0 ? 1 : 0; }, name: "ReLU", dtxt: function (a, z) { return "ReLU'(z) = " + (z > 0 ? "1 because z > 0" : "0 because z ≤ 0"); } }
  };
  function nnForward(q) {
    var A = ACT[q.act];
    var z1 = q.w11 * q.x1 + q.w21 * q.x2 + q.b1, h1 = A.f(z1);
    var z2 = q.w12 * q.x1 + q.w22 * q.x2 + q.b2, h2 = A.f(z2);
    var zo = q.v1 * h1 + q.v2 * h2 + q.bo, y = sig(zo);
    return { z1: z1, h1: h1, z2: z2, h2: h2, zo: zo, y: y, L: 0.5 * (y - q.t) * (y - q.t) };
  }
  var NNW = ["w11", "w21", "b1", "w12", "w22", "b2", "v1", "v2", "bo"];
  function nnSvg(q, s) {
    // s: {show:{key:val}, hiN:[], hiE:[], g:{edge:grad}, nw: weights to show (new)}
    var P = { x1: [60, 70], x2: [60, 200], h1: [240, 70], h2: [240, 200], o: [420, 135] };
    var E = [["w11", "x1", "h1"], ["w21", "x2", "h1"], ["w12", "x1", "h2"], ["w22", "x2", "h2"], ["v1", "h1", "o"], ["v2", "h2", "o"]];
    var W = s.nw || q;
    var h = '<svg viewBox="0 0 500 270" class="dl-svg" role="img" aria-label="The network with its current numbers">';
    E.forEach(function (e) {
      var a = P[e[1]], b = P[e[2]], on = s.hiE && s.hiE.indexOf(e[0]) >= 0;
      h += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="dl-edge' + (on ? " on" : "") + '"/>';
      var f = (e[0] === "w21" || e[0] === "w12") ? 0.22 : 0.5;
      if (e[0] === "w21") f = 0.25; if (e[0] === "w12") f = 0.75;
      var x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      h += '<text x="' + x + '" y="' + (y - 7) + '" class="dl-wl' + (on ? " on" : "") + '">' + e[0] + " = " + n(W[e[0]], 3) + "</text>";
      if (s.g && s.g[e[0]] !== undefined) h += '<text x="' + x + '" y="' + (y + 14) + '" class="dl-gl">∂L/∂' + e[0] + " = " + n(s.g[e[0]], 4) + "</text>";
    });
    function node(k, label, val, bias) {
      var c = P[k], on = s.hiN && s.hiN.indexOf(k) >= 0;
      var r = '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="30" class="dl-node' + (on ? " on" : "") + '"/>';
      r += '<text x="' + c[0] + '" y="' + (c[1] - 6) + '" class="dl-nl">' + label + "</text>";
      r += '<text x="' + c[0] + '" y="' + (c[1] + 12) + '" class="dl-nv">' + (val === undefined ? "?" : n(val, 3)) + "</text>";
      if (bias) r += '<text x="' + c[0] + '" y="' + (c[1] + 46) + '" class="dl-bl">' + bias + " = " + n(W[bias], 3) + (s.g && s.g[bias] !== undefined ? "  (∂L/∂" + bias + " = " + n(s.g[bias], 4) + ")" : "") + "</text>";
      return r;
    }
    var v = s.show || {};
    h += node("x1", "x₁", q.x1) + node("x2", "x₂", q.x2) + node("h1", "h₁", v.h1, "b1") + node("h2", "h₂", v.h2, "b2") + node("o", "ŷ", v.y, "bo");
    h += '<text x="470" y="40" class="dl-bl" style="text-anchor:end">target t = ' + n(q.t, 3) + "</text>";
    if (v.L !== undefined) h += '<text x="470" y="60" class="dl-bl" style="text-anchor:end">loss L = ' + n(v.L, 5) + "</text>";
    return h + "</svg>";
  }
  KINDS.nn = {
    title: "Forward pass and backpropagation, one step at a time",
    hint: "Change any input or weight. Every number below is recomputed.",
    defaults: function () { return { x1: 1, x2: 0.5, t: 1, w11: 0.4, w21: -0.2, b1: 0.1, w12: 0.3, w22: 0.6, b2: -0.1, v1: 0.7, v2: -0.5, bo: 0.2, lr: 0.5, act: "sigmoid" }; },
    controls: function (q) {
      return '<div class="dl-fs"><b>Data</b>' + num("x1", q.x1, "x₁") + num("x2", q.x2, "x₂") + num("t", q.t, "target t") + "</div>" +
        '<div class="dl-fs"><b>Hidden neuron 1</b>' + num("w11", q.w11, "w11") + num("w21", q.w21, "w21") + num("b1", q.b1, "b1") + "</div>" +
        '<div class="dl-fs"><b>Hidden neuron 2</b>' + num("w12", q.w12, "w12") + num("w22", q.w22, "w22") + num("b2", q.b2, "b2") + "</div>" +
        '<div class="dl-fs"><b>Output neuron</b>' + num("v1", q.v1, "v1") + num("v2", q.v2, "v2") + num("bo", q.bo, "bo") + "</div>" +
        '<div class="dl-fs"><b>Training</b>' + num("lr", q.lr, "learning rate η", "0.05") + sel("act", q.act, "hidden activation", [["sigmoid", "sigmoid"], ["tanh", "tanh"], ["relu", "ReLU"]]) + "</div>" +
        '<div class="dl-acts">' + btn("use", "Use the new weights (train one more step)") + btn("reset", "Back to the starting numbers") + "</div>";
    },
    presets: {
      use: function (q, r) { var o = Object.assign({}, q); NNW.forEach(function (k) { o[k] = +r.nw[k].toFixed(4); }); return o; },
      reset: function () { return KINDS.nn.defaults(); }
    },
    compute: function (q) {
      var A = ACT[q.act], F = nnForward(q), st = [];
      var hn = A.name;
      var base = { h1: undefined };
      st.push(S("The network and its starting numbers", [
        "Two inputs, two hidden neurons with " + hn + ", one output neuron with sigmoid. Loss: L = ½(ŷ − t)².",
        "Press Next to run the forward pass, then the backward pass, then one update of every weight."], nnSvg(q, {})));
      st.push(S("Hidden neuron 1: weighted sum", [
        sub("z", 1) + " = w11·x₁ + w21·x₂ + b1",
        "= " + p(q.w11) + " × " + p(q.x1) + " + " + p(q.w21) + " × " + p(q.x2) + " + " + p(q.b1),
        "= " + n(q.w11 * q.x1) + " + " + p(q.w21 * q.x2) + " + " + p(q.b1) + " = <b>" + n(F.z1) + "</b>"], nnSvg(q, { hiN: ["x1", "x2", "h1"], hiE: ["w11", "w21"] })));
      st.push(S("Hidden neuron 1: activation", [sub("h", 1) + " = " + hn + "(" + n(F.z1) + ") = <b>" + n(F.h1) + "</b>",
        q.act === "sigmoid" ? "σ(z) = 1 / (1 + e<sup>−z</sup>) = 1 / (1 + " + n(Math.exp(-F.z1)) + ")" : q.act === "tanh" ? "tanh squashes z into (−1, 1)" : "ReLU keeps positive z and turns negative z into 0"],
        nnSvg(q, { show: { h1: F.h1 }, hiN: ["h1"] })));
      st.push(S("Hidden neuron 2: weighted sum", [
        sub("z", 2) + " = w12·x₁ + w22·x₂ + b2",
        "= " + p(q.w12) + " × " + p(q.x1) + " + " + p(q.w22) + " × " + p(q.x2) + " + " + p(q.b2) + " = <b>" + n(F.z2) + "</b>"], nnSvg(q, { show: { h1: F.h1 }, hiN: ["x1", "x2", "h2"], hiE: ["w12", "w22"] })));
      st.push(S("Hidden neuron 2: activation", [sub("h", 2) + " = " + hn + "(" + n(F.z2) + ") = <b>" + n(F.h2) + "</b>"], nnSvg(q, { show: { h1: F.h1, h2: F.h2 }, hiN: ["h2"] })));
      var fw = { h1: F.h1, h2: F.h2 };
      st.push(S("Output neuron: weighted sum", [
        sub("z", "o") + " = v1·h₁ + v2·h₂ + bo",
        "= " + p(q.v1) + " × " + p(F.h1) + " + " + p(q.v2) + " × " + p(F.h2) + " + " + p(q.bo) + " = <b>" + n(F.zo) + "</b>"], nnSvg(q, { show: fw, hiN: ["h1", "h2", "o"], hiE: ["v1", "v2"] })));
      fw = { h1: F.h1, h2: F.h2, y: F.y };
      st.push(S("Output neuron: prediction", ["ŷ = σ(" + n(F.zo) + ") = 1 / (1 + " + n(Math.exp(-F.zo)) + ") = <b>" + n(F.y) + "</b>"], nnSvg(q, { show: fw, hiN: ["o"] })));
      fw = Object.assign({ L: F.L }, fw);
      st.push(S("Loss", ["L = ½(ŷ − t)² = ½ × (" + n(F.y) + " − " + p(q.t) + ")² = ½ × " + p(F.y - q.t) + "² = <b>" + n(F.L, 6) + "</b>",
        "The forward pass is done. Now we go backwards to find how much each weight is to blame."], nnSvg(q, { show: fw })));
      var dy = F.y - q.t, dO = dy * F.y * (1 - F.y);
      st.push(S("Backward: error signal at the output", [
        "∂L/∂ŷ = ŷ − t = " + n(dy),
        "∂ŷ/∂z<sub>o</sub> = ŷ(1 − ŷ) = " + n(F.y) + " × " + p(1 - F.y) + " = " + n(F.y * (1 - F.y)),
        "δ<sub>o</sub> = ∂L/∂z<sub>o</sub> = " + p(dy) + " × " + n(F.y * (1 - F.y)) + " = <b>" + n(dO, 6) + "</b>"], nnSvg(q, { show: fw, hiN: ["o"] })));
      var g = { v1: dO * F.h1, v2: dO * F.h2, bo: dO };
      st.push(S("Backward: gradients of the output weights", [
        "∂L/∂v1 = δ<sub>o</sub> · h₁ = " + p(dO, 6) + " × " + n(F.h1) + " = <b>" + n(g.v1, 6) + "</b>",
        "∂L/∂v2 = δ<sub>o</sub> · h₂ = " + p(dO, 6) + " × " + n(F.h2) + " = <b>" + n(g.v2, 6) + "</b>",
        "∂L/∂bo = δ<sub>o</sub> = <b>" + n(g.bo, 6) + "</b>"], nnSvg(q, { show: fw, g: Object.assign({}, g), hiE: ["v1", "v2"] })));
      var d1 = A.d(F.z1, F.h1), d2 = A.d(F.z2, F.h2);
      var D1 = dO * q.v1 * d1, D2 = dO * q.v2 * d2;
      st.push(S("Backward: error signals at the hidden neurons", [
        "The output error flows back along v1 and v2, then through the activation.",
        A.dtxt(F.h1, F.z1) + " → " + hn + "'(z₁) = " + n(d1) + ",   " + hn + "'(z₂) = " + n(d2),
        "δ₁ = δ<sub>o</sub> · v1 · " + hn + "'(z₁) = " + p(dO, 6) + " × " + p(q.v1) + " × " + n(d1) + " = <b>" + n(D1, 6) + "</b>",
        "δ₂ = δ<sub>o</sub> · v2 · " + hn + "'(z₂) = " + p(dO, 6) + " × " + p(q.v2) + " × " + n(d2) + " = <b>" + n(D2, 6) + "</b>"], nnSvg(q, { show: fw, g: Object.assign({}, g), hiN: ["h1", "h2"], hiE: ["v1", "v2"] })));
      Object.assign(g, { w11: D1 * q.x1, w21: D1 * q.x2, b1: D1, w12: D2 * q.x1, w22: D2 * q.x2, b2: D2 });
      st.push(S("Backward: gradients of the hidden weights", [
        "∂L/∂w11 = δ₁ · x₁ = " + p(D1, 6) + " × " + p(q.x1) + " = " + n(g.w11, 6) + ",   ∂L/∂w21 = δ₁ · x₂ = " + n(g.w21, 6) + ",   ∂L/∂b1 = " + n(g.b1, 6),
        "∂L/∂w12 = δ₂ · x₁ = " + p(D2, 6) + " × " + p(q.x1) + " = " + n(g.w12, 6) + ",   ∂L/∂w22 = δ₂ · x₂ = " + n(g.w22, 6) + ",   ∂L/∂b2 = " + n(g.b2, 6)],
        nnSvg(q, { show: fw, g: g, hiE: ["w11", "w21", "w12", "w22"] })));
      var nw = {}; NNW.forEach(function (k) { nw[k] = q[k] - q.lr * g[k]; });
      var rows = NNW.map(function (k) { return [k, n(q[k], 4), n(g[k], 6), n(q[k], 4) + " − " + n(q.lr, 3) + " × " + p(g[k], 6), n(nw[k], 4)]; });
      st.push(S("Update every weight with gradient descent", ["w<sub>new</sub> = w − η · ∂L/∂w, with η = " + n(q.lr, 3)],
        mat(rows, { cols: ["weight", "old", "gradient", "calculation", "new"], d: 4, cls: function (x, i, j) { return j === 4 ? "hi2" : ""; } })));
      var q2 = Object.assign({}, q, nw), F2 = nnForward(q2);
      st.push(S("Check: forward pass again with the new weights", [
        "New prediction ŷ = " + n(F2.y) + " (was " + n(F.y) + "), target " + n(q.t),
        "New loss L = <b>" + n(F2.L, 6) + "</b> (was " + n(F.L, 6) + "). " + (F2.L < F.L ? "The loss went down, so the step helped." : "The loss did not go down: the learning rate may be too large."),
        "Press “Use the new weights” to make these the starting numbers and train one more step."],
        nnSvg(q2, { show: { h1: F2.h1, h2: F2.h2, y: F2.y, L: F2.L }, nw: nw })));
      return { steps: st, nw: nw };
    }
  };

  /* =====================================================================
     2. CNN: convolution, ReLU and pooling on a small grid
     ===================================================================== */
  var IMGS = {
    vbar: [[0, 0, 9, 9, 0, 0], [0, 0, 9, 9, 0, 0], [0, 0, 9, 9, 0, 0], [0, 0, 9, 9, 0, 0], [0, 0, 9, 9, 0, 0], [0, 0, 9, 9, 0, 0]],
    hbar: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [9, 9, 9, 9, 9, 9], [9, 9, 9, 9, 9, 9], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
    diag: [[9, 0, 0, 0, 0, 0], [0, 9, 0, 0, 0, 0], [0, 0, 9, 0, 0, 0], [0, 0, 0, 9, 0, 0], [0, 0, 0, 0, 9, 0], [0, 0, 0, 0, 0, 9]],
    corner: [[1, 1, 1, 1, 1, 1], [1, 5, 5, 5, 5, 1], [1, 5, 1, 1, 1, 1], [1, 5, 1, 1, 1, 1], [1, 5, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1]]
  };
  var KERS = {
    vedge: [[1, 0, -1], [1, 0, -1], [1, 0, -1]],
    hedge: [[1, 1, 1], [0, 0, 0], [-1, -1, -1]],
    sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
    blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]]
  };
  function copy(M) { return M.map(function (r) { return r.slice(); }); }
  function conv2d(img, ker, stride, pad, bias) {
    var N = img.length, k = ker.length, P = [];
    for (var i = 0; i < N + 2 * pad; i++) { P.push([]); for (var j = 0; j < N + 2 * pad; j++) { var a = i - pad, b = j - pad; P[i].push(a >= 0 && b >= 0 && a < N && b < N ? img[a][b] : 0); } }
    var o = Math.floor((N + 2 * pad - k) / stride) + 1, F = [];
    for (var r = 0; r < o; r++) { F.push([]); for (var c = 0; c < o; c++) { var s = bias; for (var u = 0; u < k; u++) for (var v = 0; v < k; v++) s += P[r * stride + u][c * stride + v] * ker[u][v]; F[r].push(s); } }
    return { P: P, F: F, o: o };
  }
  KINDS.cnn = {
    title: "Convolution, ReLU and max pooling on a 6 × 6 image",
    hint: "Edit the pixels or the kernel, or pick a preset. Step through every window.",
    defaults: function () { return { img: copy(IMGS.vbar), ker: copy(KERS.vedge), stride: 1, pad: 0, bias: 0, pool: "max" }; },
    controls: function (q) {
      return row([gridInputs("img", q.img, "Image (6 × 6)"), gridInputs("ker", q.ker, "Kernel (3 × 3)"),
        '<div class="dl-fs dl-col"><b>Settings</b>' + sel("stride", q.stride, "stride", [[1, "1"], [2, "2"]]) + sel("pad", q.pad, "zero padding", [[0, "0 (valid)"], [1, "1 (same)"]]) + num("bias", q.bias, "bias", "1") +
        sel("pool", q.pool, "pooling", [["max", "max pooling 2 × 2"], ["avg", "average pooling 2 × 2"]]) + "</div>"]) +
        '<div class="dl-acts"><span class="dl-small">Image:</span>' + btn("vbar", "vertical bar") + btn("hbar", "horizontal bar") + btn("diag", "diagonal") + btn("corner", "corner") +
        '<span class="dl-small">Kernel:</span>' + btn("vedge", "vertical edge") + btn("hedge", "horizontal edge") + btn("sharpen", "sharpen") + btn("blur", "box blur (sum)") + "</div>";
    },
    presets: (function () {
      var o = {};
      Object.keys(IMGS).forEach(function (k) { o[k] = function (q) { return Object.assign({}, q, { img: copy(IMGS[k]) }); }; });
      Object.keys(KERS).forEach(function (k) { o[k] = function (q) { return Object.assign({}, q, { ker: copy(KERS[k]) }); }; });
      return o;
    })(),
    compute: function (q) {
      var stride = +q.stride, pad = +q.pad, bias = +q.bias || 0;
      var C = conv2d(q.img, q.ker, stride, pad, bias), P = C.P, F = C.F, o = C.o, k = 3, st = [];
      var padSet = new Set();
      for (var i = 0; i < P.length; i++) for (var j = 0; j < P.length; j++) if (i < pad || j < pad || i >= P.length - pad || j >= P.length - pad) padSet.add(i + "," + j);
      var neg = function (x) { return x < 0 ? "neg" : x > 0 ? "pos" : ""; };
      st.push(S("The image, the kernel and the output size", [
        "Output size = ⌊(n + 2p − k) / s⌋ + 1 = ⌊(6 + 2×" + pad + " − 3) / " + stride + "⌋ + 1 = <b>" + o + "</b>, so the feature map is " + o + " × " + o + ".",
        "The kernel slides over the " + (pad ? "padded " : "") + "image. At each position: multiply the 9 pairs of numbers, add them up, add the bias."],
        row([mat(P, { d: 0, dim: padSet, cap: pad ? "Image with zero padding" : "Image" }), mat(q.ker, { d: 0, cap: "Kernel", cls: neg }), mat(F, { d: 0, blank: function () { return true; }, cap: "Feature map" })])));
      var idx = 0;
      for (var r = 0; r < o; r++) for (var c = 0; c < o; c++) {
        var win = [], terms = [];
        for (var u = 0; u < k; u++) for (var v = 0; v < k; v++) { win.push((r * stride + u) + "," + (c * stride + v)); terms.push(p(P[r * stride + u][c * stride + v], 2) + "×" + p(q.ker[u][v], 2)); }
        var lim = idx;
        st.push(S("Convolution at output row " + (r + 1) + ", column " + (c + 1), [
          "Window: rows " + (r * stride + 1) + " to " + (r * stride + 3) + ", columns " + (c * stride + 1) + " to " + (c * stride + 3) + " of the " + (pad ? "padded " : "") + "image.",
          terms.slice(0, 3).join(" + ") + " +", terms.slice(3, 6).join(" + ") + " +", terms.slice(6).join(" + ") + (bias ? " + bias " + p(bias, 2) : ""),
          "= <b>" + n(F[r][c], 2) + "</b>"],
          row([mat(P, { d: 0, dim: padSet, hi: setOf(win), cap: "Image" }), mat(q.ker, { d: 0, cap: "Kernel", cls: neg }),
            mat(F, { d: 2, hi: setOf([r + "," + c]), blank: (function (L) { return function (a, b) { return a * o + b > L; }; })(lim), cap: "Feature map", cls: neg })])));
        idx++;
      }
      var R = F.map(function (rr) { return rr.map(function (x) { return Math.max(0, x); }); });
      var negs = []; F.forEach(function (rr, a) { rr.forEach(function (x, b) { if (x < 0) negs.push(a + "," + b); }); });
      st.push(S("ReLU: keep positives, turn negatives into 0", ["ReLU(x) = max(0, x). " + (negs.length ? negs.length + " negative value" + (negs.length > 1 ? "s" : "") + " became 0 (marked)." : "There were no negative values, so nothing changed.")],
        row([mat(F, { d: 2, hi: setOf(negs), cap: "Feature map", cls: neg }), mat(R, { d: 2, hi: setOf(negs), cap: "After ReLU" })])));
      var po = Math.floor(o / 2);
      if (po >= 1) {
        var Pm = [];
        for (var a = 0; a < po; a++) { Pm.push([]); for (var b = 0; b < po; b++) { var w = [R[2 * a][2 * b], R[2 * a][2 * b + 1], R[2 * a + 1][2 * b], R[2 * a + 1][2 * b + 1]]; Pm[a].push(q.pool === "max" ? Math.max.apply(null, w) : (w[0] + w[1] + w[2] + w[3]) / 4); } }
        var pi = 0;
        for (a = 0; a < po; a++) for (b = 0; b < po; b++) {
          var ww = [R[2 * a][2 * b], R[2 * a][2 * b + 1], R[2 * a + 1][2 * b], R[2 * a + 1][2 * b + 1]];
          var cells = [(2 * a) + "," + (2 * b), (2 * a) + "," + (2 * b + 1), (2 * a + 1) + "," + (2 * b), (2 * a + 1) + "," + (2 * b + 1)];
          var L2 = pi;
          st.push(S("Pooling window " + (pi + 1) + " of " + po * po, [
            q.pool === "max" ? "max(" + ww.map(function (x) { return n(x, 2); }).join(", ") + ") = <b>" + n(Pm[a][b], 2) + "</b>" :
              "(" + ww.map(function (x) { return n(x, 2); }).join(" + ") + ") / 4 = <b>" + n(Pm[a][b], 2) + "</b>",
            "A 2 × 2 window with stride 2: the map shrinks from " + o + " × " + o + " to " + po + " × " + po + "."],
            row([mat(R, { d: 2, hi: setOf(cells), cap: "After ReLU" }), mat(Pm, { d: 2, hi: setOf([a + "," + b]), blank: (function (L) { return function (x, y) { return x * po + y > L; }; })(L2), cap: (q.pool === "max" ? "Max" : "Average") + " pooled" })])));
          pi++;
        }
        var flat = [].concat.apply([], Pm);
        st.push(S("Flatten: ready for a dense layer", [
          "Image 6 × 6 → convolution " + o + " × " + o + " → ReLU → pooling " + po + " × " + po + " → a vector of " + flat.length + " numbers:",
          "[" + flat.map(function (x) { return n(x, 2); }).join(", ") + "]",
          "This layer had only 9 kernel weights and 1 bias, and it used the same 10 numbers at every position. That weight sharing is why CNNs need far fewer weights than a dense layer on the raw pixels."],
          row([mat(Pm, { d: 2, cap: "Pooled map" })])));
      } else {
        st.push(S("No pooling", ["The feature map is smaller than 2 × 2, so a 2 × 2 pooling window does not fit."], ""));
      }
      return { steps: st };
    }
  };

  /* =====================================================================
     3. RNN: one hidden state of size 2, unrolled over a short sequence
     ===================================================================== */
  function rnnSvg(xs, H, Y, cur, part) {
    var Tn = xs.length, w = 110 * Tn + 90;
    var h = '<svg viewBox="0 0 ' + w + ' 230" class="dl-svg" role="img" aria-label="The RNN unrolled over time">';
    h += '<rect x="10" y="85" width="60" height="56" rx="8" class="dl-box"/><text x="40" y="106" class="dl-nl">h₀</text><text x="40" y="126" class="dl-nv">[0, 0]</text>';
    for (var t = 0; t < Tn; t++) {
      var x = 100 + 110 * t, on = t === cur;
      h += '<line x1="' + (x - 30) + '" y1="113" x2="' + x + '" y2="113" class="dl-edge' + (on && part === 0 ? " on" : "") + '"/>';
      h += '<rect x="' + x + '" y="85" width="80" height="56" rx="8" class="dl-box' + (on ? " on" : "") + '"/>';
      h += '<text x="' + (x + 40) + '" y="104" class="dl-nl">' + sub("h", t + 1) + "</text>";
      h += '<text x="' + (x + 40) + '" y="124" class="dl-nv" style="font-size:11px">' + (H[t] ? "[" + n(H[t][0], 2) + ", " + n(H[t][1], 2) + "]" : "?") + "</text>";
      h += '<line x1="' + (x + 40) + '" y1="185" x2="' + (x + 40) + '" y2="141" class="dl-edge' + (on && part === 0 ? " on" : "") + '"/>';
      h += '<text x="' + (x + 40) + '" y="205" class="dl-nl">' + sub("x", t + 1) + " = " + n(xs[t], 3) + "</text>";
      h += '<line x1="' + (x + 40) + '" y1="85" x2="' + (x + 40) + '" y2="45" class="dl-edge' + (on && part === 1 ? " on" : "") + '"/>';
      h += '<text x="' + (x + 40) + '" y="32" class="dl-nl">' + sub("y", t + 1) + " = " + (Y[t] !== undefined ? n(Y[t], 3) : "?") + "</text>";
    }
    return h + "</svg>";
  }
  KINDS.rnn = {
    title: "A recurrent network unrolled over time",
    hint: "The same weights are used at every time step. Only the hidden state changes.",
    defaults: function () { return { xs: "1, 0.5, -1, 2", Wxh: [[0.5], [-0.3]], Whh: [[0.4, -0.2], [0.3, 0.8]], bh: [[0], [0.1]], Why: [[1.0, -0.6]], by: 0 }; },
    controls: function (q) {
      return '<div class="dl-fs dl-wrow">' + txt("xs", q.xs, "input sequence x₁ … x_T (up to 8 numbers)", true) + "</div>" + row([
        '<div class="dl-gin"><span>W<sub>xh</sub> (2 × 1)</span><table class="dl-ginp">' + q.Wxh.map(function (r, i) { return '<tr><td><input type="number" step="0.1" data-p="Wxh.' + i + '.0" value="' + r[0] + '"></td></tr>'; }).join("") + "</table></div>",
        '<div class="dl-gin"><span>W<sub>hh</sub> (2 × 2)</span><table class="dl-ginp">' + q.Whh.map(function (r, i) { return "<tr>" + r.map(function (x, j) { return '<td><input type="number" step="0.1" data-p="Whh.' + i + "." + j + '" value="' + x + '"></td>'; }).join("") + "</tr>"; }).join("") + "</table></div>",
        '<div class="dl-gin"><span>b<sub>h</sub> (2 × 1)</span><table class="dl-ginp">' + q.bh.map(function (r, i) { return '<tr><td><input type="number" step="0.1" data-p="bh.' + i + '.0" value="' + r[0] + '"></td></tr>'; }).join("") + "</table></div>",
        '<div class="dl-gin"><span>W<sub>hy</sub> (1 × 2)</span><table class="dl-ginp"><tr>' + q.Why[0].map(function (x, j) { return '<td><input type="number" step="0.1" data-p="Why.0.' + j + '" value="' + x + '"></td>'; }).join("") + "</tr></table></div>",
        '<div class="dl-fs dl-col">' + num("by", q.by, "b<sub>y</sub>") + "</div>"]);
    },
    compute: function (q) {
      var xs = parseList(q.xs, 8), Tn = xs.length, st = [], H = [], Y = [];
      var Wx = q.Wxh.map(function (r) { return +r[0]; }), Wh = q.Whh, b = q.bh.map(function (r) { return +r[0]; }), Wy = q.Why[0], by = +q.by;
      st.push(S("The recurrence", ["a<sub>t</sub> = W<sub>xh</sub>·x<sub>t</sub> + W<sub>hh</sub>·h<sub>t−1</sub> + b<sub>h</sub>,   h<sub>t</sub> = tanh(a<sub>t</sub>),   y<sub>t</sub> = W<sub>hy</sub>·h<sub>t</sub> + b<sub>y</sub>",
        "The hidden state starts at h₀ = [0, 0]. It carries what the network has seen so far from one step to the next."], rnnSvg(xs, [], [], -1, -1)));
      var hp = [0, 0];
      for (var t = 0; t < Tn; t++) {
        var wx = [Wx[0] * xs[t], Wx[1] * xs[t]], wh = matvec(Wh, hp), a = [wx[0] + wh[0] + b[0], wx[1] + wh[1] + b[1]], hh = a.map(Math.tanh);
        H.push(hh);
        st.push(S("Time step " + (t + 1) + ": new hidden state", [
          "W<sub>xh</sub>·x<sub>" + (t + 1) + "</sub> = [" + p(Wx[0]) + " × " + p(xs[t]) + ", " + p(Wx[1]) + " × " + p(xs[t]) + "] = [" + n(wx[0]) + ", " + n(wx[1]) + "]",
          "W<sub>hh</sub>·h<sub>" + t + "</sub> = [" + p(Wh[0][0]) + "×" + p(hp[0]) + " + " + p(Wh[0][1]) + "×" + p(hp[1]) + ", " + p(Wh[1][0]) + "×" + p(hp[0]) + " + " + p(Wh[1][1]) + "×" + p(hp[1]) + "] = [" + n(wh[0]) + ", " + n(wh[1]) + "]",
          "a<sub>" + (t + 1) + "</sub> = [" + n(wx[0]) + " + " + p(wh[0]) + " + " + p(b[0]) + ", " + n(wx[1]) + " + " + p(wh[1]) + " + " + p(b[1]) + "] = [" + n(a[0]) + ", " + n(a[1]) + "]",
          "h<sub>" + (t + 1) + "</sub> = tanh(a<sub>" + (t + 1) + "</sub>) = <b>[" + n(hh[0]) + ", " + n(hh[1]) + "]</b>"], rnnSvg(xs, H, Y, t, 0)));
        var y = dot(Wy, hh) + by; Y.push(y);
        st.push(S("Time step " + (t + 1) + ": output", ["y<sub>" + (t + 1) + "</sub> = " + p(Wy[0]) + " × " + p(hh[0]) + " + " + p(Wy[1]) + " × " + p(hh[1]) + " + " + p(by) + " = <b>" + n(y) + "</b>"], rnnSvg(xs, H, Y, t, 1)));
        hp = hh;
      }
      var rows = xs.map(function (x, i) { return [i + 1, x, n(H[i][0]), n(H[i][1]), n(Y[i])]; });
      st.push(S("All time steps", ["The same W<sub>xh</sub>, W<sub>hh</sub> and W<sub>hy</sub> were used " + Tn + " times. Change x₁ and watch every later h change: the hidden state is the network's memory.",
        "Training (backpropagation through time) sends the error back along the same chain, multiplying by W<sub>hh</sub> and tanh' at every step. That repeated product is why gradients vanish over long sequences."],
        mat(rows, { cols: ["t", "x", "h[0]", "h[1]", "y"], d: 4 }) + rnnSvg(xs, H, Y, -1, -1)));
      return { steps: st };
    }
  };

  /* =====================================================================
     4 and 5. LSTM and GRU, hidden size 1 so every gate is one number
     ===================================================================== */
  function gateTable(prefix, gates, q) {
    var h = '<div class="dl-gin"><span>Gate weights (input weight w, recurrent weight u, bias b)</span><table class="dl-ginp dl-gt"><tr><th></th><th>w</th><th>u</th><th>b</th></tr>';
    gates.forEach(function (g) {
      h += "<tr><th>" + g[1] + "</th>" + ["w", "u", "b"].map(function (k) { return '<td><input type="number" step="0.1" data-p="' + g[0] + "." + k + '" value="' + q[g[0]][k] + '" aria-label="' + esc(g[1]) + " " + k + '"></td>'; }).join("") + "</tr>";
    });
    return h + "</table></div>";
  }
  function gate(g, x, h, f) { var z = g.w * x + g.u * h + g.b; return { z: z, v: f(z) }; }
  function gline(name, sym, g, x, h, r, fname) {
    return sym + " = " + fname + "(" + p(g.w) + " × " + p(x) + " + " + p(g.u) + " × " + p(h) + " + " + p(g.b) + ") = " + fname + "(" + n(r.z) + ") = <b>" + n(r.v) + "</b>";
  }
  function lstmSvg(v, hi) {
    // v: values {x,hp,cp,f,i,g,c,o,h}; hi: which part is current
    function val(k) { return v[k] === undefined ? "?" : n(v[k], 3); }
    function on(k) { return hi === k ? " on" : ""; }
    var h = '<svg viewBox="0 0 560 250" class="dl-svg" role="img" aria-label="Inside the LSTM cell">';
    h += '<rect x="80" y="20" width="400" height="200" rx="14" class="dl-cell"/>';
    h += '<line x1="20" y1="55" x2="540" y2="55" class="dl-edge' + (hi === "c" ? " on" : "") + '"/>';
    h += '<text x="22" y="45" class="dl-bl" style="text-anchor:start">c<tspan baseline-shift="sub" font-size="9">t−1</tspan> = ' + val("cp") + "</text>";
    h += '<text x="538" y="45" class="dl-bl" style="text-anchor:end">c<tspan baseline-shift="sub" font-size="9">t</tspan> = ' + val("c") + "</text>";
    h += '<line x1="20" y1="200" x2="80" y2="200" class="dl-edge"/><text x="22" y="190" class="dl-bl" style="text-anchor:start">h<tspan baseline-shift="sub" font-size="9">t−1</tspan> = ' + val("hp") + "</text>";
    h += '<text x="150" y="243" class="dl-bl">x<tspan baseline-shift="sub" font-size="9">t</tspan> = ' + val("x") + "</text>";
    var G = [["f", "forget σ", 140], ["i", "input σ", 225], ["g", "candidate tanh", 310], ["o", "output σ", 395]];
    G.forEach(function (gg) {
      h += '<rect x="' + (gg[2] - 38) + '" y="150" width="76" height="40" rx="6" class="dl-gate' + on(gg[0]) + '"/>';
      h += '<text x="' + gg[2] + '" y="166" class="dl-nl" style="font-size:10px">' + gg[1] + "</text>";
      h += '<text x="' + gg[2] + '" y="182" class="dl-nv" style="font-size:11px">' + gg[0] + " = " + val(gg[0]) + "</text>";
    });
    h += '<line x1="140" y1="150" x2="140" y2="66" class="dl-edge' + on("f") + '"/><circle cx="140" cy="55" r="11" class="dl-op"/><text x="140" y="59" class="dl-nl">×</text>';
    h += '<line x1="225" y1="150" x2="225" y2="110" class="dl-edge"/><line x1="310" y1="150" x2="310" y2="110" class="dl-edge"/><line x1="225" y1="110" x2="310" y2="110" class="dl-edge"/>';
    h += '<circle cx="268" cy="110" r="11" class="dl-op"/><text x="268" y="114" class="dl-nl">×</text><line x1="268" y1="99" x2="268" y2="66" class="dl-edge' + (hi === "c" ? " on" : "") + '"/>';
    h += '<circle cx="268" cy="55" r="11" class="dl-op"/><text x="268" y="59" class="dl-nl">+</text>';
    h += '<line x1="440" y1="55" x2="440" y2="96" class="dl-edge' + on("h") + '"/><rect x="412" y="96" width="56" height="24" rx="5" class="dl-gate"/><text x="440" y="112" class="dl-nl" style="font-size:10px">tanh</text>';
    h += '<line x1="440" y1="120" x2="440" y2="200" class="dl-edge' + on("h") + '"/><line x1="395" y1="150" x2="395" y2="135" class="dl-edge"/><circle cx="440" cy="135" r="11" class="dl-op"/><text x="440" y="139" class="dl-nl">×</text>';
    h += '<line x1="440" y1="200" x2="540" y2="200" class="dl-edge' + on("h") + '"/><text x="538" y="190" class="dl-bl" style="text-anchor:end">h<tspan baseline-shift="sub" font-size="9">t</tspan> = ' + val("h") + "</text>";
    return h + "</svg>";
  }
  function gruSvg(v, hi) {
    function val(k) { return v[k] === undefined ? "?" : n(v[k], 3); }
    function on(k) { return hi === k ? " on" : ""; }
    var h = '<svg viewBox="0 0 560 250" class="dl-svg" role="img" aria-label="Inside the GRU cell">';
    h += '<rect x="80" y="20" width="400" height="200" rx="14" class="dl-cell"/>';
    h += '<line x1="20" y1="55" x2="540" y2="55" class="dl-edge' + on("h") + '"/>';
    h += '<text x="22" y="45" class="dl-bl" style="text-anchor:start">h<tspan baseline-shift="sub" font-size="9">t−1</tspan> = ' + val("hp") + "</text>";
    h += '<text x="538" y="45" class="dl-bl" style="text-anchor:end">h<tspan baseline-shift="sub" font-size="9">t</tspan> = ' + val("h") + "</text>";
    h += '<text x="150" y="243" class="dl-bl">x<tspan baseline-shift="sub" font-size="9">t</tspan> = ' + val("x") + "</text>";
    var G = [["r", "reset σ", 160], ["z", "update σ", 270], ["c", "candidate tanh", 380]];
    G.forEach(function (gg) {
      h += '<rect x="' + (gg[2] - 42) + '" y="150" width="84" height="40" rx="6" class="dl-gate' + on(gg[0]) + '"/>';
      h += '<text x="' + gg[2] + '" y="166" class="dl-nl" style="font-size:10px">' + gg[1] + "</text>";
      h += '<text x="' + gg[2] + '" y="182" class="dl-nv" style="font-size:11px">' + (gg[0] === "c" ? "h̃" : gg[0]) + " = " + val(gg[0]) + "</text>";
    });
    h += '<line x1="160" y1="150" x2="160" y2="110" class="dl-edge' + on("r") + '"/><line x1="160" y1="110" x2="380" y2="110" class="dl-edge' + on("c") + '"/><line x1="380" y1="110" x2="380" y2="150" class="dl-edge' + on("c") + '"/>';
    h += '<text x="270" y="102" class="dl-bl">r · h<tspan baseline-shift="sub" font-size="9">t−1</tspan> feeds the candidate</text>';
    h += '<line x1="270" y1="150" x2="270" y2="66" class="dl-edge' + on("h") + '"/><circle cx="270" cy="55" r="12" class="dl-op"/><text x="270" y="59" class="dl-nl" style="font-size:9px">mix</text>';
    h += '<text x="300" y="80" class="dl-bl" style="text-anchor:start">h = (1 − z)·h<tspan baseline-shift="sub" font-size="9">t−1</tspan> + z·h̃</text>';
    return h + "</svg>";
  }
  function seqTable(cols, rows, cur) {
    return mat(rows, { cols: cols, d: 4, hi: cur ? setOf([cur]) : null });
  }
  KINDS.lstm = {
    title: "Inside an LSTM cell, gate by gate",
    hint: "Hidden size 1, so every gate is a single number you can follow.",
    defaults: function () { return { xs: "1, 0, 0, 1, 0", f: { w: 0.5, u: 0.3, b: 1.0 }, i: { w: 1.2, u: 0.2, b: -0.5 }, g: { w: 1.5, u: 0.4, b: 0 }, o: { w: 0.8, u: 0.3, b: 0.2 } }; },
    controls: function (q) {
      return '<div class="dl-fs dl-wrow">' + txt("xs", q.xs, "input sequence x₁ … x_T (up to 8 numbers)", true) + "</div>" +
        gateTable("", [["f", "forget f"], ["i", "input i"], ["g", "candidate g"], ["o", "output o"]], q) +
        '<div class="dl-acts">' + btn("remember", "Forget gate nearly 1 (long memory)") + btn("forget", "Forget gate nearly 0 (short memory)") + btn("reset", "Starting numbers") + "</div>";
    },
    presets: {
      remember: function (q) { return Object.assign({}, q, { f: { w: 0, u: 0, b: 4 } }); },
      forget: function (q) { return Object.assign({}, q, { f: { w: 0, u: 0, b: -4 } }); },
      reset: function () { return KINDS.lstm.defaults(); }
    },
    compute: function (q) {
      var xs = parseList(q.xs, 8), st = [], hp = 0, cp = 0, rows = [];
      var cols = ["t", "x", "f", "i", "g", "c", "o", "h"];
      st.push(S("The LSTM equations", [
        "f = σ(w<sub>f</sub>x + u<sub>f</sub>h<sub>t−1</sub> + b<sub>f</sub>),  i = σ(…),  g = tanh(…),  o = σ(…)",
        "c<sub>t</sub> = f·c<sub>t−1</sub> + i·g,   h<sub>t</sub> = o·tanh(c<sub>t</sub>).   Start: h₀ = 0, c₀ = 0.",
        "The cell state c is the long-term memory. The forget gate decides how much of it to keep, the input gate how much new information to write."],
        lstmSvg({ x: xs[0], hp: 0, cp: 0 }, "") + seqTable(cols, [], null)));
      for (var t = 0; t < xs.length; t++) {
        var x = xs[t], v = { x: x, hp: hp, cp: cp }, r = [t + 1, x, "", "", "", "", "", ""];
        rows.push(r);
        var F = gate(q.f, x, hp, sig); v.f = F.v; r[2] = F.v;
        st.push(S("t = " + (t + 1) + ": forget gate", [gline("forget", "f", q.f, x, hp, F, "σ"), "f near 1 keeps the old memory c<sub>t−1</sub> = " + n(cp) + "; f near 0 wipes it."], lstmSvg(v, "f") + seqTable(cols, rows, t + ",2")));
        var I = gate(q.i, x, hp, sig); v.i = I.v; r[3] = I.v;
        st.push(S("t = " + (t + 1) + ": input gate", [gline("input", "i", q.i, x, hp, I, "σ"), "How much of the new candidate to write into memory."], lstmSvg(v, "i") + seqTable(cols, rows, t + ",3")));
        var G = gate(q.g, x, hp, Math.tanh); v.g = G.v; r[4] = G.v;
        st.push(S("t = " + (t + 1) + ": candidate memory", [gline("cand", "g", q.g, x, hp, G, "tanh"), "The new information, between −1 and 1."], lstmSvg(v, "g") + seqTable(cols, rows, t + ",4")));
        var c = F.v * cp + I.v * G.v; v.c = c; r[5] = c;
        st.push(S("t = " + (t + 1) + ": update the cell state", ["c<sub>" + (t + 1) + "</sub> = f·c<sub>" + t + "</sub> + i·g = " + n(F.v) + " × " + p(cp) + " + " + n(I.v) + " × " + p(G.v) + " = " + n(F.v * cp) + " + " + p(I.v * G.v) + " = <b>" + n(c) + "</b>",
          "Notice the cell state is changed only by a multiply and an add. No squashing on this path, which is why gradients survive many steps."], lstmSvg(v, "c") + seqTable(cols, rows, t + ",5")));
        var O = gate(q.o, x, hp, sig); v.o = O.v; r[6] = O.v;
        st.push(S("t = " + (t + 1) + ": output gate", [gline("out", "o", q.o, x, hp, O, "σ"), "How much of the memory to show as the hidden state."], lstmSvg(v, "o") + seqTable(cols, rows, t + ",6")));
        var h = O.v * Math.tanh(c); v.h = h; r[7] = h;
        st.push(S("t = " + (t + 1) + ": new hidden state", ["h<sub>" + (t + 1) + "</sub> = o·tanh(c<sub>" + (t + 1) + "</sub>) = " + n(O.v) + " × tanh(" + n(c) + ") = " + n(O.v) + " × " + p(Math.tanh(c)) + " = <b>" + n(h) + "</b>"], lstmSvg(v, "h") + seqTable(cols, rows, t + ",7")));
        hp = h; cp = c;
      }
      st.push(S("The whole sequence", ["Try the two presets: with the forget gate near 1 the value written at t = 1 is still in c many steps later; near 0 it is gone after one step.",
        "Each gate has its own w, u and b. With input size m and hidden size n, an LSTM layer has 4·(n·m + n·n + n) weights."], seqTable(cols, rows, null)));
      return { steps: st };
    }
  };
  KINDS.gru = {
    title: "Inside a GRU cell, gate by gate",
    hint: "Two gates and no separate cell state. Hidden size 1.",
    defaults: function () { return { xs: "1, 0, 0, 1, 0", z: { w: 1.0, u: 0.5, b: -1.0 }, r: { w: 0.6, u: 0.4, b: 0.5 }, c: { w: 1.5, u: 0.8, b: 0 } }; },
    controls: function (q) {
      return '<div class="dl-fs dl-wrow">' + txt("xs", q.xs, "input sequence x₁ … x_T (up to 8 numbers)", true) + "</div>" +
        gateTable("", [["z", "update z"], ["r", "reset r"], ["c", "candidate h̃"]], q) +
        '<div class="dl-acts">' + btn("keep", "Update gate nearly 0 (keep the old state)") + btn("replace", "Update gate nearly 1 (replace it)") + btn("reset", "Starting numbers") + "</div>";
    },
    presets: {
      keep: function (q) { return Object.assign({}, q, { z: { w: 0, u: 0, b: -4 } }); },
      replace: function (q) { return Object.assign({}, q, { z: { w: 0, u: 0, b: 4 } }); },
      reset: function () { return KINDS.gru.defaults(); }
    },
    compute: function (q) {
      var xs = parseList(q.xs, 8), st = [], hp = 0, rows = [];
      var cols = ["t", "x", "z", "r", "h̃", "h"];
      st.push(S("The GRU equations", [
        "z = σ(w<sub>z</sub>x + u<sub>z</sub>h<sub>t−1</sub> + b<sub>z</sub>),   r = σ(w<sub>r</sub>x + u<sub>r</sub>h<sub>t−1</sub> + b<sub>r</sub>)",
        "h̃ = tanh(w<sub>h</sub>x + u<sub>h</sub>·(r·h<sub>t−1</sub>) + b<sub>h</sub>),   h<sub>t</sub> = (1 − z)·h<sub>t−1</sub> + z·h̃.   Start: h₀ = 0.",
        "The update gate z mixes old and new; the reset gate r decides how much of the past the candidate may look at."], gruSvg({ x: xs[0], hp: 0 }, "") + seqTable(cols, [], null)));
      for (var t = 0; t < xs.length; t++) {
        var x = xs[t], v = { x: x, hp: hp }, rr = [t + 1, x, "", "", "", ""];
        rows.push(rr);
        var Z = gate(q.z, x, hp, sig); v.z = Z.v; rr[2] = Z.v;
        st.push(S("t = " + (t + 1) + ": update gate", [gline("z", "z", q.z, x, hp, Z, "σ"), "z near 0 keeps the old state, z near 1 replaces it with the candidate."], gruSvg(v, "z") + seqTable(cols, rows, t + ",2")));
        var R = gate(q.r, x, hp, sig); v.r = R.v; rr[3] = R.v;
        st.push(S("t = " + (t + 1) + ": reset gate", [gline("r", "r", q.r, x, hp, R, "σ"), "r · h<sub>t−1</sub> = " + n(R.v) + " × " + p(hp) + " = " + n(R.v * hp)], gruSvg(v, "r") + seqTable(cols, rows, t + ",3")));
        var cz = q.c.w * x + q.c.u * (R.v * hp) + q.c.b, C = Math.tanh(cz); v.c = C; rr[4] = C;
        st.push(S("t = " + (t + 1) + ": candidate state", ["h̃ = tanh(" + p(q.c.w) + " × " + p(x) + " + " + p(q.c.u) + " × " + p(R.v * hp) + " + " + p(q.c.b) + ") = tanh(" + n(cz) + ") = <b>" + n(C) + "</b>"], gruSvg(v, "c") + seqTable(cols, rows, t + ",4")));
        var h = (1 - Z.v) * hp + Z.v * C; v.h = h; rr[5] = h;
        st.push(S("t = " + (t + 1) + ": new hidden state", ["h<sub>" + (t + 1) + "</sub> = (1 − z)·h<sub>" + t + "</sub> + z·h̃ = " + n(1 - Z.v) + " × " + p(hp) + " + " + n(Z.v) + " × " + p(C) + " = <b>" + n(h) + "</b>"], gruSvg(v, "h") + seqTable(cols, rows, t + ",5")));
        hp = h;
      }
      st.push(S("The whole sequence", ["Try the presets: with z near 0 the state hardly moves (long memory); with z near 1 it follows the newest input.",
        "Some libraries (PyTorch, Keras) write h = z·h<sub>t−1</sub> + (1 − z)·h̃, the same idea with the meaning of z flipped. A GRU layer has 3·(n·m + n·n + n) weights, three quarters of an LSTM."], seqTable(cols, rows, null)));
      return { steps: st };
    }
  };

  /* =====================================================================
     6. N-gram language model with counts, smoothing and perplexity
     ===================================================================== */
  function toks(s) { return s.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/).filter(Boolean); }
  KINDS.ngram = {
    title: "Counting, probabilities and smoothing in an n-gram model",
    hint: "Edit the corpus (one sentence per line) or the test sentence.",
    defaults: function () { return { corpus: "i like deep learning\ni like neural networks\ndeep learning needs data\ni need more data\nneural networks learn from data", test: "i like data", n: 2, smooth: "add1", k: 0.5 }; },
    controls: function (q) {
      return row(['<label class="dl-f dl-wide"><span>Training corpus (one sentence per line)</span><textarea data-p="corpus" rows="5" spellcheck="false">' + esc(q.corpus) + "</textarea></label>",
        '<div class="dl-fs dl-col">' + txt("test", q.test, "test sentence") + sel("n", q.n, "model", [[1, "unigram (n = 1)"], [2, "bigram (n = 2)"], [3, "trigram (n = 3)"]]) +
        sel("smooth", q.smooth, "smoothing", [["none", "none (maximum likelihood)"], ["add1", "add-one (Laplace)"], ["addk", "add-k"]]) + num("k", q.k, "k for add-k", "0.1") + "</div>"]);
    },
    compute: function (q) {
      var N = +q.n, st = [];
      var lines = String(q.corpus).split(/\n+/).map(toks).filter(function (l) { return l.length; });
      if (!lines.length) throw new Error("Type at least one sentence in the corpus.");
      var test = toks(q.test);
      if (!test.length) throw new Error("Type a test sentence.");
      var pad = function (l) { var a = []; for (var i = 1; i < N; i++) a.push("<s>"); return a.concat(l, ["</s>"]); };
      var sents = lines.map(pad);
      var vocab = {}; lines.forEach(function (l) { l.forEach(function (w) { vocab[w] = 1; }); });
      var oov = test.filter(function (w) { return !vocab[w]; });
      var words = Object.keys(vocab).sort();
      var V = words.concat(["</s>"]).concat(oov.length ? ["<unk>"] : []);
      var Vn = V.length;
      var tst = pad(test.map(function (w) { return vocab[w] ? w : "<unk>"; }));
      st.push(S("Step 1: split into tokens and add sentence markers", [
        (N > 1 ? "Each sentence gets " + (N - 1) + " start marker" + (N > 2 ? "s" : "") + " &lt;s&gt; and an end marker &lt;/s&gt;, so the model can learn how sentences start and end." : "A unigram model needs only the end marker &lt;/s&gt;."),
        sents.map(function (s) { return esc(s.join(" ")); }).join("<br>"),
        "Vocabulary (words that can be predicted, with &lt;/s&gt;" + (oov.length ? " and &lt;unk&gt; for the unseen test word" + (oov.length > 1 ? "s " : " ") + esc(oov.join(", ")) : "") + "): V = <b>" + Vn + "</b>"], ""));
      // counts
      var cnt = {}, ctx = {}, total = 0;
      sents.forEach(function (s) {
        for (var i = N - 1; i < s.length; i++) {
          var c = s.slice(i - N + 1, i).join(" "), w = s[i];
          cnt[c + "|" + w] = (cnt[c + "|" + w] || 0) + 1; ctx[c] = (ctx[c] || 0) + 1; total++;
        }
      });
      var uni = {}; sents.forEach(function (s) { s.forEach(function (w) { if (w !== "<s>") uni[w] = (uni[w] || 0) + 1; }); });
      st.push(S("Step 2: count single words", ["Count of every word in the corpus (" + total + " predicted tokens in total, including &lt;/s&gt;)."],
        mat([V.map(function (w) { return uni[w] || 0; })], { cols: V.map(esc), d: 0 })));
      var kk = q.smooth === "add1" ? 1 : q.smooth === "addk" ? +q.k : 0;
      if (!(kk >= 0)) throw new Error("k must be a number of 0 or more.");
      function prob(c, w) {
        var a = cnt[c + "|" + w] || 0, b = N === 1 ? total : (ctx[c] || 0);
        var den = b + kk * Vn;
        return { a: a, b: b, P: den > 0 ? (a + kk) / den : 0 };
      }
      var ctxs = [];
      for (var i = N - 1; i < tst.length; i++) { var c = tst.slice(i - N + 1, i).join(" "); if (ctxs.indexOf(c) < 0) ctxs.push(c); }
      if (N > 1) {
        var allc = Object.keys(ctx).sort();
        var Mrows = allc.map(function (c) { return V.map(function (w) { return cnt[c + "|" + w] || 0; }); });
        var hiRows = new Set(); allc.forEach(function (c, r) { if (ctxs.indexOf(c) >= 0) V.forEach(function (_, j) { hiRows.add(r + "," + j); }); });
        st.push(S("Step 3: count " + (N === 2 ? "word pairs (bigrams)" : "word triples (trigrams)"), [
          "Row = the previous " + (N === 2 ? "word" : "two words") + " (the context), column = the next word, cell = how many times that pair appears. Rows used by the test sentence are marked."],
          mat(Mrows, { rows: allc.map(esc), cols: V.map(esc), d: 0, hi2: hiRows, cls: function (x) { return x ? "" : "zero"; } })));
      }
      var form = N === 1 ? "P(w) = (count(w) + k) / (N + k·V)" : "P(w | context) = (count(context, w) + k) / (count(context) + k·V)";
      var Prows = ctxs.map(function (c) { return V.map(function (w) { return prob(c, w).P; }); });
      st.push(S("Step 4: turn counts into probabilities", [form + ",  with k = " + n(kk, 3) + (kk === 0 ? " (no smoothing)" : q.smooth === "add1" ? " (add-one)" : " (add-k)") + " and V = " + Vn,
        kk === 0 ? "Without smoothing, any pair never seen in training gets probability 0." : "Smoothing gives every unseen pair a small share of the probability, so nothing is exactly 0.",
        "Each row adds up to 1."], mat(Prows, { rows: ctxs.map(function (c) { return esc(c || "(no context)"); }), cols: V.map(esc), d: 3, cls: function (x) { return x === 0 ? "zero" : ""; } })));
      var logp = 0, prodp = 1, factors = [], zero = false;
      for (i = N - 1; i < tst.length; i++) {
        var cc = tst.slice(i - N + 1, i).join(" "), w = tst[i], R = prob(cc, w);
        factors.push(R.P); prodp *= R.P; if (R.P === 0) zero = true; else logp += Math.log2(R.P);
        var lab = N === 1 ? "P(" + esc(w) + ")" : "P(" + esc(w) + " | " + esc(cc) + ")";
        st.push(S("Step 5." + (factors.length) + ": " + lab, [
          lab + " = (" + R.a + " + " + n(kk, 3) + ") / (" + R.b + " + " + n(kk, 3) + " × " + Vn + ") = <b>" + n(R.P, 5) + "</b>",
          "Running product so far: " + (prodp === 0 ? "0" : prodp.toExponential(4))],
          '<p class="dl-sent">' + tst.map(function (t, j) { return '<span class="' + (j === i ? "hi" : j >= i - N + 1 && j < i ? "hi2" : "") + '">' + esc(t) + "</span>"; }).join(" ") + "</p>"));
      }
      var M = factors.length;
      var pp = zero ? Infinity : Math.pow(2, -logp / M);
      st.push(S("Step 6: probability and perplexity of the test sentence", [
        "P(sentence) = " + factors.map(function (f) { return n(f, 4); }).join(" × ") + " = <b>" + (prodp === 0 ? "0" : prodp.toExponential(4)) + "</b>",
        zero ? "One factor is 0, so the whole sentence gets probability 0 and perplexity is infinite. Turn on smoothing to fix this." :
          "log₂ P = " + n(logp, 4) + ",   perplexity = 2<sup>−log₂P / " + M + "</sup> = <b>" + n(pp, 3) + "</b> (" + M + " predicted tokens)",
        "Lower perplexity means the model is less surprised by the sentence."], ""));
      // next word prediction
      var last = tst.slice(tst.length - N, tst.length - 1).join(" ");
      var cand = V.map(function (w) { return [w, prob(last, w).P]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);
      st.push(S("Step 7: predict the next word", ["After " + (N === 1 ? "anything (a unigram model ignores context)" : "“" + esc(last) + "”") + " the most likely next words are:"],
        mat(cand.map(function (c) { return [c[0], c[1]]; }), { cols: ["word", "probability"], d: 4 })));
      return { steps: st };
    }
  };

  /* =====================================================================
     7. Transformer: tokens, embeddings, positions, attention, a block
     ===================================================================== */
  var EMB = {
    "the": [0.1, 0.0, 0.2, -0.1], "a": [0.1, 0.1, 0.1, 0.0], "cat": [0.9, 0.3, -0.2, 0.5], "dog": [0.8, 0.4, -0.1, 0.6],
    "sat": [-0.3, 0.8, 0.5, 0.1], "ran": [-0.2, 0.9, 0.3, 0.2], "on": [0.0, -0.4, 0.6, 0.3], "mat": [0.7, -0.2, 0.1, -0.6], "<unk>": [0, 0, 0, 0]
  };
  var TW = {
    Wq: [[0.5, -0.2, 0.1, 0.3], [0.2, 0.6, -0.1, 0.0], [-0.3, 0.1, 0.4, 0.2], [0.1, 0.0, 0.3, 0.5]],
    Wk: [[0.4, 0.1, -0.2, 0.2], [0.0, 0.5, 0.3, -0.1], [0.2, -0.3, 0.6, 0.1], [0.3, 0.2, 0.0, 0.4]],
    Wv: [[0.6, 0.0, 0.2, -0.1], [0.1, 0.4, 0.0, 0.3], [-0.2, 0.3, 0.5, 0.0], [0.0, -0.1, 0.2, 0.6]],
    W1: [[0.5, -0.4, 0.3, 0.1], [0.2, 0.3, -0.5, 0.4], [-0.1, 0.6, 0.2, -0.3], [0.4, 0.1, 0.1, 0.2]], b1: [0.0, 0.1, 0.0, -0.1],
    W2: [[0.3, 0.1, -0.2, 0.4], [-0.1, 0.5, 0.2, 0.0], [0.4, -0.3, 0.1, 0.2], [0.1, 0.2, 0.3, -0.4]], b2: [0.0, 0.0, 0.1, 0.0]
  };
  function softmax(v) { var m = Math.max.apply(null, v.filter(function (x) { return x > -Infinity; })); var e = v.map(function (x) { return x === -Infinity ? 0 : Math.exp(x - m); }); var s = e.reduce(function (a, b) { return a + b; }, 0); return e.map(function (x) { return x / s; }); }
  function layerNorm(v) { var m = v.reduce(function (a, b) { return a + b; }, 0) / v.length; var va = v.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / v.length; return { m: m, va: va, y: v.map(function (x) { return (x - m) / Math.sqrt(va + 1e-5); }) }; }
  function posEnc(L, d) { var P = []; for (var pos = 0; pos < L; pos++) { P.push([]); for (var i = 0; i < d; i++) { var k = Math.floor(i / 2), ang = pos / Math.pow(10000, 2 * k / d); P[pos].push(i % 2 === 0 ? Math.sin(ang) : Math.cos(ang)); } } return P; }
  KINDS.transformer = {
    title: "One Transformer block, every number shown",
    hint: "Words: the, a, cat, dog, sat, ran, on, mat (others become &lt;unk&gt;). Up to 6 words. d_model = 4.",
    defaults: function () { return { text: "the cat sat on the mat", pe: true, mask: false }; },
    controls: function (q) {
      return '<div class="dl-fs dl-wrow">' + txt("text", q.text, "input sentence", true) + chk("pe", q.pe, "add positional encoding") + chk("mask", q.mask, "causal mask (decoder: a word may not look ahead)") + "</div>";
    },
    compute: function (q) {
      var words = toks(q.text);
      if (!words.length) throw new Error("Type a sentence.");
      if (words.length > 6) throw new Error("Use at most 6 words so the matrices stay readable.");
      var vocab = Object.keys(EMB), st = [];
      var tk = words.map(function (w) { return EMB[w] ? w : "<unk>"; }), ids = tk.map(function (w) { return vocab.indexOf(w); });
      var L = tk.length, d = 4, labels = tk.map(function (w, i) { return esc(w) + " (" + (i + 1) + ")"; }), dims = ["d1", "d2", "d3", "d4"];
      st.push(S("Step 1: tokenise and look up ids", ["Tokens: " + tk.map(esc).join(" | "), "Ids in the vocabulary [" + vocab.map(esc).join(", ") + "]: " + ids.join(", "),
        "Real models split text into sub-word pieces with tens of thousands of ids; the idea is the same."], ""));
      var X = tk.map(function (w) { return EMB[w].slice(); });
      st.push(S("Step 2: embeddings", ["Each id selects one row of the embedding table: a vector of d = 4 learned numbers."], mat(X, { rows: labels, cols: dims, d: 2, cap: "X (embeddings)" })));
      var PE = posEnc(L, d);
      if (q.pe) {
        st.push(S("Step 3: positional encoding", ["Attention has no sense of order, so position is added: PE(pos, 2i) = sin(pos / 10000<sup>2i/d</sup>), PE(pos, 2i+1) = cos(pos / 10000<sup>2i/d</sup>).",
          "Positions start at 0. Then X ← X + PE."], row([mat(PE, { rows: labels, cols: dims, d: 3, cap: "PE" }), mat(add(X, PE), { rows: labels, cols: dims, d: 3, cap: "X + PE" })])));
        X = add(X, PE);
      } else st.push(S("Step 3: no positional encoding", ["Positional encoding is switched off: the block now sees a bag of words. Swap two words and the outputs of the other words do not change."], ""));
      var Q = matmul(X, TW.Wq), K = matmul(X, TW.Wk), Vv = matmul(X, TW.Wv);
      st.push(S("Step 4: queries, keys and values", ["Q = X·W<sub>Q</sub>,  K = X·W<sub>K</sub>,  V = X·W<sub>V</sub> (each W is 4 × 4 and learned).",
        "Example: Q[1][1] = " + X[0].map(function (x, k) { return p(x, 3) + "×" + p(TW.Wq[k][0], 2); }).join(" + ") + " = " + n(Q[0][0], 4),
        "A query asks “what am I looking for?”, a key says “what do I contain?”, a value is what gets passed on."],
        row([mat(Q, { rows: labels, cols: dims, d: 3, cap: "Q" }), mat(K, { rows: labels, cols: dims, d: 3, cap: "K" }), mat(Vv, { rows: labels, cols: dims, d: 3, cap: "V" })])));
      var A = [], Z = [], scale = Math.sqrt(d);
      for (var i = 0; i < L; i++) {
        var raw = K.map(function (k) { return dot(Q[i], k); });
        var sc = raw.map(function (s, j) { return q.mask && j > i ? -Infinity : s / scale; });
        var a = softmax(sc); A.push(a);
        var z = [0, 0, 0, 0]; a.forEach(function (w, j) { for (var k = 0; k < d; k++) z[k] += w * Vv[j][k]; }); Z.push(z);
        st.push(S("Step 5." + (i + 1) + ": attention scores for “" + esc(tk[i]) + "”", [
          "score(" + (i + 1) + ", j) = Q<sub>" + (i + 1) + "</sub>·K<sub>j</sub> / √4:",
          raw.map(function (s, j) { return "j=" + (j + 1) + ": " + n(s, 4) + " / 2 = " + (q.mask && j > i ? "masked (−∞)" : n(s / 2, 4)); }).join("<br>"),
          "softmax: e<sup>score</sup> / Σ e<sup>score</sup> → [" + a.map(function (x) { return n(x, 3); }).join(", ") + "] (adds up to 1)"],
          mat(A.concat(tk.slice(i + 1).map(function () { return [0, 0, 0, 0, 0, 0].slice(0, L); })), { rows: labels, cols: tk.map(esc), d: 3, heat: true, hi: setOf(tk.map(function (_, j) { return i + "," + j; })), blank: function (r) { return r > i; }, cap: "attention weights" })));
        st.push(S("Step 5." + (i + 1) + "b: output for “" + esc(tk[i]) + "”", [
          "z<sub>" + (i + 1) + "</sub> = Σ<sub>j</sub> a<sub>" + (i + 1) + "j</sub>·V<sub>j</sub> = " + a.map(function (w, j) { return n(w, 3) + "·V<sub>" + (j + 1) + "</sub>"; }).join(" + "),
          "= [" + z.map(function (x) { return n(x, 4); }).join(", ") + "]",
          "The new vector for “" + esc(tk[i]) + "” is a blend of every value, weighted by attention. Its biggest weight is on “" + esc(tk[a.indexOf(Math.max.apply(null, a))]) + "”."],
          mat(Z.concat(tk.slice(i + 1).map(function () { return [0, 0, 0, 0]; })), { rows: labels, cols: dims, d: 3, hi: setOf(dims.map(function (_, k) { return i + "," + k; })), blank: function (r) { return r > i; }, cap: "attention output Z" })));
      }
      st.push(S("Step 6: the full attention matrix", ["Row i shows where word i looks. Darker = more attention." + (q.mask ? " With the causal mask the upper triangle is 0." : "")],
        mat(A, { rows: labels, cols: tk.map(esc), d: 3, heat: true, cap: "softmax(QKᵀ / √d)" })));
      var R1 = add(X, Z), N1 = R1.map(layerNorm);
      st.push(S("Step 7: residual connection and layer normalisation", ["H = LayerNorm(X + Z). For each row: subtract the mean, divide by the standard deviation.",
        "Row 1: mean = " + n(N1[0].m, 4) + ", variance = " + n(N1[0].va, 4) + " → [" + N1[0].y.map(function (x) { return n(x, 3); }).join(", ") + "]"],
        row([mat(R1, { rows: labels, cols: dims, d: 3, cap: "X + Z" }), mat(N1.map(function (r) { return r.y; }), { rows: labels, cols: dims, d: 3, cap: "H" })])));
      var H = N1.map(function (r) { return r.y; });
      var F1 = matmul(H, TW.W1).map(function (r) { return r.map(function (x, k) { return Math.max(0, x + TW.b1[k]); }); });
      var F2 = matmul(F1, TW.W2).map(function (r) { return r.map(function (x, k) { return x + TW.b2[k]; }); });
      st.push(S("Step 8: feed-forward network", ["FFN(h) = ReLU(h·W₁ + b₁)·W₂ + b₂, applied to each word on its own (same weights for every position)."],
        row([mat(F1, { rows: labels, cols: dims, d: 3, cap: "ReLU(H·W₁ + b₁)" }), mat(F2, { rows: labels, cols: dims, d: 3, cap: "FFN output" })])));
      var Out = add(H, F2).map(function (r) { return layerNorm(r).y; });
      st.push(S("Step 9: second residual and layer norm: the block output", ["Output = LayerNorm(H + FFN(H)). Same shape as the input: one 4-number vector per word, now mixed with context.",
        "A full model stacks many such blocks (and several attention heads per block), then a final linear layer and softmax over the vocabulary predicts the next token."],
        mat(Out, { rows: labels, cols: dims, d: 3, cap: "block output" })));
      return { steps: st };
    }
  };

  /* =====================================================================
     8. RAG retrieval and a planner / worker agent loop (all simulated in the page)
     ===================================================================== */
  var DOCS = [
    "Lab reports are due one week after the lab session. A late report loses 10 percent of its marks for each day it is late, up to three days. After three days a late report gets zero.",
    "Each lab report is marked out of 40: 20 marks for the code, 10 marks for the output screenshots and 10 marks for the viva.",
    "Students must attend at least 80 percent of the lab sessions to sit the final lab exam.",
    "The final lab exam is 3 hours long and carries 50 marks. It is held in the last week of the semester.",
    "Python 3.11 with NumPy and Matplotlib is installed on every lab computer. Students may bring their own laptop.",
    "Copying code in a lab report gives zero marks for that report, and the case is sent to the department."
  ];
  var STOP = new Set("a an the is are was were be been of to in on at for and or if my my me i you your it its this that do does did how what when where which who many much can could will would should with by from as so up get gets i'm am".split(" "));
  function stem(w) { if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1); return w; }
  function terms(s) { return toks(s).filter(function (w) { return !STOP.has(w); }).map(stem); }
  function tfidfIndex(docs) {
    var D = docs.map(terms), N = D.length, df = {};
    D.forEach(function (t) { new Set(t).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });
    var idf = {}; Object.keys(df).forEach(function (w) { idf[w] = Math.log((1 + N) / (1 + df[w])) + 1; });
    var vec = D.map(function (t) { var v = {}; t.forEach(function (w) { v[w] = (v[w] || 0) + 1; }); Object.keys(v).forEach(function (w) { v[w] *= idf[w]; }); return v; });
    var norm = vec.map(function (v) { return Math.sqrt(Object.keys(v).reduce(function (a, w) { return a + v[w] * v[w]; }, 0)); });
    return { D: D, N: N, df: df, idf: idf, vec: vec, norm: norm };
  }
  function search(ix, query) {
    var qt = terms(query).filter(function (w) { return ix.idf[w]; }), qv = {};
    qt.forEach(function (w) { qv[w] = (qv[w] || 0) + 1; });
    Object.keys(qv).forEach(function (w) { qv[w] *= ix.idf[w]; });
    var qn = Math.sqrt(Object.keys(qv).reduce(function (a, w) { return a + qv[w] * qv[w]; }, 0));
    var res = ix.vec.map(function (v, i) {
      var dp = 0, parts = [];
      Object.keys(qv).forEach(function (w) { if (v[w]) { dp += qv[w] * v[w]; parts.push([w, qv[w], v[w]]); } });
      return { i: i, dot: dp, parts: parts, cos: qn && ix.norm[i] ? dp / (qn * ix.norm[i]) : 0 };
    });
    return { qt: qt, qv: qv, qn: qn, res: res, rank: res.slice().sort(function (a, b) { return b.cos - a.cos || a.i - b.i; }) };
  }
  function sentences(t) { return t.match(/[^.!?]+[.!?]?/g).map(function (s) { return s.trim(); }).filter(Boolean); }
  function bestSentence(query, docIdx, docs) {
    var qt = new Set(terms(query)), best = null;
    docIdx.forEach(function (i) {
      sentences(docs[i]).forEach(function (s) {
        var sc = terms(s).filter(function (w) { return qt.has(w); }).length;
        if (!best || sc > best.sc) best = { sc: sc, s: s, i: i };
      });
    });
    return best;
  }
  function parseDocs(q) { var d = String(q.docs).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean); if (d.length < 2) throw new Error("Give at least two documents, one per line."); if (d.length > 10) throw new Error("Use at most 10 documents."); return d; }
  KINDS.rag = {
    title: "Retrieval-augmented generation: search, rank, build the prompt",
    hint: "One document per line. Retrieval is TF-IDF with cosine similarity, computed here.",
    defaults: function () { return { docs: DOCS.join("\n"), query: "How many marks does a late lab report lose each day?", k: 2 }; },
    controls: function (q) {
      return '<label class="dl-f dl-wide"><span>Documents (one per line, D1, D2, …)</span><textarea data-p="docs" rows="6" spellcheck="false">' + esc(q.docs) + "</textarea></label>" +
        '<div class="dl-fs dl-wrow">' + txt("query", q.query, "question", true) + sel("k", q.k, "top k", [[1, "1"], [2, "2"], [3, "3"]]) + "</div>";
    },
    compute: function (q) {
      var docs = parseDocs(q), ix = tfidfIndex(docs), S0 = search(ix, q.query), st = [], k = +q.k;
      var ids = docs.map(function (_, i) { return "D" + (i + 1); });
      st.push(S("Step 1: the knowledge base", ["A RAG system answers from its own documents instead of only from what the model memorised. Here are " + docs.length + " documents."],
        '<ol class="dl-docs">' + docs.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ol>"));
      var raw = toks(q.query);
      st.push(S("Step 2: clean the question", ["Words: " + raw.map(esc).join(", "), "After removing stop words (the, is, how, …) and a simple plural rule (reports → report): <b>" + terms(q.query).map(esc).join(", ") + "</b>",
        S0.qt.length < terms(q.query).length ? "Terms that appear in no document are dropped: " + terms(q.query).filter(function (w) { return !ix.idf[w]; }).map(esc).join(", ") : "Every term appears in at least one document."], ""));
      if (!S0.qt.length) throw new Error("None of the question's words appear in the documents, so nothing can be retrieved. Try other words.");
      var qk = Object.keys(S0.qv);
      st.push(S("Step 3: weight the question terms with IDF", ["idf(w) = ln((1 + N) / (1 + df(w))) + 1, with N = " + ix.N + " documents. Rare words get bigger weights.",
        "The question vector is count × idf for each term. ‖q‖ = " + n(S0.qn, 4)],
        mat(qk.map(function (w) { return [w, ix.df[w], ix.idf[w], S0.qv[w]]; }), { cols: ["term", "df", "idf", "weight in q"], d: 4 })));
      S0.res.forEach(function (r) {
        st.push(S("Step 4." + (r.i + 1) + ": score " + ids[r.i], [
          r.parts.length ? "Shared terms: " + r.parts.map(function (x) { return esc(x[0]) + " (" + n(x[1], 3) + " × " + n(x[2], 3) + ")"; }).join(" + ") + " = dot " + n(r.dot, 4) : "No shared terms, so the score is 0.",
          "‖" + ids[r.i] + "‖ = √(sum of squares of its " + Object.keys(ix.vec[r.i]).length + " term weights) = " + n(ix.norm[r.i], 4),
          "cosine = dot / (‖q‖ · ‖d‖) = " + n(r.dot, 4) + " / (" + n(S0.qn, 4) + " × " + n(ix.norm[r.i], 4) + ") = <b>" + n(r.cos, 4) + "</b>"],
          '<ol class="dl-docs">' + docs.map(function (d, i) { return '<li class="' + (i === r.i ? "hi" : "") + '">' + esc(d) + "</li>"; }).join("") + "</ol>"));
      });
      var top = S0.rank.slice(0, k);
      st.push(S("Step 5: rank and keep the top " + k, ["Documents sorted by cosine similarity. The top " + k + " become the context."],
        mat(S0.rank.map(function (r, j) { return [j + 1, ids[r.i], r.cos, j < k ? "kept" : ""]; }), { cols: ["rank", "doc", "cosine", ""], d: 4, cls: function (x, i) { return i < k ? "hi2" : ""; } })));
      var prompt = "You are a helpful assistant. Answer only from the context.\nIf the answer is not in the context, say you do not know.\n\nContext:\n" +
        top.map(function (r) { return "[" + ids[r.i] + "] " + docs[r.i]; }).join("\n") + "\n\nQuestion: " + q.query + "\nAnswer (cite the document id):";
      st.push(S("Step 6: build the prompt", ["The retrieved text is pasted into the prompt with its ids so the answer can cite its source. This is the “augmented” in RAG."], '<pre class="dl-pre">' + esc(prompt) + "</pre>"));
      var useful = top.some(function (r) { return r.parts.some(function (x) { return ix.idf[x[0]] > 1; }); });
      var b = useful ? bestSentence(q.query, top.map(function (r) { return r.i; }), docs) : null;
      st.push(S("Step 7: generate the answer (simulated)", [
        "A real system now sends the prompt to a language model. This page has no model, so a simple rule stands in: it returns the context sentence that shares the most words with the question.",
        b && b.sc > 0 ? "Answer: <b>" + esc(b.s) + " [" + ids[b.i] + "]</b>" : "Answer: <b>I do not know from these documents.</b>" + (useful ? "" : " (The retrieved documents share only words that appear in every document, so they do not really match.)"),
        "Because the answer is taken from retrieved text and cites it, you can check it. That is the main reason to use RAG."], ""));
      return { steps: st };
    }
  };

  var NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  function numBefore(text, word) {
    var re = new RegExp("(\\d+(?:\\.\\d+)?|" + Object.keys(NUMW).join("|") + ")[\\s-]+" + word, "i"), m = text.match(re);
    if (!m) return null;
    return NUMW[m[1].toLowerCase()] || parseFloat(m[1]);
  }
  KINDS.agents = {
    title: "A planner and worker agents answering together",
    hint: "Every agent here is a small rule in the page, so you can see each message. No AI service is called.",
    defaults: function () { return { docs: DOCS.join("\n"), query: "How many marks do I lose if my 40 mark lab report is 2 days late?", fail: true }; },
    controls: function (q) {
      return '<label class="dl-f dl-wide"><span>Documents the retriever can search (one per line)</span><textarea data-p="docs" rows="4" spellcheck="false">' + esc(q.docs) + "</textarea></label>" +
        '<div class="dl-fs dl-wrow">' + txt("query", q.query, "question", true) + chk("fail", q.fail, "make the writer forget the citation in its first draft (to watch the checker send it back)") + "</div>" +
        '<div class="dl-acts"><span class="dl-small">Try:</span>' + btn("q1", "late report, 2 days") + btn("q2", "late report, 5 days") + btn("q3", "how long is the exam") + btn("q4", "a question with no answer") + "</div>";
    },
    presets: {
      q1: function (q) { return Object.assign({}, q, { query: "How many marks do I lose if my 40 mark lab report is 2 days late?" }); },
      q2: function (q) { return Object.assign({}, q, { query: "How many marks do I lose if my 40 mark lab report is 5 days late?" }); },
      q3: function (q) { return Object.assign({}, q, { query: "How long is the final lab exam?" }); },
      q4: function (q) { return Object.assign({}, q, { query: "Who teaches the lab on Friday?" }); }
    },
    compute: function (q) {
      var docs = parseDocs(q), ix = tfidfIndex(docs), st = [], mem = [], log = [];
      var ids = docs.map(function (_, i) { return "D" + (i + 1); });
      function view(curAgent) {
        var ag = ["Planner", "Retriever", "Calculator", "Writer", "Checker"];
        var h = '<div class="dl-agents">' + ag.map(function (a) { return '<span class="dl-agent' + (a === curAgent ? " on" : "") + '">' + a + "</span>"; }).join("") + "</div>";
        h += '<div class="dl-row"><div class="dl-matw"><div class="dl-cap">Messages so far</div><ol class="dl-log">' + log.map(function (m) { return "<li><b>" + esc(m[0]) + " → " + esc(m[1]) + ":</b> " + m[2] + "</li>"; }).join("") + "</ol></div>";
        h += '<div class="dl-matw"><div class="dl-cap">Shared memory (scratchpad)</div><table class="dl-mat">' + (mem.length ? mem.map(function (m) { return "<tr><th>" + esc(m[0]) + "</th><td>" + m[1] + "</td></tr>"; }).join("") : "<tr><td>(empty)</td></tr>") + "</table></div></div>";
        return h;
      }
      function step(t, lines, agent) { st.push(S(t, lines, view(agent))); }
      var Q = String(q.query).trim(); if (!Q) throw new Error("Type a question.");
      log.push(["User", "Planner", esc(Q)]);
      step("Step 1: the question reaches the planner", ["The planner does not answer. It decides which workers are needed and in what order."], "Planner");
      var M = numBefore(Q, "marks?"), Dd = numBefore(Q, "days?");
      var needCalc = M !== null && Dd !== null;
      var plan = ["Retriever: find the rule that answers “" + esc(Q) + "”"].concat(needCalc ? ["Calculator: work out the number from the rule and the question"] : [], ["Writer: write the answer with its source", "Checker: check the answer before it goes out"]);
      mem.push(["plan", "<ol>" + plan.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>"]);
      log.push(["Planner", "all", "plan with " + plan.length + " steps"]);
      step("Step 2: the planner makes a plan", [
        "Rule used: " + (needCalc ? "the question has a number of marks (" + M + ") and a number of days (" + Dd + "), so a calculation is needed." : "no marks and days numbers in the question, so retrieval and writing are enough."),
        plan.map(function (x, i) { return (i + 1) + ". " + x; }).join("<br>")], "Planner");
      var R = search(ix, Q), top = R.rank[0], found = top && top.cos > 0.05 && top.parts.some(function (x) { return ix.idf[x[0]] > 1; });
      log.push(["Planner", "Retriever", "search(“" + esc(Q) + "”)"]);
      log.push(["Retriever", "Planner", found ? "best match " + ids[top.i] + " (cosine " + n(top.cos, 3) + ")" : "no document matches"]);
      if (found) mem.push(["evidence", "[" + ids[top.i] + "] " + esc(docs[top.i])]);
      step("Step 3: the retriever searches the documents", [
        "Tool call: TF-IDF search over " + docs.length + " documents (the same method as the RAG widget above).",
        "Scores: " + R.res.map(function (r) { return ids[r.i] + " " + n(r.cos, 3); }).join(", "),
        found ? "It returns <b>" + ids[top.i] + "</b> as evidence." : "Rule: a match counts only if it shares a word that is not in every document (a word like “lab” that is everywhere tells nothing) and scores above 0.05. No document passes, so it reports that nothing relevant was found."], "Retriever");
      var answerNum = null, calcText = "";
      if (needCalc && found) {
        var txtD = docs[top.i], P = numBefore(txtD, "percent"), cap = numBefore(txtD, "days");
        log.push(["Planner", "Calculator", "marks = " + M + ", days = " + Dd + ", rule = " + ids[top.i]]);
        if (P === null) {
          calcText = "The evidence has no “percent” rule, so the calculator cannot compute a number.";
        } else if (cap !== null && Dd > cap) {
          answerNum = M; calcText = Dd + " days is more than the limit of " + cap + " days, so the report gets zero: you lose all " + M + " marks.";
        } else {
          answerNum = M * P / 100 * Dd; calcText = M + " × " + P + "% × " + Dd + " days = " + M + " × " + n(P / 100, 2) + " × " + Dd + " = " + n(answerNum, 2) + " marks.";
        }
        log.push(["Calculator", "Planner", answerNum === null ? "cannot compute" : "lose " + n(answerNum, 2) + " marks"]);
        mem.push(["calculation", esc(calcText)]);
        step("Step 4: the calculator works out the number", [
          "From the question: marks = " + M + ", days late = " + Dd + ". From " + ids[top.i] + ": " + (P !== null ? P + " percent per day" : "no percent found") + (cap !== null ? ", limit " + cap + " days" : "") + ".",
          "Tool call: " + calcText], "Calculator");
      }
      var cite = found ? " [" + ids[top.i] + "]" : "";
      var body;
      if (!found) body = "I could not find this in the documents, so I do not know.";
      else if (answerNum !== null) body = "You lose " + n(answerNum, 2) + " of " + M + " marks, so the most you can get is " + n(M - answerNum, 2) + ".";
      else body = bestSentence(Q, [top.i], docs).s;
      var drafts = q.fail && found ? [body, body + cite] : [body + cite];
      var stepNo = needCalc && found ? 5 : 4;
      for (var dI = 0; dI < drafts.length; dI++) {
        var dr = drafts[dI];
        log.push(["Planner", "Writer", dI === 0 ? "write the answer from the scratchpad" : "rewrite: add the source id"]);
        log.push(["Writer", "Checker", "draft " + (dI + 1) + ": “" + esc(dr) + "”"]);
        mem.push(["draft " + (dI + 1), esc(dr)]);
        step("Step " + stepNo + ": the writer drafts the answer" + (dI ? " again" : ""), ["The writer reads the scratchpad (evidence" + (answerNum !== null ? " and calculation" : "") + ") and writes one or two plain sentences.", "Draft " + (dI + 1) + ": <b>" + esc(dr) + "</b>"], "Writer");
        stepNo++;
        var checks = [];
        if (found) checks.push(["cites a document id", /\[D\d+\]/.test(dr)]);
        if (answerNum !== null) checks.push(["contains the calculated number " + n(answerNum, 2), dr.indexOf(n(answerNum, 2)) >= 0]);
        checks.push(["is not empty and under 60 words", dr.split(/\s+/).length < 60]);
        var ok = checks.every(function (c) { return c[1]; });
        log.push(["Checker", ok ? "User" : "Planner", ok ? "approved" : "rejected: " + checks.filter(function (c) { return !c[1]; }).map(function (c) { return c[0]; }).join(", ")]);
        step("Step " + stepNo + ": the checker reviews draft " + (dI + 1), checks.map(function (c) { return (c[1] ? "✔ " : "✘ ") + c[0]; }).concat([ok ? "All checks pass, so the answer goes to the user." : "A check failed, so the draft goes back for another try. This loop is what makes multi-agent systems more reliable than one pass."]), "Checker");
        stepNo++;
        if (ok) break;
      }
      var agentsUsed = new Set(log.map(function (m) { return m[0]; })); agentsUsed.delete("User");
      st.push(S("Final answer", ["<b>" + esc(drafts[drafts.length - 1]) + "</b>", log.length + " messages between " + agentsUsed.size + " agents. Each one did a small job it can do well, and the scratchpad held what they shared.",
        "In a real system each agent is a language model with its own instructions and tools (search, calculator, code runner). The flow of messages is the same as here."], view("")));
      return { steps: st };
    }
  };

  /* ---------- the stepper shell ---------- */
  function getPath(o, path) { return path.split(".").reduce(function (a, k) { return a[k]; }, o); }
  function setPath(o, path, v) { var ks = path.split("."), last = ks.pop(), t = ks.reduce(function (a, k) { return a[k]; }, o); t[last] = v; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function mount(el) {
    var K = KINDS[el.dataset.kind];
    if (!K) return;
    var spec = {}; try { spec = el.dataset.spec ? JSON.parse(el.dataset.spec) : {}; } catch (e) {}
    var q = Object.assign(K.defaults(), spec.params || {}), res = null, idx = 0, timer = null;
    el.innerHTML = '<div class="dl-head"><b>' + K.title + "</b><span>" + K.hint + "</span></div>" +
      '<details class="dl-ctlw" open><summary>Inputs</summary><div class="dl-ctl"></div></details>' +
      '<div class="dl-nav"><button type="button" class="btn ghost dl-prev" aria-label="Previous step">◀ Back</button><button type="button" class="btn dl-next" aria-label="Next step">Next ▶</button>' +
      '<button type="button" class="btn ghost dl-play">▶ Play</button><button type="button" class="btn ghost dl-first">Start over</button>' +
      '<input type="range" class="dl-range" min="0" max="0" value="0" aria-label="Step"><span class="dl-count" aria-live="polite"></span></div>' +
      '<div class="dl-stepbox"><h4 class="dl-t"></h4><div class="dl-m"></div></div><div class="dl-view"></div>';
    var ctl = el.querySelector(".dl-ctl"), tEl = el.querySelector(".dl-t"), mEl = el.querySelector(".dl-m"), vEl = el.querySelector(".dl-view"), rng = el.querySelector(".dl-range"), cnt = el.querySelector(".dl-count");
    function drawControls() { ctl.innerHTML = K.controls(q); }
    function recompute() {
      try { res = K.compute(q); el.classList.remove("dl-bad"); }
      catch (e) { res = { steps: [S("Check the inputs", [esc(e.message)], "")] }; el.classList.add("dl-bad"); }
      idx = Math.min(idx, res.steps.length - 1);
      rng.max = String(res.steps.length - 1);
      show();
    }
    function show() {
      var s = res.steps[idx];
      tEl.innerHTML = s.t; mEl.innerHTML = s.m.map(function (x) { return "<p>" + x + "</p>"; }).join(""); vEl.innerHTML = s.v;
      rng.value = String(idx); cnt.textContent = "Step " + (idx + 1) + " of " + res.steps.length;
      el.querySelector(".dl-prev").disabled = idx === 0; el.querySelector(".dl-next").disabled = idx === res.steps.length - 1;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; el.querySelector(".dl-play").textContent = "▶ Play"; } }
    function go(i) { idx = Math.max(0, Math.min(res.steps.length - 1, i)); show(); }
    el.querySelector(".dl-prev").addEventListener("click", function () { stop(); go(idx - 1); });
    el.querySelector(".dl-next").addEventListener("click", function () { stop(); go(idx + 1); });
    el.querySelector(".dl-first").addEventListener("click", function () { stop(); go(0); });
    rng.addEventListener("input", function () { stop(); go(+rng.value); });
    el.querySelector(".dl-play").addEventListener("click", function () {
      if (timer) { stop(); return; }
      if (idx >= res.steps.length - 1) go(0);
      this.textContent = "❚❚ Pause";
      timer = setInterval(function () { if (idx >= res.steps.length - 1) stop(); else go(idx + 1); }, 1600);
    });
    el.addEventListener("keydown", function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { stop(); go(idx + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { stop(); go(idx - 1); e.preventDefault(); }
    });
    function onInput(e) {
      var t = e.target, path = t.getAttribute("data-p");
      if (!path) return;
      var v;
      if (t.type === "checkbox") v = t.checked;
      else if (t.type === "number") { v = parseFloat(t.value); if (!isFinite(v)) { t.classList.add("dl-err"); return; } t.classList.remove("dl-err"); }
      else v = t.value;
      setPath(q, path, v); stop(); recompute();
    }
    ctl.addEventListener("input", onInput);
    ctl.addEventListener("change", onInput);
    ctl.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".dl-pre") : null;
      if (!b || !K.presets || !K.presets[b.dataset.preset]) return;
      q = clone(K.presets[b.dataset.preset](clone(q), res));
      if (b.dataset.preset === "use" || b.dataset.preset === "reset") idx = 0;
      stop(); drawControls(); recompute();
    });
    drawControls(); recompute();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { KINDS: KINDS, n: n, tfidfIndex: tfidfIndex, search: search };
  if (typeof document !== "undefined") {
    var init = function () { Array.prototype.forEach.call(document.querySelectorAll(".dllab"), mount); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }
})();
