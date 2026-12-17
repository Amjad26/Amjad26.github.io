/* cc.js: interactive tools for the Compiler Construction labs (automata, scanners, LL and LR parsers,
   unification, expression code generation, optimisation). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  function pick(o, v, fn, l) { var s = LT.select(o, v, function () { fn(s.value); }, l); return s; }
  LT.css("cc", ".cc-ta{width:100%;font-family:var(--mono);font-size:.82rem;background:var(--code-bg,var(--ink));color:var(--paper);border:1px solid var(--line);border-radius:8px;padding:.5rem;box-sizing:border-box;resize:vertical}" +
    ".cc-lbl{font-size:.8rem;color:var(--paper-dim);margin:.5rem 0 .15rem}" +
    ".cc-mono{font-family:var(--mono);font-size:.84rem}" +
    ".cc-term{background:var(--code-bg,var(--ink));color:var(--paper);font-family:var(--mono);font-size:.8rem;border:1px solid var(--line);border-radius:8px;padding:.55rem .7rem;white-space:pre-wrap;word-break:break-word;max-height:22rem;overflow:auto;margin:.35rem 0}" +
    ".cc-term b{color:var(--teal);font-weight:600}.cc-term i{color:var(--rose);font-style:normal}.cc-term em{color:var(--accent);font-style:normal}" +
    ".cc-toks{display:flex;flex-wrap:wrap;gap:.3rem;margin:.4rem 0}.cc-tok{font-family:var(--mono);font-size:.78rem;border:1px solid var(--line);border-radius:6px;padding:.15rem .4rem;display:inline-flex;flex-direction:column;align-items:center}" +
    ".cc-tok small{font-size:.66rem;color:var(--paper-dim)}.cc-tok.bad{border-color:var(--rose)}.cc-tok.k0{border-color:var(--accent)}.cc-tok.k1{border-color:var(--teal)}.cc-tok.k2{border-color:var(--violet)}" +
    ".cc-stack{font-family:var(--mono);font-size:.85rem;display:flex;flex-wrap:wrap;gap:.25rem;align-items:center}.cc-stack span{border:1px solid var(--line);border-radius:5px;padding:.1rem .35rem}.cc-stack span:last-child{border-color:var(--accent)}" +
    ".cc-states{display:grid;grid-template-columns:repeat(auto-fill,minmax(11rem,1fr));gap:.4rem;margin:.4rem 0}.cc-state{border:1px solid var(--line);border-radius:8px;padding:.35rem .5rem;font-family:var(--mono);font-size:.74rem;white-space:pre}.cc-state b{color:var(--accent)}" +
    ".cc-state.on{border-color:var(--accent)}.cc-bad{color:var(--rose)}.cc-good{color:var(--teal)}td.cc-cf{background:color-mix(in srgb,var(--rose) 22%,transparent)}td.cc-hi{background:color-mix(in srgb,var(--accent) 22%,transparent)}");

  var EPS = "\u03b5";
  function ta(v, rows, label) { return h("textarea.cc-ta", { rows: rows || 5, spellcheck: "false", "aria-label": label || "Input", value: v || "" }); }
  function setText(el, s) { el.textContent = s; return el; }
  function lbl(s) { return h("div.cc-lbl", s); }

  /* ===================== grammars ===================== */
  // "E -> T E' | ..." one rule per line, symbols split by spaces, @ or eps or ε for the empty string
  function parseGrammar(src) {
    var prods = [], nts = [], seen = {};
    String(src).split("\n").forEach(function (line) {
      line = line.trim(); if (!line) return;
      var m = line.split(/->|\u2192/);
      if (m.length !== 2) throw "Each line needs one arrow, like A -> a B";
      var A = m[0].trim();
      if (!A || /\s/.test(A)) throw "The left side must be one symbol: " + line;
      if (!seen[A]) { seen[A] = 1; nts.push(A); }
      m[1].split("|").forEach(function (alt) {
        var r = alt.trim().split(/\s+/).filter(function (x) { return x && x !== "@" && x !== "eps" && x !== EPS && x !== "#"; });
        prods.push({ A: A, r: r });
      });
    });
    if (!prods.length) throw "Type a grammar first.";
    var isNT = {}; nts.forEach(function (n) { isNT[n] = 1; });
    var terms = [];
    prods.forEach(function (p) { p.r.forEach(function (s) { if (!isNT[s] && terms.indexOf(s) < 0) terms.push(s); }); });
    return { prods: prods, nts: nts, terms: terms, isNT: isNT, start: nts[0] };
  }
  function pstr(p) { return p.A + " \u2192 " + (p.r.length ? p.r.join(" ") : EPS); }

  function firstFollow(G) {
    var F = {}, W = {}, passes = [0, 0];
    G.nts.forEach(function (n) { F[n] = {}; W[n] = {}; });
    function firstSeq(seq) { // returns set; EPS included if nullable
      var out = {}, all = true;
      for (var i = 0; i < seq.length; i++) {
        var s = seq[i];
        if (!G.isNT[s]) { out[s] = 1; all = false; break; }
        for (var k in F[s]) if (k !== EPS) out[k] = 1;
        if (!F[s][EPS]) { all = false; break; }
      }
      if (all) out[EPS] = 1;
      return out;
    }
    var ch = true;
    while (ch) {
      ch = false; passes[0]++;
      G.prods.forEach(function (p) { var f = firstSeq(p.r); for (var k in f) if (!F[p.A][k]) { F[p.A][k] = 1; ch = true; } });
    }
    W[G.start]["$"] = 1; ch = true;
    while (ch) {
      ch = false; passes[1]++;
      G.prods.forEach(function (p) {
        p.r.forEach(function (s, i) {
          if (!G.isNT[s]) return;
          var f = firstSeq(p.r.slice(i + 1));
          for (var k in f) if (k !== EPS && !W[s][k]) { W[s][k] = 1; ch = true; }
          if (f[EPS]) for (var k2 in W[p.A]) if (!W[s][k2]) { W[s][k2] = 1; ch = true; }
        });
      });
    }
    return { first: F, follow: W, firstSeq: firstSeq, passes: passes };
  }
  function setStr(s) { var a = Object.keys(s).sort(function (x, y) { return (x === EPS) - (y === EPS) || (x === "$") - (y === "$") || (x < y ? -1 : x > y ? 1 : 0); }); return "{ " + a.join(", ") + " }"; }

  function ll1Table(G, FF) {
    var T = {}, conflicts = 0;
    G.nts.forEach(function (n) { T[n] = {}; });
    G.prods.forEach(function (p, pi) {
      var f = FF.firstSeq(p.r), cols = Object.keys(f).filter(function (k) { return k !== EPS; });
      if (f[EPS]) cols = cols.concat(Object.keys(FF.follow[p.A]));
      cols.forEach(function (a) { var c = T[p.A][a] = T[p.A][a] || []; if (c.indexOf(pi) < 0) { c.push(pi); if (c.length === 2) conflicts++; } });
    });
    return { T: T, conflicts: conflicts };
  }
  function tokens(s) { return String(s).trim().split(/\s+/).filter(Boolean); }

  function ll1Parse(G, T, input) {
    var toks = tokens(input).concat("$"), st = ["$", G.start], ip = 0, fr = [];
    for (var guard = 0; guard < 400; guard++) {
      var X = st[st.length - 1], a = toks[ip], snap = { st: st.slice(), inp: toks.slice(ip) };
      if (X === "$" && a === "$") { snap.act = "accept"; snap.ok = true; fr.push(snap); return fr; }
      if (!G.isNT[X]) {
        if (X === a) { snap.act = "match " + a; st.pop(); ip++; }
        else { snap.act = "error: expected " + X + ", found " + a; snap.bad = true; fr.push(snap); return fr; }
      } else {
        var c = T[X][a];
        if (!c) { snap.act = "error: M[" + X + ", " + a + "] is empty"; snap.bad = true; fr.push(snap); return fr; }
        var p = G.prods[c[0]];
        snap.act = "use " + pstr(p) + (c.length > 1 ? " (conflict: the cell has " + c.length + " rules, the first is used)" : "");
        snap.cell = [X, a];
        st.pop(); for (var i = p.r.length - 1; i >= 0; i--) st.push(p.r[i]);
      }
      fr.push(snap);
    }
    fr.push({ st: st.slice(), inp: toks.slice(ip), act: "stopped after 400 steps", bad: true });
    return fr;
  }

  function grammarBox(el, cfg, build) {
    var g = ta(cfg.grammar, Math.max(3, String(cfg.grammar || "").split("\n").length), "Grammar");
    var inp = cfg.input != null ? LT.input(cfg.input, { size: 28, label: "Input tokens" }) : null;
    var presets = cfg.presets || [];
    var err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var G;
      try { G = parseGrammar(g.value); } catch (e) { err.textContent = String(e); return; }
      try { build(G, inp ? inp.value : "", out); } catch (e2) { err.textContent = "Something went wrong: " + e2; }
    }
    var row = [LT.btn("Build", run, "primary")];
    if (presets.length) row.unshift(pick(presets.map(function (p, i) { return [String(i), p.name]; }), "0", function (v) { var p = presets[+v]; g.value = p.grammar; if (inp && p.input != null) inp.value = p.input; run(); }, "Example"));
    el.append(lbl("Grammar (one rule per line, symbols split by spaces, @ for " + EPS + ")"), g);
    if (inp) el.append(LT.field("Input (tokens split by spaces)", inp));
    el.append(LT.row.apply(null, row), err, out);
    run();
  }

  /* ---------- FIRST and FOLLOW / LL(1) ---------- */
  LT.register("cc-ll1", function (el, cfg) {
    var parts = cfg.parts || ["sets", "table", "parse"];
    grammarBox(el, cfg, function (G, input, out) {
      var FF = firstFollow(G);
      if (parts.indexOf("sets") >= 0) {
        out.append(LT.table(["Non-terminal", "FIRST", "FOLLOW"], G.nts.map(function (n) { return [n, setStr(FF.first[n]), setStr(FF.follow[n])]; }),
          { caption: "FIRST took " + FF.passes[0] + " passes and FOLLOW " + FF.passes[1] + " passes over the grammar (the last pass changes nothing)." }));
      }
      if (parts.indexOf("table") < 0 && parts.indexOf("parse") < 0) return;
      var L = ll1Table(G, FF), cols = G.terms.concat("$");
      if (parts.indexOf("table") >= 0) {
        var t = LT.table(["M"].concat(cols), G.nts.map(function (n) { return [n].concat(cols.map(function (a) { var c = L.T[n][a]; return c ? c.map(function (pi) { return LT.esc(pstr(G.prods[pi])); }).join("<br>") : ""; })); }));
        G.nts.forEach(function (n, i) { cols.forEach(function (a, j) { var c = L.T[n][a]; if (c && c.length > 1) { var td = t.querySelectorAll("tbody tr")[i].children[j + 1]; if (td) td.className = "cc-cf"; } }); });
        out.append(t, LT.note(L.conflicts ? '<b class="cc-bad">Not LL(1):</b> ' + L.conflicts + " cell(s) have two rules (shaded). Look for left recursion or a common prefix." : '<b class="cc-good">LL(1):</b> no cell has more than one rule.'));
      }
      if (parts.indexOf("parse") >= 0 && input.trim()) {
        var fr = ll1Parse(G, L.T, input), stk = h("div"), ex = h("div.lt-explain");
        var pl = LT.player({ frames: fr.length, render: function (i) {
          var f = fr[i];
          stk.innerHTML = "";
          stk.append(lbl("Stack (top on the right)"), h("div.cc-stack", f.st.map(function (s) { return h("span", s); })), lbl("Input left"), h("div.cc-mono", f.inp.join(" ")));
          ex.innerHTML = (f.bad ? '<b class="cc-bad">' : f.ok ? '<b class="cc-good">' : "<b>") + LT.esc(f.act) + "</b>";
        } });
        out.append(lbl("Table driven parse"), pl.el, stk, ex);
      }
    });
  });

  /* ---------- LR(0), SLR(1), CLR(1), LALR(1) ---------- */
  function lrBuild(G, mode) {
    var P = [{ A: G.start + "'", r: [G.start] }].concat(G.prods), FF = firstFollow(G);
    var isNT = Object.assign({}, G.isNT); isNT[P[0].A] = 1;
    var lr1 = mode === "clr" || mode === "lalr";
    function key(it) { return it[0] + "." + it[1] + (lr1 ? "," + it[2] : ""); }
    function closure(items) {
      var out = items.slice(), seen = {};
      out.forEach(function (it) { seen[key(it)] = 1; });
      for (var i = 0; i < out.length; i++) {
        var it = out[i], p = P[it[0]], B = p.r[it[1]];
        if (!B || !isNT[B]) continue;
        var las = ["#"];
        if (lr1) { var f = FF.firstSeq(p.r.slice(it[1] + 1)); las = Object.keys(f).filter(function (k) { return k !== EPS; }); if (f[EPS]) las.push(it[2]); }
        P.forEach(function (q, qi) { if (q.A !== B) return; las.forEach(function (la) { var n = [qi, 0, la]; if (!seen[key(n)]) { seen[key(n)] = 1; out.push(n); } }); });
      }
      return out;
    }
    function goTo(I, X) { return closure(I.filter(function (it) { return P[it[0]].r[it[1]] === X; }).map(function (it) { return [it[0], it[1] + 1, it[2]]; })); }
    function sig(I) { return I.map(key).sort().join("|"); }
    var syms = G.nts.concat(G.terms), states = [closure([[0, 0, "$"]])], index = {}, trans = [];
    index[sig(states[0])] = 0;
    for (var s = 0; s < states.length; s++) {
      trans[s] = {};
      syms.forEach(function (X) {
        var J = goTo(states[s], X); if (!J.length) return;
        var k = sig(J);
        if (index[k] == null) { index[k] = states.length; states.push(J); }
        trans[s][X] = index[k];
      });
    }
    var merged = null;
    if (mode === "lalr") { // merge states with the same core
      var coreOf = function (I) { var m = {}; I.forEach(function (it) { m[it[0] + "." + it[1]] = 1; }); return Object.keys(m).sort().join("|"); };
      var groups = {}, order = [], map = [];
      states.forEach(function (I, i) { var c = coreOf(I); if (groups[c] == null) { groups[c] = order.length; order.push([]); } order[groups[c]].push(i); map[i] = groups[c]; });
      var ns = order.map(function (g) { var all = [], seen = {}; g.forEach(function (i) { states[i].forEach(function (it) { if (!seen[key(it)]) { seen[key(it)] = 1; all.push(it); } }); }); return all; });
      var nt = order.map(function (g) { var t = {}; for (var X in trans[g[0]]) t[X] = map[trans[g[0]][X]]; return t; });
      merged = order;
      states = ns; trans = nt;
    }
    var terms = G.terms.concat("$"), action = [], go = [], conflicts = 0;
    states.forEach(function (I, s) {
      action[s] = {}; go[s] = {};
      function add(a, v) { var c = action[s][a] = action[s][a] || []; if (c.indexOf(v) < 0) { c.push(v); if (c.length === 2) conflicts++; } }
      I.forEach(function (it) {
        var p = P[it[0]], X = p.r[it[1]];
        if (X != null) { if (!isNT[X]) add(X, "s" + trans[s][X]); }
        else if (it[0] === 0) add("$", "acc");
        else {
          var las = mode === "lr0" ? terms : mode === "slr" ? Object.keys(FF.follow[p.A]) : [it[2]];
          las.forEach(function (a) { add(a, "r" + it[0]); });
        }
      });
      G.nts.forEach(function (A) { if (trans[s][A] != null) go[s][A] = trans[s][A]; });
    });
    return { P: P, states: states, action: action, go: go, conflicts: conflicts, terms: terms, merged: merged, lr1: lr1 };
  }
  function itemStr(M, it) {
    var p = M.P[it[0]], r = p.r.slice(); r.splice(it[1], 0, "\u2022");
    return p.A + " \u2192 " + r.join(" ");
  }
  function stateText(M, I) {
    if (!M.lr1) return I.map(function (it) { return itemStr(M, it); }).join("\n");
    var g = {}, order = [];
    I.forEach(function (it) { var k = itemStr(M, it); if (!g[k]) { g[k] = []; order.push(k); } if (g[k].indexOf(it[2]) < 0) g[k].push(it[2]); });
    return order.map(function (k) { return "[" + k + ", " + g[k].join("/") + "]"; }).join("\n");
  }
  function lrParse(M, input) {
    var toks = tokens(input).concat("$"), st = [0], sy = [], ip = 0, fr = [];
    for (var guard = 0; guard < 400; guard++) {
      var s = st[st.length - 1], a = toks[ip], c = M.action[s][a], snap = { st: st.slice(), sy: sy.slice(), inp: toks.slice(ip), s: s, a: a };
      if (!c) { snap.act = "error: no action for state " + s + " on " + a; snap.bad = true; fr.push(snap); return fr; }
      var v = c[0], note = c.length > 1 ? " (conflict: " + c.join(" / ") + ", the first is used)" : "";
      if (v === "acc") { snap.act = "accept"; snap.ok = true; fr.push(snap); return fr; }
      if (v[0] === "s") { snap.act = "shift " + a + ", go to state " + v.slice(1) + note; sy.push(a); st.push(+v.slice(1)); ip++; }
      else {
        var p = M.P[+v.slice(1)];
        for (var k = 0; k < p.r.length; k++) { st.pop(); sy.pop(); }
        var g = M.go[st[st.length - 1]][p.A];
        snap.act = "reduce by " + pstr(p) + ", then GOTO[" + st[st.length - 1] + ", " + p.A + "] = " + g + note;
        sy.push(p.A); st.push(g);
      }
      fr.push(snap);
    }
    fr.push({ st: st, sy: sy, inp: toks.slice(ip), act: "stopped after 400 steps", bad: true });
    return fr;
  }
  LT.register("cc-lr", function (el, cfg) {
    var mode = cfg.mode || "slr", modes = cfg.modes || ["lr0", "slr", "clr", "lalr"];
    var names = { lr0: "LR(0)", slr: "SLR(1)", clr: "Canonical LR(1)", lalr: "LALR(1)" };
    var rebuild = null;
    var sel = pick(modes.map(function (m) { return [m, names[m]]; }), mode, function (v) { mode = v; if (rebuild) rebuild(); }, "Table");
    el.append(LT.row(sel));
    grammarBox(el, cfg, function (G, input, out) {
      rebuild = function () { out.innerHTML = ""; draw(); };
      function draw() {
        var M = lrBuild(G, mode), cards = h("div.cc-states");
        M.states.forEach(function (I, i) { cards.append(h("div.cc-state", h("b", "I" + i + (M.merged ? " (from " + M.merged[i].map(function (x) { return "I" + x; }).join(", ") + ")" : "")), "\n" + stateText(M, I))); });
        var details = h("details", h("summary", M.states.length + " states (tap to see the items)"), cards);
        var cols = M.terms.concat(G.nts);
        var t = LT.table(["State"].concat(cols), M.states.map(function (_, s) {
          return [String(s)].concat(M.terms.map(function (a) { return (M.action[s][a] || []).join(" / "); }), G.nts.map(function (A) { return M.go[s][A] != null ? String(M.go[s][A]) : ""; }));
        }), { caption: "ACTION for terminals, then GOTO for non-terminals. s3 = shift and go to 3, r2 = reduce by rule 2, acc = accept." });
        var rows = t.querySelectorAll("tbody tr");
        M.states.forEach(function (_, s) { M.terms.forEach(function (a, j) { if ((M.action[s][a] || []).length > 1) rows[s].children[j + 1].className = "cc-cf"; }); });
        var rules = h("div.cc-term", M.P.map(function (p, i) { return i + ". " + pstr(p); }).join("\n"));
        out.append(lbl("Rules (0 is the added start rule)"), rules, details, t,
          LT.note(M.conflicts ? '<b class="cc-bad">' + M.conflicts + " conflict(s)</b> (shaded cells): the grammar is not " + names[mode] + "." : '<b class="cc-good">No conflicts:</b> the grammar is ' + names[mode] + "."));
        if (!input.trim()) return;
        var fr = lrParse(M, input), view = h("div"), ex = h("div.lt-explain");
        var pl = LT.player({ frames: fr.length, render: function (i) {
          var f = fr[i]; view.innerHTML = "";
          var parts = []; f.st.forEach(function (s, k) { if (k) parts.push(f.sy[k - 1]); parts.push(String(s)); });
          view.append(lbl("Stack: states with the symbols between them"), h("div.cc-stack", parts.map(function (x) { return h("span", x); })), lbl("Input left"), h("div.cc-mono", f.inp.join(" ")));
          ex.innerHTML = (f.bad ? '<b class="cc-bad">' : f.ok ? '<b class="cc-good">' : "<b>") + LT.esc(f.act) + "</b>";
          [].forEach.call(rows, function (r) { [].forEach.call(r.children, function (td) { if (td.className === "cc-hi") td.className = ""; }); });
          var j = M.terms.indexOf(f.a); if (rows[f.s] && j >= 0 && rows[f.s].children[j + 1].className !== "cc-cf") rows[f.s].children[j + 1].className = "cc-hi";
        } });
        out.append(lbl("Parse " + input), pl.el, view, ex);
      }
      draw();
    });
  });

  /* ===================== NFA to DFA ===================== */
  function parseNFA(src) {
    var lines = String(src).split("\n").map(function (l) { return l.trim(); }).filter(Boolean), start = null, acc = [], moves = [];
    lines.forEach(function (l) {
      var m;
      if ((m = l.match(/^start\s+(\S+)$/i))) start = m[1];
      else if ((m = l.match(/^accept\s+(.+)$/i))) acc = m[1].split(/[\s,]+/);
      else { var p = l.split(/\s+/); if (p.length !== 3) throw "A move needs three parts: from symbol to (line: " + l + ")"; moves.push(p); }
    });
    if (start == null) throw "Add a line: start 1";
    var syms = []; moves.forEach(function (m) { if (m[1] !== "e" && syms.indexOf(m[1]) < 0) syms.push(m[1]); });
    return { start: start, acc: acc, moves: moves, syms: syms.sort() };
  }
  function sortStates(a) { return a.slice().sort(function (x, y) { return isNaN(x) || isNaN(y) ? (x < y ? -1 : 1) : x - y; }); }
  function eclose(N, T) {
    var out = T.slice(), stack = T.slice();
    while (stack.length) { var s = stack.pop(); N.moves.forEach(function (m) { if (m[0] === s && m[1] === "e" && out.indexOf(m[2]) < 0) { out.push(m[2]); stack.push(m[2]); } }); }
    return sortStates(out);
  }
  function move(N, T, a) { var out = []; N.moves.forEach(function (m) { if (T.indexOf(m[0]) >= 0 && m[1] === a && out.indexOf(m[2]) < 0) out.push(m[2]); }); return sortStates(out); }
  function subset(N) {
    var D = [eclose(N, [N.start])], names = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", tr = [], steps = [];
    steps.push({ text: "A = " + EPS + "-closure({" + N.start + "}) = {" + D[0].join(", ") + "}", cur: 0 });
    for (var i = 0; i < D.length && D.length <= 26; i++) {
      tr[i] = {};
      N.syms.forEach(function (a) {
        var mv = move(N, D[i], a);
        if (!mv.length) { tr[i][a] = null; steps.push({ text: "move(" + names[i] + ", " + a + ") is empty, so there is no move (a dead state)", cur: i }); return; }
        var U = eclose(N, mv), k = U.join(","), j = -1;
        D.forEach(function (S, x) { if (S.join(",") === k) j = x; });
        var isNew = j < 0; if (isNew) { j = D.length; D.push(U); }
        tr[i][a] = j;
        steps.push({ text: "move(" + names[i] + ", " + a + ") = {" + mv.join(", ") + "}, " + EPS + "-closure = {" + U.join(", ") + "} = " + names[j] + (isNew ? " (new)" : ""), cur: i, to: j });
      });
    }
    return { D: D, tr: tr, steps: steps, names: names };
  }
  LT.register("cc-subset", function (el, cfg) {
    var box = ta(cfg.nfa, 8, "NFA"), err = LT.err(), out = h("div"), test = LT.input(cfg.test || "abb", { size: 14, label: "Test a string" }), res = h("div.lt-explain");
    el.append(lbl("NFA: one move per line as from symbol to (e for " + EPS + "), plus start and accept lines"), box, LT.row(LT.btn("Convert", run, "primary")), err, out);
    var R = null, N = null;
    function run() {
      err.textContent = ""; out.innerHTML = ""; R = null;
      try { N = parseNFA(box.value); R = subset(N); } catch (e) { err.textContent = String(e); return; }
      if (R.D.length > 26) { err.textContent = "More than 26 DFA states: try a smaller NFA."; return; }
      var tbl = h("div"), ex = h("div.lt-explain");
      function table(upto) {
        var known = 1; R.steps.slice(0, upto + 1).forEach(function (s) { if (s.to != null) known = Math.max(known, s.to + 1); });
        tbl.innerHTML = "";
        tbl.append(LT.table(["DFA state", "NFA states"].concat(N.syms), R.D.slice(0, known).map(function (S, i) {
          var accept = S.some(function (s) { return N.acc.indexOf(s) >= 0; });
          return [(accept ? "*" : "") + R.names[i], "{" + S.join(", ") + "}"].concat(N.syms.map(function (a) { return R.tr[i] && R.tr[i][a] !== undefined ? (R.tr[i][a] == null ? "\u2205" : R.names[R.tr[i][a]]) : ""; }));
        }), { caption: "* marks an accepting state (it holds an accepting NFA state).", hi: function (i) { return R.steps[upto].cur === i; } }));
      }
      var pl = LT.player({ frames: R.steps.length, render: function (i) { table(i); ex.textContent = R.steps[i].text; } });
      out.append(pl.el, ex, tbl, LT.field("Run the DFA on a string", test), LT.row(LT.btn("Run", runStr)), res);
      pl.set(R.steps.length - 1);
    }
    function runStr() {
      if (!R) return;
      var s = 0, path = [R.names[0]];
      for (var i = 0; i < test.value.length; i++) {
        var a = test.value[i];
        if (N.syms.indexOf(a) < 0) { res.innerHTML = '<b class="cc-bad">' + LT.esc(a) + " is not in the alphabet.</b>"; return; }
        s = R.tr[s] ? R.tr[s][a] : null;
        if (s == null) { res.innerHTML = path.join(" \u2192 ") + " \u2192 dead: <b class=\"cc-bad\">rejected</b>"; return; }
        path.push(R.names[s]);
      }
      var ok = R.D[s].some(function (x) { return N.acc.indexOf(x) >= 0; });
      res.innerHTML = path.join(" \u2192 ") + ": " + (ok ? '<b class="cc-good">accepted</b>' : '<b class="cc-bad">rejected</b>');
    }
    run();
  });

  /* ===================== scanner playground ===================== */
  function parseRules(src) {
    var rules = [];
    String(src).split("\n").forEach(function (l) {
      if (!l.trim()) return;
      var m = l.match(/^\s*(\S+)\s+(.+?)\s*$/);
      if (!m) throw "Each rule is a name, spaces, then a pattern: " + l;
      var re; try { re = new RegExp(m[2], "y"); } catch (e) { throw "Bad pattern for " + m[1] + ": " + e.message; }
      if (re.test("")) throw "The pattern for " + m[1] + " matches the empty string, so it would loop.";
      rules.push({ name: m[1], re: re, src: m[2] });
    });
    if (!rules.length) throw "Add at least one rule.";
    return rules;
  }
  function scan(rules, text) {
    var i = 0, out = [];
    while (i < text.length) {
      var best = -1, len = 0, tie = [];
      rules.forEach(function (r, k) {
        r.re.lastIndex = i; var m = r.re.exec(text);
        if (m && m[0].length > len) { best = k; len = m[0].length; tie = []; }
        else if (m && m[0].length === len && len > 0) tie.push(r.name);
      });
      if (best < 0) { out.push({ name: "ERROR", text: text[i], bad: true }); i++; continue; }
      out.push({ name: rules[best].name, text: text.substr(i, len), lost: tie, k: best });
      i += len;
    }
    return out;
  }
  LT.register("cc-lexer", function (el, cfg) {
    var presets = cfg.presets || [{ name: "Rules", rules: cfg.rules, text: cfg.text }];
    var rb = ta(presets[0].rules, 6, "Token rules"), tb = ta(presets[0].text, 3, "Text to scan"), err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var rules; try { rules = parseRules(rb.value); } catch (e) { err.textContent = String(e); return; }
      var toks = scan(rules, tb.value), shown = toks.filter(function (t) { return t.name !== "skip"; });
      var counts = {}; shown.forEach(function (t) { counts[t.name] = (counts[t.name] || 0) + 1; });
      out.append(h("div.cc-toks", shown.map(function (t) { return h("span.cc-tok" + (t.bad ? ".bad" : ".k" + (t.k % 3)), { title: t.lost && t.lost.length ? "Also matched by " + t.lost.join(", ") + ", but " + t.name + " comes first" : "" }, t.text.replace(/\n/g, "\\n"), h("small", t.name)); })),
        LT.stats(Object.keys(counts).map(function (k) { return [k, counts[k]]; })));
      var ties = shown.filter(function (t) { return t.lost && t.lost.length; });
      if (ties.length) out.append(LT.note("Same length matches decided by rule order: " + ties.slice(0, 6).map(function (t) { return "<code>" + LT.esc(t.text) + "</code> is " + t.name + " (not " + t.lost.join(", ") + ")"; }).join("; ") + "."));
    }
    var row = [LT.btn("Scan", run, "primary")];
    if (presets.length > 1) row.unshift(pick(presets.map(function (p, i) { return [String(i), p.name]; }), "0", function (v) { rb.value = presets[+v].rules; tb.value = presets[+v].text; run(); }, "Example"));
    el.append(lbl("Rules: a token name, then a pattern (JavaScript regular expression). A rule named skip is matched but not shown."), rb, lbl("Text"), tb, LT.row.apply(null, row), err, out,
      LT.note("Like LEX, the scanner takes the longest match at each position, and when two rules match the same length the rule written first wins."));
    run();
  });

  /* ===================== unification ===================== */
  function parseTerm(s) {
    var i = 0; s = String(s).replace(/\s+/g, "");
    function term() {
      var m = s.slice(i).match(/^[A-Za-z0-9_]+/);
      if (!m) throw "Expected a name at \"" + s.slice(i, i + 6) + "\"";
      i += m[0].length;
      if (s[i] === "(") {
        i++; var args = [term()];
        while (s[i] === ",") { i++; args.push(term()); }
        if (s[i] !== ")") throw "Missing ) after the arguments of " + m[0];
        i++; return { f: m[0], args: args };
      }
      return /^[a-z]/.test(m[0]) ? { v: m[0] } : { c: m[0] };
    }
    if (!s) throw "Type an expression.";
    var t = term(); if (i < s.length) throw "Unexpected \"" + s.slice(i) + "\"";
    return t;
  }
  function tstr(t) { return t.v || t.c || (t.f + "(" + t.args.map(tstr).join(", ") + ")"); }
  function subst(t, S) { if (t.v) return S[t.v] ? subst(S[t.v], S) : t; if (t.c) return t; return { f: t.f, args: t.args.map(function (a) { return subst(a, S); }) }; }
  function occurs(v, t) { return t.v ? t.v === v : t.c ? false : t.args.some(function (a) { return occurs(v, a); }); }
  function unify(a, b) {
    var S = {}, order = [], steps = [], work = [[a, b]];
    function snap() { return order.map(function (v) { return tstr(S[v]) + "/" + v; }); }
    while (work.length) {
      var p = work.shift(), x = subst(p[0], S), y = subst(p[1], S), pre = "Unify " + tstr(x) + " with " + tstr(y) + ": ";
      if (tstr(x) === tstr(y)) { steps.push({ t: pre + "they are already the same.", S: snap() }); continue; }
      if (x.v || y.v) {
        var v = x.v ? x : y, o = x.v ? y : x;
        if (occurs(v.v, o)) { steps.push({ t: pre + v.v + " occurs inside " + tstr(o) + ", so the occurs check fails.", S: snap(), fail: true }); return { ok: false, steps: steps }; }
        S[v.v] = o; order.push(v.v);
        steps.push({ t: pre + "add " + tstr(o) + "/" + v.v + ".", S: snap() });
        continue;
      }
      if (x.c || y.c) { steps.push({ t: pre + "two different constants (or a constant and a compound term) cannot be unified.", S: snap(), fail: true }); return { ok: false, steps: steps }; }
      if (x.f !== y.f) { steps.push({ t: pre + "the symbols " + x.f + " and " + y.f + " differ.", S: snap(), fail: true }); return { ok: false, steps: steps }; }
      if (x.args.length !== y.args.length) { steps.push({ t: pre + "they have " + x.args.length + " and " + y.args.length + " arguments.", S: snap(), fail: true }); return { ok: false, steps: steps }; }
      steps.push({ t: pre + "same symbol " + x.f + " with " + x.args.length + " arguments, so unify the arguments in pairs.", S: snap() });
      work = x.args.map(function (q, k) { return [q, y.args[k]]; }).concat(work);
    }
    var final = order.map(function (v) { return tstr(subst(S[v], S)) + "/" + v; });
    steps.push({ t: "Done. The most general unifier is {" + final.join(", ") + "}.", S: snap(), done: true });
    return { ok: true, steps: steps, mgu: final, S: S };
  }
  LT.register("cc-unify", function (el, cfg) {
    var pairs = cfg.pairs || [["Knows(John, x)", "Knows(y, Mother(y))"]];
    var e1 = LT.input(pairs[0][0], { size: 26, label: "First expression" }), e2 = LT.input(pairs[0][1], { size: 26, label: "Second expression" });
    var err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var a, b; try { a = parseTerm(e1.value); b = parseTerm(e2.value); } catch (e) { err.textContent = String(e); return; }
      var R = unify(a, b), sub = h("div.cc-mono"), ex = h("div.lt-explain");
      var pl = LT.player({ frames: R.steps.length, render: function (i) {
        var st = R.steps[i];
        ex.innerHTML = (st.fail ? '<b class="cc-bad">' : st.done ? '<b class="cc-good">' : "<b>") + LT.esc(st.t) + "</b>";
        sub.textContent = "Substitution so far: {" + st.S.join(", ") + "}";
      } });
      out.append(pl.el, ex, sub);
      if (R.ok) out.append(LT.note("Check: applying the unifier to both gives <code>" + LT.esc(tstr(subst(a, R.S))) + "</code> and <code>" + LT.esc(tstr(subst(b, R.S))) + "</code>."));
    }
    var row = [LT.btn("Unify", run, "primary")];
    if (pairs.length > 1) row.unshift(pick(pairs.map(function (p, i) { return [String(i), p[0] + "  and  " + p[1]]; }), "0", function (v) { e1.value = pairs[+v][0]; e2.value = pairs[+v][1]; run(); }, "Example"));
    el.append(LT.field("First", e1), LT.field("Second", e2), LT.row.apply(null, row), err, out,
      LT.note("Names starting with a small letter are variables, names starting with a capital letter or a digit are constants, and a name followed by ( is a function or predicate."));
    run();
  });

  /* ===================== expressions: precedence, three address code, postfix, recursive descent ===================== */
  function lexExpr(src) {
    var s = String(src), i = 0, out = [];
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      var m = s.slice(i).match(/^(\d+(\.\d+)?|[A-Za-z_][A-Za-z0-9_]*)/);
      if (m) { out.push({ t: /^\d/.test(m[0]) ? "num" : "id", v: m[0], pos: i + 1 }); i += m[0].length; continue; }
      if ("+-*/^()=".indexOf(c) >= 0) { out.push({ t: c, v: c, pos: i + 1 }); i++; continue; }
      throw "I do not know the character \"" + c + "\" (position " + (i + 1) + ")";
    }
    return out;
  }
  // precedence climbing with a chosen table; returns a tree
  var PREC = {
    proper: { "+": [1, "L"], "-": [1, "L"], "*": [2, "L"], "/": [2, "L"], "^": [3, "R"] },
    flat: { "+": [1, "L"], "-": [1, "L"], "*": [1, "L"], "/": [1, "L"], "^": [1, "L"] },
    right: { "+": [1, "R"], "-": [1, "R"], "*": [1, "R"], "/": [1, "R"], "^": [1, "R"] }
  };
  function parseExpr(toks, table) {
    var i = 0;
    function peek() { return toks[i] || { t: "end", pos: "the end" }; }
    function primary() {
      var k = peek();
      if (k.t === "num" || k.t === "id") { i++; return { leaf: k.v }; }
      if (k.t === "(") { i++; var e = expr(0); if (peek().t !== ")") throw "Missing ) at position " + peek().pos; i++; return e; }
      if (k.t === "-") { i++; return { op: "neg", a: primary() }; }
      throw "A number or name was expected at position " + k.pos + (k.v ? ", found " + k.v : "");
    }
    function expr(min) {
      var left = primary();
      for (;;) {
        var k = peek(), p = table[k.t];
        if (!p || p[0] < min) return left;
        i++;
        var right = expr(p[1] === "L" ? p[0] + 1 : p[0]);
        left = { op: k.t, a: left, b: right };
      }
    }
    var tree = expr(0);
    if (i < toks.length) throw "Unexpected " + toks[i].v + " at position " + toks[i].pos;
    return tree;
  }
  function brk(t) { return t.leaf != null ? t.leaf : t.op === "neg" ? "(-" + brk(t.a) + ")" : "(" + brk(t.a) + " " + t.op + " " + brk(t.b) + ")"; }
  function evalTree(t, steps, vars) {
    if (t.leaf != null) { if (/^\d/.test(t.leaf)) return +t.leaf; if (vars && vars[t.leaf] != null) return vars[t.leaf]; throw "Give a value for " + t.leaf; }
    if (t.op === "neg") { var u = evalTree(t.a, steps, vars); steps.push("-" + u + " = " + (-u)); return -u; }
    var a = evalTree(t.a, steps, vars), b = evalTree(t.b, steps, vars), r;
    if (t.op === "/" && b === 0) throw "Division by zero";
    r = t.op === "+" ? a + b : t.op === "-" ? a - b : t.op === "*" ? a * b : t.op === "/" ? a / b : Math.pow(a, b);
    r = Math.round(r * 1e9) / 1e9;
    steps.push(a + " " + t.op + " " + b + " = " + r);
    return r;
  }
  function tac(target, tree) {
    var code = [], n = 0;
    function gen(t) {
      if (t.leaf != null) return t.leaf;
      if (t.op === "neg") { var x = gen(t.a), r = "t" + (++n); code.push({ op: "-", a: x, b: "", r: r }); return r; }
      var a = gen(t.a), b = gen(t.b), res = "t" + (++n);
      code.push({ op: t.op, a: a, b: b, r: res }); return res;
    }
    var last = gen(tree);
    code.push({ op: "=", a: last, b: "", r: target });
    return code;
  }
  function triples(code) {
    function ref(x) { return /^t\d+$/.test(x) ? "(" + (+x.slice(1) - 1) + ")" : x; }
    return code.map(function (q) { return q.op === "=" ? ["=", q.r, ref(q.a)] : q.b === "" ? ["minus", ref(q.a), ""] : [q.op, ref(q.a), ref(q.b)]; });
  }
  function asm(code) {
    var reg = {}, used = [], out = [], OPN = { "+": "ADD", "-": "SUB", "*": "MUL", "/": "DIV", "^": "POW" };
    function isT(x) { return /^t\d+$/.test(x); }
    function alloc() { var k = 0; while (used[k]) k++; used[k] = 1; return k; }
    function name(x) { return isT(x) ? "R" + reg[x] : x; }
    function free(x) { if (isT(x) && reg[x] != null) { used[reg[x]] = 0; } }
    code.forEach(function (q) {
      if (q.op === "=") { out.push("MOV " + name(q.a) + ", " + q.r); free(q.a); return; }
      if (q.b === "") { // unary minus
        if (isT(q.a)) { out.push("NEG R" + reg[q.a]); reg[q.r] = reg[q.a]; return; }
        var k = alloc(); out.push("MOV " + q.a + ", R" + k); out.push("NEG R" + k); reg[q.r] = k; return;
      }
      if (isT(q.a)) { out.push(OPN[q.op] + " " + name(q.b) + ", R" + reg[q.a]); reg[q.r] = reg[q.a]; free(q.b); return; }
      var r = alloc(); out.push("MOV " + q.a + ", R" + r); out.push(OPN[q.op] + " " + name(q.b) + ", R" + r); free(q.b); reg[q.r] = r;
    });
    return out;
  }
  function toPostfix(toks) {
    var out = [], st = [], steps = [], P = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
    toks.forEach(function (k) {
      var note;
      if (k.t === "num" || k.t === "id") { out.push(k.v); note = "operand " + k.v + " goes straight to the output"; }
      else if (k.t === "(") { st.push("("); note = "push ("; }
      else if (k.t === ")") { var popped = []; while (st.length && st[st.length - 1] !== "(") { popped.push(st[st.length - 1]); out.push(st.pop()); } if (!st.length) throw "There is a ) without a matching ("; st.pop(); note = ") pops " + (popped.length ? popped.join(" ") : "nothing") + " until the matching ("; }
      else if (P[k.t]) {
        var pp = [];
        while (st.length && st[st.length - 1] !== "(" && (P[st[st.length - 1]] > P[k.t] || (P[st[st.length - 1]] === P[k.t] && k.t !== "^"))) { pp.push(st[st.length - 1]); out.push(st.pop()); }
        st.push(k.t); note = (pp.length ? "pop " + pp.join(" ") + " (higher or equal precedence), then " : "") + "push " + k.t;
      } else throw "The postfix converter only takes operands, + - * / ^ and brackets.";
      steps.push({ tok: k.v, out: out.slice(), st: st.slice(), note: note });
    });
    var rest = [];
    while (st.length) { var x = st.pop(); if (x === "(") throw "There is a ( without a matching )"; out.push(x); rest.push(x); }
    steps.push({ tok: "end", out: out.slice(), st: [], note: rest.length ? "end of input: pop " + rest.join(" ") : "end of input" });
    return { out: out, steps: steps };
  }
  // recursive descent for E -> T E', E' -> + T E' | eps, T -> F T', T' -> * F T' | eps, F -> ( E ) | i
  function rdp(input, ops) {
    var s = String(input).replace(/\s+/g, ""), i = 0, fr = [], stack = [], err = null, add = ops.add || "+", mul = ops.mul || "*";
    if (s[s.length - 1] !== "$") s += "$";
    function log(t) { fr.push({ st: stack.slice(), pos: i, t: t }); }
    function call(name, body) { if (err) return; stack.push(name); log("call " + name + "()"); body(); stack.pop(); if (!err) log("return from " + name + "()"); }
    function fail(t) { if (!err) { err = "error at position " + (i + 1) + ": " + t + ", found '" + (s[i] || "end") + "'"; log(err); } }
    function E() { call("E", function () { T(); Ep(); }); }
    function Ep() { call("E'", function () { if (add.indexOf(s[i]) >= 0) { log("match '" + s[i] + "', use E' \u2192 " + s[i] + " T E'"); i++; T(); Ep(); } else log("next is '" + s[i] + "', use E' \u2192 " + EPS); }); }
    function T() { call("T", function () { F(); Tp(); }); }
    function Tp() { call("T'", function () { if (mul.indexOf(s[i]) >= 0) { log("match '" + s[i] + "', use T' \u2192 " + s[i] + " F T'"); i++; F(); Tp(); } else log("next is '" + s[i] + "', use T' \u2192 " + EPS); }); }
    function F() { call("F", function () {
      if (s[i] === "i") { log("match 'i', use F \u2192 i"); i++; }
      else if (s[i] === "(") { log("match '(', use F \u2192 ( E )"); i++; E(); if (err) return; if (s[i] === ")") { log("match ')'"); i++; } else fail("')' expected"); }
      else fail("'i' or '(' expected");
    }); }
    E();
    if (!err) { if (s[i] === "$") fr.push({ st: [], pos: i, t: "reached $: the string is accepted", ok: true }); else fail("'$' expected (extra input)"); }
    if (err) fr[fr.length - 1].bad = true;
    return { fr: fr, s: s, ok: !err };
  }
  LT.register("cc-expr", function (el, cfg) {
    var mode = cfg.mode || "calc", ex = cfg.examples || [cfg.expr || "2+3*4"];
    var inp = LT.input(ex[0], { size: 28, label: "Expression" }), err = LT.err(), out = h("div"), prec = cfg.prec || "proper";
    var controls = [];
    if (ex.length > 1) controls.push(pick(ex.map(function (e) { return [e, e]; }), ex[0], function (v) { inp.value = v; run(); }, "Example"));
    if (mode === "calc") controls.push(pick([["proper", "* and / before + and -, ^ first"], ["flat", "all the same, left to right"], ["right", "all the same, right to left"]], prec, function (v) { prec = v; run(); }, "Precedence"));
    controls.push(LT.btn(mode === "rdp" ? "Parse" : "Go", run, "primary"));
    function run() {
      err.textContent = ""; out.innerHTML = "";
      try {
        if (mode === "rdp") {
          var R = rdp(inp.value, cfg.ops || {}), view = h("div"), exl = h("div.lt-explain");
          var pl = LT.player({ frames: R.fr.length, render: function (k) {
            var f = R.fr[k]; view.innerHTML = "";
            var shown = h("div.cc-mono"); shown.innerHTML = LT.esc(R.s.slice(0, f.pos)) + "<b style=\"color:var(--accent)\">" + LT.esc(R.s[f.pos] || "") + "</b>" + LT.esc(R.s.slice(f.pos + 1));
            view.append(lbl("Input (the next character is highlighted)"), shown, lbl("Functions active now (the C call stack)"), h("div.cc-stack", f.st.length ? f.st.map(function (x) { return h("span", x + "()"); }) : h("em", "none")));
            exl.innerHTML = (f.bad ? '<b class="cc-bad">' : f.ok ? '<b class="cc-good">' : "<b>") + LT.esc(f.t) + "</b>";
          } });
          out.append(pl.el, view, exl);
          return;
        }
        var toks = lexExpr(inp.value);
        if (mode === "postfix") {
          var P = toPostfix(toks), v2 = h("div"), e2 = h("div.lt-explain");
          var pl2 = LT.player({ frames: P.steps.length, render: function (k) {
            var f = P.steps[k]; v2.innerHTML = "";
            v2.append(lbl("Read: " + f.tok), lbl("Operator stack (top on the right)"), h("div.cc-stack", f.st.length ? f.st.map(function (x) { return h("span", x); }) : h("em", "empty")), lbl("Output"), h("div.cc-mono", f.out.join(" ") || "\u00a0"));
            e2.textContent = f.note;
          } });
          out.append(pl2.el, v2, e2, LT.note("Postfix: <code>" + LT.esc(P.out.join(" ")) + "</code>"));
          return;
        }
        if (mode === "forms") {
          var tg = "x";
          if (toks.length > 2 && toks[0].t === "id" && toks[1].t === "=") { tg = toks[0].v; toks = toks.slice(2); }
          var Q = tac(tg, parseExpr(toks, PREC.proper)), Tr = triples(Q);
          out.append(lbl("Three address code"), h("div.cc-term", Q.map(function (q) { return q.op === "=" ? q.r + " = " + q.a : q.b === "" ? q.r + " = minus " + q.a : q.r + " = " + q.a + " " + q.op + " " + q.b; }).join("\n")),
            LT.table(["#", "op", "arg1", "arg2", "result"], Q.map(function (q, k) { return [String(k), q.op === "=" ? "=" : q.b === "" ? "minus" : q.op, q.a, q.b, q.r]; }), { caption: "Quadruples" }),
            LT.table(["#", "op", "arg1", "arg2"], Tr.map(function (t, k) { return ["(" + k + ")", t[0], t[1], t[2]]; }), { caption: "Triples: a result is named by the number of its triple" }),
            LT.table(["Statement", "points to"], Tr.map(function (t, k) { return [String(100 + k), "(" + k + ")"]; }), { caption: "Indirect triples" }),
            LT.stats([["Instructions", String(Q.length)], ["Quadruple fields", String(Q.length * 4)], ["Triple fields", String(Tr.length * 3)]]));
          return;
        }
        if (mode === "tac") {
          var target = "x";
          if (toks.length > 2 && toks[0].t === "id" && toks[1].t === "=") { target = toks[0].v; toks = toks.slice(2); }
          var tree = parseExpr(toks, PREC.proper), code = tac(target, tree);
          out.append(lbl("Three address code"), h("div.cc-term", code.map(function (q) { return q.op === "=" ? q.r + " = " + q.a : q.b === "" ? q.r + " = - " + q.a : q.r + " = " + q.a + " " + q.op + " " + q.b; }).join("\n")),
            LT.table(["#", "op", "arg1", "arg2", "result"], code.map(function (q, k) { return [String(k), q.op === "-" && q.b === "" ? "minus" : q.op, q.a, q.b, q.r]; }), { caption: "Quadruples" }));
          var A = asm(code);
          out.append(lbl("Assembly (" + A.length + " instructions)"), h("div.cc-term", A.join("\n")),
            LT.note("A temporary's register is set free once the temporary has been used, so the next MOV can reuse it."));
          return;
        }
        var t = parseExpr(toks, PREC[prec]), steps = [], val = evalTree(t, steps);
        out.append(LT.stats([["Value", String(val)], ["Grouping", brk(t)]]), lbl("Operations in the order the parser reduces them"), h("div.cc-term", steps.map(function (x, k) { return (k + 1) + ". " + x; }).join("\n") || "no operators"));
      } catch (e) { err.textContent = String(e); }
    }
    el.append(LT.field(mode === "rdp" ? "String (i for an identifier, ending with $)" : (mode === "tac" || mode === "forms") ? "Assignment, like x = a + b * c" : "Expression", inp), LT.row.apply(null, controls), err, out);
    run();
  });

  /* ===================== optimiser ===================== */
  function parseTAC(src) {
    return String(src).split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var m = l.match(/^([A-Za-z_]\w*)\s*=\s*(\S+)(?:\s*([-+*/])\s*(\S+))?$/);
      if (!m) throw "Write each line as x = y or x = y op z: " + l;
      return m[3] ? { x: m[1], a: m[2], op: m[3], b: m[4] } : { x: m[1], a: m[2] };
    });
  }
  function sstr(q) { return q.x + " = " + q.a + (q.op ? " " + q.op + " " + q.b : ""); }
  function isNum(v) { return /^-?\d+$/.test(v); }
  function isVar(v) { return /^[A-Za-z_]\w*$/.test(v); }
  var PASS = {
    fold: function (C, log) {
      var k = {};
      C.forEach(function (q) {
        ["a", "b"].forEach(function (f) { if (q[f] != null && k[q[f]] != null) { log("fold: use " + k[q[f]] + " for " + q[f] + " in " + q.x); q[f] = k[q[f]]; } });
        if (q.op && isNum(q.a) && isNum(q.b) && !(q.op === "/" && +q.b === 0)) {
          var a = +q.a, b = +q.b, r = q.op === "+" ? a + b : q.op === "-" ? a - b : q.op === "*" ? a * b : Math.trunc(a / b);
          log("fold: " + sstr(q) + " becomes " + q.x + " = " + r); q.a = String(r); delete q.op; delete q.b;
        }
        for (var v in k) if (v === q.x) delete k[v];
        if (!q.op && isNum(q.a)) k[q.x] = q.a;
      });
    },
    algebra: function (C, log) {
      C.forEach(function (q) {
        if (!q.op) return;
        var before = sstr(q), a = q.a, b = q.b, r = null;
        if (q.op === "+" && b === "0") r = [a]; else if (q.op === "+" && a === "0") r = [b];
        else if (q.op === "-" && b === "0") r = [a]; else if (q.op === "-" && a === b) r = ["0"];
        else if (q.op === "*" && b === "1") r = [a]; else if (q.op === "*" && a === "1") r = [b];
        else if (q.op === "*" && (a === "0" || b === "0")) r = ["0"];
        else if (q.op === "/" && b === "1") r = [a];
        else if (q.op === "*" && b === "2" && isVar(a)) r = [a, "+", a]; else if (q.op === "*" && a === "2" && isVar(b)) r = [b, "+", b];
        if (!r) return;
        q.a = r[0]; if (r.length > 1) { q.op = r[1]; q.b = r[2]; } else { delete q.op; delete q.b; }
        log("algebra: " + before + " becomes " + sstr(q));
      });
    },
    cse: function (C, log) {
      var avail = {};
      C.forEach(function (q) {
        if (q.op) {
          var a = q.a, b = q.b; if ((q.op === "+" || q.op === "*") && b < a) { var t = a; a = b; b = t; }
          var key = a + q.op + b;
          if (avail[key] && avail[key] !== q.x) { log("cse: " + q.a + " " + q.op + " " + q.b + " is already in " + avail[key] + ", so " + q.x + " = " + avail[key]); q.a = avail[key]; delete q.op; delete q.b; }
          else { kill(q.x); if (q.a !== q.x && q.b !== q.x) avail[key] = q.x; return; }
        }
        kill(q.x);
      });
      function kill(x) { for (var k in avail) { var p = k.split(/[-+*/]/); if (avail[k] === x || p[0] === x || p[1] === x) delete avail[k]; } }
    },
    copy: function (C, log) {
      var cp = {};
      C.forEach(function (q) {
        ["a", "b"].forEach(function (f) { if (q[f] != null && cp[q[f]] != null) { log("copy: use " + cp[q[f]] + " for " + q[f] + " in " + q.x); q[f] = cp[q[f]]; } });
        for (var v in cp) if (v === q.x || cp[v] === q.x) delete cp[v];
        if (!q.op && isVar(q.a) && q.a !== q.x) cp[q.x] = q.a;
      });
    },
    dce: function (C, log, live) {
      var L = {}; live.forEach(function (v) { L[v] = 1; });
      for (var i = C.length - 1; i >= 0; i--) {
        var q = C[i];
        if (!L[q.x]) { log("dce: " + sstr(q) + " is removed, " + q.x + " is never used later"); C.splice(i, 1); continue; }
        delete L[q.x];
        [q.a, q.b].forEach(function (v) { if (v != null && isVar(v)) L[v] = 1; });
      }
    }
  };
  function optimise(code, passes, live) {
    var C = code.map(function (q) { return Object.assign({}, q); }), rounds = [];
    for (var r = 0; r < 10; r++) {
      var msgs = [];
      passes.forEach(function (p) { PASS[p](C, function (m) { msgs.push(m); }, live); });
      if (!msgs.length) break;
      rounds.push({ msgs: msgs, code: C.map(sstr) });
    }
    return { code: C, rounds: rounds };
  }
  LT.register("cc-opt", function (el, cfg) {
    var box = ta(cfg.code, 6, "Three address code"), live = LT.input(cfg.live || "r", { size: 10, label: "Live on exit" });
    var all = ["fold", "algebra", "cse", "copy", "dce"], on = {}, names = { fold: "constant folding", algebra: "algebraic simplification", cse: "common subexpressions", copy: "copy propagation", dce: "dead code" };
    (cfg.passes || all).forEach(function (p) { on[p] = 1; });
    var checks = all.map(function (p) { var c = h("input", { type: "checkbox", checked: !!on[p] }); c.checked = !!on[p]; c.onchange = function () { on[p] = c.checked; run(); }; return h("label", c, " " + names[p]); });
    var err = LT.err(), out = h("div");
    function run() {
      err.textContent = ""; out.innerHTML = "";
      var code; try { code = parseTAC(box.value); } catch (e) { err.textContent = String(e); return; }
      var passes = all.filter(function (p) { return on[p]; });
      if (!passes.length) { err.textContent = "Tick at least one optimisation."; return; }
      var R = optimise(code, passes, live.value.split(/[\s,]+/).filter(Boolean));
      if (!R.rounds.length) { out.append(LT.note("Nothing to improve with these optimisations.")); return; }
      var txt = R.rounds.map(function (rd, i) { return "<b>Round " + (i + 1) + "</b>\n" + rd.msgs.map(LT.esc).join("\n") + "\n<em>Code after round " + (i + 1) + ":</em>\n  " + rd.code.map(LT.esc).join("\n  "); }).join("\n\n");
      out.append(h("div.cc-term", { html: txt }), LT.stats([["Lines before", code.length], ["Lines after", R.code.length], ["Rounds", R.rounds.length]]));
    }
    el.append(lbl("Three address code, one statement per line"), box, LT.field("Variables used after this code", live), h("div.lt-row", checks), LT.row(LT.btn("Optimise", run, "primary")), err, out,
      LT.note("The ticked passes run in this order, and the whole set is repeated until a round changes nothing."));
    run();
  });

  LT.cc = { parseGrammar: parseGrammar, firstFollow: firstFollow, ll1Table: ll1Table, ll1Parse: ll1Parse, lrBuild: lrBuild, lrParse: lrParse, parseNFA: parseNFA, subset: subset, parseRules: parseRules, scan: scan, parseTerm: parseTerm, unify: unify, tstr: tstr, setStr: setStr, lexExpr: lexExpr, parseExpr: parseExpr, PREC: PREC, evalTree: evalTree, brk: brk, tac: tac, triples: triples, asm: asm, toPostfix: toPostfix, rdp: rdp, parseTAC: parseTAC, optimise: optimise, sstr: sstr };
})();
