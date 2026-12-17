/* ai2.js: interactive tools for the Artificial Intelligence labs 9 to 16 (classifiers, clustering, neural networks, NLP, vision, agents, local LLM apps, RAG). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt;
  LT.css("ai2", [
    ".ai-plane{touch-action:manipulation;cursor:crosshair;user-select:none}",
    ".ai-plane .gl{stroke:var(--line);stroke-width:1}.ai-plane .tk{font-size:10px;fill:var(--paper-dim)}",
    ".ai-c0{fill:var(--accent);stroke:var(--accent)}.ai-c1{fill:var(--rose);stroke:var(--rose)}.ai-c2{fill:var(--teal);stroke:var(--teal)}.ai-c3{fill:var(--violet);stroke:var(--violet)}",
    ".ai-q{fill:none;stroke:var(--paper);stroke-width:2}.ai-ln{stroke:var(--paper-dim);stroke-width:1.2;stroke-dasharray:4 3;fill:none}",
    ".ai-fit{stroke:var(--accent);stroke-width:2.5;fill:none}.ai-fit2{stroke:var(--teal);stroke-width:2;stroke-dasharray:6 4;fill:none}",
    ".ai-heat td{text-align:center;min-width:2.6rem}",
    ".ai-px{display:grid;gap:1px;background:var(--line);width:max-content;border:1px solid var(--line);touch-action:none}",
    ".ai-px i{width:24px;height:24px;display:block;font:9px/24px var(--mono);text-align:center;font-style:normal;cursor:pointer}",
    ".ai-px i.sel{outline:2px solid var(--rose);outline-offset:-2px}",
    ".ai-chunks{font-family:var(--mono);font-size:.8rem;line-height:1.7;white-space:pre-wrap;word-break:break-word;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;max-height:16rem;overflow:auto}",
    ".ai-chunks span.k0{background:color-mix(in srgb,var(--accent) 22%,transparent)}.ai-chunks span.k1{background:color-mix(in srgb,var(--teal) 22%,transparent)}",
    ".ai-chunks span.ov{background:color-mix(in srgb,var(--rose) 40%,transparent);text-decoration:underline}",
    ".ai-tok{display:inline-block;font-family:var(--mono);font-size:.78rem;padding:.05rem .4rem;margin:.1rem;border-radius:5px;border:1px solid var(--line)}",
    ".ai-tok.del{text-decoration:line-through;opacity:.5}.ai-tok.st{border-color:var(--teal)}",
    ".ai-code{font-family:var(--mono);font-size:.84rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.55rem .75rem;white-space:pre;overflow-x:auto;margin:.3rem 0}",
    ".ai-unroll{display:flex;gap:.4rem;overflow-x:auto;padding:.3rem 0}.ai-unroll div{flex:0 0 auto;border:1.5px solid var(--line);border-radius:8px;padding:.3rem .5rem;font:.78rem var(--mono);text-align:center;min-width:4.4rem}",
    ".ai-unroll div.on{border-color:var(--accent)}"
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

  function sig(z) { return 1 / (1 + Math.exp(-z)); }
  /* ===== Lab 9: choose a decision tree split ===== */
  core.imp = function (lab, kind) { var n = lab.length, c = {}; if (!n) return 0; lab.forEach(function (l) { c[l] = (c[l] || 0) + 1; }); return Object.keys(c).reduce(function (s, k) { var p = c[k] / n; return kind === "gini" ? s - p * p : s - p * Math.log2(p); }, kind === "gini" ? 1 : 0); };
  core.bestSplit = function (rows, fi, isNum, kind) {
    var y = rows.map(function (r) { return r[r.length - 1]; }), base = core.imp(y, kind), best = null;
    function score(groups) { return base - groups.reduce(function (s, g) { return s + g.rows.length / rows.length * core.imp(g.rows.map(function (r) { return r[r.length - 1]; }), kind); }, 0); }
    if (!isNum) { var keys = []; rows.forEach(function (r) { if (keys.indexOf(r[fi]) < 0) keys.push(r[fi]); }); var gs = keys.map(function (k) { return { name: "= " + k, rows: rows.filter(function (r) { return r[fi] === k; }) }; }); return { gain: keys.length > 1 ? score(gs) : 0, groups: gs, test: "split on each value" }; }
    var vs = rows.map(function (r) { return r[fi]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    for (var i = 0; i + 1 < vs.length; i++) { var t = (vs[i] + vs[i + 1]) / 2, g2 = [{ name: "≤ " + F(t, 4), rows: rows.filter(function (r) { return r[fi] <= t; }) }, { name: "> " + F(t, 4), rows: rows.filter(function (r) { return r[fi] > t; }) }], s = score(g2); if (!best || s > best.gain + 1e-12) best = { gain: s, groups: g2, test: "≤ " + F(t, 4), t: t }; }
    return best || { gain: 0, groups: [{ name: "all", rows: rows }], test: "no split (one value)" };
  };
  LT.register("ai-split", function (el, cfg) {
    var ps = cfg.presets || [], ta = h("textarea.lt-mono", { rows: 8, "aria-label": "Data" }), kind = LT.select([["entropy", "Entropy and information gain"], ["gini", "Gini index"]], "entropy", run, "Impurity");
    var depth = LT.slider("Tree depth", 1, 4, 1, 2, function () { tree(); }), err = LT.err(), tb = h("div"), det = h("div"), tr = h("div"), D;
    function parse() {
      var L = ta.value.trim().split(/\n+/).map(function (l) { return l.split(",").map(function (x) { return x.trim(); }); });
      if (L.length < 3) throw new Error("Give a header line and at least two rows."); var head = L[0], rows = L.slice(1);
      if (rows.some(function (r) { return r.length !== head.length; })) throw new Error("Every row needs " + head.length + " values, like the header.");
      var isNum = head.map(function (_, j) { return j < head.length - 1 && rows.every(function (r) { return r[j] !== "" && isFinite(+r[j]); }); });
      rows = rows.map(function (r) { return r.map(function (v, j) { return isNum[j] ? +v : v; }); });
      return { head: head, rows: rows, isNum: isNum };
    }
    function counts(rows) { var c = {}; rows.forEach(function (r) { var l = r[r.length - 1]; c[l] = (c[l] || 0) + 1; }); return Object.keys(c).map(function (k) { return k + ": " + c[k]; }).join(", "); }
    function show(fi) { var s = core.bestSplit(D.rows, fi, D.isNum[fi], kind.value); det.innerHTML = ""; det.append(h("h4", D.head[fi] + " " + s.test), LT.table(["Branch", "Rows", "Classes", kind.value === "gini" ? "Gini" : "Entropy"], s.groups.map(function (g) { return [D.head[fi] + " " + g.name, g.rows.length, counts(g.rows), F(core.imp(g.rows.map(function (r) { return r[r.length - 1]; }), kind.value), 4)]; })), LT.note((kind.value === "gini" ? "Gini decrease" : "Information gain") + " = parent impurity − weighted impurity of the branches = " + F(s.gain, 4) + ".")); }
    function run() {
      err.textContent = ""; tb.innerHTML = ""; det.innerHTML = ""; tr.innerHTML = "";
      try { D = parse(); } catch (e) { err.textContent = e.message; return; }
      var y = D.rows.map(function (r) { return r[r.length - 1]; }), sc = D.head.slice(0, -1).map(function (hd, fi) { return [fi, core.bestSplit(D.rows, fi, D.isNum[fi], kind.value)]; });
      var best = sc.reduce(function (a, b) { return b[1].gain > a[1].gain + 1e-12 ? b : a; });
      tb.append(LT.stats([["Rows", D.rows.length], ["Classes", counts(D.rows)], ["Parent " + (kind.value === "gini" ? "Gini" : "entropy"), F(core.imp(y, kind.value), 4)]]),
        LT.bars(sc.map(function (s) { return [D.head[s[0]] + " " + s[1].test, s[1].gain, s[0] === best[0] ? "b2" : ""]; }), { fmt: function (v) { return F(v, 4); } }),
        h("div.lt-acts", sc.map(function (s) { return LT.btn("Show " + D.head[s[0]], function () { show(s[0]); }); })));
      show(best[0]); tree();
    }
    function tree() {
      if (!D) return; tr.innerHTML = "";
      function grow(rows, used, d) {
        var y = rows.map(function (r) { return r[r.length - 1]; }), c = {}; y.forEach(function (l) { c[l] = (c[l] || 0) + 1; });
        var maj = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0], leaf = h("li", h("b.lt-good", "predict " + maj), " (" + counts(rows) + ")");
        if (d >= +depth.input.value || Object.keys(c).length < 2) return leaf;
        var best = null; D.head.slice(0, -1).forEach(function (_, fi) { if (!D.isNum[fi] && used.indexOf(fi) >= 0) return; var s = core.bestSplit(rows, fi, D.isNum[fi], kind.value); if (s.gain > 1e-9 && (!best || s.gain > best.s.gain + 1e-12)) best = { fi: fi, s: s }; });
        if (!best) return leaf;
        return h("li", h("span", "split on " + D.head[best.fi] + " (gain " + F(best.s.gain, 3) + ")"), h("ul", best.s.groups.map(function (g) { var sub = grow(g.rows, used.concat([best.fi]), d + 1); sub.insertBefore(h("span", { html: "if " + LT.esc(D.head[best.fi] + " " + g.name) + ": " }), sub.firstChild); return sub; })));
      }
      tr.append(h("h4", "Tree grown greedily to depth " + depth.input.value), h("ul.lt-mono", { style: { "font-size": ".84rem" } }, grow(D.rows, [], 0)));
    }
    ta.addEventListener("change", run);
    el.append(ps.length ? presetRow(ps, function (p) { ta.value = p.csv; run(); }) : null, LT.field("Data (CSV, last column is the class)", ta), LT.row(LT.field("Impurity", kind), LT.btn("Recalculate", run, "primary")), err, tb, det, depth, tr);
    ta.value = ps.length ? ps[0].csv : "x,y\n1,a\n2,b"; run();
  });

  /* ===== Lab 9: KNN on a 2-D plane ===== */
  core.knn = function (P, q, k, metric, sc) {
    var d = P.map(function (p, i) { var dx = (p[0] - q[0]) / sc[0], dy = (p[1] - q[1]) / sc[1]; return { i: i, d: metric === "man" ? Math.abs(dx) + Math.abs(dy) : Math.sqrt(dx * dx + dy * dy) }; }).sort(function (a, b) { return a.d - b.d || a.i - b.i; });
    var nn = d.slice(0, k), votes = {}; nn.forEach(function (x) { var c = P[x.i][2]; votes[c] = (votes[c] || 0) + 1; });
    var cls = Object.keys(votes).map(Number).sort(function (a, b) { return votes[b] - votes[a] || a - b; })[0];
    return { nn: nn, votes: votes, cls: cls };
  };
  LT.register("ai-knn", function (el, cfg) {
    var dom = cfg.dom || [0, 10, 50, 100], P = (cfg.pts || []).map(function (p) { return p.slice(); }), q = (cfg.q || [6.5, 82]).slice(), k = 3, mode = "q", names = cfg.names || ["Class 0", "Class 1"];
    var pl = plane({ x0: dom[0], x1: dom[1], y0: dom[2], y1: dom[3], xl: cfg.xl, yl: cfg.yl, click: function (x, y) { if (mode === "q") q = [+x.toFixed(2), +y.toFixed(2)]; else P.push([+x.toFixed(2), +y.toFixed(2), +mode]); draw(); } });
    var mS = LT.select([["q", "Move the new point"], ["0", "Add " + names[0]], ["1", "Add " + names[1]]], "q", function () { mode = mS.value; }, "Click to"), met = LT.select([["euc", "Euclidean"], ["man", "Manhattan"]], "euc", draw, "Distance");
    var scl = h("input", { type: "checkbox", "aria-label": "Standardise" }), reg = h("input", { type: "checkbox", checked: true, "aria-label": "Show regions" }), kS = LT.slider("k", 1, 15, 1, k, function (v) { k = v; draw(); }), st = h("div"), tb = h("div");
    scl.addEventListener("change", draw); reg.addEventListener("change", draw);
    function scale() { if (!scl.checked || P.length < 2) return [1, 1]; return [0, 1].map(function (j) { var m = P.reduce(function (s, p) { return s + p[j]; }, 0) / P.length, v = P.reduce(function (s, p) { return s + (p[j] - m) * (p[j] - m); }, 0) / P.length; return Math.sqrt(v) || 1; }); }
    function draw() {
      pl.clear(); if (!P.length) { st.textContent = "Add some points first."; return; }
      var kk = Math.min(k, P.length), sc = scale();
      if (reg.checked) { var nx = 36, ny = 24, cw = (dom[1] - dom[0]) / nx, chh = (dom[3] - dom[2]) / ny; for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) { var x = dom[0] + (i + 0.5) * cw, y = dom[2] + (j + 0.5) * chh, c = core.knn(P, [x, y], kk, met.value, sc).cls; pl.add("rect", { x: pl.X(x - cw / 2), y: pl.Y(y + chh / 2), width: pl.X(dom[0] + cw) - pl.X(dom[0]) + 0.5, height: pl.Y(dom[2]) - pl.Y(dom[2] + chh) + 0.5, class: "ai-c" + (c ? 2 : 1), "fill-opacity": 0.13, "stroke-width": 0 }); } }
      var r = core.knn(P, q, kk, met.value, sc);
      r.nn.forEach(function (n) { pl.add("line", { x1: pl.X(q[0]), y1: pl.Y(q[1]), x2: pl.X(P[n.i][0]), y2: pl.Y(P[n.i][1]), class: "ai-ln" }); });
      P.forEach(function (p) { pl.add("circle", { cx: pl.X(p[0]), cy: pl.Y(p[1]), r: 4.5, class: p[2] ? "ai-c2" : "ai-c1" }); });
      pl.add("circle", { cx: pl.X(q[0]), cy: pl.Y(q[1]), r: 7, class: "ai-q" });
      st.innerHTML = ""; st.append(LT.stats([["New point", "(" + q.join(", ") + ")"], ["Votes", Object.keys(r.votes).map(function (c) { return names[c] + " " + r.votes[c]; }).join(", ")], ["Prediction", names[r.cls]]]));
      tb.innerHTML = ""; tb.append(LT.table(["Neighbour", names[0] + "/" + names[1], "Distance" + (scl.checked ? " (scaled)" : "")], r.nn.map(function (n) { return ["(" + P[n.i][0] + ", " + P[n.i][1] + ")", names[P[n.i][2]], F(n.d, 4)]; })));
    }
    el.append(LT.row(LT.field("Click to", mS), LT.field("Distance", met), h("label.lt-field", h("span", "Standardise features"), scl), h("label.lt-field", h("span", "Shade regions"), reg)), kS,
      h("div.lt-acts", LT.btn("Lab data", function () { P = (cfg.pts || []).map(function (p) { return p.slice(); }); q = (cfg.q || [6.5, 82]).slice(); draw(); }), LT.btn("Clear points", function () { P = []; draw(); })), h("div.lt-split", pl.svg, h("div", st, tb)),
      LT.note("Red points are " + names[0] + ", teal points are " + names[1] + ", the ring is the new point. Dashed lines join it to its k nearest neighbours."));
    draw();
  });
  /* ===== Lab 10: hierarchical clustering, distance matrix view ===== */
  core.hclust = function (P, link) {
    var n = P.length, D = [], i, j, slot = [], frames = [], merges = [];
    for (i = 0; i < n; i++) { D.push([]); for (j = 0; j < n; j++) D[i].push(Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])); slot.push({ node: i, mem: [i], size: 1 }); }
    var act = []; for (i = 0; i < n; i++) act.push(i);
    while (act.length > 1) {
      var bi = -1, bj = -1, bd = Infinity;
      for (var a = 0; a < act.length; a++) for (var b = a + 1; b < act.length; b++) if (D[act[a]][act[b]] < bd - 1e-12) { bd = D[act[a]][act[b]]; bi = act[a]; bj = act[b]; }
      frames.push({ act: act.slice(), mem: act.map(function (s) { return slot[s].mem.slice(); }), M: act.map(function (x) { return act.map(function (y) { return D[x][y]; }); }), pair: [act.indexOf(bi), act.indexOf(bj)], d: bd });
      var si = slot[bi], sj = slot[bj];
      act.forEach(function (o) {
        if (o === bi || o === bj) return; var no = slot[o].size, ni = si.size, nj = sj.size, v;
        if (link === "single") v = Math.min(D[bi][o], D[bj][o]); else if (link === "complete") v = Math.max(D[bi][o], D[bj][o]);
        else if (link === "average") v = (ni * D[bi][o] + nj * D[bj][o]) / (ni + nj);
        else v = Math.sqrt(((ni + no) * D[bi][o] * D[bi][o] + (nj + no) * D[bj][o] * D[bj][o] - no * bd * bd) / (ni + nj + no));
        D[bi][o] = D[o][bi] = v;
      });
      merges.push({ a: si.node, b: sj.node, h: bd, id: n + merges.length });
      slot[bi] = { node: n + merges.length - 1, mem: si.mem.concat(sj.mem), size: si.size + sj.size };
      act.splice(act.indexOf(bj), 1);
    }
    frames.push({ act: act.slice(), mem: [slot[act[0]].mem.slice()], M: [[0]], pair: null });
    return { frames: frames, merges: merges };
  };
  LT.register("ai-hclust", function (el, cfg) {
    var P0 = cfg.pts || [[1, 1], [1.5, 1], [5, 5], [5, 5.5], [6, 5], [9, 1], [9, 1.5], [3, 2]], P = P0.map(function (p) { return p.slice(); }), dom = cfg.dom || [0, 10, 0, 7];
    var pl = plane({ x0: dom[0], x1: dom[1], y0: dom[2], y1: dom[3], w: 380, h: 260, click: function (x, y) { if (P.length >= 12) return; P.push([+x.toFixed(1), +y.toFixed(1)]); run(); } });
    var link = LT.select([["single", "Single"], ["complete", "Complete"], ["average", "Average"], ["ward", "Ward"]], cfg.link || "single", run, "Linkage");
    var mat = h("div"), den = h("div"), expl = h("div.lt-explain"), R;
    function nm(mem) { return mem.map(function (i) { return "P" + (i + 1); }).join("+"); }
    var pl2 = LT.player({ frames: 1, ms: 1100, render: function (k) {
      if (!R) return; var f = R.frames[k];
      pl.clear(); f.mem.forEach(function (m, ci) { if (m.length < 2) return; var cx = 0, cy = 0; m.forEach(function (i) { cx += P[i][0] / m.length; cy += P[i][1] / m.length; }); m.forEach(function (i) { pl.add("line", { x1: pl.X(cx), y1: pl.Y(cy), x2: pl.X(P[i][0]), y2: pl.Y(P[i][1]), class: "ai-c" + (ci % 4), "stroke-width": 2, "stroke-opacity": 0.6 }); }); });
      f.mem.forEach(function (m, ci) { m.forEach(function (i) { pl.add("circle", { cx: pl.X(P[i][0]), cy: pl.Y(P[i][1]), r: 5, class: "ai-c" + (ci % 4) }); pl.add("text", { x: pl.X(P[i][0]) + 7, y: pl.Y(P[i][1]) - 5, class: "tk" }, "P" + (i + 1)); }); });
      mat.innerHTML = "";
      if (f.pair) mat.append(LT.table([""].concat(f.mem.map(nm)), f.M.map(function (r, a) { return ["<b>" + nm(f.mem[a]) + "</b>"].concat(r.map(function (v, b) { var on = (a === f.pair[0] && b === f.pair[1]) || (a === f.pair[1] && b === f.pair[0]); return a === b ? "" : on ? "<b class=\"lt-good\">" + F(v, 3) + "</b>" : F(v, 3); })); }), { cls: "ai-heat" }));
      expl.textContent = f.pair ? f.mem.length + " clusters. The smallest distance is " + F(f.d, 4) + ", between " + nm(f.mem[f.pair[0]]) + " and " + nm(f.mem[f.pair[1]]) + ", so they merge next. Then the row and column of the new cluster are worked out with " + link.value + " linkage." : "Everything is in one cluster. Cut the dendrogram lower to get more clusters.";
      drawDen(k);
    } });
    function drawDen(k) {
      var n = P.length, W = 380, H = 190, maxH = Math.max.apply(null, R.merges.map(function (m) { return m.h; }).concat([1e-9])), x = {}, y = {}, ord = [];
      var kids = {}; R.merges.forEach(function (m) { kids[m.id] = [m.a, m.b]; y[m.id] = m.h; });
      (function walk(id) { if (id < n) { ord.push(id); return; } walk(kids[id][0]); walk(kids[id][1]); })(R.merges.length ? R.merges[R.merges.length - 1].id : 0);
      ord.forEach(function (id, i) { x[id] = 30 + i * (W - 50) / Math.max(1, n - 1); y[id] = 0; });
      var Y = function (v) { return H - 22 - v / maxH * (H - 40); }, svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox" });
      R.merges.forEach(function (m, i) { x[m.id] = (x[m.a] + x[m.b]) / 2; if (i >= k) return; svg.appendChild(LT.svg("polyline", { points: [x[m.a], Y(y[m.a]), x[m.a], Y(m.h), x[m.b], Y(m.h), x[m.b], Y(y[m.b])].join(" "), class: "lt-edge" + (i === k - 1 ? " on" : "") })); svg.appendChild(LT.svg("text", { x: x[m.id], y: Y(m.h) - 3, "text-anchor": "middle", class: "dim", style: "font-size:9px" }, F(m.h, 3))); });
      ord.forEach(function (id) { svg.appendChild(LT.svg("text", { x: x[id], y: H - 6, "text-anchor": "middle" }, "P" + (id + 1))); });
      den.innerHTML = ""; den.append(svg);
    }
    function run() { if (P.length < 2) { expl.textContent = "Add at least two points."; return; } R = core.hclust(P, link.value); pl2.reset(R.frames.length); }
    el.append(LT.row(LT.field("Linkage", link), LT.btn("Lab points", function () { P = P0.map(function (p) { return p.slice(); }); run(); }), LT.btn("Clear", function () { P = []; R = null; pl2.reset(1); pl.clear(); mat.innerHTML = ""; den.innerHTML = ""; expl.textContent = "Click the plot to add up to 12 points."; })),
      pl2.el, expl, h("div.lt-split", pl.svg, den), mat);
    run();
  });

  /* ===== Lab 10: k-means ===== */
  core.kmeans = function (P, k, seed, maxIt) {
    var r = LT.rng(seed), idx = LT.shuffle(P.map(function (p, i) { return i; }), r).slice(0, k), C = idx.map(function (i) { return P[i].slice(0, 2); }), frames = [], lab = P.map(function () { return -1; });
    function sse() { return P.reduce(function (s, p, i) { var c = C[lab[i]]; return s + (c ? Math.pow(p[0] - c[0], 2) + Math.pow(p[1] - c[1], 2) : 0); }, 0); }
    frames.push({ C: C.map(function (c) { return c.slice(); }), lab: lab.slice(), note: "Pick " + k + " points at random as the first centroids." });
    for (var it = 0; it < (maxIt || 30); it++) {
      var ch = 0; P.forEach(function (p, i) { var b = 0, bd = Infinity; C.forEach(function (c, j) { var d = Math.pow(p[0] - c[0], 2) + Math.pow(p[1] - c[1], 2); if (d < bd) { bd = d; b = j; } }); if (lab[i] !== b) ch++; lab[i] = b; });
      frames.push({ C: C.map(function (c) { return c.slice(); }), lab: lab.slice(), sse: sse(), note: "Assign each point to its nearest centroid (" + ch + " points changed). SSE = " + F(sse(), 5) + "." });
      if (!ch && it) break;
      C = C.map(function (c, j) { var m = P.filter(function (p, i) { return lab[i] === j; }); return m.length ? [m.reduce(function (s, p) { return s + p[0]; }, 0) / m.length, m.reduce(function (s, p) { return s + p[1]; }, 0) / m.length] : c; });
      frames.push({ C: C.map(function (c) { return c.slice(); }), lab: lab.slice(), sse: sse(), note: "Move each centroid to the mean of its points. SSE = " + F(sse(), 5) + "." });
    }
    frames[frames.length - 1].note += " No point changed cluster, so k-means has converged.";
    return { frames: frames, sse: sse() };
  };
  LT.register("ai-kmeans", function (el, cfg) {
    var dom = cfg.dom || [0, 150, 0, 100], gen = function () { var r = LT.rng(11), out = []; (cfg.blobs || [[25, 20], [25, 80], [55, 50], [88, 18], [88, 82]]).forEach(function (b) { for (var i = 0; i < 8; i++) out.push([+(b[0] + (r() + r() + r() - 1.5) * 18).toFixed(1), +(b[1] + (r() + r() + r() - 1.5) * 18).toFixed(1)]); }); return out; };
    var P = gen(), k = cfg.k || 5, seed = 1, R;
    var pl = plane({ x0: dom[0], x1: dom[1], y0: dom[2], y1: dom[3], xl: cfg.xl, yl: cfg.yl, click: function (x, y) { P.push([+x.toFixed(1), +y.toFixed(1)]); run(); } });
    var expl = h("div.lt-explain"), elb = h("div");
    var pl2 = LT.player({ frames: 1, ms: 800, render: function (i) {
      if (!R) return; var f = R.frames[i]; pl.clear();
      P.forEach(function (p, j) { pl.add("circle", { cx: pl.X(p[0]), cy: pl.Y(p[1]), r: 4, class: f.lab[j] < 0 ? "lt-node" : "ai-c" + (f.lab[j] % 4), "fill-opacity": f.lab[j] >= 4 ? 0.25 : 0.8 }); });
      f.C.forEach(function (c, j) { pl.add("circle", { cx: pl.X(c[0]), cy: pl.Y(c[1]), r: 9, class: "ai-q" }); pl.add("text", { x: pl.X(c[0]), y: pl.Y(c[1]) + 3, "text-anchor": "middle", class: "tk" }, j + 1); });
      expl.textContent = f.note;
    } });
    function run() { if (P.length < k) { expl.textContent = "Add at least " + k + " points."; return; } R = core.kmeans(P, k, seed); pl2.reset(R.frames.length); }
    function elbow() { var pts = []; for (var kk = 1; kk <= 8 && kk <= P.length; kk++) { var best = Infinity; for (var s = 1; s <= 5; s++) best = Math.min(best, core.kmeans(P, kk, s).sse); pts.push([kk, best]); } elb.innerHTML = ""; elb.append(LT.chart([{ name: "SSE", pts: pts, cls: "s0", dots: true }], { xl: "k (clusters)", yl: "SSE", h: 200 }), LT.note("Look for the elbow: the k after which adding a cluster stops lowering SSE by much. Each k uses the best of 5 random starts.")); }
    el.append(LT.slider("k", 1, 8, 1, k, function (v) { k = v; run(); }), LT.slider("Random start", 1, 20, 1, 1, function (v) { seed = v; run(); }),
      h("div.lt-acts", LT.btn("Elbow chart", elbow, "primary"), LT.btn("New sample", function () { P = gen(); run(); }), LT.btn("Clear points", function () { P = []; pl.clear(); expl.textContent = "Click to add points."; })), pl2.el, expl, pl.svg, elb);
    run();
  });

  /* ===== Lab 11: one neuron and the perceptron rule ===== */
  var GATES = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], NOR: [1, 0, 0, 0], XOR: [0, 1, 1, 0] }, XS = [[0, 0], [0, 1], [1, 0], [1, 1]];
  var ACT = { step: function (z) { return z >= 0 ? 1 : 0; }, sigmoid: sig, tanh: Math.tanh, relu: function (z) { return Math.max(0, z); } };
  LT.register("ai-neuron", function (el, cfg) {
    var w = [cfg.w1 || 0, cfg.w2 || 0], b = cfg.b || 0, lr = 0.5, si = 0, epoch = 0, log = [];
    var gate = LT.select(Object.keys(GATES), cfg.gate || "AND", function () { epoch = 0; si = 0; log = []; draw(); }, "Gate"), act = LT.select(Object.keys(ACT), "step", draw, "Activation");
    var sl = [0, 1].map(function (i) { return LT.slider("w" + (i + 1), -3, 3, 0.1, w[i], function (v) { w[i] = v; draw(); }, function (v) { return v.toFixed(1); }); });
    var bs = LT.slider("bias b", -3, 3, 0.1, b, function (v) { b = v; draw(); }, function (v) { return v.toFixed(1); });
    var pl = plane({ x0: -0.5, x1: 1.5, y0: -0.5, y1: 1.5, w: 300, h: 260, xl: "x1", yl: "x2" }), tb = h("div"), lg = LT.out(), st = h("div");
    function sync() { sl[0].set(+w[0].toFixed(2)); sl[1].set(+w[1].toFixed(2)); bs.set(+b.toFixed(2)); }
    function draw() {
      var T = GATES[gate.value], f = ACT[act.value], ok = 0; pl.clear();
      var x0 = -0.5, x1 = 1.5, pts = [];
      if (Math.abs(w[1]) > 1e-9) pts = [[x0, -(w[0] * x0 + b) / w[1]], [x1, -(w[0] * x1 + b) / w[1]]]; else if (Math.abs(w[0]) > 1e-9) pts = [[-b / w[0], -0.5], [-b / w[0], 1.5]];
      if (pts.length) pl.add("line", { x1: pl.X(pts[0][0]), y1: pl.Y(pts[0][1]), x2: pl.X(pts[1][0]), y2: pl.Y(pts[1][1]), class: "ai-fit" });
      var rows = XS.map(function (x, i) { var z = w[0] * x[0] + w[1] * x[1] + b, o = f(z), c = z >= 0 ? 1 : 0; if (c === T[i]) ok++; pl.add("circle", { cx: pl.X(x[0]), cy: pl.Y(x[1]), r: 9, class: T[i] ? "ai-c2" : "ai-c1", "fill-opacity": c === T[i] ? 0.85 : 0.2 }); return [x[0], x[1], F(z, 3), F(o, 3), c, T[i], c === T[i] ? '<span class="lt-good">✔</span>' : '<span class="lt-badc">✘</span>']; });
      tb.innerHTML = ""; tb.append(LT.table(["x1", "x2", "z = w·x + b", act.value + "(z)", "class", "target", ""], rows));
      st.innerHTML = ""; st.append(LT.stats([["Correct", ok + " of 4"], ["Epochs trained", epoch]]));
      lg.textContent = log.slice(-8).join("\n");
    }
    function stepOne() {
      var T = GATES[gate.value], x = XS[si], z = w[0] * x[0] + w[1] * x[1] + b, y = z >= 0 ? 1 : 0, e = T[si] - y;
      w[0] += lr * e * x[0]; w[1] += lr * e * x[1]; b += lr * e;
      log.push("x = (" + x + "), target " + T[si] + ", output " + y + (e ? ", error " + e + " → w = (" + F(w[0], 3) + ", " + F(w[1], 3) + "), b = " + F(b, 3) : ", no change"));
      si = (si + 1) % 4; if (!si) epoch++; return e !== 0;
    }
    function epochs(n) { act.value = "step"; for (var k = 0; k < n; k++) { var errs = 0; for (var j = 0; j < 4; j++) errs += stepOne() ? 1 : 0; if (!errs) { log.push("Epoch with no errors: the perceptron has converged."); break; } if (k === n - 1 && gate.value === "XOR") log.push("Still making errors. No straight line can split XOR, so the perceptron never converges; you need a hidden layer."); } sync(); draw(); }
    el.append(LT.row(LT.field("Gate", gate), LT.field("Activation", act)), sl[0], sl[1], bs, LT.slider("Learning rate", 0.1, 1, 0.1, lr, function (v) { lr = v; }),
      h("div.lt-acts", LT.btn("Train one sample", function () { act.value = "step"; stepOne(); sync(); draw(); }), LT.btn("Train one epoch", function () { epochs(1); }, "primary"), LT.btn("Train 20 epochs", function () { epochs(20); }), LT.btn("Weights to 0", function () { w = [0, 0]; b = 0; epoch = 0; si = 0; log = []; sync(); draw(); })),
      h("div.lt-split", pl.svg, h("div", st, tb)), lg, LT.note("Filled circles are classified correctly. The orange line is w1·x1 + w2·x2 + b = 0: one side gives class 1, the other class 0. Teal circles should be 1, red ones 0."));
    draw();
  });

  /* ===== Lab 11: an RNN unrolled over time ===== */
  core.rnn = function (xs, wh, wx, b, h0) { var hs = [h0], rows = []; xs.forEach(function (x, t) { var z = wh * hs[t] + wx * x + b, hh = Math.tanh(z); hs.push(hh); rows.push({ t: t + 1, x: x, z: z, h: hh, d: 1 - hh * hh }); }); var T = rows.length, g = []; for (var k = 0; k <= T; k++) { var p = 1; for (var t = k + 1; t <= T; t++) p *= wh * rows[t - 1].d; g.push(p); } return { rows: rows, grad: g }; };
  LT.register("ai-rnn", function (el, cfg) {
    var p = { wh: cfg.wh != null ? cfg.wh : 0.5, wx: cfg.wx != null ? cfg.wx : 1, b: 0, h0: 0 };
    var xs = LT.input((cfg.xs || [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]).join(", "), { size: 30, label: "Inputs", on: draw }), err = LT.err(), un = h("div.ai-unroll"), tb = h("div"), gr = h("div");
    var sl = [["w_h (recurrent weight)", "wh", -2, 2], ["w_x (input weight)", "wx", -2, 2], ["bias b", "b", -1, 1], ["h0 (start state)", "h0", -1, 1]].map(function (s) { return LT.slider(s[0], s[2], s[3], 0.05, p[s[1]], function (v) { p[s[1]] = v; draw(); }, function (v) { return v.toFixed(2); }); });
    function draw() {
      err.textContent = ""; var x = nums(xs.value);
      if (!x.length || x.length > 20 || x.some(function (v) { return !isFinite(v); })) { err.textContent = "Type 1 to 20 numbers separated by commas."; return; }
      var R = core.rnn(x, p.wh, p.wx, p.b, p.h0);
      un.innerHTML = ""; un.append(h("div", "h0", h("br"), F(p.h0, 3))); R.rows.forEach(function (r) { un.append(h("div.on", "t = " + r.t, h("br"), "x = " + r.x, h("br"), "h = " + F(r.h, 3))); });
      tb.innerHTML = ""; tb.append(LT.table(["t", "x_t", "z = w_h·h_(t-1) + w_x·x_t + b", "h_t = tanh(z)", "tanh'(z) = 1 − h²"], R.rows.map(function (r) { return [r.t, r.x, F(r.z, 4), F(r.h, 4), F(r.d, 4)]; })));
      var T = R.rows.length; gr.innerHTML = "";
      gr.append(h("p.lt-note", "How much the last state h" + T + " changes when an earlier state h_k changes: ∂h" + T + "/∂h_k = the product of w_h·tanh'(z_t) over the later steps."),
        LT.bars(R.grad.slice(0, T).map(function (g, k) { return ["h" + k, Math.abs(g), Math.abs(g) < 0.01 ? "b1" : "b2"]; }), { max: Math.max(1, Math.max.apply(null, R.grad.map(Math.abs))), fmt: function (v) { return F(v, 3); } }),
        LT.note(Math.abs(R.grad[0]) < 0.01 ? "The gradient from the first steps has almost vanished: the network cannot learn from inputs that far back. This is the vanishing gradient problem." : Math.abs(R.grad[0]) > 10 ? "The gradient grows step by step: this is an exploding gradient." : "The early steps still have influence. Try |w_h| below 0.5 or above 1.5 with a longer sequence."));
    }
    el.append(LT.field("Input sequence x1, x2, ...", xs), h("div.lt-row", sl), err, un, tb, gr);
    draw();
  });
  /* ===== Lab 12: text preprocessing, bag of words and TF-IDF ===== */
  var STOP = "a an the and or but if then else of to in on at by for with about against between into through during before after above below from up down out off over under again further once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just don should now i me my we our you your he him his she her it its they them their what which who whom this that these those am is are was were be been being have has had do does did doing would could also".split(" ");
  core.STOP = STOP;
  function isC(w, i) { var c = w[i]; if ("aeiou".indexOf(c) >= 0) return false; if (c === "y") return i === 0 ? true : !isC(w, i - 1); return true; }
  function meas(s) { var n = 0, i = 0, L = s.length; while (i < L && isC(s, i)) i++; while (i < L) { while (i < L && !isC(s, i)) i++; if (i >= L) break; while (i < L && isC(s, i)) i++; n++; } return n; }
  function hasV(s) { for (var i = 0; i < s.length; i++) if (!isC(s, i)) return true; return false; }
  function cvc(s) { var L = s.length; return L >= 3 && isC(s, L - 3) && !isC(s, L - 2) && isC(s, L - 1) && "wxy".indexOf(s[L - 1]) < 0; }
  core.stem = function (w) { // Porter stemmer steps 1a, 1b and 1c
    if (w.length < 3) return w;
    if (/sses$/.test(w)) w = w.slice(0, -2); else if (/ies$/.test(w)) w = w.slice(0, -2); else if (/ss$/.test(w)) { } else if (/s$/.test(w)) w = w.slice(0, -1);
    var fix = false;
    if (/eed$/.test(w)) { if (meas(w.slice(0, -3)) > 0) w = w.slice(0, -1); }
    else if (/ed$/.test(w) && hasV(w.slice(0, -2))) { w = w.slice(0, -2); fix = true; }
    else if (/ing$/.test(w) && hasV(w.slice(0, -3))) { w = w.slice(0, -3); fix = true; }
    if (fix) { var L = w.length; if (/(at|bl|iz)$/.test(w)) w += "e"; else if (L >= 2 && w[L - 1] === w[L - 2] && isC(w, L - 1) && "lsz".indexOf(w[L - 1]) < 0) w = w.slice(0, -1); else if (meas(w) === 1 && cvc(w)) w += "e"; }
    if (/y$/.test(w) && hasV(w.slice(0, -1))) w = w.slice(0, -1) + "i";
    return w;
  };
  core.prep = function (text, o) {
    var t = o.lower ? text.toLowerCase() : text;
    if (o.clean) t = t.replace(/https?:\/\/\S+|www\.\S+/g, " ").replace(/\d+/g, " ").replace(/[!-\/:-@\[-`{-~]/g, " ");
    return t.split(/\s+/).filter(Boolean).map(function (w) { var lw = w.toLowerCase(); if (o.stop && STOP.indexOf(lw) >= 0) return { w: w, del: true }; return { w: o.stem ? core.stem(w) : w, from: w }; });
  };
  function cos(a, b) { var d = 0, x = 0, y = 0; a.forEach(function (v, i) { d += v * b[i]; x += v * v; y += b[i] * b[i]; }); return x && y ? d / Math.sqrt(x * y) : 0; }
  core.cos = cos;
  LT.register("ai-textprep", function (el, cfg) {
    var ta = h("textarea", { rows: 4, "aria-label": "Documents, one per line" }); ta.value = (cfg.docs || ["The cat sat on the mat.", "The dog sat on the log."]).join("\n");
    var o = { lower: true, clean: true, stop: true, stem: true }, boxes = h("div.lt-row"), toks = h("div"), bow = h("div"), sim = h("div"), rep = LT.select([["tfidf", "TF-IDF"], ["bow", "Bag-of-words counts"]], "tfidf", run, "Vectors");
    [["lower", "Lowercase"], ["clean", "Remove URLs, numbers, punctuation"], ["stop", "Remove stop words"], ["stem", "Stem (Porter steps 1a to 1c)"]].forEach(function (k) { var c = h("input", { type: "checkbox", checked: true, "aria-label": k[1] }); c.addEventListener("change", function () { o[k[0]] = c.checked; run(); }); boxes.append(h("label.lt-field", h("span", k[1]), c)); });
    function run() {
      var docs = ta.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6);
      toks.innerHTML = ""; bow.innerHTML = ""; sim.innerHTML = ""; if (!docs.length) { toks.textContent = "Type at least one sentence."; return; }
      var T = docs.map(function (d) { return core.prep(d, o); });
      T.forEach(function (t, i) { toks.append(h("p", h("b", "D" + (i + 1) + ": "), t.map(function (x) { return h("span.ai-tok" + (x.del ? ".del" : x.from !== x.w ? ".st" : ""), { title: x.from && x.from !== x.w ? "from " + x.from : "" }, x.w); }))); });
      var kept = T.map(function (t) { return t.filter(function (x) { return !x.del; }).map(function (x) { return x.w; }); }), voc = [];
      kept.forEach(function (t) { t.forEach(function (w) { if (voc.indexOf(w) < 0) voc.push(w); }); }); voc.sort();
      if (!voc.length) { bow.textContent = "Every word was removed."; return; }
      var N = kept.length, df = voc.map(function (w) { return kept.filter(function (t) { return t.indexOf(w) >= 0; }).length; });
      var V = kept.map(function (t) { return voc.map(function (w, j) { var tf = t.filter(function (x) { return x === w; }).length; return rep.value === "bow" ? tf : tf * Math.log(N / df[j]); }); });
      bow.append(LT.table(["word", "df", "idf = ln(N/df)"].concat(kept.map(function (_, i) { return "D" + (i + 1); })), voc.map(function (w, j) { return [w, df[j], F(Math.log(N / df[j]), 3)].concat(V.map(function (v) { return v[j] ? "<b>" + F(v[j], 3) + "</b>" : "0"; })); }), { caption: (rep.value === "bow" ? "Counts" : "TF-IDF = count × ln(N / df)") + ", vocabulary of " + voc.length + " words" }));
      if (N > 1) sim.append(LT.table([""].concat(kept.map(function (_, i) { return "D" + (i + 1); })), V.map(function (a, i) { return ["D" + (i + 1)].concat(V.map(function (b) { return F(cos(a, b), 3); })); }), { caption: "Cosine similarity: 1 means the same direction, 0 means no word in common" + (rep.value === "tfidf" ? " (words found in every document get weight 0)" : "") }));
    }
    ta.addEventListener("input", run);
    el.append(LT.field("Documents, one per line (up to 6)", ta), boxes, LT.field("Vectors", rep), h("h4", "Tokens"), LT.note("Struck-out tokens are stop words; outlined ones were changed by the stemmer (hover to see the original)."), toks, bow, sim);
    run();
  });

  /* ===== Lab 12: bigram language model ===== */
  core.bigram = function (corpus) {
    var C = {}, vocab = {};
    corpus.forEach(function (s) { var t = ["<s>"].concat(s.split(/\s+/).filter(Boolean), ["</s>"]); t.forEach(function (w, i) { if (w !== "<s>") vocab[w] = 1; if (i) { C[t[i - 1]] = C[t[i - 1]] || {}; C[t[i - 1]][w] = (C[t[i - 1]][w] || 0) + 1; } }); });
    var V = Object.keys(vocab).length;
    function tot(w) { var c = C[w] || {}; return Object.keys(c).reduce(function (s, k) { return s + c[k]; }, 0); }
    function p(a, b, sm) { var t = tot(a), c = (C[a] || {})[b] || 0; return sm ? (c + 1) / (t + V) : t ? c / t : 0; }
    function ppl(s, sm) { var t = ["<s>"].concat(s.split(/\s+/).filter(Boolean), ["</s>"]), lp = 0, steps = []; for (var i = 1; i < t.length; i++) { var q = p(t[i - 1], t[i], sm); steps.push([t[i - 1], t[i], q]); lp += q > 0 ? Math.log(q) : -Infinity; } return { ppl: Math.exp(-lp / (t.length - 1)), steps: steps }; }
    return { C: C, V: V, p: p, ppl: ppl, tot: tot };
  };
  LT.register("ai-bigram", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 5, "aria-label": "Corpus" }); ta.value = (cfg.corpus || ["i love deep learning"]).join("\n");
    var test = LT.input(cfg.test || "i love deep learning", { size: 34, label: "Sentence" }), sm = h("input", { type: "checkbox", "aria-label": "Laplace smoothing" }), wsel = h("div"), nt = h("div"), pp = h("div"), gen = LT.out(), M, word = "<s>";
    function build() { M = core.bigram(ta.value.toLowerCase().split("\n")); var ws = Object.keys(M.C).sort(); if (ws.indexOf(word) < 0) word = "<s>"; wsel.innerHTML = ""; wsel.append(LT.field("Word before", LT.select(ws, word, function () { word = this.value; next(); }, "Word before"))); next(); score(); }
    function next() { var c = M.C[word] || {}, t = M.tot(word); nt.innerHTML = ""; nt.append(LT.bars(Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(function (k) { return ["P(" + LT.esc(k) + " | " + LT.esc(word) + ")", M.p(word, k, sm.checked), "b2"]; }), { max: 1, fmt: function (v) { return F(v, 3); } }), LT.note("count(" + word + ", next) ÷ count(" + word + ") with count(" + word + ") = " + t + (sm.checked ? ", plus 1 on top and V = " + M.V + " below (Laplace)." : "."))); }
    function score() {
      var s = test.value.toLowerCase().trim(); pp.innerHTML = ""; if (!s) return;
      var r = M.ppl(s, sm.checked);
      pp.append(LT.table(["Bigram", "P(word | previous)"], r.steps.map(function (x) { return [LT.esc(x[0] + " → " + x[1]), x[2] === 0 ? '<span class="lt-badc">0 (never seen)</span>' : F(x[2], 4)]; })), LT.stats([["Perplexity", isFinite(r.ppl) ? F(r.ppl, 4) : "infinite (a probability is 0)"], ["V", M.V]]));
    }
    function generate(greedy) {
      var r = LT.rng(Math.floor(Math.random() * 1e6) + 1), w = "<s>", out = [];
      for (var i = 0; i < 12; i++) { var c = M.C[w]; if (!c) break; var ks = Object.keys(c).sort(function (a, b) { return c[b] - c[a] || (a < b ? -1 : 1); }), nx = ks[0]; if (!greedy) { var x = r() * M.tot(w); for (var j = 0; j < ks.length; j++) { x -= c[ks[j]]; if (x < 0) { nx = ks[j]; break; } } } if (nx === "</s>") break; out.push(nx); w = nx; }
      gen.textContent = out.join(" ") || "(nothing)";
    }
    ta.addEventListener("change", build); test.addEventListener("input", score); sm.addEventListener("change", function () { next(); score(); });
    el.append(LT.field("Corpus, one sentence per line", ta), h("label.lt-field", h("span", "Add-one (Laplace) smoothing"), sm), h("div.lt-split", h("div", wsel, nt), h("div", LT.field("Score a sentence", test), pp)),
      h("div.lt-acts", LT.btn("Generate: most likely word", function () { generate(true); }, "primary"), LT.btn("Generate: sample", function () { generate(false); })), gen);
    build();
  });

  /* ===== Lab 12: scaled dot-product attention ===== */
  function mat(s, rows) { var M = s.trim().split(/\n|;/).map(function (r) { return nums(r); }).filter(function (r) { return r.length; }); if (M.length !== rows) throw new Error("Each matrix needs one row per word (" + rows + ")."); if (M.some(function (r) { return r.length !== M[0].length || r.some(function (v) { return !isFinite(v); }); })) throw new Error("Every row must have the same number of numbers."); return M; }
  core.attn = function (Q, K, V, mask) {
    var d = K[0].length, S = Q.map(function (q, i) { return K.map(function (k, j) { return mask && j > i ? -Infinity : q.reduce(function (s, v, t) { return s + v * k[t]; }, 0) / Math.sqrt(d); }); });
    var W = S.map(softmax), O = W.map(function (w) { return V[0].map(function (_, c) { return w.reduce(function (s, a, j) { return s + a * V[j][c]; }, 0); }); });
    return { S: S, W: W, O: O };
  };
  LT.register("ai-attn", function (el, cfg) {
    var P = cfg.preset || {}, tk = LT.input((P.tokens || ["the", "animal", "was", "tired", "it"]).join(" "), { size: 30, label: "Words" });
    var area = function (v, l) { var t = h("textarea.lt-mono", { rows: 5, "aria-label": l }); t.value = v.map(function (r) { return r.join(" "); }).join("\n"); t.addEventListener("input", run); return t; };
    var q = area(P.Q || [[0, 0, 1], [0, 1, 0], [0, 0, 1], [1, 0, 0], [2, 0, 0]], "Q"), k = area(P.K || [[0, 0, 1], [2, 0, 0], [0, 0, 1], [0, 2, 0], [1, 0, 0]], "K"), v = area(P.V || [[0, 0, 0], [1, 0, 0], [0, 0, 0], [0, 1, 0], [0, 0, 1]], "V");
    var mask = h("input", { type: "checkbox", "aria-label": "Causal mask" }), err = LT.err(), heat = h("div"), det = h("div"), sel = 0;
    mask.addEventListener("change", run); tk.addEventListener("input", run);
    function run() {
      err.textContent = ""; heat.innerHTML = ""; det.innerHTML = "";
      try {
        var w = tk.value.trim().split(/\s+/), n = w.length, Q = mat(q.value, n), K = mat(k.value, n), V = mat(v.value, n);
        if (Q[0].length !== K[0].length) throw new Error("Q and K rows must have the same length (d_k).");
        var R = core.attn(Q, K, V, mask.checked); sel = Math.min(sel, n - 1);
        var t = h("table.lt-tbl.ai-heat", h("thead", h("tr", h("th", "query ↓ key →"), w.map(function (x) { return h("th", x); }))), h("tbody", R.W.map(function (row, i) {
          return h("tr", { class: i === sel ? "hi" : null, onclick: function () { sel = i; run(); }, style: { cursor: "pointer" } }, h("th", w[i]), row.map(function (a) { return h("td", { style: { background: "color-mix(in srgb, var(--accent) " + Math.round(a * 85) + "%, transparent)" } }, F(a, 2)); }));
        })));
        heat.append(h("div.lt-tw", t), LT.note("Each row is one word's attention over all the words and sums to 1. Click a row to see its sums."));
        var s = R.S[sel];
        det.append(LT.table(["key", "q·k / √" + K[0].length, "softmax weight"], w.map(function (x, j) { return [x, isFinite(s[j]) ? F(s[j], 3) : "masked (−∞)", F(R.W[sel][j], 3)]; }), { caption: "Row for \"" + w[sel] + "\"" }),
          LT.stats([["Output for \"" + w[sel] + "\" = weights × V", "[" + R.O[sel].map(function (x) { return F(x, 3); }).join(", ") + "]"]]));
      } catch (e) { err.textContent = e.message; }
    }
    el.append(LT.field("Words", tk), h("div.lt-row", LT.field("Q (one row per word)", q), LT.field("K", k), LT.field("V", v)), h("label.lt-field", h("span", "Causal mask: a word may only look back (decoder style)"), mask), err, h("div.lt-split", heat, det));
    run();
  });
  /* ===== Lab 13: convolution filter playground ===== */
  var KERN = { Identity: [0, 0, 0, 0, 1, 0, 0, 0, 0], "Box blur": [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9], "Gaussian blur": [1 / 16, 2 / 16, 1 / 16, 2 / 16, 4 / 16, 2 / 16, 1 / 16, 2 / 16, 1 / 16], Sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0], "Sobel x": [-1, 0, 1, -2, 0, 2, -1, 0, 1], "Sobel y": [-1, -2, -1, 0, 0, 0, 1, 2, 1], Laplacian: [0, 1, 0, 1, -4, 1, 0, 1, 0] };
  core.conv = function (img, N, k, pad) { var o = [], M = pad ? N : N - 2, off = pad ? 1 : 0; for (var r = 0; r < M; r++) for (var c = 0; c < M; c++) { var s = 0; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var rr = r + i - off, cc = c + j - off; s += (rr < 0 || cc < 0 || rr >= N || cc >= N ? 0 : img[rr * N + cc]) * k[i * 3 + j]; } o.push(s); } return { o: o, M: M }; };
  LT.register("ai-conv", function (el, cfg) {
    var N = 10, img = [], brush = 255, sel = -1, R;
    function pre(kind) { img = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) img.push(kind === "square" ? (r >= 3 && r <= 6 && c >= 3 && c <= 6 ? 255 : 0) : kind === "edge" ? (c >= 5 ? 220 : 30) : kind === "line" ? (r === c ? 255 : 0) : kind === "noise" ? Math.round(LT.rng(r * 17 + c + 3)() * 255) : kind === "ramp" ? Math.round(c * 255 / (N - 1)) : 0); draw(); }
    var kin = []; for (var i = 0; i < 9; i++) { kin.push(LT.input("0", { size: 4, label: "Kernel cell " + (i + 1) })); kin[i].addEventListener("input", draw); }
    var ks = LT.select(Object.keys(KERN), cfg.kernel || "Sobel x", function () { setK(KERN[ks.value]); }, "Kernel"), pad = h("input", { type: "checkbox", "aria-label": "Zero padding" }), absC = h("input", { type: "checkbox", checked: true, "aria-label": "Absolute value" });
    var bS = LT.select([["255", "Paint white (255)"], ["128", "Paint grey (128)"], ["0", "Paint black (0)"]], "255", function () { brush = +bS.value; }, "Brush");
    var inG = h("div.ai-px", { style: { "grid-template-columns": "repeat(" + N + ", 24px)" } }), outG = h("div.ai-px"), calc = h("div"), hist = h("div"), err = LT.err(), down = false;
    pad.addEventListener("change", draw); absC.addEventListener("change", draw);
    function setK(k) { k.forEach(function (v, i) { kin[i].value = String(+v.toFixed(4)); }); draw(); }
    function px(v) { var g = Math.round(Math.max(0, Math.min(255, v))); return { background: "rgb(" + g + "," + g + "," + g + ")", color: g > 128 ? "#000" : "#fff" }; }
    inG.addEventListener("pointerdown", function (e) { down = true; if (inG.releasePointerCapture && e.pointerId != null) try { inG.releasePointerCapture(e.pointerId); } catch (x) {} paint(e.target); e.preventDefault(); });
    inG.addEventListener("pointermove", function (e) { if (down) paint(document.elementFromPoint ? document.elementFromPoint(e.clientX, e.clientY) : null); });
    document.addEventListener("pointerup", function () { down = false; });
    function paint(t) { if (!t || !inG.contains(t) || t.dataset.i == null) return; img[+t.dataset.i] = brush; draw(); }
    function hst(a) { var b = [0, 0, 0, 0, 0, 0, 0, 0]; a.forEach(function (v) { b[Math.min(7, Math.floor(Math.max(0, Math.min(255, v)) / 32))]++; }); return b; }
    function draw() {
      err.textContent = ""; var k = kin.map(function (x) { return parseFloat(x.value); });
      if (k.some(function (v) { return !isFinite(v); })) { err.textContent = "Every kernel cell needs a number."; return; }
      R = core.conv(img, N, k, pad.checked); var show = R.o.map(function (v) { return absC.checked ? Math.abs(v) : v; });
      inG.innerHTML = ""; img.forEach(function (v, i) { inG.append(h("i", { "data-i": i, style: px(v) }, String(v))); });
      outG.style.gridTemplateColumns = "repeat(" + R.M + ", 24px)"; outG.innerHTML = "";
      show.forEach(function (v, i) { outG.append(h("i" + (i === sel ? ".sel" : ""), { style: px(v), onclick: function () { sel = i; draw(); } }, String(Math.round(R.o[i])))); });
      calc.innerHTML = "";
      if (sel >= 0 && sel < R.o.length) { var r = Math.floor(sel / R.M), c = sel % R.M, off = pad.checked ? 1 : 0, terms = []; for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) { var rr = r + a - off, cc = c + b - off, v = rr < 0 || cc < 0 || rr >= N || cc >= N ? 0 : img[rr * N + cc]; terms.push(v + "×" + F(k[a * 3 + b], 3)); } calc.append(LT.out()); calc.firstChild.textContent = "Output (" + r + ", " + c + ") = " + terms.join(" + ") + "\n= " + F(R.o[sel], 4) + (absC.checked && R.o[sel] < 0 ? "  (shown as " + F(-R.o[sel], 4) + ")" : "") + (R.o[sel] > 255 || R.o[sel] < 0 ? "  (clipped to 0..255 for display)" : ""); }
      else calc.append(LT.note("Click an output pixel to see its weighted sum."));
      hist.innerHTML = ""; var hi = hst(img), ho = hst(show), lb = ["0-31", "32-63", "64-95", "96-127", "128-159", "160-191", "192-223", "224-255"];
      hist.append(h("div.lt-split", h("div", h("b", "Input histogram"), LT.bars(hi.map(function (v, i) { return [lb[i], v]; }), { fmt: String })), h("div", h("b", "Output histogram"), LT.bars(ho.map(function (v, i) { return [lb[i], v, "b2"]; }), { fmt: String }))));
    }
    el.append(LT.row(LT.field("Brush", bS), LT.field("Kernel", ks), h("label.lt-field", h("span", "Zero padding (same size)"), pad), h("label.lt-field", h("span", "Show absolute values"), absC)),
      presetRow([["Square"], ["Edge"], ["Diagonal"], ["Ramp"], ["Noise"], ["Blank"]], function (p) { pre({ Square: "square", Edge: "edge", Diagonal: "line", Ramp: "ramp", Noise: "noise", Blank: "" }[p[0]]); }),
      h("div.lt-split", h("div", h("b", "Image (drag to paint)"), h("div.lt-tw", inG)), h("div", h("b", "Kernel"), h("div", { style: { display: "grid", "grid-template-columns": "repeat(3, 4.2rem)", gap: "4px" } }, kin), h("b", "Output"), h("div.lt-tw", outG))), err, calc, hist,
      LT.note("The kernel is laid over each 3 × 3 patch without flipping, as OpenCV's filter2D and CNN layers do."));
    pre(cfg.image || "square"); setK(KERN[ks.value]);
  });

  /* ===== Lab 13: intersection over union ===== */
  core.iou = function (A, B) { var xa = Math.max(A[0], B[0]), ya = Math.max(A[1], B[1]), xb = Math.min(A[2], B[2]), yb = Math.min(A[3], B[3]), it = Math.max(0, xb - xa) * Math.max(0, yb - ya), aa = (A[2] - A[0]) * (A[3] - A[1]), ab = (B[2] - B[0]) * (B[3] - B[1]); return { inter: it, union: aa + ab - it, iou: aa + ab - it > 0 ? it / (aa + ab - it) : 0, box: it ? [xa, ya, xb, yb] : null }; };
  LT.register("ai-iou", function (el, cfg) {
    var ps = cfg.presets || [{ name: "Step 9", a: [50, 50, 150, 150], b: [80, 70, 170, 160] }], A = LT.input("", { size: 18, label: "Box A" }), B = LT.input("", { size: 18, label: "Box B" }), th = 0.5, err = LT.err(), pic = h("div"), st = h("div");
    function load(p) { A.value = p.a.join(", "); B.value = p.b.join(", "); run(); }
    function run() {
      err.textContent = ""; pic.innerHTML = ""; st.innerHTML = "";
      var a = nums(A.value), b = nums(B.value);
      if (a.length !== 4 || b.length !== 4 || a.concat(b).some(function (v) { return !isFinite(v); })) { err.textContent = "Each box is four numbers: x1, y1, x2, y2."; return; }
      if (a[2] <= a[0] || a[3] <= a[1] || b[2] <= b[0] || b[3] <= b[1]) { err.textContent = "x2 must be bigger than x1 and y2 bigger than y1 (top-left, then bottom-right)."; return; }
      var r = core.iou(a, b), mx = Math.max(250, a[2], b[2], a[3], b[3]) + 10, svg = LT.svg("svg", { viewBox: "0 0 " + mx + " " + mx, class: "lt-svgbox", style: "max-width:300px" });
      var rect = function (q, cls, extra) { var e = LT.svg("rect", Object.assign({ x: q[0], y: q[1], width: q[2] - q[0], height: q[3] - q[1], class: cls, "fill-opacity": 0.15, "stroke-width": 2 }, extra || {})); svg.appendChild(e); };
      rect(a, "ai-c0"); rect(b, "ai-c2"); if (r.box) rect(r.box, "ai-c1", { "fill-opacity": 0.55 });
      svg.appendChild(LT.svg("text", { x: a[0] + 4, y: a[1] + 14 }, "A")); svg.appendChild(LT.svg("text", { x: b[2] - 14, y: b[3] - 6 }, "B"));
      pic.append(svg);
      st.append(LT.stats([["Overlap area", F(r.inter, 6)], ["Union area", F(r.union, 6)], ["IoU", F(r.iou, 3)]]), LT.note(r.iou >= th ? "IoU ≥ " + th + ": counted as a correct detection." : "IoU below " + th + ": a detector would count this as a miss."));
    }
    [A, B].forEach(function (x) { x.addEventListener("input", run); });
    el.append(presetRow(ps, load), LT.row(LT.field("Box A: x1, y1, x2, y2", A), LT.field("Box B: x1, y1, x2, y2", B)), LT.slider("Threshold", 0.1, 0.9, 0.05, th, function (v) { th = v; run(); }), err, h("div.lt-split", pic, st), LT.note("Image coordinates: y grows downwards, so (x1, y1) is the top-left corner."));
    load(ps[0]);
  });

  /* ===== Labs 13 and 15: prompt builder ===== */
  LT.register("ai-prompt", function (el, cfg) {
    var P = cfg.preset || {}, mode = cfg.mode || "plain", f = {};
    var spec = [["role", "Role (who the model should be)", 1], ["task", "Task (what to do)", 2], ["context", "Context (the input or background)", 3], ["examples", "Examples, one per line as input => output", 3], ["format", "Output format", 1], ["rules", "Rules and limits", 2]];
    var form = h("div"), out = h("pre.ai-code", { style: { "white-space": "pre-wrap" } }), chk = h("div");
    spec.forEach(function (s) { var t = s[2] > 1 ? h("textarea", { rows: s[2], "aria-label": s[1] }) : LT.input("", { size: 40, label: s[1], mono: false }); t.value = P[s[0]] || ""; t.addEventListener("input", run); f[s[0]] = t; form.append(LT.field(s[1], t)); });
    var VERBS = /\b(write|summari[sz]e|classify|translate|list|explain|extract|generate|answer|rewrite|draft|compare|give|create|label|decide|correct|convert|describe|suggest)\b/i;
    function run() {
      var v = {}; spec.forEach(function (s) { v[s[0]] = f[s[0]].value.trim(); });
      var ex = v.examples ? v.examples.split("\n").filter(function (l) { return l.indexOf("=>") > 0; }) : [];
      var checks = [["A role is given", !!v.role], ["The task starts from a clear action verb", VERBS.test(v.task)], ["The task is specific (8 words or more)", v.task.split(/\s+/).filter(Boolean).length >= 8], ["Context or input is supplied", v.context.split(/\s+/).filter(Boolean).length >= 4], ["The output format is stated", !!v.format], ["Rules or limits are stated", !!v.rules], ["Worked examples are included (few-shot)", ex.length > 0]];
      var exText = ex.map(function (l) { var p = l.split("=>"); return "Input: " + p[0].trim() + "\nOutput: " + p.slice(1).join("=>").trim(); }).join("\n\n");
      if (mode === "system") {
        var sys = [v.role, v.rules, v.format ? "Format: " + v.format : ""].filter(Boolean).join("\n"), usr = [v.task, exText ? "Examples:\n" + exText : "", v.context ? "Text:\n" + v.context : ""].filter(Boolean).join("\n\n");
        out.textContent = JSON.stringify([{ role: "system", content: sys }, { role: "user", content: usr }], null, 2);
      } else out.textContent = [v.role ? "You are " + v.role.replace(/^you are /i, "") + "." : "", v.task, v.rules, v.format ? "Answer format: " + v.format : "", exText ? "Examples:\n" + exText : "", v.context ? "Input:\n" + v.context : "", ex.length ? "Output:" : ""].filter(Boolean).join("\n\n").replace(/\.\./g, ".");
      var sc = checks.filter(function (c) { return c[1]; }).length;
      chk.innerHTML = ""; chk.append(LT.stats([["Prompt checklist", sc + " of " + checks.length], ["Style", ex.length ? "few-shot (" + ex.length + " example" + (ex.length > 1 ? "s" : "") + ")" : "zero-shot"], ["Rough length", Math.ceil(out.textContent.length / 4) + " tokens"]]),
        h("div", checks.map(function (c) { return h("span.lt-pill." + (c[1] ? "ok" : "bad"), (c[1] ? "✔ " : "✘ ") + c[0]); })));
    }
    el.append(h("div.lt-split", form, h("div", chk, h("b", mode === "system" ? "Messages sent to the model" : "The assembled prompt"), out)), LT.note("The checklist is a teaching aid: it checks that each part is present, not that the wording is good."));
    run();
  });
  /* ===== Lab 14: a tool-using agent, step by step ===== */
  var ROOMS = { "ai": "Lab 3", "data science": "Lab 2", "programming": "Lab 1" };
  var TOOLS = {
    add_numbers: { d: "Add two numbers", p: { a: "number", b: "number" }, kw: ["add", "plus", "sum", "total"], f: function (a) { return a.a + a.b; } },
    multiply_numbers: { d: "Multiply two numbers", p: { a: "number", b: "number" }, kw: ["multiply", "times", "product"], f: function (a) { return a.a * a.b; } },
    get_course_room: { d: "Find the room of a course", p: { course: "string" }, kw: ["room", "where", "lab", "course"], f: function (a) { return ROOMS[String(a.course).toLowerCase()] || "Room not found"; } },
    convert_temperature: { d: "Convert a temperature to C or F", p: { value: "number", to: "string" }, kw: ["temperature", "celsius", "fahrenheit", "degrees", "convert"], f: function (a) { var t = String(a.to).toUpperCase(); if (t !== "C" && t !== "F") throw new Error('"to" must be "C" or "F"'); return +(t === "F" ? a.value * 9 / 5 + 32 : (a.value - 32) * 5 / 9).toFixed(2); } }
  };
  core.plan = function (req) {
    var t = req.toLowerCase(), n = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), calls = [], has = function (ws) { return ws.some(function (w) { return new RegExp("\\b" + w).test(t); }); };
    if (has(["add", "plus", "sum"]) && n.length >= 2) { calls.push({ name: "add_numbers", arguments: { a: n[0], b: n[1] } }); if (has(["multiply", "times"]) && n.length >= 3) calls.push({ name: "multiply_numbers", arguments: { a: "$previous", b: n[2] } }); }
    else if (has(["multiply", "times", "product"]) && n.length >= 2) calls.push({ name: "multiply_numbers", arguments: { a: n[0], b: n[1] } });
    else if (has(["celsius", "fahrenheit", "temperature", "degrees"]) && n.length >= 1) { var to = /\b(to|in|into)\s+(f\b|fahrenheit)/.test(t) ? "F" : /\b(to|in|into)\s+(c\b|celsius)/.test(t) ? "C" : /celsius/.test(t) ? "F" : "C"; calls.push({ name: "convert_temperature", arguments: { value: n[0], to: to } }); }
    else if (/\broom\b/.test(t)) { var c = Object.keys(ROOMS).filter(function (k) { return new RegExp("\\b" + k + "\\b").test(t); })[0]; if (c) calls.push({ name: "get_course_room", arguments: { course: c === "ai" ? "AI" : c.replace(/\b\w/g, function (x) { return x.toUpperCase(); }) } }); }
    return calls;
  };
  core.callTool = function (call, prev) {
    var s = TOOLS[call && call.name]; if (!s) throw new Error("Unknown tool: " + (call && call.name));
    var args = {}, given = call.arguments || {};
    Object.keys(given).forEach(function (k) { args[k] = given[k] === "$previous" ? prev : given[k]; });
    Object.keys(s.p).forEach(function (k) { if (!(k in args)) throw new Error("Missing argument \"" + k + "\" for " + call.name); if (s.p[k] === "number" && typeof args[k] !== "number") throw new Error("Argument \"" + k + "\" must be a number"); if (s.p[k] === "string" && typeof args[k] !== "string") throw new Error("Argument \"" + k + "\" must be a string"); });
    Object.keys(args).forEach(function (k) { if (!(k in s.p)) throw new Error("Unexpected argument \"" + k + "\" for " + call.name); });
    return s.f(args);
  };
  LT.register("ai-agent", function (el, cfg) {
    var req = LT.input(cfg.req || "Add 3 and 4, then multiply the result by 5", { size: 44, label: "Request", mono: false }), view = h("div"), expl = h("div.lt-explain"), frames = [];
    var own = h("textarea.lt-mono", { rows: 3, "aria-label": "Your function call" }); own.value = '{"name": "add_numbers", "arguments": {"a": 15, "b": 27}}'; var ownOut = LT.out();
    var pl = LT.player({ frames: 1, ms: 1200, render: function (i) { var f = frames[i]; if (!f) return; view.innerHTML = ""; view.append(h("div.lt-pill.on", f.stage), f.body); expl.textContent = f.note; } });
    function run() {
      frames = []; var r = req.value.trim(), lw = r.toLowerCase();
      frames.push({ stage: "1. Request", body: LT.out(), note: "The user asks: " + r });
      frames[0].body.textContent = r;
      var sc = Object.keys(TOOLS).map(function (k) { var m = TOOLS[k].kw.filter(function (w) { return lw.indexOf(w) >= 0; }); return [k, m.length, m.join(", ") || "none"]; });
      frames.push({ stage: "2. Think: which tool fits?", body: LT.table(["Tool", "Description", "Matching words"], sc.map(function (s) { return [s[0], TOOLS[s[0]].d, s[2]]; }), { hi: function (i, row) { return sc[i][1] > 0; } }), note: "The agent compares the request with each tool's description." });
      var calls = core.plan(r), prev = null;
      if (!calls.length) { var nb = LT.out(); nb.textContent = "Sorry, I have no tool for that request."; frames.push({ stage: "3. Answer", body: nb, note: "No tool fits (or the numbers or course are missing), so the agent says so instead of guessing." }); }
      calls.forEach(function (c, k) {
        var js = LT.out(); js.textContent = JSON.stringify(c, null, 1);
        frames.push({ stage: (3 + 2 * k) + ". Act: function call", body: js, note: "The model writes the call as JSON: a tool name and its arguments" + (c.arguments.a === "$previous" ? "; \"$previous\" means the result of the last step." : ".") });
        var ob = LT.out(); try { prev = core.callTool(c, prev); ob.textContent = c.name + "(" + JSON.stringify(c.arguments).replace("\"$previous\"", "previous") + ") → " + prev; } catch (e) { ob.textContent = "Error: " + e.message; }
        frames.push({ stage: (4 + 2 * k) + ". Observe", body: ob, note: "The program, not the model, checks the arguments, runs the function and passes the result back." });
      });
      if (calls.length) { var an = LT.out(); an.textContent = "Answer: " + prev; frames.push({ stage: (3 + 2 * calls.length) + ". Answer", body: an, note: "With the last observation in hand the agent replies to the user." }); }
      pl.reset(frames.length);
    }
    req.addEventListener("change", run);
    el.append(LT.row(LT.field("Request", req), LT.btn("Run the agent", run, "primary")),
      presetRow([["Add 100 and 1"], ["Multiply 6 by 9"], ["Add 3 and 4, then multiply the result by 5"], ["Which room is used for Data Science?"], ["Convert 37 celsius to fahrenheit"], ["What is the capital of France?"]], function (p) { req.value = p[0]; run(); }),
      pl.el, view, expl, h("h4", "Write a function call yourself"), LT.note("Tools: " + Object.keys(TOOLS).map(function (k) { return "<code>" + k + "(" + Object.keys(TOOLS[k].p).map(function (a) { return a + ": " + TOOLS[k].p[a]; }).join(", ") + ")</code>"; }).join(" ")), own,
      h("div.lt-acts", LT.btn("Validate and run", function () { try { var c = JSON.parse(own.value); ownOut.textContent = "Observation: " + core.callTool(c, null); } catch (e) { ownOut.textContent = (e instanceof SyntaxError ? "That is not valid JSON: " : "Rejected: ") + e.message; } })), ownOut);
    run();
  });

  /* ===== Lab 14: CLIP zero-shot scoring ===== */
  LT.register("ai-clip", function (el, cfg) {
    var dims = cfg.dims || ["animal", "furry", "vehicle", "outdoors"], imgs = cfg.images || { cat: [0.9, 0.8, 0.05, 0.3] }, img = imgs[Object.keys(imgs)[0]].slice(), scale = 100;
    var lab = h("textarea.lt-mono", { rows: 5, "aria-label": "Labels" }); lab.value = (cfg.labels || [["a photo of a cat", [0.9, 0.9, 0, 0.2]]]).map(function (l) { return l[0] + ": " + l[1].join(" "); }).join("\n");
    var sl = dims.map(function (d, i) { return LT.slider(d, 0, 1, 0.05, img[i], function (v) { img[i] = v; run(); }, function (v) { return v.toFixed(2); }); });
    var err = LT.err(), out = h("div");
    function unit(v) { var n = Math.sqrt(v.reduce(function (s, x) { return s + x * x; }, 0)); return n ? v.map(function (x) { return x / n; }) : v; }
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var L = lab.value.split("\n").filter(function (l) { return l.indexOf(":") > 0; }).map(function (l) { var p = l.split(":"); return [p[0].trim(), nums(p.slice(1).join(":"))]; });
      if (!L.length || L.some(function (l) { return l[1].length !== dims.length || l[1].some(function (v) { return !isFinite(v); }); })) { err.textContent = "Each label line is: text: then " + dims.length + " numbers."; return; }
      var iu = unit(img), c = L.map(function (l) { var t = unit(l[1]); return t.reduce(function (s, v, i) { return s + v * iu[i]; }, 0); }), p = softmax(c.map(function (x) { return x * scale; })), b = p.indexOf(Math.max.apply(null, p));
      out.append(LT.table(["Label", "Cosine", "× scale", "Probability"], L.map(function (l, i) { return [l[0], F(c[i], 3), F(c[i] * scale, 3), F(p[i], 4)]; }), { hi: function (i) { return i === b; } }), LT.bars(L.map(function (l, i) { return [l[0], p[i], i === b ? "b2" : ""]; }), { max: 1, fmt: function (v) { return F(v * 100, 3) + "%"; } }), LT.note("Prediction: <b>" + LT.esc(L[b][0]) + "</b>. Lower the scale to see how softmax spreads the probability when the cosines are close."));
    }
    lab.addEventListener("input", run);
    el.append(presetRow(Object.keys(imgs).map(function (k) { return [k]; }), function (p) { img = imgs[p[0]].slice(); sl.forEach(function (s, i) { s.set(img[i]); }); run(); }), h("div.lt-split", h("div", h("b", "Image embedding (made-up, 4 numbers)"), sl, LT.slider("Logit scale", 1, 100, 1, scale, function (v) { scale = v; run(); })), h("div", LT.field("Labels: text: then the label's 4 numbers", lab))), err, out);
    run();
  });

  /* ===== Lab 15: temperature, top-k and top-p sampling ===== */
  core.sample = function (logits, T, k, p) {
    var pr = softmax(logits.map(function (z) { return z / T; })), idx = pr.map(function (v, i) { return i; }).sort(function (a, b) { return pr[b] - pr[a]; }), keep = {}, cum = 0;
    for (var r = 0; r < idx.length; r++) { if (r >= k) break; keep[idx[r]] = 1; cum += pr[idx[r]]; if (cum >= p - 1e-12) break; }
    var s = 0; pr.forEach(function (v, i) { if (keep[i]) s += v; });
    return { pt: pr, fin: pr.map(function (v, i) { return keep[i] ? v / s : 0; }) };
  };
  LT.register("ai-sample", function (el, cfg) {
    var toks = cfg.tokens || [["mat", 3.2], ["floor", 2.6], ["sofa", 2.1], ["bed", 1.8], ["roof", 1.2], ["table", 1.0], ["moon", -0.5], ["banana", -1.5]], T = 1, k = toks.length, p = 1, cnt = {}, draws = 0, rnd = LT.rng(5), last = "";
    var out = h("div"), drawOut = LT.out();
    function run() {
      var R = core.sample(toks.map(function (t) { return t[1]; }), T, k, p), ent = -R.fin.reduce(function (s, v) { return s + (v > 0 ? v * Math.log2(v) : 0); }, 0);
      out.innerHTML = ""; out.append(LT.table(["Next word", "Score (logit)", "softmax(score / T)", "After top-k and top-p", "Your draws"], toks.map(function (t, i) { return [t[0], t[1], F(R.pt[i], 3), R.fin[i] ? "<b>" + F(R.fin[i], 3) + "</b>" : '<span class="lt-badc">cut</span>', cnt[i] || 0]; })),
        LT.bars(toks.map(function (t, i) { return [t[0], R.fin[i], R.fin[i] ? "b2" : "b1"]; }), { max: 1, fmt: function (v) { return F(v * 100, 3) + "%"; } }), LT.stats([["Words that can be picked", R.fin.filter(Boolean).length], ["Uncertainty (entropy)", F(ent, 3) + " bits"], ["Draws", draws]]));
      drawOut.textContent = (cfg.prompt || "The cat sat on the") + " " + (last || "…");
      return R;
    }
    function draw(n) { var R = run(); for (var j = 0; j < n; j++) { var x = rnd(); for (var i = 0; i < toks.length; i++) { x -= R.fin[i]; if (x < 0) break; } i = Math.min(i, toks.length - 1); if (!R.fin[i]) i = R.fin.indexOf(Math.max.apply(null, R.fin)); cnt[i] = (cnt[i] || 0) + 1; draws++; last = toks[i][0]; } run(); }
    el.append(LT.slider("Temperature T", 0.1, 2.5, 0.05, T, function (v) { T = v; run(); }, function (v) { return v.toFixed(2); }), LT.slider("top-k", 1, toks.length, 1, k, function (v) { k = v; run(); }), LT.slider("top-p", 0.05, 1, 0.05, p, function (v) { p = v; run(); }, function (v) { return v.toFixed(2); }),
      drawOut, h("div.lt-acts", LT.btn("Pick one word", function () { draw(1); }, "primary"), LT.btn("Pick 200 words", function () { draw(200); }), LT.btn("Clear counts", function () { cnt = {}; draws = 0; last = ""; run(); })), out,
      LT.note("Low T sharpens the distribution (nearly always the top word); high T flattens it. top-k keeps the k most likely words; top-p keeps the smallest set whose probabilities add up to at least p."));
    run();
  });

  /* ===== Lab 15: chat memory and the context window ===== */
  LT.register("ai-chat", function (el, cfg) {
    var sys = h("textarea", { rows: 2, "aria-label": "System prompt" }); sys.value = cfg.system || "You are a helpful study assistant.";
    var turns = (cfg.turns || []).map(function (t) { return t.slice(); }), win = cfg.window || 120, msg = LT.input("", { size: 40, label: "New message", mono: false, ph: "Type a message" }), list = h("div"), js = h("pre.ai-code", { style: { "max-height": "14rem", overflow: "auto" } }), st = h("div");
    function tok(s) { return Math.ceil(s.length / 4) + 4; }
    function run() {
      var used = tok(sys.value), keep = []; for (var i = turns.length - 1; i >= 0; i--) { var t = tok(turns[i][1]); if (used + t > win) break; used += t; keep.unshift(i); }
      list.innerHTML = ""; list.append(h("p", h("span.lt-pill.on", "system"), " " + sys.value + " ", h("small", "(" + tok(sys.value) + " tokens, always kept)")));
      turns.forEach(function (t, i) { var on = keep.indexOf(i) >= 0; list.append(h("p", { style: { opacity: on ? 1 : 0.45, "text-decoration": on ? "none" : "line-through" } }, h("span.lt-pill" + (t[0] === "user" ? ".ok" : ""), t[0]), " " + t[1] + " ", h("small", "(" + tok(t[1]) + ")"))); });
      var msgs = [{ role: "system", content: sys.value }].concat(keep.map(function (i) { return { role: turns[i][0], content: turns[i][1] }; }));
      js.textContent = "ollama.chat(model=\"phi4-mini\", messages=" + JSON.stringify(msgs, null, 1) + ")";
      st.innerHTML = ""; st.append(LT.stats([["Tokens sent", used + " of " + win], ["Turns kept", keep.length + " of " + turns.length]]), turns.length > keep.length ? LT.note("The oldest turns no longer fit, so the model has forgotten them. Real apps also summarise old turns instead of dropping them.") : LT.note("Everything fits in the context window."));
    }
    function add(role) { var v = msg.value.trim(); if (!v) return; turns.push([role, v]); msg.value = ""; run(); }
    sys.addEventListener("input", run);
    el.append(LT.field("System prompt", sys), LT.slider("Context window (tokens)", 40, 400, 10, win, function (v) { win = v; run(); }), LT.row(LT.field("New message", msg), LT.btn("Add as user", function () { add("user"); }, "primary"), LT.btn("Add as assistant", function () { add("assistant"); }), LT.btn("Remove last turn", function () { turns.pop(); run(); })),
      st, list, h("b", "What the program sends"), js, LT.note("Token counts here are a rough estimate (about 4 characters per token plus a few for the role); a real tokenizer gives exact numbers."));
    run();
  });

  /* ===== Lab 16: chunking with overlap ===== */
  core.chunks = function (text, size, ov) {
    if (size <= 0) throw new Error("ValueError: chunk_size must be greater than 0");
    if (ov < 0 || ov >= size) throw new Error("ValueError: overlap must be between 0 and chunk_size - 1");
    var out = [], s = 0; while (s < text.length) { var e = Math.min(s + size, text.length), c = text.slice(s, e).trim(); if (c) out.push({ s: s, e: e, t: c }); if (e === text.length) break; s = e - ov; } return out;
  };
  LT.register("ai-chunk", function (el, cfg) {
    var ps = cfg.presets || [{ name: "Alphabet", text: "abcdefghijklmnopqrstuvwxyz", size: 10, ov: 3 }], ta = h("textarea", { rows: 4, "aria-label": "Text" }), size = 10, ov = 3, err = LT.err(), vis = h("div.ai-chunks"), tb = h("div"), st = h("div");
    var sS = LT.slider("chunk_size", 5, 600, 5, size, function (v) { size = v; run(); }), oS = LT.slider("overlap", 0, 300, 1, ov, function (v) { ov = v; run(); });
    function load(p) { ta.value = p.text; size = p.size; ov = p.ov; sS.set(size); oS.set(ov); run(); }
    function run() {
      err.textContent = ""; vis.innerHTML = ""; tb.innerHTML = ""; st.innerHTML = "";
      var t = ta.value, C; try { C = core.chunks(t, size, ov); } catch (e) { err.textContent = e.message + (ov >= size ? ". With overlap ≥ chunk_size, start would never move forward." : ""); return; }
      var cov = []; for (var i = 0; i < t.length; i++) cov.push([]); C.forEach(function (c, k) { for (var j = c.s; j < c.e; j++) cov[j].push(k); });
      var cls = function (j) { return cov[j].length > 1 ? "ov" : cov[j].length ? "k" + (cov[j][0] % 2) : ""; }, run0 = 0;
      for (var j = 1; j <= t.length; j++) if (j === t.length || cls(j) !== cls(run0)) { vis.append(h("span" + (cls(run0) ? "." + cls(run0) : ""), t.slice(run0, j))); run0 = j; }
      st.append(LT.stats([["Characters", t.length], ["Chunks", C.length], ["Lengths", C.map(function (c) { return c.t.length; }).join(", ")]]));
      tb.append(LT.table(["#", "start", "end", "text"], C.map(function (c, k) { return [k + 1, c.s, c.e, LT.esc(c.t.length > 80 ? c.t.slice(0, 77) + "..." : c.t)]; })));
    }
    ta.addEventListener("input", run);
    el.append(presetRow(ps, load), LT.field("Text", ta), sS, oS, err, st, vis, LT.note("Chunks alternate in two shades; underlined red characters belong to two chunks (the overlap)."), tb);
    load(ps[0]);
  });

  /* ===== Lab 16: keyword (BM25) retrieval and the RAG prompt ===== */
  function terms(s) { return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(function (w) { return w && STOP.indexOf(w) < 0; }).map(core.stem); }
  core.bm25 = function (docs, q, k1, b) {
    var T = docs.map(terms), N = T.length, avg = T.reduce(function (s, t) { return s + t.length; }, 0) / (N || 1), qt = terms(q).filter(function (w, i, a) { return a.indexOf(w) === i; });
    return T.map(function (t, i) { var sc = 0, hit = []; qt.forEach(function (w) { var tf = t.filter(function (x) { return x === w; }).length; if (!tf) return; var df = T.filter(function (u) { return u.indexOf(w) >= 0; }).length, idf = Math.log((N - df + 0.5) / (df + 0.5) + 1); sc += idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * t.length / avg)); hit.push(w); }); return { i: i, score: sc, hit: hit }; });
  };
  LT.register("ai-rag", function (el, cfg) {
    var docs = cfg.docs || [], chunks = []; docs.forEach(function (d) { d.text.split(/(?<=\.)\s+/).forEach(function (s, k) { if (s.trim()) chunks.push({ src: d.name + " #" + (k + 1), t: s.trim() }); }); });
    var q = LT.input(cfg.q || "How do I reset the router?", { size: 40, label: "Question", mono: false }), topk = 2, minS = 1, tb = h("div"), pr = h("pre.ai-code", { style: { "white-space": "pre-wrap" } });
    function run() {
      var R = core.bm25(chunks.map(function (c) { return c.t; }), q.value, 1.5, 0.75).sort(function (a, b) { return b.score - a.score || a.i - b.i; }), top = R.filter(function (r, k) { return k < topk && r.score >= minS; });
      tb.innerHTML = ""; tb.append(LT.table(["Rank", "Chunk", "Source", "Matched terms", "BM25"], R.slice(0, 8).map(function (r, k) { return [k + 1, LT.esc(chunks[r.i].t), chunks[r.i].src, r.hit.join(", ") || "-", F(r.score, 3)]; }), { hi: function (k) { return k < top.length; } }));
      pr.textContent = top.length ? "Answer the question using only the context below. If the answer is not in the context, say that you do not know.\n\nContext:\n" + top.map(function (r) { return "[" + chunks[r.i].src + "] " + chunks[r.i].t; }).join("\n") + "\n\nQuestion: " + q.value.trim() : "No chunk scored " + minS + " or more, so nothing is sent to the model.\nReply to the user: I could not find this in your documents.";
    }
    q.addEventListener("input", run);
    el.append(LT.row(LT.field("Question", q)), presetRow([["How do I reset the router?"], ["What is overfitting?"], ["Compare decision trees and KNN"], ["Why is my internet light red?"], ["Who won the cricket match?"], ["How can I fix an overfitted model?"]], function (p) { q.value = p[0]; run(); }),
      LT.slider("Chunks to retrieve (top k)", 1, 5, 1, topk, function (v) { topk = v; run(); }), LT.slider("Minimum score", 0, 4, 0.1, minS, function (v) { minS = v; run(); }, function (v) { return v.toFixed(1); }), tb, h("b", "Prompt sent to the chat model"), pr,
      LT.note("This is keyword retrieval: words are lower-cased, stop words dropped and stems compared, then BM25 rewards rare words that appear often in a short chunk. Embeddings, as in the lab, can also match words with the same meaning, like \"restart\" and \"reset\"."));
    run();
  });
})();
