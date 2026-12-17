/* logic.js: digital logic widgets (expressions, gates, K-maps, codes, adders, decoders,
   multiplexers, 7-segment, latches and flip-flops). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, S = LT.svg;
  LT.css("logic", [
    ".lg-sws{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin:.4rem 0 .6rem}",
    ".lg-sw{font:inherit;font-family:var(--mono);font-size:.85rem;min-width:3.2rem;padding:.3rem .5rem;border:1.5px solid var(--line);border-radius:8px;background:var(--code-bg,var(--ink));color:var(--paper);cursor:pointer;transition:background .2s,border-color .2s}",
    ".lg-sw b{display:block;font-size:1.05rem}.lg-sw small{display:block;font-size:.68rem;color:var(--paper-dim)}",
    ".lg-sw.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 26%,transparent)}",
    ".lg-leds{display:flex;flex-wrap:wrap;gap:.5rem .9rem;align-items:center;margin:.3rem 0 .6rem}",
    ".lg-led{display:inline-flex;align-items:center;gap:.35rem;font-family:var(--mono);font-size:.85rem}",
    ".lg-led i{width:1rem;height:1rem;border-radius:50%;background:var(--line);border:1.5px solid var(--paper-dim);display:inline-block;transition:background .2s,box-shadow .2s}",
    ".lg-led.on i{background:var(--rose);border-color:var(--rose);box-shadow:0 0 8px var(--rose)}",
    ".lg-led.x i{background:var(--violet);border-color:var(--violet)}",
    ".lg-gate{fill:var(--ink);stroke:var(--paper);stroke-width:2}",
    ".lg-gate.on{stroke:var(--teal)}",
    ".lg-kc{fill:var(--ink);stroke:var(--line);cursor:pointer}.lg-kc.one{fill:color-mix(in srgb,var(--accent) 22%,var(--ink))}.lg-kc.dc{fill:color-mix(in srgb,var(--violet) 18%,var(--ink))}",
    ".lg-grp{fill:none;stroke-width:2.6;pointer-events:none}",
    ".lg-c0{stroke:var(--teal);color:var(--teal)}.lg-c1{stroke:var(--rose);color:var(--rose)}.lg-c2{stroke:var(--violet);color:var(--violet)}.lg-c3{stroke:var(--accent);color:var(--accent)}.lg-c4{stroke:var(--paper-dim);color:var(--paper-dim)}.lg-c5{stroke:color-mix(in srgb,var(--teal) 50%,var(--rose));color:color-mix(in srgb,var(--teal) 50%,var(--rose))}",
    ".lg-terms span{font-family:var(--mono);font-weight:700;margin-right:.2rem}",
    ".lg-seg{fill:color-mix(in srgb,var(--line) 70%,transparent);transition:fill .2s}.lg-seg.on{fill:var(--rose);filter:drop-shadow(0 0 3px var(--rose))}",
    ".lg-td text{font-size:11px}.lg-tdw{fill:none;stroke:var(--teal);stroke-width:2}.lg-tdx{fill:color-mix(in srgb,var(--violet) 35%,transparent);stroke:none}",
    ".lg-big{font-family:var(--mono);font-size:1.05rem;font-weight:700}",
    ".lg-hi{color:var(--accent);font-weight:700}"
  ].join(""));

  /* ---------------- expression parser ---------------- */
  function parse(src) {
    var s = String(src).replace(/[\u2032\u2019`\u00b4]/g, "'").replace(/[\u00b7*&.]/g, "·").replace(/[\u2295]/g, "^").replace(/[\u00ac~]/g, "!").replace(/\|/g, "+");
    var toks = [], i = 0, m;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^[A-Za-z][0-9]*/.exec(s.slice(i)))) { toks.push({ t: "id", v: m[0].toUpperCase(), p: i }); i += m[0].length; continue; }
      if (c === "0" || c === "1") { toks.push({ t: "c", v: +c, p: i }); i++; continue; }
      if ("+^\u2299·!'()".indexOf(c) >= 0) { toks.push({ t: c, p: i }); i++; continue; }
      throw new Error("I do not understand the character '" + c + "' at position " + (i + 1) + ".");
    }
    var k = 0;
    function peek() { return toks[k]; }
    function orE() { var a = xorE(); while (peek() && peek().t === "+") { k++; a = { t: "or", a: a, b: xorE() }; } return a; }
    function xorE() { var a = andE(); while (peek() && (peek().t === "^" || peek().t === "\u2299")) { var op = toks[k++].t === "^" ? "xor" : "xnor"; a = { t: op, a: a, b: andE() }; } return a; }
    function startsUnary(x) { return x && (x.t === "id" || x.t === "c" || x.t === "(" || x.t === "!"); }
    function andE() { var a = un(); for (;;) { var p = peek(); if (p && p.t === "·") { k++; a = { t: "and", a: a, b: un() }; } else if (startsUnary(p)) a = { t: "and", a: a, b: un() }; else return a; } }
    function un() {
      var p = peek();
      if (!p) throw new Error("The expression ends too early.");
      if (p.t === "!") { k++; return { t: "not", a: un() }; }
      var a;
      if (p.t === "id") { k++; a = { t: "v", n: p.v }; }
      else if (p.t === "c") { k++; a = { t: "c", v: p.v }; }
      else if (p.t === "(") { k++; a = orE(); if (!peek() || peek().t !== ")") throw new Error("A closing bracket ) is missing."); k++; }
      else throw new Error("Unexpected '" + p.t + "' at position " + (p.p + 1) + ".");
      while (peek() && peek().t === "'") { k++; a = { t: "not", a: a }; }
      return a;
    }
    if (!toks.length) throw new Error("Type an expression first.");
    var tree = orE();
    if (k < toks.length) throw new Error("Unexpected '" + toks[k].t + "' at position " + (toks[k].p + 1) + ".");
    return tree;
  }
  function evalE(n, env) {
    switch (n.t) {
      case "v": return env[n.n] ? 1 : 0;
      case "c": return n.v;
      case "not": return 1 - evalE(n.a, env);
      case "and": return evalE(n.a, env) & evalE(n.b, env);
      case "or": return evalE(n.a, env) | evalE(n.b, env);
      case "xor": return evalE(n.a, env) ^ evalE(n.b, env);
      default: return 1 - (evalE(n.a, env) ^ evalE(n.b, env));
    }
  }
  function varsOf(n, set) { set = set || {}; if (n.t === "v") set[n.n] = 1; if (n.a) varsOf(n.a, set); if (n.b) varsOf(n.b, set); return set; }
  function envOf(names, row) { var e = {}, n = names.length; names.forEach(function (v, i) { e[v] = (row >> (n - 1 - i)) & 1; }); return e; }

  /* ---------------- Quine-McCluskey ---------------- */
  function pop(x) { var c = 0; while (x) { c += x & 1; x >>= 1; } return c; }
  function qm(n, ones, dcs) {
    ones = uniq(ones); dcs = uniq(dcs).filter(function (d) { return ones.indexOf(d) < 0; });
    if (!ones.length) return [];
    var full = (1 << n) - 1, cur = uniq(ones.concat(dcs)).map(function (t) { return { v: t, m: 0 }; }), primes = [];
    while (cur.length) {
      var used = cur.map(function () { return false; }), next = {}, i, j;
      for (i = 0; i < cur.length; i++) for (j = i + 1; j < cur.length; j++) {
        var a = cur[i], b = cur[j];
        if (a.m !== b.m) continue;
        var d = a.v ^ b.v;
        if (pop(d) === 1) { used[i] = used[j] = true; var nv = { v: a.v & ~d, m: a.m | d }; next[nv.v + ":" + nv.m] = nv; }
      }
      cur.forEach(function (t, k) { if (!used[k] && !primes.some(function (p) { return p.v === t.v && p.m === t.m; })) primes.push(t); });
      cur = Object.keys(next).map(function (k) { return next[k]; });
    }
    function covers(p, x) { return (x & ~p.m & full) === (p.v & ~p.m & full); }
    var need = ones.slice(), chosen = [];
    // essential primes
    need.forEach(function (x) { var c = primes.filter(function (p) { return covers(p, x); }); if (c.length === 1 && chosen.indexOf(c[0]) < 0) chosen.push(c[0]); });
    var left = need.filter(function (x) { return !chosen.some(function (p) { return covers(p, x); }); });
    if (left.length) {
      var cand = primes.filter(function (p) { return chosen.indexOf(p) < 0 && left.some(function (x) { return covers(p, x); }); });
      var best = null, bestCost = 1e9, budget = 200000;
      (function search(start, pick) {
        if (--budget < 0 || (best && pick.length > best.length)) return;
        if (left.every(function (x) { return pick.some(function (p) { return covers(p, x); }); })) {
          var cost = pick.length * 100 + pick.reduce(function (s, p) { return s + n - pop(p.m); }, 0);
          if (cost < bestCost) { bestCost = cost; best = pick.slice(); }
          return;
        }
        if (pick.length >= 8) return;
        for (var q = start; q < cand.length; q++) { pick.push(cand[q]); search(q + 1, pick); pick.pop(); }
      })(0, []);
      chosen = chosen.concat(best || cand);
    }
    chosen.forEach(function (p) { p.cov = []; for (var x = 0; x <= full; x++) if (covers(p, x)) p.cov.push(x); });
    return chosen.sort(function (a, b) { return a.cov[0] - b.cov[0]; });
  }
  function uniq(a) { var o = []; a.forEach(function (x) { x = +x; if (o.indexOf(x) < 0) o.push(x); }); return o.sort(function (a, b) { return a - b; }); }
  function termStr(p, names, pos) {
    var n = names.length, parts = [];
    for (var i = 0; i < n; i++) { var bit = 1 << (n - 1 - i); if (p.m & bit) continue; var one = (p.v & bit) ? 1 : 0; parts.push(names[i] + ((pos ? one : !one) ? "'" : "")); }
    if (pos) return parts.length > 1 ? "(" + parts.join(" + ") + ")" : (parts[0] || "0");
    return parts.join("") || "1";
  }
  function sopStr(cover, names) { return cover.length ? cover.map(function (p) { return termStr(p, names); }).join(" + ") : "0"; }
  function posStr(cover, names) { return cover.length ? cover.map(function (p) { return termStr(p, names, true); }).join("") : "1"; }
  LT.logic = { parse: parse, evalE: evalE, qm: qm, sopStr: sopStr, posStr: posStr, varsOf: varsOf, envOf: envOf };

  /* ---------------- small UI helpers ---------------- */
  function sw(name, val, on, sub) {
    var b = h("button.lg-sw", { type: "button", "aria-pressed": val ? "true" : "false" }, h("small", name), h("b", String(val)), sub ? h("small", sub) : null);
    b.set = function (v) { val = v; b.querySelector("b").textContent = String(v); b.classList.toggle("on", !!v); b.setAttribute("aria-pressed", v ? "true" : "false"); };
    b.addEventListener("click", function () { on(val ? 0 : 1); });
    b.set(val);
    return b;
  }
  function led(name, v) { return h("span.lg-led" + (v === 1 ? ".on" : v === -1 ? ".x" : ""), h("i"), name + " = " + (v === -1 ? "?" : v)); }
  function bits(x, n) { var s = ""; for (var i = n - 1; i >= 0; i--) s += (x >> i) & 1; return s; }
  function rowsTable(names, outs, cur, fn) {
    var n = names.length, rows = [];
    for (var r = 0; r < (1 << n); r++) { var e = envOf(names, r); rows.push(names.map(function (v) { return e[v]; }).concat(outs.map(function (o) { return fn(o, e, r); }))); }
    return LT.table(names.concat(outs), rows, { hi: function (i) { return i === cur; } });
  }

  /* gate operations and a generic net-list (gate list) model */
  var OPS = {
    AND: function (a) { return a.every(Boolean) ? 1 : 0; }, OR: function (a) { return a.some(Boolean) ? 1 : 0; },
    NAND: function (a) { return a.every(Boolean) ? 0 : 1; }, NOR: function (a) { return a.some(Boolean) ? 0 : 1; },
    XOR: function (a) { return a.reduce(function (s, x) { return s ^ x; }, 0); }, XNOR: function (a) { return 1 - a.reduce(function (s, x) { return s ^ x; }, 0); },
    NOT: function (a) { return 1 - a[0]; }, BUF: function (a) { return a[0]; }
  };
  function netEval(net, env) { var v = {}; Object.keys(env).forEach(function (k) { v[k] = env[k]; }); net.gates.forEach(function (g) { v[g.id] = OPS[g.op](g.ins.map(function (i) { return v[i]; })); }); return v; }
  // draw a net-list as boxes in columns; inputs are clickable toggles
  function drawNet(net, val, onToggle) {
    var lev = {}, cols = [[]], colW = 96, bw = 58, gap = 50;
    net.inputs.forEach(function (n) { lev[n] = 0; cols[0].push(n); });
    net.gates.forEach(function (g) { var L = 1 + Math.max.apply(null, g.ins.map(function (i) { return lev[i]; })); lev[g.id] = L; (cols[L] = cols[L] || []).push(g.id); });
    var maxRows = Math.max.apply(null, cols.map(function (c) { return c ? c.length : 0; }));
    var H = Math.max(90, maxRows * gap + 30), pos = {};
    cols.forEach(function (c, L) {
      if (!c) return;
      var top = (H - c.length * gap) / 2 + gap / 2;
      c.forEach(function (id, k) { pos[id] = { x: L === 0 ? 26 : 96 + (L - 1) * colW, y: top + k * gap }; });
    });
    var outs = net.gates.filter(function (g) { return g.out; });
    var W = 96 + (cols.length - 1) * colW + 70;
    var svg = S("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox", role: "img", "aria-label": "Circuit diagram" });
    svg.style.maxWidth = W * 1.25 + "px";
    net.gates.forEach(function (g) {
      var p = pos[g.id], n = g.ins.length, bh = Math.max(30, n * 12 + 8);
      g.ins.forEach(function (src, k) {
        var q = pos[src], sx = lev[src] === 0 ? q.x + 12 : q.x + bw, sy = q.y, dy = p.y - bh / 2 + (k + 1) * bh / (n + 1), mx = p.x - 12 - k * 5;
        svg.appendChild(S("path", { d: "M" + sx + "," + sy + " H" + mx + " V" + dy + " H" + p.x, class: "lt-wire" + (val[src] ? " hi" : "") }));
      });
    });
    net.gates.forEach(function (g) {
      var p = pos[g.id], bh = Math.max(30, g.ins.length * 12 + 8);
      svg.appendChild(S("rect", { x: p.x, y: p.y - bh / 2, width: bw, height: bh, rx: 6, class: "lt-node" + (val[g.id] ? " ok" : "") }));
      svg.appendChild(S("text", { x: p.x + bw / 2, y: p.y + 4, "text-anchor": "middle", style: "font-size:11px" }, g.op));
      svg.appendChild(S("text", { x: p.x + bw / 2, y: p.y - bh / 2 - 4, "text-anchor": "middle", class: "dim", style: "font-size:10px" }, g.id + "=" + val[g.id]));
      if (g.out) {
        svg.appendChild(S("path", { d: "M" + (p.x + bw) + "," + p.y + " H" + (W - 30), class: "lt-wire" + (val[g.id] ? " hi" : "") }));
        svg.appendChild(S("circle", { cx: W - 22, cy: p.y, r: 8, class: "lt-led" + (val[g.id] ? " hi" : "") }));
        svg.appendChild(S("text", { x: W - 22, y: p.y - 12, "text-anchor": "middle" }, g.out));
      }
    });
    net.inputs.forEach(function (n) {
      var p = pos[n], g = S("g", { class: "lt-toggle", tabindex: 0, role: "button", "aria-label": "Toggle " + n });
      g.appendChild(S("circle", { cx: p.x, cy: p.y, r: 12, class: "lt-node" + (val[n] ? " on" : "") }));
      g.appendChild(S("text", { x: p.x, y: p.y + 4, "text-anchor": "middle" }, String(val[n])));
      g.appendChild(S("text", { x: p.x, y: p.y - 16, "text-anchor": "middle", class: "dim" }, n));
      g.addEventListener("click", function () { onToggle(n); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(n); } });
      svg.appendChild(g);
    });
    return svg;
  }
  // timing diagram: sig = [{name, vals:[0|1|-1]}]
  function timing(sig) {
    var n = sig.length ? sig[0].vals.length : 0, sw = 22, rh = 30, L = 46, W = L + Math.max(n, 8) * sw + 10, H = sig.length * rh + 10;
    var svg = S("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox lg-td", role: "img", "aria-label": "Timing diagram" });
    svg.style.maxWidth = Math.max(320, W) + "px";
    sig.forEach(function (s, r) {
      var y0 = 8 + r * rh, hi = y0 + 4, lo = y0 + rh - 8, d = "";
      svg.appendChild(S("text", { x: 4, y: (hi + lo) / 2 + 4 }, s.name));
      svg.appendChild(S("line", { x1: L, x2: W - 4, y1: lo, y2: lo, class: "lt-grid" }));
      s.vals.forEach(function (v, i) {
        var x = L + i * sw;
        if (v === -1) { svg.appendChild(S("rect", { x: x, y: hi, width: sw, height: lo - hi, class: "lg-tdx" })); d += (d ? " M" : "M") + (x + sw) + "," + lo; return; }
        var y = v ? hi : lo;
        d += (d ? " L" + x + "," + y : "M" + x + "," + y) + " L" + (x + sw) + "," + y;
      });
      if (d) svg.appendChild(S("path", { d: d, class: "lg-tdw" }));
    });
    return svg;
  }
  function presetSel(list, on) {
    if (!list || !list.length) return null;
    return LT.field("Example", LT.select(list.map(function (p, i) { return [i, p.label || p[0]]; }), 0, function () { on(list[+this.value]); }, "Example"));
  }

  /* ================= expression playground ================= */
  LT.register("expr", function (el, cfg) {
    var presets = cfg.presets || [], cur = 0;
    var inF = LT.input(cfg.expr || (presets[0] && presets[0][1]) || "A'B + AB'", { label: "Expression F", on: run });
    inF.style.width = "100%";
    var inG = cfg.compare != null || cfg.cmp ? LT.input(cfg.compare || (presets[0] && presets[0][2]) || "", { label: "Expression G", on: run }) : null;
    if (inG) inG.style.width = "100%";
    var err = LT.err(), sws = h("div.lg-sws"), leds = h("div.lg-leds"), stats = h("div"), tbl = h("div"), env = {};
    var sel = presets.length ? LT.select(presets.map(function (p, i) { return [i, p[0]]; }), 0, function () { var p = presets[+this.value]; inF.value = p[1]; if (inG && p[2] != null) inG.value = p[2]; run(); }, "Example") : null;
    el.append(sel ? LT.row(LT.field("Example", sel)) : "", LT.field("F =", inF, "Use ' for NOT, + for OR, AB or A·B for AND, ^ for XOR, brackets as needed."),
      inG ? LT.field("G =", inG, "A second expression to compare with F.") : "", err, sws, leds, stats, tbl);
    function run() {
      err.textContent = ""; sws.innerHTML = ""; leds.innerHTML = ""; stats.innerHTML = ""; tbl.innerHTML = "";
      var f, g, names;
      try {
        f = parse(inF.value);
        var vs = varsOf(f);
        if (inG && inG.value.trim()) { g = parse(inG.value); varsOf(g, vs); }
        names = cfg.vars ? cfg.vars.slice() : Object.keys(vs).sort();
        Object.keys(vs).forEach(function (v) { if (names.indexOf(v) < 0) names.push(v); });
        if (names.length > 6) throw new Error("Please use at most 6 variables (the table would have " + (1 << names.length) + " rows).");
      } catch (e) { err.textContent = e.message; return; }
      if (!names.length) names = ["A"];
      var n = names.length, ones = [], zeros = [], diff = [];
      for (var r = 0; r < (1 << n); r++) { var e = envOf(names, r), fv = evalE(f, e); (fv ? ones : zeros).push(r); if (g && fv !== evalE(g, e)) diff.push(r); }
      names.forEach(function (v) { if (env[v] == null) env[v] = 0; });
      var row = names.reduce(function (s, v) { return s * 2 + env[v]; }, 0);
      names.forEach(function (v) { sws.appendChild(sw(v, env[v], function (x) { env[v] = x; run(); })); });
      leds.append(led("F", evalE(f, env)), g ? led("G", evalE(g, env)) : "");
      var sop = qm(n, ones, []), pos = qm(n, zeros, []);
      var canon = ones.map(function (m) { return termStr({ v: m, m: 0 }, names); });
      stats.append(LT.stats([["Minterms", "Σm(" + ones.join(", ") + ")"], ["Maxterms", "ΠM(" + zeros.join(", ") + ")"]]),
        h("p.lt-note", { html: "<b>Canonical SOP:</b> <code>" + LT.esc(canon.join(" + ") || "0") + "</code>" }),
        h("p.lt-note", { html: "<b>Minimal SOP:</b> <code class='lg-hi'>" + LT.esc(sopStr(sop, names)) + "</code> &nbsp; <b>Minimal POS:</b> <code>" + LT.esc(pos.length ? posStr(pos, names) : (ones.length ? "1" : "0")) + "</code>" }));
      if (g) stats.appendChild(h("p", { html: diff.length ? "<b class='lt-badc'>F and G are different</b> in " + diff.length + " row(s): rows " + diff.join(", ") + " (marked in the table)." : "<b class='lt-good'>F and G are equivalent:</b> they agree in all " + (1 << n) + " rows." }));
      var outs = g ? ["F", "G"] : ["F"];
      tbl.appendChild(rowsTable(names, outs, row, function (o, e, r) { var v = o === "F" ? evalE(f, e) : evalE(g, e); return (diff.indexOf(r) >= 0 ? "<b class='lt-badc'>" + v + " ✘</b>" : v); }));
    }
    run();
  });

  /* ================= gate lab ================= */
  var CHIP = { AND: "74LS08 (pins 1, 2 in, 3 out)", OR: "74LS32 (pins 1, 2 in, 3 out)", NOT: "74LS04 (pin 1 in, 2 out)", NAND: "74LS00 (pins 1, 2 in, 3 out)", NOR: "74LS02 (pins 2, 3 in, 1 out)", XOR: "74LS86 (pins 1, 2 in, 3 out)", XNOR: "74LS266 (open collector, needs a pull-up)" };
  var EXPR = { AND: "·", OR: " + ", XOR: " ⊕ ", NAND: "·", NOR: " + ", XNOR: " ⊕ " };
  function gateSvg(type, ins, out, onT) {
    var n = ins.length, svg = S("svg", { viewBox: "0 0 300 140", class: "lt-svgbox", role: "img", "aria-label": type + " gate" });
    svg.style.maxWidth = "420px";
    var bub = /^N|XNOR/.test(type) && type !== "NOT" ? true : type === "NOT", body;
    var orLike = /OR/.test(type) && type !== "XOR" && type !== "XNOR" ? 1 : /XOR|XNOR/.test(type) ? 2 : 0;
    if (type === "NOT") body = "M115,35 L180,70 L115,105 Z";
    else if (orLike) body = "M105,30 Q150,30 190,70 Q150,110 105,110 Q125,70 105,30 Z";
    else body = "M110,30 H150 A40,40 0 0 1 150,110 H110 Z";
    var right = type === "NOT" ? 180 : 190;
    function leftX(y) { if (type === "NOT") return 115; if (!orLike) return 110; var t = (y - 30) / 80; return 105 + 40 * t * (1 - t) - (orLike === 2 ? 10 : 0); }
    ins.forEach(function (v, k) {
      var y = n === 1 ? 70 : 40 + k * 60 / (n - 1);
      svg.appendChild(S("path", { d: "M42," + y + " H" + leftX(y), class: "lt-wire" + (v ? " hi" : "") }));
      var g = S("g", { class: "lt-toggle", tabindex: 0, role: "button", "aria-label": "Toggle input " + "ABCD"[k] });
      g.appendChild(S("circle", { cx: 30, cy: y, r: 12, class: "lt-node" + (v ? " on" : "") }));
      g.appendChild(S("text", { x: 30, y: y + 4, "text-anchor": "middle" }, String(v)));
      g.appendChild(S("text", { x: 10, y: y + 4, "text-anchor": "middle", class: "dim" }, "ABCD"[k]));
      g.addEventListener("click", function () { onT(k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onT(k); } });
      svg.appendChild(g);
    });
    svg.appendChild(S("path", { d: body, class: "lg-gate" + (out ? " on" : "") }));
    if (orLike === 2) svg.appendChild(S("path", { d: "M95,30 Q115,70 95,110", class: "lg-gate" + (out ? " on" : ""), fill: "none" }));
    var ox = right;
    if (bub) { svg.appendChild(S("circle", { cx: right + 6, cy: 70, r: 6, class: "lg-gate" + (out ? " on" : "") })); ox = right + 12; }
    svg.appendChild(S("path", { d: "M" + ox + ",70 H252", class: "lt-wire" + (out ? " hi" : "") }));
    svg.appendChild(S("circle", { cx: 266, cy: 70, r: 12, class: "lt-led" + (out ? " hi" : "") }));
    svg.appendChild(S("text", { x: 266, y: 100, "text-anchor": "middle" }, "Y=" + out));
    return svg;
  }
  LT.register("gates", function (el, cfg) {
    var list = cfg.gates || ["AND", "OR", "NOT", "NAND", "NOR", "XOR", "XNOR"], type = list[0], n = cfg.n || 2, maxn = cfg.maxn || 3, ins = [0, 0, 0, 0];
    var body = h("div");
    var tSel = LT.select(list, type, function () { type = this.value; draw(); }, "Gate");
    var nSel = LT.select([2, 3, 4].filter(function (k) { return k <= maxn; }), n, function () { n = +this.value; draw(); }, "Inputs");
    el.append(LT.row(LT.field("Gate", tSel), maxn > 2 ? LT.field("Inputs", nSel) : ""), body);
    function draw() {
      var k = type === "NOT" ? 1 : n, names = "ABCD".slice(0, k).split(""), v = ins.slice(0, k), out = OPS[type](v);
      body.innerHTML = "";
      var ex = type === "NOT" ? "A'" : (/^N|XNOR/.test(type) ? "(" + names.join(EXPR[type]) + ")'" : names.join(EXPR[type]));
      var ones = 0; for (var r = 0; r < (1 << k); r++) if (OPS[type](names.map(function (x, i) { return (r >> (k - 1 - i)) & 1; }))) ones++;
      body.append(gateSvg(type, v, out, function (i) { ins[i] ^= 1; draw(); }),
        LT.stats([["Y =", LT.esc(ex)], ["Now", "Y = " + out], ["Chip", CHIP[type]], ["Rows with Y = 1", ones + " of " + (1 << k)]]),
        rowsTable(names, ["Y"], parseInt(v.join(""), 2), function (o, e) { return OPS[type](names.map(function (x) { return e[x]; })); }),
        LT.note("Click an input circle to switch it. The highlighted row of the table is the one you are looking at."));
    }
    draw();
  });

  /* ================= NAND / NOR only builders ================= */
  var UNIV = {
    NAND: {
      NOT: [["G1", "NAND", ["A", "A"], "A'"]],
      AND: [["G1", "NAND", ["A", "B"], "(AB)'"], ["G2", "NAND", ["G1", "G1"], "AB"]],
      OR: [["G1", "NAND", ["A", "A"], "A'"], ["G2", "NAND", ["B", "B"], "B'"], ["G3", "NAND", ["G1", "G2"], "(A'B')' = A + B"]],
      NOR: [["G1", "NAND", ["A", "A"], "A'"], ["G2", "NAND", ["B", "B"], "B'"], ["G3", "NAND", ["G1", "G2"], "A + B"], ["G4", "NAND", ["G3", "G3"], "(A + B)'"]],
      XOR: [["G1", "NAND", ["A", "B"], "(AB)'"], ["G2", "NAND", ["A", "G1"], "(A(AB)')'"], ["G3", "NAND", ["B", "G1"], "(B(AB)')'"], ["G4", "NAND", ["G2", "G3"], "AB' + A'B"]],
      XNOR: [["G1", "NAND", ["A", "B"], "(AB)'"], ["G2", "NAND", ["A", "G1"], "(A(AB)')'"], ["G3", "NAND", ["B", "G1"], "(B(AB)')'"], ["G4", "NAND", ["G2", "G3"], "A ⊕ B"], ["G5", "NAND", ["G4", "G4"], "(A ⊕ B)'"]]
    },
    NOR: {
      NOT: [["G1", "NOR", ["A", "A"], "A'"]],
      OR: [["G1", "NOR", ["A", "B"], "(A + B)'"], ["G2", "NOR", ["G1", "G1"], "A + B"]],
      AND: [["G1", "NOR", ["A", "A"], "A'"], ["G2", "NOR", ["B", "B"], "B'"], ["G3", "NOR", ["G1", "G2"], "(A' + B')' = AB"]],
      NAND: [["G1", "NOR", ["A", "A"], "A'"], ["G2", "NOR", ["B", "B"], "B'"], ["G3", "NOR", ["G1", "G2"], "AB"], ["G4", "NOR", ["G3", "G3"], "(AB)'"]],
      XNOR: [["G1", "NOR", ["A", "B"], "(A + B)'"], ["G2", "NOR", ["A", "G1"], "A'B"], ["G3", "NOR", ["B", "G1"], "AB'"], ["G4", "NOR", ["G2", "G3"], "A'B' + AB"]],
      XOR: [["G1", "NOR", ["A", "B"], "(A + B)'"], ["G2", "NOR", ["A", "G1"], "A'B"], ["G3", "NOR", ["B", "G1"], "AB'"], ["G4", "NOR", ["G2", "G3"], "A ⊙ B"], ["G5", "NOR", ["G4", "G4"], "A ⊕ B"]]
    }
  };
  LT.register("universal", function (el, cfg) {
    var base = cfg.base || "NAND", target = cfg.target || "XOR", env = { A: 0, B: 0 }, body = h("div");
    var bases = cfg.bases || ["NAND", "NOR"];
    var tSel = LT.select([], "", function () { target = this.value; draw(); }, "Target gate");
    function fillT() { tSel.innerHTML = ""; Object.keys(UNIV[base]).forEach(function (t) { var o = h("option", { value: t }, t); if (t === target) o.selected = true; tSel.appendChild(o); }); if (!UNIV[base][target]) { target = "NOT"; tSel.value = "NOT"; } }
    var bSel = LT.select(bases, base, function () { base = this.value; fillT(); draw(); }, "Only this gate");
    fillT();
    el.append(LT.row(bases.length > 1 ? LT.field("Only this gate", bSel) : "", LT.field("Build this gate", tSel)), body);
    function draw() {
      var list = UNIV[base][target], one = target === "NOT";
      var net = { inputs: one ? ["A"] : ["A", "B"], gates: list.map(function (g, i) { return { id: g[0], op: g[1], ins: g[2], note: g[3], out: i === list.length - 1 ? "Y" : null }; }) };
      var val = netEval(net, env), y = val[list[list.length - 1][0]];
      body.innerHTML = "";
      var rows = [], ok = true;
      for (var r = 0; r < (one ? 2 : 4); r++) {
        var e = one ? { A: r } : { A: r >> 1, B: r & 1 }, got = netEval(net, e)[list[list.length - 1][0]], want = OPS[target](one ? [e.A] : [e.A, e.B]);
        if (got !== want) ok = false;
        rows.push((one ? [e.A] : [e.A, e.B]).concat([got, want, got === want ? "<span class='lt-good'>✔</span>" : "<span class='lt-badc'>✘</span>"]));
      }
      body.append(drawNet(net, val, function (k) { env[k] ^= 1; draw(); }),
        h("div.lt-cells", list.map(function (g) { return h("div.lt-cell" + (val[g[0]] ? ".on" : ""), h("small", g[0] + " = " + g[1] + "(" + g[2].join(", ") + ")"), g[3] + " = " + val[g[0]]); })),
        LT.stats([["Gates used", list.length], ["Chips", Math.ceil(list.length / 4) + " × " + (base === "NAND" ? "74LS00" : "74LS02")], ["Y now", y]]),
        LT.table((one ? ["A"] : ["A", "B"]).concat(["Built Y", "Real " + target, ""]), rows, { caption: ok ? "Verified: the circuit matches the " + target + " truth table in every row." : "Mismatch" }),
        LT.note("Click A or B on the diagram. A gate with both inputs tied together acts as an inverter."));
    }
    draw();
  });

  /* two-level NAND-NAND (from SOP) and NOR-NOR (from POS) */
  LT.register("twolevel", function (el, cfg) {
    var presets = cfg.presets || [["AB + CD", "AB + CD", "NAND"], ["(A + B)(C + D)", "(A + B)(C + D)", "NOR"]];
    var mode = presets[0][2] || "NAND", env = {}, err = LT.err(), body = h("div");
    var inp = LT.input(presets[0][1], { label: "Expression", on: draw }); inp.style.width = "100%";
    var mSel = LT.select([["NAND", "NAND only (write F as a sum of products)"], ["NOR", "NOR only (write F as a product of sums)"]], mode, function () { mode = this.value; draw(); }, "Gate type");
    el.append(LT.row(presetSel(presets, function (p) { inp.value = p[1]; if (p[2]) { mode = p[2]; mSel.value = mode; } draw(); }), LT.field("Build with", mSel)), LT.field("F =", inp), err, body);
    function flat(n, op, out) { if (n.t === op) { flat(n.a, op, out); flat(n.b, op, out); } else out.push(n); return out; }
    function lit(n) { if (n.t === "v") return { v: n.n, neg: 0 }; if (n.t === "not" && n.a.t === "v") return { v: n.a.n, neg: 1 }; return null; }
    function draw() {
      err.textContent = ""; body.innerHTML = "";
      var tree;
      try { tree = parse(inp.value); } catch (e) { err.textContent = e.message; return; }
      var outer = mode === "NAND" ? "or" : "and", inner = mode === "NAND" ? "and" : "or";
      var terms = flat(tree, outer, []).map(function (t) { return flat(t, inner, []).map(lit); });
      if (terms.some(function (t) { return t.some(function (l) { return !l; }); })) { err.textContent = mode === "NAND" ? "Write F as a sum of products of single letters, like AB + C'D." : "Write F as a product of sums of single letters, like (A + B)(C' + D)."; return; }
      var names = Object.keys(varsOf(tree)).sort();
      if (names.length > 5) { err.textContent = "Please use at most 5 variables."; return; }
      names.forEach(function (v) { if (env[v] == null) env[v] = 0; });
      var gates = [], id = 0, inv = {}, G = mode;
      function gate(ins) { var g = { id: "G" + (++id), op: G, ins: ins }; gates.push(g); return g.id; }
      function invOf(v) { if (!inv[v]) inv[v] = gate([v, v]); return inv[v]; }
      // complemented literals need an inverter (a gate with tied inputs)
      var level1 = terms.map(function (t) {
        if (t.length === 1) { var l = t[0]; return l.neg ? l.v : invOf(l.v); } // single literal enters the last gate inverted
        return gate(t.map(function (l) { return l.neg ? invOf(l.v) : l.v; }));
      });
      var last;
      if (terms.length === 1 && terms[0].length > 1) { last = gate([level1[0], level1[0]]); }
      else if (terms.length === 1) { err.textContent = "F is a single literal: it needs at most one inverter, no two-level circuit."; return; }
      else last = gate(level1);
      gates[gates.length - 1].out = "F";
      var net = { inputs: names, gates: gates }, val = netEval(net, env), ok = true;
      for (var r = 0; r < (1 << names.length); r++) { var e = envOf(names, r); if (netEval(net, e)[last] !== evalE(tree, e)) ok = false; }
      body.append(drawNet(net, val, function (k) { env[k] ^= 1; draw(); }),
        LT.stats([["Gates", gates.length], ["Inverters among them", Object.keys(inv).length], [G + " chips", Math.ceil(gates.length / 4) + " (if every gate has 2 inputs)"], ["F now", val[last]]]),
        h("p", { html: ok ? "<b class='lt-good'>Verified:</b> the " + G + "-" + G + " circuit gives the same output as F in all " + (1 << names.length) + " rows." : "<b class='lt-badc'>The circuit does not match F.</b>" }),
        LT.note(mode === "NAND" ? "Each product term becomes a NAND gate and the OR becomes one more NAND. A term with a single letter goes into the last gate through an inverter." : "Each sum term becomes a NOR gate and the AND becomes one more NOR. A term with a single letter goes into the last gate through an inverter."));
    }
    draw();
  });

  /* ================= K-map solver ================= */
  var GRAY = [0, 1, 3, 2];
  LT.register("kmap", function (el, cfg) {
    var presets = cfg.presets || [], st = { vars: cfg.vars || 3, names: cfg.names || null, cell: {} }, showPos = false;
    function load(p) {
      st.vars = p.vars || 3; st.names = p.names || null; st.cell = {};
      (p.ones || []).forEach(function (m) { st.cell[m] = 1; }); (p.dc || []).forEach(function (m) { st.cell[m] = 2; });
      vSel.value = st.vars; draw();
    }
    var vSel = LT.select([2, 3, 4], st.vars, function () { st.vars = +this.value; st.names = null; st.cell = {}; draw(); }, "Variables");
    var pSel = presetSel(presets, load);
    var mode = LT.select([["sop", "Group the 1s (SOP)"], ["pos", "Group the 0s (POS)"]], "sop", function () { showPos = this.value === "pos"; draw(); }, "Grouping");
    var body = h("div");
    el.append(LT.row(pSel, LT.field("Variables", vSel), LT.field("Grouping", mode), LT.btn("Clear", function () { st.cell = {}; draw(); }), LT.btn("All 1", function () { for (var i = 0; i < (1 << st.vars); i++) st.cell[i] = 1; draw(); }, "ghost")), body);
    function draw() {
      var n = st.vars, names = st.names && st.names.length === n ? st.names : "ABCD".slice(0, n).split("");
      var rv = n === 4 ? 2 : 1, cv = n - rv, R = 1 << rv, C = 1 << cv, cs = 46, ox = 70, oy = 52;
      var rg = rv === 1 ? [0, 1] : GRAY, cg = cv === 1 ? [0, 1] : GRAY;
      var ones = [], dcs = [], zeros = [];
      for (var m = 0; m < (1 << n); m++) (st.cell[m] === 1 ? ones : st.cell[m] === 2 ? dcs : zeros).push(m);
      var cover = showPos ? qm(n, zeros, dcs) : qm(n, ones, dcs);
      var svg = S("svg", { viewBox: "0 0 " + (ox + C * cs + 14) + " " + (oy + R * cs + 14), class: "lt-svgbox", role: "img", "aria-label": "Karnaugh map" });
      svg.style.maxWidth = (ox + C * cs + 14) * 1.3 + "px";
      svg.appendChild(S("text", { x: 6, y: 18, class: "dim" }, names.slice(0, rv).join("") + " \\ " + names.slice(rv).join("")));
      cg.forEach(function (g, j) { svg.appendChild(S("text", { x: ox + j * cs + cs / 2, y: oy - 8, "text-anchor": "middle" }, bits(g, cv))); });
      rg.forEach(function (g, i) { svg.appendChild(S("text", { x: ox - 8, y: oy + i * cs + cs / 2 + 4, "text-anchor": "end" }, bits(g, rv))); });
      rg.forEach(function (gr, i) {
        cg.forEach(function (gc, j) {
          var mm = (gr << cv) | gc, v = st.cell[mm] || 0;
          var r = S("rect", { x: ox + j * cs, y: oy + i * cs, width: cs, height: cs, class: "lg-kc" + (v === 1 ? " one" : v === 2 ? " dc" : ""), tabindex: 0, role: "button", "aria-label": "Cell m" + mm + " value " + (v === 2 ? "X" : v) });
          function cyc() { st.cell[mm] = ((st.cell[mm] || 0) + 1) % 3; draw(); }
          r.addEventListener("click", cyc);
          r.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cyc(); } });
          svg.appendChild(r);
          svg.appendChild(S("text", { x: ox + j * cs + cs / 2, y: oy + i * cs + cs / 2 + 5, "text-anchor": "middle", style: "pointer-events:none;font-size:15px" }, v === 2 ? "X" : String(v)));
          svg.appendChild(S("text", { x: ox + j * cs + 4, y: oy + i * cs + 11, class: "dim", style: "pointer-events:none;font-size:9px" }, String(mm)));
        });
      });
      // groups: rows x cols rectangles (may wrap around the edges)
      function runs(idx) { idx.sort(function (a, b) { return a - b; }); var out = [], s = idx[0], p = idx[0]; for (var k = 1; k <= idx.length; k++) { if (idx[k] !== p + 1) { out.push([s, p]); s = idx[k]; } p = idx[k]; } return out; }
      cover.forEach(function (p, gi) {
        var rows = [], cols = [];
        p.cov.forEach(function (mm) { var r = rg.indexOf(mm >> cv), c = cg.indexOf(mm & (C - 1)); if (rows.indexOf(r) < 0) rows.push(r); if (cols.indexOf(c) < 0) cols.push(c); });
        var ins = 4 + (gi % 4) * 3;
        runs(rows).forEach(function (ra) { runs(cols).forEach(function (ca) {
          svg.appendChild(S("rect", { x: ox + ca[0] * cs + ins, y: oy + ra[0] * cs + ins, width: (ca[1] - ca[0] + 1) * cs - 2 * ins, height: (ra[1] - ra[0] + 1) * cs - 2 * ins, rx: 12, class: "lg-grp lg-c" + (gi % 6) }));
        }); });
      });
      var ok = true;
      for (m = 0; m < (1 << n); m++) {
        if (st.cell[m] === 2) continue;
        var inCover = cover.some(function (p) { return p.cov.indexOf(m) >= 0; });
        if (showPos ? (inCover === (st.cell[m] === 1)) : (inCover !== (st.cell[m] === 1))) ok = false;
      }
      var expr = showPos ? (cover.length ? posStr(cover, names) : (ones.length || dcs.length ? "1" : "0")) : sopStr(cover, names);
      if (showPos && !zeros.length) expr = "1";
      body.innerHTML = "";
      body.append(svg,
        h("p.lg-terms", { html: "<b>Minimal " + (showPos ? "POS" : "SOP") + ":</b> F = " + (cover.length ? cover.map(function (p, gi) { return "<span class='lg-c" + (gi % 6) + "'>" + LT.esc(termStr(p, names, showPos)) + "</span>"; }).join(showPos ? "" : " + ") : "<span>" + expr + "</span>") }),
        LT.stats([["F", "Σm(" + ones.join(", ") + ")" + (dcs.length ? " + d(" + dcs.join(", ") + ")" : "")], ["Groups", cover.length], ["Literals", cover.reduce(function (s, p) { return s + n - pop(p.m); }, 0)]]),
        h("p", { html: ok ? "<span class='lt-good'>✔ Checked against all " + (1 << n) + " rows of the truth table" + (dcs.length ? " (don't cares may be either)" : "") + ".</span>" : "<span class='lt-badc'>Check failed.</span>" }),
        h("details", h("summary", "Group list"), h("ul", cover.map(function (p, gi) { return h("li", { html: "<span class='lg-c" + (gi % 6) + "'>■</span> cells " + p.cov.join(", ") + " → <code>" + LT.esc(termStr(p, names, showPos)) + "</code> (" + p.cov.length + " cells, " + pop(p.m) + " variable(s) dropped)" }); }))),
        LT.note("Click a cell to cycle 0 → 1 → X (don't care). Small numbers are the minterm indexes."));
    }
    if (presets.length) load(presets[0]); else { (cfg.ones || []).forEach(function (m) { st.cell[m] = 1; }); (cfg.dc || []).forEach(function (m) { st.cell[m] = 2; }); draw(); }
  });

  /* ================= number bases ================= */
  LT.register("bases", function (el, cfg) {
    var inp = LT.input(cfg.value || "45", { label: "Number", on: run }), from = LT.select([["10", "decimal"], ["2", "binary"], ["8", "octal"], ["16", "hex"]], cfg.from || "10", run, "Written in");
    var to = LT.select([["2", "binary"], ["8", "octal"], ["16", "hex"]], cfg.to || "2", run, "Divide by");
    var wSel = LT.select([4, 8, 12, 16], cfg.width || 8, run, "Bits");
    var err = LT.err(), out = h("div"), pl = h("div"), ex = h("div.lt-explain"), cells = h("div.lt-cells");
    el.append(LT.row(LT.field("Number", inp), LT.field("Written in", from), LT.field("Show division by", to), LT.field("Width for complements", wSel)), err, out, h("h4", "Repeated division, step by step"), pl, cells, ex);
    var player = LT.player({ frames: 1, render: function () {} });
    pl.appendChild(player.el);
    function run() {
      err.textContent = ""; out.innerHTML = ""; cells.innerHTML = ""; ex.textContent = "";
      var b = +from.value, s = inp.value.trim().toUpperCase(), digits = "0123456789ABCDEF".slice(0, b);
      if (!s || s.split("").some(function (c) { return digits.indexOf(c) < 0; })) { err.textContent = "That is not a valid base-" + b + " number. Allowed digits: " + digits.split("").join(" ") + "."; player.reset(1); return; }
      var n = parseInt(s, b);
      if (n > 65535) { err.textContent = "Please keep the number at or below 65535 (16 bits)."; player.reset(1); return; }
      var w = +wSel.value, mask = (1 << w) - 1;
      var expand = s.split("").map(function (c, i) { return parseInt(c, b) + "×" + b + "<sup>" + (s.length - 1 - i) + "</sup>"; }).join(" + ");
      out.append(LT.stats([["Decimal", n], ["Binary", n.toString(2)], ["Octal", n.toString(8)], ["Hex", n.toString(16).toUpperCase()]]),
        b !== 10 ? h("p.lt-note", { html: "Place values: " + expand + " = <b>" + n + "</b>" }) : "",
        h("p.lt-note", { html: "Binary grouped in 3s (octal): <code>" + group(n.toString(2), 3) + "</code> &nbsp; in 4s (hex): <code>" + group(n.toString(2), 4) + "</code>" }),
        n <= mask ? h("p.lt-note", { html: w + "-bit value <code>" + bits(n, w) + "</code>, 1's complement <code>" + bits(~n & mask, w) + "</code>, 2's complement <code>" + bits((~n + 1) & mask, w) + "</code>" }) : h("p.lt-note", "The number needs more than " + w + " bits, so pick a wider width to see its complements."));
      var tb = +to.value, steps = [], x = n;
      do { steps.push([x, Math.floor(x / tb), x % tb]); x = Math.floor(x / tb); } while (x > 0);
      player = LT.player({ frames: steps.length + 1, render: function (i) {
        cells.innerHTML = "";
        steps.slice(0, i).forEach(function (st, k) { cells.appendChild(h("div.lt-cell" + (k === i - 1 ? ".cmp" : ""), h("small", st[0] + " ÷ " + tb), "r " + "0123456789ABCDEF"[st[2]])); });
        if (i === 0) ex.textContent = "Start with " + n + ". Divide by " + tb + " again and again and keep each remainder.";
        else if (i <= steps.length) { var st2 = steps[i - 1]; ex.textContent = st2[0] + " ÷ " + tb + " = " + st2[1] + " remainder " + st2[2] + "." + (st2[1] === 0 ? " The quotient is 0, so stop. Read the remainders from the last one to the first: " + n.toString(tb).toUpperCase() + "." : ""); }
      } });
      pl.innerHTML = ""; pl.appendChild(player.el); player.set(0);
    }
    function group(s, g) { while (s.length % g) s = "0" + s; return s.match(new RegExp(".{" + g + "}", "g")).join(" "); }
    run();
  });

  /* ================= code converter ================= */
  LT.register("codes", function (el, cfg) {
    var modes = [["b2g", "Binary to Gray"], ["g2b", "Gray to binary"], ["bcd2x3", "BCD to Excess-3"], ["x32bcd", "Excess-3 to BCD"]];
    var mode = cfg.mode || "b2g", val = cfg.value != null ? cfg.value : 5;
    var mSel = LT.select(modes.filter(function (m) { return !cfg.modes || cfg.modes.indexOf(m[0]) >= 0; }), mode, function () { mode = this.value; draw(); }, "Conversion");
    var sws = h("div.lg-sws"), err = LT.err(), vis = h("div"), ex = h("div.lt-explain"), tbl = h("div"), plw = h("div"), player;
    el.append(LT.row(LT.field("Conversion", mSel)), sws, err, plw, vis, ex, tbl);
    function draw() {
      sws.innerHTML = "";
      [3, 2, 1, 0].forEach(function (b) { sws.appendChild(sw("bit " + b, (val >> b) & 1, function (x) { val = x ? val | (1 << b) : val & ~(1 << b); draw(); })); });
      sws.appendChild(h("span.lt-note", " input = " + bits(val, 4) + " (" + val + ")"));
      err.textContent = "";
      var frames = [], inName, outName, res;
      var ib = [3, 2, 1, 0].map(function (b) { return (val >> b) & 1; });
      if (mode === "b2g" || mode === "g2b") {
        inName = mode === "b2g" ? "B" : "G"; outName = mode === "b2g" ? "G" : "B";
        var o = [];
        for (var i = 0; i < 4; i++) {
          var bit = 3 - i, v, why;
          if (i === 0) { v = ib[0]; why = outName + "3 = " + inName + "3 = " + v + " (the leftmost bit is copied)."; }
          else if (mode === "b2g") { v = ib[i - 1] ^ ib[i]; why = "G" + bit + " = B" + (bit + 1) + " ⊕ B" + bit + " = " + ib[i - 1] + " ⊕ " + ib[i] + " = " + v + "."; }
          else { v = o[i - 1] ^ ib[i]; why = "B" + bit + " = B" + (bit + 1) + " ⊕ G" + bit + " = " + o[i - 1] + " ⊕ " + ib[i] + " = " + v + " (uses the binary bit just found)."; }
          o.push(v); frames.push({ hi: mode === "b2g" ? (i ? [i - 1, i] : [0]) : [i], hiOut: mode === "g2b" && i ? [i - 1] : [], out: o.slice(), why: why });
        }
        res = parseInt(o.join(""), 2);
        frames.push({ hi: [], hiOut: [], out: o, why: inName + " " + bits(val, 4) + " → " + outName + " " + o.join("") + "." + (mode === "b2g" ? " Neighbouring numbers differ in one Gray bit only." : " Decimal value " + res + ".") });
      } else {
        var add = mode === "bcd2x3" ? 3 : 13, valid = mode === "bcd2x3" ? val <= 9 : val >= 3 && val <= 12;
        inName = mode === "bcd2x3" ? "BCD" : "XS3"; outName = mode === "bcd2x3" ? "XS3" : "BCD";
        if (!valid) { err.textContent = bits(val, 4) + " is not a valid " + inName + " code, so the converter treats it as a don't care. Pick " + (mode === "bcd2x3" ? "0000 to 1001." : "0011 to 1100."); }
        var c = 0, ob = [0, 0, 0, 0], ab = [3, 2, 1, 0].map(function (b) { return (add >> b) & 1; });
        for (var k = 3; k >= 0; k--) {
          var s = ib[k] + ab[k] + c, nc = s >> 1;
          ob[k] = s & 1;
          frames.push({ hi: [k], hiOut: [], out: ob.map(function (x, q) { return q >= k ? x : null; }), why: "Bit " + (3 - k) + ": " + ib[k] + " + " + ab[k] + " + carry " + c + " = " + s + ", write " + (s & 1) + ", carry " + nc + "." });
          c = nc;
        }
        res = (val + add) & 15;
        frames.push({ hi: [], hiOut: [], out: ob, why: mode === "bcd2x3" ? "Excess-3 = BCD + 0011: " + bits(val, 4) + " + 0011 = " + bits(res, 4) + (valid ? " (digit " + val + ")." : ".") : "BCD = XS3 − 0011, done as XS3 + 1101 with the last carry dropped: " + bits(res, 4) + (valid ? " (digit " + res + ")." : ".") });
      }
      player = LT.player({ frames: frames.length, render: function (i) {
        var f = frames[i]; vis.innerHTML = "";
        vis.append(h("div.lt-cells", h("span.lt-note", inName + " "), ib.map(function (b, q) { return h("div.lt-cell" + (f.hi.indexOf(q) >= 0 ? ".cmp" : ""), h("small", inName[0] + (3 - q)), String(b)); })),
          mode.indexOf("x3") >= 0 || mode.indexOf("bcd") >= 0 ? h("div.lt-cells", h("span.lt-note", "add "), [3, 2, 1, 0].map(function (b, q) { return h("div.lt-cell.dim" + (f.hi.indexOf(q) >= 0 ? ".cmp" : ""), h("small", "+"), String(((mode === "bcd2x3" ? 3 : 13) >> b) & 1)); })) : "",
          h("div.lt-cells", h("span.lt-note", outName + " "), f.out.map(function (b, q) { return h("div.lt-cell" + (b == null ? ".dim" : f.hiOut.indexOf(q) >= 0 ? ".cmp" : ".done"), h("small", outName[0] + (3 - q)), b == null ? "?" : String(b)); })));
        ex.textContent = f.why;
      } });
      plw.innerHTML = ""; plw.appendChild(player.el); player.set(frames.length - 1);
      var rows = [];
      for (var d = 0; d < 16; d++) rows.push([d, bits(d, 4), bits(d ^ (d >> 1), 4), d <= 9 ? bits(d, 4) : "", d <= 9 ? bits(d + 3, 4) : ""]);
      var curRow = mode === "b2g" || mode === "bcd2x3" ? val : mode === "g2b" ? res : res;
      tbl.innerHTML = ""; tbl.appendChild(LT.table(["Dec", "Binary", "Gray", "BCD", "Excess-3"], rows, { hi: function (i) { return i === curRow; } }));
    }
    draw();
  });

  /* ================= adder / subtractor circuits ================= */
  var NETS = {
    "half-add": { t: "Half adder", inputs: ["A", "B"], g: [["X1", "XOR", ["A", "B"], "S"], ["A1", "AND", ["A", "B"], "C"]], eq: "S = A ⊕ B, C = AB" },
    "full-add": { t: "Full adder (two half adders + OR)", inputs: ["A", "B", "Cin"], g: [["X1", "XOR", ["A", "B"]], ["X2", "XOR", ["X1", "Cin"], "S"], ["A1", "AND", ["A", "B"]], ["A2", "AND", ["X1", "Cin"]], ["O1", "OR", ["A1", "A2"], "Cout"]], eq: "S = A ⊕ B ⊕ Cin, Cout = AB + Cin(A ⊕ B)" },
    "half-add-nand": { t: "Half adder, NAND only", inputs: ["A", "B"], g: [["G1", "NAND", ["A", "B"]], ["G2", "NAND", ["A", "G1"]], ["G3", "NAND", ["B", "G1"]], ["G4", "NAND", ["G2", "G3"], "S"], ["G5", "NAND", ["G1", "G1"], "C"]], eq: "S = A ⊕ B from 4 NANDs, C = ((AB)')' from 1 more" },
    "half-add-nor": { t: "Half adder, NOR only", inputs: ["A", "B"], g: [["G1", "NOR", ["A", "A"]], ["G2", "NOR", ["B", "B"]], ["G3", "NOR", ["G1", "G2"], "C"], ["G4", "NOR", ["A", "B"]], ["G5", "NOR", ["G4", "G3"], "S"]], eq: "C = (A' + B')' = AB, S = (A'B' + AB)' = A ⊕ B" },
    "full-add-nand": { t: "Full adder, NAND only (9 gates)", inputs: ["A", "B", "Cin"], g: [["G1", "NAND", ["A", "B"]], ["G2", "NAND", ["A", "G1"]], ["G3", "NAND", ["B", "G1"]], ["G4", "NAND", ["G2", "G3"]], ["G5", "NAND", ["G4", "Cin"]], ["G6", "NAND", ["G4", "G5"]], ["G7", "NAND", ["Cin", "G5"]], ["G8", "NAND", ["G6", "G7"], "S"], ["G9", "NAND", ["G5", "G1"], "Cout"]], eq: "G4 = A ⊕ B, S = G4 ⊕ Cin, Cout = (G5·G1)' = AB + Cin(A ⊕ B)" },
    "half-sub": { t: "Half subtractor", inputs: ["A", "B"], g: [["X1", "XOR", ["A", "B"], "D"], ["N1", "NOT", ["A"]], ["A1", "AND", ["N1", "B"], "Bo"]], eq: "D = A ⊕ B, Bo = A'B" },
    "full-sub": { t: "Full subtractor (two half subtractors + OR)", inputs: ["A", "B", "Bin"], g: [["X1", "XOR", ["A", "B"]], ["X2", "XOR", ["X1", "Bin"], "D"], ["N1", "NOT", ["A"]], ["A1", "AND", ["N1", "B"]], ["N2", "NOT", ["X1"]], ["A2", "AND", ["N2", "Bin"]], ["O1", "OR", ["A1", "A2"], "Bout"]], eq: "D = A ⊕ B ⊕ Bin, Bout = A'B + Bin(A ⊕ B)'" },
    "half-sub-nand": { t: "Half subtractor, NAND only", inputs: ["A", "B"], g: [["G1", "NAND", ["A", "B"]], ["G2", "NAND", ["A", "G1"]], ["G3", "NAND", ["B", "G1"]], ["G4", "NAND", ["G2", "G3"], "D"], ["G5", "NAND", ["G3", "G3"], "Bo"]], eq: "G3 = (A'B)', so D = A ⊕ B and Bo = A'B" }
  };
  LT.logic.NETS = NETS; LT.logic.UNIV = UNIV; LT.logic.netEval = netEval; LT.logic.OPS = OPS;
  LT.register("adder", function (el, cfg) {
    var modes = cfg.modes || ["half-add", "full-add"], mode = modes[0], env = { A: 0, B: 0, Cin: 0, Bin: 0 }, body = h("div");
    var sel = LT.select(modes.map(function (m) { return [m, NETS[m].t]; }), mode, function () { mode = this.value; draw(); }, "Circuit");
    el.append(modes.length > 1 ? LT.row(LT.field("Circuit", sel)) : "", body);
    function draw() {
      var d = NETS[mode], net = { inputs: d.inputs, gates: d.g.map(function (g) { return { id: g[0], op: g[1], ins: g[2], out: g[3] }; }) };
      var val = netEval(net, env), outs = net.gates.filter(function (g) { return g.out; });
      var row = d.inputs.reduce(function (s, v) { return s * 2 + env[v]; }, 0), sub = /sub/.test(mode);
      var sum = d.inputs.reduce(function (s, v, i) { return s + (sub && i ? -env[v] : env[v]); }, 0);
      body.innerHTML = "";
      body.append(drawNet(net, val, function (k) { env[k] ^= 1; draw(); }),
        h("div.lg-leds", outs.map(function (g) { return led(g.out, val[g.id]); })),
        LT.stats([["Equations", d.eq], ["Check", sub ? d.inputs.join(" − ") + " = " + sum + " → " + outs.map(function (g) { return g.out + "=" + val[g.id]; }).join(", ") : d.inputs.join(" + ") + " = " + sum + " = binary " + bits(sum, 2)]]),
        rowsTable(d.inputs, outs.map(function (g) { return g.out; }), row, function (o, e) { var g = outs.filter(function (x) { return x.out === o; })[0]; return netEval(net, e)[g.id]; }),
        LT.note("Click an input circle on the diagram. Each box shows its gate name and present output; teal wires carry a 1."));
    }
    draw();
  });

  /* n-bit ripple adder / 2's complement subtractor, step by step */
  LT.register("ripple", function (el, cfg) {
    var nb = cfg.bits || 4, sub = cfg.mode === "sub";
    var inA = LT.input(cfg.a != null ? cfg.a : 11, { type: "number", min: 0, label: "A", on: run }), inB = LT.input(cfg.b != null ? cfg.b : 6, { type: "number", min: 0, label: "B", on: run });
    var nSel = LT.select([4, 8], nb, function () { nb = +this.value; run(); }, "Bits");
    var mSel = LT.select([["add", "A + B"], ["sub", "A − B (2's complement)"]], sub ? "sub" : "add", function () { sub = this.value === "sub"; run(); }, "Operation");
    var err = LT.err(), plw = h("div"), vis = h("div"), ex = h("div.lt-explain"), res = h("div");
    el.append(LT.row(LT.field("A (decimal)", inA), LT.field("B (decimal)", inB), LT.field("Bits", nSel), cfg.lock ? "" : LT.field("Operation", mSel)), err, plw, vis, ex, res);
    function run() {
      err.textContent = ""; vis.innerHTML = ""; res.innerHTML = ""; ex.textContent = "";
      var a = Math.floor(+inA.value), b = Math.floor(+inB.value), max = (1 << nb) - 1;
      if (!isFinite(a) || !isFinite(b) || a < 0 || b < 0 || a > max || b > max) { err.textContent = "A and B must be whole numbers from 0 to " + max + " for " + nb + " bits."; plw.innerHTML = ""; return; }
      var bb = sub ? (~b) & max : b, c0 = sub ? 1 : 0, s = [], c = [c0];
      for (var i = 0; i < nb; i++) { var t = ((a >> i) & 1) + ((bb >> i) & 1) + c[i]; s[i] = t & 1; c[i + 1] = t >> 1; }
      var player = LT.player({ frames: nb + 2, render: function (f) {
        var done = f - 1;
        function line(lbl, val, getHi, opt) {
          var cells = [];
          for (var k = nb - 1; k >= 0; k--) { var v = val(k); cells.push(h("div.lt-cell" + (k === done ? ".cmp" : v == null ? ".dim" : opt && k < done ? ".done" : ""), h("small", lbl + k), v == null ? "·" : String(v))); }
          return h("div.lt-cells", h("span.lt-note", { style: { "min-width": "5.5rem" } }, lbl === "C" ? "carry in" : lbl === "S" ? "sum" : lbl === "B'" ? "B inverted" : lbl), cells);
        }
        vis.innerHTML = "";
        vis.append(line("A", function (k) { return (a >> k) & 1; }), line(sub ? "B'" : "B", function (k) { return (bb >> k) & 1; }),
          line("C", function (k) { return k <= done + 1 || k === 0 ? c[k] : null; }), line("S", function (k) { return k <= done ? s[k] : null; }, null, true));
        if (f === 0) ex.textContent = sub ? "To subtract, invert every bit of B (" + bits(b, nb) + " → " + bits(bb, nb) + ") and set the first carry in to 1. Together that adds the 2's complement of B." : "Line up A = " + bits(a, nb) + " and B = " + bits(b, nb) + ". The first carry in is 0.";
        else if (f <= nb) { var k = f - 1, t = ((a >> k) & 1) + ((bb >> k) & 1) + c[k]; ex.textContent = "Bit " + k + ": " + ((a >> k) & 1) + " + " + ((bb >> k) & 1) + " + carry " + c[k] + " = " + t + ", so S" + k + " = " + s[k] + " and the carry out C" + (k + 1) + " = " + c[k + 1] + " goes to the next full adder."; }
        else {
          var val = parseInt(s.slice().reverse().join(""), 2);
          if (!sub) ex.textContent = "Result: " + c[nb] + " " + bits(val, nb) + " = " + (val + c[nb] * (max + 1)) + (c[nb] ? ". The final carry is the extra bit: the sum did not fit in " + nb + " bits." : ".");
          else ex.textContent = c[nb] ? "Final carry 1, so A ≥ B. Drop the carry: A − B = " + bits(val, nb) + " = " + val + "." : "Final carry 0, so A < B. The answer is negative and is in 2's complement form: " + bits(val, nb) + " means −" + (((~val) + 1) & max) + ".";
        }
      } });
      plw.innerHTML = ""; plw.appendChild(player.el); player.set(0);
      res.appendChild(LT.note("Each column is one full adder. The carry ripples from bit 0 to bit " + (nb - 1) + ", so the last sum bit has to wait for " + nb + " carry delays."));
    }
    run();
  });

  /* ================= BCD adder ================= */
  LT.register("bcdadd", function (el, cfg) {
    var inA = LT.input(cfg.a != null ? cfg.a : 58, { type: "number", min: 0, label: "A", on: run }), inB = LT.input(cfg.b != null ? cfg.b : 67, { type: "number", min: 0, label: "B", on: run });
    var err = LT.err(), plw = h("div"), vis = h("div"), ex = h("div.lt-explain");
    el.append(LT.row(LT.field("A (decimal)", inA), LT.field("B (decimal)", inB)), err, plw, vis, ex);
    function run() {
      err.textContent = ""; vis.innerHTML = ""; ex.textContent = ""; plw.innerHTML = "";
      var a = Math.floor(+inA.value), b = Math.floor(+inB.value);
      if (!isFinite(a) || !isFinite(b) || a < 0 || b < 0 || a > 999 || b > 999) { err.textContent = "Use whole numbers from 0 to 999."; return; }
      var da = String(a).split("").reverse().map(Number), db = String(b).split("").reverse().map(Number), nd = Math.max(da.length, db.length), steps = [], c = 0, out = [];
      for (var i = 0; i < nd; i++) {
        var x = da[i] || 0, y = db[i] || 0, z = x + y + c, K = z >> 4, Z = z & 15, z8 = (Z >> 3) & 1, z4 = (Z >> 2) & 1, z2 = (Z >> 1) & 1;
        var corr = K | (z8 & z4) | (z8 & z2), fin = corr ? (z + 6) & 15 : Z;
        steps.push({ i: i, x: x, y: y, cin: c, z: z, K: K, Z: Z, corr: corr, fin: fin, cout: corr });
        out.push(fin); c = corr;
      }
      var player = LT.player({ frames: steps.length + 1, render: function (f) {
        vis.innerHTML = "";
        var rows = steps.slice(0, f).map(function (s) {
          return ["10<sup>" + s.i + "</sup>", s.x + " = " + bits(s.x, 4), s.y + " = " + bits(s.y, 4), s.cin, s.K + " " + bits(s.Z, 4) + " (" + s.z + ")", s.corr ? "<b class='lt-badc'>yes, add 0110</b>" : "no", bits(s.fin, 4) + " = " + s.fin, s.cout];
        });
        vis.appendChild(LT.table(["Digit", "A digit", "B digit", "Cin", "Binary sum K Z8Z4Z2Z1", "Correct?", "BCD digit", "Cout"], rows, { hi: function (k) { return k === f - 1; } }));
        if (f === 0) ex.textContent = "Add the numbers one decimal digit at a time, starting with the units. Each digit is 4 bits of BCD.";
        else if (f <= steps.length) { var s = steps[f - 1]; ex.innerHTML = "The first 74LS83 adds " + bits(s.x, 4) + " + " + bits(s.y, 4) + " + " + s.cin + " = " + s.z + ". Correction C = K + Z8·Z4 + Z8·Z2 = " + s.corr + (s.corr ? ": the sum is above 9, so the second 74LS83 adds 0110 (6), giving " + bits(s.fin, 4) + " with a carry of 1 to the next digit." : ": the sum is 9 or less, so it is already a valid BCD digit."); }
        else ex.textContent = "Result: " + (c ? "1 " : "") + out.slice().reverse().map(function (d) { return bits(d, 4); }).join(" ") + " = " + (a + b) + " (" + a + " + " + b + ").";
      } });
      plw.appendChild(player.el); player.set(steps.length);
    }
    run();
  });

  /* ================= magnitude comparator ================= */
  LT.register("comparator", function (el, cfg) {
    var nb = cfg.bits || 4, A = cfg.a || 0, B = cfg.b || 0, body = h("div");
    var nSel = LT.select([[1, "1 bit (gates)"], [2, "2 bits (gates)"], [4, "4 bits (74LS85)"], [8, "8 bits (two 74LS85)"]], nb, function () { nb = +this.value; A &= (1 << nb) - 1; B &= (1 << nb) - 1; draw(); }, "Size");
    el.append(LT.row(LT.field("Size", nSel)), body);
    function draw() {
      body.innerHTML = "";
      var sa = h("div.lg-sws", h("span.lt-note", "A ")), sb;
      for (var k = nb - 1; k >= 0; k--) (function (k) {
        sa.appendChild(sw("A" + k, (A >> k) & 1, function (x) { A ^= 1 << k; draw(); }));
      })(k);
      sb = h("div.lg-sws", h("span.lt-note", "B "));
      for (k = nb - 1; k >= 0; k--) (function (k) { sb.appendChild(sw("B" + k, (B >> k) & 1, function () { B ^= 1 << k; draw(); })); })(k);
      var x = [], first = -1;
      for (k = nb - 1; k >= 0; k--) { var e = ((A >> k) & 1) === ((B >> k) & 1) ? 1 : 0; x.push(e); if (!e && first < 0) first = k; }
      var gt = A > B ? 1 : 0, eq = A === B ? 1 : 0, lt = A < B ? 1 : 0;
      var why = first < 0 ? "Every pair of bits is equal (all x = 1), so A = B." : "Scanning from the MSB, the first bits that differ are A" + first + " = " + ((A >> first) & 1) + " and B" + first + " = " + ((B >> first) & 1) + ", so A " + (gt ? ">" : "<") + " B. The lower bits do not matter.";
      var eqs = nb === 1 ? "A>B = AB', A=B = (A ⊕ B)', A<B = A'B" : nb === 2 ? "x1 = (A1 ⊕ B1)', x0 = (A0 ⊕ B0)'; A>B = A1B1' + x1·A0B0'; A=B = x1·x0; A<B = A1'B1 + x1·A0'B0" : nb === 4 ? "A>B = A3B3' + x3A2B2' + x3x2A1B1' + x3x2x1A0B0' (the 74LS85 also uses its cascade inputs when all x = 1)" : "The low chip (bits 3 to 0) has cascade inputs A=B in = 1. Its three outputs feed the cascade inputs of the high chip (bits 7 to 4), which decides unless its own bits are all equal.";
      body.append(sa, sb, h("div.lt-cells", h("span.lt-note", "x = equal? "), x.map(function (v, i) { var bit = nb - 1 - i; return h("div.lt-cell" + (bit === first ? ".swap" : v ? ".done" : ""), h("small", "x" + bit), String(v)); })),
        h("div.lg-leds", led("A>B", gt), led("A=B", eq), led("A<B", lt)),
        h("div.lt-explain", "A = " + A + ", B = " + B + ". " + why),
        LT.note(eqs));
    }
    draw();
  });

  /* ================= decoders ================= */
  LT.register("decoder", function (el, cfg) {
    var chips = cfg.chips || ["gates2", "139", "gates3", "138", "2x138"], chip = chips[0], inp = 0, en = { E: 1, G1: 1, G2A: 0, G2B: 0, G: 0 }, body = h("div");
    var names = { gates2: "2-to-4 with gates (active HIGH)", "139": "2-to-4, one half of a 74LS139", gates3: "3-to-8 with gates (active HIGH)", "138": "3-to-8, 74LS138", "2x138": "4-to-16 from two 74LS138" };
    var sel = LT.select(chips.map(function (c) { return [c, names[c]]; }), chip, function () { chip = this.value; inp = 0; draw(); }, "Decoder");
    el.append(chips.length > 1 ? LT.row(LT.field("Decoder", sel)) : "", body);
    function draw() {
      body.innerHTML = "";
      var n = chip === "2x138" ? 4 : /3|138/.test(chip) ? 3 : 2, low = !/gates/.test(chip), N = 1 << n, active = -1, why = "";
      var ins = h("div.lg-sws", h("span.lt-note", "inputs "));
      var vn = n === 4 ? ["D", "C", "B", "A"] : n === 3 ? ["C", "B", "A"] : ["B", "A"];
      vn.forEach(function (nm, i) { var b = n - 1 - i; ins.appendChild(sw(nm, (inp >> b) & 1, function () { inp ^= 1 << b; draw(); })); });
      var ens = h("div.lg-sws", h("span.lt-note", "enables "));
      if (chip === "139") ens.appendChild(sw("G'", en.G, function () { en.G ^= 1; draw(); }, "active LOW"));
      if (chip === "138") { ens.appendChild(sw("G1", en.G1, function () { en.G1 ^= 1; draw(); }, "needs 1")); ens.appendChild(sw("G2A'", en.G2A, function () { en.G2A ^= 1; draw(); }, "needs 0")); ens.appendChild(sw("G2B'", en.G2B, function () { en.G2B ^= 1; draw(); }, "needs 0")); }
      if (chip === "2x138") ens.appendChild(sw("E'", en.G, function () { en.G ^= 1; draw(); }, "both chips"));
      var on = chip === "139" ? en.G === 0 : chip === "138" ? en.G1 === 1 && en.G2A === 0 && en.G2B === 0 : chip === "2x138" ? en.G === 0 : true;
      if (on) active = inp;
      why = !on ? "The chip is disabled, so every output is inactive (" + (low ? "HIGH" : "LOW") + ")." :
        chip === "2x138" ? "D = " + (inp >> 3) + " enables the " + (inp >> 3 ? "upper chip (G1 = D)" : "lower chip (G2A' = D)") + "; C B A = " + bits(inp & 7, 3) + " picks its output, so Y" + inp + " is selected." :
        "Input " + bits(inp, n) + " = " + inp + ", so output Y" + inp + " is the selected one" + (low ? " and goes LOW." : " and goes HIGH.");
      var outs = h("div.lg-leds");
      for (var i = 0; i < N; i++) { var lvl = low ? (i === active ? 0 : 1) : (i === active ? 1 : 0); var l = led("Y" + i + (low ? "'" : ""), lvl); if (i === active) l.style.fontWeight = "700"; outs.appendChild(l); }
      body.append(ins, chip === "gates2" || chip === "gates3" ? "" : ens, outs, h("div.lt-explain", why));
      if (cfg.funcs) cfg.funcs.forEach(function (f) {
        var v = f.m.indexOf(active) >= 0 ? 1 : 0;
        body.appendChild(h("p", { html: "<b>" + f.name + "</b> = Σm(" + f.m.join(", ") + ") = " + (low ? "NAND of Y" + f.m.join("', Y") + "'" : "OR of Y" + f.m.join(", Y")) + " → <b class='" + (v ? "lt-good" : "") + "'>" + v + "</b>" }));
      });
      var mintermNames = [];
      for (i = 0; i < Math.min(N, 8); i++) mintermNames.push("Y" + i + " = " + vn.map(function (nm, k) { return nm + (((i >> (n - 1 - k)) & 1) ? "" : "'"); }).join(""));
      body.appendChild(LT.note((low ? "Active-LOW outputs: Y" + "k' is 0 when selected. " : "") + "Each output is one minterm: " + mintermNames.join(", ") + (N > 8 ? ", and so on." : ".")));
    }
    draw();
  });

  /* ================= encoders ================= */
  LT.register("encoder", function (el, cfg) {
    var modes = [["plain", "4-to-2 encoder (OR gates)"], ["prio", "4-to-2 priority encoder"], ["148", "74LS148 (8-to-3, active LOW)"]];
    var mode = cfg.mode || "plain", d = [0, 0, 0, 0], d8 = [1, 1, 1, 1, 1, 1, 1, 1], ei = 0, body = h("div");
    var sel = LT.select(modes, mode, function () { mode = this.value; draw(); }, "Encoder");
    el.append(LT.row(LT.field("Encoder", sel)), body);
    function draw() {
      body.innerHTML = "";
      if (mode !== "148") {
        var row = h("div.lg-sws", h("span.lt-note", "inputs "));
        [3, 2, 1, 0].forEach(function (k) { row.appendChild(sw("D" + k, d[k], function () { d[k] ^= 1; draw(); })); });
        var cnt = d.reduce(function (s, x) { return s + x; }, 0), y1, y0, v, why;
        if (mode === "plain") {
          y1 = d[2] | d[3]; y0 = d[1] | d[3];
          why = cnt === 0 ? "No input is active, but the output is 00, the same as for D0. A plain encoder cannot tell the two apart." : cnt > 1 ? "More than one input is active, so the code " + y1 + y0 + " is not trustworthy (D1 and D2 together give 11, as if D3 were active)." : "Exactly one input is active, so Y1 Y0 = " + y1 + y0 + " is its number.";
          body.append(row, h("div.lg-leds", led("Y1", y1), led("Y0", y0)), h("div.lt-explain", why), LT.note("Y1 = D2 + D3, Y0 = D1 + D3. D0 needs no gate."));
        } else {
          var top = d[3] ? 3 : d[2] ? 2 : d[1] ? 1 : d[0] ? 0 : -1;
          y1 = top >= 2 ? 1 : 0; y0 = top === 3 || top === 1 ? 1 : 0; v = top >= 0 ? 1 : 0;
          why = top < 0 ? "No input is active, so V = 0 tells the receiver to ignore Y1 Y0." : "The highest active input is D" + top + ", so Y1 Y0 = " + y1 + y0 + " and V = 1." + (cnt > 1 ? " Lower inputs are ignored." : "");
          body.append(row, h("div.lg-leds", led("Y1", y1), led("Y0", y0), led("V", v)), h("div.lt-explain", why), LT.note("Y1 = D2 + D3, Y0 = D3 + D1·D2', V = D0 + D1 + D2 + D3."));
        }
      } else {
        var r8 = h("div.lg-sws", sw("EI'", ei, function () { ei ^= 1; draw(); }, "enable"));
        [7, 6, 5, 4, 3, 2, 1, 0].forEach(function (k) { r8.appendChild(sw(k + "'", d8[k], function () { d8[k] ^= 1; draw(); })); });
        var t = -1; for (var k = 7; k >= 0; k--) if (!d8[k]) { t = k; break; }
        var A = ei ? 7 : t < 0 ? 7 : 7 - t, gs = ei ? 1 : t < 0 ? 1 : 0, eo = ei ? 1 : t < 0 ? 0 : 1;
        var w2 = ei ? "EI' = 1 disables the chip: all outputs are HIGH." : t < 0 ? "Enabled but no input is LOW: outputs 111, GS' = 1 and EO' = 0 (used to enable the next chip in a cascade)." : "Input " + t + "' is the highest LOW input. The outputs A2' A1' A0' = " + bits(A, 3) + ", the complement of " + bits(t, 3) + " (" + t + "). GS' = 0 says an input is active.";
        body.append(r8, h("div.lg-leds", led("A2'", (A >> 2) & 1), led("A1'", (A >> 1) & 1), led("A0'", A & 1), led("GS'", gs), led("EO'", eo)), h("div.lt-explain", w2), LT.note("Inputs and outputs are active LOW: a 0 means active. Only inputs 0' to 3' are used in the 4-to-2 lab, so A2' stays HIGH."));
      }
    }
    draw();
  });

  /* ================= parity generator / checker ================= */
  LT.register("parity", function (el, cfg) {
    var n = cfg.bits || 3, even = cfg.odd ? 0 : 1, data = [1, 0, 1, 0, 0, 0, 0, 0], flip = [], body = h("div");
    var nSel = LT.select([3, 4, 7], n, function () { n = +this.value; flip = []; draw(); }, "Data bits"), pSel = LT.select([["1", "even parity"], ["0", "odd parity"]], String(even), function () { even = +this.value; draw(); }, "Parity");
    el.append(LT.row(LT.field("Data bits", nSel), LT.field("Parity", pSel)), body);
    function draw() {
      body.innerHTML = "";
      var nm = "ABCDEFG".slice(0, n).split(""), x = 0;
      for (var i = 0; i < n; i++) x ^= data[i];
      var P = even ? x : 1 - x, sent = data.slice(0, n).concat([P]), recv = sent.map(function (b, i) { return flip[i] ? 1 - b : b; });
      var chk = recv.reduce(function (s, b) { return s ^ b; }, 0), errFlag = even ? chk : 1 - chk, nerr = flip.filter(Boolean).length;
      var gen = h("div.lg-sws", h("span.lt-note", "data "));
      nm.forEach(function (v, i) { gen.appendChild(sw(v, data[i], function () { data[i] ^= 1; draw(); })); });
      var ch = h("div.lg-sws", h("span.lt-note", "noise "));
      sent.forEach(function (b, i) { ch.appendChild(sw(i < n ? nm[i] : "P", flip[i] ? 1 : 0, function () { flip[i] = !flip[i]; draw(); }, flip[i] ? "flipped" : "ok")); });
      var ones = sent.filter(Boolean).length;
      body.append(h("h4", "1. Generator"), gen,
        h("p", { html: "P = " + nm.join(" ⊕ ") + (even ? "" : " , inverted") + " = <b>" + P + "</b>. Sent: <code>" + sent.join("") + "</code> has " + ones + " ones (" + (ones % 2 ? "odd" : "even") + ")." }),
        h("h4", "2. Channel: click a bit to flip it (an error)"), ch,
        h("h4", "3. Checker"), h("p", { html: "Received <code>" + recv.join("") + "</code>. Checker output = XOR of all " + (n + 1) + " bits" + (even ? "" : ", inverted") + " = <b>" + errFlag + "</b>" }),
        h("div.lg-leds", led("Error", errFlag)),
        h("div.lt-explain", errFlag ? "The number of 1s is wrong, so the checker flags an error." : nerr ? "No error is flagged, but " + nerr + " bits were flipped. An even number of errors keeps the parity right, so a parity check cannot see it." : "No bits were flipped and the checker agrees: no error."));
    }
    draw();
  });

  /* ================= multiplexer / demultiplexer ================= */
  LT.register("mux", function (el, cfg) {
    var modes = cfg.modes || ["mux", "demux", "func"], mode = modes[0], k = cfg.sel || 2, data = [0, 1, 0, 1, 1, 0, 0, 1], s = 0, D = 1, en = 0, env = { A: 0, B: 0, C: 0, D: 0 }, body = h("div");
    var fIn = LT.input((cfg.m || [1, 2, 6, 7]).join(", "), { label: "Minterms", on: draw }), fv = LT.select([3, 4], cfg.fvars || 3, function () { draw(); }, "Variables");
    var labels = { mux: "Multiplexer", demux: "Demultiplexer", func: "Function from a MUX" };
    var mSel = LT.select(modes.map(function (m) { return [m, labels[m]]; }), mode, function () { mode = this.value; draw(); }, "Mode");
    var kSel = LT.select([[1, "2:1 (1 select)"], [2, "4:1 (2 selects)"], [3, "8:1 (3 selects)"]], k, function () { k = +this.value; s &= (1 << k) - 1; draw(); }, "Size");
    var top = h("div.lt-row"), err = LT.err();
    el.append(top, err, body);
    function draw() {
      top.innerHTML = ""; body.innerHTML = ""; err.textContent = "";
      if (modes.length > 1) top.appendChild(LT.field("Mode", mSel));
      if (mode !== "func") top.appendChild(LT.field("Size", kSel)); else top.append(LT.field("F = Σm of", fIn), LT.field("Variables", fv));
      var N = 1 << k, sn = ["S0", "S1", "S2"];
      if (mode === "mux" || mode === "demux") {
        var srow = h("div.lg-sws", h("span.lt-note", "select "));
        for (var b = k - 1; b >= 0; b--) (function (b) { srow.appendChild(sw(sn[b], (s >> b) & 1, function () { s ^= 1 << b; draw(); })); })(b);
        if (cfg.enable) srow.appendChild(sw("E'", en, function () { en ^= 1; draw(); }, "active LOW"));
        var on = !en;
        var svg = S("svg", { viewBox: "0 0 300 " + (40 + N * 26), class: "lt-svgbox", role: "img", "aria-label": labels[mode] });
        svg.style.maxWidth = "380px";
        var Hh = 40 + N * 26, cy = Hh / 2;
        svg.appendChild(S("path", { d: mode === "mux" ? "M120,14 L180,34 L180," + (Hh - 34) + " L120," + (Hh - 14) + " Z" : "M120,34 L180,14 L180," + (Hh - 14) + " L120," + (Hh - 34) + " Z", class: "lt-node" }));
        svg.appendChild(S("text", { x: 150, y: cy + 4, "text-anchor": "middle" }, mode === "mux" ? "MUX" : "DEMUX"));
        var y = function (i) { return 28 + i * 26; };
        if (mode === "mux") {
          for (var i = 0; i < N; i++) (function (i) {
            var g = S("g", { class: "lt-toggle", tabindex: 0, role: "button", "aria-label": "Toggle I" + i });
            g.appendChild(S("path", { d: "M44," + y(i) + " H120", class: "lt-wire" + (data[i] ? " hi" : "") }));
            g.appendChild(S("circle", { cx: 30, cy: y(i), r: 11, class: "lt-node" + (data[i] ? " on" : "") }));
            g.appendChild(S("text", { x: 30, y: y(i) + 4, "text-anchor": "middle" }, String(data[i])));
            g.appendChild(S("text", { x: 64, y: y(i) - 4, class: "dim" }, "I" + i));
            g.addEventListener("click", function () { data[i] ^= 1; draw(); });
            svg.appendChild(g);
          })(i);
          var out = on ? data[s] : 0;
          if (on) svg.appendChild(S("path", { d: "M122," + y(s) + " L178," + cy, class: "lt-edge on" }));
          svg.appendChild(S("path", { d: "M180," + cy + " H250", class: "lt-wire" + (out ? " hi" : "") }));
          svg.appendChild(S("circle", { cx: 262, cy: cy, r: 11, class: "lt-led" + (out ? " hi" : "") }));
          svg.appendChild(S("text", { x: 262, y: cy - 16, "text-anchor": "middle" }, "Y"));
          var terms = []; for (i = 0; i < N; i++) terms.push(selTerm(i, k) + "I" + i);
          body.append(srow, svg, h("div.lt-explain", on ? "The select lines read " + bits(s, k) + " = " + s + ", so input I" + s + " (= " + data[s] + ") is passed to Y." : "Disabled: Y = 0 whatever the inputs."), LT.note("Y = " + terms.join(" + ") + ". Click an input circle to change its value."));
        } else {
          var drow = h("div.lg-sws", sw("D", D, function () { D ^= 1; draw(); }, "data in"));
          svg.appendChild(S("path", { d: "M40," + cy + " H120", class: "lt-wire" + (D ? " hi" : "") }));
          svg.appendChild(S("text", { x: 40, y: cy - 6, class: "dim" }, "D=" + D));
          for (i = 0; i < N; i++) {
            var v = on && i === s ? D : 0;
            if (on && i === s) svg.appendChild(S("path", { d: "M122," + cy + " L178," + y(i), class: "lt-edge on" }));
            svg.appendChild(S("path", { d: "M180," + y(i) + " H250", class: "lt-wire" + (v ? " hi" : "") }));
            svg.appendChild(S("circle", { cx: 262, cy: y(i), r: 9, class: "lt-led" + (v ? " hi" : "") }));
            svg.appendChild(S("text", { x: 214, y: y(i) - 4, class: "dim" }, "Y" + i));
          }
          body.append(drow, srow, svg, h("div.lt-explain", "The select lines read " + bits(s, k) + ", so D (= " + D + ") goes to Y" + s + ". Every other output stays 0."), LT.note("Y" + s + " = " + selTerm(s, k) + "D. A demultiplexer with D held at 1 is a decoder."));
        }
      } else {
        var nv = +fv.value, names = "ABCD".slice(0, nv).split(""), ms;
        try {
          ms = fIn.value.split(/[\s,]+/).filter(Boolean).map(function (t) { var x = +t; if (!/^\d+$/.test(t) || x >= (1 << nv)) throw new Error("Minterms must be whole numbers from 0 to " + ((1 << nv) - 1) + "."); return x; });
        } catch (e) { err.textContent = e.message; return; }
        var sel2 = nv - 1, last = names[nv - 1], res = [], NN = 1 << sel2;
        for (var j = 0; j < NN; j++) { var m0 = ms.indexOf(j * 2) >= 0, m1 = ms.indexOf(j * 2 + 1) >= 0; res.push(m0 && m1 ? "1" : !m0 && !m1 ? "0" : m1 ? last : last + "'"); }
        var sws = h("div.lg-sws");
        names.forEach(function (v) { sws.appendChild(sw(v, env[v], function (x) { env[v] = x; draw(); })); });
        var sidx = names.slice(0, sel2).reduce(function (a, v) { return a * 2 + env[v]; }, 0), lv = env[last];
        var inVal = res[sidx] === "1" ? 1 : res[sidx] === "0" ? 0 : res[sidx] === last ? lv : 1 - lv, idx = sidx * 2 + lv, want = ms.indexOf(idx) >= 0 ? 1 : 0;
        var rows = res.map(function (r, q) { return [bits(q, sel2), "m" + (2 * q) + ", m" + (2 * q + 1), (ms.indexOf(2 * q) >= 0 ? 1 : 0) + ", " + (ms.indexOf(2 * q + 1) >= 0 ? 1 : 0), "I" + q + " = <b>" + r + "</b>"]; });
        body.append(sws, h("div.lg-leds", led("F", inVal)), h("div.lt-explain", names.slice(0, sel2).join("") + " = " + bits(sidx, sel2) + " selects I" + sidx + " = " + res[sidx] + " = " + inVal + ". The truth table says F(" + idx + ") = " + want + (want === inVal ? ": they agree." : ".")),
          LT.table([names.slice(0, sel2).join("") + " (selects)", "Rows", "F in those rows", "Data input"], rows, { hi: function (q) { return q === sidx; }, caption: "Each data input is 0, 1, " + last + " or " + last + "'" }),
          LT.note("Put " + names.slice(0, sel2).join(" and ") + " on the select lines. For each pair of rows, F is 0, 1, " + last + " or " + last + "'. One " + (1 << sel2) + ":1 MUX and at most one inverter make any function of " + nv + " variables."));
      }
    }
    function selTerm(i, k) { var t = ""; for (var b = k - 1; b >= 0; b--) t += "S" + b + ((i >> b) & 1 ? "" : "'"); return t; }
    draw();
  });

  /* ================= BCD to 7-segment ================= */
  var SEG7447 = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "cdefg", "abc", "abcdefg", "abcfg", "deg", "cdg", "bfg", "adfg", "defg", ""];
  var SEGEQ = { a: "B + C'A' + CA + D", b: "B'A' + BA + C'", c: "A + B' + C", d: "BA' + C'A' + C'B + CB'A + D", e: "BA' + C'A'", f: "B'A' + CA' + CB' + D", g: "BA' + C'B + CB' + D" };
  function segSvg(lit) {
    var svg = S("svg", { viewBox: "0 0 120 200", class: "lt-svgbox", role: "img", "aria-label": "Seven segment display showing segments " + (lit || "none") });
    svg.style.maxWidth = "120px";
    var P = { a: "M28,16 L92,16 L84,26 L36,26 Z", b: "M96,20 L96,94 L86,88 L86,30 Z", c: "M96,106 L96,180 L86,170 L86,112 Z", d: "M28,184 L92,184 L84,174 L36,174 Z", e: "M24,106 L24,180 L34,170 L34,112 Z", f: "M24,20 L24,94 L34,88 L34,30 Z", g: "M30,100 L38,94 L82,94 L90,100 L82,106 L38,106 Z" };
    "abcdefg".split("").forEach(function (s) { svg.appendChild(S("path", { d: P[s], class: "lg-seg" + (lit.indexOf(s) >= 0 ? " on" : "") })); svg.appendChild(S("text", { x: s === "a" || s === "d" || s === "g" ? 60 : s === "b" || s === "c" ? 106 : 12, y: s === "a" ? 12 : s === "d" ? 197 : s === "g" ? 90 : s === "b" || s === "f" ? 60 : 146, "text-anchor": "middle", class: "dim", style: "font-size:9px" }, s)); });
    return svg;
  }
  LT.logic.SEG7447 = SEG7447; LT.logic.SEGEQ = SEGEQ;
  LT.register("seg7", function (el, cfg) {
    var mode = cfg.mode || "7447", v = cfg.value || 5, lt = 1, bi = 1, rbi = 1, body = h("div");
    el.append(body);
    var trees = {}; Object.keys(SEGEQ).forEach(function (s) { trees[s] = parse(SEGEQ[s]); });
    function draw() {
      body.innerHTML = "";
      var row = h("div.lg-sws", h("span.lt-note", "D C B A "));
      ["D", "C", "B", "A"].forEach(function (nm, i) { var b = 3 - i; row.appendChild(sw(nm, (v >> b) & 1, function () { v ^= 1 << b; draw(); })); });
      var env = { D: (v >> 3) & 1, C: (v >> 2) & 1, B: (v >> 1) & 1, A: v & 1 }, lit, why;
      if (mode === "7447") {
        row.append(sw("LT'", lt, function () { lt ^= 1; draw(); }, "lamp test"), sw("BI'", bi, function () { bi ^= 1; draw(); }, "blank"), sw("RBI'", rbi, function () { rbi ^= 1; draw(); }, "ripple"));
        var rbo = 1;
        if (!bi) { lit = ""; why = "BI' = 0 blanks the display whatever the input."; }
        else if (!lt) { lit = "abcdefg"; why = "LT' = 0 is the lamp test: every segment lights so you can check the display."; }
        else if (!rbi && v === 0) { lit = ""; rbo = 0; why = "RBI' = 0 with input 0000: the zero is blanked (a leading zero) and RBO' goes LOW to tell the next digit."; }
        else { lit = SEG7447[v]; why = v <= 9 ? "Input " + bits(v, 4) + " shows the digit " + v + "." + (v === 6 || v === 9 ? " The 7447 draws " + v + " without its tail (segment " + (v === 6 ? "a" : "d") + " stays off)." : "") : v === 15 ? "Input 1111 blanks the display." : "Input " + bits(v, 4) + " is not a BCD digit: the 7447 shows a fixed symbol, not a letter."; }
        var pins = "abcdefg".split("").map(function (s) { return lit.indexOf(s) >= 0 ? 0 : 1; });
        body.append(row, h("div.lt-split", segSvg(lit), h("div", LT.table(["a'", "b'", "c'", "d'", "e'", "f'", "g'"], [pins], { caption: "Output pin levels (a lit segment is pulled LOW)" }), h("div.lt-explain", why), mode === "7447" ? LT.note("RBO' = " + rbo + ". Common-anode display: COM to +5 V, one 330 Ω resistor per segment.") : "")));
      } else {
        lit = "abcdefg".split("").filter(function (s) { return evalE(trees[s], env); }).join("");
        var rows = "abcdefg".split("").map(function (s) {
          var terms = SEGEQ[s].split(" + "), parts = terms.map(function (t) { var on = evalE(parse(t), env); return on ? "<b class='lt-good'>" + t + "</b>" : t; });
          return [s, parts.join(" + "), evalE(trees[s], env)];
        });
        why = v <= 9 ? "Digit " + v + ": the equations light " + (lit.split("").join(", ") || "nothing") + ". Bold terms are the ones that are 1 now." : "Codes 1010 to 1111 were don't cares, so the circuit shows whatever the equations give: " + (lit || "nothing") + ".";
        body.append(row, h("div.lt-split", segSvg(lit), h("div", LT.table(["Seg", "Equation (bold term = 1)", "Out"], rows), h("div.lt-explain", why))), LT.note("Common-cathode display: a segment lights when its line is HIGH. These equations come from K-maps with 10 to 15 as don't cares."));
      }
    }
    draw();
  });

  /* ================= SR latches (gate-delay stepping) ================= */
  LT.register("latch", function (el, cfg) {
    var types = cfg.types || ["nor", "nand", "gsr", "gd"], type = cfg.type || types[0];
    var names = { nor: "SR latch, NOR gates", nand: "S'R' latch, NAND gates", gsr: "Gated SR latch (NAND)", gd: "Gated D latch (NAND)" };
    var inp, st, hist, body = h("div");
    var sel = LT.select(types.map(function (t) { return [t, names[t]]; }), type, function () { type = this.value; reset(); }, "Latch");
    el.append(types.length > 1 ? LT.row(LT.field("Latch", sel)) : "", body);
    function inNames() { return type === "nor" ? ["S", "R"] : type === "nand" ? ["S'", "R'"] : type === "gsr" ? ["S", "R", "EN"] : ["D", "EN"]; }
    function reset() {
      inp = type === "nand" ? { "S'": 1, "R'": 1 } : type === "nor" ? { S: 0, R: 0 } : type === "gsr" ? { S: 0, R: 0, EN: 0 } : { D: 0, EN: 0 };
      st = { Q: 0, Qn: 1, G1: 1, G2: 1 }; hist = []; rec(); draw();
    }
    function calc(st) {
      var n = {}, Q = st.Q, Qn = st.Qn;
      if (type === "nor") { n.Q = 1 - (inp.R | Qn); n.Qn = 1 - (inp.S | Q); }
      else if (type === "nand") { n.Q = 1 - (inp["S'"] & Qn); n.Qn = 1 - (inp["R'"] & Q); }
      else {
        var g1 = type === "gsr" ? 1 - (inp.S & inp.EN) : 1 - (inp.D & inp.EN), g2 = type === "gsr" ? 1 - (inp.R & inp.EN) : 1 - (st.G1 & inp.EN);
        n.Q = 1 - (st.G1 & Qn); n.Qn = 1 - (st.G2 & Q); n.G1 = g1; n.G2 = g2;
      }
      var o = {}; Object.keys(st).forEach(function (k) { o[k] = st[k]; }); Object.keys(n).forEach(function (k) { o[k] = n[k]; });
      return o;
    }
    function step() { st = calc(st); rec(); }
    function rec() { var r = { Q: st.Q, Qn: st.Qn }; inNames().forEach(function (k) { r[k] = inp[k]; }); hist.push(r); if (hist.length > 30) hist.shift(); }
    function stable() { return JSON.stringify(calc(st)) === JSON.stringify(st); }
    function settle() { for (var i = 0; i < 8; i++) { if (stable()) return true; step(); } return stable(); }
    function draw() {
      body.innerHTML = "";
      var row = h("div.lg-sws");
      inNames().forEach(function (k) { row.appendChild(sw(k, inp[k], function (x) { inp[k] = x; rec(); draw(); })); });
      var mode;
      var s = type === "nor" ? inp.S : type === "nand" ? 1 - inp["S'"] : type === "gsr" ? inp.S & inp.EN : inp.D & inp.EN;
      var r = type === "nor" ? inp.R : type === "nand" ? 1 - inp["R'"] : type === "gsr" ? inp.R & inp.EN : (1 - inp.D) & inp.EN;
      mode = s && r ? "Forbidden: both set and reset are active." : s ? "Set: Q is driven to 1." : r ? "Reset: Q is driven to 0." : (type === "gsr" || type === "gd") && !inp.EN ? "Enable is 0: the latch holds, whatever the other inputs do." : "Hold: the feedback keeps the last state.";
      var ok = stable(), note;
      if (st.Q === st.Qn) note = "Q and Q' are equal (" + st.Q + "), which breaks the rule that they are complements.";
      else note = ok ? "Stable: another gate delay changes nothing." : "Not settled yet: press Step again.";
      body.append(row, h("div.lt-acts", LT.btn("Step (one gate delay)", function () { step(); draw(); }, "primary"), LT.btn("Settle", function () { var done = settle(); draw(); if (!done) body.querySelector(".lt-explain").textContent += " It did not settle in 8 steps: the two gates keep flipping together (a race). A real latch ends in a random state."; }), LT.btn("Reset", reset, "ghost")),
        h("div.lg-leds", led("Q", st.Q), led("Q'", st.Qn)),
        h("div.lt-explain", mode + " " + note),
        timing(inNames().map(function (k) { return { name: k, vals: hist.map(function (x) { return x[k]; }) }; }).concat([{ name: "Q", vals: hist.map(function (x) { return x.Q; }) }, { name: "Q'", vals: hist.map(function (x) { return x.Qn; }) }])),
        LT.note("Change an input, then press Step to let the signals pass through each gate once. The diagram records every change and every step. To see the race, make both inputs active, settle, then release both together."));
    }
    reset();
  });

  /* ================= flip-flops with a clock button ================= */
  LT.register("ff", function (el, cfg) {
    var types = cfg.types || ["SR", "D", "JK", "T"], type = cfg.type || types[0], predict = !!cfg.predict;
    var inp, Q, hist, pre, clr, guess, score, tries, body = h("div");
    var desc = { SR: "Clocked SR", D: "D (7474, rising edge)", JK: "JK (7476, Q changes at the falling edge)", T: "T (JK with J = K = T)", DT: "T made from a D flip-flop", DJK: "JK made from a D flip-flop" };
    var sel = LT.select(types.map(function (t) { return [t, desc[t]]; }), type, function () { type = this.value; reset(); }, "Flip-flop");
    el.append(types.length > 1 ? LT.row(LT.field("Flip-flop", sel)) : "", body);
    function ins() { return type === "SR" ? ["S", "R"] : type === "D" ? ["D"] : type === "JK" || type === "DJK" ? ["J", "K"] : ["T"]; }
    function reset() { inp = { S: 0, R: 0, D: 0, J: 0, K: 0, T: 0 }; Q = 0; pre = 1; clr = 1; hist = []; score = 0; tries = 0; guess = null; push(0); draw(); }
    function push(clk) { var r = { CLK: clk, Q: Q }; ins().forEach(function (k) { r[k] = inp[k]; }); hist.push(r); if (hist.length > 32) hist.shift(); }
    function next() {
      if (Q === -1) { if (type === "D") return inp.D; if (type === "SR" && (inp.S ^ inp.R)) return inp.S; if ((type === "JK" || type === "DJK") && (inp.J ^ inp.K)) return inp.J; return -1; }
      switch (type) {
        case "SR": return inp.S && inp.R ? -1 : inp.S ? 1 : inp.R ? 0 : Q;
        case "D": return inp.D;
        case "JK": return inp.J && inp.K ? 1 - Q : inp.J ? 1 : inp.K ? 0 : Q;
        case "T": return inp.T ? 1 - Q : Q;
        case "DT": return inp.T ^ Q;
        default: return (inp.J & (1 - Q)) | ((1 - inp.K) & Q);
      }
    }
    function clock() {
      if (!pre || !clr) { draw("PRE' or CLR' is LOW, so the clock is ignored."); return; }
      var n = next(), msg = "";
      if (predict && guess !== null) { tries++; if (guess === n) { score++; msg = "Your guess " + guess + " was right. "; } else msg = "Your guess " + guess + " was wrong: Q+ = " + (n === -1 ? "unknown" : n) + ". "; guess = null; }
      if (type === "JK") { push(1); Q = n; push(0); } else { Q = n; push(1); push(0); }
      draw(msg);
    }
    function draw(msg) {
      body.innerHTML = "";
      var row = h("div.lg-sws");
      ins().forEach(function (k) { row.appendChild(sw(k, inp[k], function (x) { inp[k] = x; push(0); draw(); })); });
      row.append(sw("PRE'", pre, function (x) { pre = x; if (!x) Q = clr ? 1 : -1; push(0); draw(); }, "active LOW"), sw("CLR'", clr, function (x) { clr = x; if (!x) Q = pre ? 0 : -1; push(0); draw(); }, "active LOW"));
      var n = next(), mode;
      if (type === "SR") mode = inp.S && inp.R ? "S = R = 1 is forbidden: after the clock the state is unknown." : inp.S ? "Set" : inp.R ? "Reset" : "Hold";
      else if (type === "D") mode = "Q+ = D = " + inp.D;
      else if (type === "JK") mode = inp.J && inp.K ? "J = K = 1: toggle" : inp.J ? "Set" : inp.K ? "Reset" : "Hold";
      else if (type === "T") mode = inp.T ? "T = 1: toggle" : "T = 0: hold";
      else if (type === "DT") mode = "D = T ⊕ Q = " + inp.T + " ⊕ " + Q + " = " + (Q === -1 ? "?" : inp.T ^ Q);
      else mode = "D = JQ' + K'Q = " + (Q === -1 ? "?" : (inp.J & (1 - Q)) | ((1 - inp.K) & Q));
      var eq = { SR: "Q+ = S + R'Q", D: "Q+ = D", JK: "Q+ = JQ' + K'Q", T: "Q+ = T ⊕ Q", DT: "Q+ = D = T ⊕ Q", DJK: "Q+ = D = JQ' + K'Q" }[type];
      var g = h("div.lt-acts");
      if (predict) g.append(h("span.lt-note", "Predict Q after the clock: "), LT.btn("0", function () { guess = 0; draw("You guessed 0. Now press Clock."); }, guess === 0 ? "primary" : ""), LT.btn("1", function () { guess = 1; draw("You guessed 1. Now press Clock."); }, guess === 1 ? "primary" : ""), h("span.lt-note", "Score " + score + " / " + tries));
      body.append(row, g, h("div.lt-acts", LT.btn("Clock pulse", clock, "primary"), LT.btn("Reset", reset, "ghost")),
        h("div.lg-leds", led("Q", Q), led("Q'", Q === -1 ? -1 : 1 - Q)),
        h("div.lt-explain", (msg ? msg + " " : "") + (!pre || !clr ? (!pre && !clr ? "PRE' and CLR' are both LOW: not allowed, both outputs go HIGH on the chip." : !pre ? "PRE' = 0 sets Q to 1 at once, without the clock." : "CLR' = 0 clears Q to 0 at once, without the clock.") : mode + ". " + eq + (predict ? "" : ", so the next clock gives Q = " + (n === -1 ? "unknown" : n) + "."))),
        timing([{ name: "CLK", vals: hist.map(function (x) { return x.CLK; }) }].concat(ins().map(function (k) { return { name: k, vals: hist.map(function (x) { return x[k]; }) }; })).concat([{ name: "Q", vals: hist.map(function (x) { return x.Q; }) }])),
        LT.note("Set the inputs, then press Clock pulse. The shaded band in the Q row marks an unknown state."));
    }
    reset();
  });
})();
