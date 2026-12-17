/* hci.js: interactive tools for the Human Computer Interaction labs (usability metrics, SUS, heuristics, appliances, sensors, user-centred design). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt, core = LT.hciCore = {};
  LT.css("hci", [
    ".hm{border:1px solid var(--line);border-radius:10px;background:var(--code-bg,var(--ink));padding:.6rem .7rem;margin:.4rem 0;font-size:.88rem;max-width:30rem}",
    ".hm-bar{font-weight:700;border-bottom:1px solid var(--line);padding-bottom:.35rem;margin-bottom:.45rem;display:flex;justify-content:space-between;gap:.5rem}",
    ".hm-row{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin:.3rem 0}",
    ".hm-btn{display:inline-block;border:1px solid var(--paper-dim);border-radius:6px;padding:.2rem .6rem;font-size:.82rem}",
    ".hm-btn.pri{background:var(--accent);color:var(--ink);border-color:var(--accent)}.hm-btn.red{border-color:var(--rose);color:var(--rose)}",
    ".hm-in{display:inline-block;min-width:7rem;border:1px solid var(--line);border-radius:5px;padding:.15rem .4rem;color:var(--paper-dim);font-family:var(--mono);font-size:.8rem}",
    ".hm-err{color:var(--rose);font-size:.8rem}.hm-ok{color:var(--teal);font-size:.8rem}.hm-muted{color:var(--paper-dim);font-size:.78rem}",
    ".hm-tiny{font-size:.62rem;color:var(--paper-dim)}.hm-bad{outline:2px dashed var(--rose);outline-offset:2px}",
    ".hc-stage{position:relative;border:1px solid var(--line);border-radius:10px;background:var(--code-bg,var(--ink));height:300px;overflow:hidden;touch-action:manipulation;user-select:none}",
    ".hc-dot{position:absolute;border-radius:50%;background:var(--accent);border:0;cursor:pointer;transform:translate(-50%,-50%)}",
    ".hc-grid{display:grid;gap:.4rem;margin:.4rem 0}.hc-grid button{min-height:2.6rem}",
    ".hc-lamp{width:3rem;height:3rem;border-radius:50%;border:2px solid var(--line);background:var(--ink);transition:background .1s}.hc-lamp.on{background:var(--rose);border-color:var(--rose)}",
    ".hc-panel{display:inline-flex;flex-direction:column;gap:.45rem;border:2px solid var(--line);border-radius:14px;padding:.7rem;background:var(--code-bg,var(--ink));max-width:100%}",
    ".hc-lcd{font:700 1.1rem var(--mono);background:color-mix(in srgb,var(--teal) 18%,var(--ink));color:var(--teal);border-radius:6px;padding:.4rem .6rem;min-height:1.6rem;text-align:right;white-space:pre}",
    ".hc-keys{display:grid;gap:.3rem}.hc-keys button{font:600 .8rem var(--sans);padding:.45rem .3rem;border-radius:7px;border:1px solid var(--paper-dim);background:var(--ink);color:var(--paper);cursor:pointer}",
    ".hc-keys button.sel{background:var(--accent);color:var(--ink);border-color:var(--accent)}",
    ".hc-card{border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:10px;padding:.7rem .9rem;background:var(--code-bg,var(--ink));max-width:34rem}",
    ".hc-card h4{margin:0 0 .2rem}.hc-card ul{margin:.2rem 0 .4rem 1.1rem;padding:0}",
    ".hc-mos{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:.5rem}.hc-mos>div{border:1px solid var(--line);border-radius:8px;padding:.4rem .5rem;min-height:4rem}",
    ".hc-mos h5{margin:0 0 .3rem;font-size:.85rem}.hc-mos p{margin:.15rem 0;font-size:.8rem}",
    ".hc-sw{display:inline-block;width:1.4rem;height:1.4rem;border-radius:4px;border:1px solid var(--line);vertical-align:middle}"
  ].join(""));
  function nums(s) { return String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number); }
  function mean(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0; }
  function sd(a) { var m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (a.length - 1)) : 0; }
  function linfit(P) { var mx = mean(P.map(function (p) { return p[0]; })), my = mean(P.map(function (p) { return p[1]; })), sxy = 0, sxx = 0; P.forEach(function (p) { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) * (p[0] - mx); }); var b = sxx ? sxy / sxx : 0; return { a: my - b * mx, b: b }; }
  core.linfit = linfit; core.mean = mean; core.sd = sd;
  function chk(v, l) { var c = h("input", { type: "checkbox", "aria-label": l || "tick" }); c.checked = !!v; return c; }
  function presetRow(list, on) { return h("div.lt-acts", list.map(function (p, i) { return LT.btn(p.name || p[0], function () { on(p, i); }); })); }

  /* ===== Lab 1: effectiveness calculator ===== */
  core.wald = function (x, n) { var z = 1.96, p = (x + z * z / 2) / (n + z * z), m = z * Math.sqrt(p * (1 - p) / (n + z * z)); return [Math.max(0, p - m), Math.min(1, p + m)]; };
  LT.register("hci-effect", function (el, cfg) {
    var V = cfg.versions || ["Task"], rows = (cfg.rows || [["U1", [1], [0]]]).map(function (r) { return { name: r[0], ok: r[1].slice(), err: r[2].slice() }; }), tb = h("div"), res = h("div");
    function draw() {
      tb.innerHTML = "";
      var t = h("table.lt-tbl", h("thead", h("tr", h("th", "User"), V.map(function (v) { return [h("th", v + ": completed"), h("th", v + ": errors")]; }))), h("tbody", rows.map(function (r, i) {
        return h("tr", h("td", LT.input(r.name, { size: 5, label: "User name", on: function () { r.name = this.value; calc(); } })), V.map(function (v, j) {
          var c = chk(r.ok[j], v + " completed"), e = LT.input(r.err[j], { type: "number", min: 0, max: 99, label: v + " errors" });
          c.addEventListener("change", function () { r.ok[j] = c.checked ? 1 : 0; calc(); }); e.addEventListener("input", function () { r.err[j] = +e.value; calc(); });
          return [h("td", c), h("td", e)];
        }));
      })));
      tb.append(h("div.lt-tw", t)); calc();
    }
    function calc() {
      res.innerHTML = "";
      if (!rows.length) { res.append(LT.note("Add a user to start.")); return; }
      if (rows.some(function (r) { return r.err.some(function (e) { return !isFinite(e) || e < 0; }); })) { res.append(h("p.lt-errmsg", "Error counts must be 0 or more.")); return; }
      V.forEach(function (v, j) {
        var n = rows.length, x = rows.reduce(function (s, r) { return s + (r.ok[j] ? 1 : 0); }, 0), ers = rows.map(function (r) { return r.err[j] || 0; }), ci = core.wald(x, n), rate = x / n * 100;
        res.append(h("h4", v), LT.stats([["Completion rate", F(rate, 3) + "% (" + x + " of " + n + ")"], ["95% range (adjusted Wald)", F(ci[0] * 100, 3) + "% to " + F(ci[1] * 100, 3) + "%"], ["Errors per task", F(mean(ers), 3)], ["Error-free users", ers.filter(function (e) { return !e; }).length + " of " + n]]),
          LT.bars([["This " + (V.length > 1 ? "version" : "system"), rate, rate >= 78 ? "b2" : "b1"], ["Sauro's average", 78, "b3"]], { max: 100, fmt: function (v) { return F(v, 3) + "%"; } }));
      });
      res.append(LT.note("With few users the true completion rate could be far from what you measured: the 95% range shows how far. Test more users to narrow it."));
    }
    el.append(tb, h("div.lt-acts", LT.btn("Add a user", function () { rows.push({ name: "U" + (rows.length + 1), ok: V.map(function () { return 1; }), err: V.map(function () { return 0; }) }); draw(); }), LT.btn("Remove last user", function () { rows.pop(); draw(); }), LT.btn("Lab example", function () { rows = (cfg.rows || []).map(function (r) { return { name: r[0], ok: r[1].slice(), err: r[2].slice() }; }); draw(); })), res);
    draw();
  });

  /* ===== Labs 1 and 2: a tiny timed usability test ===== */
  LT.register("hci-utest", function (el, cfg) {
    var L = cfg.layouts || [], tasks = cfg.tasks || [], li = 0, ti = -1, t0 = 0, errs = 0, log = [], stage = h("div"), info = h("div.lt-explain"), res = h("div");
    var lay = LT.select(L.map(function (l, i) { return [i, l.name]; }), 0, function () { li = +lay.value; reset(); }, "Layout");
    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
    function screen() {
      var l = L[li], rnd = LT.rng(li * 7 + 3), items = l.shuffle ? LT.shuffle(l.items, rnd) : l.items;
      stage.innerHTML = ""; var box = h("div.hm", h("div.hm-bar", h("span", l.title || "Student portal"), h("span.hm-muted", "Task " + (ti + 1) + " of " + tasks.length)));
      (l.groups || [{ items: items }]).forEach(function (g) {
        if (g.name) box.append(h("div.hm-muted", g.name));
        box.append(h("div.hc-grid", { style: { "grid-template-columns": "repeat(" + (l.cols || 3) + ", minmax(0, 1fr))" } }, g.items.map(function (it) { return h("button.btn.small" + (l.plain ? ".ghost" : ""), { type: "button", onclick: function () { hit(it); } }, it); })));
      });
      stage.append(box);
    }
    function hit(it) {
      if (ti < 0 || ti >= tasks.length) return;
      if (it === tasks[ti].target) { log.push([tasks[ti].text, 1, (now() - t0) / 1000, errs]); next(); }
      else { errs++; info.textContent = "Not that one (" + errs + " wrong click" + (errs > 1 ? "s" : "") + "). Task: " + tasks[ti].text; }
    }
    function next() { ti++; errs = 0; if (ti >= tasks.length) { stage.innerHTML = ""; info.textContent = "Test finished. Switch layout and run it again to compare."; show(); return; } info.textContent = "Task: " + tasks[ti].text; screen(); t0 = now(); }
    function giveUp() { if (ti < 0 || ti >= tasks.length) return; log.push([tasks[ti].text, 0, (now() - t0) / 1000, errs]); next(); }
    function reset() { ti = -1; log = []; stage.innerHTML = ""; res.innerHTML = ""; info.textContent = "Press Start. The clock runs from the moment each task appears until you click the right item."; }
    function show() {
      var n = log.length, ok = log.filter(function (r) { return r[1]; }).length, tbe = mean(log.map(function (r) { return r[1] / Math.max(r[2], 0.01); })), all = log.reduce(function (s, r) { return s + r[2]; }, 0), okT = log.reduce(function (s, r) { return s + r[1] * r[2]; }, 0);
      res.innerHTML = ""; res.append(h("h4", L[li].name), LT.table(["Task", "Completed", "Time (s)", "Wrong clicks"], log.map(function (r) { return [r[0], r[1] ? "yes" : "gave up", F(r[2], 3), r[3]]; })),
        LT.stats([["Completion rate", F(ok / n * 100, 3) + "%"], ["Errors per task", F(mean(log.map(function (r) { return r[3]; })), 3)], ["Mean time", F(all / n, 3) + " s"], ["Time-based efficiency", F(tbe * 60, 3) + " goals/min"], ["Relative efficiency", F(all ? okT / all * 100 : 0, 3) + "%"]]));
    }
    el.append(LT.row(LT.field("Layout", lay), LT.btn("Start the test", function () { reset(); next(); }, "primary"), LT.btn("Give up this task", giveUp)), info, stage, res);
    reset();
  });

  /* ===== Lab 2: efficiency calculator ===== */
  core.effic = function (R) { var tbe = mean(R.map(function (r) { return r[1] > 0 ? r[0] / r[1] : 0; })), all = R.reduce(function (s, r) { return s + r[1]; }, 0), ok = R.reduce(function (s, r) { return s + r[0] * r[1]; }, 0); return { tbe: tbe, rel: all ? ok / all * 100 : 0, eff: mean(R.map(function (r) { return r[0]; })) * 100 }; };
  LT.register("hci-effic", function (el, cfg) {
    var rows = (cfg.rows || [["U1", "T1", 1, 1]]).map(function (r) { return r.slice(); }), tb = h("div"), res = h("div");
    function draw() {
      tb.innerHTML = ""; tb.append(h("div.lt-tw", h("table.lt-tbl", h("thead", h("tr", ["User", "Task", "Completed (n)", "Time t (s)"].map(function (x) { return h("th", x); }))), h("tbody", rows.map(function (r) {
        var c = chk(r[2], "Completed"), t = LT.input(r[3], { type: "number", min: 0, step: "any", label: "Time in seconds" });
        c.addEventListener("change", function () { r[2] = c.checked ? 1 : 0; calc(); }); t.addEventListener("input", function () { r[3] = parseFloat(t.value); calc(); });
        return h("tr", h("td", LT.input(r[0], { size: 4, label: "User", on: function () { r[0] = this.value; } })), h("td", LT.input(r[1], { size: 4, label: "Task", on: function () { r[1] = this.value; } })), h("td", c), h("td", t));
      }))))); calc();
    }
    function calc() {
      res.innerHTML = "";
      if (!rows.length) return;
      if (rows.some(function (r) { return !isFinite(r[3]) || r[3] <= 0; })) { res.append(h("p.lt-errmsg", "Every time must be a number above 0.")); return; }
      var users = {}, tasks = {}; rows.forEach(function (r) { users[r[0]] = 1; tasks[r[1]] = 1; });
      var e = core.effic(rows.map(function (r) { return [r[2], r[3]]; })), parts = rows.map(function (r) { return r[2] + "/" + F(r[3], 3); });
      res.append(LT.stats([["N tasks × R users", Object.keys(tasks).length + " × " + Object.keys(users).length + " = " + rows.length + " attempts"], ["Time-based efficiency", F(e.tbe, 4) + " goals/s = " + F(e.tbe * 60, 4) + " goals/min"], ["Overall relative efficiency", F(e.rel, 4) + "%"], ["Effectiveness", F(e.eff, 4) + "%"]]),
        LT.out(), LT.bars(rows.map(function (r) { return [r[0] + " " + r[1], r[3], r[2] ? "b2" : "b1"]; }), { fmt: function (v) { return F(v, 3) + " s"; } }));
      res.children[1].textContent = "Time-based efficiency = (" + parts.join(" + ") + ") ÷ " + rows.length + "\nRelative efficiency = time of completed attempts ÷ all time × 100";
    }
    el.append(tb, h("div.lt-acts", LT.btn("Add an attempt", function () { rows.push(["U" + (rows.length + 1), "T1", 1, 10]); draw(); }), LT.btn("Remove last", function () { rows.pop(); draw(); }), LT.btn("Lab example", function () { rows = (cfg.rows || []).map(function (r) { return r.slice(); }); draw(); })), res,
      LT.note("Each row is one attempt: one user on one task. A failed attempt counts 0 on top but its time still counts below the line."));
    draw();
  });

  /* ===== Lab 2: Fitts' law test ===== */
  core.fittsID = function (D, W) { return Math.log2(D / W + 1); };
  LT.register("hci-fitts", function (el, cfg) {
    var N = cfg.trials || 16, stage = h("div.hc-stage"), info = h("div.lt-explain"), res = h("div"), data = [], last = null, t0 = 0, miss = 0, rnd = LT.rng(9), on = false;
    var sizes = [16, 28, 44, 64], dists = [80, 160, 260];
    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
    function place() {
      stage.innerHTML = ""; var r = stage.getBoundingClientRect(), Wd = r.width || 600, Ht = r.height || 300, w = sizes[Math.floor(rnd() * sizes.length)], d = dists[Math.floor(rnd() * dists.length)], from = last || [Wd / 2, Ht / 2], x, y, k = 0;
      do { var a = rnd() * 2 * Math.PI; x = from[0] + d * Math.cos(a); y = from[1] + d * Math.sin(a); k++; } while ((x < w / 2 + 4 || y < w / 2 + 4 || x > Wd - w / 2 - 4 || y > Ht - w / 2 - 4) && k < 60);
      x = LT.clamp(x, w / 2 + 4, Wd - w / 2 - 4); y = LT.clamp(y, w / 2 + 4, Ht - w / 2 - 4);
      var b = h("button.hc-dot", { type: "button", "aria-label": "Target", style: { left: x + "px", top: y + "px", width: w + "px", height: w + "px" } });
      b.addEventListener("click", function (e) { e.stopPropagation(); var t = now(), D = Math.hypot(x - from[0], y - from[1]); if (last) data.push([core.fittsID(Math.max(D, 1), w), (t - t0) / 1000, D, w]); last = [x, y]; t0 = t; info.textContent = data.length + " of " + N + " targets timed. Misses: " + miss + "."; if (data.length >= N) finish(); else place(); });
      stage.append(b);
    }
    stage.addEventListener("click", function () { if (on) { miss++; info.textContent = "Missed. Click inside the circle."; } });
    function finish() { on = false; stage.innerHTML = ""; show(); }
    function sim() { data = []; var r = LT.rng(4); for (var i = 0; i < N; i++) { var w = sizes[i % 4], d = dists[i % 3], id = core.fittsID(d, w); data.push([id, 0.12 + 0.17 * id + (r() - 0.5) * 0.08, d, w]); } show(true); }
    function show(simd) {
      res.innerHTML = ""; if (data.length < 3) return;
      var f = linfit(data.map(function (d) { return [d[0], d[1]]; })), tp = mean(data.map(function (d) { return d[0] / d[1]; })), xs = data.map(function (d) { return d[0]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      res.append(LT.chart([{ name: simd ? "simulated trials" : "your trials", pts: data.map(function (d) { return [d[0], d[1]]; }), cls: "s1", dots: true, noline: true }, { name: "MT = a + b·ID", pts: [[x0, f.a + f.b * x0], [x1, f.a + f.b * x1]], cls: "s0" }], { xl: "ID = log2(D/W + 1) bits", yl: "movement time (s)", h: 230 }),
        LT.stats([["a (intercept)", F(f.a, 3) + " s"], ["b (slope)", F(f.b, 3) + " s/bit"], ["Throughput", F(tp, 3) + " bits/s"], ["Misses", simd ? "-" : miss]]),
        LT.note("Far, small targets have a high index of difficulty (ID) and take longer. Big buttons close to where the pointer already is are fastest."));
    }
    el.append(h("div.lt-acts", LT.btn("Start the test", function () { data = []; last = null; miss = 0; on = true; res.innerHTML = ""; info.textContent = "Click the circle. The first click only sets the start point."; place(); t0 = now(); }, "primary"), LT.btn("Show simulated results", sim)), info, stage, res);
    info.textContent = "Press Start and click " + (N + 1) + " circles as quickly and accurately as you can.";
  });
  /* ===== Lab 3: SUS questionnaire and SUS table ===== */
  var SUSQ = ["I think that I would like to use this system frequently.", "I found the system unnecessarily complex.", "I thought the system was easy to use.", "I think that I would need the support of a technical person to be able to use this system.", "I found the various functions in this system were well integrated.", "I thought there was too much inconsistency in this system.", "I would imagine that most people would learn to use this system very quickly.", "I found the system very cumbersome to use.", "I felt very confident using the system.", "I needed to learn a lot of things before I could get going with this system."];
  core.sus = function (a) { if (a.length !== 10 || a.some(function (v) { return !(v >= 1 && v <= 5 && v === Math.round(v)); })) return null; return a.reduce(function (s, v, i) { return s + (i % 2 === 0 ? v - 1 : 5 - v); }, 0) * 2.5; };
  core.susGrade = function (s) { var g = [[84.1, "A+"], [80.8, "A"], [78.9, "A-"], [77.2, "B+"], [74.1, "B"], [72.6, "B-"], [71.1, "C+"], [65, "C"], [62.7, "C-"], [51.7, "D"]]; for (var i = 0; i < g.length; i++) if (s >= g[i][0]) return g[i][1]; return "F"; };
  core.susAdj = function (s) { var A = [[12.5, "Worst imaginable"], [20.3, "Awful"], [35.7, "Poor"], [50.9, "OK"], [71.4, "Good"], [85.5, "Excellent"], [90.9, "Best imaginable"]]; return A.reduce(function (b, x) { return Math.abs(x[0] - s) < Math.abs(b[0] - s) ? x : b; })[1]; };
  function susVerdict(s) { return [["SUS score", F(s, 4)], ["Against the average of 68", s >= 68 ? "above average" : "below average"], ["Curved grade (Sauro and Lewis)", core.susGrade(s)], ["Closest adjective (Bangor and colleagues)", core.susAdj(s)]]; }
  LT.register("hci-sus", function (el, cfg) {
    var res = h("div");
    if (cfg.mode === "table") {
      var ta = h("textarea.lt-mono", { rows: 6, "aria-label": "Answers, one participant per line" }); ta.value = (cfg.rows || ["4 2 5 1 4 2 5 2 4 1"]).join("\n");
      var run = function () {
        res.innerHTML = ""; var L = ta.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean), sc = [], rows = [];
        L.forEach(function (l, i) { var a = nums(l), s = core.sus(a); rows.push(["P" + (i + 1), LT.esc(l), s == null ? '<span class="lt-badc">needs 10 answers from 1 to 5</span>' : F(s, 4), s == null ? "-" : a.reduce(function (x, y) { return x + y; }, 0) * 2]); if (s != null) sc.push(s); });
        res.append(LT.table(["Participant", "Answers", "SUS", "Wrong method: raw sum × 2"], rows));
        if (!sc.length) return; var m = mean(sc);
        res.append(LT.stats([["Participants scored", sc.length], ["Mean SUS", F(m, 4)], ["Standard deviation", F(sd(sc), 4)]].concat(susVerdict(m).slice(1))), LT.bars(sc.map(function (s, i) { return ["P" + (i + 1), s, s >= 68 ? "b2" : "b1"]; }).concat([["Benchmark", 68, "b3"]]), { max: 100, fmt: function (v) { return F(v, 3); } }),
          LT.note("The last column shows the common mistake of adding the raw answers: it rewards agreeing with the negative statements."));
      };
      ta.addEventListener("input", run);
      el.append(LT.field("One participant per line: 10 answers from 1 (strongly disagree) to 5 (strongly agree)", ta), h("div.lt-acts", LT.btn("Add a random participant", function () { var r = []; for (var i = 0; i < 10; i++) r.push(1 + Math.floor(Math.random() * 5)); ta.value += "\n" + r.join(" "); run(); }), LT.btn("All 3s", function () { ta.value += "\n3 3 3 3 3 3 3 3 3 3"; run(); }), LT.btn("All 5s", function () { ta.value += "\n5 5 5 5 5 5 5 5 5 5"; run(); })), res);
      run(); return;
    }
    var ans = (cfg.answers || [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]).slice(), body = h("div");
    SUSQ.forEach(function (q, i) {
      var name = LT.uid("sus"), g = h("div.lt-row", { role: "radiogroup", "aria-label": "Statement " + (i + 1) }, [1, 2, 3, 4, 5].map(function (v) { var r = h("input", { type: "radio", name: name, value: v, "aria-label": "Answer " + v }); r.checked = ans[i] === v; r.addEventListener("change", function () { ans[i] = v; calc(); }); return h("label", { style: { display: "inline-flex", gap: ".2rem", "align-items": "center" } }, r, String(v)); }));
      body.append(h("div", { style: { "border-bottom": "1px solid var(--line)", padding: ".3rem 0" } }, h("span", (i + 1) + ". " + q + " "), h("small.lt-pill." + (i % 2 ? "bad" : "ok"), i % 2 ? "negative" : "positive"), g));
    });
    function calc() { var s = core.sus(ans); res.innerHTML = ""; res.append(LT.table(["Item", "Answer", "Rule", "Contribution"], ans.map(function (a, i) { return [i + 1, a, i % 2 ? "5 − answer" : "answer − 1", i % 2 ? 5 - a : a - 1]; })), LT.stats([["Sum of contributions", s / 2.5], ["× 2.5", F(s, 4)]].concat(susVerdict(s).slice(1)))); }
    el.append(h("div.lt-split", h("div", body), res)); calc();
  });

  /* ===== Labs 4 to 8: spot the broken heuristic ===== */
  LT.register("hci-spot", function (el, cfg) {
    var items = cfg.items || [], i = 0, score = 0, done = {}, head = h("div.lt-qhead"), mock = h("div"), qa = h("div"), fb = h("div"), fix = h("div");
    function show() {
      var it = items[i]; head.innerHTML = "<span>Screen " + (i + 1) + " of " + items.length + "</span><span>Score " + score + "</span>";
      mock.innerHTML = ""; mock.append(h("p.lt-qtext", { html: it.title }), h("div", { html: it.bad })); fb.innerHTML = ""; fix.innerHTML = "";
      qa.innerHTML = ""; qa.append(h("p", it.q || "Which heuristic does this screen break?"), h("div.lt-qopts", it.o.map(function (o, k) {
        return h("button.lt-qopt", { type: "button", onclick: function () {
          if (done[i] != null) return; done[i] = k; if (k === it.a) score++;
          [].forEach.call(this.parentNode.children, function (b, j) { b.disabled = true; if (j === it.a) b.classList.add("ok"); }); if (k !== it.a) this.classList.add("bad");
          head.lastChild.textContent = "Score " + score;
          fb.innerHTML = '<div class="lt-explain"><b class="' + (k === it.a ? "lt-good" : "lt-badc") + '">' + (k === it.a ? "Right." : "Not quite.") + "</b> " + it.why + "</div>";
          [].forEach.call(mock.querySelectorAll("[data-bad]"), function (x) { x.classList.add("hm-bad"); });
          fix.append(h("p", h("b", "A fixed version:")), h("div", { html: it.good }));
        } }, h("span", o));
      })));
    }
    if (!items.length) { el.textContent = "No screens."; return; }
    el.append(head, h("div.lt-split", mock, h("div", qa, fb)), fix, h("div.lt-acts", LT.btn("◀ Previous", function () { i = (i - 1 + items.length) % items.length; show(); }), LT.btn("Next screen ▶", function () { i = (i + 1) % items.length; show(); })));
    show();
  });

  /* ===== Lab 4: response time and the feedback it needs ===== */
  LT.css("hci-b", ".hc-spin{display:inline-block;width:1.2rem;height:1.2rem;border:3px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:hcSpin .8s linear infinite;vertical-align:middle}@keyframes hcSpin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.hc-spin{animation-duration:3s}}");
  core.need = function (s) { return s <= 0.1 ? 0 : s <= 1 ? 1 : s <= 10 ? 2 : 3; };
  LT.register("hci-feedback", function (el, cfg) {
    var FB = ["No feedback", "Button changes state", "Spinner", "Progress bar with Cancel"], NEED = ["Up to 0.1 s feels instant: just show the result.", "0.1 to 1 s: the flow of thought holds, but show that the click was received.", "1 to 10 s: attention wanders, so show a busy indicator.", "Over 10 s: users switch tasks, so show how much is done, the time left and a Cancel button."];
    var dur = LT.select([["0.05", "0.05 s (search as you type)"], ["0.6", "0.6 s (add to cart)"], ["4", "4 s (save an order)"], ["15", "15 s (export a report)"]], cfg.dur || "4", null, "Operation time"), fb = LT.select(FB.map(function (f, i) { return [i, f]; }), 0, null, "Feedback"), stage = h("div.hm"), verdict = h("div"), timer = null, t0 = 0;
    function stop(msg) { if (timer) clearInterval(timer); timer = null; stage.innerHTML = ""; stage.append(h("div.hm-bar", "Stock order"), h("p" + (msg === "cancel" ? ".hm-err" : ".hm-ok"), msg === "cancel" ? "Cancelled. Nothing was changed." : "Done: order saved.")); }
    function go() {
      if (timer) return; var D = +dur.value, f = +fb.value; t0 = Date.now();
      stage.innerHTML = ""; var btn = h("span.hm-btn" + (f >= 1 ? ".pri" : ""), f >= 1 ? "Saving..." : "Save order"), bar = h("div.lt-prog", h("i")), pct = h("span.hm-muted"), cancel = LT.btn("Cancel", function () { stop("cancel"); });
      stage.append(h("div.hm-bar", "Stock order"), h("div.hm-row", btn, f >= 2 ? h("span.hc-spin", { role: "img", "aria-label": "Busy" }) : null), f === 3 ? h("div", bar, pct, h("div", cancel)) : null);
      timer = setInterval(function () { var e = (Date.now() - t0) / 1000; if (f === 3) { bar.firstChild.style.width = Math.min(100, e / D * 100) + "%"; pct.textContent = Math.round(Math.min(100, e / D * 100)) + "% done, about " + Math.max(0, Math.ceil(D - e)) + " s left"; } if (e >= D) stop(); }, 100);
      var need = core.need(D); verdict.innerHTML = ""; verdict.append(LT.stats([["Recommended", FB[need]], ["You chose", FB[f]]]), LT.note(NEED[need] + " " + (f < need ? "<b class=\"lt-badc\">Too little feedback: users may click again or think the system froze.</b>" : f > need ? "More than needed: a spinner or bar that flashes for a moment can distract." : "<b class=\"lt-good\">A good match.</b>")));
    }
    el.append(LT.row(LT.field("Operation time", dur), LT.field("Feedback", fb), LT.btn("Click Save", go, "primary")), stage, verdict);
    stage.append(h("div.hm-bar", "Stock order"), h("span.hm-btn", "Save order"));
  });

  /* ===== Lab 5: undo, redo and cancel ===== */
  LT.register("hci-undo", function (el, cfg) {
    var notes = (cfg.notes || ["Buy milk", "Lab report due Friday", "Call Ali"]).map(function (t) { return { t: t, done: false }; }), U = [], R = [], asks = 0;
    var mode = LT.select([["undo", "Undo and redo"], ["confirm", "\"Are you sure?\" before delete, no undo"]], "undo", draw, "Safety style");
    var inp = LT.input("", { size: 24, label: "New note", mono: false, ph: "New note" }), list = h("div.hm"), stacks = h("div"), msg = h("div.lt-explain");
    function act(c) { c.go(); U.push(c); R = []; msg.textContent = c.name + ". " + (mode.value === "undo" ? "You can take it back with Undo (Ctrl+Z)." : ""); draw(); }
    function undo() { if (mode.value !== "undo") return; var c = U.pop(); if (!c) { msg.textContent = "Nothing to undo."; return; } c.back(); R.push(c); msg.textContent = "Undone: " + c.name; draw(); }
    function redo() { if (mode.value !== "undo") return; var c = R.pop(); if (!c) { msg.textContent = "Nothing to redo."; return; } c.go(); U.push(c); msg.textContent = "Redone: " + c.name; draw(); }
    function del(i) {
      var n = notes[i], c = { name: "Deleted \"" + n.t + "\"", go: function () { notes.splice(notes.indexOf(n), 1); }, back: function () { notes.splice(Math.min(i, notes.length), 0, n); } };
      if (mode.value === "confirm") { asks++; list.querySelectorAll(".hm-row")[i].append(h("span.hm-err", " Are you sure? "), LT.btn("Yes", function () { c.go(); msg.textContent = c.name + " for good: there is no way back."; draw(); }), LT.btn("No", draw)); return; }
      act(c);
    }
    function draw() {
      list.innerHTML = ""; list.append(h("div.hm-bar", h("span", "My notes"), h("span.hm-muted", notes.length + " notes")));
      notes.forEach(function (n, i) { var c = chk(n.done, "Done"); c.addEventListener("change", function () { act({ name: (n.done ? "Unticked" : "Ticked") + " \"" + n.t + "\"", go: function () { n.done = !n.done; }, back: function () { n.done = !n.done; } }); }); list.append(h("div.hm-row", c, h("span", { style: { "text-decoration": n.done ? "line-through" : "none", flex: "1" } }, n.t), LT.btn("Delete", function () { del(i); }))); });
      stacks.innerHTML = ""; if (mode.value === "undo") stacks.append(h("div.lt-split", h("div", h("b", "Undo stack (newest at the bottom)"), LT.out()), h("div", h("b", "Redo stack"), LT.out())));
      if (mode.value === "undo") { stacks.querySelectorAll(".lt-out")[0].textContent = U.map(function (c) { return c.name; }).join("\n"); stacks.querySelectorAll(".lt-out")[1].textContent = R.map(function (c) { return c.name; }).join("\n"); }
      stacks.append(LT.stats([["Confirmation questions asked", asks]]));
    }
    el.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } else if ((e.ctrlKey || e.metaKey) && (e.key === "y" || e.key === "Y")) { e.preventDefault(); redo(); } });
    el.append(LT.field("Safety style", mode), LT.row(LT.field("New note", inp), LT.btn("Add", function () { var t = inp.value.trim(); if (!t) { msg.textContent = "Type a note first."; return; } inp.value = ""; var n = { t: t, done: false }; act({ name: "Added \"" + t + "\"", go: function () { notes.push(n); }, back: function () { notes.splice(notes.indexOf(n), 1); } }); }, "primary"), LT.btn("Undo", undo), LT.btn("Redo", redo)), msg, list, stacks,
      LT.note("Each action is stored as a command that knows how to do and undo itself. Delete a note, then press Undo. Switch the style to compare how often the user is interrupted."));
    draw();
  });

  /* ===== Lab 6: error prevention in a form ===== */
  core.phone = function (s, forgiving) { var t = forgiving ? s.replace(/[\s\-().]/g, "").replace(/^\+92/, "0").replace(/^0092/, "0") : s; return /^03\d{9}$/.test(t) ? t : null; };
  LT.register("hci-form", function (el, cfg) {
    var cities = cfg.cities || ["Lahore", "Karachi", "Islamabad", "Faisalabad", "Multan", "Sargodha", "Gujrat", "Peshawar", "Quetta"], o = { con: false, forg: false, sug: false, inl: false }, tries = 0, fixed = 0, form = h("div.hm"), res = h("div");
    var tog = h("div.lt-row", [["con", "Constraints (date picker, number spinner)"], ["forg", "Forgiving formatting"], ["sug", "Suggestions for the city"], ["inl", "Inline validation"]].map(function (k) { var c = chk(false, k[1]); c.addEventListener("change", function () { o[k[0]] = c.checked; build(); }); return h("label.lt-field", h("span", k[1]), c); }));
    var F_ = {}, msgs = {};
    function check(k) {
      var v = F_[k].value.trim();
      if (k === "phone") { if (!v) return "Enter your mobile number."; var p = core.phone(v, o.forg); if (!p) return o.forg ? "Use a Pakistani mobile number such as 0300 1234567." : "Type exactly 11 digits starting with 03, with no spaces or dashes."; if (p !== v) { F_[k].value = p; fixed++; } return ""; }
      if (k === "dob") { if (!v) return "Enter your date of birth."; var d = o.con ? new Date(v + "T00:00") : (function () { var m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) return null; var x = new Date(+m[3], m[2] - 1, +m[1]); return x.getDate() === +m[1] && x.getMonth() === m[2] - 1 ? x : null; })(); if (!d || isNaN(d)) return "Use the format dd/mm/yyyy, with a real date."; var y = d.getFullYear(); if (y < 1950 || y > new Date().getFullYear() - 15) return "Applicants must be born between 1950 and " + (new Date().getFullYear() - 15) + "."; return ""; }
      if (k === "city") { if (!v) return "Enter your city."; var c = cities.filter(function (x) { return x.toLowerCase() === v.toLowerCase(); })[0]; if (!c) return "We do not have a campus in \"" + v + "\". Choose one of: " + cities.join(", ") + "."; if (c !== v) { F_[k].value = c; fixed++; } return ""; }
      if (k === "qty") { var n = Number(v); if (!v || n !== Math.round(n) || n < 1 || n > 6) return "Choose 1 to 6 tickets."; return ""; }
    }
    function build() {
      form.innerHTML = ""; F_.phone = LT.input("", { label: "Mobile number", ph: o.forg ? "0300 1234567" : "03001234567" });
      F_.dob = o.con ? h("input", { type: "date", min: "1950-01-01", max: (new Date().getFullYear() - 15) + "-12-31", "aria-label": "Date of birth" }) : LT.input("", { label: "Date of birth", ph: "dd/mm/yyyy" });
      var dl = LT.uid("cities"); F_.city = h("input", { type: "text", list: o.sug ? dl : null, "aria-label": "City", autocomplete: "off" });
      F_.qty = o.con ? h("input", { type: "number", min: 1, max: 6, step: 1, value: 1, "aria-label": "Tickets" }) : LT.input("", { label: "Tickets", ph: "1 to 6" });
      form.append(h("div.hm-bar", "Bus ticket booking"));
      [["phone", "Mobile number"], ["dob", "Date of birth"], ["city", "City"], ["qty", "Number of tickets"]].forEach(function (k) {
        msgs[k[0]] = h("div.hm-err"); if (o.inl) F_[k[0]].addEventListener("blur", function () { msgs[k[0]].textContent = check(k[0]); });
        form.append(h("div", { style: { margin: ".3rem 0" } }, LT.field(k[1], F_[k[0]]), msgs[k[0]]));
      });
      if (o.sug) form.append(h("datalist", { id: dl }, cities.map(function (c) { return h("option", { value: c }); })));
      form.append(h("div.lt-acts", LT.btn("Book", submit, "primary")));
    }
    function submit() {
      tries++; var errs = ["phone", "dob", "city", "qty"].map(function (k) { var m = check(k); msgs[k].textContent = o.inl ? m : ""; return m; }).filter(Boolean);
      res.innerHTML = ""; res.append(errs.length ? h("div.hm-err", h("b", "The booking was not sent:"), h("ul", errs.map(function (e) { return h("li", e); }))) : h("p.lt-good", "Booked. Every value was accepted."), LT.stats([["Submit attempts", tries], ["Problems found this time", errs.length], ["Slips fixed by the form itself", fixed]]));
    }
    el.append(tog, h("div.lt-split", form, res), LT.note("Fill the form with the settings off, then switch them on one at a time and fill it again with the same mistakes (spaces in the phone number, \"lahore\" in small letters, 31/02/2005). Count how many errors each technique prevents."));
    build();
  });

  /* ===== Lab 6: recognition against recall ===== */
  LT.register("hci-memory", function (el, cfg) {
    var pool = cfg.pool || ["anchor", "candle", "garden", "pencil", "rocket", "window", "basket", "violin", "ladder", "mirror", "carpet", "button", "jacket", "kettle", "planet", "saddle"], n = cfg.n || 8, words, phase = 0, box = h("div"), res = h("div"), scores = {};
    function start() { words = LT.shuffle(pool).slice(0, n); phase = 1; scores = {}; res.innerHTML = ""; draw(); }
    function draw() {
      box.innerHTML = "";
      if (phase === 0) box.append(LT.note("You will see " + n + " words. Study them, then (1) write them from memory, (2) pick them from a longer list."), LT.btn("Show the words", start, "primary"));
      if (phase === 1) box.append(h("div.lt-cells", words.map(function (w) { return h("span.lt-cell", w); })), LT.btn("I have memorised them", function () { phase = 2; draw(); }, "primary"));
      if (phase === 2) { var ta = h("textarea", { rows: 3, "aria-label": "Words you remember", placeholder: "Type every word you remember" }); box.append(h("p", h("b", "Recall: "), "write the words you remember, in any order."), ta, LT.btn("Check my recall", function () { var got = ta.value.toLowerCase().split(/[\s,]+/).filter(function (w, i, a) { return words.indexOf(w) >= 0 && a.indexOf(w) === i; }); scores.recall = got.length; phase = 3; draw(); }, "primary")); }
      if (phase === 3) { var pick = {}, opts = LT.shuffle(pool); box.append(h("p", h("b", "Recognition: "), "tick the words you saw."), h("div.lt-acts", opts.map(function (w) { var b = LT.btn(w, function () { pick[w] = !pick[w]; b.classList.toggle("on", !!pick[w]); }); return b; })), LT.btn("Check my recognition", function () { var hits = words.filter(function (w) { return pick[w]; }).length, fa = Object.keys(pick).filter(function (w) { return pick[w] && words.indexOf(w) < 0; }).length; scores.rec = hits; scores.fa = fa; phase = 4; draw(); }, "primary")); }
      if (phase === 4) { box.append(LT.bars([["Recall (from memory)", scores.recall, "b1"], ["Recognition (from a list)", scores.rec, "b2"]], { max: n, fmt: function (v) { return v + " of " + n; } }), LT.note("Wrong ticks in recognition: " + scores.fa + ". Most people score clearly higher on recognition: seeing an item gives a cue, recall gives none. That is why menus beat typed commands for occasional users."), LT.btn("Try again with new words", start)); }
    }
    el.append(box, res); draw();
  });

  /* ===== Sorting game: put each item in the right group ===== */
  LT.register("hci-sort", function (el, cfg) {
    var cats = cfg.cats || ["A", "B"], items = cfg.items || [], pick = {}, box = h("div"), res = h("div"), order = LT.shuffle(items.map(function (x, i) { return i; }));
    function draw(checked) {
      box.innerHTML = "";
      order.forEach(function (k, n) {
        var it = items[k], row = h("div", { style: { "border-bottom": "1px solid var(--line)", padding: ".35rem 0" } }, h("div", { html: (n + 1) + ". " + it.t }));
        row.append(h("div.lt-acts", cats.map(function (c, j) { var b = LT.btn(c, function () { pick[k] = j; draw(); }); if (pick[k] === j) b.classList.add("on"); return b; })));
        if (checked && pick[k] != null) row.append(h("div.lt-explain", { html: '<b class="' + (pick[k] === it.a ? "lt-good" : "lt-badc") + '">' + (pick[k] === it.a ? "Right: " : "It is " + LT.esc(cats[it.a]) + ": ") + "</b>" + it.why }));
        box.append(row);
      });
    }
    function check() { var done = Object.keys(pick).length, ok = Object.keys(pick).filter(function (k) { return pick[k] === items[k].a; }).length; res.innerHTML = ""; res.append(LT.stats([["Answered", done + " of " + items.length], ["Correct", ok]])); if (done < items.length) res.append(LT.note("Unanswered items are skipped.")); draw(true); }
    el.append(h("p", "Choose a group for each item, then press Check."), box, h("div.lt-acts", LT.btn("Check", check, "primary"), LT.btn("Clear", function () { pick = {}; res.innerHTML = ""; order = LT.shuffle(order); draw(); })), res);
    draw();
  });

  /* ===== Lab 7: keystroke-level model ===== */
  var KLM = { K: [0.28, "Key press"], P: [1.1, "Point with the mouse"], B: [0.1, "Mouse button down or up"], H: [0.4, "Move hand between mouse and keyboard"], M: [1.35, "Mental preparation"] };
  core.klm = function (s, k) { var t = 0, bad = [], toks = String(s).toUpperCase().replace(/[\s,]+/g, "").match(/W\d+(\.\d+)?|[KPBHM]|./g) || []; toks.forEach(function (o) { if (o[0] === "W") t += parseFloat(o.slice(1)); else if (KLM[o]) t += o === "K" ? k : KLM[o][0]; else bad.push(o); }); return { t: t, toks: toks, bad: bad }; };
  LT.register("hci-klm", function (el, cfg) {
    var methods = (cfg.methods || [["Menu", "M H P B B P B B H"], ["Toolbar button", "M H P B B H"], ["Keyboard shortcut", "M K K"]]).map(function (m) { return { name: m[0], ops: m[1] }; }), box = h("div"), res = h("div");
    var kSel = LT.select([[0.08, "0.08 s (fast typist, 135 wpm)"], [0.12, "0.12 s (good typist, 90 wpm)"], [0.2, "0.20 s (average skilled, 55 wpm)"], [0.28, "0.28 s (average non-secretary, 40 wpm)"], [0.5, "0.50 s (typing random letters)"], [1.2, "1.20 s (unfamiliar with keyboard)"]], cfg.k || 0.28, calc, "Time per key press");
    var per = LT.slider("Times per day", 1, 500, 1, cfg.perDay || 50, calc, function (v) { return v + "×"; });
    function draw() {
      box.innerHTML = ""; methods.forEach(function (m, i) {
        var nm = LT.input(m.name, { size: 16, mono: false, label: "Method name", on: function () { m.name = nm.value; calc(); } }), op = LT.input(m.ops, { size: 26, label: "Operators", on: function () { m.ops = op.value; calc(); } });
        box.append(LT.row(LT.field("Method " + (i + 1), nm), LT.field("Operators", op), LT.btn("Remove", function () { methods.splice(i, 1); draw(); calc(); })));
      });
    }
    function calc() {
      res.innerHTML = ""; var k = +kSel.value, R = methods.map(function (m) { return { m: m, r: core.klm(m.ops, k) }; });
      if (!R.length) { res.append(LT.note("Add a method.")); return; }
      var errs = R.filter(function (x) { return x.r.bad.length; }); if (errs.length) res.append(h("p.lt-errmsg", "Unknown operator in " + errs.map(function (x) { return x.m.name + " (" + x.r.bad.join(" ") + ")"; }).join(", ") + ". Use K, P, B, H, M or W followed by seconds of waiting, like W2."));
      res.append(LT.table(["Method", "Operators", "Count", "Time (s)"], R.map(function (x) { var c = {}; x.r.toks.forEach(function (o) { if (KLM[o] || o[0] === "W") c[o[0]] = (c[o[0]] || 0) + 1; }); return [LT.esc(x.m.name), "<code>" + LT.esc(x.r.toks.join(" ")) + "</code>", Object.keys(c).map(function (o) { return c[o] + o; }).join(" "), F(x.r.t, 4)]; })));
      var best = R.reduce(function (a, b) { return b.r.t < a.r.t ? b : a; }), worst = R.reduce(function (a, b) { return b.r.t > a.r.t ? b : a; });
      res.append(LT.bars(R.map(function (x) { return [LT.esc(x.m.name), x.r.t, x === best ? "b2" : "b1"]; }), { fmt: function (v) { return F(v, 3) + " s"; } }));
      if (R.length > 1) res.append(LT.note("Fastest: <b>" + LT.esc(best.m.name) + "</b>. Done " + per.input.value + " times a day it saves " + F((worst.r.t - best.r.t) * per.input.value, 3) + " s a day against " + LT.esc(worst.m.name) + ", about " + F((worst.r.t - best.r.t) * per.input.value * 250 / 3600, 3) + " hours over 250 working days."));
    }
    el.append(LT.table(["Operator", "Meaning", "Time"], Object.keys(KLM).map(function (o) { return ["<code>" + o + "</code>", KLM[o][1], o === "K" ? "set below" : KLM[o][0] + " s"]; }).concat([["<code>W2</code>", "Wait for the system (here 2 s)", "as written"]])), LT.row(LT.field("Time per key press", kSel), per), box,
      h("div.lt-acts", LT.btn("Add method", function () { methods.push({ name: "New method", ops: "M K" }); draw(); calc(); })), res);
    draw(); calc();
  });

  /* ===== Lab 7: Hick's law reaction test ===== */
  core.hick = function (n, a, b) { return a + b * Math.log2(n + 1); };
  LT.register("hci-hick", function (el, cfg) {
    var sets = cfg.sets || [2, 4, 8], per = cfg.per || 6, data = {}, lamps = h("div.lt-row"), msg = h("div.lt-explain"), res = h("div"), cur = null, t0 = 0, plan = [], timer = null;
    function lampRow(n) { lamps.innerHTML = ""; for (var i = 0; i < n; i++) (function (k) { lamps.append(h("div", { style: { "text-align": "center" } }, h("button.hc-lamp", { type: "button", "aria-label": "Lamp " + (k + 1), onclick: function () { hit(k); } }), h("div.hm-tiny", "key " + (k + 1)))); })(i); }
    function next() {
      if (!plan.length) { msg.textContent = "Block finished. Start another size or look at the results."; lampRow(0); show(); return; }
      var t = plan.shift(); lampRow(t.n); msg.textContent = "Get ready..."; cur = null;
      timer = setTimeout(function () { cur = t; t0 = performance.now(); lamps.querySelectorAll(".hc-lamp")[t.k].classList.add("on"); msg.textContent = "Press the lit lamp, or its number key."; }, 600 + Math.random() * 900);
    }
    function hit(k) { if (!cur) { msg.textContent = "Too early: wait for a lamp to light."; return; } var rt = performance.now() - t0, n = cur.n; (data[n] = data[n] || { rt: [], err: 0 }); if (k === cur.k) data[n].rt.push(rt); else data[n].err++; cur = null; next(); }
    function start(n) { clearTimeout(timer); plan = []; for (var i = 0; i < per; i++) plan.push({ n: n, k: Math.floor(Math.random() * n) }); next(); }
    el.addEventListener("keydown", function (e) { var d = parseInt(e.key, 10); if (cur && d >= 1 && d <= 9) { e.preventDefault(); hit(d - 1); } });
    function show() {
      res.innerHTML = ""; var P = Object.keys(data).filter(function (n) { return data[n].rt.length; }).map(function (n) { return [Math.log2(+n + 1), mean(data[n].rt)]; });
      res.append(LT.table(["Choices n", "log2(n + 1)", "Trials", "Wrong presses", "Mean time (ms)"], Object.keys(data).map(function (n) { return [n, F(Math.log2(+n + 1), 3), data[n].rt.length, data[n].err, data[n].rt.length ? Math.round(mean(data[n].rt)) : "-"]; })));
      if (P.length < 2) { res.append(LT.note("Test at least two sizes to fit the line RT = a + b × log2(n + 1).")); return; }
      var f = linfit(P), ch = LT.chart([{ name: "your means", pts: P, noline: true, dots: true, cls: "s0" }, { name: "fit", pts: [[1, f.a + f.b], [4, f.a + 4 * f.b]], cls: "s1" }], { xl: "log2(n + 1)", yl: "time (ms)" });
      res.append(h("div.lt-svgbox", ch), LT.stats([["a (base time)", Math.round(f.a) + " ms"], ["b (per bit)", Math.round(f.b) + " ms"], ["Predicted for 16 choices", Math.round(core.hick(16, f.a, f.b)) + " ms"]]), LT.note("Doubling the choices adds about one bit, so the time grows by roughly b each time, not twice as much. Real menus also need searching and reading, which Hick's law does not cover."));
    }
    el.append(h("div.lt-acts", sets.map(function (n) { return LT.btn(n + " choices", function () { start(n); }); }).concat([LT.btn("Fill with simulated results", function () { data = {}; var r = LT.rng(7); sets.concat([16]).forEach(function (n) { data[n] = { rt: [], err: 0 }; for (var i = 0; i < per; i++) data[n].rt.push(core.hick(n, 200, 150) + (r() - 0.5) * 80); }); show(); }), LT.btn("Reset", function () { data = {}; clearTimeout(timer); cur = null; lampRow(0); res.innerHTML = ""; })])), msg, lamps, res);
    msg.textContent = "Pick a number of choices. Each block has " + per + " trials.";
  });

  /* ===== Lab 8: error message checker ===== */
  core.errCheck = function (s) {
    var t = String(s), low = t.toLowerCase(), r = [];
    r.push(["Explicit: it says something went wrong", /(\berr|could ?n.?t|can.?t|cannot|not |unable|failed|missing|invalid|too |only |no |problem|wrong|need|must|required|isn.?t|doesn.?t|wasn.?t)/.test(low)]);
    r.push(["Human-readable: no codes or jargon", !/(\berr(or)?\s*[#:]?\s*\d|\b0x[0-9a-f]+|\b[A-Z]{2,}_[A-Z_]+\b|exception|null|undefined|stack|errno|\b\d{3}\b|syntax|fatal|abort)/i.test(t) && !/[A-Z]{6,}/.test(t)]);
    r.push(["Polite: no blame, no shouting", !/(illegal|invalid user|you failed|stupid|wrong input|bad input|user error|forbidden|!!)/.test(low) && t.replace(/[^A-Z]/g, "").length < Math.max(8, t.replace(/[^A-Za-z]/g, "").length * 0.5)]);
    r.push(["Precise: names the field or the value", /(\d|"|'|field|name|email|password|date|phone|number|amount|card|file|quantity|stock)/.test(low) && t.length > 25]);
    r.push(["Constructive: says how to fix it", /(try|please|use|enter|choose|check|change|remove|add|instead|can |should|make sure|reduce|pick|select|type)/.test(low)]);
    return r;
  };
  LT.register("hci-errmsg", function (el, cfg) {
    var pre = cfg.presets || [["Code", "ERR 409: QTY_EXCEEDS_INV_LVL"], ["Blaming", "Invalid input!!"], ["Better", "You asked for 5, but only 3 are in stock. Change the quantity to 3 or less."]];
    var ta = h("textarea", { rows: 3, "aria-label": "Error message" }), res = h("div");
    function run() { res.innerHTML = ""; var t = ta.value.trim(); if (!t) { res.append(LT.note("Type a message to check.")); return; } var r = core.errCheck(t), ok = r.filter(function (x) { return x[1]; }).length; res.append(h("div", r.map(function (x) { return h("div", h("span.lt-pill." + (x[1] ? "ok" : "bad"), x[1] ? "yes" : "no"), " " + x[0]); })), LT.stats([["Guidelines met", ok + " of 5"]])); }
    ta.addEventListener("input", run); ta.value = pre[0][1];
    el.append(presetRow(pre, function (p) { ta.value = p[1]; run(); }), LT.field("Error message", ta), res, LT.note("This checker only looks for simple word patterns, so treat it as a prompt for your own judgement, not a grade."));
    run();
  });

  /* ===== Lab 8: heuristic evaluation log ===== */
  var HEUR = ["1 Visibility of system status", "2 Match with the real world", "3 User control and freedom", "4 Consistency and standards", "5 Error prevention", "6 Recognition rather than recall", "7 Flexibility and efficiency", "8 Aesthetic and minimalist design", "9 Help with errors", "10 Help and documentation"], SEV = ["0 Not a problem", "1 Cosmetic", "2 Minor", "3 Major", "4 Catastrophe"];
  LT.register("hci-heval", function (el, cfg) {
    var key = "hci-heval-" + (cfg.key || "log"), list = [];
    try { list = JSON.parse(LT.store(key) || "null") || (cfg.findings || []).slice(); } catch (e) { list = (cfg.findings || []).slice(); }
    var where = LT.input("", { size: 18, mono: false, label: "Where", ph: "Screen or element" }), what = LT.input("", { size: 30, mono: false, label: "Problem", ph: "What goes wrong" }), hs = LT.select(HEUR.map(function (x, i) { return [i, x]; }), 0, null, "Heuristic"), sv = LT.select(SEV.map(function (x, i) { return [i, x]; }), 2, null, "Severity"), err = LT.err(), res = h("div"), out = LT.out();
    function save() { LT.store(key, JSON.stringify(list)); }
    function draw() {
      res.innerHTML = ""; var s = list.map(function (f, i) { return [f, i]; }).sort(function (a, b) { return b[0].s - a[0].s; });
      res.append(LT.table(["Severity", "Heuristic", "Where", "Problem", ""], s.map(function (x) { return [SEV[x[0].s], HEUR[x[0].h], LT.esc(x[0].w), LT.esc(x[0].p), ""]; })));
      [].forEach.call(res.querySelectorAll("tbody tr"), function (tr, j) { tr.lastChild.append(LT.btn("Delete", function () { list.splice(s[j][1], 1); save(); draw(); })); });
      var c = HEUR.map(function () { return 0; }); list.forEach(function (f) { c[f.h]++; });
      res.append(LT.bars(HEUR.map(function (x, i) { return [x, c[i], c[i] ? "b1" : ""]; }), { fmt: function (v) { return String(v); } }), LT.stats([["Findings", list.length], ["Major or worse", list.filter(function (f) { return f.s >= 3; }).length]]));
      out.textContent = s.map(function (x) { return "[" + SEV[x[0].s] + "] " + HEUR[x[0].h] + " | " + x[0].w + " | " + x[0].p; }).join("\n") || "No findings yet.";
    }
    el.append(LT.row(LT.field("Where", where), LT.field("Problem", what)), LT.row(LT.field("Heuristic", hs), LT.field("Severity", sv), LT.btn("Add finding", function () { if (!what.value.trim()) { err.textContent = "Describe the problem first."; return; } err.textContent = ""; list.push({ w: where.value.trim() || "-", p: what.value.trim(), h: +hs.value, s: +sv.value }); what.value = ""; save(); draw(); }, "primary")), err, res,
      h("details", h("summary", "Plain text for your report"), out), h("div.lt-acts", LT.btn("Load the example findings", function () { list = (cfg.findings || []).slice(); save(); draw(); }), LT.btn("Clear all", function () { list = []; save(); draw(); })), LT.note("Findings are saved in this browser only. Severity follows Nielsen's 0 to 4 scale."));
    draw();
  });

  /* ===== Lab 9: microwave panels, old against new ===== */
  function mmss(t) { return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); }
  core.oldWave = function () {
    var s = { mode: "idle", d: "", p: 100, msg: "" };
    return {
      keys: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Time cook", "0", "Power level", "Stop/Clear", "Start"], cols: 3,
      press: function (k) {
        s.msg = "";
        if (/^\d$/.test(k)) { if (s.mode === "time") s.d = (s.d + k).slice(-4); else if (s.mode === "power") { s.p = k === "0" ? 100 : +k * 10; s.mode = "set"; } else s.msg = "beep"; return; }
        if (k === "Time cook") { s.mode = "time"; s.d = ""; } else if (k === "Power level") s.mode = "power"; else if (k === "Stop/Clear") { s.mode = "idle"; s.d = ""; s.p = 100; }
        else if (k === "Start") { var d = ("0000" + s.d).slice(-4), t = +d.slice(0, 2) * 60 + +d.slice(2); if (!t) { s.msg = "beep"; return; } s.mode = "cook"; return { t: t, p: s.p }; }
      },
      show: function () { if (s.msg) return "  --  "; var d = ("0000" + s.d).slice(-4); if (s.mode === "power") return "PL  "; if (s.mode === "cook") return d.slice(0, 2) + ":" + d.slice(2) + " *"; if (s.mode === "idle" && !s.d) return "  :  "; return d.slice(0, 2) + ":" + d.slice(2) + (s.p !== 100 ? " P" + s.p / 10 : ""); }
    };
  };
  core.newWave = function () {
    var s = { t: 0, p: 100, cook: false, msg: "" };
    return {
      keys: ["+1 min", "+30 s", "+10 s", "−10 s", "Low 30%", "Medium 50%", "High 100%", "Clear", "Start"], cols: 2,
      press: function (k) {
        s.msg = ""; var add = { "+1 min": 60, "+30 s": 30, "+10 s": 10, "−10 s": -10 }[k];
        if (add) { s.t = Math.max(0, Math.min(5940, s.t + add)); return; }
        if (/%/.test(k)) { s.p = parseInt(k.replace(/\D+/g, " ").trim(), 10); return; }
        if (k === "Clear") { s.t = 0; s.p = 100; s.cook = false; return; }
        if (k === "Start") { if (!s.t) { s.msg = "Add time first"; return; } s.cook = true; return { t: s.t, p: s.p }; }
      },
      show: function () { return s.msg || ((s.cook ? "Cooking " : "") + mmss(s.t) + "\nPower " + s.p + "%"); }
    };
  };
  LT.register("hci-appliance", function (el, cfg) {
    var tasks = cfg.tasks || [["Heat tea: 1:30 at full power", 90, 100], ["Soften butter: 0:40 at 50%", 40, 50], ["Defrost: 2:00 at 30%", 120, 30]], ti = 0, log = [], panes = h("div.lt-split"), taskBox = h("div.lt-explain"), res = h("div");
    var mins = cfg.min || [[5, 3], [6, 4], [7, 4]];
    function panel(name, make, idx) {
      var dev = make(), n = 0, lcd = h("div.hc-lcd", dev.show()), cnt = h("span.hm-muted", "0 presses");
      var keys = h("div.hc-keys");
      keys.style.gridTemplateColumns = "repeat(" + dev.cols + ",minmax(3.4rem,1fr))";
      dev.keys.forEach(function (k) { keys.append(h("button", { type: "button", onclick: function () { n++; cnt.textContent = n + " presses"; var r = dev.press(k); lcd.textContent = dev.show(); if (r) done(r); } }, k)); });
      function done(r) { var T = tasks[ti], ok = r.t === T[1] && r.p === T[2]; log.push([name, T[0], mmss(r.t) + " at " + r.p + "%", ok ? '<span class="lt-good">right</span>' : '<span class="lt-badc">wrong</span>', n, (mins[ti] || [])[idx] || "-"]); n = 0; cnt.textContent = "0 presses"; show(); }
      return h("div", h("b", name), h("div.hc-panel", lcd, keys), h("div", cnt));
    }
    function build() { panes.innerHTML = ""; panes.append(panel("Old panel", core.oldWave, 0), panel("Redesigned panel", core.newWave, 1)); }
    function show() {
      taskBox.innerHTML = "<b>Task " + (ti + 1) + " of " + tasks.length + ":</b> " + tasks[ti][0] + ". Do it on both panels and press Start.";
      res.innerHTML = ""; if (log.length) res.append(LT.table(["Panel", "Task", "Result", "Check", "Presses", "Fewest possible"], log));
      var o = log.filter(function (r) { return r[0] === "Old panel"; }), nw = log.filter(function (r) { return r[0] !== "Old panel"; });
      if (o.length && nw.length) res.append(LT.bars([["Old panel, mean presses", mean(o.map(function (r) { return r[4]; })), "b1"], ["Redesigned, mean presses", mean(nw.map(function (r) { return r[4]; })), "b2"]], { fmt: function (v) { return F(v, 3); } }));
    }
    el.append(taskBox, h("div.lt-acts", LT.btn("Next task", function () { ti = (ti + 1) % tasks.length; build(); show(); }), LT.btn("Reset panels", function () { build(); }), LT.btn("Clear log", function () { log = []; show(); })), panes, res,
      LT.note("The old panel works like many real ones: Time cook, then digits that fill the clock from the right, then Power level and a digit (1 = 10%, 0 = 100%). Count how many presses each panel needs and how often you get the result wrong."));
    build(); show();
  });

  /* ===== Lab 9: stove knob mapping ===== */
  LT.register("hci-stove", function (el, cfg) {
    var N = cfg.trials || 8, lay = "line", plan = [], cur = -1, t0 = 0, st = { line: [], square: [] }, box = h("div"), msg = h("div.lt-explain"), res = h("div");
    var POS = [["back left", 0, 0], ["back right", 1, 0], ["front left", 0, 1], ["front right", 1, 1]], LINE = [2, 0, 1, 3];
    function draw() {
      box.innerHTML = ""; var hob = h("div", { style: { display: "grid", "grid-template-columns": "repeat(2,4.2rem)", gap: ".5rem", margin: ".4rem 0" } });
      [0, 1, 2, 3].forEach(function (b) { hob.append(h("div", { style: { width: "4.2rem", height: "4.2rem", "border-radius": "50%", border: "3px solid " + (b === cur ? "var(--rose)" : "var(--line)") }, "aria-label": POS[b][0] + (b === cur ? " burner, to light" : " burner") })); });
      var knobs = h("div", { style: lay === "line" ? { display: "flex", gap: ".5rem" } : { display: "grid", "grid-template-columns": "repeat(2,2.6rem)", gap: ".4rem" } });
      (lay === "line" ? LINE : [0, 1, 2, 3]).forEach(function (b) { knobs.append(h("button.btn", { type: "button", style: { width: "2.6rem", height: "2.6rem", "border-radius": "50%", padding: 0 }, "aria-label": "Knob for " + POS[b][0], onclick: function () { press(b); } }, "○")); });
      box.append(h("div.lt-row", hob, h("div", h("div.hm-muted", lay === "line" ? "Knobs in a row (order: front left, back left, back right, front right)" : "Knobs in the same square as the burners"), knobs)));
    }
    function next() { if (!plan.length) { cur = -1; msg.textContent = "Block done. Try the other layout or look at the results."; draw(); show(); return; } cur = plan.shift(); t0 = performance.now(); msg.textContent = "Turn on the burner circled in red."; draw(); }
    function press(b) { if (cur < 0) { msg.textContent = "Start a block first."; return; } st[lay].push({ ok: b === cur, t: performance.now() - t0 }); next(); }
    function start(l) { lay = l; plan = []; for (var i = 0; i < N; i++) plan.push(Math.floor(Math.random() * 4)); next(); }
    function show() {
      res.innerHTML = ""; res.append(LT.table(["Knob layout", "Trials", "Wrong knob", "Mean time (ms)"], ["line", "square"].map(function (l) { var d = st[l]; return [l === "line" ? "In a row" : "Same square", d.length, d.filter(function (x) { return !x.ok; }).length, d.length ? Math.round(mean(d.map(function (x) { return x.t; }))) : "-"]; })));
      res.append(LT.note("In the row, the knob order does not follow the burners, so you have to read or guess. The square layout is a natural mapping: the knob sits where its burner is."));
    }
    el.append(h("div.lt-acts", LT.btn("Knobs in a row", function () { start("line"); }), LT.btn("Knobs in a square", function () { start("square"); }), LT.btn("Reset", function () { st = { line: [], square: [] }; cur = -1; draw(); show(); })), msg, box, res);
    msg.textContent = "Each block has " + N + " trials. Work fast but try not to make mistakes."; draw(); show();
  });

  /* ===== Lab 10: step counter ===== */
  function gauss(r) { var u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  core.walk = function (o) {
    var fs = o.fs || 50, T = o.T || 30, r = LT.rng(o.seed || 7), mag = [], s0 = o.s0 == null ? 5 : o.s0, s1 = o.s1 == null ? 25 : o.s1;
    for (var i = 0; i < T * fs; i++) {
      var t = i / fs, w = t >= s0 && t < s1, b = w ? o.amp * Math.sin(2 * Math.PI * o.cad * (t - s0)) : 0, sh = o.shake && t >= 10 && t < 20 ? o.shake * Math.sin(2 * Math.PI * 3 * t) : 0;
      var ax = o.noise * 0.75 * gauss(r), ay = o.noise * 0.75 * gauss(r), az = 9.81 + b + sh + o.noise * gauss(r); mag.push(Math.sqrt(ax * ax + ay * ay + az * az));
    }
    return { mag: mag, fs: fs, truth: o.shake ? 0 : Math.round((s1 - s0) * o.cad) };
  };
  core.countSteps = function (mag, fs, thr, win, gap) {
    var m = mean(mag), sig = mag.map(function (v) { return v - m; }), n = sig.length, sm = new Array(n), g = Math.round(gap * fs), last = -g, peaks = [];
    var half = Math.floor(win / 2);
    for (var i = 0; i < n; i++) { var s = 0, lo = i - half, hi = lo + win; for (var j = lo; j < hi; j++) if (j >= 0 && j < n) s += sig[j]; sm[i] = s / win; }
    for (i = 1; i < n - 1; i++) if (sm[i] > thr && sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && i - last >= g) { peaks.push(i); last = i; }
    return { sm: sm, peaks: peaks };
  };
  LT.register("hci-steps", function (el, cfg) {
    var SC = cfg.scenarios || [["Lab walk (36 steps)", { cad: 1.8, amp: 2.5, noise: 0.4 }], ["Brisk walk", { cad: 2.3, amp: 3, noise: 0.4 }], ["Slow walk", { cad: 1.2, amp: 1.5, noise: 0.4 }], ["Very noisy sensor", { cad: 1.8, amp: 2.5, noise: 1.2 }], ["Phone shaken while sitting", { cad: 0, amp: 0, noise: 0.4, shake: 2.5, s0: 0, s1: 0 }]];
    var data = null, sc = 0, thr = cfg.thr || 1, win = 10, gap = 0.3, plot = h("div.lt-svgbox"), stats = h("div"), err = LT.err(), rec = null;
    function gen(k) { sc = k; var o = Object.assign({}, SC[k][1]); data = core.walk(o); data.name = SC[k][0]; run(); }
    function run() {
      if (!data) return; var r = core.countSteps(data.mag, data.fs, thr, win, gap), fs = data.fs, step = Math.max(1, Math.floor(r.sm.length / 600));
      var pts = []; for (var i = 0; i < r.sm.length; i += step) pts.push([i / fs, r.sm[i]]);
      var ch = LT.chart([{ name: "smoothed signal", pts: pts, cls: "s1" }, { name: "steps counted", pts: r.peaks.map(function (i) { return [i / fs, r.sm[i]]; }), noline: true, dots: true, cls: "s0" }, { name: "threshold", pts: [[0, thr], [r.sm.length / fs, thr]], cls: "s2" }], { xl: "time (s)", yl: "m/s² above mean" });
      plot.innerHTML = ""; plot.append(ch);
      var walkT = r.peaks.length > 1 ? (r.peaks[r.peaks.length - 1] - r.peaks[0]) / fs : 0;
      stats.innerHTML = ""; stats.append(LT.stats([["Data", LT.esc(data.name)], ["True steps", data.truth == null ? "unknown" : data.truth], ["Counted", r.peaks.length], ["Cadence", walkT ? F((r.peaks.length - 1) / walkT, 3) + " steps/s" : "-"]]));
      if (data.truth != null) stats.append(LT.note(r.peaks.length === data.truth ? '<span class="lt-good">Exact count.</span>' : r.peaks.length > data.truth ? '<span class="lt-badc">' + (r.peaks.length - data.truth) + " false steps:</span> raise the threshold, smooth more, or lengthen the gap." : '<span class="lt-badc">' + (data.truth - r.peaks.length) + " missed steps:</span> lower the threshold or shorten the gap."));
    }
    var sT = LT.slider("Threshold (m/s²)", 0.1, 3, 0.1, thr, function (v) { thr = v; run(); }, function (v) { return F(v, 2); });
    var sW = LT.slider("Smoothing window", 1, 25, 1, win, function (v) { win = v; run(); }, function (v) { return v + " samples (" + F(v / 50, 2) + " s)"; });
    var sG = LT.slider("Minimum gap (s)", 0, 1, 0.05, gap, function (v) { gap = v; run(); }, function (v) { return F(v, 2) + " s"; });
    var ta = h("textarea.lt-mono", { rows: 4, "aria-label": "Your own readings", placeholder: "One reading per line: x,y,z or one magnitude, at 50 per second" });
    function useOwn(lines, name) { var mag = lines.map(function (l) { var a = nums(l); return a.length >= 3 ? Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) : a[0]; }).filter(function (v) { return isFinite(v); }); if (mag.length < 50) { err.textContent = "Need at least one second (50 readings) of numbers."; return; } err.textContent = ""; data = { mag: mag, fs: 50, truth: null, name: name }; run(); }
    function record() {
      if (rec) return; if (typeof window.DeviceMotionEvent === "undefined") { err.textContent = "This browser has no motion sensor access. Try a phone, or paste readings below."; return; }
      var buf = [], go = function () { err.textContent = "Recording 10 s: walk with the phone in your hand..."; window.addEventListener("devicemotion", on); rec = setTimeout(function () { window.removeEventListener("devicemotion", on); rec = null; useOwn(buf.map(function (a) { return a.join(","); }), "Your recording (" + buf.length + " readings)"); }, 10000); }, last = 0;
      function on(e) { var a = e.accelerationIncludingGravity; if (!a || a.x == null) return; var t = performance.now(); if (t - last < 19) return; last = t; buf.push([a.x, a.y, a.z]); }
      if (typeof DeviceMotionEvent.requestPermission === "function") DeviceMotionEvent.requestPermission().then(function (p) { if (p === "granted") go(); else err.textContent = "Motion access was not allowed."; }).catch(function () { err.textContent = "Motion access needs a tap on a secure page."; }); else go();
    }
    el.append(presetRow(SC, function (p, i) { gen(i); }), h("div.lt-row", sT, sW, sG), err, stats, plot,
      h("details", h("summary", "Use your own data"), h("div.lt-acts", LT.btn("Record 10 s with this phone", record)), LT.field("Readings", ta), LT.btn("Count steps in pasted data", function () { useOwn(ta.value.split("\n").filter(function (l) { return l.trim(); }), "Pasted data"); })),
      LT.note("Same three stages as the lab: magnitude of x, y and z, subtract the mean and smooth, then count peaks above the threshold that are at least the minimum gap apart."));
    gen(0);
  });

  /* ===== Lab 11: telling two people apart ===== */
  var FEAT = ["ax_mean", "ay_mean", "az_mean", "gx_mean", "gy_mean", "gz_mean", "ax_std", "ay_std", "az_std", "gx_std", "gy_std", "gz_std", "cadence"];
  core.gaitSession = function (s, r, sec) {
    var fs = 50, n = sec * fs, c = s.cadence * (1 + 0.03 * gauss(r)), b = s.bounce * (1 + 0.08 * gauss(r)), A = [[], [], [], [], [], []];
    for (var i = 0; i < n; i++) {
      var t = i / fs, w = 2 * Math.PI * c * t;
      A[0].push(s.tilt + 0.8 * Math.sin(w / 2) + 0.3 * gauss(r)); A[1].push(0.5 * Math.sin(w + 1) + 0.3 * gauss(r)); A[2].push(9.81 + b * Math.sin(w) + 0.4 * gauss(r));
      A[3].push(s.sway * Math.sin(w / 2) + 0.1 * gauss(r)); A[4].push(0.4 * s.sway * Math.cos(w) + 0.1 * gauss(r)); A[5].push(0.2 * Math.sin(w / 2 + 0.5) + 0.1 * gauss(r));
    }
    var f = A.map(function (a) { return mean(a); }).concat(A.map(function (a) { return sd(a); })), z = A[2].map(function (v) { return v - f[2]; }), best = 0, bf = 0;
    for (var q = 0.5; q <= 3.5001; q += 0.01) { var re = 0, im = 0; for (i = 0; i < n; i++) { re += z[i] * Math.cos(2 * Math.PI * q * i / fs); im += z[i] * Math.sin(2 * Math.PI * q * i / fs); } var p = re * re + im * im; if (p > best) { best = p; bf = q; } }
    f.push(bf); return f;
  };
  core.loo = function (X, y, method) {
    var pred = X.map(function (x, i) {
      var d = X.map(function (o, j) { return j === i ? Infinity : Math.sqrt(o.reduce(function (s, v, k) { return s + (v - x[k]) * (v - x[k]); }, 0)); });
      if (method === "centroid") { var L = {}; X.forEach(function (o, j) { if (j === i) return; var c = L[y[j]] = L[y[j]] || { s: o.map(function () { return 0; }), n: 0 }; o.forEach(function (v, k) { c.s[k] += v; }); c.n++; }); var bestL = null, bd = Infinity; Object.keys(L).forEach(function (l) { var c = L[l], dd = Math.sqrt(c.s.reduce(function (s, v, k) { return s + (v / c.n - x[k]) * (v / c.n - x[k]); }, 0)); if (dd < bd) { bd = dd; bestL = l; } }); return bestL; }
      var k = method === "3nn" ? 3 : 1, idx = d.map(function (v, j) { return [v, j]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, k), votes = {}; idx.forEach(function (p) { votes[y[p[1]]] = (votes[y[p[1]]] || 0) + 1; });
      return Object.keys(votes).sort(function (a, b) { return votes[b] - votes[a]; })[0];
    });
    return pred;
  };
  core.standardise = function (X) { var m = X[0].map(function (_, k) { return mean(X.map(function (x) { return x[k]; })); }), s = X[0].map(function (_, k) { return sd(X.map(function (x) { return x[k]; })) || 1; }); return X.map(function (x) { return x.map(function (v, k) { return (v - m[k]) / s[k]; }); }); };
  LT.register("hci-gait", function (el, cfg) {
    var P = cfg.people || { ali: { cadence: 1.95, bounce: 2.2, sway: 0.6, tilt: 1.5 }, sara: { cadence: 1.65, bounce: 3.0, sway: 1.0, tilt: -0.8 } }, names = Object.keys(P), o = { sim: 0, n: cfg.sessions || 5, std: true, method: "centroid", swap: false }, use = {}, X = [], y = [], lab = [];
    FEAT.forEach(function (f) { use[f] = true; });
    var res = h("div"), plot = h("div.lt-svgbox"), fx = LT.select(FEAT, "cadence", draw, "Feature across"), fy = LT.select(FEAT, "az_std", draw, "Feature up");
    function gen() {
      X = []; y = []; lab = []; var r = LT.rng(42), avg = {}; ["cadence", "bounce", "sway", "tilt"].forEach(function (k) { avg[k] = mean(names.map(function (n) { return P[n][k]; })); });
      names.forEach(function (n) { for (var s = 1; s <= o.n; s++) { var p = {}; Object.keys(avg).forEach(function (k) { p[k] = P[n][k] + o.sim * (avg[k] - P[n][k]); }); if (o.swap && s % 2 === 0) p.tilt = P[names[(names.indexOf(n) + 1) % names.length]].tilt; X.push(core.gaitSession(p, r, 20)); y.push(n); lab.push(n + "_session" + s); } });
      draw();
    }
    function draw() {
      res.innerHTML = ""; var cols = FEAT.map(function (f, k) { return use[f] ? k : -1; }).filter(function (k) { return k >= 0; });
      if (!cols.length) { res.append(h("p.lt-errmsg", "Tick at least one feature.")); plot.innerHTML = ""; return; }
      var S = X.map(function (x) { return cols.map(function (k) { return x[k]; }); }); if (o.std) S = core.standardise(S);
      var pred = core.loo(S, y, o.method), ok = pred.filter(function (p, i) { return p === y[i]; }).length;
      var same = [], diff = []; S.forEach(function (a, i) { S.forEach(function (b, j) { if (j <= i) return; var d = Math.sqrt(a.reduce(function (s, v, k) { return s + (v - b[k]) * (v - b[k]); }, 0)); (y[i] === y[j] ? same : diff).push(d); }); });
      res.append(LT.stats([["Correct (leave one out)", ok + " of " + y.length], ["Accuracy", F(ok / y.length * 100, 3) + "%"], ["Mean distance, same person", F(mean(same), 3)], ["Mean distance, different people", F(mean(diff), 3)]]));
      res.append(LT.table(["Actual \\ predicted"].concat(names), names.map(function (a) { return [a].concat(names.map(function (b) { return y.filter(function (v, i) { return v === a && pred[i] === b; }).length; })); }), { caption: "Confusion matrix" }));
      var show = ["ax_mean", "az_std", "gx_std", "cadence"];
      res.append(h("details", h("summary", "Feature table (four of the features)"), LT.table(["Session"].concat(show, ["Predicted"]), X.map(function (x, i) { return [lab[i]].concat(show.map(function (f) { return F(x[FEAT.indexOf(f)], 3); }), [pred[i] === y[i] ? pred[i] : '<span class="lt-badc">' + pred[i] + "</span>"]); }))));
      var a = FEAT.indexOf(fx.value), b = FEAT.indexOf(fy.value);
      plot.innerHTML = ""; plot.append(LT.chart(names.map(function (n, k) { return { name: n, pts: X.filter(function (x, i) { return y[i] === n; }).map(function (x) { return [x[a], x[b]]; }), noline: true, dots: true, r: 4.5, cls: "s" + k }; }), { xl: fx.value, yl: fy.value }));
    }
    var feats = h("div.lt-row", FEAT.map(function (f) { var c = chk(true, f); c.addEventListener("change", function () { use[f] = c.checked; draw(); }); return h("label", { style: { display: "inline-flex", gap: ".25rem", "align-items": "center", "font-size": ".82rem" } }, c, f); }));
    var stdC = chk(true, "Standardise"); stdC.addEventListener("change", function () { o.std = stdC.checked; draw(); });
    var swC = chk(false, "Phone position"); swC.addEventListener("change", function () { o.swap = swC.checked; gen(); });
    var meth = LT.select([["centroid", "Nearest centroid"], ["1nn", "1 nearest neighbour"], ["3nn", "3 nearest neighbours"]], "centroid", function () { o.method = meth.value; draw(); }, "Classifier");
    el.append(h("div.lt-row", LT.slider("How alike the two walk", 0, 1, 0.05, 0, function (v) { o.sim = v; gen(); }, function (v) { return Math.round(v * 100) + "%"; }), LT.slider("Sessions per person", 3, 10, 1, o.n, function (v) { o.n = v; gen(); }), LT.field("Classifier", meth)),
      h("div.lt-row", h("label.lt-field", h("span", "Standardise features"), stdC), h("label.lt-field", h("span", "Every second walk: phone held like the other person"), swC)), h("p.hm-muted", "Features used:"), feats, res, LT.row(LT.field("Across", fx), LT.field("Up", fy)), plot,
      LT.note("Sessions are simulated with the lab's recipe (20 s each). Raise the likeness to see when the walks stop being separable. Tick the phone position box and compare accuracy with and without <code>ax_mean</code>: tilt describes the pocket, not the person."));
    gen();
  });

  /* ===== Lab 12: persona builder ===== */
  var PNEED = [["eyes", "Weaker eyesight"], ["hands", "Less steady hands"], ["read", "Cannot read, or reads little"], ["attn", "Short attention"], ["fear", "Afraid of mistakes"], ["shared", "Shares the device with others"], ["noisy", "Uses it in a noisy or busy place"], ["urdu", "Prefers Urdu or a local language"]];
  var PRULE = { eyes: "Text of at least 18 to 20 px, a strong contrast (4.5:1 or more) and A- and A+ buttons.", hands: "Large targets (44 px or more) with space between them; no dragging or double taps.", read: "Pictures, icons and spoken prompts carry the meaning; words are a backup.", attn: "One task per screen, short rounds, quick visible rewards.", fear: "Say what will happen before it happens, offer Back and Undo on every step, give a clear receipt.", shared: "A private lock or PIN and nothing personal on the first screen.", noisy: "Do not rely on sound alone; show every message on screen too.", urdu: "Offer Urdu (right to left) on every screen and let the user switch at any time." };
  core.persona = function (p) {
    var out = [];
    (p.needs || []).forEach(function (k) { if (PRULE[k]) out.push(PRULE[k]); });
    if (p.tech === "low") out.push("Plain words instead of jargon, few steps, and help where the question is asked."); else if (p.tech === "high") out.push("Accelerators for repeat use: shortcuts, saved choices, recent items.");
    if (+p.age && +p.age <= 7) out.push("No adverts, no links out and no purchases; a parent setting area."); if (+p.age >= 60) out.push("Longer time-outs and no timers on forms.");
    if (+p.age >= 13 && +p.age <= 19) out.push("Let the user personalise the look; keep data private by default.");
    if (!out.length) out.push("Tick some needs or set the technology level to see design implications.");
    return out;
  };
  LT.register("hci-persona", function (el, cfg) {
    var presets = cfg.presets || [], p = Object.assign({ name: "", age: "", role: "", goals: "", frustr: "", context: "", tech: "medium", quote: "", needs: [] }, presets[0] || {}), form = h("div"), card = h("div");
    function fld(k, label, big) { var i = big ? h("textarea", { rows: 2, "aria-label": label }) : LT.input("", { mono: false, size: k === "age" ? 4 : 20, label: label }); i.value = p[k] || ""; i.addEventListener("input", function () { p[k] = i.value; show(); }); return LT.field(label, i); }
    function build() {
      form.innerHTML = ""; var tech = LT.select([["low", "Low"], ["medium", "Medium"], ["high", "High"]], p.tech, function () { p.tech = tech.value; show(); }, "Technology skill");
      form.append(LT.row(fld("name", "Name"), fld("age", "Age"), fld("role", "Group or role")), fld("goals", "Goals (one per line)", true), fld("frustr", "Frustrations (one per line)", true), LT.row(fld("context", "Where and when"), LT.field("Technology skill", tech)), fld("quote", "In their own words"),
        h("div.lt-row", PNEED.map(function (n) { var c = chk(p.needs.indexOf(n[0]) >= 0, n[1]); c.addEventListener("change", function () { p.needs = PNEED.map(function (x) { return x[0]; }).filter(function (k) { return k === n[0] ? c.checked : p.needs.indexOf(k) >= 0; }); show(); }); return h("label", { style: { display: "inline-flex", gap: ".25rem", "align-items": "center", "font-size": ".82rem" } }, c, n[1]); })));
      show();
    }
    function list(s) { return h("ul", String(s || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return h("li", x); })); }
    function show() {
      card.innerHTML = ""; card.append(h("div.hc-card", h("h4", (p.name || "Unnamed") + (p.age ? ", " + p.age : "")), h("div.hm-muted", (p.role || "") + (p.context ? " · " + p.context : "") + " · technology skill: " + p.tech), p.quote ? h("p", h("i", "\u201c" + p.quote + "\u201d")) : null, h("b", "Goals"), list(p.goals), h("b", "Frustrations"), list(p.frustr), h("b", "So the design should"), h("ul", core.persona(p).map(function (x) { return h("li", x); }))));
    }
    el.append(presets.length ? presetRow(presets, function (q) { p = Object.assign({ needs: [] }, q); p.needs = (q.needs || []).slice(); build(); }) : null, h("div.lt-split", form, card), LT.note("A persona is built from research on real users. The presets are examples for the lab's user groups; replace them with what you learn from your own interviews."));
    build();
  });

  /* ===== Lab 12: contrast and target size ===== */
  function lum(hex) { var m = String(hex).replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (!m) return null; return [1, 2, 3].map(function (i) { var c = parseInt(m[i], 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }).reduce(function (s, c, i) { return s + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  core.contrast = function (a, b) { var x = lum(a), y = lum(b); if (x == null || y == null) return null; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  LT.register("hci-contrast", function (el, cfg) {
    var fg = h("input", { type: "color", value: cfg.fg || "#777777", "aria-label": "Text colour" }), bg = h("input", { type: "color", value: cfg.bg || "#ffffff", "aria-label": "Background colour" }), size = cfg.size || 16, bold = false, tgt = cfg.target || 32, prev = h("div"), res = h("div");
    function run() {
      var r = core.contrast(fg.value, bg.value), large = size >= 24 || (bold && size >= 18.66); res.innerHTML = ""; prev.innerHTML = "";
      /* the preview uses the chosen colours as data: it is the thing being tested */
      prev.append(h("div", { style: { background: bg.value, color: fg.value, padding: ".7rem", "border-radius": "8px", border: "1px solid var(--line)", "font-size": size + "px", "font-weight": bold ? "700" : "400" } }, "Pay electricity bill: Rs 3,450"), h("div", { style: { margin: ".5rem 0" } }, h("span", { style: { display: "inline-flex", "align-items": "center", "justify-content": "center", width: tgt + "px", height: tgt + "px", background: bg.value, color: fg.value, border: "2px solid " + fg.value, "border-radius": "6px", "font-size": Math.max(10, tgt / 2.4) + "px" } }, "Pay"), h("span.hm-muted", " target of " + tgt + " × " + tgt + " px")));
      var need = large ? [3, 4.5] : [4.5, 7];
      res.append(LT.stats([["Contrast ratio", F(r, 3) + " : 1"], ["Text counts as", large ? "large" : "normal"]]), h("div", [["WCAG AA", need[0]], ["WCAG AAA", need[1]]].map(function (x) { return h("div", h("span.lt-pill." + (r >= x[1] ? "ok" : "bad"), r >= x[1] ? "pass" : "fail"), " " + x[0] + " needs " + x[1] + " : 1 for " + (large ? "large" : "normal") + " text"); })),
        h("div", [[24, "WCAG 2.2 AA minimum (24 × 24 px)"], [44, "WCAG AAA and Apple guideline (44 × 44)"], [48, "Android guideline (48 × 48 dp)"]].map(function (x) { return h("div", h("span.lt-pill." + (tgt >= x[0] ? "ok" : "bad"), tgt >= x[0] ? "pass" : "fail"), " " + x[1]); })));
    }
    fg.addEventListener("input", run); bg.addEventListener("input", run);
    var b = chk(false, "Bold"); b.addEventListener("change", function () { bold = b.checked; run(); });
    var pre = cfg.presets || [["Grey on white", "#777777", "#ffffff"], ["Dark grey on white", "#595959", "#ffffff"], ["Black on white", "#000000", "#ffffff"], ["White on orange", "#ffffff", "#f08c00"], ["Yellow on white", "#ffd43b", "#ffffff"]];
    el.append(presetRow(pre, function (p) { fg.value = p[1]; bg.value = p[2]; run(); }), h("div.lt-row", LT.field("Text colour", fg), LT.field("Background", bg), LT.slider("Text size", 10, 32, 1, size, function (v) { size = v; run(); }, function (v) { return v + " px"; }), h("label.lt-field", h("span", "Bold"), b), LT.slider("Button size", 16, 64, 2, tgt, function (v) { tgt = v; run(); }, function (v) { return v + " px"; })), prev, res,
      LT.note("Contrast uses the WCAG formula: (lighter luminance + 0.05) / (darker luminance + 0.05), from 1:1 (same colour) to 21:1 (black on white). Large text is at least 24 px, or 18.66 px when bold."));
    run();
  });
})();
