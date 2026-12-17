/* sec-net.js: information security lab tools (packets, HTTP, firewall rules, image, stego and audio scrambling).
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

  /* ---------- packet dissector (Wireshark style panes) ----------
     cfg.frames: [{name, proto, info, src, dst, fields: [[layer, field, hexbytes, meaning]]}] */
  LT.register("hexdump", function (el, cfg) {
    var FR = cfg.frames || [], sel = -1, D, tree = h("div.sx-tree"), hexv = h("div.sx-hex"), info = h("div.lt-explain"), list = h("div"), stats = h("div");
    if (!FR.length) { el.textContent = "No frames."; return; }
    var fsel = LT.select(FR.map(function (f, i) { return [i, f.label || f.name]; }), 0, function () { build(FR[+fsel.value]); }, "Frame");
    function build(fr) {
      var off = 0; D = { f: fr.fields.map(function (x) { var b = (x[2].match(/../g) || []).map(function (v) { return parseInt(v, 16); }); var o = { layer: x[0], name: x[1], bytes: b, show: x[3], start: off, len: b.length }; off += b.length; return o; }) };
      var bytes = []; D.f.forEach(function (x) { bytes = bytes.concat(x.bytes); }); D.bytes = bytes; sel = -1;
      list.innerHTML = ""; list.appendChild(LT.table(["No.", "Source", "Destination", "Protocol", "Length", "Info"], [["1", fr.src, fr.dst, fr.proto, bytes.length, LT.esc(fr.info)]], { hi: function () { return true; } }));
      var layers = []; D.f.forEach(function (x) { if (layers.indexOf(x.layer) < 0) layers.push(x.layer); });
      function size(L) { return D.f.filter(function (x) { return x.layer === L; }).reduce(function (s, x) { return s + x.len; }, 0); }
      tree.innerHTML = ""; layers.forEach(function (L) {
        tree.appendChild(h("details", { open: true }, h("summary", L + " (" + size(L) + " bytes)"), D.f.filter(function (x) { return x.layer === L; }).map(function (x) { var i = D.f.indexOf(x); return h("div", { "data-i": i, onclick: function () { pick(i); } }, x.name + ": " + x.show); })));
      });
      stats.innerHTML = ""; stats.appendChild(LT.stats(layers.map(function (L) { return [L.split(" ")[0], size(L) + " B"]; })));
      drawHex(); info.textContent = "Click a field in the details pane or a byte in the bytes pane.";
    }
    function drawHex() {
      hexv.innerHTML = ""; var b = D.bytes, f = sel >= 0 ? D.f[sel] : null;
      for (var r = 0; r < b.length; r += 16) {
        var line = h("div", h("b", ("000" + r.toString(16)).slice(-4))), asc = "";
        for (var j = r; j < r + 16; j++) {
          if (j < b.length) { (function (j) { line.appendChild(h("i" + (f && j >= f.start && j < f.start + f.len ? ".on" : ""), { onclick: function () { pickByte(j); } }, hex2(b[j]))); })(j); line.appendChild(document.createTextNode(j % 8 === 7 ? "  " : " ")); asc += b[j] >= 32 && b[j] < 127 ? String.fromCharCode(b[j]) : "."; }
          else line.appendChild(document.createTextNode("   "));
        }
        line.appendChild(h("b", { style: { "margin-left": ".6rem" } }, asc)); hexv.appendChild(line);
      }
    }
    function pick(i) {
      sel = i; var x = D.f[i];
      [].forEach.call(tree.querySelectorAll("div[data-i]"), function (d) { d.classList.toggle("on", +d.dataset.i === i); });
      info.innerHTML = "<b>" + x.layer + " → " + x.name + "</b>: bytes " + x.start + " to " + (x.start + x.len - 1) + " (" + x.len + " byte" + (x.len > 1 ? "s" : "") + ") = " + x.bytes.slice(0, 12).map(hex2).join(" ") + (x.len > 12 ? " …" : "") + ". " + LT.esc(x.show);
      drawHex();
    }
    function pickByte(j) { for (var i = 0; i < D.f.length; i++) if (j >= D.f[i].start && j < D.f[i].start + D.f[i].len) return pick(i); }
    el.append(FR.length > 1 ? LT.row(LT.field("Frame", fsel)) : null, h("h4", "Packet list"), list, stats, h("h4", "Packet details"), tree, h("h4", "Packet bytes"), hexv, info);
    build(FR[0]);
  });

  /* ---------- display filter tester ---------- */
  function fieldVals(pk, name) {
    var f = pk.f || {};
    switch (name) {
      case "frame": case "eth": return [1]; case "frame.len": return [pk.len]; case "frame.number": return [pk.no];
      case "ip": return pk.ip ? [1] : []; case "ip.src": return pk.ip ? [pk.ip[0]] : []; case "ip.dst": return pk.ip ? [pk.ip[1]] : []; case "ip.addr": return pk.ip || [];
      case "tcp": return pk.tcp ? [1] : []; case "tcp.srcport": return pk.tcp ? [pk.tcp[0]] : []; case "tcp.dstport": return pk.tcp ? [pk.tcp[1]] : []; case "tcp.port": return pk.tcp || [];
      case "tcp.flags.syn": return pk.fl ? [pk.fl.syn] : []; case "tcp.flags.ack": return pk.fl ? [pk.fl.ack] : [];
      case "udp": return pk.udp ? [1] : []; case "udp.srcport": return pk.udp ? [pk.udp[0]] : []; case "udp.dstport": return pk.udp ? [pk.udp[1]] : []; case "udp.port": return pk.udp || [];
    }
    if (name in f) return [f[name]];
    if (KNOWN[name]) return [];
    throw new Error('"' + name + '" is not a field this tester knows. Try ip.addr, tcp.port, http, dns, icmp, arp, frame.len, http.request.method, http.response.code, dns.qry.name, tcp.flags.syn.');
  }
  var KNOWN = {};
  function fcompile(src) {
    var toks = [], re = /\s*(\(|\)|&&|\|\||==|!=|>=|<=|>|<|!|"[^"]*"|[A-Za-z0-9_.:\/\-]+)/y, m, i = 0;
    src = src.trim();
    while (i < src.length) { re.lastIndex = i; m = re.exec(src); if (!m) throw new Error("I cannot read the filter near: " + src.slice(i, i + 12)); toks.push(m[1]); i = re.lastIndex; while (i < src.length && /\s/.test(src[i])) i++; }
    var k = 0, ALIAS = { and: "&&", or: "||", not: "!", eq: "==", ne: "!=", gt: ">", lt: "<", ge: ">=", le: "<=" };
    function peek() { var t = toks[k]; return t && ALIAS[t.toLowerCase()] ? ALIAS[t.toLowerCase()] : t; }
    function next() { var t = peek(); k++; return t; }
    function or() { var a = and(); while (peek() === "||") { next(); var b = and(), A = a; a = (function (A, b) { return function (p) { return A(p) || b(p); }; })(A, b); } return a; }
    function and() { var a = not(); while (peek() === "&&") { next(); var b = not(), A = a; a = (function (A, b) { return function (p) { return A(p) && b(p); }; })(A, b); } return a; }
    function not() { if (peek() === "!") { next(); var a = not(); return function (p) { return !a(p); }; } return prim(); }
    function prim() {
      var t = next(); if (t == null) throw new Error("The filter ends too early.");
      if (t === "(") { var e = or(); if (next() !== ")") throw new Error("A closing bracket ) is missing."); return e; }
      if (!/^[a-z][a-z0-9_.]*$/i.test(t)) throw new Error("Expected a field name, found " + t + ".");
      var name = t.toLowerCase(), op = peek();
      fieldVals({ f: {} }, name);
      if (["==", "!=", ">", "<", ">=", "<=", "contains"].indexOf(op) < 0) return function (p) { return fieldVals(p, name).length > 0; };
      next(); var v = next(); if (v == null) throw new Error("A value is missing after " + op + ".");
      var val = /^".*"$/.test(v) ? v.slice(1, -1) : /^\d+$/.test(v) ? +v : v;
      if (op === "contains") return function (p) { return fieldVals(p, name).some(function (x) { return String(x).indexOf(String(val)) >= 0; }); };
      var eq = function (p) { return fieldVals(p, name).some(function (x) { return x == val; }); }; // eslint-disable-line eqeqeq
      if (op === "==") return eq; if (op === "!=") return function (p) { return !eq(p); };
      return function (p) { return fieldVals(p, name).some(function (x) { return op === ">" ? x > val : op === "<" ? x < val : op === ">=" ? x >= val : x <= val; }); };
    }
    if (!toks.length) return function () { return true; };
    var fn = or(); if (k < toks.length) throw new Error("Unexpected " + toks[k] + ". Join conditions with && or ||.");
    return fn;
  }
  lib.fcompile = fcompile; lib.known = KNOWN;
  LT.register("filter-test", function (el, cfg) {
    var P = cfg.packets || []; P.forEach(function (p) { Object.keys(p.f || {}).forEach(function (k) { KNOWN[k] = 1; }); });
    var inp = LT.input(cfg.start || "", { label: "Display filter", ph: "e.g. http && ip.src == 192.168.1.102" }), err = LT.err(), tbl = h("div"), cnt = h("div"), fb = h("div.lt-explain");
    var ch = cfg.challenges || [], ci = 0, chText = h("p.lt-qtext"), done = {};
    function apply() {
      err.textContent = ""; var fn;
      try { fn = fcompile(inp.value); inp.style.background = ""; } catch (e) { err.textContent = e.message; inp.style.background = "color-mix(in srgb, var(--rose) 18%, transparent)"; return; }
      var rows = P.filter(fn); tbl.innerHTML = "";
      tbl.appendChild(LT.table(["No.", "Source", "Destination", "Protocol", "Length", "Info"], rows.map(function (p) { return [p.no, p.src, p.dst, p.p.toUpperCase(), p.len, LT.esc(p.info)]; })));
      cnt.innerHTML = "Showing <b>" + rows.length + "</b> of " + P.length + " packets.";
      return rows;
    }
    function check() {
      var rows = apply(); if (!rows || !ch.length) return;
      var want = P.filter(fcompile(ch[ci].ref)).map(function (p) { return p.no; }).join(), got = rows.map(function (p) { return p.no; }).join();
      if (want === got) { done[ci] = 1; fb.innerHTML = "<b class='lt-good'>Correct.</b> One filter that works: <code>" + LT.esc(ch[ci].ref) + "</code>"; }
      else fb.innerHTML = "<b class='lt-badc'>Not yet.</b> The right filter shows packets " + want.replace(/,/g, ", ") + ".";
      showCh(true);
    }
    function showCh(keep) { if (!ch.length) return; chText.innerHTML = "Challenge " + (ci + 1) + " of " + ch.length + " (" + Object.keys(done).length + " solved): " + ch[ci].task; if (!keep) fb.innerHTML = ""; }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") apply(); });
    el.append(ch.length ? h("div", chText, LT.row(LT.btn("◀ Previous", function () { ci = (ci - 1 + ch.length) % ch.length; showCh(); }), LT.btn("Next challenge ▶", function () { ci = (ci + 1) % ch.length; showCh(); }))) : null,
      LT.row(LT.field("Display filter", inp), LT.btn("Apply", apply, "primary"), ch.length ? LT.btn("Check challenge", check) : null, LT.btn("Clear", function () { inp.value = ""; apply(); }, "ghost")), err, fb, cnt, tbl,
      LT.note("Operators: == != &gt; &lt; &gt;= &lt;= contains, joined with && (and), || (or), ! (not) and brackets. As in current Wireshark, <code>ip.addr != x</code> means the same as <code>!(ip.addr == x)</code>."));
    showCh(); apply();
  });

  /* ---------- HTTP message anatomy ---------- */
  var CODES = { 100: "Continue", 101: "Switching Protocols", 200: "OK", 201: "Created", 204: "No Content", 206: "Partial Content", 301: "Moved Permanently", 302: "Found", 304: "Not Modified", 307: "Temporary Redirect", 308: "Permanent Redirect", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 408: "Request Timeout", 429: "Too Many Requests", 500: "Internal Server Error", 501: "Not Implemented", 502: "Bad Gateway", 503: "Service Unavailable", 504: "Gateway Timeout", 505: "HTTP Version Not Supported" };
  var CLASS = { 1: "Informational: keep going", 2: "Success", 3: "Redirection: look elsewhere or use your cached copy", 4: "Client error: the request was wrong", 5: "Server error: the server failed" };
  function parseHttp(raw) {
    raw = raw.replace(/\r\n/g, "\n"); var cut = raw.indexOf("\n\n"), head = cut >= 0 ? raw.slice(0, cut) : raw, body = cut >= 0 ? raw.slice(cut + 2) : "";
    var lines = head.split("\n"), first = lines[0].trim(), out = { headers: [], body: body, blank: cut >= 0 };
    var m = /^(HTTP\/\d(?:\.\d)?)\s+(\d{3})\s*(.*)$/.exec(first);
    if (m) out.resp = { ver: m[1], code: +m[2], phrase: m[3] };
    else { m = /^([A-Z]+)\s+(\S+)\s+(HTTP\/\d(?:\.\d)?)$/.exec(first); if (!m) throw new Error("The first line must be a request line (GET /path HTTP/1.1) or a status line (HTTP/1.1 200 OK)."); out.req = { method: m[1], uri: m[2], ver: m[3] }; }
    lines.slice(1).forEach(function (l, i) { if (!l.trim()) return; var c = l.indexOf(":"); if (c < 1) throw new Error("Header line " + (i + 2) + " has no colon: " + l); out.headers.push([l.slice(0, c).trim(), l.slice(c + 1).trim()]); });
    return out;
  }
  lib.parseHttp = parseHttp;
  LT.register("http-parse", function (el, cfg) {
    var pre = cfg.presets || [], ta = area(pre.length ? pre[0].raw : "", 9), view = h("div.sx-hdr"), err = LT.err(), info = h("div.lt-explain"), tbl = h("div"), code = LT.input("304", { size: 5, label: "Status code" }), codeOut = h("div.lt-out");
    function run() {
      err.textContent = ""; view.innerHTML = ""; tbl.innerHTML = ""; info.textContent = "Click any line of the message.";
      var P; try { P = parseHttp(ta.value); } catch (e) { err.textContent = e.message; return; }
      var first = ta.value.replace(/\r\n/g, "\n").split("\n")[0];
      view.appendChild(h("span.s", { onclick: function () { info.innerHTML = P.req ? "<b>Request line</b>: method " + P.req.method + ", the object " + LT.esc(P.req.uri) + ", version " + P.req.ver + "." : "<b>Status line</b>: version " + P.resp.ver + ", code " + P.resp.code + " (" + (CLASS[String(P.resp.code)[0]] || "unknown class") + "), phrase " + LT.esc(P.resp.phrase) + "."; } }, first));
      view.appendChild(document.createTextNode("\n"));
      P.headers.forEach(function (hd) { view.appendChild(h("span", { onclick: function () { info.innerHTML = "<b>" + LT.esc(hd[0]) + "</b>: " + ((cfg.headers || {})[hd[0].toLowerCase()] || "A header this tool does not describe. Headers are name: value pairs."); } }, h("span.k", hd[0]), ": " + hd[1])); view.appendChild(document.createTextNode("\n")); });
      view.appendChild(h("span.b", { onclick: function () { info.innerHTML = "<b>Blank line</b>: marks the end of the headers. Anything after it is the body."; } }, P.blank ? "(blank line)" : "(blank line missing!)"));
      if (P.body) { view.appendChild(document.createTextNode("\n")); view.appendChild(h("span.b", { onclick: function () { info.innerHTML = "<b>Body</b>: " + P.body.length + " bytes of content."; } }, P.body)); }
      var cl = P.headers.filter(function (x) { return x[0].toLowerCase() === "content-length"; })[0], rows = [["Kind", P.req ? "Request" : "Response"], P.req ? ["Method", P.req.method] : ["Status", P.resp.code + " " + LT.esc(P.resp.phrase)], ["Version", (P.req || P.resp).ver], ["Headers", P.headers.length], ["Body bytes", P.body.length + (cl ? (+cl[1] === P.body.length ? " (matches Content-Length)" : " (Content-Length says " + LT.esc(cl[1]) + ")") : "")]];
      tbl.appendChild(LT.table(["Part", "Value"], rows));
    }
    function look() { var c = +code.value; codeOut.textContent = CODES[c] ? c + " " + CODES[c] + "\n" + CLASS[String(c)[0]] : /^[1-5]\d\d$/.test(code.value) ? c + ": " + CLASS[String(c)[0]] : "Type a three-digit code from 100 to 599."; }
    ta.addEventListener("input", run); code.addEventListener("input", look);
    el.append(pre.length > 1 ? presetSel(pre, function (p) { ta.value = p.raw; run(); }) : null, LT.field("Raw HTTP message (edit it)", ta), err, view, info, tbl, h("h4", "Status code lookup"), LT.row(LT.field("Code", code)), codeOut);
    run(); look();
  });

  /* ---------- conditional GET and the browser cache ---------- */
  LT.register("http-cache", function (el, cfg) {
    var size = cfg.size || 371, t, srvMod, cache, log, saved;
    var state = h("div"), logBox = h("div");
    function ts(s) { var d = new Date(Date.UTC(2026, 8, 14, 10, 0, 0) + s * 1000); return d.toUTCString().replace("GMT", "GMT"); }
    function reset() { t = 0; srvMod = -120; cache = null; log = []; saved = 0; draw(); }
    function load() {
      var req = "GET /wireshark-labs/HTTP-wireshark-file2.html HTTP/1.1\nHost: gaia.cs.umass.edu" + (cache ? "\nIf-Modified-Since: " + ts(cache.mod) : ""), resp, note;
      if (cache && srvMod <= cache.mod) { resp = "HTTP/1.1 304 Not Modified\nDate: " + ts(t) + "\n(no body)"; note = "The file has not changed, so the server sends only headers. The browser shows its cached copy. Saved " + size + " bytes."; saved += size; }
      else { resp = "HTTP/1.1 200 OK\nDate: " + ts(t) + "\nLast-Modified: " + ts(srvMod) + "\nContent-Length: " + size + "\n\n(" + size + " bytes of HTML)"; note = cache ? "The file changed after the cached date, so the server sends the new version." : "Empty cache: a normal GET, and the whole file comes back. The browser stores it with its Last-Modified date."; cache = { mod: srvMod }; }
      log.unshift({ req: req, resp: resp, note: note, t: t }); t += 5; draw();
    }
    function draw() {
      state.innerHTML = ""; state.appendChild(LT.stats([["Clock", ts(t).slice(17, 25)], ["File on server last changed", ts(srvMod).slice(17, 25)], ["Browser cache", cache ? "copy from " + ts(cache.mod).slice(17, 25) : "empty"], ["Bytes saved by 304s", saved]]));
      logBox.innerHTML = ""; log.forEach(function (x, i) { logBox.appendChild(h("div.lt-split", h("div", h("small", "Request " + (log.length - i)), h("pre.sx-hdr", x.req)), h("div", h("small", "Response"), h("pre.sx-hdr", x.resp)))); logBox.appendChild(LT.note(x.note)); });
    }
    el.append(LT.row(LT.btn("Load the page", load, "primary"), LT.btn("Wait one minute", function () { t += 60; draw(); }), LT.btn("Server edits the file", function () { srvMod = t; t += 1; draw(); }), LT.btn("Clear browser cache", function () { cache = null; draw(); }), LT.btn("Start again", reset, "ghost")), state, logBox);
    reset();
  });

  /* ---------- Base64 and HTTP Basic authentication ---------- */
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function b64enc(s) { var b = strb(s), out = ""; for (var i = 0; i < b.length; i += 3) { var n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); out += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < b.length ? B64[n >> 6 & 63] : "=") + (i + 2 < b.length ? B64[n & 63] : "="); } return out; }
  function b64dec(s) { s = s.replace(/\s+/g, ""); if (!/^[A-Za-z0-9+\/]*={0,2}$/.test(s) || s.length % 4) throw new Error("That is not valid Base64 (length must be a multiple of 4, letters, digits, + / and = only)."); var out = ""; for (var i = 0; i < s.length; i += 4) { var n = 0, pad = 0; for (var j = 0; j < 4; j++) { var c = s[i + j]; if (c === "=") { pad++; n <<= 6; } else n = (n << 6) | B64.indexOf(c); } out += String.fromCharCode(n >> 16 & 255); if (pad < 2) out += String.fromCharCode(n >> 8 & 255); if (pad < 1) out += String.fromCharCode(n & 255); } return out; }
  lib.b64enc = b64enc; lib.b64dec = b64dec;
  LT.register("basic-auth", function (el, cfg) {
    var u = LT.input(cfg.user || "wireshark-students", { size: 18 }), p = LT.input(cfg.pass || "network", { size: 12 }), hdr = LT.out(), steps = h("div"), dec = LT.input("", { label: "Captured header or Base64" }), decOut = LT.out();
    function run() {
      var s = u.value + ":" + p.value, e = b64enc(s); hdr.textContent = "Authorization: Basic " + e;
      var b = strb(s.slice(0, 3)), bits = b.map(function (x) { return bin(x, 8); }).join(""), groups = bits.match(/.{1,6}/g) || [];
      steps.innerHTML = ""; if (b.length) steps.appendChild(LT.table(["Step", "First 3 characters: " + LT.esc(s.slice(0, 3))], [["ASCII codes", b.join(", ")], ["8-bit bytes", b.map(function (x) { return bin(x, 8); }).join(" ")], ["Regrouped in 6 bits", groups.map(function (g) { return g.length < 6 ? g + "0".repeat(6 - g.length) : g; }).join(" ")], ["Index (0 to 63)", groups.map(function (g) { return parseInt((g + "000000").slice(0, 6), 2); }).join(", ")], ["Base64 characters", e.slice(0, 4)]]));
      dec.value = hdr.textContent; decode();
    }
    function decode() { var s = dec.value.replace(/^\s*Authorization:\s*Basic\s*/i, ""); try { var d = b64dec(s); decOut.textContent = d + (d.indexOf(":") >= 0 ? "\nuser name: " + d.split(":")[0] + "\npassword: " + d.slice(d.indexOf(":") + 1) : ""); } catch (e) { decOut.textContent = e.message; } }
    [u, p].forEach(function (x) { x.addEventListener("input", run); }); dec.addEventListener("input", decode);
    el.append(LT.row(LT.field("User name", u), LT.field("Password", p)), LT.field("Header the browser sends", hdr), steps, h("h4", "What an eavesdropper does"), LT.field("Paste a captured Authorization header", dec), decOut,
      LT.note("Base64 is an encoding, not encryption: there is no key, so anyone who captures the packet can decode it in one step. That is why logins must go over HTTPS."));
    run();
  });

  /* ---------- firewall rule evaluator ---------- */
  function ip2n(s) { var p = s.split("."); if (p.length !== 4 || p.some(function (x) { return !/^\d+$/.test(x) || +x > 255; })) return null; return ((+p[0] << 24) >>> 0) + (+p[1] << 16) + (+p[2] << 8) + +p[3]; }
  function parseAddr(s) { // any | a.b.c.d | a.b.c.d/n
    if (s === "any" || s === "*") return { any: true, txt: "any" };
    var m = /^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/.exec(s); if (!m || ip2n(m[1]) === null) throw new Error("bad address " + s);
    var bits = m[2] == null ? 32 : +m[2]; if (bits > 32) throw new Error("bad prefix /" + m[2]);
    var mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0; return { net: (ip2n(m[1]) & mask) >>> 0, mask: mask, bits: bits, txt: s };
  }
  function parsePort(s) { if (s == null || s === "any" || s === "*") return { any: true, lo: 0, hi: 65535, txt: "any" }; var m = /^(\d+)(?:-(\d+))?$/.exec(s); if (!m) throw new Error("bad port " + s); var lo = +m[1], hi = m[2] ? +m[2] : lo; if (hi > 65535 || lo > hi) throw new Error("bad port range " + s); return { lo: lo, hi: hi, txt: s }; }
  function splitHP(s) { var i = s.lastIndexOf(":"); return i > 0 && s.indexOf(".") < i ? [s.slice(0, i), s.slice(i + 1)] : i === 3 && s.slice(0, 3) === "any" ? [s.slice(0, 3), s.slice(4)] : [s, null]; }
  function parseRule(line) { // permit tcp any -> 10.0.0.0/8:80
    var m = /^\s*(permit|allow|deny|drop|reject)\s+(tcp|udp|icmp|any|ip)\s+(\S+)\s*->\s*(\S+)\s*$/i.exec(line);
    if (!m) throw new Error("Write rules as: action protocol source -> destination, for example: drop icmp 10.1.1.3 -> 10.1.1.2");
    var act = m[1].toLowerCase(); act = act === "allow" ? "permit" : act === "reject" ? "deny" : act;
    var s = splitHP(m[3]), d = splitHP(m[4]);
    return { act: act, proto: m[2].toLowerCase() === "ip" ? "any" : m[2].toLowerCase(), src: parseAddr(s[0]), sp: parsePort(s[1]), dst: parseAddr(d[0]), dp: parsePort(d[1]), txt: line.trim() };
  }
  function parsePkt(line) { // tcp 10.1.1.3:5000 -> 10.1.1.2:80
    var m = /^\s*(tcp|udp|icmp)\s+(\d+\.\d+\.\d+\.\d+)(?::(\d+))?\s*->\s*(\d+\.\d+\.\d+\.\d+)(?::(\d+))?\s*$/i.exec(line);
    if (!m || ip2n(m[2]) === null || ip2n(m[4]) === null) throw new Error("Write packets as: protocol source -> destination, for example: tcp 10.1.1.3:5000 -> 10.1.1.2:80 or icmp 10.1.1.4 -> 10.1.1.2");
    return { proto: m[1].toLowerCase(), src: ip2n(m[2]), sp: m[3] ? +m[3] : null, dst: ip2n(m[4]), dp: m[5] ? +m[5] : null, txt: line.trim() };
  }
  function addrHit(a, ip) { return a.any || ((ip & a.mask) >>> 0) === a.net; }
  function portHit(p, v) { return p.any || (v != null && v >= p.lo && v <= p.hi); }
  function ruleHit(r, k) { return (r.proto === "any" || r.proto === k.proto) && addrHit(r.src, k.src) && addrHit(r.dst, k.dst) && (k.proto === "icmp" ? r.sp.any && r.dp.any : portHit(r.sp, k.sp) && portHit(r.dp, k.dp)); }
  function covers(a, b) { // does rule a match everything rule b matches?
    function ac(x, y) { return x.any || (!y.any && x.bits <= y.bits && ((y.net & x.mask) >>> 0) === x.net); }
    function pc(x, y) { return x.any || (!y.any && x.lo <= y.lo && x.hi >= y.hi); }
    return (a.proto === "any" || a.proto === b.proto) && ac(a.src, b.src) && ac(a.dst, b.dst) && pc(a.sp, b.sp) && pc(a.dp, b.dp);
  }
  lib.parseRule = parseRule; lib.parsePkt = parsePkt; lib.ruleHit = ruleHit; lib.covers = covers;
  LT.register("fw-rules", function (el, cfg) {
    var pre = cfg.presets || [{ name: "Lab rules", rules: "drop icmp 10.1.1.3 -> 10.1.1.2\ndeny icmp 10.1.1.4 -> 10.1.1.2\npermit any any -> any", pkts: "icmp 10.1.1.3 -> 10.1.1.2\nicmp 10.1.1.4 -> 10.1.1.2\nicmp 10.1.1.5 -> 10.1.1.2\nudp 10.1.1.2:6001 -> 10.1.1.4:6001", def: "deny" }];
    var rules = area(pre[0].rules, 5), pkts = area(pre[0].pkts, 4), def = pre[0].def || "deny", err = LT.err(), out = h("div"), warn = h("div");
    var defSel = LT.select([["deny", "Deny"], ["drop", "Drop"], ["permit", "Permit"]], def, function () { def = defSel.value; run(); }, "Default policy");
    var RES = { permit: "<b class='lt-good'>Permit</b>: passes", deny: "<b class='lt-badc'>Deny</b>: blocked, sender gets ICMP Destination Unreachable", drop: "<b class='lt-badc'>Drop</b>: blocked silently, the sender times out" };
    function run() {
      err.textContent = ""; out.innerHTML = ""; warn.innerHTML = "";
      var R = [], K = [], i, j;
      var rl = rules.value.split("\n").filter(function (l) { return l.trim() && !/^\s*#/.test(l); });
      try { rl.forEach(function (l, n) { try { R.push(parseRule(l)); } catch (e) { throw new Error("Rule " + n + ": " + e.message); } }); } catch (e) { err.textContent = e.message; return; }
      try { pkts.value.split("\n").filter(function (l) { return l.trim(); }).forEach(function (l, n) { try { K.push(parsePkt(l)); } catch (e) { throw new Error("Packet " + (n + 1) + ": " + e.message); } }); } catch (e) { err.textContent = e.message; return; }
      out.appendChild(LT.table(["Packet", "Rules checked", "Matched", "Result"], K.map(function (k) {
        var hit = -1; for (i = 0; i < R.length; i++) if (ruleHit(R[i], k)) { hit = i; break; }
        var act = hit >= 0 ? R[hit].act : def;
        return [LT.esc(k.txt), hit >= 0 ? (hit + 1) + " of " + R.length : "all " + R.length, hit >= 0 ? "Rule " + hit + ": " + LT.esc(R[hit].txt) : "no rule: default policy", RES[act]];
      }), { caption: "Rules are numbered from 0 and checked top to bottom. The first match decides." }));
      var sh = [];
      for (j = 1; j < R.length; j++) for (i = 0; i < j; i++) if (covers(R[i], R[j])) { sh.push("Rule " + j + " (" + LT.esc(R[j].txt) + ") can never match: rule " + i + " above it already catches everything it would." + (R[i].act !== R[j].act ? " Its action is different, so this is probably a mistake in the order." : "")); break; }
      if (sh.length) warn.appendChild(LT.note("<b>Shadowed rules.</b> " + sh.join(" ")));
    }
    [rules, pkts].forEach(function (x) { x.addEventListener("input", run); });
    el.append(pre.length > 1 ? presetSel(pre, function (p) { rules.value = p.rules; pkts.value = p.pkts; def = p.def || "deny"; defSel.value = def; run(); }) : null,
      h("div.lt-split", LT.field("Rules, one per line (action protocol source -> destination)", rules, "Actions: permit, deny, drop. Addresses: any, 10.1.1.2 or 10.0.0.0/8. Ports: :80 or :1024-65535."), LT.field("Test packets", pkts, "tcp 10.1.1.3:5000 -> 10.1.1.2:80, udp ..., icmp 10.1.1.4 -> 10.1.1.2")),
      LT.row(LT.field("Default policy (no rule matches)", defSel), LT.btn("Move the last rule to the top", function () { var l = rules.value.split("\n").filter(function (x) { return x.trim(); }); if (l.length > 1) { l.unshift(l.pop()); rules.value = l.join("\n"); run(); } })), err, out, warn);
    run();
  });

  /* ---------- well-known ports ---------- */
  LT.register("port-lookup", function (el, cfg) {
    var PORTS = cfg.ports || [];
    var q = LT.input("", { label: "Search", ph: "a number or a name, e.g. 443 or mail" }), out = h("div"), quizQ = h("p.lt-qtext"), quizA = LT.input("", { size: 6, label: "Port" }), fb = h("p"), cur, score = 0, tries = 0;
    function run() {
      var s = q.value.trim().toLowerCase(), rows = PORTS.filter(function (p) { return !s || String(p[0]) === s || (p[2] + " " + p[3]).toLowerCase().indexOf(s) >= 0; });
      out.innerHTML = ""; out.appendChild(rows.length ? LT.table(["Port", "Transport", "Service", "Notes"], rows.map(function (p) { return [p[0], p[1], p[2], p[3]]; })) : LT.note("No well-known port matches. Ports 0 to 1023 are well-known, 1024 to 49151 registered, 49152 to 65535 dynamic (temporary client ports)."));
    }
    function ask() { cur = PORTS[Math.floor(Math.random() * PORTS.length)]; quizQ.textContent = "Which port does " + cur[2] + " use?"; quizA.value = ""; fb.textContent = ""; }
    function check() { if (!quizA.value.trim()) return; tries++; var ok = +quizA.value === cur[0]; if (ok) score++; fb.innerHTML = (ok ? "<b class='lt-good'>Correct.</b> " : "<b class='lt-badc'>Not quite.</b> ") + cur[2] + " uses " + cur[1] + " port " + cur[0] + ". Score " + score + " / " + tries + "."; }
    q.addEventListener("input", run); quizA.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    el.append(LT.field("Search the port table", q), out, h("h4", "Quick drill"), quizQ, LT.row(LT.field("Port number", quizA), LT.btn("Check", check, "primary"), LT.btn("Next", ask)), fb);
    run(); ask();
  });

  /* ---------- image encryption lab ---------- */
  function testImage(W) {
    var px = [];
    for (var y = 0; y < W; y++) for (var x = 0; x < W; x++) {
      var v = Math.round(40 + 160 * x / (W - 1)), dx = x - W * 0.62, dy = y - W * 0.38;
      if (dx * dx + dy * dy < W * W * 0.04) v = 235;
      if (y > W * 0.7 && y < W * 0.82 && x > W * 0.12 && x < W * 0.88) v = 20;
      px.push(v);
    }
    return px;
  }
  function imgEnc(px, mode, key, dec) {
    var n = px.length, ks = keystream(key, n), P = perm(key, n), out = px.slice(), i;
    if (mode === "xor1") return px.map(function (v) { return v ^ (key & 255); });
    if (mode === "xorks") return px.map(function (v, i) { return v ^ ks[i]; });
    if (!dec) {
      if (mode === "shuffle" || mode === "both") for (i = 0; i < n; i++) out[i] = px[P[i]];
      if (mode === "both") out = out.map(function (v, i) { return v ^ ks[i]; });
      return out;
    }
    var c = mode === "both" ? px.map(function (v, i) { return v ^ ks[i]; }) : px.slice();
    for (i = 0; i < n; i++) out[P[i]] = c[i];
    return out;
  }
  lib.imgEnc = imgEnc;
  function hcorr(px, W) { var a = [], b = []; for (var y = 0; y < W; y++) for (var x = 0; x + 1 < W; x++) { a.push(px[y * W + x]); b.push(px[y * W + x + 1]); } return corr(a, b); }
  LT.register("img-lab", function (el, cfg) {
    var W = 32, plain = testImage(W), mode = cfg.mode || "xorks", key = LT.input(String(cfg.key || 2026), { size: 7 }), dkey = LT.input(String(cfg.key || 2026), { size: 7 }), err = LT.err(), box = h("div");
    var mSel = LT.select([["xor1", "XOR with one key byte"], ["xorks", "XOR with a keystream"], ["shuffle", "Shuffle pixel positions"], ["both", "Shuffle, then keystream XOR"]], mode, function () { mode = mSel.value; run(); }, "Method");
    function num(i) { var v = i.value.trim(); if (!/^\d{1,9}$/.test(v)) throw new Error("Keys are whole numbers (0 to 999999999)."); return +v; }
    function run() {
      err.textContent = ""; box.innerHTML = ""; var k, dk;
      try { k = num(key); dk = num(dkey); } catch (e) { err.textContent = e.message; return; }
      if (mode === "xor1" && (k > 255 || dk > 255)) { err.textContent = "With one key byte the key must be 0 to 255."; return; }
      var c = imgEnc(plain, mode, k), d = imgEnc(c, mode, dk, true), c2 = imgEnc(plain, mode, k + 1);
      var same = d.join() === plain.join(), diff = c.filter(function (v, i) { return v !== c2[i]; }).length;
      box.append(h("div.sx-cvs", fig("Plain image", grayCanvas(W, W, plain)), fig("Cipher image", grayCanvas(W, W, c)), fig(same ? "Decrypted: matches" : "Decrypted: wrong key", grayCanvas(W, W, d))),
        h("div.lt-split", h("div", h("small", "Histogram of the plain image"), vhist(plain)), h("div", h("small", "Histogram of the cipher image"), vhist(c))),
        LT.table(["Measure", "Plain", "Cipher", "Good cipher image"], [["Entropy (bits per pixel)", entropy(plain).toFixed(2), entropy(c).toFixed(2), "close to 8"], ["Correlation of neighbouring pixels", hcorr(plain, W).toFixed(3), hcorr(c, W).toFixed(3), "close to 0"]]),
        LT.stats([["Pixels that change when the key changes by 1", (diff / plain.length * 100).toFixed(1) + "%"]]),
        cfg.notes && cfg.notes[mode] ? LT.note(cfg.notes[mode]) : null);
    }
    [key, dkey].forEach(function (i) { i.addEventListener("input", run); });
    el.append(LT.row(LT.field("Method", mSel), LT.field("Encryption key", key), LT.field("Decryption key", dkey)), err, box);
    run();
  });

  /* ---------- XOR on the bits of one byte ---------- */
  LT.register("xor-bits", function (el, cfg) {
    var a = cfg.a != null ? cfg.a : 150, k = cfg.k != null ? cfg.k : 90, box = h("div"), lab = cfg.label || "Pixel";
    function row(name, v, edit, cls) {
      var r = h("div.sx-bits"); r.appendChild(h("span.lt-mono", { style: { width: "6.5rem", "align-self": "center", "font-size": ".8rem" } }, name));
      for (var i = 7; i >= 0; i--) (function (i) { var b = (v >> i) & 1; r.appendChild(h(edit ? "button.sx-bit" + (b ? ".on" : "") + (cls ? "." + cls : "") : "span.sx-bit" + (b ? ".on" : ""), edit ? { type: "button", onclick: function () { edit(i); } } : {}, String(b))); })(i);
      r.appendChild(h("span.lt-mono", { style: { "align-self": "center", "margin-left": ".5rem" } }, "= " + v + " (0x" + hex2(v) + ")")); return r;
    }
    function draw() {
      var c = a ^ k;
      box.innerHTML = ""; box.append(row(lab, a, function (i) { a ^= 1 << i; draw(); }), row("Key", k, function (i) { k ^= 1 << i; draw(); }, "k"), row("XOR", c), row("XOR key again", c ^ k),
        h("div.lt-explain", { html: "Where the key bit is 1 the " + lab.toLowerCase() + " bit flips, where it is 0 it stays. Doing it twice flips the same bits back, so (" + a + " ⊕ " + k + ") ⊕ " + k + " = " + (c ^ k) + "." + (k === 0 ? " A key of 0 changes nothing at all." : k === 255 ? " A key of 255 flips every bit: the result is 255 − " + lab.toLowerCase() + "." : "") }));
    }
    el.append(LT.note("Click any bit of the " + lab.toLowerCase() + " or the key to flip it."), box, LT.row(LT.btn("Random values", function () { a = Math.floor(Math.random() * 256); k = Math.floor(Math.random() * 256); draw(); }), LT.btn("Key = 0", function () { k = 0; draw(); }), LT.btn("Key = 255", function () { k = 255; draw(); })));
    draw();
  });

  /* ---------- LSB embedding step by step ---------- */
  LT.register("lsb-steps", function (el, cfg) {
    var msg = LT.input(cfg.text || "Hi", { size: 6, label: "Message" }), err = LT.err(), tbl = h("div"), ex = h("div.lt-explain"), bitsLine = h("div"), extract = h("div"), cover, bits, stego;
    var player = LT.player({ frames: 1, render: frame, ms: 500 });
    var r = LT.rng(13); var base = []; for (var i = 0; i < 64; i++) base.push(110 + Math.floor(r() * 90));
    function build() {
      err.textContent = ""; var s = msg.value;
      if (/[^\x20-\x7e]/.test(s)) { err.textContent = "Use plain ASCII letters, digits and punctuation."; return; }
      if (s.length > 6) { err.textContent = "Keep it to 6 characters so every step fits on screen."; s = s.slice(0, 6); }
      var bytes = strb(s).concat([0]); bits = []; bytes.forEach(function (b) { for (var j = 7; j >= 0; j--) bits.push((b >> j) & 1); });
      cover = base.slice(0, bits.length); stego = cover.map(function (p, i) { return (p & 254) | bits[i]; });
      bitsLine.innerHTML = ""; bitsLine.appendChild(LT.table(["Character"].concat(bytes.map(function (b) { return b ? LT.esc(String.fromCharCode(b)) : "end (0)"; })), [["ASCII"].concat(bytes.map(String)), ["8 bits"].concat(bytes.map(function (b) { return bin(b, 8); }))]));
      var back = [], txt = ""; for (var j = 0; j + 8 <= stego.length; j += 8) { var v = 0; for (var q = 0; q < 8; q++) v = v * 2 + (stego[j + q] & 1); back.push(v); if (!v) break; txt += String.fromCharCode(v); }
      extract.innerHTML = "Extraction: read the LSB of each stego pixel, group in 8s: " + back.map(function (b) { return bin(b, 8); }).join(" ") + " → <b>" + LT.esc(txt) + "</b> (stops at the zero byte). Pixels changed: " + stego.filter(function (v, i) { return v !== cover[i]; }).length + " of " + stego.length + ", each by exactly 1.";
      player.reset(bits.length);
    }
    function frame(k) {
      if (!bits) return; var lo = Math.max(0, Math.min(k - 3, bits.length - 8)), rows = [];
      for (var i = lo; i < Math.min(bits.length, lo + 8); i++) rows.push([i, cover[i] + " = " + bin(cover[i], 8), i <= k ? String(bits[i]) : "·", i <= k ? stego[i] + " = " + bin(stego[i], 7) + "<b>" + (stego[i] & 1) + "</b>" : "·", i <= k ? (stego[i] - cover[i] > 0 ? "+1" : stego[i] - cover[i] < 0 ? "−1" : "0") : ""]);
      tbl.innerHTML = ""; tbl.appendChild(LT.table(["Pixel", "Cover value", "Message bit", "Stego value", "Change"], rows, { hi: function (j) { return rows[j][0] === k; } }));
      var p = cover[k], b = bits[k], n = stego[k];
      ex.innerHTML = "Bit " + (k + 1) + " of " + bits.length + " (character " + (Math.floor(k / 8) + 1) + "): (" + p + " & 254) | " + b + " = " + n + ". " + (p === n ? "The LSB was already " + b + ", so nothing changes." : "Only the last bit changes, so the pixel moves by 1.");
    }
    msg.addEventListener("input", build);
    el.append(LT.row(LT.field("Message", msg)), err, bitsLine, player.el, tbl, ex, h("p", { html: "" }), extract);
    build();
  });

  /* ---------- stego capacity and k-LSB distortion ---------- */
  LT.register("stego-capacity", function (el, cfg) {
    var w = LT.input(String(cfg.w || 256), { size: 6 }), hh = LT.input(String(cfg.h || 256), { size: 6 }), ch = 1, k = cfg.k || 1, err = LT.err(), cap = h("div"), demo = h("div");
    var chSel = LT.select([["1", "1 (grayscale)"], ["3", "3 (RGB colour)"]], 1, function () { ch = +chSel.value; run(); }, "Channels");
    var sl = LT.slider("Bits used per value (k)", 1, 4, 1, k, function (v) { k = v; run(); });
    var N = 64, cov = []; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) cov.push(Math.round(30 + 190 * (x + y) / (2 * N - 2)));
    function run() {
      err.textContent = ""; cap.innerHTML = ""; demo.innerHTML = "";
      var W = +w.value, H = +hh.value;
      if (!(W >= 1 && H >= 1 && W <= 20000 && H <= 20000 && W === Math.floor(W) && H === Math.floor(H))) { err.textContent = "Width and height must be whole numbers from 1 to 20000."; return; }
      var bitsN = W * H * ch * k, chars = Math.max(0, Math.floor(bitsN / 8) - 1);
      cap.appendChild(LT.stats([["Bits available", bitsN.toLocaleString("en")], ["Characters (one byte each, minus the end marker)", chars.toLocaleString("en")], ["About", (bitsN / 8 / 1024).toFixed(1) + " KB"], ["Largest change to one value", "±" + (Math.pow(2, k) - 1)]]));
      var r = LT.rng(99), st = cov.map(function (p) { var m = Math.floor(r() * Math.pow(2, k)); return (p >> k << k) | m; });
      var mse = 0; st.forEach(function (v, i) { mse += (v - cov[i]) * (v - cov[i]); }); mse /= st.length;
      var psnr = mse ? 10 * Math.log10(255 * 255 / mse) : Infinity, dif = st.map(function (v, i) { return Math.min(255, Math.abs(v - cov[i]) * Math.floor(255 / (Math.pow(2, k) - 1))); });
      demo.append(h("div.sx-cvs", fig("Cover", grayCanvas(N, N, cov)), fig("Stego, k = " + k + ", full of random bits", grayCanvas(N, N, st)), fig("Difference (stretched)", grayCanvas(N, N, dif))),
        LT.stats([["MSE", mse.toFixed(2)], ["PSNR", isFinite(psnr) ? psnr.toFixed(1) + " dB" : "infinite"], ["Verdict", psnr > 40 ? "invisible to the eye" : psnr > 30 ? "hard to see, but measurable" : "visible damage"]]),
        LT.note("Using more low bits per value stores more, but each extra bit doubles the largest change and lowers the PSNR. That is the capacity against invisibility trade-off."));
    }
    [w, hh].forEach(function (i) { i.addEventListener("input", run); });
    el.append(LT.row(LT.field("Width (pixels)", w), LT.field("Height (pixels)", hh), LT.field("Channels", chSel), sl), err, cap, demo);
    run();
  });

  /* ---------- audio scrambling on a generated tone ---------- */
  LT.register("audio-scramble", function (el, cfg) {
    var N = 240, mode = cfg.mode || "xor1", key = LT.input(String(cfg.key || 90), { size: 7 }), dkey = LT.input(String(cfg.key || 90), { size: 7 }), err = LT.err(), box = h("div");
    var tone = []; for (var i = 0; i < N; i++) { var t = i / N, env = Math.sin(Math.PI * t); tone.push(Math.round(128 + 120 * env * (0.65 * Math.sin(2 * Math.PI * 4 * t) + 0.35 * Math.sin(2 * Math.PI * 13 * t)))); }
    var mSel = LT.select([["xor1", "XOR every sample with one key byte"], ["xorks", "XOR with a keystream"], ["shuffle", "Shuffle blocks of 16 samples"]], mode, function () { mode = mSel.value; run(); }, "Method");
    function enc(s, k, dec) {
      if (mode === "xor1") return s.map(function (v) { return v ^ (k & 255); });
      if (mode === "xorks") { var ks = keystream(k, s.length); return s.map(function (v, i) { return v ^ ks[i]; }); }
      var B = 16, nb = s.length / B, P = perm(k, nb), out = s.slice();
      for (var b = 0; b < nb; b++) for (var j = 0; j < B; j++) { if (!dec) out[b * B + j] = s[P[b] * B + j]; else out[P[b] * B + j] = s[b * B + j]; }
      return out;
    }
    function run() {
      err.textContent = ""; box.innerHTML = "";
      var k = +key.value, dk = +dkey.value;
      if (!/^\d{1,9}$/.test(key.value.trim()) || !/^\d{1,9}$/.test(dkey.value.trim())) { err.textContent = "Keys are whole numbers."; return; }
      if (mode === "xor1" && (k > 255 || dk > 255)) { err.textContent = "One key byte means a key from 0 to 255."; return; }
      var c = enc(tone, k), d = enc(c, dk, true), ok = d.join() === tone.join();
      function pts(a) { return a.map(function (v, i) { return [i, v]; }); }
      box.append(LT.chart([{ name: "original", pts: pts(tone), cls: "s2" }, { name: "encrypted", pts: pts(c), cls: "s1" }], { h: 220, xl: "sample number", yl: "8-bit value", yr: [0, 255] }),
        LT.chart([{ name: ok ? "decrypted: same as original" : "decrypted with the wrong key", pts: pts(d), cls: ok ? "s0" : "s3" }], { h: 170, xl: "sample number", yl: "8-bit value", yr: [0, 255] }),
        LT.stats([["Correlation original vs encrypted", corr(tone, c).toFixed(3)], ["Decryption", ok ? "exact" : "wrong key: noise"]]),
        cfg.notes && cfg.notes[mode] ? LT.note(cfg.notes[mode]) : null);
    }
    [key, dkey].forEach(function (i) { i.addEventListener("input", run); });
    el.append(LT.row(LT.field("Method", mSel), LT.field("Encryption key", key), LT.field("Decryption key", dkey)), err, box);
    run();
  });
})();
