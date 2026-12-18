/* dsanim.js: animated, hand-drawn style diagrams for the Data Science labs, and lazy Plotly / Bokeh figures.
   Original code for amjad26.github.io (Muhammad Amjad Raza). Licensed with the site under CC BY-NC-ND 4.0.
   Markup: <div class="dsanim" data-kind="kmeans" data-spec='{...}'></div>   and   <div class="ds-plot" data-lib="plotly" data-src="../assets/data/ds/x.json"></div> */
(function () {
  "use strict";
  if (window.DSA) return;
  var NS = "http://www.w3.org/2000/svg";
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HAND = "'Segoe Print','Bradley Hand','Chalkboard SE','Comic Neue','Atkinson',system-ui,sans-serif";

  var css = [
    ".dsanim-fig{margin:1.25rem 0;}",
    ".dsanim-fig figcaption{font-size:.92rem;opacity:.8;margin-top:.4rem}",
    ".dsanim{position:relative;border:1.5px dashed var(--line);border-radius:14px;padding:.6rem .6rem .5rem;background:var(--ink-2,transparent);color:var(--paper)}",
    ".dsanim svg.da{display:block;width:100%;height:auto;overflow:visible;font-family:var(--sans);color:var(--paper)}",
    ".dsanim svg.da text{fill:currentColor;stroke:none;dominant-baseline:middle}",
    ".dsanim svg.da .hand{font-family:" + HAND + "}",
    ".dsanim svg.da .mono{font-family:var(--mono)}",
    ".dsanim svg.da .ink{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    ".dsanim svg.da .thin{stroke-width:1.1;opacity:.55}",
    ".dsanim svg.da .dash{stroke-dasharray:6 5}",
    ".dsanim svg.da .dim{opacity:.22}",
    ".dsanim svg.da .gone{opacity:0}",
    ".dsanim svg.da .mv{transition:transform .75s cubic-bezier(.4,.1,.2,1),opacity .5s ease,fill .5s ease,stroke .5s ease,fill-opacity .5s ease}",
    ".dsanim svg.da.noanim .mv{transition:none!important}",
    ".dsanim svg.da .p0{fill:currentColor;fill-opacity:.05;stroke:currentColor;stroke-opacity:.55}",
    ".dsanim svg.da .p1{fill:var(--teal);fill-opacity:.22;stroke:var(--teal)}",
    ".dsanim svg.da .p2{fill:var(--rose);fill-opacity:.22;stroke:var(--rose)}",
    ".dsanim svg.da .p3{fill:var(--violet);fill-opacity:.24;stroke:var(--violet)}",
    ".dsanim svg.da .p4{fill:var(--accent);fill-opacity:.25;stroke:var(--accent)}",
    ".dsanim svg.da .s1{fill:var(--teal);stroke:var(--teal)}",
    ".dsanim svg.da .s2{fill:var(--rose);stroke:var(--rose)}",
    ".dsanim svg.da .s3{fill:var(--violet);stroke:var(--violet)}",
    ".dsanim svg.da .s4{fill:var(--accent);stroke:var(--accent)}",
    ".dsanim svg.da .s0{fill:currentColor;stroke:currentColor;fill-opacity:.55}",
    ".dsanim svg.da path.p1,.dsanim svg.da path.p2,.dsanim svg.da path.p3,.dsanim svg.da path.p4,.dsanim svg.da path.p0{stroke-width:1.6;stroke-linejoin:round}",
    ".dsanim svg.da .hl{stroke:var(--accent)!important;stroke-width:3!important;stroke-opacity:1!important}",
    ".dsanim svg.da .strk1{stroke:var(--teal)}.dsanim svg.da .strk2{stroke:var(--rose)}.dsanim svg.da .strk3{stroke:var(--violet)}.dsanim svg.da .strk4{stroke:var(--accent)}",
    ".dsanim svg.da .t1{fill:var(--teal)!important}.dsanim svg.da .t2{fill:var(--rose)!important}.dsanim svg.da .t3{fill:var(--violet)!important}.dsanim svg.da .t4{fill:var(--accent)!important}",
    ".dsanim svg.da .flow{stroke-dasharray:5 6;animation:da-flow 1s linear infinite}",
    "@keyframes da-flow{to{stroke-dashoffset:-22}}",
    ".dsanim svg.da .pulse{animation:da-pulse 1.2s ease-in-out infinite}",
    "@keyframes da-pulse{50%{opacity:.35}}",
    "@media (prefers-reduced-motion: reduce){.dsanim svg.da .flow,.dsanim svg.da .pulse{animation:none}}",
    ".da-cap{min-height:2.9em;margin:.45rem .2rem .2rem;font-size:.98rem;line-height:1.4}",
    ".da-cap b{color:var(--accent)}",
    ".da-bar{display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;margin:.25rem .1rem 0}",
    ".da-bar button{font:inherit;font-size:.9rem;min-width:2.4rem;height:2.2rem;padding:0 .7rem;border-radius:999px;border:1.5px solid var(--line);background:transparent;color:var(--paper);cursor:pointer}",
    ".da-bar button:hover,.da-bar button:focus-visible{border-color:var(--accent);color:var(--accent)}",
    ".da-bar button.on{background:var(--accent);border-color:var(--accent);color:var(--ink)}",
    ".da-bar .da-n{font-family:var(--mono);font-size:.85rem;opacity:.75;margin-left:auto}",
    ".da-prog{height:3px;background:var(--line);border-radius:2px;margin:.4rem .1rem 0;overflow:hidden}",
    ".da-prog i{display:block;height:100%;width:0;background:var(--accent);transition:width .4s ease}",
    ".da-title{display:flex;align-items:center;gap:.5rem;margin:.1rem .2rem .35rem;font-family:" + HAND + ";font-size:1.05rem}",
    ".da-title i{width:.8rem;height:1.5rem;border-radius:.3rem;background:var(--violet);opacity:.7}",
    ".ds-plot{border:1.5px dashed var(--line);border-radius:14px;padding:.5rem;margin:1rem 0;min-height:340px;background:#fff;color:#222;overflow:auto}",
    ".ds-plot .ds-plot-wait{font-size:.95rem;opacity:.7;padding:1rem}"
  ].join("\n");

  function addCss() {
    if (document.getElementById("dsanim-css")) return;
    var st = document.createElement("style");
    st.id = "dsanim-css";
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- small helpers ---------- */
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s >>> 0) / 4294967296; };
  }
  function fmt(x, d) {
    if (d === undefined) d = 2;
    var v = Number(x).toFixed(d);
    if (d > 0) v = v.replace(/\.?0+$/, "");
    if (v === "-0") v = "0";
    return v;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function Api(svg, seed) {
    this.svg = svg;
    this.r = rng(seed || 7);
    this.jit = 1.2;
    this.timers = [];
  }
  var P = Api.prototype;
  P.el = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    (parent || this.svg).appendChild(e);
    return e;
  };
  P.g = function (cls, parent) { return this.el("g", cls ? { "class": cls } : null, parent); };
  P.j = function (v) { return v + (this.r() - 0.5) * 2 * this.jit; };
  /* a slightly wobbly line between two points, so drawings look hand made */
  P.wob = function (x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / L, ny = dx / L, b = Math.min(2.2, L / 40) * (this.r() - 0.5) * 2;
    var mx = x1 + dx * 0.5 + nx * b, my = y1 + dy * 0.5 + ny * b;
    return "M" + fmt(this.j(x1), 1) + " " + fmt(this.j(y1), 1) + " Q" + fmt(mx, 1) + " " + fmt(my, 1) + " " + fmt(this.j(x2), 1) + " " + fmt(this.j(y2), 1);
  };
  P.rrect = function (x, y, w, h, r) {
    r = Math.min(r === undefined ? 8 : r, w / 2, h / 2);
    var j = this.j.bind(this), d = "";
    d += "M" + fmt(j(x + r), 1) + " " + fmt(j(y), 1);
    d += " L" + fmt(j(x + w - r), 1) + " " + fmt(j(y), 1) + " Q" + fmt(x + w, 1) + " " + fmt(y, 1) + " " + fmt(j(x + w), 1) + " " + fmt(j(y + r), 1);
    d += " L" + fmt(j(x + w), 1) + " " + fmt(j(y + h - r), 1) + " Q" + fmt(x + w, 1) + " " + fmt(y + h, 1) + " " + fmt(j(x + w - r), 1) + " " + fmt(j(y + h), 1);
    d += " L" + fmt(j(x + r), 1) + " " + fmt(j(y + h), 1) + " Q" + fmt(x, 1) + " " + fmt(y + h, 1) + " " + fmt(j(x), 1) + " " + fmt(j(y + h - r), 1);
    d += " L" + fmt(j(x), 1) + " " + fmt(j(y + r), 1) + " Q" + fmt(x, 1) + " " + fmt(y, 1) + " " + fmt(x + r, 1) + " " + fmt(y, 1) + " Z";
    return d;
  };
  P.box = function (x, y, w, h, cls, parent, r) { return this.el("path", { d: this.rrect(x, y, w, h, r), "class": cls || "p0" }, parent); };
  P.line = function (x1, y1, x2, y2, cls, parent) { return this.el("path", { d: this.wob(x1, y1, x2, y2), "class": "ink " + (cls || "") }, parent); };
  P.path = function (d, cls, parent) { return this.el("path", { d: d, "class": cls || "ink" }, parent); };
  P.dot = function (x, y, r, cls, parent) { return this.el("circle", { cx: x, cy: y, r: r, "class": cls || "s0" }, parent); };
  P.text = function (x, y, s, o, parent) {
    o = o || {};
    var t = this.el("text", { x: x, y: y, "text-anchor": o.a || "middle", "class": o.cls || "", "font-size": o.size || 14, "font-weight": o.bold ? 700 : null }, parent);
    t.textContent = s;
    return t;
  };
  /* dashed arrow with a small open head, like a sketch */
  P.arrow = function (x1, y1, x2, y2, cls, parent, curve) {
    var g = this.g("arr " + (cls || ""), parent);
    var d;
    if (curve) {
      var mx = (x1 + x2) / 2 - (y2 - y1) * curve, my = (y1 + y2) / 2 + (x2 - x1) * curve;
      d = "M" + fmt(x1, 1) + " " + fmt(y1, 1) + " Q" + fmt(mx, 1) + " " + fmt(my, 1) + " " + fmt(x2, 1) + " " + fmt(y2, 1);
      var ang = Math.atan2(y2 - my, x2 - mx);
    } else {
      d = this.wob(x1, y1, x2, y2);
      ang = Math.atan2(y2 - y1, x2 - x1);
    }
    this.el("path", { d: d, "class": "ink dash" }, g);
    var a1 = ang + Math.PI * 0.82, a2 = ang - Math.PI * 0.82, L = 8;
    this.el("path", { d: "M" + fmt(x2 + L * Math.cos(a1), 1) + " " + fmt(y2 + L * Math.sin(a1), 1) + " L" + fmt(x2, 1) + " " + fmt(y2, 1) + " L" + fmt(x2 + L * Math.cos(a2), 1) + " " + fmt(y2 + L * Math.sin(a2), 1), "class": "ink" }, g);
    return g;
  };
  /* a pastel label chip with hand lettering, like the side labels of a sketch */
  P.chip = function (x, y, w, h, s, cls, size, parent) {
    var g = this.g("mv", parent);
    this.box(x, y, w, h, cls || "p3", g, 12);
    this.text(x + w / 2, y + h / 2 + 1, s, { cls: "hand", size: size || 15 }, g);
    return g;
  };
  /* a cell with a value: rect + text; returns group with .t (text) and .b (box) */
  P.cell = function (x, y, w, h, s, cls, parent, o) {
    o = o || {};
    var g = this.g("mv" + (o.gcls ? " " + o.gcls : ""), parent);
    g.b = this.box(0, 0, w, h, cls || "p0", g, o.r === undefined ? 5 : o.r);
    g.t = this.text(w / 2, h / 2 + 1, s, { size: o.size || 13, cls: o.tcls || "mono", bold: o.bold }, g);
    g.w = w; g.h = h;
    this.move(g, x, y);
    return g;
  };
  P.move = function (e, x, y) {
    e._x = x; e._y = y;
    e.style.transform = "translate(" + fmt(x, 2) + "px," + fmt(y, 2) + "px)";
    return e;
  };
  P.op = function (e, o) { e.style.opacity = o; return e; };
  P.show = function (e, on) { e.style.opacity = on ? "" : 0; return e; };
  P.cls = function (e, c, on) { if (e && e.classList) e.classList.toggle(c, !!on); return e; };
  P.set = function (e, s) { if (e) e.textContent = s; return e; };
  P.fill = function (e, cls) { /* swap the pastel class on a box */
    var b = e.b || e;
    ["p0", "p1", "p2", "p3", "p4"].forEach(function (c) { b.classList.remove(c); });
    b.classList.add(cls);
    return e;
  };
  /* tween a number from a to b over ms, calling f(v). Cancelled when the step changes. */
  P.tween = function (ms, f) {
    var self = this, t0 = null, tok = this.tok;
    if (REDUCED || this.instant) { f(1); return; }
    function fr(ts) {
      if (tok !== self.tok) return;
      if (t0 === null) t0 = ts;
      var t = Math.min(1, (ts - t0) / ms);
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      f(e);
      if (t < 1) requestAnimationFrame(fr);
    }
    requestAnimationFrame(fr);
  };
  P.later = function (ms, f) {
    var self = this, tok = this.tok;
    if (this.instant || REDUCED) { f(); return; }
    var id = setTimeout(function () { if (tok === self.tok) f(); }, ms);
    this.timers.push(id);
  };
  P.lerp = function (a, b, t) { return a + (b - a) * t; };
  P.fmt = fmt;
  P.esc = esc;

  /* ---------- scenes ---------- */
  var SCENES = {};
  function def(kind, f) { SCENES[kind] = f; }

  /* ---------- the player ---------- */
  function mount(host) {
    if (host._dsa) return;
    host._dsa = true;
    var kind = host.getAttribute("data-kind");
    var spec = {};
    try { spec = JSON.parse(host.getAttribute("data-spec") || "{}"); } catch (e) { spec = {}; }
    var f = SCENES[kind];
    host.innerHTML = "";
    if (!f) { host.textContent = "Unknown diagram: " + kind; return; }
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "da noanim");
    svg.setAttribute("aria-hidden", "true");
    var A = new Api(svg, spec.seed || 11);
    A.tok = 0;
    var sc;
    try {
      sc = f(A, spec) || {};
    } catch (err) {
      host.textContent = "This diagram could not be drawn.";
      if (window.console) console.error(err);
      return;
    }
    svg.setAttribute("viewBox", "0 0 " + (sc.w || 560) + " " + (sc.h || 300));
    if (sc.title || spec.title) {
      var tt = document.createElement("div");
      tt.className = "da-title";
      tt.innerHTML = "<i></i><span></span>";
      tt.lastChild.textContent = spec.title || sc.title;
      host.appendChild(tt);
    }
    host.appendChild(svg);
    var caps = sc.caps || [""];
    var n = caps.length;
    var cap = document.createElement("p");
    cap.className = "da-cap";
    cap.setAttribute("aria-live", "polite");
    var prog = document.createElement("div");
    prog.className = "da-prog";
    prog.innerHTML = "<i></i>";
    var bar = document.createElement("div");
    bar.className = "da-bar";
    function B(label, title, fn) {
      var b = document.createElement("button");
      b.type = "button"; b.innerHTML = label; b.title = title; b.setAttribute("aria-label", title);
      b.addEventListener("click", fn);
      bar.appendChild(b);
      return b;
    }
    var i = 0, playing = false, userPaused = false, timer = null, visible = false;
    var bFirst = B("&#8634;", "Start again", function () { userPaused = false; go(0, true); play(); });
    var bBack = B("&#9664;", "Previous step", function () { pause(true); go(i - 1); });
    var bPlay = B("&#9654; Play", "Play or pause", function () { if (playing) pause(true); else { userPaused = false; if (i >= n - 1) go(0, true); play(); } });
    var bNext = B("&#9654;&#124;", "Next step", function () { pause(true); go(i + 1); });
    var cnt = document.createElement("span");
    cnt.className = "da-n";
    bar.appendChild(cnt);
    host.appendChild(prog);
    host.appendChild(cap);
    host.appendChild(bar);
    var ms = spec.ms || sc.ms || 2100;

    function go(k, instant) {
      k = Math.max(0, Math.min(n - 1, k));
      var back = k < i;
      i = k;
      A.tok++;
      A.timers.forEach(clearTimeout); A.timers = [];
      A.instant = !!instant || back;
      if (A.instant) svg.classList.add("noanim");
      try { sc.render(i, A.instant); } catch (err) { if (window.console) console.error(err); }
      if (A.instant) { svg.getBoundingClientRect(); requestAnimationFrame(function () { svg.classList.remove("noanim"); A.instant = false; }); }
      A.instant = false;
      cap.innerHTML = caps[i];
      cnt.textContent = (i + 1) + " / " + n;
      prog.firstChild.style.width = (n > 1 ? (100 * i / (n - 1)) : 100) + "%";
      bBack.disabled = i === 0;
      bNext.disabled = i === n - 1;
    }
    function tick() {
      clearTimeout(timer);
      if (!playing) return;
      var wait = (sc.hold && sc.hold[i]) || (i === n - 1 ? ms * 1.8 : ms);
      timer = setTimeout(function () {
        if (!playing) return;
        if (i >= n - 1) go(0, true); else go(i + 1);
        tick();
      }, wait);
    }
    function play() { playing = true; bPlay.innerHTML = "&#10074;&#10074; Pause"; bPlay.classList.add("on"); tick(); }
    function pause(byUser) { playing = false; if (byUser) userPaused = true; clearTimeout(timer); bPlay.innerHTML = "&#9654; Play"; bPlay.classList.remove("on"); }

    go(0, true);
    requestAnimationFrame(function () { svg.classList.remove("noanim"); });
    if (!REDUCED && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          visible = e.isIntersecting && e.intersectionRatio >= 0.35;
          if (visible && !playing && !userPaused) play();
          else if (!visible && playing) pause(false);
        });
      }, { threshold: [0, 0.35, 0.7] });
      io.observe(host);
    }
    document.addEventListener("visibilitychange", function () { if (document.hidden && playing) pause(false); });
  }

  /* ---------- lazy Plotly / Bokeh figures made by real Python runs ---------- */
  var libs = {};
  function loadScript(src) {
    if (libs[src]) return libs[src];
    libs[src] = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error("load " + src)); };
      document.head.appendChild(s);
    });
    return libs[src];
  }
  function plot(host) {
    if (host._dsp) return;
    host._dsp = true;
    var lib = host.getAttribute("data-lib"), src = host.getAttribute("data-src"), base = host.getAttribute("data-base") || "../assets/vendor/";
    host.innerHTML = '<p class="ds-plot-wait">Loading the interactive chart…</p>';
    var js = lib === "bokeh" ? base + "bokeh/bokeh-3.10.2.min.js" : base + "plotly/plotly-4.1.1.min.js";
    Promise.resolve().then(function () { return Promise.all([loadScript(js), fetch(src).then(function (r) { return r.json(); })]); })
      .then(function (a) {
        var fig = a[1];
        host.innerHTML = "";
        var d = document.createElement("div");
        host.appendChild(d);
        if (lib === "bokeh") { d.id = "dsp" + Math.random().toString(36).slice(2); window.Bokeh.embed.embed_item(fig, d.id); }
        else window.Plotly.newPlot(d, fig.data, fig.layout, { responsive: true, displaylogo: false });
      })
      .catch(function () { host.innerHTML = '<p class="ds-plot-wait">The interactive chart could not load here. The picture below shows the same figure.</p>'; });
  }

  function init(root) {
    addCss();
    root = root || document;
    var list = root.querySelectorAll(".dsanim");
    for (var k = 0; k < list.length; k++) mount(list[k]);
    var pl = root.querySelectorAll(".ds-plot");
    if (!pl.length) return;
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); plot(e.target); } }); }, { rootMargin: "200px" });
      for (k = 0; k < pl.length; k++) io.observe(pl[k]);
    } else for (k = 0; k < pl.length; k++) plot(pl[k]);
  }

  window.DSA = { def: def, init: init, scenes: SCENES, rng: rng, fmt: fmt };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else setTimeout(function () { init(); }, 0);
})();
/* Scenes for mathematics, statistics and Python. */
(function () {
  "use strict";
  var D = window.DSA, F = D.fmt;

  /* ---- descriptive statistics: sort, median, mean, quartiles, box plot, outlier ---- */
  D.def("stats", function (A, spec) {
    var vals = spec.vals || [4, 7, 5, 9, 6, 5, 8, 6, 21];
    var n = vals.length, W = 560, H = 300;
    var sorted = vals.slice().sort(function (a, b) { return a - b; });
    function q(p) { var pos = (n - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos); return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo); }
    var mean = vals.reduce(function (a, b) { return a + b; }, 0) / n, med = q(0.5), q1 = q(0.25), q3 = q(0.75), iqr = q3 - q1;
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var fenceHi = q3 + 1.5 * iqr, fenceLo = q1 - 1.5 * iqr;
    var inl = sorted.filter(function (v) { return v >= fenceLo && v <= fenceHi; });
    var wLo = inl[0], wHi = inl[inl.length - 1];
    var x0 = 50, x1 = 520, vmin = Math.floor(lo) - 1, vmax = Math.ceil(hi) + 1;
    function X(v) { return x0 + (v - vmin) / (vmax - vmin) * (x1 - x0); }
    A.chip(14, 12, 150, 34, "the data", "p3");
    var axisY = 200;
    var axis = A.g("mv");
    A.line(x0 - 10, axisY, x1 + 10, axisY, "", axis);
    for (var v = vmin; v <= vmax; v++) {
      if ((v - vmin) % (vmax - vmin > 20 ? 2 : 1)) continue;
      A.line(X(v), axisY - 4, X(v), axisY + 4, "thin", axis);
      A.text(X(v), axisY + 16, String(v), { size: 11, cls: "mono" }, axis);
    }
    // cards for values
    var order = vals.map(function (v, k) { return k; }).sort(function (a, b) { return vals[a] - vals[b] || a - b; });
    var rank = []; order.forEach(function (k, r) { rank[k] = r; });
    var cards = vals.map(function (v, k) { return A.cell(0, 0, 40, 30, String(v), "p1", null, { size: 14, bold: true }); });
    var dots = vals.map(function (v) { var d = A.dot(0, 0, 7, "s1 mv"); return d; });
    var medMark = A.g("mv"); A.line(0, -28, 0, 28, "strk4", medMark); A.text(0, -40, "median", { cls: "hand t4", size: 14 }, medMark);
    var meanMark = A.g("mv"); A.path("M0 0 L-11 18 L11 18 Z", "p4", meanMark); A.text(0, 34, "mean", { cls: "hand t4", size: 14 }, meanMark);
    var boxG = A.g("mv");
    var bx = A.box(0, 0, 10, 40, "p3", boxG, 3);
    var wl = A.line(0, 0, 10, 0, "", boxG), wr = A.line(0, 0, 10, 0, "", boxG), ml = A.line(0, 0, 0, 40, "strk4", boxG);
    var q1t = A.text(0, 0, "Q1", { size: 12, cls: "hand" }, boxG), q3t = A.text(0, 0, "Q3", { size: 12, cls: "hand" }, boxG);
    var outT = A.text(X(hi), 120, "outlier", { cls: "hand t2", size: 14 });
    var fence = A.line(X(fenceHi), 80, X(fenceHi), 230, "dash strk2");
    var fenceT = A.text(X(fenceHi), 70, "fence " + F(fenceHi, 2), { size: 11, cls: "mono" });
    var info = A.text(W - 14, 30, "", { a: "end", size: 14, cls: "mono" });
    function render(i) {
      vals.forEach(function (v, k) {
        var row = i === 0 ? k : rank[k];
        var cx = 60 + row * 52;
        A.move(cards[k], cx - 20, i >= 2 ? 52 : 70);
        A.op(cards[k], i >= 2 ? 0.0 : 1);
        A.move(dots[k], i >= 2 ? X(v) : cx, i >= 2 ? axisY - 10 - countBefore(k) * 15 : 85);
        A.op(dots[k], i >= 2 ? 1 : 0);
        A.fill(cards[k], i === 1 && rank[k] === (n - 1) / 2 ? "p4" : "p1");
        A.cls(dots[k], "s2", i >= 5 && (v > fenceHi || v < fenceLo));
      });
      A.move(medMark, X(med), axisY - 10); A.op(medMark, i >= 2 ? 1 : 0);
      A.move(meanMark, X(i >= 3 ? mean : med), axisY + 32); A.op(meanMark, i >= 3 ? 1 : 0);
      var bY = 120;
      bx.setAttribute("d", A.rrect(X(q1), bY - 20, Math.max(4, X(q3) - X(q1)), 40, 3));
      ml.setAttribute("d", A.wob(X(med), bY - 20, X(med), bY + 20));
      wl.setAttribute("d", A.wob(X(wLo), bY, X(q1), bY));
      wr.setAttribute("d", A.wob(X(q3), bY, X(wHi), bY));
      q1t.setAttribute("x", X(q1)); q1t.setAttribute("y", bY - 32);
      q3t.setAttribute("x", X(q3)); q3t.setAttribute("y", bY - 32);
      A.op(boxG, i >= 4 ? 1 : 0);
      A.op(wl, i >= 5 ? 1 : 0); A.op(wr, i >= 5 ? 1 : 0);
      A.op(outT, i >= 5 && hi > fenceHi ? 1 : 0); A.op(fence, i >= 5 ? 1 : 0); A.op(fenceT, i >= 5 ? 1 : 0);
      var txt = ["n = " + n, "sorted", "median = " + F(med), "mean = " + F(mean), "IQR = " + F(q3) + " - " + F(q1) + " = " + F(iqr), "range = " + F(lo) + " to " + F(hi)][i];
      A.set(info, txt);
    }
    function countBefore(k) { var c = 0; for (var m = 0; m < k; m++) if (vals[m] === vals[k]) c++; return c; }
    return {
      w: W, h: H, title: spec.title || "Describing a list of numbers",
      caps: ["Nine values as they were collected. On their own they say little.",
        "Sort them. Now the smallest, the largest and the middle are easy to see.",
        "The <b>median</b> is the middle value of the sorted list: " + F(med) + ". Half the values are below it.",
        "The <b>mean</b> is the balance point: " + F(mean, 2) + ". The large value " + F(hi) + " pulls it to the right, the median does not move.",
        "Q1 = " + F(q1) + " and Q3 = " + F(q3) + " cut off the lowest and highest quarters. The box between them is the <b>IQR</b> = " + F(iqr) + ".",
        "Whiskers reach the furthest values inside Q3 + 1.5 × IQR = " + F(fenceHi) + ". " + (hi > fenceHi ? F(hi) + " is past the fence, so it is an <b>outlier</b>." : "No value is past the fence.")],
      render: render
    };
  });

  /* ---- central limit theorem ---- */
  D.def("clt", function (A, spec) {
    var W = 560, H = 360, n = spec.n || 5, r = D.rng(spec.seed || 5);
    // a skewed population: 0..9 with weights falling off
    var wts = spec.weights || [30, 22, 16, 11, 8, 5, 3, 2, 2, 1];
    var tot = wts.reduce(function (a, b) { return a + b; }, 0);
    var mu = wts.reduce(function (a, w, k) { return a + w * k; }, 0) / tot;
    var sd = Math.sqrt(wts.reduce(function (a, w, k) { return a + w * (k - mu) * (k - mu); }, 0) / tot);
    function draw() { var u = r() * tot, c = 0; for (var k = 0; k < wts.length; k++) { c += wts[k]; if (u < c) return k; } return wts.length - 1; }
    A.chip(14, 10, 160, 32, "population", "p2");
    A.chip(14, 196, 190, 32, "sample means", "p1");
    var px0 = 230, pw = 30, py = 160;
    var mx = Math.max.apply(null, wts);
    wts.forEach(function (w, k) {
      A.box(px0 + k * pw, py - w / mx * 110, pw - 6, w / mx * 110, "p2", null, 3);
      A.text(px0 + k * pw + (pw - 6) / 2, py + 12, String(k), { size: 11, cls: "mono" });
    });
    A.text(px0 + 150, 26, "skewed: most values are small", { size: 12, cls: "hand" });
    // histogram of means
    var hx0 = 60, hx1 = 530, hy = 330, lo = 0, hiV = 6, bstep = 1 / n, bins = Math.round((hiV - lo) / bstep) + 1, HM = 82;
    function HX(v) { return hx0 + (v - lo) / (hiV - lo) * (hx1 - hx0); }
    A.line(hx0, hy, hx1, hy);
    for (var t = 0; t <= 6; t++) { A.line(HX(t), hy, HX(t), hy + 4, "thin"); A.text(HX(t), hy + 14, String(t), { size: 11, cls: "mono" }); }
    var counts = [], rects = [], bw = (hx1 - hx0) / (bins - 1);
    for (var b = 0; b < bins; b++) { counts.push(0); rects.push(A.el("rect", { x: F(hx0 + b * bw - bw / 2 + 1, 1), y: hy, width: F(bw - 2, 1), height: 0, "class": "p1", rx: 2 })); }
    var balls = []; for (var k = 0; k < n; k++) balls.push(A.dot(0, 0, 8, "s4 mv"));
    var meanTxt = A.text(W - 14, 190, "", { a: "end", size: 13.5, cls: "mono" });
    var meanDot = A.dot(0, 0, 6, "s3 mv");
    var curve = A.path("", "ink strk3");
    var info = A.text(W - 14, 222, "", { a: "end", size: 13, cls: "mono" });
    // precompute samples
    var samples = [];
    for (var s = 0; s < 600; s++) { var sm = []; for (k = 0; k < n; k++) sm.push(draw()); samples.push(sm); }
    var plan = [0, 1, 1, 2, 3, 33, 333, 600, 600];
    function binOf(m) { return Math.max(0, Math.min(bins - 1, Math.round((m - lo) / bstep))); }
    function hist(upto) {
      for (var b = 0; b < bins; b++) counts[b] = 0;
      for (var s = 0; s < upto; s++) counts[binOf(avg(samples[s]))]++;
      var m = Math.max(4, Math.max.apply(null, counts));
      for (b = 0; b < bins; b++) { var h = counts[b] / m * HM; rects[b].setAttribute("y", hy - h); rects[b].setAttribute("height", h); }
      return m;
    }
    function avg(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
    function render(i) {
      var upto = plan[i];
      var cur = i >= 1 && i <= 4 ? samples[Math.max(0, upto - 1)] : null;
      balls.forEach(function (bl, k) {
        if (cur) { var dup = cur.slice(0, k).filter(function (v) { return v === cur[k]; }).length; A.move(bl, px0 + cur[k] * pw + (pw - 6) / 2, py - 14 - dup * 17); A.op(bl, 1); }
        else { A.op(bl, 0); }
      });
      A.set(meanTxt, cur ? "mean of [" + cur.join(", ") + "] = " + F(avg(cur), 1) : "");
      var shown = (i === 1 || i === 3) ? upto - 1 : upto;
      if (i === 2 || i === 4) { A.move(meanDot, HX(avg(cur)), hy - 8); A.op(meanDot, 1); } else A.op(meanDot, 0);
      var m = hist(Math.max(0, shown));
      // normal curve with mean mu and sd/sqrt(n), scaled to the histogram
      if (i >= 8) {
        var s2 = sd / Math.sqrt(n), d = "", N = shown;
        for (var x = 0; x <= 6.001; x += 0.05) {
          var dens = Math.exp(-0.5 * Math.pow((x - mu) / s2, 2)) / (s2 * Math.sqrt(2 * Math.PI));
          var h = dens * N * bstep / m * HM;
          d += (d ? " L" : "M") + F(HX(x), 1) + " " + F(hy - h, 1);
        }
        curve.setAttribute("d", d); A.op(curve, 1);
      } else A.op(curve, 0);
      A.set(info, shown > 0 ? shown + " sample" + (shown > 1 ? "s" : "") + " of n = " + n : "");
    }
    return {
      w: W, h: H, title: spec.title || "The central limit theorem",
      caps: ["The population is skewed: small values are common, large ones are rare. Its mean is " + F(mu, 2) + ".",
        "Draw a random sample of " + n + " values and work out its mean.",
        "Drop that sample mean onto the bottom chart.",
        "Another sample of " + n + " gives a different mean.",
        "It lands somewhere else on the chart.",
        "After 33 samples the means start to pile up near the middle.",
        "After 333 samples a hump is clearly forming.",
        "After 600 samples the shape of the means is close to a bell, even though the population was not.",
        "The bell is a normal curve centred at " + F(mu, 2) + " with spread σ/√n = " + F(sd / Math.sqrt(n), 2) + ". This is the <b>central limit theorem</b>."],
      render: render, ms: 1900
    };
  });

  /* ---- hypothesis test: critical region and p-value ---- */
  function Phi(z) { // normal CDF via erf approximation (Abramowitz and Stegun 7.1.26)
    var t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
    return z >= 0 ? 0.5 + y / 2 : 0.5 - y / 2;
  }
  D.def("htest", function (A, spec) {
    var W = 560, H = 300, z = spec.z === undefined ? 2.3 : spec.z, alpha = spec.alpha || 0.05;
    var zc = spec.zc || 1.96, p = 2 * (1 - Phi(Math.abs(z)));
    var x0 = 40, x1 = 520, yb = 240, top = 70;
    function X(v) { return x0 + (v + 4) / 8 * (x1 - x0); }
    function Y(v) { return yb - Math.exp(-v * v / 2) / Math.sqrt(2 * Math.PI) / 0.4 * (yb - top); }
    function area(a, b) { var d = "M" + F(X(a), 1) + " " + yb; for (var v = a; v <= b + 1e-9; v += 0.05) d += " L" + F(X(v), 1) + " " + F(Y(v), 1); return d + " L" + F(X(b), 1) + " " + yb + " Z"; }
    A.chip(14, 10, 190, 32, "if H0 were true", "p3");
    A.line(x0 - 6, yb, x1 + 6, yb);
    for (var t = -3; t <= 3; t++) { A.line(X(t), yb, X(t), yb + 4, "thin"); A.text(X(t), yb + 15, String(t), { size: 11, cls: "mono" }); }
    var crit = A.g("mv");
    A.path(area(-4, -zc), "p2", crit); A.path(area(zc, 4), "p2", crit);
    A.text(X(-3.3), 196, "α/2", { cls: "hand", size: 14 }, crit); A.text(X(3.4), 196, "α/2", { cls: "hand", size: 14 }, crit);
    A.line(X(-zc), yb, X(-zc), 150, "dash strk2", crit); A.line(X(zc), yb, X(zc), 150, "dash strk2", crit);
    A.text(X(zc), 140, "+" + zc, { size: 12, cls: "mono" }, crit); A.text(X(-zc), 140, "-" + zc, { size: 12, cls: "mono" }, crit);
    var pv = A.g("mv");
    var za = Math.abs(z);
    A.path(area(za, 4), "p4", pv); A.path(area(-4, -za), "p4", pv);
    var d = ""; for (var v = -4; v <= 4.001; v += 0.05) d += (d ? " L" : "M") + F(X(v), 1) + " " + F(Y(v), 1);
    A.path(d, "ink");
    var obs = A.g("mv"); A.dot(0, 0, 8, "s4", obs); A.text(0, -44, "z = " + z, { size: 13, cls: "mono", bold: true }, obs);
    var verdict = A.text(W - 16, 40, "", { a: "end", size: 16, cls: "hand" });
    var pT = A.text(W - 16, 66, "", { a: "end", size: 13, cls: "mono" });
    function render(i) {
      A.op(crit, i >= 1 ? 1 : 0);
      A.move(obs, X(i >= 2 ? z : -4.2), i >= 2 ? yb - 10 : yb - 10); A.op(obs, i >= 2 ? 1 : 0);
      A.op(pv, i >= 3 ? 1 : 0);
      A.set(pT, i >= 3 ? "p = " + F(p, 4) + "   α = " + alpha : "");
      A.set(verdict, i >= 4 ? (p < alpha ? "p < α: reject H0" : "p ≥ α: keep H0") : "");
      A.cls(verdict, "t2", i >= 4 && p < alpha); A.cls(verdict, "t1", i >= 4 && p >= alpha);
    }
    return {
      w: W, h: H, title: spec.title || "Reading a hypothesis test",
      caps: ["Assume the null hypothesis H0 is true. Then the test statistic z follows this curve, centred at 0.",
        "Choose α = " + alpha + ". The red tails beyond ±" + zc + " hold " + alpha * 100 + "% of the curve: results this extreme are rare if H0 is true.",
        "Work out z from your sample: here z = " + z + ".",
        "The <b>p-value</b> is the area at least as far out as z, on both sides: p = " + F(p, 4) + ".",
        p < alpha ? "Since p = " + F(p, 4) + " is below α = " + alpha + ", the result is unlikely under H0, so we <b>reject H0</b>." : "Since p = " + F(p, 4) + " is not below α = " + alpha + ", we <b>do not reject H0</b>."],
      render: render
    };
  });

  /* ---- matrix multiplication ---- */
  D.def("matmul", function (A, spec) {
    var M = spec.A || [[1, 2, 3], [4, 5, 6]], N = spec.B || [[7, 8], [9, 10], [11, 12]];
    var r = M.length, k = N.length, c = N[0].length, W = 560, H = 250, cs = 40;
    var C = M.map(function (row) { return N[0].map(function (_, j) { return row.reduce(function (s, v, t) { return s + v * N[t][j]; }, 0); }); });
    var ax = 20, ay = 50, bx = 20 + k * cs + 40, by = -30, cx = bx + c * cs + 60, cy = 50;
    A.text(ax + k * cs / 2, ay - 16, "A (" + r + "×" + k + ")", { cls: "hand", size: 15 });
    A.text(bx + c * cs / 2, by + 80 - 16, "B (" + k + "×" + c + ")", { cls: "hand", size: 15 });
    A.text(cx + c * cs / 2, cy - 16, "C = AB (" + r + "×" + c + ")", { cls: "hand", size: 15 });
    var a = M.map(function (row, i) { return row.map(function (v, j) { return A.cell(ax + j * cs, ay + i * cs, cs - 4, cs - 4, String(v), "p1"); }); });
    var b = N.map(function (row, i) { return row.map(function (v, j) { return A.cell(bx + j * cs, by + i * cs + 80, cs - 4, cs - 4, String(v), "p2"); }); });
    var cc = C.map(function (row, i) { return row.map(function (v, j) { return A.cell(cx + j * cs, cy + i * cs, cs - 4, cs - 4, "", "p0"); }); });
    A.text(bx - 20, cy + 18, "×", { size: 22 }); A.text(cx - 30, cy + 18, "=", { size: 22 });
    var sum = A.text(W / 2, 225, "", { size: 14, cls: "mono" });
    var cells = []; for (var i = 0; i < r; i++) for (var j = 0; j < c; j++) cells.push([i, j]);
    function render(st) {
      var cur = st >= 1 && st <= cells.length ? cells[st - 1] : null;
      a.forEach(function (row, i) { row.forEach(function (e) { A.fill(e, cur && cur[0] === i ? "p4" : "p1"); A.op(e, cur && cur[0] !== i ? 0.4 : 1); }); });
      b.forEach(function (row) { row.forEach(function (e, j) { A.fill(e, cur && cur[1] === j ? "p4" : "p2"); A.op(e, cur && cur[1] !== j ? 0.4 : 1); }); });
      cells.forEach(function (ij, idx) {
        var e = cc[ij[0]][ij[1]];
        var done = st > idx;
        A.set(e.t, done ? String(C[ij[0]][ij[1]]) : "");
        A.fill(e, cur && cur === ij ? "p4" : done ? "p3" : "p0");
      });
      if (cur) {
        var parts = M[cur[0]].map(function (v, t) { return v + "×" + N[t][cur[1]]; });
        A.set(sum, "C[" + (cur[0] + 1) + "," + (cur[1] + 1) + "] = " + parts.join(" + ") + " = " + C[cur[0]][cur[1]]);
      } else A.set(sum, st === 0 ? "columns of A must equal rows of B: " + k + " = " + k : "every cell is one row of A times one column of B");
    }
    var caps = ["A is " + r + "×" + k + " and B is " + k + "×" + c + ". The inner sizes match, so AB exists and is " + r + "×" + c + "."];
    cells.forEach(function (ij) { caps.push("Row " + (ij[0] + 1) + " of A times column " + (ij[1] + 1) + " of B: multiply pairs and add them up."); });
    caps.push("Done. Each entry of C is a <b>dot product</b> of a row of A and a column of B.");
    return { w: W, h: H, title: spec.title || "Multiplying two matrices", caps: caps, render: render };
  });

  /* ---- gradient descent on a curve ---- */
  D.def("gd", function (A, spec) {
    var W = 560, H = 320, lr = spec.lr || 0.3, w0 = spec.w0 === undefined ? -1 : spec.w0, steps = spec.steps || 7, c = spec.c || 3;
    function f(w) { return (w - c) * (w - c) + 1; }
    function g(w) { return 2 * (w - c); }
    var ws = [w0]; for (var s = 0; s < steps; s++) ws.push(ws[s] - lr * g(ws[s]));
    var x0 = 50, x1 = 530, y0 = 290, y1 = 40, wl = c - 5, wh = c + 5, fmax = f(wl);
    function X(w) { return x0 + (w - wl) / (wh - wl) * (x1 - x0); }
    function Y(v) { return y0 - (v / fmax) * (y0 - y1); }
    A.line(x0, y0, x1, y0); A.line(x0, y0, x0, y1 - 10);
    A.text(x1, y0 + 16, "w", { cls: "hand", size: 15 }); A.text(x0 - 8, y1 - 18, "loss", { cls: "hand", size: 15, a: "start" });
    var d = ""; for (var w = wl; w <= wh + 1e-9; w += 0.05) d += (d ? " L" : "M") + F(X(w), 1) + " " + F(Y(f(w)), 1);
    A.path(d, "ink");
    A.dot(X(c), Y(f(c)), 4, "s1"); A.text(X(c), Y(f(c)) + 18, "minimum", { size: 12, cls: "hand t1" });
    var trail = A.path("", "ink dash strk4");
    var tan = A.path("", "ink strk2");
    var ball = A.dot(0, 0, 10, "s4 mv");
    var info = A.text(W - 16, 30, "", { a: "end", size: 13, cls: "mono" });
    function render(i) {
      var wi = ws[Math.min(i, ws.length - 1)];
      A.move(ball, X(wi), Y(f(wi)) - 10);
      var td = ""; for (var k = 0; k <= Math.min(i, ws.length - 1); k++) td += (k ? " L" : "M") + F(X(ws[k]), 1) + " " + F(Y(f(ws[k])) - 10, 1);
      trail.setAttribute("d", td);
      var sl = g(wi), dx = 1.2;
      tan.setAttribute("d", "M" + F(X(wi - dx), 1) + " " + F(Y(f(wi) - sl * dx), 1) + " L" + F(X(wi + dx), 1) + " " + F(Y(f(wi) + sl * dx), 1));
      A.op(tan, i < ws.length - 1 ? 1 : 0);
      A.set(info, "step " + i + ":  w = " + F(wi, 3) + "   slope = " + F(sl, 3) + "   loss = " + F(f(wi), 3));
    }
    var caps = ws.map(function (wi, k) {
      if (k === 0) return "Start at w = " + w0 + ". The red line is the <b>slope</b> (gradient) of the loss there: " + F(g(w0), 2) + ".";
      var prev = ws[k - 1];
      return "Move against the slope: w = " + F(prev, 3) + " - " + lr + " × (" + F(g(prev), 3) + ") = " + F(wi, 3) + ". " + (k === ws.length - 1 ? "The steps shrink as the slope flattens near the minimum." : "");
    });
    return { w: W, h: H, title: spec.title || "Gradient descent, one step at a time", caps: caps, render: render, ms: 1700 };
  });

  /* ---- a list comprehension as a pipeline ---- */
  D.def("pyflow", function (A, spec) {
    var nums = spec.nums || [3, 4, 7, 8, 10], W = 560, H = 260;
    A.text(W / 2, 22, spec.code || "[x * x for x in nums if x % 2 == 0]", { size: 15, cls: "mono" });
    A.chip(12, 60, 92, 30, "nums", "p1", 14);
    var gate = A.g(); A.box(190, 110, 110, 70, "p3", gate); A.text(245, 135, "if", { cls: "hand", size: 15 }, gate); A.text(245, 158, "x % 2 == 0", { size: 12, cls: "mono" }, gate);
    var mp = A.g(); A.box(340, 110, 100, 70, "p4", mp); A.text(390, 135, "map", { cls: "hand", size: 15 }, mp); A.text(390, 158, "x * x", { size: 12, cls: "mono" }, mp);
    A.chip(456, 60, 92, 30, "result", "p2", 14);
    A.arrow(140, 145, 186, 145); A.arrow(302, 145, 336, 145); A.arrow(442, 145, 470, 145);
    var items = nums.map(function (v) { return A.cell(0, 0, 38, 30, String(v), "p1", null, { bold: true }); });
    var out = [], kept = nums.filter(function (v) { return v % 2 === 0; });
    var info = A.text(W / 2, 230, "", { size: 13, cls: "mono" });
    function render(i) {
      // step i: item i-1 is moving; items before are finished
      var outIdx = 0;
      nums.forEach(function (v, k) {
        var e = items[k], keep = v % 2 === 0;
        var stage = i - 1 - k; // <0 waiting, 0 at gate, 1 decided, >=2 done
        if (stage < 0) { A.move(e, 30, 98 + k * 31); A.op(e, 1); A.set(e.t, String(v)); A.fill(e, "p1"); }
        else if (stage === 0) { if (keep) { A.move(e, 371, 188); A.set(e.t, String(v * v)); A.fill(e, "p4"); } else { A.move(e, 226, 188); A.set(e.t, String(v)); A.fill(e, "p2"); } A.op(e, 1); }
        else {
          if (keep) { var pos = kept.indexOf(v); A.move(e, 492, 100 + pos * 36); A.set(e.t, String(v * v)); A.fill(e, "p4"); A.op(e, 1); }
          else { A.move(e, 226, 220); A.op(e, 0); }
        }
      });
      if (i >= 1 && i <= nums.length) { var v = nums[i - 1]; A.set(info, "x = " + v + ":  " + v + " % 2 = " + (v % 2) + (v % 2 === 0 ? "  → keep, " + v + " * " + v + " = " + v * v : "  → skip")); }
      else A.set(info, i === 0 ? "nums = [" + nums.join(", ") + "]" : "result = [" + kept.map(function (x) { return x * x; }).join(", ") + "]");
    }
    var caps = ["A list comprehension reads left to right like a small pipeline: take each x, test it, transform it."];
    nums.forEach(function (v) { caps.push(v % 2 === 0 ? "x = " + v + " is even, so it passes the <b>if</b> and becomes " + v * v + "." : "x = " + v + " is odd, so the <b>if</b> filters it out."); });
    caps.push("The new list holds only the squares of the even numbers: [" + kept.map(function (x) { return x * x; }).join(", ") + "]. The original list is unchanged.");
    return { w: W, h: H, title: spec.title || "How a list comprehension works", caps: caps, render: render, ms: 1800 };
  });

  /* ---- NumPy broadcasting ---- */
  D.def("broadcast", function (A, spec) {
    var col = spec.col || [10, 20, 30], row = spec.row || [1, 2, 3, 4], W = 560, H = 270, cs = 40;
    var R = col.length, C = row.length;
    var ax = 10, bx = 200, rx = 390, y0 = 70;
    A.text(ax + 60, y0 - 22, "a, shape (" + R + ",1)", { cls: "hand", size: 14 });
    A.text(bx + 80, y0 - 22, "b, shape (1," + C + ")", { cls: "hand", size: 14 });
    A.text(rx + 80, y0 - 22, "a + b, shape (" + R + "," + C + ")", { cls: "hand", size: 14 });
    A.text(185, y0 + R * cs / 2, "+", { size: 22 }); A.text(375, y0 + R * cs / 2, "=", { size: 22 });
    var aC = [], bC = [], res = [], i, j;
    for (i = 0; i < R; i++) { aC.push([]); bC.push([]); res.push([]);
      for (j = 0; j < C; j++) {
        aC[i].push(A.cell(ax, y0 + i * cs, cs - 4, cs - 4, String(col[i]), "p1"));
        bC[i].push(A.cell(bx + j * cs, y0, cs - 4, cs - 4, String(row[j]), "p2"));
        res[i].push(A.cell(rx + j * cs, y0 + i * cs, cs - 4, cs - 4, "", "p0"));
      } }
    var info = A.text(W / 2, 250, "", { size: 13, cls: "mono" });
    function render(s) {
      for (var i = 0; i < R; i++) for (var j = 0; j < C; j++) {
        var ac = aC[i][j], bc = bC[i][j];
        A.move(ac, ax + (s >= 1 ? j * cs : 0), y0 + i * cs); A.op(ac, j === 0 ? 1 : (s >= 1 ? 0.55 : 0));
        A.move(bc, bx + j * cs, y0 + (s >= 2 ? i * cs : 0)); A.op(bc, i === 0 ? 1 : (s >= 2 ? 0.55 : 0));
        var e = res[i][j];
        A.set(e.t, s >= 3 ? String(col[i] + row[j]) : ""); A.fill(e, s >= 3 ? "p3" : "p0");
      }
      A.set(info, ["shapes (" + R + ",1) and (1," + C + "): a size of 1 can stretch", "a's column is repeated across " + C + " columns (no real copy is made)", "b's row is repeated down " + R + " rows", "now both are (" + R + "," + C + "), so they add element by element"][Math.min(s, 3)]);
    }
    return {
      w: W, h: H, title: spec.title || "Broadcasting in NumPy",
      caps: ["a is a column of " + R + " numbers and b is a row of " + C + ". Their shapes differ.",
        "NumPy compares shapes from the right. A size of 1 can be stretched, so a's single column is repeated " + C + " times.",
        "b's single row is repeated " + R + " times. NumPy does this virtually, without copying the data.",
        "Both are now " + R + "×" + C + ", so they add cell by cell. Each result is a[i] + b[j]."],
      render: render
    };
  });

  /* ---- pandas groupby: split, apply, combine ---- */
  D.def("groupby", function (A, spec) {
    var rows = spec.rows || [["Lahore", 30], ["Karachi", 50], ["Lahore", 20], ["Multan", 10], ["Karachi", 40], ["Lahore", 25]];
    var W = 560, H = 320, rh = 30;
    var keys = []; rows.forEach(function (r) { if (keys.indexOf(r[0]) < 0) keys.push(r[0]); });
    var cls = ["p1", "p2", "p3", "p4"];
    A.chip(14, 10, 70, 30, "split", "p1", 14); A.chip(214, 10, 76, 30, "apply", "p2", 14); A.chip(420, 10, 100, 30, "combine", "p3", 14);
    var cells = rows.map(function (r, k) {
      var g = A.g("mv");
      A.box(0, 0, 150, rh - 4, cls[keys.indexOf(r[0])], g, 5);
      A.text(10, rh / 2 - 1, r[0], { a: "start", size: 13 }, g); A.text(140, rh / 2 - 1, String(r[1]), { a: "end", size: 13, cls: "mono" }, g);
      return g;
    });
    var sums = keys.map(function (k) { return rows.filter(function (r) { return r[0] === k; }).reduce(function (s, r) { return s + r[1]; }, 0); });
    var sumCells = keys.map(function (k, i) { return A.cell(0, 0, 70, rh - 4, "sum " + sums[i], cls[i], null, { size: 12, bold: true }); });
    var resCells = keys.map(function (k, i) {
      var g = A.g("mv"); A.box(0, 0, 130, rh - 4, cls[i], g, 5);
      A.text(10, rh / 2 - 1, k, { a: "start", size: 13 }, g); A.text(120, rh / 2 - 1, String(sums[i]), { a: "end", size: 13, cls: "mono", bold: true }, g); return g;
    });
    A.text(W / 2, 300, spec.code || "df.groupby('city')['sales'].sum()", { size: 14, cls: "mono" });
    var gy = [];
    var y = 60; keys.forEach(function (k, i) { gy[i] = y; y += rows.filter(function (r) { return r[0] === k; }).length * rh + 14; });
    function render(s) {
      var seen = keys.map(function () { return 0; });
      rows.forEach(function (r, k) {
        var gi = keys.indexOf(r[0]);
        if (s === 0) A.move(cells[k], 14, 60 + k * rh);
        else { A.move(cells[k], 14 + (s >= 2 ? 0 : 20), gy[gi] + seen[gi] * rh); }
        seen[gi]++;
        A.op(cells[k], s >= 3 ? 0.35 : 1);
      });
      keys.forEach(function (k, i) {
        var cnt = rows.filter(function (r) { return r[0] === k; }).length;
        A.move(sumCells[i], 214, gy[i] + (cnt - 1) * rh / 2); A.op(sumCells[i], s >= 2 ? 1 : 0);
        A.move(resCells[i], s >= 3 ? 410 : 300, 60 + i * rh * 1.2); A.op(resCells[i], s >= 3 ? 1 : 0);
      });
    }
    return {
      w: W, h: H, title: spec.title || "groupby: split, apply, combine",
      caps: ["Each row is one sale with a city and an amount.",
        "<b>Split</b>: rows with the same key (city) are put into one group.",
        "<b>Apply</b>: run a function on each group on its own. Here it is sum().",
        "<b>Combine</b>: the results become a new Series with one row per group: " + keys.map(function (k, i) { return k + " " + sums[i]; }).join(", ") + "."],
      render: render
    };
  });
})();
/* Scenes for SQL, data wrangling and visualisation. */
(function () {
  "use strict";
  var D = window.DSA, F = D.fmt;

  /* a table row as one movable group: cells side by side */
  function rowG(A, vals, widths, cls, parent, o) {
    o = o || {};
    var g = A.g("mv", parent), x = 0;
    g.cells = [];
    vals.forEach(function (v, k) {
      var b = A.box(x, 0, widths[k] - 3, o.h || 26, (o.cellCls && o.cellCls[k]) || cls || "p0", g, 4);
      var t = A.text(x + (widths[k] - 3) / 2, (o.h || 26) / 2 + 1, v === null ? "NULL" : String(v), { size: o.size || 12.5, cls: o.mono === false ? "" : "mono" }, g);
      g.cells.push({ b: b, t: t });
      x += widths[k];
    });
    g.w = x;
    return g;
  }

  /* ---- SELECT ... WHERE ... ORDER BY ---- */
  D.def("sqlwhere", function (A, spec) {
    var cols = spec.cols || ["name", "city", "marks"];
    var rows = spec.rows || [["Ali", "Lahore", 72], ["Sara", "Karachi", 91], ["Usman", "Lahore", 55], ["Hina", "Multan", 84], ["Bilal", "Karachi", 68], ["Ayesha", "Lahore", 77]];
    var col = spec.col === undefined ? 2 : spec.col, thr = spec.thr === undefined ? 70 : spec.thr;
    var W = 560, H = 330, wd = [92, 92, 70], rh = 30, tx = 30, ty = 96;
    var sqlL = spec.sql || ["SELECT name, marks FROM students", "WHERE marks >= 70 ORDER BY marks DESC;"];
    sqlL.forEach(function (l, k) { A.text(tx, 16 + k * 20, l, { a: "start", size: 13.5, cls: "mono" }); });
    var head = rowG(A, cols, wd, "p3", null, { mono: false, size: 13 }); A.move(head, tx, ty - rh);
    var rs = rows.map(function (r) { return rowG(A, r, wd, "p0"); });
    var scan = A.g("mv"); A.path("M0 0 L-12 -8 L-12 8 Z", "s4", scan);
    var kept = rows.map(function (r, k) { return k; }).filter(function (k) { return rows[k][col] >= thr; });
    var sortedK = kept.slice().sort(function (a, b) { return rows[b][col] - rows[a][col]; });
    var res = A.g("mv"); var resHead = rowG(A, [cols[0], cols[2]], [92, 70], "p1", res, { mono: false, size: 13 });
    var resRows = sortedK.map(function (k, i) { var g = rowG(A, [rows[k][0], rows[k][2]], [92, 70], "p1", res); A.move(g, 0, (i + 1) * rh); return g; });
    var info = A.text(330, ty + 60, "", { a: "start", size: 15, cls: "hand" });
    var n = rows.length;
    function render(s) {
      // steps: 0 table, 1..n scan rows, n+1 filter applied, n+2 order by, n+3 select columns
      rows.forEach(function (r, k) {
        var g = rs[k], pass = r[col] >= thr;
        var y = ty + k * rh, x = tx;
        if (s >= n + 2 && pass) { y = ty + sortedK.indexOf(k) * rh; }
        if (s >= n + 1 && !pass) { x = tx - 6; }
        A.move(g, x, y);
        var decided = s > k + 0 && s >= 1;
        g.cells.forEach(function (c) { c.b.classList.remove("p1", "p2", "p0"); c.b.classList.add(decided ? (pass ? "p1" : "p2") : "p0"); });
        A.op(g, s >= n + 1 && !pass ? 0 : (s >= n + 3 ? 0 : 1));
      });
      A.op(head, s >= n + 3 ? 0 : 1);
      A.move(scan, tx - 6, ty + (Math.min(Math.max(s, 1), n) - 1) * rh + 13); A.op(scan, s >= 1 && s <= n ? 1 : 0);
      A.move(res, tx, ty - rh); A.op(res, s >= n + 3 ? 1 : 0);
      if (s >= 1 && s <= n) { var r = rows[s - 1]; A.set(info, r[col] + (r[col] >= thr ? " ≥ " : " < ") + thr + (r[col] >= thr ? ": keep" : ": drop")); }
      else A.set(info, ["FROM students", "", "WHERE keeps " + kept.length + " rows", "ORDER BY marks DESC", "SELECT name, marks"][s === 0 ? 0 : s - n + 1] || "");
    }
    var caps = ["<b>FROM</b> picks the table. The database reads its rows one by one."];
    rows.forEach(function (r) { caps.push(r[0] + ": " + cols[col] + " = " + r[col] + (r[col] >= thr ? " passes" : " fails") + " the test " + cols[col] + " &gt;= " + thr + "."); });
    caps.push("<b>WHERE</b> keeps only the rows that passed: " + kept.length + " of " + n + ".");
    caps.push("<b>ORDER BY</b> " + cols[col] + " DESC sorts the kept rows from highest to lowest.");
    caps.push("<b>SELECT</b> keeps only the listed columns. The query runs FROM, WHERE, ORDER BY, SELECT in this logical order, not the order it is written.");
    return { w: W, h: H, title: spec.title || "How a SELECT query runs", caps: caps, render: render, ms: 1500 };
  });

  /* ---- INNER and LEFT JOIN ---- */
  D.def("sqljoin", function (A, spec) {
    var L = spec.left || [[1, "Ali", 10], [2, "Sara", 20], [3, "Usman", 10], [4, "Hina", null]];
    var R = spec.right || [[10, "CS"], [20, "Maths"], [30, "Physics"]];
    var W = 560, H = 385, rh = 30, lw = [36, 70, 64], rw = [52, 80];
    var lx = 14, rx = 330, ty = 60;
    A.text(lx + 80, 26, spec.ltitle || "students", { cls: "hand", size: 15 });
    A.text(rx + 66, 26, spec.rtitle || "departments", { cls: "hand", size: 15 });
    var lh = rowG(A, spec.lcols || ["id", "name", "dept_id"], lw, "p3", null, { mono: false, size: 12 }); A.move(lh, lx, ty);
    var rhh = rowG(A, spec.rcols || ["id", "dept"], rw, "p3", null, { mono: false, size: 12 }); A.move(rhh, rx, ty);
    var lrows = L.map(function (r, k) { var g = rowG(A, r, lw, "p1"); A.move(g, lx, ty + (k + 1) * rh); return g; });
    var rrows = R.map(function (r, k) { var g = rowG(A, r, rw, "p2"); A.move(g, rx, ty + (k + 1) * rh); return g; });
    var links = L.map(function (r, k) {
      var j = -1; R.forEach(function (rr, m) { if (rr[0] === r[2]) j = m; });
      if (j < 0) return null;
      return A.arrow(lx + 170, ty + (k + 1) * rh + 13, rx - 4, ty + (j + 1) * rh + 13, "", null, 0.08);
    });
    var resY = ty + (Math.max(L.length, R.length) + 1) * rh + 20;
    A.text(lx, resY - 10, "", {});
    var resT = A.text(W / 2, resY, "", { size: 14, cls: "hand" });
    var outs = L.map(function (r, k) {
      var j = -1; R.forEach(function (rr, m) { if (rr[0] === r[2]) j = m; });
      var g = rowG(A, [r[1], j >= 0 ? R[j][1] : null], [90, 90], j >= 0 ? "p4" : "p0");
      g.match = j >= 0; return g;
    });
    var info = A.text(W / 2, 22 + 0, "", { size: 12, cls: "mono" });
    function render(s) {
      // 0 tables, 1..L.length match rows, then inner result, then left result
      var n = L.length;
      links.forEach(function (lk, k) { if (lk) A.op(lk, s > k ? 1 : 0); });
      lrows.forEach(function (g, k) { A.cls(g.cells[2].b, "hl", s === k + 1); });
      var inner = s === n + 1, left = s >= n + 2;
      var y = resY + 16;
      outs.forEach(function (g, k) {
        var show = (inner && g.match) || left;
        A.move(g, 190, y); if (show) y += rh;
        A.op(g, show ? 1 : 0);
      });
      A.set(resT, inner ? "INNER JOIN: only rows with a match" : left ? "LEFT JOIN: every left row, NULL where no match" : "");
      if (s >= 1 && s <= n) { var r = L[s - 1]; A.set(info, ""); }
    }
    var caps = ["Two tables share a key: students.dept_id points to departments.id."];
    L.forEach(function (r) {
      var j = -1; R.forEach(function (rr, m) { if (rr[0] === r[2]) j = m; });
      caps.push(r[1] + " has dept_id " + (r[2] === null ? "NULL" : r[2]) + (j >= 0 ? ", which matches " + R[j][1] + "." : ", which matches no department."));
    });
    caps.push("<b>INNER JOIN</b> keeps only the pairs that matched. Rows without a partner disappear on both sides.");
    caps.push("<b>LEFT JOIN</b> keeps every row of the left table. Where there was no match the right columns are NULL.");
    return { w: W, h: H, title: spec.title || "Joining two tables", caps: caps, render: render, ms: 1700 };
  });

  /* ---- window function: running total per partition ---- */
  D.def("window", function (A, spec) {
    var rows = spec.rows || [["CS", "Jan", 5], ["CS", "Feb", 3], ["CS", "Mar", 4], ["EE", "Jan", 2], ["EE", "Feb", 6], ["EE", "Mar", 1]];
    var W = 560, H = 330, rh = 32, wd = [60, 60, 64, 110], tx = 40, ty = 74;
    A.text(W / 2, 20, spec.sql || "SUM(sales) OVER (PARTITION BY dept ORDER BY month)", { size: 12.5, cls: "mono" });
    var head = rowG(A, ["dept", "month", "sales", "running total"], wd, "p3", null, { mono: false, size: 12.5 }); A.move(head, tx, ty - rh);
    var parts = []; rows.forEach(function (r) { if (parts.indexOf(r[0]) < 0) parts.push(r[0]); });
    var pc = ["p1", "p2", "p4"];
    var running = [], acc = {};
    rows.forEach(function (r) { acc[r[0]] = (acc[r[0]] || 0) + r[2]; running.push(acc[r[0]]); });
    var rs = rows.map(function (r, k) { var g = rowG(A, [r[0], r[1], r[2], ""], wd, "p0"); A.move(g, tx, ty + k * rh); return g; });
    var frame = A.box(0, 0, 10, 10, "p0", null, 6); frame.classList.add("hl"); frame.style.fillOpacity = 0;
    var grp = parts.map(function (p, i) { var tot = rows.filter(function (r) { return r[0] === p; }).reduce(function (s, r) { return s + r[2]; }, 0); return A.cell(420, ty + i * 50, 120, 34, p + ": " + tot, pc[i], null, { size: 13, bold: true }); });
    var grpT = A.text(480, ty - 18, "GROUP BY would give", { cls: "hand", size: 13 });
    var info = A.text(W - 10, 300, "", { a: "end", size: 13, cls: "hand" });
    var n = rows.length;
    function render(s) {
      rows.forEach(function (r, k) {
        var g = rs[k], pi = parts.indexOf(r[0]);
        g.cells.forEach(function (c, ci) { c.b.classList.remove("p0", "p1", "p2", "p4"); c.b.classList.add(s >= 1 ? pc[pi] : "p0"); });
        A.set(g.cells[3].t, s >= 2 && s - 2 >= k ? String(running[k]) : "");
      });
      var cur = s - 2;
      if (cur >= 0 && cur < n) {
        var first = cur; while (first > 0 && rows[first - 1][0] === rows[cur][0]) first--;
        frame.setAttribute("d", A.rrect(tx - 4, ty + first * rh - 3, 182, (cur - first + 1) * rh + 2, 6)); A.op(frame, 1);
        var vals = rows.slice(first, cur + 1).map(function (r) { return r[2]; });
        A.set(info, rows[cur][0] + " " + rows[cur][1] + ": " + vals.join(" + ") + " = " + running[cur]);
      } else { A.op(frame, 0); A.set(info, s === 1 ? "PARTITION BY dept: " + parts.length + " groups" : ""); }
      grp.forEach(function (g) { A.op(g, s >= n + 2 ? 1 : 0); }); A.op(grpT, s >= n + 2 ? 1 : 0);
    }
    var caps = ["Monthly sales for two departments.", "<b>PARTITION BY</b> dept splits the rows into windows, one per department. Rows are not removed."];
    rows.forEach(function (r, k) { caps.push("For " + r[0] + " " + r[1] + " the window frame runs from the first row of " + r[0] + " to this row, so the running total is " + running[k] + "."); });
    caps.push("Every row keeps its own line and gains a new column. GROUP BY, on the right, would collapse each department into one row.");
    return { w: W, h: H, title: spec.title || "A window function, row by row", caps: caps, render: render, ms: 1500 };
  });

  /* ---- index: full scan versus B-tree lookup ---- */
  D.def("index", function (A, spec) {
    var W = 560, H = 320, keys = spec.keys || [42, 7, 88, 15, 63, 29, 71, 3, 54, 96, 36, 19, 80, 11, 67, 25], target = spec.target || 67;
    A.chip(14, 10, 150, 30, "no index", "p2", 14); A.chip(300, 10, 170, 30, "B-tree index", "p1", 14);
    var cells = keys.map(function (k, i) { return A.cell(20 + (i % 4) * 58, 60 + Math.floor(i / 4) * 40, 52, 32, String(k), "p0"); });
    var sorted = keys.slice().sort(function (a, b) { return a - b; });
    var root = A.cell(390, 60, 90, 32, "42", "p3", null, { size: 13 });
    var leaves = [[3, 7, 11, 15], [19, 25, 29, 36], [42, 54, 63, 67], [71, 80, 88, 96]];
    var mids = [A.cell(320, 130, 100, 32, "19", "p3", null, { size: 13 }), A.cell(450, 130, 100, 32, "71", "p3", null, { size: 13 })];
    A.line(410, 92, 370, 130, "thin"); A.line(460, 92, 500, 130, "thin");
    var leafG = leaves.map(function (lf, i) { return A.cell(300 + i * 64, 210, 60, 32, lf[0] + ".." + lf[3], "p0", null, { size: 11.5 }); });
    A.line(340, 162, 330, 210, "thin"); A.line(380, 162, 394, 210, "thin"); A.line(470, 162, 458, 210, "thin"); A.line(520, 162, 522, 210, "thin");
    var c1 = A.text(130, 240, "", { size: 14, cls: "mono" }), c2 = A.text(430, 270, "", { size: 14, cls: "mono" });
    A.text(W / 2, 300, "find the row where key = " + target, { size: 13, cls: "hand" });
    var pos = keys.indexOf(target);
    var nScan = keys.length; // a scan must read every row (keys are not unique-known)
    function render(s) {
      // s 0..4: scan progresses in quarters; tree path: root (1), mid (2), leaf (3)
      var upto = Math.min(nScan, Math.round(s / 4 * nScan));
      cells.forEach(function (c, i) { A.fill(c, i < upto ? (i === pos ? "p4" : "p2") : "p0"); });
      A.set(c1, "rows read: " + upto);
      A.fill(root, s >= 1 ? "p4" : "p3"); A.fill(mids[1], s >= 2 ? "p4" : "p3"); A.fill(mids[0], "p3");
      leafG.forEach(function (l, i) { A.fill(l, s >= 3 && i === 2 ? "p4" : "p0"); });
      A.set(c2, "pages read: " + Math.min(s, 3));
    }
    return {
      w: W, h: H, title: spec.title || "Why an index makes lookups fast",
      caps: ["Without an index the database must look at every row. With a B-tree index it follows sorted pointers.",
        "Scan: 4 rows read so far. Index: at the root, " + target + " is at least 42, so go right.",
        "Scan: 8 rows read. Index: " + target + " is below 71, so go left. Only keys from 42 to 70 remain.",
        "Scan: 12 rows read. Index: the leaf page holds " + target + ". Found after 3 reads.",
        "The scan read all " + nScan + " rows (it cannot stop early unless the key is unique). On a million rows a B-tree still needs only about 3 or 4 reads."],
      render: render, ms: 2000
    };
  });

  /* ---- data cleaning pipeline ---- */
  D.def("clean", function (A, spec) {
    var W = 560, H = 342, rh = 30, wd = [70, 92, 64, 96];
    var rows = [["101", " lahore", "25", "52000"], ["102", "Karachi", "", "61000"], ["101", " lahore", "25", "52000"], ["103", "MULTAN", "31", "9900000"], ["104", "Lahore ", "twenty", "48000"]];
    var stages = [
      { name: "drop duplicates", f: function (r) { return r; }, drop: [2] },
      { name: "tidy text", set: { 0: { 1: "Lahore" }, 3: { 1: "Multan" }, 4: { 1: "Lahore" } } },
      { name: "fix types", set: { 4: { 2: "NaN" } } },
      { name: "fill missing", set: { 1: { 2: "28" }, 4: { 2: "28" } } },
      { name: "cap outliers", set: { 3: { 3: "61000" } } }
    ];
    var head = rowG(A, ["id", "city", "age", "salary"], wd, "p3", null, { mono: false, size: 12.5 }); A.move(head, 16, 90);
    var rs = rows.map(function (r, k) { var g = rowG(A, r, wd, "p0"); A.move(g, 16, 90 + (k + 1) * rh); return g; });
    var st = stages.map(function (s, i) { return A.chip(352, 50 + i * 52, 192, 38, s.name, "p0", 14); });
    for (var i = 0; i < stages.length - 1; i++) A.arrow(448, 90 + i * 52, 448, 100 + i * 52);
    var info = A.text(16, 322, "", { a: "start", size: 12.5, cls: "mono" });
    var notes = ["row 101 appears twice", "spaces and capitals differ", "'twenty' is not a number", "median of 25, 31, 25 → 28 (after the fix)", "9,900,000 is far above the rest"];
    function render(s) {
      var cur = rows.map(function (r) { return r.slice(); }), dropped = {};
      for (var k = 0; k < s; k++) {
        var sg = stages[k];
        (sg.drop || []).forEach(function (d) { dropped[d] = true; });
        for (var ri in (sg.set || {})) for (var ci in sg.set[ri]) cur[ri][ci] = sg.set[ri][ci];
      }
      var y = 0;
      rs.forEach(function (g, r) {
        A.move(g, 16, 90 + (y + 1) * rh); if (!dropped[r]) y++;
        A.op(g, dropped[r] ? 0 : 1);
        g.cells.forEach(function (c, ci) {
          A.set(c.t, cur[r][ci] === "" ? "?" : cur[r][ci]);
          var bad = s === 0 ? false : false;
          var touched = s > 0 && stages[s - 1].set && stages[s - 1].set[r] && stages[s - 1].set[r][ci] !== undefined;
          var dup = s === 1 && r === 2;
          c.b.classList.remove("p0", "p1", "p2", "p4"); c.b.classList.add(touched ? "p1" : dup ? "p2" : "p0");
        });
      });
      st.forEach(function (g, k) { A.fill(g.firstChild, k < s ? "p1" : k === s ? "p4" : "p0"); });
      A.set(info, s < stages.length ? "next: " + stages[s].name + " (" + notes[s] + ")" : "clean: 4 rows, right types, no gaps");
    }
    var caps = ["Raw data with typical problems: a repeated row, messy text, a word where a number should be, a gap and an extreme value.",
      "<b>Drop duplicates</b>: the second copy of row 101 is removed.",
      "<b>Tidy text</b>: strip spaces and use one spelling, so ' lahore' and 'Lahore ' become the same city.",
      "<b>Fix types</b>: 'twenty' cannot become a number, so it turns into a missing value (NaN) instead of breaking the column.",
      "<b>Fill missing</b>: both gaps get the median age of the known values, 28.",
      "<b>Cap outliers</b>: the salary of 9,900,000 is far outside the rest, so it is capped at the upper limit. Every step is written in code, so it can be repeated."];
    return { w: W, h: H, title: spec.title || "A data cleaning pipeline", caps: caps, render: render, ms: 2300 };
  });

  /* ---- feature scaling ---- */
  D.def("scale", function (A, spec) {
    var pts = spec.pts || [[22, 30000], [35, 58000], [48, 91000], [29, 42000], [55, 75000], [41, 64000]];
    var W = 560, H = 330, x0 = 60, x1 = 520, y0 = 272, y1 = 40;
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    function mm(a) { var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return a.map(function (v) { return (v - lo) / (hi - lo); }); }
    function zs(a) { var m = a.reduce(function (s, v) { return s + v; }, 0) / a.length; var sd = Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / a.length); return a.map(function (v) { return (v - m) / sd; }); }
    var mx = mm(xs), my = mm(ys), zx = zs(xs), zy = zs(ys);
    var axis = A.g(); A.line(x0, y0, x1, y0, "", axis); A.line(x0, y0, x0, y1, "", axis);
    var xl = A.text((x0 + x1) / 2, y0 + 36, "", { size: 13, cls: "hand" }), yl = A.text(x0 + 6, y1 - 12, "", { a: "start", size: 13, cls: "hand" });
    var ticks = A.g();
    var dots = pts.map(function (p, i) { return A.dot(0, 0, 8, "s" + (1 + i % 4) + " mv"); });
    var info = A.text(W - 16, 26, "", { a: "end", size: 13, cls: "mono" });
    function T(s) {
      ticks.innerHTML = "";
      var lab = [["0", "60"], ["0", "1"], ["-2", "+2"]][s];
      var at = s === 0 ? [x0, x1 - 60] : s === 1 ? [x0 + 20, x1 - 60] : [(x0 + x1) / 2 - 2 / 2.2 * (x1 - x0) / 2, (x0 + x1) / 2 + 2 / 2.2 * (x1 - x0) / 2];
      at.forEach(function (x, k) { A.line(x, y0, x, y0 + 5, "thin", ticks); A.text(x, y0 + 16, lab[k], { size: 11, cls: "mono" }, ticks); });
    }
    function render(s) {
      dots.forEach(function (d, i) {
        var X, Y;
        if (s === 0) { X = x0 + xs[i] / 60 * (x1 - x0 - 60); Y = y0 - ys[i] / 100000 * (y0 - y1); }
        else if (s === 1) { X = x0 + 20 + mx[i] * (x1 - x0 - 80); Y = y0 - 20 - my[i] * (y0 - y1 - 40); }
        else { X = (x0 + x1) / 2 + zx[i] / 2.2 * (x1 - x0) / 2; Y = (y0 + y1) / 2 - zy[i] / 2.2 * (y0 - y1) / 2; }
        A.move(d, X, Y);
      });
      T(s);
      A.set(xl, ["age (years)", "age scaled 0 to 1", "age as z-score"][s]); A.set(yl, ["income (rupees)", "income scaled 0 to 1", "income as z-score"][s]);
      A.set(info, ["ranges: 22..55 vs 30,000..91,000", "x' = (x - min) / (max - min)", "z = (x - mean) / std"][s]);
    }
    return {
      w: W, h: H, title: spec.title || "Scaling features",
      caps: ["Age goes from 22 to 55 but income from 30,000 to 91,000. In a distance, income would swamp age completely.",
        "<b>Min-max scaling</b> squeezes each feature into 0 to 1. The shape of the cloud stays the same, only the units change.",
        "<b>Standardising</b> (z-score) centres each feature at 0 with a standard deviation of 1, so values say how unusual a point is."],
      render: render, ms: 2600
    };
  });

  /* ---- concat versus merge ---- */
  D.def("merge", function (A, spec) {
    var W = 560, H = 330, rh = 28;
    var a = [["1", "Ali"], ["2", "Sara"]], b = [["3", "Usman"]], marks = [["1", "72"], ["3", "88"], ["5", "60"]];
    A.chip(14, 8, 90, 30, "concat", "p1", 14); A.chip(300, 8, 90, 30, "merge", "p2", 14);
    var ar = a.map(function (r) { return rowG(A, r, [36, 80], "p1"); }), br = b.map(function (r) { return rowG(A, r, [36, 80], "p3"); });
    var dfl = A.g("mv"); A.text(80, 52, "df1", { cls: "hand", size: 13 }, dfl); var df2l = A.text(220, 52, "df2", { cls: "hand", size: 13 }, dfl);
    var mgl = A.g("mv"); A.text(358, 52, "students", { cls: "hand", size: 13 }, mgl); A.text(506, 52, "marks", { cls: "hand", size: 13 }, mgl);
    var left = [["1", "Ali"], ["2", "Sara"], ["3", "Usman"]];
    var lr = left.map(function (r) { return rowG(A, r, [36, 80], "p0"); });
    var mr = marks.map(function (r) { return rowG(A, r, [36, 56], "p2"); });
    var out = left.map(function (r) { var m = marks.filter(function (x) { return x[0] === r[0]; })[0]; var g = rowG(A, [r[0], r[1], m ? m[1] : "NaN"], [36, 80, 56], m ? "p4" : "p0"); return g; });
    var info = A.text(W / 2, 312, "", { size: 12.5, cls: "mono" });
    function render(s) {
      ar.forEach(function (g, k) { A.move(g, s >= 1 ? 30 : 30, 64 + k * rh + (s >= 1 ? 0 : 0)); });
      br.forEach(function (g, k) { A.move(g, s >= 1 ? 30 : 170, s >= 1 ? 64 + (a.length + k) * rh : 64); });
      lr.forEach(function (g, k) { A.move(g, 300, 64 + k * rh); A.op(g, s >= 2 && s < 4 ? 1 : 0); });
      mr.forEach(function (g, k) { A.move(g, 460, 64 + k * rh); A.op(g, s >= 2 && s < 4 ? 1 : 0); A.cls(g.cells[0].b, "hl", s === 3 && k < 2); });
      out.forEach(function (g, k) { A.move(g, 330, 180 + k * rh); A.op(g, s >= 4 ? 1 : 0); });
      A.op(df2l, s >= 1 ? 0 : 1); A.op(mgl, s >= 2 && s < 4 ? 1 : 0);
      A.set(info, ["", "pd.concat([df1, df2]): stack rows, same columns", "pd.merge(students, marks, on='id', how='left')", "match each id: 1 → 72, 2 → none, 3 → 88; id 5 has no student", "left merge: all students kept, NaN where no mark"][s]);
    }
    return {
      w: W, h: H, title: spec.title || "Combining tables in pandas",
      caps: ["Two different jobs: stacking tables that have the same columns, and lining up tables that share a key.",
        "<b>concat</b> puts the rows of df2 under the rows of df1. No matching happens.",
        "<b>merge</b> works like a SQL join. Students on the left, marks on the right, joined on id.",
        "Each student's id is looked up in the marks table. Ids 1 and 3 match, id 2 does not, and mark row 5 has no student.",
        "With how='left' every student stays. Sara gets NaN because she has no mark yet."],
      render: render, ms: 2300
    };
  });

  /* ---- from a table to a chart ---- */
  D.def("chart", function (A, spec) {
    var data = spec.data || [["Mon", 12], ["Tue", 19], ["Wed", 9], ["Thu", 15], ["Fri", 22]];
    var W = 560, H = 330, x0 = 230, x1 = 540, y0 = 272, y1 = 60;
    var tbl = data.map(function (d, k) { return rowG(A, d, [60, 50], "p0"); });
    tbl.forEach(function (g, k) { A.move(g, 20, 80 + k * 30); });
    var head = rowG(A, ["day", "visits"], [60, 50], "p3", null, { mono: false, size: 12 }); A.move(head, 20, 50);
    var axis = A.g("mv"); A.line(x0, y0, x1, y0, "", axis); A.line(x0, y0, x0, y1, "", axis);
    var mx = Math.max.apply(null, data.map(function (d) { return d[1]; }));
    var bw = (x1 - x0) / data.length;
    var bars = data.map(function (d, k) { return A.el("rect", { x: x0 + k * bw + 8, y: y0, width: bw - 16, height: 0, rx: 3, "class": "p1" }); });
    var labs = data.map(function (d, k) { return A.text(x0 + k * bw + bw / 2, y0 + 14, d[0], { size: 12 }); });
    var vals = data.map(function (d, k) { return A.text(x0 + k * bw + bw / 2, y0 - 10, String(d[1]), { size: 11, cls: "mono" }); });
    var line = A.path("", "ink strk3"); line.style.strokeWidth = 2.5;
    var title = A.text((x0 + x1) / 2, 30, "", { size: 15, cls: "hand" });
    var enc = A.g("mv"); A.text((x0 + x1) / 2, y0 + 34, "x axis: day", { cls: "hand", size: 14 }, enc); A.text(x0 - 12, (y0 + y1) / 2, "y axis: visits", { a: "end", cls: "hand", size: 14 }, enc);
    function render(s) {
      A.op(axis, s >= 1 ? 1 : 0); A.op(enc, s === 1 ? 1 : 0); head.cells.forEach(function (c) { A.cls(c.b, "hl", s === 1); });
      data.forEach(function (d, k) {
        var h = d[1] / mx * (y0 - y1 - 20);
        var bar = bars[k];
        if (s >= 2 && s < 4) { A.tween(600, function (t) { bar.setAttribute("y", y0 - h * t); bar.setAttribute("height", h * t); }); }
        else if (s < 2) { bar.setAttribute("y", y0); bar.setAttribute("height", 0); }
        A.op(bar, s >= 4 ? 0.25 : 1);
        labs[k].style.opacity = s >= 1 ? 1 : 0;
        vals[k].setAttribute("y", y0 - h - 10); vals[k].style.opacity = s >= 2 ? 1 : 0;
        A.cls(bar, "p4", s >= 3 && d[1] === mx); A.cls(bar, "p1", !(s >= 3 && d[1] === mx));
      });
      var d = ""; data.forEach(function (p, k) { d += (k ? " L" : "M") + F(x0 + k * bw + bw / 2, 1) + " " + F(y0 - p[1] / mx * (y0 - y1 - 20), 1); });
      line.setAttribute("d", d); A.op(line, s >= 4 ? 1 : 0);
      A.set(title, s >= 3 ? (s >= 4 ? "Visits rise towards the weekend" : "Friday had the most visits") : "");
    }
    return {
      w: W, h: H, title: spec.title || "From a table to a chart",
      caps: ["Start from the data: one row per day.",
        "Decide the <b>encoding</b>: the day goes on the x axis, the number of visits on the y axis.",
        "Draw one bar per row. Bar length is easy to compare, so a bar chart suits categories.",
        "Highlight what matters and say it in the title, so the reader gets the point at once.",
        "For a trend over time a line chart is often better: the eye follows the slope."],
      render: render, ms: 2300
    };
  });

  /* ---- a linked dashboard ---- */
  D.def("dashboard", function (A, spec) {
    var W = 560, H = 330;
    var regions = ["North", "South", "East", "West"];
    var sales = { North: [8, 9, 11, 12], South: [6, 5, 7, 6], East: [4, 6, 5, 7], West: [7, 7, 8, 9] };
    A.box(10, 10, 540, 310, "p0", null, 14);
    A.text(30, 34, "Sales dashboard", { a: "start", size: 15, cls: "hand" });
    var chips = regions.map(function (r, i) { return A.cell(250 + i * 72, 20, 66, 26, r, "p0", null, { size: 12, tcls: "" }); });
    A.box(24, 60, 150, 110, "p3", null, 10);
    A.text(99, 84, "total sales", { size: 12, cls: "hand" });
    var kpi = A.text(99, 124, "", { size: 30, bold: true });
    var kpiSub = A.text(99, 154, "", { size: 11, cls: "mono" });
    // bar chart by region
    A.box(190, 60, 350, 110, "p0", null, 10);
    var bars = regions.map(function (r, i) { return A.el("rect", { x: 210 + i * 82, y: 160, width: 56, height: 0, rx: 3, "class": "p1" }); });
    regions.forEach(function (r, i) { A.text(238 + i * 82, 162 + 0, "", {}); });
    var bl = regions.map(function (r, i) { return A.text(238 + i * 82, 74, r, { size: 11 }); });
    // line chart by quarter
    A.box(24, 182, 516, 124, "p0", null, 10);
    var ln = A.path("", "ink strk1"); ln.style.strokeWidth = 2.5;
    var qs = ["Q1", "Q2", "Q3", "Q4"]; qs.forEach(function (q, i) { A.text(120 + i * 130, 296, q, { size: 11, cls: "mono" }); });
    var lt = A.text(38, 198, "", { a: "start", size: 12, cls: "hand" });
    var cursor = A.g("mv"); A.path("M0 0 L0 16 L4 12 L8 20 L10 19 L6 11 L12 11 Z", "s0", cursor);
    function tot(r) { return sales[r].reduce(function (s, v) { return s + v; }, 0); }
    var grand = regions.reduce(function (s, r) { return s + tot(r); }, 0);
    var pick = [null, null, "North", "North", "East"];
    function render(s) {
      var sel = pick[s];
      chips.forEach(function (c, i) { A.fill(c, sel === regions[i] ? "p4" : "p0"); });
      A.set(kpi, String(sel ? tot(sel) : grand)); A.set(kpiSub, sel ? sel + " only" : "all regions");
      regions.forEach(function (r, i) {
        var h = tot(r) / 40 * 80;
        bars[i].setAttribute("y", 160 - h); bars[i].setAttribute("height", h);
        A.op(bars[i], !sel || sel === r ? 1 : 0.25);
      });
      var series = sel ? sales[sel] : [0, 1, 2, 3].map(function (q) { return regions.reduce(function (s, r) { return s + sales[r][q]; }, 0) / regions.length; });
      var d = ""; series.forEach(function (v, q) { d += (q ? " L" : "M") + (120 + q * 130) + " " + F(300 - v * 9, 1); });
      ln.setAttribute("d", d);
      A.set(lt, sel ? sel + " sales by quarter" : "average region by quarter");
      var ci = sel ? regions.indexOf(sel) : -1;
      A.move(cursor, ci >= 0 ? 290 + ci * 72 : 470, ci >= 0 ? 36 : 120); A.op(cursor, s >= 1 ? 1 : 0);
    }
    return {
      w: W, h: H, title: spec.title || "How a dashboard filter works",
      caps: ["A dashboard shows a few related views of the same data: a headline number, a breakdown and a trend.",
        "The filter buttons at the top belong to the whole page.",
        "Click <b>North</b>: the headline number, the bars and the trend line all recompute for North only.",
        "This is called a <b>linked filter</b> (cross-filtering). Tableau, Power BI and Looker all work this way.",
        "Pick another region and every view follows. In this course you build the same idea in the browser with Python and JavaScript."],
      render: render, ms: 2300
    };
  });
})();
/* Scenes for machine learning. */
(function () {
  "use strict";
  var D = window.DSA, F = D.fmt;

  function axes(A, x0, y0, x1, y1, xl, yl) {
    var g = A.g();
    A.line(x0, y0, x1, y0, "", g); A.line(x0, y0, x0, y1, "", g);
    if (xl) A.text(x1, y0 + 18, xl, { a: "end", size: 12.5, cls: "hand" }, g);
    if (yl) A.text(x0 + 6, y1 - 10, yl, { a: "start", size: 12.5, cls: "hand" }, g);
    return g;
  }

  /* ---- linear regression by gradient descent ---- */
  D.def("linreg", function (A, spec) {
    var pts = spec.pts || [[1, 2.1], [2, 2.9], [3, 4.2], [4, 4.8], [5, 6.1], [6, 6.8], [7, 8.2], [8, 8.9]];
    var W = 560, H = 340, x0 = 50, y0 = 300, x1 = 380, y1 = 56, xm = 9, ym = 12;
    function X(v) { return x0 + v / xm * (x1 - x0); } function Y(v) { return y0 - v / ym * (y0 - y1); }
    axes(A, x0, y0, x1, y1, spec.xl || "hours studied", spec.yl || "score");
    var res = pts.map(function () { return A.path("", "ink dash thin mv"); });
    pts.forEach(function (p) { A.dot(X(p[0]), Y(p[1]), 5.5, "s1"); });
    var ln = A.path("", "ink strk4"); ln.style.strokeWidth = 3;
    // run gradient descent on mean squared error
    var w = 0, b = 0, lr = 0.02, hist = [[w, b]];
    var n = pts.length;
    function mse(w, b) { return pts.reduce(function (s, p) { var e = w * p[0] + b - p[1]; return s + e * e; }, 0) / n; }
    var stepsAt = [0, 1, 3, 10, 50, 300, 3000], it = 0;
    var snaps = [];
    for (var s = 0; s <= 3000; s++) {
      if (stepsAt.indexOf(s) >= 0) snaps.push([w, b, s]);
      var gw = 0, gb = 0;
      pts.forEach(function (p) { var e = w * p[0] + b - p[1]; gw += 2 * e * p[0] / n; gb += 2 * e / n; });
      w -= lr * gw; b -= lr * gb;
    }
    // loss curve panel
    var lx0 = 410, ly0 = 300, lx1 = 545, ly1 = 70;
    axes(A, lx0, ly0, lx1, ly1, "steps", "MSE");
    var lossPts = snaps.map(function (sn, i) { return [lx0 + i / (snaps.length - 1) * (lx1 - lx0), sn]; });
    var maxL = mse(0, 0);
    var lpath = A.path("", "ink strk2"); lpath.style.strokeWidth = 2.2;
    var ldots = lossPts.map(function (lp) { return A.dot(lp[0], ly0 - Math.sqrt(mse(lp[1][0], lp[1][1]) / maxL) * (ly0 - ly1), 4, "s2 mv"); });
    var info = A.text(x0, 18, "", { a: "start", size: 13, cls: "mono" });
    function render(i) {
      var sn = snaps[i], w = sn[0], b = sn[1];
      ln.setAttribute("d", "M" + X(0) + " " + F(Y(b), 1) + " L" + X(xm) + " " + F(Y(w * xm + b), 1));
      pts.forEach(function (p, k) { res[k].setAttribute("d", "M" + F(X(p[0]), 1) + " " + F(Y(p[1]), 1) + " L" + F(X(p[0]), 1) + " " + F(Y(w * p[0] + b), 1)); });
      A.set(info, "step " + sn[2] + ":  y = " + w.toFixed(2) + "x + " + b.toFixed(2) + "   MSE = " + mse(w, b).toFixed(3));
      ldots.forEach(function (d, k) { A.op(d, k <= i ? 1 : 0); });
      var d = ""; for (var k = 0; k <= i; k++) d += (k ? " L" : "M") + F(lossPts[k][0], 1) + " " + F(ly0 - Math.sqrt(mse(snaps[k][0], snaps[k][1]) / maxL) * (ly0 - ly1), 1);
      lpath.setAttribute("d", d);
    }
    var caps = snaps.map(function (sn, i) {
      if (i === 0) return "Start with a flat line, y = 0. The dashed lines are the errors (residuals). MSE is the mean of their squares.";
      if (i === snaps.length - 1) return "After " + sn[2] + " steps the line has settled: y = " + sn[0].toFixed(2) + "x + " + sn[1].toFixed(2) + ". This is the least squares line.";
      return "Step " + sn[2] + ": each step nudges the slope and intercept against the gradient of the MSE, so the residuals shrink.";
    });
    return { w: W, h: H, title: spec.title || "Fitting a line by gradient descent", caps: caps, render: render, ms: 1800 };
  });

  /* ---- logistic regression: the sigmoid ---- */
  D.def("sigmoid", function (A, spec) {
    var W = 560, H = 320, x0 = 50, y0 = 270, x1 = 530, y1 = 40;
    var xs = spec.xs || [1, 2, 2.5, 3, 3.5, 4.5, 5, 5.5, 6.5, 7, 8, 9];
    var ys = spec.ys || [0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1];
    function X(v) { return x0 + v / 10 * (x1 - x0); } function Y(p) { return y0 - p * (y0 - y1); }
    axes(A, x0, y0, x1, y1, spec.xl || "hours studied", spec.yl || "P(pass)");
    A.text(x0 - 8, Y(1), "1", { a: "end", size: 11, cls: "mono" }); A.text(x0 - 8, Y(0.5), "0.5", { a: "end", size: 11, cls: "mono" }); A.text(x0 - 8, Y(0), "0", { a: "end", size: 11, cls: "mono" });
    var half = A.path("M" + x0 + " " + Y(0.5) + " L" + x1 + " " + Y(0.5), "ink dash thin");
    var dots = xs.map(function (x, i) { return A.dot(X(x), Y(ys[i]), 6, (ys[i] ? "s1" : "s2") + " mv"); });
    var lin = A.path("", "ink strk3 dash");
    var sig = A.path("", "ink strk4"); sig.style.strokeWidth = 3;
    var w = spec.w || 1.4, b = spec.b || -6.3, cut = -b / w;
    var cutL = A.path("M" + F(X(cut), 1) + " " + y0 + " L" + F(X(cut), 1) + " " + y1, "ink strk4 dash");
    var cutT = A.text(X(cut) + 6, y1 + 6, "boundary x = " + F(cut, 2), { a: "start", size: 12, cls: "hand" });
    var probe = A.dot(0, 0, 7, "s3 mv"), pt = A.text(0, 0, "", { a: "start", size: 12.5, cls: "mono" });
    function curve(f) { var d = ""; for (var i = 0; i <= 80; i++) { var x = i / 8; d += (i ? " L" : "M") + F(X(x), 1) + " " + F(Y(Math.max(-0.3, Math.min(1.3, f(x)))), 1); } return d; }
    function render(s) {
      dots.forEach(function (d) { A.op(d, 1); });
      lin.setAttribute("d", curve(function (x) { return 0.135 * x - 0.24; })); A.op(lin, s === 1 ? 1 : 0);
      sig.setAttribute("d", curve(function (x) { return 1 / (1 + Math.exp(-(w * x + b))); })); A.op(sig, s >= 2 ? 1 : 0);
      A.op(half, s >= 3 ? 0.6 : 0); A.op(cutL, s >= 3 ? 1 : 0); A.op(cutT, s >= 3 ? 1 : 0);
      var px = s >= 4 ? 6 : 3, p = 1 / (1 + Math.exp(-(w * px + b)));
      A.move(probe, X(px), Y(p)); A.op(probe, s >= 4 || s === 3 ? 1 : 0);
      pt.setAttribute("x", X(px) + 10); pt.setAttribute("y", p > 0.5 ? Y(p) + 18 : Y(p) - 14); A.set(pt, s >= 3 ? "x=" + px + ": p=" + F(p, 2) : ""); A.op(pt, s >= 3 ? 1 : 0);
    }
    return {
      w: W, h: H, title: spec.title || "Logistic regression turns a score into a probability",
      caps: ["Each dot is a student: top row passed (1), bottom row failed (0).",
        "A straight line is a poor fit. It goes below 0 and above 1, which no probability can do.",
        "The <b>sigmoid</b> 1 / (1 + e<sup>-z</sup>) bends the line z = wx + b into an S that stays between 0 and 1.",
        "Where the curve crosses 0.5 is the <b>decision boundary</b>. At 3 hours the model gives p = " + F(1 / (1 + Math.exp(-(w * 3 + b))), 2) + ", so it predicts fail.",
        "At 6 hours p = " + F(1 / (1 + Math.exp(-(w * 6 + b))), 2) + ", so it predicts pass. Training picks w and b that make the observed labels most likely."],
      render: render, ms: 2300
    };
  });

  /* ---- decision tree: splits on a plane and the tree beside it ---- */
  D.def("tree", function (A, spec) {
    var W = 560, H = 330, x0 = 30, y0 = 300, s0 = 250;
    var pts = spec.pts || [[1.2, 1.5, 0], [2, 3.4, 0], [1.6, 6.5, 1], [3.2, 2.2, 0], [2.6, 7.8, 1], [4.4, 1.2, 0], [5.8, 2.5, 1], [6.4, 4.6, 1], [7.4, 1.6, 1], [8.6, 3.8, 1], [6.8, 7.4, 1], [3.6, 5.6, 1], [0.8, 4.4, 0], [4.8, 3.6, 0], [8.2, 8.6, 1], [2.8, 4.8, 0]];
    function X(v) { return x0 + v / 10 * s0; } function Y(v) { return y0 - v / 10 * s0; }
    A.box(x0, y0 - s0, s0, s0, "p0", null, 4);
    A.text(x0 + s0, y0 + 14, "x1", { a: "end", size: 12, cls: "mono" }); A.text(x0 - 4, y0 - s0, "x2", { a: "end", size: 12, cls: "mono" });
    var regA = A.el("rect", { x: X(5.3), y: Y(10), width: X(10) - X(5.3), height: s0, "class": "p1 mv" });
    var regB = A.el("rect", { x: x0, y: Y(10), width: X(5.3) - x0, height: Y(5.2) - Y(10), "class": "p1 mv" });
    var regC = A.el("rect", { x: x0, y: Y(5.2), width: X(5.3) - x0, height: y0 - Y(5.2), "class": "p2 mv" });
    pts.forEach(function (p) { A.dot(X(p[0]), Y(p[1]), 5.5, p[2] ? "s1" : "s2"); });
    var cut1 = A.path("M" + X(5.3) + " " + Y(10) + " L" + X(5.3) + " " + y0, "ink strk4"); cut1.style.strokeWidth = 2.6;
    var cut2 = A.path("M" + x0 + " " + Y(5.2) + " L" + X(5.3) + " " + Y(5.2), "ink strk4"); cut2.style.strokeWidth = 2.6;
    // tree
    var n1 = A.cell(380, 40, 120, 34, "x1 ≤ 5.3 ?", "p3", null, { size: 13 });
    var n2 = A.cell(310, 140, 120, 34, "x2 ≤ 5.2 ?", "p3", null, { size: 13 });
    var l1 = A.cell(460, 140, 92, 34, "class 1", "p1", null, { size: 13, tcls: "" });
    var l2 = A.cell(290, 240, 80, 34, "class 0", "p2", null, { size: 13, tcls: "" });
    var l3 = A.cell(390, 240, 80, 34, "class 1", "p1", null, { size: 13, tcls: "" });
    var e1 = A.g("mv"); A.line(420, 74, 370, 140, "", e1); A.text(380, 102, "yes", { size: 11, cls: "hand" }, e1);
    var e2 = A.g("mv"); A.line(470, 74, 506, 140, "", e2); A.text(504, 102, "no", { size: 11, cls: "hand" }, e2);
    var e3 = A.g("mv"); A.line(350, 174, 330, 240, "", e3); A.text(326, 206, "yes", { size: 11, cls: "hand" }, e3);
    var e4 = A.g("mv"); A.line(390, 174, 430, 240, "", e4); A.text(424, 206, "no", { size: 11, cls: "hand" }, e4);
    var q = A.dot(X(3), Y(6.6), 8, "s4 mv"); var qt = A.text(X(3) + 12, Y(6.6) - 12, "new point (3, 6.6)", { a: "start", size: 12, cls: "hand" });
    function render(s) {
      A.op(cut1, s >= 1 ? 1 : 0); A.op(n1, s >= 1 ? 1 : 0);
      A.op(regA, s >= 2 ? 1 : 0); A.op(l1, s >= 2 ? 1 : 0); A.op(e2, s >= 2 ? 1 : 0); A.op(e1, s >= 3 ? 1 : 0);
      A.op(cut2, s >= 3 ? 1 : 0); A.op(n2, s >= 3 ? 1 : 0);
      A.op(regB, s >= 3 ? 1 : 0); A.op(regC, s >= 3 ? 1 : 0); A.op(l2, s >= 3 ? 1 : 0); A.op(l3, s >= 3 ? 1 : 0); A.op(e3, s >= 3 ? 1 : 0); A.op(e4, s >= 3 ? 1 : 0);
      A.op(q, s >= 4 ? 1 : 0); A.op(qt, s >= 4 ? 1 : 0);
      A.cls(n1.b, "hl", s >= 4); A.cls(n2.b, "hl", s >= 5); A.cls(l3.b, "hl", s >= 6);
      A.cls(e1.firstChild, "strk4", s >= 5); A.cls(e4.firstChild, "strk4", s >= 6);
    }
    return {
      w: W, h: H, title: spec.title || "How a decision tree splits the plane",
      caps: ["Two classes of points. A tree asks yes or no questions about one feature at a time.",
        "The first split, x1 ≤ 5.3, is the question that makes the two sides purest (lowest Gini impurity).",
        "Every point on the right is class 1, so that side becomes a leaf.",
        "The left side is still mixed, so the tree splits it again on x2 ≤ 5.2. Each split draws a straight cut parallel to an axis.",
        "To classify a new point, start at the root. Is x1 = 3 at most 5.3? Yes, go left.",
        "Is x2 = 6.6 at most 5.2? No, go right.",
        "The point lands in a class 1 leaf. Deeper trees make more cuts and can overfit, which is why we limit max_depth."],
      render: render, ms: 2200
    };
  });

  /* ---- k-means: assign and update ---- */
  D.def("kmeans", function (A, spec) {
    var W = 560, H = 330, x0 = 40, y0 = 300, sz = 270;
    var R = D.rng(spec.seed || 5);
    var centres = spec.blobs || [[2.5, 7.5], [7.5, 7], [5, 2.5]];
    var pts = [];
    centres.forEach(function (c) { for (var i = 0; i < 9; i++) { var a = R() * 6.283, r = Math.sqrt(R()) * 1.6; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } });
    function X(v) { return x0 + v / 10 * sz; } function Y(v) { return y0 - v / 10 * sz; }
    A.box(x0, y0 - sz, sz, sz, "p0", null, 4);
    var dots = pts.map(function (p) { return A.dot(X(p[0]), Y(p[1]), 5.5, "s0 mv"); });
    var k = centres.length, cls = ["s1", "s2", "s3"];
    var C = spec.start || [[1, 1], [2, 2], [9, 1.5]];
    var hist = [C.map(function (c) { return c.slice(); })], assigns = [];
    for (var it = 0; it < 6; it++) {
      var cur = hist[hist.length - 1];
      var as = pts.map(function (p) { var best = 0, bd = 1e9; cur.forEach(function (c, j) { var d = (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]); if (d < bd) { bd = d; best = j; } }); return best; });
      assigns.push(as);
      var nc = cur.map(function (c, j) { var m = pts.filter(function (p, i) { return as[i] === j; }); if (!m.length) return c.slice(); return [m.reduce(function (s, p) { return s + p[0]; }, 0) / m.length, m.reduce(function (s, p) { return s + p[1]; }, 0) / m.length]; });
      hist.push(nc);
    }
    function inertia(as, cs) { return pts.reduce(function (s, p, i) { var c = cs[as[i]]; return s + (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]); }, 0); }
    var cg = C.map(function (c, j) { var g = A.g("mv"); A.path("M-9 -9 L9 9 M-9 9 L9 -9", "ink strk" + (j + 1), g).style.strokeWidth = 4; return g; });
    var info = A.text(330, 60, "", { a: "start", size: 13, cls: "mono" });
    var info2 = A.text(330, 90, "", { a: "start", size: 13, cls: "hand" });
    // steps: 0 start; then (assign, update) pairs for 3 iterations
    var plan = [[0, -1]];
    for (var i2 = 0; i2 < 3; i2++) { plan.push([i2, i2]); plan.push([i2 + 1, i2]); }
    function render(s) {
      var p = plan[s], cs = hist[p[0]], as = p[1] >= 0 ? assigns[p[1]] : null;
      cg.forEach(function (g, j) { A.move(g, X(cs[j][0]), Y(cs[j][1])); });
      dots.forEach(function (d, i) { d.setAttribute("class", "mv " + (as ? cls[as[i]] : "s0")); });
      A.set(info, as ? "inertia = " + F(inertia(as, cs), 1) : "k = " + k);
      A.set(info2, s === 0 ? "pick k starting centres" : (s % 2 ? "assign: nearest centre" : "update: move to the mean"));
    }
    var caps = ["k-means with k = 3. The crosses are starting centres, placed badly on purpose."];
    for (var i3 = 0; i3 < 3; i3++) {
      caps.push("<b>Assign</b> (round " + (i3 + 1) + "): every point takes the colour of its nearest centre.");
      caps.push("<b>Update</b> (round " + (i3 + 1) + "): each centre moves to the mean of its points." + (i3 === 2 ? " Nothing changes any more, so the algorithm has converged." : ""));
    }
    return { w: W, h: H, title: spec.title || "k-means: assign, then update", caps: caps, render: render, ms: 1900 };
  });

  /* ---- hierarchical clustering: merging into a dendrogram ---- */
  D.def("dendro", function (A, spec) {
    var W = 560, H = 330;
    var P = spec.pts || [[0.8, 0.6], [1.9, 1.6], [5, 5], [5.5, 4.6], [9, 1.2], [8.4, 1.8]];
    var names = "ABCDEF".split("");
    function X(v) { return 30 + v / 10 * 230; } function Y(v) { return 290 - v / 10 * 230; }
    A.box(24, 50, 246, 252, "p0", null, 4);
    var dots = P.map(function (p, i) { var g = A.g(); A.dot(X(p[0]), Y(p[1]), 6, "s3", g); A.text(X(p[0]) + 11, Y(p[1]) - 9, names[i], { size: 12, cls: "mono" }, g); return g; });
    // single linkage merges computed here
    var clusters = P.map(function (p, i) { return [i]; }), merges = [];
    function dist(a, b) { var m = 1e9; a.forEach(function (i) { b.forEach(function (j) { var d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < m) m = d; }); }); return m; }
    while (clusters.length > 1) {
      var bi = 0, bj = 1, bd = 1e9;
      for (var i = 0; i < clusters.length; i++) for (var j = i + 1; j < clusters.length; j++) { var d = dist(clusters[i], clusters[j]); if (d < bd) { bd = d; bi = i; bj = j; } }
      merges.push([clusters[bi], clusters[bj], bd]);
      var nw = clusters[bi].concat(clusters[bj]);
      clusters = clusters.filter(function (c, k) { return k !== bi && k !== bj; }); clusters.push(nw);
    }
    // dendrogram layout: leaf order from final cluster
    var order = clusters[0];
    var lx = {}; order.forEach(function (id, k) { lx[id] = 310 + k * 42; });
    var maxD = merges[merges.length - 1][2];
    function hY(d) { return 290 - d / maxD * 220; }
    order.forEach(function (id) { A.text(lx[id], 304, names[id], { size: 12, cls: "mono" }); });
    A.line(300, 290, 540, 290, "thin");
    var nodeX = {}; P.forEach(function (p, i) { nodeX[String([i])] = lx[i]; });
    var nodeY = {}; P.forEach(function (p, i) { nodeY[String([i])] = 290; });
    var links = merges.map(function (m) {
      var a = String(m[0]), b = String(m[1]), y = hY(m[2]);
      var xa = nodeX[a], xb = nodeX[b];
      var g = A.g("mv");
      var pth = A.path("M" + xa + " " + nodeY[a] + " L" + xa + " " + F(y, 1) + " L" + xb + " " + F(y, 1) + " L" + xb + " " + nodeY[b], "ink strk3", g);
      pth.style.strokeWidth = 2.2;
      var key = String(m[0].concat(m[1])); nodeX[key] = (xa + xb) / 2; nodeY[key] = y;
      return g;
    });
    var hulls = merges.map(function (m) {
      var ids = m[0].concat(m[1]), xs = ids.map(function (i) { return X(P[i][0]); }), ys = ids.map(function (i) { return Y(P[i][1]); });
      var x = Math.min.apply(null, xs) - 14, y = Math.min.apply(null, ys) - 14, w = Math.max.apply(null, xs) - x + 14, h = Math.max.apply(null, ys) - y + 14;
      var b = A.box(x, y, w, h, "p1 mv", null, 14); b.style.fillOpacity = 0.12; return b;
    });
    var cutY = hY((merges[merges.length - 2][2] + merges[merges.length - 3][2]) / 2);
    var cut = A.g("mv"); A.path("M300 " + F(cutY, 1) + " L545 " + F(cutY, 1), "ink strk4 dash", cut); A.text(545, cutY - 12, "cut: 3 clusters", { a: "end", size: 12, cls: "hand" }, cut);
    var info = A.text(150, 30, "", { size: 13, cls: "mono" });
    function render(s) {
      links.forEach(function (l, k) { A.op(l, k < s ? 1 : 0); });
      hulls.forEach(function (h, k) { A.op(h, k < s && k < (s > merges.length ? merges.length - 2 : merges.length - 1) ? 1 : 0); });
      A.op(cut, s > merges.length ? 1 : 0);
      if (s >= 1 && s <= merges.length) { var m = merges[s - 1]; A.set(info, "merge {" + m[0].map(function (i) { return names[i]; }).join("") + "} + {" + m[1].map(function (i) { return names[i]; }).join("") + "} at " + F(m[2], 2)); }
      else A.set(info, s === 0 ? "every point starts alone" : "");
    }
    var caps = ["Agglomerative clustering starts with every point as its own cluster."];
    merges.forEach(function (m, k) { caps.push("Merge the two closest clusters, {" + m[0].map(function (i) { return names[i]; }).join(", ") + "} and {" + m[1].map(function (i) { return names[i]; }).join(", ") + "}, at distance " + F(m[2], 2) + ". The height of the link in the dendrogram is that distance."); });
    caps.push("Cut the dendrogram with a horizontal line to choose the number of clusters. A cut in the big gap gives 3 clusters.");
    return { w: W, h: H, title: spec.title || "Hierarchical clustering builds a dendrogram", caps: caps, render: render, ms: 1900 };
  });

  /* ---- confusion matrix and metrics ---- */
  D.def("confusion", function (A, spec) {
    var W = 560, H = 330;
    var cm = spec.cm || [[50, 10], [5, 35]]; // rows actual [neg, pos], cols predicted [neg, pos]
    var TN = cm[0][0], FP = cm[0][1], FN = cm[1][0], TP = cm[1][1], N = TN + FP + FN + TP;
    A.text(180, 36, "predicted", { size: 13, cls: "hand" });
    A.text(130, 58, "negative", { size: 12 }); A.text(230, 58, "positive", { size: 12 });
    A.text(18, 108, "actual neg", { a: "start", size: 12 }); A.text(18, 198, "actual pos", { a: "start", size: 12 });
    var cells = [
      A.cell(86, 70, 90, 80, "TN " + TN, "p0", null, { size: 15, bold: true }), A.cell(186, 70, 90, 80, "FP " + FP, "p0", null, { size: 15, bold: true }),
      A.cell(86, 160, 90, 80, "FN " + FN, "p0", null, { size: 15, bold: true }), A.cell(186, 160, 90, 80, "TP " + TP, "p0", null, { size: 15, bold: true })];
    var mets = [
      ["accuracy", "(TP + TN) / all", (TP + TN) / N, [0, 3]],
      ["precision", "TP / (TP + FP)", TP / (TP + FP), [3, 1]],
      ["recall", "TP / (TP + FN)", TP / (TP + FN), [3, 2]],
      ["F1", "2PR / (P + R)", 2 * (TP / (TP + FP)) * (TP / (TP + FN)) / ((TP / (TP + FP)) + (TP / (TP + FN))), []]];
    var rows = mets.map(function (m, i) {
      var g = A.g("mv");
      A.text(300, 90 + i * 52, m[0], { a: "start", size: 14, bold: true }, g);
      A.text(300, 110 + i * 52, m[1], { a: "start", size: 12, cls: "mono" }, g);
      A.text(540, 98 + i * 52, F(m[2], 3), { a: "end", size: 17, cls: "mono", bold: true }, g);
      return g;
    });
    var info = A.text(W / 2, 290, "", { size: 12.5, cls: "hand" });
    function render(s) {
      cells.forEach(function (c, i) { A.op(c, s >= 1 ? 1 : 0); A.fill(c, s >= 1 ? (i === 0 || i === 3 ? "p1" : "p2") : "p0"); A.cls(c.b, "hl", false); });
      rows.forEach(function (r, i) { A.op(r, s >= i + 2 ? 1 : 0); });
      var m = mets[s - 2];
      if (m) m[3].forEach(function (ci) { A.cls(cells[ci].b, "hl", true); });
      A.set(info, ["", N + " test cases: green cells are right, red cells are mistakes", "", "", "", "F1 balances precision and recall in one number"][s] || "");
    }
    return {
      w: W, h: H, title: spec.title || "Reading a confusion matrix",
      caps: ["A classifier made predictions on a test set. The matrix counts them by actual class and predicted class.",
        "TN and TP are correct. FP is a false alarm, FN is a miss.",
        "<b>Accuracy</b>: the share of all predictions that were right, " + F((TP + TN) / N, 3) + ".",
        "<b>Precision</b>: of everything predicted positive, how much really was, " + F(TP / (TP + FP), 3) + ".",
        "<b>Recall</b>: of all real positives, how many the model found, " + F(TP / (TP + FN), 3) + ".",
        "<b>F1</b> is the harmonic mean of precision and recall, " + F(mets[3][2], 3) + ". Use it when the classes are unbalanced."],
      render: render, ms: 2300
    };
  });

  /* ---- ROC curve: sweeping the threshold ---- */
  D.def("roc", function (A, spec) {
    var W = 560, H = 330;
    var pos = spec.pos || [0.95, 0.9, 0.85, 0.8, 0.7, 0.62, 0.55, 0.45, 0.35, 0.3];
    var neg = spec.neg || [0.75, 0.6, 0.5, 0.4, 0.33, 0.25, 0.2, 0.15, 0.1, 0.05];
    // score strip
    var sx0 = 30, sx1 = 270;
    function SX(v) { return sx0 + v * (sx1 - sx0); }
    A.line(sx0, 120, sx1, 120, "thin");
    A.text(sx0, 140, "0", { size: 11, cls: "mono" }); A.text(sx1, 140, "1", { size: 11, cls: "mono" }); A.text(150, 160, "model score", { size: 12, cls: "hand" });
    pos.forEach(function (v, i) { A.dot(SX(v), 98 - (i % 2) * 12, 6, "s1"); });
    neg.forEach(function (v, i) { A.dot(SX(v), 72 - (i % 2) * 12 + 70, 6, "s2"); });
    A.text(sx0, 50, "positives above, negatives below the line", { a: "start", size: 11.5, cls: "hand" });
    var thr = A.g("mv"); A.path("M0 40 L0 180", "ink strk4", thr).style.strokeWidth = 2.6;
    var tt = A.text(0, 198, "", { size: 12, cls: "mono" }), tt2 = A.text(150, 230, "", { size: 12.5, cls: "mono" }), tt3 = A.text(150, 254, "", { size: 12.5, cls: "mono" });
    // ROC axes
    var rx0 = 320, ry0 = 300, rs = 220;
    A.box(rx0, ry0 - rs, rs, rs, "p0", null, 4);
    A.path("M" + rx0 + " " + ry0 + " L" + (rx0 + rs) + " " + (ry0 - rs), "ink dash thin");
    A.text(rx0 + rs, ry0 + 16, "false positive rate", { a: "end", size: 12, cls: "hand" });
    A.text(rx0 - 6, ry0 - rs - 10, "true positive rate", { a: "start", size: 12, cls: "hand" });
    var curve = A.path("", "ink strk4"); curve.style.strokeWidth = 2.6;
    var area = A.path("", "p4"); area.style.strokeOpacity = 0;
    var cur = A.dot(0, 0, 6, "s4 mv");
    var ts = [1.01, 0.88, 0.72, 0.58, 0.48, 0.38, 0.28, 0.12, 0];
    function rate(t) { var tp = pos.filter(function (v) { return v >= t; }).length, fp = neg.filter(function (v) { return v >= t; }).length; return [fp / neg.length, tp / pos.length, tp, fp]; }
    var all = []; var cand = pos.concat(neg).concat([1.01, 0]).sort(function (a, b) { return b - a; }); cand.forEach(function (t) { all.push(rate(t)); });
    var auc = 0; for (var i = 1; i < all.length; i++) auc += (all[i][0] - all[i - 1][0]) * (all[i][1] + all[i - 1][1]) / 2;
    var aucT = A.text(rx0 + rs - 8, ry0 - 20, "", { a: "end", size: 14, bold: true });
    function RX(v) { return rx0 + v * rs; } function RY(v) { return ry0 - v * rs; }
    function render(s) {
      var t = ts[Math.min(s, ts.length - 1)];
      A.move(thr, SX(Math.min(t, 1)), 0); tt.setAttribute("x", SX(Math.min(t, 1))); A.set(tt, "t = " + F(Math.min(t, 1), 2));
      var r = rate(t);
      A.set(tt2, "TPR = " + r[2] + "/" + pos.length + " = " + F(r[1], 2)); A.set(tt3, "FPR = " + r[3] + "/" + neg.length + " = " + F(r[0], 2));
      var d = "", ap = "";
      var pts = all.filter(function (p, k) { return cand[k] >= t; });
      pts.forEach(function (p, k) { d += (k ? " L" : "M") + F(RX(p[0]), 1) + " " + F(RY(p[1]), 1); });
      curve.setAttribute("d", d);
      A.move(cur, RX(r[0]), RY(r[1]));
      var last = s >= ts.length;
      if (last) { all.forEach(function (p, k) { ap += (k ? " L" : "M") + F(RX(p[0]), 1) + " " + F(RY(p[1]), 1); }); ap += " L" + RX(1) + " " + ry0 + " L" + rx0 + " " + ry0 + " Z"; }
      area.setAttribute("d", ap); A.op(area, last ? 1 : 0);
      A.set(aucT, last ? "AUC = " + F(auc, 2) : "");
    }
    var caps = ts.map(function (t, k) {
      var r = rate(t);
      if (k === 0) return "Every case gets a score. A <b>threshold</b> turns scores into yes or no. Start above every score: nothing is called positive.";
      return "Lower the threshold to " + F(Math.min(t, 1), 2) + ": we now catch " + r[2] + " of " + pos.length + " positives but also flag " + r[3] + " of " + neg.length + " negatives.";
    });
    caps.push("The <b>ROC curve</b> traces every threshold. The area under it, AUC = " + F(auc, 2) + ", is the chance a random positive scores higher than a random negative. The dashed diagonal is guessing (0.5).");
    return { w: W, h: H, title: spec.title || "Building a ROC curve", caps: caps, render: render, ms: 1600 };
  });

  /* ---- k-fold cross validation ---- */
  D.def("kfold", function (A, spec) {
    var W = 560, H = 300, k = spec.k || 5;
    var scores = spec.scores || [0.82, 0.86, 0.8, 0.88, 0.84];
    var bw = 64, x0 = 30;
    A.text(x0, 30, "the data, split into " + k + " folds", { a: "start", size: 13, cls: "hand" });
    var rows = [];
    for (var r = 0; r < k; r++) {
      var row = [];
      for (var c = 0; c < k; c++) row.push(A.cell(x0 + c * (bw + 4), 52 + r * 40, bw, 32, "fold " + (c + 1), "p0", null, { size: 11.5 }));
      rows.push(row);
    }
    var sc = scores.map(function (v, r) { return A.text(x0 + k * (bw + 4) + 20, 68 + r * 40, "score " + F(v, 2), { a: "start", size: 13, cls: "mono" }); });
    var mean = scores.reduce(function (s, v) { return s + v; }, 0) / k;
    var sd = Math.sqrt(scores.reduce(function (s, v) { return s + (v - mean) * (v - mean); }, 0) / k);
    var res = A.text(W / 2, 268, "", { size: 14, cls: "mono", bold: true });
    var leg = A.g(); A.box(330, 10, 16, 14, "p1", leg, 3); A.text(350, 18, "train", { a: "start", size: 12 }, leg); A.box(410, 10, 16, 14, "p4", leg, 3); A.text(430, 18, "test", { a: "start", size: 12 }, leg);
    function render(s) {
      rows.forEach(function (row, r) {
        row.forEach(function (c, ci) { A.fill(c, r < s ? (ci === r ? "p4" : "p1") : "p0"); A.op(c, r < s || r === 0 ? 1 : 0.18); });
        A.op(sc[r], r < s ? 1 : 0);
      });
      A.set(res, s > k ? "mean = " + F(mean, 3) + "   std = " + F(sd, 3) : "");
    }
    var caps = ["Split the data into " + k + " equal folds."];
    for (var i = 0; i < k; i++) caps.push("Round " + (i + 1) + ": train on the other " + (k - 1) + " folds and test on fold " + (i + 1) + ". Score " + F(scores[i], 2) + ".");
    caps.push("Every row was used for testing exactly once. Report the mean, " + F(mean, 3) + ", and the spread, " + F(sd, 3) + ", which a single split cannot show.");
    return { w: W, h: H, title: spec.title || "k-fold cross validation", caps: caps, render: render, ms: 1700 };
  });
})();
/* Scenes for multi-GPU training, soft skills and the course home page. */
(function () {
  "use strict";
  var D = window.DSA, F = D.fmt;

  /* ---- four ways to train on several GPUs ---- */
  D.def("gpu", function (A, spec) {
    var W = 560, H = 340, G = 4;
    var only = spec.mode ? [spec.mode] : ["model", "tensor", "data", "pipeline"];
    var gx = [20, 155, 290, 425], gw = 115, gy = 150, gh = 150;
    function gpuBoxes(g) {
      return gx.map(function (x, i) {
        var b = A.box(x, gy, gw, gh, "p0", g, 12);
        A.text(x + gw / 2, gy + gh - 14, "GPU " + i, { size: 12.5, cls: "hand" }, g);
        return b;
      });
    }
    var M = {};
    var all = [];

    /* model parallelism */
    if (only.indexOf("model") >= 0) (function () {
      var g = A.g("mv"), boxes = gpuBoxes(g);
      var big = A.cell(140, 50, 280, 60, "", "p3", g, { r: 12 });
      var layers = [0, 1, 2, 3].map(function (i) { return A.cell(170 + i * 60, 62, 50, 36, "L" + (i + 1), "p3", g, { size: 13, bold: true }); });
      var act = A.dot(0, 0, 9, "s4 mv", g);
      var arrows = [0, 1, 2].map(function (i) { return A.arrow(gx[i] + gw - 10, gy + 60, gx[i + 1] + 10, gy + 60, "", g); });
      var steps = [
        function () { layers.forEach(function (l, i) { A.move(l, 170 + i * 60, 62); }); A.op(big, 1); A.op(act, 0); arrows.forEach(function (a) { A.op(a, 0); }); boxes.forEach(function (b) { A.fill(b, "p0"); }); },
        function () { A.op(big, 0); layers.forEach(function (l, i) { A.move(l, gx[i] + 32, gy + 36); }); arrows.forEach(function (a) { A.op(a, 1); }); A.op(act, 0); boxes.forEach(function (b) { A.fill(b, "p0"); }); }
      ];
      [0, 1, 2, 3].forEach(function (k) {
        steps.push(function () {
          steps[1]();
          A.op(act, 1); A.move(act, gx[k] + gw / 2, gy + 100);
          boxes.forEach(function (b, i) { A.fill(b, i === k ? "p4" : "p0"); });
        });
      });
      M.model = { g: g, steps: steps, caps: [
        "<b>Model parallelism.</b> The model has four layers and is too big for one GPU's memory.",
        "Put one layer on each GPU. Activations travel from GPU to GPU.",
        "A batch enters layer 1 on GPU 0. The other three GPUs wait.",
        "The activations move to GPU 1 for layer 2. GPU 0 is now idle.",
        "GPU 2 runs layer 3. Only one GPU works at any moment.",
        "GPU 3 finishes the forward pass. The model fits, but most GPUs sit idle most of the time." ] };
    })();

    /* tensor parallelism */
    if (only.indexOf("tensor") >= 0) (function () {
      var g = A.g("mv"), boxes = gpuBoxes(g);
      var X = A.cell(40, 50, 60, 60, "X", "p1", g, { size: 18, bold: true });
      var Wb = A.cell(160, 40, 200, 80, "W", "p3", g, { size: 18, bold: true });
      var eq = A.text(460, 80, "Y = X · W", { size: 16, cls: "mono" }, g);
      var shards = [0, 1, 2, 3].map(function (i) { return A.cell(160 + i * 50, 40, 48, 80, "W" + i, "p3", g, { size: 13, bold: true }); });
      var xs = [0, 1, 2, 3].map(function (i) { return A.cell(40, 50, 40, 32, "X", "p1", g, { size: 13 }); });
      var ys = [0, 1, 2, 3].map(function (i) { return A.cell(gx[i] + 64, gy + 30, 40, 50, "Y" + i, "p4", g, { size: 13 }); });
      var Y = A.text(372, 66, "Y =", { a: "end", size: 15, cls: "mono" }, g);
      function base(s) {
        A.op(X, s < 2 ? 1 : 0); A.op(Wb, s === 0 ? 1 : 0); A.op(eq, s === 0 ? 1 : 0);
        shards.forEach(function (sh, i) { A.op(sh, s >= 1 ? 1 : 0); A.move(sh, s >= 1 ? gx[i] + 10 : 160 + i * 50, s >= 1 ? gy + 14 : 40); });
        xs.forEach(function (x, i) { A.op(x, s >= 2 ? 1 : 0); A.move(x, s >= 2 ? gx[i] + 64 : 40, s >= 2 ? gy - 40 : 50); });
        ys.forEach(function (y, i) { A.op(y, s >= 3 ? 1 : 0); A.move(y, s >= 4 ? 380 + i * 42 : gx[i] + 64, s >= 4 ? 40 : gy + 30); });
        A.op(Y, s >= 4 ? 1 : 0);
        boxes.forEach(function (b) { A.fill(b, s === 3 ? "p4" : "p0"); });
      }
      M.tensor = { g: g, steps: [0, 1, 2, 3, 4].map(function (s) { return function () { base(s); }; }), caps: [
        "<b>Tensor parallelism.</b> One layer computes Y = X · W, and the weight matrix W alone is too big.",
        "Cut W into four column blocks, W0 to W3, one per GPU.",
        "Copy the input X to every GPU.",
        "All four GPUs multiply at the same time: GPU i computes Yi = X · Wi.",
        "An <b>all-gather</b> joins the pieces into the full output Y. Fast, but the GPUs must talk inside every layer, so they need a fast link." ] };
    })();

    /* data parallelism */
    if (only.indexOf("data") >= 0) (function () {
      var g = A.g("mv"), boxes = gpuBoxes(g);
      var R = D.rng(3), batch = [];
      for (var i = 0; i < 8; i++) batch.push(A.dot(0, 0, 9, "s" + (1 + (i % 3)) + " mv", g));
      var bl = A.text(280, 28, "one batch of 8 samples", { size: 13, cls: "hand" }, g);
      var copies = gx.map(function (x) { return A.cell(x + 12, gy + 12, gw - 24, 34, "full model", "p3", g, { size: 12, tcls: "" }); });
      var grads = gx.map(function (x, i) { return A.cell(x + 22, gy + 86, gw - 44, 30, "g" + i, "p2", g, { size: 13 }); });
      var ring = A.g("mv", g);
      [0, 1, 2, 3].forEach(function (i) { var j = (i + 1) % 4; if (j) A.arrow(gx[i] + gw - 14, gy + 101, gx[j] + 14, gy + 101, "", ring); });
      A.arrow(gx[3] + 40, gy + 120, gx[0] + 70, gy + 120, "", ring, -0.06);
      var avgT = A.text(280, 128, "ḡ = (g0 + g1 + g2 + g3) / 4", { size: 13.5, cls: "mono" }, g);
      function base(s) {
        batch.forEach(function (d, i) {
          var gi = Math.floor(i / 2);
          A.move(d, s >= 1 ? gx[gi] + 40 + (i % 2) * 34 : 150 + i * 34, s >= 1 ? gy + 64 : 60);
        });
        A.op(bl, s === 0 ? 1 : 0);
        grads.forEach(function (c, i) { A.op(c, s >= 2 ? 1 : 0); A.set(c.t, s >= 3 ? "ḡ" : "g" + i); A.fill(c, s >= 3 ? "p4" : "p2"); });
        A.op(ring, s === 3 ? 1 : 0); A.op(avgT, s >= 3 ? 1 : 0);
        copies.forEach(function (c) { A.fill(c, s >= 4 ? "p1" : "p3"); A.set(c.t, s >= 4 ? "updated" : "full model"); });
        boxes.forEach(function (b) { A.fill(b, s === 2 ? "p4" : "p0"); });
      }
      M.data = { g: g, steps: [0, 1, 2, 3, 4].map(function (s) { return function () { base(s); }; }), caps: [
        "<b>Data parallelism.</b> Every GPU holds a full copy of the model. The batch is what gets shared out.",
        "Split the batch of 8 into four shards of 2 samples, one per GPU.",
        "Each GPU runs the forward and backward pass on its own shard and gets its own gradient, g0 to g3.",
        "An <b>all-reduce</b> passes gradients around the ring so every GPU ends up with the same average ḡ.",
        "Every copy applies the same update, so the four models stay identical. Averaging shard gradients gives exactly the full batch gradient." ] };
    })();

    /* pipeline parallelism, GPipe style */
    if (only.indexOf("pipeline") >= 0) (function () {
      var g = A.g("mv");
      var S = 4, Mb = spec.micro || 4, T = 2 * (S + Mb - 1);
      var cw = Math.min(34, 470 / T), x0 = 70, y0 = 70, rh = 44;
      for (var s = 0; s < S; s++) A.text(x0 - 10, y0 + s * rh + 17, "GPU " + s, { a: "end", size: 12, cls: "hand" }, g);
      A.text(x0, y0 - 18, "time →", { a: "start", size: 12, cls: "hand" }, g);
      var slots = [];
      for (var s2 = 0; s2 < S; s2++) for (var t = 0; t < T; t++) {
        var b = A.box(x0 + t * cw, y0 + s2 * rh, cw - 3, rh - 8, "p0", g, 4); b.style.fillOpacity = 0.03;
        slots.push({ s: s2, t: t, b: b });
      }
      var jobs = [];
      for (var m = 0; m < Mb; m++) for (var s3 = 0; s3 < S; s3++) {
        jobs.push({ t: s3 + m, s: s3, lab: "F" + (m + 1), c: "p1" });
        jobs.push({ t: (S + Mb - 1) + (S - 1 - s3) + m, s: s3, lab: "B" + (m + 1), c: "p2" });
      }
      var jc = jobs.map(function (j) { return A.cell(x0 + j.t * cw, y0 + j.s * rh, cw - 3, rh - 8, j.lab, j.c, g, { size: 11, bold: true }); });
      var bub = slots.filter(function (sl) { return !jobs.some(function (j) { return j.t === sl.t && j.s === sl.s; }); });
      var busy = jobs.length, tot = S * T;
      var info = A.text(280, y0 + S * rh + 30, "", { size: 13, cls: "mono" }, g);
      var reveal = [-1, 1, 3, S + Mb - 2, S + Mb + 2, T - 1, T - 1];
      M.pipeline = { g: g, steps: reveal.map(function (upto, k) { return function () {
        jc.forEach(function (c, i) { A.op(c, jobs[i].t <= upto ? 1 : 0); });
        bub.forEach(function (sl) { A.fill(sl.b, k === reveal.length - 1 ? "p4" : "p0"); sl.b.style.fillOpacity = k === reveal.length - 1 ? 0.3 : 0.03; });
        A.set(info, k === reveal.length - 1 ? "busy " + busy + " of " + tot + " slots: " + F(100 * busy / tot, 0) + "%" : (upto >= 0 ? "time step " + (upto + 1) + " of " + T : ""));
      }; }), caps: [
        "<b>Pipeline parallelism.</b> Layers are split across GPUs as in model parallelism, and the batch is cut into " + Mb + " micro-batches.",
        "Micro-batch 1 enters GPU 0. As soon as it moves on, micro-batch 2 can start on GPU 0.",
        "Now several GPUs work at once on different micro-batches, like an assembly line.",
        "All forward passes (F) are done. The backward passes (B) run in the opposite direction.",
        "Gradients flow back from GPU 3 to GPU 0, micro-batch by micro-batch.",
        "After the last backward pass the weights are updated once, as if the whole batch had been used.",
        "The orange cells are the <b>bubble</b>: idle time at the start and end. With " + S + " stages and " + Mb + " micro-batches the GPUs are busy " + F(100 * busy / tot, 0) + "% of the time. More micro-batches shrink the bubble." ] };
    })();

    var plan = [];
    only.forEach(function (m) { M[m].steps.forEach(function (f, k) { plan.push([m, k]); }); all.push(M[m].g); });
    var caps = []; plan.forEach(function (p) { caps.push(M[p[0]].caps[p[1]]); });
    var tag = A.text(W - 12, 18, "", { a: "end", size: 14, cls: "hand" });
    var names = { model: "model parallelism", tensor: "tensor parallelism", data: "data parallelism", pipeline: "pipeline parallelism" };
    function render(i) {
      var p = plan[i];
      only.forEach(function (m) { A.op(M[m].g, m === p[0] ? 1 : 0); M[m].g.style.pointerEvents = m === p[0] ? "" : "none"; });
      M[p[0]].steps[p[1]]();
      A.set(tag, only.length > 1 ? names[p[0]] : "");
    }
    return { w: W, h: H, title: spec.title || (only.length > 1 ? "Four ways to train on several GPUs" : "Training on several GPUs: " + names[only[0]]), caps: caps, render: render, ms: 2200 };
  });

  /* ---- an honest chart: truncated axis, then declutter and highlight ---- */
  D.def("story", function (A, spec) {
    var W = 560, H = 320, x0 = 80, y0 = 270, y1 = 60;
    var data = spec.data || [["Branch A", 50.2], ["Branch B", 51.1], ["Branch C", 52.4], ["Branch D", 50.8]];
    var bw = 90;
    var axis = A.g(); A.line(x0, y0, x0 + data.length * (bw + 20) + 10, y0, "", axis); var yax = A.line(x0, y0, x0, y1, "", axis);
    var lo = A.text(x0 - 8, y0, "", { a: "end", size: 11, cls: "mono" }), hi = A.text(x0 - 8, y1 + 10, "", { a: "end", size: 11, cls: "mono" });
    var grid = A.g("mv"); [0, 1, 2, 3].forEach(function (k) { A.line(x0, y1 + k * 52, x0 + 460, y1 + k * 52, "thin", grid); });
    var bars = data.map(function (d, i) { return A.el("rect", { x: x0 + 14 + i * (bw + 20), y: y0, width: bw, height: 0, rx: 3, "class": "p3" }); });
    var labs = data.map(function (d, i) { return A.text(x0 + 14 + i * (bw + 20) + bw / 2, y0 + 16, d[0], { size: 12 }); });
    var vals = data.map(function (d, i) { return A.text(x0 + 14 + i * (bw + 20) + bw / 2, 0, F(d[1], 1) + "%", { size: 12, cls: "mono" }); });
    var title = A.text(W / 2, 24, "", { size: 15, cls: "hand" });
    var best = 0; data.forEach(function (d, i) { if (d[1] > data[best][1]) best = i; });
    function render(s) {
      var base = s === 0 ? 50 : 0, top = s === 0 ? 52.5 : 60;
      A.set(lo, String(base)); A.set(hi, String(top));
      data.forEach(function (d, i) {
        var h = (d[1] - base) / (top - base) * (y0 - y1);
        bars[i].setAttribute("y", F(y0 - h, 1)); bars[i].setAttribute("height", F(h, 1));
        vals[i].setAttribute("y", F(y0 - h - 10, 1));
        A.fill(bars[i], s >= 2 ? (i === best ? "p4" : "p0") : "p3");
        A.op(vals[i], s >= 2 ? (i === best ? 1 : 0.5) : 1);
      });
      A.op(grid, s === 1 ? 1 : 0);
      A.set(title, ["Branch C is CRUSHING the others!", "Satisfaction score by branch", "Branch C leads, but only by about 2 points"][s]);
    }
    return {
      w: W, h: H, title: spec.title || "Telling the truth with a chart",
      caps: ["The y axis starts at 50, so a gap of about 2 points looks huge. The title adds hype the data does not support.",
        "Start bars at zero. Now the real size of the difference is visible: the branches are close.",
        "Remove clutter, grey out the context, colour only the bar you want the eye to find, and say the takeaway in the title, honestly."],
      render: render, ms: 2600
    };
  });

  /* ---- Simpson's paradox ---- */
  D.def("simpson", function (A, spec) {
    var W = 560, H = 330;
    var d = spec.d || { A: { small: [81, 87], large: [192, 263] }, B: { small: [234, 270], large: [55, 80] } };
    function tot(t) { return [d[t].small[0] + d[t].large[0], d[t].small[1] + d[t].large[1]]; }
    var groups = [["all patients", function (t) { return tot(t); }], ["small stones", function (t) { return d[t].small; }], ["large stones", function (t) { return d[t].large; }]];
    var y0 = 260, hmax = 190, gxs = [70, 240, 410];
    var bars = [], labs = [];
    groups.forEach(function (gp, gi) {
      A.text(gxs[gi] + 55, y0 + 18, gp[0], { size: 12.5, cls: "hand" });
      ["A", "B"].forEach(function (t, ti) {
        var r = gp[1](t), p = r[0] / r[1];
        var x = gxs[gi] + ti * 58;
        var b = A.el("rect", { x: x, y: y0 - p * hmax, width: 50, height: p * hmax, rx: 3, "class": (t === "A" ? "p1" : "p2") + " mv" });
        var l = A.text(x + 25, y0 - p * hmax - 22, F(100 * p, 0) + "%", { size: 13, cls: "mono", bold: true });
        var l2 = A.text(x + 25, y0 - p * hmax - 8, r[0] + "/" + r[1], { size: 10.5, cls: "mono" });
        var tl = A.text(x + 25, y0 - 12, t, { size: 13, bold: true });
        bars.push({ b: b, l: l, l2: l2, tl: tl, gi: gi });
      });
    });
    A.line(40, y0, 540, y0, "");
    var leg = A.text(20, 22, "Treatment A vs treatment B: success rate", { a: "start", size: 13, cls: "hand" });
    var note = A.text(W / 2, 306, "", { size: 12.5, cls: "hand" });
    function render(s) {
      bars.forEach(function (b) {
        var on = b.gi === 0 || (s >= 1 && b.gi === 1) || (s >= 2 && b.gi === 2);
        [b.b, b.l, b.l2, b.tl].forEach(function (e) { A.op(e, on ? 1 : 0); });
      });
      A.set(note, ["Overall, B looks better.", "Small stones: A wins.", "Large stones: A wins again.", "A was given most of the hard (large stone) cases: " + d.A.large[1] + " vs " + d.B.large[1] + "."][s]);
    }
    var tA = tot("A"), tB = tot("B");
    return {
      w: W, h: H, title: spec.title || "Simpson's paradox",
      caps: ["Pooled over all patients, treatment B succeeds more often: " + F(100 * tB[0] / tB[1], 0) + "% against " + F(100 * tA[0] / tA[1], 0) + "%.",
        "Split by stone size. For small stones, A is better: " + F(100 * d.A.small[0] / d.A.small[1], 0) + "% against " + F(100 * d.B.small[0] / d.B.small[1], 0) + "%.",
        "For large stones, A is better too: " + F(100 * d.A.large[0] / d.A.large[1], 0) + "% against " + F(100 * d.B.large[0] / d.B.large[1], 0) + "%.",
        "A wins in every group yet loses overall, because stone size affects both the choice of treatment and the outcome. Always ask what third variable could be hiding."],
      render: render, ms: 2600
    };
  });

  /* ---- teamwork with git: branch, review, merge ---- */
  D.def("team", function (A, spec) {
    var W = 560, H = 280, my = 90, fy = 190;
    A.text(20, my, "main", { a: "start", size: 13, cls: "hand" });
    A.text(20, fy, "feature/clean-data", { a: "start", size: 12, cls: "hand" });
    var mainL = A.path("M60 " + my + " L540 " + my, "ink strk3"); mainL.style.strokeWidth = 3;
    var c0 = A.dot(90, my, 9, "s3"), c1 = A.dot(150, my, 9, "s3");
    var brL = A.path("M150 " + my + " Q180 " + fy + " 230 " + fy + " L420 " + fy, "ink strk1 mv"); brL.style.strokeWidth = 3;
    var f1 = A.dot(240, fy, 9, "s1 mv"), f2 = A.dot(310, fy, 9, "s1 mv"), f3 = A.dot(400, fy, 9, "s1 mv");
    var pr = A.cell(250, 118, 170, 40, "pull request #12", "p4", null, { size: 12.5, tcls: "" });
    var rv = A.cell(300, 226, 200, 36, "review: add a test please", "p2", null, { size: 12, tcls: "" });
    var mg = A.path("M400 " + fy + " Q450 " + fy + " 480 " + my, "ink strk1 mv"); mg.style.strokeWidth = 3;
    var m2 = A.dot(480, my, 11, "s4 mv");
    var info = A.text(W / 2, 26, "", { size: 13, cls: "mono" });
    function render(s) {
      A.op(brL, s >= 1 ? 1 : 0); A.op(f1, s >= 2 ? 1 : 0); A.op(f2, s >= 2 ? 1 : 0);
      A.op(pr, s >= 3 ? 1 : 0); A.op(rv, s === 4 ? 1 : 0); A.op(f3, s >= 5 ? 1 : 0);
      A.op(mg, s >= 6 ? 1 : 0); A.op(m2, s >= 6 ? 1 : 0);
      A.set(info, ["git log: main is the shared, working version", "git switch -c feature/clean-data", "git commit -m \"Drop duplicate rows\"", "git push, then open a pull request", "a teammate reviews and asks for a change", "git commit -m \"Add test for duplicates\"", "merged: main now has the reviewed work"][s]);
    }
    return {
      w: W, h: H, title: spec.title || "Working as a team with branches and reviews",
      caps: ["The <b>main</b> branch holds the version everyone trusts.",
        "To change something, start a branch of your own. Main stays safe.",
        "Commit small steps with clear messages. Each dot is a saved, explained change.",
        "Push the branch and open a pull request: a request to merge, with a description of what and why.",
        "A teammate reviews the code and the results. Comments are about the work, not the person.",
        "You answer the review with another commit.",
        "Once approved, the branch is merged into main and everyone gets the change."],
      render: render, ms: 2100
    };
  });

  /* ---- the data science workflow (home page) ---- */
  D.def("workflow", function (A, spec) {
    var W = 560, H = 250;
    var st = spec.stages || ["Question", "Collect (SQL)", "Clean", "Explore", "Model", "Communicate"];
    var cls = ["p3", "p1", "p2", "p4", "p1", "p3"];
    var pos = [[20, 40], [200, 40], [380, 40], [380, 160], [200, 160], [20, 160]];
    var nodes = st.map(function (s, i) { return A.cell(pos[i][0], pos[i][1], 160, 50, s, cls[i % cls.length], null, { size: 14, tcls: "hand" }); });
    var links = [];
    for (var i = 0; i < st.length - 1; i++) {
      var a = pos[i], b = pos[i + 1], ax, ay, bx, by;
      if (a[1] === b[1]) { var dir = b[0] > a[0] ? 1 : -1; ax = a[0] + (dir > 0 ? 160 : 0); bx = b[0] + (dir > 0 ? 0 : 160); ay = by = a[1] + 25; }
      else { ax = bx = a[0] + 80; ay = a[1] + 50; by = b[1]; }
      var l = A.path("M" + ax + " " + ay + " L" + bx + " " + by, "ink dash"); links.push(l);
    }
    var back = A.arrow(100, 158, 100, 92, "", null, 0.25);
    var bt = A.text(14, 125, "iterate", { a: "start", size: 12, cls: "hand" });
    function render(s) {
      nodes.forEach(function (n, k) { A.op(n, k <= s ? 1 : 0.25); A.cls(n.b, "hl", k === s); });
      links.forEach(function (l, k) { A.cls(l, "flow", k < s); A.op(l, k < s ? 1 : 0.3); });
      A.op(back, s >= st.length ? 1 : 0); A.op(bt, s >= st.length ? 1 : 0);
    }
    var caps = ["Start with a clear <b>question</b> someone cares about.", "<b>Collect</b> the data, often with SQL.", "<b>Clean</b> it: gaps, duplicates, wrong types.", "<b>Explore</b> it with statistics and charts.", "<b>Model</b> it with machine learning when that helps.", "<b>Communicate</b> the answer so people can act on it.", "What you learn usually raises a sharper question, and the loop starts again."];
    return { w: W, h: H, title: spec.title || "The data science workflow", caps: caps, render: render, ms: 1700 };
  });
})();
/* More scenes: spread, Bayes, confidence intervals, Python names, NumPy axes, pandas masks,
   SQL changes, filling gaps, histograms, Gini impurity and confounders. */
