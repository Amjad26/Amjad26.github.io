/* Step-by-step animated labs for the AI course (labs 1 to 24).
   <div class="dllab" data-kind="pyloop|numpy|search|puzzle8|minimax|ga|gd|knn|hclust|xornet|textprep|image|agent|sampling|chunks|nn|cnn|rnn|lstm|gru|ngram|transformer|rag|agents" data-spec='{"params":{...}}'></div>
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

  /* =====================================================================
     Labs 1 to 16: animated walkthroughs (added for the core AI labs)
     ===================================================================== */
  function rng(seed) { var a = (seed >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function intIn(name, val, label, min, max) { return '<label class="dl-f"><span>' + label + '</span><input type="number" step="1" min="' + min + '" max="' + max + '" data-p="' + name + '" value="' + esc(val) + '"></label>'; }
  function needInt(v, lo, hi, what) { v = Math.round(+v); if (!isFinite(v) || v < lo || v > hi) throw new Error(what + " must be a whole number from " + lo + " to " + hi + "."); return v; }
  function svgOpen(w, h, label) { return '<svg viewBox="0 0 ' + w + " " + h + '" class="dl-svg dl-anim" role="img" aria-label="' + esc(label) + '">'; }
  function tx(x, y, s, cls, extra) { return '<text x="' + n(x, 1) + '" y="' + n(y, 1) + '"' + (cls ? ' class="' + cls + '"' : "") + (extra || "") + ">" + s + "</text>"; }
  function code(lines, hi, hi2) {
    return '<pre class="dl-code">' + lines.map(function (l, i) { var c = hi && hi.indexOf(i) >= 0 ? "hi" : hi2 && hi2.indexOf(i) >= 0 ? "hi2" : ""; return '<span class="' + c + '">' + esc(l) + "</span>"; }).join("\n") + "</pre>";
  }
  function bars(items, o) {
    // items: [{label, v, cls}], o: {max, d, w}
    o = o || {}; var max = o.max || Math.max.apply(null, items.map(function (i) { return i.v; }).concat([1e-9]));
    return '<div class="dl-bars">' + items.map(function (it) {
      return '<div class="dl-bar' + (it.cls ? " " + it.cls : "") + '"><span class="dl-bl">' + it.label + '</span><span class="dl-bt"><i style="width:' + n(Math.max(0, it.v) / max * 100, 2) + '%"></i></span><b>' + (it.txt !== undefined ? it.txt : n(it.v, o.d === undefined ? 3 : o.d)) + "</b></div>";
    }).join("") + "</div>";
  }

  /* ---------- Lab 1: a loop, step by step ---------- */
  KINDS.pyloop = {
    title: "Watch the loop run",
    hint: "Each step is one pass of the loop. Change the numbers and the words.",
    defaults: function () { return { n: 20, a: 3, b: 5, wa: "AI", wb: "Lab" }; },
    controls: function (q) { return '<div class="dl-fs">' + intIn("n", q.n, "count up to N", 1, 60) + intIn("a", q.a, "first divisor", 2, 20) + intIn("b", q.b, "second divisor", 2, 20) + txt("wa", q.wa, "first word") + txt("wb", q.wb, "second word") + "</div>"; },
    compute: function (q) {
      var N = needInt(q.n, 1, 60, "N"), A = needInt(q.a, 2, 20, "The first divisor"), B = needInt(q.b, 2, 20, "The second divisor");
      var wa = String(q.wa).trim() || "AI", wb = String(q.wb).trim() || "Lab";
      var L = ["for n in range(1, " + (N + 1) + "):", "    if n % " + A + " == 0 and n % " + B + " == 0:", '        word = "' + wa + wb + '"', "    elif n % " + A + " == 0:", '        word = "' + wa + '"', "    elif n % " + B + " == 0:", '        word = "' + wb + '"', "    else:", "        word = str(n)", "    print(word)"];
      var out = [], steps = [], cnt = { both: 0, a: 0, b: 0, num: 0 };
      steps.push(S("Before the loop starts", ["range(1, " + (N + 1) + ") gives n = 1, 2, …, " + N + ". The stop value " + (N + 1) + " is not included.", "Each pass checks the tests from the top and runs only the first one that is True."], code(L, [0])));
      for (var i = 1; i <= N; i++) {
        var ra = i % A, rb = i % B, w, hl, why;
        if (ra === 0 && rb === 0) { w = wa + wb; hl = [1, 2]; why = "both remainders are 0, so the first test is True"; cnt.both++; }
        else if (ra === 0) { w = wa; hl = [1, 3, 4]; why = "the first test is False (" + i + " % " + B + " = " + rb + "), the elif is True"; cnt.a++; }
        else if (rb === 0) { w = wb; hl = [1, 3, 5, 6]; why = "the first two tests are False, " + i + " % " + B + " = 0 is True"; cnt.b++; }
        else { w = String(i); hl = [1, 3, 5, 7, 8]; why = "no test is True, so the else branch prints the number"; cnt.num++; }
        out.push(w);
        var vars = mat([[i, ra, rb, w]], { cols: ["n", "n % " + A, "n % " + B, "word"], d: 0, hi: setOf(["0,3"]) });
        var outH = '<div class="dl-out">' + out.map(function (o, k) { return '<span class="' + (k === out.length - 1 ? "new" : (isNaN(+o) ? "w" : "")) + '">' + esc(o) + "</span>"; }).join("") + "</div>";
        steps.push(S("n = " + i + ": print " + esc(w), [i + " % " + A + " = " + ra + " and " + i + " % " + B + " = " + rb + ": " + why + "."], row([code(L, hl.concat([9])), '<div><div class="dl-cap">Variables now</div>' + vars + '<div class="dl-cap" style="margin-top:.6rem">Printed so far</div>' + outH + "</div>"])));
      }
      steps.push(S("Done: the loop ran " + N + " times", ["Printed " + esc(wa + wb) + " " + cnt.both + " times, " + esc(wa) + " " + cnt.a + " times, " + esc(wb) + " " + cnt.b + " times, and a number " + cnt.num + " times.", "Order matters: if the test for " + A + " came first, multiples of both would print only " + esc(wa) + "."], '<div class="dl-out">' + out.map(function (o) { return "<span" + (isNaN(+o) ? ' class="w"' : "") + ">" + esc(o) + "</span>"; }).join("") + "</div>"));
      return { steps: steps };
    }
  };

  /* ---------- Lab 2: NumPy broadcasting and axes ---------- */
  function parseMat(s, maxR, maxC) {
    var rows = String(s).split(";").map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) { return parseList(r, maxC); });
    if (!rows.length || rows.length > maxR) throw new Error("Give 1 to " + maxR + " rows separated by semicolons.");
    if (rows.some(function (r) { return r.length !== rows[0].length; })) throw new Error("Every row needs the same number of values.");
    return rows;
  }
  KINDS.numpy = {
    title: "Broadcasting and axes in NumPy",
    hint: "Rows are separated by semicolons. The row vector is stretched to every row of the matrix.",
    defaults: function () { return { A: "1 2 3; 4 5 6", b: "10 20 30", op: "+" }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("A", q.A, "matrix A", true) + txt("b", q.b, "row vector b") + sel("op", q.op, "operation", [["+", "A + b"], ["-", "A − b"], ["*", "A * b"]]) + "</div>"; },
    compute: function (q) {
      var A = parseMat(q.A, 4, 5), b = parseList(q.b, 5), R = A.length, C = A[0].length;
      if (b.length !== C && b.length !== 1) throw new Error("b needs " + C + " values (one per column of A) or a single value.");
      if (b.length === 1) b = A[0].map(function () { return b[0]; });
      var f = { "+": function (x, y) { return x + y; }, "-": function (x, y) { return x - y; }, "*": function (x, y) { return x * y; } }[q.op];
      var Bs = A.map(function () { return b.slice(); }), O = A.map(function (r) { return r.map(function () { return ""; }); });
      var steps = [];
      steps.push(S("Shapes: A is (" + R + ", " + C + "), b is (" + C + ",)", ["NumPy lines the shapes up from the right: " + C + " matches " + C + ", and the missing first dimension of b counts as 1.", "So b is stretched (broadcast) to " + R + " rows without copying data."], row([mat(A, { cap: "A", d: 3 }), mat([b], { cap: "b", d: 3 })])));
      steps.push(S("b stretched to shape (" + R + ", " + C + ")", ["Every row of the stretched b is the same vector " + b.map(function (x) { return n(x); }).join(", ") + "."], row([mat(A, { cap: "A", d: 3 }), mat(Bs, { cap: "b broadcast", d: 3, hi2: setOf(Bs.map(function (_, i) { return i + ",0"; })) })])));
      for (var i = 0; i < R; i++) for (var j = 0; j < C; j++) {
        O[i][j] = f(A[i][j], b[j]);
        var k = setOf([i + "," + j]);
        steps.push(S("Element [" + i + ", " + j + "]", ["A[" + i + ", " + j + "] " + q.op + " b[" + j + "] = " + n(A[i][j]) + " " + q.op + " " + p(b[j]) + " = <b>" + n(O[i][j]) + "</b>"], row([mat(A, { cap: "A", d: 3, hi: k }), mat(Bs, { cap: "b broadcast", d: 3, hi: k }), mat(O, { cap: "result", d: 3, hi: k })])));
      }
      var s0 = O[0].map(function (_, j) { return O.reduce(function (a, r) { return a + r[j]; }, 0); }), s1 = O.map(function (r) { return r.reduce(function (a, x) { return a + x; }, 0); });
      var tot = s1.reduce(function (a, x) { return a + x; }, 0);
      steps.push(S("result.sum(axis=0): down each column", s0.map(function (v, j) { return "column " + j + ": " + O.map(function (r) { return n(r[j]); }).join(" + ") + " = <b>" + n(v) + "</b>"; }), row([mat(O, { cap: "result", d: 3, hi2: setOf(O.map(function (_, i) { return i + ",0"; })) }), mat([s0], { cap: "sum(axis=0), shape (" + C + ",)", d: 3 })])));
      steps.push(S("result.sum(axis=1): along each row", s1.map(function (v, i) { return "row " + i + ": " + O[i].map(function (x) { return n(x); }).join(" + ") + " = <b>" + n(v) + "</b>"; }), row([mat(O, { cap: "result", d: 3, hi2: setOf(O[0].map(function (_, j) { return "0," + j; })) }), mat(s1.map(function (v) { return [v]; }), { cap: "sum(axis=1), shape (" + R + ",)", d: 3 })])));
      var flat = [].concat.apply([], O), RS = [];
      for (var r = 0; r < C; r++) RS.push(flat.slice(r * R, r * R + R));
      steps.push(S("Mean, reshape and flatten", ["result.mean() = " + n(tot) + " / " + flat.length + " = <b>" + n(tot / flat.length) + "</b>", "result.flatten() reads row by row: " + flat.map(function (x) { return n(x); }).join(", "), "result.reshape(" + C + ", " + R + ") refills the same " + flat.length + " values into " + C + " rows of " + R + "."], row([mat([flat], { cap: "flatten()", d: 3 }), mat(RS, { cap: "reshape(" + C + ", " + R + ")", d: 3 })])));
      return { steps: steps };
    }
  };

  /* ---------- Labs 3 and 4: search on the Romania map ---------- */
  var RO = {
    "Arad": [[91, 492], { "Zerind": 75, "Sibiu": 140, "Timisoara": 118 }, 366], "Zerind": [[108, 531], { "Arad": 75, "Oradea": 71 }, 374], "Oradea": [[131, 571], { "Zerind": 71, "Sibiu": 151 }, 380],
    "Sibiu": [[207, 457], { "Arad": 140, "Oradea": 151, "Fagaras": 99, "Rimnicu Vilcea": 80 }, 253], "Timisoara": [[94, 410], { "Arad": 118, "Lugoj": 111 }, 329], "Lugoj": [[165, 379], { "Timisoara": 111, "Mehadia": 70 }, 244],
    "Mehadia": [[168, 339], { "Lugoj": 70, "Drobeta": 75 }, 241], "Drobeta": [[165, 299], { "Mehadia": 75, "Craiova": 120 }, 242], "Craiova": [[253, 288], { "Drobeta": 120, "Rimnicu Vilcea": 146, "Pitesti": 138 }, 160],
    "Rimnicu Vilcea": [[233, 410], { "Sibiu": 80, "Craiova": 146, "Pitesti": 97 }, 193], "Fagaras": [[305, 449], { "Sibiu": 99, "Bucharest": 211 }, 176], "Pitesti": [[320, 368], { "Rimnicu Vilcea": 97, "Craiova": 138, "Bucharest": 101 }, 100],
    "Bucharest": [[400, 327], { "Fagaras": 211, "Pitesti": 101, "Giurgiu": 90, "Urziceni": 85 }, 0], "Giurgiu": [[375, 270], { "Bucharest": 90 }, 77], "Urziceni": [[456, 350], { "Bucharest": 85, "Hirsova": 98, "Vaslui": 142 }, 80],
    "Hirsova": [[534, 350], { "Urziceni": 98, "Eforie": 86 }, 151], "Eforie": [[562, 293], { "Hirsova": 86 }, 161], "Vaslui": [[509, 444], { "Urziceni": 142, "Iasi": 92 }, 199], "Iasi": [[473, 506], { "Vaslui": 92, "Neamt": 87 }, 226], "Neamt": [[406, 537], { "Iasi": 87 }, 234]
  };
  var CITIES = Object.keys(RO);
  function cmpT(a, b) { for (var i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; } return 0; }
  function roSvg(st) {
    // st: {cur, front: Set, done: Set, path: [], lab: {city: text}}
    function X(c) { return 20 + (RO[c][0][0] - 80) * 1.12; } function Y(c) { return 20 + (590 - RO[c][0][1]) * 1.12; }
    var h = svgOpen(580, 370, "Romania road map with the search state"), seen = {};
    var onPath = {}; (st.path || []).forEach(function (c, i, a) { if (i) { onPath[c + "|" + a[i - 1]] = onPath[a[i - 1] + "|" + c] = 1; } });
    CITIES.forEach(function (a) { Object.keys(RO[a][1]).forEach(function (b) { var k = a < b ? a + "|" + b : b + "|" + a; if (seen[k]) return; seen[k] = 1; var on = onPath[a + "|" + b]; h += '<line x1="' + n(X(a), 1) + '" y1="' + n(Y(a), 1) + '" x2="' + n(X(b), 1) + '" y2="' + n(Y(b), 1) + '" class="dl-edge' + (on ? " on" : "") + '"/>'; h += tx((X(a) + X(b)) / 2, (Y(a) + Y(b)) / 2 - 3, RO[a][1][b], "dl-wl"); }); });
    CITIES.forEach(function (c) {
      var cls = c === st.cur ? "dl-city cur" : (st.path && st.path.indexOf(c) >= 0) ? "dl-city path" : st.done && st.done.has(c) ? "dl-city done" : st.front && st.front.has(c) ? "dl-city front" : "dl-city";
      h += '<circle cx="' + n(X(c), 1) + '" cy="' + n(Y(c), 1) + '" r="' + (c === st.cur ? 8 : 6) + '" class="' + cls + '"/>';
      h += tx(X(c), Y(c) + 17, c === "Rimnicu Vilcea" ? "Rimnicu V." : c, "dl-bl");
      if (st.lab && st.lab[c] !== undefined) h += tx(X(c), Y(c) - 11, st.lab[c], "dl-gl dl-tag");
    });
    h += '<g class="dl-key" transform="translate(16,350)"><circle r="5" class="dl-city cur"/>' + tx(10, 4, "expanding", "dl-bl", ' style="text-anchor:start"') + '<circle cx="90" r="5" class="dl-city front"/>' + tx(100, 4, "in frontier", "dl-bl", ' style="text-anchor:start"') + '<circle cx="180" r="5" class="dl-city done"/>' + tx(190, 4, "explored", "dl-bl", ' style="text-anchor:start"') + '<circle cx="262" r="5" class="dl-city path"/>' + tx(272, 4, "path", "dl-bl", ' style="text-anchor:start"') + "</g>";
    return h + "</svg>";
  }
  KINDS.search = {
    title: "Search the Romania map, one expansion at a time",
    hint: "Greedy and A* use the straight-line distance to Bucharest, so their goal is always Bucharest.",
    defaults: function () { return { alg: "bfs", start: "Arad", goal: "Bucharest" }; },
    controls: function (q) {
      var cs = CITIES.slice().sort().map(function (c) { return [c, c]; });
      return '<div class="dl-fs">' + sel("alg", q.alg, "algorithm", [["bfs", "Breadth-first (FIFO queue)"], ["dfs", "Depth-first (LIFO stack)"], ["ucs", "Uniform cost (lowest g)"], ["greedy", "Greedy best-first (lowest h)"], ["astar", "A* (lowest f = g + h)"]]) + sel("start", q.start, "start", cs) + sel("goal", q.goal, "goal", cs) + "</div>";
    },
    compute: function (q) {
      var alg = q.alg, start = q.start, goal = (alg === "greedy" || alg === "astar") ? "Bucharest" : q.goal;
      if (!RO[start] || !RO[goal]) throw new Error("Pick a start and a goal city.");
      var h = function (c) { return RO[c][2]; };
      function key(e) { return alg === "ucs" ? [e.g, e.c] : alg === "greedy" ? [h(e.c), e.c] : [e.g + h(e.c), e.g, e.c]; }
      var front = [{ c: start, g: 0, path: [start] }], done = [], best = {}, steps = [], k = 0, found = null;
      best[start] = 0;
      var name = { bfs: "breadth-first", dfs: "depth-first", ucs: "uniform cost", greedy: "greedy best-first", astar: "A*" }[alg];
      function fmt(e) { var s = e.path[e.path.length - 1]; return alg === "ucs" ? s + " (g " + e.g + ")" : alg === "greedy" ? s + " (h " + h(s) + ")" : alg === "astar" ? s + " (f " + (e.g + h(s)) + ")" : s; }
      function labels() { var L = {}; front.forEach(function (e) { L[e.c] = alg === "ucs" ? "g " + e.g : alg === "greedy" ? "h " + h(e.c) : alg === "astar" ? "f " + (e.g + h(e.c)) : ""; }); return L; }
      steps.push(S("Start: " + name + " search from " + start + " to " + goal, [alg === "bfs" ? "The frontier is a FIFO queue: the oldest path comes out first." : alg === "dfs" ? "The frontier is a LIFO stack: the newest path comes out first." : alg === "ucs" ? "The frontier is a priority queue ordered by g, the road distance so far." : alg === "greedy" ? "The frontier is ordered by h, the straight-line distance to Bucharest. Greedy ignores the distance already driven." : "The frontier is ordered by f = g + h: distance driven plus straight-line distance still to go.", "Frontier: [" + fmt(front[0]) + "]"], roSvg({ front: setOf([start]), done: setOf([]), lab: labels() })));
      while (front.length && k < 200) {
        k++;
        var idx = 0;
        if (alg === "dfs") idx = front.length - 1;
        else if (alg !== "bfs") { for (var i = 1; i < front.length; i++) if (cmpT(key(front[i]), key(front[idx])) < 0) idx = i; }
        var e = front.splice(idx, 1)[0], c = e.c;
        if ((alg === "bfs" || alg === "dfs" || alg === "greedy") && done.indexOf(c) >= 0) { steps.push(S("Skip " + c + ": already explored", ["A second path to " + c + " came out of the frontier. It is ignored."], roSvg({ cur: c, front: setOf(front.map(function (x) { return x.c; })), done: setOf(done), lab: labels() }))); continue; }
        if ((alg === "ucs" || alg === "astar") && e.g > best[c]) { steps.push(S("Skip " + c + " (g " + e.g + "): a shorter way is known", ["best g for " + c + " is " + best[c] + ", so this older entry is out of date."], roSvg({ cur: c, front: setOf(front.map(function (x) { return x.c; })), done: setOf(done), lab: labels() }))); continue; }
        done.push(c);
        if (c === goal) { found = e; break; }
        var added = [];
        Object.keys(RO[c][1]).forEach(function (nb) {
          var g2 = e.g + RO[c][1][nb];
          if (alg === "ucs" || alg === "astar") { if (g2 < (best[nb] === undefined ? Infinity : best[nb])) { best[nb] = g2; front.push({ c: nb, g: g2, path: e.path.concat([nb]) }); added.push(nb + (alg === "ucs" ? " g " + g2 : " f " + g2 + "+" + h(nb) + "=" + (g2 + h(nb)))); } }
          else if (done.indexOf(nb) < 0) { front.push({ c: nb, g: g2, path: e.path.concat([nb]) }); added.push(nb + (alg === "greedy" ? " h " + h(nb) : "")); }
        });
        steps.push(S("Expand " + c + (alg === "astar" ? " (f " + (e.g + h(c)) + ")" : alg === "ucs" ? " (g " + e.g + ")" : alg === "greedy" ? " (h " + h(c) + ")" : ""), [c + " is not the goal. Add its neighbours: " + (added.length ? added.join(", ") : "none new") + ".", "Frontier: [" + front.map(fmt).join(", ") + "]", "Explored (" + done.length + "): " + done.join(", ")], roSvg({ cur: c, front: setOf(front.map(function (x) { return x.c; })), done: setOf(done), lab: labels() })));
      }
      if (!found) { steps.push(S("No path found", ["The frontier is empty."], roSvg({ done: setOf(done) }))); return { steps: steps }; }
      var cost = found.path.reduce(function (a, c2, i, arr) { return i ? a + RO[arr[i - 1]][1][c2] : 0; }, 0);
      steps.push(S("Goal reached: " + goal, ["Path: " + found.path.join(" → "), "Distance: " + found.path.map(function (c2, i, arr) { return i ? RO[arr[i - 1]][1][c2] : null; }).filter(function (x) { return x !== null; }).join(" + ") + " = <b>" + cost + " km</b>", "Cities expanded: " + done.length + (alg === "bfs" || alg === "dfs" || alg === "greedy" ? ". This algorithm does not promise the shortest road distance." : ". With positive step costs" + (alg === "astar" ? " and an admissible h" : "") + ", this is the shortest road distance.")], roSvg({ path: found.path, done: setOf(done) })));
      return { steps: steps };
    }
  };

  /* ---------- Lab 5: A* on the 8-puzzle ---------- */
  function manh(s) { var d = 0; for (var i = 0; i < 9; i++) if (s[i]) { var t = s[i] - 1; d += Math.abs(Math.floor(i / 3) - Math.floor(t / 3)) + Math.abs(i % 3 - t % 3); } return d; }
  function board(s, moved, from) {
    var h = '<div class="dl-board">';
    for (var i = 0; i < 9; i++) {
      var st = "";
      if (s[i] && s[i] === moved && from !== undefined) st = ' style="--dx:' + ((from % 3) - (i % 3)) * 100 + "%;--dy:" + (Math.floor(from / 3) - Math.floor(i / 3)) * 100 + '%"';
      h += '<div class="dl-tile' + (s[i] ? "" : " blank") + (s[i] && s[i] === moved ? " moved" : "") + (s[i] && s[i] === i + 1 ? " home" : "") + '"' + st + ">" + (s[i] || "") + "</div>";
    }
    return h + "</div>";
  }
  KINDS.puzzle8 = {
    title: "A* solves the 8-puzzle",
    hint: "Type 9 digits, 0 for the blank. h = sum of Manhattan distances of the tiles to their goal squares.",
    defaults: function () { return { start: "1 2 3 4 0 6 7 5 8" }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("start", q.start, "start state (row by row)", true) + "</div>" + '<div class="dl-acts">' + btn("easy", "Easy start") + btn("hard", "Harder start") + "</div>"; },
    presets: { easy: function (q) { q.start = "1 2 3 4 0 6 7 5 8"; return q; }, hard: function (q) { q.start = "4 1 3 7 2 6 0 5 8"; return q; } },
    compute: function (q) {
      var s0 = String(q.start).replace(/[^0-8]/g, "").split("").map(Number);
      if (s0.length !== 9 || s0.slice().sort().join("") !== "012345678") throw new Error("Use each digit 0 to 8 exactly once.");
      var inv = 0, t = s0.filter(Boolean); for (var i = 0; i < 8; i++) for (var j = i + 1; j < 8; j++) if (t[i] > t[j]) inv++;
      if (inv % 2) throw new Error("This start has " + inv + " inversions (odd), so the goal 1 2 3 4 5 6 7 8 _ cannot be reached from it.");
      var goal = "123456780", open = [], par = {}, gBest = {}, expanded = 0, generated = 1;
      function less(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]); }
      function push(x) { open.push(x); var i = open.length - 1; while (i) { var pi = (i - 1) >> 1; if (!less(open[i], open[pi])) break; var t0 = open[i]; open[i] = open[pi]; open[pi] = t0; i = pi; } }
      function pop() { var top = open[0], last = open.pop(); if (open.length) { open[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < open.length && less(open[l], open[m])) m = l; if (r < open.length && less(open[r], open[m])) m = r; if (m === i) break; var t1 = open[i]; open[i] = open[m]; open[m] = t1; i = m; } } return top; }
      push([manh(s0), 0, s0.join("")]);
      gBest[s0.join("")] = 0; par[s0.join("")] = null;
      var sol = null;
      while (open.length && expanded < 60000) {
        var top = pop();
        var st = top[2], g = top[1];
        if (g > gBest[st]) continue;
        expanded++;
        if (st === goal) { sol = st; break; }
        var z = st.indexOf("0"), r = Math.floor(z / 3), c = z % 3;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
          var nr = r + d[0], nc = c + d[1]; if (nr < 0 || nr > 2 || nc < 0 || nc > 2) return;
          var a = st.split(""), w = nr * 3 + nc; a[z] = a[w]; a[w] = "0"; var ns = a.join("");
          if (gBest[ns] === undefined || g + 1 < gBest[ns]) { gBest[ns] = g + 1; par[ns] = st; push([g + 1 + manh(a.map(Number)), g + 1, ns]); generated++; }
        });
      }
      if (!sol) throw new Error("Stopped after 60,000 expansions without reaching the goal.");
      var path = []; for (var x = sol; x !== null; x = par[x]) path.unshift(x.split("").map(Number));
      var steps = [], hs = s0.map(function (v, i2) { if (!v) return null; var tt = v - 1; return v + ": " + (Math.abs(Math.floor(i2 / 3) - Math.floor(tt / 3)) + Math.abs(i2 % 3 - tt % 3)); }).filter(Boolean);
      steps.push(S("Start state: h = " + manh(s0), ["Manhattan distance of each tile: " + hs.join(", ") + ". Sum = <b>" + manh(s0) + "</b>.", "A* always expands the state with the lowest f = g + h, where g is the number of moves made so far."], row([board(s0), '<div class="dl-cap">Goal</div>' + board([1, 2, 3, 4, 5, 6, 7, 8, 0])])));
      for (var m = 1; m < path.length; m++) {
        var prev = path[m - 1], cur = path[m], tile = prev[cur.indexOf(0)], from = prev.indexOf(tile), dir = ["up", "down", "left", "right"][[3, -3, 1, -1].indexOf(cur.indexOf(tile) - from)] || "";
        steps.push(S("Move " + m + ": slide " + tile + " " + dir, ["g = " + m + ", h = " + manh(cur) + ", f = " + (m + manh(cur)) + (manh(cur) === 0 ? ". h = 0: this is the goal." : ".")], row([board(cur, tile, from), mat([[m, manh(cur), m + manh(cur)]], { cols: ["g", "h", "f"], d: 0 })])));
      }
      steps.push(S("Solved in " + (path.length - 1) + " moves", ["A* expanded " + expanded + " states and generated " + generated + ".", "Manhattan distance never overestimates the moves left, so this is a shortest solution."], board(path[path.length - 1])));
      return { steps: steps };
    }
  };

  /* ---------- Lab 6: minimax and alpha-beta ---------- */
  KINDS.minimax = {
    title: "Minimax with alpha-beta pruning",
    hint: "Give 4, 8, 9, 16 or 27 leaf values. The root is MAX and the levels alternate.",
    defaults: function () { return { leaves: "3 5 6 9 1 2 0 -1", prune: true }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("leaves", q.leaves, "leaf values, left to right", true) + chk("prune", q.prune, "use alpha-beta pruning") + "</div>"; },
    compute: function (q) {
      var L = parseList(q.leaves, 27), shape = { 4: [2, 2], 8: [2, 3], 9: [3, 2], 16: [2, 4], 27: [3, 3] }[L.length];
      if (!shape) throw new Error("Use 4, 8, 9, 16 or 27 leaf values so the tree is full.");
      var b = shape[0], d = shape[1];
      var nodes = [], id = 0;
      function build(depth, lo) { var nd = { id: id++, depth: depth, max: depth % 2 === 0, kids: [], v: null, a: null, bb: null, state: "" }; nodes.push(nd); if (depth === d) { nd.v = L[lo]; nd.leaf = true; nd.idx = lo; } else for (var k = 0; k < b; k++) nd.kids.push(build(depth + 1, lo * b + k)); return nd; }
      var root = build(0, 0);
      var W = Math.max(560, Math.pow(b, d) * 46), H = 70 + d * 74;
      // positions
      var leafX = 0; (function pos(nd) { if (nd.leaf) { nd.x = 30 + leafX * ((W - 60) / (Math.pow(b, d) - 1)); leafX++; } else { nd.kids.forEach(pos); nd.x = (nd.kids[0].x + nd.kids[nd.kids.length - 1].x) / 2; } nd.y = 34 + nd.depth * 74; })(root);
      var steps = [], visits = 0;
      function snap(t, m, cur) {
        var h = svgOpen(W, H, "Game tree");
        nodes.forEach(function (nd) { nd.kids.forEach(function (k) { h += '<line x1="' + n(nd.x, 1) + '" y1="' + nd.y + '" x2="' + n(k.x, 1) + '" y2="' + k.y + '" class="dl-edge' + (k.state === "pruned" ? " cut" : k.state ? " on" : "") + '"/>'; }); });
        nodes.forEach(function (nd) {
          var cls = "dl-node" + (nd === cur ? " on" : "") + (nd.state === "pruned" ? " cut" : nd.state === "done" ? " done" : "");
          h += nd.max ? '<rect x="' + n(nd.x - 17, 1) + '" y="' + (nd.y - 15) + '" width="34" height="30" rx="4" class="' + cls + '"/>' : '<circle cx="' + n(nd.x, 1) + '" cy="' + nd.y + '" r="16" class="' + cls + '"/>';
          h += tx(nd.x, nd.y + 4, nd.v === null ? "" : nd.v === Infinity ? "∞" : nd.v === -Infinity ? "−∞" : nd.v, "dl-nv");
          if (!nd.leaf && nd.a !== null && q.prune) h += tx(nd.x, nd.y - 21, "α " + (nd.a === -Infinity ? "−∞" : nd.a) + " β " + (nd.bb === Infinity ? "∞" : nd.bb), "dl-gl dl-tag");
        });
        h += tx(12, H - 8, "square = MAX, circle = MIN, struck branch = pruned", "dl-bl", ' style="text-anchor:start"');
        steps.push(S(t, m, h + "</svg>"));
      }
      snap("The tree: " + L.length + " leaves, depth " + d, ["MAX picks the largest child value, MIN the smallest." + (q.prune ? " α is the best value MAX can already guarantee, β the best for MIN. When α ≥ β the remaining children cannot change the answer." : "")], null);
      function mark(nd) { nd.state = "pruned"; nd.kids.forEach(mark); }
      function ab(nd, a, bt) {
        visits++; nd.a = a; nd.bb = bt; nd.state = "on";
        if (nd.leaf) { nd.state = "done"; snap("Leaf " + nd.v, ["Reached leaf " + (nd.idx + 1) + ": value " + nd.v + "."], nd); return nd.v; }
        nd.v = nd.max ? -Infinity : Infinity;
        snap("Visit " + (nd.max ? "MAX" : "MIN") + " node" + (q.prune ? " with α = " + (a === -Infinity ? "−∞" : a) + ", β = " + (bt === Infinity ? "∞" : bt) : ""), ["Start with value " + (nd.max ? "−∞" : "∞") + " and look at the children left to right."], nd);
        for (var k = 0; k < nd.kids.length; k++) {
          var v = ab(nd.kids[k], a, bt), old = nd.v;
          nd.v = nd.max ? Math.max(nd.v, v) : Math.min(nd.v, v);
          var msg = [(nd.max ? "max" : "min") + "(" + (old === Infinity ? "∞" : old === -Infinity ? "−∞" : old) + ", " + v + ") = " + nd.v];
          if (q.prune) { if (nd.max) a = Math.max(a, nd.v); else bt = Math.min(bt, nd.v); nd.a = a; nd.bb = bt; msg.push("now α = " + (a === -Infinity ? "−∞" : a) + ", β = " + (bt === Infinity ? "∞" : bt)); }
          if (q.prune && a >= bt && k < nd.kids.length - 1) {
            for (var r = k + 1; r < nd.kids.length; r++) mark(nd.kids[r]);
            msg.push("α ≥ β, so the remaining " + (nd.kids.length - 1 - k) + " child branch" + (nd.kids.length - 1 - k > 1 ? "es are" : " is") + " pruned.");
            snap((nd.max ? "MAX" : "MIN") + " node updated, then pruned", msg, nd); break;
          }
          snap((nd.max ? "MAX" : "MIN") + " node value " + nd.v, msg, nd);
        }
        nd.state = "done"; return nd.v;
      }
      var val = ab(root, -Infinity, Infinity);
      var best = root.kids.filter(function (k) { return k.v === val; })[0];
      snap("Result: the root value is " + val, ["MAX should choose child " + (root.kids.indexOf(best) + 1) + ".", "Nodes visited: " + visits + " of " + nodes.length + (q.prune ? ". Pruning skipped " + (nodes.length - visits) + " nodes without changing the answer." : ". Turn on pruning to see how many can be skipped.")], root);
      return { steps: steps };
    }
  };

  /* ---------- Lab 7: a genetic algorithm that maximises x squared ---------- */
  function wheel(fit) {
    var tot = fit.reduce(function (a, b) { return a + b; }, 0) || 1, a0 = -Math.PI / 2, h = '<svg viewBox="0 0 140 140" class="dl-svg dl-wheel dl-anim" role="img" aria-label="Roulette wheel">', cols = ["var(--accent)", "var(--brass)", "var(--teal)", "#e8590c", "#2f9e44", "#1c7ed6", "#c2255c", "#868e96"];
    fit.forEach(function (f, i) { var a1 = a0 + f / tot * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0; if (f / tot > 0.9999) h += '<circle cx="70" cy="70" r="60" fill="' + cols[i % 8] + '"/>'; else if (f > 0) h += '<path d="M70 70L' + n(70 + 60 * Math.cos(a0), 2) + " " + n(70 + 60 * Math.sin(a0), 2) + "A60 60 0 " + large + " 1 " + n(70 + 60 * Math.cos(a1), 2) + " " + n(70 + 60 * Math.sin(a1), 2) + 'Z" fill="' + cols[i % 8] + '" stroke="var(--ink)"/>'; var am = (a0 + a1) / 2; if (f / tot > 0.06) h += tx(70 + 38 * Math.cos(am), 70 + 38 * Math.sin(am) + 4, i + 1, "dl-nv", ' style="fill:#fff;font-weight:700"'); a0 = a1; });
    return h + "</svg>";
  }
  function chrom(s, cut, flips) { return '<span class="dl-chrom">' + s.split("").map(function (ch, i) { return (cut === i ? '<i class="cut"></i>' : "") + '<b class="' + (flips && flips.indexOf(i) >= 0 ? "flip" : "") + '">' + ch + "</b>"; }).join("") + "</span>"; }
  KINDS.ga = {
    title: "A genetic algorithm, generation by generation",
    hint: "Each chromosome is x in 5 bits (0 to 31). Fitness = x². The same seed gives the same random numbers.",
    defaults: function () { return { pop: "01101 11000 01000 10011", gens: 4, pc: 1, pm: 0.05, seed: 7 }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("pop", q.pop, "starting population (5-bit strings)", true) + intIn("gens", q.gens, "generations", 1, 10) + num("pc", q.pc, "crossover probability", "0.1") + num("pm", q.pm, "mutation rate per bit", "0.01") + intIn("seed", q.seed, "random seed", 1, 99999) + "</div>"; },
    compute: function (q) {
      var pop = String(q.pop).trim().split(/[\s,]+/).filter(Boolean);
      if (pop.length < 2 || pop.length > 8 || pop.length % 2 || pop.some(function (c) { return !/^[01]{5}$/.test(c); })) throw new Error("Give an even number (2 to 8) of 5-bit strings such as 01101.");
      var G = needInt(q.gens, 1, 10, "Generations"), pc = +q.pc, pm = +q.pm; if (!(pc >= 0 && pc <= 1 && pm >= 0 && pm <= 1)) throw new Error("Probabilities must be between 0 and 1.");
      var R = rng(needInt(q.seed, 1, 99999, "The seed")), steps = [], hist = [];
      function fx(c) { var x = parseInt(c, 2); return x * x; }
      function table(p, extra) { return mat(p.map(function (c, i) { var x = parseInt(c, 2); return [i + 1, c, x, x * x].concat(extra ? extra[i] : []); }), { cols: ["#", "chromosome", "x", "fitness x²"].concat(extra ? ["share"] : []), d: 3 }); }
      function chart() { if (!hist.length) return ""; var h = svgOpen(260, 120, "Best and average fitness per generation"), mx = 961; h += '<line x1="30" y1="100" x2="250" y2="100" class="dl-edge"/>' + tx(28, 14, "961", "dl-bl", ' style="text-anchor:end"') + tx(28, 103, "0", "dl-bl", ' style="text-anchor:end"');
        ["best", "avg"].forEach(function (k, ki) { var pts = hist.map(function (hh, i) { return n(30 + i * (220 / Math.max(1, G)), 1) + "," + n(100 - hh[k] / mx * 88, 1); }).join(" "); h += '<polyline points="' + pts + '" fill="none" stroke="' + (ki ? "var(--brass)" : "var(--accent)") + '" stroke-width="2.5"/>'; });
        return h + tx(250, 116, "generation", "dl-bl", ' style="text-anchor:end"') + tx(40, 116, "best", "dl-bl", ' style="fill:var(--accent);text-anchor:start"') + tx(80, 116, "average", "dl-bl", ' style="fill:var(--brass);text-anchor:start"') + "</svg>"; }
      function rec(p) { var f = p.map(fx); hist.push({ best: Math.max.apply(null, f), avg: f.reduce(function (a, b) { return a + b; }, 0) / f.length }); }
      rec(pop);
      steps.push(S("Generation 0: the starting population", ["Fitness is x². The best is " + hist[0].best + ", the average " + n(hist[0].avg, 2) + ".", "The goal is 11111 (x = 31, fitness 961)."], row([table(pop), chart()])));
      for (var g = 1; g <= G; g++) {
        var f = pop.map(fx), tot = f.reduce(function (a, b) { return a + b; }, 0);
        var share = f.map(function (v) { return [tot ? v / tot : 1 / f.length]; });
        steps.push(S("Generation " + g + ": selection probabilities", ["Total fitness = " + f.join(" + ") + " = " + tot + ".", "Each chromosome gets a slice of the wheel equal to fitness / total."], row([table(pop, share), wheel(f)])));
        var picks = [], spins = [];
        for (var s = 0; s < pop.length; s++) { var r = R(), acc = 0, k = 0; for (; k < pop.length; k++) { acc += share[k][0]; if (r < acc) break; } k = Math.min(k, pop.length - 1); picks.push(pop[k]); spins.push("spin " + (s + 1) + ": r = " + n(r, 3) + " → #" + (k + 1) + " (" + pop[k] + ")"); }
        steps.push(S("Generation " + g + ": spin the wheel " + pop.length + " times", spins, row([wheel(f), '<div class="dl-cap">Mating pool</div>' + picks.map(function (c) { return chrom(c); }).join("<br>")])));
        var kids = [], cx = [];
        for (var pr = 0; pr < picks.length; pr += 2) {
          var a = picks[pr], b2 = picks[pr + 1], rr = R(), c1 = a, c2 = b2, cut = null;
          if (rr < pc) { cut = 1 + Math.floor(R() * 4); c1 = a.slice(0, cut) + b2.slice(cut); c2 = b2.slice(0, cut) + a.slice(cut); cx.push(a + " × " + b2 + ": r = " + n(rr, 3) + " < " + pc + ", cut after bit " + cut + " → " + c1 + ", " + c2); }
          else cx.push(a + " × " + b2 + ": r = " + n(rr, 3) + " ≥ " + pc + ", copied unchanged");
          kids.push([a, b2, c1, c2, cut]);
        }
        steps.push(S("Generation " + g + ": single-point crossover", cx, '<div class="dl-pairs">' + kids.map(function (k) { return "<div>" + chrom(k[0], k[4]) + " " + chrom(k[1], k[4]) + ' <span class="dl-arrow">→</span> ' + chrom(k[2], k[4]) + " " + chrom(k[3], k[4]) + "</div>"; }).join("") + "</div>"));
        var next = [], mm = [], flips = [];
        kids.forEach(function (k) { [k[2], k[3]].forEach(function (c) { var arr = c.split(""), fl = []; for (var i = 0; i < 5; i++) if (R() < pm) { arr[i] = arr[i] === "0" ? "1" : "0"; fl.push(i); } next.push(arr.join("")); flips.push(fl); if (fl.length) mm.push(c + " → " + arr.join("") + " (bit " + fl.map(function (x) { return x + 1; }).join(", ") + " flipped)"); }); });
        steps.push(S("Generation " + g + ": mutation", mm.length ? mm : ["With a rate of " + pm + " per bit, no bit flipped this time."], next.map(function (c, i) { return chrom(c, null, flips[i]); }).join("<br>")));
        pop = next; rec(pop);
        steps.push(S("Generation " + g + ": the new population", ["Best fitness " + hist[g].best + " (x = " + Math.round(Math.sqrt(hist[g].best)) + "), average " + n(hist[g].avg, 2) + "."], row([table(pop), chart()])));
      }
      return { steps: steps };
    }
  };

  /* ---------- Lab 8: gradient descent for linear and logistic regression ---------- */
  function scatterLine(xs, ys, fn, o) {
    o = o || {}; var W = 330, H = 220, x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = o.y0 !== undefined ? o.y0 : Math.min.apply(null, ys), y1 = o.y1 !== undefined ? o.y1 : Math.max.apply(null, ys);
    var px = function (x) { return 40 + (x - x0) / ((x1 - x0) || 1) * (W - 60); }, py = function (y) { return H - 30 - (y - y0) / ((y1 - y0) || 1) * (H - 50); };
    var h = svgOpen(W, H, o.label || "Data and fitted line") + '<line x1="40" y1="' + (H - 30) + '" x2="' + (W - 10) + '" y2="' + (H - 30) + '" class="dl-edge"/><line x1="40" y1="10" x2="40" y2="' + (H - 30) + '" class="dl-edge"/>';
    h += tx(40, H - 14, n(x0, 2), "dl-bl") + tx(W - 20, H - 14, n(x1, 2), "dl-bl") + tx(34, H - 30, n(y0, 2), "dl-bl", ' style="text-anchor:end"') + tx(34, 16, n(y1, 2), "dl-bl", ' style="text-anchor:end"');
    if (fn) { var pts = []; for (var i = 0; i <= 40; i++) { var x = x0 + (x1 - x0) * i / 40, y = Math.max(y0 - (y1 - y0) * .2, Math.min(y1 + (y1 - y0) * .2, fn(x))); pts.push(n(px(x), 1) + "," + n(py(y), 1)); } h += '<polyline points="' + pts.join(" ") + '" class="dl-fit"/>'; }
    xs.forEach(function (x, i) { h += '<circle cx="' + n(px(x), 1) + '" cy="' + n(py(ys[i]), 1) + '" r="4.5" class="dl-pt' + (o.cls ? " " + o.cls(i) : "") + '"/>'; });
    return h + "</svg>";
  }
  function lossCurve(L, upto) {
    var W = 260, H = 140, mx = Math.max.apply(null, L), h = svgOpen(W, H, "Loss per epoch"), pts = [];
    for (var i = 0; i <= upto; i++) pts.push(n(30 + i / (L.length - 1) * (W - 40), 1) + "," + n(H - 20 - L[i] / mx * (H - 34), 1));
    return h + '<line x1="30" y1="' + (H - 20) + '" x2="' + (W - 10) + '" y2="' + (H - 20) + '" class="dl-edge"/><polyline points="' + pts.join(" ") + '" fill="none" stroke="var(--brass)" stroke-width="2.5"/>' + tx(30, 12, "loss", "dl-bl", ' style="text-anchor:start"') + tx(W - 10, H - 6, "epoch " + (L.length - 1), "dl-bl", ' style="text-anchor:end"') + "</svg>";
  }
  KINDS.gd = {
    title: "Gradient descent, epoch by epoch",
    hint: "Linear: salary (thousands) against years of experience. Logistic: pass (1) or fail (0) against hours studied.",
    defaults: function () { return { mode: "linear", xs: "1 2 3 4 5 6 7 8 9 10", ys: "35 40 50 60 65 70 85 90 95 100", lr: 0.02, epochs: 400 }; },
    controls: function (q) { return '<div class="dl-fs">' + sel("mode", q.mode, "model", [["linear", "Linear regression (MSE)"], ["logistic", "Logistic regression (log loss)"]]) + txt("xs", q.xs, "x values", true) + txt("ys", q.ys, "y values", true) + num("lr", q.lr, "learning rate", "0.01") + intIn("epochs", q.epochs, "epochs", 1, 5000) + '</div><div class="dl-acts">' + btn("lin", "Salary data (linear)") + btn("log", "Pass or fail data (logistic)") + "</div>"; },
    presets: { lin: function () { return KINDS.gd.defaults(); }, log: function () { return { mode: "logistic", xs: "1 2 3 4 5 6 7 8 9 10", ys: "0 0 0 0 1 0 1 1 1 1", lr: 0.3, epochs: 2000 }; } },
    compute: function (q) {
      var xs = parseList(q.xs, 30), ys = parseList(q.ys, 30), N = xs.length, E = needInt(q.epochs, 1, 5000, "Epochs"), lr = +q.lr, logi = q.mode === "logistic";
      if (ys.length !== N || N < 2) throw new Error("Give the same number of x and y values (at least 2).");
      if (logi && ys.some(function (y) { return y !== 0 && y !== 1; })) throw new Error("For logistic regression every y must be 0 or 1.");
      if (!(lr > 0)) throw new Error("The learning rate must be above 0.");
      var w = 0, b = 0, L = [], hist = [];
      function pred(x) { var z = w * x + b; return logi ? sig(z) : z; }
      function loss() { var s = 0; xs.forEach(function (x, i) { var p2 = pred(x); s += logi ? -(ys[i] * Math.log(Math.max(p2, 1e-12)) + (1 - ys[i]) * Math.log(Math.max(1 - p2, 1e-12))) : (p2 - ys[i]) * (p2 - ys[i]); }); return s / N; }
      L.push(loss()); hist.push({ w: w, b: b, dw: 0, db: 0 });
      for (var e = 1; e <= E; e++) {
        var dw = 0, db = 0; xs.forEach(function (x, i) { var err = pred(x) - ys[i]; dw += (logi ? 1 : 2) * err * x; db += (logi ? 1 : 2) * err; }); dw /= N; db /= N;
        w -= lr * dw; b -= lr * db; if (!isFinite(w) || Math.abs(w) > 1e12) throw new Error("The weights blew up at epoch " + e + ". Use a smaller learning rate.");
        L.push(loss()); hist.push({ w: w, b: b, dw: dw, db: db });
      }
      var marks = [0, 1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(function (m) { return m < E; }).concat([E]);
      var steps = [], fn = function (wv, bv) { return function (x) { var z = wv * x + bv; return logi ? sig(z) : z; }; };
      marks.forEach(function (m) {
        var hh = hist[m], msg = [];
        if (m === 0) msg.push("Start with w = 0 and b = 0, so every prediction is " + (logi ? "σ(0) = 0.5" : "0") + ". Loss = " + n(L[0], 4) + ".");
        else msg.push("Epoch " + m + ": gradients ∂L/∂w = " + n(hh.dw, 4) + ", ∂L/∂b = " + n(hh.db, 4) + ".", "w ← w − " + lr + " × ∂L/∂w = <b>" + n(hh.w, 4) + "</b>, b ← b − " + lr + " × ∂L/∂b = <b>" + n(hh.b, 4) + "</b>.", (logi ? "Log loss" : "MSE") + " = " + n(L[m], 4) + (m > 1 ? " (it was " + n(L[0], 4) + " at the start)" : "") + ".");
        steps.push(S(m === 0 ? "Before training" : "After epoch " + m, msg, row([scatterLine(xs, ys, fn(hh.w, hh.b), logi ? { y0: 0, y1: 1, label: "Data and sigmoid curve" } : {}), lossCurve(L, m)])));
      });
      if (!logi) {
        var mx = xs.reduce(function (a, c) { return a + c; }, 0) / N, my = ys.reduce(function (a, c) { return a + c; }, 0) / N, sxy = 0, sxx = 0;
        xs.forEach(function (x, i) { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); });
        steps.push(S("Compare with the exact least-squares line", ["Closed form: m = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)² = " + n(sxy, 3) + " / " + n(sxx, 3) + " = <b>" + n(sxy / sxx, 4) + "</b>, c = ȳ − m x̄ = <b>" + n(my - sxy / sxx * mx, 4) + "</b>.", "Gradient descent reached w = " + n(w, 4) + ", b = " + n(b, 4) + ". More epochs or a larger (stable) learning rate move it closer."], scatterLine(xs, ys, fn(w, b))));
      } else {
        steps.push(S("Decision boundary", ["The model predicts pass when σ(w x + b) ≥ 0.5, that is when x ≥ −b / w = <b>" + n(-b / w, 3) + "</b> hours."], scatterLine(xs, ys, fn(w, b), { y0: 0, y1: 1, cls: function (i) { return (pred(xs[i]) >= 0.5 ? 1 : 0) === ys[i] ? "" : "bad"; } })));
      }
      return { steps: steps };
    }
  };

  /* ---------- Lab 9: K-nearest neighbours ---------- */
  KINDS.knn = {
    title: "K-nearest neighbours, distance by distance",
    hint: "Each point is (hours studied, attendance %) with a label. The new student is classified by a vote of the K nearest.",
    defaults: function () { return { pts: "2 60 Fail; 3 65 Fail; 4 70 Fail; 6 80 Pass; 7 85 Pass; 8 90 Pass", qx: 6.5, qy: 82, k: 3, metric: "euclid" }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("pts", q.pts, "training points: x y label; …", true) + num("qx", q.qx, "new x", "0.5") + num("qy", q.qy, "new y", "1") + intIn("k", q.k, "K", 1, 15) + sel("metric", q.metric, "distance", [["euclid", "Euclidean"], ["manhattan", "Manhattan"]]) + "</div>"; },
    compute: function (q) {
      var P = String(q.pts).split(";").map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { var a = s.split(/[\s,]+/); if (a.length < 3 || !isFinite(+a[0]) || !isFinite(+a[1])) throw new Error('Write each point as "x y label", for example 2 60 Fail.'); return { x: +a[0], y: +a[1], c: a.slice(2).join(" ") }; });
      if (P.length < 2 || P.length > 20) throw new Error("Give 2 to 20 training points.");
      var K = needInt(q.k, 1, P.length, "K"), qx = +q.qx, qy = +q.qy, eu = q.metric === "euclid";
      var labs = []; P.forEach(function (pt) { if (labs.indexOf(pt.c) < 0) labs.push(pt.c); });
      var xs = P.map(function (pt) { return pt.x; }).concat([qx]), ys = P.map(function (pt) { return pt.y; }).concat([qy]);
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), W = 340, H = 240;
      var X = function (v) { return 40 + (v - x0) / ((x1 - x0) || 1) * (W - 70); }, Y = function (v) { return H - 30 - (v - y0) / ((y1 - y0) || 1) * (H - 60); };
      function plot(o) {
        var h = svgOpen(W, H, "Training points and the new point") + '<line x1="30" y1="' + (H - 22) + '" x2="' + (W - 10) + '" y2="' + (H - 22) + '" class="dl-edge"/>';
        (o.lines || []).forEach(function (i) { h += '<line x1="' + n(X(qx), 1) + '" y1="' + n(Y(qy), 1) + '" x2="' + n(X(P[i].x), 1) + '" y2="' + n(Y(P[i].y), 1) + '" class="dl-edge on"/>'; });
        if (o.r) h += '<circle cx="' + n(X(qx), 1) + '" cy="' + n(Y(qy), 1) + '" r="' + n(o.r, 1) + '" class="dl-ring"/>';
        P.forEach(function (pt, i) { h += '<circle cx="' + n(X(pt.x), 1) + '" cy="' + n(Y(pt.y), 1) + '" r="' + (o.near && o.near.indexOf(i) >= 0 ? 8 : 6) + '" class="dl-pt c' + labs.indexOf(pt.c) + (o.near && o.near.indexOf(i) >= 0 ? " on" : "") + '"/>' + tx(X(pt.x), Y(pt.y) - 11, esc(pt.c), "dl-bl"); });
        h += '<rect x="' + n(X(qx) - 7, 1) + '" y="' + n(Y(qy) - 7, 1) + '" width="14" height="14" class="dl-q' + (o.cls !== undefined ? " c" + o.cls : "") + '"/>' + tx(X(qx), Y(qy) + 22, "new", "dl-bl");
        return h + "</svg>";
      }
      var D = P.map(function (pt) { return eu ? Math.sqrt((pt.x - qx) * (pt.x - qx) + (pt.y - qy) * (pt.y - qy)) : Math.abs(pt.x - qx) + Math.abs(pt.y - qy); });
      var steps = [S("The data and the new point (" + n(qx) + ", " + n(qy) + ")", ["KNN does no training: it keeps the points and measures distances when a new point arrives.", "Labels: " + labs.join(", ") + "."], plot({}))], rows = [];
      P.forEach(function (pt, i) {
        rows.push([i + 1, pt.x, pt.y, pt.c, D[i]]);
        var f = eu ? "√((" + n(pt.x) + " − " + n(qx) + ")² + (" + n(pt.y) + " − " + n(qy) + ")²) = √(" + n((pt.x - qx) * (pt.x - qx), 3) + " + " + n((pt.y - qy) * (pt.y - qy), 3) + ")" : "|" + n(pt.x) + " − " + n(qx) + "| + |" + n(pt.y) + " − " + n(qy) + "|";
        steps.push(S("Distance to point " + (i + 1) + " (" + esc(pt.c) + ")", [f + " = <b>" + n(D[i], 3) + "</b>"], row([plot({ lines: [i] }), mat(rows, { cols: ["#", "x", "y", "label", "distance"], d: 3, hi: setOf([(rows.length - 1) + ",4"]) })])));
      });
      var order = P.map(function (_, i) { return i; }).sort(function (a, b) { return D[a] - D[b] || a - b; }), near = order.slice(0, K);
      steps.push(S("Sort by distance and keep the " + K + " nearest", order.map(function (i, r) { return (r + 1) + ". point " + (i + 1) + " (" + esc(P[i].c) + ") " + n(D[i], 3) + (r < K ? " ✓" : ""); }), row([plot({ near: near, lines: near, r: eu ? Math.hypot(X(P[near[K - 1]].x) - X(qx), Y(P[near[K - 1]].y) - Y(qy)) : 0 }), mat(order.map(function (i) { return [i + 1, P[i].c, D[i]]; }), { cols: ["#", "label", "distance"], d: 3, hi2: setOf(near.map(function (_, r) { return r + ",1"; })) })])));
      var votes = {}; near.forEach(function (i) { votes[P[i].c] = (votes[P[i].c] || 0) + 1; });
      var win = labs.filter(function (l) { return votes[l]; }).sort(function (a, b) { return votes[b] - votes[a] || D[order.find(function (i) { return P[i].c === a; })] - D[order.find(function (i) { return P[i].c === b; })]; })[0];
      steps.push(S("Vote: the new point is " + esc(win), [labs.filter(function (l) { return votes[l]; }).map(function (l) { return esc(l) + ": " + votes[l] + " vote" + (votes[l] > 1 ? "s" : ""); }).join(", ") + ".", "Try K = 1 and an even K to see when ties can happen."], row([plot({ near: near, cls: labs.indexOf(win) }), bars(labs.map(function (l) { return { label: esc(l), v: votes[l] || 0, txt: String(votes[l] || 0) }; }), { max: K })])));
      return { steps: steps };
    }
  };

  /* ---------- Lab 10: agglomerative clustering and the dendrogram ---------- */
  KINDS.hclust = {
    title: "Agglomerative clustering, merge by merge",
    hint: "Each step joins the two closest clusters. The dendrogram grows on the right at the merge distance.",
    defaults: function () { return { pts: "1 1; 1.5 2; 3 4; 5 7; 3.5 5; 4.5 5; 3.5 4.5", link: "single" }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("pts", q.pts, "points: x y; x y; …", true) + sel("link", q.link, "linkage", [["single", "Single (closest pair)"], ["complete", "Complete (farthest pair)"], ["average", "Average (all pairs)"]]) + "</div>"; },
    compute: function (q) {
      var P = String(q.pts).split(";").map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { var a = s.split(/[\s,]+/).map(Number); if (a.length !== 2 || a.some(function (v) { return !isFinite(v); })) throw new Error("Write each point as two numbers, for example 1 2."); return a; });
      if (P.length < 3 || P.length > 10) throw new Error("Give 3 to 10 points.");
      var N = P.length, names = P.map(function (_, i) { return String.fromCharCode(65 + i); });
      var d = function (i, j) { return Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); };
      var cl = P.map(function (_, i) { return { m: [i], name: names[i], h: 0, x: null, id: i }; });
      function cd(a, b) { var v = []; a.m.forEach(function (i) { b.m.forEach(function (j) { v.push(d(i, j)); }); }); return q.link === "single" ? Math.min.apply(null, v) : q.link === "complete" ? Math.max.apply(null, v) : v.reduce(function (s, x) { return s + x; }, 0) / v.length; }
      var merges = [], steps = [];
      var xs = P.map(function (p2) { return p2[0]; }), ys = P.map(function (p2) { return p2[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var X = function (v) { return 25 + (v - x0) / ((x1 - x0) || 1) * 220; }, Y = function (v) { return 215 - (v - y0) / ((y1 - y0) || 1) * 190; };
      // leaf order for the dendrogram: final merge tree order, computed after merging
      var all = cl.slice(), live = cl.slice();
      while (live.length > 1) {
        var bi = 0, bj = 1, bd = Infinity;
        for (var i = 0; i < live.length; i++) for (var j = i + 1; j < live.length; j++) { var v = cd(live[i], live[j]); if (v < bd - 1e-12) { bd = v; bi = i; bj = j; } }
        var A = live[bi], B = live[bj], C = { m: A.m.concat(B.m), name: "(" + A.name + B.name + ")", h: bd, kids: [A, B], id: all.length };
        all.push(C); merges.push({ a: A, b: B, c: C, d: bd, live: live.slice() }); live.splice(bj, 1); live.splice(bi, 1, C);
      }
      var order = []; (function walk(c) { if (c.kids) { walk(c.kids[0]); walk(c.kids[1]); } else order.push(c.m[0]); })(live[0]);
      var maxH = live[0].h || 1, DX = function (i) { return 290 + order.indexOf(i) * (250 / Math.max(1, N - 1)); }, DY = function (hh) { return 215 - hh / maxH * 185; };
      function pos(c) { if (!c.kids) return DX(c.m[0]); return (pos(c.kids[0]) + pos(c.kids[1])) / 2; }
      function draw(k, hiPair) {
        var h = svgOpen(560, 250, "Points and the dendrogram");
        var groups = merges.slice(0, k).length ? (function () { var lv = merges[k - 1] ? merges[k - 1].live.slice() : cl.slice(); var m = merges[k - 1]; lv = lv.filter(function (c) { return c !== m.a && c !== m.b; }).concat([m.c]); return lv; })() : cl.slice();
        groups.forEach(function (g, gi) { if (g.m.length > 1) { var cxm = g.m.reduce(function (s, i) { return s + X(P[i][0]); }, 0) / g.m.length, cym = g.m.reduce(function (s, i) { return s + Y(P[i][1]); }, 0) / g.m.length; g.m.forEach(function (i) { h += '<line x1="' + n(cxm, 1) + '" y1="' + n(cym, 1) + '" x2="' + n(X(P[i][0]), 1) + '" y2="' + n(Y(P[i][1]), 1) + '" class="dl-edge g' + (gi % 6) + '"/>'; }); } });
        if (hiPair) h += '<line x1="' + n(X(P[hiPair[0]][0]), 1) + '" y1="' + n(Y(P[hiPair[0]][1]), 1) + '" x2="' + n(X(P[hiPair[1]][0]), 1) + '" y2="' + n(Y(P[hiPair[1]][1]), 1) + '" class="dl-edge on"/>';
        P.forEach(function (p2, i) { var gi = 0; groups.forEach(function (g, ix) { if (g.m.indexOf(i) >= 0) gi = ix; }); h += '<circle cx="' + n(X(p2[0]), 1) + '" cy="' + n(Y(p2[1]), 1) + '" r="6" class="dl-pt g' + (gi % 6) + '"/>' + tx(X(p2[0]) + 11, Y(p2[1]) + 4, names[i], "dl-nl"); });
        h += '<line x1="280" y1="215" x2="550" y2="215" class="dl-edge"/>' + tx(282, 22, "height = merge distance", "dl-bl", ' style="text-anchor:start"');
        order.forEach(function (i) { h += tx(DX(i), 232, names[i], "dl-nl"); });
        merges.slice(0, k).forEach(function (m, mi) {
          var xa = pos(m.a), xb = pos(m.b), ya = DY(m.a.h || 0), yb = DY(m.b.h || 0), yc = DY(m.d), cls = mi === k - 1 ? "dl-den new" : "dl-den";
          h += '<path d="M' + n(xa, 1) + " " + n(ya, 1) + "V" + n(yc, 1) + "H" + n(xb, 1) + "V" + n(yb, 1) + '" class="' + cls + '"/>' + (mi === k - 1 ? tx((xa + xb) / 2, yc - 5, n(m.d, 2), "dl-gl dl-tag") : "");
        });
        return h + "</svg>";
      }
      var D0 = P.map(function (_, i) { return P.map(function (_, j) { return i === j ? "" : d(i, j); }); });
      steps.push(S("Start: every point is its own cluster", ["Distance matrix (Euclidean). " + (q.link === "single" ? "Single linkage: the distance between clusters is their closest pair." : q.link === "complete" ? "Complete linkage: the distance between clusters is their farthest pair." : "Average linkage: the mean of all pairwise distances.")], row([draw(0), mat(D0, { rows: names, cols: names, d: 2 })])));
      merges.forEach(function (m, k) {
        var pa = null, pb = null, best = Infinity; m.a.m.forEach(function (i) { m.b.m.forEach(function (j) { var v = d(i, j); if ((q.link === "complete" ? -v : v) < best) { best = q.link === "complete" ? -v : v; pa = i; pb = j; } }); });
        steps.push(S("Merge " + (k + 1) + ": " + m.a.name + " + " + m.b.name + " at " + n(m.d, 3), ["Of the " + m.live.length + " clusters left, " + m.a.name + " and " + m.b.name + " are the closest (" + q.link + " linkage distance " + n(m.d, 3) + ").", (N - k - 1) + " cluster" + (N - k - 1 === 1 ? "" : "s") + " remain."], draw(k + 1, [pa, pb])));
      });
      var gaps = merges.map(function (m, i) { return i ? m.d - merges[i - 1].d : m.d; }), gi = gaps.indexOf(Math.max.apply(null, gaps.slice(1)));
      steps.push(S("Read the dendrogram", ["The biggest jump in merge height is before merge " + (gi + 1) + " (from " + n(merges[gi - 1] ? merges[gi - 1].d : 0, 2) + " to " + n(merges[gi].d, 2) + ").", "Cutting the tree in that gap gives <b>" + (N - gi) + " clusters</b>."], draw(merges.length)));
      return { steps: steps };
    }
  };

  /* ---------- Lab 11: a small network learns XOR ---------- */
  KINDS.xornet = {
    title: "Watch a small neural network learn",
    hint: "A 2-H-1 network with sigmoid units, trained by full-batch gradient descent. The map shows its output over the input square.",
    defaults: function () { return { data: "xor", hid: 3, lr: 2, epochs: 3000, seed: 3 }; },
    controls: function (q) { return '<div class="dl-fs">' + sel("data", q.data, "data", [["xor", "XOR"], ["and", "AND"], ["or", "OR"]]) + intIn("hid", q.hid, "hidden units H", 1, 6) + num("lr", q.lr, "learning rate", "0.1") + intIn("epochs", q.epochs, "epochs", 10, 10000) + intIn("seed", q.seed, "seed for the starting weights", 1, 9999) + "</div>"; },
    compute: function (q) {
      var X = [[0, 0], [0, 1], [1, 0], [1, 1]], Yt = { xor: [0, 1, 1, 0], and: [0, 0, 0, 1], or: [0, 1, 1, 1] }[q.data], H = needInt(q.hid, 1, 6, "H"), E = needInt(q.epochs, 10, 10000, "Epochs"), lr = +q.lr, R = rng(needInt(q.seed, 1, 9999, "The seed"));
      if (!(lr > 0)) throw new Error("The learning rate must be above 0.");
      var W1 = [], b1 = [], W2 = [], b2 = 0;
      for (var j = 0; j < H; j++) { W1.push([R() * 2 - 1, R() * 2 - 1]); b1.push(R() * 2 - 1); W2.push(R() * 2 - 1); }
      function fwd(x) { var h = W1.map(function (w, j2) { return sig(w[0] * x[0] + w[1] * x[1] + b1[j2]); }); return { h: h, y: sig(dot(W2, h) + b2) }; }
      function loss() { return X.reduce(function (s, x, i) { var y = fwd(x).y; return s + (y - Yt[i]) * (y - Yt[i]); }, 0) / 4; }
      var L = [loss()], snaps = {}, marks = [0, 10, 50, 100, 200, 400, 700, 1000, 1500, 2000, 3000, 5000, 7500, 10000].filter(function (m) { return m < E; }).concat([E]);
      function grid() { var G = []; for (var r = 0; r < 11; r++) { var row2 = []; for (var c = 0; c < 11; c++) row2.push(fwd([c / 10, 1 - r / 10]).y); G.push(row2); } return G; }
      snaps[0] = { G: grid(), out: X.map(function (x) { return fwd(x).y; }) };
      for (var e = 1; e <= E; e++) {
        var gW1 = W1.map(function () { return [0, 0]; }), gb1 = b1.map(function () { return 0; }), gW2 = W2.map(function () { return 0; }), gb2 = 0;
        X.forEach(function (x, i) { var f = fwd(x), dy = 2 * (f.y - Yt[i]) * f.y * (1 - f.y) / 4; gb2 += dy; f.h.forEach(function (hv, j2) { gW2[j2] += dy * hv; var dh = dy * W2[j2] * hv * (1 - hv); gW1[j2][0] += dh * x[0]; gW1[j2][1] += dh * x[1]; gb1[j2] += dh; }); });
        for (j = 0; j < H; j++) { W2[j] -= lr * gW2[j]; b1[j] -= lr * gb1[j]; W1[j][0] -= lr * gW1[j][0]; W1[j][1] -= lr * gW1[j][1]; }
        b2 -= lr * gb2; L.push(loss());
        if (marks.indexOf(e) >= 0) snaps[e] = { G: grid(), out: X.map(function (x) { return fwd(x).y; }) };
      }
      function heat(G) {
        var h = '<div class="dl-heatw"><div class="dl-cap">output over the input square (x₁ across, x₂ up)</div><div class="dl-heat">';
        G.forEach(function (r) { r.forEach(function (v) { h += '<i style="--w:' + n(v, 3) + '"></i>'; }); });
        h += "</div></div>"; return h;
      }
      var steps = [];
      marks.forEach(function (m) {
        var s = snaps[m], ok = s.out.every(function (y, i) { return (y >= 0.5 ? 1 : 0) === Yt[i]; });
        steps.push(S(m === 0 ? "Random starting weights" : "After epoch " + m, ["Loss (mean squared error) = " + n(L[m], 5) + ".", "Outputs for (0,0), (0,1), (1,0), (1,1): " + s.out.map(function (y) { return n(y, 3); }).join(", ") + ". Targets: " + Yt.join(", ") + ".", ok ? "Every point is on the right side of 0.5." : "Some points are still on the wrong side of 0.5."], row([heat(s.G), mat(X.map(function (x, i) { return [x[0], x[1], Yt[i], s.out[i]]; }), { cols: ["x₁", "x₂", "target", "output"], d: 3, cls: function (v, i, jj) { return jj === 3 ? ((v >= 0.5 ? 1 : 0) === Yt[i] ? "pos" : "neg") : ""; } }), lossCurve(L, m)])));
      });
      return { steps: steps };
    }
  };

  /* ---------- Lab 12: from a sentence to vectors and cosine similarity ---------- */
  var STOP12 = setOf("a an the is are was were be been am i you he she it we they me my your our their this that these those of in on at to for from by with and or but not no do does did so as than too very can will just about into over".split(" "));
  function stem12(w) { if (w.length > 4 && /ing$/.test(w)) return w.slice(0, -3); if (w.length > 3 && /ed$/.test(w)) return w.slice(0, -2); if (w.length > 3 && /ies$/.test(w)) return w.slice(0, -3) + "y"; if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1); return w; }
  KINDS.textprep = {
    title: "From text to vectors",
    hint: "Two sentences go through the same cleaning steps, then become count vectors that can be compared.",
    defaults: function () { return { s1: "The students are LEARNING AI in the lab, 3 days a week!", s2: "Students learn machine learning and AI in labs." }; },
    controls: function (q) { return '<div class="dl-fs dl-col">' + txt("s1", q.s1, "sentence 1", true) + txt("s2", q.s2, "sentence 2", true) + "</div>"; },
    compute: function (q) {
      var s = [String(q.s1), String(q.s2)]; if (!s[0].trim() || !s[1].trim()) throw new Error("Type two sentences.");
      var low = s.map(function (x) { return x.toLowerCase(); }), clean = low.map(function (x) { return x.replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim(); });
      var tok = clean.map(function (x) { return x ? x.split(" ") : []; }), nost = tok.map(function (t) { return t.filter(function (w) { return !STOP12.has(w); }); }), st = nost.map(function (t) { return t.map(stem12); });
      function chips(list, hiSet) { return '<div class="dl-out">' + list.map(function (w) { return '<span class="' + (hiSet && hiSet(w) ? "w" : "") + '">' + esc(w) + "</span>"; }).join("") + "</div>"; }
      function two(a, b, f) { return '<div class="dl-cap">sentence 1</div>' + f(a) + '<div class="dl-cap">sentence 2</div>' + f(b); }
      var steps = [];
      steps.push(S("1. The raw text", ["Computers see characters. Upper and lower case letters are different characters, and punctuation and digits are mixed in."], two(s[0], s[1], function (x) { return '<p class="dl-sent">' + esc(x) + "</p>"; })));
      steps.push(S("2. Lower case", ['"LEARNING" and "learning" now look the same.'], two(low[0], low[1], function (x) { return '<p class="dl-sent">' + esc(x) + "</p>"; })));
      steps.push(S("3. Remove punctuation and digits", ["Keep only the letters a to z and spaces."], two(clean[0], clean[1], function (x) { return '<p class="dl-sent">' + esc(x) + "</p>"; })));
      steps.push(S("4. Split into tokens", ["Sentence 1 has " + tok[0].length + " tokens, sentence 2 has " + tok[1].length + "."], two(tok[0], tok[1], function (t) { return chips(t, function (w) { return STOP12.has(w); }); })));
      steps.push(S("5. Remove stop words", ["Highlighted words in step 4 were stop words (the, are, in, a, …). They carry little meaning. Left: " + nost[0].length + " and " + nost[1].length + " words."], two(nost[0], nost[1], function (t) { return chips(t); })));
      steps.push(S("6. Stem", ["A simple stemmer cuts common endings: -ing, -ed, -s. learning → learn, labs → lab."], two(st[0], st[1], function (t) { return chips(t, function (w) { return st[0].indexOf(w) >= 0 && st[1].indexOf(w) >= 0; }); })));
      var V = []; st[0].concat(st[1]).forEach(function (w) { if (V.indexOf(w) < 0) V.push(w); }); V.sort();
      var v = st.map(function (t) { return V.map(function (w) { return t.filter(function (x) { return x === w; }).length; }); });
      steps.push(S("7. Vocabulary and bag-of-words vectors", ["The vocabulary is every stem that appears, in alphabetical order (" + V.length + " stems). Each sentence becomes a vector of counts."], mat(v, { rows: ["sentence 1", "sentence 2"], cols: V.map(esc), d: 0, hi2: setOf([].concat.apply([], V.map(function (w, j) { return v[0][j] && v[1][j] ? ["0," + j, "1," + j] : []; }))) })));
      var dp = dot(v[0], v[1]), na = Math.sqrt(dot(v[0], v[0])), nb = Math.sqrt(dot(v[1], v[1])), cs = na && nb ? dp / (na * nb) : 0;
      steps.push(S("8. Cosine similarity = " + n(cs, 3), ["dot product = " + V.map(function (w, j) { return v[0][j] * v[1][j]; }).filter(Boolean).join(" + ") + " = " + dp, "|v1| = √" + dot(v[0], v[0]) + " = " + n(na, 3) + ", |v2| = √" + dot(v[1], v[1]) + " = " + n(nb, 3), "cos = " + dp + " / (" + n(na, 3) + " × " + n(nb, 3) + ") = <b>" + n(cs, 3) + "</b>. 1 means the same words in the same proportions, 0 means no shared words."], bars([{ label: "cosine", v: cs }], { max: 1 })));
      return { steps: steps };
    }
  };

  /* ---------- Lab 13: an image is an array of numbers ---------- */
  var IMG13 = {
    square: [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 9, 9, 9, 9, 0, 0], [0, 0, 9, 9, 9, 9, 0, 0], [0, 0, 9, 9, 9, 9, 0, 0], [0, 0, 9, 9, 9, 9, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]],
    seven: [[0, 0, 0, 0, 0, 0, 0, 0], [0, 9, 9, 9, 9, 9, 9, 0], [0, 0, 0, 0, 0, 9, 9, 0], [0, 0, 0, 0, 9, 9, 0, 0], [0, 0, 0, 9, 9, 0, 0, 0], [0, 0, 0, 9, 9, 0, 0, 0], [0, 0, 0, 9, 9, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]],
    ramp: [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]]
  };
  var KER13 = { sobelx: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], sobely: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]] };
  KINDS.image = {
    title: "Filter an image, pixel by pixel",
    hint: "An 8 × 8 grey image with values 0 (black) to 9 (white). A 3 × 3 kernel slides over it to make a 6 × 6 output.",
    defaults: function () { return { img: "square", ker: "sobelx", thr: 10 }; },
    controls: function (q) { return '<div class="dl-fs">' + sel("img", q.img, "image", [["square", "white square"], ["seven", "digit 7"], ["ramp", "left-to-right ramp"]]) + sel("ker", q.ker, "kernel", [["sobelx", "Sobel x (vertical edges)"], ["sobely", "Sobel y (horizontal edges)"], ["blur", "Box blur (mean of 9)"], ["sharpen", "Sharpen"]]) + num("thr", q.thr, "edge threshold |value| ≥", "1") + "</div>"; },
    compute: function (q) {
      var I = IMG13[q.img], K = KER13[q.ker]; if (!I || !K) throw new Error("Pick an image and a kernel.");
      var blur = q.ker === "blur", thr = +q.thr, O = [], steps = [];
      for (var r = 0; r < 6; r++) { O.push([]); for (var c = 0; c < 6; c++) O[r].push(""); }
      function pix(M, o) { o = o || {}; var mx = o.max || 9, mn = o.min || 0; return '<div class="dl-matw">' + (o.cap ? '<div class="dl-cap">' + o.cap + "</div>" : "") + '<div class="dl-pix" style="--c:' + M[0].length + '">' + M.map(function (rw, i) { return rw.map(function (v, j) { var k = i + "," + j, w = v === "" ? 0 : (o.abs ? Math.abs(v) / (mx || 1) : (v - mn) / ((mx - mn) || 1)); return '<span class="' + (o.win && o.win.has(k) ? "win" : "") + (o.hi && o.hi.has(k) ? " hi" : "") + '" style="--w:' + n(Math.max(0, Math.min(1, w)), 3) + '">' + (v === "" ? "" : n(v, 1)) + "</span>"; }).join(""); }).join("") + "</div></div>"; }
      steps.push(S("The image is an 8 × 8 array", ["Each number is a brightness. The " + q.img + " image has " + I.reduce(function (s, rw) { return s + rw.filter(function (v) { return v > 0; }).length; }, 0) + " non-zero pixels.", "Kernel: " + K.map(function (rw) { return "[" + rw.join(" ") + "]"; }).join(" ") + (blur ? ", then divide by 9" : "") + "."], row([pix(I, { cap: "image" }), mat(K, { cap: "kernel", d: 0 })])));
      var mx = 0;
      for (r = 0; r < 6; r++) for (c = 0; c < 6; c++) {
        var s = 0, terms = [];
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var pv = I[r + i][c + j], kv = K[i][j]; s += pv * kv; if (kv && pv) terms.push(p(kv, 0) + "×" + pv); }
        if (blur) s = s / 9; O[r][c] = s; mx = Math.max(mx, Math.abs(s));
        var win = []; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) win.push((r + i) + "," + (c + j));
        steps.push(S("Output [" + r + ", " + c + "] = " + n(s, 2), [(terms.length ? terms.join(" + ") : "every product is 0") + (blur ? " → sum / 9" : "") + " = <b>" + n(s, 2) + "</b>"], row([pix(I, { cap: "image, window at row " + r + ", column " + c, win: setOf(win) }), pix(O, { cap: "output", hi: setOf([r + "," + c]), max: Math.max(mx, 1), abs: !blur })])));
      }
      if (!blur && q.ker !== "sharpen") {
        var B = O.map(function (rw) { return rw.map(function (v) { return Math.abs(v) >= thr ? 9 : 0; }); }), cnt = B.reduce(function (a, rw) { return a + rw.filter(Boolean).length; }, 0);
        steps.push(S("Threshold: |value| ≥ " + n(thr) + " counts as an edge", [cnt + " of 36 output pixels are edges. Strong positive and negative values are both edges, only their direction differs."], row([pix(O, { cap: "filtered", max: Math.max(mx, 1), abs: true }), pix(B, { cap: "edge map" })])));
      } else steps.push(S("The filtered image", [blur ? "Blurring averages each pixel with its neighbours, so sharp steps become gradual." : "Sharpening boosts each pixel against its neighbours, so edges stand out more."], row([pix(I, { cap: "image" }), pix(O, { cap: "output", min: Math.min.apply(null, [].concat.apply([], O)), max: Math.max.apply(null, [].concat.apply([], O)) })])));
      return { steps: steps };
    }
  };

  /* ---------- Lab 14: a tool-using agent ---------- */
  var TOOLS14 = [
    { name: "calculator", desc: "calculate add subtract multiply divide plus minus times percent sum math", args: "expression" },
    { name: "convert_units", desc: "convert km miles kg pounds lb celsius fahrenheit temperature distance weight", args: "value, from_unit, to_unit" },
    { name: "lab_timetable", desc: "when time timetable lab class schedule day room", args: "course" },
    { name: "word_count", desc: "count words letters characters length text sentence", args: "text" }
  ];
  var TT14 = { ai: "Artificial Intelligence lab: Monday 9:00 to 12:00, room CS-2", oop: "Object Oriented Programming lab: Tuesday 1:00 to 4:00, room CS-1", dsa: "Data Structures lab: Wednesday 9:00 to 12:00, room CS-3", networks: "Computer Networks lab: Thursday 1:00 to 4:00, room NW-1" };
  function calc(expr) {
    var t = expr.replace(/\s+/g, "").match(/\d+(\.\d+)?|[()+\-*/]/g), i = 0;
    if (!t || t.join("") !== expr.replace(/\s+/g, "")) throw new Error("bad");
    function E() { var v = Tm(); while (t[i] === "+" || t[i] === "-") { var o = t[i++], w = Tm(); v = o === "+" ? v + w : v - w; } return v; }
    function Tm() { var v = F(); while (t[i] === "*" || t[i] === "/") { var o = t[i++], w = F(); v = o === "*" ? v * w : v / w; } return v; }
    function F() { if (t[i] === "(") { i++; var v = E(); if (t[i++] !== ")") throw new Error("bad"); return v; } if (t[i] === "-") { i++; return -F(); } var x = parseFloat(t[i++]); if (!isFinite(x)) throw new Error("bad"); return x; }
    var r = E(); if (i !== t.length) throw new Error("bad"); return r;
  }
  KINDS.agent = {
    title: "An agent picks a tool, calls it and answers",
    hint: "The agent scores each tool by how many words of its description appear in the question, then fills in the arguments.",
    defaults: function () { return { qn: "Convert 42 km to miles" }; },
    controls: function (q) { return '<div class="dl-fs">' + txt("qn", q.qn, "question", true) + '</div><div class="dl-acts">' + btn("t1", "Convert 42 km to miles") + btn("t2", "Calculate (18 + 6) * 3 / 4") + btn("t3", "When is the AI lab?") + btn("t4", "Count the words in: agents call tools to act") + btn("t5", "Who won the match yesterday?") + "</div>"; },
    presets: { t1: function (q) { q.qn = "Convert 42 km to miles"; return q; }, t2: function (q) { q.qn = "Calculate (18 + 6) * 3 / 4"; return q; }, t3: function (q) { q.qn = "When is the AI lab?"; return q; }, t4: function (q) { q.qn = "Count the words in: agents call tools to act"; return q; }, t5: function (q) { q.qn = "Who won the match yesterday?"; return q; } },
    compute: function (q) {
      var Q = String(q.qn).trim(); if (!Q) throw new Error("Type a question.");
      var words = Q.toLowerCase().replace(/[^a-z0-9\s.]/g, " ").split(/\s+/).filter(Boolean);
      var scores = TOOLS14.map(function (t) { var d = t.desc.split(" "), hit = words.filter(function (w) { return d.indexOf(w) >= 0; }); return { t: t, s: hit.length, hit: hit }; });
      var best = scores.slice().sort(function (a, b) { return b.s - a.s; })[0];
      var steps = [], stage = function (k) { return '<div class="dl-agents">' + ["question", "choose tool", "call", "observe", "answer"].map(function (x, i) { return '<span class="dl-agent' + (i === k ? " on" : "") + '">' + x + "</span>"; }).join('<span class="dl-arrow">→</span>') + "</div>"; };
      steps.push(S("The user asks", ['"' + esc(Q) + '"', "The agent has " + TOOLS14.length + " tools. Each has a name, a description and arguments."], stage(0) + mat(TOOLS14.map(function (t) { return [t.name, t.args, t.desc]; }), { cols: ["tool", "arguments", "description words"] })));
      steps.push(S(best.s ? "Choose a tool: " + best.t.name : "No tool matches", scores.map(function (x) { return x.t.name + ": " + x.s + (x.hit.length ? " (" + x.hit.join(", ") + ")" : ""); }).concat([best.s ? "The highest score wins." : "Every score is 0, so the agent should not guess a tool."]), stage(1) + bars(scores.map(function (x) { return { label: x.t.name, v: x.s, txt: String(x.s), cls: x === best && best.s ? "on" : "" }; }), { max: Math.max(1, best.s) })));
      if (!best.s) { steps.push(S("Answer without a tool", ['"I do not have a tool for that, so I cannot check it. Try a question about calculations, unit conversion, the lab timetable or word counts."', "A good agent says what it cannot do instead of inventing an answer."], stage(4))); return { steps: steps }; }
      var call, result, answer, name = best.t.name;
      try {
        if (name === "calculator") { var ex = (Q.match(/[\d().+\-*/\s]{3,}/g) || []).map(function (s) { return s.trim(); }).sort(function (a, b) { return b.length - a.length; })[0]; if (!ex) throw new Error("no expression"); call = { expression: ex }; var v = calc(ex); result = n(v, 6); answer = ex + " = " + result; }
        else if (name === "convert_units") {
          var m = Q.toLowerCase().match(/(-?\d+(?:\.\d+)?)\s*(km|kilometres?|kilometers?|miles?|kg|kilograms?|pounds?|lbs?|lb|celsius|°?c|fahrenheit|°?f)\b.*?\b(km|kilometres?|kilometers?|miles?|kg|kilograms?|pounds?|lbs?|lb|celsius|c|fahrenheit|f)\b/);
          if (!m) throw new Error("no units");
          var norm = function (u) { u = u.replace("°", ""); return /^k(m|ilomet)/.test(u) ? "km" : /^mile/.test(u) ? "miles" : /^k(g|ilog)/.test(u) ? "kg" : /^(pound|lb)/.test(u) ? "lb" : /^(c|celsius)$/.test(u) ? "C" : "F"; };
          var val = +m[1], fu = norm(m[2]), tu = norm(m[3]); call = { value: val, from_unit: fu, to_unit: tu };
          var F = { "km>miles": function (x) { return x * 0.621371; }, "miles>km": function (x) { return x / 0.621371; }, "kg>lb": function (x) { return x * 2.20462; }, "lb>kg": function (x) { return x / 2.20462; }, "C>F": function (x) { return x * 9 / 5 + 32; }, "F>C": function (x) { return (x - 32) * 5 / 9; } }[fu + ">" + tu];
          if (!F) throw new Error("cannot convert " + fu + " to " + tu); result = n(F(val), 3) + " " + tu; answer = val + " " + fu + " is about " + result + ".";
        } else if (name === "lab_timetable") { var key = ["ai", "oop", "dsa", "networks"].filter(function (k) { return words.indexOf(k) >= 0 || (k === "networks" && words.indexOf("network") >= 0); })[0]; call = { course: key || "?" }; result = key ? TT14[key] : "unknown course"; answer = key ? result + "." : "I could not tell which course you mean. The timetable has AI, OOP, DSA and Networks."; }
        else { var txtp = Q.indexOf(":") >= 0 ? Q.slice(Q.indexOf(":") + 1).trim() : Q; call = { text: txtp }; var wc = txtp.split(/\s+/).filter(Boolean).length; result = wc + " words, " + txtp.replace(/\s/g, "").length + " characters"; answer = 'The text "' + txtp + '" has ' + result + "."; }
      } catch (e) { call = call || {}; result = "error: " + e.message; answer = "The " + name + " tool could not use this question (" + e.message + "). I need the details in a form the tool understands."; }
      steps.push(S("Fill in the arguments and call " + name, ["The agent writes a function call as JSON. The program, not the language model, runs the tool."], stage(2) + '<pre class="dl-pre">' + esc(JSON.stringify({ tool: name, arguments: call }, null, 2)) + "</pre>"));
      steps.push(S("Observe the result", ["Tool output: <b>" + esc(result) + "</b>"], stage(3) + '<pre class="dl-pre">' + esc(String(result)) + "</pre>"));
      steps.push(S("Answer the user", ['"' + esc(answer) + '"', "The answer uses the tool's output, so the number comes from a calculation, not from guessing."], stage(4)));
      return { steps: steps };
    }
  };

  /* ---------- Lab 15: how a language model picks the next word ---------- */
  KINDS.sampling = {
    title: "Temperature and top-k: how the next word is picked",
    hint: "The model gives a score (logit) to each candidate word. Softmax turns scores into probabilities, then one word is drawn at random.",
    defaults: function () { return { prompt: "The best way to learn AI is to", cand: "practice:3.2, build:2.9, read:2.1, watch:1.4, sleep:-0.5, dance:-1.2", temp: 1, topk: 0, draws: 10, seed: 11 }; },
    controls: function (q) { return '<div class="dl-fs dl-col">' + txt("prompt", q.prompt, "prompt", true) + txt("cand", q.cand, "candidate:logit pairs", true) + '</div><div class="dl-fs">' + num("temp", q.temp, "temperature", "0.1") + intIn("topk", q.topk, "top-k (0 = all)", 0, 10) + intIn("draws", q.draws, "draws", 1, 30) + intIn("seed", q.seed, "seed", 1, 99999) + '</div><div class="dl-acts">' + btn("cold", "Temperature 0.3") + btn("warm", "Temperature 1") + btn("hot", "Temperature 2") + "</div>"; },
    presets: { cold: function (q) { q.temp = 0.3; return q; }, warm: function (q) { q.temp = 1; return q; }, hot: function (q) { q.temp = 2; return q; } },
    compute: function (q) {
      var C = String(q.cand).split(",").map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { var a = s.split(":"); if (a.length !== 2 || !a[0].trim() || !isFinite(+a[1])) throw new Error('Write candidates as word:score, for example practice:3.2'); return { w: a[0].trim(), z: +a[1] }; });
      if (C.length < 2 || C.length > 10) throw new Error("Give 2 to 10 candidates.");
      var T = +q.temp, K = needInt(q.topk, 0, 10, "top-k"), D = needInt(q.draws, 1, 30, "Draws"), R = rng(needInt(q.seed, 1, 99999, "The seed"));
      if (!(T > 0)) throw new Error("Temperature must be above 0.");
      var zt = C.map(function (c) { return c.z / T; }), mz = Math.max.apply(null, zt), ex = zt.map(function (z) { return Math.exp(z - mz); }), se = ex.reduce(function (a, b) { return a + b; }, 0), pr = ex.map(function (e) { return e / se; });
      var order = C.map(function (_, i) { return i; }).sort(function (a, b) { return pr[b] - pr[a]; }), keep = K ? order.slice(0, K) : order;
      var pk = pr.map(function (p2, i) { return keep.indexOf(i) >= 0 ? p2 : 0; }), sk = pk.reduce(function (a, b) { return a + b; }, 0); pk = pk.map(function (p2) { return p2 / sk; });
      var steps = [];
      steps.push(S("The model scores each candidate word", ['Prompt: "' + esc(q.prompt) + ' …"', "Higher logit = the model thinks the word fits better. Logits are not probabilities yet."], mat(C.map(function (c) { return [c.w, c.z]; }), { cols: ["word", "logit"], d: 2 })));
      steps.push(S("Divide by the temperature T = " + n(T), [T < 1 ? "T below 1 stretches the gaps, so the top word gets even more likely." : T > 1 ? "T above 1 shrinks the gaps, so unlikely words get more chances." : "T = 1 leaves the logits as they are.", C.map(function (c, i) { return esc(c.w) + ": " + n(c.z, 2) + " / " + n(T) + " = " + n(zt[i], 3); }).join(", ")], mat(C.map(function (c, i) { return [c.w, c.z, zt[i]]; }), { cols: ["word", "logit", "logit / T"], d: 3 })));
      steps.push(S("Softmax: exponentiate and normalise", ["p(word) = e^(logit/T) / Σ e^(logit/T). The probabilities add up to 1.", "Most likely: " + esc(C[order[0]].w) + " with p = " + n(pr[order[0]], 3) + "."], bars(C.map(function (c, i) { return { label: esc(c.w), v: pr[i], cls: i === order[0] ? "on" : "" }; }), { max: 1 })));
      if (K && K < C.length) steps.push(S("Top-k = " + K + ": keep only the " + K + " most likely words", ["Dropped: " + order.slice(K).map(function (i) { return esc(C[i].w); }).join(", ") + ". The kept probabilities are rescaled to add up to 1."], bars(C.map(function (c, i) { return { label: esc(c.w), v: pk[i], cls: pk[i] ? "" : "dim" }; }), { max: 1 })));
      var counts = C.map(function () { return 0; }), outW = [];
      for (var d = 1; d <= D; d++) {
        var r = R(), acc = 0, pick = keep[keep.length - 1];
        for (var oi = 0; oi < order.length; oi++) { var i = order[oi]; if (!pk[i]) continue; acc += pk[i]; if (r < acc) { pick = i; break; } }
        counts[pick]++; outW.push(C[pick].w);
        var cum = 0, ladder = order.filter(function (i2) { return pk[i2]; }).map(function (i2) { var lo = cum; cum += pk[i2]; return esc(C[i2].w) + " [" + n(lo, 3) + ", " + n(cum, 3) + ")"; });
        steps.push(S("Draw " + d + ": r = " + n(r, 3) + " → " + esc(C[pick].w), ["Cumulative ranges: " + ladder.join(", ") + ".", '"' + esc(q.prompt) + " <b>" + esc(C[pick].w) + '</b>"'], row([bars(C.map(function (c, i2) { return { label: esc(c.w), v: counts[i2], txt: String(counts[i2]), cls: i2 === pick ? "on" : pk[i2] ? "" : "dim" }; }), { max: Math.max.apply(null, counts) }), '<div class="dl-out">' + outW.map(function (w, k) { return '<span class="' + (k === outW.length - 1 ? "new" : "") + '">' + esc(w) + "</span>"; }).join("") + "</div>"])));
      }
      var distinct = counts.filter(Boolean).length;
      steps.push(S(D + " draws gave " + distinct + " different word" + (distinct > 1 ? "s" : ""), ["Low temperature or a small top-k makes answers repeatable. High temperature makes them varied, and sometimes odd.", "In Ollama these are the temperature and top_k options of a request."], bars(C.map(function (c, i) { return { label: esc(c.w), v: counts[i], txt: counts[i] + " (" + n(counts[i] / D * 100, 0) + "%)" }; }), { max: Math.max.apply(null, counts) })));
      return { steps: steps };
    }
  };

  /* ---------- Lab 16: chunking with overlap and retrieval ---------- */
  KINDS.chunks = {
    title: "Chunk a document, then retrieve for a question",
    hint: "Chunks are windows of words. Each chunk and the question become word-count vectors, compared by cosine similarity.",
    defaults: function () { return { doc: "Lab reports are due every Friday by 5 pm. Late reports lose ten percent of the marks for each day. The final project is a local question answering bot. It must run offline and answer only from the given documents. Students present the project in week sixteen. Each team has at most three members. The lab computers have Python and Ollama installed.", qn: "How many marks are lost for a late report?", size: 14, overlap: 4, topk: 2 }; },
    controls: function (q) { return '<div class="dl-fs dl-col"><label class="dl-f dl-wide"><span>document</span><textarea rows="4" data-p="doc" spellcheck="false">' + esc(q.doc) + "</textarea></label>" + txt("qn", q.qn, "question", true) + '</div><div class="dl-fs">' + intIn("size", q.size, "chunk size (words)", 4, 80) + intIn("overlap", q.overlap, "overlap (words)", 0, 40) + intIn("topk", q.topk, "top-k chunks", 1, 5) + "</div>"; },
    compute: function (q) {
      var W = String(q.doc).trim().split(/\s+/).filter(Boolean), sz = needInt(q.size, 4, 80, "Chunk size"), ov = needInt(q.overlap, 0, 40, "Overlap"), K = needInt(q.topk, 1, 5, "top-k");
      if (W.length < 5) throw new Error("Paste a longer document.");
      if (ov >= sz) throw new Error("The overlap must be smaller than the chunk size.");
      var stepW = sz - ov, ch = [];
      for (var s = 0; s < W.length; s += stepW) { ch.push([s, Math.min(W.length, s + sz)]); if (s + sz >= W.length) break; }
      var steps = [];
      function docView(cur, prev) { return '<p class="dl-sent dl-doc">' + W.map(function (w, i) { var inC = cur && i >= cur[0] && i < cur[1], inP = prev && i >= prev[0] && i < prev[1]; return '<span class="' + (inC && inP ? "hi2 hi" : inC ? "hi" : inP ? "hi2" : "") + '">' + esc(w) + "</span>"; }).join(" ") + "</p>"; }
      steps.push(S("The document has " + W.length + " words", ["Chunk size " + sz + ", overlap " + ov + ", so each new chunk starts " + stepW + " words after the last one."], docView()));
      ch.forEach(function (c, i) { steps.push(S("Chunk " + (i + 1) + ": words " + (c[0] + 1) + " to " + c[1], [i ? "The shaded words are shared with chunk " + i + ", so a sentence cut at a boundary still appears whole in one chunk." : "The first chunk starts at word 1."], docView(c, i ? ch[i - 1] : null))); });
      var terms = function (t) { return toks(t).filter(function (w) { return !STOP.has(w); }).map(stem); };
      var qt = terms(q.qn); if (!qt.length) throw new Error("The question has no content words.");
      var texts = ch.map(function (c) { return W.slice(c[0], c[1]).join(" "); }), ct = texts.map(terms);
      var V = []; qt.forEach(function (w) { if (V.indexOf(w) < 0) V.push(w); });
      function vec(t) { return V.map(function (w) { return t.filter(function (x) { return x === w; }).length; }); }
      function full(t) { var cnt = {}; t.forEach(function (w) { cnt[w] = (cnt[w] || 0) + 1; }); return cnt; }
      function cosT(a, b) { var A = full(a), B = full(b), d0 = 0, na = 0, nb = 0; Object.keys(A).forEach(function (k) { na += A[k] * A[k]; if (B[k]) d0 += A[k] * B[k]; }); Object.keys(B).forEach(function (k) { nb += B[k] * B[k]; }); return na && nb ? d0 / Math.sqrt(na * nb) : 0; }
      var sc = ct.map(function (t) { return cosT(qt, t); });
      steps.push(S("Turn the question into terms", ['"' + esc(q.qn) + '" → ' + qt.join(", "), "Stop words are dropped and words are stemmed, the same way as the chunks."], mat(ct.map(vec), { rows: ch.map(function (_, i) { return "chunk " + (i + 1); }), cols: V.map(esc), d: 0, cap: "how often each question term appears in each chunk" })));
      var order = sc.map(function (_, i) { return i; }).sort(function (a, b) { return sc[b] - sc[a] || a - b; }), top = order.slice(0, K).filter(function (i) { return sc[i] > 0; });
      steps.push(S("Score every chunk with cosine similarity", order.map(function (i, r) { return (r + 1) + ". chunk " + (i + 1) + ": " + n(sc[i], 3) + (top.indexOf(i) >= 0 ? " ✓" : ""); }), bars(ch.map(function (_, i) { return { label: "chunk " + (i + 1), v: sc[i], cls: top.indexOf(i) >= 0 ? "on" : "" }; }), { max: Math.max(0.01, Math.max.apply(null, sc)) })));
      if (!top.length) { steps.push(S("Nothing relevant found", ["No chunk shares a word with the question, so the bot should answer: I do not know from these documents."], docView())); return { steps: steps }; }
      var prompt = "Answer the question using only the context below.\nIf the answer is not in the context, say you do not know.\n\nContext:\n" + top.map(function (i) { return "[chunk " + (i + 1) + "] " + texts[i]; }).join("\n") + "\n\nQuestion: " + q.qn + "\nAnswer:";
      steps.push(S("Build the prompt from the top " + top.length + " chunk" + (top.length > 1 ? "s" : ""), ["Only the retrieved chunks go to the language model, which keeps the answer tied to the documents.", "If the right chunk is missing here, fix retrieval (chunk size, overlap, top-k) before blaming the model."], '<pre class="dl-pre">' + esc(prompt) + "</pre>"));
      return { steps: steps };
    }
  };


  ["pyloop","numpy","search","puzzle8","minimax","ga","gd","knn","hclust","xornet","textprep","image","agent","sampling","chunks"].forEach(function (k) { KINDS[k].fromStart = true; });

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
      '<label class="dl-speed"><span>speed</span><select aria-label="Play speed"><option value="2600">slow</option><option value="1500" selected>normal</option><option value="700">fast</option></select></label>' +
      '<input type="range" class="dl-range" min="0" max="0" value="0" aria-label="Step"><span class="dl-count" aria-live="polite"></span></div>' +
      '<div class="dl-prog" aria-hidden="true"><i></i></div><div class="dl-stepbox"><h4 class="dl-t"></h4><div class="dl-m"></div></div><div class="dl-view"></div>';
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
      // restart the entrance animation on every step
      var box = el.querySelector(".dl-stepbox"); [box, vEl].forEach(function (x) { x.classList.remove("dl-flash"); void x.offsetWidth; x.classList.add("dl-flash"); });
      var bar = el.querySelector(".dl-prog i"); if (bar) bar.style.width = (res.steps.length > 1 ? idx / (res.steps.length - 1) * 100 : 100) + "%";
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
      startTimer();
    });
    function startTimer() { if (timer) clearInterval(timer); timer = setInterval(function () { if (idx >= res.steps.length - 1) stop(); else go(idx + 1); }, +el.querySelector(".dl-speed select").value || 1500); }
    el.querySelector(".dl-speed select").addEventListener("change", function () { if (timer) startTimer(); });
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
      setPath(q, path, v); stop(); if (K.fromStart) idx = 0; recompute();
    }
    ctl.addEventListener("input", onInput);
    ctl.addEventListener("change", onInput);
    ctl.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".dl-pre") : null;
      if (!b || !K.presets || !K.presets[b.dataset.preset]) return;
      q = clone(K.presets[b.dataset.preset](clone(q), res));
      if (b.dataset.preset === "use" || b.dataset.preset === "reset" || K.fromStart) idx = 0;
      stop(); drawControls(); recompute();
    });
    // hooks used by dlstudio.js (training, custom builder, architecture links)
    el.dlSet = function (params) { stop(); q = Object.assign(K.defaults(), clone(params)); idx = 0; drawControls(); recompute(); };
    el.dlGo = function (i) { stop(); go(i); };
    el.dlSteps = function () { return res ? res.steps : []; };
    drawControls(); recompute();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { KINDS: KINDS, n: n, tfidfIndex: tfidfIndex, search: search };
  if (typeof document !== "undefined") {
    var init = function () { Array.prototype.forEach.call(document.querySelectorAll(".dllab"), mount); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }
})();
