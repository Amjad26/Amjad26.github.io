/* sec.js: information security lab tools (Python warm-up, classical ciphers, DES pieces, DH and RSA).
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  LT.css("sec", [
    ".sx-wheel{width:100%;max-width:320px;height:auto;display:block;margin:.3rem auto}",
    ".sx-wheel text{font-family:var(--mono);font-size:13px;fill:var(--paper);text-anchor:middle;dominant-baseline:central}",
    ".sx-wheel .in text{fill:var(--accent)}.sx-wheel .hi{fill:var(--rose);font-weight:700}",
    ".sx-ring{transition:transform .6s ease;transform-origin:150px 150px}",
    ".sx-grid{display:grid;gap:3px;margin:.4rem 0;font-family:var(--mono)}",
    ".sx-grid span{border:1.5px solid var(--line);border-radius:6px;text-align:center;padding:.3rem 0;background:var(--code-bg,var(--ink));min-width:1.9rem;transition:background .3s,border-color .3s}",
    ".sx-grid span.a{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)}",
    ".sx-grid span.b{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 24%,transparent)}",
    ".sx-grid span.c{border-color:var(--rose);background:color-mix(in srgb,var(--rose) 18%,transparent)}",
    ".sx-grid span.dim{opacity:.35}",
    ".sx-bits{display:flex;flex-wrap:wrap;gap:3px;margin:.3rem 0}",
    ".sx-bit{font-family:var(--mono);min-width:1.7rem;padding:.25rem 0;text-align:center;border:1.5px solid var(--line);border-radius:5px;background:var(--code-bg,var(--ink));cursor:pointer;color:var(--paper)}",
    ".sx-bit.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 25%,transparent)}",
    ".sx-bit.k{border-color:var(--teal)}.sx-bit.x{border-color:var(--rose)}",
    ".sx-hex{font-family:var(--mono);font-size:.8rem;line-height:1.55;overflow-x:auto;white-space:nowrap;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem}",
    ".sx-hex i{font-style:normal;cursor:pointer;padding:0 1px;border-radius:3px}.sx-hex i.on{background:color-mix(in srgb,var(--accent) 40%,transparent)}",
    ".sx-hex b{color:var(--paper-dim);font-weight:400;margin-right:.6rem}",
    ".sx-tree{font-size:.84rem;margin:.3rem 0}.sx-tree details{margin:.1rem 0}.sx-tree summary{cursor:pointer;font-weight:600}",
    ".sx-tree div{font-family:var(--mono);font-size:.8rem;padding:.08rem .4rem;cursor:pointer;border-radius:4px;margin-left:.8rem}",
    ".sx-tree div.on{background:color-mix(in srgb,var(--accent) 22%,transparent)}",
    ".sx-cv{image-rendering:pixelated;width:150px;height:150px;border:1px solid var(--line);border-radius:6px;background:var(--code-bg,var(--ink))}",
    ".sx-cvs{display:flex;flex-wrap:wrap;gap:.7rem}.sx-cvs figure{margin:0;font-size:.78rem;color:var(--paper-dim);text-align:center}",
    ".sx-msg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:.4rem;font-size:.8rem;margin:.4rem 0}",
    ".sx-msg>div{border:1px solid var(--line);border-radius:8px;padding:.4rem;background:var(--code-bg,var(--ink));min-width:0;overflow-wrap:anywhere}",
    ".sx-msg>div.on{border-color:var(--accent)}.sx-msg h5{margin:0 0 .3rem;font-size:.82rem}",
    ".sx-rail td{min-width:1.3rem;text-align:center;padding:.15rem .2rem}.sx-rail td.z{color:var(--paper-dim)}",
    ".sx-hdr{font-family:var(--mono);font-size:.82rem;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem}",
    ".sx-hdr span{cursor:pointer;border-radius:3px}.sx-hdr span:hover,.sx-hdr span.on{background:color-mix(in srgb,var(--accent) 25%,transparent)}",
    ".sx-hdr .s{color:var(--teal)}.sx-hdr .k{color:var(--accent)}.sx-hdr .b{color:var(--paper-dim)}",
    "@media (max-width:560px){.sx-msg{grid-template-columns:1fr}.sx-cv{width:120px;height:120px}}"
  ].join("\n"));

  /* ---------- shared helpers ---------- */
  var AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.095, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.074];
  function mod(a, m) { return ((a % m) + m) % m; }
  function onlyAZ(s) { return String(s || "").toUpperCase().replace(/[^A-Z]/g, ""); }
  function shiftCh(ch, k) {
    var c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCharCode(65 + mod(c - 65 + k, 26));
    if (c >= 97 && c <= 122) return String.fromCharCode(97 + mod(c - 97 + k, 26));
    return ch;
  }
  function chi2(text) { // chi-squared distance of letter counts from English
    var t = onlyAZ(text), n = t.length, cnt = new Array(26).fill(0), s = 0;
    for (var i = 0; i < n; i++) cnt[t.charCodeAt(i) - 65]++;
    if (!n) return Infinity;
    for (i = 0; i < 26; i++) { var e = EN[i] / 100 * n; s += (cnt[i] - e) * (cnt[i] - e) / e; }
    return s;
  }
  function ioc(t) { var n = t.length, c = new Array(26).fill(0), s = 0; for (var i = 0; i < n; i++) c[t.charCodeAt(i) - 65]++; for (i = 0; i < 26; i++) s += c[i] * (c[i] - 1); return n > 1 ? s / (n * (n - 1)) : 0; }
  function bin(n, w) { var s = (n >>> 0).toString(2); while (s.length < w) s = "0" + s; return s.slice(-w); }
  function hex2(n) { return ("0" + (n & 255).toString(16).toUpperCase()).slice(-2); }
  function big(s) { s = String(s).trim(); if (!/^\d+$/.test(s)) throw new Error("Use whole numbers only."); return BigInt(s); }
  function powmod(b, e, m) { b = BigInt(b); e = BigInt(e); m = BigInt(m); if (m === 1n) return 0n; var r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }
  function gcdB(a, b) { a = BigInt(a); b = BigInt(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function invB(a, m) { a = BigInt(a); m = BigInt(m); var r0 = m, r1 = ((a % m) + m) % m, t0 = 0n, t1 = 1n; while (r1) { var q = r0 / r1, t; t = r0 - q * r1; r0 = r1; r1 = t; t = t0 - q * t1; t0 = t1; t1 = t; } if (r0 !== 1n) return null; return ((t0 % m) + m) % m; }
  function isPrimeB(n) { n = BigInt(n); if (n < 2n) return false; for (var d = 2n; d * d <= n; d++) if (n % d === 0n) return false; return true; }
  function strb(s) { return String(s).split("").map(function (c) { return c.charCodeAt(0) & 255; }); }
  function area(val, rows) { var t = h("textarea.lt-mono", { rows: rows || 3, spellcheck: "false" }); t.value = val || ""; return t; }
  function presetSel(list, on) { return LT.field("Example", LT.select(list.map(function (p, i) { return [i, p.name]; }), 0, function () { on(list[+this.value]); }, "Example")); }
  function grayCanvas(w, hh, px) { // draw grayscale array on a small canvas
    var c = h("canvas.sx-cv", { width: w, height: hh });
    try { var ctx = c.getContext("2d"), im = ctx.createImageData(w, hh); for (var i = 0; i < w * hh; i++) { var v = px[i]; im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = v; im.data[4 * i + 3] = 255; } ctx.putImageData(im, 0, 0); } catch (e) { /* no canvas */ }
    return c;
  }
  function fig(cap, node) { return h("figure", node, h("figcaption", cap)); }
  function vhist(px, bins) { // histogram as vertical bars
    bins = bins || 16; var c = new Array(bins).fill(0); px.forEach(function (v) { c[Math.min(bins - 1, Math.floor(v * bins / 256))]++; });
    var mx = Math.max.apply(null, c) || 1;
    return h("div.lt-vbars", { style: { height: "90px" } }, c.map(function (v) { return h("i", { style: { height: (v / mx * 100) + "%" }, title: String(v) }); }));
  }
  function entropy(px) { var c = {}, n = px.length, s = 0; px.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); Object.keys(c).forEach(function (k) { var p = c[k] / n; s -= p * Math.log2(p); }); return s; }
  function corr(a, b) { var n = a.length, ma = 0, mb = 0, i; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; var sab = 0, sa = 0, sb = 0; for (i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) * (a[i] - ma); sb += (b[i] - mb) * (b[i] - mb); } return sa && sb ? sab / Math.sqrt(sa * sb) : 0; }
  function keystream(seed, n) { var r = LT.rng(seed * 2654435761 + 12345), out = new Array(n); for (var i = 0; i < n; i++) out[i] = Math.floor(r() * 256); return out; }
  function perm(seed, n) { var r = LT.rng(seed * 40503 + 977); var a = []; for (var i = 0; i < n; i++) a.push(i); return LT.shuffle(a, r); }
  var lib = LT.secLib = LT.secLib || {}; Object.assign(lib, { mod: mod, chi2: chi2, ioc: ioc, powmod: powmod, invB: invB, gcdB: gcdB, shiftCh: shiftCh, onlyAZ: onlyAZ });

  /* ---------- predict the output (Python) ----------
     cfg.items: [{code, ans, why}] */
  LT.register("py-predict", function (el, cfg) {
    var items = cfg.items || [], i = 0, score = {}, err = LT.err();
    var head = h("div.lt-qhead"), code = h("pre.sx-hdr"), guess = area("", 3), fb = h("div.lt-explain");
    function norm(s) { return String(s).replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+/g, " ").trim(); }).filter(function (l, k, a) { return l || k < a.length - 1; }).join("\n").trim(); }
    function show() {
      var it = items[i]; err.textContent = ""; fb.innerHTML = ""; guess.value = "";
      head.innerHTML = "<span>Snippet " + (i + 1) + " of " + items.length + "</span><span>Right so far " + Object.keys(score).filter(function (k) { return score[k]; }).length + "</span>";
      code.textContent = it.code;
    }
    function check() {
      var it = items[i];
      if (!guess.value.trim()) { err.textContent = "Type what you think Python prints first."; return; }
      err.textContent = "";
      var ok = norm(guess.value) === norm(it.ans);
      if (!(i in score)) score[i] = ok;
      fb.innerHTML = '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Correct." : "Not quite.") + "</b> Python prints:<pre>" + LT.esc(it.ans) + "</pre>" + (it.why || "");
      show2();
    }
    function show2() { head.lastChild.textContent = "Right so far " + Object.keys(score).filter(function (k) { return score[k]; }).length; }
    if (!items.length) { el.textContent = "No snippets."; return; }
    el.append(head, code, LT.field("Your prediction (one line per print)", guess), err,
      h("div.lt-acts", LT.btn("Check", check, "primary"), LT.btn("Show answer", function () { fb.innerHTML = "Python prints:<pre>" + LT.esc(items[i].ans) + "</pre>" + (items[i].why || ""); }),
        LT.btn("◀ Previous", function () { i = (i - 1 + items.length) % items.length; show(); }), LT.btn("Next ▶", function () { i = (i + 1) % items.length; show(); })), fb);
    show();
  });

  /* ---------- slicing and methods playground ---------- */
  function pyRepr(v) {
    if (typeof v === "string") return v.indexOf("'") >= 0 && v.indexOf('"') < 0 ? '"' + v + '"' : "'" + v.replace(/'/g, "\\'") + "'";
    if (Array.isArray(v)) return "[" + v.map(pyRepr).join(", ") + "]";
    if (typeof v === "boolean") return v ? "True" : "False";
    if (v === null) return "None";
    return String(v);
  }
  function pySliceIdx(n, a, b, c) {
    var step = c === "" || c == null ? 1 : +c;
    if (!isFinite(step) || step !== Math.floor(step)) throw new Error("start, stop and step must be whole numbers.");
    if (step === 0) throw new Error("ValueError: slice step cannot be zero");
    function fix(v, dflt, lo, hi) {
      if (v === "" || v == null) return dflt;
      v = +v; if (!isFinite(v) || v !== Math.floor(v)) throw new Error("start, stop and step must be whole numbers.");
      if (v < 0) { v += n; if (v < lo) v = lo; } else if (v > hi) v = hi;
      return v;
    }
    var out = [], s, e, k;
    if (step > 0) { s = fix(a, 0, 0, n); e = fix(b, n, 0, n); for (k = s; k < e; k += step) out.push(k); }
    else { s = fix(a, n - 1, -1, n - 1); e = fix(b, -1, -1, n - 1); if (b === "" || b == null) e = -1; for (k = s; k > e; k += step) out.push(k); }
    return out;
  }
  lib.pySliceIdx = pySliceIdx;
  function parseList(s) {
    s = s.trim(); if (!/^\[.*\]$/.test(s)) throw new Error("Write a list like [5, 2, 9, 1].");
    var body = s.slice(1, -1).trim(); if (!body) return [];
    return body.split(",").map(function (x) { x = x.trim(); if (/^-?\d+(\.\d+)?$/.test(x)) return +x; var m = /^(['"])(.*)\1$/.exec(x); if (m) return m[2]; if (x === "True" || x === "False") return x === "True"; throw new Error("I can read numbers and quoted strings in a list, not " + x + "."); });
  }
  var PYOPS = {
    str: [["upper()", 0], ["lower()", 0], ["title()", 0], ["strip()", 0], ["len(s)", 0], ["s[::-1]", 0], ["replace(a, b)", 2], ["split(sep)", 1], ["find(x)", 1], ["count(x)", 1], ["startswith(x)", 1], ["s * n", 1]],
    list: [["len(s)", 0], ["sorted(s)", 0], ["s[::-1]", 0], ["sum(s)", 0], ["max(s)", 0], ["min(s)", 0], ["append(x)", 1], ["index(x)", 1], ["count(x)", 1], ["pop()", 0], ["s * n", 1]]
  };
  function pyOp(v, op, a, b) {
    var isS = typeof v === "string";
    function lit(x) { x = String(x); if (!isS && /^-?\d+(\.\d+)?$/.test(x.trim())) return +x; return x.replace(/^(['"])(.*)\1$/, "$2"); }
    function cmpPy(x, y) { if (typeof x !== typeof y) throw new Error("TypeError: '<' not supported between int and str"); return x < y ? -1 : x > y ? 1 : 0; }
    switch (op) {
      case "upper()": return { r: v.toUpperCase() }; case "lower()": return { r: v.toLowerCase() };
      case "title()": return { r: v.toLowerCase().replace(/(^|[^a-z])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }) };
      case "strip()": return { r: v.trim() }; case "len(s)": return { r: v.length };
      case "s[::-1]": return { r: isS ? v.split("").reverse().join("") : v.slice().reverse() };
      case "replace(a, b)": return { r: v.split(lit(a)).join(lit(b)) };
      case "split(sep)": a = lit(a); return { r: a === "" ? v.trim().split(/\s+/).filter(Boolean) : v.split(a) };
      case "find(x)": return { r: v.indexOf(lit(a)) };
      case "count(x)": if (isS) { a = lit(a); return { r: a ? v.split(a).length - 1 : v.length + 1 }; } return { r: v.filter(function (x) { return x === lit(a); }).length };
      case "startswith(x)": return { r: v.indexOf(lit(a)) === 0 };
      case "s * n": var n = parseInt(a, 10); if (!isFinite(n)) throw new Error("n must be a whole number."); n = Math.max(0, Math.min(n, 20)); var r = isS ? "" : []; for (var k = 0; k < n; k++) r = r.concat(v); return { r: r };
      case "sorted(s)": return { r: v.slice().sort(cmpPy) };
      case "sum(s)": return { r: v.reduce(function (s, x) { if (typeof x !== "number") throw new Error("TypeError: sum() needs numbers"); return s + x; }, 0) };
      case "max(s)": case "min(s)": if (!v.length) throw new Error("ValueError: " + op.slice(0, 3) + "() arg is an empty sequence"); return { r: v.slice().sort(cmpPy)[op === "max(s)" ? v.length - 1 : 0] };
      case "append(x)": var c = v.slice(); c.push(lit(a)); return { r: null, after: c };
      case "index(x)": var ix = v.indexOf(lit(a)); if (ix < 0) throw new Error("ValueError: " + pyRepr(lit(a)) + " is not in list"); return { r: ix };
      case "pop()": if (!v.length) throw new Error("IndexError: pop from empty list"); var d = v.slice(); var last = d.pop(); return { r: last, after: d };
    }
    throw new Error("Unknown operation.");
  }
  lib.pyOp = pyOp;
  LT.register("py-slice", function (el, cfg) {
    var val = LT.input(cfg.value || "Pakistan", { label: "Value" }), a = LT.input("", { size: 4, label: "start" }), b = LT.input("", { size: 4, label: "stop" }), c = LT.input("", { size: 4, label: "step" });
    var cells = h("div.lt-cells"), out = LT.out(), err = LT.err(), opOut = LT.out(), x1 = LT.input("a", { size: 6 }), x2 = LT.input("@", { size: 6 });
    var opSel = h("select"), cur = null;
    [a, b, c].forEach(function (i) { i.type = "number"; i.addEventListener("input", draw); });
    if (cfg.slice) { a.value = cfg.slice[0]; b.value = cfg.slice[1]; c.value = cfg.slice[2]; }
    val.addEventListener("input", function () { fillOps(); draw(); });
    function value() { var s = val.value; if (/^\s*\[/.test(s)) return parseList(s); var m = /^\s*(['"])(.*)\1\s*$/.exec(s); return m ? m[2] : s; }
    function fillOps() {
      var v; try { v = value(); } catch (e) { return; }
      var kind = typeof v === "string" ? "str" : "list"; if (kind === cur) return; cur = kind;
      opSel.innerHTML = ""; PYOPS[kind].forEach(function (o) { opSel.appendChild(h("option", { value: o[0] }, (kind === "str" && o[0] !== "len(s)" && o[0].indexOf("s") !== 0 ? "s." : kind === "list" && /^(append|index|count|pop)/.test(o[0]) ? "s." : "") + o[0])); });
      runOp();
    }
    function draw() {
      err.textContent = ""; cells.innerHTML = ""; out.textContent = "";
      var v; try { v = value(); } catch (e) { err.textContent = e.message; return; }
      var n = v.length, idx;
      try { idx = pySliceIdx(n, a.value, b.value, c.value); } catch (e) { err.textContent = e.message; idx = null; }
      for (var k = 0; k < n; k++) {
        var pos = idx ? idx.indexOf(k) : -1;
        cells.appendChild(h("div.lt-cell" + (pos >= 0 ? ".on" : ".dim"), h("small", String(k)), typeof v === "string" ? (v[k] === " " ? "␣" : v[k]) : pyRepr(v[k]), h("small", String(k - n)), pos >= 0 ? h("small", "#" + (pos + 1)) : null));
      }
      if (!n) cells.appendChild(h("span.lt-note", "Empty value."));
      if (idx) {
        var r = typeof v === "string" ? idx.map(function (k) { return v[k]; }).join("") : idx.map(function (k) { return v[k]; });
        out.textContent = "s[" + a.value + ":" + b.value + (c.value !== "" ? ":" + c.value : "") + "]  ->  " + pyRepr(r) + "\nindexes taken: " + (idx.join(", ") || "none");
      }
    }
    function runOp() {
      opOut.textContent = ""; var v; try { v = value(); } catch (e) { opOut.textContent = e.message; return; }
      try { var res = pyOp(v, opSel.value, x1.value, x2.value); opOut.textContent = (res.r === null ? "returns None" : "result: " + pyRepr(res.r)) + (res.after ? "\ns is now: " + pyRepr(res.after) : typeof v === "string" ? "\ns is unchanged (strings are immutable): " + pyRepr(v) : ""); }
      catch (e) { opOut.textContent = e.message; }
    }
    [opSel, x1, x2].forEach(function (i) { i.addEventListener(i === opSel ? "change" : "input", runOp); });
    el.append(LT.field("Value: a string, or a list like [5, 2, 9, 1, 7]", val), h("p.lt-note", "Top number: index from the front. Bottom number: index from the back."), cells,
      LT.row(LT.field("start", a), LT.field("stop", b), LT.field("step", c), LT.btn("Clear", function () { a.value = b.value = c.value = ""; draw(); }, "ghost"), LT.btn("Reverse [::-1]", function () { a.value = b.value = ""; c.value = -1; draw(); }, "ghost")), err, out,
      h("h4", "Try a method"), LT.row(LT.field("Method", opSel), LT.field("x or a", x1), LT.field("b", x2)), opOut);
    fillOps(); draw();
  });

  /* ---------- Caesar cipher wheel ---------- */
  LT.register("cipher-wheel", function (el, cfg) {
    var shift = cfg.shift != null ? cfg.shift : 3, mode = "enc", th = 360 / 26;
    var msg = LT.input(cfg.text || "HELLO", { label: "Message" }), out = LT.out(), ex = h("div.lt-explain");
    var svg = LT.svg("svg", { viewBox: "0 0 300 300", class: "sx-wheel", role: "img", "aria-label": "Caesar wheel" });
    svg.appendChild(LT.svg("circle", { cx: 150, cy: 150, r: 140, class: "lt-node" }));
    svg.appendChild(LT.svg("circle", { cx: 150, cy: 150, r: 100, class: "lt-node" }));
    var outer = [], inner = [], ring = LT.svg("g", { class: "sx-ring in" });
    for (var i = 0; i < 26; i++) {
      var ang = (i * th - 90) * Math.PI / 180;
      var t = LT.svg("text", { x: 150 + 120 * Math.cos(ang), y: 150 + 120 * Math.sin(ang) }, AZ[i]); svg.appendChild(t); outer.push(t);
      var u = LT.svg("text", { x: 150 + 82 * Math.cos(ang), y: 150 + 82 * Math.sin(ang), transform: "rotate(" + (i * th) + " " + (150 + 82 * Math.cos(ang)) + " " + (150 + 82 * Math.sin(ang)) + ")" }, AZ[i]); ring.appendChild(u); inner.push(u);
    }
    svg.appendChild(ring);
    svg.appendChild(LT.svg("text", { x: 150, y: 142, class: "dim" }, "outer: plain"));
    var cap = LT.svg("text", { x: 150, y: 160 }, ""); svg.appendChild(cap);
    var sl = LT.slider("Key (shift)", 0, 25, 1, shift, function (v) { shift = v; redraw(); });
    var player = LT.player({ frames: 1, render: frame, ms: 900 });
    function conv(s) { return s.split("").map(function (ch) { return shiftCh(ch, mode === "enc" ? shift : -shift); }).join(""); }
    function letters() { return msg.value.split("").map(function (ch, k) { return [ch, k]; }).filter(function (p) { return /[a-z]/i.test(p[0]); }); }
    function redraw() {
      ring.style.transform = "rotate(" + (-shift * th) + "deg)";
      cap.textContent = "shift " + shift;
      out.textContent = conv(msg.value);
      player.reset(Math.max(1, letters().length));
    }
    function frame(k) {
      outer.forEach(function (t) { t.classList.remove("hi"); }); inner.forEach(function (t) { t.classList.remove("hi"); });
      var L = letters(); if (!L.length) { ex.textContent = "Type some letters to see them move round the wheel."; return; }
      var ch = L[k][0].toUpperCase(), x = ch.charCodeAt(0) - 65, y = mod(x + (mode === "enc" ? shift : -shift), 26);
      if (mode === "enc") { outer[x].classList.add("hi"); inner[y].classList.add("hi"); }
      else { inner[x].classList.add("hi"); outer[y].classList.add("hi"); }
      ex.innerHTML = mode === "enc" ? "Plain <b>" + ch + "</b> = " + x + ". (" + x + " + " + shift + ") mod 26 = " + y + ", so it becomes <b>" + AZ[y] + "</b> (inner ring)." :
        "Cipher <b>" + ch + "</b> = " + x + " on the inner ring. (" + x + " − " + shift + ") mod 26 = " + y + ", so it was <b>" + AZ[y] + "</b> (outer ring).";
    }
    var modeSel = LT.select([["enc", "Encrypt"], ["dec", "Decrypt"]], "enc", function () { mode = modeSel.value; redraw(); }, "Mode");
    msg.addEventListener("input", redraw);
    el.append(h("div.lt-split", h("div", svg), h("div", LT.field("Message", msg), LT.row(LT.field("Mode", modeSel), sl),
      LT.field("Result", out), LT.row(LT.btn("Random key", function () { shift = 1 + Math.floor(Math.random() * 25); sl.set(shift); redraw(); }), LT.btn("ROT13", function () { shift = 13; sl.set(13); redraw(); })),
      LT.note("ROT13 is its own inverse: encrypting twice with shift 13 gives the message back, because 13 + 13 = 26."))), player.el, ex);
    redraw();
  });

  /* ---------- polyalphabetic steps: repeating key or autokey ---------- */
  function polyRun(text, key, mode, dec) {
    key = onlyAZ(key); if (!key) throw new Error("The keyword needs at least one letter.");
    var rows = [], out = "", stream = key.split(""), n = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (!/[a-z]/i.test(ch)) { out += ch; continue; }
      var x = ch.toUpperCase().charCodeAt(0) - 65;
      var kch = mode === "auto" ? stream[n] : key[n % key.length], k = kch.charCodeAt(0) - 65;
      var y = mod(dec ? x - k : x + k, 26), res = AZ[y];
      if (mode === "auto") stream.push(dec ? res : AZ[x]);
      out += ch === ch.toLowerCase() ? res.toLowerCase() : res;
      rows.push({ i: n, ch: ch.toUpperCase(), x: x, kch: kch, k: k, y: y, res: res, pos: i }); n++;
    }
    return { out: out, rows: rows };
  }
  lib.polyRun = polyRun;
  LT.register("poly-steps", function (el, cfg) {
    var msg = LT.input(cfg.text || "Attack at dawn", { label: "Message" }), key = LT.input(cfg.key || "LEMON", { size: 10, label: "Keyword" });
    var mode = cfg.mode || "repeat", dec = false, err = LT.err(), out = LT.out(), tbl = h("div"), ex = h("div.lt-explain"), map = h("div"), res;
    var player = LT.player({ frames: 1, render: frame, ms: 800 });
    var modeSel = LT.select([["repeat", "Repeating keyword"], ["auto", "Autokey"]], mode, function () { mode = modeSel.value; run(); }, "Key stream");
    var dirSel = LT.select([["enc", "Encrypt"], ["dec", "Decrypt"]], "enc", function () { dec = dirSel.value === "dec"; run(); }, "Mode");
    function run() {
      err.textContent = "";
      try { res = polyRun(msg.value, key.value, mode, dec); } catch (e) { err.textContent = e.message; res = { out: "", rows: [] }; }
      out.textContent = res.out;
      var seen = {};
      if (!dec) res.rows.forEach(function (r) { (seen[r.ch] = seen[r.ch] || {})[r.res] = 1; });
      var rep = Object.keys(seen).filter(function (c) { return Object.keys(seen[c]).length > 1; });
      map.innerHTML = dec ? "" : rep.length ? "One plaintext letter, many cipher letters: " + rep.map(function (c) { return '<span class="lt-pill on">' + c + " → " + Object.keys(seen[c]).join(", ") + "</span>"; }).join(" ") : "<span class='lt-note'>No plaintext letter changed into two different letters here. Try a longer message.</span>";
      player.reset(Math.max(1, res.rows.length));
    }
    function frame(k) {
      var r = res.rows;
      tbl.innerHTML = ""; if (!r.length) { ex.textContent = ""; return; }
      tbl.appendChild(LT.table(["#"].concat(r.map(function (x) { return x.i + 1; })), [
        [dec ? "Cipher" : "Plain"].concat(r.map(function (x) { return x.ch; })),
        ["Key"].concat(r.map(function (x) { return x.kch; })),
        [dec ? "Plain" : "Cipher"].concat(r.map(function (x, j) { return j <= k ? "<b>" + x.res + "</b>" : "·"; }))]));
      var cellsRow = tbl.querySelectorAll("tr"); cellsRow.forEach(function (tr) { var td = tr.children[k + 1]; if (td) td.className = "on"; });
      var x = r[k];
      ex.innerHTML = (dec ? "(" + x.x + " − " + x.k + ") mod 26 = " : "(" + x.x + " + " + x.k + ") mod 26 = ") + x.y + ": " + x.ch + " with key letter " + x.kch + " gives <b>" + x.res + "</b>." +
        (mode === "auto" ? " In autokey the key is the keyword followed by the " + (dec ? "recovered " : "") + "plaintext itself, so it never repeats." : "");
    }
    [msg, key].forEach(function (i) { i.addEventListener("input", run); });
    el.append(LT.row(LT.field("Message", msg), LT.field("Keyword", key), LT.field("Key stream", modeSel), LT.field("Mode", dirSel)), err, LT.field("Result", out), map, player.el, tbl, ex);
    run();
  });

  /* ---------- Playfair helpers ---------- */
  function pfSquare(kw) { var seen = {}, sq = []; (onlyAZ(kw).replace(/J/g, "I") + "ABCDEFGHIKLMNOPQRSTUVWXYZ").split("").forEach(function (c) { if (!seen[c]) { seen[c] = 1; sq.push(c); } }); return sq; }
  function pfPairs(text) {
    var t = onlyAZ(text).replace(/J/g, "I"), pairs = [], i = 0;
    while (i < t.length) {
      var a = t[i], b = t[i + 1], fill = false;
      if (b === undefined) { b = a === "X" ? "Q" : "X"; fill = true; i += 1; }
      else if (a === b) { b = a === "X" ? "Q" : "X"; fill = true; i += 1; }
      else i += 2;
      pairs.push([a, b, fill]);
    }
    return pairs;
  }
  function pfPair(sq, a, b, dec) {
    var ia = sq.indexOf(a), ib = sq.indexOf(b), ra = Math.floor(ia / 5), ca = ia % 5, rb = Math.floor(ib / 5), cb = ib % 5, d = dec ? 4 : 1;
    if (ra === rb) return { rule: "row", out: sq[ra * 5 + (ca + d) % 5] + sq[rb * 5 + (cb + d) % 5], ia: ia, ib: ib };
    if (ca === cb) return { rule: "col", out: sq[((ra + d) % 5) * 5 + ca] + sq[((rb + d) % 5) * 5 + cb], ia: ia, ib: ib };
    return { rule: "rect", out: sq[ra * 5 + cb] + sq[rb * 5 + ca], ia: ia, ib: ib };
  }
  function pfText(text, kw, dec) { var sq = pfSquare(kw); return (dec ? onlyAZ(text).replace(/J/g, "I").match(/../g) || [] : pfPairs(text).map(function (p) { return p[0] + p[1]; })).map(function (p) { return pfPair(sq, p[0], p[1], dec).out; }).join(""); }
  lib.pfText = pfText; lib.pfPairs = pfPairs; lib.pfSquare = pfSquare;
  function sqGrid(sq, marks) { return h("div.sx-grid", { style: { "grid-template-columns": "repeat(5, minmax(1.9rem, 2.6rem))" } }, sq.map(function (c, i) { return h("span" + (marks && marks[i] ? "." + marks[i] : ""), c === "I" ? "I/J" : c); })); }
  var RULE = { row: "Same row", col: "Same column", rect: "Rectangle" };

  /* ---------- Playfair rule drill ---------- */
  LT.register("playfair-drill", function (el, cfg) {
    var kw = LT.input(cfg.key || "PLAYFAIR", { size: 12, label: "Keyword" }), msg = LT.input(cfg.text || "Hide the gold in the tree stump", { label: "Message" });
    var sqBox = h("div"), prep = h("div"), err = LT.err(), q = h("p.lt-qtext"), fb = h("div.lt-explain"), ans = LT.input("", { size: 4, label: "Answer" });
    var dec = false, sq, cur, score = 0, tries = 0, picked = null, stat = h("span.lt-count");
    var ruleBtns = h("div.lt-acts", ["row", "col", "rect"].map(function (r) { var b = LT.btn(RULE[r], function () { picked = r; [].forEach.call(ruleBtns.children, function (x) { x.classList.toggle("on", x === b); }); }); return b; }));
    function build() {
      sq = pfSquare(kw.value); sqBox.innerHTML = ""; sqBox.appendChild(sqGrid(sq));
      var pairs = pfPairs(msg.value);
      prep.innerHTML = pairs.length ? "Prepared pairs: " + pairs.map(function (p) { return '<span class="lt-pill' + (p[2] ? " bad" : "") + '">' + p[0] + p[1] + "</span>"; }).join(" ") + (pairs.some(function (p) { return p[2]; }) ? ' <span class="lt-note">Red pairs got a filler letter (X, or Q when the letter itself is X).</span>' : "") : "";
    }
    function next() {
      fb.innerHTML = ""; ans.value = ""; picked = null; [].forEach.call(ruleBtns.children, function (x) { x.classList.remove("on"); });
      var a, b, r = Math.random();
      do { a = sq[Math.floor(Math.random() * 25)]; b = sq[Math.floor(Math.random() * 25)]; } while (a === b);
      if (r < 0.3) { var row = Math.floor(Math.random() * 5), c1 = Math.floor(Math.random() * 5), c2 = (c1 + 1 + Math.floor(Math.random() * 4)) % 5; a = sq[row * 5 + c1]; b = sq[row * 5 + c2]; }
      else if (r < 0.6) { var col = Math.floor(Math.random() * 5), r1 = Math.floor(Math.random() * 5), r2 = (r1 + 1 + Math.floor(Math.random() * 4)) % 5; a = sq[r1 * 5 + col]; b = sq[r2 * 5 + col]; }
      cur = { a: a, b: b, res: pfPair(sq, a, b, dec) };
      sqBox.innerHTML = ""; var m = {}; m[cur.res.ia] = "a"; m[cur.res.ib] = "a"; sqBox.appendChild(sqGrid(sq, m));
      q.innerHTML = (dec ? "Decrypt" : "Encrypt") + " the pair <b>" + a + b + "</b>. Which rule applies, and what are the two output letters?";
    }
    function check() {
      if (!cur) return;
      if (!picked) { fb.innerHTML = "Pick a rule first."; return; }
      var guess = onlyAZ(ans.value).replace(/J/g, "I"); if (guess.length !== 2) { fb.innerHTML = "Type two letters."; return; }
      var ok = picked === cur.res.rule && guess === cur.res.out; tries++; if (ok) score++;
      var m = {}; m[cur.res.ia] = "a"; m[cur.res.ib] = "a"; m[sq.indexOf(cur.res.out[0])] = "b"; m[sq.indexOf(cur.res.out[1])] = "b";
      sqBox.innerHTML = ""; sqBox.appendChild(sqGrid(sq, m));
      var how = { row: dec ? "take the letter to the left of each, wrapping round" : "take the letter to the right of each, wrapping round", col: dec ? "take the letter above each, wrapping round" : "take the letter below each, wrapping round", rect: "stay in your own row and move to the other letter's column" }[cur.res.rule];
      fb.innerHTML = '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Correct." : "Not quite.") + "</b> " + RULE[cur.res.rule] + ": " + how + ". " + cur.a + cur.b + " → <b>" + cur.res.out + "</b> (green cells).";
      stat.textContent = "Score " + score + " / " + tries;
    }
    var dirSel = LT.select([["enc", "Encrypt"], ["dec", "Decrypt"]], "enc", function () { dec = dirSel.value === "dec"; next(); }, "Mode");
    kw.addEventListener("input", function () { build(); next(); }); msg.addEventListener("input", build);
    el.append(LT.row(LT.field("Keyword", kw), LT.field("Mode", dirSel)), sqBox, err, q, ruleBtns, LT.row(LT.field("Output pair", ans), LT.btn("Check", check, "primary"), LT.btn("New pair", next), stat), fb,
      h("h4", "Preparing a message"), LT.field("Message", msg), prep);
    build(); next();
  });

  /* ---------- Playfair digraph statistics ---------- */
  LT.register("digraph-freq", function (el, cfg) {
    var kw = LT.input(cfg.key || "PLAYFAIR", { size: 12, label: "Keyword" }), txt = area(cfg.text || "", 4), out = h("div"), err = LT.err();
    function top(arr, n) { var c = {}; arr.forEach(function (x) { c[x] = (c[x] || 0) + 1; }); return Object.keys(c).map(function (k) { return [k, c[k]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).slice(0, n); }
    function run() {
      out.innerHTML = ""; err.textContent = "";
      var sq = pfSquare(kw.value), pairs = pfPairs(txt.value);
      if (pairs.length < 4) { err.textContent = "Type or paste a longer message (at least 8 letters)."; return; }
      var cp = pairs.map(function (p) { return pfPair(sq, p[0], p[1]).out; }), pp = pairs.map(function (p) { return p[0] + p[1]; });
      var cipher = cp.join(""), plain = pp.join("");
      out.append(LT.field("Ciphertext", h("div.lt-out", cipher)), h("div.lt-split",
        h("div", h("h4", "Top letters"), LT.bars(top(plain.split(""), 6).map(function (x) { return [x[0] + " plain", x[1], "b2"]; }).concat(top(cipher.split(""), 6).map(function (x) { return [x[0] + " cipher", x[1], "b1"]; })), { fmt: String })),
        h("div", h("h4", "Top pairs"), LT.bars(top(pp, 5).map(function (x) { return [x[0] + " plain", x[1], "b2"]; }).concat(top(cp, 5).map(function (x) { return [x[0] + " cipher", x[1], "b1"]; })), { fmt: String }))));
      var rep = {}; pp.forEach(function (p, i) { rep[p] = rep[p] || { n: 0, c: cp[i] }; rep[p].n++; });
      var list = Object.keys(rep).filter(function (k) { return rep[k].n > 1; }).sort(function (a, b) { return rep[b].n - rep[a].n; });
      var rev = Object.keys(rep).filter(function (k) { return rep[k[1] + k[0]] && k[0] < k[1]; });
      out.append(LT.note("Repeated plaintext pairs always give the same cipher pair. That pattern is what an attacker counts: " + (list.length ? list.slice(0, 8).map(function (k) { return "<span class='lt-pill on'>" + k + " → " + rep[k].c + " (" + rep[k].n + "×)</span>"; }).join(" ") : "none repeat in this text.")));
      if (rev.length) out.append(LT.note("Reversed pairs give reversed outputs: " + rev.slice(0, 4).map(function (k) { return "<span class='lt-pill'>" + k + " → " + rep[k].c + ", " + k[1] + k[0] + " → " + rep[k[1] + k[0]].c + "</span>"; }).join(" ")));
    }
    kw.addEventListener("input", run); txt.addEventListener("input", run);
    el.append(LT.field("Keyword", kw), LT.field("Plaintext", txt), err, out); run();
  });

  /* ---------- Rail fence with a step player ---------- */
  function railPattern(n, rails) { var p = [], r = 0, s = 1; for (var i = 0; i < n; i++) { p.push(r); if (rails > 1) { if (r === 0) s = 1; else if (r === rails - 1) s = -1; r += s; } } return p; }
  function railEnc(t, rails) { var p = railPattern(t.length, rails), out = ""; for (var r = 0; r < rails; r++) for (var i = 0; i < t.length; i++) if (p[i] === r) out += t[i]; return out; }
  function railDec(c, rails) { var p = railPattern(c.length, rails), order = [], r, i; for (r = 0; r < rails; r++) for (i = 0; i < c.length; i++) if (p[i] === r) order.push(i); var out = new Array(c.length); order.forEach(function (pos, k) { out[pos] = c[k]; }); return out.join(""); }
  lib.railEnc = railEnc; lib.railDec = railDec;
  LT.register("rail-fence", function (el, cfg) {
    var msg = LT.input(cfg.text || "WEAREDISCOVEREDFLEEATONCE", { label: "Message" }), rails = cfg.rails || 3, dec = cfg.mode === "dec";
    var grid = h("div"), out = LT.out(), ex = h("div.lt-explain"), err = LT.err(), all = h("div"), frames = [];
    var player = LT.player({ frames: 1, render: frame, ms: 450 });
    var sl = LT.slider("Rails", 2, 8, 1, rails, function (v) { rails = v; build(); });
    var dirSel = LT.select([["enc", "Encrypt"], ["dec", "Decrypt"]], dec ? "dec" : "enc", function () { dec = dirSel.value === "dec"; build(); }, "Mode");
    function build() {
      err.textContent = ""; var t = msg.value.replace(/\s+/g, "").toUpperCase();
      if (!t) { err.textContent = "Type a message."; t = ""; }
      if (t.length > 60) { err.textContent = "Only the first 60 characters are drawn."; t = t.slice(0, 60); }
      var p = railPattern(t.length, rails), order = [], r, i;
      for (r = 0; r < rails; r++) for (i = 0; i < t.length; i++) if (p[i] === r) order.push(i);
      frames = []; var res = dec ? railDec(t, rails) : railEnc(t, rails);
      if (!dec) {
        for (i = 0; i <= t.length; i++) frames.push({ fill: i, read: 0, txt: i === 0 ? "Empty fence with " + rails + " rails." : "Write letter " + i + " (" + t[i - 1] + ") on rail " + (p[i - 1] + 1) + ", moving " + (i < t.length ? (p[i] > p[i - 1] ? "down" : "up") : "to the end") + "." });
        for (i = 1; i <= t.length; i++) frames.push({ fill: t.length, read: i, txt: "Read rail by rail, left to right: " + res.slice(0, i) });
      } else {
        frames.push({ mark: true, txt: "Mark the zig-zag positions. Rail lengths: " + Array.apply(null, Array(rails)).map(function (_, k) { return p.filter(function (x) { return x === k; }).length; }).join(", ") + "." });
        for (i = 1; i <= t.length; i++) frames.push({ put: i, txt: "Put cipher letter " + i + " (" + t[i - 1] + ") into the next free spot on rail " + (p[order[i - 1]] + 1) + "." });
        for (i = 1; i <= t.length; i++) frames.push({ put: t.length, walk: i, txt: "Now read along the zig-zag: " + res.slice(0, i) });
      }
      build.t = t; build.p = p; build.order = order; build.res = res;
      out.textContent = res; player.reset(frames.length);
      all.innerHTML = ""; if (dec && t) all.appendChild(LT.table(["Rails", "Decrypted guess"], [2, 3, 4, 5, 6, 7, 8].map(function (k) { return [k, LT.esc(railDec(t, k))]; }), { caption: "Brute force: try every number of rails", hi: function (i) { return i + 2 === rails; } }));
    }
    function frame(k) {
      var f = frames[k] || {}, t = build.t, p = build.p, order = build.order, n = t.length, cells = [];
      for (var r = 0; r < rails; r++) { cells.push([]); for (var i = 0; i < n; i++) cells[r].push(p[i] === r ? (f.mark ? "•" : "") : ""); }
      var on = -1, cls = {};
      if (!dec) {
        for (i = 0; i < f.fill; i++) cells[p[i]][i] = t[i];
        if (f.read) { for (var j = 0; j < f.read; j++) cls[p[order[j]] + "," + order[j]] = "on"; on = order[f.read - 1]; }
        else if (f.fill) on = f.fill - 1;
      } else {
        for (i = 0; i < n; i++) if (p[i] === p[i]) cells[p[i]][i] = "·";
        for (j = 0; j < (f.put || 0); j++) cells[p[order[j]]][order[j]] = t[j];
        if (f.walk) { for (i = 0; i < f.walk; i++) cls[p[i] + "," + i] = "on"; on = f.walk - 1; } else if (f.put) on = order[f.put - 1];
      }
      grid.innerHTML = "";
      var tb = h("table.lt-tbl.sx-rail", cells.map(function (row, r) { return h("tr", row.map(function (c, i) { return h("td" + (cls[r + "," + i] ? ".on" : "") + (i === on && p[i] === r ? ".on" : "") + (c === "" ? ".z" : ""), c); })); }));
      grid.appendChild(h("div.lt-tw", tb)); ex.textContent = f.txt || "";
    }
    msg.addEventListener("input", build);
    el.append(LT.row(LT.field("Message (spaces are removed)", msg), LT.field("Mode", dirSel), sl), err, LT.field("Result", out), player.el, grid, ex, all);
    build();
  });

  /* ---------- Vigenere attack: Kasiski, index of coincidence, chi-squared ---------- */
  function vigText(t, key, dec) { return polyRun(t, key, "repeat", dec).out; }
  function kasiski(t) {
    var seen = {}, dists = [], reps = [];
    for (var i = 0; i + 3 <= t.length; i++) { var g = t.substr(i, 3); if (seen[g] != null) { dists.push(i - seen[g]); if (reps.length < 8) reps.push([g, seen[g], i]); } seen[g] = i; }
    var fc = {}; dists.forEach(function (d) { for (var f = 2; f <= 12; f++) if (d % f === 0) fc[f] = (fc[f] || 0) + 1; });
    return { reps: reps, dists: dists, fc: fc };
  }
  function bestShift(col) { var best = 0, bs = Infinity, all = []; for (var s = 0; s < 26; s++) { var d = col.split("").map(function (c) { return AZ[mod(c.charCodeAt(0) - 65 - s, 26)]; }).join(""); var x = chi2(d); all.push(x); if (x < bs) { bs = x; best = s; } } return { s: best, chi: bs, all: all }; }
  function crackKey(t, L) { var key = ""; for (var j = 0; j < L; j++) { var col = ""; for (var i = j; i < t.length; i += L) col += t[i]; key += AZ[bestShift(col).s]; } return key; }
  lib.crackKey = crackKey; lib.kasiski = kasiski;
  LT.register("vig-crack", function (el, cfg) {
    var pre = cfg.plain ? vigText(cfg.plain, cfg.key || "KEY") : (cfg.cipher || "");
    var ct = area(pre, 5), out = h("div"), err = LT.err(), Lsel = LT.select([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 1, function () { stage2(+Lsel.value); }, "Key length");
    var keyIn = LT.input("", { size: 14, label: "Key" }), plainOut = LT.out(), s2 = h("div");
    function stage1() {
      out.innerHTML = ""; err.textContent = ""; s2.innerHTML = ""; plainOut.textContent = "";
      var t = onlyAZ(ct.value);
      if (t.length < 60) { err.textContent = "Paste at least 60 letters of ciphertext. Statistics need text to work with."; return; }
      var k = kasiski(t), iocs = [];
      for (var L = 1; L <= 12; L++) { var s = 0; for (var j = 0; j < L; j++) { var col = ""; for (var i = j; i < t.length; i += L) col += t[i]; s += ioc(col); } iocs.push([L, s / L]); }
      var guess = iocs.filter(function (x) { return x[1] > 0.058; })[0] || iocs.slice().sort(function (a, b) { return b[1] - a[1]; })[0];
      out.append(h("h4", "1. Kasiski: repeated letter groups"),
        k.reps.length ? LT.table(["Group", "First at", "Again at", "Distance"], k.reps.map(function (r) { return [r[0], r[1], r[2], r[2] - r[1]]; })) : LT.note("No repeated three-letter groups. Try a longer text."),
        k.dists.length ? h("div", LT.note("How many distances each length divides. The key length is usually one of the tall bars (or a factor of it)."), LT.bars(Object.keys(k.fc).map(function (f) { return ["÷ " + f, k.fc[f], +f === guess[0] ? "b2" : ""]; }), { fmt: String })) : null,
        h("h4", "2. Index of coincidence for each key length"),
        LT.note("Split the text into L columns (every L-th letter). If L is right, each column is a Caesar cipher, so its index of coincidence is close to English (about 0.066). Random text gives about 0.038."),
        LT.bars(iocs.map(function (x) { return ["L = " + x[0], x[1], x[1] > 0.058 ? "b2" : ""]; }), { fmt: function (v) { return v.toFixed(3); }, max: 0.08 }));
      Lsel.value = guess[0]; stage2(guess[0]);
    }
    function stage2(L) {
      s2.innerHTML = ""; var t = onlyAZ(ct.value); if (t.length < 60) return;
      var rows = [], key = "";
      for (var j = 0; j < L; j++) { var col = ""; for (var i = j; i < t.length; i += L) col += t[i]; var b = bestShift(col); key += AZ[b.s]; rows.push([j + 1, col.length, AZ[b.s] + " (shift " + b.s + ")", b.chi.toFixed(1)]); }
      s2.append(h("h4", "3. Solve each column like a Caesar cipher"), LT.note("For each column, try all 26 shifts and keep the one whose letter counts are closest to English (smallest chi-squared)."),
        LT.table(["Column", "Letters", "Best key letter", "Chi-squared"], rows));
      keyIn.value = key; dec();
    }
    function dec() { var k = onlyAZ(keyIn.value); plainOut.textContent = k ? vigText(ct.value, k, true) : ""; }
    keyIn.addEventListener("input", dec);
    el.append(LT.field("Ciphertext", ct), LT.row(LT.btn("Analyse", stage1, "primary"), LT.btn("Encrypt the box with key SECRET", function () { ct.value = vigText(ct.value, "SECRET"); stage1(); }, "ghost")), err, out, LT.row(LT.field("Key length to try", Lsel)), s2, h("h4", "4. Decrypt with the key"), LT.row(LT.field("Key (edit it if a letter looks wrong)", keyIn)), plainOut);
    stage1();
  });

  /* ---------- DES S-boxes ---------- */
  var SB = [
    "14 4 13 1 2 15 11 8 3 10 6 12 5 9 0 7 0 15 7 4 14 2 13 1 10 6 12 11 9 5 3 8 4 1 14 8 13 6 2 11 15 12 9 7 3 10 5 0 15 12 8 2 4 9 1 7 5 11 3 14 10 0 6 13",
    "15 1 8 14 6 11 3 4 9 7 2 13 12 0 5 10 3 13 4 7 15 2 8 14 12 0 1 10 6 9 11 5 0 14 7 11 10 4 13 1 5 8 12 6 9 3 2 15 13 8 10 1 3 15 4 2 11 6 7 12 0 5 14 9",
    "10 0 9 14 6 3 15 5 1 13 12 7 11 4 2 8 13 7 0 9 3 4 6 10 2 8 5 14 12 11 15 1 13 6 4 9 8 15 3 0 11 1 2 12 5 10 14 7 1 10 13 0 6 9 8 7 4 15 14 3 11 5 2 12",
    "7 13 14 3 0 6 9 10 1 2 8 5 11 12 4 15 13 8 11 5 6 15 0 3 4 7 2 12 1 10 14 9 10 6 9 0 12 11 7 13 15 1 3 14 5 2 8 4 3 15 0 6 10 1 13 8 9 4 5 11 12 7 2 14",
    "2 12 4 1 7 10 11 6 8 5 3 15 13 0 14 9 14 11 2 12 4 7 13 1 5 0 15 10 3 9 8 6 4 2 1 11 10 13 7 8 15 9 12 5 6 3 0 14 11 8 12 7 1 14 2 13 6 15 0 9 10 4 5 3",
    "12 1 10 15 9 2 6 8 0 13 3 4 14 7 5 11 10 15 4 2 7 12 9 5 6 1 13 14 0 11 3 8 9 14 15 5 2 8 12 3 7 0 4 10 1 13 11 6 4 3 2 12 9 5 15 10 11 14 1 7 6 0 8 13",
    "4 11 2 14 15 0 8 13 3 12 9 7 5 10 6 1 13 0 11 7 4 9 1 10 14 3 5 12 2 15 8 6 1 4 11 13 12 3 7 14 10 15 6 8 0 5 9 2 6 11 13 8 1 4 10 7 9 5 0 15 14 2 3 12",
    "13 2 8 4 6 15 11 1 10 9 3 14 5 0 12 7 1 15 13 8 10 3 7 4 12 5 6 11 0 14 9 2 7 11 4 1 9 12 14 2 0 6 10 13 15 3 5 8 2 1 14 7 4 10 8 13 15 12 9 0 3 5 6 11"
  ].map(function (s) { return s.split(" ").map(Number); });
  lib.SB = SB;
  function sboxLook(k, x) { var row = ((x >> 4) & 2) | (x & 1), col = (x >> 1) & 15; return { row: row, col: col, out: SB[k][row * 16 + col] }; }
  lib.sboxLook = sboxLook;
  LT.register("sbox", function (el, cfg) {
    var k = (cfg.box || 1) - 1, x = cfg.input != null ? cfg.input : 27, bitsBox = h("div.sx-bits"), tbl = h("div"), res = h("div.lt-explain"), err = LT.err();
    var ans = LT.input("", { size: 4, label: "Your answer" }), fb = h("p"), score = 0, tries = 0, stat = h("span.lt-count"), practice = false;
    var boxSel = LT.select([1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [i - 1, "S" + i]; }), k, function () { k = +boxSel.value; draw(); }, "S-box");
    function draw() {
      bitsBox.innerHTML = "";
      for (var i = 5; i >= 0; i--) (function (i) {
        var b = (x >> i) & 1, outerBit = i === 5 || i === 0;
        bitsBox.appendChild(h("button.sx-bit" + (b ? ".on" : "") + (outerBit ? ".x" : ".k"), { type: "button", title: outerBit ? "outer bit: row" : "middle bit: column", onclick: function () { x ^= 1 << i; fb.textContent = ""; draw(); } }, String(b)));
      })(i);
      var r = sboxLook(k, x);
      tbl.innerHTML = "";
      var heads = ["row \\ col"]; for (var c = 0; c < 16; c++) heads.push(String(c));
      var rows = []; for (var rr = 0; rr < 4; rr++) { var row = [String(rr) + " (" + bin(rr, 2) + ")"]; for (c = 0; c < 16; c++) { var v = SB[k][rr * 16 + c]; row.push(rr === r.row && c === r.col ? "<b>" + v + "</b>" : practice ? "·" : String(v)); } rows.push(row); }
      tbl.appendChild(LT.table(heads, rows, { hi: function (i) { return i === r.row; }, caption: "S" + (k + 1) + ": 4 rows × 16 columns" }));
      var cell = tbl.querySelectorAll("tbody tr")[r.row].children[r.col + 1]; if (cell) cell.className = "on";
      var s = bin(x, 6);
      res.innerHTML = practice ? "Input <b>" + s + "</b>. Find the row and column, then the output." :
        "Input <b>" + s + "</b> (" + x + "). Outer bits " + s[0] + "…" + s[5] + " = <b>" + bin(r.row, 2) + "</b> → row " + r.row + ". Middle bits " + s.slice(1, 5) + " → column " + r.col + ". Output: " + r.out + " = <b>" + bin(r.out, 4) + "</b>.";
    }
    function check() {
      var r = sboxLook(k, x), g = ans.value.trim(); if (!g) { fb.textContent = "Type the output as a number 0 to 15 or as 4 bits."; return; }
      var v = /^[01]{4}$/.test(g) ? parseInt(g, 2) : parseInt(g, 10); tries++;
      var ok = v === r.out; if (ok) score++;
      fb.innerHTML = '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Correct." : "Not quite.") + "</b> The output is " + r.out + " (" + bin(r.out, 4) + "): row " + r.row + ", column " + r.col + ".";
      stat.textContent = "Score " + score + " / " + tries; practice = false; draw();
    }
    el.append(LT.row(LT.field("S-box", boxSel), LT.btn("Random input", function () { x = Math.floor(Math.random() * 64); fb.textContent = ""; draw(); })),
      LT.note("Click a bit to flip it. Red edges: the two outer bits pick the row. Teal edges: the four middle bits pick the column."), bitsBox, res, tbl, err,
      h("h4", "Practice"), LT.row(LT.btn("New question (table hidden)", function () { x = Math.floor(Math.random() * 64); k = Math.floor(Math.random() * 8); boxSel.value = k; practice = true; ans.value = ""; fb.textContent = ""; draw(); res.innerHTML += " Use the S" + (k + 1) + " table from your manual or press Check to see it."; }), LT.field("Output (0 to 15)", ans), LT.btn("Check", check, "primary"), stat), fb);
    draw();
  });

  /* ---------- toy Feistel cipher (16-bit block, 8-bit halves) ---------- */
  function fFun(r, k) { return (((r ^ k) * ((r | 1) & 255)) + (k >> 2)) & 255; }
  function roundKeys(key, n) { var ks = []; for (var i = 1; i <= n; i++) { var s = (3 * i) % 16; ks.push(((key << s) | (key >>> (16 - s))) & 0xFF ^ (i * 29 & 255)); } return ks; }
  function feistel(block, keys) {
    var L = (block >> 8) & 255, R = block & 255, steps = [{ L: L, R: R }];
    keys.forEach(function (k, i) { var f = fFun(R, k), nL = R, nR = L ^ f; steps.push({ L: nL, R: nR, f: f, k: k, oldR: R, oldL: L }); L = nL; R = nR; });
    return { out: (R << 8) | L, steps: steps };
  }
  lib.feistel = feistel; lib.roundKeys = roundKeys;
  LT.register("feistel", function (el, cfg) {
    var dec = cfg.mode === "dec", n = cfg.rounds || 4;
    var inp = LT.input(cfg.block || "4869", { size: 6, label: "Block (4 hex digits)" }), key = LT.input(cfg.key || "A5C3", { size: 6, label: "Key (4 hex digits)" }), rev = h("input", { type: "checkbox" });
    rev.checked = true; var err = LT.err(), tbl = h("div"), ex = h("div.lt-explain"), sum = h("div"), data;
    var player = LT.player({ frames: 1, render: frame, ms: 900 });
    var sl = LT.slider("Rounds", 1, 8, 1, n, function (v) { n = v; run(); });
    function hx(v) { return ("000" + v.toString(16).toUpperCase()).slice(-4); }
    function run() {
      err.textContent = ""; sum.innerHTML = "";
      var b = parseInt(inp.value, 16), K = parseInt(key.value, 16);
      if (!/^[0-9a-f]{1,4}$/i.test(inp.value.trim()) || !/^[0-9a-f]{1,4}$/i.test(key.value.trim())) { err.textContent = "Use 1 to 4 hex digits (0-9, A-F) for the block and the key."; return; }
      var ks = roundKeys(K, n);
      if (!dec) {
        data = { r: feistel(b, ks), ks: ks };
        var back = feistel(data.r.out, ks.slice().reverse()).out, wrong = feistel(data.r.out, ks).out;
        sum.append(LT.stats([["Ciphertext", hx(data.r.out)], ["Decrypt (keys reversed)", hx(back) + (back === b ? " ✔" : "")], ["Decrypt (keys in same order)", hx(wrong) + (wrong === b ? " ✔" : " ✘")]]));
      } else {
        var use = rev.checked ? ks.slice().reverse() : ks;
        data = { r: feistel(b, use), ks: use };
        sum.append(LT.stats([["Recovered block", hx(data.r.out)], ["Key order", rev.checked ? "K" + n + " … K1 (reversed)" : "K1 … K" + n + " (same as encryption)"]]),
          LT.note("Encrypt a block, then paste its ciphertext here with the same key: with reversed keys you get the original back."));
      }
      player.reset(n + 1);
    }
    function frame(i) {
      if (!data) return;
      var st = data.r.steps;
      tbl.innerHTML = "";
      tbl.appendChild(LT.table(["Round", "Key", "f(R, K)", "L", "R"], st.map(function (s, j) {
        return [j === 0 ? "start" : j, j ? bin(s.k, 8) : "", j ? bin(s.f, 8) : "", bin(s.L, 8), bin(s.R, 8)];
      }), { hi: function (j) { return j === i; } }));
      var s = st[i];
      ex.innerHTML = i === 0 ? "Split the 16-bit block into L = " + bin(s.L, 8) + " and R = " + bin(s.R, 8) + "." :
        "Round " + i + ": new L = old R. new R = old L XOR f(old R, K" + (dec && rev.checked ? (data.ks.length - i + 1) : i) + ") = " + bin(s.oldL, 8) + " ⊕ " + bin(s.f, 8) + " = " + bin(s.R, 8) + "." + (i === st.length - 1 ? " Finally swap the halves: output = R‖L." : "");
    }
    [inp, key].forEach(function (x) { x.addEventListener("input", run); }); rev.addEventListener("change", run);
    el.append(LT.row(LT.field(dec ? "Ciphertext (hex)" : "Plaintext (hex)", inp), LT.field("Key (hex)", key), sl, dec ? h("label.lt-field", h("span", "Reverse the round keys"), rev) : null), err, sum, player.el, tbl, ex,
      LT.note("This toy cipher uses 8-bit halves and a round function f that cannot be undone on its own. The Feistel structure still decrypts, because each round only XORs f into one half. DES uses the same idea with 32-bit halves and 16 rounds."));
    run();
  });

  /* ---------- toy block cipher, ECB vs CBC, PKCS7 padding ---------- */
  var TBOX = LT.shuffle(Array.apply(null, Array(256)).map(function (_, i) { return i; }), LT.rng(20260917));
  function tEnc(blk, key, dec) { // Feistel over a byte array (even length)
    var m = blk.length / 2, L = blk.slice(0, m), R = blk.slice(m), rounds = 6, order = [];
    for (var r = 0; r < rounds; r++) order.push(dec ? rounds - 1 - r : r);
    order.forEach(function (rd) {
      var f = R.map(function (x, j) { return TBOX[(x ^ R[(j + 1) % m] ^ key[(j + rd) % key.length] ^ (rd * 37)) & 255]; });
      var nR = L.map(function (x, j) { return x ^ f[j]; }); L = R; R = nR;
    });
    return R.concat(L);
  }
  function keyBytes(s) { var k = String(s).split("").map(function (c) { return c.charCodeAt(0) & 255; }); if (!k.length) throw new Error("Type a key."); return k; }
  function pkcs7(bytes, bs) { var n = bs - bytes.length % bs; return bytes.concat(Array(n).fill(n)); }
  function modeEnc(bytes, key, bs, mode, iv) {
    var out = [], prev = iv.slice();
    for (var i = 0; i < bytes.length; i += bs) {
      var p = bytes.slice(i, i + bs); while (p.length < bs) p.push(0);
      if (mode === "cbc") p = p.map(function (x, j) { return x ^ prev[j]; });
      var c = tEnc(p, key); out = out.concat(c); prev = c;
    }
    return out;
  }
  function modeDec(bytes, key, bs, mode, iv) { var out = [], prev = iv.slice(); for (var i = 0; i < bytes.length; i += bs) { var c = bytes.slice(i, i + bs), p = tEnc(c, key, true); if (mode === "cbc") p = p.map(function (x, j) { return x ^ prev[j]; }); out = out.concat(p); prev = c; } return out; }
  lib.tEnc = tEnc; lib.modeEnc = modeEnc; lib.modeDec = modeDec; lib.pkcs7 = pkcs7;
  function lockImage() { // 32x32 test picture with large flat areas
    var px = [], W = 32;
    for (var y = 0; y < W; y++) for (var x = 0; x < W; x++) {
      var v = 230;
      if (y >= 14 && y <= 28 && x >= 7 && x <= 24) v = 40;
      var dx = x - 15.5, dy = y - 14, d = Math.sqrt(dx * dx + dy * dy);
      if (y < 15 && d >= 6 && d <= 9) v = 120;
      if (y >= 18 && y <= 23 && x >= 14 && x <= 17) v = 230;
      px.push(v);
    }
    return px;
  }
  LT.register("blockmodes", function (el, cfg) {
    var view = cfg.view || "image", key = LT.input(cfg.key || "secret", { size: 10, label: "Key" }), err = LT.err(), box = h("div");
    var bsSel = LT.select([["8", "8 bytes (DES)"], ["16", "16 bytes (AES)"]], cfg.block || 16, run, "Block size");
    var msg = LT.input(cfg.text || "HELLO VOICE DATA", { label: "Message" });
    function ivFor(bs) { return keystream(77, bs); }
    function run() {
      err.textContent = ""; box.innerHTML = ""; var k;
      try { k = keyBytes(key.value); } catch (e) { err.textContent = e.message; return; }
      if (view === "image") {
        var px = lockImage(), ecb = modeEnc(px, k, 8, "ecb", []), cbc = modeEnc(px, k, 8, "cbc", ivFor(8));
        box.append(h("div.sx-cvs", fig("Plain image", grayCanvas(32, 32, px)), fig("ECB: each block alone", grayCanvas(32, 32, ecb)), fig("CBC: blocks chained", grayCanvas(32, 32, cbc))),
          LT.note("Each 8-pixel block is encrypted with the same toy block cipher and key. In ECB, equal plaintext blocks give equal ciphertext blocks, so the outline of the shape survives. In CBC each block is first XORed with the previous ciphertext block (the first with a random IV), so equal blocks no longer look equal."),
          LT.stats([["Distinct blocks in plain image", distinct(px)], ["in ECB", distinct(ecb)], ["in CBC", distinct(cbc)]]));
        var back = modeDec(cbc, k, 8, "cbc", ivFor(8)); box.append(LT.note("CBC decryption with the same key and IV gives the original back: " + (back.join() === px.join() ? "<b class='lt-good'>yes</b>" : "<b class='lt-badc'>no</b>") + "."));
      } else {
        var bs = +bsSel.value, raw = msg.value.split("").map(function (c) { return c.charCodeAt(0) & 255; }), pad = pkcs7(raw, bs), iv = ivFor(bs);
        var cbcB = modeEnc(pad, k, bs, "cbc", iv), ecbB = modeEnc(pad, k, bs, "ecb", []);
        var rows = []; for (var i = 0; i < pad.length; i += bs) {
          var p = pad.slice(i, i + bs), prev = i ? cbcB.slice(i - bs, i) : iv;
          rows.push(["P" + (i / bs + 1), p.map(function (b, j) { return i + j >= raw.length ? "<b class='lt-badc'>" + hex2(b) + "</b>" : hex2(b); }).join(" "), (i ? "C" + (i / bs) : "IV") + " = " + prev.map(hex2).join(" "), cbcB.slice(i, i + bs).map(hex2).join(" ")]);
        }
        var n = pad.length - raw.length;
        box.append(LT.stats([["Message bytes", raw.length], ["Padding bytes", n + " × " + hex2(n)], ["Blocks", pad.length / bs]]),
          LT.note("PKCS7 adds N bytes, each with the value N, to fill the last block. If the message already fills its last block, a whole extra block of padding is added, so the receiver can always remove it."),
          LT.table(["Block", "Plaintext (red = padding)", "XORed with", "CBC ciphertext"], rows),
          LT.stats([["ECB ciphertext", ecbB.map(hex2).join(" ")]]),
          LT.note("Try a message with two identical " + bs + "-letter blocks (for example the same word repeated): ECB repeats the cipher block, CBC does not."));
      }
    }
    function distinct(a) { var s = {}; for (var i = 0; i < a.length; i += 8) s[a.slice(i, i + 8).join(",")] = 1; return Object.keys(s).length; }
    key.addEventListener("input", run); msg.addEventListener("input", run);
    el.append(LT.row(LT.field("Key", key), view !== "image" ? LT.field("Message", msg) : null, view !== "image" ? LT.field("Block size", bsSel) : null), err, box);
    run();
  });

  /* ---------- square and multiply ---------- */
  function sqmul(b, e, m) {
    b = BigInt(b); e = BigInt(e); m = BigInt(m);
    var rows = [], r = 1n, base = b % m, bits = e.toString(2), i = 0, x = e;
    while (x > 0n) { var bit = x & 1n, before = r; if (bit) r = r * base % m; rows.push({ i: i, bit: Number(bit), base: base, before: before, r: r }); base = base * base % m; x >>= 1n; i++; }
    return { rows: rows, r: m === 1n ? 0n : r, bits: bits };
  }
  lib.sqmul = sqmul;
  LT.register("modexp", function (el, cfg) {
    var b = LT.input(cfg.b || "5", { size: 10 }), e = LT.input(cfg.e || "6", { size: 10 }), m = LT.input(cfg.m || "23", { size: 10 }), err = LT.err(), tbl = h("div"), ex = h("div.lt-explain"), st = h("div"), res;
    var player = LT.player({ frames: 1, render: frame, ms: 900 });
    function run() {
      err.textContent = ""; st.innerHTML = ""; res = null;
      try { var B = big(b.value), E = big(e.value), M = big(m.value); if (M < 2n) throw new Error("The modulus must be 2 or more."); if (E.toString(2).length > 64) throw new Error("Keep the exponent under 64 bits here."); res = sqmul(B, E, M); }
      catch (x) { err.textContent = x.message; tbl.innerHTML = ""; ex.textContent = ""; return; }
      if (!res.rows.length) { st.append(LT.stats([["Result", "1 (any number to the power 0)"]])); tbl.innerHTML = ""; ex.textContent = ""; return; }
      var mults = res.rows.length - 1 + res.rows.filter(function (r) { return r.bit; }).length;
      st.append(LT.stats([["Exponent in binary", res.bits], ["Result", b.value + "^" + e.value + " mod " + m.value + " = " + res.r], ["Multiplications", mults + " (instead of " + (big(e.value) - 1n) + " by repeated multiplying)"]]));
      player.reset(res.rows.length);
    }
    function frame(k) {
      if (!res) return;
      tbl.innerHTML = "";
      tbl.appendChild(LT.table(["Bit position", "Bit", "Base power b^(2^i) mod m", "Result"], res.rows.map(function (r, j) { return [r.i, r.bit, String(r.base), j <= k ? String(r.r) : "·"]; }), { hi: function (j) { return j === k; } }));
      var r = res.rows[k];
      ex.innerHTML = "Bit " + r.i + " is " + r.bit + ". " + (r.bit ? "Multiply: " + r.before + " × " + r.base + " mod " + m.value + " = <b>" + r.r + "</b>." : "Skip the multiply, the result stays " + r.r + ".") + (k < res.rows.length - 1 ? " Then square the base for the next bit." : " Done.");
    }
    [b, e, m].forEach(function (x) { x.addEventListener("input", run); });
    el.append(LT.row(LT.field("Base b", b), LT.field("Exponent e", e), LT.field("Modulus m", m)), err, st, player.el, tbl, ex,
      LT.note("Python's <code>pow(b, e, m)</code> works this way. It reads the exponent's bits, squares at each step and multiplies only where a bit is 1, so even 2048-bit exponents take a few thousand steps."));
    run();
  });

  /* ---------- Diffie-Hellman with a man in the middle ---------- */
  LT.register("dh-mitm", function (el, cfg) {
    var f = {}, names = [["p", "Prime p", 23], ["g", "Generator g", 5], ["a", "Alice's a", 6], ["b", "Bob's b", 15], ["m1", "Mallory's key to Bob", 7], ["m2", "Mallory's key to Alice", 11]];
    var mitm = h("input", { type: "checkbox" }); mitm.checked = cfg.mitm !== false;
    var err = LT.err(), board = h("div.sx-msg"), ex = h("div.lt-explain"), steps = [], secret = LT.input(cfg.secret || "MEET AT NOON", { label: "Alice's message" });
    var player = LT.player({ frames: 1, render: frame, ms: 1300 });
    names.forEach(function (n) { f[n[0]] = LT.input(String((cfg[n[0]] != null ? cfg[n[0]] : n[2])), { size: 6 }); f[n[0]].addEventListener("input", build); });
    function caes(t, k, d) { return t.split("").map(function (c) { return shiftCh(c, d ? -k : k); }).join(""); }
    function build() {
      err.textContent = ""; steps = [];
      try {
        var p = big(f.p.value), g = big(f.g.value), a = big(f.a.value), b = big(f.b.value), m1 = big(f.m1.value), m2 = big(f.m2.value);
        if (p > 1000000n) throw new Error("Keep p under 1,000,000 here so every number stays readable.");
        if (!isPrimeB(p)) throw new Error(p + " is not prime. Diffie-Hellman needs a prime modulus.");
        if (g < 2n || g >= p) throw new Error("g must be between 2 and p − 1.");
        [a, b, m1, m2].forEach(function (x) { if (x < 1n || x > p - 2n) throw new Error("Private keys must be between 1 and p − 2."); });
      } catch (x) { err.textContent = x.message; return; }
      var A = powmod(g, a, p), B = powmod(g, b, p);
      var S = function (t, al, mal, bob) { steps.push({ t: t, al: al, mal: mal, bob: bob }); };
      S("Everyone, Mallory included, sees the public values p = " + p + " and g = " + g + ".", ["p = " + p + ", g = " + g], ["p = " + p + ", g = " + g], ["p = " + p + ", g = " + g]);
      if (!mitm.checked) {
        var s = powmod(B, a, p);
        S("Alice sends A = g^a mod p = " + A + ". Eve can read it, but cannot change it.", ["a = " + a + " (secret)", "A = " + A], ["sees A = " + A], ["gets A = " + A]);
        S("Bob sends B = g^b mod p = " + B + ".", ["gets B = " + B], ["sees B = " + B], ["b = " + b + " (secret)", "B = " + B]);
        S("Both compute the same secret: B^a mod p = A^b mod p = " + s + ". An eavesdropper would have to solve a discrete logarithm.", ["s = " + B + "^" + a + " mod " + p + " = " + s], ["knows only p, g, A, B"], ["s = " + A + "^" + b + " mod " + p + " = " + s]);
        var c = caes(secret.value, Number(s % 26n));
        S("Alice encrypts her message with the shared key (here a Caesar shift of s mod 26 = " + (s % 26n) + ") and Bob decrypts it.", ["sends " + c], ["sees " + c + " (unreadable)"], ["reads " + caes(c, Number(s % 26n), true)]);
      } else {
        var M1 = powmod(g, m1, p), M2 = powmod(g, m2, p), sA = powmod(M2, a, p), sB = powmod(M1, b, p);
        S("Alice sends A = " + A + ". Mallory stops it and sends Bob her own value M1 = g^m1 mod p = " + M1 + " instead.", ["a = " + a + ", sends A = " + A], ["keeps A = " + A, "sends M1 = " + M1 + " to Bob"], ["gets " + M1 + " (thinks it is A)"]);
        S("Bob sends B = " + B + ". Mallory swaps it for M2 = g^m2 mod p = " + M2 + ".", ["gets " + M2 + " (thinks it is B)"], ["keeps B = " + B, "sends M2 = " + M2 + " to Alice"], ["b = " + b + ", sends B = " + B]);
        S("Alice's key is " + M2 + "^" + a + " mod p = " + sA + ", which Mallory also gets as A^m2. Bob's key is " + M1 + "^" + b + " mod p = " + sB + ", which Mallory gets as B^m1. Alice and Bob do not share a key at all.", ["key = " + sA], ["key with Alice = " + powmod(A, m2, p), "key with Bob = " + powmod(B, m1, p)], ["key = " + sB]);
        var c1 = caes(secret.value, Number(sA % 26n)), plain = caes(c1, Number(sA % 26n), true), c2 = caes(plain, Number(sB % 26n));
        S("Alice sends her message encrypted with her key. Mallory decrypts it, reads it, encrypts it again with Bob's key and passes it on. Nobody notices.", ["sends " + c1], ["reads " + plain, "forwards " + c2], ["reads " + caes(c2, Number(sB % 26n), true)]);
        S("The fix: authenticate the public values, for example with digital signatures or certificates (as TLS does), so Mallory cannot swap them.", ["checks Bob's signature"], ["swap is detected"], ["checks Alice's signature"]);
      }
      player.reset(steps.length);
    }
    function frame(k) {
      var s = steps[k]; if (!s) return; board.innerHTML = "";
      [["Alice", s.al], [mitm.checked ? "Mallory (in the middle)" : "Network (Eve listens)", s.mal], ["Bob", s.bob]].forEach(function (c, j) { board.appendChild(h("div" + (j === 1 && mitm.checked ? ".on" : ""), h("h5", c[0]), c[1].map(function (x) { return h("div.lt-mono", x); }))); });
      ex.textContent = s.t;
    }
    mitm.addEventListener("change", build); secret.addEventListener("input", build);
    el.append(LT.row.apply(null, names.map(function (n) { return LT.field(n[1], f[n[0]]); })), LT.row(h("label.lt-field", h("span", "Mallory sits in the middle"), mitm), LT.field("Message", secret)), err, player.el, board, ex);
    build();
  });

  /* ---------- RSA keys from p, q, e ---------- */
  function rsaKeys(P, Q, E) {
    P = big(P); Q = big(Q); E = big(E);
    if (!isPrimeB(P) || !isPrimeB(Q)) throw new Error("p and q must both be prime.");
    if (P === Q) throw new Error("p and q must be different primes.");
    var n = P * Q, phi = (P - 1n) * (Q - 1n);
    if (E <= 1n || E >= phi) throw new Error("e must be between 1 and φ(n) = " + phi + ".");
    if (gcdB(E, phi) !== 1n) throw new Error("gcd(e, φ(n)) is not 1, so e has no inverse. Try another e.");
    return { n: n, phi: phi, e: E, d: invB(E, phi) };
  }
  function toyHash(s, n) { var hsh = 0n; for (var i = 0; i < s.length; i++) hsh = (hsh * 31n + BigInt(s.charCodeAt(i))) % 1000000007n; return hsh % n; }
  lib.rsaKeys = rsaKeys; lib.toyHash = toyHash;
  LT.register("rsa-sign", function (el, cfg) {
    var p = LT.input(cfg.p || "61", { size: 6 }), q = LT.input(cfg.q || "53", { size: 6 }), e = LT.input(cfg.e || "17", { size: 6 }), msg = LT.input(cfg.text || "Pay Ali 500", { label: "Message" });
    var keys = h("div"), err = LT.err(), sent = h("div"), recvMsg = LT.input("", { label: "Received message" }), recvSig = LT.input("", { size: 8, label: "Received signature" }), verdict = h("div.lt-explain"), K;
    function run() {
      err.textContent = ""; keys.innerHTML = ""; sent.innerHTML = "";
      try { K = rsaKeys(p.value, q.value, e.value); } catch (x) { err.textContent = x.message; K = null; verdict.textContent = ""; return; }
      keys.append(LT.stats([["n", K.n], ["φ(n)", K.phi], ["Public key (e, n)", "(" + K.e + ", " + K.n + ")"], ["Private key (d, n)", "(" + K.d + ", " + K.n + ")"]]));
      var hm = toyHash(msg.value, K.n), s = powmod(hm, K.d, K.n);
      sent.append(LT.table(["Step", "Value"], [["Hash of the message, h", hm + " <small>(toy hash mod n; real systems use SHA-256)</small>"], ["Signature s = h^d mod n (Alice's private key)", "<b>" + s + "</b>"]]));
      recvMsg.value = msg.value; recvSig.value = String(s); verify();
    }
    function verify() {
      if (!K) return; var s;
      try { s = big(recvSig.value); } catch (x) { verdict.textContent = "The signature must be a whole number."; return; }
      var hm = toyHash(recvMsg.value, K.n), v = powmod(s, K.e, K.n), ok = v === hm;
      verdict.innerHTML = "Bob computes s^e mod n = " + v + " and hashes the message he got: " + hm + ". " + (ok ? "<b class='lt-good'>They match: the message is from the private key holder and was not changed.</b>" : "<b class='lt-badc'>They differ: the message or the signature was changed, or it was not signed with Alice's private key.</b>");
    }
    [p, q, e, msg].forEach(function (x) { x.addEventListener("input", run); }); [recvMsg, recvSig].forEach(function (x) { x.addEventListener("input", verify); });
    el.append(LT.row(LT.field("Prime p", p), LT.field("Prime q", q), LT.field("Public exponent e", e)), err, keys, h("h4", "Alice signs"), LT.field("Message", msg), sent,
      h("h4", "Bob verifies with Alice's public key"), LT.row(LT.field("Received message", recvMsg), LT.field("Received signature", recvSig)),
      LT.row(LT.btn("Tamper with the message", function () { recvMsg.value = recvMsg.value.replace(/\d/, function (d) { return String((+d + 4) % 10); }) + (/\d/.test(recvMsg.value) ? "" : "!"); verify(); }), LT.btn("Forge a random signature", function () { if (K) { recvSig.value = String(1 + Math.floor(Math.random() * Number(K.n - 1n))); verify(); } })), verdict,
      LT.note("Encryption uses the receiver's public key, so only the receiver can read. Signing uses the sender's private key, so anyone can check it with the public key, but only the sender could have made it."));
    run();
  });

  /* ---------- breaking small RSA by factoring n ---------- */
  LT.register("rsa-factor", function (el, cfg) {
    var K0 = rsaKeys(cfg.p || 61, cfg.q || 53, cfg.e || 17), text = cfg.text || "HI";
    var n = LT.input(String(K0.n), { size: 10 }), e = LT.input(String(K0.e), { size: 6 }), c = LT.input(text.split("").map(function (ch) { return String(powmod(ch.charCodeAt(0), K0.e, K0.n)); }).join(", "), { label: "Ciphertext numbers" });
    var err = LT.err(), out = h("div"), ex = h("div.lt-explain"), tries = [];
    var player = LT.player({ frames: 1, render: frame, ms: 250 });
    function run() {
      err.textContent = ""; out.innerHTML = ""; tries = [];
      var N, E; try { N = big(n.value); E = big(e.value); if (N < 4n) throw new Error("n must be at least 4."); if (N > 10000000000n) throw new Error("Keep n below 10 billion here, so trial division finishes quickly."); } catch (x) { err.textContent = x.message; return; }
      var p = null; for (var d = 2n; d * d <= N; d++) { tries.push(d); if (N % d === 0n) { p = d; break; } }
      if (!p) { err.textContent = n.value + " is prime, so it cannot be an RSA modulus."; player.reset(1); return; }
      var q = N / p, phi = (p - 1n) * (q - 1n), d2 = invB(E, phi);
      var rows = [["n = p × q", N + " = " + p + " × " + q], ["φ(n) = (p − 1)(q − 1)", String(phi)], ["d = e⁻¹ mod φ(n)", d2 === null ? "e has no inverse: this e is not valid" : "<b>" + d2 + "</b>"]];
      if (d2 !== null) {
        var nums = c.value.split(/[\s,]+/).filter(Boolean), bad = nums.some(function (x) { return !/^\d+$/.test(x); });
        if (bad) err.textContent = "Ciphertext must be whole numbers separated by commas.";
        else { var ms = nums.map(function (x) { return powmod(BigInt(x), d2, N); }); rows.push(["M = C^d mod n", ms.join(", ")]); rows.push(["As characters", LT.esc(ms.map(function (m) { return m < 1114112n ? String.fromCharCode(Number(m)) : "?"; }).join(""))]); }
      }
      out.append(LT.table(["Step", "Result"], rows),
        LT.table(["Size of n", "Trial divisions needed (about √n)", "At 10⁹ tries per second"], [[ "32 bits", "65,536", "instant"], ["128 bits", "1.8 × 10¹⁹", "about 585 years"], ["512 bits", "1.2 × 10⁷⁷", "far longer than the age of the universe"], ["2048 bits", "10³⁰⁸", "out of reach"]], { caption: "Why real keys are safe from this attack (better factoring methods exist, but 2048-bit n is still out of reach)" }));
      player.reset(Math.min(tries.length, 60));
    }
    function frame(k) {
      if (!tries.length) { ex.textContent = ""; return; }
      var last = Math.min(tries.length, 60) - 1, d = k === last ? tries[tries.length - 1] : tries[k], N = BigInt(n.value || 0);
      ex.innerHTML = "Try d = " + d + ": " + N + " mod " + d + " = " + (N % d) + (N % d === 0n ? ". <b>Found a factor!</b> Eve now knows p and q, so she can compute d exactly like the key owner." : ". Not a factor.") + (tries.length > 60 && k === last ? " (" + tries.length + " tries in total.)" : "");
    }
    [n, e, c].forEach(function (x) { x.addEventListener("input", run); });
    el.append(LT.row(LT.field("Public n", n), LT.field("Public e", e)), LT.field("Ciphertext numbers (one per character)", c), err, player.el, ex, out);
    run();
  });
})();