(function () {
  "use strict";
  var D = window.DSA, F = D.fmt;

  /* ---- standard deviation: deviations, squares, average, square root ---- */
  D.def("stdev", function (A, spec) {
    var vals = spec.vals || [4, 6, 8, 10];
    var n = vals.length, W = 560, H = 300, axisY = 250;
    var mean = vals.reduce(function (a, b) { return a + b; }, 0) / n;
    var devs = vals.map(function (v) { return v - mean; });
    var ss = devs.reduce(function (a, d) { return a + d * d; }, 0), vr = ss / (n - 1), sd = Math.sqrt(vr);
    function X(v) { return 60 + v * 32; }
    A.line(X(0) - 10, axisY, X(14) + 10, axisY);
    for (var v = 0; v <= 14; v += 2) { A.line(X(v), axisY - 4, X(v), axisY + 4, "thin"); A.text(X(v), axisY + 16, String(v), { size: 11, cls: "mono" }); }
    var sqs = vals.map(function (v, k) {
      var s = Math.abs(devs[k]) * 26, g = A.g("mv");
      A.box(0, -s, s, s, k % 2 ? "p2" : "p1", g, 3);
      A.text(s / 2, -s / 2, F(devs[k] * devs[k]), { size: 13, cls: "mono", bold: true }, g);
      return g;
    });
    var arrows = vals.map(function (v, k) {
      var g = A.g("mv");
      A.arrow(X(mean), axisY - 22, X(v), axisY - 22, "", g);
      A.text((X(mean) + X(v)) / 2, axisY - 36, (devs[k] > 0 ? "+" : "") + F(devs[k]), { size: 12, cls: "mono" }, g);
      return g;
    });
    var dots = vals.map(function (v) { return A.dot(X(v), axisY - 8, 7, "s1 mv"); });
    var meanG = A.g("mv"); A.line(X(mean), axisY - 60, X(mean), axisY + 4, "strk4", meanG); A.text(X(mean), axisY - 70, "mean " + F(mean), { cls: "hand t4", size: 14 }, meanG);
    var sumT = A.text(W - 18, 40, "", { a: "end", size: 15, cls: "mono" });
    var sdG = A.g("mv");
    A.path("M" + X(mean - sd) + " " + (axisY - 100) + " L" + X(mean + sd) + " " + (axisY - 100), "ink strk3", sdG);
    A.line(X(mean - sd), axisY - 108, X(mean - sd), axisY - 92, "strk3", sdG); A.line(X(mean + sd), axisY - 108, X(mean + sd), axisY - 92, "strk3", sdG);
    A.text(X(mean), axisY - 116, "mean ± 1 std", { cls: "hand t3", size: 14 }, sdG);
    function render(i) {
      A.op(meanG, i >= 1 ? 1 : 0);
      arrows.forEach(function (g) { A.op(g, i === 2 ? 1 : 0); });
      sqs.forEach(function (g, k) {
        var s = Math.abs(devs[k]) * 26;
        var x = i >= 4 ? 40 + sqs.slice(0, k).reduce(function (a, _, m) { return a + Math.abs(devs[m]) * 26 + 6; }, 0) : X(vals[k]) - s / 2;
        A.move(g, x, i >= 4 ? 120 : axisY - 18);
        A.op(g, i >= 3 && i <= 4 ? 1 : i >= 5 ? 0.25 : 0);
      });
      dots.forEach(function (d) { A.op(d, 1); });
      A.op(sdG, i >= 5 ? 1 : 0);
      A.set(sumT, ["", "mean = " + F(mean), "deviations: " + devs.map(function (d) { return F(d); }).join(", "),
        "squares: " + devs.map(function (d) { return F(d * d); }).join(" + "),
        "sum = " + F(ss) + ", ÷ (n − 1) = " + F(vr, 2), "std = √" + F(vr, 2) + " = " + F(sd, 2)][i]);
    }
    return {
      w: W, h: H, title: spec.title || "Where the standard deviation comes from",
      caps: ["Four values on a number line: " + vals.join(", ") + ".",
        "The <b>mean</b> is " + F(mean) + ", the balance point.",
        "Each <b>deviation</b> is the distance from the mean. They add up to zero, so their plain average is useless.",
        "Square each deviation. Squares are never negative, and large distances count much more: " + devs.map(function (d) { return F(d * d); }).join(", ") + ".",
        "Add the squares (" + F(ss) + ") and divide by n − 1 = " + (n - 1) + " for a sample. That is the <b>variance</b>, " + F(vr, 2) + ", in squared units.",
        "The square root gives the <b>standard deviation</b>, " + F(sd, 2) + ", back in the original units: a typical distance from the mean."],
      render: render, ms: 2600
    };
  });

  /* ---- Bayes' theorem as a tree of counts ---- */
  D.def("bayes", function (A, spec) {
    var W = 560, H = 300;
    var N = spec.n || 10000, prev = 0.01, sens = 0.95, fpr = 0.05;
    var sick = N * prev, well = N - sick, tp = sick * sens, fn = sick - tp, fp = well * fpr, tn = well - fp;
    function num(x) { return Math.round(x).toLocaleString("en-US"); }
    function node(x, y, w, s, cls) { return A.cell(x, y, w, 40, s, cls, null, { size: 13, tcls: "hand", r: 10 }); }
    var root = node(205, 8, 150, num(N) + " people", "p3");
    var nS = node(60, 92, 150, num(sick) + " sick", "p2"), nW = node(350, 92, 150, num(well) + " healthy", "p1");
    var l3 = [node(10, 186, 120, num(tp) + " test +", "p4"), node(140, 186, 120, num(fn) + " test −", "p0"),
      node(300, 186, 120, num(fp) + " test +", "p4"), node(430, 186, 120, num(tn) + " test −", "p0")];
    var a1 = A.g("mv"); A.arrow(250, 50, 150, 90, "", a1); A.arrow(310, 50, 420, 90, "", a1);
    A.text(180, 64, "1%", { size: 12, cls: "mono" }, a1); A.text(386, 64, "99%", { size: 12, cls: "mono" }, a1);
    var a2 = A.g("mv"); A.arrow(110, 134, 70, 184, "", a2); A.arrow(160, 134, 200, 184, "", a2);
    A.text(70, 156, "95%", { size: 12, cls: "mono" }, a2); A.text(200, 156, "5%", { size: 12, cls: "mono" }, a2);
    var a3 = A.g("mv"); A.arrow(400, 134, 360, 184, "", a3); A.arrow(450, 134, 490, 184, "", a3);
    A.text(358, 156, "5%", { size: 12, cls: "mono" }, a3); A.text(498, 156, "95%", { size: 12, cls: "mono" }, a3);
    var res = A.text(W / 2, 262, "", { size: 15, cls: "mono", bold: true });
    var res2 = A.text(W / 2, 284, "", { size: 13, cls: "hand" });
    function render(i) {
      A.op(nS, i >= 1 ? 1 : 0); A.op(nW, i >= 1 ? 1 : 0); A.op(a1, i >= 1 ? 1 : 0);
      A.op(l3[0], i >= 2 ? 1 : 0); A.op(l3[1], i >= 2 ? 1 : 0); A.op(a2, i >= 2 ? 1 : 0);
      A.op(l3[2], i >= 3 ? 1 : 0); A.op(l3[3], i >= 3 ? 1 : 0); A.op(a3, i >= 3 ? 1 : 0);
      A.cls(l3[0].b, "hl", i >= 4); A.cls(l3[2].b, "hl", i >= 4);
      A.op(l3[1], i >= 4 ? 0.35 : i >= 2 ? 1 : 0); A.op(l3[3], i >= 4 ? 0.35 : i >= 3 ? 1 : 0);
      A.set(res, i >= 4 ? "positives: " + num(tp) + " + " + num(fp) + " = " + num(tp + fp) : "");
      A.set(res2, i >= 5 ? "P(sick | positive) = " + num(tp) + " / " + num(tp + fp) + " = " + F(100 * tp / (tp + fp), 1) + "%" : "");
    }
    return {
      w: W, h: H, title: spec.title || "Bayes' theorem with counts",
      caps: ["Imagine " + num(N) + " people take the test. Counting people is easier than juggling probabilities.",
        "1% have the disease: " + num(sick) + " sick and " + num(well) + " healthy.",
        "The test finds 95% of the sick: " + num(tp) + " test positive and " + num(fn) + " are missed.",
        "It also flags 5% of the healthy by mistake: " + num(fp) + " <b>false alarms</b>.",
        "Everyone who tests positive is in the two highlighted boxes: " + num(tp + fp) + " people.",
        "Only " + num(tp) + " of them are sick, so a positive result means a " + F(100 * tp / (tp + fp), 1) + "% chance of disease. The healthy group is so large that its 5% swamps the sick group."],
      render: render, ms: 2500
    };
  });

  /* ---- confidence intervals: most of them catch the true mean ---- */
  D.def("ci", function (A, spec) {
    var W = 560, H = 300, mu = 280, k = 20;
    var r = D.rng(spec.seed || 5), iv = [];
    for (var j = 0; j < k; j++) {
      var z = (r() + r() + r() + r() - 2) * 1.55;   // roughly normal
      iv.push({ c: mu + z * 38, h: 62 + (r() - 0.5) * 18 });
    }
    iv[13] = { c: mu + 112, h: 60 };               // one sample that misses
    iv.forEach(function (o) { o.miss = Math.abs(o.c - mu) > o.h; });
    var misses = iv.filter(function (o) { return o.miss; }).length;
    A.line(mu, 30, mu, 276, "strk4");
    A.text(mu, 18, "true mean (unknown)", { cls: "hand t4", size: 14 });
    var rows = iv.map(function (o, j) {
      var g = A.g("mv"), y = 42 + j * 11.6;
      A.el("path", { d: "M" + F(o.c - o.h, 1) + " " + y + " L" + F(o.c + o.h, 1) + " " + y, "class": "ink " + (o.miss ? "strk2" : "strk1"), "stroke-width": 3 }, g);
      A.dot(o.c, y, 3.2, o.miss ? "s2" : "s1", g);
      return g;
    });
    var cnt = A.text(W - 12, 288, "", { a: "end", size: 14, cls: "mono" });
    var shows = [0, 1, 5, 10, 20, 20];
    function render(i) {
      var m = shows[i];
      rows.forEach(function (g, j) { A.op(g, j < m ? 1 : 0); });
      var hit = iv.slice(0, m).filter(function (o) { return !o.miss; }).length;
      A.set(cnt, m ? hit + " of " + m + " intervals contain the true mean" : "");
    }
    return {
      w: W, h: H, title: spec.title || "What 95% confidence means",
      caps: ["The orange line is the true mean of the population. In real life we never get to see it.",
        "One sample gives one mean (the dot) and one 95% interval around it (the bar).",
        "A new sample gives a different mean and a different interval.",
        "Each interval is built the same way from its own sample of data.",
        "Out of " + k + " samples, " + (k - misses) + " intervals cover the true mean and " + misses + " misses it (red).",
        "<b>95% confidence</b> describes the method: about 95 out of 100 intervals built this way catch the true mean. Any single interval either does or does not."],
      render: render, ms: 2300
    };
  });

  /* ---- Python names point at objects ---- */
  D.def("pyvars", function (A, spec) {
    var W = 560, H = 300;
    var code = ["x = 5", "y = x", "y = y + 1", "a = [1, 2]", "b = a", "b.append(3)"];
    var codeT = code.map(function (c, k) { return A.text(24, 40 + k * 32, c, { a: "start", size: 15, cls: "mono" }); });
    var hl = A.box(14, 26, 160, 28, "p4", null, 6);
    A.svg.insertBefore(hl, A.svg.firstChild);
    var nm = {}, ob = {};
    function chip(s, y) { return A.cell(250, y, 44, 30, s, "p3", null, { size: 15, bold: true, r: 12 }); }
    nm.x = chip("x", 30); nm.y = chip("y", 80); nm.a = chip("a", 170); nm.b = chip("b", 220);
    ob.five = A.cell(400, 30, 70, 32, "5", "p1", null, { size: 15 });
    ob.six = A.cell(400, 86, 70, 32, "6", "p1", null, { size: 15 });
    ob.lst = A.cell(390, 190, 120, 34, "[1, 2]", "p1", null, { size: 15 });
    var arr = A.g();
    function link(n, o) {
      var a = nm[n], b = ob[o];
      A.arrow(a._x + 44, a._y + 15, b._x - 4, b._y + 16, "", arr);
    }
    var note = A.text(400, 268, "", { size: 14, cls: "hand" });
    function render(i) {
      A.move(hl, 0, i * 32);
      codeT.forEach(function (t, k) { A.op(t, k <= i ? 1 : 0.3); });
      A.op(nm.x, 1); A.op(nm.y, i >= 1 ? 1 : 0); A.op(nm.a, i >= 3 ? 1 : 0); A.op(nm.b, i >= 4 ? 1 : 0);
      A.op(ob.five, 1); A.op(ob.six, i >= 2 ? 1 : 0); A.op(ob.lst, i >= 3 ? 1 : 0);
      A.set(ob.lst.t, i >= 5 ? "[1, 2, 3]" : "[1, 2]");
      A.cls(ob.lst.b, "hl", i === 5);
      while (arr.firstChild) arr.removeChild(arr.firstChild);
      link("x", "five");
      if (i >= 1) link("y", i >= 2 ? "six" : "five");
      if (i >= 3) link("a", "lst");
      if (i >= 4) link("b", "lst");
      A.set(note, ["", "two names, one object", "x is still 5", "", "two names, one list", "a sees the change too"][i]);
    }
    return {
      w: W, h: H, title: spec.title || "Names point at objects",
      caps: ["<b>x = 5</b> makes an object 5 and attaches the name x to it.",
        "<b>y = x</b> does not copy anything. y is a second name for the same object.",
        "Numbers cannot change, so <b>y = y + 1</b> makes a new object 6 and moves the name y to it. x is still 5.",
        "<b>a = [1, 2]</b> makes a list. A list can be changed in place.",
        "<b>b = a</b> attaches a second name to the same list.",
        "<b>b.append(3)</b> changes that one list, so a shows [1, 2, 3] too. Use <code>b = a.copy()</code> when you need a separate list."],
      render: render, ms: 2400
    };
  });

  /* ---- NumPy: sum along axis 0 and axis 1 ---- */
  D.def("axis", function (A, spec) {
    var W = 560, H = 300, m = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]];
    var cw = 54, ch = 38, gx = 120, gy = 60;
    var cells = m.map(function (r, i) { return r.map(function (v, j) { return A.cell(gx + j * cw, gy + i * ch, cw - 4, ch - 4, String(v), "p0", null, { size: 15 }); }); });
    var colS = [0, 1, 2, 3].map(function (j) { var s = m[0][j] + m[1][j] + m[2][j]; return A.cell(gx + j * cw, gy + 3 * ch + 30, cw - 4, ch - 4, String(s), "p1", null, { size: 15, bold: true }); });
    var rowS = [0, 1, 2].map(function (i) { var s = m[i].reduce(function (a, b) { return a + b; }, 0); return A.cell(gx + 4 * cw + 40, gy + i * ch, cw - 4, ch - 4, String(s), "p3", null, { size: 15, bold: true }); });
    var down = A.g("mv"); [0, 1, 2, 3].forEach(function (j) { A.arrow(gx + j * cw + 25, gy - 14, gx + j * cw + 25, gy + 3 * ch + 22, "strk1", down); });
    var across = A.g("mv"); [0, 1, 2].forEach(function (i) { A.arrow(gx - 18, gy + i * ch + 17, gx + 4 * cw + 30, gy + i * ch + 17, "strk3", across); });
    var lab = A.text(gx - 20, 30, "", { a: "start", size: 15, cls: "mono" });
    var shp = A.text(W - 14, 284, "", { a: "end", size: 14, cls: "mono" });
    function render(i) {
      A.op(down, i === 1 ? 1 : 0); A.op(across, i === 2 ? 1 : 0);
      colS.forEach(function (c) { A.op(c, i === 1 || i === 3 ? 1 : 0); });
      rowS.forEach(function (c) { A.op(c, i >= 2 ? 1 : 0); });
      cells.forEach(function (r) { r.forEach(function (c, j) { A.fill(c, i === 1 ? "p1" : i === 2 ? "p3" : "p0"); }); });
      A.set(lab, ["a = np.arange(1, 13).reshape(3, 4)", "a.sum(axis=0)", "a.sum(axis=1)", "a.sum(axis=0)  and  a.sum(axis=1)"][i]);
      A.set(shp, ["shape (3, 4)", "result shape (4,)", "result shape (3,)", "axis 0 goes down, axis 1 goes across"][i]);
    }
    return {
      w: W, h: H, title: spec.title || "Which way does axis go?",
      caps: ["A 2D array with 3 rows and 4 columns: shape (3, 4).",
        "<b>axis=0</b> collapses the rows: NumPy adds <b>down</b> each column and gives one number per column, 4 in all.",
        "<b>axis=1</b> collapses the columns: NumPy adds <b>across</b> each row and gives one number per row, 3 in all.",
        "The axis you name is the one that disappears. pandas uses the same rule: <code>df.sum(axis=0)</code> totals each column."],
      render: render, ms: 2600
    };
  });

  /* ---- pandas: a boolean mask selects rows ---- */
  D.def("mask", function (A, spec) {
    var W = 560, H = 300;
    var rows = [["Lahore", 420], ["Karachi", 180], ["Multan", 350], ["Quetta", 90], ["Sialkot", 510]], thr = 300;
    var wd = [110, 80], rh = 34, tx = 40, ty = 80;
    A.text(tx, 26, 'df[df["sales"] > 300]', { a: "start", size: 15, cls: "mono" });
    var hd = A.g("mv"); A.box(0, 0, 106, 28, "p3", hd, 4); A.text(53, 15, "city", { size: 13 }, hd); A.box(110, 0, 76, 28, "p3", hd, 4); A.text(148, 15, "sales", { size: 13 }, hd);
    A.move(hd, tx, ty - 34);
    var rs = rows.map(function (r) {
      var g = A.g("mv");
      g.c = [A.box(0, 0, 106, 28, "p0", g, 4), A.box(110, 0, 76, 28, "p0", g, 4)];
      A.text(53, 15, r[0], { size: 13, cls: "mono" }, g); A.text(148, 15, String(r[1]), { size: 13, cls: "mono" }, g);
      return g;
    });
    var mk = rows.map(function (r) { var ok = r[1] > thr; return A.cell(0, 0, 66, 28, ok ? "True" : "False", ok ? "p1" : "p2", null, { size: 13 }); });
    var mh = A.text(tx + 260, ty - 20, "mask", { size: 14, cls: "hand" });
    var kept = rows.map(function (r, k) { return k; }).filter(function (k) { return rows[k][1] > thr; });
    function render(i) {
      rows.forEach(function (r, k) {
        var ok = r[1] > thr;
        var y = ty + k * rh;
        if (i >= 3 && ok) y = ty + kept.indexOf(k) * rh;
        A.move(rs[k], tx, y);
        A.op(rs[k], i >= 2 && !ok ? (i >= 3 ? 0 : 0.25) : 1);
        rs[k].c.forEach(function (b) { b.classList.remove("p0", "p1"); b.classList.add(i >= 2 && ok ? "p1" : "p0"); });
        A.move(mk[k], tx + 228, ty + k * rh);
        A.op(mk[k], i >= 1 && i < 3 ? 1 : 0);
      });
      A.op(mh, i >= 1 && i < 3 ? 1 : 0);
    }
    return {
      w: W, h: H, title: spec.title || "Filtering rows with a boolean mask",
      caps: ["A table of sales by city.",
        '<b>df["sales"] &gt; 300</b> tests every row at once and gives a column of True and False: the <b>mask</b>.',
        "Putting the mask inside <b>df[...]</b> keeps the rows where it is True.",
        "The result is a new, smaller table with " + kept.length + " rows. The original df is not changed."],
      render: render, ms: 2400
    };
  });

  /* ---- SQL INSERT, UPDATE and DELETE ---- */
  D.def("crud", function (A, spec) {
    var W = 560, H = 300;
    var base = [[1, "Omar", 72], [2, "Noor", 91], [3, "Kamran", 55], [4, "Rabia", 48]];
    var wd = [50, 110, 80], tx = 120, ty = 82, rh = 32;
    var sqlT = A.text(W / 2, 26, "", { size: 13.5, cls: "mono" });
    var hd = A.g("mv"), x = 0;
    ["id", "name", "marks"].forEach(function (c, k) { A.box(x, 0, wd[k] - 4, 26, "p3", hd, 4); A.text(x + (wd[k] - 4) / 2, 14, c, { size: 13 }, hd); x += wd[k]; });
    A.move(hd, tx, ty - 32);
    function mkRow(r) {
      var g = A.g("mv"), xx = 0; g.b = []; g.t = [];
      r.forEach(function (v, k) { g.b.push(A.box(xx, 0, wd[k] - 4, 26, "p0", g, 4)); g.t.push(A.text(xx + (wd[k] - 4) / 2, 14, String(v), { size: 13, cls: "mono" }, g)); xx += wd[k]; });
      return g;
    }
    var rs = base.map(mkRow), nr = mkRow([5, "Saad", 84]);
    function paint(g, cls) { g.b.forEach(function (b) { b.classList.remove("p0", "p1", "p2", "p4"); b.classList.add(cls); }); }
    var info = A.text(W / 2, 262, "", { size: 14, cls: "hand" });
    function render(i) {
      rs.forEach(function (g, k) { A.move(g, tx, ty + k * rh); A.op(g, 1); paint(g, "p0"); });
      A.set(rs[2].t[2], i >= 2 ? "60" : "55");
      A.move(nr, i >= 1 ? tx : tx + 300, ty + 4 * rh); A.op(nr, i >= 1 ? 1 : 0); paint(nr, i === 1 ? "p1" : "p0");
      if (i === 2) { paint(rs[2], "p4"); }
      if (i === 3) { paint(rs[3], "p2"); }
      if (i >= 4) { A.op(rs[3], 0); A.move(nr, tx, ty + 3 * rh); }
      A.set(sqlT, ["SELECT * FROM members;", "INSERT INTO members VALUES (5, 'Saad', 84);", "UPDATE members SET marks = marks + 5 WHERE name = 'Kamran';",
        "DELETE FROM members WHERE marks < 50;", "DELETE FROM members WHERE marks < 50;", "SELECT * FROM members;"][i]);
      A.set(info, ["4 rows", "5 rows", "1 row changed", "1 row matches WHERE", "4 rows", "always test the WHERE with a SELECT first"][i]);
    }
    return {
      w: W, h: H, title: spec.title || "Changing a table: INSERT, UPDATE, DELETE",
      caps: ["A small members table with four rows (not the school database).",
        "<b>INSERT</b> adds a new row at the end of the table.",
        "<b>UPDATE</b> changes only the rows that match WHERE: Kamran's marks go from 55 to 60.",
        "<b>DELETE</b> first finds the rows that match WHERE. Only Rabia has marks below 50.",
        "Rabia's row is removed. The other rows are untouched.",
        "Without a WHERE clause, UPDATE and DELETE change <b>every</b> row. Run the same WHERE in a SELECT first to see which rows it hits."],
      render: render, ms: 2400
    };
  });

  /* ---- filling gaps: mean or median ---- */
  D.def("impute", function (A, spec) {
    var W = 560, H = 300;
    var vals = [25, null, 31, 40, null, 28, 95];
    var have = vals.filter(function (v) { return v !== null; });
    var mean = have.reduce(function (a, b) { return a + b; }, 0) / have.length;
    var srt = have.slice().sort(function (a, b) { return a - b; }), med = srt[Math.floor(srt.length / 2)];
    var cx = 70, cy = 40, rh = 32;
    A.text(cx + 40, cy - 14, "age", { size: 14, cls: "hand" });
    var cells = vals.map(function (v, k) { return A.cell(cx, cy + k * rh, 80, 28, v === null ? "NaN" : String(v), v === null ? "p2" : "p0", null, { size: 14 }); });
    var meanC = A.chip(240, 70, 170, 36, "mean " + F(mean, 1), "p4", 15);
    var medC = A.chip(240, 130, 170, 36, "median " + F(med), "p1", 15);
    var outA = A.g("mv"); A.arrow(cx + 90, cy + 6 * rh + 14, 300, 110, "strk2", outA, 0.2); A.text(320, 220, "95 pulls the mean up", { size: 13, cls: "hand t2" }, outA);
    var cnt = A.text(W - 16, 30, "", { a: "end", size: 14, cls: "mono" });
    function render(i) {
      vals.forEach(function (v, k) {
        if (v !== null) return;
        A.set(cells[k].t, i >= 3 ? String(med) : "NaN");
        A.fill(cells[k], i >= 3 ? "p1" : "p2");
        A.cls(cells[k].b, "hl", i === 1);
      });
      A.op(meanC, i >= 2 ? 1 : 0); A.op(medC, i >= 2 ? 1 : 0); A.op(outA, i === 2 ? 1 : 0);
      A.set(cnt, ["", "df['age'].isna().sum() = 2", "", "df['age'].fillna(df['age'].median())"][i]);
    }
    return {
      w: W, h: H, title: spec.title || "Filling missing values",
      caps: ["A column of ages with two gaps. pandas marks each missing number with a special not-a-number value.",
        "<code>isna()</code> finds the gaps: 2 of 7 values are missing.",
        "Work out a fill value from the values that exist. The mean is " + F(mean, 1) + " because one age of 95 pulls it up; the median is " + F(med) + ".",
        "Fill both gaps with the median. It is the safer choice when the column has outliers or is skewed."],
      render: render, ms: 2600
    };
  });

  /* ---- a histogram is a count per bin ---- */
  D.def("hist", function (A, spec) {
    var W = 560, H = 300, vals = spec.vals || [3, 7, 8, 12, 14, 15, 19];
    var bw = 100, bx = 70, base = 262, unit = 30;
    for (var b = 0; b <= 4; b++) { A.line(bx + b * bw, base - 4, bx + b * bw, base + 4, "thin"); A.text(bx + b * bw, base + 16, String(b * 5), { size: 12, cls: "mono" }); }
    A.line(bx - 10, base, bx + 4 * bw + 10, base);
    var bars = [0, 1, 2, 3].map(function (k) { var g = A.box(bx + k * bw + 6, base - 1, bw - 12, 1, "p3", null, 4); return g; });
    var balls = vals.map(function (v, k) { var g = A.cell(60 + k * 62, 34, 46, 30, String(v), "p1", null, { size: 14, r: 14 }); return g; });
    var cntT = [0, 1, 2, 3].map(function (k) { return A.text(bx + k * bw + bw / 2, base - 10, "", { size: 14, cls: "mono", bold: true }); });
    function render(i) {
      var c = [0, 0, 0, 0];
      vals.forEach(function (v, k) {
        var bin = Math.min(Math.floor(v / 5), 3);
        if (k < i) {
          A.move(balls[k], bx + bin * bw + bw / 2 - 23, base - 34 - c[bin] * 32);
          c[bin]++;
        } else A.move(balls[k], 60 + k * 62, 34);
        A.op(balls[k], i > vals.length ? 0 : 1);
      });
      var done = i > vals.length;
      bars.forEach(function (bar, k) {
        var h = done ? c[k] * 32 : 1;
        bar.setAttribute("d", A.rrect(bx + k * bw + 6, base - h, bw - 12, Math.max(1, h), 4));
        A.op(bar, done ? 1 : 0);
        A.set(cntT[k], done ? String(c[k]) : "");
        if (done) cntT[k].setAttribute("y", base - h - 12);
      });
    }
    var caps = ["Seven values and four bins of width 5: 0 to 5, 5 to 10, 10 to 15 and 15 to 20."];
    vals.forEach(function (v) { var bin = Math.min(Math.floor(v / 5), 3); caps.push(v + " falls in the bin " + bin * 5 + " to " + (bin * 5 + 5) + "."); });
    caps.push("Each bar's height is just the count in its bin. That is all a <b>histogram</b> is; the bin width changes how it looks, so try a few.");
    return { w: W, h: H, title: spec.title || "How a histogram is built", caps: caps, render: render, ms: 1500 };
  });

  /* ---- Gini impurity before and after a split ---- */
  D.def("gini", function (A, spec) {
    var W = 560, H = 300;
    var lab = ["yes", "yes", "yes", "no", "no", "no"], goLeft = [1, 1, 1, 1, 0, 0];
    var px = 230, py = 40;
    var node = A.box(px - 20, py - 18, 140, 58, "p0", null, 12);
    var q = A.text(px + 50, py + 54, "hours > 4 ?", { size: 13, cls: "mono" });
    var dots = lab.map(function (l) { return A.dot(0, 0, 9, (l === "yes" ? "s1" : "s2") + " mv"); });
    function put(d, x, y) { A.move(d, x, y); }
    var lBox = A.box(60, 160, 170, 58, "p0", null, 12), rBox = A.box(330, 160, 170, 58, "p0", null, 12);
    var arr = A.g("mv"); A.arrow(px + 20, py + 66, 150, 156, "", arr); A.arrow(px + 80, py + 66, 410, 156, "", arr);
    A.text(170, 120, "no", { size: 13, cls: "hand" }, arr); A.text(390, 120, "yes", { size: 13, cls: "hand" }, arr);
    var gP = A.text(px + 170, py + 12, "", { a: "start", size: 14, cls: "mono" });
    var gL = A.text(145, 236, "", { size: 14, cls: "mono" }), gR = A.text(415, 236, "", { size: 14, cls: "mono" });
    var tot = A.text(W / 2, 278, "", { size: 14.5, cls: "mono", bold: true });
    function render(i) {
      var li = 0, ri = 0;
      lab.forEach(function (l, k) {
        if (i >= 2) {
          if (goLeft[k]) { put(dots[k], 102 + li * 22, 189); li++; }
          else { put(dots[k], 402 + ri * 26, 189); ri++; }
        } else put(dots[k], px - 2 + k * 20, py + 11);
      });
      A.op(q, i >= 1 ? 1 : 0); A.op(arr, i >= 2 ? 1 : 0); A.op(lBox, i >= 2 ? 1 : 0); A.op(rBox, i >= 2 ? 1 : 0);
      A.set(gP, i >= 1 ? "Gini = 1 − 0.5² − 0.5² = 0.5" : "");
      A.set(gL, i >= 3 ? "1 − 0.75² − 0.25² = 0.375" : "");
      A.set(gR, i >= 3 ? "pure: Gini = 0" : "");
      A.set(tot, i >= 4 ? "after = 4/6 × 0.375 + 2/6 × 0 = 0.25,  gain = 0.5 − 0.25 = 0.25" : "");
    }
    return {
      w: W, h: H, title: spec.title || "Choosing a split with Gini impurity",
      caps: ["A node with six rows: three <b>yes</b> (teal) and three <b>no</b> (red).",
        "A half-and-half node is as mixed as two classes can be: <b>Gini impurity</b> 0.5.",
        "Try the question <code>hours &gt; 4</code>. Four rows go left and two go right.",
        "The left child is mostly yes (impurity 0.375). The right child is all no, so it is pure (0).",
        "Weight each child by its size and compare with the parent. The tree tries every question and keeps the one with the biggest <b>gain</b>."],
      render: render, ms: 2600
    };
  });

  /* ---- a confounder makes two things move together ---- */
  D.def("confounder", function (A, spec) {
    var W = 560, H = 300;
    function spark(g, x, y, cls) {
      var d = "M" + x + " " + (y + 20), pts = [20, 16, 8, 2, 6, 14, 20];
      pts.forEach(function (v, k) { d += " L" + (x + k * 14) + " " + (y + v); });
      A.path(d, "ink " + cls, g);
    }
    var ice = A.g("mv"); A.box(30, 190, 170, 72, "p1", ice, 12); A.text(115, 208, "ice cream sales", { size: 14, cls: "hand" }, ice); spark(ice, 72, 222, "strk1");
    var drown = A.g("mv"); A.box(360, 190, 170, 72, "p2", drown, 12); A.text(445, 208, "drownings", { size: 14, cls: "hand" }, drown); spark(drown, 402, 222, "strk2");
    var temp = A.g("mv"); A.box(195, 26, 170, 72, "p4", temp, 12); A.text(280, 44, "hot weather", { size: 14, cls: "hand" }, temp); spark(temp, 237, 58, "strk4");
    var link = A.g("mv"); A.arrow(206, 226, 354, 226, "", link); A.text(280, 212, "causes?", { size: 13, cls: "hand" }, link);
    var cross = A.g("mv"); A.line(262, 210, 298, 242, "strk2", cross); A.line(298, 210, 262, 242, "strk2", cross);
    var arrs = A.g("mv"); A.arrow(230, 100, 130, 186, "strk4", arrs); A.arrow(330, 100, 430, 186, "strk4", arrs);
    var r = A.text(280, 282, "", { size: 14, cls: "mono" });
    function render(i) {
      A.op(temp, i >= 1 ? 1 : 0); A.op(arrs, i >= 1 ? 1 : 0);
      A.op(link, i === 0 ? 1 : i >= 2 ? 0.35 : 0.6); A.op(cross, i >= 2 ? 1 : 0);
      A.set(r, ["correlation is high", "both follow the weather", "", "compare days with the same weather"][i]);
    }
    return {
      w: W, h: H, title: spec.title || "Correlation is not causation",
      caps: ["Ice cream sales and drownings rise and fall together, month after month. Does ice cream cause drowning?",
        "A third thing, <b>hot weather</b>, drives both: more people buy ice cream and more people swim.",
        "The weather is a <b>confounder</b>. Once you know it, ice cream tells you nothing more about drownings.",
        "To test a cause, compare like with like (days with the same weather) or run an experiment."],
      render: render, ms: 2600
    };
  });
})();
/* Dry run viewer: step through a real, recorded run of a short program, line by line.
   Original code for amjad26.github.io (Muhammad Amjad Raza). Licensed with the site under CC BY-NC-ND 4.0.
   Markup: <div class="dsdry" data-spec='{"lines":[...],"steps":[...]}'></div>        (Python)
           <div class="dsdry" data-spec='{"sql":"...","steps":[...]}'></div>          (SQL, clause by clause) */
