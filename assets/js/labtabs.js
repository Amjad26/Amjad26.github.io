/* labtabs.js: interactive tabs for lab pages (core + quiz + concept cards).
   Written for amjad26.github.io. Course packs live in assets/js/lt/<pack>.js and
   register their widget kinds with LT.register(kind, fn). */
(function () {
  "use strict";
  var LT = window.LT = window.LT || {};
  LT.kinds = LT.kinds || {};
  var waiting = {};          // kind -> [callbacks]
  var loaded = {};           // pack -> promise

  /* ---------- small helpers shared by every pack ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  LT.esc = esc;
  // h("div.cls#id", {attr}, children...) : children may be strings (text), nodes or arrays
  LT.h = function (sel, attrs) {
    var m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i) || [];
    var el = document.createElement(m[1] || "div");
    (m[2] || "").replace(/([.#])([\w-]+)/g, function (_, t, v) { if (t === ".") el.classList.add(v); else el.id = v; });
    var kids = [].slice.call(arguments, 2);
    if (attrs && (attrs.nodeType || typeof attrs !== "object" || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.keys(v).forEach(function (s) { el.style.setProperty(s, v[s]); });
      else el.setAttribute(k, v === true ? "" : v);
    });
    (function add(list) { list.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else el.appendChild(c.nodeType ? c : document.createTextNode(String(c))); }); })(kids);
    return el;
  };
  var h = LT.h;
  LT.frag = function (html) { var t = document.createElement("template"); t.innerHTML = html; return t.content; };
  LT.btn = function (label, fn, cls) { return h("button.btn.small" + (cls ? "." + cls.split(" ").join(".") : ""), { type: "button", onclick: fn }, label); };
  LT.fmt = function (x, d) {
    if (typeof x !== "number" || !isFinite(x)) return String(x);
    if (d == null) d = 4;
    var a = Math.abs(x);
    if (a !== 0 && (a < 1e-3 || a >= 1e7)) return x.toExponential(Math.max(1, d - 1)).replace("e+", "e");
    return String(+x.toFixed(d));
  };
  LT.rng = function (seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  LT.shuffle = function (a, r) { r = r || Math.random; a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  LT.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  LT.store = function (k, v) { try { if (v === undefined) return window.localStorage.getItem(k); window.localStorage.setItem(k, v); } catch (e) { return null; } };
  // add a pack's own CSS once: LT.css("pack-id", "css text")
  LT.css = function (id, text) { if (document.getElementById("ltcss-" + id)) return; var st = document.createElement("style"); st.id = "ltcss-" + id; st.textContent = text; document.head.appendChild(st); };
  var uid = 0; LT.uid = function (p) { return (p || "lt") + (++uid); };

  // labelled controls
  LT.field = function (label, input, hint) {
    var id = input.id || (input.id = LT.uid("ltf"));
    return h("label.lt-field", { for: id }, h("span", label), input, hint ? h("small", hint) : null);
  };
  LT.input = function (val, opts) {
    opts = opts || {};
    var i = h("input", { type: opts.type || "text", value: val == null ? "" : val, spellcheck: "false", autocomplete: "off", size: opts.size, min: opts.min, max: opts.max, step: opts.step, placeholder: opts.ph, "aria-label": opts.label });
    if (opts.mono !== false) i.classList.add("lt-mono");
    if (opts.on) i.addEventListener(opts.change ? "change" : "input", opts.on);
    return i;
  };
  LT.select = function (options, val, on, label) {
    var s = h("select", { "aria-label": label });
    options.forEach(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; var op = h("option", { value: v }, t); if (String(v) === String(val)) op.selected = true; s.appendChild(op); });
    if (on) s.addEventListener("change", on);
    return s;
  };
  LT.slider = function (label, min, max, step, val, on, fmt) {
    var out = h("b.lt-mono");
    var r = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label });
    function show() { out.textContent = fmt ? fmt(+r.value) : r.value; }
    r.addEventListener("input", function () { show(); on(+r.value); }); show();
    var w = h("label.lt-slider", h("span", label), r, out);
    w.input = r; w.set = function (v) { r.value = v; show(); };
    return w;
  };
  LT.row = function () { return h("div.lt-row", [].slice.call(arguments)); };
  LT.note = function (html) { return h("p.lt-note", { html: html }); };
  LT.table = function (heads, rows, opts) {
    opts = opts || {};
    var t = h("table.lt-tbl" + (opts.cls ? "." + opts.cls : ""));
    if (opts.caption) t.appendChild(h("caption", opts.caption));
    if (heads) t.appendChild(h("thead", h("tr", heads.map(function (x) { return h("th", { html: String(x) }); }))));
    var b = h("tbody");
    rows.forEach(function (r, i) {
      var tr = h("tr");
      if (opts.hi && opts.hi(i, r)) tr.className = "hi";
      r.forEach(function (c) { tr.appendChild(h("td", { html: c == null ? "" : String(c) })); });
      b.appendChild(tr);
    });
    t.appendChild(b);
    return h("div.lt-tw", t);
  };
  LT.stats = function (pairs) { return h("div.lt-stats", pairs.map(function (p) { return h("span", p[0] + " ", h("b", { html: String(p[1]) })); })); };
  LT.out = function (cls) { return h("div.lt-out" + (cls ? "." + cls : "")); };
  LT.err = function () { return h("p.lt-errmsg", { role: "status" }); };

  /* ---------- SVG helpers ---------- */
  var NS = "http://www.w3.org/2000/svg";
  LT.svg = function (tag, attrs, kids) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (kids != null) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) { if (c == null) return; e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  };
  // line chart: series = [{name, pts:[[x,y]...], cls:"s0"|"s1"|"s2"|"s3", dots:true}]
  LT.chart = function (series, o) {
    o = o || {};
    var W = o.w || 560, H = o.h || 260, L = 48, R = 14, T = 16, B = 34;
    var xs = [], ys = [];
    series.forEach(function (s) { s.pts.forEach(function (p) { if (isFinite(p[0]) && isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } }); });
    if (o.xr) xs.push(o.xr[0], o.xr[1]); if (o.yr) ys.push(o.yr[0], o.yr[1]);
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if (!xs.length) { x0 = 0; x1 = 1; y0 = 0; y1 = 1; }
    if (x0 === x1) { x0 -= 1; x1 += 1; } if (y0 === y1) { y0 -= 1; y1 += 1; }
    if (o.yr) { y0 = o.yr[0]; y1 = o.yr[1]; } if (o.xr) { x0 = o.xr[0]; x1 = o.xr[1]; }
    var pad = (y1 - y0) * 0.06; if (!o.yr) { y1 += pad; if (y0 !== 0) y0 -= pad; }
    function X(x) { return L + (x - x0) / (x1 - x0) * (W - L - R); }
    function Y(y) { return H - B - (y - y0) / (y1 - y0) * (H - T - B); }
    var svg = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-chart", role: "img", "aria-label": o.label || "chart" });
    for (var i = 0; i <= 4; i++) {
      var yv = y0 + (y1 - y0) * i / 4, xv = x0 + (x1 - x0) * i / 4;
      svg.appendChild(LT.svg("line", { x1: L, x2: W - R, y1: Y(yv), y2: Y(yv), class: "lt-grid" }));
      svg.appendChild(LT.svg("text", { x: L - 6, y: Y(yv) + 4, "text-anchor": "end", class: "lt-ax" }, LT.fmt(yv, 3)));
      svg.appendChild(LT.svg("text", { x: X(xv), y: H - B + 16, "text-anchor": "middle", class: "lt-ax" }, LT.fmt(xv, 3)));
    }
    if (o.xl) svg.appendChild(LT.svg("text", { x: (L + W - R) / 2, y: H - 3, "text-anchor": "middle", class: "lt-ax" }, o.xl));
    if (o.yl) svg.appendChild(LT.svg("text", { x: 12, y: (T + H - B) / 2, "text-anchor": "middle", class: "lt-ax", transform: "rotate(-90 12 " + (T + H - B) / 2 + ")" }, o.yl));
    series.forEach(function (s, k) {
      var cls = s.cls || ("s" + k);
      var pts = s.pts.filter(function (p) { return isFinite(p[0]) && isFinite(p[1]); });
      if (!s.noline && pts.length > 1) svg.appendChild(LT.svg("polyline", { points: pts.map(function (p) { return X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join(" "), class: "lt-line " + cls }));
      if (s.dots) pts.forEach(function (p) { svg.appendChild(LT.svg("circle", { cx: X(p[0]), cy: Y(p[1]), r: s.r || 3.2, class: "lt-dot " + cls })); });
      if (s.name) svg.appendChild(LT.svg("text", { x: W - R - 4, y: T + 12 + k * 14, "text-anchor": "end", class: "lt-key " + cls }, s.name));
    });
    if (o.marks) o.marks.forEach(function (m) { svg.appendChild(LT.svg("line", { x1: X(m), x2: X(m), y1: T, y2: H - B, class: "lt-mark" })); });
    svg.X = X; svg.Y = Y;
    return svg;
  };
  // horizontal bar list: items [[label, value, cls?]]
  LT.bars = function (items, o) {
    o = o || {};
    var max = o.max || Math.max.apply(null, items.map(function (i) { return Math.abs(i[1]); }).concat([1e-12]));
    return h("div.lt-bars", items.map(function (it) {
      return h("div.lt-bar" + (it[2] ? "." + it[2] : ""), h("span", { html: String(it[0]) }), h("i", { style: { "--w": Math.abs(it[1]) / max } }), h("b", o.fmt ? o.fmt(it[1]) : LT.fmt(it[1], 3)));
    }));
  };

  /* ---------- step player for visualisers ----------
     LT.player(host, {frames: n | fn, render(i), speed}) -> {set(i), reset(frames), el} */
  LT.player = function (opts) {
    var i = 0, n = opts.frames || 1, timer = null, ms = opts.ms || 700;
    var counter = h("span.lt-count");
    var bPlay = LT.btn("Play", toggle, "primary");
    var bar = h("div.lt-prog", h("i"));
    function show() { counter.textContent = "Step " + (i + 1) + " of " + n; bar.firstChild.style.width = (n > 1 ? i / (n - 1) * 100 : 100) + "%"; opts.render(i); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } bPlay.textContent = "Play"; }
    function toggle() {
      if (timer) return stop();
      if (i >= n - 1) i = 0, show();
      bPlay.textContent = "Pause";
      timer = setInterval(function () { if (i >= n - 1) return stop(); i++; show(); }, ms);
    }
    var speed = LT.select([["1100", "Slow"], ["700", "Normal"], ["300", "Fast"]], ms, function () { ms = +speed.value; if (timer) { stop(); toggle(); } }, "Speed");
    var el = h("div.lt-player",
      h("div.lt-pbtns", LT.btn("⏮", function () { stop(); i = 0; show(); }), LT.btn("◀ Back", function () { stop(); if (i > 0) { i--; show(); } }), bPlay, LT.btn("Next ▶", function () { stop(); if (i < n - 1) { i++; show(); } }), LT.btn("⏭", function () { stop(); i = n - 1; show(); }), speed, counter),
      bar);
    return { el: el, stop: stop, set: function (k) { stop(); i = LT.clamp(k, 0, n - 1); show(); }, reset: function (frames, keep) { stop(); n = Math.max(1, frames); if (!keep) i = 0; i = Math.min(i, n - 1); show(); }, get i() { return i; } };
  };

  /* ---------- registry and pack loading ---------- */
  LT.register = function (kind, fn) { LT.kinds[kind] = fn; (waiting[kind] || []).forEach(function (cb) { cb(); }); delete waiting[kind]; };
  var base = (function () {
    var s = document.currentScript || [].slice.call(document.getElementsByTagName("script")).filter(function (x) { return /labtabs\.js/.test(x.src); })[0];
    return s ? s.src.replace(/labtabs\.js.*$/, "") : "../assets/js/";
  })();
  LT.base = base;
  LT.vers = LT.vers || {};
  LT.load = function (pack, ver) {
    if (!pack) return Promise.resolve();
    ver = ver || LT.vers[pack];
    if (loaded[pack]) return loaded[pack];
    loaded[pack] = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = base + "lt/" + pack + ".js" + (ver ? "?v=" + ver : "");
      s.onload = res; s.onerror = function () { rej(new Error("Could not load " + pack)); };
      document.head.appendChild(s);
    });
    return loaded[pack];
  };
  LT.script = function (src) { // load another script once (e.g. vendor libs), src relative to assets/
    loaded["@" + src] = loaded["@" + src] || new Promise(function (res, rej) { var s = document.createElement("script"); s.src = base + "../" + src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return loaded["@" + src];
  };
  function whenKind(kind, cb) { if (LT.kinds[kind]) cb(); else (waiting[kind] = waiting[kind] || []).push(cb); }

  /* ---------- quiz ---------- */
  LT.register("quiz", function (el, cfg) {
    var qs = cfg.qs || [], key = "lt-quiz:" + location.pathname, order, cur, score, answers, rnd = Math.random;
    var best = +(LT.store(key) || 0);
    function start() {
      order = LT.shuffle(qs.map(function (q, i) { return i; }), rnd).slice(0, cfg.take || qs.length);
      cur = 0; score = 0; answers = []; draw();
    }
    function draw() {
      el.innerHTML = "";
      if (cur >= order.length) return done();
      var q = qs[order[cur]];
      var opts = LT.shuffle(q.o.map(function (t, i) { return i; }), rnd);
      var fb = h("div.lt-qfb", { role: "status", "aria-live": "polite" });
      var next = LT.btn(cur === order.length - 1 ? "See my score" : "Next question", function () { cur++; draw(); }, "primary");
      next.hidden = true;
      var list = h("div.lt-qopts", { role: "group", "aria-label": "Answers" }, opts.map(function (oi, k) {
        return h("button.lt-qopt", { type: "button", onclick: function () { pick(oi, this); } }, h("span.lt-qk", "ABCDEF"[k]), h("span", { html: q.o[oi] }));
      }));
      function pick(oi, btn) {
        if (list.dataset.done) return;
        list.dataset.done = "1";
        var ok = oi === q.a; if (ok) score++;
        answers.push({ q: q, ok: ok, pick: oi });
        [].forEach.call(list.children, function (b, k) { b.disabled = true; if (opts[k] === q.a) b.classList.add("ok"); });
        if (!ok) btn.classList.add("bad");
        fb.innerHTML = '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Correct." : "Not quite.") + "</b> " + (q.why || "");
        next.hidden = false; next.focus();
        prog.querySelector("i").style.width = ((cur + 1) / order.length * 100) + "%";
      }
      var prog = h("div.lt-prog", h("i", { style: { width: (cur / order.length * 100) + "%" } }));
      el.append(h("div.lt-qhead", h("span", "Question " + (cur + 1) + " of " + order.length), h("span", "Score " + score)), prog,
        h("div.lt-q", h("p.lt-qtext", { html: q.q }), list, fb, next));
    }
    function done() {
      var pct = Math.round(score / order.length * 100);
      if (pct > best) { best = pct; LT.store(key, pct); }
      var msg = pct === 100 ? "Full marks. You know this lab well." : pct >= 70 ? "Good work. Read the explanations for the ones you missed." : "Read the ideas section again, then try once more.";
      var ring = LT.svg("svg", { viewBox: "0 0 120 120", class: "lt-ring" }, [
        LT.svg("circle", { cx: 60, cy: 60, r: 50, class: "lt-ring-bg" }),
        LT.svg("circle", { cx: 60, cy: 60, r: 50, class: "lt-ring-fg", style: "stroke-dasharray:" + (pct * 3.1416) + " 314.16" }),
        LT.svg("text", { x: 60, y: 67, "text-anchor": "middle" }, pct + "%")]);
      el.innerHTML = "";
      el.append(h("div.lt-qdone", ring, h("div", h("h4", "You scored " + score + " out of " + order.length), h("p", msg), h("p.lt-note", "Your best on this page: " + best + "%"), LT.btn("Try again", start, "primary"))),
        h("details.lt-review", h("summary", "Review every answer"), h("ol", answers.map(function (a) {
          return h("li", h("p", { html: a.q.q }), h("p", { html: (a.ok ? "✔ " : "✘ You chose: " + a.q.o[a.pick] + ". ") + "Answer: <b>" + a.q.o[a.q.a] + "</b>" }), a.q.why ? h("p.lt-note", { html: a.q.why }) : null);
        }))));
    }
    if (!qs.length) { el.textContent = "No questions yet."; return; }
    start();
  });

  /* ---------- concept cards (animated) ----------
     cards: [{t: title, d: short text (html), more: longer text (html), flow: ["a","b","c"], lvl: "Basic|Core|Deeper", icon: "emoji-free word"}] */
  LT.register("cards", function (el, cfg) {
    var cards = cfg.cards || [], lvls = [];
    cards.forEach(function (c) { if (c.lvl && lvls.indexOf(c.lvl) < 0) lvls.push(c.lvl); });
    var filter = "All";
    var grid = h("div.lt-cards");
    var bar = h("div.lt-acts");
    if (lvls.length > 1) ["All"].concat(lvls).forEach(function (l) {
      var b = LT.btn(l, function () { filter = l; [].forEach.call(bar.children, function (x) { x.classList.toggle("on", x === b); }); draw(); });
      if (l === "All") b.classList.add("on");
      bar.appendChild(b);
    });
    function flow(c, i) {
      if (!c.flow || !c.flow.length) return null;
      return h("div.lt-flow", c.flow.map(function (s, k) {
        return [k ? h("span.lt-farrow", { style: { "--i": k } }, "→") : null, h("span.lt-fbox", { style: { "--i": k }, html: s })];
      }));
    }
    function draw() {
      grid.innerHTML = "";
      cards.filter(function (c) { return filter === "All" || c.lvl === filter; }).forEach(function (c, i) {
        var inner = h("div.lt-card", { style: { "--d": i } },
          h("div.lt-chead", h("span.lt-cnum", String(cards.indexOf(c) + 1)), h("h4", { html: c.t }), c.lvl ? h("small.lt-lvl", c.lvl) : null),
          flow(c, i),
          h("p", { html: c.d }),
          c.more ? h("details", h("summary", "More"), h("div", { html: c.more })) : null,
          c.flow ? LT.btn("Replay", function () { var f = inner.querySelector(".lt-flow"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }, "ghost") : null);
        grid.appendChild(inner);
        var f = inner.querySelector(".lt-flow"); if (f) requestAnimationFrame(function () { f.classList.add("go"); });
      });
    }
    el.append(bar, grid); draw();
  });

  /* ---------- flash cards (self check) ----------
     cards: [{q, a}] */
  LT.register("flash", function (el, cfg) {
    var deck = cfg.cards || [], order, i, known;
    function start() { order = LT.shuffle(deck.map(function (_, k) { return k; })); i = 0; known = 0; draw(); }
    function draw() {
      el.innerHTML = "";
      if (i >= order.length) {
        el.append(h("div.lt-qdone", h("div", h("h4", "You knew " + known + " of " + order.length), h("p", "Go over the ones you missed, then run the deck again."), LT.btn("Run the deck again", start, "primary"))));
        return;
      }
      var c = deck[order[i]], shown = false;
      var back = h("div.lt-fback", { html: c.a }); back.hidden = true;
      var acts = h("div.lt-acts");
      var reveal = LT.btn("Show the answer", function () { shown = true; back.hidden = false; reveal.remove(); acts.append(LT.btn("I knew it", function () { known++; i++; draw(); }, "primary"), LT.btn("Not yet", function () { i++; draw(); })); }, "primary");
      acts.append(reveal);
      el.append(h("div.lt-qhead", h("span", "Card " + (i + 1) + " of " + order.length), h("span", "Known " + known)),
        h("div.lt-fcard", h("p.lt-qtext", { html: c.q }), back), acts);
    }
    if (!deck.length) { el.textContent = "No cards."; return; }
    start();
  });

  /* ---------- shell ---------- */
  function mount(root) {
    if (root.dataset.ltReady) return;
    root.dataset.ltReady = "1";
    var src = root.querySelector("script.lt-data");
    var data;
    try { data = JSON.parse(src.textContent); } catch (e) { root.textContent = "These activities could not be loaded."; return; }
    var ver = data.v || {};
    Object.keys(ver).forEach(function (k) { LT.vers[k] = ver[k]; });
    var tabs = data.tabs || [];
    var bar = h("div.lt-tabs", { role: "tablist", "aria-label": "Activities" });
    var panels = h("div.lt-panels");
    var made = {};
    tabs.forEach(function (t, i) {
      var id = LT.uid("ltp");
      var b = h("button.lt-tab", { type: "button", role: "tab", "aria-selected": i === 0 ? "true" : "false", "aria-controls": id, tabindex: i === 0 ? "0" : "-1" }, t.label);
      var p = h("div.lt-panel", { id: id, role: "tabpanel" }); p.hidden = i !== 0;
      b.addEventListener("click", function () { show(i); });
      b.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (k) { e.preventDefault(); var j = (i + k + tabs.length) % tabs.length; show(j); bar.children[j].focus(); }
      });
      bar.appendChild(b); panels.appendChild(p);
    });
    function show(i) {
      [].forEach.call(bar.children, function (b, k) { b.setAttribute("aria-selected", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; b.classList.toggle("on", k === i); });
      [].forEach.call(panels.children, function (p, k) { p.hidden = k !== i; });
      build(i);
    }
    function build(i) {
      if (made[i]) return; made[i] = 1;
      var t = tabs[i], p = panels.children[i];
      if (t.intro) p.appendChild(h("p.lt-note", { html: t.intro }));
      var body = h("div.lt-body"); p.appendChild(body);
      body.appendChild(h("p.lt-loading", "Loading…"));
      var go = function () {
        body.innerHTML = "";
        try { LT.kinds[t.kind](body, t.cfg || {}, { tab: t, root: root }); }
        catch (e) { body.innerHTML = ""; body.appendChild(h("p.lt-errmsg", "Something went wrong in this activity: " + e.message)); if (window.console) console.error(e); }
      };
      if (LT.kinds[t.kind]) go();
      else LT.load(t.pack, ver[t.pack]).then(function () { whenKind(t.kind, go); }, function (e) { body.innerHTML = ""; body.appendChild(h("p.lt-errmsg", e.message + ". Check your connection and reload the page.")); });
    }
    root.querySelector(".lt-mount").append(bar, panels);
    bar.children[0].classList.add("on");
    // build the first tab now; preload packs of the others when idle
    build(0);
    var idle = window.requestIdleCallback || function (f) { setTimeout(f, 1200); };
    idle(function () { tabs.forEach(function (t) { if (t.pack) LT.load(t.pack, ver[t.pack]).catch(function () {}); }); });
  }
  function init() { [].forEach.call(document.querySelectorAll(".labtabs"), mount); }
  LT.mount = mount;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
