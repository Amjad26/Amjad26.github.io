/* mad.js: Mobile Application Development (Flutter) tabs: hot reload, trees, widgets, layout,
   gestures, state, animation, plus small sorting and prediction drills. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  var M = LT.mad = LT.mad || {};
  LT.css("mad", [
    ".md-ta{width:100%;min-height:8rem;font-family:var(--mono);font-size:.8rem}",
    ".md-code{font-family:var(--mono);font-size:.78rem;white-space:pre;overflow-x:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;margin:.4rem 0 .6rem;max-height:22rem;overflow-y:auto}",
    ".md-log{font-family:var(--mono);font-size:.78rem;max-height:15rem;overflow:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin:.4rem 0}",
    ".md-log div{border-bottom:1px dotted var(--line);padding:.12rem 0}.md-log .ok{color:var(--teal)}.md-log .bad{color:var(--rose)}.md-log .dim{color:var(--paper-dim)}.md-log .hd{color:var(--accent);font-weight:700}",
    ".md-items{display:grid;gap:.4rem;margin:.4rem 0}.md-item{border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem;background:var(--code-bg,var(--ink))}",
    ".md-item.good{border-color:var(--teal)}.md-item.bad{border-color:var(--rose)}.md-item .md-why{font-size:.84rem;margin-top:.3rem}",
    ".md-item .lt-acts{margin-top:.3rem;display:flex;flex-wrap:wrap;gap:.3rem}",
    ".md-phone{width:220px;max-width:100%;min-height:300px;border:2px solid var(--line);border-radius:22px;padding:14px 10px;margin:.4rem auto;background:var(--code-bg,var(--ink));position:relative;font-size:.85rem;overflow:hidden}",
    ".md-bar{background:var(--accent);color:var(--ink);font-weight:700;border-radius:6px;padding:.35rem .5rem;margin-bottom:.5rem}",
    ".md-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.5rem;margin:.4rem 0}",
    ".md-col{border:1px solid var(--line);border-radius:8px;padding:.4rem .5rem}.md-col h4{margin:.1rem 0 .3rem;font-size:.85rem}",
    ".md-node{font-family:var(--mono);font-size:.76rem;border:1.5px solid var(--line);border-radius:6px;padding:.2rem .35rem;margin:.2rem 0;transition:background .3s,border-color .3s}",
    ".md-node.new{border-color:var(--rose);background:color-mix(in srgb,var(--rose) 18%,transparent)}",
    ".md-node.upd{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent)}",
    ".md-node.keep{border-color:var(--teal)}.md-node.sel{outline:2px solid var(--violet)}.md-node.skip{opacity:.55}",
    ".md-node small{display:block;color:var(--paper-dim);font-size:.68rem}",
    ".md-steps{list-style:none;padding:0;margin:.4rem 0;display:grid;gap:.3rem}.md-steps li{display:flex;gap:.4rem;align-items:center;border:1px solid var(--line);border-radius:8px;padding:.35rem .5rem;background:var(--code-bg,var(--ink))}",
    ".md-steps li span{flex:1}.md-steps li.good{border-color:var(--teal)}.md-steps li.bad{border-color:var(--rose)}",
    ".md-stage{position:relative;border:1px dashed var(--paper-dim);border-radius:8px;margin:.4rem 0;overflow:hidden;background:var(--code-bg,var(--ink))}",
    ".md-kid{position:absolute;border:1.5px solid var(--violet);background:color-mix(in srgb,var(--violet) 22%,transparent);border-radius:4px;font-family:var(--mono);font-size:.7rem;display:flex;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;cursor:pointer}",
    ".md-kid.flex{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 22%,transparent)}.md-kid.sel{outline:2px solid var(--accent)}",
    ".md-over{position:absolute;background:repeating-linear-gradient(45deg,var(--accent) 0 6px,var(--ink) 6px 12px);opacity:.85}",
    ".md-pad{height:200px;border:2px dashed var(--paper-dim);border-radius:10px;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;margin:.4rem 0;position:relative;transition:background .2s}",
    ".md-pad.hit{background:color-mix(in srgb,var(--teal) 20%,transparent)}",
    ".md-track{position:relative;height:34px;border-bottom:1px solid var(--line);margin:.2rem 0}.md-track b{position:absolute;top:4px;width:26px;height:26px;border-radius:6px;background:var(--accent);transform:translateX(-50%)}",
    ".md-track span{position:absolute;left:0;top:8px;font-size:.72rem;color:var(--paper-dim)}"
  ].join("\n"));

  function ta(val, rows, on) { var t = h("textarea.lt-mono.md-ta", { spellcheck: "false", rows: rows || 8 }); t.value = val || ""; if (on) t.addEventListener("input", on); return t; }
  function code(txt) { var d = h("div.md-code"); d.textContent = txt || ""; return d; }
  function pick(list, on, label) { if (!list || list.length < 2) return null; return LT.field(label || "Example", LT.select(list.map(function (p, i) { return [i, p.name]; }), 0, function () { on(list[+this.value], +this.value); }, label || "Example")); }
  function logBox() { var b = h("div.md-log", { "aria-live": "polite" }); b.add = function (txt, cls) { b.appendChild(h("div" + (cls ? "." + cls : ""), { html: txt })); b.scrollTop = b.scrollHeight; }; b.clear = function () { b.innerHTML = ""; }; return b; }
  M.ta = ta; M.code = code; M.pick = pick; M.logBox = logBox;

  /* ===================== sorter: put each item in the right bucket ===================== */
  LT.register("sorter", function (el, cfg) {
    var buckets = cfg.buckets || ["A", "B"], items = cfg.items || [], score = h("div"), list = h("div.md-items"), done = {};
    function draw() {
      list.innerHTML = ""; var right = 0, n = 0;
      items.forEach(function (it, i) {
        var a = done[i], card = h("div.md-item" + (a == null ? "" : a === it.b ? ".good" : ".bad"));
        card.append(h("div", { html: it.t }));
        card.append(h("div.lt-acts", buckets.map(function (b, k) { var bt = LT.btn(b, function () { done[i] = k; draw(); }, a === k ? "primary" : ""); return bt; })));
        if (a != null) { n++; if (a === it.b) right++; card.append(h("div.md-why", { html: (a === it.b ? "<span class=\"lt-good\">Right.</span> " : "<span class=\"lt-badc\">Not quite: this one is " + esc(buckets[it.b]) + ".</span> ") + (it.why || "") })); }
        list.append(card);
      });
      score.innerHTML = ""; score.append(LT.stats([["Answered", n + " of " + items.length], ["Right", right]]));
    }
    el.append(score, list, h("div.lt-acts", LT.btn("Clear my answers", function () { done = {}; draw(); }), LT.btn("Show all answers", function () { items.forEach(function (it, i) { done[i] = it.b; }); draw(); })));
    draw();
  });

  /* ===================== order: put the steps in order ===================== */
  LT.register("order", function (el, cfg) {
    var sets = cfg.sets || [{ name: "Steps", steps: ["one", "two", "three"] }], set, cur, checked = false, seed = 7;
    var ol = h("ol.md-steps"), res = h("div"), note = h("div");
    function load(s) { set = s; seed++; var r = LT.rng(seed * 31 + s.steps.length); cur = LT.shuffle(s.steps.map(function (x, i) { return i; }), r); if (cur.every(function (v, i) { return v === i; })) cur.reverse(); checked = false; note.innerHTML = s.note ? "" : ""; draw(); }
    function mv(i, d) { var j = i + d; if (j < 0 || j >= cur.length) return; var t = cur[i]; cur[i] = cur[j]; cur[j] = t; checked = false; draw(); }
    function draw() {
      ol.innerHTML = ""; var right = 0;
      cur.forEach(function (k, i) {
        var ok = k === i; if (ok) right++;
        ol.append(h("li" + (checked ? ok ? ".good" : ".bad" : ""), h("b", String(i + 1)), h("span", { html: set.steps[k] }), LT.btn("▲", function () { mv(i, -1); }), LT.btn("▼", function () { mv(i, 1); })));
      });
      res.innerHTML = "";
      if (checked) res.append(LT.note(right === cur.length ? "<span class=\"lt-good\">All " + right + " steps are in the right order.</span>" + (set.why ? " " + set.why : "") : right + " of " + cur.length + " are in the right place. The red ones need to move."));
    }
    el.append(pick(sets, load, "Process"), LT.note("Use ▲ and ▼ to move a step, then check."), ol, h("div.lt-acts", LT.btn("Check order", function () { checked = true; draw(); }, "primary"), LT.btn("Show the answer", function () { cur = set.steps.map(function (x, i) { return i; }); checked = true; draw(); }), LT.btn("Shuffle again", function () { load(set); })), res);
    load(sets[0]);
  });

  /* ===================== predict: type the output, then check ===================== */
  function normOut(s) { return String(s || "").replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }).filter(function (l, i, a) { return l !== "" || (i > 0 && i < a.length - 1); }).join("\n").trim(); }
  M.normOut = normOut;
  LT.register("predict", function (el, cfg) {
    var items = cfg.items || [], it, box = code(""), ans = ta("", 4), res = h("div"), lang = cfg.lang || "Dart";
    function load(x) { it = x; box.textContent = x.code; ans.value = ""; res.innerHTML = ""; }
    function check(show) {
      res.innerHTML = "";
      var want = normOut(it.out), got = normOut(ans.value), ok = want.toLowerCase() === got.toLowerCase();
      if (!show && !got) { res.append(LT.note("Type what you think the program prints first (or the words <code>compile error</code>).")); return; }
      if (!show) res.append(LT.note(ok ? "<span class=\"lt-good\">Correct.</span>" : "<span class=\"lt-badc\">Not the same as the real output.</span> Compare the lines below."));
      var wl = want.split("\n"), gl = got.split("\n");
      res.append(LT.table(["Line", "Real output", show ? "" : "Yours"], wl.map(function (w, i) { return [i + 1, "<code>" + esc(w) + "</code>", show ? "" : "<code>" + esc(gl[i] || "") + "</code>" + (gl[i] === w ? " ✓" : "")]; }), { hi: function (i) { return !show && gl[i] !== wl[i]; } }));
      if (it.why) res.append(LT.note(it.why));
    }
    el.append(pick(items, load, "Snippet"), h("b", lang + " code"), box, LT.field("What does it print? One line per print", ans), h("div.lt-acts", LT.btn("Check", function () { check(false); }, "primary"), LT.btn("Show the answer", function () { check(true); })), res);
    if (items.length) load(items[0]); else el.append(LT.err());
  });

  /* ===================== hot reload vs hot restart ===================== */
  M.EDITS = [
    { id: "text", name: "Change the label text in build()", need: "reload", from: "'You have pushed the button this many times:'", to: "'Goals scored:'" },
    { id: "color", name: "Change the number's colour in build()", need: "reload", from: "Colors.indigo", to: "Colors.green" },
    { id: "init", name: "Change the field  int _count = 0  to 10", need: "restart", from: "int _count = 0;", to: "int _count = 10;" },
    { id: "main", name: "Change the title passed in main()", need: "restart", from: "runApp(const MyApp(title: 'My First App'))", to: "runApp(const MyApp(title: 'Ali, CS-24-101'))" },
    { id: "initState", name: "Change the message set in initState()", need: "restart", from: "_note = 'Started';", to: "_note = 'Welcome back';" },
    { id: "asset", name: "Add an image to assets in pubspec.yaml", need: "full", from: "assets: []", to: "assets: [images/logo.png]" }
  ];
  M.hotModel = function () {
    return { disk: {}, vm: {}, state: null, running: false, logo: false };
  };
  // apply an action to the model; returns lines describing what happened
  M.hotAction = function (m, act) {
    var out = [], E = M.EDITS;
    function fresh() { m.state = { count: m.vm.init ? 10 : 0, note: m.vm.initState ? "Welcome back" : "Started" }; m.title = m.vm.main ? "Ali, CS-24-101" : "My First App"; }
    if (act === "run" || act === "full") {
      m.vm = Object.assign({}, m.disk); m.running = true; m.logo = !!m.disk.asset; fresh();
      out.push("The app is built and installed again, and main() runs. All code changes are in, including pubspec.yaml and native files. State starts again: counter " + m.state.count + ".");
      return out;
    }
    if (!m.running) return ["The app is not running. Press flutter run first."];
    if (act === "tap") { m.state.count++; return ["You tapped +. setState() runs and the counter is now " + m.state.count + "."]; }
    if (act === "reload" || act === "restart") {
      var pend = E.filter(function (e) { return !!m.disk[e.id] !== !!m.vm[e.id]; });
      E.forEach(function (e) { if (e.need !== "full") m.vm[e.id] = m.disk[e.id]; });
      if (act === "restart") { fresh(); out.push("Hot restart: the new Dart code is loaded and main() runs again. All state is lost: counter " + m.state.count + "."); }
      else out.push("Hot reload: the changed Dart code is sent into the running VM and build() runs again. State is kept: counter still " + m.state.count + ".");
      if (!pend.length) out.push("There were no saved changes to send.");
      pend.forEach(function (e) {
        if (e.need === "full") out.push("Not applied: " + e.name.toLowerCase() + ". Assets, plugins and native files need a full restart (stop and run again).");
        else if (act === "reload" && e.need === "restart") out.push("Loaded but you will not see it yet: " + e.name.toLowerCase() + ". That code already ran when the app started, and hot reload does not run it again.");
        else out.push("Applied: " + e.name.toLowerCase() + ".");
      });
      return out;
    }
    return out;
  };
  M.hotView = function (m) { // what the phone shows
    if (!m.running) return null;
    return { title: m.title, label: m.vm.text ? "Goals scored:" : "You have pushed the button this many times:", color: m.vm.color ? "var(--teal)" : "var(--violet)", count: m.state.count, note: m.state.note, logo: m.logo };
  };
  LT.register("hot-reload", function (el) {
    var m = M.hotModel(), phone = h("div.md-phone"), log = logBox(), src = code(""), edits = h("div");
    function srcText() {
      var d = m.disk;
      return "// lib/main.dart (" + (Object.keys(d).some(function (k) { return d[k] && k !== "asset" && !!d[k] !== !!m.vm[k]; }) ? "saved, not yet in the app" : "same as the running app") + ")\n" +
        (d.main ? "void main() => runApp(const MyApp(title: 'Ali, CS-24-101'));" : "void main() => runApp(const MyApp(title: 'My First App'));") + "\n\nclass _CounterState extends State<Counter> {\n  " + (d.init ? "int _count = 10;" : "int _count = 0;") + "\n  String _note = '';\n\n  @override\n  void initState() {\n    super.initState();\n    " + (d.initState ? "_note = 'Welcome back';" : "_note = 'Started';") + "\n  }\n\n  @override\n  Widget build(BuildContext context) {\n    return Column(children: [\n      Text(" + (d.text ? "'Goals scored:'" : "'You have pushed the button this many times:'") + "),\n      Text('$_count', style: TextStyle(color: " + (d.color ? "Colors.green" : "Colors.indigo") + ", fontSize: 40)),\n      Text(_note),\n    ]);\n  }\n}\n\n# pubspec.yaml\nflutter:\n  " + (d.asset ? "assets: [images/logo.png]" : "assets: []");
    }
    function draw() {
      var v = M.hotView(m); phone.innerHTML = "";
      if (!v) phone.append(h("p.lt-note", "Not running. Press flutter run."));
      else phone.append(h("div.md-bar", v.title), v.logo ? h("div", { style: { textAlign: "center", fontSize: "1.6rem" } }, "⚽") : null, h("p", v.label), h("p", { style: { fontSize: "2.2rem", fontWeight: "700", color: v.color, margin: ".2rem 0", textAlign: "center" } }, String(v.count)), h("p.lt-note", "initState note: " + v.note), LT.btn("+  (FloatingActionButton)", function () { act("tap"); }, "primary"));
      src.textContent = srcText();
      edits.innerHTML = "";
      edits.append(h("b", "Edit the code (this saves the file):"), h("div.md-items", M.EDITS.map(function (e) {
        var lab = h("label", h("input", { type: "checkbox", checked: m.disk[e.id] ? true : null, onchange: function () { m.disk[e.id] = this.checked; draw(); } }), " " + e.name);
        return lab;
      })));
    }
    function act(a) { var lines = M.hotAction(m, a); log.add("<b>" + ({ run: "flutter run", tap: "tap +", reload: "r  (hot reload)", restart: "R  (hot restart)", full: "stop, then flutter run" })[a] + "</b>", "hd"); lines.forEach(function (l) { log.add(esc(l), /^Not|you will not/.test(l) ? "bad" : /^Applied/.test(l) ? "ok" : ""); }); draw(); }
    el.append(h("div.lt-acts", LT.btn("flutter run", function () { act("run"); }, "primary"), LT.btn("r  Hot reload", function () { act("reload"); }), LT.btn("R  Hot restart", function () { act("restart"); }), LT.btn("Stop and run again", function () { act("full"); })),
      h("div.lt-split", phone, edits), log, h("details", h("summary", "The code as it is saved now"), src));
    draw();
  });

  /* ===================== widget, element and render trees ===================== */
  var TREE_T = { MyApp: ["StatelessElement", null], Center: ["SingleChildRenderObjectElement", "RenderPositionedBox"], Padding: ["SingleChildRenderObjectElement", "RenderPadding"], Text: ["StatelessElement", "RenderParagraph"], SizedBox: ["SingleChildRenderObjectElement", "RenderConstrainedBox"], Container: ["StatelessElement", "RenderDecoratedBox"] };
  M.treeStep = function (old, nw, ids) { // old/nw: arrays of {type, props}; returns per position status
    var res = [], broken = false;
    nw.forEach(function (w, i) {
      var o = old[i], r = { type: w.type, props: w.props };
      if (!broken && o && o.type === w.type && (o.key || "") === (w.key || "")) {
        r.el = o.el; r.ro = o.ro; r.elS = "keep";
        r.roS = TREE_T[w.type][1] ? (JSON.stringify(o.props) === JSON.stringify(w.props) ? "keep" : "upd") : null;
      } else { broken = true; r.el = ++ids.e; r.ro = TREE_T[w.type][1] ? ++ids.r : null; r.elS = "new"; r.roS = r.ro ? "new" : null; }
      r.wid = ++ids.w; res.push(r);
    });
    return res;
  };
  LT.register("trees", function (el) {
    var ids = { w: 0, e: 0, r: 0 }, cur, cols = h("div.md-cols"), note = h("div"), src = code("");
    var base = function () { return [{ type: "MyApp", props: {} }, { type: "Center", props: {} }, { type: "Padding", props: { padding: 8 } }, { type: "Text", props: { data: "Hi" } }]; };
    var spec = base();
    function apply(nw, msg) { cur = M.treeStep(cur || [], nw, ids); spec = nw; draw(msg); }
    function fmtP(p) { return Object.keys(p).map(function (k) { return k + ": " + JSON.stringify(p[k]); }).join(", "); }
    function draw(msg) {
      cols.innerHTML = "";
      var c1 = h("div.md-col", h("h4", "Widget tree"), h("small", "new objects on every build")), c2 = h("div.md-col", h("h4", "Element tree"), h("small", "kept while type and key match")), c3 = h("div.md-col", h("h4", "Render tree"), h("small", "size, position, paint"));
      cur.forEach(function (r, i) {
        var pad = { style: { marginLeft: (i * 8) + "px" } };
        c1.append(h("div.md-node.new", pad, r.type + "(" + fmtP(r.props) + ")", h("small", "widget #" + r.wid)));
        c2.append(h("div.md-node." + r.elS, pad, TREE_T[r.type][0].replace("RenderObject", "RO"), h("small", "element #" + r.el + (r.elS === "keep" ? " (kept)" : " (created)"))));
        if (r.ro) c3.append(h("div.md-node." + r.roS, pad, TREE_T[r.type][1], h("small", "render #" + r.ro + (r.roS === "keep" ? " (untouched)" : r.roS === "upd" ? " (updated: " + (r.type === "Text" ? "layout and paint" : r.type === "Padding" ? "layout" : "layout") + ")" : " (created)"))));
      });
      cols.append(c1, c2, c3);
      note.innerHTML = ""; if (msg) note.append(LT.note(msg));
      src.textContent = spec.slice(1).map(function (w, i) { var p = w.props, s = w.type === "Text" ? "Text('" + p.data + "')" : w.type === "Padding" ? "Padding(padding: EdgeInsets.all(" + p.padding + "), child:" : w.type === "SizedBox" ? "SizedBox(width: 40, height: 40)" : w.type + "(child:"; return new Array(i + 2).join("  ") + s; }).join("\n");
    }
    function edit(fn, msg) { var nw = JSON.parse(JSON.stringify(spec)); fn(nw); apply(nw, msg); }
    el.append(h("div.lt-acts",
      LT.btn("build() with no change", function () { edit(function () {}, "Every widget is a new object, but every element is kept and no render object changes, so nothing is laid out or painted again."); }),
      LT.btn("Text 'Hi' → 'Hello'", function () { edit(function (t) { var x = t[t.length - 1]; if (x.type === "Text") x.props.data = x.props.data === "Hi" ? "Hello" : "Hi"; }, "Same widget types, so the elements are kept. Only RenderParagraph gets the new text and is laid out and painted again."); }),
      LT.btn("Padding 8 ↔ 16", function () { edit(function (t) { t[2].props.padding = t[2].props.padding === 8 ? 16 : 8; }, "RenderPadding is updated in place with the new padding and lays out its child again."); }),
      LT.btn("Text ↔ SizedBox", function () { edit(function (t) { var x = t[t.length - 1]; t[t.length - 1] = x.type === "Text" ? { type: "SizedBox", props: { w: 40 } } : { type: "Text", props: { data: "Hi" } }; }, "The type at this position changed, so Flutter cannot reuse the element. It unmounts the old element and render object and creates new ones for that subtree."); }),
      LT.btn("Start again", function () { cur = null; ids = { w: 0, e: 0, r: 0 }; apply(base(), "First build: everything is created."); })), note, cols, h("b", "build() returns"), src);
    apply(base(), "First build: everything is created. Press a button to rebuild with a change.");
  });

  /* ===================== widget tree builder ===================== */
  // slot kinds: "child" (one), "children" (many), named slots for Scaffold/AppBar, null = leaf
  M.WIDGETS = {
    Scaffold: { slots: ["appBar", "body", "floatingActionButton"], props: {} },
    AppBar: { slots: ["title"], props: { backgroundColor: "indigo" } },
    Center: { slots: ["child"], props: {} },
    Padding: { slots: ["child"], props: { padding: 16 } },
    Container: { slots: ["child"], props: { color: "amber", width: 0, height: 0 } },
    Card: { slots: ["child"], props: { elevation: 4 } },
    SizedBox: { slots: ["child"], props: { height: 12 } },
    Column: { slots: ["children"], props: {} },
    Row: { slots: ["children"], props: {} },
    ListView: { slots: ["children"], props: {} },
    Text: { slots: null, props: { text: "Hello", fontSize: 16 } },
    Icon: { slots: null, props: { icon: "favorite" } },
    CircleAvatar: { slots: ["child"], props: { radius: 30 } },
    ElevatedButton: { slots: ["child"], props: { onPressed: "() {}" } },
    ListTile: { slots: ["title"], props: {} }
  };
  var ICONS = { favorite: "♥", favorite_border: "♡", person: "👤", star: "★", shopping_cart: "🛒", sports_soccer: "⚽", add: "+", phone: "☎", email: "✉" };
  var COLORS = { indigo: "var(--violet)", amber: "var(--accent)", teal: "var(--teal)", red: "var(--rose)", grey: "var(--line)", white: "var(--paper)" };
  M.wNode = function (type, props, kids) { return { type: type, props: Object.assign({}, (M.WIDGETS[type] || { props: {} }).props, props || {}), kids: kids || [] }; };
  M.wAdd = function (parent, type) { // returns error text or null
    var d = M.WIDGETS[parent.type];
    if (!d.slots) return parent.type + " is a leaf widget: it has no child. Wrap it in a Row or Column if you need more.";
    if (d.slots[0] === "children") { parent.kids.push(M.wNode(type)); return null; }
    for (var i = 0; i < d.slots.length; i++) {
      var s = d.slots[i];
      if (parent.kids[i]) continue;
      if (parent.type === "Scaffold" && (s === "appBar") !== (type === "AppBar")) continue;
      while (parent.kids.length < i) parent.kids.push(null);
      parent.kids[i] = M.wNode(type); return null;
    }
    if (parent.type === "Scaffold") return type === "AppBar" ? "The Scaffold already has an appBar." : "The Scaffold's body and floatingActionButton are full. Put a Column in the body to hold more widgets.";
    return parent.type + " takes " + (d.slots.length === 1 ? "one " + d.slots[0] : "only " + d.slots.join(", ")) + ". To show several widgets, add a Column or Row first and put them inside it.";
  };
  function q(s) { return "'" + String(s).replace(/'/g, "\\'") + "'"; }
  M.wDart = function (n, ind) {
    ind = ind || ""; var d = M.WIDGETS[n.type], p = n.props, args = [], i2 = ind + "  ";
    if (n.type === "Text") return "Text(" + q(p.text) + (p.fontSize && p.fontSize !== 14 ? ", style: TextStyle(fontSize: " + p.fontSize + ")" : "") + ")";
    if (n.type === "Icon") return "Icon(Icons." + p.icon + ")";
    if (n.type === "Padding") args.push("padding: const EdgeInsets.all(" + p.padding + ")");
    if (n.type === "Container") { if (p.width) args.push("width: " + p.width); if (p.height) args.push("height: " + p.height); args.push("color: Colors." + p.color); }
    if (n.type === "Card") args.push("elevation: " + p.elevation);
    if (n.type === "SizedBox") { if (p.width) args.push("width: " + p.width); if (p.height) args.push("height: " + p.height); }
    if (n.type === "CircleAvatar") args.push("radius: " + p.radius);
    if (n.type === "AppBar") args.push("backgroundColor: Colors." + p.backgroundColor);
    if (n.type === "ElevatedButton") args.push("onPressed: " + p.onPressed);
    if (d.slots && d.slots[0] === "children") args.push("children: [" + (n.kids.length ? "\n" + n.kids.map(function (k) { return i2 + "  " + M.wDart(k, i2 + "  ") + ","; }).join("\n") + "\n" + i2 + "]" : "]"));
    else if (d.slots) n.kids.forEach(function (k, i) { if (k) args.push(d.slots[i] + ": " + M.wDart(k, i2)); });
    if (!args.length) return n.type + "()";
    return n.type + "(\n" + args.map(function (a) { return i2 + a + ","; }).join("\n") + "\n" + ind + ")";
  };
  function wPreview(n, sel, onSel, path) {
    if (!n) return null; path = path || "0";
    var p = n.props, st = {}, kids = n.kids.map(function (k, i) { return wPreview(k, sel, onSel, path + "." + i); }), e;
    switch (n.type) {
      case "Scaffold": e = h("div", { style: { display: "flex", flexDirection: "column", minHeight: "260px" } }, kids[0], h("div", { style: { flex: "1" } }, kids[1]), kids[2] ? h("div", { style: { alignSelf: "flex-end" } }, kids[2]) : null); break;
      case "AppBar": e = h("div.md-bar", { style: { background: COLORS[p.backgroundColor] || "var(--accent)" } }, kids[0]); break;
      case "Center": e = h("div", { style: { display: "flex", justifyContent: "center", alignItems: "center", minHeight: "40px", height: "100%" } }, kids); break;
      case "Padding": e = h("div", { style: { padding: p.padding / 2 + "px" } }, kids); break;
      case "Container": st = { background: COLORS[p.color] || "var(--accent)", color: "var(--ink)" }; if (p.width) st.width = p.width / 1.6 + "px"; if (p.height) st.height = p.height / 1.6 + "px"; e = h("div", { style: st }, kids); break;
      case "Card": e = h("div", { style: { border: "1px solid var(--line)", borderRadius: "8px", margin: "4px", boxShadow: "0 " + p.elevation / 2 + "px " + p.elevation + "px var(--line)" } }, kids); break;
      case "SizedBox": e = h("div", { style: { height: (p.height || 0) / 1.6 + "px", width: p.width ? p.width / 1.6 + "px" : "auto" } }, kids); break;
      case "Column": e = h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" } }, kids); break;
      case "Row": e = h("div", { style: { display: "flex", alignItems: "center", gap: "4px" } }, kids); break;
      case "ListView": e = h("div", { style: { maxHeight: "160px", overflowY: "auto" } }, kids); break;
      case "Text": e = h("span", { style: { fontSize: Math.max(9, p.fontSize * 0.8) + "px" } }, p.text); break;
      case "Icon": e = h("span", { style: { fontSize: "1.1rem" } }, ICONS[p.icon] || "□"); break;
      case "CircleAvatar": e = h("div", { style: { width: p.radius * 1.2 + "px", height: p.radius * 1.2 + "px", borderRadius: "50%", background: "var(--violet)", color: "var(--ink)", display: "flex", alignItems: "center", justifyContent: "center" } }, kids); break;
      case "ElevatedButton": e = h("div", { style: { border: "1px solid var(--accent)", borderRadius: "14px", padding: "2px 10px", color: "var(--accent)" } }, kids); break;
      case "ListTile": e = h("div", { style: { borderBottom: "1px solid var(--line)", padding: "4px 6px" } }, kids); break;
      default: e = h("div", kids);
    }
    e.style.outline = path === sel ? "2px dashed var(--accent)" : "";
    e.addEventListener("click", function (ev) { ev.stopPropagation(); onSel(path); });
    return e;
  }
  function wAt(root, path) { var n = root; path.split(".").slice(1).forEach(function (i) { n = n && n.kids[+i]; }); return n; }
  M.wAt = wAt;
  LT.register("widget-tree", function (el, cfg) {
    function build(spec) { if (!spec) return null; return M.wNode(spec[0], spec[1], (spec[2] || []).map(build)); }
    var presets = cfg.presets || [{ name: "Empty screen", tree: ["Scaffold", {}, [["AppBar", {}, [["Text", { text: "My App" }]]], ["Center", {}, []]]] }];
    var root, sel = "0", outline = h("div"), phone = h("div.md-phone"), dart = code(""), err = LT.err(), editor = h("div");
    var addSel = LT.select(Object.keys(M.WIDGETS).filter(function (k) { return k !== "Scaffold"; }), "Text", null, "Widget to add");
    function load(p) { root = build(p.tree); sel = "0"; err.textContent = ""; draw(); }
    function drawOutline(n, path, depth) {
      if (!n) return;
      var d = M.WIDGETS[n.type], par = path === "0" ? null : wAt(root, path.split(".").slice(0, -1).join(".")), slot = par ? M.WIDGETS[par.type].slots : null, idx = +path.split(".").pop();
      var lab = (slot ? (slot[0] === "children" ? "children[" + idx + "]" : slot[idx]) + ": " : "") + n.type;
      outline.append(h("div.md-node" + (path === sel ? ".sel" : ""), { style: { marginLeft: depth * 12 + "px", cursor: "pointer" }, onclick: function () { sel = path; draw(); } }, lab, h("small", d.slots ? (d.slots[0] === "children" ? "takes children: [ ]" : "takes " + d.slots.join(", ")) : "leaf: no child")));
      n.kids.forEach(function (k, i) { drawOutline(k, path + "." + i, depth + 1); });
    }
    function view() {
      outline.innerHTML = ""; drawOutline(root, "0", 0);
      phone.innerHTML = ""; phone.append(wPreview(root, sel, function (p) { sel = p; draw(); }));
      dart.textContent = "Widget build(BuildContext context) {\n  return " + M.wDart(root, "  ") + ";\n}";
    }
    function draw() {
      view(); editor.innerHTML = ""; var n = wAt(root, sel); if (!n) return;
      var keys = Object.keys(n.props).filter(function (k) { return k !== "onPressed"; });
      editor.append(h("b", "Selected: " + n.type), keys.length ? LT.row.apply(null, keys.map(function (k) {
        var v = n.props[k], inp = k === "color" || k === "backgroundColor" ? LT.select(Object.keys(COLORS), v, function () { n.props[k] = this.value; draw(); }, k) : k === "icon" ? LT.select(Object.keys(ICONS), v, function () { n.props[k] = this.value; draw(); }, k) : LT.input(v, { on: function () { n.props[k] = typeof v === "number" ? (+this.value || 0) : this.value; redraw(); }, label: k });
        return LT.field(k, inp);
      })) : LT.note("This widget has no settings here."));
    }
    function redraw() { view(); }
    el.append(pick(presets, load, "Start from"), h("div.lt-acts", LT.field("Add inside the selected widget", addSel), LT.btn("Add", function () { var n = wAt(root, sel); err.textContent = n ? M.wAdd(n, addSel.value) || "" : ""; draw(); }, "primary"),
      LT.btn("Delete selected", function () { if (sel === "0") { err.textContent = "The Scaffold is the screen itself; it stays."; return; } var pp = sel.split("."), i = +pp.pop(), par = wAt(root, pp.join(".")); if (par.type === "Scaffold") par.kids[i] = null; else par.kids.splice(i, 1); while (par.kids.length && par.kids[par.kids.length - 1] == null) par.kids.pop(); sel = pp.join("."); err.textContent = ""; draw(); })),
      err, editor, h("div.lt-split", h("div", h("b", "Widget tree (click to select)"), outline), h("div", h("b", "Preview"), phone)), h("b", "Dart code"), dart);
    load(presets[0]);
  });

  /* ===================== rebuild: setState vs Provider ===================== */
  M.STRATS = {
    screen: { name: "setState() in the screen", like: "screen", cart: "screen" },
    local: { name: "setState() in each LikeButton", like: "button", cart: "screen" },
    pwatch: { name: "Provider, watch() in the screen", like: "button", cart: "screen" },
    pconsumer: { name: "Provider, watch() only in the badge", like: "button", cart: "badge" }
  };
  // nodes of the demo screen
  M.RB_NODES = [["Screen", 0], ["AppBar", 1], ["Text('Shop')", 2, "c"], ["CartBadge", 2], ["ListView", 1], ["ProductTile(Laptop)", 2], ["LikeButton", 3], ["ProductTile(Mouse)", 2], ["LikeButton", 3], ["ProductTile(Bag)", 2], ["LikeButton", 3], ["Text('Free delivery')", 1, "c"]];
  M.rebuildSet = function (strat, ev, useConst, item) { // -> array of node indexes that run build()
    var S = M.STRATS[strat], scope = ev === "like" ? S.like : S.cart, out = [];
    if (scope === "button") { out.push(6 + item * 2); return out; }
    if (scope === "badge") { out.push(3); return out; }
    M.RB_NODES.forEach(function (n, i) { if (useConst && n[2] === "c") return; out.push(i); });
    return out;
  };
  LT.register("rebuild", function (el, cfg) {
    var strat = cfg.strat || "screen", useConst = false, counts = M.RB_NODES.map(function () { return 0; }), last = [], cart = 0, likes = [false, false, false];
    var tree = h("div"), info = h("div"), src = code("");
    var ss = LT.select(Object.keys(M.STRATS).filter(function (k) { return !cfg.only || cfg.only.indexOf(k) >= 0; }).map(function (k) { return [k, M.STRATS[k].name]; }), strat, function () { strat = this.value; reset(); }, "Where the state lives");
    var cc = h("label", h("input", { type: "checkbox", onchange: function () { useConst = this.checked; draw(); } }), " mark the two fixed Texts const");
    function reset() { counts = counts.map(function () { return 0; }); last = []; draw(); }
    function fire(ev, i) {
      if (ev === "like") likes[i] = !likes[i]; else cart++;
      last = M.rebuildSet(strat, ev, useConst, i); last.forEach(function (k) { counts[k]++; }); draw(ev, i);
    }
    function codeFor() {
      return {
        screen: "class _ShopScreenState extends State<ShopScreen> {\n  int cart = 0;\n  final liked = <bool>[false, false, false];\n\n  void like(int i) => setState(() => liked[i] = !liked[i]);\n  void add() => setState(() => cart++);\n  // build() returns the whole screen, so every setState rebuilds all of it\n}",
        local: "class _LikeButtonState extends State<LikeButton> {\n  bool liked = false; // ephemeral: only this button needs it\n  @override\n  Widget build(BuildContext context) => IconButton(\n    icon: Icon(liked ? Icons.favorite : Icons.favorite_border),\n    onPressed: () => setState(() => liked = !liked),\n  );\n}\n// the cart count is needed by the badge AND the tiles, so it was lifted\n// up into ShopScreen, and adding to the cart still rebuilds the whole screen",
        pwatch: "class CartModel extends ChangeNotifier {\n  int count = 0;\n  void add() { count++; notifyListeners(); }\n}\n\n// in ShopScreen.build():\nfinal cart = context.watch<CartModel>(); // the screen listens\n// so every notifyListeners() rebuilds the whole screen again",
        pconsumer: "// ShopScreen does not watch the model at all.\n// Only the badge listens:\nclass CartBadge extends StatelessWidget {\n  @override\n  Widget build(BuildContext context) {\n    final count = context.watch<CartModel>().count;\n    return Badge(label: Text('$count'), child: const Icon(Icons.shopping_cart));\n  }\n}\n\n// the tile's button only calls the model, it does not listen:\nonPressed: () => context.read<CartModel>().add(),"
      }[strat];
    }
    function draw(ev, i) {
      tree.innerHTML = "";
      M.RB_NODES.forEach(function (n, k) {
        var on = last.indexOf(k) >= 0, isC = useConst && n[2] === "c";
        var label = n[0] === "CartBadge" ? "CartBadge  🛒 " + cart : n[0] === "LikeButton" ? "LikeButton " + (likes[(k - 6) / 2] ? "♥" : "♡") : n[0];
        var row = h("div.md-node" + (on ? ".upd" : isC ? ".skip" : ""), { style: { marginLeft: n[1] * 14 + "px" } }, (isC ? "const " : "") + label, h("small", "build() ran " + counts[k] + " time" + (counts[k] === 1 ? "" : "s")));
        if (n[0].indexOf("ProductTile") === 0) { var idx = (k - 5) / 2; row.append(h("div.lt-acts", LT.btn("♥ like", function () { fire("like", idx); }), LT.btn("Add to cart", function () { fire("cart", idx); }))); }
        tree.append(row);
      });
      info.innerHTML = "";
      if (ev) info.append(LT.note("<b>" + last.length + " of " + M.RB_NODES.length + "</b> widgets ran build() for this " + (ev === "like" ? "like" : "add to cart") + ". " + (last.length === 1 ? "Only the widget that shows the changed data rebuilt." : last.length > 3 ? "The state lives high in the tree, so everything under it rebuilt." + (useConst ? " The const widgets were skipped: Flutter sees the same widget object and stops there." : " Tick const to see Flutter skip the fixed texts.") : "")));
      info.append(LT.stats([["Total build() calls", counts.reduce(function (a, b) { return a + b; }, 0)]]));
      src.textContent = codeFor();
    }
    el.append(LT.row(LT.field("Where the state lives", ss), cc), LT.note("Press the buttons on the tiles. Highlighted widgets ran build() for the last event."), info, tree, src, h("div.lt-acts", LT.btn("Reset counters", reset)));
    draw();
  });

  /* ===================== Row / Column layout (Flutter's flex rules) ===================== */
  M.flexLayout = function (o) { // o: {main, cross, size:"max"|"min", ma, ca, kids:[{k:"fixed"|"expanded"|"flexible"|"spacer", main, cross, flex}]}
    var kids = o.kids, alloc = 0, flex = 0, sizes = [];
    kids.forEach(function (c) { if (c.k === "fixed") alloc += c.main; else flex += (c.flex || 1); });
    var free = Math.max(0, o.main - alloc), per = flex ? free / flex : 0, used = 0;
    kids.forEach(function (c, i) {
      var s = c.k === "fixed" ? c.main : c.k === "flexible" ? Math.min(c.main, per * (c.flex || 1)) : per * (c.flex || 1);
      sizes[i] = s; used += s;
    });
    var actual = o.size === "min" && !kids.some(function (c) { return c.k === "expanded" || c.k === "spacer"; }) ? Math.min(used, o.main) : o.main;
    var overflow = Math.max(0, used - actual), rem = Math.max(0, actual - used), n = kids.length, lead = 0, betw = 0;
    switch (o.ma) {
      case "end": lead = rem; break;
      case "center": lead = rem / 2; break;
      case "spaceBetween": betw = n > 1 ? rem / (n - 1) : 0; break;
      case "spaceAround": betw = n ? rem / n : 0; lead = betw / 2; break;
      case "spaceEvenly": betw = rem / (n + 1); lead = betw; break;
    }
    var pos = lead, boxes = kids.map(function (c, i) {
      var cs = o.ca === "stretch" ? o.cross : Math.min(c.cross || 40, o.cross), cp = o.ca === "end" ? o.cross - cs : o.ca === "center" ? (o.cross - cs) / 2 : 0;
      var b = { m: pos, ms: sizes[i], c: cp, cs: cs }; pos += sizes[i] + betw; return b;
    });
    return { boxes: boxes, actual: actual, used: used, overflow: overflow, free: free, per: per, rem: rem };
  };
  LT.register("layout", function (el, cfg) {
    var presets = cfg.presets || [{ name: "Row", dir: "row", ma: "start", kids: [{ k: "fixed", main: 80, l: "A" }, { k: "fixed", main: 80, l: "B" }] }];
    var st, stage = h("div.md-stage"), info = h("div"), list = h("div"), dart = code("");
    var sDir = LT.select(["row", "column"], "row", function () { st.dir = this.value; draw(); }, "Widget");
    var sMa = LT.select(["start", "end", "center", "spaceBetween", "spaceAround", "spaceEvenly"], "start", function () { st.ma = this.value; draw(); }, "mainAxisAlignment");
    var sCa = LT.select(["start", "end", "center", "stretch"], "center", function () { st.ca = this.value; draw(); }, "crossAxisAlignment");
    var sSz = LT.select(["max", "min"], "max", function () { st.size = this.value; draw(); }, "mainAxisSize");
    var wS = LT.slider("Parent's main-axis size", 160, 600, 10, 360, function (v) { st.main = v; draw(); }, function (v) { return v + " px"; });
    function load(p) { st = { dir: p.dir || "row", ma: p.ma || "start", ca: p.ca || "center", size: p.size || "max", main: p.main || 360, cross: p.cross || 80, kids: JSON.parse(JSON.stringify(p.kids)) }; sDir.value = st.dir; sMa.value = st.ma; sCa.value = st.ca; sSz.value = st.size; wS.set(st.main); drawList(); draw(); }
    function drawList() {
      list.innerHTML = "";
      st.kids.forEach(function (c, i) {
        var kk = LT.select([["fixed", "fixed size"], ["expanded", "Expanded"], ["flexible", "Flexible"], ["spacer", "Spacer"]], c.k, function () { c.k = this.value; if (!c.flex) c.flex = 1; drawList(); draw(); }, "Kind of child " + (i + 1));
        var mi = LT.input(c.main || 0, { type: "number", min: 0, max: 900, on: function () { c.main = Math.max(0, +this.value || 0); draw(); }, label: "size" });
        var fi = LT.input(c.flex || 1, { type: "number", min: 1, max: 9, on: function () { c.flex = Math.max(1, Math.min(9, +this.value || 1)); draw(); }, label: "flex" });
        list.append(h("div.lt-row", h("b", c.l || String(i + 1)), kk, c.k === "fixed" || c.k === "flexible" ? LT.field(c.k === "flexible" ? "wants" : "size", mi) : null, c.k !== "fixed" ? LT.field("flex", fi) : null, LT.btn("✕", function () { st.kids.splice(i, 1); drawList(); draw(); })));
      });
    }
    function draw() {
      var r = M.flexLayout({ main: st.main, cross: st.cross, size: st.size, ma: st.ma, ca: st.ca, kids: st.kids }), row = st.dir === "row";
      var sc = Math.min(1, 320 / Math.max(st.main, r.used)), W = st.main * sc, C = st.cross * sc;
      stage.innerHTML = ""; stage.style.width = (row ? Math.max(W, r.used * sc) : C + 40) + "px"; stage.style.height = (row ? C : Math.max(W, r.used * sc)) + "px"; stage.style.maxWidth = "100%";
      stage.append(h("div", { style: { position: "absolute", left: 0, top: 0, width: (row ? r.actual : st.cross) * sc + "px", height: (row ? st.cross : r.actual) * sc + "px", border: "1.5px solid var(--accent)", boxSizing: "border-box" } }));
      r.boxes.forEach(function (b, i) {
        var c = st.kids[i], s = { left: (row ? b.m : b.c) * sc + "px", top: (row ? b.c : b.m) * sc + "px", width: Math.max(1, (row ? b.ms : b.cs) * sc) + "px", height: Math.max(1, (row ? b.cs : b.ms) * sc) + "px" };
        stage.append(h("div.md-kid" + (c.k === "fixed" ? "" : ".flex"), { style: s, title: (c.l || i + 1) + ": " + LT.fmt(b.ms, 1) + " px" }, c.k === "spacer" ? "" : (c.l || String(i + 1))));
      });
      if (r.overflow) stage.append(h("div.md-over", { style: row ? { left: r.actual * sc - 8 + "px", top: 0, width: "8px", height: C + "px" } : { top: r.actual * sc - 8 + "px", left: 0, height: "8px", width: st.cross * sc + "px" } }));
      info.innerHTML = "";
      info.append(LT.stats([["Fixed children use", LT.fmt(st.kids.filter(function (c) { return c.k === "fixed"; }).reduce(function (a, c) { return a + c.main; }, 0), 1) + " px"], ["Free space for flex", LT.fmt(r.free, 1) + " px"], ["Space per flex", LT.fmt(r.per, 1) + " px"], ["Leftover", LT.fmt(r.rem, 1) + " px"]]));
      info.append(LT.table(["Child", "Kind", "Main size"], st.kids.map(function (c, i) { return [c.l || i + 1, c.k === "fixed" ? "fixed" : c.k + " (flex " + (c.flex || 1) + ")", LT.fmt(r.boxes[i].ms, 1) + " px" + (c.k === "flexible" && r.boxes[i].ms < c.main ? " (squeezed below " + c.main + ")" : "")]; })));
      if (r.overflow) info.append(h("p.lt-errmsg", "A RenderFlex overflowed by " + LT.fmt(r.overflow, 1) + " pixels on the " + (row ? "right" : "bottom") + ". Debug builds paint yellow and black stripes there. Make a child Expanded or Flexible, or let it scroll."));
      dart.textContent = (row ? "Row" : "Column") + "(\n" + (st.size === "min" ? "  mainAxisSize: MainAxisSize.min,\n" : "") + "  mainAxisAlignment: MainAxisAlignment." + st.ma + ",\n  crossAxisAlignment: CrossAxisAlignment." + st.ca + ",\n  children: [\n" + st.kids.map(function (c) {
        var box = row ? "SizedBox(width: " + c.main + ", child: Box('" + (c.l || "") + "'))" : "SizedBox(height: " + c.main + ", child: Box('" + (c.l || "") + "'))";
        return "    " + (c.k === "fixed" ? box : c.k === "spacer" ? "Spacer(" + (c.flex > 1 ? "flex: " + c.flex : "") + ")" : (c.k === "expanded" ? "Expanded(" : "Flexible(") + (c.flex > 1 ? "flex: " + c.flex + ", " : "") + "child: " + (c.k === "flexible" ? box : "Box('" + (c.l || "") + "')") + ")") + ",";
      }).join("\n") + "\n  ],\n)";
    }
    el.append(pick(presets, load, "Example"), LT.row(LT.field("Widget", sDir), LT.field("mainAxisAlignment", sMa), LT.field("crossAxisAlignment", sCa), LT.field("mainAxisSize", sSz)), wS, list,
      h("div.lt-acts", LT.btn("Add a child", function () { st.kids.push({ k: "fixed", main: 60, l: String.fromCharCode(65 + st.kids.length) }); drawList(); draw(); })), stage, info, dart);
    load(presets[0]);
  });

  /* ===================== constraints go down, sizes go up ===================== */
  M.CONS = {
    tight: { name: "Container straight under the screen", steps: [["Screen (runApp)", "the whole screen", "360 × 640"], ["Container(width: 120, height: 60)", "w = 360, h = 640 (tight)", "360 × 640"]], ok: true, msg: "The screen gives its child a tight constraint: exactly 360 × 640. The Container asks for 120 × 60 but must obey, so it fills the screen. Wrap it in Center to give it room to choose." },
    center: { name: "Center loosens the constraint", steps: [["Screen (runApp)", "the whole screen", "360 × 640"], ["Center", "w = 360, h = 640 (tight)", "360 × 640"], ["Container(width: 120, height: 60)", "0 ≤ w ≤ 360, 0 ≤ h ≤ 640 (loose)", "120 × 60"]], ok: true, msg: "Center fills the screen but passes a loose constraint down. The Container picks 120 × 60, and Center places it at offset (120, 290)." },
    lvcol: { name: "ListView inside a Column", steps: [["Scaffold body", "w = 360, h = 640", "360 × 640"], ["Column", "0 ≤ w ≤ 360, 0 ≤ h ≤ 640", "?"], ["Text('Teams')", "0 ≤ w ≤ 360, 0 ≤ h ≤ ∞", "100 × 20"], ["ListView", "0 ≤ w ≤ 360, 0 ≤ h ≤ ∞ (unbounded)", "error"]], ok: false, msg: "Vertical viewport was given unbounded height. A Column lets non-flex children be as tall as they like, but a ListView wants to fill the height it is given. Neither side sets a limit." },
    lvexp: { name: "Expanded fixes it", steps: [["Scaffold body", "w = 360, h = 640", "360 × 640"], ["Column", "0 ≤ w ≤ 360, 0 ≤ h ≤ 640", "360 × 640"], ["Text('Teams')", "0 ≤ w ≤ 360, 0 ≤ h ≤ ∞", "100 × 20"], ["Expanded → ListView", "w = 360, h = 620 (tight: what is left)", "360 × 620"]], ok: true, msg: "The Column lays out the Text first, then gives the Expanded child exactly the 620 px that is left. The ListView scrolls inside that height." },
    lvbox: { name: "SizedBox(height: 300) also fixes it", steps: [["Column", "0 ≤ w ≤ 360, 0 ≤ h ≤ 640", "360 × 320"], ["Text('Teams')", "0 ≤ w ≤ 360, 0 ≤ h ≤ ∞", "100 × 20"], ["SizedBox(height: 300)", "0 ≤ w ≤ 360, 0 ≤ h ≤ ∞", "360 × 300"], ["ListView", "0 ≤ w ≤ 360, h = 300 (tight)", "360 × 300"]], ok: true, msg: "A fixed height also gives the ListView a limit. Use it when the list should not take all the remaining space." },
    rowtext: { name: "Long Text inside a Row", steps: [["Row", "w = 360, 0 ≤ h ≤ 640", "360 × 20"], ["Icon", "0 ≤ w ≤ ∞, 0 ≤ h ≤ 640", "24 × 24"], ["Text('A very long team name ...')", "0 ≤ w ≤ ∞ (unbounded)", "396 × 20"]], ok: false, msg: "A RenderFlex overflowed by 60 pixels on the right. A Row lets non-flex children be as wide as they like, so the Text stays on one line. Wrap it in Expanded (or Flexible) so it gets 336 px and wraps or ends with ..." },
    rowexp: { name: "Expanded Text in a Row", steps: [["Row", "w = 360, 0 ≤ h ≤ 640", "360 × 40"], ["Icon", "0 ≤ w ≤ ∞, 0 ≤ h ≤ 640", "24 × 24"], ["Expanded → Text(...)", "w = 336 (tight)", "336 × 40 (two lines)"]], ok: true, msg: "Now the Row decides the Text's width: what is left after the icon. The Text wraps onto a second line inside it." },
    lvexpcol: { name: "Expanded in a Column inside a ListView", steps: [["ListView", "w = 360, h = 640", "360 × 640"], ["Column", "w = 360, 0 ≤ h ≤ ∞ (unbounded)", "?"], ["Expanded → Container", "cannot share infinite space", "error"]], ok: false, msg: "RenderFlex children have non-zero flex but incoming height constraints are unbounded. Inside a scrolling list there is no fixed height to share out, so Expanded has nothing to fill. Remove Expanded or give the Column a fixed height." },
    nested: { name: "SizedBox inside a smaller SizedBox", steps: [["SizedBox(width: 200, height: 100)", "0 ≤ w ≤ 360, 0 ≤ h ≤ 640", "200 × 100"], ["SizedBox(width: 300, height: 50)", "w = 200, h = 100 (tight)", "200 × 100"]], ok: true, msg: "A child cannot be bigger than its parent allows. The inner box wants 300 × 50 but receives a tight 200 × 100, so that is its size." }
  };
  LT.register("constraints", function (el, cfg) {
    var keys = cfg.scenarios || Object.keys(M.CONS), sc, view = h("div"), msg = h("div");
    var pl = LT.player({ frames: 1, ms: 900, render: function (i) { render(i); } });
    function frames() { var n = sc.steps.length; return n * 2; }
    function render(i) {
      var n = sc.steps.length, down = Math.min(i, n - 1), upFrom = i - n; view.innerHTML = "";
      sc.steps.forEach(function (s, k) {
        var showDown = k <= down, showUp = upFrom >= 0 && k >= n - 1 - upFrom, err = s[2] === "error" || s[2] === "?";
        view.append(h("div.md-node" + (k === down && upFrom < 0 ? ".upd" : showUp ? (err ? ".new" : ".keep") : ""), { style: { marginLeft: k * 14 + "px" } }, s[0],
          h("small", showDown ? "↓ gets: " + s[1] : "…"), h("small", showUp ? "↑ " + (s[2] === "error" ? "cannot pick a size" : s[2] === "?" ? "cannot finish: its child failed" : "size: " + s[2]) : "")));
      });
      msg.innerHTML = "";
      if (i === frames() - 1) msg.append(h(sc.ok ? "p.lt-note" : "p.lt-errmsg", { html: (sc.ok ? "" : "Error: ") + esc(sc.msg) }));
      else msg.append(LT.note(upFrom < 0 ? "Constraints go down: each parent tells its child the smallest and largest size it may have." : "Sizes go up: each child reports the size it picked, and the parent places it."));
    }
    function load(k) { sc = M.CONS[k]; pl.reset(frames()); }
    el.append(LT.field("Situation", LT.select(keys.map(function (k) { return [k, M.CONS[k].name]; }), keys[0], function () { load(this.value); }, "Situation")), pl.el, view, msg);
    load(keys[0]);
  });

  /* ===================== gestures and the arena ===================== */
  M.G = { SLOP: 18, PAN_SLOP: 36, DT: 300, DT_SLOP: 100, LP: 500, MIN_FLING: 50, FLICK: 300 };
  function vel(samples, axis) { // px per second over the last 100 ms
    if (samples.length < 2) return 0;
    var last = samples[samples.length - 1], win = samples.filter(function (s) { return s.t >= last.t - 100; });
    if (win.length < 2) win = samples.slice(-2);
    var a = win[0], dt = last.t - a.t; if (dt <= 0) return 0;
    if (axis === "x") return (last.x - a.x) / dt * 1000; if (axis === "y") return (last.y - a.y) / dt * 1000;
    return Math.hypot(last.x - a.x, last.y - a.y) / dt * 1000;
  }
  M.arena = function (ev, rec) { // ev: [{t, type:"down"|"move"|"up", x, y}]; rec: {tap, double, long, hdrag, vdrag, pan}
    var all = [], from = 0, guard = 0;
    while (from < ev.length && guard++ < 20) {
      var part = ev.slice(from), base = part[0].t, r = arenaOne(part.map(function (e) { return { t: e.t - base, type: e.type, x: e.x, y: e.y }; }), rec);
      if (all.length && r.log.length) all.push({ t: Math.round(base), txt: "A new pointer down starts a new arena.", cb: false });
      r.log.forEach(function (x) { x.t = Math.round(x.t + base); all.push(x); });
      var nx = -1; for (var k = from + r.used + 1; k < ev.length; k++) if (ev[k].type === "down") { nx = k; break; }
      if (nx < 0) break; from = nx;
    }
    return all;
  };
  function arenaOne(ev, rec) {
    var G = M.G, log = [], i = 0, used = ev.length - 1;
    function L(t, txt, cb) { log.push({ t: Math.round(t), txt: txt, cb: !!cb }); }
    function R() { return { log: log, used: used }; }
    if (!ev.length || ev[0].type !== "down") return R();
    var d0 = ev[0], names = [];
    if (rec.tap) names.push("tap"); if (rec.double) names.push("double tap"); if (rec.long) names.push("long press"); if (rec.hdrag) names.push("horizontal drag"); if (rec.vdrag) names.push("vertical drag"); if (rec.pan) names.push("pan");
    if (!names.length) { L(0, "No recognizers are listening, so nothing happens."); return R(); }
    L(0, "Pointer down. Recognizers enter the arena: " + names.join(", ") + ".");
    var tapAlive = rec.tap || rec.double || rec.long, drags = ["hdrag", "vdrag", "pan"].filter(function (k) { return rec[k]; }), win = null, winT = 0, samples = [{ t: 0, x: d0.x, y: d0.y }], up = null;
    var LBL = { hdrag: "horizontal drag", vdrag: "vertical drag", pan: "pan" };
    if (names.length === 1 && drags.length === 1) { win = drags[0]; L(0, "The " + LBL[win] + " recognizer is the only one in the arena, so it wins at once."); L(0, win === "hdrag" ? "onHorizontalDragStart" : win === "vdrag" ? "onVerticalDragStart" : "onPanStart", true); }
    for (i = 1; i < ev.length; i++) {
      var e = ev[i];
      if (!win && tapAlive && rec.long && e.t >= G.LP) { win = "long"; winT = G.LP; L(G.LP, "The finger stayed still for 500 ms: long press wins, the others are rejected."); L(G.LP, "onLongPress", true); }
      samples.push({ t: e.t, x: e.x, y: e.y });
      var dx = e.x - d0.x, dy = e.y - d0.y, dist = Math.hypot(dx, dy);
      if (e.type === "move" && !win) {
        var cand = [];
        if (rec.hdrag && Math.abs(dx) > G.SLOP) cand.push(["hdrag", Math.abs(dx)]);
        if (rec.vdrag && Math.abs(dy) > G.SLOP) cand.push(["vdrag", Math.abs(dy)]);
        if (rec.pan && dist > G.PAN_SLOP) cand.push(["pan", dist]);
        if (tapAlive && dist > G.SLOP) { tapAlive = false; L(e.t, "The finger moved more than 18 px (the touch slop), so tap" + (rec.double ? ", double tap" : "") + (rec.long ? ", long press" : "") + " give up."); }
        if (cand.length) { cand.sort(function (a, b) { return b[1] - a[1]; }); win = cand[0][0]; winT = e.t; L(e.t, "The " + LBL[win] + " recognizer passed its slop and claims the win" + (names.length > 1 ? "; the others are rejected." : ".")); }
        else if (!tapAlive && drags.length === 1) { win = drags[0]; winT = e.t; L(e.t, "Only the " + LBL[win] + " recognizer is left in the arena, so it wins by default."); }
        if (win && win !== "long") L(e.t, win === "hdrag" ? "onHorizontalDragStart" : win === "vdrag" ? "onVerticalDragStart" : "onPanStart", true);
      }
      if (e.type === "up") { up = e; used = i; break; }
    }
    if (!up) return R();
    if (win === "long") { L(up.t, "onLongPressUp", true); return R(); }
    if (win) {
      var ax = win === "hdrag" ? "x" : win === "vdrag" ? "y" : "xy", total = win === "hdrag" ? up.x - d0.x : win === "vdrag" ? up.y - d0.y : Math.hypot(up.x - d0.x, up.y - d0.y);
      var v = vel(samples, ax), fling = Math.abs(v) >= G.MIN_FLING && Math.abs(total) >= G.SLOP; if (!fling) v = 0;
      var nm = win === "hdrag" ? "onHorizontalDragEnd" : win === "vdrag" ? "onVerticalDragEnd" : "onPanEnd";
      L(up.t, nm + "  (primaryVelocity " + Math.round(v) + " px/s" + (fling ? "" : ", too slow to count as a fling, so it is reported as 0") + ")", true);
      if (win === "hdrag") L(up.t, v > G.FLICK ? "Your code: v > 300, so it is a flick to the right." : v < -G.FLICK ? "Your code: v < -300, so it is a flick to the left." : "Your code: |v| is 300 or less, so it is a slow drag, not a flick.");
      return R();
    }
    if (!tapAlive) { L(up.t, "Pointer up. Every recognizer gave up, so no callback runs."); return R(); }
    // tap family, finger lifted without moving
    var next = null; for (var j = i + 1; j < ev.length; j++) if (ev[j].type === "down") { next = j; break; }
    if (rec.double) {
      var n2 = next != null ? ev[next] : null;
      if (n2 && n2.t - up.t <= G.DT && Math.hypot(n2.x - d0.x, n2.y - d0.y) <= G.DT_SLOP) {
        var up2 = null; for (j = next + 1; j < ev.length; j++) if (ev[j].type === "up") { up2 = ev[j]; break; }
        L(n2.t, "A second pointer down came " + Math.round(n2.t - up.t) + " ms after the first tap (within 300 ms).");
        if (up2) { used = ev.indexOf(up2); L(up2.t, "Double tap wins" + (rec.tap ? "; tap is rejected, so onTap never runs." : "."), false); L(up2.t, "onDoubleTap", true); }
        return R();
      }
      L(up.t, "Pointer up after " + Math.round(up.t) + " ms. The double tap recognizer holds the arena and waits up to 300 ms for a second tap.");
      if (rec.tap) { L(up.t + G.DT, "No second tap came, so double tap gives up and tap wins."); L(up.t + G.DT, "onTap", true); }
      else L(up.t + G.DT, "No second tap came. Double tap gives up and nothing else is listening.");
      return R();
    }
    if (rec.tap) { L(up.t, "Pointer up without moving: tap wins" + (rec.long ? " (released before 500 ms, so long press gives up)." : ".")); L(up.t, "onTap", true); }
    else L(up.t, "Pointer up before 500 ms: long press gives up, and nothing else is listening.");
    return R();
  }
  M.GSIM = {
    tap: function () { return [{ t: 0, type: "down", x: 150, y: 100 }, { t: 90, type: "up", x: 150, y: 100 }]; },
    double: function () { return [{ t: 0, type: "down", x: 150, y: 100 }, { t: 80, type: "up", x: 150, y: 100 }, { t: 190, type: "down", x: 154, y: 102 }, { t: 260, type: "up", x: 154, y: 102 }]; },
    long: function () { return [{ t: 0, type: "down", x: 150, y: 100 }, { t: 300, type: "move", x: 153, y: 101 }, { t: 900, type: "up", x: 153, y: 101 }]; },
    wobble: function () { return [{ t: 0, type: "down", x: 150, y: 100 }, { t: 40, type: "move", x: 158, y: 104 }, { t: 100, type: "up", x: 160, y: 105 }]; },
    flickL: function () { var e = [{ t: 0, type: "down", x: 240, y: 100 }]; for (var k = 1; k <= 6; k++) e.push({ t: k * 16, type: "move", x: 240 - k * 25, y: 100 + k }); e.push({ t: 100, type: "up", x: 90, y: 106 }); return e; },
    slowR: function () { var e = [{ t: 0, type: "down", x: 60, y: 100 }]; for (var k = 1; k <= 20; k++) e.push({ t: k * 50, type: "move", x: 60 + k * 8, y: 100 }); e.push({ t: 1010, type: "up", x: 220, y: 100 }); return e; },
    scroll: function () { var e = [{ t: 0, type: "down", x: 150, y: 160 }]; for (var k = 1; k <= 8; k++) e.push({ t: k * 16, type: "move", x: 150 + k, y: 160 - k * 9 }); e.push({ t: 140, type: "up", x: 158, y: 88 }); return e; }
  };
  var GSIM_LBL = { tap: "Tap", double: "Double tap", long: "Long press", wobble: "Tap with a small wobble", flickL: "Fast flick left", slowR: "Slow drag right", scroll: "Swipe up (scroll)" };
  LT.register("gestures", function (el, cfg) {
    var rec = Object.assign({ tap: true, double: true, long: true, hdrag: false, vdrag: false, pan: false }, cfg.rec || {});
    var log = logBox(), pad = h("div.md-pad", { tabindex: "0", "aria-label": "Gesture pad" }, cfg.padText || "Tap, double tap, hold or flick here"), coll = [], t0 = 0, wait = null;
    var REC = [["tap", "onTap"], ["double", "onDoubleTap"], ["long", "onLongPress"], ["hdrag", "onHorizontalDrag..."], ["vdrag", "onVerticalDrag..."], ["pan", "onPan..."]];
    var boxes = h("div.lt-row", REC.map(function (r) { return h("label", h("input", { type: "checkbox", checked: rec[r[0]] ? true : null, onchange: function () { rec[r[0]] = this.checked; } }), " " + r[1]); }));
    function show(title, evs) {
      log.add(esc(title), "hd");
      M.arena(evs, rec).forEach(function (x) { log.add("<span class=\"dim\">" + x.t + " ms</span>  " + (x.cb ? "<b class=\"lt-good\">" + esc(x.txt) + "</b>" : esc(x.txt))); });
      pad.classList.add("hit"); setTimeout(function () { pad.classList.remove("hit"); }, 250);
    }
    function pt(e) { var r = pad.getBoundingClientRect(); return { x: (e.clientX || 0) - r.left, y: (e.clientY || 0) - r.top }; }
    function finish() { wait = null; if (coll.length) show("Your gesture", coll); coll = []; }
    pad.addEventListener("pointerdown", function (e) { if (wait) { clearTimeout(wait); wait = null; } if (!coll.length) t0 = e.timeStamp || Date.now(); var p = pt(e); coll.push({ t: (e.timeStamp || Date.now()) - t0, type: "down", x: p.x, y: p.y }); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
    pad.addEventListener("pointermove", function (e) { if (!coll.length || coll[coll.length - 1].type === "up") return; var p = pt(e); coll.push({ t: (e.timeStamp || Date.now()) - t0, type: "move", x: p.x, y: p.y }); });
    pad.addEventListener("pointerup", function (e) { if (!coll.length) return; var p = pt(e); coll.push({ t: (e.timeStamp || Date.now()) - t0, type: "up", x: p.x, y: p.y }); wait = setTimeout(finish, rec.double ? 330 : 30); });
    var sims = cfg.sims || Object.keys(M.GSIM);
    el.append(h("b", "GestureDetector callbacks that are set:"), boxes, pad, h("div.lt-acts", sims.map(function (k) { return LT.btn(GSIM_LBL[k], function () { show("Simulated: " + GSIM_LBL[k].toLowerCase(), M.GSIM[k]()); }); })), log, h("div.lt-acts", LT.btn("Clear log", function () { log.clear(); })));
  });

  /* ===================== curves ===================== */
  function cubic(a, b, c, d) {
    function ev(p1, p2, m) { return 3 * p1 * (1 - m) * (1 - m) * m + 3 * p2 * (1 - m) * m * m + m * m * m; }
    return function (t) { if (t <= 0) return 0; if (t >= 1) return 1; var lo = 0, hi = 1; for (var k = 0; k < 60; k++) { var mid = (lo + hi) / 2, x = ev(a, c, mid); if (Math.abs(t - x) < 1e-7) return ev(b, d, mid); if (x < t) lo = mid; else hi = mid; } return ev(b, d, (lo + hi) / 2); };
  }
  function bounce(t) { if (t < 1 / 2.75) return 7.5625 * t * t; if (t < 2 / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + 0.75; } if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + 0.9375; } t -= 2.625 / 2.75; return 7.5625 * t * t + 0.984375; }
  M.CURVES = {
    linear: function (t) { return t; },
    easeIn: cubic(0.42, 0, 1, 1), easeOut: cubic(0, 0, 0.58, 1), easeInOut: cubic(0.42, 0, 0.58, 1), ease: cubic(0.25, 0.1, 0.25, 1),
    fastOutSlowIn: cubic(0.4, 0, 0.2, 1), decelerate: function (t) { t = 1 - t; return 1 - t * t; },
    bounceIn: function (t) { return 1 - bounce(1 - t); }, bounceOut: bounce,
    elasticIn: function (t) { var s = 0.1; t = t - 1; return -Math.pow(2, 10 * t) * Math.sin((t - s) * 2 * Math.PI / 0.4); },
    elasticOut: function (t) { var s = 0.1; return Math.pow(2, -10 * t) * Math.sin((t - s) * 2 * Math.PI / 0.4) + 1; }
  };
  M.curve = function (name, t) { t = LT.clamp(t, 0, 1); if (t === 0 || t === 1) return t; return M.CURVES[name](t); };
  LT.register("curves", function (el, cfg) {
    var chosen = (cfg.curves || ["linear", "bounceOut", "elasticIn"]).slice(0, 3), dur = cfg.ms || 1000, chartBox = h("div.lt-svgbox"), tracks = h("div"), info = h("div"), dart = code(""), timer = null, b0 = cfg.begin == null ? 100 : cfg.begin, b1 = cfg.end == null ? 200 : cfg.end;
    var sels = [0, 1, 2].map(function (k) { return LT.select([["", "(none)"]].concat(Object.keys(M.CURVES)), chosen[k] || "", function () { chosen[k] = this.value; draw(0); }, "Curve " + (k + 1)); });
    var tS = LT.slider("Time t", 0, 1, 0.01, 0, function (v) { stop(); draw(v); }, function (v) { return v.toFixed(2); });
    var dS = LT.select([["500", "500 ms"], ["1000", "1000 ms"], ["2000", "2000 ms"]], String(dur), function () { dur = +this.value; }, "Duration");
    function list() { return chosen.filter(Boolean); }
    function draw(t) {
      var L = list(), pts = function (n) { var a = []; for (var k = 0; k <= 100; k++) a.push([k / 100, M.curve(n, k / 100)]); return a; };
      chartBox.innerHTML = ""; chartBox.append(LT.chart(L.map(function (n, k) { return { name: n, pts: pts(n), cls: "s" + k }; }).concat([{ pts: [[t, -0.4], [t, 1.3]], cls: "s3" }]), { xl: "time (0 to 1)", yl: "progress", yr: [-0.4, 1.3], h: 220, label: "Curves: progress against time" }));
      tracks.innerHTML = "";
      L.forEach(function (n) { var y = M.curve(n, t); tracks.append(h("div.md-track", h("span", n), h("b", { style: { left: "calc(" + (10 + y * 80) + "%)" } }))); });
      info.innerHTML = ""; info.append(LT.table(["Curve", "Progress at t = " + t.toFixed(2), "Tween " + b0 + " → " + b1], L.map(function (n) { var y = M.curve(n, t); return [n, y.toFixed(3), LT.fmt(b0 + (b1 - b0) * y, 1) + (y > 1 || y < 0 ? " <span class=\"lt-badc\">(outside the range)</span>" : "")]; })));
      dart.textContent = "AnimatedContainer(\n  duration: const Duration(milliseconds: " + dur + "),\n  curve: Curves." + (L[0] || "linear") + ",\n  width: _big ? " + b1 + " : " + b0 + ",\n  height: _big ? " + b1 + " : " + b0 + ",\n  color: Colors.indigo,\n)";
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function play() { stop(); var start = Date.now(); timer = setInterval(function () { var t = Math.min(1, (Date.now() - start) / dur); tS.set(t); draw(t); if (t >= 1) stop(); }, 30); }
    el.append(LT.row(LT.field("Curve 1", sels[0]), LT.field("Curve 2", sels[1]), LT.field("Curve 3", sels[2]), LT.field("Duration", dS)), h("div.lt-acts", LT.btn("Play", play, "primary"), LT.btn("Stop", stop)), tS, tracks, chartBox, info, dart);
    draw(0);
  });

  /* ===================== AnimationController ===================== */
  LT.register("controller", function (el, cfg) {
    var dur = cfg.ms || 500, b0 = cfg.begin == null ? 1 : cfg.begin, b1 = cfg.end == null ? 1.4 : cfg.end, curveN = cfg.curve || "easeInOut";
    var st = { v: 0, status: "dismissed", dir: 0, mode: "", disposed: false, gone: false }, timer = null, last = 0, log = logBox(), view = h("div"), num = h("div", { style: { fontSize: "2.4rem", fontWeight: "700", textAlign: "center", height: "4.5rem", lineHeight: "4.5rem", transition: "none" } }, "3");
    function setStatus(s) { if (s !== st.status) { st.status = s; log.add("status listener: AnimationStatus." + s, "dim"); } }
    function tick() {
      var now = Date.now(), dt = (now - last) / dur; last = now;
      st.v += st.dir * dt;
      if (st.v >= 1) { st.v = 1; if (st.mode === "repeatRev") { st.dir = -1; setStatus("reverse"); } else if (st.mode === "repeat") { st.v = 0; } else { halt(); setStatus("completed"); } }
      if (st.v <= 0 && st.dir < 0) { st.v = 0; if (st.mode === "repeatRev") { st.dir = 1; setStatus("forward"); } else { halt(); setStatus("dismissed"); } }
      draw();
    }
    function run(dir, mode) { st.dir = dir; st.mode = mode; last = Date.now(); if (!timer) timer = setInterval(tick, 30); }
    function halt() { if (timer) { clearInterval(timer); timer = null; } st.dir = 0; }
    function call(name, fn) {
      if (st.gone) { log.add("The screen is closed; this State no longer exists.", "bad"); return; }
      if (st.disposed) { log.add("AnimationController." + name + "() called after AnimationController.dispose(). Methods must not be used after dispose.", "bad"); return; }
      log.add("_controller." + name + "()", "hd"); fn(); draw();
    }
    var ops = [
      ["forward", function () { setStatus("forward"); run(1, ""); }],
      ["reverse", function () { setStatus("reverse"); run(-1, ""); }],
      ["repeat(reverse: true)", function () { setStatus(st.v >= 1 ? "reverse" : "forward"); run(st.v >= 1 ? -1 : 1, "repeatRev"); }],
      ["repeat", function () { setStatus("forward"); run(1, "repeat"); }],
      ["stop", function () { halt(); log.add("The value stays at " + st.v.toFixed(2) + "; the status does not change.", "dim"); }],
      ["reset", function () { halt(); st.v = 0; setStatus("dismissed"); }],
      ["dispose", function () { halt(); st.disposed = true; log.add("The Ticker is released. Nothing more will run.", "ok"); }]
    ];
    function draw() {
      var y = M.curve(curveN, st.v), sc = b0 + (b1 - b0) * y;
      num.style.transform = "scale(" + sc.toFixed(3) + ")";
      view.innerHTML = ""; view.append(LT.stats([["controller.value", st.v.toFixed(3)], ["after Curves." + curveN, y.toFixed(3)], ["Tween " + b0 + " → " + b1, sc.toFixed(3)], ["status", st.status], ["Ticker", timer ? "ticking" : st.disposed ? "disposed" : "idle"]]));
    }
    el.append(LT.note("<code>AnimationController(duration: " + dur + " ms)</code> → <code>CurvedAnimation(curve: Curves." + curveN + ")</code> → <code>Tween&lt;double&gt;(begin: " + b0 + ", end: " + b1 + ")</code> → <code>ScaleTransition</code>"),
      h("div.lt-acts", ops.map(function (o) { return LT.btn(o[0].indexOf("(") > 0 ? o[0] : o[0] + "()", function () { call(o[0].replace(/\(.*$/, ""), o[1]); }); })),
      num, view,
      h("div.lt-acts", LT.btn("Close the screen (State.dispose)", function () {
        if (st.gone) return; st.gone = true;
        if (timer && !st.disposed) { halt(); log.add("_CountdownState was disposed with an active Ticker. The State created a Ticker through SingleTickerProviderStateMixin, but it was still running when dispose() was called. Call _controller.dispose() before super.dispose().", "bad"); }
        else if (!st.disposed) log.add("The State is gone, but the controller was never disposed. Its listeners and the State stay in memory: a leak each time the screen opens.", "bad");
        else log.add("Clean exit: the controller was disposed first.", "ok");
      }), LT.btn("Open the screen again", function () { halt(); st = { v: 0, status: "dismissed", dir: 0, mode: "", disposed: false, gone: false }; log.add("A new State and a new controller are created in initState().", "hd"); draw(); })), log);
    draw();
  });

})();