(function () {
  "use strict";
  if (window.DSDRY) return;
  var css = [
    ".dsdry-fig{margin:1.25rem 0 1.75rem}",
    ".dsdry-fig>figcaption{font-size:.92rem;opacity:.8;margin-top:.4rem}",
    ".dsdry{border:1.5px solid var(--line);border-radius:14px;padding:.7rem;background:var(--ink-2,transparent);color:var(--paper)}",
    ".dr-head{display:flex;align-items:center;gap:.55rem;flex-wrap:wrap;margin:0 .1rem .55rem}",
    ".dr-badge{font-family:var(--mono);font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;padding:.15rem .55rem;border-radius:999px;background:var(--accent);color:var(--ink)}",
    ".dr-head b{font-size:1rem}",
    ".dr-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:.6rem}",
    "@media (max-width:760px){.dr-grid{grid-template-columns:minmax(0,1fr)}}",
    ".dr-box{border:1px solid var(--line);border-radius:10px;background:var(--code-bg,rgba(127,127,127,.06));min-width:0}",
    ".dr-lbl{font-family:var(--mono);font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;opacity:.7;margin:0;padding:.35rem .6rem;border-bottom:1px solid var(--line)}",
    ".dr-code{max-height:23.5rem;overflow:auto;padding:.3rem 0;font-family:var(--mono);font-size:.84rem;line-height:1.55}",
    ".dr-ln{display:flex;white-space:pre;padding:0 .6rem 0 0;border-left:3px solid transparent;transition:background .25s ease}",
    ".dr-ln .dr-no{flex:none;width:2.4rem;text-align:right;padding-right:.7rem;opacity:.45;user-select:none}",
    ".dr-ln code{font:inherit;background:none;padding:0;color:inherit}",
    ".dr-ln.cur{background:var(--accent-soft,rgba(245,158,11,.18));border-left-color:var(--accent)}",
    ".dr-ln.cur .dr-no{opacity:1;color:var(--accent);font-weight:700}",
    ".dr-ln.call{background:rgba(139,92,246,.16);border-left-color:var(--violet)}",
    ".dr-ln.seen .dr-no{opacity:.75}",
    ".dr-k{color:var(--violet)}.dr-s{color:var(--teal)}.dr-c{opacity:.55;font-style:italic}.dr-d{color:var(--rose)}",
    ".dr-side{display:flex;flex-direction:column;gap:.6rem;min-width:0}",
    ".dr-vars{padding:.35rem .5rem .5rem;max-height:17rem;overflow:auto}",
    ".dr-frame+.dr-frame{margin-top:.45rem;padding-top:.4rem;border-top:1px dashed var(--line)}",
    ".dr-fn{font-family:var(--mono);font-size:.78rem;color:var(--violet);margin:.1rem 0 .2rem}",
    ".dr-vt{width:100%;border-collapse:collapse;font-family:var(--mono);font-size:.82rem}",
    ".dr-vt td{padding:.18rem .35rem;vertical-align:top;border-bottom:1px solid rgba(127,127,127,.15)}",
    ".dr-vt td:first-child{width:1%;white-space:nowrap;opacity:.8}",
    ".dr-vt td:last-child{word-break:break-word}",
    ".dr-vt tr.chg td{background:var(--accent-soft,rgba(245,158,11,.18))}",
    ".dr-vt tr.chg td:first-child{opacity:1;font-weight:700}",
    ".dr-old{opacity:.5;text-decoration:line-through;margin-right:.4rem}",
    ".dr-none{font-size:.85rem;opacity:.6;margin:.2rem 0}",
    ".dr-df{border-collapse:collapse;font-size:.76rem;margin:.15rem 0}",
    ".dr-df th,.dr-df td{border:1px solid rgba(127,127,127,.3);padding:.08rem .35rem;text-align:right;white-space:nowrap}",
    ".dr-df th{font-weight:600;background:rgba(127,127,127,.1)}",
    ".dr-df .ix{opacity:.6;text-align:left}",
    ".dr-dfm{font-size:.72rem;opacity:.65}",
    ".dr-out pre{margin:0;padding:.45rem .6rem;min-height:3.2rem;max-height:12rem;overflow:auto;font-family:var(--mono);font-size:.82rem;white-space:pre-wrap;background:none;border:0}",
    ".dr-out .new{background:var(--accent-soft,rgba(245,158,11,.18));border-radius:3px}",
    ".dr-note{margin:.6rem .15rem .1rem;min-height:2.6em;font-size:.98rem;line-height:1.45}",
    ".dr-note .dr-at{font-family:var(--mono);font-size:.8rem;padding:.08rem .45rem;border-radius:6px;background:var(--accent);color:var(--ink);margin-right:.45rem;white-space:nowrap}",
    ".dr-note .dr-at.call{background:var(--violet);color:#fff}",
    ".dr-note code{font-size:.9em}",
    ".dr-guess{display:inline-flex;align-items:center;gap:.35rem;font-size:.85rem;opacity:.85;cursor:pointer;margin-left:.2rem}",
    ".dr-q{font:inherit;font-family:var(--mono);font-size:.8rem;border:1.5px dashed var(--accent);background:transparent;color:var(--accent);border-radius:6px;padding:0 .45rem;cursor:pointer}",
    ".dr-sql{font-family:var(--mono);font-size:.86rem;line-height:1.6;padding:.45rem .7rem;white-space:pre-wrap;word-break:break-word}",
    ".dr-sql mark{background:var(--accent-soft,rgba(245,158,11,.25));color:inherit;border-bottom:2px solid var(--accent);border-radius:3px;padding:0 .1rem}",
    ".dr-tbl{padding:.4rem .5rem .5rem;overflow:auto;max-height:20rem}",
    ".dr-tbl table{border-collapse:collapse;font-family:var(--mono);font-size:.8rem}",
    ".dr-tbl th,.dr-tbl td{border:1px solid rgba(127,127,127,.3);padding:.15rem .5rem;text-align:left;white-space:nowrap}",
    ".dr-tbl th{background:rgba(127,127,127,.12)}",
    ".dr-tbl tr.drop td{opacity:.4;text-decoration:line-through}",
    ".dr-tbl tr.g0 td{background:rgba(20,184,166,.14)}.dr-tbl tr.g1 td{background:rgba(139,92,246,.14)}.dr-tbl tr.g2 td{background:rgba(245,158,11,.16)}.dr-tbl tr.g3 td{background:rgba(244,63,94,.12)}.dr-tbl tr.g4 td{background:rgba(59,130,246,.13)}",
    ".dr-tcap{font-size:.82rem;opacity:.75;margin:.35rem 0 0}",
    ".dsdry-table{margin-top:.6rem}",
    ".dsdry-table table{border-collapse:collapse;font-family:var(--mono);font-size:.78rem;margin-top:.4rem}",
    ".dsdry-table th,.dsdry-table td{border:1px solid var(--line);padding:.18rem .45rem;text-align:left;vertical-align:top}",
    ".dsdry-table th{background:rgba(127,127,127,.12);white-space:nowrap}",
    ".dsdry-table td.u{opacity:.45}",
    ".dsdry-table td.c{font-weight:700}",
    ".dsdry-table tbody tr{cursor:pointer}",
    ".dsdry-table tbody tr:hover td,.dsdry-table tbody tr.on td{background:var(--accent-soft,rgba(245,158,11,.18))}",
    ".dsdry-table .tw{overflow:auto;max-height:26rem}"
  ].join("\n");

  function addCss() {
    if (document.getElementById("dsdry-css")) return;
    var st = document.createElement("style");
    st.id = "dsdry-css";
    st.textContent = css;
    document.head.appendChild(st);
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  var KW = /\b(def|return|for|in|if|elif|else|while|import|from|as|print|and|or|not|True|False|None|lambda|break|continue|with|range|len|sum)\b/g;
  function hiPy(line) {
    var out = "", i = 0, m;
    var re = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
    while ((m = re.exec(line))) {
      out += hiRest(line.slice(i, m.index));
      out += m[1] ? '<span class="dr-c">' + esc(m[1]) + "</span>" : '<span class="dr-s">' + esc(m[2]) + "</span>";
      i = re.lastIndex;
    }
    return out + hiRest(line.slice(i));
  }
  function hiRest(s) {
    return esc(s).replace(KW, '<span class="dr-k">$1</span>').replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="dr-d">$1</span>');
  }

  function dfHtml(v) {
    var h = '<table class="dr-df"><thead><tr><th class="ix"></th>' + v.df.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
    v.rows.forEach(function (r, k) { h += '<tr><td class="ix">' + esc(v.ix[k]) + "</td>" + r.map(function (x) { return "<td>" + esc(typeof x === "string" ? x : "…") + "</td>"; }).join("") + "</tr>"; });
    h += "</tbody></table>";
    var meta = v.series ? "Series, " + v.shape[0] + " values" : "DataFrame, " + v.shape[0] + " rows × " + v.shape[1] + " columns";
    if (v.more) meta += ", first 8 shown";
    return h + '<div class="dr-dfm">' + meta + "</div>";
  }
  function valHtml(v) { return typeof v === "string" ? esc(v) : dfHtml(v); }

  /* ---------- Python dry run ---------- */
  function mountPy(host, spec) {
    var steps = spec.steps, n = steps.length;
    host.innerHTML = "";
    var head = el("div", "dr-head", '<span class="dr-badge">Dry run</span><b></b>');
    head.lastChild.textContent = spec.title || "Step through the program";
    host.appendChild(head);
    var grid = el("div", "dr-grid");
    var codeBox = el("div", "dr-box");
    codeBox.appendChild(el("p", "dr-lbl", "Code"));
    var code = el("div", "dr-code");
    var lineEls = spec.lines.map(function (ln, k) {
      var d = el("div", "dr-ln", '<span class="dr-no">' + (k + 1) + "</span><code>" + (hiPy(ln) || " ") + "</code>");
      code.appendChild(d);
      return d;
    });
    codeBox.appendChild(code);
    var side = el("div", "dr-side");
    var varBox = el("div", "dr-box");
    varBox.appendChild(el("p", "dr-lbl", "Variables after the line runs"));
    var vars = el("div", "dr-vars");
    varBox.appendChild(vars);
    var outBox = el("div", "dr-box dr-out");
    outBox.appendChild(el("p", "dr-lbl", "Output"));
    var pre = el("pre");
    outBox.appendChild(pre);
    side.appendChild(varBox); side.appendChild(outBox);
    grid.appendChild(codeBox); grid.appendChild(side);
    host.appendChild(grid);
    var note = el("p", "dr-note"); note.setAttribute("aria-live", "polite");
    host.appendChild(note);
    var prog = el("div", "da-prog", "<i></i>");
    host.appendChild(prog);
    var bar = el("div", "da-bar");
    host.appendChild(bar);
    var guessing = false, revealed = {};
    var ctl = controls(bar, n, function (i) { draw(i); });
    var lab = el("label", "dr-guess", '<input type="checkbox"> Guess first');
    lab.title = "Hide each new value until you have worked it out";
    bar.insertBefore(lab, bar.lastChild);
    lab.firstChild.addEventListener("change", function () { guessing = this.checked; revealed = {}; draw(ctl.i()); });

    function prevVal(i, fn, name) {
      for (var j = i - 1; j >= 0; j--) {
        var fr = steps[j].fr;
        for (var a = 0; a < fr.length; a++) if (fr[a].n === fn) {
          for (var b = 0; b < fr[a].v.length; b++) if (fr[a].v[b][0] === name) return fr[a].v[b][1];
        }
      }
      return null;
    }
    function draw(i) {
      var s = steps[i];
      lineEls.forEach(function (e, k) { e.classList.remove("cur", "call"); });
      for (var j = 0; j <= i; j++) { var le = lineEls[steps[j].l - 1]; if (le) le.classList.add("seen"); }
      for (j = i + 1; j < n; j++) { le = lineEls[steps[j].l - 1]; if (le && !seenBefore(steps[j].l, i)) le.classList.remove("seen"); }
      var cur = lineEls[s.l - 1];
      var endL = (spec.span && spec.span[s.l] && s.ev !== "call") ? spec.span[s.l] : s.l;
      for (j = s.l; j <= endL; j++) if (lineEls[j - 1]) lineEls[j - 1].classList.add(s.ev === "call" ? "call" : "cur");
      if (cur) {
        var top = cur.offsetTop - code.offsetTop, h = code.clientHeight;
        if (top < code.scrollTop + 8 || top > code.scrollTop + h - 40) code.scrollTop = Math.max(0, top - h / 3);
      }
      // variables
      var h2 = "";
      s.fr.forEach(function (fr) {
        h2 += '<div class="dr-frame"><p class="dr-fn">' + esc(fr.n === "Variables" ? "Program" : "Inside " + fr.n) + "</p>";
        if (!fr.v.length) h2 += '<p class="dr-none">No variables yet.</p>';
        else {
          h2 += '<table class="dr-vt"><tbody>';
          fr.v.forEach(function (it) {
            var chg = it[2] && s.ev !== "ret";
            var key = i + "|" + fr.n + "|" + it[0];
            var cell;
            if (chg && guessing && !revealed[key]) cell = '<button type="button" class="dr-q" data-k="' + esc(key) + '">? show</button>';
            else {
              var old = chg ? prevVal(i, fr.n, it[0]) : null;
              cell = (old !== null && typeof old === "string" && typeof it[1] === "string" && old.length < 40 ? '<span class="dr-old">' + esc(old) + "</span>" : "") + valHtml(it[1]);
            }
            h2 += "<tr" + (chg ? ' class="chg"' : "") + "><td>" + esc(it[0]) + "</td><td>" + cell + "</td></tr>";
          });
          h2 += "</tbody></table>";
        }
        h2 += "</div>";
      });
      vars.innerHTML = h2;
      // output so far
      var acc = "";
      for (j = 0; j < i; j++) acc += steps[j].o;
      var nw = s.o;
      if (nw && guessing && !revealed[i + "|out"]) pre.innerHTML = esc(acc) + '<button type="button" class="dr-q" data-k="' + i + '|out">? what does it print</button>';
      else pre.innerHTML = esc(acc) + (nw ? '<span class="new">' + esc(nw) + "</span>" : "");
      pre.scrollTop = pre.scrollHeight;
      var hid = guessing && ((nw && !revealed[i + "|out"]) || /class="dr-q"/.test(h2));
      var at = s.ev === "call" ? "Call" : s.ev === "ret" ? "Line " + s.l + ", return" : "Line " + s.l;
      note.innerHTML = '<span class="dr-at' + (s.ev === "call" ? " call" : "") + '">' + at + "</span>" + (s.note || (s.o ? "The line prints the highlighted output." : "The line runs.")).replace(hid ? /<code class="dv">[\s\S]*?<\/code>/g : /$^/, '<code class="dv">?</code>');
      prog.firstChild.style.width = (n > 1 ? 100 * i / (n - 1) : 100) + "%";
      if (host._tbl) host._tbl.forEach(function (tr, k) { tr.classList.toggle("on", k === i); });
    }
    function seenBefore(line, i) { for (var j = 0; j <= i; j++) if (steps[j].l === line) return true; return false; }
    host.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".dr-q");
      if (!b) return;
      revealed[b.getAttribute("data-k")] = true;
      draw(ctl.i());
    });
    linkTable(host, ctl);
    ctl.go(0);
  }

  /* ---------- SQL dry run: one step per clause, in the order the database runs them ---------- */
  function mountSql(host, spec) {
    var steps = spec.steps, n = steps.length;
    host.innerHTML = "";
    var head = el("div", "dr-head", '<span class="dr-badge">Dry run</span><b></b>');
    head.lastChild.textContent = spec.title || "Step through the query";
    host.appendChild(head);
    var qBox = el("div", "dr-box");
    qBox.appendChild(el("p", "dr-lbl", "Query"));
    var q = el("div", "dr-sql");
    qBox.appendChild(q);
    host.appendChild(qBox);
    var tBox = el("div", "dr-box");
    tBox.style.marginTop = ".6rem";
    var tl = el("p", "dr-lbl", "Rows at this step");
    tBox.appendChild(tl);
    var tw = el("div", "dr-tbl");
    tBox.appendChild(tw);
    host.appendChild(tBox);
    var note = el("p", "dr-note"); note.setAttribute("aria-live", "polite");
    host.appendChild(note);
    var prog = el("div", "da-prog", "<i></i>");
    host.appendChild(prog);
    var bar = el("div", "da-bar");
    host.appendChild(bar);
    var ctl = controls(bar, n, draw);
    function draw(i) {
      var s = steps[i], sql = spec.sql, h = "";
      var a = s.hl ? sql.indexOf(s.hl) : -1;
      if (a >= 0) h = esc(sql.slice(0, a)) + "<mark>" + esc(s.hl) + "</mark>" + esc(sql.slice(a + s.hl.length));
      else h = esc(sql);
      q.innerHTML = h;
      var t = s.table, th = "<table><thead><tr>" + t.cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
      t.rows.forEach(function (r, k) {
        var m = t.mark ? t.mark[k] : "";
        th += "<tr" + (m ? ' class="' + m + '"' : "") + ">" + r.map(function (x) { return "<td>" + esc(x === null ? "NULL" : x) + "</td>"; }).join("") + "</tr>";
      });
      th += "</tbody></table>";
      if (s.tcap) th += '<p class="dr-tcap">' + s.tcap + "</p>";
      tw.innerHTML = th;
      note.innerHTML = '<span class="dr-at">' + (i + 1) + ". " + esc(s.clause) + "</span>" + s.note;
      prog.firstChild.style.width = (n > 1 ? 100 * i / (n - 1) : 100) + "%";
      if (host._tbl) host._tbl.forEach(function (tr, k) { tr.classList.toggle("on", k === i); });
    }
    linkTable(host, ctl);
    ctl.go(0);
  }

  function controls(bar, n, draw) {
    var i = 0, playing = false, timer = null;
    function B(label, title, fn) {
      var b = document.createElement("button");
      b.type = "button"; b.innerHTML = label; b.title = title; b.setAttribute("aria-label", title);
      b.addEventListener("click", fn); bar.appendChild(b); return b;
    }
    var bFirst = B("&#8634;", "Start again", function () { stop(); go(0); });
    var bBack = B("&#9664;", "Previous step", function () { stop(); go(i - 1); });
    var bPlay = B("&#9654; Play", "Play or pause", function () { if (playing) stop(); else { if (i >= n - 1) go(0); play(); } });
    var bNext = B("Next &#9654;", "Next step", function () { stop(); go(i + 1); });
    var cnt = el("span", "da-n");
    bar.appendChild(cnt);
    function go(k) {
      i = Math.max(0, Math.min(n - 1, k));
      draw(i);
      cnt.textContent = "Step " + (i + 1) + " / " + n;
      bBack.disabled = i === 0; bNext.disabled = i === n - 1;
    }
    function play() {
      playing = true; bPlay.innerHTML = "&#10074;&#10074; Pause"; bPlay.classList.add("on");
      (function tick() { timer = setTimeout(function () { if (!playing) return; if (i >= n - 1) { stop(); return; } go(i + 1); tick(); }, 1500); })();
    }
    function stop() { playing = false; clearTimeout(timer); bPlay.innerHTML = "&#9654; Play"; bPlay.classList.remove("on"); }
    bar.parentNode && bar.parentNode.addEventListener("keydown", function (e) {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight") { stop(); go(i + 1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { stop(); go(i - 1); e.preventDefault(); }
    });
    return { go: go, i: function () { return i; }, stop: stop };
  }

  /* the static trace table next to the viewer: a click on a row jumps to that step */
  function linkTable(host, ctl) {
    var fig = host.closest(".dsdry-fig");
    var t = fig && fig.querySelector(".dsdry-table tbody");
    if (!t) return;
    host._tbl = Array.prototype.slice.call(t.querySelectorAll("tr"));
    host._tbl.forEach(function (tr, k) {
      tr.addEventListener("click", function () { ctl.stop(); ctl.go(k); host.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    });
  }

  function mount(host) {
    if (host._dr) return;
    host._dr = true;
    var spec;
    try { spec = JSON.parse(host.getAttribute("data-spec")); } catch (e) { return; }
    host.setAttribute("tabindex", "0");
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "Dry run: " + (spec.title || "step through the code"));
    try { if (spec.sql) mountSql(host, spec); else mountPy(host, spec); }
    catch (err) { host.innerHTML = '<p class="sol-note">This dry run could not be shown here. The table below has every step.</p>'; if (window.console) console.error(err); }
  }
  function init(root) {
    var list = (root || document).querySelectorAll(".dsdry");
    if (!list.length) return;
    addCss();
    for (var k = 0; k < list.length; k++) mount(list[k]);
  }
  window.DSDRY = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else setTimeout(function () { init(); }, 0);
})();
