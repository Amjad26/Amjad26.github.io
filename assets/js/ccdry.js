/* Compiler Construction dry runs: an animated, step-by-step replay of a lab program on its input.
   Original code for amjad26.github.io (Muhammad Amjad Raza). Licensed with the site under CC BY-NC-ND 4.0.
   Markup: <div class="ccd" data-id="..."><script type="application/json" class="ccd-data">{...}</script></div>
   Spec: {title, badge, rows:[["panelId",...],...], panels:{id:{kind,label,...}}, steps:[{t, n, s:{id:state}}]}
   Panel kinds: table, stack, tape, text, sets, graph. A step only lists the panels that change. */
(function () {
  "use strict";
  if (window.CCDRY) return;
  var SVGNS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function has(arr, v) { return !!arr && arr.indexOf(v) >= 0; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* ---------- panel renderers: draw(box, def, state, prev) ---------- */
  var R = {};

  R.table = function (box, def, s, p) {
    var h = s.h || def.h || [], rows = s.r || [], ph = p && (p.r || []);
    var hl = {}, k;
    (s.hl || []).forEach(function (c) { hl[c[0] + "," + c[1]] = 1; });
    var t = '<table class="ccd-t"><thead><tr>' + h.map(function (x) { return "<th>" + esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>";
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i], prow = ph && ph[i];
      var cls = [];
      if (has(s.hr, i)) cls.push("hr");
      if (has(s.dr, i)) cls.push("drop");
      if (p && !prow) cls.push("new");
      t += "<tr" + (cls.length ? ' class="' + cls.join(" ") + '"' : "") + ">";
      for (var j = 0; j < row.length; j++) {
        var c = [];
        if (hl[i + "," + j]) c.push("hl");
        if (p && prow && String(prow[j] == null ? "" : prow[j]) !== String(row[j] == null ? "" : row[j])) c.push("chg");
        if (j === 0 && def.rowhead !== false) c.push("rh");
        t += "<td" + (c.length ? ' class="' + c.join(" ") + '"' : "") + ">" + esc(row[j]) + "</td>";
      }
      t += "</tr>";
    }
    t += "</tbody></table>";
    if (s.cap) t += '<p class="ccd-cap">' + esc(s.cap) + "</p>";
    box.innerHTML = '<div class="ccd-tw">' + t + "</div>";
    k = box.querySelector("td.hl,tr.hr,td.chg");
    if (k) scrollInto(box.firstChild, k);
  };

  R.stack = function (box, def, s, p) {
    var it = s.items || [], pit = (p && p.items) || null, same0 = 0;
    if (pit) while (same0 < it.length && same0 < pit.length && it[same0] === pit[same0]) same0++;
    else same0 = it.length;
    var html = '<div class="ccd-stk">' + (def.base ? '<span class="ccd-base">' + esc(def.base) + "</span>" : "");
    for (var i = 0; i < it.length; i++) {
      var c = ["ccd-cell"];
      if (i >= same0) c.push("new");
      if (has(s.hi, i)) c.push("hi");
      if (i === it.length - 1) c.push("top");
      html += '<span class="' + c.join(" ") + '">' + esc(it[i]) + "</span>";
    }
    if (!it.length) html += '<span class="ccd-empty">empty</span>';
    html += "</div>";
    if (pit && pit.length > same0) html += '<p class="ccd-pop">popped: <span>' + pit.slice(same0).map(esc).join(" ") + "</span></p>";
    else if (def.top !== false) html += '<p class="ccd-pop ccd-dim">' + esc(def.top || "top of stack is on the right") + "</p>";
    box.innerHTML = html;
    var stk = box.firstChild; stk.scrollLeft = stk.scrollWidth;
  };

  R.tape = function (box, def, s, p) {
    var cells = s.cells || [], done = s.done || 0, sel = s.sel || null, pos = s.pos;
    var html = '<div class="ccd-tape">';
    for (var i = 0; i < cells.length; i++) {
      var c = ["ccd-cell"];
      if (i < done) c.push("done");
      if (sel && i >= sel[0] && i < sel[1]) c.push("sel");
      if (i === pos) c.push("at");
      html += '<span class="' + c.join(" ") + '">' + esc(cells[i]) + "</span>";
    }
    html += "</div>";
    if (s.cap) html += '<p class="ccd-pop">' + esc(s.cap) + "</p>";
    box.innerHTML = html;
    var at = box.querySelector(".at,.sel");
    if (at) scrollInto(box.firstChild, at, true);
  };

  /* text: mono lines; mark = [line, from, to] highlights part of a line; done = [line, col]: text before it is dimmed */
  R.text = function (box, def, s, p) {
    var lines = txtLines(def, s), pl = p && txtLines(def, p);
    var html = '<div class="ccd-code' + (def.wrap ? " wrap" : "") + '">';
    for (var i = 0; i < lines.length; i++) {
      var L = String(lines[i]), c = ["ccd-ln"];
      if (has(s.hl, i)) c.push("hl");
      if (has(s.dim, i)) c.push("dim");
      if (has(s.del, i)) c.push("del");
      if (pl && (pl[i] === undefined || pl[i] !== lines[i])) c.push("chg");
      var body;
      if (s.mark && s.mark[0] === i) {
        body = seg(L, 0, s.mark[1], s.done, i) + "<mark>" + esc(L.slice(s.mark[1], s.mark[2])) + "</mark>" + esc(L.slice(s.mark[2]));
      } else body = seg(L, 0, L.length, s.done, i);
      html += '<div class="' + c.join(" ") + '">' + (def.num ? '<span class="ccd-no">' + (def.num === true ? i + 1 : def.num + i) + "</span>" : "") + "<code>" + (body || " ") + "</code></div>";
    }
    if (!lines.length) html += '<div class="ccd-ln ccd-dim"><code>' + esc(def.empty || "(nothing yet)") + "</code></div>";
    html += "</div>";
    box.innerHTML = html;
    var k = box.querySelector(".hl,mark,.chg");
    if (k) scrollInto(box.firstChild, k);
  };
  function txtLines(def, s) {
    if (s.lines) return s.lines;
    if (!def.lines) return [];
    return s.upto != null ? def.lines.slice(0, s.upto) : def.lines;
  }
  function seg(L, a, b, done, li) {
    var part = L.slice(a, b);
    if (!done) return esc(part);
    if (li < done[0]) return '<span class="ccd-gone">' + esc(part) + "</span>";
    if (li > done[0]) return esc(part);
    var cut = Math.max(a, Math.min(b, done[1])) - a;
    return '<span class="ccd-gone">' + esc(part.slice(0, cut)) + "</span>" + esc(part.slice(cut));
  }

  /* sets: rows of [name, [items]]; items new since the last step flash */
  R.sets = function (box, def, s, p) {
    var rows = s.rows || [], prev = {};
    if (p && p.rows) p.rows.forEach(function (r) { prev[r[0]] = r[1]; });
    var html = '<div class="ccd-sets">';
    rows.forEach(function (r, i) {
      var old = prev[r[0]], cls = "ccd-set" + (has(s.hi, i) ? " hi" : "") + (p && old === undefined ? " new" : "");
      html += '<div class="' + cls + '"><span class="ccd-sn">' + esc(r[0]) + '</span><span class="ccd-sv">' + (def.open || "{") + " ";
      html += (r[1] || []).map(function (x) {
        var n = p && (!old || old.indexOf(x) < 0);
        return '<span class="ccd-chip' + (n ? " new" : "") + '">' + esc(x) + "</span>";
      }).join('<span class="ccd-com">,</span> ');
      html += " " + (def.close || "}") + "</span></div>";
    });
    if (!rows.length) html += '<p class="ccd-pop ccd-dim">' + esc(def.empty || "(nothing yet)") + "</p>";
    box.innerHTML = html + "</div>";
  };

  /* graph: nodes and labelled edges from the panel definition; the state says which are shown and highlighted */
  R.graph = function (box, def, s, p) {
    var W = def.w || 600, H = def.h || 260, nodes = def.nodes || [], edges = def.edges || [];
    var rad = def.r || 20;
    var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
    function vis(list, v) { return list === "all" || list === undefined ? true : has(list, v); }
    var showN = s.n, showE = s.e, prevN = p ? p.n : null, prevE = p ? p.e : null;
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("class", "ccd-g");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", def.label || "diagram");
    var mid = "ccdarr" + Math.random().toString(36).slice(2, 8);
    var defs = document.createElementNS(SVGNS, "defs");
    defs.innerHTML = '<marker id="' + mid + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ccd-ah"/></marker>' +
      '<marker id="' + mid + 'h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ccd-ah hi"/></marker>';
    svg.appendChild(defs);
    var g = "";
    edges.forEach(function (e, i) {
      if (!vis(showE, i)) return;
      var a = byId[e.f], b = byId[e.t];
      if (!a || !b) return;
      var hi = has(s.he, i), isNew = p && prevE !== "all" && prevE !== undefined && !has(prevE, i);
      var cls = "ccd-e" + (hi ? " hi" : "") + (isNew && !reduce ? " new" : "") + (def.dir === false ? " und" : "");
      var mk = def.dir === false ? "" : ' marker-end="url(#' + mid + (hi ? "h" : "") + ')"';
      var path, lx, ly;
      if (e.f === e.t) {
        /* a loop, drawn on the side given by the node's la (degrees, -90 = up) */
        var ang = (a.la == null ? -90 : a.la) * Math.PI / 180, ra0 = a.rr || rad;
        var rot = function (dx, dy) { var c = Math.cos(ang + Math.PI / 2), s2 = Math.sin(ang + Math.PI / 2); return [a.x + dx * c - dy * s2, a.y + dx * s2 + dy * c]; };
        var p1 = rot(-ra0 * 0.55, -ra0 * 0.82), c1 = rot(-ra0 * 1.6, -ra0 * 2.9), c2 = rot(ra0 * 1.6, -ra0 * 2.9), p2 = rot(ra0 * 0.55, -ra0 * 0.82), lp = rot(0, -ra0 * 2.55);
        path = "M" + p1[0] + " " + p1[1] + " C" + c1[0] + " " + c1[1] + " " + c2[0] + " " + c2[1] + " " + p2[0] + " " + p2[1];
        lx = lp[0]; ly = lp[1];
      } else {
        var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / d, uy = dy / d, bend = e.bend || 0;
        var rb = (b.rr || rad) + 2, ra = a.rr || rad;
        var sx = a.x + ux * ra, sy = a.y + uy * ra, tx = b.x - ux * rb, ty = b.y - uy * rb;
        if (def.dir === false) { sx = a.x + ux * (a.rr || rad * 0.9); sy = a.y + uy * (a.rr || rad * 0.9); tx = b.x - ux * (b.rr || rad * 0.9); ty = b.y - uy * (b.rr || rad * 0.9); }
        var mx = (sx + tx) / 2 - uy * bend, my = (sy + ty) / 2 + ux * bend;
        path = bend ? "M" + sx + " " + sy + " Q" + mx + " " + my + " " + tx + " " + ty : "M" + sx + " " + sy + " L" + tx + " " + ty;
        lx = bend ? (sx + 2 * mx + tx) / 4 : (sx + tx) / 2; ly = bend ? (sy + 2 * my + ty) / 4 : (sy + ty) / 2;
        if (!bend) { lx -= uy * 11; ly += ux * 11; }
      }
      g += '<path d="' + path + '" class="' + cls + '"' + mk + "/>";
      if (e.l) g += '<text x="' + lx + '" y="' + (ly + 4) + '" class="ccd-el' + (hi ? " hi" : "") + '" text-anchor="middle">' + esc(e.l) + "</text>";
    });
    nodes.forEach(function (n) {
      if (!vis(showN, n.id)) return;
      var hi = has(s.hn, n.id), isNew = p && prevN !== "all" && prevN !== undefined && !has(prevN, n.id);
      var cls = "ccd-n" + (hi ? " hi" : "") + (has(s.ok, n.id) ? " ok" : "") + (has(s.bad, n.id) ? " bad" : "") + (isNew && !reduce ? " new" : "");
      var r = n.rr || rad, lab = (s.nl && s.nl[n.id] != null) ? s.nl[n.id] : n.l;
      g += '<g class="' + cls + '" transform="translate(' + n.x + " " + n.y + ')">';
      if (n.box) g += '<rect x="' + (-n.box / 2) + '" y="-14" width="' + n.box + '" height="28" rx="7"/>';
      else {
        g += '<circle r="' + r + '"/>';
        if (n.acc) g += '<circle r="' + (r - 4) + '" class="ccd-in"/>';
      }
      g += '<text y="4.5" text-anchor="middle">' + esc(lab) + "</text>";
      if (n.sub) g += '<text y="' + (r + 15) + '" text-anchor="middle" class="ccd-sub">' + esc(n.sub) + "</text>";
      g += "</g>";
      if (n.start) g += '<path d="M' + (n.x - r - 26) + " " + n.y + " L" + (n.x - r - 3) + " " + n.y + '" class="ccd-e" marker-end="url(#' + mid + ')"/>';
    });
    var gg = document.createElementNS(SVGNS, "g");
    gg.innerHTML = g;
    svg.appendChild(gg);
    box.innerHTML = "";
    box.appendChild(svg);
    if (s.cap) box.appendChild(el("p", "ccd-cap", esc(s.cap)));
  };

  function scrollInto(wrap, k, horiz) {
    if (!wrap || !k) return;
    var wr = wrap.getBoundingClientRect(), kr = k.getBoundingClientRect();
    if (!wr.height && !wr.width) return;
    if (horiz) { if (kr.left < wr.left || kr.right > wr.right) wrap.scrollLeft += kr.left - wr.left - wr.width / 3; }
    if (kr.top < wr.top || kr.bottom > wr.bottom) wrap.scrollTop += kr.top - wr.top - wr.height / 3;
  }

  /* ---------- the player ---------- */
  function mount(host) {
    if (host._ccd) return;
    host._ccd = true;
    var spec;
    try { spec = JSON.parse(host.querySelector(".ccd-data").textContent); } catch (e) { return; }
    var steps = spec.steps || [], n = steps.length;
    if (!n) return;
    /* full state of every panel at every step (a step lists only what changes) */
    var ids = Object.keys(spec.panels), full = [], cur = {};
    steps.forEach(function (st) {
      var s = {};
      ids.forEach(function (id) { if (st.s && st.s[id] !== undefined) cur[id] = st.s[id]; s[id] = cur[id]; });
      full.push(s);
    });
    host.setAttribute("tabindex", "0");
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "Animated dry run: " + (spec.title || ""));
    var list = host.parentNode && host.parentNode.querySelector(".ccd-list");
    host.innerHTML = "";
    var head = el("div", "ccd-head");
    head.innerHTML = '<span class="ccd-badge">' + esc(spec.badge || "Dry run") + "</span><b>" + esc(spec.title || "") + "</b>";
    host.appendChild(head);
    var boxes = {};
    (spec.rows || [ids]).forEach(function (row) {
      var r = el("div", "ccd-row");
      var w = row.map(function (id) { return (spec.panels[id] && spec.panels[id].w) || 1; });
      r.style.gridTemplateColumns = w.map(function (x) { return "minmax(0," + x + "fr)"; }).join(" ");
      row.forEach(function (id) {
        var def = spec.panels[id], b = el("div", "ccd-box ccd-k-" + def.kind);
        b.appendChild(el("p", "ccd-lbl", esc(def.label || id)));
        var body = el("div", "ccd-body");
        b.appendChild(body);
        r.appendChild(b);
        boxes[id] = body;
      });
      host.appendChild(r);
    });
    var note = el("div", "ccd-note");
    note.setAttribute("aria-live", "polite");
    host.appendChild(note);
    var bar = el("div", "ccd-bar");
    host.appendChild(bar);
    var i = -1, playing = false, timer = null, speed = 1, ask = false, shown = {};
    function B(label, title, fn, cls) {
      var b = el("button", cls || "", label);
      b.type = "button"; b.title = title; b.setAttribute("aria-label", title);
      b.addEventListener("click", fn); bar.appendChild(b); return b;
    }
    var bFirst = B("&#8634;", "Start again", function () { stop(); go(0); });
    var bBack = B("&#9664;", "Previous step", function () { stop(); go(i - 1); });
    var bPlay = B("&#9654; Play", "Play or pause", function () { if (playing) stop(); else { if (i >= n - 1) go(0); play(); } }, "ccd-play");
    var bNext = B("Next &#9654;", "Next step", function () { stop(); next(); });
    var scrub = el("input", "ccd-scrub");
    scrub.type = "range"; scrub.min = 1; scrub.max = n; scrub.value = 1;
    scrub.setAttribute("aria-label", "Jump to a step");
    scrub.addEventListener("input", function () { stop(); go(+scrub.value - 1, true); });
    bar.appendChild(scrub);
    var cnt = el("span", "ccd-cnt");
    bar.appendChild(cnt);
    var sp = el("select", "ccd-sp");
    sp.setAttribute("aria-label", "Speed");
    [["0.5", "Slow"], ["1", "Normal"], ["2", "Fast"]].forEach(function (o) { var op = el("option", "", o[1]); op.value = o[0]; if (o[0] === "1") op.selected = true; sp.appendChild(op); });
    sp.addEventListener("change", function () { speed = +sp.value; });
    bar.appendChild(sp);
    var lab = el("label", "ccd-ask");
    lab.innerHTML = '<input type="checkbox"> Ask me first';
    lab.title = "Before each step, think about what happens next, then reveal it";
    lab.firstChild.addEventListener("change", function () { ask = this.checked; shown = {}; });
    bar.appendChild(lab);

    function render(k, prevK) {
      ids.forEach(function (id) {
        var def = spec.panels[id], s = full[k][id], ps = prevK >= 0 ? full[prevK][id] : null;
        if (s === undefined) { boxes[id].innerHTML = '<p class="ccd-pop ccd-dim">' + esc(def.empty || "(not used yet)") + "</p>"; return; }
        if (ps !== null && prevK === k) ps = null;
        if (boxes[id]._s === s && boxes[id]._p === ps) return;
        boxes[id]._s = s; boxes[id]._p = ps;
        (R[def.kind] || R.text)(boxes[id], def, s, ps === s ? null : (prevK === k - 1 ? ps : null));
        if (prevK === k - 1 && ps !== s && !same(ps, s)) {
          var b = boxes[id].parentNode;
          b.classList.remove("pulse"); void b.offsetWidth; b.classList.add("pulse");
        }
      });
    }
    function setNote(k) {
      var st = steps[k];
      note.innerHTML = '<span class="ccd-at">' + (k + 1) + (st.t ? ". " + esc(st.t) : "") + "</span>" + (st.n || "");
    }
    function sync() {
      cnt.textContent = "Step " + (i + 1) + " / " + n;
      scrub.value = i + 1;
      bBack.disabled = i <= 0; bNext.disabled = i >= n - 1;
      if (list) Array.prototype.forEach.call(list.children, function (li, k) { li.classList.toggle("on", k === i); });
    }
    function go(k, quiet) {
      var prev = i;
      k = Math.max(0, Math.min(n - 1, k));
      i = k;
      render(k, prev === k - 1 ? prev : k);
      setNote(k);
      sync();
      if (!quiet && prev !== k) host.classList.toggle("tick", true);
    }
    function next() {
      if (i >= n - 1) return;
      var k = i + 1;
      if (ask && !shown[k] && note.dataset.wait !== String(k)) {
        /* show the question first; Reveal (or Next again) shows the step */
        note.innerHTML = '<span class="ccd-at ccd-q">' + (k + 1) + ". What happens next?</span>" + esc(steps[k].q || "Work out the next step yourself, then reveal it.") +
          ' <button type="button" class="ccd-rev">Reveal</button>';
        note.dataset.wait = String(k);
        note.querySelector(".ccd-rev").addEventListener("click", function () { shown[k] = 1; note.dataset.wait = ""; go(k); host.focus(); });
        return;
      }
      shown[k] = 1; note.dataset.wait = "";
      go(k);
    }
    function play() {
      if (ask) { lab.firstChild.checked = false; ask = false; }
      playing = true; bPlay.innerHTML = "&#10074;&#10074; Pause"; bPlay.classList.add("on");
      (function tick() {
        var ms = (steps[i] && steps[i].ms ? steps[i].ms : 1700) / speed;
        timer = setTimeout(function () { if (!playing) return; if (i >= n - 1) { stop(); return; } go(i + 1); tick(); }, ms);
      })();
    }
    function stop() { playing = false; clearTimeout(timer); bPlay.innerHTML = "&#9654; Play"; bPlay.classList.remove("on"); }
    host.addEventListener("keydown", function (e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.key === "ArrowRight") { stop(); next(); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { stop(); go(i - 1); e.preventDefault(); }
      else if (e.key === " " && e.target === host) { if (playing) stop(); else play(); e.preventDefault(); }
    });
    if (list) Array.prototype.forEach.call(list.children, function (li, k) {
      li.addEventListener("click", function () { stop(); go(k); host.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }); });
    });
    /* pause when the player scrolls out of view */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting && playing) stop(); }); }).observe(host);
    }
    go(0, true);
  }

  function init(root) {
    var all = (root || document).querySelectorAll(".ccd");
    for (var k = 0; k < all.length; k++) {
      try { mount(all[k]); }
      catch (err) { all[k].insertAdjacentHTML("beforeend", '<p class="ccd-pop">This dry run could not be shown here. The list of steps below has every step.</p>'); if (window.console) console.error(err); }
    }
  }
  window.CCDRY = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else setTimeout(function () { init(); }, 0);
})();
