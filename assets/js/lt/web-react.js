/* web-react.js: Web Engineering tabs for React (JSX, rendering, props, state, effects, router, context).
   Original code for amjad26.github.io. Shares helpers and CSS with web.js. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  var W = LT.web = LT.web || {};
  LT.css("web", [
    ".wb-ta{width:100%;min-height:9rem;font-family:var(--mono);font-size:.8rem}",
    ".wb-tree{font-family:var(--mono);font-size:.8rem;line-height:1.55;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;overflow-x:auto;margin:.4rem 0 .6rem}",
    ".wb-tree div{white-space:nowrap}.wb-tree .on{background:color-mix(in srgb,var(--teal) 30%,transparent);border-radius:4px}",
    ".wb-tree .lm{color:var(--violet);font-weight:700}.wb-tree .hd{color:var(--accent);font-weight:700}.wb-tree .dim{color:var(--paper-dim)}",
    ".wb-warn{margin:.2rem 0;padding-left:1.1rem;font-size:.86rem}.wb-warn li{margin:.15rem 0}",
    ".wb-grid{display:grid;gap:3px;margin:.4rem 0 .6rem;font-size:.74rem;font-family:var(--mono)}",
    ".wb-grid>div{border:1.5px solid var(--line);border-radius:5px;padding:.25rem;min-height:1.8rem;overflow:hidden;background:var(--code-bg,var(--ink))}",
    ".wb-grid>div.th{border-color:var(--accent);font-weight:700}.wb-grid>div.sp{background:color-mix(in srgb,var(--violet) 22%,transparent);border-color:var(--violet)}.wb-grid>div.gap{border-style:dashed;color:var(--rose)}",
    ".wb-stage{position:relative;border:1px dashed var(--paper-dim);border-radius:8px;padding:10px;margin:.4rem 0 .6rem;background:var(--code-bg,var(--ink));overflow:auto}",
    ".wb-box{border:2px solid var(--line);border-radius:6px;padding:.35rem .5rem;font-family:var(--mono);font-size:.78rem;background:color-mix(in srgb,var(--paper-dim) 12%,var(--code-bg,var(--ink)))}",
    ".wb-box.sel{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,var(--code-bg,var(--ink)))}",
    ".wb-bm{display:inline-block;font-family:var(--mono);font-size:.72rem;text-align:center;max-width:100%}",
    ".wb-bm>div{padding:var(--p);border:1px dashed var(--paper-dim)}",
    ".wb-bm .m{background:color-mix(in srgb,var(--rose) 16%,transparent)}.wb-bm .b{background:color-mix(in srgb,var(--paper) 40%,transparent);border:0}",
    ".wb-bm .p{background:color-mix(in srgb,var(--teal) 25%,var(--code-bg,var(--ink)))}.wb-bm .c{background:color-mix(in srgb,var(--accent) 35%,var(--code-bg,var(--ink)));padding:.6rem .3rem;border:0;color:var(--paper)}",
    ".wb-bm span{display:block;font-size:.65rem;color:var(--paper-dim);text-align:left}",
    ".wb-flex{border:1px dashed var(--paper-dim);border-radius:8px;padding:6px;min-height:150px;background:var(--code-bg,var(--ink));margin:.4rem 0;overflow:auto}",
    ".wb-flex>div{border:2px solid var(--teal);border-radius:6px;padding:.4rem .5rem;font-family:var(--mono);font-size:.78rem;background:color-mix(in srgb,var(--teal) 18%,var(--ink));cursor:pointer;min-width:1.6rem}",
    ".wb-flex>div.sel{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 28%,var(--ink))}",
    ".wb-code{font-family:var(--mono);font-size:.8rem;white-space:pre-wrap;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;margin:.4rem 0}",
    ".wb-lanes{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:.5rem;margin:.5rem 0}",
    ".wb-lane{border:1px solid var(--line);border-radius:8px;padding:.35rem .45rem;min-height:4.2rem;background:var(--code-bg,var(--ink))}",
    ".wb-lane>b{display:block;font-size:.72rem;color:var(--paper-dim);margin-bottom:.25rem}",
    ".wb-chip{display:block;font-family:var(--mono);font-size:.74rem;border:1.5px solid var(--accent);border-radius:6px;padding:.12rem .35rem;margin:.15rem 0;background:color-mix(in srgb,var(--accent) 12%,transparent)}",
    ".wb-chip.t{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 12%,transparent)}.wb-chip.v{border-color:var(--violet);background:color-mix(in srgb,var(--violet) 12%,transparent)}.wb-chip.r{border-color:var(--rose);background:color-mix(in srgb,var(--rose) 12%,transparent)}",
    ".wb-nest{border:2px solid var(--line);border-radius:10px;padding:.5rem .6rem .7rem;margin-top:.4rem;cursor:pointer;transition:border-color .2s,background .2s}",
    ".wb-nest.hit{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}",
    ".wb-nest>span{font-family:var(--mono);font-size:.78rem}",
    ".wb-tbl td.y{color:var(--teal)}.wb-tbl td.n{color:var(--rose)}",
    ".wb-node{display:inline-block;font-family:var(--mono);font-size:.76rem;border:1.5px solid var(--line);border-radius:7px;padding:.2rem .45rem;margin:.15rem;background:var(--code-bg,var(--ink));transition:border-color .3s,background .3s}",
    ".wb-node.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)}.wb-node.ok{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 20%,transparent)}.wb-node.dim{opacity:.5}.wb-node.bad{border-color:var(--rose)}",
    ".wb-kids{margin-left:1.1rem;border-left:1px dashed var(--line);padding-left:.4rem}",
    ".wb-log{font-family:var(--mono);font-size:.78rem;max-height:14rem;overflow:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin:.4rem 0}",
    ".wb-log div{border-bottom:1px dotted var(--line);padding:.1rem 0}.wb-log .ok{color:var(--teal)}.wb-log .bad{color:var(--rose)}.wb-log .dim{color:var(--paper-dim)}",
    ".wb-pad{touch-action:none}"
  ].join("\n"));

  /* tiny shared helpers */
  function ta(val, rows, on) { var t = h("textarea.lt-mono.wb-ta", { spellcheck: "false", rows: rows || 8 }); t.value = val || ""; if (on) t.addEventListener("input", on); return t; }
  function presetBar(list, pick) { // list: [{name,...}] -> select
    if (!list || list.length < 2) return null;
    return LT.field("Example", LT.select(list.map(function (p, i) { return [i, p.name]; }), 0, function () { pick(list[+this.value]); }, "Example"));
  }
  function code(txt) { return h("div.wb-code", txt); }
  W.ta = ta; W.presetBar = presetBar;


  /* ===================== JSX checker and createElement view ===================== */
  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  var HTMLTAGS = "a abbr article aside audio b blockquote body br button canvas caption code col dd details div dl dt em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html i iframe img input label legend li link main mark meta nav ol optgroup option p pre progress section select small span strong sub summary sup table tbody td textarea tfoot th thead time tr u ul video svg path circle".split(" ");
  function cleanText(raw) { // JSX whitespace rule, as Babel applies it
    var lines = raw.split(/\r\n|\n|\r/), last = -1, out = "";
    lines.forEach(function (l, i) { if (/[^ \t]/.test(l)) last = i; });
    lines.forEach(function (l, i) { var t = l.replace(/\t/g, " "); if (i) t = t.replace(/^ +/, ""); if (i < lines.length - 1) t = t.replace(/ +$/, ""); if (t) { if (i !== last) t += " "; out += t; } });
    return out;
  }
  W.jsx = function (src) {
    var s = src.trim().replace(/^return\s*/, "").replace(/;\s*$/, ""), i = 0, warn = [];
    if (s[0] === "(" && s[s.length - 1] === ")") s = s.slice(1, -1).trim();
    if (/<!--/.test(s)) throw new Error("HTML comments <!-- --> are not allowed in JSX. Write {/* comment */} instead.");
    function ws() { while (i < s.length && /\s/.test(s[i])) i++; }
    function brace() { var d = 0, st = i; for (; i < s.length; i++) { if (s[i] === "{") d++; else if (s[i] === "}") { d--; if (d === 0) { i++; return s.slice(st + 1, i - 1); } } } throw new Error("A { has no matching }."); }
    function el() {
      if (s[i] !== "<") throw new Error("Expected a tag starting with <");
      i++;
      if (s[i] === ">") { i++; return { tag: "", props: [], kids: kids("") }; }
      var m = /^[A-Za-z][\w.-]*/.exec(s.slice(i)); if (!m) throw new Error("A tag name is missing after < near: " + s.slice(i - 1, i + 15));
      var tag = m[0]; i += tag.length;
      var props = [];
      for (;;) {
        ws();
        if (s.slice(i, i + 2) === "/>") { i += 2; return { tag: tag, props: props, kids: [] }; }
        if (s[i] === ">") { i++; break; }
        if (s[i] === "{") { props.push({ spread: brace() }); continue; }
        var a = /^[A-Za-z_:][\w:.-]*/.exec(s.slice(i)); if (!a) throw new Error("Could not read the attributes of <" + tag + ">. Is a quote or > missing?");
        var name = a[0]; i += name.length; ws();
        var val = { t: "bool" };
        if (s[i] === "=") { i++; ws(); if (s[i] === "\"" || s[i] === "'") { var q = s[i], e = s.indexOf(q, i + 1); if (e < 0) throw new Error("An attribute value has no closing quote."); val = { t: "str", v: s.slice(i + 1, e) }; i = e + 1; } else if (s[i] === "{") val = { t: "expr", v: brace() }; else throw new Error("The value of " + name + " must be in quotes or { }."); }
        props.push({ name: name, val: val });
      }
      if (VOID[tag]) throw new Error("<" + tag + "> is an empty element: close it as <" + tag + " />.");
      return { tag: tag, props: props, kids: kids(tag) };
    }
    function kids(tag) {
      var out = [];
      while (i < s.length) {
        if (s.slice(i, i + 2) === "</") {
          var e = s.indexOf(">", i); if (e < 0) throw new Error("A closing tag has no >."); var name = s.slice(i + 2, e).trim(); i = e + 1;
          if (name !== tag) throw new Error(tag ? "<" + tag + "> is closed with </" + name + ">. Tags must close in the right order." : "A fragment <> must be closed with </>.");
          return out;
        }
        if (s[i] === "<") { out.push(el()); continue; }
        if (s[i] === "{") { var ex = brace(); if (!/^\s*\/\*[\s\S]*\*\/\s*$/.test(ex)) out.push({ expr: ex }); continue; }
        var st = i; while (i < s.length && s[i] !== "<" && s[i] !== "{") i++;
        var txt = cleanText(s.slice(st, i));
        if (txt) out.push({ text: txt });
      }
      throw new Error("<" + (tag || "") + "> is never closed.");
    }
    ws(); var root = el(); ws();
    if (i < s.length) throw new Error("Only one parent element may be returned. Wrap the siblings in a <div> or a fragment <> ... </>.");
    (function chk(n) {
      if (n.tag == null) return;
      n.props.forEach(function (p) {
        if (!p.name) return;
        if (p.name === "class") warn.push("<" + n.tag + ">: write className, not class.");
        if (p.name === "for") warn.push("<" + n.tag + ">: write htmlFor, not for.");
        if (/^on[a-z]+$/.test(p.name)) warn.push("<" + n.tag + ">: events are camelCase, so " + p.name + " should be on" + p.name[2].toUpperCase() + p.name.slice(3) + ".");
        if (p.name === "style" && p.val.t === "str") warn.push("<" + n.tag + ">: style must be an object, for example style={{ fontSize: \"13px\" }}.");
        if (/^on[A-Z]/.test(p.name) && p.val.t === "expr" && /\)\s*$/.test(p.val.v) && !/=>/.test(p.val.v)) warn.push("<" + n.tag + ">: " + p.name + "={" + p.val.v + "} calls the function during render. Pass it without (), or wrap it: () => " + p.val.v + ".");
      });
      if (n.tag && /^[a-z]/.test(n.tag) && HTMLTAGS.indexOf(n.tag) < 0) warn.push("<" + n.tag + "> is not an HTML tag. If it is your component, its name must start with a capital letter.");
      (n.kids || []).forEach(chk);
    })(root);
    function ce(n, d) {
      if (n.text != null) return JSON.stringify(n.text);
      if (n.expr != null) return n.expr.trim();
      var pad = "\n" + "  ".repeat(d + 1);
      var tag = n.tag === "" ? "React.Fragment" : /^[a-z]/.test(n.tag) ? JSON.stringify(n.tag) : n.tag;
      var ps = n.props.map(function (p) { if (p.spread) return p.spread.trim(); var v = p.val.t === "str" ? JSON.stringify(p.val.v) : p.val.t === "bool" ? "true" : p.val.v.trim(); return (/^[A-Za-z_$][\w$]*$/.test(p.name) ? p.name : JSON.stringify(p.name)) + ": " + v; });
      var args = [tag, ps.length ? "{ " + ps.join(", ") + " }" : "null"].concat(n.kids.map(function (k) { return ce(k, d + 1); }));
      return "React.createElement(" + (n.kids.length ? pad + args.join("," + pad) + "\n" + "  ".repeat(d) + ")" : args.join(", ") + ")");
    }
    return { warn: warn, js: ce(root, 0), root: root };
  };
  LT.register("jsx-check", function (el, cfg) {
    var pres = cfg.presets || [{ name: "Example", jsx: "<div className=\"card\">\n  <h2>{name}</h2>\n</div>" }];
    var t = ta("", 9, run), out = h("div"), js = h("div.wb-code");
    function run() {
      out.innerHTML = ""; js.textContent = "";
      var r; try { r = W.jsx(t.value); } catch (e) { out.append(h("p.lt-errmsg", e.message)); return; }
      if (r.warn.length) out.append(h("ul.wb-warn", r.warn.map(function (w) { return h("li.lt-badc", w); })));
      else out.append(h("p.lt-good", "This JSX follows the rules."));
      js.textContent = r.js;
    }
    el.append(presetBar(pres, function (p) { t.value = p.jsx; run(); }), LT.field("JSX (what a component returns)", t), out, h("b", "What Vite turns it into"), js);
    t.value = pres[0].jsx; run();
  });

  /* ===================== render and diff (declarative updates) ===================== */
  function vd(tag, props) { return { tag: tag, props: props || {}, kids: [].slice.call(arguments, 2).filter(function (k) { return k != null && k !== false; }).map(function (k) { return typeof k === "object" ? k : { text: String(k) }; }) }; }
  W.diff = function (a, b, path, ops) {
    ops = ops || []; path = path || "";
    if (!a) { ops.push("Create " + (b.text != null ? "text \"" + b.text + "\"" : "<" + b.tag + ">") + " at " + (path || "root")); return ops; }
    if (!b) { ops.push("Remove " + (a.text != null ? "text \"" + a.text + "\"" : "<" + a.tag + ">") + " at " + path); return ops; }
    if (a.text != null || b.text != null) { if (a.text !== b.text) ops.push(a.text != null && b.text != null ? "Change text at " + path + " from \"" + a.text + "\" to \"" + b.text + "\"" : "Replace node at " + path); return ops; }
    if (a.tag !== b.tag) { ops.push("Replace <" + a.tag + "> with <" + b.tag + "> at " + path + " (whole subtree rebuilt)"); return ops; }
    Object.keys(Object.assign({}, a.props, b.props)).forEach(function (k) { if (a.props[k] !== b.props[k]) ops.push("Set " + k + "=\"" + (b.props[k] == null ? "" : b.props[k]) + "\" on <" + b.tag + "> at " + (path || "root")); });
    for (var i = 0; i < Math.max(a.kids.length, b.kids.length); i++) W.diff(a.kids[i], b.kids[i], (path ? path + " > " : "") + ((b.kids[i] || a.kids[i]).tag || "text") + "[" + i + "]", ops);
    return ops;
  };
  function countNodes(n) { return n.text != null ? 1 : 1 + n.kids.reduce(function (s, k) { return s + countNodes(k); }, 0); }
  var SCENES = {
    counter: { name: "Counter (Task 5)", init: { count: 0 }, acts: [["+1", function (s) { return { count: s.count + 1 }; }], ["−1", function (s) { return { count: s.count - 1 }; }], ["Reset", function () { return { count: 0 }; }]],
      render: function (s) { return vd("div", { className: "counter" }, vd("h1", null, "Count: " + s.count), s.count < 0 ? vd("p", { className: "warn" }, "Below zero!") : null, vd("button", null, "+1"), vd("button", null, "−1"), vd("button", null, "Reset")); } },
    welcome: { name: "Login card (conditional)", init: { on: false, name: "Ayesha" }, acts: [["Log in / out", function (s) { return { on: !s.on, name: s.name }; }], ["Change name", function (s) { return { on: s.on, name: s.name === "Ayesha" ? "Bilal" : "Ayesha" }; }]],
      render: function (s) { return vd("div", { className: "card" }, vd("h2", null, s.on ? "Welcome, " + s.name : "Please log in"), s.on ? vd("ul", null, vd("li", null, "Profile"), vd("li", null, "Courses")) : vd("p", null, "You are a guest."), vd("button", null, s.on ? "Logout" : "Login")); } }
  };
  function vtree(n, d) { if (n.text != null) return "  ".repeat(d) + "\"" + n.text + "\"\n"; var p = Object.keys(n.props).map(function (k) { return " " + k + "=\"" + n.props[k] + "\""; }).join(""); return "  ".repeat(d) + "<" + n.tag + p + ">\n" + n.kids.map(function (k) { return vtree(k, d + 1); }).join(""); }
  LT.register("render-diff", function (el, cfg) {
    var sc = SCENES[cfg.scene] || SCENES.counter, st = sc.init, old = sc.render(st), shadow = JSON.parse(JSON.stringify(st)), stale = false;
    var tree = h("div.wb-code"), ops = h("div"), stats = h("div");
    function show(list, total) {
      tree.textContent = vtree(old, 0);
      ops.innerHTML = ""; stats.innerHTML = "";
      if (list) {
        ops.append(list.length ? h("ol.wb-warn", list.map(function (o) { return h("li", o); })) : h("p.lt-note", "Nothing changed, so React touches no DOM node."));
        stats.append(LT.stats([["DOM changes by React", list.length], ["Nodes rebuilt by innerHTML", total]]));
      }
    }
    var acts = h("div.lt-acts", sc.acts.map(function (a) {
      return LT.btn(a[0], function () { st = a[1](st); shadow = JSON.parse(JSON.stringify(st)); var nw = sc.render(st), list = W.diff(old, nw); old = nw; stale = false; show(list, countNodes(nw)); note.innerHTML = "The setter stored new state, React called the component again, compared the new virtual tree with the old one and changed only what differs."; });
    }));
    if (cfg.scene !== "welcome") acts.appendChild(LT.btn("count++ (wrong)", function () { shadow.count++; stale = true; note.innerHTML = "<span class=\"lt-badc\">The variable is now " + shadow.count + ", but React was not told, so nothing re-renders and the screen still shows " + st.count + ".</span> Always use the setter."; ops.innerHTML = ""; stats.innerHTML = ""; }));
    var note = h("p.lt-explain");
    el.append(acts, note, h("div.lt-split", h("div", h("b", "Virtual DOM now"), tree), h("div", h("b", "What React changes in the real DOM"), stats, ops)));
    show(null);
  });

  /* ===================== props flow (lifting state up) ===================== */
  LT.register("props-flow", function (el, cfg) {
    var products = cfg.products || [{ id: 1, name: "Laptop", price: 1000 }, { id: 2, name: "Mouse", price: 25 }, { id: 3, name: "Bag", price: 40 }];
    var rating = cfg.scene === "rating", cart = [], stars = 0, timer = null;
    var treeBox = h("div"), log = h("div.wb-log"), nodes = {};
    function node(id, label, props) { var n = h("span.wb-node", { html: "<b>" + label + "</b>" + (props ? " <small>" + props + "</small>" : "") }); nodes[id] = n; return n; }
    function draw() {
      treeBox.innerHTML = ""; nodes = {};
      if (rating) {
        treeBox.append(node("app", "App", "state: rating = " + stars), h("div.wb-kids", node("rate", "StarRating", "props: value=" + stars + ", onRate"), h("div.wb-kids", [1, 2, 3, 4, 5].map(function (k) { return h("span", node("s" + k, k <= stars ? "★" : "☆"), " "); })), node("show", "RatingText", "props: value=" + stars)));
        [1, 2, 3, 4, 5].forEach(function (k) { nodes["s" + k].style.cursor = "pointer"; nodes["s" + k].addEventListener("click", function () { act(k); }); });
      } else {
        var total = cart.reduce(function (s, p) { return s + p.price; }, 0);
        treeBox.append(node("app", "App", "state: cart = [" + cart.map(function (p) { return p.name; }).join(", ") + "]"),
          h("div.wb-kids", node("list", "ProductList", "props: products, onAdd"), h("div.wb-kids", products.map(function (p) { var n = node("p" + p.id, "ProductCard", p.name + " $" + p.price); var b = LT.btn("Add", function () { act(p); }); return h("div", n, b); })),
            node("cart", "Cart", "props: items (" + cart.length + "), total $" + total)));
      }
    }
    function play(steps) {
      if (timer) clearTimeout(timer); log.innerHTML = ""; var k = 0;
      (function step() {
        Object.keys(nodes).forEach(function (id) { nodes[id].classList.remove("on", "ok"); });
        if (k >= steps.length) return;
        var s = steps[k++]; s.ids.forEach(function (id) { if (nodes[id]) nodes[id].classList.add(s.cls || "on"); });
        log.appendChild(h("div" + (s.cls === "ok" ? ".ok" : ""), k + ". " + s.msg));
        timer = setTimeout(step, 650);
      })();
    }
    function act(x) {
      if (rating) {
        stars = x; draw();
        play([{ ids: ["s" + x], msg: "The user clicks star " + x + ". The star calls the onRate prop: onRate(" + x + ")." }, { ids: ["rate"], msg: "onRate came from App, so the call reaches App's function (child to parent)." },
          { ids: ["app"], msg: "App runs setRating(" + x + "). Only App owns this state." }, { ids: ["rate", "show"], cls: "ok", msg: "App re-renders and passes value=" + x + " down to both children (parent to child)." }]);
      } else {
        cart = cart.concat([x]); draw();
        play([{ ids: ["p" + x.id], msg: "ProductCard (" + x.name + ") calls its onAdd prop with the product." }, { ids: ["list"], msg: "ProductList only passed onAdd through. It does not own the cart." },
          { ids: ["app"], msg: "App runs setCart([...cart, product]): a new array with " + cart.length + " item(s)." },
          { ids: ["cart"], cls: "ok", msg: "App re-renders. Cart gets the new items prop and shows the new total. The siblings talked only through their parent." }]);
      }
    }
    el.append(h("p.lt-note", rating ? "Click a star. Watch the value go up to App and come back down as props." : "Press Add on a product. Watch the call go up and the new cart come down."), h("div.lt-split", treeBox, log),
      h("div.lt-acts", LT.btn("Reset", function () { cart = []; stars = 0; draw(); log.innerHTML = ""; })));
    draw();
  });

  /* ===================== immutable updates ===================== */
  LT.register("immutable", function (el, cfg) {
    var start = cfg.items || [{ id: 1, name: "Pen", qty: 1 }, { id: 2, name: "Book", qty: 2 }];
    var state = start.map(function (x) { return Object.assign({}, x); }), shown = JSON.stringify(state), nid = 10;
    var OPS = [
      ["Add (spread)", "setCart([...cart, newItem])", function (c) { return c.concat([{ id: nid++, name: "Item" + nid, qty: 1 }]); }],
      ["Remove first (filter)", "setCart(cart.filter(i => i.id !== id))", function (c) { var id = c.length ? c[0].id : -1; return c.filter(function (i) { return i.id !== id; }); }],
      ["qty + 1 on first (map)", "setCart(cart.map(i => i.id === id ? { ...i, qty: i.qty + 1 } : i))", function (c) { var id = c.length ? c[0].id : -1; return c.map(function (i) { return i.id === id ? Object.assign({}, i, { qty: i.qty + 1 }) : i; }); }],
      ["push (wrong)", "cart.push(newItem); setCart(cart)", function (c) { c.push({ id: nid++, name: "Item" + nid, qty: 1 }); return c; }],
      ["qty++ in place (wrong)", "cart[0].qty++; setCart(cart)", function (c) { if (c[0]) c[0].qty++; return c; }],
      ["splice (wrong)", "cart.splice(0, 1); setCart(cart)", function (c) { c.splice(0, 1); return c; }]];
    var out = h("div"), screen = h("div.wb-code"), codeBox = h("div.wb-code");
    function render() { screen.textContent = "On screen:\n" + JSON.parse(shown).map(function (i) { return "  " + i.name + " x " + i.qty; }).join("\n"); }
    el.append(h("div.lt-acts", OPS.map(function (o) {
      return LT.btn(o[0], function () {
        var before = state, beforeFirst = state[0], snap = JSON.stringify(state);
        var after = o[2](state), same = Object.is(before, after);
        codeBox.textContent = o[1];
        out.innerHTML = "";
        out.append(LT.table(["Check", "Result"], [
          ["<code>Object.is(oldCart, newCart)</code>", same ? "<b class=\"lt-badc\">true: same array</b>" : "<b class=\"lt-good\">false: a new array</b>"],
          ["Old array changed in place?", JSON.stringify(before) !== snap || same && JSON.stringify(after) !== snap ? "<span class=\"lt-badc\">yes, the old state was mutated</span>" : "no"],
          ["First item object", beforeFirst && after[0] ? (after[0] === beforeFirst ? "same object" : "new object") : "none"],
          ["Does React re-render?", same ? "<b class=\"lt-badc\">No. It sees the same reference and skips the update.</b>" : "<b class=\"lt-good\">Yes.</b>"]]));
        state = after; if (!same) shown = JSON.stringify(state);
        render();
        out.append(h("p.lt-note", "State in memory: " + JSON.stringify(state)));
      }, /wrong/.test(o[0]) ? "ghost" : null);
    })), codeBox, h("div.lt-split", out, screen), h("div.lt-acts", LT.btn("Reset", function () { state = start.map(function (x) { return Object.assign({}, x); }); shown = JSON.stringify(state); out.innerHTML = ""; codeBox.textContent = ""; render(); })));
    render();
  });

  /* ===================== list keys ===================== */
  W.reconcile = function (oldKeys, inst, newKeys) { // inst: key -> state; returns new inst
    var nx = {}; newKeys.forEach(function (k) { nx[k] = inst.hasOwnProperty(k) ? inst[k] : { done: false, fresh: true }; }); return nx;
  };
  LT.register("list-keys", function (el, cfg) {
    var base = cfg.items || ["Buy milk", "Finish lab report", "Call Ali", "Revise React"];
    var mode = "index", data, inst, nid;
    function reset() { nid = base.length; data = base.map(function (t, i) { return { id: i + 1, text: t }; }); inst = {}; keys().forEach(function (k) { inst[k] = { done: false }; }); draw(); msg.textContent = "Tick one or two items, then delete or add one."; }
    function keys() { return data.map(function (d, i) { return mode === "index" ? "i" + i : "id" + d.id; }); }
    var list = h("div"), msg = h("p.lt-explain"), code = h("div.wb-code");
    function draw() {
      list.innerHTML = "";
      var ks = keys();
      data.forEach(function (d, i) {
        var s = inst[ks[i]]; var c = h("input", { type: "checkbox" }); c.checked = !!s.done;
        c.addEventListener("change", function () { s.done = c.checked; });
        list.appendChild(h("div.lt-row", { style: { margin: ".15rem 0" } }, h("label", c, " " + d.text), h("span.lt-pill" + (s.fresh ? ".on" : ""), "key=" + (mode === "index" ? i : d.id)), LT.btn("Delete", function () { change(function () { data.splice(i, 1); }, "Deleted \"" + d.text + "\"."); })));
        delete s.fresh;
      });
      code.textContent = "{todos.map((t, i) => <TodoItem key={" + (mode === "index" ? "i" : "t.id") + "} todo={t} />)}";
    }
    function change(fn, what) {
      var ok = keys(); var before = {}; data.forEach(function (d, i) { before[d.id] = inst[ok[i]].done; });
      fn(); inst = W.reconcile(ok, inst, keys());
      var wrong = data.filter(function (d, i) { var k = keys()[i]; return before.hasOwnProperty(d.id) && !!before[d.id] !== !!inst[k].done; }).map(function (d) { return d.text; });
      draw();
      msg.innerHTML = what + " " + (wrong.length ? "<span class=\"lt-badc\">The tick moved to the wrong item: " + esc(wrong.join(", ")) + ". With index keys React matched rows by position, not by item.</span>" : "<span class=\"lt-good\">Every tick stayed with its own item.</span>");
    }
    el.append(LT.row(LT.field("Key", LT.select([["index", "key = array index"], ["id", "key = item id"]], mode, function () { mode = this.value; reset(); }, "Key")),
      LT.btn("Add at the top", function () { nid++; change(function () { data.unshift({ id: nid, text: "New task " + nid }); }, "Added a task at the top."); }), LT.btn("Reverse order", function () { change(function () { data.reverse(); }, "Reversed the list."); }), LT.btn("Reset", reset)),
      code, list, msg);
    reset();
  });

  /* ===================== controlled form state ===================== */
  LT.register("form-state", function (el, cfg) {
    var fields = cfg.fields || [{ name: "name", label: "Full name" }, { name: "email", label: "Email", type: "email" }, { name: "password", label: "Password", type: "password" }, { name: "confirm", label: "Confirm password", type: "password" }, { name: "program", label: "Program", opts: ["", "BSCS", "BSSE", "BSIT"] }];
    var form = {}, touched = {}, log = h("div.wb-log"), stateBox = h("div.wb-code"), errBox = h("div"), inputs = {}, sent = h("p");
    fields.forEach(function (f) { form[f.name] = ""; });
    function errors(v) {
      var e = {};
      if (v.name != null && v.name.trim().length < 3) e.name = "Name must be at least 3 characters.";
      if (v.email != null && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email)) e.email = "Enter a valid email address.";
      if (v.password != null && v.password.length < 6) e.password = "Password needs 6 or more characters.";
      if (v.confirm != null && v.confirm !== v.password) e.confirm = "Passwords do not match.";
      if (v.program != null && !v.program) e.program = "Choose a program.";
      return e;
    }
    function draw() {
      var e = errors(form), n = Object.keys(e).length;
      stateBox.textContent = "const [form, setForm] = useState(" + JSON.stringify(form, null, 2).replace(/"password": ".*"/, function (m) { return m; }) + ");";
      errBox.innerHTML = "";
      errBox.append(LT.stats([["Errors (derived, not stored)", n], ["Submit button", n ? "disabled" : "enabled"]]), h("ul.wb-warn", Object.keys(e).filter(function (k) { return touched[k]; }).map(function (k) { return h("li.lt-badc", e[k]); })));
      submit.disabled = n > 0;
    }
    var grid = h("div");
    fields.forEach(function (f) {
      var inp = f.opts ? LT.select(f.opts.map(function (o) { return [o, o || "choose…"]; }), "", null, f.label) : LT.input("", { type: f.type || "text", label: f.label, mono: false });
      inp.name = f.name; inputs[f.name] = inp;
      inp.addEventListener(f.opts ? "change" : "input", function (ev) {
        var name = ev.target.name, value = ev.target.value; touched[name] = true;
        form = Object.assign({}, form); form[name] = value;
        log.prepend(h("div", "onChange → setForm({ ...form, [\"" + name + "\"]: " + JSON.stringify(f.type === "password" ? value.replace(/./g, "•") : value) + " })"));
        draw();
      });
      grid.appendChild(LT.field(f.label, inp));
    });
    var submit = LT.btn("Register", function () { sent.innerHTML = "<b class=\"lt-good\">Submitted.</b> e.preventDefault() stopped the page reload, and the data came straight from state: " + esc(JSON.stringify(Object.assign({}, form, { password: "•••", confirm: "•••" }))); }, "primary");
    var clear = LT.btn("Clear (setForm to empty)", function () { fields.forEach(function (f) { form[f.name] = ""; inputs[f.name].value = ""; }); form = Object.assign({}, form); touched = {}; sent.textContent = ""; log.prepend(h("div", "setForm(emptyForm): every input clears, because each value comes from state.")); draw(); });
    el.append(h("div.lt-split", h("div", grid, h("div.lt-acts", submit, clear), sent), h("div", stateBox, errBox, h("b", "Events"), log)));
    draw();
  });

  /* ===================== useEffect timeline ===================== */
  LT.register("effect-timeline", function (el, cfg) {
    var deps = cfg.deps || "[count]", mounted = false, st = { count: 0, name: "Ali" }, prev = null, renders = 0, strict = false, live = null;
    var log = h("div.wb-log"), codeBox = h("div.wb-code"), stats = h("div");
    function depVals() { if (deps === "none") return null; if (deps === "[]") return []; return deps.slice(1, -1).split(",").map(function (k) { return st[k.trim()]; }); }
    function line(t, cls) { log.appendChild(h("div" + (cls ? "." + cls : ""), t)); log.scrollTop = 1e6; }
    function effect(why) { live = JSON.stringify(st); line("effect runs (" + why + "): count = " + st.count + ", name = " + st.name, "ok"); }
    function cleanup(why) { line("cleanup runs (" + why + "), it still sees the old values " + live, "bad"); live = null; }
    function render(why) {
      renders++; line("render #" + renders + " (" + why + ")", "dim");
      var d = depVals(), run;
      if (!prev) run = "first render";
      else if (d === null) run = "no dependency array: after every render";
      else { var ch = d.some(function (v, i) { return !Object.is(v, prev.d[i]); }); run = ch ? deps + " changed" : null; }
      if (run) { if (live) cleanup("before the effect runs again"); effect(run); } else line("effect skipped: " + deps + " did not change", "dim");
      prev = { d: d };
      draw();
    }
    function draw() {
      codeBox.textContent = "useEffect(() => {\n  console.log(\"effect\", count, name);\n  return () => console.log(\"cleanup\");\n}" + (deps === "none" ? "" : ", " + deps) + ");";
      stats.innerHTML = ""; stats.append(LT.stats([["Mounted", mounted ? "yes" : "no"], ["count", st.count], ["name", st.name], ["Renders", renders]]));
    }
    function mount() { if (mounted) return; mounted = true; prev = null; renders = 0; line("[ component mounts ]"); render("mount"); if (strict) { line("StrictMode (development only): React unmounts and mounts once more to test your cleanup", "dim"); cleanup("StrictMode test unmount"); effect("StrictMode re-mount"); } }
    function need(fn) { return function () { if (!mounted) { line("Mount the component first.", "bad"); return; } fn(); }; }
    var sm = h("input", { type: "checkbox" }); sm.addEventListener("change", function () { strict = sm.checked; });
    el.append(LT.row(LT.field("Dependency array", LT.select([["none", "none (every render)"], ["[]", "[] (mount only)"], ["[count]", "[count]"], ["[name]", "[name]"], ["[count, name]", "[count, name]"]], deps, function () { deps = this.value; if (mounted) { if (live) cleanup("unmount"); mounted = false; line("[ changed the code: remount to try it ]"); } draw(); }, "deps")),
      h("label.lt-field", h("span", "StrictMode"), sm)),
      codeBox, h("div.lt-acts", LT.btn("Mount", mount, "primary"), LT.btn("setCount(c + 1)", need(function () { st.count++; render("count changed"); })), LT.btn("setName(…)", need(function () { st.name = st.name === "Ali" ? "Sara" : "Ali"; render("name changed"); })),
        LT.btn("setCount(same value)", need(function () { line("setCount(" + st.count + "): same value, React skips the render", "dim"); })),
        LT.btn("Unmount", need(function () { mounted = false; line("[ component unmounts ]"); if (live) cleanup("unmount"); draw(); })), LT.btn("Clear log", function () { log.innerHTML = ""; })),
      stats, log);
    draw();
  });

  /* ===================== fetch race condition ===================== */
  LT.register("fetch-race", function (el, cfg) {
    var lat = cfg.latency || { 1: 1800, 2: 600, 3: 1100 }, ignore = false, sel = null, shown = null, reqs = [], t0 = Date.now(), seq = 0;
    var log = h("div.wb-log"), screen = h("div.wb-code"), codeBox = h("div.wb-code");
    function now() { return ((Date.now() - t0) / 1000).toFixed(1) + "s"; }
    function draw() {
      screen.textContent = "Selected user: " + (sel || "none") + "\nScreen shows posts of: " + (shown || "nothing yet");
      screen.style.borderColor = sel && shown && sel !== shown ? "var(--rose)" : "";
      codeBox.textContent = "useEffect(() => {\n" + (ignore ? "  let ignore = false;\n" : "") + "  fetch(`/posts?userId=${userId}`)\n    .then(r => r.json())\n    .then(data => { " + (ignore ? "if (!ignore) " : "") + "setPosts(data); });\n" + (ignore ? "  return () => { ignore = true; };\n" : "") + "}, [userId]);";
    }
    function pick(u) {
      if (reqs.length && reqs[reqs.length - 1].active) { var old = reqs[reqs.length - 1]; old.active = false; if (ignore) log.appendChild(h("div.dim", now() + "  cleanup of user " + old.u + "'s effect: ignore = true")); }
      sel = u; var r = { u: u, id: ++seq, active: true }; reqs.push(r);
      log.appendChild(h("div", now() + "  userId = " + u + ": effect starts request #" + r.id + " (takes " + (lat[u] / 1000) + "s)"));
      setTimeout(function () {
        if (ignore && !r.active) { log.appendChild(h("div.dim", now() + "  reply #" + r.id + " (user " + u + ") arrives but ignore is true, so it is dropped")); return; }
        shown = u; log.appendChild(h("div" + (u !== sel ? ".bad" : ".ok"), now() + "  reply #" + r.id + " (user " + u + ") arrives → setPosts" + (u !== sel ? ": WRONG, user " + sel + " is selected" : "")));
        draw();
      }, lat[u]);
      draw();
    }
    var ig = h("input", { type: "checkbox" }); ig.addEventListener("change", function () { ignore = ig.checked; draw(); });
    el.append(LT.row(h("label.lt-field", h("span", "Use the ignore flag"), ig)),
      h("div.lt-acts", Object.keys(lat).map(function (u) { return LT.btn("User " + u + " (" + lat[u] / 1000 + "s)", function () { pick(u); }); }).concat([LT.btn("Quick: 1 then 2", function () { pick("1"); setTimeout(function () { pick("2"); }, 200); }, "primary"), LT.btn("Clear", function () { log.innerHTML = ""; t0 = Date.now(); })])),
      h("div.lt-split", h("div", codeBox, screen), log));
    draw();
  });

  /* ===================== React Router matcher ===================== */
  W.parseRoutes = function (txt) {
    var root = { kids: [], depth: -1 }, stack = [root];
    txt.split("\n").forEach(function (ln, n) {
      if (!ln.trim() || /^\s*\/\//.test(ln)) return;
      var d = ln.match(/^\s*/)[0].length, m = /^\s*(\S+)\s*->\s*(.+?)\s*$/.exec(ln);
      if (!m) throw new Error("Line " + (n + 1) + " should look like  /path -> Element");
      var r = { path: m[1] === "index" ? null : m[1], index: m[1] === "index", el: m[2], kids: [], depth: d };
      var nv = /^Navigate\s+(\S+)/.exec(m[2]); if (nv) r.redirect = nv[1];
      while (stack.length > 1 && stack[stack.length - 1].depth >= d) stack.pop();
      stack[stack.length - 1].kids.push(r); stack.push(r);
    });
    return root.kids;
  };
  function join(a, b) { if (b == null) return a; if (b[0] === "/") return b; return (a.replace(/\/$/, "") + "/" + b).replace(/\/+/g, "/"); }
  function score(path, index) {
    var segs = path.split("/"), sc = segs.length;
    if (segs.indexOf("*") >= 0) sc -= 2; if (index) sc += 2;
    segs.filter(function (s) { return s !== "*"; }).forEach(function (s) { sc += /^:\w+$/.test(s) ? 3 : s === "" ? 1 : 10; });
    return sc;
  }
  W.matchRoutes = function (routes, url) {
    var br = [], order = 0;
    (function flat(list, base, chain) {
      list.forEach(function (r) {
        var p = r.index ? base : join(base, r.path), c = chain.concat([r]);
        br.push({ path: p || "/", chain: c, score: score(p || "/", r.index), order: order++ });
        if (r.kids.length) flat(r.kids, p, c);
      });
    })(routes, "/", []);
    br.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
    var u = ("/" + url.split(/[?#]/)[0]).replace(/\/+/g, "/").replace(/(.)\/$/, "$1");
    for (var i = 0; i < br.length; i++) {
      var b = br[i], names = [], re = "^" + b.path.replace(/\/$/, "").split("/").map(function (s) {
        if (s === "*") { names.push("*"); return "(.*)"; }
        if (/^:\w+$/.test(s)) { names.push(s.slice(1)); return "([^/]+)"; }
        return s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
      }).join("/").replace(/\/\(\.\*\)$/, "(?:/(.*))?") + "/?$";
      var m = new RegExp(re, "i").exec(u);
      if (m) { var params = {}; names.forEach(function (n, k) { params[n] = decodeURIComponent(m[k + 1] || ""); }); return { branch: b, params: params, all: br, url: u }; }
    }
    return { branch: null, all: br, url: u };
  };
  LT.register("route-match", function (el, cfg) {
    var t = ta(cfg.routes || "/ -> Home\n* -> NotFound", 9, run), url = LT.input(cfg.url || "/", { on: run, label: "URL" }), out = h("div"), err = LT.err(), links = cfg.links || [];
    function run() {
      out.innerHTML = ""; err.textContent = "";
      var routes; try { routes = W.parseRoutes(t.value); } catch (e) { err.textContent = e.message; return; }
      var u = url.value.trim() || "/", hops = [], r, guard = 0;
      for (;;) {
        r = W.matchRoutes(routes, u);
        if (!r.branch) break;
        var last = r.branch.chain[r.branch.chain.length - 1];
        if (last.redirect && guard++ < 4) { hops.push(u + " → " + last.redirect); u = last.redirect; continue; }
        break;
      }
      if (hops.length) out.append(h("p.lt-explain", "<Navigate> redirected " + hops.join(", then ") + " (with replace, the old URL leaves the history)."));
      if (!r.branch) { out.append(h("p.lt-badc", "No route matches " + r.url + ". The screen inside <Routes> is empty. Add a path=\"*\" route for a 404 page.")); }
      else {
        var ch = r.branch.chain;
        out.append(LT.stats([["Matched path", r.branch.path], ["Score", r.branch.score]]),
          h("div.wb-code", ch.map(function (c, i) { return "  ".repeat(i) + "<" + c.el.replace(/^Navigate.*/, "Navigate") + ">" + (i < ch.length - 1 ? "   draws <Outlet /> here:" : ""); }).join("\n")),
          h("p", { html: "useParams() → <code>" + esc(JSON.stringify(r.params)) + "</code>" + (Object.keys(r.params).length && Object.keys(r.params)[0] !== "*" ? " (always strings: use Number(id) to compare with numeric ids)" : "") }));
      }
      if (links.length) out.append(h("div", h("b", "NavLink state: "), links.map(function (l) { var a = u === l || (l !== "/" && u.indexOf(l + "/") === 0); return h("span.lt-pill" + (a ? ".on" : ""), l + (a ? " (active)" : "")); })));
      if (r && r.all) out.append(h("details", h("summary", "All route branches, best score first"), LT.table(["Full path", "Score", "Element"], r.all.map(function (b) { return [esc(b.path), b.score, esc(b.chain.map(function (c) { return c.el; }).join(" > "))]; }), { hi: function (i, row) { return r.branch && r.all[i] === r.branch; } })));
    }
    el.append(LT.field("URL in the address bar", url), h("div.lt-acts", (cfg.try || []).map(function (u) { return LT.btn(u, function () { url.value = u; run(); }); })), err, out,
      h("details", h("summary", "Edit the route table (indent child routes)"), t));
    run();
  });

  /* ===================== history stack ===================== */
  LT.register("history", function (el, cfg) {
    var pages = cfg.pages || ["/", "/projects", "/help"], st, view = h("div"), msg = h("p.lt-explain");
    function reset() { st = { e: ["/"], i: 0, likes: 0, loads: 1 }; draw(); msg.textContent = "Start at /. Like something, then move around."; }
    function push(p, how) { st.e = st.e.slice(0, st.i + 1); st.e.push(p); st.i++; msg.textContent = how; draw(); }
    function draw() {
      view.innerHTML = "";
      view.append(LT.stats([["Current URL", st.e[st.i]], ["Likes (React state)", st.likes], ["Full page loads", st.loads]]),
        h("div.lt-cells", st.e.map(function (p, k) { return h("div.lt-cell" + (k === st.i ? ".cmp" : k > st.i ? ".dim" : ""), p, h("small", k === st.i ? "you are here" : k > st.i ? "forward" : "back")); })));
    }
    var target = LT.select(pages, pages[1], null, "Target");
    el.append(LT.row(LT.field("Go to", target), LT.btn("Like (+1 state)", function () { st.likes++; draw(); })),
      h("div.lt-acts",
        LT.btn("<Link to>", function () { push(target.value, "Link changed the URL with the History API. No reload, so the state (likes) is kept."); }, "primary"),
        LT.btn("navigate(path)", function () { push(target.value, "navigate() pushed a new entry, just like a Link."); }),
        LT.btn("navigate(path, { replace: true })", function () { st.e[st.i] = target.value; st.e = st.e.slice(0, st.i + 1); msg.textContent = "replace overwrote the current entry, so Back will not return to the old page."; draw(); }),
        LT.btn("navigate(-1) / Back", function () { if (st.i > 0) { st.i--; msg.textContent = "Back moved one entry down the stack. The forward entries are kept."; } else msg.textContent = "Nothing to go back to."; draw(); }),
        LT.btn("Forward", function () { if (st.i < st.e.length - 1) { st.i++; msg.textContent = "Forward moved up the stack again."; } else msg.textContent = "No forward entry."; draw(); }),
        LT.btn("<a href> (plain link)", function () { push(target.value, "A plain <a href> asks the server for a new page: a full reload, so React starts again and the state is lost."); st.likes = 0; st.loads++; draw(); }, "ghost"),
        LT.btn("Reset", reset)),
      msg, view);
    reset();
  });

  /* ===================== context tree ===================== */
  LT.register("context-tree", function (el, cfg) {
    var T = { id: "App", kids: [{ id: "Layout", kids: [{ id: "Header", kids: [{ id: "ThemeButton", use: 1 }] }, { id: "Page", kids: [{ id: "Card", kids: [{ id: "Title", use: 1 }] }] }, { id: "Footer" }] }] };
    var st = { mode: cfg.mode || "props", theme: "light", inner: false, none: false }, nodes = {}, box = h("div"), info = h("div"), codeBox = h("div.wb-code");
    function draw(flash) {
      box.innerHTML = ""; nodes = {};
      var passOn = 0, rr = 0;
      function value(path) { if (st.mode === "props") return st.theme; var v = st.none ? "light (default)" : st.theme; if (st.inner && path.indexOf("Page") >= 0) v = "dark (inner Provider)"; return v; }
      function needs(n) { if (n.use) return true; return (n.kids || []).some(needs); }
      (function walk(n, path, parent) {
        var p = path.concat([n.id]), lbl = n.id, cls = "";
        var hasProp = st.mode === "props" && n.id !== "App" && needs(n);
        if (st.mode === "props" && hasProp && !n.use) { passOn++; lbl += " (theme)"; cls = "bad"; }
        if (n.use) lbl += ": reads " + value(p);
        var re = flash && (st.mode === "props" ? true : n.use || n.id === "App");
        if (flash && st.mode === "context" && n.use && st.inner && p.indexOf("Page") >= 0) re = false;
        if (flash && st.none && n.use) re = false;
        if (re) rr++;
        var node = h("span.wb-node" + (re ? ".on" : cls ? "." + cls : ""), lbl);
        if (n.id === "ThemeButton") { var b = LT.btn("toggle", toggle); node.appendChild(b); }
        var wrap = h("div", node); nodes[n.id] = node;
        if (st.mode === "context" && n.id === "Page" && st.inner) wrap = h("div", h("span.lt-pill.on", "Provider value=\"dark\""), h("div.wb-kids", wrap));
        parent.appendChild(wrap);
        if (n.kids) { var k = h("div.wb-kids"); wrap.appendChild(k); n.kids.forEach(function (c) { walk(c, p, k); }); }
      })(T, [], box);
      info.innerHTML = "";
      info.append(LT.stats([["Theme state in App", st.theme], st.mode === "props" ? ["Components that only pass it on", passOn] : ["Provider", st.none ? "missing" : "around Layout"], ["Re-rendered on last change", flash ? rr : "-"]]),
        h("p.lt-note", st.mode === "props" ? "Rose boxes take theme as a prop only to hand it down. When App's state changes, App and every component under it render again." : st.none ? "With no Provider above them, useContext returns the default value from createContext(\"light\"), and the setter does nothing." : "Only the Provider's owner and the components that call useContext render again. Layout, Header, Page and Card never mention theme. (This assumes the Provider component receives the tree as children, the usual pattern.)"));
      codeBox.textContent = st.mode === "props" ? "<Layout theme={theme} setTheme={setTheme} />\nfunction Layout({ theme, setTheme }) {\n  return <><Header theme={theme} setTheme={setTheme} />\n    <Page theme={theme} /></>;\n}" : "const ThemeContext = createContext(\"light\");\n" + (st.none ? "// no Provider: consumers get \"light\"\n<Layout />" : "<ThemeContext.Provider value={{ theme, setTheme }}>\n  <Layout />\n</ThemeContext.Provider>") + "\n\n// in Title and ThemeButton:\nconst { theme } = useContext(ThemeContext);";
    }
    function toggle() { if (st.mode === "context" && st.none) { draw(); return; } st.theme = st.theme === "light" ? "dark" : "light"; draw(true); }
    var inner = h("input", { type: "checkbox" }), none = h("input", { type: "checkbox" });
    inner.addEventListener("change", function () { st.inner = inner.checked; draw(); }); none.addEventListener("change", function () { st.none = none.checked; draw(); });
    var opts = h("div.lt-row", h("label", inner, " second Provider around Page"), h("label", none, " remove the Provider"));
    el.append(LT.row(LT.field("Way of sharing", LT.select([["props", "Prop drilling"], ["context", "Context"]], st.mode, function () { st.mode = this.value; opts.hidden = st.mode !== "context"; draw(); }, "Mode")), LT.btn("Toggle theme", toggle, "primary")), opts,
      h("div.lt-split", box, h("div", info, codeBox)));
    opts.hidden = st.mode !== "context";
    draw();
  });

})();
