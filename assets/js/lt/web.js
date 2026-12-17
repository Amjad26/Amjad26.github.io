/* web.js: Web Engineering tabs (HTML, CSS, JavaScript, React, Firebase, Node and Express).
   Original code for amjad26.github.io. */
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

  /* ===================== HTML outline checker ===================== */
  var LANDMARK = { header: 1, nav: 1, main: 1, article: 1, section: 1, aside: 1, footer: 1, form: 1, figure: 1 };
  W.outline = function (src) {
    var doc = new DOMParser().parseFromString(src, "text/html");
    var warn = [], good = [], lines = [];
    if (!/^\s*<!doctype html>/i.test(src)) warn.push("The first line should be <code>&lt;!DOCTYPE html&gt;</code>, or the browser uses old quirks mode.");
    if (/<html/i.test(src) && !doc.documentElement.getAttribute("lang")) warn.push("Add a <code>lang</code> attribute to <code>&lt;html&gt;</code> (for example <code>lang=\"en\"</code>) so screen readers pick the right voice.");
    if (!doc.querySelector("title") || !doc.title.trim()) warn.push("The page has no <code>&lt;title&gt;</code>. It is the text on the browser tab and in search results.");
    var mains = doc.querySelectorAll("main").length;
    if (mains === 0) warn.push("There is no <code>&lt;main&gt;</code>. Wrap the main content of the page in one.");
    if (mains > 1) warn.push("There are " + mains + " <code>&lt;main&gt;</code> elements. Use it once per page.");
    var h1 = doc.querySelectorAll("h1").length;
    if (h1 === 0) warn.push("There is no <code>&lt;h1&gt;</code>. Give the page one main heading.");
    var last = 0, nsem = 0, ndiv = 0;
    (function walk(el, depth) {
      [].forEach.call(el.children, function (c) {
        var t = c.tagName.toLowerCase(), m = /^h([1-6])$/.exec(t);
        if (LANDMARK[t]) { nsem++; lines.push({ d: depth, cls: "lm", txt: "<" + t + (c.id ? " id=\"" + c.id + "\"" : "") + ">" }); walk(c, depth + 1); return; }
        if (m) {
          var lv = +m[1];
          if (last && lv > last + 1) warn.push("Heading level skipped: <code>&lt;h" + lv + "&gt;</code> \"" + esc(c.textContent.trim().slice(0, 30)) + "\" comes after an <code>h" + last + "</code>. Go down one level at a time.");
          last = lv;
          lines.push({ d: depth, cls: "hd", txt: t + ": " + c.textContent.trim().replace(/\s+/g, " ").slice(0, 50) });
          return;
        }
        if (t === "div") ndiv++;
        walk(c, depth);
      });
    })(doc.body, 0);
    [].forEach.call(doc.querySelectorAll("img"), function (im) { if (!im.hasAttribute("alt")) warn.push("<code>&lt;img src=\"" + esc(im.getAttribute("src") || "") + "\"&gt;</code> has no <code>alt</code> text."); });
    [].forEach.call(doc.querySelectorAll("input, select, textarea"), function (f) {
      var ty = (f.getAttribute("type") || "").toLowerCase();
      if (/^(hidden|submit|button|reset|image)$/.test(ty)) return;
      var id = f.getAttribute("id"), ok = f.closest("label") || f.getAttribute("aria-label") || (id && doc.querySelector("label[for=\"" + id.replace(/"/g, "") + "\"]"));
      if (!ok) warn.push("A <code>&lt;" + f.tagName.toLowerCase() + (f.name ? " name=\"" + esc(f.name) + "\"" : "") + "&gt;</code> has no <code>&lt;label&gt;</code>. Add one whose <code>for</code> matches the field's <code>id</code>.");
    });
    [].forEach.call(doc.querySelectorAll("section, article"), function (s) { if (!s.querySelector("h1,h2,h3,h4,h5,h6")) warn.push("A <code>&lt;" + s.tagName.toLowerCase() + "&gt;</code> has no heading. Each section of content should start with one."); });
    [].forEach.call(doc.querySelectorAll("a"), function (a) { if (!a.hasAttribute("href")) warn.push("A link \"" + esc(a.textContent.trim().slice(0, 25)) + "\" has no <code>href</code>."); });
    [].forEach.call(doc.querySelectorAll("center, font, marquee, big, strike"), function (x) { warn.push("<code>&lt;" + x.tagName.toLowerCase() + "&gt;</code> is obsolete. Use CSS for the look."); });
    if (ndiv > 2 && nsem === 0) warn.push("The page uses " + ndiv + " <code>&lt;div&gt;</code> elements and no semantic elements. Replace the main blocks with header, nav, main, section, aside and footer.");
    if (nsem) good.push(nsem + " semantic element" + (nsem > 1 ? "s" : ""));
    if (h1) good.push(h1 + " h1");
    return { warn: warn, lines: lines, good: good, sem: nsem, divs: ndiv, n: doc.body.querySelectorAll("*").length };
  };
  LT.register("html-outline", function (el, cfg) {
    var pres = cfg.presets || [{ name: "Example", html: "<!DOCTYPE html>\n<html lang=\"en\"><head><title>Page</title></head><body><main><h1>Hi</h1></main></body></html>" }];
    var t = ta(pres[0].html, 14, run), tree = h("div.wb-tree"), out = h("div"), err = LT.err();
    function run() {
      err.textContent = ""; tree.innerHTML = ""; out.innerHTML = "";
      var r; try { r = W.outline(t.value); } catch (e) { err.textContent = "Could not read that HTML: " + e.message; return; }
      if (!r.lines.length) tree.appendChild(h("div.dim", "No landmarks or headings found yet."));
      r.lines.forEach(function (l) { tree.appendChild(h("div", { style: { "padding-left": (l.d * 1.2) + "rem" } }, h("span." + l.cls, l.txt))); });
      out.append(LT.stats([["Elements in body", r.n], ["Semantic elements", r.sem], ["div elements", r.divs], ["Problems", r.warn.length]]));
      if (r.warn.length) out.append(h("ul.wb-warn", r.warn.map(function (w) { return h("li", { html: w }); })));
      else out.append(h("p.lt-good", "No problems found. The outline above is what a screen reader user can jump through."));
    }
    el.append(presetBar(pres, function (p) { t.value = p.html; run(); }), LT.field("Your HTML (edit it, the outline updates as you type)", t), err,
      h("div.lt-split", h("div", h("b", "Outline: landmarks and headings"), tree), h("div", h("b", "Checks"), out)));
    run();
  });

  /* ===================== table span grid ===================== */
  W.tableGrid = function (src) {
    var doc = new DOMParser().parseFromString("<table>" + src.replace(/<\/?table[^>]*>/gi, "") + "</table>", "text/html");
    var rows = [].slice.call(doc.querySelectorAll("tr")), grid = [], cells = [];
    rows.forEach(function (tr, r) {
      grid[r] = grid[r] || [];
      var c = 0;
      [].forEach.call(tr.children, function (td) {
        if (!/^t[hd]$/i.test(td.tagName)) return;
        while (grid[r][c] != null) c++;
        var cs = Math.max(1, Math.min(50, parseInt(td.getAttribute("colspan"), 10) || 1)), rs = Math.max(1, Math.min(50, parseInt(td.getAttribute("rowspan"), 10) || 1));
        rs = Math.min(rs, rows.length - r);
        var k = cells.length;
        cells.push({ r: r, c: c, rs: rs, cs: cs, th: td.tagName.toLowerCase() === "th", txt: td.textContent.trim() });
        for (var i = 0; i < rs; i++) { grid[r + i] = grid[r + i] || []; for (var j = 0; j < cs; j++) grid[r + i][c + j] = k; }
        c += cs;
      });
    });
    var width = grid.reduce(function (m, g) { return Math.max(m, g.length); }, 0), warn = [];
    grid.forEach(function (g, r) { var n = 0; for (var j = 0; j < width; j++) if (g[j] != null) n++; if (n < width) warn.push("Row " + (r + 1) + " fills " + n + " of " + width + " columns, so it has a gap on the right."); });
    return { grid: grid, cells: cells, width: width, rows: rows.length, warn: warn, caption: (doc.querySelector("caption") || {}).textContent || "" };
  };
  LT.register("table-span", function (el, cfg) {
    var pres = cfg.presets || [];
    var t = ta(pres.length ? pres[0].html : "<tr><th>A</th><th>B</th></tr><tr><td colspan=\"2\">C</td></tr>", 10, run), view = h("div"), err = LT.err();
    function run() {
      view.innerHTML = ""; err.textContent = "";
      var r; try { r = W.tableGrid(t.value); } catch (e) { err.textContent = "Could not read that table."; return; }
      if (!r.rows || !r.width) { err.textContent = "No <tr> rows with <td> or <th> cells found."; return; }
      var g = h("div.wb-grid", { style: { "grid-template-columns": "repeat(" + r.width + ", minmax(3.2rem, 1fr))" } });
      r.cells.forEach(function (c) {
        g.appendChild(h("div" + (c.th ? ".th" : "") + (c.rs > 1 || c.cs > 1 ? ".sp" : ""), { style: { "grid-column": (c.c + 1) + " / span " + c.cs, "grid-row": (c.r + 1) + " / span " + c.rs }, title: (c.th ? "th" : "td") + " row " + (c.r + 1) + ", column " + (c.c + 1) },
          c.txt.slice(0, 40) || "(empty)", (c.rs > 1 || c.cs > 1) ? h("small", { style: { display: "block", color: "var(--violet)" } }, (c.cs > 1 ? "colspan " + c.cs + " " : "") + (c.rs > 1 ? "rowspan " + c.rs : "")) : null));
      });
      r.grid.forEach(function (row, i) { for (var j = 0; j < r.width; j++) if (row[j] == null) g.appendChild(h("div.gap", { style: { "grid-column": (j + 1) + "", "grid-row": (i + 1) + "" } }, "gap")); });
      view.append(r.caption ? h("p.lt-note", "Caption: " + r.caption) : null, LT.stats([["Rows", r.rows], ["Columns", r.width], ["Cells written", r.cells.length], ["Grid slots", r.rows * r.width]]), g,
        r.warn.length ? h("ul.wb-warn", r.warn.map(function (w) { return h("li.lt-badc", w); })) : h("p.lt-good", "Every row fills all " + r.width + " columns. The table lines up."));
    }
    el.append(presetBar(pres, function (p) { t.value = p.html; run(); }), LT.field("Table rows (tr, th, td with colspan or rowspan)", t), err, view);
    run();
  });

  /* ===================== CSS selector tester + specificity ===================== */
  function specOf(sel) { // one complex selector -> [a,b,c]
    var a = 0, b = 0, c = 0, i = 0, s = sel.trim();
    function args(start) { var d = 0, j = start; for (; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")") { if (d === 0) break; d--; } } return { txt: s.slice(start, j), end: j + 1 }; }
    function maxOf(list) { var best = [0, 0, 0]; splitList(list).forEach(function (x) { var v = specOf(x); if (cmp(v, best) > 0) best = v; }); return best; }
    while (i < s.length) {
      var ch = s[i], m;
      if (ch === "#") { a++; i++; while (i < s.length && /[\w-]/.test(s[i])) i++; }
      else if (ch === ".") { b++; i++; while (i < s.length && /[\w-]/.test(s[i])) i++; }
      else if (ch === "[") { b++; while (i < s.length && s[i] !== "]") i++; i++; }
      else if (ch === ":") {
        var el2 = s[i + 1] === ":"; i += el2 ? 2 : 1;
        m = /^[\w-]+/.exec(s.slice(i)) || [""]; var name = m[0].toLowerCase(); i += m[0].length;
        var inner = null; if (s[i] === "(") { var r = args(i + 1); inner = r.txt; i = r.end; }
        if (el2 || /^(before|after|first-line|first-letter)$/.test(name)) c++;
        else if (name === "where") { }
        else if (/^(is|not|has|matches)$/.test(name) && inner != null) { var v = maxOf(inner); a += v[0]; b += v[1]; c += v[2]; }
        else b++;
      }
      else if (/[a-zA-Z]/.test(ch)) { c++; while (i < s.length && /[\w-]/.test(s[i])) i++; }
      else i++;
    }
    return [a, b, c];
  }
  function splitList(s) { var out = [], d = 0, cur = ""; for (var i = 0; i < s.length; i++) { var ch = s[i]; if (ch === "(" || ch === "[") d++; if (ch === ")" || ch === "]") d--; if (ch === "," && d === 0) { out.push(cur); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur); return out.map(function (x) { return x.trim(); }).filter(Boolean); }
  function cmp(x, y) { for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; }
  W.spec = specOf; W.splitList = splitList; W.cmpSpec = cmp;
  LT.register("selector", function (el, cfg) {
    var html = cfg.html || "<div class=\"card\" id=\"main-card\"><h2>Title</h2><p class=\"info\">Text <span>here</span></p></div>";
    var doc = document.implementation.createHTMLDocument("t"); doc.body.innerHTML = html;
    var tree = h("div.wb-tree"), err = LT.err(), info = h("div"), map = [];
    (function walk(node, d) {
      [].forEach.call(node.children, function (c) {
        var at = [].map.call(c.attributes, function (x) { return " " + x.name + "=\"" + x.value + "\""; }).join("");
        var own = [].filter.call(c.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); }).map(function (n) { return n.textContent.trim(); }).join(" ").slice(0, 26);
        var line = h("div", { style: { "padding-left": d * 1.1 + "rem" } }, h("span", "<" + c.tagName.toLowerCase()), h("span.dim", at), h("span", ">"), own ? h("span.dim", " " + own) : null);
        tree.appendChild(line); map.push([c, line]); walk(c, d + 1);
      });
    })(doc.body, 0);
    var inp = LT.input(cfg.start || ".card p", { on: run, label: "Selector" }), vs = LT.input(cfg.vs || "", { on: run, label: "Compare with", ph: "optional second selector" });
    function run() {
      err.textContent = ""; info.innerHTML = ""; map.forEach(function (m) { m[1].classList.remove("on"); });
      var sel = inp.value.trim(); if (!sel) return;
      var found; try { found = [].slice.call(doc.body.querySelectorAll(sel)); } catch (e) { err.textContent = "That is not a valid selector. Check the dots, hashes and brackets."; return; }
      map.forEach(function (m) { if (found.indexOf(m[0]) >= 0) m[1].classList.add("on"); });
      var parts = splitList(sel).map(function (s) { var v = specOf(s); return "<code>" + esc(s) + "</code> → (" + v.join(", ") + ")"; });
      info.append(LT.stats([["Matches", found.length]]), h("p", { html: "Specificity (ids, classes, elements): " + parts.join("; ") }));
      var o = vs.value.trim();
      if (o) {
        var A = splitList(sel).map(specOf).reduce(function (m, v) { return cmp(v, m) > 0 ? v : m; }, [0, 0, 0]), B = specOf(o), k = cmp(A, B);
        var both = []; try { both = found.filter(function (x) { return x.matches(o); }); } catch (e) { err.textContent = "The second selector is not valid."; return; }
        info.append(h("p", { html: "<code>" + esc(o) + "</code> has (" + B.join(", ") + "). " + (k === 0 ? "They tie, so the rule written <b>later</b> in the CSS wins." : "<b>" + esc(k > 0 ? sel : o) + "</b> wins on any element both select, wherever it is written.") + (both.length ? " Both select " + both.length + " element(s) here." : " Here they select no element in common.") }));
      }
    }
    var quick = h("div.lt-acts", (cfg.quick || []).map(function (q) { return LT.btn(q, function () { inp.value = q; run(); }); }));
    el.append(LT.row(LT.field("CSS selector", inp), LT.field("Compare with (optional)", vs)), quick, err, h("div.lt-split", h("div", h("b", "Sample page (matches light up)"), tree), h("div", info)));
    run();
  });

  /* ===================== box model ===================== */
  W.boxSize = function (w, p, b, m, bs) {
    var content = bs === "border-box" ? Math.max(0, w - 2 * p - 2 * b) : w;
    var outer = content + 2 * p + 2 * b;
    return { content: content, border: outer, space: outer + 2 * m };
  };
  LT.register("box-model", function (el, cfg) {
    var st = { w: cfg.w || 260, p: cfg.p || 20, b: cfg.b || 4, m: cfg.m || 10, bs: cfg.bs || "content-box" };
    var vis = h("div"), out = h("div"), css = h("div.wb-code");
    function draw() {
      var r = W.boxSize(st.w, st.p, st.b, st.m, st.bs), k = Math.min(1, 300 / r.space);
      function px(v) { return Math.max(v ? 2 : 0, v * k) + "px"; }
      vis.innerHTML = "";
      vis.append(h("div.wb-bm", h("div.m", { style: { "--p": px(st.m) } }, h("span", "margin " + st.m),
        h("div.b", { style: { padding: px(st.b) } }, h("div.p", { style: { "--p": px(st.p) } }, h("span", "padding " + st.p),
          h("div.c", { style: { width: Math.max(18, r.content * k) + "px" } }, "content " + r.content + "px"))))));
      out.innerHTML = "";
      out.append(LT.stats([["Content width", r.content + "px"], ["Box on screen (border edge)", r.border + "px"], ["Space taken with margins", r.space + "px"]]),
        h("p.lt-note", { html: st.bs === "content-box" ? "content-box: width is the content only, so " + st.w + " + 2 × " + st.p + " + 2 × " + st.b + " = <b>" + r.border + "px</b>." : "border-box: width includes padding and border, so the box stays <b>" + st.w + "px</b> and the content shrinks to " + st.w + " − 2 × " + st.p + " − 2 × " + st.b + " = <b>" + r.content + "px</b>." + (st.w - 2 * st.p - 2 * st.b < 0 ? " Padding and border are wider than the box, so the content cannot shrink below 0." : "") }));
      css.textContent = ".card {\n  box-sizing: " + st.bs + ";\n  width: " + st.w + "px;\n  padding: " + st.p + "px;\n  border: " + st.b + "px solid;\n  margin: " + st.m + "px;\n}";
    }
    function sl(lab, k, max) { return LT.slider(lab, 0, max, 1, st[k], function (v) { st[k] = v; draw(); }, function (v) { return v + "px"; }); }
    el.append(LT.row(sl("width", "w", 400), sl("padding", "p", 60)), LT.row(sl("border", "b", 20), sl("margin", "m", 60)),
      LT.row(LT.field("box-sizing", LT.select(["content-box", "border-box"], st.bs, function () { st.bs = this.value; draw(); }, "box-sizing"))),
      h("div.lt-split", h("div", vis, out), css));
    draw();
  });

  /* ===================== position explorer ===================== */
  var POS = {
    static: ["normal flow; top and left are ignored", "yes"], relative: ["its own normal place", "yes, a ghost space stays behind"],
    absolute: ["the nearest positioned ancestor", "no, the others close the gap"], fixed: ["the window (here: the frame)", "no"], sticky: ["normal flow until it reaches top inside its scrolling box", "yes"]
  };
  LT.register("position", function (el, cfg) {
    var st = { pos: cfg.pos || "relative", top: 20, left: 30, z: 0, parent: "relative" };
    var frame = h("div.wb-stage", { style: { height: "250px", padding: "0 10px" } }), wrap = h("div", { style: { transform: "translateZ(0)", overflow: "hidden", "border-radius": "8px" } }, frame), info = h("div"), css = h("div.wb-code");
    function draw() {
      frame.innerHTML = "";
      var par = h("div.wb-box", { style: { position: st.parent, margin: "26px 8px 8px", padding: "10px", "min-height": "120px" } }, h("small", "parent (position: " + st.parent + ")"));
      var bx = function (n, extra) { return h("div.wb-box", { style: Object.assign({ margin: "6px 0", width: "8.5rem" }, extra || {}) }, n); };
      var b = bx("B: " + st.pos, { position: st.pos, top: st.top + "px", left: st.left + "px", "z-index": String(st.z) }); b.classList.add("sel");
      par.append(bx("A: static"), b, bx("C: static", { position: "relative", "z-index": "1" }));
      frame.append(h("small.lt-note", "Scroll inside this frame to see fixed and sticky."), par, h("div", { style: { height: "380px" } }, h("small.lt-note", "more page content…")));
      var p = POS[st.pos];
      var from = st.pos === "absolute" ? (st.parent === "static" ? "the frame (no positioned ancestor, so it climbs to the page)" : "the parent, because the parent is positioned") : p[0];
      info.innerHTML = "";
      info.append(LT.table(["Question", "Answer"], [["Offsets measured from", from], ["Keeps its space in the flow?", p[1]], ["Do top and left work?", st.pos === "static" ? "no" : "yes"], ["Drawn on top of C?", st.pos === "static" ? "no, z-index needs a positioned element" : (st.z > 1 ? "yes, z-index " + st.z + " is above C's 1" : st.z === 1 ? "tie: the later one in the HTML (C) is on top" : "no, C has z-index 1")]]));
      css.textContent = ".parent { position: " + st.parent + "; }\n.b {\n  position: " + st.pos + ";\n  top: " + st.top + "px;\n  left: " + st.left + "px;\n  z-index: " + st.z + ";\n}";
    }
    el.append(LT.row(LT.field("B position", LT.select(Object.keys(POS), st.pos, function () { st.pos = this.value; draw(); }, "position")),
      LT.field("parent position", LT.select(["relative", "static"], st.parent, function () { st.parent = this.value; draw(); }, "parent position"))),
      LT.row(LT.slider("top", -40, 120, 1, st.top, function (v) { st.top = v; draw(); }, function (v) { return v + "px"; }), LT.slider("left", -40, 160, 1, st.left, function (v) { st.left = v; draw(); }, function (v) { return v + "px"; }), LT.slider("z-index", 0, 3, 1, 0, function (v) { st.z = v; draw(); })),
      h("div.lt-split", wrap, h("div", info, css)));
    draw();
  });

  /* ===================== flexbox playground ===================== */
  W.flexMath = function (W0, gap, items) { // items [{basis, grow, shrink}] row, nowrap
    var sum = items.reduce(function (s, it) { return s + it.basis; }, 0), free = W0 - sum - gap * (items.length - 1);
    var sg = items.reduce(function (s, it) { return s + it.grow; }, 0), ss = items.reduce(function (s, it) { return s + it.shrink * it.basis; }, 0);
    return { free: free, sizes: items.map(function (it) {
      if (free > 0) return it.basis + (sg ? free * it.grow / sg : 0);
      if (free < 0) return Math.max(0, it.basis + (ss ? free * it.shrink * it.basis / ss : 0));
      return it.basis;
    }) };
  };
  LT.register("flexbox", function (el, cfg) {
    var labels = cfg.items || ["1", "2", "3", "4"];
    var st = Object.assign({ dir: "row", jc: "flex-start", ai: "stretch", wrap: "nowrap", gap: 8, n: labels.length, w: 480 }, cfg.box || {});
    var it = []; for (var k = 0; k < 8; k++) it.push(Object.assign({ grow: 0, shrink: 1, basis: "auto", self: "auto", order: 0 }, (cfg.item || {})[k] || {}));
    var sel = 0, box = h("div.wb-flex"), css = h("div.wb-code"), math = h("div"), ictl = h("div");
    function lab(i) { return labels[i] || String(i + 1); }
    function draw() {
      box.innerHTML = "";
      box.style.cssText = "display:flex;flex-direction:" + st.dir + ";justify-content:" + st.jc + ";align-items:" + st.ai + ";flex-wrap:" + st.wrap + ";gap:" + st.gap + "px;width:" + st.w + "px;max-width:none;box-sizing:content-box";
      for (var i = 0; i < st.n; i++) (function (i) {
        var t = it[i];
        box.appendChild(h("div" + (i === sel ? ".sel" : ""), { onclick: function () { sel = i; draw(); }, style: { "flex-grow": t.grow, "flex-shrink": t.shrink, "flex-basis": t.basis, "align-self": t.self, order: t.order, "box-sizing": "border-box", "min-width": "0" } }, lab(i)));
      })(i);
      var c = ".container {\n  display: flex;\n  flex-direction: " + st.dir + ";\n  justify-content: " + st.jc + ";\n  align-items: " + st.ai + ";\n  flex-wrap: " + st.wrap + ";\n  gap: " + st.gap + "px;\n}";
      for (i = 0; i < st.n; i++) { var t = it[i], d = []; if (t.grow) d.push("flex-grow: " + t.grow); if (t.shrink !== 1) d.push("flex-shrink: " + t.shrink); if (t.basis !== "auto") d.push("flex-basis: " + t.basis); if (t.self !== "auto") d.push("align-self: " + t.self); if (t.order) d.push("order: " + t.order); if (d.length) c += "\n.item-" + (i + 1) + " { " + d.join("; ") + "; }"; }
      css.textContent = c;
      math.innerHTML = "";
      var list = it.slice(0, st.n);
      if (st.dir.indexOf("row") === 0 && st.wrap === "nowrap" && list.every(function (x) { return /px$|^0$/.test(x.basis); })) {
        var items = list.map(function (x) { return { basis: parseFloat(x.basis) || 0, grow: x.grow, shrink: x.shrink }; }), r = W.flexMath(st.w, st.gap, items);
        math.append(h("p.lt-note", { html: "Free space = " + st.w + " − (sum of bases) − gaps = <b>" + LT.fmt(r.free, 2) + "px</b>. " + (r.free > 0 ? "It is shared by flex-grow." : r.free < 0 ? "Items shrink in proportion to flex-shrink × basis." : "Nothing to share.") }),
          LT.table(["Item", "basis", "grow", "shrink", "final width"], items.map(function (x, i) { return [lab(i), x.basis + "px", x.grow, x.shrink, LT.fmt(r.sizes[i], 2) + "px"]; })));
      } else math.append(h("p.lt-note", "Give every item a flex-basis in px (row, nowrap) to see the free-space sum worked out. With basis auto the browser measures each item's content first."));
      ictl.innerHTML = "";
      var t0 = it[sel];
      ictl.append(h("b", "Item " + lab(sel) + " (click a box to pick another)"), LT.row(
        LT.field("flex-grow", LT.select(["0", "1", "2", "3"], t0.grow, function () { t0.grow = +this.value; draw(); }, "flex-grow")),
        LT.field("flex-shrink", LT.select(["0", "1", "2"], t0.shrink, function () { t0.shrink = +this.value; draw(); }, "flex-shrink")),
        LT.field("flex-basis", LT.select(["auto", "0", "60px", "100px", "150px", "200px"], t0.basis, function () { t0.basis = this.value; draw(); }, "flex-basis")),
        LT.field("align-self", LT.select(["auto", "flex-start", "center", "flex-end", "stretch"], t0.self, function () { t0.self = this.value; draw(); }, "align-self")),
        LT.field("order", LT.select(["-1", "0", "1", "2"], t0.order, function () { t0.order = +this.value; draw(); }, "order"))));
    }
    function s(lab, k, opts) { return LT.field(lab, LT.select(opts, st[k], function () { st[k] = this.value; draw(); }, lab)); }
    el.append(LT.row(s("flex-direction", "dir", ["row", "row-reverse", "column", "column-reverse"]), s("justify-content", "jc", ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"]),
      s("align-items", "ai", ["stretch", "flex-start", "center", "flex-end", "baseline"]), s("flex-wrap", "wrap", ["nowrap", "wrap"])),
      LT.row(LT.slider("gap", 0, 40, 1, st.gap, function (v) { st.gap = v; draw(); }, function (v) { return v + "px"; }), LT.slider("items", 1, 8, 1, st.n, function (v) { st.n = v; sel = Math.min(sel, v - 1); draw(); }), LT.slider("container width", 200, 720, 10, st.w, function (v) { st.w = v; draw(); }, function (v) { return v + "px"; })),
      ictl, box, h("div.lt-split", css, math));
    draw();
  });

  /* ===================== grid playground ===================== */
  function tokens(s) { var out = [], d = 0, cur = ""; s.trim().split("").forEach(function (ch) { if (ch === "(") d++; if (ch === ")") d--; if (/\s/.test(ch) && d === 0) { if (cur) out.push(cur); cur = ""; } else cur += ch; }); if (cur) out.push(cur); return out; }
  W.tracks = function (tpl, width, gap) { // -> {tracks:[{def,size}], note}
    var list = [], auto = null, toks = tokens(tpl);
    toks.forEach(function (t) {
      var m = /^repeat\(\s*([^,]+),(.*)\)$/i.exec(t);
      if (m) {
        var inner = tokens(m[2]), cnt = m[1].trim();
        if (/^auto-(fit|fill)$/.test(cnt)) {
          var mm = /^minmax\(\s*([\d.]+)px\s*,/.exec(inner[0] || "") || /^([\d.]+)px$/.exec(inner[0] || "");
          if (!mm) throw new Error("repeat(" + cnt + ", ...) needs a size like minmax(200px, 1fr) or 200px");
          var mn = +mm[1]; var n = Math.max(1, Math.floor((width + gap) / (mn + gap)));
          auto = { kind: cnt, min: mn, n: n };
          for (var i = 0; i < n; i++) list.push(inner[0]);
        } else { var k = parseInt(cnt, 10); if (!(k > 0) || k > 60) throw new Error("repeat needs a count from 1 to 60"); for (var j = 0; j < k; j++) inner.forEach(function (x) { list.push(x); }); }
      } else list.push(t);
    });
    if (!list.length) throw new Error("Write at least one track, for example 1fr 1fr");
    var tr = list.map(function (d) {
      var m;
      if ((m = /^([\d.]+)px$/.exec(d))) return { def: d, fix: +m[1] };
      if ((m = /^([\d.]+)%$/.exec(d))) return { def: d, fix: width * m[1] / 100 };
      if ((m = /^([\d.]+)fr$/.exec(d))) return { def: d, fr: +m[1] };
      if ((m = /^minmax\(\s*([\d.]+)px\s*,\s*([\d.]+)fr\s*\)$/.exec(d))) return { def: d, fr: +m[2], min: +m[1] };
      if ((m = /^minmax\(\s*([\d.]+)px\s*,\s*([\d.]+)px\s*\)$/.exec(d))) return { def: d, fix: +m[2] };
      if (d === "auto") return { def: d, fr: 1, auto: true };
      throw new Error("Unknown track size: " + d);
    });
    var frozen = true;
    while (frozen) {
      frozen = false;
      var fixed = gap * (tr.length - 1), fr = 0;
      tr.forEach(function (t) { if (t.fix != null || t.frz != null) fixed += t.fix != null ? t.fix : t.frz; else fr += t.fr; });
      var unit = fr ? Math.max(0, width - fixed) / fr : 0;
      tr.forEach(function (t) { if (t.fix == null && t.frz == null) { t.size = t.fr * unit; if (t.min != null && t.size < t.min) { t.frz = t.min; frozen = true; } } });
    }
    tr.forEach(function (t) { if (t.fix != null) t.size = t.fix; else if (t.frz != null) t.size = t.frz; });
    return { tracks: tr, auto: auto };
  };
  W.placeDesc = function (v, n) { // grid-column value -> words
    v = (v || "").trim(); if (!v || v === "auto") return "placed by the browser";
    var p = v.split("/").map(function (x) { return x.trim(); }), a = p[0], b = p[1];
    function line(x) { var k = parseInt(x, 10); return k < 0 ? n + 2 + k : k; }
    var sm = /^span\s+(\d+)$/.exec(a);
    if (sm && !b) return "covers " + sm[1] + " track(s), start chosen by the browser";
    if (/^-?\d+$/.test(a) && !b) return "track " + line(a) + " (line " + line(a) + " to " + (line(a) + 1) + ")";
    if (/^-?\d+$/.test(a) && b) { var sb = /^span\s+(\d+)$/.exec(b), s = line(a), e = sb ? s + +sb[1] : line(b); if (e < s) { var tmp = s; s = e; e = tmp; } return "lines " + s + " to " + e + ": covers " + (e - s) + " track(s)"; }
    return "value not understood here, the browser will still try it";
  };
  LT.register("grid", function (el, cfg) {
    var pres = cfg.presets || [{ name: "Example", cols: "1fr 2fr", rows: "", gap: 10, items: ["A", "B", "C"] }];
    var st = {}, view = h("div"), err = LT.err(), css = h("div.wb-code"), tbl = h("div"), cols = LT.input("", { on: draw, label: "columns" }), rows = LT.input("", { on: draw, label: "rows" }), place = ta("", 6, draw);
    var gs = LT.slider("gap", 0, 30, 1, 10, function (v) { st.gap = v; draw(); }, function (v) { return v + "px"; });
    var ws = LT.slider("container width", 240, 1100, 10, 600, function (v) { st.w = v; draw(); }, function (v) { return v + "px"; });
    function load(p) { st = { gap: p.gap == null ? 10 : p.gap, w: p.w || 600, items: p.items || ["A", "B", "C"] }; cols.value = p.cols; rows.value = p.rows || ""; place.value = (p.place || []).join("\n"); gs.set(st.gap); ws.set(st.w); draw(); }
    function draw() {
      err.textContent = ""; view.innerHTML = ""; tbl.innerHTML = "";
      var r; try { r = W.tracks(cols.value || "1fr", st.w, st.gap); } catch (e) { err.textContent = e.message; return; }
      var rules = {}; place.value.split("\n").forEach(function (ln) { var m = /^\s*([\w-]+)\s*:\s*(.*)$/.exec(ln); if (!m) return; var o = {}; m[2].split(";").forEach(function (d) { var mm = /^\s*(grid-column|grid-row)\s*:\s*(.+?)\s*$/.exec(d); if (mm) o[mm[1]] = mm[2]; }); rules[m[1]] = o; });
      var g = h("div.wb-grid", { style: { "grid-template-columns": cols.value, "grid-template-rows": rows.value || "", gap: st.gap + "px", width: st.w + "px", "font-size": ".8rem" } });
      st.items.forEach(function (n) { var o = rules[n] || {}; g.appendChild(h("div.sp", { style: { "grid-column": o["grid-column"] || "", "grid-row": o["grid-row"] || "", "min-height": "2.4rem" } }, n)); });
      view.append(h("div", { style: { "overflow-x": "auto" } }, g));
      var x = 0, lines = [];
      r.tracks.forEach(function (t, i) { lines.push("line " + (i + 1) + " at " + LT.fmt(x, 1) + "px"); x += t.size + (i < r.tracks.length - 1 ? st.gap : 0); });
      lines.push("line " + (r.tracks.length + 1) + " at " + LT.fmt(x, 1) + "px");
      tbl.append(r.auto ? h("p.lt-note", { html: r.auto.kind + ": (" + st.w + " + " + st.gap + ") ÷ (" + r.auto.min + " + " + st.gap + ") rounded down gives <b>" + r.auto.n + "</b> column(s) at this width." }) : null,
        LT.table(["Track", "Written as", "Width"], r.tracks.map(function (t, i) { return [i + 1, esc(t.def), LT.fmt(t.size, 1) + "px" + (t.auto ? " (auto: really sized by content)" : "")]; })),
        h("p.lt-note", lines.join(", ")),
        Object.keys(rules).length ? LT.table(["Item", "grid-column", "grid-row"], Object.keys(rules).map(function (k) { var o = rules[k]; return [esc(k), esc(o["grid-column"] || "auto") + "<br><small>" + W.placeDesc(o["grid-column"], r.tracks.length) + "</small>", esc(o["grid-row"] || "auto")]; })) : null);
      css.textContent = ".container {\n  display: grid;\n  grid-template-columns: " + cols.value + ";\n" + (rows.value ? "  grid-template-rows: " + rows.value + ";\n" : "") + "  gap: " + st.gap + "px;\n}\n" + place.value.split("\n").filter(function (l) { return /:/.test(l); }).map(function (l) { var m = /^\s*([\w-]+)\s*:\s*(.*)$/.exec(l); return m ? "." + m[1] + " { " + m[2].trim() + " }" : ""; }).join("\n");
    }
    el.append(presetBar(pres, load), LT.row(LT.field("grid-template-columns", cols), LT.field("grid-template-rows (optional)", rows)), LT.row(gs, ws),
      LT.field("Placement: one item per line, like  A: grid-column: span 2; grid-row: 1", place), err, view, h("div.lt-split", tbl, css));
    load(pres[0]);
  });

  /* ===================== responsive breakpoints ===================== */
  W.mq = function (q, w) { var m = /(min|max)-width\s*:\s*(\d+)px/.exec(q); if (!m) return true; return m[1] === "max" ? w <= +m[2] : w >= +m[2]; };
  LT.register("breakpoints", function (el, cfg) {
    var st = { w: cfg.w || 1000, meta: true, min: cfg.min || 200, gap: cfg.gap || 20 }, view = h("div"), info = h("div");
    function draw() {
      view.innerHTML = ""; info.innerHTML = "";
      var lw = !st.meta && st.w < 980 ? 980 : st.w, scale = st.w / lw;
      var stage = h("div", { style: { width: lw + "px", transform: "scale(" + scale + ")", "transform-origin": "0 0" } });
      var holder = h("div.wb-stage", { style: { width: st.w + "px", "max-width": "none", padding: "0", overflow: "hidden" } }, stage);
      if (cfg.mode === "gallery") {
        var n = Math.max(1, Math.floor((lw + st.gap) / (st.min + st.gap))), cw = (lw - st.gap * (n - 1)) / n;
        var g = h("div", { style: { display: "grid", "grid-template-columns": "repeat(" + n + ", 1fr)", gap: st.gap + "px", padding: "0" } });
        (cfg.items || ["Item 1", "Item 2", "Item 3", "Item 4", "Item 5", "Item 6"]).forEach(function (t) { g.appendChild(h("div.wb-box", { style: { "min-height": "3rem" } }, t)); });
        stage.appendChild(g);
        info.append(LT.stats([["Layout width", lw + "px"], ["Columns", n], ["Each column", LT.fmt(cw, 1) + "px"]]), h("p.lt-note", { html: "repeat(auto-fit, minmax(" + st.min + "px, 1fr)): (" + lw + " + " + st.gap + ") ÷ (" + st.min + " + " + st.gap + ") rounded down = " + n + ". No media query was needed." }));
      } else {
        var place = {}, cols = 12, active = [];
        (cfg.rules || []).forEach(function (r) {
          if (r.q !== "default" && !W.mq(r.q, lw)) return;
          active.push(r.q); if (r.cols) cols = r.cols;
          Object.keys(r.place || {}).forEach(function (k) { place[k] = r.place[k]; });
        });
        var g2 = h("div", { style: { display: "grid", "grid-template-columns": "repeat(" + cols + ", 1fr)", gap: "6px" } });
        (cfg.regions || []).forEach(function (k) { var p = place[k] || ["1 / -1"]; g2.appendChild(h("div.wb-box", { style: { "grid-column": p[0], "grid-row": p[1] || "auto", "min-height": "2.4rem" } }, k)); });
        stage.appendChild(g2);
        info.append(LT.stats([["Layout width", lw + "px"], ["Columns", cols]]), LT.table(["Media query", "Applies now?"], (cfg.rules || []).map(function (r) { var on = active.indexOf(r.q) >= 0; return [r.q === "default" ? "default rules" : "@media (" + esc(r.q) + ")", on ? "<span class=\"lt-good\">yes</span>" : "no"]; }), { hi: function (i) { return active.indexOf(cfg.rules[i].q) >= 0; } }));
      }
      if (!st.meta && st.w < 980) info.append(h("p.lt-badc", "No viewport meta tag: the phone pretends to be 980px wide and shrinks the whole page to " + Math.round(scale * 100) + "%. Text becomes tiny and the media queries never fire."));
      holder.style.height = Math.max(120, (stage.scrollHeight || 260) * scale) + "px";
      view.append(h("div", { style: { "overflow-x": "auto" } }, holder));
    }
    var meta = h("input", { type: "checkbox", checked: true }); meta.addEventListener("change", function () { st.meta = meta.checked; draw(); });
    var sw = LT.slider("screen width", 320, 1300, 10, st.w, function (v) { st.w = v; draw(); }, function (v) { return v + "px"; });
    el.append(LT.row(sw,
      h("label.lt-field", h("span", "viewport meta tag"), meta)),
      h("div.lt-acts", [["Phone", 360], ["Tablet", 800], ["Laptop", 1280]].map(function (d) { return LT.btn(d[0] + " " + d[1], function () { st.w = d[1]; sw.set(d[1]); draw(); }); })),
      cfg.mode === "gallery" ? LT.row(LT.slider("min column", 120, 320, 10, st.min, function (v) { st.min = v; draw(); }, function (v) { return v + "px"; }), LT.slider("gap", 0, 40, 2, st.gap, function (v) { st.gap = v; draw(); }, function (v) { return v + "px"; })) : null,
      info, view);
    draw();
  });

  /* ===================== array methods step by step ===================== */
  function show(v) { try { return v === undefined ? "undefined" : typeof v === "string" ? JSON.stringify(v) : JSON.stringify(v) || String(v); } catch (e) { return String(v); } }
  W.show = show;
  W.arrayRun = function (arr, method, fnSrc, args) { // -> {frames:[{i, x, ret, acc, part}], result, after}
    var a = arr.slice(), frames = [], fn = null, part = [];
    if (!/^(slice|splice)$/.test(method)) {
      fn = new Function("return (" + fnSrc + ")")();
      if (typeof fn !== "function") throw new Error("The callback must be a function, for example x => x * 2");
    }
    var res;
    if (method === "reduce") {
      var hasInit = args.trim() !== "", init = hasInit ? JSON.parse(args) : undefined;
      if (!a.length && !hasInit) throw new Error("reduce() of an empty array needs an initial value");
      res = hasInit ? a.reduce(function (acc, x, i) { var r = fn(acc, x, i); frames.push({ i: i, x: x, acc: acc, ret: r }); return r; }, init) : a.reduce(function (acc, x, i) { var r = fn(acc, x, i); frames.push({ i: i, x: x, acc: acc, ret: r }); return r; });
    } else if (method === "slice" || method === "splice") {
      var p = args.trim() ? JSON.parse("[" + args + "]") : [];
      res = method === "slice" ? a.slice.apply(a, p) : a.splice.apply(a, p);
    } else {
      res = a[method](function (x, i) {
        var r = fn(x, i);
        if (method === "map") part.push(r); else if (method === "filter" && r) part.push(x);
        frames.push({ i: i, x: x, ret: r, part: part.slice() });
        return r;
      });
    }
    return { frames: frames, result: res, after: a };
  };
  var AM = {
    forEach: "Calls the function for each item and returns undefined. Use it to print or update.", map: "Returns a new array of the same length, made of what the function returns.",
    filter: "Returns a new array with only the items for which the function returns a truthy value.", find: "Returns the first item for which the function is truthy, then stops. undefined if none.",
    findIndex: "Like find, but returns the index (or -1).", some: "true as soon as one item passes, then stops.", every: "false as soon as one item fails, then stops.",
    reduce: "Carries an accumulator through the array and returns one value. The box under Arguments is the initial value.",
    slice: "slice(start, end) copies part of the array. The original does not change. end is not included.", splice: "splice(start, deleteCount, ...items) removes and inserts in the original array and returns the removed items."
  };
  LT.register("array-methods", function (el, cfg) {
    var pres = cfg.presets || [{ name: "map", data: "[1, 2, 3]", m: "map", fn: "x => x * 2", args: "" }];
    var data = LT.input("", { on: run, label: "Array" }), m = LT.select(Object.keys(AM), "map", run, "Method"), fn = LT.input("", { on: run, label: "Callback" }), args = LT.input("", { on: run, label: "Arguments", size: 12 });
    data.style.width = "100%"; fn.style.width = "100%";
    var err = LT.err(), cells = h("div.lt-cells"), ex = h("div.lt-explain"), resBox = h("div"), help = h("p.lt-note"), R = null;
    var pl = LT.player({ frames: 1, render: frame });
    function frame(i) {
      cells.innerHTML = ""; ex.textContent = ""; if (!R) return;
      var f = R.frames[i];
      var src = R.src;
      src.forEach(function (x, k) { cells.appendChild(h("div.lt-cell" + (f && f.i === k ? ".cmp" : f && k < f.i ? ".done" : ""), show(x), h("small", "[" + k + "]"))); });
      var M = m.value;
      if (!f) { ex.textContent = R.frames.length || /^(slice|splice)$/.test(M) ? "" : "The callback was never called (empty array)."; return; }
      var line = M === "reduce" ? "Call " + (i + 1) + ": acc = " + show(f.acc) + ", x = " + show(f.x) + " → returns " + show(f.ret) + (i === R.frames.length - 1 ? ". That is the final result." : ", the new acc.")
        : "Call " + (i + 1) + ": x = " + show(f.x) + " (index " + f.i + ") → returns " + show(f.ret) + ". ";
      if (M === "filter") line += f.ret ? "Truthy, so the item is kept." : "Falsy, so the item is dropped.";
      if (M === "map") line += "This becomes item " + f.i + " of the new array.";
      if (/^(find|findIndex|some)$/.test(M) && f.ret) line += "Truthy, so " + M + " stops here.";
      if (M === "every" && !f.ret) line += "Falsy, so every stops here.";
      if (f.part && /^(map|filter)$/.test(M)) line += " New array so far: " + show(f.part);
      ex.textContent = line;
    }
    function run() {
      err.textContent = ""; resBox.innerHTML = ""; help.textContent = AM[m.value] || "";
      var arr; try { arr = JSON.parse(data.value); if (!Array.isArray(arr)) throw 0; } catch (e) { err.textContent = "Write the array as JSON, for example [10, 25, 3] or [{\"name\": \"Ali\", \"cgpa\": 3.4}]."; R = null; pl.reset(1); return; }
      try { R = W.arrayRun(arr, m.value, fn.value, args.value); R.src = arr; }
      catch (e) { err.textContent = "Error: " + e.message; R = null; pl.reset(1); return; }
      pl.reset(Math.max(1, R.frames.length));
      resBox.append(LT.table(null, [["Returned", "<b>" + esc(show(R.result)) + "</b>"], ["Original array after", esc(show(R.after)) + (show(R.after) === show(arr) ? " (unchanged)" : " <span class=\"lt-badc\">(changed!)</span>")], ["Callback calls", R.frames.length]]));
    }
    function load(p) { data.value = p.data; m.value = p.m; fn.value = p.fn || ""; args.value = p.args || ""; run(); }
    el.append(presetBar(pres, load), LT.field("Array (JSON)", data), LT.row(LT.field("Method", m), LT.field("Arguments / initial value", args)), LT.field("Callback (arrow function)", fn), help, err, pl.el, cells, ex, resBox);
    load(pres[0]);
  });

  /* ===================== == versus === ===================== */
  var VALS = [["0", 0], ["1", 1], ["\"0\"", "0"], ["\"1\"", "1"], ["\"\"", ""], ["\" \"", " "], ["\"abc\"", "abc"], ["true", true], ["false", false], ["null", null], ["undefined", undefined], ["NaN", NaN], ["[]", []], ["[0]", [0]], ["{}", {}]];
  function typ(v) { return v === null ? "null" : typeof v; }
  function toPrim(o) { var v = o.valueOf(); return v !== o && typeof v !== "object" ? v : String(o); }
  W.loose = function (x, y, steps) {
    steps = steps || [];
    if (steps.length > 8) return { r: x == y, steps: steps }; // safety
    var tx = typ(x), ty = typ(y);
    if (tx === ty || (tx === "object" && ty === "object")) {
      steps.push("Same type (" + tx + "), so compare like ===" + (tx === "object" ? ": two different objects are never equal" : Number.isNaN(x) || Number.isNaN(y) ? ": NaN is not equal to anything, even NaN" : "") + ".");
      return { r: x === y, steps: steps };
    }
    if ((x == null) && (y == null)) { steps.push("null and undefined are loosely equal to each other and nothing else."); return { r: true, steps: steps }; }
    if (x == null || y == null) { steps.push((x == null ? show(x) : show(y)) + " is only loosely equal to null or undefined, so the answer is false."); return { r: false, steps: steps }; }
    if (tx === "boolean") { steps.push("Boolean " + x + " becomes the number " + Number(x) + "."); return W.loose(Number(x), y, steps); }
    if (ty === "boolean") { steps.push("Boolean " + y + " becomes the number " + Number(y) + "."); return W.loose(x, Number(y), steps); }
    if (tx === "number" && ty === "string") { steps.push("String " + show(y) + " becomes the number " + Number(y) + "."); return W.loose(x, Number(y), steps); }
    if (tx === "string" && ty === "number") { steps.push("String " + show(x) + " becomes the number " + Number(x) + "."); return W.loose(Number(x), y, steps); }
    if (tx === "object") { var p = toPrim(x); steps.push("The object " + show(x) + " becomes the primitive " + show(p) + "."); return W.loose(p, y, steps); }
    if (ty === "object") { var q = toPrim(y); steps.push("The object " + show(y) + " becomes the primitive " + show(q) + "."); return W.loose(x, q, steps); }
    return { r: x == y, steps: steps };
  };
  W.VALS = VALS;
  LT.register("equality", function (el, cfg) {
    var names = VALS.map(function (v, i) { return [i, v[0]]; }), A = cfg.a || 0, B = cfg.b == null ? 2 : cfg.b;
    var sa = LT.select(names, A, function () { A = +sa.value; draw(); }, "Left value"), sb = LT.select(names, B, function () { B = +sb.value; draw(); }, "Right value");
    var out = h("div"), grid = h("div");
    function draw() {
      var x = VALS[A][1], y = VALS[B][1], L = W.loose(x, y), S = x === y;
      out.innerHTML = "";
      out.append(LT.table(["Expression", "Result"], [
        ["<code>" + esc(VALS[A][0]) + " == " + esc(VALS[B][0]) + "</code>", "<b class=\"" + (L.r ? "lt-good" : "lt-badc") + "\">" + L.r + "</b>"],
        ["<code>" + esc(VALS[A][0]) + " === " + esc(VALS[B][0]) + "</code>", "<b class=\"" + (S ? "lt-good" : "lt-badc") + "\">" + S + "</b>"],
        ["<code>typeof</code>", typ(x) === "null" ? "\"object\" (null is a famous quirk)" : "\"" + typ(x) + "\" and \"" + (typ(y) === "null" ? "object" : typ(y)) + "\""]]),
        h("b", "How == decides"), h("ol.wb-warn", L.steps.map(function (s) { return h("li", s); })),
        h("p.lt-note", S ? "=== is true only when type and value are both the same." : "=== never converts types: " + (typ(x) !== typ(y) ? "different types, so false at once." : "same type but different value (or different objects).")));
    }
    var keys = cfg.grid || [0, 2, 4, 7, 8, 9, 10, 11, 12];
    var t = h("table.lt-tbl.wb-tbl"), hr = h("tr", h("th", "=="));
    keys.forEach(function (k) { hr.appendChild(h("th", VALS[k][0])); }); t.appendChild(h("thead", hr));
    var tb = h("tbody"); keys.forEach(function (i) {
      var tr = h("tr", h("th", VALS[i][0]));
      keys.forEach(function (j) { var r = VALS[i][1] == VALS[j][1]; tr.appendChild(h("td" + (r ? ".y" : ".n"), { style: { cursor: "pointer" }, onclick: function () { A = i; B = j; sa.value = i; sb.value = j; draw(); } }, r ? "true" : "false")); });
      tb.appendChild(tr);
    }); t.appendChild(tb);
    grid.append(h("p.lt-note", "The == table for some tricky values. Click a cell to see why. Every value written as [] or {} is a new object here."), h("div.lt-tw", t));
    el.append(LT.row(LT.field("Left", sa), LT.field("Right", sb)), out, grid);
    draw();
  });

  /* ===================== event loop ===================== */
  function L(s) { return { L: s }; } function T(ms, b) { return { T: ms, b: b }; } function P(b, nx) { return { P: b, nx: nx }; } function N(b) { return { N: b }; } function I(b) { return { I: b }; } function F(ms, b) { return { F: ms, b: b }; } function A(n) { return { A: n }; }
  var AW = { aw: 1 };
  var EL = {
    "timer-promise": { name: "setTimeout versus a promise", code: "console.log(\"A\");\nsetTimeout(() => console.log(\"B\"), 0);\nPromise.resolve().then(() => console.log(\"C\"));\nconsole.log(\"D\");", prog: [L("A"), T(0, [L("B")]), P([L("C")]), L("D")] },
    "async-await": { name: "async and await", code: "async function f() {\n  console.log(\"2\");\n  await null;\n  console.log(\"4\");\n}\nconsole.log(\"1\");\nsetTimeout(() => console.log(\"6\"), 0);\nf();\nPromise.resolve().then(() => console.log(\"5\"));\nconsole.log(\"3\");", fns: { f: [L("2"), AW, L("4")] }, prog: [L("1"), T(0, [L("6")]), A("f"), P([L("5")]), L("3")] },
    "fetch-users": { name: "fetch with a timer", code: "console.log(\"Loading\");\nfetch(url)                 // the reply takes about 300 ms\n  .then(() => console.log(\"Users\"));\nsetTimeout(() => console.log(\"Timer\"), 100);\nconsole.log(\"Done\");", prog: [L("Loading"), F(300, [L("Users")]), T(100, [L("Timer")]), L("Done")] },
    "chain": { name: "then chain and nested timer", code: "setTimeout(() => {\n  console.log(\"T1\");\n  Promise.resolve().then(() => console.log(\"P-in-T1\"));\n}, 0);\nsetTimeout(() => console.log(\"T2\"), 0);\nPromise.resolve()\n  .then(() => console.log(\"P1\"))\n  .then(() => console.log(\"P2\"));\nconsole.log(\"S\");", prog: [T(0, [L("T1"), P([L("P-in-T1")])]), T(0, [L("T2")]), P([L("P1")], P([L("P2")])), L("S")] },
    "node-order": { node: 1, name: "Lab 14 Part A", code: "console.log(\"A1\");\nsetTimeout(() => console.log(\"A5\"), 0);\nsetImmediate(() => console.log(\"A6\"));\nPromise.resolve().then(() => console.log(\"A4\"));\nprocess.nextTick(() => console.log(\"A3\"));\nconsole.log(\"A2\");", prog: [L("A1"), T(0, [L("A5")]), I([L("A6")]), P([L("A4")]), N([L("A3")]), L("A2")] },
    "node-io": { node: 1, name: "inside an I/O callback", code: "fs.readFile(\"data.txt\", () => {\n  console.log(\"read\");\n  setTimeout(() => console.log(\"timeout\"), 0);\n  setImmediate(() => console.log(\"immediate\"));\n  process.nextTick(() => console.log(\"tick\"));\n});\nconsole.log(\"start\");", prog: [F(5, [L("read"), T(0, [L("timeout")]), I([L("immediate")]), N([L("tick")])]), L("start")] },
    "node-ticks": { node: 1, name: "nextTick inside a promise", code: "Promise.resolve().then(() => {\n  console.log(\"P1\");\n  process.nextTick(() => console.log(\"T2\"));\n}).then(() => console.log(\"P2\"));\nprocess.nextTick(() => console.log(\"T1\"));\nconsole.log(\"S\");", prog: [P([L("P1"), N([L("T2")])], P([L("P2")])), N([L("T1")]), L("S")] }
  };
  W.EL = EL;
  W.loopSim = function (pre) {
    var node = !!pre.node, st = { stack: [], web: [], macro: [], micro: [], tick: [], check: [], out: [] }, frames = [], now = 0, seq = 0, race = false;
    function chip(t) { return t.label; }
    function snap(msg) { frames.push({ msg: msg, stack: st.stack.slice(), web: st.web.map(function (w) { return w.label; }), macro: st.macro.map(chip), micro: st.micro.map(chip), tick: st.tick.map(chip), check: st.check.map(chip), out: st.out.slice() }); }
    function run(ops, fname) {
      for (var i = 0; i < ops.length; i++) {
        var o = ops[i];
        if (o.aw) { if (st.stack[st.stack.length - 1] === fname + "()") st.stack.pop(); st.micro.push({ label: fname + "() after await", body: ops.slice(i + 1), fname: fname }); snap("await pauses " + fname + "() and returns to the caller. The rest of " + fname + "() waits in the microtask queue."); return; }
        if (o.L != null) { st.out.push(o.L); snap("console.log prints " + o.L + " at once: this is synchronous code."); }
        else if (o.T != null) { var d = node ? Math.max(1, o.T) : o.T; st.web.push({ k: "timer", due: now + d, seq: seq++, body: o.b, label: "timer " + o.T + "ms" }); snap("setTimeout hands the callback to the " + (node ? "timers list (libuv)" : "browser's timer (a Web API)") + ". It does not wait."); }
        else if (o.P) { st.micro.push({ label: "then callback", body: o.P, nx: o.nx }); snap("The promise is already resolved, so its then callback goes straight into the microtask queue."); }
        else if (o.N) { st.tick.push({ label: "nextTick callback", body: o.N }); snap("process.nextTick puts the callback in the nextTick queue."); }
        else if (o.I) { st.check.push({ label: "immediate callback", body: o.I }); snap("setImmediate puts the callback in the check queue."); }
        else if (o.F != null) { st.web.push({ k: node ? "io" : "fetch", due: now + o.F, seq: seq++, body: o.b, label: node ? "file read" : "fetch request" }); snap(node ? "fs.readFile hands the read to libuv and returns at once." : "fetch starts a network request in the browser and returns a pending promise."); }
        else if (o.A) { st.stack.push(o.A + "()"); snap("Calling " + o.A + "(): it runs synchronously until its first await."); run(pre.fns[o.A], o.A); }
      }
      if (fname && st.stack[st.stack.length - 1] === fname + "()") { st.stack.pop(); snap(fname + "() finished."); }
    }
    function task(t, from) {
      st.stack.push(t.label); snap("The event loop takes the " + t.label + " from the " + from + " and runs it.");
      if (t.fname) { st.stack.pop(); st.stack.push(t.fname + "()"); run(t.body, t.fname); }
      else { run(t.body); st.stack.pop(); }
      if (t.nx) { st.micro.push({ label: "next then callback", body: t.nx.P, nx: t.nx.nx }); snap("That then callback returned, so the next then in the chain is queued as a microtask."); }
      else snap("The call stack is empty again.");
    }
    function drain() {
      var g = 0;
      while ((st.micro.length || (node && st.tick.length)) && g++ < 100) {
        if (node) { while (st.tick.length) task(st.tick.shift(), "nextTick queue"); while (st.micro.length) task(st.micro.shift(), "microtask queue"); }
        else task(st.micro.shift(), "microtask queue");
      }
    }
    st.stack.push(node ? "main module" : "main script"); snap("The script starts on the call stack.");
    run(pre.prog); st.stack.pop(); snap("The synchronous code is finished. Now the queues are checked." + (node ? " nextTick first, then microtasks." : " Microtasks first."));
    var top = { t: 0, i: 0 }; pre.prog.forEach(function (o) { if (o.T != null && o.T <= 1) top.t = 1; if (o.I) top.i = 1; }); race = node && top.t && top.i;
    drain();
    var guard = 0;
    if (!node) {
      while (guard++ < 100) {
        if (!st.macro.length) {
          if (!st.web.length) break;
          st.web.sort(function (a, b) { return a.due - b.due || a.seq - b.seq; });
          var w = st.web.shift(); now = Math.max(now, w.due);
          if (w.k === "fetch") { st.micro.push({ label: "then (response)", body: w.body }); snap("The network reply arrives, the promise resolves and its then callback joins the microtask queue."); drain(); continue; }
          st.macro.push({ label: "timeout callback", body: w.body }); snap("The " + w.label + " timer is done, so its callback moves to the task queue.");
          continue;
        }
        task(st.macro.shift(), "task queue"); drain();
      }
    } else {
      now = 1;
      while ((st.web.length || st.check.length) && guard++ < 50) {
        var ran = false;
        var due = st.web.filter(function (w) { return w.k === "timer" && w.due <= now; }).sort(function (a, b) { return a.due - b.due || a.seq - b.seq; });
        if (due.length) snap("Event loop: timers phase.");
        due.forEach(function (w) { st.web.splice(st.web.indexOf(w), 1); task({ label: "timeout callback", body: w.body }, "timers list"); drain(); ran = true; });
        var io = st.web.filter(function (w) { return w.k === "io" && w.due <= now; });
        if (io.length) snap("Event loop: poll phase (I/O callbacks).");
        io.forEach(function (w) { st.web.splice(st.web.indexOf(w), 1); task({ label: "readFile callback", body: w.body }, "poll queue"); drain(); ran = true; });
        var ck = st.check.splice(0); if (ck.length) snap("Event loop: check phase (setImmediate).");
        ck.forEach(function (c) { task(c, "check queue"); drain(); ran = true; });
        if (!ran && st.web.length) now = Math.min.apply(null, st.web.map(function (w) { return w.due; }));
      }
    }
    snap("Everything has run. Final output: " + st.out.join(", "));
    return { frames: frames, out: st.out, race: race };
  };
  LT.register("event-loop", function (el, cfg) {
    var keys = (cfg.presets || ["timer-promise"]).filter(function (k) { return EL[k]; }), R, cur;
    var node = !!EL[keys[0]].node;
    var codeBox = h("div.wb-code"), lanes = h("div.wb-lanes"), ex = h("div.lt-explain"), out = h("div.lt-out"), guess = LT.input("", { label: "Your prediction", ph: "for example A D C B" }), gres = h("p"), note = h("p.lt-note");
    var pl = LT.player({ frames: 1, render: function (i) {
      var f = R.frames[i]; lanes.innerHTML = "";
      var L2 = [["Call stack", f.stack.slice().reverse(), ""], [node ? "libuv (timers, I/O)" : "Web APIs", f.web, "v"]];
      if (node) L2.push(["nextTick queue", f.tick, "r"]);
      L2.push(["Microtask queue", f.micro, "t"]);
      if (node) L2.push(["Check queue (setImmediate)", f.check, "r"]); else L2.push(["Task queue", f.macro, "r"]);
      L2.forEach(function (l) { lanes.appendChild(h("div.wb-lane", h("b", l[0]), l[1].map(function (x) { return h("span.wb-chip" + (l[2] ? "." + l[2] : ""), x); }))); });
      ex.textContent = f.msg; out.textContent = f.out.join("\n");
    } });
    function load(k) { cur = EL[k]; R = W.loopSim(cur); codeBox.textContent = cur.code; gres.textContent = ""; note.textContent = R.race ? "Note: when setTimeout(fn, 0) and setImmediate are both scheduled from the main module, Node does not promise which runs first. This run shows the timer first; sometimes A6 prints before A5." : ""; pl.reset(R.frames.length); }
    function check() {
      var g = guess.value.split(/[\s,]+/).filter(Boolean), ok = g.join("|") === R.out.join("|");
      gres.innerHTML = ok ? "<b class=\"lt-good\">Right.</b> That is the real order." : "<b class=\"lt-badc\">Not quite.</b> Press Play to watch the queues, or Last to see the answer.";
    }
    el.append(keys.length > 1 ? LT.field("Snippet", LT.select(keys.map(function (k) { return [k, EL[k].name]; }), keys[0], function () { load(this.value); }, "Snippet")) : null,
      codeBox, LT.row(LT.field("Predict the output first (labels in order)", guess), LT.btn("Check my order", check, "primary")), gres, note, pl.el, ex, lanes, h("b", "Console"), out);
    load(keys[0]);
  });

  /* ===================== DOM event propagation (real listeners) ===================== */
  LT.register("propagation", function (el, cfg) {
    var names = cfg.names || ["div#outer", "div#middle", "button#inner"], st = names.map(function () { return { cap: false, bub: true }; }), stop = "none", log = h("div.wb-log"), boxes = [], timer = null;
    var host = h("div");
    function build() {
      host.innerHTML = ""; boxes = [];
      var parent = host;
      names.forEach(function (n, i) {
        var b = h("div.wb-nest", { style: { "margin-left": i ? ".4rem" : "0" } }, h("span", n));
        parent.appendChild(b); boxes.push(b); parent = b;
        ["cap", "bub"].forEach(function (ph) {
          if (!st[i][ph]) return;
          b.addEventListener("click", function (e) {
            var id = n + (ph === "cap" ? " capture" : " bubble");
            var phase = e.eventPhase === 1 ? "capturing" : e.eventPhase === 2 ? "at target" : "bubbling";
            rec.push({ i: i, t: id + " handler (" + phase + ")", sub: "target: " + e.target.dataset.n + ", currentTarget: " + n });
            if (stop === id) { e.stopPropagation(); rec.push({ i: i, t: "stopPropagation() here: the event goes no further", bad: 1 }); }
          }, ph === "cap");
        });
        b.dataset.n = n;
      });
    }
    var rec = [];
    host.addEventListener("click", function () { rec = []; setTimeout(play, 0); }, true);
    function play() {
      if (timer) clearTimeout(timer);
      var items = rec.slice(); rec = []; log.innerHTML = "";
      if (!items.length) { log.appendChild(h("div.dim", "No listener ran. Tick at least one box below.")); return; }
      var k = 0;
      (function step() {
        boxes.forEach(function (b) { b.classList.remove("hit"); });
        if (k >= items.length) { log.appendChild(h("div.dim", "Done: " + items.filter(function (x) { return !x.bad; }).length + " handler(s) ran.")); return; }
        var it = items[k++]; boxes[it.i].classList.add("hit");
        log.appendChild(h("div" + (it.bad ? ".bad" : ".ok"), (k) + ". " + it.t, it.sub ? h("div.dim", it.sub) : null));
        timer = setTimeout(step, 380);
      })();
    }
    var ctl = h("div");
    function controls() {
      ctl.innerHTML = "";
      var opts = [["none", "nowhere"]];
      names.forEach(function (n, i) {
        var c1 = h("input", { type: "checkbox" }), c2 = h("input", { type: "checkbox" }); c1.checked = st[i].cap; c2.checked = st[i].bub;
        c1.addEventListener("change", function () { st[i].cap = c1.checked; build(); controls(); }); c2.addEventListener("change", function () { st[i].bub = c2.checked; build(); controls(); });
        ctl.appendChild(h("div.lt-row", h("code", n), h("label", c1, " capture listener"), h("label", c2, " bubble listener")));
        if (st[i].cap) opts.push([n + " capture", n + " capture handler"]); if (st[i].bub) opts.push([n + " bubble", n + " bubble handler"]);
      });
      if (!opts.some(function (o) { return o[0] === stop; })) stop = "none";
      ctl.appendChild(LT.field("Call e.stopPropagation() in", LT.select(opts, stop, function () { stop = this.value; }, "stopPropagation")));
    }
    el.append(ctl, h("p.lt-note", "Click any box. Real listeners run in the real order, then each one lights up in turn."), h("div.lt-split", host, log), h("div.lt-acts", LT.btn("Reset listeners", function () { st = names.map(function () { return { cap: false, bub: true }; }); stop = "none"; build(); controls(); log.innerHTML = ""; })));
    build(); controls();
  });

  /* ===================== regex tester ===================== */
  LT.register("regex", function (el, cfg) {
    var pres = cfg.presets || [{ name: "Email", re: "^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$", flags: "i", tests: ["ali@uol.edu.pk", "ali@uol"] }];
    var re = LT.input("", { on: run, label: "Pattern" }), fl = LT.input("", { on: run, label: "Flags", size: 4 }), tests = ta("", 6, run), out = h("div"), err = LT.err(), mode = "list", rules = [];
    re.style.width = "100%";
    function run() {
      out.innerHTML = ""; err.textContent = "";
      if (mode === "rules") {
        var pw = tests.value.split("\n")[0] || "", pass = 0;
        var rows = rules.map(function (r) { var ok = false; try { ok = new RegExp(r.re).test(pw); } catch (e) { } if (ok) pass++; return [(ok ? "<b class=\"lt-good\">✔</b> " : "<b class=\"lt-badc\">✘</b> ") + esc(r.tip), "<code>/" + esc(r.re) + "/</code>"]; });
        var lv = pw.length < (cfg.minLen || 8) ? "Too short (fewer than " + (cfg.minLen || 8) + " characters)" : pass <= 2 ? "Weak" : pass === 3 ? "Medium" : "Strong";
        out.append(LT.table(["Rule", "Test"], rows), LT.stats([["Length", pw.length], ["Rules passed", pass + " of " + rules.length], ["Strength", lv]]));
        return;
      }
      var rx; try { rx = new RegExp(re.value, fl.value.replace(/[^gimsuy]/g, "")); } catch (e) { err.textContent = "That pattern has an error: " + e.message; return; }
      var rows2 = tests.value.split("\n").filter(function (s) { return s.length; }).map(function (s) { rx.lastIndex = 0; var ok = rx.test(s); return [esc(s), ok ? "<b class=\"lt-good\">true</b>" : "<b class=\"lt-badc\">false</b>"]; });
      out.append(LT.table(["Text", "pattern.test(text)"], rows2), h("p.lt-note", { html: /^\^.*\$$/.test(re.value) ? "^ and $ make the whole text match, not just a part of it." : "Without ^ and $ the pattern only has to match somewhere inside the text." }));
    }
    function load(p) { mode = p.rules ? "rules" : "list"; rules = p.rules || []; re.value = p.re || ""; fl.value = p.flags || ""; tests.value = (p.tests || []).join("\n"); reRow.hidden = mode === "rules"; lab.textContent = mode === "rules" ? "Type a password on the first line" : "Test texts, one per line"; run(); }
    var reRow = LT.row(LT.field("Pattern (without the slashes)", re), LT.field("Flags", fl)), lab = h("span");
    el.append(presetBar(pres, load), reRow, h("label.lt-field", lab, tests), err, out);
    load(pres[0]);
  });

})();
