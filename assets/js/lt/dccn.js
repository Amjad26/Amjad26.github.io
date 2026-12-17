/* dccn.js: routing and switching tools for the Data Communication and Computer Networks labs: subnet drill, DTP,
   a small router model (static, RIP and EIGRP routes, ping and traceroute), classful RIP, EIGRP DUAL, route summaries,
   VTP, OSPF tuning and a ping fault finder. Original code for amjad26.github.io. */
(function () {
"use strict";
var LT = window.LT, h = LT.h, S = LT.svg;
LT.css("dccn", [
".dc-in{width:9.5rem}.dc-in.ok{border-color:var(--teal)!important}.dc-in.bad{border-color:var(--rose)!important}",
".dc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr));gap:.4rem .7rem;margin:.4rem 0}",
".dc-grid .lt-field input{width:100%}",
".dc-res{list-style:none;padding:0;margin:.4rem 0}.dc-res li{padding:.15rem 0 .15rem 1.5rem;position:relative}",
".dc-res li::before{position:absolute;left:0;font-weight:700}.dc-res .ok::before{content:'✔';color:var(--teal)}",
".dc-res .bad::before{content:'✘';color:var(--rose)}.dc-res .warn::before{content:'!';color:var(--accent);left:.3rem}",
".dc-flags{display:inline-flex;gap:3px;flex-wrap:wrap}.dc-flags span{font-family:var(--mono);font-size:.72rem;padding:.1rem .35rem;border:1px solid var(--line);border-radius:4px;color:var(--paper-dim)}",
".dc-flags span.on{border-color:var(--accent);color:var(--accent);font-weight:700}",
".dc-cap{cursor:pointer}.dc-cap tr:hover td{background:color-mix(in srgb,var(--teal) 12%,transparent)}",
".dc-hx{display:flex;flex-wrap:wrap;gap:2px;font-family:var(--mono);font-size:.82rem;margin:.4rem 0}",
".dc-hx span{padding:.2rem .3rem;border-radius:4px;border:1px solid var(--line)}",
".dc-hx .g{border-color:var(--accent);color:var(--accent)}.dc-hx .s{border-color:var(--violet);color:var(--violet)}.dc-hx .i{border-color:var(--teal);color:var(--teal)}",
".dc-bits{font-family:var(--mono);font-size:.8rem;line-height:1.7;overflow-x:auto}.dc-bits b{color:var(--accent)}.dc-bits i{color:var(--paper-dim);font-style:normal}",
".dc-tw textarea{width:100%;min-height:9rem}.dc-big{font-size:1.15rem;font-family:var(--mono);margin:.3rem 0;word-break:break-all}",
".lt-svgbox .dc-s{font-size:10px;fill:var(--paper-dim)}.lt-svgbox .dc-b{font-weight:700}.lt-svgbox .dc-a{fill:var(--accent)}",
".dc-ah{fill:var(--paper-dim)}.dc-ah.on{fill:var(--accent)}"
].join(""));
/* ---------- IPv4 helpers ---------- */
function p4(s) {
  var m = String(s == null ? "" : s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  var n = 0;
  for (var i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; }
  return n;
}
function s4(n) { n = n >>> 0; return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."); }
function mk(l) { return l <= 0 ? 0 : (0xFFFFFFFF << (32 - l)) >>> 0; }
function band(a, b) { return (a & b) >>> 0; }
function plen(m) { var l = 0; while (l < 32 && ((m >>> (31 - l)) & 1)) l++; return mk(l) === (m >>> 0) ? l : -1; }
function pmask(s) { s = String(s == null ? "" : s).trim().replace(/^\//, ""); if (/^\d{1,2}$/.test(s)) return +s <= 32 ? +s : -1; var m = p4(s); return m == null ? -1 : plen(m); }
function inNet(a, n, l) { return band(a, mk(l)) === band(n, mk(l)); }
function classLen(a) { var f = a >>> 24; return f < 128 ? 8 : f < 192 ? 16 : f < 224 ? 24 : 32; }
function cidr(s) {
  var t = String(s || "").trim().split(/\s*\/\s*|\s+/), a = p4(t[0]);
  if (a == null) return null;
  var l = t.length > 1 ? pmask(t[1]) : classLen(a);
  return l < 0 ? null : { ip: a, len: l, net: band(a, mk(l)) };
}
function cs(c) { return s4(c.net) + "/" + c.len; }
function bin8(n) { return ("0000000" + n.toString(2)).slice(-8); }
/* ---------- drawing and misc ---------- */
function svgBox(w, hh, label) { return S("svg", { viewBox: "0 0 " + w + " " + hh, class: "lt-svgbox", role: "img", "aria-label": label || "diagram" }); }
function node(g, x, y, w, hh, t, cls, sub) {
  var r = S("rect", { x: x - w / 2, y: y - hh / 2, width: w, height: hh, rx: 7, class: "lt-node " + (cls || "") });
  g.appendChild(r);
  g.appendChild(S("text", { x: x, y: sub ? y - 2 : y + 4, "text-anchor": "middle" }, t));
  if (sub) g.appendChild(S("text", { x: x, y: y + 11, "text-anchor": "middle", class: "dc-s" }, sub));
  return r;
}
function line(g, x1, y1, x2, y2, cls) { var l = S("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: "lt-edge " + (cls || "") }); g.appendChild(l); return l; }
function txt(g, x, y, s, cls, an) { var t = S("text", { x: x, y: y, "text-anchor": an || "middle", class: cls || "" }, s); g.appendChild(t); return t; }
function safe(fn, err) { return function () { try { if (err) err.textContent = ""; fn.apply(this, arguments); } catch (e) { if (err) err.textContent = "That did not work: " + e.message; if (window.console) console.error(e); } }; }
function pad(s, n) { s = String(s); while (s.length < n) s += " "; return s; }
function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function pickr(a) { return a[Math.floor(Math.random() * a.length)]; }
function yes(b) { return b ? '<span class="lt-good">✔</span>' : '<span class="lt-badc">✘</span>'; }
function resList(rows) { return h("ul.dc-res", rows.map(function (r) { return h("li." + r[0], { html: r[1] }); })); }
function ta(val, rows, label) { var t = h("textarea.lt-mono", { rows: rows || 8, spellcheck: "false", "aria-label": label || "text" }); t.value = Array.isArray(val) ? val.join("\n") : (val || ""); return t; }
// canonical Cisco interface names: fa0/0, f0/0, FastEthernet 0/0 -> Fa0/0
function ifn(s) {
  var m = String(s || "").trim().match(/^([a-z-]+)\s*([\d/.:]+)$/i);
  if (!m) return null;
  var k = m[1].toLowerCase(), map = [["gigabitethernet", "G", 1], ["fastethernet", "Fa", 1], ["ethernet", "E", 1], ["serial", "S", 1], ["loopback", "Lo", 1], ["vlan", "Vlan", 1], ["tunnel", "Tu", 2]];
  for (var i = 0; i < map.length; i++) if (map[i][0].indexOf(k) === 0 && k.length >= map[i][2]) return map[i][1] + m[2];
  if (k === "gi") return "G" + m[2];
  return null;
}
var LONGIF = { G: "GigabitEthernet", Fa: "FastEthernet", E: "Ethernet", S: "Serial", Lo: "Loopback", Vlan: "Vlan", Tu: "Tunnel" };
function ifLong(n) { var m = String(n).match(/^([A-Za-z]+)(.*)$/); return m && LONGIF[m[1]] ? LONGIF[m[1]] + m[2] : n; }
/* ---------- subnet drill: work it out, then check ---------- */
function subAns(a, len, old) {
  var M = mk(len), net = band(a, M), bc = (net | (~M >>> 0)) >>> 0, r = { net: net, bc: bc, first: net + 1, last: bc - 1, hb: 32 - len, hosts: Math.pow(2, 32 - len) - 2 };
  if (old != null) { r.sb = len - old; r.subs = Math.pow(2, len - old); }
  return r;
}
LT.register("subdrill", function (el, cfg) {
  var P = cfg.problems || [["192.168.100.25/28"], ["192.168.200.139", 24, 27]];
  var lab = function (p) { return p.length > 1 ? p[0] + ", /" + p[1] + " to /" + p[2] : p[0]; };
  var sel = LT.select(P.map(function (p, i) { return [i, lab(p)]; }).concat([["r1", "Random: address and prefix"], ["r2", "Random: old and new mask"]]), 0, function () { load(); }, "Problem");
  var cur, F = {}, grid = h("div.dc-grid"), q = h("p.dc-big"), fb = h("div.lt-explain"), work = h("div"), score = [0, 0], sc = h("span");
  var defs = [["net", "Network address", 1], ["bc", "Broadcast address", 1], ["first", "First host", 1], ["last", "Last host", 1], ["hb", "Host bits", 0], ["hosts", "Usable hosts", 0], ["sb", "Subnet bits", 0], ["subs", "Subnets created", 0]];
  function load() {
    var v = sel.value, a, len, old = null;
    if (v === "r1") { len = rint(17, 30); a = rint(1, 223) * 16777216 + rint(0, 16777215); }
    else if (v === "r2") { old = pickr([8, 16, 24]); len = old + rint(1, Math.min(14, 30 - old)); a = (old === 8 ? rint(1, 126) : old === 16 ? rint(128, 191) : rint(192, 223)) * 16777216 + rint(0, 16777215); }
    else { var p = P[+v], t = p[0].split("/"); a = p4(t[0]); len = p.length > 1 ? p[2] : +t[1]; if (p.length > 1) old = p[1]; }
    cur = { a: a, len: len, old: old, ans: subAns(a, len, old) };
    q.textContent = old == null ? s4(a) + "/" + len : s4(a) + "   mask " + s4(mk(old)) + " → " + s4(mk(len));
    grid.innerHTML = ""; F = {}; fb.textContent = ""; work.innerHTML = "";
    defs.forEach(function (d) {
      if ((d[0] === "sb" || d[0] === "subs") && old == null) return;
      var i = LT.input("", { size: 14, label: d[1], ph: d[2] ? "a.b.c.d" : "number" }); i.classList.add("dc-in");
      i.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
      F[d[0]] = i; grid.appendChild(LT.field(d[1], i));
    });
  }
  function val(k, s) { var d = defs.filter(function (x) { return x[0] === k; })[0]; if (d[2]) return p4(s); s = s.replace(/[\s,]/g, ""); return /^\d+$/.test(s) ? +s : null; }
  function check() {
    var n = 0, tot = 0, empty = 0;
    Object.keys(F).forEach(function (k) {
      var i = F[k], v = val(k, i.value), ok = v === cur.ans[k]; tot++; if (!i.value.trim()) empty++;
      i.classList.toggle("ok", ok); i.classList.toggle("bad", !ok && !!i.value.trim()); if (ok) n++;
    });
    if (empty === tot) { fb.innerHTML = "Fill in the boxes first, then press Check."; return; }
    score[0] += n; score[1] += tot; sc.textContent = "Total so far: " + score[0] + " of " + score[1] + " boxes right";
    fb.innerHTML = n === tot ? '<b class="lt-good">All ' + tot + " right.</b> Try another problem." : '<b class="lt-badc">' + n + " of " + tot + " right.</b> Fix the red boxes, or press Show the working.";
  }
  function show() {
    var A = cur.ans, len = cur.len, k = Math.floor(len / 8), oct = [cur.a >>> 24, (cur.a >>> 16) & 255, (cur.a >>> 8) & 255, cur.a & 255], m = (mk(len) >>> (24 - 8 * k)) & 255, rows = [];
    var how = len % 8 === 0 ? "The mask ends on an octet boundary, so keep the first " + k + " octet" + (k === 1 ? "" : "s") + " and set the rest to 0 for the network and 255 for the broadcast." :
      "Octet " + (k + 1) + " of the mask is " + m + ", so the block size is 256 − " + m + " = " + (256 - m) + ". The address has " + oct[k] + " there, which falls in the block " + Math.floor(oct[k] / (256 - m)) * (256 - m) + " to " + (Math.floor(oct[k] / (256 - m)) * (256 - m) + 255 - m) + ".";
    rows.push(["Network address", s4(A.net)], ["Broadcast address", s4(A.bc)], ["First host", s4(A.first)], ["Last host", s4(A.last)], ["Host bits", A.hb + " (32 − " + len + ")"], ["Usable hosts", "2<sup>" + A.hb + "</sup> − 2 = " + A.hosts.toLocaleString("en")]);
    if (cur.old != null) rows.push(["Subnet bits", A.sb + " (" + len + " − " + cur.old + ")"], ["Subnets created", "2<sup>" + A.sb + "</sup> = " + A.subs.toLocaleString("en")]);
    work.innerHTML = "";
    work.append(LT.note(how), LT.table(["Item", "Answer"], rows),
      h("div.dc-bits", { html: "Address " + bitsHtml(cur.a, len) + "<br>Mask    " + bitsHtml(mk(len), len) + "<br>Network " + bitsHtml(A.net, len) }));
  }
  el.append(LT.row(LT.field("Problem", sel), LT.btn("New random", function () { if (!/^r/.test(sel.value)) sel.value = "r1"; load(); }, "ghost")), q, grid,
    LT.row(LT.btn("Check", check, "primary"), LT.btn("Show the working", show, "ghost"), sc), fb, work);
  load();
});
function bitsHtml(n, len) { var s = ""; for (var i = 0; i < 32; i++) { if (i && i % 8 === 0) s += "."; s += (i < len ? "<b>" : "<i>") + ((n >>> (31 - i)) & 1) + (i < len ? "</b>" : "</i>"); } return s; }
/* ---------- DTP: what two port modes make ---------- */
var DTPM = [["access", "access", "static access"], ["trunk", "trunk", "trunk"], ["desirable", "dynamic desirable", "dynamic desirable"], ["auto", "dynamic auto", "dynamic auto"], ["nonego", "trunk + nonegotiate", "trunk"]];
// result for one end: "trunk" or "access"
function dtpEnd(a, b) {
  if (a === "access") return "access";
  if (a === "trunk" || a === "nonego") return "trunk";
  var bt = b === "trunk" || b === "desirable" || (a === "desirable" && b === "auto"); // b sends DTP asking to trunk, or answers yes
  return bt ? "trunk" : "access";
}
function dtpRes(a, b) { var x = dtpEnd(a, b), y = dtpEnd(b, a); return x === y ? x : "limited"; }
LT.register("dtp", function (el, cfg) {
  var nm = cfg.names || ["S1", "S2"], port = cfg.port || "Fa0/1", nat = cfg.native || 99;
  var mo = DTPM.map(function (m) { return [m[0], m[1]]; });
  var sa = LT.select(mo, cfg.a || "desirable", draw, nm[0] + " mode"), sb = LT.select(mo, cfg.b || "auto", draw, nm[1] + " mode");
  var vo = [[1, "1 (default)"], [nat, String(nat)]], na = LT.select(vo, nat, draw, nm[0] + " native VLAN"), nb = LT.select(vo, nat, draw, nm[1] + " native VLAN");
  var pic = h("div"), out = h("div"), mat = h("div");
  function sw(m) { return m === "nonego" ? "switchport mode trunk\n switchport nonegotiate" : m === "access" ? "switchport mode access" : m === "trunk" ? "switchport mode trunk" : "switchport mode dynamic " + m; }
  function lbl(m) { return DTPM.filter(function (x) { return x[0] === m; })[0]; }
  function draw() {
    var a = sa.value, b = sb.value, r = dtpRes(a, b), ea = dtpEnd(a, b), eb = dtpEnd(b, a), sv = svgBox(360, 120, "Two switches joined by one link");
    var cls = r === "trunk" ? "ok" : r === "limited" ? "bad" : "";
    line(sv, 90, 50, 270, 50, cls); node(sv, 60, 50, 80, 34, nm[0], "on"); node(sv, 300, 50, 80, 34, nm[1], "on");
    txt(sv, 180, 40, r === "trunk" ? "trunk (802.1Q)" : r === "limited" ? "mismatch" : "access link", "dc-b");
    txt(sv, 110, 72, ea, "dc-s", "start"); txt(sv, 250, 72, eb, "dc-s", "end");
    var p = [["PC-A", 10], ["PC-B", 10], ["PC-C", 20]];
    txt(sv, 60, 100, "PC-A (VLAN 10)", "dc-s"); txt(sv, 300, 100, "PC-B (10), PC-C (20)", "dc-s");
    pic.innerHTML = ""; pic.appendChild(sv);
    var trunkOK = r === "trunk", natOK = !trunkOK || +na.value === +nb.value;
    var tests = [
      ["PC-A to PC-B (both VLAN 10, on different switches)", trunkOK, trunkOK ? "Frames for VLAN 10 cross the trunk with an 802.1Q tag." : "The link is not a trunk. It carries one VLAN only (VLAN 1 by default), so VLAN 10 frames cannot cross."],
      ["PC-B to PC-C (VLAN 10 to VLAN 20)", false, "Different VLANs are different subnets. They need a router (lab 7), whatever the link mode."],
      [nm[0] + " to " + nm[1] + " management address (VLAN " + nat + ")", trunkOK && natOK, !trunkOK ? "VLAN " + nat + " cannot cross a link that is not a trunk." : natOK ? "Works." : "Native VLAN mismatch: untagged frames sent in VLAN " + na.value + " on " + nm[0] + " arrive in VLAN " + nb.value + " on " + nm[1] + "."]
    ];
    out.innerHTML = "";
    out.append(LT.stats([["Link becomes", r === "limited" ? "a mismatch" : r], ["DTP frames sent by", [a, b].map(function (m, i) { return m === "access" || m === "nonego" ? null : nm[i]; }).filter(Boolean).join(" and ") || "neither switch"]]),
      LT.table(["Test", "Result", "Why"], tests.map(function (t) { return [t[0], yes(t[1]), t[2]]; })));
    if (r === "limited") out.appendChild(LT.note("One end trunks and the other stays an access port. Tagged frames are dropped by the access end, so only the native VLAN gets through. Set both ends the same way."));
    if (trunkOK && !natOK) out.appendChild(LT.note("CDP warns on both switches: <code>%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on " + ifLong(port) + " (" + na.value + "), with " + nm[1] + " " + ifLong(port) + " (" + nb.value + ")</code>"));
    var o = LT.out();
    o.textContent = [0, 1].map(function (i) {
      var m = i ? b : a, e = i ? eb : ea, nv = i ? nb.value : na.value;
      return nm[i] + "(config)#interface " + port.toLowerCase() + "\n" + nm[i] + "(config-if)#" + sw(m).replace("\n ", "\n" + nm[i] + "(config-if)#") + (+nv !== 1 ? "\n" + nm[i] + "(config-if)#switchport trunk native vlan " + nv : "") +
        "\n" + nm[i] + "#show interfaces " + port.toLowerCase() + " switchport\nName: " + port + "\nSwitchport: Enabled\nAdministrative Mode: " + lbl(m)[2] + "\nOperational Mode: " + (e === "trunk" ? "trunk" : "static access") +
        "\nNegotiation of Trunking: " + (m === "access" || m === "nonego" ? "Off" : "On") + "\nTrunking Native Mode VLAN: " + nv;
    }).join("\n\n");
    out.append(h("h4", "The commands and what the switches report"), o);
    mat.innerHTML = "";
    mat.appendChild(LT.table([nm[0] + " \\ " + nm[1]].concat(DTPM.map(function (m) { return m[1]; })), DTPM.map(function (x) {
      return [x[1]].concat(DTPM.map(function (y) { var v = dtpRes(x[0], y[0]), on = x[0] === a && y[0] === b, s = v === "limited" ? "mismatch" : v; return on ? "<b>[" + s + "]</b>" : s; }));
    }), { caption: "Every pair of modes (yours is in brackets)" }));
  }
  // predict game
  var gq = h("p"), gfb = h("p.lt-explain"), gs = [0, 0], cur;
  function nq() { cur = [pickr(DTPM)[0], pickr(DTPM)[0]]; gq.innerHTML = "One end is <b>" + lbl(cur[0])[1] + "</b>, the other is <b>" + lbl(cur[1])[1] + "</b>. What does the link become?"; gfb.textContent = ""; }
  function guess(g) {
    var r = dtpRes(cur[0], cur[1]); gs[1]++; if (g === r) gs[0]++;
    gfb.innerHTML = (g === r ? '<b class="lt-good">Right.</b> ' : '<b class="lt-badc">Not quite.</b> It becomes ' + (r === "limited" ? "a mismatch" : "an " + r + " link").replace("an trunk", "a trunk") + ". ") + "Score " + gs[0] + " of " + gs[1] + ".";
    setTimeout(nq, 1600);
  }
  el.append(h("div.lt-split", h("div", LT.row(LT.field(nm[0] + " " + port, sa), LT.field(nm[1] + " " + port, sb)), LT.row(LT.field(nm[0] + " native VLAN", na), LT.field(nm[1] + " native VLAN", nb))), pic), out, mat,
    h("h4", "Predict the link"), gq, LT.row(LT.btn("Trunk", function () { guess("trunk"); }), LT.btn("Access", function () { guess("access"); }), LT.btn("Mismatch", function () { guess("limited"); })), gfb);
  draw(); nq();
});
/* ---------- a small router model: connected, static and distance-vector routes, ping and traceroute ---------- */
var IFT = { S: [1544, 20000], G: [1000000, 10], Fa: [100000, 100], E: [10000, 1000], Lo: [8000000, 5000] };
function ifType(n) { var m = String(n).match(/^[A-Za-z]+/); return IFT[m && m[0]] || IFT.E; }
function ifM(f) { var t = ifType(f.n); return [f.bw || t[0], t[1]]; }
function eMetric(m) { return 256 * (Math.floor(1e7 / m.bw) + Math.floor(m.dl / 10)); }
function mBetter(a, b, eig) { return eig ? eMetric(a) - eMetric(b) : a - b; }
function parseRoute(s) {
  var t = String(s).trim().replace(/^\S*#\s*/, "").replace(/^ip\s+route\s+/i, "").split(/\s+/), n = p4(t[0]), m = t[1] ? pmask(t[1]) : -1;
  if (n == null || m < 0 || !t[2]) return null;
  var nh = p4(t[2]), ifc = nh == null ? ifn(t[2]) : null;
  if (nh == null && !ifc) return null;
  var ad = +t[3] || 1;
  return { net: band(n, mk(m)), len: m, nh: nh, ifc: ifc, ad: ad, host: n !== band(n, mk(m)) };
}
function netBuild(spec) {
  var M = { R: {}, H: {}, ro: [], ho: [], proto: spec.proto || null, errs: [], links: spec.links || null };
  (spec.routers || []).forEach(function (r) {
    var R = { n: r.n, x: r.x, y: r.y, ifs: {}, io: [], st: [], dyn: r.dyn || null, tab: [], cnt: 0 };
    (r.ifs || []).forEach(function (f) { var c = cidr(f[1]), nm = ifn(f[0]) || f[0]; R.ifs[nm] = { n: nm, ip: c ? c.ip : null, len: c ? c.len : 0, up: f[2] !== "down", bw: +f[3] || 0 }; R.io.push(nm); });
    (r.st || []).forEach(function (s, i) { if (!String(s).trim()) return; var p = parseRoute(s); if (p) R.st.push(p); else M.errs.push(r.n + ", route line " + (i + 1) + ": <code>" + LT.esc(s) + "</code> is not <code>ip route network mask next-hop-or-interface</code>."); });
    M.R[r.n] = R; M.ro.push(r.n);
  });
  (spec.hosts || []).forEach(function (x) { var c = cidr(x.ip); M.H[x.n] = { n: x.n, x: x.x, y: x.y, ip: c ? c.ip : null, len: c ? c.len : 24, gw: p4(x.gw), fw: !!x.fw }; M.ho.push(x.n); });
  netRoutes(M);
  return M;
}
function upIfs(R) { return R.io.map(function (k) { return R.ifs[k]; }).filter(function (f) { return f.up && f.ip != null; }); }
// who owns an address on the subnet of interface f (of router R)
function owner(M, ip, R, f) {
  var res = null;
  M.ro.forEach(function (n) { if (n === R.n) return; upIfs(M.R[n]).forEach(function (g) { if (g.ip === ip && inNet(ip, f.ip, f.len) && g.len === f.len && !/^Lo/.test(g.n)) res = { r: n, f: g }; }); });
  M.ho.forEach(function (n) { var H = M.H[n]; if (H.ip === ip && inNet(ip, f.ip, f.len)) res = { h: n }; });
  return res;
}
function peerOf(M, R, f) { // the other router on a point-to-point serial link
  if (!/^S/.test(f.n)) return null;
  var res = null;
  M.ro.forEach(function (n) { if (n === R.n) return; upIfs(M.R[n]).forEach(function (g) { if (/^S/.test(g.n) && g.len === f.len && inNet(g.ip, f.ip, f.len)) res = { r: n, f: g }; }); });
  return res;
}
function partic(R, f) { if (!R.dyn) return false; if (R.dyn === "all") return true; return R.dyn.some(function (c) { var x = cidr(c); return x && inNet(f.ip, x.net, x.len); }); }
function netRoutes(M) {
  var P = M.proto, eig = P && P.kind === "eigrp";
  M.ro.forEach(function (n) { var R = M.R[n]; R.conn = upIfs(R).map(function (f) { return { net: band(f.ip, mk(f.len)), len: f.len, f: f }; }); R.lrn = {}; });
  if (P) {
    for (var round = 0; round < 40; round++) {
      var nxt = {}, changed = false;
      M.ro.forEach(function (n) { nxt[n] = {}; M.R[n].adv = {}; });
      M.ro.forEach(function (n) {
        var R = M.R[n];
        upIfs(R).forEach(function (f) {
          if (!partic(R, f) || /^Lo/.test(f.n)) return;
          var pe = null;
          M.ro.forEach(function (m) { if (m === n) return; upIfs(M.R[m]).forEach(function (g) { if (!/^Lo/.test(g.n) && g.len === f.len && inNet(g.ip, f.ip, f.len) && partic(M.R[m], g)) pe = { r: m, f: g }; }); });
          if (!pe) return;
          var adv = {}, mi = classLen(f.ip), MI = band(f.ip, mk(mi));
          function add(net, len, met) {
            var Mp = band(net, mk(classLen(net))), cl = classLen(net);
            if (P.auto && Mp !== MI) { net = Mp; len = cl; }
            else if (P.v === 1 && Mp === MI && len !== f.len) return;
            var k = net + "/" + len; if (!adv[k] || mBetter(met, adv[k].met, eig) < 0) adv[k] = { net: net, len: len, met: met, sum: P.auto && Mp !== MI && cl !== 32 };
          }
          R.conn.forEach(function (c) { if (partic(R, c.f) && c.f !== f) add(c.net, c.len, eig ? { bw: ifM(c.f)[0], dl: ifM(c.f)[1] } : 0); });
          Object.keys(R.lrn).forEach(function (k) { var L = R.lrn[k]; if (L.paths.some(function (p) { return p.ifc === f.n; })) return; add(L.net, L.len, L.met); });
          R.adv[f.n] = { to: pe.r, f: f, pf: pe.f, list: adv };
          var Q = M.R[pe.r], T = ifM(pe.f);
          Object.keys(adv).forEach(function (k) {
            var a = adv[k];
            if (Q.conn.some(function (c) { return c.net === a.net && c.len === a.len; })) return;
            if (Q.conn.some(function (c) { return c.len > a.len && inNet(c.net, a.net, a.len); })) return; // classful: it knows its own major network
            var met = eig ? { bw: Math.min(a.met.bw, T[0]), dl: a.met.dl + T[1] } : a.met + 1;
            if (!eig && met > 15) return;
            var cur = nxt[pe.r][k], path = { nh: f.ip, ifc: pe.f.n, via: n, rd: a.met };
            if (!cur || mBetter(met, cur.met, eig) < 0) nxt[pe.r][k] = { net: a.net, len: a.len, met: met, paths: [path] };
            else if (mBetter(met, cur.met, eig) === 0) cur.paths.push(path);
          });
        });
      });
      M.ro.forEach(function (n) { if (JSON.stringify(nxt[n]) !== JSON.stringify(M.R[n].lrn)) changed = true; M.R[n].lrn = nxt[n]; });
      if (!changed) break;
    }
  }
  M.ro.forEach(function (n) {
    var R = M.R[n], T = [];
    R.conn.forEach(function (c) { T.push({ net: c.net, len: c.len, code: "C", ad: 0, paths: [{ ifc: c.f.n }] }); if (c.len < 32) T.push({ net: c.f.ip, len: 32, code: "L", ad: 0, paths: [{ ifc: c.f.n }] }); });
    Object.keys(R.lrn).forEach(function (k) { var L = R.lrn[k]; T.push({ net: L.net, len: L.len, code: eig ? "D" : "R", ad: eig ? 90 : 120, met: L.met, paths: L.paths }); });
    R.tab = T;
    R.st.forEach(function (s) { // a static route is installed when its interface is up or its next hop resolves
      var ok = s.ifc ? R.ifs[s.ifc] && R.ifs[s.ifc].up && R.ifs[s.ifc].ip != null : !!lpm(R, s.nh, true);
      if (!ok) return;
      var same = T.filter(function (e) { return e.net === s.net && e.len === s.len; })[0];
      var e = { net: s.net, len: s.len, code: s.len === 0 ? "S*" : "S", ad: s.ad, met: 0, paths: [{ nh: s.nh, ifc: s.ifc }] };
      if (!same) T.push(e); else if (same.code.charAt(0) === "S" && same.ad === s.ad) same.paths.push(e.paths[0]); else if (s.ad < same.ad) T.splice(T.indexOf(same), 1, e);
    });
  });
}
function lpm(R, ip, noStatic) {
  var best = null;
  R.tab.forEach(function (e) { if (noStatic && e.code.charAt(0) === "S") return; if (inNet(ip, e.net, e.len) && (!best || e.len > best.len)) best = e; });
  return best;
}
// resolve a route path to [interface, next-hop ip or null]
function resolve(R, p, dst, depth) {
  if (p.ifc && !p.nh) return [R.ifs[p.ifc], null];
  if (p.ifc && p.nh != null && R.ifs[p.ifc] && inNet(p.nh, R.ifs[p.ifc].ip, R.ifs[p.ifc].len)) return [R.ifs[p.ifc], p.nh];
  var e = depth > 4 ? null : lpm(R, p.nh);
  if (!e) return null;
  var q = e.paths[0];
  if (e.code === "C") return [R.ifs[q.ifc], p.nh];
  return resolve(R, q, dst, (depth || 0) + 1);
}
function ownsIp(M, dev, ip) { if (M.H[dev]) return M.H[dev].ip === ip; return upIfs(M.R[dev]).some(function (f) { return f.ip === ip; }); }
// carry one packet from device dev (already holding it) toward dst. Returns {end, at, path, src}
function carry(M, dev, src, dst, ttl, trace) {
  var path = [dev], guard = 0;
  if (ownsIp(M, dev, dst)) return { end: "here", at: dev, path: path };
  var H = M.H[dev];
  if (H) {
    if (H.ip == null) return { end: "arp", at: dev, path: path };
    var nh = inNet(dst, H.ip, H.len) ? dst : H.gw, fake = { ip: H.ip, len: H.len, n: "nic" }, o = nh == null ? null : owner(M, nh, { n: "" }, fake);
    if (o && o.h === dev) o = null;
    if (!o) return { end: "arp", at: dev, path: path };
    if (o.h) return o.h && M.H[o.h].ip === dst ? { end: "here", at: o.h, path: path.concat(o.h) } : { end: "timeout", at: dev, path: path };
    dev = o.r; path.push(dev);
  }
  while (guard++ < 40) {
    var R = M.R[dev];
    if (ownsIp(M, dev, dst)) return { end: "here", at: dev, path: path };
    if (--ttl <= 0) return { end: "ttl", at: dev, path: path };
    var e = lpm(R, dst);
    if (!e) return { end: "unreach", at: dev, path: path };
    var p = e.paths[R.cnt++ % e.paths.length], rs = e.code === "C" ? [R.ifs[p.ifc], dst] : resolve(R, p, dst, 0);
    if (!rs || !rs[0]) return { end: "unreach", at: dev, path: path };
    var f = rs[0], hop = rs[1], o2;
    if (hop == null) { o2 = peerOf(M, R, f) || owner(M, dst, R, f); }
    else o2 = owner(M, hop, R, f);
    if (!o2) return { end: "timeout", at: dev, path: path };
    if (o2.h) { path.push(o2.h); return M.H[o2.h].ip === dst ? { end: "here", at: o2.h, path: path } : { end: "timeout", at: o2.h, path: path }; }
    dev = o2.r; path.push(dev);
  }
  return { end: "ttl", at: dev, path: path };
}
function srcIpFor(M, dev, dst) { // the address a device uses as source toward dst
  if (M.H[dev]) return M.H[dev].ip;
  var R = M.R[dev], e = lpm(R, dst);
  if (!e) return null;
  var p = e.paths[0], rs = e.code === "C" ? [R.ifs[p.ifc]] : resolve(R, p, dst, 0);
  return rs && rs[0] ? rs[0].ip : null;
}
// one echo: returns {c: "!"|"."|"U"|"H", from, fwd, back}
function echo(M, dev, dst) {
  var src = srcIpFor(M, dev, dst);
  if (src == null) return { c: ".", fwd: [dev], why: dev + " has no route to " + s4(dst) + "." };
  var a = carry(M, dev, src, dst, 64);
  if (a.end === "arp") return { c: "H", from: src, fwd: a.path, why: dev + " cannot reach its default gateway (ARP gets no answer)." };
  if (a.end === "timeout" || a.end === "ttl") return { c: ".", fwd: a.path, why: "The request is lost after " + a.at + "." };
  if (a.end === "unreach") {
    var us = srcIpFor(M, a.at, src), b0 = us == null ? null : carry(M, a.at, us, src, 64);
    if (b0 && b0.end === "here") return { c: "U", from: us, fwd: a.path, back: b0.path, why: a.at + " has no route to " + s4(dst) + " and sends back \"destination unreachable\"." };
    return { c: ".", fwd: a.path, why: a.at + " has no route to " + s4(dst) + ", and its error message cannot get back either." };
  }
  if (M.H[a.at] && M.H[a.at].fw) return { c: ".", fwd: a.path, why: a.at + " gets the request but its firewall drops it." };
  var b = carry(M, a.at, dst, src, 64);
  if (b.end === "here") return { c: "!", from: dst, fwd: a.path, back: b.path, why: "Request and reply both get through." };
  return { c: ".", fwd: a.path, back: b.path, why: "The request reaches " + a.at + ", but the reply is lost after " + b.at + (b.end === "unreach" ? " (no route back to " + s4(src) + ")" : "") + "." };
}
function pingRun(M, dev, dst, n) { M.ro.forEach(function (r) { M.R[r].cnt = 0; }); var a = []; for (var i = 0; i < (n || 5); i++) a.push(echo(M, dev, dst)); return a; }
function pingText(M, dev, dst, a) {
  var d = s4(dst);
  if (M.R[dev]) {
    var ok = a.filter(function (x) { return x.c === "!"; }).length;
    return dev + "#ping " + d + "\nType escape sequence to abort.\nSending 5, 100-byte ICMP Echos to " + d + ", timeout is 2 seconds:\n" + a.map(function (x) { return x.c === "H" ? "." : x.c; }).join("") + "\nSuccess rate is " + ok * 20 + " percent (" + ok + "/5)";
  }
  var H = M.H[dev], L = ["C:\\>ping " + d, "", "Pinging " + d + " with 32 bytes of data:"], got = 0;
  a.slice(0, 4).forEach(function (x) {
    if (x.c === "!") { got++; var bk = x.back || [], rt = M.R[bk[0]] ? 255 : 128, n = bk.slice(1, -1).filter(function (q) { return M.R[q]; }).length; L.push("Reply from " + d + ": bytes=32 time" + (bk.length > 2 ? "=" + rint(18, 40) + "ms" : "<1ms") + " TTL=" + (rt - n)); }
    else if (x.c === "U") { got++; L.push("Reply from " + s4(x.from) + ": Destination net unreachable."); }
    else if (x.c === "H") { got++; L.push("Reply from " + s4(H.ip) + ": Destination host unreachable."); }
    else L.push("Request timed out.");
  });
  L.push("", "Ping statistics for " + d + ":", "    Packets: Sent = 4, Received = " + got + ", Lost = " + (4 - got) + " (" + (4 - got) * 25 + "% loss),");
  return L.join("\n");
}
function traceRun(M, dev, dst, max) {
  var src = srcIpFor(M, dev, dst), rows = [];
  for (var t = 1; t <= (max || 8); t++) {
    M.ro.forEach(function (r) { M.R[r].cnt = 0; });
    if (src == null) { rows.push(null); continue; }
    var a = carry(M, dev, src, dst, t + (M.R[dev] ? 1 : 0));
    if (a.end === "ttl" || a.end === "here" || a.end === "unreach") {
      var who = a.at, rip = a.end === "here" ? dst : srcIpFor(M, who, src), b = rip == null || (M.H[who] && M.H[who].fw) ? null : carry(M, who, rip, src, 64);
      rows.push(b && b.end === "here" ? { ip: rip, dev: who, done: a.end !== "ttl", u: a.end === "unreach" } : null);
      if (a.end !== "ttl" && b && b.end === "here") break;
    } else rows.push(null);
  }
  return rows;
}
function traceText(M, dev, dst, rows) {
  var d = s4(dst), win = !!M.H[dev], L = win ? ["C:\\>tracert " + d, "", "Tracing route to " + d + " over a maximum of 30 hops:", ""] : [dev + "#traceroute " + d, "Type escape sequence to abort.", "Tracing the route to " + d, ""];
  rows.forEach(function (r, i) {
    var n = (i + 1 < 10 ? "  " : " ") + (i + 1);
    if (!r) L.push(win ? n + "     *        *        *     Request timed out." : n + "  *  *  *");
    else L.push(win ? n + "    " + [1, 2, 3].map(function () { return pad((i ? rint(16, 30) : 1) + " ms", 9); }).join("") + s4(r.ip) + (r.u ? " reports: Destination net unreachable." : "") : n + " " + s4(r.ip) + (r.u ? " !N  !N  !N" : " " + [1, 2, 3].map(function () { return (i ? rint(16, 30) : 1) + " msec"; }).join(" ")));
  });
  if (!rows.length || !rows[rows.length - 1] || !rows[rows.length - 1].done) L.push(win ? "(stopped here; tracert would keep going to hop 30)" : "(stopped here; press Ctrl+Shift+6 to abort)");
  else if (win) L.push("", "Trace complete.");
  return L.join("\n");
}
function showRoute(M, n) {
  var R = M.R[n], eig = M.proto && M.proto.kind === "eigrp", def = R.tab.filter(function (e) { return e.len === 0; })[0], T = R.tab.slice().sort(function (a, b) { return a.net - b.net || a.len - b.len; });
  var L = [n + "#show ip route", "Codes: L - local, C - connected, S - static, R - RIP, D - EIGRP", "       * - candidate default", ""];
  L.push(def ? "Gateway of last resort is " + (def.paths[0].nh != null ? s4(def.paths[0].nh) : "0.0.0.0") + " to network 0.0.0.0" : "Gateway of last resort is not set", "");
  var done = {};
  T.forEach(function (e) {
    var cl = classLen(e.net), maj = band(e.net, mk(cl)), grp = T.filter(function (x) { return x.len >= cl && x.len > 0 && band(x.net, mk(cl)) === maj; }), sub = grp.some(function (x) { return x.len > cl; });
    if (sub && !done[maj] && e.len > 0) {
      done[maj] = 1;
      var masks = {}; grp.forEach(function (x) { masks[x.len] = 1; });
      var nm = Object.keys(masks).length;
      L.push("      " + s4(maj) + "/" + (nm > 1 ? cl : grp[0].len) + " is " + (nm > 1 ? "variably subnetted, " + grp.length + " subnets, " + nm + " masks" : "subnetted, " + grp.length + " subnets"));
    }
    var c = pad(e.code, 2), sp = sub && e.len > 0 ? "   " : "";
    e.paths.forEach(function (p, i) {
      var head = i ? pad("", 6 + sp.length + s4(e.net).length + 1 + String(e.len).length) : c + "    " + sp + s4(e.net) + "/" + e.len;
      if (e.code === "C" || e.code === "L") L.push(head + " is directly connected, " + ifLong(p.ifc));
      else if (e.code.charAt(0) === "S") L.push(head + (p.nh != null ? " [" + e.ad + "/0] via " + s4(p.nh) : " is directly connected, " + ifLong(p.ifc)));
      else L.push(head + " [" + e.ad + "/" + (eig ? eMetric(e.met) : e.met) + "] via " + s4(p.nh) + ", 00:00:" + ("0" + rint(3, 28)).slice(-2) + ", " + ifLong(p.ifc));
    });
  });
  return L.join("\n");
}
function showBrief(M, n) {
  var R = M.R[n], L = [n + "#show ip interface brief", "Interface              IP-Address      OK? Method Status                Protocol"];
  R.io.forEach(function (k) {
    var f = R.ifs[k], pe = /^S/.test(k) ? peerOf(M, R, f) : true;
    if (M.links && /^S/.test(k)) M.links.forEach(function (l) { [[0, 2], [2, 0]].forEach(function (q) { if (l[q[0]] === n && ifn(l[q[0] + 1]) === k) { var o = M.R[l[q[1]]], g = o && o.ifs[ifn(l[q[1] + 1])]; pe = !!(g && g.up); } }); });
    L.push(pad(ifLong(k), 23) + pad(f.ip == null ? "unassigned" : s4(f.ip), 16) + "YES manual " + pad(f.up ? "up" : "administratively down", 22) + (f.up && (pe || !/^S/.test(k)) ? "up" : "down"));
  });
  return L.join("\n");
}
function netDraw(M, hl) { // hl: {fwd:[], back:[]}
  var W = 0, Hh = 0;
  M.ro.concat(M.ho).forEach(function (n) { var d = M.R[n] || M.H[n]; W = Math.max(W, d.x + 60); Hh = Math.max(Hh, d.y + 40); });
  var sv = svgBox(W, Hh, "Network diagram"), pos = function (n) { var d = M.R[n] || M.H[n]; return [d.x, d.y]; }, drawn = {};
  function on(a, b, list) { if (!list) return false; for (var i = 0; i + 1 < list.length; i++) if ((list[i] === a && list[i + 1] === b) || (list[i] === b && list[i + 1] === a)) return true; return false; }
  function edge(a, b) {
    var k = [a, b].sort().join("|"); if (drawn[k]) return; drawn[k] = 1;
    var A = pos(a), B = pos(b), c = hl ? (on(a, b, hl.back) ? "ok" : on(a, b, hl.fwd) ? "on" : "") : "";
    line(sv, A[0], A[1], B[0], B[1], c);
  }
  M.ro.forEach(function (n) {
    var R = M.R[n];
    R.io.forEach(function (k) {
      var f = R.ifs[k]; if (f.ip == null || /^Lo/.test(k)) return;
      M.ro.forEach(function (m) { if (m !== n) M.R[m].io.forEach(function (j) { var g = M.R[m].ifs[j]; if (g.ip != null && g.len === f.len && inNet(g.ip, f.ip, f.len) && !/^Lo/.test(j)) edge(n, m); }); });
      M.ho.forEach(function (m) { var H = M.H[m]; if (H.ip != null && inNet(H.ip, f.ip, f.len)) edge(n, m); });
    });
  });
  M.ro.forEach(function (n) { var R = M.R[n]; node(sv, R.x, R.y, 70, 30, n, hl && hl.at === n ? "bad" : "on"); });
  M.ho.forEach(function (n) { var H = M.H[n]; node(sv, H.x, H.y, 74, 30, n, hl && hl.at === n ? "bad" : "", H.ip == null ? "" : s4(H.ip)); });
  return sv;
}
/* ---------- static routes, both ways ---------- */
function addrList(M) {
  var L = [];
  M.ho.forEach(function (n) { var H = M.H[n]; if (H.ip != null) L.push([H.ip, n + " " + s4(H.ip)]); });
  M.ro.forEach(function (n) { upIfs(M.R[n]).forEach(function (f) { L.push([f.ip, n + " " + f.n + " " + s4(f.ip)]); }); });
  return L;
}
function whyList(a) { var seen = {}, out = []; a.forEach(function (x) { if (!seen[x.why]) { seen[x.why] = 1; out.push([x.c === "!" ? "ok" : x.c === "U" ? "warn" : "bad", x.why]); } }); return resList(out); }
LT.register("routes", function (el, cfg) {
  var P = cfg.presets || [], boxes = {}, err = LT.err(), rerr = h("div"), M, pic = h("div"), out = LT.out(), why = h("div"), tabOut = LT.out();
  var srcSel = LT.select([], null, null, "From"), dstSel = LT.select([], null, null, "To"), showSel = LT.select(cfg.routers.map(function (r) { return r.n; }), cfg.routers[0].n, show, "Router");
  var eds = h("div.lt-split");
  cfg.routers.forEach(function (r) {
    var b = ta(r.st || [], 4, r.n + " static routes"); boxes[r.n] = b;
    b.addEventListener("input", safe(rebuild, err));
    eds.appendChild(h("div.dc-tw", LT.field(r.n + " static routes", b)));
  });
  function spec() { var s = JSON.parse(JSON.stringify(cfg)); s.routers.forEach(function (r) { r.st = boxes[r.n].value.split("\n"); }); return s; }
  function rebuild() {
    M = netBuild(spec());
    why.innerHTML = ""; rerr.innerHTML = "";
    if (M.errs.length) rerr.appendChild(resList(M.errs.map(function (e) { return ["bad", e]; })));
    var keep = [srcSel.value, dstSel.value];
    srcSel.innerHTML = ""; dstSel.innerHTML = "";
    M.ho.concat(M.ro).forEach(function (n) { srcSel.appendChild(h("option", { value: n }, n)); });
    addrList(M).forEach(function (a) { dstSel.appendChild(h("option", { value: a[0] }, a[1])); });
    if (keep[0]) srcSel.value = keep[0]; else if (cfg.src) srcSel.value = cfg.src;
    if (keep[1] && [].some.call(dstSel.options, function (o) { return o.value === keep[1]; })) dstSel.value = keep[1]; else if (cfg.dst) dstSel.value = p4(cfg.dst);
    pic.innerHTML = ""; pic.appendChild(netDraw(M)); show();
  }
  function show() { if (M) tabOut.textContent = showRoute(M, showSel.value); }
  function ping() {
    var d = +dstSel.value, s = srcSel.value, a = pingRun(M, s, d, M.H[s] ? 4 : 5), last = a[a.length - 1];
    out.textContent = pingText(M, s, d, a);
    pic.innerHTML = ""; pic.appendChild(netDraw(M, { fwd: last.fwd, back: last.back, at: last.c === "!" ? null : (last.back || last.fwd)[(last.back || last.fwd).length - 1] }));
    why.innerHTML = ""; why.appendChild(whyList(a));
  }
  function trace() {
    var d = +dstSel.value, s = srcSel.value, rows = traceRun(M, s, d);
    out.textContent = traceText(M, s, d, rows);
    why.innerHTML = ""; why.appendChild(LT.note("Each line is one router answering \"time exceeded\" as the TTL runs out. A line of stars means no answer came back, so the request or the reply was lost there."));
  }
  el.append(P.length ? h("div.lt-acts", P.map(function (p) { return LT.btn(p.name, safe(function () { cfg.routers.forEach(function (r) { boxes[r.n].value = (p.st[r.n] || []).join("\n"); }); rebuild(); out.textContent = ""; }, err), "ghost"); })) : null,
    eds, rerr, err, pic,
    LT.row(LT.field("From", srcSel), LT.field("To", dstSel), LT.btn("Ping", safe(ping, err), "primary"), LT.btn("Trace", safe(trace, err), "ghost")),
    out, why, LT.note("Gold marks the request, teal marks the reply, and a red box is where a packet was lost. A ping only works when both directions have a route."),
    h("h4", "Routing table"), LT.row(LT.field("Show the table of", showSel)), tabOut);
  safe(rebuild, err)();
});
/* ---------- RIP v1 and v2: classful summaries at the boundary ---------- */
LT.register("ripsum", function (el, cfg) {
  var modes = [["v1", "RIPv1"], ["v2", "RIPv2 (auto-summary on)"], ["v2n", "RIPv2 with no auto-summary"]];
  var mSel = LT.select(modes, cfg.mode || "v1", draw, "RIP version"), rSel = LT.select(cfg.routers.map(function (r) { return r.n; }), cfg.show || cfg.routers[1].n, draw, "Router");
  var fSel = LT.select(cfg.routers.map(function (r) { return r.n; }), cfg.from || cfg.routers[1].n, null, "Ping from"), tSel = LT.select([], null, null, "Ping to");
  var err = LT.err(), pic = h("div"), dbg = LT.out(), tab = LT.out(), pout = LT.out(), sum = h("div"), why = h("div"), M;
  function draw() {
    var m = mSel.value, s = JSON.parse(JSON.stringify(cfg));
    s.proto = { kind: "rip", v: m === "v1" ? 1 : 2, auto: m !== "v2n" };
    s.routers.forEach(function (r) { r.dyn = r.dyn || "all"; });
    M = netBuild(s);
    pic.innerHTML = ""; pic.appendChild(netDraw(M));
    if (!tSel.options.length) { M.ho.forEach(function (n) { tSel.appendChild(h("option", { value: M.H[n].ip }, n + " " + s4(M.H[n].ip))); }); }
    var R = M.R[rSel.value], L = [];
    Object.keys(R.adv || {}).forEach(function (k) {
      var A = R.adv[k], v1 = m === "v1";
      L.push("RIP: sending v" + (v1 ? 1 : 2) + " update to " + (v1 ? "255.255.255.255" : "224.0.0.9") + " via " + ifLong(k) + " (" + s4(A.f.ip) + ")", "RIP: build update entries");
      Object.keys(A.list).forEach(function (q) {
        var e = A.list[q];
        L.push(v1 ? "\t" + (e.len === classLen(e.net) ? "network " : "subnet ") + s4(e.net) + " metric " + (e.met + 1) : "\t" + s4(e.net) + "/" + e.len + " via 0.0.0.0, metric " + (e.met + 1) + ", tag 0");
      });
    });
    dbg.textContent = R.n + "#debug ip rip\n" + (L.join("\n") || "(no neighbours to send to)");
    tab.textContent = showRoute(M, R.n);
    var multi = [];
    M.ro.forEach(function (n) { M.R[n].tab.forEach(function (e) { if (e.paths.length > 1 && e.code === "R") multi.push(n + " has " + e.paths.length + " equal routes to " + s4(e.net) + "/" + e.len + "."); }); });
    sum.innerHTML = "";
    sum.appendChild(LT.note(m === "v1" ? "RIPv1 sends no mask. At the edge of a major network it sends only the classful network, so 172.30.0.0 is sent from both sides of R2." :
      m === "v2" ? "RIPv2 carries the mask and uses multicast 224.0.0.9, but auto-summary is still on, so the result is the same as RIPv1." :
      "With <code>no auto-summary</code> every subnet is sent with its own mask, so the split 172.30.0.0 network works."));
    if (multi.length) sum.appendChild(resList(multi.map(function (x) { return ["warn", x + " Packets take turns, so half of them go the wrong way."]; })));
    pout.textContent = ""; why.innerHTML = "";
  }
  function ping() { var d = +tSel.value, s = fSel.value, a = pingRun(M, s, d, 5); pout.textContent = pingText(M, s, d, a); why.innerHTML = ""; why.appendChild(whyList(a)); }
  el.append(LT.row(LT.field("Version", mSel)), sum, pic,
    h("h4", "What a router sends"), LT.row(LT.field("Router", rSel)), dbg, h("h4", "Its routing table"), tab,
    h("h4", "Test it"), LT.row(LT.field("From", fSel), LT.field("To", tSel), LT.btn("Ping", safe(ping, err), "primary")), err, pout, why);
  safe(draw, err)();
});
/* ---------- find the fault with ping, traceroute and show commands ---------- */
LT.register("pingfault", function (el, cfg) {
  var F = cfg.faults || [], cur = -1, M, used = 0, score = [0, 0], solved = false;
  var devSel = LT.select([], null, cmds, "Device"), cmdSel = LT.select([], null, null, "Command"), tgtSel = LT.select([], null, null, "Target");
  var gSel = LT.select(F.map(function (f, i) { return [i, f[1]]; }), 0, null, "Your answer"), log = LT.out(), fb = h("div.lt-explain"), err = LT.err(), st = h("p"), pic = h("div");
  function build(i) {
    var s = JSON.parse(JSON.stringify(cfg));
    (i >= 0 ? F[i][3] || [] : []).forEach(function (o) {
      if (o.h) s.hosts.forEach(function (x) { if (x.n === o.h) { if (o.gw) x.gw = o.gw; if (o.fw) x.fw = true; if (o.ip) x.ip = o.ip; } });
      if (o.r) s.routers.forEach(function (r) { if (r.n !== o.r) return; if (o.dyn) r.dyn = o.dyn; r.ifs.forEach(function (f) { if (o.i && (ifn(f[0]) || f[0]) === ifn(o.i)) { if (o.ip) f[1] = o.ip; if (o.down) f[2] = "down"; } }); });
    });
    return netBuild(s);
  }
  function fresh() {
    var j; do { j = rint(0, F.length - 1); } while (F.length > 1 && j === cur);
    cur = j; M = build(cur); used = 0; solved = false; log.textContent = "(run a command to start)"; fb.innerHTML = "";
    st.innerHTML = "A new problem is hidden in the network. Find it with as few commands as you can.";
    devSel.innerHTML = ""; M.ho.concat(M.ro).forEach(function (n) { devSel.appendChild(h("option", { value: n }, n)); });
    tgtSel.innerHTML = ""; addrList(build(-1)).forEach(function (a) { tgtSel.appendChild(h("option", { value: a[0] }, a[1])); });
    if (cfg.dst) tgtSel.value = p4(cfg.dst);
    pic.innerHTML = ""; pic.appendChild(netDraw(build(-1)));
    cmds();
  }
  function cmds() {
    var hst = !!(M && M.H[devSel.value]);
    cmdSel.innerHTML = "";
    (hst ? [["ping", "ping"], ["tracert", "tracert"], ["ipconfig", "ipconfig"]] : [["ping", "ping"], ["traceroute", "traceroute"], ["brief", "show ip interface brief"], ["route", "show ip route"], ["nei", "show ip eigrp neighbors"]]).forEach(function (c) { cmdSel.appendChild(h("option", { value: c[0] }, c[1])); });
  }
  function nei(n) {
    var R = M.R[n], L = [n + "#show ip eigrp neighbors", "EIGRP-IPv4 Neighbors for AS(" + (cfg.as || 1) + ")", "H   Address         Interface    Hold Uptime   SRTT   RTO  Q  Seq"];
    Object.keys(R.adv || {}).forEach(function (k, i) { L.push(pad(i, 4) + pad(s4(R.adv[k].pf.ip), 16) + pad(k.replace(/^S/, "Se").replace(/^G/, "Gi"), 13) + pad(rint(10, 14), 5) + "00:" + ("0" + rint(10, 59)).slice(-2) + ":" + ("0" + rint(10, 59)).slice(-2) + "   " + pad(rint(30, 60), 6) + " 1170  0  " + rint(5, 12)); });
    return L.join("\n");
  }
  function run() {
    var d = devSel.value, c = cmdSel.value, t = +tgtSel.value, o;
    used++;
    if (c === "ping") o = pingText(M, d, t, pingRun(M, d, t, M.H[d] ? 4 : 5));
    else if (c === "tracert" || c === "traceroute") o = traceText(M, d, t, traceRun(M, d, t, 6));
    else if (c === "ipconfig") { var H = M.H[d]; o = "C:\\>ipconfig\n\nEthernet adapter Ethernet:\n\n   IPv4 Address. . . . . . . . . . . : " + s4(H.ip) + "\n   Subnet Mask . . . . . . . . . . . : " + s4(mk(H.len)) + "\n   Default Gateway . . . . . . . . . : " + (H.gw == null ? "" : s4(H.gw)); }
    else if (c === "brief") o = showBrief(M, d);
    else if (c === "route") o = showRoute(M, d);
    else o = nei(d);
    log.textContent = o;
    st.textContent = "Commands used: " + used;
  }
  function check() {
    if (solved) { fb.innerHTML = "Press New problem for another one."; return; }
    var g = +gSel.value, ok = g === cur; score[1]++;
    if (ok) { score[0]++; solved = true; }
    fb.innerHTML = (ok ? '<b class="lt-good">Found it in ' + used + " command" + (used === 1 ? "" : "s") + ".</b> " + F[cur][2] : '<b class="lt-badc">Not that one.</b> Run another command and look again.') + " Score " + score[0] + " of " + score[1] + ".";
  }
  function reveal() { solved = true; fb.innerHTML = "The fault was: <b>" + F[cur][1] + "</b>. " + F[cur][2]; }
  el.append(st, pic, LT.row(LT.field("On", devSel), LT.field("Run", cmdSel), LT.field("Target (ping or trace)", tgtSel), LT.btn("Run", safe(run, err), "primary")), err, log,
    h("h4", "What is wrong?"), LT.row(LT.field("Your answer", gSel), LT.btn("Check", check, "primary"), LT.btn("Show me", reveal, "ghost"), LT.btn("New problem", safe(fresh, err), "ghost")), fb);
  safe(fresh, err)();
});
/* ---------- EIGRP: successors and feasible successors ---------- */
function rid(R) { var lo = 0, any = 0; upIfs(R).forEach(function (f) { if (/^Lo/.test(f.n)) lo = Math.max(lo, f.ip); else any = Math.max(any, f.ip); }); return lo || any; }
function dualTable(M, n) { // per destination: {k, net, len, conn, rows:[{via, nh, ifc, rd, cd}], fd}
  var R = M.R[n], D = {};
  R.conn.forEach(function (c) { if (partic(R, c.f)) D[c.net + "/" + c.len] = { net: c.net, len: c.len, conn: c.f.n, fd: eMetric({ bw: ifM(c.f)[0], dl: ifM(c.f)[1] }), rows: [] }; });
  M.ro.forEach(function (m) {
    var N = M.R[m];
    Object.keys(N.adv || {}).forEach(function (x) {
      var A = N.adv[x]; if (A.to !== n) return;
      var T = ifM(A.pf);
      Object.keys(A.list).forEach(function (k) {
        var a = A.list[k]; if (D[k] && D[k].conn) return;
        D[k] = D[k] || { net: a.net, len: a.len, rows: [] };
        D[k].rows.push({ via: m, nh: A.f.ip, ifc: A.pf.n, rd: eMetric(a.met), cd: eMetric({ bw: Math.min(a.met.bw, T[0]), dl: a.met.dl + T[1] }) });
      });
    });
  });
  Object.keys(D).forEach(function (k) { var d = D[k]; if (!d.conn) { d.rows.sort(function (a, b) { return a.cd - b.cd; }); d.fd = d.rows.length ? d.rows[0].cd : 0; } });
  return D;
}
LT.register("dual", function (el, cfg) {
  var links = [], bws = cfg.bwOpts || [64, 128, 256, 512, 1024, 1544, 2048], sels = [], err = LT.err();
  cfg.routers.forEach(function (r, i) { r.ifs.forEach(function (f) { if (!/^S/i.test(f[0])) return; var c = cidr(f[1]);
    cfg.routers.forEach(function (q, j) { if (j <= i) return; q.ifs.forEach(function (g) { var d = cidr(g[1]); if (/^S/i.test(g[0]) && c && d && c.net === d.net && c.len === d.len) links.push([r.n, f[0], q.n, g[0]]); }); }); }); });
  var lk = function (l) { return l[0] + " to " + l[2]; };
  links.forEach(function (l) { sels.push(LT.select(bws.map(function (b) { return [b, b + (b === 1544 ? " (default)" : "")]; }), 1544, safe(draw, err), lk(l) + " bandwidth")); });
  var downSel = LT.select([[-1, "None"]].concat(links.map(function (l, i) { return [i, lk(l)]; })), -1, safe(draw, err), "Link down");
  var rSel = LT.select(cfg.routers.map(function (r) { return r.n; }), cfg.router || cfg.routers[0].n, safe(draw, err), "Router"), dSel = LT.select([], null, safe(detail, err), "Destination");
  var pic = h("div"), sumT = h("div"), det = h("div"), topo = LT.out(), cmp = h("div"), M, M0;
  function make(down) {
    var s = JSON.parse(JSON.stringify(cfg)); s.proto = { kind: "eigrp" };
    links.forEach(function (l, i) { s.routers.forEach(function (r) { r.dyn = r.dyn || "all"; r.ifs.forEach(function (f) { if ((r.n === l[0] && f[0] === l[1]) || (r.n === l[2] && f[0] === l[3])) { f[3] = +sels[i].value; if (i === down) f[2] = "down"; } }); }); });
    return netBuild(s);
  }
  function draw() {
    var dn = +downSel.value; M0 = make(-1); M = make(dn);
    pic.innerHTML = ""; var sv = netDraw(M0);
    pic.appendChild(sv);
    var n = rSel.value, D = dualTable(M, n), keep = dSel.value;
    dSel.innerHTML = "";
    Object.keys(D).sort(function (a, b) { return D[a].net - D[b].net; }).forEach(function (k) { dSel.appendChild(h("option", { value: k }, s4(D[k].net) + "/" + D[k].len)); });
    if (keep && D[keep]) dSel.value = keep; else if (cfg.dest) { var c = cidr(cfg.dest); if (c && D[c.net + "/" + c.len]) dSel.value = c.net + "/" + c.len; }
    sumT.innerHTML = "";
    sumT.appendChild(LT.table(["Destination", "Successor", "FD", "Feasible successor"], Object.keys(D).sort(function (a, b) { return D[a].net - D[b].net; }).map(function (k) {
      var d = D[k], fs = d.rows.filter(function (r) { return r.cd > d.fd && r.rd < d.fd; });
      return [s4(d.net) + "/" + d.len, d.conn ? "connected" : d.rows.filter(function (r) { return r.cd === d.fd; }).map(function (r) { return r.via; }).join(", "), d.fd, d.conn ? "" : fs.length ? fs.map(function (r) { return r.via; }).join(", ") : "none"];
    }), { caption: n + ": every route it knows" }));
    var R = M.R[n], L = [n + "#show ip eigrp topology", "EIGRP-IPv4 Topology Table for AS(" + (cfg.as || 1) + ")/ID(" + s4(rid(R)) + ")", "Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,", "       r - reply Status, s - sia Status", ""];
    Object.keys(D).sort(function (a, b) { return D[a].net - D[b].net; }).forEach(function (k) {
      var d = D[k], su = d.rows.filter(function (r) { return r.cd === d.fd; });
      L.push("P " + s4(d.net) + "/" + d.len + ", " + (d.conn ? 1 : su.length) + " successors, FD is " + d.fd);
      if (d.conn) L.push("        via Connected, " + ifLong(d.conn));
      d.rows.forEach(function (r) { if (r.cd === d.fd || r.rd < d.fd) L.push("        via " + s4(r.nh) + " (" + r.cd + "/" + r.rd + "), " + ifLong(r.ifc)); });
    });
    topo.textContent = L.join("\n");
    cmp.innerHTML = "";
    if (dn >= 0) {
      var D0 = dualTable(M0, n), rows = [];
      Object.keys(D0).forEach(function (k) {
        var a = D0[k]; if (a.conn) return;
        var su = a.rows.filter(function (r) { return r.cd === a.fd; }), lost = su.every(function (r) { var l = links[dn]; return (n === l[0] && r.ifc === ifn(l[1])) || (n === l[2] && r.ifc === ifn(l[3])); });
        if (!lost) return;
        var fs = a.rows.filter(function (r) { return r.cd > a.fd && r.rd < a.fd; });
        rows.push([fs.length ? "ok" : "warn", s4(a.net) + "/" + a.len + ": " + (fs.length ? "the feasible successor via " + fs[0].via + " takes over at once, with no queries." : D[k] && D[k].rows.length ? "no feasible successor, so " + n + " goes active and sends queries before it uses the path via " + D[k].rows[0].via + "." : "no other path at all, so the route is lost.")]);
      });
      cmp.appendChild(rows.length ? resList(rows) : LT.note(n + " lost no successor when that link went down."));
    }
    detail();
  }
  function detail() {
    var D = dualTable(M, rSel.value), d = D[dSel.value];
    det.innerHTML = "";
    if (!d) return;
    if (d.conn) { det.appendChild(LT.note("This network is directly connected to " + rSel.value + " (" + ifLong(d.conn) + "), so its FD is just the metric of that interface.")); return; }
    det.appendChild(LT.table(["Neighbour", "Reported distance", "Total (CD)", "Role"], d.rows.map(function (r) {
      return [r.via + " (" + s4(r.nh) + ")", r.rd, r.cd, r.cd === d.fd ? '<b class="lt-good">successor</b>' : r.rd < d.fd ? "feasible successor (RD " + r.rd + " &lt; FD " + d.fd + ")" : "not feasible (RD " + r.rd + " is not below FD " + d.fd + ")"];
    }), { caption: "Feasible distance (FD) is " + d.fd }));
    if (d.rows.length < 2 && Object.keys(M.R[rSel.value].adv || {}).length > 1) det.appendChild(LT.note("Only one neighbour reports this network. The other neighbour reaches it through " + rSel.value + ", so split horizon stops it from telling " + rSel.value + " about it."));
  }
  el.append(h("div.lt-acts", (cfg.presets || []).map(function (p) { return LT.btn(p[0], safe(function () { sels.forEach(function (s, i) { s.value = p[1][i] || 1544; }); draw(); }, err), "ghost"); })),
    h("div.dc-grid", sels.map(function (s, i) { return LT.field(lk(links[i]) + " (kbps)", s); }).concat([LT.field("Link down", downSel)])), err, pic,
    LT.row(LT.field("Router", rSel)), sumT, cmp, LT.row(LT.field("Destination", dSel)), det, h("h4", "The command output"), topo,
    LT.note("Metric = 256 × (10,000,000 ÷ slowest bandwidth in kbps + total delay ÷ 10). Serial links have a delay of 20,000 µs and FastEthernet 100 µs. Set the same bandwidth on both ends of a link."));
  safe(draw, err)();
});
/* ---------- route summary ---------- */
LT.register("summary", function (el, cfg) {
  var box = ta(cfg.nets || ["192.168.2.0/24", "192.168.3.0/24"], 5, "Networks"), err = LT.err(), out = h("div"), ifc = LT.input(cfg.intf || "s0/0/1", { size: 10, label: "Interface" });
  function run() {
    out.innerHTML = "";
    var L = box.value.split(/[\n,]+/).map(function (x) { return x.trim(); }).filter(Boolean), N = [];
    L.forEach(function (x) { var c = cidr(x); if (!c || x.indexOf("/") < 0) out.appendChild(h("p.lt-errmsg", "Skipped " + x + ": write each network as address/prefix, like 192.168.2.0/24.")); else N.push(c); });
    if (!N.length) return;
    var len = 32, lo = N[0].net, hi = 0;
    N.forEach(function (c) { lo = Math.min(lo, c.net); hi = Math.max(hi, (c.net | (~mk(c.len) >>> 0)) >>> 0); });
    while (len > 0 && (band(lo, mk(len)) !== band(hi, mk(len)))) len--;
    N.forEach(function (c) { len = Math.min(len, c.len); });
    var sn = band(lo, mk(len)), size = Math.pow(2, 32 - len), have = 0;
    N.forEach(function (c) { have += Math.pow(2, 32 - c.len); });
    out.append(h("p.dc-big", s4(sn) + "/" + len),
      h("div.dc-bits", { html: N.map(function (c) { return bitsHtml(c.net, len) + "  " + s4(c.net) + "/" + c.len; }).join("<br>") }),
      LT.note("The first " + len + " bits (in bold) are the same in every network, so the summary is " + s4(sn) + "/" + len + " (mask " + s4(mk(len)) + ")."));
    if (have < size) out.appendChild(resList([["warn", "The summary covers " + size.toLocaleString("en") + " addresses but your networks hold only " + have.toLocaleString("en") + ". Traffic for the gap (" + (size - have).toLocaleString("en") + " addresses) is sent here too."]]));
    else out.appendChild(resList([["ok", "The networks fill the summary exactly, with no gaps."]]));
    var cl = classLen(sn); if (len < cl) out.appendChild(resList([["warn", "This summary is shorter than the classful mask (/" + cl + "), so it is a supernet."]]));
    var o = LT.out(); o.textContent = "interface " + ifc.value.trim().toLowerCase() + "\n ip summary-address eigrp " + (cfg.as || 1) + " " + s4(sn) + " " + s4(mk(len)) + "\n\n! the router then shows\nD    " + s4(sn) + "/" + len + " is a summary, 00:00:05, Null0";
    out.append(h("h4", "The EIGRP command"), o);
  }
  box.addEventListener("input", safe(run, err)); ifc.addEventListener("input", safe(run, err));
  el.append(h("div.dc-tw", LT.field("Networks to summarise (one per line)", box)), LT.row(LT.field("Advertise out of", ifc)), err, out);
  safe(run, err)();
});
/* ---------- VTP: server, clients, revision numbers ---------- */
LT.register("vtp", function (el, cfg) {
  var dom = cfg.domain || "Lab6", pw = cfg.password || "cisco", err = LT.err(), logBox = LT.out(), pic = h("div"), stat = h("div"), log = [];
  var base = cfg.vlans || [[10, "faculty-staff"], [20, "students"], [30, "guest"], [99, "management"]];
  var SW, extra;
  function reset() {
    SW = (cfg.switches || [["S1", "server", 180, 40], ["S2", "client", 80, 140], ["S3", "client", 280, 140]]).map(function (s) { return { n: s[0], mode: s[1], x: s[2], y: s[3], dom: dom, pw: pw, rev: 0, vl: {}, on: true }; });
    extra = { n: cfg.rogue || "S4", mode: "client", x: 380, y: 40, dom: dom, pw: pw, rev: 20, vl: { 50: "old-lab" }, on: false };
    log = ["All switches start with only VLAN 1 and revision 0."];
    draw();
  }
  function all() { return extra.on ? SW.concat([extra]) : SW; }
  function vcount(s) { return 5 + Object.keys(s.vl).length; } // VLAN 1 and 1002 to 1005 always exist
  // flood the advert with the highest revision from servers and clients alike
  function sync() {
    var A = all().filter(function (s) { return s.mode !== "transparent"; }), changed = true, guard = 0;
    while (changed && guard++ < 10) {
      changed = false;
      A.forEach(function (a) {
        A.forEach(function (b) {
          if (a === b || a.dom !== b.dom || !a.dom) return;
          if (a.pw !== b.pw) return;
          if (a.rev > b.rev) { b.rev = a.rev; b.vl = JSON.parse(JSON.stringify(a.vl)); changed = true; log.push(b.n + " takes the VLAN list from " + a.n + " (revision " + a.rev + ")."); }
        });
      });
    }
  }
  function sel(n) { return all().filter(function (s) { return s.n === n; })[0]; }
  var swSel = LT.select([], null, null, "Switch"), vid = LT.input("40", { size: 5, label: "VLAN number" }), vnm = LT.input("lab", { size: 10, label: "VLAN name" });
  var mSel = LT.select([["server", "server"], ["client", "client"], ["transparent", "transparent"]], "server", null, "Mode"), dIn = LT.input(dom, { size: 8, label: "Domain" }), pIn = LT.input(pw, { size: 8, label: "Password" });
  function act(kind) {
    var s = sel(swSel.value); if (!s) return;
    if (kind === "add" || kind === "del") {
      var v = +vid.value;
      if (!(v >= 2 && v <= 1001)) { log.push("Use a normal-range VLAN from 2 to 1001."); return draw(); }
      if (s.mode === "client") { log.push(s.n + ": %VTP VLAN configuration not allowed when device is in CLIENT mode."); return draw(); }
      if (kind === "add") { if (s.vl[v] === vnm.value) { log.push(s.n + " already has VLAN " + v + "."); return draw(); } s.vl[v] = vnm.value.trim() || "VLAN" + ("000" + v).slice(-4); }
      else { if (!s.vl[v]) { log.push(s.n + " has no VLAN " + v + "."); return draw(); } delete s.vl[v]; }
      if (s.mode === "server") { s.rev++; log.push(s.n + (kind === "add" ? " creates" : " deletes") + " VLAN " + v + ". Its revision goes up to " + s.rev + "."); }
      else log.push(s.n + " is transparent: VLAN " + v + " changes only there, and its revision stays 0.");
    } else if (kind === "mode") {
      var m = mSel.value; if (m === s.mode) return;
      s.mode = m; if (m === "transparent") s.rev = 0; log.push(s.n + " becomes VTP " + m + "." + (m === "transparent" ? " Its revision resets to 0." : ""));
    } else if (kind === "dom") {
      var d = dIn.value.trim(), p = pIn.value;
      if (d !== s.dom) { s.rev = 0; log.push(s.n + " joins domain " + (d || "(none)") + ". Changing the domain name resets the revision to 0."); }
      if (p !== s.pw) log.push(s.n + " now uses password " + (p || "(none)") + ". Adverts only count between switches with the same domain and password.");
      s.dom = d; s.pw = p;
    }
    sync(); draw();
  }
  function draw() {
    var keep = swSel.value; swSel.innerHTML = "";
    all().forEach(function (s) { swSel.appendChild(h("option", { value: s.n }, s.n)); });
    swSel.value = keep && sel(keep) ? keep : all()[0].n;
    var sv = svgBox(460, 190, "Switches joined by trunks"), hub = SW[0];
    SW.slice(1).forEach(function (s) { line(sv, hub.x, hub.y, s.x, s.y); });
    if (extra.on) line(sv, hub.x, hub.y, extra.x, extra.y, "bad");
    all().forEach(function (s) { node(sv, s.x, s.y, 112, 38, s.n + " " + s.mode, s.mode === "server" ? "on" : s.mode === "transparent" ? "" : "ok", "rev " + s.rev + ", " + vcount(s) + " VLANs"); });
    pic.innerHTML = ""; pic.appendChild(sv);
    stat.innerHTML = "";
    stat.appendChild(LT.table(["Switch", "Mode", "Domain", "Revision", "VLANs (besides 1)"], all().map(function (s) {
      var k = Object.keys(s.vl).map(Number).sort(function (a, b) { return a - b; });
      return [s.n, s.mode, LT.esc(s.dom || "(none)"), s.rev, k.length ? k.map(function (v) { return v + " " + LT.esc(s.vl[v]); }).join(", ") : "none"];
    })));
    var s = sel(swSel.value), o = LT.out();
    o.textContent = s.n + "#show vtp status\nVTP Version                     : 2\nConfiguration Revision          : " + s.rev + "\nMaximum VLANs supported locally : 255\nNumber of existing VLANs        : " + vcount(s) + "\nVTP Operating Mode              : " + s.mode.charAt(0).toUpperCase() + s.mode.slice(1) + "\nVTP Domain Name                 : " + s.dom;
    stat.appendChild(o);
    logBox.textContent = log.slice(-8).join("\n");
  }
  swSel.addEventListener("change", safe(draw, err));
  el.append(pic, LT.row(LT.field("Switch", swSel), LT.field("VLAN", vid), LT.field("Name", vnm), LT.btn("Add VLAN", safe(function () { act("add"); }, err), "primary"), LT.btn("Delete VLAN", safe(function () { act("del"); }, err), "ghost")),
    LT.row(LT.field("Mode", mSel), LT.btn("Set mode", safe(function () { act("mode"); }, err), "ghost"), LT.field("Domain", dIn), LT.field("Password", pIn), LT.btn("Set domain", safe(function () { act("dom"); }, err), "ghost")),
    h("div.lt-acts", LT.btn("Create the lab VLANs", safe(function () { var s = SW[0]; base.forEach(function (v) { if (!s.vl[v[0]]) { s.vl[v[0]] = v[1]; s.rev++; } }); log.push(SW[0].n + " creates the lab VLANs. Revision " + s.rev + "."); sync(); draw(); }, err)),
      LT.btn("Plug in an old switch", safe(function () { if (extra.on) return; extra.on = true; extra.dom = dom; extra.pw = pw; extra.rev = 20; extra.vl = { 50: "old-lab" }; log.push(extra.n + " (a client from another lab, revision 20) is plugged in."); var had = Object.keys(SW[0].vl).length; sync(); if (had && SW[0].rev === 20) log.push("The lab VLANs are gone from every switch in the domain. Ports in those VLANs stop forwarding."); draw(); }, err)),
      LT.btn("Start again", safe(reset, err), "ghost")),
    err, stat, h("h4", "What happened"), logBox,
    LT.note("The revision number decides everything. A switch takes the VLAN list from any server or client in the same domain with a higher revision, even if that list is older. Reset a used switch (change its domain or make it transparent) before you plug it in."));
  reset();
});
/* ---------- OSPF tuning: router IDs, costs, reference bandwidth, timers ---------- */
LT.register("ospftune", function (el, cfg) {
  var err = LT.err(), R = {}, ro = [], IF = [], ref = 100, run = {}, dflt = false;
  cfg.routers.forEach(function (r) {
    R[r.n] = { n: r.n, x: r.x, y: r.y, lo: r.lo ? cidr(r.lo) : null, useLo: false, rid: "", ifs: [] }; ro.push(r.n);
    r.ifs.forEach(function (f) { var c = cidr(f[1]), o = { r: r.n, n: ifn(f[0]), ip: c.ip, len: c.len, bw: ifType(ifn(f[0]))[0], cost: 0, hello: 10 }; R[r.n].ifs.push(o); IF.push(o); });
  });
  function want(n) { var x = R[n], id = p4(x.rid); if (x.rid && id != null) return [id, "the router-id command"]; if (x.useLo && x.lo) return [x.lo.ip, "the highest loopback address"]; var m = 0; x.ifs.forEach(function (f) { m = Math.max(m, f.ip); }); return [m, "the highest active interface address"]; }
  ro.forEach(function (n) { run[n] = want(n)[0]; });
  function cost(f) { return f.cost || Math.max(1, Math.floor(ref * 1000 / f.bw)); }
  function peer(f) { return IF.filter(function (g) { return g !== f && g.r !== f.r && g.len === f.len && inNet(g.ip, f.ip, f.len); })[0]; }
  function adj(f) { var g = peer(f); return g && g.hello === f.hello ? g : null; }
  function spf(src) {
    var D = {}, FH = {}, done = {}; ro.forEach(function (n) { D[n] = Infinity; FH[n] = []; }); D[src] = 0;
    for (;;) {
      var u = null; ro.forEach(function (n) { if (!done[n] && D[n] < Infinity && (u === null || D[n] < D[u])) u = n; });
      if (u === null) break; done[u] = 1;
      R[u].ifs.forEach(function (f) {
        var g = adj(f); if (!g) return;
        var v = g.r, d = D[u] + cost(f), hop = u === src ? [{ nh: g.ip, ifc: f.n, via: v }] : FH[u];
        if (d < D[v]) { D[v] = d; FH[v] = hop.slice(); }
        else if (d === D[v]) hop.forEach(function (x) { if (!FH[v].some(function (y) { return y.nh === x.nh; })) FH[v].push(x); });
      });
    }
    return { D: D, FH: FH };
  }
  function routes(src) {
    var S = spf(src), nets = {}, out = [];
    IF.forEach(function (f) {
      var k = band(f.ip, mk(f.len)) + "/" + f.len, d = S.D[f.r] + cost(f);
      if (R[src].ifs.some(function (g) { return band(g.ip, mk(g.len)) === band(f.ip, mk(f.len)); })) return;
      if (S.D[f.r] === Infinity) return;
      if (!nets[k] || d < nets[k].d) nets[k] = { net: band(f.ip, mk(f.len)), len: f.len, d: d, hops: S.FH[f.r].slice() };
      else if (d === nets[k].d) S.FH[f.r].forEach(function (x) { if (!nets[k].hops.some(function (y) { return y.nh === x.nh; })) nets[k].hops.push(x); });
    });
    Object.keys(nets).forEach(function (k) { out.push(nets[k]); });
    out.sort(function (a, b) { return a.net - b.net; });
    if (dflt && src !== ro[0] && S.D[ro[0]] < Infinity) out.unshift({ net: 0, len: 0, d: 1, e2: true, hops: S.FH[ro[0]] });
    return out;
  }
  // controls
  var ridBox = h("div"), ifSel = LT.select(IF.map(function (f, i) { return [i, f.r + " " + f.n]; }), cfg.ifc || 1, safe(loadIf, err), "Interface");
  var bwSel = LT.select([64, 128, 256, 512, 1024, 1544, 2048, 10000, 100000].map(function (b) { return [b, b + " kbps"]; }), 1544, safe(setIf, err), "Bandwidth");
  var cIn = LT.input("", { size: 6, label: "ip ospf cost", ph: "auto" }), hSel = LT.select([[10, "10 (dead 40)"], [5, "5 (dead 20)"]], 10, safe(setIf, err), "Hello");
  var refSel = LT.select([[100, "100 (default)"], [1000, "1000"], [10000, "10000"]], 100, safe(function () { ref = +refSel.value; draw(); }, err), "Reference bandwidth");
  var rSel = LT.select(ro, cfg.router || ro[0], safe(draw, err), "Router"), dBox = h("input", { type: "checkbox", "aria-label": "Default route" });
  var pic = h("div"), out = LT.out(), nei = LT.out(), costT = h("div"), notes = h("div");
  cIn.addEventListener("input", safe(setIf, err));
  dBox.addEventListener("change", safe(function () { dflt = dBox.checked; draw(); }, err));
  function loadIf() { var f = IF[+ifSel.value]; if (![].some.call(bwSel.options, function (o) { return +o.value === f.bw; })) bwSel.appendChild(h("option", { value: f.bw }, f.bw + " kbps")); bwSel.value = f.bw; cIn.value = f.cost || ""; hSel.value = f.hello; draw(); }
  function setIf() {
    var f = IF[+ifSel.value], c = cIn.value.trim();
    f.bw = +bwSel.value; f.hello = +hSel.value;
    if (c && !(/^\d+$/.test(c) && +c >= 1 && +c <= 65535)) { err.textContent = "The cost must be a whole number from 1 to 65535."; f.cost = 0; } else { err.textContent = ""; f.cost = c ? +c : 0; }
    draw();
  }
  function ridRows() {
    ridBox.innerHTML = "";
    ro.forEach(function (n) {
      var x = R[n], cb = h("input", { type: "checkbox", "aria-label": n + " loopback" }), ri = LT.input(x.rid, { size: 10, label: n + " router-id", ph: "none" });
      cb.checked = x.useLo;
      cb.addEventListener("change", safe(function () { x.useLo = cb.checked; draw(); }, err));
      ri.addEventListener("input", safe(function () { x.rid = ri.value.trim(); draw(); }, err));
      ridBox.appendChild(LT.row(h("b", n), x.lo ? h("label.lt-toggle", cb, " Loopback0 " + s4(x.lo.ip)) : null, LT.field("router-id", ri)));
    });
  }
  function draw() {
    var sv = svgBox(380, 200, "Three OSPF routers"), drawn = {};
    IF.forEach(function (f) { var g = peer(f); if (!g) return; var k = [f.r, g.r].sort().join(); if (drawn[k]) return; drawn[k] = 1;
      var A = R[f.r], B = R[g.r]; line(sv, A.x, A.y, B.x, B.y, adj(f) ? "" : "bad"); txt(sv, (A.x * 2 + B.x) / 3, (A.y * 2 + B.y) / 3 - 4, cost(f), "dc-a"); txt(sv, (A.x + B.x * 2) / 3, (A.y + B.y * 2) / 3 - 4, cost(g), "dc-a"); });
    ro.forEach(function (n) { node(sv, R[n].x, R[n].y, 84, 34, n, n === rSel.value ? "on" : "", "ID " + s4(run[n])); });
    pic.innerHTML = ""; pic.appendChild(sv);
    var n = rSel.value, L = [n + "#show ip route ospf"];
    routes(n).forEach(function (e) {
      e.hops.forEach(function (x, i) {
        var head = i ? pad("", 6 + s4(e.net).length + String(e.len).length) : pad(e.e2 ? "O*E2" : "O", 5) + s4(e.net) + "/" + e.len;
        L.push(head + " [110/" + e.d + "] via " + s4(x.nh) + ", 00:0" + rint(1, 9) + ":" + ("0" + rint(0, 59)).slice(-2) + ", " + ifLong(x.ifc));
      });
    });
    out.textContent = L.length > 1 ? L.join("\n") : L[0] + "\n(no OSPF routes: " + n + " has no neighbours)";
    var NL = [n + "#show ip ospf neighbor", "Neighbor ID     Pri   State           Dead Time   Address         Interface"];
    R[n].ifs.forEach(function (f) { var g = adj(f); if (g) NL.push(pad(s4(run[g.r]), 16) + "0     FULL/  -        00:00:" + (f.hello * 4 - rint(1, f.hello)) + "    " + pad(s4(g.ip), 16) + ifLong(f.n)); });
    nei.textContent = NL.join("\n");
    costT.innerHTML = "";
    costT.appendChild(LT.table(["Interface", "Bandwidth", "Cost", "Hello", "Neighbour"], IF.map(function (f) { var g = peer(f); return [f.r + " " + f.n, f.bw + " kbps", cost(f) + (f.cost ? " (set by hand)" : ""), f.hello, g ? (adj(f) ? g.r : '<span class="lt-badc">' + g.r + ": timers differ</span>") : "none (LAN)"]; }), { hi: function (i) { return i === +ifSel.value; } }));
    notes.innerHTML = "";
    var W = [];
    ro.forEach(function (n) { var w = want(n); if (w[0] !== run[n]) W.push(["warn", n + " would now use " + s4(w[0]) + " (from " + w[1] + "), but it keeps " + s4(run[n]) + " until OSPF restarts."]); else W.push(["ok", n + " uses router ID " + s4(run[n]) + ", from " + w[1] + "."]); });
    IF.forEach(function (f) { var g = peer(f); if (g && g.hello !== f.hello && f.r < g.r) W.push(["bad", f.r + " " + f.n + " says hello every " + f.hello + " s but " + g.r + " every " + g.hello + " s. Hello and dead intervals must match, so they are not neighbours."]); });
    IF.forEach(function (f) { var g = peer(f); if (g && f.bw !== g.bw && !f.cost && !g.cost && f.r < g.r) W.push(["warn", "The two ends of the " + f.r + " to " + g.r + " link have different bandwidths, so each direction has its own cost."]); });
    if (ref !== 100) W.push(["warn", "Set the same reference bandwidth on every router, or their costs no longer compare fairly."]);
    notes.appendChild(resList(W));
  }
  el.append(h("h4", "Router IDs"), ridBox, LT.row(LT.btn("Restart OSPF (clear ip ospf process)", safe(function () { ro.forEach(function (n) { run[n] = want(n)[0]; }); draw(); }, err), "primary")),
    pic, notes, h("h4", "Tune one interface"), LT.row(LT.field("Interface", ifSel), LT.field("bandwidth", bwSel), LT.field("ip ospf cost", cIn), LT.field("Hello timer", hSel)),
    LT.row(LT.field("auto-cost reference-bandwidth (Mbps)", refSel), h("label.lt-toggle", dBox, " " + ro[0] + " sends a default route (default-information originate)")), err, costT,
    h("h4", "Results"), LT.row(LT.field("Show", rSel)), out, nei,
    LT.note("Cost = reference bandwidth ÷ interface bandwidth, rounded down, never below 1. A route's cost adds up the cost of every interface it leaves by, including the last LAN."));
  ridRows(); loadIf();
});
})();
