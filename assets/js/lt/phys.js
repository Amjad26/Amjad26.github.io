/* phys.js: applied physics lab widgets (circuits, RC flash lamp, Melde, diodes, BJT, gates,
   CRO, vernier and screw gauge, ticker timer, pendulums). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, S = LT.svg, F = LT.fmt;
  LT.css("phys", [
    ".ph-sw{font:inherit;font-family:var(--mono);font-size:.85rem;min-width:3rem;padding:.3rem .5rem;border:1.5px solid var(--line);border-radius:8px;background:var(--code-bg,var(--ink));color:var(--paper);cursor:pointer}",
    ".ph-sw.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 26%,transparent)}",
    ".ph-led{display:inline-flex;align-items:center;gap:.35rem;font-family:var(--mono);font-size:.85rem;margin-right:.8rem}",
    ".ph-led i{width:1rem;height:1rem;border-radius:50%;background:var(--line);border:1.5px solid var(--paper-dim);display:inline-block}",
    ".ph-led.on i{background:var(--rose);border-color:var(--rose);box-shadow:0 0 8px var(--rose)}",
    ".ph-r{fill:var(--ink);stroke:var(--paper);stroke-width:1.6;cursor:pointer}.ph-r.short{stroke:var(--rose);stroke-dasharray:4 3}.ph-r.open{stroke:var(--paper-dim);opacity:.4}",
    ".ph-tick{stroke:var(--paper);stroke-width:1}.ph-tick.v{stroke:var(--accent)}.ph-tick.hl{stroke:var(--rose);stroke-width:2.5}",
    ".ph-body{fill:color-mix(in srgb,var(--paper-dim) 25%,var(--ink));stroke:var(--paper-dim)}",
    ".ph-vs{fill:color-mix(in srgb,var(--accent) 16%,var(--ink));stroke:var(--accent)}",
    ".ph-trace{fill:none;stroke:var(--teal);stroke-width:2}.ph-trace.b{stroke:var(--rose)}",
    ".ph-scr{fill:color-mix(in srgb,var(--teal) 6%,var(--ink));stroke:var(--line)}",
    ".ph-dot{fill:var(--paper)}.ph-tape{fill:color-mix(in srgb,var(--accent) 10%,var(--ink));stroke:var(--line)}",
    ".ph-gap{fill:transparent;cursor:pointer}.ph-gap.on{fill:color-mix(in srgb,var(--rose) 25%,transparent)}",
    ".ph-lamp{fill:var(--line);transition:fill .08s}.ph-lamp.on{fill:var(--accent);filter:drop-shadow(0 0 8px var(--accent))}",
    ".ph-str{fill:none;stroke:var(--accent);stroke-width:2.2}.ph-bob{fill:var(--rose)}",
    ".ph-big{font-family:var(--mono);font-size:1.3rem;font-weight:700;color:var(--accent)}"
  ].join(""));

  /* ---------- helpers ---------- */
  function num(label, val, on, o) {
    o = o || {};
    var i = LT.input(val, { type: "number", min: o.min, max: o.max, step: o.step || "any", label: label, on: on });
    return LT.field(label, i, o.hint);
  }
  function val(fieldEl) { return parseFloat(fieldEl.querySelector("input").value); }
  function fit(pts) {
    var n = pts.length; if (n < 2) return null;
    var sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
    var d = n * sxx - sx * sx; if (Math.abs(d) < 1e-15) return null;
    var m = (n * sxy - sx * sy) / d; return { m: m, c: (sy - m * sx) / n };
  }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function pct(a, b) { return (a - b) / b * 100; }
  function sw(name, v, on, sub) {
    var b = h("button.ph-sw" + (v ? ".on" : ""), { type: "button", onclick: function () { on(v ? 0 : 1); } }, name + " = " + v);
    if (sub) b.title = sub;
    return b;
  }
  function led(name, v) { return h("span.ph-led" + (v ? ".on" : ""), h("i"), name + " = " + v); }
  function box(svg, x, y, w, hh, label, cls, onclick) {
    var r = S("rect", { x: x, y: y, width: w, height: hh, rx: 3, class: "ph-r " + (cls || "") });
    if (onclick) { r.addEventListener("click", onclick); r.setAttribute("tabindex", 0); r.setAttribute("role", "button"); r.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onclick(); } }); }
    svg.appendChild(r);
    if (label) svg.appendChild(S("text", { x: x + w / 2, y: y + hh / 2 + 4, "text-anchor": "middle", style: "pointer-events:none;font-size:11px" }, label));
    return r;
  }
  function line(svg, d, cls) { svg.appendChild(S("path", { d: d, class: cls || "lt-wire" })); }
  function txt(svg, x, y, s, o) { o = o || {}; svg.appendChild(S("text", { x: x, y: y, "text-anchor": o.a || "middle", class: o.cls, style: o.st }, s)); }
  function battery(svg, x, y, label) {
    line(svg, "M" + x + "," + (y - 22) + " V" + (y - 6)); line(svg, "M" + x + "," + (y + 6) + " V" + (y + 22));
    svg.appendChild(S("line", { x1: x - 14, x2: x + 14, y1: y - 6, y2: y - 6, class: "lt-wire hi" }));
    svg.appendChild(S("line", { x1: x - 7, x2: x + 7, y1: y + 6, y2: y + 6, class: "lt-wire hi" }));
    txt(svg, x - 20, y + 4, label, { a: "end" });
  }
  function rOhm(r) { return r >= 1e6 ? F(r / 1e6, 3) + " MΩ" : r >= 1000 ? F(r / 1000, 3) + " kΩ" : F(r, 4) + " Ω"; }
  function mA(i) { return F(i * 1000, 4) + " mA"; }
  function svgBox(w, hh, label) { var s = S("svg", { viewBox: "0 0 " + w + " " + hh, class: "lt-svgbox", role: "img", "aria-label": label }); return s; }
  // run a requestAnimationFrame loop while the node stays in the page
  function animate(node, fn) {
    var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 33); };
    function tick(t) { if (!node.isConnected) return; fn(t); raf(tick); }
    raf(tick);
  }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  /* ================= series / parallel resistor circuits ================= */
  LT.register("resnet", function (el, cfg) {
    var mode = cfg.mode || "series", R = (cfg.R || [100, 220, 470]).slice(), V = cfg.V != null ? cfg.V : 3, st = R.map(function () { return 0; });
    var err = LT.err(), out = h("div"), rIns = h("div.lt-row");
    var mSel = LT.select([["series", "Series"], ["parallel", "Parallel"]], mode, function () { mode = this.value; draw(); }, "Circuit");
    var sl = LT.slider("Supply Vs", 0, 12, 0.1, V, function (v) { V = v; draw(); }, function (v) { return F(v, 3) + " V"; });
    R.forEach(function (r, i) { rIns.appendChild(num("R" + (i + 1) + " (Ω)", r, function () { R[i] = parseFloat(this.value); draw(); }, { min: 0 })); });
    el.append(LT.row(cfg.lock ? "" : LT.field("Circuit", mSel), sl), rIns, err, out);
    function draw() {
      err.textContent = ""; out.innerHTML = "";
      if (R.some(function (r) { return !(r > 0); })) { err.textContent = "Every resistance must be a number above 0."; return; }
      var n = R.length, eff = R.map(function (r, i) { return st[i] === 1 ? 0 : st[i] === 2 ? Infinity : r; }), rows = [], I = 0, Req, check, Vr = [], Ir = [], short = false;
      if (mode === "series") {
        Req = eff.reduce(function (s, r) { return s + r; }, 0);
        if (Req === 0) short = true;
        else {
          I = isFinite(Req) ? V / Req : 0;
          var opens = st.filter(function (s) { return s === 2; }).length;
          eff.forEach(function (r, i) { Ir[i] = I; Vr[i] = isFinite(Req) ? I * r : (st[i] === 2 && opens === 1 ? V : st[i] === 2 ? null : 0); });
          check = "V1 + ... + V" + n + " = " + F(Vr.reduce(function (s, v) { return s + (v || 0); }, 0), 4) + " V = Vs (KVL)";
        }
      } else {
        if (st.indexOf(1) >= 0) short = true;
        else {
          var g = eff.reduce(function (s, r) { return s + (isFinite(r) ? 1 / r : 0); }, 0);
          Req = g ? 1 / g : Infinity; I = V * g;
          eff.forEach(function (r, i) { Vr[i] = V; Ir[i] = isFinite(r) ? V / r : 0; });
          check = "I1 + ... + I" + n + " = " + mA(Ir.reduce(function (s, x) { return s + x; }, 0)) + " = It (KCL)";
        }
      }
      out.appendChild(schematic());
      if (short) { out.appendChild(h("p.lt-errmsg", "Short circuit across the supply: only the supply's own limit stops the current. Click the shorted resistor again to open it, or once more to restore it.")); return; }
      R.forEach(function (r, i) { rows.push(["R" + (i + 1) + (st[i] ? (st[i] === 1 ? " (shorted)" : " (open)") : ""), rOhm(r), Vr[i] == null ? "?" : F(Vr[i], 4) + " V", mA(Ir[i]), Vr[i] == null ? "?" : F(Vr[i] * Ir[i] * 1000, 4) + " mW"]); });
      rows.push(["Total", isFinite(Req) ? rOhm(Req) : "open", F(V, 4) + " V", mA(I), F(V * I * 1000, 4) + " mW"]);
      out.append(LT.stats([["Req", isFinite(Req) ? rOhm(Req) : "infinite (open circuit)"], [mode === "series" ? "I (same everywhere)" : "It from the supply", mA(I)]]),
        LT.table(["", "R", "V", "I", "P"], rows, { hi: function (i) { return i === n; } }),
        LT.bars(R.map(function (r, i) { return ["R" + (i + 1), mode === "series" ? (Vr[i] || 0) : Ir[i] * 1000, "b" + (i % 3 + 1)]; }), { fmt: function (x) { return F(x, 3) + (mode === "series" ? " V" : " mA"); } }),
        h("p", { html: "<b class='lt-good'>Check:</b> " + check + "." }),
        LT.note(mode === "series" ? "Same current in every resistor, so the biggest resistor takes the biggest share of the voltage (V = IR)." : "Same voltage across every branch, so the smallest resistor carries the biggest current. Req is smaller than the smallest resistor."));
    }
    function schematic() {
      var n = R.length, W = 340, Hh = 150, svg = svgBox(W, Hh, mode + " circuit");
      svg.style.maxWidth = "460px";
      battery(svg, 40, 75, "Vs");
      function cyc(i) { return function () { st[i] = (st[i] + 1) % 3; draw(); }; }
      var cls = function (i) { return st[i] === 1 ? "short" : st[i] === 2 ? "open" : ""; };
      if (mode === "series") {
        line(svg, "M40,53 V20 H300 V130 H40 V97");
        var w = 230 / n;
        R.forEach(function (r, i) { var x = 60 + i * w + w / 2 - 28; svg.appendChild(S("rect", { x: x - 2, y: 10, width: 60, height: 20, class: "ph-scr", style: "stroke:none" })); box(svg, x, 10, 56, 20, "R" + (i + 1), cls(i), cyc(i)); });
      } else {
        line(svg, "M40,53 V20 H" + (90 + (n - 1) * 70) + " M40,97 V130 H" + (90 + (n - 1) * 70));
        R.forEach(function (r, i) { var x = 90 + i * 70; line(svg, "M" + x + ",20 V130"); svg.appendChild(S("rect", { x: x - 12, y: 48, width: 24, height: 54, class: "ph-scr", style: "stroke:none" })); box(svg, x - 11, 50, 22, 50, "", cls(i), cyc(i)); txt(svg, x + 22, 80, "R" + (i + 1)); });
      }
      txt(svg, W / 2, Hh - 4, "Click a resistor: normal, shorted, open", { cls: "dim", st: "font-size:10px" });
      return svg;
    }
    draw();
  });

  /* Ohm's law graph: take readings, plot I against Vs, get Req from the slope */
  LT.register("ohmgraph", function (el, cfg) {
    var R = cfg.R || [99.2, 218.5, 468], mode = cfg.mode || "series", V = 3, pts = [], rnd = LT.rng(7), out = h("div");
    function req() { return mode === "series" ? R.reduce(function (s, r) { return s + r; }, 0) : 1 / R.reduce(function (s, r) { return s + 1 / r; }, 0); }
    var mSel = LT.select([["series", "Series"], ["parallel", "Parallel"]], mode, function () { mode = this.value; pts = []; draw(); }, "Circuit");
    var sl = LT.slider("Supply Vs", 0.5, mode === "series" ? 12 : 6, 0.5, V, function (v) { V = v; }, function (v) { return F(v, 3) + " V"; });
    el.append(LT.row(LT.field("Circuit", mSel), sl), h("div.lt-acts", LT.btn("Take a reading", function () {
      var I = V / req() * (1 + 0.004 * gauss(rnd)); pts.push([V, Math.round(I * 1e5) / 100]); draw();
    }, "primary"), LT.btn("Clear", function () { pts = []; draw(); }, "ghost")), out);
    function draw() {
      out.innerHTML = "";
      var f = fit(pts), Rc = req();
      out.append(LT.chart([{ name: "readings", pts: pts, dots: true, noline: true, cls: "s0" }].concat(f ? [{ name: "best line", pts: [[0, f.c], [Math.max.apply(null, pts.map(function (p) { return p[0]; })), f.c + f.m * Math.max.apply(null, pts.map(function (p) { return p[0]; }))]], cls: "s1" }] : []), { xl: "Vs (V)", yl: "I (mA)", xr: [0, mode === "series" ? 12 : 6], label: "Current against supply voltage" }),
        LT.table(["Vs (V)", "I (mA)", "Vs / I (Ω)"], pts.map(function (p) { return [F(p[0], 3), F(p[1], 4), F(p[0] / p[1] * 1000, 4)]; })),
        f && pts.length > 1 && f.m > 0 ? LT.stats([["Slope", F(f.m, 4) + " mA/V"], ["Req = 1000 / slope", F(1000 / f.m, 4) + " Ω"], ["From the resistor values", F(Rc, 4) + " Ω"], ["Difference", F(pct(1000 / f.m, Rc), 2) + " %"]]) : LT.note("Take at least two readings at different supply voltages to draw the line."));
    }
    draw();
  });

  /* ================= KCL at a node ================= */
  LT.register("kcl", function (el, cfg) {
    var Rs = cfg.Rs || 100, R = (cfg.R || [220, 330, 470]).slice(), V = cfg.V || 8, Ra = 0, which = 0, extra = 0, err = LT.err(), out = h("div");
    var sl = LT.slider("Supply Vs", 0, 12, 0.1, V, function (v) { V = v; draw(); }, function (v) { return F(v, 3) + " V"; });
    var ra = LT.slider("Ammeter resistance", 0, 20, 0.5, Ra, function (v) { Ra = v; draw(); }, function (v) { return F(v, 3) + " Ω"; });
    var wSel = LT.select([["0", "no ammeter"], ["1", "ammeter in branch 1"], ["2", "ammeter in branch 2"], ["3", "ammeter in branch 3"]], "0", function () { which = +this.value; draw(); }, "Ammeter");
    var ins = h("div.lt-row", num("Rs (Ω)", Rs, function () { Rs = parseFloat(this.value); draw(); }, { min: 0 }));
    R.forEach(function (r, i) { ins.appendChild(num("R" + (i + 1) + " (Ω)", r, function () { R[i] = parseFloat(this.value); draw(); }, { min: 0 })); });
    el.append(LT.row(sl), ins, LT.row(LT.field("Ammeter", wSel), ra, LT.btn("Add or remove a 1 kΩ branch", function () { extra = 1 - extra; draw(); })), err, out);
    function undisturbed(Rb, w) { var q = 1 / Rb.reduce(function (s, r) { return s + 1 / r; }, 0); return V * q / (Rs + q) / Rb[w - 1]; }
    function draw() {
      err.textContent = ""; out.innerHTML = "";
      var Rb = R.slice(); if (extra) Rb.push(1000);
      if (!(Rs >= 0) || Rb.some(function (r) { return !(r > 0); })) { err.textContent = "Resistances must be numbers above 0 (Rs may be 0)."; return; }
      var eff = Rb.map(function (r, i) { return which === i + 1 ? r + Ra : r; });
      var Req = 1 / eff.reduce(function (s, r) { return s + 1 / r; }, 0), VA = V * Req / (Rs + Req), Iin = V / (Rs + Req), I = eff.map(function (r) { return VA / r; });
      var sum = I.reduce(function (s, x) { return s + x; }, 0);
      var svg = svgBox(360, 170, "KCL circuit"); svg.style.maxWidth = "480px";
      battery(svg, 30, 85, "Vs"); line(svg, "M30,63 V20 H60"); box(svg, 60, 12, 50, 16, "Rs"); line(svg, "M110,20 H140");
      svg.appendChild(S("circle", { cx: 140, cy: 20, r: 4, class: "lt-led hi" })); txt(svg, 140, 12, "A");
      var nb = Rb.length, x0 = 160;
      line(svg, "M140,20 H" + (x0 + (nb - 1) * 55) + " M30,107 V150 H" + (x0 + (nb - 1) * 55));
      Rb.forEach(function (r, i) { var x = x0 + i * 55; line(svg, "M" + x + ",20 V150"); box(svg, x - 10, 60, 20, 44, ""); txt(svg, x + 24, 78, "R" + (i + 1), { st: "font-size:10px" }); txt(svg, x + 24, 92, F(I[i] * 1000, 3), { st: "font-size:10px", cls: "dim" }); });
      txt(svg, 90, 44, "Iin = " + F(Iin * 1000, 4) + " mA", { st: "font-size:11px" });
      out.append(svg,
        h("div.lt-out", ["1/Req = " + Rb.map(function (r, i) { return "1/" + F(eff[i], 4); }).join(" + ") + "  →  Req = " + F(Req, 5) + " Ω",
          "VA = Vs × Req/(Rs + Req) = " + F(V, 4) + " × " + F(Req, 5) + "/" + F(Rs + Req, 5) + " = " + F(VA, 4) + " V",
          "Iin = Vs/(Rs + Req) = " + F(Iin * 1000, 4) + " mA",
          I.map(function (x, i) { return "I" + (i + 1) + " = VA/R" + (i + 1) + " = " + F(x * 1000, 4) + " mA"; }).join("\n"),
          "KCL: Iin − ΣI = " + F(Iin * 1000, 4) + " − " + F(sum * 1000, 4) + " = " + F(Math.abs(Iin - sum) < 1e-12 ? 0 : (Iin - sum) * 1000, 3) + " mA"].join("\n")),
        LT.bars(I.map(function (x, i) { return ["I" + (i + 1), x * 1000, "b" + (i % 3 + 1)]; }).concat([["Iin", Iin * 1000, ""]]), { fmt: function (x) { return F(x, 4) + " mA"; } }),
        which ? h("p", { html: "With the ammeter (" + F(Ra, 3) + " Ω) in branch " + which + ", it reads <b>" + F(I[which - 1] * 1000, 4) + " mA</b>. Without it the branch carries " + F(undisturbed(Rb, which) * 1000, 4) + " mA. The meter's own resistance lowers the current it measures." }) : "",
        LT.note("The current into node A equals the total current out of it, whatever values you choose. A smaller branch resistance takes a bigger share."));
    }
    draw();
  });

  /* ================= KVL: single loop with two sources, divider, two-loop mesh ================= */
  LT.register("kvl", function (el, cfg) {
    var modes = cfg.modes || ["loop", "divider", "mesh"], mode = modes[0], body = h("div");
    var names = { loop: "Loop with two sources", divider: "Bench loop (voltage divider)", mesh: "Two loops (mesh analysis)" };
    var sel = LT.select(modes.map(function (m) { return [m, names[m]]; }), mode, function () { mode = this.value; draw(); }, "Circuit");
    el.append(modes.length > 1 ? LT.row(LT.field("Circuit", sel)) : "", body);
    var s = { V1: 20, V2: 30, Ra: 15, R1: 25, R2: 10, flip: 0, guess: "acw", Vs: 12, t: [0, 2.5, -1], m: [1000, 2000, 3000], Vm: 12 };
    function draw() {
      body.innerHTML = "";
      if (mode === "loop") loop(); else if (mode === "divider") divider(); else mesh();
    }
    function loop() {
      var err = LT.err(), out = h("div");
      body.append(LT.row(LT.slider("V1", 0, 40, 1, s.V1, function (v) { s.V1 = v; calc(); }, function (v) { return v + " V"; }), LT.slider("V2", 0, 40, 1, s.V2, function (v) { s.V2 = v; calc(); }, function (v) { return v + " V"; })),
        h("div.lt-row", num("15 Ω resistor", s.Ra, function () { s.Ra = parseFloat(this.value); calc(); }), num("R1 (Ω)", s.R1, function () { s.R1 = parseFloat(this.value); calc(); }), num("R2 (Ω)", s.R2, function () { s.R2 = parseFloat(this.value); calc(); })),
        LT.row(LT.btn("Turn V2 round", function () { s.flip = 1 - s.flip; calc(); }), LT.field("Guess the direction", LT.select([["acw", "anticlockwise"], ["cw", "clockwise"]], s.guess, function () { s.guess = this.value; calc(); }, "Direction"))), err, out);
      function calc() {
        err.textContent = ""; out.innerHTML = "";
        var Rt = s.Ra + s.R1 + s.R2;
        if (!(Rt > 0) || [s.Ra, s.R1, s.R2].some(function (r) { return !(r >= 0); })) { err.textContent = "Resistances must be numbers of 0 or more, with a total above 0."; return; }
        // anticlockwise positive: V2 pushes anticlockwise (unless flipped), V1 pushes clockwise
        var net = (s.flip ? -s.V2 : s.V2) - s.V1, Iacw = net / Rt, sign = s.guess === "acw" ? 1 : -1, I = Iacw * sign;
        var steps = [["through V1", -s.V1 * sign], ["through R2 (" + F(s.R2, 3) + " Ω)", -I * s.R2], ["through R1 (" + F(s.R1, 3) + " Ω)", -I * s.R1], ["through V2", (s.flip ? -s.V2 : s.V2) * sign], ["through the top resistor (" + F(s.Ra, 3) + " Ω)", -I * s.Ra]];
        if (sign < 0) steps.reverse();
        var svg = svgBox(320, 170, "Loop with two sources"); svg.style.maxWidth = "420px";
        line(svg, "M40,30 H280 V140 H40 Z"); box(svg, 130, 22, 50, 16, "15 Ω"); box(svg, 272, 60, 16, 50, ""); txt(svg, 300, 88, "R1"); box(svg, 140, 132, 50, 16, "R2");
        svg.appendChild(S("rect", { x: 28, y: 70, width: 24, height: 30, class: "ph-scr" })); txt(svg, 40, 90, "V1");
        svg.appendChild(S("rect", { x: 210, y: 18, width: 30, height: 24, class: "ph-scr" })); txt(svg, 225, 35, "V2" + (s.flip ? "↻" : ""));
        txt(svg, 160, 90, Math.abs(Iacw) < 1e-12 ? "I = 0" : "I = " + F(Math.abs(Iacw), 4) + " A " + (Iacw > 0 ? "anticlockwise" : "clockwise"), { st: "font-size:12px" });
        var player = LT.player({ frames: steps.length + 1, render: function (i) {
          var run = 0, list = steps.slice(0, i).map(function (st) { run += st[1]; return st[0] + ": " + (st[1] >= 0 ? "+" : "") + F(st[1], 4) + " V   (running total " + F(Math.abs(run) < 1e-9 ? 0 : run, 4) + " V)"; });
          tr.textContent = list.join("\n");
          ex.textContent = i === 0 ? "Walk round the loop in the " + (sign > 0 ? "anticlockwise" : "clockwise") + " direction you guessed. With your guess, KVL gives I = " + F(I, 4) + " A." + (I < 0 ? " The minus sign means the current really flows the other way." : "") : i === steps.length ? "Back at the start: the voltage changes add up to 0, as KVL says." : "A rise counts as +, a drop as −.";
        } });
        var tr = h("div.lt-out"), ex = h("div.lt-explain");
        out.append(svg, LT.stats([["Total R", F(Rt, 4) + " Ω"], ["Net EMF", F(Math.abs(net), 4) + " V"], ["I", F(Math.abs(Iacw), 4) + " A"], ["Drops", "15 Ω: " + F(Math.abs(Iacw * s.Ra), 3) + " V, R1: " + F(Math.abs(Iacw * s.R1), 3) + " V, R2: " + F(Math.abs(Iacw * s.R2), 3) + " V"]]), player.el, tr, ex);
        player.set(steps.length);
      }
      calc();
    }
    function divider() {
      var out = h("div");
      body.append(LT.row(LT.slider("Supply Vs", 0, 15, 0.5, s.Vs, function (v) { s.Vs = v; calc(); }, function (v) { return F(v, 3) + " V"; })),
        h("p.lt-note", "Real resistors are off by up to their tolerance. Move the sliders to set how far each one is from its nominal value."),
        LT.row(LT.slider("1 kΩ off by", -5, 5, 0.5, s.t[0], function (v) { s.t[0] = v; calc(); }, function (v) { return v + " %"; }), LT.slider("2 kΩ off by", -5, 5, 0.5, s.t[1], function (v) { s.t[1] = v; calc(); }, function (v) { return v + " %"; }), LT.slider("3 kΩ off by", -5, 5, 0.5, s.t[2], function (v) { s.t[2] = v; calc(); }, function (v) { return v + " %"; })), out);
      function calc() {
        out.innerHTML = "";
        var nom = [1000, 2000, 3000], act = nom.map(function (r, i) { return r * (1 + s.t[i] / 100); }), tot = act[0] + act[1] + act[2];
        var Vc = nom.map(function (r) { return s.Vs * r / 6000; }), Vm = act.map(function (r) { return s.Vs * r / tot; });
        var rows = nom.map(function (r, i) { return ["R" + (i + 1) + " = " + r / 1000 + " kΩ", F(Vc[i], 4), F(Vm[i], 4), s.Vs ? F(pct(Vm[i], Vc[i]), 3) + " %" : "0 %"]; });
        var sum = Vm[0] + Vm[1] + Vm[2];
        out.append(LT.table(["Resistor", "Calculated V", "'Measured' V", "% error"], rows),
          LT.stats([["Sum of drops", F(sum, 4) + " V"], ["Vs − ΣV", F(Math.abs(s.Vs - sum) < 1e-9 ? 0 : s.Vs - sum, 3) + " V"], ["R2/R1 from drops", s.Vs ? F(Vm[1] / Vm[0], 4) : "n/a"]]),
          h("p", "Each single drop carries the tolerance error of its resistor, but the drops always add up to the supply exactly. KVL is about the total, so it holds whatever the resistor values are."));
      }
      calc();
    }
    function mesh() {
      var err = LT.err(), out = h("div");
      body.append(LT.row(LT.slider("Vs", 0, 20, 0.5, s.Vm, function (v) { s.Vm = v; calc(); }, function (v) { return F(v, 3) + " V"; })),
        h("div.lt-row", num("R1 (Ω)", s.m[0], function () { s.m[0] = parseFloat(this.value); calc(); }), num("R2 (Ω)", s.m[1], function () { s.m[1] = parseFloat(this.value); calc(); }), num("R3 (Ω)", s.m[2], function () { s.m[2] = parseFloat(this.value); calc(); })), err, out);
      function calc() {
        err.textContent = ""; out.innerHTML = "";
        var R1 = s.m[0], R2 = s.m[1], R3 = s.m[2], Vs = s.Vm;
        if (!(R1 >= 0 && R2 > 0 && R3 > 0)) { err.textContent = "R2 and R3 must be above 0, and R1 must not be negative."; return; }
        var a = R1 + R2, b = -R2, c = -R2, d = R2 + R3, D = a * d - b * c, Ia = (Vs * d) / D, Ib = (-c * Vs) / D;
        var V1 = R1 * Ia, V2 = R2 * (Ia - Ib), V3 = R3 * Ib;
        var z = function (x) { return F(Math.abs(x) < 1e-9 ? 0 : x, 3); };
        var svg = svgBox(330, 150, "Two-loop circuit"); svg.style.maxWidth = "440px";
        battery(svg, 30, 75, "Vs"); line(svg, "M30,53 V20 H300 V130 H30 V97"); box(svg, 80, 12, 50, 16, "R1"); line(svg, "M180,20 V130"); box(svg, 172, 50, 16, 50, ""); txt(svg, 200, 78, "R2"); box(svg, 292, 50, 16, 50, ""); txt(svg, 280, 78, "R3", { a: "end" });
        txt(svg, 110, 80, "Ia ↻"); txt(svg, 240, 105, "Ib ↻");
        out.append(svg, h("div.lt-out", [
          "Loop 1: Vs − R1·Ia − R2·(Ia − Ib) = 0  →  " + F(a, 5) + "·Ia − " + F(R2, 5) + "·Ib = " + F(Vs, 4),
          "Loop 2: −R2·(Ib − Ia) − R3·Ib = 0     →  −" + F(R2, 5) + "·Ia + " + F(d, 5) + "·Ib = 0",
          "Solve: Ia = " + F(Ia * 1000, 5) + " mA, Ib = " + F(Ib * 1000, 5) + " mA",
          "I(R1) = " + F(Ia * 1000, 5) + " mA, I(R2) = " + F((Ia - Ib) * 1000, 5) + " mA, I(R3) = " + F(Ib * 1000, 5) + " mA",
          "V1 = " + F(V1, 4) + " V, V2 = " + F(V2, 4) + " V, V3 = " + F(V3, 4) + " V"].join("\n")),
          LT.table(["Check", "Sum"], [["Loop 1: Vs − V1 − V2", z(Vs - V1 - V2) + " V"], ["Loop 2: V2 − V3", z(V2 - V3) + " V"], ["Outer loop: Vs − V1 − V3", z(Vs - V1 - V3) + " V"], ["KCL: I(R1) − I(R2) − I(R3)", z((Ia - (Ia - Ib) - Ib) * 1000) + " mA"]]),
          LT.note("R2 and R3 are in parallel, so they always have the same voltage (loop 2). Every loop sums to zero."));
      }
      calc();
    }
    draw();
  });

  /* ================= neon flash lamp (RC relaxation) ================= */
  LT.register("neon", function (el, cfg) {
    var mode = cfg.mode || "sim", p = { V0: 150, Vs: 95, Vq: 75, C: 0.5, R: 2 }, body = h("div");
    el.append(body);
    if (mode === "sim") sim(); else graph();
    function period(q) { return q.C * q.R * Math.log((q.V0 - q.Vq) / (q.V0 - q.Vs)); }
    function sim() {
      var out = h("div"), lampS = svgBox(80, 80, "Neon lamp"), bulb = S("circle", { cx: 40, cy: 40, r: 26, class: "ph-lamp" });
      lampS.style.maxWidth = "80px"; lampS.appendChild(bulb); txt(lampS, 40, 44, "Ne");
      body.append(LT.row(LT.slider("Supply V0", 50, 250, 5, p.V0, function (v) { p.V0 = v; calc(); }, function (v) { return v + " V"; }), LT.slider("Striking Vs", 60, 110, 1, p.Vs, function (v) { p.Vs = v; calc(); }, function (v) { return v + " V"; })),
        LT.row(LT.slider("Quenching Vq", 40, 100, 1, p.Vq, function (v) { p.Vq = v; calc(); }, function (v) { return v + " V"; }), LT.slider("C", 0.1, 2, 0.1, p.C, function (v) { p.C = v; calc(); }, function (v) { return F(v, 2) + " µF"; })),
        LT.row(LT.slider("R", 0.5, 10, 0.1, p.R, function (v) { p.R = v; calc(); }, function (v) { return F(v, 3) + " MΩ"; })),
        h("div.lt-split", h("div", out), h("div", lampS, h("p.lt-note", "The lamp flashes at the computed period (shown at real speed up to 5 s)."))));
      var T = 0, t0 = now();
      animate(bulb, function () { if (!(T > 0)) { bulb.setAttribute("class", "ph-lamp"); return; } var ph = ((now() - t0) / 1000) % Math.min(T, 5); bulb.setAttribute("class", "ph-lamp" + (ph < 0.06 ? " on" : "")); });
      function calc() {
        out.innerHTML = "";
        if (p.Vq >= p.Vs) { T = 0; out.appendChild(h("p.lt-errmsg", "The quenching voltage must be below the striking voltage, or the lamp cannot switch on and off.")); return; }
        if (p.V0 <= p.Vs) { T = 0; out.appendChild(h("p.lt-errmsg", "V0 is not above the striking voltage, so the capacitor charges towards V0 and stops: the lamp never flashes.")); return; }
        T = period(p);
        var RC = p.R * p.C, t1 = RC * Math.log(p.V0 / (p.V0 - p.Vs)), pts = [], t = 0, v = 0, dt = (t1 + 3 * T) / 400;
        for (var k = 0; k <= 400; k++) {
          t = k * dt;
          if (t <= t1) v = p.V0 * (1 - Math.exp(-t / RC));
          else { var tc = (t - t1) % T; v = p.V0 - (p.V0 - p.Vq) * Math.exp(-tc / RC); }
          pts.push([t, v]);
        }
        out.append(LT.chart([{ name: "capacitor V", pts: pts, cls: "s0" }, { name: "Vs", pts: [[0, p.Vs], [t1 + 3 * T, p.Vs]], cls: "s1" }, { name: "Vq", pts: [[0, p.Vq], [t1 + 3 * T, p.Vq]], cls: "s2" }], { xl: "time (s)", yl: "V (V)", yr: [0, p.V0 * 1.05], label: "Capacitor voltage" }),
          LT.stats([["CR", F(RC, 4) + " s"], ["First flash t1", F(t1, 4) + " s"], ["Period T", F(T, 4) + " s"], ["Flashes per minute", F(60 / T, 4)], ["Slope T/R", F(p.C * Math.log((p.V0 - p.Vq) / (p.V0 - p.Vs)), 4) + " s/MΩ"]]),
          h("div.lt-out", "T = CR ln((V0 − Vq)/(V0 − Vs)) = " + F(p.C, 3) + " × " + F(p.R, 3) + " × ln(" + F(p.V0 - p.Vq, 4) + "/" + F(p.V0 - p.Vs, 4) + ") = " + F(T, 4) + " s"));
      }
      calc();
    }
    function graph() {
      var rnd = LT.rng(cfg.seed || 11), unknown = 1.5 + Math.round(rnd() * 30) / 10, rows = {}, out = h("div"), ans = h("div"), inp = LT.input("", { type: "number", label: "Your R (MΩ)" });
      var known = [1, 2, 3, 4, 5];
      body.append(h("p.lt-note", "C = 0.5 µF, V0 = 150 V, Vs = 95 V, Vq = 75 V. Time 20 flashes for each known resistor, then for the unknown one."),
        h("div.lt-acts", known.map(function (r) { return LT.btn("Time R = " + r + " MΩ", function () { timeIt(r); }); }), LT.btn("Time the unknown", function () { timeIt("X"); }, "primary")), out,
        LT.row(LT.field("Unknown R from your line (MΩ)", inp), LT.btn("Check", check, "primary")), ans);
      function timeIt(r) {
        var R = r === "X" ? unknown : r, t20 = 20 * period({ V0: 150, Vs: 95, Vq: 75, C: 0.5, R: R }) + 0.12 * gauss(rnd);
        (rows[r] = rows[r] || []).push(Math.round(t20 * 100) / 100); draw();
      }
      function draw() {
        out.innerHTML = "";
        var pts = [], trs = [];
        known.forEach(function (r) { if (!rows[r]) return; var m = rows[r].reduce(function (s, x) { return s + x; }, 0) / rows[r].length; pts.push([r, m / 20]); trs.push([r, rows[r].join(", "), F(m, 4), F(m / 20, 4)]); });
        var f = fit(pts), xm = rows.X ? rows.X.reduce(function (s, x) { return s + x; }, 0) / rows.X.length / 20 : null;
        if (rows.X) trs.push(["unknown", rows.X.join(", "), F(xm * 20, 4), F(xm, 4)]);
        out.append(LT.table(["R (MΩ)", "t for 20 flashes (s)", "mean t (s)", "T (s)"], trs),
          LT.chart([{ name: "known R", pts: pts, dots: true, noline: true, cls: "s0" }].concat(f ? [{ name: "best line", pts: [[0, f.c], [6, f.c + 6 * f.m]], cls: "s1" }] : []), { xl: "R (MΩ)", yl: "T (s)", xr: [0, 6], yr: [0, 1.2], label: "Period against resistance", marks: xm && f ? [(xm - f.c) / f.m] : null }),
          f ? LT.stats([["Slope", F(f.m, 4) + " s/MΩ"], ["Intercept", F(f.c, 3) + " s"], ["Theory slope", F(0.5 * Math.log(75 / 55), 4) + " s/MΩ"]]) : LT.note("Time at least two known resistors to draw the line."));
      }
      function check() {
        var g = parseFloat(inp.value); ans.innerHTML = "";
        if (!isFinite(g)) { ans.appendChild(h("p.lt-errmsg", "Type a number first.")); return; }
        if (!rows.X) { ans.appendChild(h("p.lt-errmsg", "Time the unknown resistor first.")); return; }
        var e = pct(g, unknown);
        ans.appendChild(h("p", { html: Math.abs(e) <= 5 ? "<b class='lt-good'>Good.</b> The unknown is " + F(unknown, 3) + " MΩ, so you are " + F(e, 2) + " % off." : "<b class='lt-badc'>Not yet.</b> Read across from your mean T to the line: R = (T − intercept)/slope." }));
      }
      draw();
    }
  });

  /* ================= Melde's experiment ================= */
  LT.register("melde", function (el, cfg) {
    var p = { M: 32, L: 78, m: 0.00052, f: 50, arr: "trans", strip: "pol" }, trials = [], out = h("div"), tbl = h("div");
    var svg = svgBox(360, 140, "Vibrating thread"); svg.style.maxWidth = "520px";
    var path = S("path", { class: "ph-str" }), env = S("path", { class: "lt-wire", style: "stroke-dasharray:3 4" });
    svg.append(S("rect", { x: 6, y: 50, width: 14, height: 40, class: "ph-body" }), S("circle", { cx: 330, cy: 70, r: 12, class: "ph-body" }), S("line", { x1: 342, x2: 342, y1: 70, y2: 128, class: "lt-wire" }), S("rect", { x: 330, y: 118, width: 24, height: 14, class: "ph-body" }), env, path);
    txt(svg, 13, 104, "strip", { st: "font-size:10px" }); txt(svg, 330, 44, "pulley", { st: "font-size:10px" });
    el.append(LT.row(LT.slider("Load M (pan + masses)", 1, 60, 0.1, p.M, function (v) { p.M = v; calc(); }, function (v) { return F(v, 3) + " g"; }), LT.slider("Length L", 40, 120, 0.5, p.L, function (v) { p.L = v; calc(); }, function (v) { return F(v, 3) + " cm"; })),
      LT.row(LT.field("Arrangement", LT.select([["trans", "transverse (strip moves across the thread)"], ["long", "longitudinal (strip moves along the thread)"]], p.arr, function () { p.arr = this.value; calc(); }, "Arrangement")),
        LT.field("Strip", LT.select([["pol", "polarised strip: vibrates at f"], ["iron", "soft iron strip: vibrates at 2f"]], p.strip, function () { p.strip = this.value; calc(); }, "Strip")),
        num("m (g/cm)", p.m, function () { p.m = parseFloat(this.value); calc(); })),
      svg, out, h("div.lt-acts", LT.btn("Record this trial", function () { if (st.p) { trials.push({ M: p.M, L: p.L, pl: st.p, f: st.fcalc, k: (p.arr === "trans" ? 1 : 2) / (p.strip === "pol" ? 1 : 2) }); showT(); } else { var ex = out.querySelector(".lt-explain"); if (ex) ex.textContent = "No steady loops: adjust the load until the loops are clear before you record."; } }, "primary"), LT.btn("Clear trials", function () { trials = []; showT(); }, "ghost")), tbl);
    var st = { p: 0, amp: 0, pe: 1, fcalc: 0 };
    function calc() {
      out.innerHTML = "";
      if (!(p.m > 0)) { out.appendChild(h("p.lt-errmsg", "m must be a positive number (grams per centimetre).")); st.p = 0; return; }
      var fs = p.f * (p.strip === "pol" ? 1 : 2), ft = p.arr === "trans" ? fs : fs / 2, T = p.M * 981, v = Math.sqrt(T / p.m);
      var pe = 2 * p.L * ft / v, pn = Math.max(1, Math.round(pe)), d = pe - pn;
      st.pe = pe; st.amp = 1 / (1 + Math.pow(d / 0.05, 2)); st.p = Math.abs(d) < 0.08 ? pn : 0; st.fcalc = st.p ? (st.p / (2 * p.L)) * v : 0;
      var Mres = 4 * p.m * p.L * p.L * ft * ft / (pn * pn) / 981;
      out.append(LT.stats([["Tension T = M × 981", F(T, 5) + " dyn"], ["Wave speed √(T/m)", F(v / 100, 4) + " m/s"], ["Thread vibrates at", F(ft, 3) + " Hz"], ["Loops that would fit", F(pe, 3)]]),
        h("div.lt-explain", st.p ? "Steady standing wave with " + st.p + " loop" + (st.p > 1 ? "s" : "") + ". Loop length ℓ = L/p = " + F(p.L / st.p, 4) + " cm, so f = (1/2ℓ)√(T/m) = " + F(st.fcalc, 4) + " Hz." : "The thread only shakes a little: " + F(pe, 3) + " half waves do not fit exactly. For " + pn + " loop" + (pn > 1 ? "s" : "") + " set the load to about " + F(Mres, 3) + " g."));
    }
    function showT() {
      tbl.innerHTML = "";
      if (!trials.length) return;
      var mean = trials.reduce(function (s, t) { return s + t.f; }, 0) / trials.length, mains = trials.reduce(function (s, t) { return s + t.f * t.k; }, 0) / trials.length;
      tbl.append(LT.table(["Trial", "M (g)", "L (cm)", "p", "ℓ (cm)", "f (Hz)"], trials.map(function (t, i) { return [i + 1, F(t.M, 3), F(t.L, 3), t.pl, F(t.L / t.pl, 4), F(t.f, 4)]; })),
        LT.stats([["Mean thread frequency", F(mean, 4) + " Hz"], ["Mains frequency", F(mains, 4) + " Hz"], ["Error from 50 Hz", F(pct(mains, 50), 2) + " %"]]));
    }
    var t0 = now();
    animate(path, function () {
      var t = (now() - t0) / 1000, pe = Math.max(st.pe, 0.3), A = 6 + 34 * st.amp, x0 = 20, x1 = 318, k = Math.PI * pe, d = "", e = "";
      for (var i = 0; i <= 120; i++) {
        var x = i / 120, yv = Math.sin(k * x) * Math.cos(2 * Math.PI * 1.2 * t) * (st.p ? A : A * 0.4), ye = Math.abs(Math.sin(k * x)) * (st.p ? A : A * 0.4);
        d += (i ? " L" : "M") + (x0 + x * (x1 - x0)).toFixed(1) + "," + (70 - yv).toFixed(1);
        e += (i ? " L" : "M") + (x0 + x * (x1 - x0)).toFixed(1) + "," + (70 - ye).toFixed(1);
      }
      path.setAttribute("d", d); env.setAttribute("d", e);
    });
    calc();
  });

  /* ================= diode curves and load line ================= */
  var VT0 = 0.025852;
  LT.register("diode", function (el, cfg) {
    var mode = cfg.mode || "pn", p = { le: Math.log10(3e-9), n: 1.86, T: 300, V: 0.7, Vz: 5.1, rz: 7, Vsup: 5, R: 470, scale: "lin" }, out = h("div");
    function I0() { return Math.pow(10, p.le); }
    function vt() { return VT0 * p.T / 300; }
    function cur(V) {
      var i = I0() * (Math.exp(Math.min(V / (p.n * vt()), 300)) - 1);
      if (mode === "zener" && V < -p.Vz) i -= (-V - p.Vz) / p.rz;
      return i;
    }
    if (mode === "zener") { p.le = -12; p.n = 1.5; p.V = -5.5; }
    var ctr = [];
    ctr.push(LT.slider("Saturation current I0 (log10 A)", -14, -6, 0.1, p.le, function (v) { p.le = v; draw(); }, function (v) { return F(Math.pow(10, v), 2) + " A"; }));
    ctr.push(LT.slider("Ideality factor n", 1, 2, 0.01, p.n, function (v) { p.n = v; draw(); }));
    ctr.push(LT.slider("Temperature", 250, 400, 5, p.T, function (v) { p.T = v; draw(); }, function (v) { return v + " K"; }));
    if (mode === "zener") { ctr.push(LT.slider("Zener voltage Vz", 2.4, 12, 0.1, p.Vz, function (v) { p.Vz = v; draw(); }, function (v) { return F(v, 3) + " V"; })); ctr.push(LT.slider("Zener resistance rz", 1, 30, 1, p.rz, function (v) { p.rz = v; draw(); }, function (v) { return v + " Ω"; })) }
    if (mode === "load") { ctr.push(LT.slider("Supply", 0, 10, 0.1, p.Vsup, function (v) { p.Vsup = v; draw(); }, function (v) { return F(v, 3) + " V"; })); ctr.push(LT.slider("Series R", 100, 2000, 10, p.R, function (v) { p.R = v; draw(); }, function (v) { return v + " Ω"; })); }
    else ctr.push(LT.slider("Cursor V", mode === "zener" ? -12 : -5, 0.85, 0.01, p.V, function (v) { p.V = v; draw(); }, function (v) { return F(v, 3) + " V"; }));
    if (mode === "pn") ctr.push(LT.field("Scale", LT.select([["lin", "I against V"], ["log", "ln I against V (forward)"]], "lin", function () { p.scale = this.value; draw(); }, "Scale")));
    el.append(h("div", ctr.map(function (c) { return LT.row(c); })), out);
    function draw() {
      out.innerHTML = "";
      var pts = [], lo = mode === "zener" ? Math.min(-(p.Vz + 1), p.V) : mode === "pn" ? Math.min(-1, p.V) : 0, hi = 0.9;
      if (mode === "pn" && p.scale === "log") {
        for (var v = 0.3; v <= 0.85; v += 0.01) { var ii = cur(v) * 1000; if (ii > 0.001) pts.push([v, Math.log(ii)]); }
        out.append(LT.chart([{ name: "ln I (I in mA)", pts: pts, cls: "s0" }], { xl: "V (V)", yl: "ln I", label: "ln I against V" }),
          LT.stats([["Slope = 1/(n VT)", F(1 / (p.n * vt()), 4) + " per volt"], ["VT = kT/q", F(vt() * 1000, 4) + " mV"]]), LT.note("Above the knee the line is straight. Its slope gives n and its intercept gives I0."));
        return;
      }
      for (v = lo; v <= hi + 1e-9; v += (hi - lo) / 300) { var c = cur(v) * 1000; if (c < 40 && c > -40) pts.push([v, c]); }
      var series = [{ name: "diode", pts: pts, cls: "s0" }], marks = null, info;
      if (mode === "load") {
        var a = 0, b = Math.min(p.Vsup, 1.2);
        for (var k = 0; k < 80; k++) { var m = (a + b) / 2; if (cur(m) * p.R + m > p.Vsup) b = m; else a = m; }
        var Vd = (a + b) / 2, Id = (p.Vsup - Vd) / p.R;
        series.push({ name: "load line", pts: [[0, p.Vsup / p.R * 1000], [Math.min(p.Vsup, hi), (p.Vsup - Math.min(p.Vsup, hi)) / p.R * 1000]], cls: "s1" });
        series.push({ name: "", pts: [[Vd, Id * 1000]], dots: true, noline: true, cls: "s2", r: 6 });
        info = LT.stats([["Operating point", F(Vd, 4) + " V, " + F(Id * 1000, 4) + " mA"], ["Drop across R", F(p.Vsup - Vd, 4) + " V"], ["Diode power", F(Vd * Id * 1000, 4) + " mW"], ["rd = nVT/I", Id > 1e-9 ? F(p.n * vt() / Id, 4) + " Ω" : "very large"]]);
      } else {
        var Ic = cur(p.V);
        marks = [p.V];
        series.push({ name: "", pts: [[p.V, LT.clamp(Ic * 1000, -40, 40)]], dots: true, noline: true, cls: "s1", r: 5 });
        var rd = Ic > 1e-9 ? p.n * vt() / Ic : (mode === "zener" && p.V < -p.Vz ? p.rz : Infinity);
        info = LT.stats([["At V = " + F(p.V, 3) + " V", "I = " + (Math.abs(Ic) < 1e-6 ? F(Ic * 1e9, 3) + " nA" : F(Ic * 1000, 4) + " mA")], ["Dynamic r", isFinite(rd) ? F(rd, 4) + " Ω" : "very large"], ["Static V/I", Math.abs(Ic) > 1e-12 ? F(p.V / Ic, 3) + " Ω" : "very large"], ["Region", p.V > 0.5 ? "forward, conducting" : p.V >= 0 ? "forward, below the knee" : mode === "zener" && p.V < -p.Vz ? "reverse breakdown" : "reverse, tiny leakage"]]);
      }
      out.append(LT.chart(series, { xl: "V (V)", yl: "I (mA)", label: "Current against voltage", marks: marks }), info,
        LT.note(mode === "load" ? "The operating point is where the diode curve meets the load line I = (Vsupply − V)/R. Raise the supply: the current grows a lot but the diode voltage hardly moves." : mode === "zener" ? "Past −Vz the current is set by the external circuit and the voltage stays near Vz. A smaller rz makes the curve steeper." : "I = I0(e^(V/nVT) − 1). Raising the temperature or I0 moves the knee to a lower voltage."));
    }
    draw();
  });

  /* ================= Zener regulator ================= */
  LT.register("zreg", function (el, cfg) {
    var p = { Vin: 9, Rs: 220, RL: 1000, Vz: 5.1, rz: 7, Pmax: 1000 }, out = h("div");
    el.append(LT.row(LT.slider("Vin", 0, 15, 0.1, p.Vin, function (v) { p.Vin = v; draw(); }, function (v) { return F(v, 3) + " V"; }), LT.slider("Rs", 50, 1000, 10, p.Rs, function (v) { p.Rs = v; draw(); }, function (v) { return v + " Ω"; })),
      LT.row(LT.slider("Load RL", 100, 5000, 50, p.RL, function (v) { p.RL = v; draw(); }, function (v) { return v + " Ω"; }), LT.slider("Vz", 2.4, 12, 0.1, p.Vz, function (v) { p.Vz = v; draw(); }, function (v) { return F(v, 3) + " V"; })), out);
    function solve(Vin) {
      var open = Vin * p.RL / (p.Rs + p.RL);
      if (open <= p.Vz) return { Vo: open, Iz: 0 };
      var Vo = (Vin / p.Rs + p.Vz / p.rz) / (1 / p.Rs + 1 / p.rz + 1 / p.RL);
      return { Vo: Vo, Iz: (Vo - p.Vz) / p.rz };
    }
    function draw() {
      out.innerHTML = "";
      var s = solve(p.Vin), Is = (p.Vin - s.Vo) / p.Rs, IL = s.Vo / p.RL, P = s.Vo * s.Iz * 1000, pts = [];
      for (var v = 0; v <= 15.001; v += 0.1) pts.push([v, solve(v).Vo]);
      var state = s.Iz < 0.001 ? (s.Iz <= 0 ? "Not regulating: the Zener is off and Vout is just a voltage divider." : "On the edge: Iz is under 1 mA, so the Zener is only just in breakdown.") : P > p.Pmax ? "Too much power in the Zener (over 1 W): raise Rs." : "Regulating: the Zener takes the extra current and holds Vout near Vz.";
      out.append(LT.chart([{ name: "Vout", pts: pts, cls: "s0" }, { name: "", pts: [[p.Vin, s.Vo]], dots: true, noline: true, cls: "s1", r: 5 }], { xl: "Vin (V)", yl: "Vout (V)", marks: [p.Vin], label: "Output against input" }),
        LT.stats([["Vout", F(s.Vo, 4) + " V"], ["Is = (Vin − Vout)/Rs", F(Is * 1000, 4) + " mA"], ["IL = Vout/RL", F(IL * 1000, 4) + " mA"], ["Iz = Is − IL", F(s.Iz * 1000, 4) + " mA"], ["Zener power", F(P, 4) + " mW"]]),
        h("div.lt-explain", state),
        LT.note("Model: the Zener is a " + F(p.Vz, 3) + " V source with rz = " + p.rz + " Ω once it conducts. The flat part of the graph has slope about rz/(Rs + rz) = " + F(p.rz / (p.Rs + p.rz), 3) + "."));
    }
    draw();
  });

  /* ================= BJT: mode from voltages, CE circuit, diode test ================= */
  LT.register("bjt", function (el, cfg) {
    var mode = cfg.mode || "volts", body = h("div");
    el.append(body);
    if (mode === "volts") volts(); else circuit();
    function volts() {
      var presets = cfg.presets || [["NPN, VCC = 5 V (lab)", "NPN", 0.72, 0.15, 0], ["NPN active", "NPN", 0.7, 6, 0], ["NPN cutoff", "NPN", 0.2, 9, 0], ["PNP active", "PNP", 4.3, 1, 5], ["PNP saturation", "PNP", 4.3, 4.85, 5]];
      var q = { t: presets[0][1], VB: presets[0][2], VC: presets[0][3], VE: presets[0][4] }, out = h("div");
      var fB = num("VB (V)", q.VB, calc), fC = num("VC (V)", q.VC, calc), fE = num("VE (V)", q.VE, calc), tSel = LT.select(["NPN", "PNP"], q.t, calc, "Type");
      body.append(LT.row(LT.field("Example", LT.select(presets.map(function (x, i) { return [i, x[0]]; }), 0, function () { var x = presets[+this.value]; tSel.value = x[1]; fB.querySelector("input").value = x[2]; fC.querySelector("input").value = x[3]; fE.querySelector("input").value = x[4]; calc(); }, "Example")), LT.field("Type", tSel)), h("div.lt-row", fB, fC, fE), out);
      function calc() {
        out.innerHTML = "";
        var B = val(fB), C = val(fC), E = val(fE), npn = tSel.value === "NPN";
        if (![B, C, E].every(isFinite)) { out.appendChild(h("p.lt-errmsg", "Type all three voltages, measured against ground.")); return; }
        var sg = npn ? 1 : -1, vbe = (B - E) * sg, vbc = (B - C) * sg, beF = vbe >= 0.5, bcF = vbc >= 0.4;
        var m = beF && !bcF ? "Active (amplifier)" : beF && bcF ? "Saturation (switch on)" : !beF && !bcF ? "Cutoff (switch off)" : "Inverse active (rare)";
        out.append(LT.table(["Junction", "Voltage", "Bias"], [["Base-emitter", "VBE = " + F(B - E, 3) + " V", beF ? "forward" : "reverse or off"], ["Base-collector", "VBC = " + F(B - C, 3) + " V", bcF ? "forward" : "reverse"]]),
          LT.stats([["VCE", F(C - E, 3) + " V"], ["Mode", m]]),
          h("div.lt-explain", (npn ? "NPN: the base must be about 0.7 V above the emitter to conduct. " : "PNP: the base must be about 0.7 V below the emitter to conduct. ") + (m.indexOf("Active") === 0 ? "BE forward and BC reverse: the transistor amplifies, IC = β IB." : m.indexOf("Saturation") === 0 ? "Both junctions are forward biased and |VCE| is only about 0.2 V: fully on." : m.indexOf("Cutoff") === 0 ? "The base-emitter junction is not forward biased, so almost no current flows." : "Collector and emitter have swapped roles, which gives a very low gain.")));
      }
      calc();
    }
    function circuit() {
      var p = { VCC: 5, VBB: 0, RB: 100, RC: 2, beta: 100 }, out = h("div");
      body.append(LT.row(LT.slider("VCC", 0, 15, 0.5, p.VCC, function (v) { p.VCC = v; calc(); }, function (v) { return F(v, 3) + " V"; }), LT.slider("Separate VBB (0 = RB to VCC)", 0, 5, 0.1, p.VBB, function (v) { p.VBB = v; calc(); }, function (v) { return v ? F(v, 3) + " V" : "use VCC"; })),
        LT.row(LT.slider("RB", 10, 1000, 10, p.RB, function (v) { p.RB = v; calc(); }, function (v) { return v + " kΩ"; }), LT.slider("RC", 0.5, 10, 0.1, p.RC, function (v) { p.RC = v; calc(); }, function (v) { return F(v, 3) + " kΩ"; })),
        LT.row(LT.slider("β", 20, 400, 5, p.beta, function (v) { p.beta = v; calc(); })), out);
      function model(VCC) {
        var VBB = p.VBB || VCC;
        if (VBB <= 0.7 || VCC <= 0) return { m: "Cutoff", IB: 0, IC: 0, VCE: VCC };
        var IB = (VBB - 0.7) / p.RB, act = p.beta * IB, sat = Math.max(0, (VCC - 0.2) / p.RC);
        return act < sat ? { m: "Active", IB: IB, IC: act, VCE: VCC - act * p.RC, act: act, sat: sat } : { m: "Saturation", IB: IB, IC: sat, VCE: 0.2, act: act, sat: sat };
      }
      function calc() {
        out.innerHTML = "";
        var r = model(p.VCC), pts = [];
        for (var v = 0; v <= 15.001; v += 0.25) pts.push([v, model(v).IC]);
        out.append(LT.stats([["Mode", r.m], ["IB", F(r.IB * 1000, 4) + " µA"], ["IC", F(r.IC, 4) + " mA"], ["VCE", F(r.VCE, 3) + " V"]]),
          h("div.lt-explain", r.m === "Cutoff" ? "The base drive is not above 0.7 V, so the transistor is off." : "β IB = " + F(r.act, 4) + " mA and the collector circuit allows at most IC(sat) = (VCC − 0.2)/RC = " + F(r.sat, 4) + " mA. " + (r.m === "Active" ? "β IB is smaller, so the transistor is active and IC = β IB." : "β IB is bigger, so IC is capped at IC(sat): saturated. Forced β = IC/IB = " + F(r.IC / r.IB, 3) + ".")),
          LT.chart([{ name: "IC (mA)", pts: pts, cls: "s0" }, { name: "", pts: [[p.VCC, r.IC]], dots: true, noline: true, cls: "s1", r: 5 }], { xl: "VCC (V)", yl: "IC (mA)", marks: [p.VCC], label: "Collector current against VCC" }),
          LT.note("Model: VBE(on) = 0.7 V, VCE(sat) = 0.2 V. With RB returned to VCC, saturation needs β RC/RB above 1, about RB below β RC."));
      }
      calc();
    }
  });

  LT.register("dtest", function (el, cfg) {
    var rnd = LT.rng(Date.now() & 0xffff), tr, log, red = "1", black = "2", out = h("div"), res = h("div");
    var rS = LT.select(["1", "2", "3"], red, function () { red = this.value; }, "Red lead"), bS = LT.select(["1", "2", "3"], black, function () { black = this.value; }, "Black lead");
    var gB = LT.select(["1", "2", "3"], "1", null, "Base"), gE = LT.select(["1", "2", "3"], "1", null, "Emitter"), gT = LT.select(["NPN", "PNP"], "NPN", null, "Type");
    el.append(h("p.lt-note", "A transistor with pins 1, 2 and 3 is on the bench. The multimeter is on diode test."),
      LT.row(LT.field("Red (+) on pin", rS), LT.field("Black (−) on pin", bS), LT.btn("Measure", measure, "primary"), LT.btn("New transistor", fresh, "ghost")), out,
      h("h4", "Your answer"), LT.row(LT.field("Base is pin", gB), LT.field("Emitter is pin", gE), LT.field("Type", gT), LT.btn("Check", check, "primary")), res);
    function fresh() {
      var pins = LT.shuffle(["B", "C", "E"], rnd); tr = { npn: rnd() < 0.5, pin: { 1: pins[0], 2: pins[1], 3: pins[2] } }; log = []; out.innerHTML = ""; res.innerHTML = "";
      out.appendChild(LT.note("No readings yet."));
    }
    function reading(r, b) {
      if (r === b) return null;
      var R = tr.pin[r], B = tr.pin[b], v = "OL";
      if (tr.npn && R === "B" && B !== "B") v = B === "E" ? "0.68 V" : "0.66 V";
      if (!tr.npn && B === "B" && R !== "B") v = R === "E" ? "0.67 V" : "0.65 V";
      return v;
    }
    function measure() {
      var v = reading(red, black);
      if (!v) { out.innerHTML = ""; out.appendChild(h("p.lt-errmsg", "Put the two leads on different pins.")); return; }
      log.push(["red on " + red, "black on " + black, v]);
      out.innerHTML = ""; out.appendChild(LT.table(["Red (+)", "Black (−)", "Reading"], log));
    }
    function check() {
      var b = tr.pin[gB.value] === "B", e = tr.pin[gE.value] === "E", t = (gT.value === "NPN") === tr.npn;
      var bp = Object.keys(tr.pin).filter(function (k) { return tr.pin[k] === "B"; })[0], ep = Object.keys(tr.pin).filter(function (k) { return tr.pin[k] === "E"; })[0];
      res.innerHTML = "";
      res.appendChild(h("p", { html: b && e && t ? "<b class='lt-good'>All correct.</b> " : "<b class='lt-badc'>Not quite.</b> " + (log.length < 4 ? "Take more readings: try every pair both ways. " : "") + "The answer: base pin " + bp + ", emitter pin " + ep + ", " + (tr.npn ? "NPN" : "PNP") + ". The base conducts to both other pins; with the red lead on it the transistor is NPN. The emitter junction reads slightly higher." }));
    }
    fresh();
  });
  /* ================= logic gates for the physics lab (TTL levels) ================= */
  var GOP = { AND: function (a, b) { return a & b; }, OR: function (a, b) { return a | b; }, NOT: function (a) { return 1 - a; }, NAND: function (a, b) { return 1 - (a & b); }, NOR: function (a, b) { return 1 - (a | b); } };
  var PINS = { AND: "7408: inputs on pins 1 and 2, output on pin 3", OR: "7432: inputs on pins 1 and 2, output on pin 3", NOT: "7404: input on pin 1, output on pin 2", NAND: "7400: inputs on pins 1 and 2, output on pin 3", NOR: "7402: output on pin 1, inputs on pins 2 and 3" };
  var BUILD = {
    NAND: { NOT: [["G1", ["A", "A"], "A'"]], AND: [["G1", ["A", "B"], "(AB)'"], ["G2", ["G1", "G1"], "AB"]], OR: [["G1", ["A", "A"], "A'"], ["G2", ["B", "B"], "B'"], ["G3", ["G1", "G2"], "A + B"]] },
    NOR: { NOT: [["G1", ["A", "A"], "A'"]], OR: [["G1", ["A", "B"], "(A + B)'"], ["G2", ["G1", "G1"], "A + B"]], AND: [["G1", ["A", "A"], "A'"], ["G2", ["B", "B"], "B'"], ["G3", ["G1", "G2"], "AB"]] }
  };
  LT.register("pgates", function (el, cfg) {
    var mode = cfg.mode || "gates", g = "AND", base = "NAND", tgt = "OR", A = 0, B = 0, body = h("div");
    el.append(body); draw();
    function draw() {
      body.innerHTML = "";
      var sws = h("div.lt-acts", sw("A", A, function (v) { A = v; draw(); }), g === "NOT" && mode === "gates" || (mode === "univ" && tgt === "NOT") ? "" : sw("B", B, function (v) { B = v; draw(); }));
      if (mode === "gates") {
        var y = GOP[g](A, B), one = g === "NOT", rows = [];
        for (var r = 0; r < (one ? 2 : 4); r++) { var a = one ? r : r >> 1, b = r & 1; rows.push(one ? [a, GOP[g](a)] : [a, b, GOP[g](a, b)]); }
        body.append(LT.row(LT.field("Gate", LT.select(["AND", "OR", "NOT", "NAND", "NOR"], g, function () { g = this.value; draw(); }, "Gate"))), sws,
          h("p", led("Y", y), h("span.lt-note", " output about " + (y ? "3.4 V (HIGH)" : "0.2 V (LOW)") + " on the meter")),
          LT.table(one ? ["A", "Y"] : ["A", "B", "Y"], rows, { hi: function (i) { return i === (one ? A : A * 2 + B); } }), LT.note(PINS[g] + ". +5 V on pin 14, ground on pin 7."));
      } else {
        var list = BUILD[base][tgt], v = { A: A, B: B };
        list.forEach(function (q) { v[q[0]] = base === "NAND" ? 1 - (v[q[1][0]] & v[q[1][1]]) : 1 - (v[q[1][0]] | v[q[1][1]]); });
        var ok = true, rows2 = [];
        for (r = 0; r < 4; r++) { var w = { A: r >> 1, B: r & 1 }; list.forEach(function (q) { w[q[0]] = base === "NAND" ? 1 - (w[q[1][0]] & w[q[1][1]]) : 1 - (w[q[1][0]] | w[q[1][1]]); }); var got = w[list[list.length - 1][0]], want = GOP[tgt](w.A, w.B); if (got !== want) ok = false; rows2.push([w.A, w.B, got, want]); }
        body.append(LT.row(LT.field("Only", LT.select(["NAND", "NOR"], base, function () { base = this.value; draw(); }, "Gate type")), LT.field("Build", LT.select(["NOT", "AND", "OR"], tgt, function () { tgt = this.value; draw(); }, "Target"))), sws,
          h("div.lt-cells", list.map(function (q) { return h("div.lt-cell" + (v[q[0]] ? ".on" : ""), h("small", q[0] + " = " + base + "(" + q[1].join(", ") + ")"), q[2] + " = " + v[q[0]]); })),
          h("p", led("Y", v[list[list.length - 1][0]]), h("span.lt-note", " " + list.length + " gate" + (list.length > 1 ? "s" : ""))),
          LT.table(["A", "B", "Built", "Real " + tgt], tgt === "NOT" ? rows2.filter(function (x) { return x[1] === 0; }).map(function (x) { return [x[0], "", x[2], x[3]]; }) : rows2, { caption: ok ? "Verified in every row." : "Mismatch" }));
      }
    }
  });
  LT.register("ttl", function (el, cfg) {
    var Vin = 1.4, lvl = 1, worst = 0, noise = 0, out = h("div");
    el.append(LT.row(LT.slider("Input voltage", 0, 5, 0.05, Vin, function (v) { Vin = v; draw(); }, function (v) { return F(v, 3) + " V"; })),
      h("h4", "Noise on a wire between two gates"),
      LT.row(LT.field("Driving gate outputs", LT.select([["1", "HIGH"], ["0", "LOW"]], "1", function () { lvl = +this.value; draw(); }, "Level")), LT.field("Output level", LT.select([["0", "typical (3.4 V or 0.2 V)"], ["1", "worst case (2.4 V or 0.4 V)"]], "0", function () { worst = +this.value; draw(); }, "Level")), LT.slider("Noise", -2, 2, 0.05, 0, function (v) { noise = v; draw(); }, function (v) { return F(v, 3) + " V"; })), out);
    function zone(v) { return v <= 0.8 ? "LOW (0)" : v >= 2 ? "HIGH (1)" : "forbidden band"; }
    function draw() {
      out.innerHTML = "";
      var svg = svgBox(320, 120, "TTL levels"); svg.style.maxWidth = "460px";
      var X = function (v) { return 20 + v / 5 * 280; };
      svg.append(S("rect", { x: X(0), y: 30, width: X(0.8) - X(0), height: 30, class: "ph-vs" }), S("rect", { x: X(0.8), y: 30, width: X(2) - X(0.8), height: 30, class: "ph-r short" }), S("rect", { x: X(2), y: 30, width: X(5) - X(2), height: 30, class: "ph-vs" }));
      txt(svg, X(0.4), 50, "0"); txt(svg, X(1.4), 50, "?"); txt(svg, X(3.5), 50, "1");
      [0, 0.8, 2, 5].forEach(function (v) { txt(svg, X(v), 76, F(v, 2), { st: "font-size:10px" }); });
      svg.appendChild(S("path", { d: "M" + X(Vin) + ",18 L" + (X(Vin) - 6) + ",8 L" + (X(Vin) + 6) + ",8 Z", class: "lt-led hi" }));
      var o = lvl ? (worst ? 2.4 : 3.4) : (worst ? 0.4 : 0.2), rcv = LT.clamp(o + noise, 0, 5), z = zone(rcv), good = lvl ? rcv >= 2 : rcv <= 0.8;
      svg.appendChild(S("circle", { cx: X(rcv), cy: 100, r: 6, class: good ? "lt-node ok" : "lt-node bad" })); txt(svg, X(rcv), 116, "received", { st: "font-size:10px" });
      out.append(svg, h("p", { html: "An input of <b>" + F(Vin, 3) + " V</b> is read as <b>" + zone(Vin) + "</b>." + (zone(Vin) === "forbidden band" ? " The gate may read it either way, so the output cannot be trusted." : "") }),
        h("p", { html: "The driver sends " + F(o, 3) + " V; with " + F(noise, 3) + " V of noise the next gate gets " + F(rcv, 3) + " V, which it reads as " + z + ". " + (good ? "<b class='lt-good'>Still correct.</b>" : "<b class='lt-badc'>The logic level is lost.</b>") }),
        LT.note("Noise margin: HIGH 2.4 − 2.0 = 0.4 V and LOW 0.8 − 0.4 = 0.4 V in the worst case. Typical outputs leave much more room."));
    }
    draw();
  });

  /* ================= CRO screen ================= */
  var VD = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20], TD = [1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2, 2e-2, 5e-2];
  function vLab(v) { return v < 1 ? F(v * 1000, 3) + " mV" : F(v, 3) + " V"; }
  function tLab(t) { return t < 1e-3 ? F(t * 1e6, 3) + " µs" : F(t * 1000, 3) + " ms"; }
  function screen(traces) {
    var svg = svgBox(400, 320, "Oscilloscope screen"); svg.style.maxWidth = "440px";
    svg.appendChild(S("rect", { x: 0, y: 0, width: 400, height: 320, class: "ph-scr" }));
    for (var i = 0; i <= 10; i++) svg.appendChild(S("line", { x1: i * 40, x2: i * 40, y1: 0, y2: 320, class: "lt-grid", style: i === 5 ? "stroke-width:2" : "" }));
    for (i = 0; i <= 8; i++) svg.appendChild(S("line", { x1: 0, x2: 400, y1: i * 40, y2: i * 40, class: "lt-grid", style: i === 4 ? "stroke-width:2" : "" }));
    traces.forEach(function (t, k) { svg.appendChild(S("path", { d: t, class: "ph-trace" + (k ? " b" : "") })); });
    return svg;
  }
  function wave(fn) { var d = ""; for (var i = 0; i <= 400; i++) { var y = LT.clamp(160 - fn(i / 40) * 40, -2, 322); d += (i ? " L" : "M") + i + "," + y.toFixed(1); } return d; }
  LT.register("cro", function (el, cfg) {
    var modes = cfg.modes || ["read", "phase", "xy"], mode = modes[0], body = h("div");
    var names = { read: "Measure a signal", phase: "Dual trace phase", xy: "Lissajous figures" };
    el.append(modes.length > 1 ? LT.row(LT.field("Mode", LT.select(modes.map(function (m) { return [m, names[m]]; }), mode, function () { mode = this.value; draw(); }, "Mode"))) : "", body);
    var rnd = LT.rng((Date.now() & 0xffff) + 3), sig, vi = 7, ti = 9, probe = 1, rf = 1000, fr = "2:1", ph = 90;
    function newSig() { var vpp = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20][Math.floor(rnd() * 12)] * (0.8 + 0.4 * rnd()); var f = Math.pow(10, 2 + rnd() * 2); sig = { vpp: Math.round(vpp * 100) / 100, f: Math.round(f), p10: rnd() < 0.3 }; }
    newSig();
    function draw() { body.innerHTML = ""; if (mode === "read") read(); else if (mode === "phase") phase(); else xy(); }
    function read() {
      var out = h("div"), res = h("div"), iV = LT.input("", { type: "number", label: "Vpp" }), iF = LT.input("", { type: "number", label: "f" });
      body.append(LT.row(LT.field("Volts/div", LT.select(VD.map(function (v, i) { return [i, vLab(v)]; }), vi, function () { vi = +this.value; paint(); }, "Volts per division")), LT.field("Time/div", LT.select(TD.map(function (t, i) { return [i, tLab(t)]; }), ti, function () { ti = +this.value; paint(); }, "Time per division"))), out,
        LT.row(LT.field("Your Vpp (V)", iV), LT.field("Your f (Hz)", iF), LT.btn("Check", check, "primary"), LT.btn("Show answer", function () { res.innerHTML = ""; res.appendChild(h("p", "Vpp = " + F(sig.vpp, 4) + " V, Vrms = " + F(sig.vpp / (2 * Math.SQRT2), 4) + " V, T = " + tLab(1 / sig.f) + ", f = " + F(sig.f, 4) + " Hz.")); }), LT.btn("New signal", function () { newSig(); res.innerHTML = ""; paint(); }, "ghost")), res);
      function paint() {
        out.innerHTML = "";
        var vd = VD[vi], td = TD[ti], att = sig.p10 ? 10 : 1, cyc = 10 * td * sig.f;
        out.append(screen([wave(function (x) { return sig.vpp / 2 / att * Math.sin(2 * Math.PI * sig.f * x * td) / vd; })]),
          LT.stats([["Volts/div", vLab(vd)], ["Time/div", tLab(td)], ["Probe", sig.p10 ? "10× (multiply by 10)" : "1×"]]),
          cyc > 30 ? LT.note("So many cycles are on the screen that you cannot read one. Turn time/div down.") : cyc < 0.6 ? LT.note("Less than one cycle is on the screen. Turn time/div up.") : sig.vpp / att / vd > 8 ? LT.note("The wave goes off the screen. Turn volts/div up.") : sig.vpp / att / vd < 2 ? LT.note("The wave is small, so reading it is less accurate. Turn volts/div down.") : LT.note("Count the divisions peak to peak and for one cycle. Each small grid square is 1 division."));
      }
      function check() {
        var a = parseFloat(iV.value), b = parseFloat(iF.value); res.innerHTML = "";
        if (!isFinite(a) || !isFinite(b)) { res.appendChild(h("p.lt-errmsg", "Type both Vpp and f.")); return; }
        var ea = pct(a, sig.vpp), eb = pct(b, sig.f);
        res.appendChild(h("p", { html: (Math.abs(ea) <= 5 ? "<b class='lt-good'>Vpp good</b> (" : "<b class='lt-badc'>Vpp off</b> (") + F(ea, 2) + " %). " + (Math.abs(eb) <= 5 ? "<b class='lt-good'>f good</b> (" : "<b class='lt-badc'>f off</b> (") + F(eb, 2) + " %). " + (Math.abs(ea) > 5 && sig.p10 ? "Did you multiply by the probe factor?" : "") }));
      }
      paint();
    }
    function phase() {
      var out = h("div");
      body.append(LT.row(LT.slider("Generator f", 100, 5000, 50, rf, function (v) { rf = v; paint(); }, function (v) { return v + " Hz"; })), out);
      function paint() {
        out.innerHTML = "";
        var w = 2 * Math.PI * rf, phi = Math.atan(1 / (w * 1e3 * 1e-7)), d = phi / (2 * Math.PI) * 10;
        out.append(screen([wave(function (x) { return 3 * Math.sin(2 * Math.PI * x / 10); }), wave(function (x) { return 3 * Math.cos(phi) * Math.sin(2 * Math.PI * x / 10 + phi); })]),
          LT.stats([["One period P", "10 div"], ["Shift d", F(d, 3) + " div"], ["θ = d/P × 360°", F(d / 10 * 360, 4) + "°"], ["Theory tan⁻¹(1/ωRC)", F(phi * 180 / Math.PI, 4) + "°"]]),
          LT.note("R = 1 kΩ, C = 0.1 µF. Teal: the generator on CH1. Rose: the resistor voltage on CH2, which leads. The variable sweep is set so one period fills 10 divisions."));
      }
      paint();
    }
    function xy() {
      var out = h("div");
      body.append(LT.row(LT.field("fy : fx", LT.select(["1:1", "2:1", "1:2", "3:2", "2:3", "3:1"], fr, function () { fr = this.value; paint(); }, "Ratio")), LT.slider("Phase", 0, 180, 5, ph, function (v) { ph = v; paint(); }, function (v) { return v + "°"; })), out);
      function paint() {
        out.innerHTML = "";
        var q = fr.split(":").map(Number), fy = q[0], fx = q[1], d = "";
        for (var i = 0; i <= 1000; i++) { var t = i / 1000 * 2 * Math.PI; d += (i ? " L" : "M") + (200 + 120 * Math.sin(fx * t)).toFixed(1) + "," + (160 - 120 * Math.sin(fy * t + ph * Math.PI / 180)).toFixed(1); }
        out.append(screen([d]), LT.stats([["fy/fx", fy + "/" + fx], ["Touches on the top edge", fy], ["Touches on a side edge", fx]].concat(fy === fx ? [["sin θ = y0/B", F(Math.sin(ph * Math.PI / 180), 3) + " → θ = " + ph + "°"]] : [])),
          LT.note("X signal on CH1, Y signal on CH2. fy/fx = touches on the top edge / touches on a side edge. With 1:1, 0° is a line, 90° a circle (equal amplitudes) and in between an ellipse. At some phases two touches fall on the same point, so pick a phase where the figure is open."));
      }
      paint();
    }
    draw();
  });

  /* ================= vernier caliper and screw gauge readers ================= */
  function readerUI(el, kind) {
    var rnd = LT.rng((Date.now() & 0xffff) + (kind === "v" ? 1 : 2)), q, view = "obj", showW = false, out = h("div"), res = h("div");
    var unit = kind === "v" ? "cm" : "mm", LC = kind === "v" ? 0.01 : 0.01;
    var iZ = LT.input("", { type: "number", label: "Zero error" }), iT = LT.input("", { type: "number", label: "Total reading" }), iC = LT.input("", { type: "number", label: "Corrected" });
    function fresh() {
      var ze = Math.round((rnd() * 10 - 5)) * LC;
      var len = kind === "v" ? (100 + Math.floor(rnd() * 300)) / 100 : (50 + Math.floor(rnd() * 1150)) / 100;
      q = { ze: Math.round(ze * 100) / 100, len: len }; showW = false; res.innerHTML = ""; iZ.value = iT.value = iC.value = ""; draw();
    }
    el.append(LT.row(LT.field("View", LT.select([["zero", kind === "v" ? "jaws closed (zero error)" : "faces touching (zero error)"], ["obj", "object in place"]], view, function () { view = this.value; draw(); }, "View")), LT.btn("New object", fresh, "ghost"), LT.btn("Show working", function () { showW = !showW; draw(); })), out,
      LT.row(LT.field("Zero error (" + unit + ")", iZ), LT.field("Total reading (" + unit + ")", iT), LT.field("Corrected (" + unit + ")", iC), LT.btn("Check", check, "primary")), res);
    function draw() {
      out.innerHTML = "";
      var R = view === "zero" ? q.ze : q.len + q.ze;
      out.appendChild(kind === "v" ? vernierSvg(R, showW) : screwSvg(R, showW));
      if (showW) {
        var w;
        if (kind === "v") { var mm = Math.round(R * 100), msr = Math.floor(mm / 10) / 10, n = ((mm % 10) + 10) % 10; w = R < 0 ? "The vernier zero is just left of the main zero. Mark n = " + n + " lines up, so the zero error is −(10 − n) × 0.01 = " + F(R, 3) + " cm." : "MSR = " + F(msr, 3) + " cm, coinciding vernier mark n = " + n + ", TR = MSR + n × 0.01 = " + F(R, 3) + " cm."; }
        else { var c = Math.round(R * 100), psr = Math.floor(c / 50) * 0.5, n2 = ((c % 50) + 50) % 50; w = R < 0 ? "The thimble edge has not reached the zero line. Division n = " + n2 + " is on the reference line, so the zero error is −(50 − n) × 0.01 = " + F(R, 3) + " mm." : "PSR = " + F(psr, 3) + " mm, circular division n = " + n2 + ", TR = PSR + n × 0.01 = " + F(R, 3) + " mm."; }
        out.appendChild(h("div.lt-explain", w + (view === "zero" ? " With nothing in place this reading is the zero error." : " Corrected = TR − zero error = " + F(R, 3) + " − (" + F(q.ze, 3) + ") = " + F(q.len, 3) + " " + unit + ".")));
      }
      out.appendChild(LT.note(kind === "v" ? "Least count 0.01 cm: 10 vernier divisions span 9 mm. Find the vernier mark that lines up best with a main scale mark." : "Pitch 0.5 mm, 50 circular divisions, least count 0.01 mm. The edge of the thimble shows the pitch scale reading; the circular scale is read on the reference line."));
    }
    function check() {
      res.innerHTML = "";
      var z = parseFloat(iZ.value), t = parseFloat(iT.value), c = parseFloat(iC.value), T = q.len + q.ze;
      if (![z, t, c].every(isFinite)) { res.appendChild(h("p.lt-errmsg", "Fill in all three boxes (use a minus sign for a negative zero error).")); return; }
      function m(a, b) { return Math.abs(a - b) < 0.0005 ? "<b class='lt-good'>✔</b>" : "<b class='lt-badc'>✘</b>"; }
      res.appendChild(h("p", { html: "Zero error " + m(z, q.ze) + " &nbsp; Total reading " + m(t, T) + " &nbsp; Corrected " + m(c, q.len) + (Math.abs(c - (t + z)) < 0.0005 && Math.abs(z) > 0 ? " &nbsp; You added the zero error: it must be subtracted." : "") }));
    }
    fresh();
  }
  function vernierSvg(R, hl) {
    var mmR = R * 10, a = Math.max(-5, Math.floor(mmR) - 8), px = 20, svg = svgBox(600, 130, "Vernier scale"), X = function (mm) { return (mm - a) * px; };
    svg.appendChild(S("rect", { x: 0, y: 20, width: 600, height: 50, class: "ph-body" }));
    for (var u = a; u <= a + 30; u++) {
      var big = u % 10 === 0, mid = u % 5 === 0;
      svg.appendChild(S("line", { x1: X(u), x2: X(u), y1: 70, y2: big ? 40 : mid ? 50 : 57, class: "ph-tick" }));
      if (big) txt(svg, X(u), 34, String(u / 10));
    }
    svg.appendChild(S("rect", { x: X(mmR) - 10, y: 70, width: 9 * px + 20, height: 40, class: "ph-vs" }));
    var k0 = ((Math.round(mmR * 10) % 10) + 10) % 10;
    for (var k = 0; k <= 10; k++) {
      var x = X(mmR + 0.9 * k);
      svg.appendChild(S("line", { x1: x, x2: x, y1: 70, y2: k % 5 === 0 ? 92 : 84, class: "ph-tick v" + (hl && k === k0 ? " hl" : "") }));
      txt(svg, x, 106, String(k), { st: "font-size:10px" });
    }
    txt(svg, 6, 126, "main scale in cm (top), vernier (bottom)", { a: "start", cls: "dim", st: "font-size:10px" });
    return svg;
  }
  function screwSvg(R, hl) {
    var px = 60, ex = 290, svg = svgBox(420, 170, "Screw gauge scales"), X = function (mm) { return ex - (R - mm) * px; };
    svg.appendChild(S("rect", { x: 0, y: 50, width: ex, height: 60, class: "ph-body" }));
    svg.appendChild(S("line", { x1: 0, x2: ex, y1: 80, y2: 80, class: "ph-tick" }));
    for (var u = Math.max(0, Math.ceil((R - 4.6) * 2) / 2); u <= R + 1e-9; u += 0.5) {
      var whole = Math.abs(u - Math.round(u)) < 1e-9;
      svg.appendChild(S("line", { x1: X(u), x2: X(u), y1: 80, y2: whole ? 64 : 94, class: "ph-tick" }));
      if (whole) txt(svg, X(u), 60, String(Math.round(u)), { st: "font-size:10px" });
    }
    svg.appendChild(S("rect", { x: ex, y: 20, width: 110, height: 120, rx: 6, class: "ph-vs" }));
    var c = ((Math.round(R * 100) % 50) + 50) % 50;
    for (var d = Math.floor(c) - 6; d <= Math.ceil(c) + 6; d++) {
      var y = 80 + (d - c) * 10; if (y < 24 || y > 136) continue;
      var dv = ((d % 50) + 50) % 50;
      svg.appendChild(S("line", { x1: ex, x2: ex + (dv % 5 === 0 ? 22 : 14), y1: y, y2: y, class: "ph-tick v" + (hl && Math.abs(d - c) < 1e-6 ? " hl" : "") }));
      if (dv % 5 === 0) txt(svg, ex + 34, y + 4, String(dv), { st: "font-size:10px" });
    }
    txt(svg, 6, 164, "pitch scale (mm above, half mm below) and thimble", { a: "start", cls: "dim", st: "font-size:10px" });
    return svg;
  }
  LT.register("vernier", function (el) { readerUI(el, "v"); });
  LT.register("screw", function (el) { readerUI(el, "s"); });

  /* ================= volume and density ================= */
  var MATS = [["aluminium", 2.7], ["glass", 2.5], ["zinc", 7.14], ["steel", 7.85], ["brass", 8.5], ["copper", 8.96], ["lead", 11.34]];
  LT.register("density", function (el, cfg) {
    var shapes = { sphere: ["Sphere", [["D", "Diameter D (cm)", 1.905]], 28.4], cyl: ["Cylinder", [["D", "Diameter D (cm)", 1.25], ["L", "Length L (cm)", 5]], 53], block: ["Rectangular block", [["l", "Length (cm)", 5], ["b", "Width (cm)", 2.5], ["t", "Height (cm)", 1]], 33.75], wire: ["Wire", [["D", "Diameter D (mm)", 0.915], ["L", "Length L (cm)", 100]], 5.89], plate: ["Plate", [["A", "Area A (cm²)", 40], ["t", "Thickness t (mm)", 2.1]], 21] };
    var keys = cfg.shapes || Object.keys(shapes), sh = keys[0], body = h("div");
    el.append(LT.row(LT.field("Shape", LT.select(keys.map(function (k) { return [k, shapes[k][0]]; }), sh, function () { sh = this.value; build(); }, "Shape"))), body);
    function build() {
      body.innerHTML = "";
      var s = shapes[sh], f = {}, out = h("div"), row = h("div.lt-row");
      s[1].forEach(function (d) { f[d[0]] = num(d[1], d[2], calc, { min: 0 }); row.appendChild(f[d[0]]); });
      f.m = num("Mass (g)", s[2], calc, { min: 0 }); row.appendChild(f.m);
      f.lc = num("Least count of D or t (same unit)", sh === "wire" || sh === "plate" ? 0.01 : 0.01, calc, { min: 0 }); row.appendChild(f.lc);
      body.append(row, out);
      function calc() {
        out.innerHTML = "";
        var v = {}; Object.keys(f).forEach(function (k) { v[k] = val(f[k]); });
        if (Object.keys(v).some(function (k) { return !(v[k] >= 0) || (k !== "lc" && !(v[k] > 0)); })) { out.appendChild(h("p.lt-errmsg", "Every size and the mass must be positive numbers.")); return; }
        var V, frm, e;
        if (sh === "sphere") { V = Math.PI * Math.pow(v.D, 3) / 6; frm = "V = πD³/6"; e = 3 * v.lc / v.D; }
        else if (sh === "cyl") { V = Math.PI * v.D * v.D * v.L / 4; frm = "V = πD²L/4"; e = 2 * v.lc / v.D; }
        else if (sh === "block") { V = v.l * v.b * v.t; frm = "V = l × b × h"; e = v.lc / v.t; }
        else if (sh === "wire") { V = Math.PI * Math.pow(v.D / 10, 2) * v.L / 4; frm = "V = πD²L/4 with D in cm"; e = 2 * v.lc / v.D; }
        else { V = v.A * v.t / 10; frm = "V = A × t with t in cm"; e = v.lc / v.t; }
        var rho = v.m / V, best = MATS.slice().sort(function (a, b) { return Math.abs(a[1] - rho) - Math.abs(b[1] - rho); })[0];
        out.append(LT.stats([["Volume", F(V, 4) + " cm³"], ["Density", F(rho, 4) + " g/cm³ = " + F(rho * 1000, 4) + " kg/m³"], ["Closest material", best[0] + " (" + best[1] + " g/cm³), " + F(pct(rho, best[1]), 2) + " %"]]),
          h("p.lt-note", frm + ". One least count in the smallest size gives about " + F(e * 100, 3) + " % error in ρ" + (sh === "sphere" ? " (×3 because V goes as D³)." : sh === "cyl" || sh === "wire" ? " (×2 because V goes as D²)." : ".")));
      }
      calc();
    }
    build();
  });

  /* ================= ticker tape timer ================= */
  LT.register("ticker", function (el, cfg) {
    var mode = cfg.mode || "tape", body = h("div"), rnd = LT.rng((Date.now() & 0xffff) + 5);
    el.append(body);
    if (mode === "tape") tape(); else readTape();
    function tape() {
      var M = 200, tau = 0.02, meas, dots, out = h("div");
      body.append(LT.row(LT.field("Falling mass", LT.select([200, 300, 400], M, function () { M = +this.value; drop(); }, "Mass")), LT.btn("Drop again", drop, "primary")), h("p.lt-note", "Click the labelled gaps AB, CD, EF and GH on the tape to measure them."), out);
      function drop() {
        var a = 9.81 - 0.1 / (M / 1000), v0 = 0.2 + 0.05 * rnd(); dots = [];
        for (var k = 1; k <= 20; k++) { var t = (k - 1) * tau; dots.push(v0 * t + 0.5 * a * t * t); }
        meas = {}; draw();
      }
      function draw() {
        out.innerHTML = "";
        var sc = 1600, W = dots[19] * sc + 40, svg = svgBox(W, 80, "Ticker tape"); svg.style.width = W + "px"; svg.style.maxWidth = "none";
        svg.appendChild(S("rect", { x: 5, y: 25, width: W - 10, height: 30, class: "ph-tape" }));
        var pairs = [["AB", 2], ["CD", 7], ["EF", 12], ["GH", 17]];
        pairs.forEach(function (p) {
          var x1 = 20 + dots[p[1] - 1] * sc, x2 = 20 + dots[p[1]] * sc, r = S("rect", { x: x1, y: 22, width: x2 - x1, height: 36, class: "ph-gap" + (meas[p[0]] ? " on" : ""), tabindex: 0, role: "button", "aria-label": "Measure gap " + p[0] });
          r.addEventListener("click", function () { meas[p[0]] = Math.round(((dots[p[1]] - dots[p[1] - 1]) * 100 + 0.04 * gauss(rnd)) * 20) / 20; draw(); });
          svg.appendChild(r);
          txt(svg, x1, 16, p[0][0], { st: "font-size:11px" }); txt(svg, x2, 16, p[0][1], { st: "font-size:11px" });
          if (meas[p[0]]) txt(svg, (x1 + x2) / 2, 74, F(meas[p[0]], 3) + " cm", { st: "font-size:10px" });
        });
        dots.forEach(function (s) { svg.appendChild(S("circle", { cx: 20 + s * sc, cy: 40, r: 2.6, class: "ph-dot" })); });
        out.appendChild(h("div.lt-tw", svg));
        var all = pairs.every(function (p) { return meas[p[0]]; });
        if (!all) { out.appendChild(LT.note("Measured so far: " + (pairs.filter(function (p) { return meas[p[0]]; }).map(function (p) { return p[0] + " = " + F(meas[p[0]], 3) + " cm"; }).join(", ") || "none") + ". The tape is wider than the screen: scroll sideways.")); return; }
        var g = pairs.map(function (p) { return meas[p[0]] / 100; }), v = g.map(function (x) { return x / tau; }), acc = [0, 1, 2].map(function (i) { return (g[i + 1] - g[i]) / (5 * tau * tau); });
        var mean = (acc[0] + acc[1] + acc[2]) / 3, pts = v.map(function (x, i) { return [(1.5 + 5 * i) * tau, x]; }), f = fit(pts);
        out.append(LT.table(["Gap", "Length (cm)", "v = d/τ (m/s)", "mid time (s)"], pairs.map(function (p, i) { return [p[0], F(meas[p[0]], 3), F(v[i], 4), F(pts[i][0], 3)]; })),
          LT.stats([["a1, a2, a3", acc.map(function (x) { return F(x, 3); }).join(", ") + " m/s²"], ["Mean a", F(mean, 4) + " m/s²"], ["Slope of v-t line", F(f.m, 4) + " m/s²"], ["Error from 9.81", F(pct(mean, 9.81), 2) + " %"]]),
          LT.chart([{ name: "v", pts: pts, dots: true, noline: true, cls: "s0" }, { name: "best line", pts: [[0, f.c], [0.35, f.c + 0.35 * f.m]], cls: "s1" }], { xl: "t (s)", yl: "v (m/s)", xr: [0, 0.35], label: "Velocity against time" }),
          LT.note("a = (CD − AB)/(5τ²). The tape rubs in the timer, so a comes out below 9.81 m/s²; a heavier mass is slowed less."));
      }
      drop();
    }
    function readTape() {
      var kinds = [["Uniform speed, slow", [0.5, 0]], ["Uniform speed, fast", [1.4, 0]], ["Speeding up steadily", [0.4, 0.25]], ["Slowing down steadily", [2.4, -0.22]], ["Speeding up, larger acceleration", [0.3, 0.6]]], cur, score = 0, tries = 0, out = h("div");
      body.append(h("p.lt-note", "The tape moves to the left through the timer, so the first dot is on the left. What did the object do?"), out);
      function next() {
        cur = Math.floor(rnd() * kinds.length); out.innerHTML = "";
        var g0 = kinds[cur][1][0], dg = kinds[cur][1][1], xs = [0], gp = g0;
        for (var i = 0; i < 10; i++) { xs.push(xs[i] + gp); gp = Math.max(0.15, gp + dg); }
        var sc = 300 / xs[10], svg = svgBox(340, 50, "Tape"); svg.style.maxWidth = "520px";
        svg.appendChild(S("rect", { x: 5, y: 10, width: 330, height: 30, class: "ph-tape" }));
        xs.forEach(function (x) { svg.appendChild(S("circle", { cx: 20 + x * sc * (kinds[cur][1][0] < 1 && dg === 0 ? 0.45 : 1), cy: 25, r: 2.6, class: "ph-dot" })); });
        var fb = h("div.lt-explain");
        out.append(svg, h("div.lt-acts", kinds.map(function (k, i) { return LT.btn(k[0], function () { tries++; if (i === cur) score++; fb.textContent = (i === cur ? "Right. " : "Not quite: it is " + kinds[cur][0].toLowerCase() + ". ") + "Even gaps mean steady speed; gaps that grow by the same amount each time mean steady acceleration. Score " + score + " of " + tries + "."; }); })), fb, LT.btn("Next tape", next, "primary"));
      }
      next();
    }
  });

  /* ================= simple pendulum ================= */
  LT.register("pendulum", function (el, cfg) {
    var mode = cfg.mode || "timer", g = 9.79, body = h("div");
    el.append(body);
    function period(L, th) { var T0 = 2 * Math.PI * Math.sqrt(L / g), a = 1, b = Math.cos(th / 2); for (var i = 0; i < 20; i++) { var t = (a + b) / 2; b = Math.sqrt(a * b); a = t; } return T0 / a; }
    if (mode === "amp") {
      var th = 10, out = h("div");
      body.append(LT.row(LT.slider("Amplitude θ0", 1, 90, 1, th, function (v) { th = v; paint(); }, function (v) { return v + "°"; })), out);
      var paint = function () {
        out.innerHTML = "";
        var ex = [], ap = [];
        for (var d = 0; d <= 90; d += 2) { var r = d * Math.PI / 180; ex.push([d, period(1, r) / period(1, 0)]); ap.push([d, 1 + r * r / 16]); }
        var r0 = th * Math.PI / 180;
        out.append(LT.chart([{ name: "exact T/T0", pts: ex, cls: "s0" }, { name: "1 + θ0²/16", pts: ap, cls: "s1" }], { xl: "θ0 (degrees)", yl: "T / T0", marks: [th], label: "Period against amplitude" }),
          LT.stats([["θ0", th + "° = " + F(r0, 4) + " rad"], ["Exact T/T0", F(period(1, r0) / period(1, 0), 5)], ["Longer by", F((period(1, r0) / period(1, 0) - 1) * 100, 3) + " %"], ["Error in g if ignored", F((Math.pow(period(1, r0) / period(1, 0), 2) - 1) * 100, 3) + " %"]]),
          LT.note("For a 100 cm pendulum pulled 10 cm aside, θ0 ≈ 5.7° and the period is only about 0.06 % longer, far less than the timing error."));
      };
      paint(); return;
    }
    var L = 100, amp = 6, running = false, tStart = 0, elapsed = 0, rows = [], rnd = LT.rng((Date.now() & 0xffff) + 9), out2 = h("div"), err = LT.err();
    var svg = svgBox(300, 270, "Pendulum"); svg.style.maxWidth = "300px";
    var str = S("line", { x1: 150, y1: 14, class: "ph-str" }), bob = S("circle", { r: 11, class: "ph-bob" });
    svg.append(S("rect", { x: 110, y: 6, width: 80, height: 8, class: "ph-body" }), S("line", { x1: 150, x2: 150, y1: 14, y2: 262, class: "lt-grid", style: "stroke-dasharray:3 4" }), str, bob);
    var clock = h("span.ph-big", "0.00 s"), cnt = h("span.lt-note");
    body.append(LT.row(LT.slider("Length L", 40, 120, 1, L, function (v) { L = v; }, function (v) { return v + " cm"; }), LT.slider("Amplitude", 2, 20, 1, amp, function (v) { amp = v; }, function (v) { return v + "°"; })),
      h("div.lt-split", svg, h("div", h("p", clock, " ", cnt),
        h("div.lt-acts", LT.btn("Start", function () { running = true; tStart = now(); err.textContent = ""; }, "primary"), LT.btn("Stop", function () { if (running) { running = false; elapsed = (now() - tStart) / 1000; } }), LT.btn("Record t for 20", record)),
        h("div.lt-acts", LT.btn("Quick: time 20 swings", function () { elapsed = Math.round((20 * period(L / 100, amp * Math.PI / 180) + 0.15 * gauss(rnd)) * 100) / 100; running = false; record(); }, "ghost"), LT.btn("Clear table", function () { rows = []; show(); }, "ghost")), err)), out2);
    var t0 = now();
    animate(bob, function () {
      var T = period(L / 100, amp * Math.PI / 180), t = (now() - t0) / 1000, a = amp * Math.PI / 180 * Math.cos(2 * Math.PI * t / T), len = L * 2;
      var x = 150 + len * Math.sin(a), y = 14 + len * Math.cos(a);
      str.setAttribute("x2", x.toFixed(1)); str.setAttribute("y2", y.toFixed(1)); bob.setAttribute("cx", x.toFixed(1)); bob.setAttribute("cy", y.toFixed(1));
      var e = running ? (now() - tStart) / 1000 : elapsed;
      clock.textContent = e.toFixed(2) + " s"; cnt.textContent = running ? "about " + Math.floor(e / T) + " oscillations so far" : "";
    });
    function record() {
      err.textContent = "";
      if (running) { err.textContent = "Stop the watch first."; return; }
      if (elapsed < 10) { err.textContent = "Time 20 full oscillations (more than 10 s) before you record."; return; }
      var T = elapsed / 20; rows.push([L, elapsed, T]); show();
    }
    function show() {
      out2.innerHTML = "";
      if (!rows.length) { out2.appendChild(LT.note("Start the watch as the bob passes the centre line, count 20 oscillations, then stop and record. Do it for several lengths.")); return; }
      var pts = rows.map(function (r) { return [r[0] / 100, r[2] * r[2]]; }), f = fit(pts);
      out2.append(LT.table(["L (cm)", "t for 20 (s)", "T (s)", "T² (s²)", "g = 4π²L/T²"], rows.map(function (r) { return [r[0], F(r[1], 4), F(r[2], 4), F(r[2] * r[2], 4), F(4 * Math.PI * Math.PI * r[0] / 100 / (r[2] * r[2]), 4)]; })),
        LT.chart([{ name: "T²", pts: pts, dots: true, noline: true, cls: "s0" }].concat(f ? [{ name: "best line", pts: [[0, f.c], [1.2, f.c + 1.2 * f.m]], cls: "s1" }] : []), { xl: "L (m)", yl: "T² (s²)", xr: [0, 1.2], label: "T squared against length" }),
        f && f.m > 0 ? LT.stats([["Slope", F(f.m, 4) + " s²/m"], ["g = 4π²/slope", F(4 * Math.PI * Math.PI / f.m, 4) + " m/s²"], ["Intercept", F(f.c, 3) + " s²"]]) : LT.note("Record at least two different lengths for the graph."));
    }
    show();
  });

  /* ================= compound pendulum ================= */
  LT.register("cpend", function (el, cfg) {
    var mode = cfg.mode || "curve", K = 28.9, g = 979, Tl = 1.58, out = h("div");
    function T(hh) { return 2 * Math.PI * Math.sqrt((K * K + hh * hh) / (g * hh)); }
    el.append(out);
    if (mode === "curve") {
      var ctl = h("div");
      out.before(ctl);
      ctl.append(LT.row(LT.slider("Radius of gyration K", 20, 40, 0.1, K, function (v) { K = v; paint(); }, function (v) { return F(v, 3) + " cm"; }), LT.slider("Line at T", 1.3, 2.4, 0.01, Tl, function (v) { Tl = v; paint(); }, function (v) { return F(v, 3) + " s"; })));
      var paint = function () {
        out.innerHTML = "";
        var A = [], B = [];
        for (var hh = 6; hh <= 50; hh += 0.5) { B.push([hh, T(hh)]); A.unshift([-hh, T(hh)]); }
        var Tmin = 2 * Math.PI * Math.sqrt(2 * K / g), Lq = g * Tl * Tl / (4 * Math.PI * Math.PI), disc = Lq * Lq - 4 * K * K;
        var series = [{ name: "side A", pts: A, cls: "s0" }, { name: "side B", pts: B, cls: "s2" }, { name: "", pts: [[-50, Tl], [50, Tl]], cls: "s1" }];
        if (disc <= 0 || Tl <= Tmin) { out.append(LT.chart(series, { xl: "h (cm)", yl: "T (s)", yr: [1.2, 2.6], xr: [-50, 50], label: "Period against pivot distance" }), h("p.lt-errmsg", "The line is below the lowest period (" + F(Tmin, 4) + " s), so it does not cut the curves. Move it up.")); return; }
        var h2 = (Lq + Math.sqrt(disc)) / 2, h1 = (Lq - Math.sqrt(disc)) / 2;
        series.push({ name: "", pts: [[-h2, Tl], [-h1, Tl], [h1, Tl], [h2, Tl]], dots: true, noline: true, cls: "s1", r: 4 });
        out.append(LT.chart(series, { xl: "h (cm)", yl: "T (s)", yr: [1.2, 2.6], xr: [-50, 50], label: "Period against pivot distance" }),
          LT.table(["AC = CE", "BC = CD", "L = AD = BE", "g = 4π²L/T²", "K = √(AC × CD)"], [[F(h2, 4) + " cm", F(h1, 4) + " cm", F(Lq, 4) + " cm", F(4 * Math.PI * Math.PI * Lq / (Tl * Tl), 4) + " cm/s²", F(Math.sqrt(h1 * h2), 4) + " cm"]]),
          LT.stats([["Least period (at h = K)", F(Tmin, 4) + " s"], ["Equivalent length L = h + K²/h", F(Lq, 4) + " cm"]]),
          LT.note("A horizontal line meets each branch twice, at h1 and h2 with h1 + h2 = L and h1 h2 = K². Points near G (small h) rise steeply, so draw the line away from them."));
      };
      paint(); return;
    }
    var rnd = LT.rng((Date.now() & 0xffff) + 13), data;
    out.before(h("div.lt-acts", LT.btn("Time every hole", run, "primary")));
    function run() {
      data = [];
      [-45, -40, -35, -30, -25, -20, -15, -10, -5, 5, 10, 15, 20, 25, 30, 35, 40, 45].forEach(function (hh) { var t30 = Math.round((30 * T(Math.abs(hh)) + 0.12 * gauss(rnd)) * 100) / 100; data.push([hh, t30, t30 / 30]); });
      var pts = data.map(function (d) { return [d[0] * d[0], Math.abs(d[0]) * d[2] * d[2]]; }), f = fit(pts);
      out.innerHTML = "";
      out.append(LT.table(["h (cm)", "t for 30 (s)", "T (s)", "h² (cm²)", "hT² (cm s²)"], data.map(function (d) { return [d[0], F(d[1], 4), F(d[2], 4), d[0] * d[0], F(Math.abs(d[0]) * d[2] * d[2], 4)]; })),
        LT.chart([{ name: "hT²", pts: pts, dots: true, noline: true, cls: "s0" }, { name: "best line", pts: [[0, f.c], [2100, f.c + 2100 * f.m]], cls: "s1" }], { xl: "h² (cm²)", yl: "hT² (cm s²)", label: "hT² against h²" }),
        LT.stats([["Slope", F(f.m, 5) + " s²/cm"], ["Intercept", F(f.c, 4) + " cm s²"], ["g = 4π²/slope", F(4 * Math.PI * Math.PI / f.m, 4) + " cm/s²"], ["K = √(intercept/slope)", f.c > 0 ? F(Math.sqrt(f.c / f.m), 4) + " cm" : "n/a"]]),
        LT.note("Both sides fall on one line because only |h| matters. Press the button again for a new set of timings with different reaction errors."));
    }
    run();
  });
})();
