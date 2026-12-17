/* net.js: tools for the Computer Networks labs (IPv4, cabling, DHCP, DNS, VLANs, STP, routing, ACLs, NAT).
Original code for amjad26.github.io. */
(function () {
"use strict";
var LT = window.LT, h = LT.h, S = LT.svg;
LT.css("net", [
".ln-bits{font-family:var(--mono);font-size:.8rem;line-height:1.7}",
".ln-bits .n{color:var(--accent);font-weight:700}.ln-bits .x{color:var(--teal)}.ln-bits .d{color:var(--paper-dim)}",
".ln-big{font-size:1.02rem;font-weight:700;margin:.3rem 0}",
".lt-svgbox .ln-s{font-size:10px;fill:var(--paper-dim)}.lt-svgbox .ln-b{font-weight:700}",
".lt-svgbox .ln-acc{fill:var(--accent)}.lt-svgbox .ln-tl{fill:var(--teal)}.lt-svgbox .ln-rs{fill:var(--rose)}",
".ln-ah{fill:var(--paper-dim)}.ln-ah.on{fill:var(--accent)}",
".ln-hit{stroke:transparent;stroke-width:16;fill:none}.lt-svgbox text{pointer-events:none}",
".ln-pkt{fill:var(--rose)}",
".ln-st0{fill:var(--rose)}.ln-st1{fill:var(--violet)}.ln-st2{fill:var(--accent)}.ln-st3{fill:var(--teal)}",
".ln-tbl input,.ln-tbl select{width:auto;max-width:9.5rem}",
".ln-tbl td{vertical-align:middle}",
".ln-key{display:flex;flex-wrap:wrap;gap:.3rem .8rem;font-size:.78rem;color:var(--paper-dim)}",
".ln-key i{display:inline-block;width:.8rem;height:.8rem;border-radius:3px;vertical-align:-2px;margin-right:.25rem}",
".ln-key .k0{background:var(--rose)}.ln-key .k1{background:var(--violet)}.ln-key .k2{background:var(--accent)}.ln-key .k3{background:var(--teal)}"
].join(""));
/* ---------- IPv4 helpers ---------- */
function p4(s) {
var m = String(s == null ? "" : s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
if (!m) return null;
var n = 0;
for (var i = 1; i < 5; i++) { var o = +m[i]; if (o > 255) return null; n = n * 256 + o; }
return n;
}
function s4(n) { n = n >>> 0; return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."); }
function mk(len) { return len <= 0 ? 0 : (0xFFFFFFFF << (32 - len)) >>> 0; }
function band(a, b) { return (a & b) >>> 0; }
function plen(m) { var l = 0; while (l < 32 && ((m >>> (31 - l)) & 1)) l++; return mk(l) === (m >>> 0) ? l : -1; }
function pmask(s) {
s = String(s == null ? "" : s).trim().replace(/^\//, "");
if (/^\d{1,2}$/.test(s)) return +s <= 32 ? +s : -1;
var m = p4(s); return m == null ? -1 : plen(m);
}
function inNet(ip, net, len) { return band(ip, mk(len)) === band(net, mk(len)); }
function klass(n) { var f = n >>> 24; return f < 128 ? "A" : f < 192 ? "B" : f < 224 ? "C" : f < 240 ? "D" : "E"; }
function defLen(n) { var c = klass(n); return c === "A" ? 8 : c === "B" ? 16 : c === "C" ? 24 : -1; }
function cidr(s) {
var t = String(s || "").trim().split(/\s*\/\s*|\s+/);
var a = p4(t[0]); if (a == null) return null;
var len = t.length > 1 ? pmask(t[1]) : defLen(a);
return len < 0 ? null : { ip: a, len: len };
}
function addrType(a) {
var f = a >>> 24, s = (a >>> 16) & 255;
if (a === 0xFFFFFFFF) return "Limited broadcast";
if (f === 10 || (f === 172 && s >= 16 && s <= 31) || (f === 192 && s === 168)) return "Private";
if (f === 127) return "Loopback";
if (f === 0) return "This network (not usable)";
if (f === 169 && s === 254) return "Link-local (APIPA)";
if (f === 100 && s >= 64 && s <= 127) return "Shared (carrier NAT)";
if (f >= 224 && f <= 239) return "Multicast";
if (f >= 240) return "Reserved";
return "Public";
}
function bits(n, len, cls2) { // HTML: 32 bits, first len bits class n, rest class cls2
var out = "";
for (var i = 0; i < 32; i++) {
if (i && i % 8 === 0) out += '<span class="d">.</span>';
out += '<span class="' + (i < len ? "n" : (cls2 || "x")) + '">' + ((n >>> (31 - i)) & 1) + "</span>";
}
return out;
}
LT.net = { p4: p4, s4: s4, mk: mk, pmask: pmask, inNet: inNet, cidr: cidr };
/* ---------- small drawing helpers ---------- */
function svgBox(w, hh, label) { return S("svg", { viewBox: "0 0 " + w + " " + hh, class: "lt-svgbox", role: "img", "aria-label": label || "diagram" }); }
function node(g, x, y, w, hh, txt, cls, sub) {
var r = S("rect", { x: x - w / 2, y: y - hh / 2, width: w, height: hh, rx: 7, class: "lt-node " + (cls || "") });
g.appendChild(r);
g.appendChild(S("text", { x: x, y: sub ? y - 2 : y + 4, "text-anchor": "middle" }, txt));
if (sub) g.appendChild(S("text", { x: x, y: y + 11, "text-anchor": "middle", class: "ln-s" }, sub));
return r;
}
function line(g, x1, y1, x2, y2, cls) { var l = S("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: "lt-edge " + (cls || "") }); g.appendChild(l); return l; }
function txt(g, x, y, s, cls, anchor) { var t = S("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || "" }, s); g.appendChild(t); return t; }
function arrow(g, x1, y, x2, on, label) {
var d = x2 > x1 ? 1 : -1;
g.appendChild(S("line", { x1: x1, y1: y, x2: x2 - d * 7, y2: y, class: "lt-edge" + (on ? " on" : "") }));
g.appendChild(S("polygon", { points: (x2) + "," + y + " " + (x2 - d * 9) + "," + (y - 5) + " " + (x2 - d * 9) + "," + (y + 5), class: "ln-ah" + (on ? " on" : "") }));
if (label) txt(g, Math.min(x1, x2) + 6, y - 5, label, on ? "ln-b" : "ln-s", "start");
}
function seq(lanes, msgs, upto, w) {
w = w || 600;
var n = lanes.length, gap = (w - 40) / Math.max(1, n - 1), X = function (i) { return 20 + i * gap; };
if (n === 1) X = function () { return w / 2; };
var hh = 46 + Math.max(1, msgs.length) * 30, svg = svgBox(w, hh, "message sequence");
lanes.forEach(function (l, i) {
var parts = String(l).split("|");
txt(svg, X(i), 15, parts[0], "ln-b", i === 0 ? "start" : i === n - 1 ? "end" : "middle");
if (parts[1]) txt(svg, X(i), 27, parts[1], "ln-s", i === 0 ? "start" : i === n - 1 ? "end" : "middle");
svg.appendChild(S("line", { x1: X(i), y1: 32, x2: X(i), y2: hh - 4, class: "lt-wire" }));
});
msgs.forEach(function (m, k) {
if (k > upto) return;
var y = 52 + k * 30;
arrow(svg, X(m.f), y, X(m.t), k === upto, (k + 1) + ". " + m.label);
});
return svg;
}
function pick(arr, r) { return arr[Math.floor((r || Math.random)() * arr.length)]; }
function safe(fn, err) { return function () { try { err.textContent = ""; fn.apply(this, arguments); } catch (e) { err.textContent = "That did not work: " + e.message; if (window.console) console.error(e); } }; }
/* ---------- IPv4 address calculator ---------- */
LT.register("ipcalc", function (el, cfg) {
var ip = LT.input(cfg.ip || "192.168.1.10", { size: 18, label: "IP address" });
var mi = LT.input(cfg.mask || "", { size: 16, label: "Mask or prefix", ph: "class default" });
var err = LT.err(), out = h("div");
var run = safe(function () {
out.innerHTML = "";
var v = ip.value.trim(), mv = mi.value.trim();
var sl = v.match(/^(\S+?)\s*\/\s*(\d+)$/); if (sl) { v = sl[1]; mv = sl[2]; }
var a = p4(v);
if (a == null) { err.textContent = "Type the address as four numbers from 0 to 255, for example 192.168.1.10."; return; }
var c = klass(a), len = mv === "" ? defLen(a) : pmask(mv);
if (mv !== "" && len < 0) { err.textContent = "A mask is ones followed by zeros, like 255.255.255.0, or a prefix from /0 to /32."; return; }
out.append(LT.stats([["Class", c], ["Kind", addrType(a)], ["First number", String(a >>> 24)]]));
if (len < 0) {
out.append(LT.note("Class " + c + " (" + (c === "D" ? "224 to 239, multicast" : "240 to 255, reserved") + ") has no default mask and is never given to a PC. Type a prefix to work out the numbers anyway."));
out.append(h("div.lt-out.ln-bits", { html: "Address " + bits(a, 0) }));
return;
}
var M = mk(len), net = band(a, M), bc = (net | (~M >>> 0)) >>> 0;
var hosts = len === 32 ? 1 : len === 31 ? 2 : Math.pow(2, 32 - len) - 2;
var rows = [["Network", s4(net) + "/" + len], ["Subnet mask", s4(M)], ["Wildcard mask", s4(~M >>> 0)],
["Broadcast", len >= 31 ? "none" : s4(bc)], ["First host", s4(len >= 31 ? net : net + 1)], ["Last host", s4(len >= 31 ? bc : bc - 1)],
["Usable hosts", hosts.toLocaleString("en") + (len === 31 ? " (a point-to-point link)" : len === 32 ? " (one host)" : "")]];
if (len < 31 && a === net) rows.push(["Careful", "This is the network address itself: no PC may use it."]);
if (len < 31 && a === bc) rows.push(["Careful", "This is the broadcast address: no PC may use it."]);
var d = defLen(a);
if (d > 0 && len > d) rows.push(["Compared with class " + c, (len - d) + " host bits borrowed: " + Math.pow(2, len - d) + " subnets of the class network"]);
if (d > 0 && len < d) rows.push(["Compared with class " + c, (d - len) + " network bits given back: a supernet (classless)"]);
out.append(LT.table(["Item", "Value"], rows));
out.append(h("div.lt-out.ln-bits", { html: "Address " + bits(a, len) + "<br>Mask    " + bits(M, len) + "<br>Network " + bits(net, len, "d") }));
out.append(LT.note('<span class="lt-good">Network bits</span> come first, host bits after them. The network address has every host bit 0 and the broadcast has every host bit 1.'));
}, err);
ip.addEventListener("input", run); mi.addEventListener("input", run);
var pre = (cfg.presets || []).map(function (p) { return LT.btn(p[0], function () { var t = p[1].split(/\s*\/\s*|\s+/); ip.value = t[0]; mi.value = t[1] || ""; run(); }, "ghost"); });
el.append(LT.row(LT.field("IP address", ip, "or 10.1.2.3/20"), LT.field("Mask or /prefix", mi, "blank: class default")), pre.length ? h("div.lt-acts", pre) : null, err, out);
run();
});
/* ---------- subnetting: equal subnets and VLSM ---------- */
LT.register("subnet", function (el, cfg) {
var net = LT.input(cfg.net || "192.168.1.0/24", { size: 18, label: "Network" });
var mode = LT.select([["equal", "Equal subnets"], ["vlsm", "VLSM (hosts per LAN)"]], cfg.mode || "equal", null, "Mode");
var n = LT.input(cfg.n || 4, { type: "number", min: 1, max: 1024, label: "Subnets" });
var hs = LT.input(cfg.hosts || "60, 28, 12, 2", { size: 22, label: "Hosts" });
var err = LT.err(), out = h("div");
var fN = LT.field("How many subnets", n), fH = LT.field("Hosts needed in each LAN", hs, "comma separated");
var run = safe(function () {
out.innerHTML = "";
var vl = mode.value === "vlsm"; fN.hidden = vl; fH.hidden = !vl;
var c = cidr(net.value);
if (!c) { err.textContent = "Type the network like 192.168.1.0/24."; return; }
var base = band(c.ip, mk(c.len)), size = Math.pow(2, 32 - c.len);
if (base !== c.ip) out.append(LT.note("Host bits were set, so the network is " + s4(base) + "/" + c.len + "."));
var rows = [];
if (!vl) {
var k = Math.floor(+n.value);
if (!(k >= 1)) { err.textContent = "Type a whole number of subnets."; return; }
var b = Math.ceil(Math.log2(k)), nl = c.len + b;
if (nl > 30) { err.textContent = "Not enough host bits: " + k + " subnets would need a /" + nl + ", which leaves no room for two hosts."; return; }
var blk = Math.pow(2, 32 - nl), cnt = Math.pow(2, b);
out.append(LT.stats([["Bits borrowed", b], ["New mask", "/" + nl + " = " + s4(mk(nl))], ["Subnets made", cnt], ["Hosts in each", blk - 2]]));
for (var i = 0; i < cnt && i < 64; i++) { var s = base + i * blk; rows.push([i + 1 + (i < k ? "" : " (spare)"), s4(s) + "/" + nl, s4(s + 1), s4(s + blk - 2), s4(s + blk - 1)]); }
out.append(LT.table(["#", "Subnet", "First host", "Last host", "Broadcast"], rows, { hi: function (i) { return i >= k; } }));
if (cnt > 64) out.append(LT.note("Only the first 64 subnets are listed."));
out.append(LT.note("Borrowing b bits gives 2<sup>b</sup> subnets. Each one has 2<sup>h</sup> − 2 hosts, where h is the number of host bits left."));
} else {
var list = hs.value.split(/[\s,;]+/).filter(Boolean).map(function (x, i) { return { name: "LAN " + String.fromCharCode(65 + i), need: +x }; });
if (!list.length || list.some(function (x) { return !(x.need >= 1) || x.need % 1; })) { err.textContent = "List whole numbers of hosts, for example 60, 28, 12, 2."; return; }
list.sort(function (a, b2) { return b2.need - a.need; });
var p = base, used = 0;
for (var j = 0; j < list.length; j++) {
var L = list[j], bk = Math.pow(2, Math.ceil(Math.log2(L.need + 2))), ln = 32 - Math.log2(bk);
if (p + bk > base + size) { err.textContent = L.name + " (" + L.need + " hosts) does not fit: the network has run out of addresses."; break; }
rows.push([L.name, L.need, bk, s4(p) + "/" + ln, s4(p + 1) + " to " + s4(p + bk - 2), s4(p + bk - 1), bk - 2 - L.need]);
p += bk; used += bk;
}
out.append(LT.stats([["Addresses in the network", size], ["Used", used], ["Left", size - used]]));
out.append(LT.table(["LAN", "Hosts", "Block", "Subnet", "Hosts range", "Broadcast", "Spare"], rows));
out.append(LT.note("VLSM gives the biggest LAN its block first. Each block is the smallest power of 2 that holds the hosts plus the network and broadcast addresses."));
}
}, err);
[net, n, hs].forEach(function (x) { x.addEventListener("input", run); });
mode.addEventListener("change", run);
el.append(LT.row(LT.field("Network", net), LT.field("Mode", mode), fN, fH), err, out);
run();
});
/* ---------- tracert: TTL step by step ---------- */
LT.register("tracert", function (el, cfg) {
var hops = cfg.hops || [["Home router", "192.168.1.1"], ["ISP router", "100.0.0.2"], ["google.com", "74.125.24.100"]];
var N = hops.length, fr = [];
for (var t = 1; t <= N; t++) {
fr.push({ t: t, pos: 0, ttl: t, msg: "The PC sends probe " + t + " with TTL " + t + "." });
for (var j = 1; j <= t; j++) {
var last = j === N;
if (j < t) fr.push({ t: t, pos: j, ttl: t - j, msg: hops[j - 1][0] + " lowers the TTL to " + (t - j) + " and forwards the probe." });
else fr.push({ t: t, pos: j, ttl: last ? t - j + 1 : 0, hit: 1, msg: last ? hops[j - 1][0] + " is the destination, so it answers with an ICMP echo reply." : hops[j - 1][0] + " lowers the TTL to 0, drops the probe and sends back ICMP \"time exceeded\". That reveals its address." });
}
fr.push({ t: t, pos: 0, back: 1, done: t, msg: "The answer reaches the PC: line " + t + " of the output is " + hops[t - 1][1] + "." + (t === N ? " Trace complete." : "") });
}
var view = h("div"), ex = h("div.lt-explain"), out = LT.out();
var W = 600, X = function (i) { return 50 + i * (W - 100) / N; };
var pl = LT.player({ frames: fr.length, ms: 900, render: function (i) {
var f = fr[i], svg = svgBox(W, 120, "tracert path");
for (var k = 0; k < N; k++) line(svg, X(k), 60, X(k + 1), 60, f.pos > k || f.back ? "on" : "");
node(svg, X(0), 60, 70, 34, cfg.src || "PC0", f.pos === 0 ? "on" : "");
hops.forEach(function (hp, k) { node(svg, X(k + 1), 60, 84, 34, hp[0].length > 11 ? hp[0].slice(0, 10) + "…" : hp[0], f.pos === k + 1 ? (f.hit ? "bad" : "on") : f.done > k ? "ok" : "", hp[1]); });
var px = X(f.pos);
svg.appendChild(S("circle", { cx: px, cy: 28, r: 9, class: "ln-pkt" }));
txt(svg, px, 14, f.back ? "reply" : "TTL " + f.ttl, "ln-b");
view.innerHTML = ""; view.appendChild(svg);
ex.textContent = f.msg;
var lines = ["C:\\>tracert " + hops[N - 1][1], "", "Tracing route to " + hops[N - 1][1] + " over a maximum of 30 hops:", ""];
var shown = 0; for (var q = 0; q <= i; q++) if (fr[q].done) shown = fr[q].done;
for (var z = 1; z <= shown; z++) { var r = [z - 1, z, z - 1]; lines.push("  " + z + "   " + r.map(function (m) { return (m + " ms").padStart(6); }).join(" ") + "   " + hops[z - 1][1]); }
if (shown === N) lines.push("", "Trace complete.");
out.textContent = lines.join("\n");
} });
el.append(pl.el, view, ex, out, LT.note("A ping reply from " + hops[N - 1][0] + " starts with TTL 128 and crosses " + (N - 1) + " router" + (N === 2 ? "" : "s") + " on the way back, so it arrives with TTL " + (128 - (N - 1)) + "."));
pl.set(0);
});
/* ---------- cable chooser with pinouts ---------- */
var T568B = ["White-orange", "Orange", "White-green", "Blue", "White-blue", "Green", "White-brown", "Brown"];
var T568A = ["White-green", "Green", "White-orange", "Blue", "White-blue", "Orange", "White-brown", "Brown"];
var CABLES = { straight: "Copper straight-through", cross: "Copper cross-over", console: "Console (rollover)", serial: "Serial (DCE/DTE)" };
function cableFor(a, b, port) {
var pc = /PC|Laptop|Server/, net = /Router|Switch/;
if (port === "Console") {
if ((/PC|Laptop/.test(a) && net.test(b)) || (/PC|Laptop/.test(b) && net.test(a))) return ["console", "A console cable joins the PC's COM or USB port to the console port of a router or switch, to reach its command line before it has an address."];
return [null, "A console cable only joins a PC or laptop to the console port of a router or switch."];
}
if (port === "Serial") {
if (a === "Router" && b === "Router") return ["serial", "Two routers on a WAN link use a serial cable. The DCE end sets the clock rate, for example clock rate 64000."];
return [null, "Only routers have serial WAN ports in these labs."];
}
var g = function (d) { return /Switch|Hub/.test(d) ? 2 : 1; };
if (g(a) === g(b)) return ["cross", a + " and " + b + " send on the same pins (" + (g(a) === 1 ? "1 and 2" : "3 and 6") + "), so the cable must swap the pairs: cross-over."];
return ["straight", a + " and " + b + " are of different kinds: one sends on pins 1 and 2, the other receives there, so a straight-through cable works."];
}
LT.register("cable", function (el, cfg) {
var devs = ["PC", "Laptop", "Server", "Router", "Switch", "Hub"];
var A = LT.select(devs, cfg.a || "PC", go0, "Device A"), B = LT.select(devs, cfg.b || "Switch", go0, "Device B");
var P = LT.select(["Ethernet", "Serial", "Console"], cfg.port || "Ethernet", go0, "Port");
var fb = h("div.lt-explain"), pin = h("div"), score = { ok: 0, n: 0 }, st = h("p.lt-note");
var answered = false;
function go0() { answered = false; fb.textContent = "Pick the cable you would use."; pin.innerHTML = ""; }
function choose(k) {
var r = cableFor(A.value, B.value, P.value);
if (!answered) { score.n++; if (k === r[0]) score.ok++; }
answered = true;
st.textContent = "Score: " + score.ok + " of " + score.n;
if (!r[0]) { fb.innerHTML = '<b class="lt-badc">No cable fits.</b> ' + r[1]; pin.innerHTML = ""; return; }
fb.innerHTML = (k === r[0] ? '<b class="lt-good">Right: ' : '<b class="lt-badc">Not this one. Use: ') + CABLES[r[0]] + ".</b> " + r[1];
drawPins(r[0]);
}
function drawPins(kind) {
pin.innerHTML = "";
if (kind === "serial") { pin.append(LT.note("A serial cable has a DCE end and a DTE end. In Packet Tracer the clock symbol shows the DCE end; only that router gets <code>clock rate</code>.")); return; }
var left = T568B, right = kind === "cross" ? T568A : T568B, svg = svgBox(560, 250, "pinout");
txt(svg, 110, 16, "End 1 (T568B)", "ln-b"); txt(svg, 450, 16, kind === "cross" ? "End 2 (T568A)" : kind === "console" ? "End 2 (pins reversed)" : "End 2 (T568B)", "ln-b");
for (var i = 0; i < 8; i++) {
var y = 36 + i * 26, to;
if (kind === "console") to = 7 - i; else to = right.indexOf(left[i]);
var rc = kind === "console" ? left[i] : right[to];
txt(svg, 150, y + 4, (i + 1) + "  " + left[i], "", "end");
txt(svg, 410, 36 + to * 26 + 4, (to + 1) + "  " + rc, "", "start");
var used = kind === "console" || i === 0 || i === 1 || i === 2 || i === 5;
line(svg, 160, y, 400, 36 + to * 26, used ? (to !== i ? "on" : "ok") : "");
}
pin.append(svg, LT.note(kind === "straight" ? "Every pin goes to the same pin. 10/100 Ethernet sends on 1 and 2 and receives on 3 and 6." : kind === "cross" ? "Pins 1 and 2 cross to 3 and 6, so what one end sends lands on the other end's receive pins." : "A rollover cable reverses every pin: 1 goes to 8, 2 to 7, and so on."));
}
function quiz() { A.value = pick(devs); B.value = pick(devs); P.value = Math.random() < 0.75 ? "Ethernet" : pick(["Serial", "Console"]); go0(); }
el.append(LT.row(LT.field("Device A", A), LT.field("Device B", B), LT.field("Port", P), LT.btn("New pair", quiz, "ghost")),
h("div.lt-acts", Object.keys(CABLES).map(function (k) { return LT.btn(CABLES[k], function () { choose(k); }); })), fb, st, pin);
go0();
});
/* ---------- hub versus switch: MAC learning ---------- */
LT.register("macsw", function (el, cfg) {
var pcs = (cfg.pcs || ["PC0", "PC1", "PC2", "PC3"]).map(function (n, i) { return { n: n, mac: "000A.41B" + i + ".00" + (i + 1) + "C", port: "Fa" + i + "/1" }; });
var mode = LT.select([["switch", "Switch"], ["hub", "Hub"]], cfg.mode || "switch", function () { tbl = {}; log = []; draw(); }, "Device");
var names = pcs.map(function (p) { return p.n; });
var from = LT.select(names, names[0], null, "From"), to = LT.select(names.concat(["Broadcast"]), names[2], null, "To");
var tbl = {}, log = [], cnt = { sent: 0, extra: 0 }, last = null;
var view = h("div"), info = h("div");
function send() {
var s = names.indexOf(from.value), d = to.value === "Broadcast" ? -1 : names.indexOf(to.value);
if (s === d) { log.unshift("A PC does not send a frame to itself."); return draw(); }
var hub = mode.value === "hub", outs = [], why;
if (!hub) tbl[pcs[s].mac] = s;
if (hub) { outs = pcs.map(function (p, i) { return i; }).filter(function (i) { return i !== s; }); why = "the hub repeats every frame out of every other port"; }
else if (d < 0) { outs = pcs.map(function (p, i) { return i; }).filter(function (i) { return i !== s; }); why = "a broadcast goes out of every port except the one it came in on"; }
else if (tbl[pcs[d].mac] != null) { outs = [tbl[pcs[d].mac]]; why = "the switch found " + pcs[d].mac + " in its MAC table, so it forwards out of " + pcs[tbl[pcs[d].mac]].port + " only"; }
else { outs = pcs.map(function (p, i) { return i; }).filter(function (i) { return i !== s; }); why = pcs[d].mac + " is not in the MAC table yet, so the switch floods the frame (unknown unicast)"; }
cnt.sent++; var extra = outs.filter(function (i) { return d >= 0 && i !== d; }).length; cnt.extra += extra;
last = { s: s, d: d, outs: outs };
log.unshift(pcs[s].n + " → " + to.value + ": " + why + "." + (!hub ? " It also learns that " + pcs[s].mac + " is on " + pcs[s].port + "." : "") + (extra ? " " + extra + " PC" + (extra > 1 ? "s" : "") + " got a frame not meant for them and threw it away." : ""));
draw();
}
function draw() {
var svg = svgBox(560, 230, "star network"), cx = 280, cy = 115, pos = [[80, 40], [480, 40], [80, 190], [480, 190]];
pcs.forEach(function (p, i) {
var c = !last ? "" : last.s === i ? "on" : last.outs.indexOf(i) >= 0 ? (last.d === i || last.d < 0 ? "ok" : "bad") : "";
line(svg, cx, cy, pos[i][0], pos[i][1], c);
});
node(svg, cx, cy, 96, 40, mode.value === "hub" ? "Hub" : "Switch", "on");
pcs.forEach(function (p, i) { node(svg, pos[i][0], pos[i][1], 110, 36, p.n + " (" + p.port + ")", last && last.d === i ? "ok" : "", p.mac); });
view.innerHTML = ""; view.appendChild(svg);
info.innerHTML = "";
info.append(LT.stats([["Frames sent", cnt.sent], ["Copies to the wrong PC", cnt.extra]]));
if (mode.value === "switch") info.append(LT.table(["MAC address", "Port"], Object.keys(tbl).map(function (m) { return [m, pcs[tbl[m]].port]; }), { caption: "MAC address table" + (Object.keys(tbl).length ? "" : " (empty)") }));
else info.append(LT.note("A hub has no MAC table: it is a multiport repeater, and every PC shares one collision domain."));
info.append(h("ol.lt-note", log.slice(0, 6).map(function (x) { return h("li", x); })));
}
el.append(LT.row(LT.field("Device", mode), LT.field("From", from), LT.field("To", to), LT.btn("Send a frame", send, "primary"), LT.btn("Clear", function () { tbl = {}; log = []; last = null; cnt = { sent: 0, extra: 0 }; draw(); }, "ghost")), view, info);
draw();
});
/* ---------- topologies: cost and what one cut does ---------- */
LT.register("topo", function (el, cfg) {
var type = LT.select([["bus", "Bus"], ["star", "Star"], ["ring", "Ring"], ["mesh", "Mesh"]], cfg.type || "star", reset, "Topology");
var n = cfg.n || 5, cut = {}, dead = false;
var sl = LT.slider("Devices", 3, 8, 1, n, function (v) { n = v; reset(); });
var view = h("div"), info = h("div");
function reset() { cut = {}; dead = false; draw(); }
function draw() {
var t = type.value, W = 560, H = 260, svg = svgBox(W, H, t + " topology"), P = [], E = [];
var cx = W / 2, cy = H / 2 + 6, R = 95;
if (t === "bus") {
for (var i = 0; i < n; i++) P.push([60 + i * (W - 120) / (n - 1), i % 2 ? 200 : 60]);
for (i = 0; i < n - 1; i++) E.push({ a: i, b: i + 1, bb: 1, x1: P[i][0], y1: 130, x2: P[i + 1][0], y2: 130 });
for (i = 0; i < n; i++) E.push({ a: i, b: i, drop: 1, x1: P[i][0], y1: 130, x2: P[i][0], y2: P[i][1] });
} else {
for (i = 0; i < n; i++) { var ang = -Math.PI / 2 + i * 2 * Math.PI / n; P.push([cx + R * 1.55 * Math.cos(ang), cy + R * Math.sin(ang)]); }
if (t === "star") for (i = 0; i < n; i++) E.push({ a: i, b: -1 });
if (t === "ring") for (i = 0; i < n; i++) E.push({ a: i, b: (i + 1) % n });
if (t === "mesh") for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) E.push({ a: i, b: j });
}
E.forEach(function (e, k) {
var x1 = e.x1 != null ? e.x1 : P[e.a][0], y1 = e.y1 != null ? e.y1 : P[e.a][1], x2 = e.x2 != null ? e.x2 : (e.b < 0 ? cx : P[e.b][0]), y2 = e.y2 != null ? e.y2 : (e.b < 0 ? cy : P[e.b][1]);
line(svg, x1, y1, x2, y2, cut[k] ? "bad" : "");
var hit = S("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: "ln-hit lt-toggle", role: "button", "aria-label": "cut or repair this cable" });
hit.addEventListener("click", function () { cut[k] = !cut[k]; draw(); });
svg.appendChild(hit);
});
var adj = P.map(function () { return []; }), up = function (k) { return !cut[k]; };
var reach;
if (t === "bus") {
var bbCut = E.some(function (e, k) { return e.bb && cut[k]; });
reach = function (a, b) { if (bbCut) return false; return !cut[n - 1 + a] && !cut[n - 1 + b]; };
} else if (t === "star") {
reach = function (a, b) { return !dead && up(a) && up(b); };
} else {
E.forEach(function (e, k) { if (up(k)) { adj[e.a].push(e.b); adj[e.b].push(e.a); } });
reach = function (a, b) { var seen = {}, q = [a]; seen[a] = 1; while (q.length) { var u = q.shift(); if (u === b) return true; adj[u].forEach(function (v) { if (!seen[v]) { seen[v] = 1; q.push(v); } }); } return false; };
}
var pairs = 0, ok = 0, lone = P.map(function () { return true; });
for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) { pairs++; if (reach(i, j)) { ok++; lone[i] = lone[j] = false; } }
if (t === "bus") svg.appendChild(S("rect", { x: 40, y: 126, width: 8, height: 8, class: "lt-node" })), svg.appendChild(S("rect", { x: W - 48, y: 126, width: 8, height: 8, class: "lt-node" }));
if (t === "star") {
var sw = node(svg, cx, cy, 70, 32, "Switch", dead ? "bad" : "on");
sw.classList.add("lt-toggle"); sw.addEventListener("click", function () { dead = !dead; draw(); });
}
P.forEach(function (p, k) { node(svg, p[0], p[1], 56, 28, (t === "ring" || t === "mesh" ? "SW" : "PC") + k, lone[k] ? "bad" : ok === pairs ? "ok" : ""); });
view.innerHTML = ""; view.appendChild(svg);
var cables = t === "bus" ? "1 backbone + " + n + " drops" : t === "star" ? n : t === "ring" ? n : n * (n - 1) / 2;
var ports = t === "bus" ? "1 (a tap)" : t === "star" ? "1 per PC, " + n + " on the switch" : t === "ring" ? 2 : n - 1;
info.innerHTML = "";
info.append(LT.stats([["Cables", cables], ["Ports per device", ports], ["Pairs that can talk", ok + " of " + pairs]]));
var c = Object.keys(cut).filter(function (k) { return cut[k]; }).length;
info.append(LT.note(c || dead ? (t === "bus" && E.some(function (e, k) { return e.bb && cut[k]; }) ? "The backbone is broken: the open ends are no longer terminated, signals reflect, and nobody on the bus can talk." : ok === pairs ? "Everyone can still talk: there is another path round the break." : "Some devices are cut off. Click a red cable again to repair it.") : "Click a cable to cut it" + (t === "star" ? ", or click the switch to make it fail" : "") + ", and see who can still talk."));
}
el.append(LT.row(LT.field("Topology", type), sl, LT.btn("Repair all", reset, "ghost")), view, info);
draw();
});
/* ---------- IOS command modes ---------- */
LT.register("iosmodes", function (el, cfg) {
var host = cfg.host || "Router";
var M = { user: [">", "User EXEC", 70, 40], priv: ["#", "Privileged EXEC", 290, 40], conf: ["(config)#", "Global config", 510, 40],
ifc: ["(config-if)#", "Interface", 80, 150], line: ["(config-line)#", "Line", 230, 150], rtr: ["(config-router)#", "Routing", 380, 150], dhcp: ["(dhcp-config)#", "DHCP pool", 520, 150] };
var MV = { user: [["enable", "priv"], ["exit", "user"]], priv: [["disable", "user"], ["configure terminal", "conf"]],
conf: [["interface fa0/0", "ifc"], ["line vty 0 4", "line"], ["router rip", "rtr"], ["ip dhcp pool LAN", "dhcp"], ["exit", "priv"], ["end", "priv"]],
ifc: [["interface fa0/1", "ifc"], ["exit", "conf"], ["end", "priv"]], line: [["exit", "conf"], ["end", "priv"]], rtr: [["exit", "conf"], ["end", "priv"]], dhcp: [["exit", "conf"], ["end", "priv"]] };
var Q = cfg.qs || [["ip address 192.168.1.1 255.255.255.0", ["ifc"], "An address belongs to one port, so it is typed in interface mode."],
["hostname Router0", ["conf"], "The name is a setting for the whole router: global configuration."],
["show running-config", ["priv"], "The full configuration is only shown in privileged EXEC."],
["ping 192.168.1.2", ["user", "priv"], "ping works in user EXEC and privileged EXEC."],
["copy running-config startup-config", ["priv"], "Saving is a privileged EXEC command."],
["no shutdown", ["ifc"], "It turns one port on, so it goes in interface mode."],
["network 10.0.0.0", ["rtr"], "network lines tell a routing protocol which interfaces to use: router configuration mode."],
["password cisco", ["line"], "A login password for telnet or the console is set on the line."],
["clock rate 64000", ["ifc"], "The clock is set on the DCE serial interface."],
["ip route 10.0.0.0 255.0.0.0 172.16.0.1", ["conf"], "A static route is a global setting."],
["enable secret class", ["conf"], "The enable password protects privileged mode and is set in global configuration."],
["default-router 192.168.1.1", ["dhcp"], "The gateway handed to DHCP clients is set inside the pool."],
["show version", ["user", "priv"], "show version works in user EXEC as well as privileged EXEC."],
["reload", ["priv"], "Restarting the router needs privileged EXEC."]];
var cur = "user", hist = [], q = null, score = [0, 0];
var view = h("div"), prompt = h("p.ln-big.lt-mono"), acts = h("div.lt-acts"), out = LT.out(), fb = h("div.lt-explain"), qbox = h("p.lt-qtext");
function go(c, to) {
var line0 = host + M[cur][0] + c;
hist.push(line0);
if (cur === "user" && c === "exit") hist.push("(session ends; press Enter to start again)", "");
if (c === "configure terminal") hist.push("Enter configuration commands, one per line.  End with CNTL/Z.");
cur = to; draw();
}
function answer(m) {
if (!q) return;
var ok = q[1].indexOf(m) >= 0; score[1]++; if (ok) score[0]++;
fb.innerHTML = (ok ? '<b class="lt-good">Right.</b> ' : '<b class="lt-badc">Not there.</b> ') + q[2] + " (Score " + score[0] + " of " + score[1] + ")";
q = null; draw();
}
function ask() { q = pick(Q); qbox.innerHTML = "Where do you type <code>" + LT.esc(q[0]) + "</code>? Click the mode in the diagram."; fb.textContent = ""; draw(); }
function draw() {
var svg = svgBox(600, 190, "IOS modes");
[["user", "priv"], ["priv", "conf"], ["conf", "ifc"], ["conf", "line"], ["conf", "rtr"], ["conf", "dhcp"]].forEach(function (e) { line(svg, M[e[0]][2], M[e[0]][3], M[e[1]][2], M[e[1]][3], (cur === e[0] || cur === e[1]) ? "on" : ""); });
Object.keys(M).forEach(function (k) {
var r = node(svg, M[k][2], M[k][3], 128, 40, M[k][1], k === cur ? "on" : "", host + M[k][0]);
r.classList.add("lt-toggle"); r.addEventListener("click", function () { answer(k); });
});
view.innerHTML = ""; view.appendChild(svg);
prompt.textContent = host + M[cur][0];
acts.innerHTML = ""; MV[cur].forEach(function (m) { acts.appendChild(LT.btn(m[0], function () { go(m[0], m[1]); })); });
out.textContent = hist.slice(-8).join("\n");
}
el.append(h("h4", "Walk the modes"), view, prompt, acts, out, LT.note("<code>exit</code> goes back one level, <code>end</code> (or Ctrl+Z) jumps straight back to privileged EXEC."),
h("h4", "Where does it go?"), qbox, LT.btn("Give me a command", ask, "primary"), fb);
draw(); ask();
});
/* ---------- DHCP: DORA and the pool ---------- */
LT.register("dhcp", function (el, cfg) {
var P = cfg.presets || [{ name: "Server", mode: "server", gw: "192.168.1.1", dns: "192.168.1.2", srv: "192.168.1.2", start: "192.168.1.10", mask: "255.255.255.0", max: 50 }];
var macs = ["0028.5F0C.60C1", "00C4.63E6.1D96", "0001.9A3B.22F0", "00E0.F7A1.0B44", "0090.2B6C.7713", "0060.3E19.A0D2", "000C.85D4.11BE", "0002.4A7F.C365"];
var ps = LT.select(P.map(function (p, i) { return [i, p.name]; }), 0, function () { load(+ps.value); }, "Setup");
var f = {}, inputs = h("div.lt-row"), err = LT.err(), poolInfo = h("div"), leases = [], frames = [], ex = h("div.lt-explain"), view = h("div"), det = h("div"), tab = h("div");
var pl = LT.player({ frames: 1, ms: 1100, render: render });
function load(i) {
var p = P[i]; inputs.innerHTML = ""; f = { mode: p.mode };
var fields = p.mode === "router" ? [["net", "Pool network", p.net], ["mask", "Mask", p.mask], ["gw", "default-router", p.gw], ["dns", "dns-server", p.dns], ["exA", "Excluded from", p.ex ? p.ex[0] : ""], ["exB", "Excluded to", p.ex ? p.ex[1] : ""]]
: [["start", "Start IP address", p.start], ["mask", "Subnet mask", p.mask], ["max", "Maximum users", p.max], ["gw", "Default gateway", p.gw], ["dns", "DNS server", p.dns], ["srv", "Server's own IP", p.srv]];
fields.forEach(function (x) { var inp = LT.input(x[2], { size: 14, label: x[1] }); inp.addEventListener("input", function () { leases = []; frames = []; calc(); }); f[x[0]] = inp; inputs.appendChild(LT.field(x[1], inp)); });
leases = []; frames = []; calc();
}
function pool() {
var m = pmask(f.mask.value); if (m < 0 || m > 30) throw new Error("the mask is not valid");
var gw = p4(f.gw.value), dns = p4(f.dns.value), list = [], used = {};
if (gw == null || dns == null) throw new Error("the gateway and DNS server must be addresses");
if (f.mode === "router") {
var n = p4(f.net.value); if (n == null) throw new Error("the pool network is not an address");
var base = band(n, mk(m)), bc = base + Math.pow(2, 32 - m) - 1, a = p4(f.exA.value), b = p4(f.exB.value);
if (f.exA.value && a == null) throw new Error("the first excluded address is not valid");
if (b == null) b = a;
for (var x = base + 1; x < bc; x++) if (!(a != null && x >= a && x <= b) && x !== gw) list.push(x);
if (!inNet(gw, base, m)) throw new Error("default-router " + s4(gw) + " is not in " + s4(base) + "/" + m);
} else {
var st = p4(f.start.value), mx = Math.floor(+f.max.value), sv = p4(f.srv.value);
if (st == null || !(mx >= 1)) throw new Error("check the start address and the maximum users");
var b2 = band(st, mk(m)), bc2 = b2 + Math.pow(2, 32 - m) - 1;
for (var y = st; y < bc2 && list.length < mx; y++) if (y !== gw && y !== sv && y !== b2) list.push(y);
if (!inNet(gw, st, m)) throw new Error("the gateway " + s4(gw) + " is not in the same network as the pool");
}
return { list: list, mask: mk(m), gw: gw, dns: dns, srv: f.mode === "router" ? gw : p4(f.srv.value) };
}
function calc() {
err.textContent = ""; poolInfo.innerHTML = "";
try { var p = pool(); } catch (e) { err.textContent = "Check the settings: " + e.message + "."; tab.innerHTML = ""; return; }
poolInfo.append(LT.stats([["Addresses in the pool", p.list.length], ["First", p.list.length ? s4(p.list[0]) : "none"], ["Last", p.list.length ? s4(p.list[p.list.length - 1]) : "none"], ["Leased", leases.length]]));
table(); pl.reset(Math.max(1, frames.length)); if (frames.length) pl.set(frames.length - 1);
}
function add() {
try { var p = pool(); } catch (e) { err.textContent = "Check the settings: " + e.message + "."; return; }
var mac = macs[leases.length % macs.length] + (leases.length >= macs.length ? "+" : ""), pc = "PC" + leases.length;
var free = p.list.filter(function (a) { return !leases.some(function (l) { return l.ip === a; }); })[0];
var srv = s4(p.srv), who = f.mode === "router" ? "Router" : "Server";
frames = [{ m: 0, label: "DHCPDISCOVER", t: [pc, "0.0.0.0:68", "255.255.255.255:67", mac, "FFFF.FFFF.FFFF"], say: pc + " has no address yet, so it broadcasts a Discover: is there a DHCP server?" }];
if (free == null) { frames.push({ m: 0, none: 1, label: "(no Offer)", t: [pc, "", "", "", ""], say: "Every address in the pool is taken, so the " + who.toLowerCase() + " cannot offer one. The PC keeps trying and may give itself a 169.254.x.x address." }); }
else {
var ip = s4(free);
frames.push({ m: 1, label: "DHCPOFFER " + ip, t: [who, srv + ":67", "255.255.255.255:68", "", mac], say: "The " + who.toLowerCase() + " offers " + ip + " with mask " + s4(p.mask) + ", gateway " + s4(p.gw) + " and DNS " + s4(p.dns) + "." });
frames.push({ m: 0, label: "DHCPREQUEST " + ip, t: [pc, "0.0.0.0:68", "255.255.255.255:67", mac, "FFFF.FFFF.FFFF"], say: pc + " broadcasts a Request for " + ip + ", so any other server knows its offer was not taken." });
frames.push({ m: 1, label: "DHCPACK", t: [who, srv + ":67", "255.255.255.255:68", "", mac], say: "The Acknowledge confirms the lease. " + pc + " now uses " + ip + " and the lease is recorded." });
leases.push({ ip: free, mac: mac, pc: pc });
}
calc(); pl.set(0);
}
function render(i) {
view.innerHTML = ""; det.innerHTML = ""; ex.textContent = "";
if (!frames.length) { ex.textContent = "Press Add a PC to watch it ask for an address."; return; }
var fr = frames[i], who = f.mode === "router" ? "Router" : "Server";
view.appendChild(seq([fr.t[0] + "|client", who + "|DHCP"], frames.filter(function (x) { return !x.none; }).map(function (x) { return { f: x.m ? 1 : 0, t: x.m ? 0 : 1, label: x.label }; }), fr.none ? 9 : i, 420));
if (!fr.none) det.append(LT.table(["Source IP:port", "Destination IP:port", "Destination MAC"], [[fr.t[1], fr.t[2], fr.t[4] || fr.t[3]]]));
ex.textContent = fr.say;
}
function table() {
tab.innerHTML = "";
if (!leases.length) return;
if (f.mode === "router") tab.append(h("div.lt-out", "Router#show ip dhcp binding\nIP address       Client-ID/              Lease expiration        Type\n                 Hardware address\n" + leases.map(function (l) { return (s4(l.ip) + "      ").slice(0, 17) + (l.mac + "              ").slice(0, 24) + "--                      Automatic"; }).join("\n")));
else tab.append(LT.table(["PC", "IP address", "MAC address"], leases.map(function (l) { return [l.pc, s4(l.ip), l.mac]; }), { caption: "Leases handed out" }));
}
el.append(P.length > 1 ? LT.row(LT.field("Setup", ps)) : null, inputs, err, poolInfo, LT.row(LT.btn("Add a PC", add, "primary"), LT.btn("Release all", function () { leases = []; frames = []; calc(); }, "ghost")), pl.el, view, ex, det, tab);
load(0);
});
/* ---------- DNS resolution ---------- */
LT.register("dns", function (el, cfg) {
var recs = cfg.records || [["www.mypage.com", "A", "192.168.1.2"]];
var name = LT.input(cfg.name || recs[0][0], { size: 22, label: "Name" });
var local = !!cfg.local;
var mode = LT.select([["rec", "Recursive (the resolver does the work)"], ["it", "Iterative (the client asks each server)"]], "rec", build, "Mode");
var cache = h("input", { type: "checkbox" }); cache.addEventListener("change", build);
var view = h("div"), ex = h("div.lt-explain"), msgs = [], says = [];
var pl = LT.player({ frames: 1, ms: 1000, render: function (i) { view.innerHTML = ""; if (!msgs.length) return; view.appendChild(seq(lanes(), msgs, i)); ex.textContent = says[i]; } });
function lanes() { return local ? ["PC0|client", "DNS server|" + (cfg.server || "192.168.1.2"), "Web server|port 80"] : ["PC|client", "Resolver|local DNS", "Root|.", "TLD|." + tld(), "Authoritative|" + zone()]; }
function nm() { return name.value.trim().toLowerCase().replace(/\.$/, ""); }
function tld() { var p = nm().split("."); return p[p.length - 1] || "com"; }
function zone() { var p = nm().split("."); return p.slice(-2).join("."); }
function look(n, depth) {
var r = recs.filter(function (x) { return x[0].toLowerCase() === n; })[0];
if (!r) return null;
if (r[1] === "CNAME" && depth < 4) { var t = look(r[2].toLowerCase().replace(/\.$/, ""), depth + 1); return t ? { chain: [n + " is an alias (CNAME) for " + r[2]].concat(t.chain), ip: t.ip } : { chain: [n + " CNAME " + r[2] + ", but that name has no A record"], ip: null }; }
return { chain: [n + " A " + r[2]], ip: r[2] };
}
function build() {
var n = nm(); msgs = []; says = [];
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(n)) { view.innerHTML = ""; ex.textContent = "Type a full name such as www.example.com."; pl.reset(1); return; }
var ans = look(n, 0), A = ans && ans.ip ? ans.ip : null, txtA = A ? n + " is " + A : "no such name (NXDOMAIN)";
function m(f, t, l, s) { msgs.push({ f: f, t: t, label: l }); says.push(s); }
if (local) {
m(0, 1, "query A " + n, "PC0 asks its DNS server, set in IP Configuration, for the address of " + n + " (UDP port 53).");
m(1, 0, A ? "answer " + A : "NXDOMAIN", A ? "The server holds the record itself: " + ans.chain.join(", ") + "." : "The server has no record for that name, so it answers that the name does not exist. Check the spelling of the record.");
if (A) { m(0, 2, "HTTP GET / to " + A, "Now the browser knows the address and opens a TCP connection to port 80 on " + A + "."); m(2, 0, "200 OK + page", "The web server sends back index.html and the page appears."); }
} else if (cache.checked) {
m(0, 1, "query " + n + " (recursive)", "The PC asks its resolver again.");
m(1, 0, A ? "answer from cache" : "NXDOMAIN from cache", "The resolver still has the answer in its cache (until the TTL runs out), so it replies at once without asking anyone: " + txtA + ".");
} else if (mode.value === "rec") {
m(0, 1, "query " + n + " (recursive)", "The PC sends one recursive query: give me the final answer.");
m(1, 2, "query " + n, "The resolver knows nobody yet, so it starts at a root server.");
m(2, 1, "referral: ask ." + tld(), "The root does not know the name, but it knows the servers for ." + tld() + ".");
m(1, 3, "query " + n, "The resolver asks a ." + tld() + " server.");
m(3, 1, "referral: ask " + zone(), "The ." + tld() + " server points to the name servers of " + zone() + ".");
m(1, 4, "query " + n, "The resolver asks the authoritative server of " + zone() + ".");
m(4, 1, A ? "A " + A : "NXDOMAIN", A ? "The authoritative server answers: " + ans.chain.join(", ") + "." : "The authoritative server says the name does not exist.");
m(1, 0, A ? "answer " + A : "NXDOMAIN", "The resolver caches the answer and gives it to the PC. 8 messages, but the PC sent only one.");
} else {
m(0, 2, "query " + n, "Here the client follows the referrals itself, starting at a root server.");
m(2, 0, "referral: ask ." + tld(), "The root refers it to the ." + tld() + " servers.");
m(0, 3, "query " + n, "The client asks a ." + tld() + " server.");
m(3, 0, "referral: ask " + zone(), "That server refers it to the name servers of " + zone() + ".");
m(0, 4, "query " + n, "The client asks the authoritative server.");
m(4, 0, A ? "A " + A : "NXDOMAIN", (A ? "Answer: " + ans.chain.join(", ") : "The name does not exist") + ". Iterative queries put the work on the asker; resolvers use them when they talk to other servers.");
}
pl.reset(msgs.length); pl.set(0);
}
name.addEventListener("input", build);
el.append(LT.row(LT.field("Name to look up", name), local ? null : LT.field("Mode", mode), local ? null : h("label.lt-field", h("span", "Second lookup"), h("span", cache, " answer from the cache"))),
pl.el, view, ex, LT.table(["Name", "Type", "Value"], recs.map(function (r) { return r; }), { caption: local ? "Records on the DNS server" : "Records on the authoritative server" }));
build();
});
/* ---------- VLANs on two switches (+ router on a stick) ---------- */
LT.register("vlan", function (el, cfg) {
var V = cfg.vlans || [1, 100, 200, 300];
var pcs = (cfg.pcs || [["PC1", 0, "Fa0/1", "10.0.0.1/8", 100], ["PC2", 0, "Fa1/1", "10.0.0.2/8", 200], ["PC3", 0, "Fa2/1", "10.0.0.3/8", 300], ["PC4", 1, "Fa0/1", "10.0.0.4/8", 100], ["PC5", 1, "Fa1/1", "10.0.0.5/8", 200], ["PC6", 1, "Fa2/1", "10.0.0.6/8", 300]])
.map(function (p) { var c = cidr(p[3]); return { n: p[0], sw: p[1], port: p[2], ip: c.ip, len: c.len, txt: p[3], vlan: p[4] }; });
var R = cfg.router ? { link: "trunk", subs: cfg.router.map(function (s) { var c = cidr(s[1]); return { vlan: s[0], ip: c.ip, len: c.len, on: true }; }) } : null;
var inter = cfg.trunk === false ? String(V[0]) : "trunk", last = null;
var view = h("div"), res = h("div"), ctl = h("div");
var names = pcs.map(function (p) { return p.n; });
var from = LT.select(names, names[0], function () { last = null; draw(); }, "From"), to = LT.select(names, names[names.length - 1], null, "To");
function carries(l, v) { return l === "trunk" || +l === v; }
function reach(a, b, v) { return a === b || carries(inter, v); }
function ping() {
var s = pcs[names.indexOf(from.value)], d = pcs[names.indexOf(to.value)], hop = [], fail = null, links = {};
function leg(p, v, sw) { // frames from PC p's switch to switch sw in VLAN v
if (p.sw !== sw) { hop.push(["Switch" + p.sw + " → Switch" + sw + " (Fa3/1)", inter === "trunk" ? "802.1Q tag: VLAN " + v : "untagged (access link)"]); links.t = 1; }
}
if (s === d) fail = "Pick two different PCs.";
else if (inNet(s.ip, d.ip, s.len) && s.len === d.len) {
if (s.vlan !== d.vlan) fail = s.n + " and " + d.n + " share one IP network, but " + s.n + " is in VLAN " + s.vlan + " and " + d.n + " in VLAN " + d.vlan + ". The ARP broadcast from " + s.n + " stays inside VLAN " + s.vlan + ", so " + d.n + " never hears it.";
else if (!reach(s.sw, d.sw, s.vlan)) fail = "The link between the switches does not carry VLAN " + s.vlan + " (it is an access port in VLAN " + inter + "). Make it a trunk.";
else {
hop.push([s.n + " → Switch" + s.sw + " (" + s.port + ")", "untagged (access port, VLAN " + s.vlan + ")"]);
leg(s, s.vlan, d.sw);
hop.push(["Switch" + d.sw + " (" + d.port + ") → " + d.n, "untagged (tag removed)"]);
}
} else if (!R) fail = s.n + " (" + s.txt + ") and " + d.n + " (" + d.txt + ") are in different IP networks. Only a router can join them, and there is none here.";
else {
var gs = R.subs.filter(function (x) { return x.on && inNet(s.ip, x.ip, x.len); })[0], gd = R.subs.filter(function (x) { return x.on && inNet(d.ip, x.ip, x.len); })[0];
if (!gs) fail = "No router subinterface is in " + s.n + "'s network, so its default gateway does not exist.";
else if (gs.vlan !== s.vlan) fail = s.n + " is in VLAN " + s.vlan + ", but its gateway " + s4(gs.ip) + " is the subinterface for VLAN " + gs.vlan + ". The ARP for the gateway never reaches it.";
else if (!gd) fail = "The router has no subinterface in " + d.n + "'s network, so it has no route to it.";
else if (gd.vlan !== d.vlan) fail = "The router sends toward " + d.n + " tagged VLAN " + gd.vlan + ", but " + d.n + " is in VLAN " + d.vlan + ", so the frame never reaches it.";
else if (R.link !== "trunk") fail = "The switch port to the router is an access port, so frames reach the router untagged and it cannot tell which subinterface they belong to. Make Fa4/1 a trunk.";
else if (!reach(s.sw, 1, s.vlan) || !reach(d.sw, 1, d.vlan)) fail = "The link between the switches does not carry the VLAN. Make it a trunk.";
else {
hop.push([s.n + " → Switch" + s.sw, "untagged (VLAN " + s.vlan + "), sent to the gateway's MAC"]);
leg(s, s.vlan, 1);
hop.push(["Switch1 (Fa4/1) → Router0", "802.1Q tag: VLAN " + s.vlan + " → subinterface ." + gs.vlan]);
hop.push(["Router0 routes", s4(gs.ip) + " network → " + s4(gd.ip) + " network, TTL − 1"]);
hop.push(["Router0 → Switch1 (Fa4/1)", "802.1Q tag: VLAN " + d.vlan + " from subinterface ." + gd.vlan]);
if (d.sw !== 1) { hop.push(["Switch1 → Switch0 (Fa3/1)", inter === "trunk" ? "802.1Q tag: VLAN " + d.vlan : "untagged (access link)"]); links.t = 1; }
hop.push(["Switch" + d.sw + " → " + d.n, "untagged (tag removed)"]);
links.r = 1;
}
}
last = { s: s, d: d, fail: fail, hop: hop, links: links };
draw();
}
function draw() {
var W = 600, svg = svgBox(W, R ? 300 : 230, "VLAN network"), y0 = R ? 110 : 50, sx = [170, 430];
var s = pcs[names.indexOf(from.value)];
var ok = last && !last.fail;
line(svg, sx[0], y0, sx[1], y0, ok && last.links.t ? "ok" : "");
txt(svg, 300, y0 - 8, inter === "trunk" ? "trunk (802.1Q)" : "access, VLAN " + inter, "ln-s");
if (R) { line(svg, sx[1], y0, sx[1], 34, ok && last.links.r ? "ok" : ""); node(svg, sx[1], 30, 96, 32, "Router0", ok && last.links.r ? "on" : "", "Fa4/0"); txt(svg, sx[1] + 8, 72, R.link === "trunk" ? "trunk" : "access", "ln-s", "start"); }
pcs.forEach(function (p, i) {
var x = sx[p.sw] - 100 + (i % 3) * 100, y = y0 + 120, inDom = p.vlan === s.vlan && reach(p.sw, s.sw, s.vlan) && p !== s;
line(svg, sx[p.sw], y0, x, y, last && !last.fail && (p === last.s || p === last.d) ? "ok" : "");
node(svg, x, y, 88, 40, p.n + "  V" + p.vlan, p === s ? "on" : last && last.fail && p === last.d ? "bad" : last && !last.fail && p === last.d ? "ok" : inDom ? "ok" : "", p.txt);
});
node(svg, sx[0], y0, 90, 30, "Switch0", ""); node(svg, sx[1], y0, 90, 30, "Switch1", "");
view.innerHTML = ""; view.appendChild(svg);
res.innerHTML = "";
res.append(LT.note("Green PCs share " + s.n + "'s broadcast domain (VLAN " + s.vlan + ")."));
if (last) {
res.append(h("div.lt-explain", { html: last.fail ? '<b class="lt-badc">Ping fails.</b> ' + last.fail : '<b class="lt-good">Ping works.</b> ' + last.s.n + " reaches " + last.d.n + ". The table shows each link the request crosses and how the frame is tagged." }));
if (!last.fail) res.append(LT.table(["Link", "Frame on this link"], last.hop));
}
}
function controls() {
ctl.innerHTML = "";
var rows = pcs.map(function (p) {
var sel = LT.select(V.map(String), p.vlan, function () { p.vlan = +sel.value; last = null; draw(); }, p.n + " VLAN");
return h("tr", h("td", p.n), h("td", "Switch" + p.sw + " " + p.port), h("td", p.txt), h("td", sel));
});
ctl.append(h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("thead", h("tr", ["PC", "Port", "IP", "Access VLAN"].map(function (x) { return h("th", x); }))), h("tbody", rows))));
var ti = LT.select([["trunk", "trunk"]].concat(V.map(function (v) { return [String(v), "access VLAN " + v]; })), inter, function () { inter = ti.value; last = null; draw(); }, "Switch link");
var extra = [LT.field("Fa3/1 between the switches", ti)];
if (R) {
var rl = LT.select([["trunk", "trunk"], ["access", "access"]], R.link, function () { R.link = rl.value; last = null; draw(); }, "Router link");
extra.push(LT.field("Switch1 Fa4/1 to the router", rl));
R.subs.forEach(function (sb) {
var cb = h("input", { type: "checkbox" }); cb.checked = sb.on;
cb.addEventListener("change", function () { sb.on = cb.checked; last = null; draw(); });
extra.push(h("label.lt-field", h("span", "Fa4/0." + sb.vlan), h("span", cb, " " + s4(sb.ip))));
});
}
ctl.append(LT.row.apply(null, extra));
}
controls();
el.append(view, LT.row(LT.field("From", from), LT.field("To", to), LT.btn("Ping", ping, "primary")), res, ctl);
draw();
});
/* ---------- 802.1Q tag builder ---------- */
LT.register("dot1q", function (el, cfg) {
var vid = LT.input(cfg.vlan || 100, { type: "number", min: 0, max: 4095, label: "VLAN ID" });
var pcp = 0, dei = h("input", { type: "checkbox" });
var err = LT.err(), out = h("div");
var sl = LT.slider("Priority (PCP)", 0, 7, 1, 0, function (v) { pcp = v; run(); });
var run = safe(function () {
out.innerHTML = "";
var v = +vid.value;
if (!(v >= 0 && v <= 4095) || v % 1) { err.textContent = "A VLAN ID has 12 bits: 0 to 4095."; return; }
var tci = (pcp << 13) | ((dei.checked ? 1 : 0) << 12) | v, b = ("0000000000000000" + tci.toString(2)).slice(-16);
out.append(h("div.lt-out.ln-bits", { html: 'TPID 0x8100 | TCI 0x' + ("000" + tci.toString(16).toUpperCase()).slice(-4) + '<br><span class="n">' + b.slice(0, 3) + '</span> <span class="d">' + b[3] + '</span> <span class="x">' + b.slice(4) + '</span><br><span class="n">PCP=' + pcp + '</span> <span class="d">DEI=' + b[3] + '</span> <span class="x">VID=' + v + "</span>" }));
var note = v === 0 ? "VLAN 0 means no VLAN: the tag only carries a priority." : v === 4095 ? "4095 is reserved and never used." : v === 1 ? "VLAN 1 is the default VLAN and, unless changed, the native VLAN: on a Cisco trunk its frames are sent untagged." : v >= 1002 && v <= 1005 ? "1002 to 1005 are reserved on Cisco switches (old FDDI and Token Ring VLANs)." : v > 1005 ? "1006 to 4094 is the extended range." : "1 to 1005 is the normal range, saved in vlan.dat.";
out.append(LT.table(["Dest MAC", "Src MAC", "802.1Q tag", "Type", "Data", "FCS"], [["6", "6", "<b>4</b> (TPID + TCI)", "2", "46 to 1500", "4"]], { caption: "Frame fields in bytes: the tag sits after the source MAC" }));
out.append(LT.stats([["Untagged frame", "64 to 1518 bytes"], ["Tagged frame", "68 to 1522 bytes"]]), LT.note(note + " The switch adds the tag when the frame enters a trunk and removes it when the frame leaves on an access port, so PCs never see it. The FCS is recalculated."));
}, err);
vid.addEventListener("input", run); dei.addEventListener("change", run);
el.append(LT.row(LT.field("VLAN ID", vid), sl, h("label.lt-field", h("span", "DEI"), h("span", dei, " drop eligible"))), err, out);
run();
});
/* ---------- router-on-a-stick planner ---------- */
LT.register("subif", function (el, cfg) {
var intf = LT.input(cfg.intf || "fa4/0", { size: 8, label: "Router port" }), swp = LT.input(cfg.swport || "fa4/1", { size: 8, label: "Switch port" });
var rows = (cfg.vlans || [[100, "10.0.0.10", "255.0.0.0"], [200, "20.0.0.10", "255.0.0.0"], [300, "30.0.0.10", "255.0.0.0"]]).map(function (r) { return { v: String(r[0]), ip: r[1], m: r[2] }; });
var tb = h("tbody"), err = h("div"), out = LT.out(), pcs = h("div");
function edit() {
tb.innerHTML = "";
rows.forEach(function (r, i) {
var a = LT.input(r.v, { size: 5, label: "VLAN" }), b = LT.input(r.ip, { size: 13, label: "Gateway" }), c = LT.input(r.m, { size: 13, label: "Mask" });
a.addEventListener("input", function () { r.v = a.value; run(); }); b.addEventListener("input", function () { r.ip = b.value; run(); }); c.addEventListener("input", function () { r.m = c.value; run(); });
tb.appendChild(h("tr", h("td", a), h("td", b), h("td", c), h("td", LT.btn("Remove", function () { rows.splice(i, 1); edit(); run(); }, "ghost"))));
});
}
function run() {
var probs = [], ok = [], P = intf.value.trim() || "fa4/0";
rows.forEach(function (r, i) {
var v = +r.v, a = p4(r.ip), l = pmask(r.m);
if (!(v >= 1 && v <= 4094) || v % 1) probs.push("Row " + (i + 1) + ": a VLAN number is 1 to 4094.");
else if (a == null) probs.push("VLAN " + v + ": the gateway is not an address.");
else if (l < 1 || l > 30) probs.push("VLAN " + v + ": the mask is not valid.");
else {
var n = band(a, mk(l)), bc = n + Math.pow(2, 32 - l) - 1;
if (a === n || a === bc) probs.push("VLAN " + v + ": " + r.ip + " is the " + (a === n ? "network" : "broadcast") + " address of its subnet, so it cannot be a gateway.");
else ok.push({ v: v, a: a, l: l, n: n, bc: bc, r: r });
}
});
ok.forEach(function (x, i) { ok.slice(i + 1).forEach(function (y) {
if (x.v === y.v) probs.push("VLAN " + x.v + " is used twice: each VLAN needs its own subinterface.");
else if (inNet(x.n, y.n, Math.min(x.l, y.l))) probs.push("% " + s4(y.n) + " overlaps with " + P + "." + x.v + ": each VLAN must be its own IP network.");
}); });
err.innerHTML = probs.length ? probs.map(function (p) { return '<p class="lt-errmsg">' + LT.esc(p) + "</p>"; }).join("") : '<p class="lt-good">The plan is consistent.</p>';
var c = ["! router", "interface " + P, " no shutdown"];
ok.forEach(function (x) { c.push("interface " + P + "." + x.v, " encapsulation dot1Q " + x.v, " ip address " + s4(x.a) + " " + x.r.m.trim()); });
c.push("", "! switch port that faces the router", "interface " + (swp.value.trim() || "fa4/1"), " switchport mode trunk");
out.textContent = c.join("\n");
pcs.innerHTML = "";
pcs.append(LT.table(["VLAN", "Network", "PC addresses", "Default gateway"], ok.map(function (x) { return [x.v, s4(x.n) + "/" + x.l, s4(x.n + 1) + " to " + s4(x.bc - 1) + " (not " + s4(x.a) + ")", s4(x.a)]; }), { caption: "What the PCs in each VLAN need" }));
}
intf.addEventListener("input", run); swp.addEventListener("input", run);
el.append(LT.row(LT.field("Router port", intf), LT.field("Switch port to the router", swp)),
h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("thead", h("tr", ["VLAN", "Gateway (subinterface IP)", "Mask", ""].map(function (x) { return h("th", x); }))), tb)),
LT.row(LT.btn("Add a VLAN", function () { rows.push({ v: String(100 * (rows.length + 1)), ip: (rows.length + 1) * 10 + ".0.0.10", m: "255.0.0.0" }); edit(); run(); }, "ghost")),
err, out, pcs, LT.note("The subinterface number (.100) is only a name; what links it to the VLAN is <code>encapsulation dot1Q 100</code>. Using the same number keeps it readable."));
edit(); run();
});
/* ---------- spanning tree election ---------- */
function cmpv(a, b) { for (var i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; } return 0; }
function stpSolve(br, segs) {
var B = {}; br.forEach(function (b) { B[b.n] = b; b.key = ("00000" + b.prio).slice(-5) + b.mac.toLowerCase().replace(/[^0-9a-f]/g, ""); });
var pid = function (p) { return 128 * 1000 + (+(p.port.match(/(\d+)$/) || [0, 0])[1]); };
var up = segs.filter(function (s) { return s.up; });
var comp = {}, c = 0;
br.forEach(function (b) {
if (comp[b.n] != null) return; var q = [b.n]; comp[b.n] = c;
while (q.length) { var u = q.shift(); up.forEach(function (s) { if (s.ports.some(function (p) { return p.b === u; })) s.ports.forEach(function (p) { if (comp[p.b] == null) { comp[p.b] = c; q.push(p.b); } }); }); }
c++;
});
var roots = {}; br.forEach(function (b) { var r = roots[comp[b.n]]; if (!r || b.key < r.key) roots[comp[b.n]] = b; });
var rpc = {}, rp = {}; br.forEach(function (b) { rpc[b.n] = roots[comp[b.n]] === b ? 0 : Infinity; });
for (var it = 0; it < br.length + 2; it++) {
var nx = {};
br.forEach(function (b) {
if (rpc[b.n] === 0 && roots[comp[b.n]] === b) { nx[b.n] = 0; return; }
var best = null, bp = null;
up.forEach(function (s) { s.ports.forEach(function (p) {
if (p.b !== b.n) return;
s.ports.forEach(function (q) { if (q.b === b.n || rpc[q.b] === Infinity) return; var v = [rpc[q.b] + p.cost, B[q.b].key, pid(q), pid(p)]; if (!best || cmpv(v, best) < 0) { best = v; bp = p; } });
}); });
nx[b.n] = best ? best[0] : Infinity; rp[b.n] = bp;
});
rpc = nx;
}
segs.forEach(function (s) {
if (!s.up) { s.ports.forEach(function (p) { p.role = "Disabled"; }); s.desig = null; return; }
var d = null, dv = null;
s.ports.forEach(function (p) { var v = [rpc[p.b], B[p.b].key, pid(p)]; if (!d || cmpv(v, dv) < 0) { d = p; dv = v; } });
s.desig = d;
s.ports.forEach(function (p) { p.role = rp[p.b] === p ? "Root" : p === d ? "Desg" : d.b === p.b ? "Back" : "Altn"; });
});
return { rpc: rpc, rp: rp, roots: roots, comp: comp, B: B };
}
LT.register("stp", function (el, cfg) {
var rstp = cfg.mode === "rstp";
var P = cfg.presets || [{ name: "Lab triangle", br: [["SwitchA", 32768, "0060.47C2.8B02", 140, 190], ["SwitchB", 32768, "000A.F3A4.3C11", 460, 190], ["SwitchC", 32768, "0001.4366.B9C1", 300, 50]],
links: [["SwitchA", "Fa0/1", "SwitchB", "Fa0/1", 19], ["SwitchA", "Fa0/2", "SwitchC", "Fa0/2", 19], ["SwitchB", "Fa0/2", "SwitchC", "Fa0/1", 19]] }];
var br, segs, sol, pi = 0, showOn;
var ps = LT.select(P.map(function (p, i) { return [i, p.name]; }), 0, function () { load(+ps.value); }, "Network");
var ctl = h("div"), view = h("div"), ex = h("div.lt-explain"), tab = h("div"), cli = LT.out();
var steps = ["Every switch starts by claiming to be the root and sends BPDUs.", "1. Root bridge: the lowest bridge ID (priority first, then MAC) wins.", "2. Root ports: every other switch picks its cheapest path to the root.", "3. Designated ports: on each link, the end closer to the root forwards.", "4. Every port left over " + (rstp ? "becomes alternate or backup and discards." : "blocks, which breaks the loop.")];
var pl = LT.player({ frames: 5, ms: 1200, render: function (i) { draw(i); } });
function load(k) {
var p = P[k];
br = p.br.map(function (b) { return { n: b[0], prio: b[1], mac: b[2], x: b[3], y: b[4] }; });
segs = p.links.map(function (l) { return { up: true, cost: l[4], name: l[0] + " " + l[1] + " to " + l[2] + " " + l[3], ports: [{ b: l[0], port: l[1], cost: l[4] }, { b: l[2], port: l[3], cost: l[4] }] }; });
(p.hubs || []).forEach(function (hb) { segs.push({ up: true, hub: hb, cost: 19, name: hb[0] + " (" + hb[3].map(function (q) { return q[0] + " " + q[1]; }).join(", ") + ")", ports: hb[3].map(function (q) { return { b: q[0], port: q[1], cost: 19 }; }) }); });
showOn = br[0].n; controls(); solve();
}
function solve() { sol = stpSolve(br, segs); pl.reset(5); pl.set(4); }
function controls() {
ctl.innerHTML = "";
var prios = []; for (var q = 0; q <= 61440; q += 4096) prios.push(q);
var rows = br.map(function (b) {
var s = LT.select(prios.map(String), b.prio, function () { b.prio = +s.value; solve(); }, b.n + " priority");
var m = LT.input(b.mac, { size: 15, label: b.n + " MAC" });
m.addEventListener("change", function () { if (/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(m.value.trim())) { b.mac = m.value.trim().toUpperCase(); solve(); } else m.value = b.mac; });
return h("tr", h("td", b.n), h("td", s), h("td", m));
});
var lrows = segs.map(function (s) {
var c = LT.select([["100", "100 (10 Mb/s)"], ["19", "19 (100 Mb/s)"], ["4", "4 (1 Gb/s)"]], s.cost, function () { s.cost = +c.value; s.ports.forEach(function (p) { p.cost = s.cost; }); solve(); }, "cost");
var u = h("input", { type: "checkbox" }); u.checked = s.up; u.addEventListener("change", function () { s.up = u.checked; solve(); });
return h("tr", h("td", s.name), h("td", c), h("td", h("label", u, " up")));
});
var who = LT.select(br.map(function (b) { return b.n; }), showOn, function () { showOn = who.value; cliOut(); }, "show spanning-tree on");
ctl.append(h("div.lt-split",
h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("thead", h("tr", h("th", "Switch"), h("th", "Priority"), h("th", "MAC"))), h("tbody", rows))),
h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("thead", h("tr", h("th", "Link"), h("th", "Port cost"), h("th", "State"))), h("tbody", lrows)))),
LT.row(LT.field("show spanning-tree on", who), LT.btn("root primary on " + br[0].n, function () { var b = br[0], lo = Math.min.apply(null, br.filter(function (x) { return x !== b; }).map(function (x) { return x.prio; })); b.prio = lo > 24576 ? 24576 : Math.max(0, lo - 4096); controls(); solve(); }, "ghost")));
}
function abbr(r) { return { Root: "R", Desg: "D", Altn: rstp ? "A" : "X", Back: "Bk", Disabled: "" }[r]; }
function draw(stage) {
var svg = svgBox(600, 250, "spanning tree"), B = {};
br.forEach(function (b) { B[b.n] = b; });
segs.forEach(function (s) {
var pts = s.hub ? [[s.hub[1], s.hub[2]]] : null;
if (s.hub) {
s.ports.forEach(function (p, k) { var b = B[p.b], x2 = s.hub[1] + (k ? 16 : -16); line(svg, b.x + (k ? 16 : -16), b.y, x2, s.hub[2], !s.up ? "bad" : stage >= 4 && (p.role === "Altn" || p.role === "Back") ? "bad" : ""); mark(svg, b.x + (k ? 16 : -16), b.y, x2, s.hub[2], p, stage); });
node(svg, s.hub[1], s.hub[2], 64, 26, s.hub[0], "");
return;
}
var a = B[s.ports[0].b], b2 = B[s.ports[1].b];
var blocked = stage >= 4 && s.ports.some(function (p) { return p.role === "Altn"; });
line(svg, a.x, a.y, b2.x, b2.y, !s.up ? "bad" : blocked ? "bad" : stage >= 3 ? "ok" : "");
s.ports.forEach(function (p, k) { var me = k ? b2 : a, ot = k ? a : b2; mark(svg, me.x, me.y, ot.x, ot.y, p, stage); });
});
br.forEach(function (b) {
var isRoot = sol.roots[sol.comp[b.n]] === b;
node(svg, b.x, b.y, 118, 42, b.n + (stage >= 1 && isRoot ? " (root)" : ""), stage >= 1 && isRoot ? "ok" : stage === 0 ? "on" : "", (b.prio + 1) + " " + b.mac);
});
view.innerHTML = ""; view.appendChild(svg);
ex.textContent = steps[stage];
if (stage === 4) {
var blk = []; segs.forEach(function (s) { s.ports.forEach(function (p) { if (p.role === "Altn" || p.role === "Back") blk.push(p.b + " " + p.port + " (" + (p.role === "Altn" ? "alternate" : "backup") + ")"); }); });
ex.textContent += " " + (blk.length ? "Not forwarding: " + blk.join(", ") + "." : "No port blocks: there is no loop.");
}
tab.innerHTML = "";
tab.append(LT.table(["Switch", "Bridge ID", "Root path cost", "Root port"], br.map(function (b) {
var r = sol.rp[b.n], isRoot = sol.rpc[b.n] === 0;
return [b.n, (b.prio + 1) + " / " + b.mac, isRoot ? "0 (root)" : sol.rpc[b.n], isRoot ? "none" : r ? r.port : "none"];
})));
cliOut();
}
function mark(svg, x1, y1, x2, y2, p, stage) {
var r = p.role, show = (r === "Root" && stage >= 2) || (r === "Desg" && stage >= 3) || ((r === "Altn" || r === "Back") && stage >= 4);
var x = x1 + (x2 - x1) * 0.3, y = y1 + (y2 - y1) * 0.3;
txt(svg, x, y - 8, p.port, "ln-s");
if (!show || !r || r === "Disabled") return;
svg.appendChild(S("circle", { cx: x, cy: y + 6, r: 9, class: "lt-node " + (r === "Root" ? "on" : r === "Desg" ? "ok" : "bad") }));
txt(svg, x, y + 10, abbr(r), "ln-b");
}
function cliOut() {
var b = br.filter(function (x) { return x.n === showOn; })[0] || br[0], root = sol.roots[sol.comp[b.n]], rpt = sol.rp[b.n];
var L = [b.n + "#show spanning-tree", "VLAN0001", "  Spanning tree enabled protocol " + (rstp ? "rstp" : "ieee"),
"  Root ID    Priority    " + (root.prio + 1), "             Address     " + root.mac];
if (root === b) L.push("             This bridge is the root"); else L.push("             Cost        " + sol.rpc[b.n], "             Port        " + (rpt ? (rpt.port.match(/(\d+)$/) || [0, 0])[1] + "(" + rpt.port.replace(/^Fa/, "FastEthernet") + ")" : "none"));
L.push("", "  Bridge ID  Priority    " + (b.prio + 1) + "  (priority " + b.prio + " sys-id-ext 1)", "             Address     " + b.mac, "", "Interface        Role Sts Cost      Prio.Nbr Type", "---------------- ---- --- --------- -------- ----");
var ports = [];
segs.forEach(function (s) { s.ports.forEach(function (p) { if (p.b === b.n && s.up) ports.push([p, s]); }); });
ports.sort(function (x, y) { return (+(x[0].port.match(/(\d+)$/) || [0, 0])[1]) - (+(y[0].port.match(/(\d+)$/) || [0, 0])[1]); });
ports.forEach(function (x) { var p = x[0], st = p.role === "Root" || p.role === "Desg" ? "FWD" : "BLK"; L.push((p.port + "                ").slice(0, 17) + p.role + " " + st + " " + (p.cost + "         ").slice(0, 10) + "128." + (p.port.match(/(\d+)$/) || [0, 0])[1] + "    " + (x[1].hub ? "Shr" : "P2p")); });
cli.textContent = L.join("\n");
}
el.append(P.length > 1 ? LT.row(LT.field("Network", ps)) : null, pl.el, view, ex,
h("p.ln-key", h("span", h("i.k2"), "R root port"), h("span", h("i.k3"), "D designated"), h("span", h("i.k0"), rstp ? "A alternate, Bk backup (discarding)" : "X blocked")), tab, ctl, cli);
load(0);
});
/* ---------- port states over time after a failure ---------- */
LT.register("stpstates", function (el, cfg) {
var both = cfg.compare !== false && cfg.mode !== "stp";
var kind = LT.select([["ind", "Indirect: another switch's link fails"], ["dir", "Direct: this switch's root port fails"]], cfg.fail || "ind", draw0, "Failure");
var view = h("div"), ex = h("div.lt-explain");
function plan() {
var ind = kind.value === "ind", s = ind ? [[0, 20, 0, "Blocking (max age 20 s)"], [20, 35, 1, "Listening 15 s"], [35, 50, 2, "Learning 15 s"], [50, 60, 3, "Forwarding"]] : [[0, 15, 1, "Listening 15 s"], [15, 30, 2, "Learning 15 s"], [30, 60, 3, "Forwarding"]];
return { stp: s, rstp: [[0, 1, 0, "Discarding"], [1, 60, 3, "Forwarding"]], up: ind ? 50 : 30 };
}
var pl = LT.player({ frames: 13, ms: 700, render: function (i) {
var t = i * 5, p = plan(), rows = both ? [["802.1D", p.stp], ["RSTP", p.rstp]] : [["802.1D", p.stp]];
var W = 600, svg = svgBox(W, 50 + rows.length * 46, "port state timeline"), X = function (s) { return 80 + s * (W - 100) / 60; };
for (var s = 0; s <= 60; s += 10) { txt(svg, X(s), 18, s + " s", "ln-s"); }
rows.forEach(function (r, k) {
var y = 30 + k * 46; txt(svg, 8, y + 22, r[0], "ln-b", "start");
r[1].forEach(function (seg) { svg.appendChild(S("rect", { x: X(seg[0]), y: y, width: X(seg[1]) - X(seg[0]), height: 30, rx: 4, class: "ln-st" + seg[2], opacity: t >= seg[0] ? 1 : 0.25 })); if (X(seg[1]) - X(seg[0]) > 60) txt(svg, (X(seg[0]) + X(seg[1])) / 2, y + 19, seg[3], "ln-b"); });
});
svg.appendChild(S("line", { x1: X(t), x2: X(t), y1: 24, y2: 40 + rows.length * 46, class: "lt-mark" }));
view.innerHTML = ""; view.appendChild(svg);
var cur = p.stp.filter(function (s2) { return t >= s2[0] && t < s2[1]; })[0] || p.stp[p.stp.length - 1];
ex.textContent = "t = " + t + " s. The 802.1D port is " + cur[3].split(" (")[0].replace(/ \d+ s$/, "").toLowerCase() + ": " + (cur[2] === 3 ? "user frames cross it again." : cur[2] === 2 ? "it fills its MAC table but still drops user frames." : cur[2] === 1 ? "it sends and receives BPDUs only." : "it waits for the stored BPDU to age out.") + (both ? " The RSTP port is " + (t >= 1 ? "already forwarding." : "about to forward: it was a known alternate port.") : "") + (t >= p.up ? "" : " Pings time out until the port forwards.");
} });
function draw0() { pl.reset(13); pl.set(0); }
el.append(LT.row(LT.field("Failure", kind)), pl.el, view, ex,
h("p.ln-key", h("span", h("i.k0"), "blocking / discarding"), h("span", h("i.k1"), "listening"), h("span", h("i.k2"), "learning"), h("span", h("i.k3"), "forwarding")),
LT.table(["802.1D state", "RSTP state", "Learns MACs?", "Forwards frames?"], [["Disabled", "Discarding", "No", "No"], ["Blocking", "Discarding", "No", "No"], ["Listening", "Discarding", "No", "No"], ["Learning", "Learning", "Yes", "No"], ["Forwarding", "Forwarding", "Yes", "Yes"]]));
draw0();
});
/* ---------- routing table lookup: longest prefix match ---------- */
var AD = { C: 0, L: 0, S: 1, D: 90, EX: 170, O: 110, R: 120, B: 20, I: 100 };
function parseRoutes(text) {
var out = [], bad = [];
text.split("\n").forEach(function (ln, i) {
var t = ln.trim(); if (!t || /^(Codes|Gateway|\S+ - |\d+\.\d+\.\d+\.\d+\/\d+ is (sub|variably))/.test(t) || /^[A-Za-z*]{1,3} - /.test(t)) return;
var m = t.match(/^([A-Z]{1,2}\*?)(?:\s+(?:IA|E1|E2|N1|N2))?\s+(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?\s*(?:\[(\d+)\/(\d+)\])?\s*(.*)$/);
if (!m) { bad.push("Line " + (i + 1) + " is not a route: " + t); return; }
var a = p4(m[2]); if (a == null) { bad.push("Line " + (i + 1) + ": bad address"); return; }
var code = m[1].replace("*", ""), len = m[3] != null ? +m[3] : defLen(a);
if (len < 0 || len > 32) { bad.push("Line " + (i + 1) + ": bad prefix length"); return; }
var rest = m[6] || "", via = rest.match(/via (\d+\.\d+\.\d+\.\d+)/), ifc = rest.match(/(?:connected,|,)\s*([A-Za-z]+[\d\/.:]+)\s*$/);
out.push({ code: code, star: /\*/.test(m[1]), net: band(a, mk(len)), len: len, ad: m[4] != null ? +m[4] : (AD[code] != null ? AD[code] : 1), metric: m[5] != null ? +m[5] : 0, via: via ? p4(via[1]) : null, ifc: ifc ? ifc[1] : (/connected/.test(rest) ? "connected" : null), text: t });
});
out.forEach(function (r) { r.inst = !out.some(function (o) { return o !== r && o.net === r.net && o.len === r.len && (o.ad < r.ad || (o.ad === r.ad && out.indexOf(o) < out.indexOf(r))); }); });
return { routes: out, bad: bad };
}
function lookup(routes, ip) { var best = null; routes.forEach(function (r) { if (r.inst && inNet(ip, r.net, r.len) && (!best || r.len > best.len)) best = r; }); return best; }
LT.register("lpm", function (el, cfg) {
var ta = h("textarea.lt-mono", { rows: 7, "aria-label": "Routing table" }); ta.value = (cfg.table || []).join("\n");
var dst = LT.input(cfg.dst || "", { size: 16, label: "Destination" }), err = LT.err(), out = h("div");
var run = safe(function () {
out.innerHTML = "";
var P = parseRoutes(ta.value), d = p4(dst.value);
if (P.bad.length) err.textContent = P.bad[0];
if (d == null) { err.textContent = err.textContent || "Type a destination address."; return; }
var best = lookup(P.routes, d);
var rows = P.routes.map(function (r) {
var ok = inNet(d, r.net, r.len);
return [r.text, ok ? '<b class="lt-good">yes</b>' : "no", "/" + r.len, !r.inst ? "not installed: another source has a lower administrative distance" : r === best ? "<b>chosen: longest match</b>" : ok ? "matches, but a longer prefix wins" : ""];
});
out.append(LT.table(["Route", "Matches " + s4(d) + "?", "Length", "Note"], rows, { hi: function (i) { return P.routes[i] === best; } }));
if (!best) { out.append(h("div.lt-explain", { html: '<b class="lt-badc">No route.</b> Nothing matches and there is no default route (gateway of last resort), so the router drops the packet and sends back ICMP "destination unreachable".' })); return; }
var path = [], cur = best, hop = 0;
while (cur && cur.via != null && hop < 4) { var nx = lookup(P.routes.filter(function (r) { return r !== cur; }), cur.via); path.push("next hop " + s4(cur.via) + (nx ? " is reached through " + (nx.ifc || "route " + s4(nx.net) + "/" + nx.len) : " has no route of its own")); cur = nx; hop++; }
out.append(h("div.lt-explain", { html: '<b class="lt-good">Forward.</b> The longest match is ' + s4(best.net) + "/" + best.len + (best.len === 0 ? " (the default route)" : "") + ". " + (best.ifc && best.via == null ? "It is directly connected on " + best.ifc + ", so the router delivers it on that network." : path.join("; ") + ".") }));
out.append(h("div.lt-out.ln-bits", { html: "Destination " + bits(d, best.len) + "<br>Route       " + bits(best.net, best.len, "d") + "<br>The first " + best.len + " bits must be equal." }));
}, err);
ta.addEventListener("input", run); dst.addEventListener("input", run);
var pre = (cfg.tests || []).map(function (t) { return LT.btn(t, function () { dst.value = t; run(); }, "ghost"); });
el.append(LT.field("Routing table (edit it, one route per line)", ta), LT.row(LT.field("Destination IP", dst), pre), err, out,
LT.note("Administrative distance: connected 0, static 1, EIGRP 90, OSPF 110, RIP 120. Among routes that match, the longest prefix wins."));
run();
});
/* ---------- RIP: distance vector rounds ---------- */
function ripRound(R, old, down, sh) {
var nw = {};
R.routers.forEach(function (r) {
var t = {}, conn = {};
R.links.forEach(function (l, k) { if (!down["l" + k] && (l[0] === r[0] || l[1] === r[0])) conn[l[2]] = 1; });
R.lans.forEach(function (l, k) { if (!down["n" + k] && l[0] === r[0]) conn[l[1]] = 1; });
var nb = {}; R.links.forEach(function (l, k) { if (down["l" + k]) return; if (l[0] === r[0]) nb[l[1]] = 1; if (l[1] === r[0]) nb[l[0]] = 1; });
Object.keys(old[r[0]] || {}).forEach(function (n) {
var e = old[r[0]][n];
if (e.via === "#") t[n] = conn[n] ? e : { m: 16, via: "#" };
else t[n] = nb[e.via] ? { m: e.m, via: e.via } : { m: 16, via: e.via };
});
Object.keys(conn).forEach(function (n) { t[n] = { m: 0, via: "#" }; });
Object.keys(nb).forEach(function (o) {
var ot = old[o] || {};
Object.keys(ot).forEach(function (n) {
var e = ot[n]; if (sh && e.via === r[0]) return;
var m = Math.min(16, e.m + 1), cur = t[n];
if (cur && cur.via === "#" && cur.m === 0) return;
if (!cur) { if (m < 16) t[n] = { m: m, via: o }; }
else if (cur.via === o) t[n] = { m: m, via: o };
else if (m < cur.m) t[n] = { m: m, via: o };
});
});
nw[r[0]] = t;
});
return nw;
}
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
LT.register("rip", function (el, cfg) {
var P = cfg.presets;
var ps = LT.select(P.map(function (p, i) { return [i, p.name]; }), 0, function () { R = P[+ps.value]; down = {}; fillBreak(); build(); }, "Network");
var R = P[0], down = {}, frames = [], downAt = -1, sh = h("input", { type: "checkbox" }); sh.checked = cfg.sh !== false;
var brk = LT.select([], "", null, "Break"), view = h("div"), ex = h("div.lt-explain"), tabs = h("div.lt-split");
function fillBreak() { brk.innerHTML = ""; R.links.forEach(function (l, k) { brk.appendChild(h("option", { value: "l" + k }, "Link " + l[0] + " to " + l[1])); }); R.lans.forEach(function (l, k) { brk.appendChild(h("option", { value: "n" + k }, "LAN " + l[1] + " on " + l[0])); }); }
function iterate(start, dn, note) {
var st = start, fr = [];
for (var k = 0; k < 30; k++) { var nx = ripRound(R, st, dn, sh.checked); fr.push({ t: nx, prev: st, note: note(k + 1) }); if (same(nx, st)) break; st = nx; }
return fr;
}
function build() {
var init = {}; R.routers.forEach(function (r) { init[r[0]] = {}; });
frames = [{ t: init, prev: init, note: "Before RIP starts, each router knows nothing. Press Next: in each round every router sends its table to its neighbours." }];
frames = frames.concat(iterate(init, {}, function (k) { return "Round " + k + ": each router adds 1 hop to what its neighbours sent and keeps a route if it is new or better."; }));
var keys = Object.keys(down).filter(function (x) { return down[x]; }); downAt = -1;
if (keys.length) {
var conv = frames[frames.length - 1].t;
downAt = frames.length;
frames.push({ t: conv, prev: conv, note: "Now the broken link goes down." });
frames = frames.concat(iterate(conv, down, function (k) { return "After the break, round " + k + ". A route learned from a neighbour is replaced by whatever that neighbour now says, even if it is worse." + (sh.checked ? "" : " Without split horizon the routers can feed each other an old route and count up toward 16."); }));
}
frames[frames.length - 1].note += " Converged: nothing changes any more.";
pl.reset(frames.length); pl.set(frames.length - 1);
}
var pl = LT.player({ frames: 1, ms: 900, render: function (i) {
var f = frames[i]; if (!f) return;
var svg = svgBox(600, 200, "RIP network"), pos = {};
R.routers.forEach(function (r) { pos[r[0]] = [r[1], r[2]]; });
R.links.forEach(function (l, k) { var a = pos[l[0]], b = pos[l[1]]; line(svg, a[0], a[1], b[0], b[1], down["l" + k] && downAt >= 0 && i >= downAt ? "bad" : ""); txt(svg, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, l[2], "ln-s"); });
R.lans.forEach(function (l, k) { var a = pos[l[0]]; line(svg, a[0], a[1], a[0], a[1] + 60, down["n" + k] && downAt >= 0 && i >= downAt ? "bad" : ""); txt(svg, a[0], a[1] + 74, l[1], "ln-s"); });
R.routers.forEach(function (r) { node(svg, r[1], r[2], 90, 32, r[0], "on"); });
view.innerHTML = ""; view.appendChild(svg); ex.textContent = f.note;
tabs.innerHTML = "";
R.routers.forEach(function (r) {
var t = f.t[r[0]] || {}, p = f.prev[r[0]] || {};
var keys = Object.keys(t).sort();
tabs.appendChild(LT.table(["Network", "Hops", "Via"], keys.map(function (n) { var e = t[n]; return [n, e.via === "#" && e.m === 0 ? "0 (C)" : e.m >= 16 ? "16 (unreachable)" : e.m, e.via === "#" ? "connected" : e.via]; }),
{ caption: r[0], hi: function (k) { var n = keys[k]; return !p[n] || p[n].m !== t[n].m || p[n].via !== t[n].via; } }));
});
} });
el.append(P.length > 1 ? LT.row(LT.field("Network", ps)) : null, LT.row(h("label.lt-field", h("span", "Split horizon"), h("span", sh, " do not send a route back where it came from")), LT.field("Break", brk), LT.btn("Break it", function () { down[brk.value] = 1; build(); }), LT.btn("Repair all", function () { down = {}; build(); }, "ghost")),
pl.el, view, ex, tabs, LT.note("Highlighted rows changed in this round. 16 hops means unreachable, so RIP networks are at most 15 hops wide."));
sh.addEventListener("change", build);
fillBreak(); build();
});
/* ---------- OSPF: Dijkstra step by step ---------- */
LT.register("ospf", function (el, cfg) {
var R = cfg.routers, L = cfg.links.map(function (l) { return { a: l[0], b: l[1], net: l[2], cost: l[3], up: true }; }), lans = cfg.lans || [];
var src = LT.select(R.map(function (r) { return r[0]; }), cfg.src || R[0][0], build, "Source");
var frames = [], view = h("div"), ex = h("div.lt-explain"), tab = h("div"), rt = h("div"), ctl = h("div");
function build() {
var s = src.value, D = {}, prev = {}, done = {};
R.forEach(function (r) { D[r[0]] = Infinity; }); D[s] = 0;
frames = [{ D: Object.assign({}, D), prev: {}, done: {}, cur: null, note: "Start: the cost to " + s + " itself is 0, every other router is unknown (∞)." }];
for (var k = 0; k < R.length; k++) {
var u = null; R.forEach(function (r) { if (!done[r[0]] && D[r[0]] < Infinity && (u == null || D[r[0]] < D[u])) u = r[0]; });
if (u == null) break;
done[u] = 1; var ch = [];
L.forEach(function (l) { if (!l.up) return; var v = l.a === u ? l.b : l.b === u ? l.a : null; if (v == null || done[v]) return; if (D[u] + l.cost < D[v]) { D[v] = D[u] + l.cost; prev[v] = u; ch.push(v + " = " + D[v]); } });
frames.push({ D: Object.assign({}, D), prev: Object.assign({}, prev), done: Object.assign({}, done), cur: u, note: "Take the closest unfinished router, " + u + " (cost " + D[u] + "), and fix it. " + (ch.length ? "Through it: " + ch.join(", ") + "." : "No neighbour gets cheaper.") });
}
frames[frames.length - 1].note += " Every reachable router is done: that is the shortest path tree.";
frames[frames.length - 1].fin = 1;
pl.reset(frames.length); pl.set(frames.length - 1);
}
function first(prev, s, v) { var x = v; while (prev[x] && prev[x] !== s) x = prev[x]; return prev[x] === s ? x : null; }
var pl = LT.player({ frames: 1, ms: 1000, render: function (i) {
var f = frames[i], s = src.value, pos = {}, svg = svgBox(600, 230, "OSPF graph");
R.forEach(function (r) { pos[r[0]] = [r[1], r[2]]; });
L.forEach(function (l) { var a = pos[l.a], b = pos[l.b], tree = f.prev[l.b] === l.a || f.prev[l.a] === l.b; line(svg, a[0], a[1], b[0], b[1], !l.up ? "bad" : tree ? "ok" : ""); txt(svg, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, "cost " + l.cost, "ln-b"); });
R.forEach(function (r) { node(svg, r[1], r[2], 84, 38, r[0], r[0] === f.cur ? "on" : f.done[r[0]] ? "ok" : "", f.D[r[0]] === Infinity ? "∞" : "cost " + f.D[r[0]]); });
view.innerHTML = ""; view.appendChild(svg); ex.textContent = f.note;
tab.innerHTML = ""; tab.append(LT.table(["Router", "Cost from " + s, "Previous", "Done"], R.map(function (r) { var n = r[0]; return [n, f.D[n] === Infinity ? "∞" : f.D[n], f.prev[n] || (n === s ? "(source)" : "?"), f.done[n] ? "yes" : ""]; }), { hi: function (k) { return R[k][0] === f.cur; } }));
rt.innerHTML = "";
if (!f.fin) return;
var rows = [];
var ifc = function (r, net) { var l = L.filter(function (x) { return x.up && x.net === net && (x.a === r || x.b === r); })[0]; if (l) return l.cost; var n = lans.filter(function (x) { return x[0] === r && x[1] === net; })[0]; return n ? n[2] : null; };
var nets = L.map(function (l) { return l.net; }).concat(lans.map(function (l) { return l[1]; }));
nets.filter(function (n, k) { return nets.indexOf(n) === k; }).forEach(function (n) {
if (ifc(s, n) != null) { rows.push(["C " + n, "connected", "", ""]); return; }
var best = null;
R.forEach(function (r) { var c = ifc(r[0], n); if (c == null || f.D[r[0]] === Infinity) return; var tot = f.D[r[0]] + c; if (!best || tot < best[0]) best = [tot, r[0]]; });
if (!best) { rows.push(["  " + n, "no route", "", ""]); return; }
var nh = first(f.prev, s, best[1]) || best[1];
rows.push(["O " + n, "[110/" + best[0] + "]", "via " + nh, "path cost to " + best[1] + " + its interface cost"]);
});
rt.append(LT.table(["Route on " + s, "[AD/cost]", "Next hop", "How"], rows, { caption: "Routes " + s + " installs" }));
} });
L.forEach(function (l) {
var c = LT.select([["64", "64 (serial 1.544 Mb/s)"], ["10", "10 (Ethernet 10 Mb/s)"], ["1", "1 (FastEthernet or faster)"], ["100", "100 (1 Mb/s)"]], l.cost, function () { l.cost = +c.value; build(); }, "cost");
var u = h("input", { type: "checkbox" }); u.checked = true; u.addEventListener("change", function () { l.up = u.checked; build(); });
ctl.appendChild(h("tr", h("td", l.a + " to " + l.b + " (" + l.net + ")"), h("td", c), h("td", h("label", u, " up"))));
});
el.append(LT.row(LT.field("Run SPF on", src)), pl.el, view, ex, tab, rt,
h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("thead", h("tr", h("th", "Link"), h("th", "Cost = 100 Mb/s ÷ bandwidth"), h("th", "State"))), h("tbody", ctl))));
build();
});
/* ---------- EIGRP metric calculator ---------- */
LT.register("eigrp", function (el, cfg) {
var TY = { "Serial T1": [1544, 20000], FastEthernet: [100000, 100], Ethernet: [10000, 1000], Gigabit: [1000000, 10] };
var paths = (cfg.paths || [["Path A", ["Serial T1", "FastEthernet"]], ["Path B", ["FastEthernet", "FastEthernet", "FastEthernet"]]]).map(function (p) { return { name: p[0], links: p[1].map(function (t) { return { t: t, bw: TY[t][0], dl: TY[t][1] }; }) }; });
var box = h("div"), res = h("div");
function metric(p) {
var minbw = Math.min.apply(null, p.links.map(function (l) { return l.bw; })), sd = p.links.reduce(function (s, l) { return s + l.dl; }, 0);
var a = Math.floor(1e7 / minbw), b = Math.floor(sd / 10);
return { minbw: minbw, sd: sd, a: a, b: b, m: 256 * (a + b), ospf: p.links.reduce(function (s, l) { return s + Math.max(1, Math.floor(1e8 / (l.bw * 1000))); }, 0) };
}
function edit() {
box.innerHTML = "";
paths.forEach(function (p) {
var tb = h("tbody");
p.links.forEach(function (l, i) {
var t = LT.select(Object.keys(TY).concat(["Custom"]), l.t, function () { l.t = t.value; if (TY[l.t]) { l.bw = TY[l.t][0]; l.dl = TY[l.t][1]; } edit(); }, "type");
var bw = LT.input(l.bw, { type: "number", min: 1, label: "bandwidth" }), dl = LT.input(l.dl, { type: "number", min: 0, label: "delay" });
bw.addEventListener("input", function () { l.bw = +bw.value; l.t = "Custom"; run(); }); dl.addEventListener("input", function () { l.dl = +dl.value; l.t = "Custom"; run(); });
tb.appendChild(h("tr", h("td", "Link " + (i + 1)), h("td", t), h("td", bw), h("td", dl), h("td", p.links.length > 1 ? LT.btn("Remove", function () { p.links.splice(i, 1); edit(); }, "ghost") : "")));
});
box.append(h("h4", p.name), h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("thead", h("tr", ["", "Type", "Bandwidth (kb/s)", "Delay (µs)", ""].map(function (x) { return h("th", x); }))), tb)),
LT.btn("Add a link", function () { p.links.push({ t: "FastEthernet", bw: 100000, dl: 100 }); edit(); }, "ghost"));
});
run();
}
function run() {
res.innerHTML = "";
if (paths.some(function (p) { return p.links.some(function (l) { return !(l.bw > 0) || !(l.dl >= 0); }); })) { res.append(h("p.lt-errmsg", "Every bandwidth must be above 0 and every delay 0 or more.")); return; }
var ms = paths.map(metric), win = ms[0].m <= (ms[1] ? ms[1].m : Infinity) ? 0 : 1;
res.append(h("div.lt-out", ms.map(function (m, i) { return paths[i].name + ": slowest link " + m.minbw + " kb/s, total delay " + m.sd + " µs\n  256 × (10,000,000 ÷ " + m.minbw + " + " + m.sd + " ÷ 10) = 256 × (" + m.a + " + " + m.b + ") = " + m.m; }).join("\n\n")));
if (ms.length > 1) res.append(h("div.lt-explain", { html: "<b>" + paths[win].name + " wins</b> with the lower metric (" + ms[win].m + "). For comparison, OSPF costs: " + ms.map(function (m, i) { return paths[i].name + " " + m.ospf; }).join(", ") + "." }));
}
el.append(box, res, LT.note("With the default K values EIGRP uses only the slowest bandwidth on the path and the sum of the delays. Divisions are rounded down. The route shows as <code>D ... [90/metric]</code>."));
edit();
});
/* ---------- router boot sequence ---------- */
LT.register("boot", function (el, cfg) {
var ios = LT.select([["yes", "IOS image in flash"], ["no", "flash is empty"]], cfg.ios || "yes", build, "Flash");
var nv = LT.select([["yes", "startup-config saved"], ["no", "NVRAM empty"]], cfg.nvram || "yes", build, "NVRAM");
var reg = LT.select([["0x2102", "0x2102 (normal)"], ["0x2142", "0x2142 (ignore NVRAM)"], ["0x2100", "0x2100 (stay in ROMmon)"]], cfg.reg || "0x2102", build, "Config register");
var fr = [], view = h("div"), ex = h("div.lt-explain"), con = LT.out();
function build() {
fr = [];
var add = function (mem, say, line0) { fr.push({ mem: mem, say: say, line: line0 }); };
add("ROM", "Power on. The POST in ROM tests the CPU, memory and interfaces.", "System Bootstrap, Version 12.1(3r)T2, RELEASE SOFTWARE (fc1)");
add("ROM", "The bootstrap program in ROM starts and reads the configuration register, " + reg.value + ".", "");
if (reg.value === "0x2100") add("ROM", "The boot field (last digit) is 0, so the router stops in ROM monitor. Type confreg 0x2102 and reset to boot normally.", "rommon 1 >");
else {
add("Flash", "It looks for an IOS image. With no boot system command it loads the first image in flash.", ios.value === "yes" ? 'Reading "flash:pt1000-i-mz.122-28.bin" ... OK' : "boot of \"flash:\" failed: File not found");
if (ios.value === "no") add("ROM", "There is no valid image, so the router drops into ROMmon. Restore the IOS from a TFTP server with tftpdnld (next tab).", "rommon 1 >");
else {
add("RAM", "The IOS image is decompressed into RAM and runs from there.", "Cisco IOS Software ... Version 12.2(28)");
if (reg.value === "0x2142") add("NVRAM", "Bit 6 of the register is set (0x2142), so IOS ignores the startup-config. This is how a lost password is recovered.", "Would you like to enter the initial configuration dialog? [yes/no]:");
else if (nv.value === "no") add("NVRAM", "NVRAM has no startup-config, so IOS starts the setup dialog. Answer no to get a blank configuration.", "Would you like to enter the initial configuration dialog? [yes/no]:");
else add("NVRAM", "IOS copies startup-config from NVRAM into RAM, where it becomes the running-config.", "Press RETURN to get started!");
add("RAM", "The router is up. Changes go into the running-config in RAM; copy running-config startup-config saves them in NVRAM.", nv.value === "yes" && reg.value === "0x2102" ? "Router0>" : "Router>");
}
}
pl.reset(fr.length); pl.set(0);
}
var MEM = [["ROM", "POST, bootstrap, ROMmon"], ["Flash", ios.value === "yes" ? "IOS image (.bin)" : "IOS image"], ["NVRAM", "startup-config"], ["RAM", "running IOS, running-config, tables"]];
var pl = LT.player({ frames: 1, ms: 1200, render: function (i) {
var f = fr[i]; if (!f) return;
var svg = svgBox(600, 110, "router memory");
MEM.forEach(function (m, k) {
var x = 80 + k * 147, cont = m[0] === "Flash" ? (ios.value === "yes" ? "IOS image (.bin)" : "(empty)") : m[0] === "NVRAM" ? (nv.value === "yes" ? "startup-config" : "(empty)") : m[1];
node(svg, x, 55, 132, 62, m[0], f.mem === m[0] ? "on" : "", cont);
});
view.innerHTML = ""; view.appendChild(svg); ex.textContent = f.say;
con.textContent = fr.slice(0, i + 1).map(function (x) { return x.line; }).filter(Boolean).join("\n");
} });
el.append(LT.row(LT.field("Flash", ios), LT.field("NVRAM", nv), LT.field("Config register", reg)), pl.el, view, ex, con);
build();
});
/* ---------- copy commands, TFTP and ROMmon recovery ---------- */
LT.register("tftp", function (el, cfg) {
var LOC = [["running-config", "RAM"], ["startup-config", "NVRAM"], ["flash:", "flash"], ["tftp:", "TFTP server"]];
var a = LT.select(LOC.map(function (x) { return x[0]; }), "flash:", show, "Source"), b = LT.select(LOC.map(function (x) { return x[0]; }), "tftp:", show, "Destination");
var cmd = h("div.lt-explain");
var W = { "running-config>startup-config": "Saves the settings you typed into NVRAM, so they survive a reload.",
"startup-config>running-config": "Merges the saved settings into the running ones (it does not erase lines first).",
"running-config>tftp:": "Backs up the current settings to the TFTP server as a text file.",
"startup-config>tftp:": "Backs up the saved settings to the TFTP server.",
"tftp:>running-config": "Loads a settings file from the server and merges it into the running settings.",
"tftp:>startup-config": "Replaces the saved settings with a file from the server; it is used at the next reload.",
"flash:>tftp:": "Backs up the IOS image (or another file in flash) to the TFTP server. This is Task 1.",
"tftp:>flash:": "Copies an IOS image from the server into flash: a restore or an upgrade while IOS is still running.",
"running-config>flash:": "Saves a copy of the settings as a file in flash.", "startup-config>flash:": "Saves a copy of the saved settings as a file in flash.",
"flash:>running-config": "Merges a settings file kept in flash into the running settings (not an IOS image!).", "flash:>startup-config": "Makes a settings file in flash the saved configuration." };
function show() {
var k = a.value + ">" + b.value;
if (a.value === b.value) { cmd.innerHTML = '<b class="lt-badc">Source and destination are the same.</b>'; return; }
if (a.value === "tftp:" && b.value === "tftp:") return;
cmd.innerHTML = "<code>Router#copy " + a.value + " " + b.value + "</code><br>" + (W[k] || "") + (/tftp/.test(k) ? " IOS then asks for the server address and the file names." : "");
}
var f = {}, err = h("div"), out = LT.out(), V = cfg.rommon || { IP_ADDRESS: "10.0.0.10", IP_SUBNET_MASK: "255.0.0.0", DEFAULT_GATEWAY: "10.0.0.1", TFTP_SERVER: "10.0.0.1", TFTP_FILE: "nadeem" };
var files = cfg.files || [["nadeem", 5571584]];
var form = h("div.lt-row");
Object.keys(V).forEach(function (k) { var i = LT.input(V[k], { size: 14, label: k }); i.addEventListener("input", check); f[k] = i; form.appendChild(LT.field(k, i)); });
var timer = null;
function check() {
if (timer) { clearInterval(timer); timer = null; }
var p = [], ip = p4(f.IP_ADDRESS.value), m = pmask(f.IP_SUBNET_MASK.value), gw = p4(f.DEFAULT_GATEWAY.value), sv = p4(f.TFTP_SERVER.value), fn = f.TFTP_FILE.value.trim();
if (ip == null) p.push("IP_ADDRESS is not a valid address.");
if (m < 1 || m > 30) p.push("IP_SUBNET_MASK is not a valid mask.");
if (sv == null) p.push("TFTP_SERVER is not a valid address.");
if (gw == null) p.push("DEFAULT_GATEWAY is not a valid address (tftpdnld wants one even on one LAN).");
if (!p.length) {
if (ip === sv) p.push("The router cannot have the same address as the server.");
else if (!inNet(ip, sv, m) && !inNet(gw, ip, m)) p.push("The server is in another network and the gateway is not in the router's network, so the router cannot reach it.");
if (!inNet(ip, sv, m) && inNet(gw, ip, m)) p.push("Note: the server is in another network, so the request goes through the gateway " + s4(gw) + ".");
}
var fileOk = files.filter(function (x) { return x[0] === fn; })[0];
if (!fn) p.push("TFTP_FILE is empty.");
else if (!fileOk) p.push("The server has no file called " + fn + ". Names are case sensitive; the server holds: " + files.map(function (x) { return x[0]; }).join(", ") + ".");
var hard = p.filter(function (x) { return !/^Note/.test(x); });
err.innerHTML = p.map(function (x) { return '<p class="' + (/^Note/.test(x) ? "lt-note" : "lt-errmsg") + '">' + LT.esc(x) + "</p>"; }).join("");
return hard.length ? null : fileOk;
}
function run() {
var fo = check(); if (!fo) { out.textContent = "rommon 6 > tftpdnld\n(missing or wrong variables: fix them first)"; return; }
var blocks = Math.ceil(fo[1] / 512), n = 0;
out.textContent = "rommon 6 > tftpdnld\n" + Object.keys(f).map(function (k) { return "  " + k + ": " + f[k].value.trim(); }).join("\n") + "\nDo you wish to continue? y/n:  [n]:  y\nReceiving " + fo[0] + " from " + f.TFTP_SERVER.value.trim() + " ";
var base = out.textContent;
timer = setInterval(function () {
n += 5; out.textContent = base + "!".repeat(Math.min(n, 50));
if (n >= 50) { clearInterval(timer); timer = null; out.textContent += "\nFile reception completed. (" + fo[1] + " bytes in " + blocks + " TFTP blocks of 512 bytes)\nCopying file " + fo[0] + " to flash.\nrommon 7 > reset"; }
}, 120);
}
el.append(h("h4", "Build a copy command"), LT.row(LT.field("copy", a), LT.field("to", b)), cmd,
h("h4", "Restore from ROMmon"), LT.note("Set the variables as you would at the rommon prompt, then run tftpdnld. Names are upper case and have no spaces around ="), form, err, LT.row(LT.btn("tftpdnld", run, "primary")), out);
show(); check();
});
/* ---------- frame relay: DLCI mapping and a packet walk ---------- */
LT.register("framerelay", function (el, cfg) {
var spokes = cfg.spokes || [["R1", "10.0.0.0/8", "Serial0", 101, "50.0.0.1/8", "50.0.0.2"], ["R2", "20.0.0.0/8", "Serial1", 101, "60.0.0.1/8", "60.0.0.2"], ["R3", "30.0.0.0/8", "Serial2", 101, "70.0.0.1/8", "70.0.0.2"]];
var hub = cfg.hub || { n: "R4", lan: "40.0.0.0/8", port: "Serial3", subs: [[102, "70.0.0.2/8"], [103, "60.0.0.2/8"], [104, "50.0.0.2/8"]], routes: [["10.0.0.0/8", "50.0.0.1"], ["20.0.0.0/8", "60.0.0.1"], ["30.0.0.0/8", "70.0.0.1"]] };
var map = (cfg.map || [["Serial0", 101, "Serial3", 104], ["Serial1", 101, "Serial3", 103], ["Serial2", 101, "Serial3", 102]]).map(function (m) { return m.slice(); });
var RT = {};
spokes.forEach(function (s) { RT[s[0]] = { n: s[0], lan: cidr(s[1]), port: s[2], subs: [{ dlci: s[3], net: cidr(s[4]) }], def: p4(s[5]) }; });
RT[hub.n] = { n: hub.n, lan: cidr(hub.lan), port: hub.port, subs: hub.subs.map(function (x) { return { dlci: x[0], net: cidr(x[1]) }; }), routes: hub.routes.map(function (r) { return { net: cidr(r[0]), nh: p4(r[1]) }; }) };
var names = Object.keys(RT);
var from = LT.select(names, names[0], null, "From LAN of"), to = LT.select(names, names[2] || names[1], null, "To LAN of");
var ctl = h("div"), view = h("div"), res = h("div");
function owner(port) { return names.filter(function (n) { return RT[n].port === port; })[0]; }
function route(r, dst) { // -> sub or "local" or null
if (inNet(dst, r.lan.ip, r.lan.len)) return "local";
if (r.def != null) return r.subs[0];
var rr = r.routes.filter(function (x) { return inNet(dst, x.net.ip, x.net.len); })[0];
if (!rr) return null;
return r.subs.filter(function (s) { return inNet(rr.nh, s.net.ip, s.net.len); })[0] || null;
}
function trip(src, dst, rows) {
var r = RT[src], ip = RT[dst].lan.ip + 1;
for (var g = 0; g < 6; g++) {
var out = route(r, ip);
if (out === "local") { rows.push([r.n, "", "delivers the packet on its LAN " + s4(r.lan.ip) + "/" + r.lan.len]); return true; }
if (!out) { rows.push([r.n, "", "has no route to " + s4(ip) + ": dropped"]); return false; }
rows.push([r.n + " " + r.port.replace("Serial", "S") + "." + out.dlci, String(out.dlci), "sends the frame on the subinterface with DLCI " + out.dlci]);
var m = map.filter(function (x) { return (x[0] === r.port && +x[1] === out.dlci) || (x[2] === r.port && +x[3] === out.dlci); })[0];
if (!m) { rows.push(["Cloud", String(out.dlci), "no PVC for " + r.port + " DLCI " + out.dlci + ": the provider drops the frame"]); return false; }
var op = m[0] === r.port && +m[1] === out.dlci ? m[2] : m[0], od = m[0] === r.port && +m[1] === out.dlci ? +m[3] : +m[1];
var nr = RT[owner(op)];
rows.push(["Cloud", out.dlci + " → " + od, "the switch swaps DLCI " + out.dlci + " on " + r.port + " for DLCI " + od + " on " + op]);
if (!nr) { rows.push(["Cloud", String(od), op + " has no router attached"]); return false; }
var sub = nr.subs.filter(function (s) { return s.dlci === od; })[0];
if (!sub) { rows.push([nr.n, String(od), "has no subinterface with DLCI " + od + ", so the frame is dropped"]); return false; }
rows.push([nr.n + " " + nr.port.replace("Serial", "S") + "." + od, String(od), "receives it on the subinterface for " + s4(sub.net.ip) + "/" + sub.net.len]);
r = nr;
}
rows.push(["", "", "loop: stopped"]); return false;
}
function send() {
if (from.value === to.value) { res.innerHTML = ""; res.append(LT.note("Pick two different routers.")); return; }
var a = [], b = [], ok1 = trip(from.value, to.value, a), ok2 = ok1 && trip(to.value, from.value, b);
res.innerHTML = "";
res.append(h("div.lt-explain", { html: ok1 && ok2 ? '<b class="lt-good">Ping works.</b> The DLCI changes at the cloud: each number only means something on its own line.' : '<b class="lt-badc">Ping fails.</b> ' + (ok1 ? "The request arrives but the reply is lost: check the reverse path." : "The request is lost.") }));
res.append(LT.table(["Where", "DLCI", "What happens"], a, { caption: "Request " + from.value + " → " + to.value }));
if (ok1) res.append(LT.table(["Where", "DLCI", "What happens"], b, { caption: "Reply " + to.value + " → " + from.value }));
res.append(h("div.lt-out", hub.n + "#show frame-relay map\n" + RT[hub.n].subs.map(function (s) { return (hub.ifc || "Serial0/2/0") + "." + s.dlci + " (up): point-to-point dlci, dlci " + s.dlci + "(0x" + s.dlci.toString(16).toUpperCase() + "), broadcast, status " + (map.some(function (m) { return (m[0] === hub.port && +m[1] === s.dlci) || (m[2] === hub.port && +m[3] === s.dlci); }) ? "defined, active" : "deleted"); }).join("\n")));
}
function controls() {
ctl.innerHTML = "";
var ports = names.map(function (n) { return RT[n].port; });
var rows = map.map(function (m) {
var c = [0, 1, 2, 3].map(function (k) {
var e = k % 2 ? LT.input(m[k], { type: "number", min: 16, max: 1007, label: "DLCI" }) : LT.select(ports, m[k], null, "port");
e.addEventListener(k % 2 ? "input" : "change", function () { m[k] = k % 2 ? +e.value : e.value; draw(); });
return h("td", e);
});
return h("tr", c);
});
ctl.append(h("div.lt-tw", h("table.lt-tbl.ln-tbl", h("caption", "Frame relay switching in the cloud"), h("thead", h("tr", ["Port", "DLCI", "joins port", "DLCI"].map(function (x) { return h("th", x); }))), h("tbody", rows))));
}
function draw() {
var svg = svgBox(600, 270, "frame relay"), cx = 300, cy = 135, sp = names.filter(function (n) { return n !== hub.n; });
svg.appendChild(S("ellipse", { cx: cx, cy: cy, rx: 80, ry: 50, class: "lt-node" })); txt(svg, cx, cy + 4, "Frame relay cloud");
var hx = 520; line(svg, cx + 80, cy, hx - 45, cy); node(svg, hx, cy, 90, 40, hub.n + " (hub)", "on", RT[hub.n].port);
RT[hub.n].subs.forEach(function (s, k) { txt(svg, cx + 92, cy - 22 + k * 14, "." + s.dlci + " DLCI " + s.dlci, "ln-s", "start"); });
sp.forEach(function (n, k) {
var y = 45 + k * 90; line(svg, 125, y, cx - 70, cy + (k - 1) * 30); node(svg, 80, y, 90, 40, n, "", RT[n].port);
txt(svg, 130, y - 6 + (k === 1 ? -8 : 0), "DLCI " + RT[n].subs[0].dlci, "ln-s", "start");
});
view.innerHTML = ""; view.appendChild(svg);
}
el.append(view, LT.row(LT.field("From the LAN of", from), LT.field("To the LAN of", to), LT.btn("Ping", send, "primary")), res, ctl, LT.note("Change a DLCI in the cloud table and ping again to see where the frame gets lost."));
controls(); draw(); send();
});
/* ---------- ACL evaluator ---------- */
var PORTS = { www: 80, http: 80, https: 443, telnet: 23, ftp: 21, "ftp-data": 20, smtp: 25, domain: 53, ssh: 22, pop3: 110, tftp: 69, snmp: 161, bootps: 67, bootpc: 68 };
var ICMP = { "echo-reply": 0, unreachable: 3, echo: 8, "time-exceeded": 11 };
function parseAcl(text) {
var lists = {}, errs = [], named = null, applied = [];
function addr(t, i, needW) {
if (t[i] === "any") return [{ a: 0, w: 0xFFFFFFFF, s: "any" }, i + 1];
if (t[i] === "host") { var x = p4(t[i + 1]); if (x == null) throw "bad host address"; return [{ a: x, w: 0, s: "host " + t[i + 1] }, i + 2]; }
var a = p4(t[i]); if (a == null) throw "expected an address, any or host, found '" + (t[i] || "end of line") + "'";
var w = p4(t[i + 1]);
if (w == null) { if (needW) throw "an extended ACL needs a wildcard after " + t[i]; return [{ a: a, w: 0, s: t[i] }, i + 1]; }
return [{ a: a, w: w, s: t[i] + " " + t[i + 1] }, i + 2];
}
function port(t, i) {
var op = t[i]; if (!/^(eq|neq|gt|lt|range)$/.test(op || "")) return [null, i];
var v = function (x) { var n = PORTS[x] != null ? PORTS[x] : +x; if (!(n >= 0 && n <= 65535)) throw "unknown port " + x; return n; };
if (op === "range") return [{ op: op, a: v(t[i + 1]), b: v(t[i + 2]) }, i + 3];
return [{ op: op, a: v(t[i + 1]) }, i + 2];
}
text.split("\n").forEach(function (raw, ln) {
var line0 = raw.replace(/^\s*\S+\([^)]*\)#\s*/, "").replace(/!.*$/, "").trim(); if (!line0) return;
var t = line0.split(/\s+/), id, type, i;
try {
if (t[0] === "ip" && t[1] === "access-list") { named = t[3]; lists[named] = lists[named] || { type: t[2], lines: [] }; if (!/^(standard|extended)$/.test(t[2])) throw "say standard or extended"; return; }
if (t[0] === "ip" && t[1] === "access-group") { applied.push(t[2] + " " + t[3]); return; }
if (/^(interface|line|exit|end|ip|access-class|transport|password|login)$/.test(t[0])) { named = t[0] === "ip" ? named : null; if (t[0] === "access-class") applied.push(t[1] + " " + t[2] + " (vty)"); return; }
if (t[0] === "access-list") { id = t[1]; var n = +id; type = (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999) ? "standard" : (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699) ? "extended" : null; if (!type) throw "numbers 1 to 99 are standard and 100 to 199 extended"; lists[id] = lists[id] || { type: type, lines: [] }; i = 2; }
else if (named && /^(\d+|permit|deny|remark)$/.test(t[0])) { id = named; type = lists[id].type; i = /^\d+$/.test(t[0]) ? 1 : 0; }
else throw "not an ACL line";
if (t[i] === "remark") return;
var act = t[i]; if (!/^(permit|deny)$/.test(act)) throw "expected permit or deny";
var L = { act: act, text: line0 }; i++;
if (type === "standard") { var r = addr(t, i, false); L.src = r[0]; i = r[1]; L.proto = "ip"; }
else {
L.proto = t[i++]; if (!/^(ip|tcp|udp|icmp)$/.test(L.proto || "")) throw "protocol must be ip, tcp, udp or icmp";
var r1 = addr(t, i, true); L.src = r1[0]; i = r1[1];
var p1 = port(t, i); L.sport = p1[0]; i = p1[1];
var r2 = addr(t, i, true); L.dst = r2[0]; i = r2[1];
var p2 = port(t, i); L.dport = p2[0]; i = p2[1];
if (L.proto === "icmp" && t[i] && ICMP[t[i]] != null) { L.icmp = ICMP[t[i]]; L.icmpName = t[i]; i++; }
}
if (t[i] && t[i] !== "log") throw "did not understand '" + t.slice(i).join(" ") + "'";
lists[id].lines.push(L);
} catch (e) { errs.push("Line " + (ln + 1) + ": " + e); }
});
return { lists: lists, errs: errs, applied: applied };
}
function am(ip, x) { return (((ip ^ x.a) & ~x.w) >>> 0) === 0; }
function pm(p, v) { if (!p) return true; if (v == null) return false; return p.op === "eq" ? v === p.a : p.op === "neq" ? v !== p.a : p.op === "gt" ? v > p.a : p.op === "lt" ? v < p.a : v >= p.a && v <= p.b; }
function aclCheck(L, std, k) { // k = {proto, src, dst, port, icmp}
var c = { proto: L.proto === "ip" || L.proto === k.proto, src: am(k.src, L.src) };
if (!std) { c.dst = am(k.dst, L.dst); c.port = L.proto === "icmp" ? (L.icmp == null || L.icmp === k.icmp) : pm(L.dport, k.port) && pm(L.sport, k.sport); }
c.all = c.proto && c.src && (std || (c.dst && c.port));
return c;
}
LT.register("acl", function (el, cfg) {
var ta = h("textarea.lt-mono", { rows: 6, "aria-label": "ACL" }); ta.value = (cfg.acl || ["access-list 10 deny 192.168.10.0 0.0.0.255", "access-list 10 permit any"]).join("\n");
var lsel = LT.select([], "", run0, "List"), err = h("div"), out = h("div"), all = h("div");
var pr = LT.select(["tcp", "udp", "icmp"], "icmp", run0, "Protocol"), sa = LT.input("", { size: 15, label: "Source" }), da = LT.input("", { size: 15, label: "Destination" }), po = LT.input("", { size: 10, label: "Port or ICMP type" });
var T = cfg.tests || [];
function setTest(t) { pr.value = t[0]; sa.value = t[1]; da.value = t[2]; po.value = t[3] || ""; run0(); }
function pkt() {
var k = { proto: pr.value, src: p4(sa.value), dst: p4(da.value) }, v = po.value.trim();
if (k.src == null || k.dst == null) return null;
if (k.proto === "icmp") k.icmp = v === "" ? 8 : ICMP[v] != null ? ICMP[v] : +v; else k.port = v === "" ? 80 : PORTS[v] != null ? PORTS[v] : +v;
return k;
}
function lists() {
var P = parseAcl(ta.value), ids = Object.keys(P.lists), cur = lsel.value;
lsel.innerHTML = ""; ids.forEach(function (i) { lsel.appendChild(h("option", { value: i }, (P.lists[i].type === "standard" ? "Standard " : "Extended ") + i)); });
lsel.value = ids.indexOf(cur) >= 0 ? cur : ids[0] || "";
return P;
}
function run0() {
var P = lists(), L = P.lists[lsel.value];
err.innerHTML = P.errs.map(function (e) { return '<p class="lt-errmsg">' + LT.esc(e) + "</p>"; }).join("");
out.innerHTML = ""; all.innerHTML = "";
if (!L) { out.append(LT.note("Type at least one access-list line.")); return; }
var k = pkt(); if (!k) { out.append(LT.note("Type the source and destination addresses of a test packet.")); return; }
var std = L.type === "standard", hit = -1, rows = L.lines.map(function (ln, i) {
var c = aclCheck(ln, std, k), y = function (b) { return b ? '<span class="lt-good">✔</span>' : '<span class="lt-badc">✘</span>'; };
if (hit < 0 && c.all) hit = i;
return [(i + 1) * 10 + " " + LT.esc(ln.text.replace(/^access-list \d+ /, "")), std ? "" : y(c.proto), y(c.src), std ? "" : y(c.dst), std ? "" : y(c.port), hit === i ? "<b>" + ln.act.toUpperCase() + " (first match)</b>" : hit >= 0 && i > hit ? "not checked" : "no match, go on"];
});
rows.push(["(implicit) deny any", "", "", "", "", hit < 0 ? "<b>DENY (nothing matched)</b>" : "not checked"]);
out.append(LT.table(["Line", "Proto", "Source", "Dest", "Port/type", "Result"], rows, { hi: function (i) { return i === (hit < 0 ? rows.length - 1 : hit); } }));
var act = hit < 0 ? "deny" : L.lines[hit].act;
out.append(h("div.lt-explain", { html: (act === "permit" ? '<b class="lt-good">Permitted.</b>' : '<b class="lt-badc">Denied.</b>') + (std ? " A standard ACL looks only at the source address." : "") + (hit < 0 ? " No line matched, so the hidden deny at the end dropped it." : " The router stops at the first line that matches.") }));
if (T.length) {
all.append(LT.table(["Test packet", "Result"], T.map(function (t) {
var kk = { proto: t[0], src: p4(t[1]), dst: p4(t[2]) }; if (t[0] === "icmp") kk.icmp = ICMP[t[3] || "echo"]; else kk.port = PORTS[t[3]] != null ? PORTS[t[3]] : +t[3];
var hh = -1; L.lines.forEach(function (ln, i) { if (hh < 0 && aclCheck(ln, std, kk).all) hh = i; });
var a = hh < 0 ? "deny (implicit)" : L.lines[hh].act + " (line " + (hh + 1) * 10 + ")";
return [t[4] || t.slice(0, 4).join(" "), /^permit/.test(a) ? '<span class="lt-good">' + a + "</span>" : '<span class="lt-badc">' + a + "</span>"];
}), { caption: "The lab's test packets against list " + lsel.value }));
}
if (P.applied.length) all.append(LT.note("Applied: " + P.applied.map(LT.esc).join("; ") + ". An ACL does nothing until it is applied."));
}
[ta, sa, da, po].forEach(function (x) { x.addEventListener("input", run0); });
el.append(LT.field("Access list (edit it)", ta), err, LT.row(LT.field("List to test", lsel)),
LT.row(LT.field("Protocol", pr), LT.field("Source IP", sa), LT.field("Destination IP", da), LT.field("Port or ICMP type", po, "80, https, echo...")),
T.length ? h("div.lt-acts", T.map(function (t) { return LT.btn(t[4] || t[1], function () { setTest(t); }, "ghost"); })) : null, out, all);
if (T.length) setTest(T[0]); else { sa.value = "192.168.10.5"; da.value = "192.169.10.10"; run0(); }
});
/* ---------- wildcard masks ---------- */
LT.register("wildcard", function (el, cfg) {
var ad = LT.input(cfg.addr || "192.168.10.0", { size: 15, label: "Address" }), wc = LT.input(cfg.wild || "0.0.0.255", { size: 15, label: "Wildcard" });
var test = LT.input(cfg.test || "192.168.10.77", { size: 15, label: "Test address" }), mask = LT.input(cfg.mask || "255.255.255.0", { size: 15, label: "Subnet mask" });
var err = LT.err(), out = h("div"), conv = h("div.lt-explain");
var run = safe(function () {
out.innerHTML = "";
var a = p4(ad.value), w = p4(wc.value), t = p4(test.value);
if (a == null || w == null) { err.textContent = "Type the address and the wildcard as four numbers."; return; }
var ones = 0, cont = plen((~w) >>> 0) >= 0; for (var i = 0; i < 32; i++) if ((w >>> i) & 1) ones++;
var lo = band(a, ~w >>> 0), hi = (lo | w) >>> 0;
var row = function (n, care) { var s = ""; for (var j = 0; j < 32; j++) { if (j && j % 8 === 0) s += '<span class="d">.</span>'; var b = (n >>> (31 - j)) & 1, any = (w >>> (31 - j)) & 1; s += '<span class="' + (any ? "x" : "n") + '">' + (care === "w" ? b : any ? "x" : b) + "</span>"; } return s; };
out.append(h("div.lt-out.ln-bits", { html: "Address  " + row(a) + "<br>Wildcard " + row(w, "w") + (t != null ? "<br>Test     " + row(t) : "") }));
out.append(LT.stats([["Addresses matched", Math.pow(2, ones).toLocaleString("en")], ["Range", cont ? s4(lo) + " to " + s4(hi) : "not one block (the 1 bits are not all at the end)"]]));
if (t != null) out.append(h("p", { html: am(t, { a: a, w: w }) ? '<b class="lt-good">' + s4(t) + " matches</b>: every bit where the wildcard is 0 is the same." : '<b class="lt-badc">' + s4(t) + " does not match</b>: at least one bit where the wildcard is 0 is different." }));
if (band(a, w) !== 0) out.append(LT.note("Bits where the wildcard is 1 are ignored, so IOS stores the address as " + s4(lo) + "."));
var m = pmask(mask.value);
conv.innerHTML = m < 0 ? "Type a subnet mask to convert it." : "Mask " + s4(mk(m)) + " (/" + m + ") → wildcard <b>" + s4(~mk(m) >>> 0) + "</b> (255 minus each number)." + (cfg.ospf ? " In OSPF: <code>network " + s4(band(a, mk(m))) + " " + s4(~mk(m) >>> 0) + " area " + cfg.ospf + "</code>" : "");
}, err);
[ad, wc, test, mask].forEach(function (x) { x.addEventListener("input", run); });
var pre = (cfg.presets || [["One /24", "192.168.10.0", "0.0.0.255"], ["One host", "192.169.10.10", "0.0.0.0"], ["Class A", "10.0.0.0", "0.255.255.255"], ["Any", "0.0.0.0", "255.255.255.255"]]).map(function (p) { return LT.btn(p[0], function () { ad.value = p[1]; wc.value = p[2]; run(); }, "ghost"); });
el.append(LT.row(LT.field("Address", ad), LT.field("Wildcard mask", wc), LT.field("Test an address", test)), h("div.lt-acts", pre), err, out,
LT.note('A <span class="lt-good">0</span> bit in the wildcard means "must match", a 1 bit means "any value". <code>host A</code> is A 0.0.0.0, and <code>any</code> is 0.0.0.0 255.255.255.255.'),
LT.row(LT.field("Convert a subnet mask", mask)), conv);
run();
});
/* ---------- NAT and PAT ---------- */
LT.register("nat", function (el, cfg) {
var hosts = cfg.hosts || [["PC1", "192.168.10.10"], ["PC3", "192.168.30.10"], ["PC2", "192.168.20.10"], ["Laptop (not in the ACL)", "192.168.40.10"]];
var permit = (cfg.acl || ["192.168.10.0/24", "192.168.20.0/24", "192.168.30.0/24"]).map(cidr);
var statics = (cfg.statics || [["192.168.20.254", "209.165.202.130", "local.pka"]]).map(function (s) { return { l: p4(s[0]), g: p4(s[1]), n: s[2] }; });
var server = cfg.server || ["cisco.pka", "209.165.201.30"], outside = cfg.outside || ["PC4 (outside)", "209.165.201.14"];
var mode = LT.select([["pat", "PAT (overload)"], ["dyn", "Dynamic pool, no overload"], ["static", "Static only"]], cfg.mode || "pat", function () { clear(); }, "Mode");
var p1 = LT.input(cfg.pool ? cfg.pool[0] : "209.165.202.129", { size: 15, label: "Pool start" }), p2 = LT.input(cfg.pool ? cfg.pool[1] : "209.165.202.129", { size: 15, label: "Pool end" });
var who = LT.select(hosts.map(function (x, i) { return [i, x[0] + " " + x[1]]; }).concat([["out", outside[0] + " → " + statics.map(function (s) { return s.n; }).join("")]]), 0, null, "Sender");
var tr = [], id = cfg.id || 1131, last = null, err = LT.err(), tbl = LT.out(), stat = h("div"), walk = h("div"), ex = h("div.lt-explain");
function clear() { tr = []; last = null; draw(); }
function pool() { var a = p4(p1.value), b = p4(p2.value); if (a == null || b == null || b < a) throw new Error("the pool needs a start and an end address, start first"); var l = []; for (var x = a; x <= b && l.length < 64; x++) l.push(x); return l; }
function send() {
err.textContent = "";
try { var P = pool(); } catch (e) { err.textContent = "Check the pool: " + e.message + "."; return; }
var w = who.value, steps = [], ok = true, note;
if (w === "out") {
var st = statics[0];
steps.push(["ISP side → R2 outside", outside[1], s4(st.g)]);
if (!st) { steps.push(["R2", "", "dropped"]); ok = false; note = "No static mapping."; }
else { steps.push(["R2 inside → server", outside[1], s4(st.l)]); steps.push(["Reply arrives at R2 inside", s4(st.l), outside[1]]); steps.push(["R2 outside → ISP", s4(st.g), outside[1]]); note = "Static NAT works in both directions, so an outside host can start the connection. Only the destination is changed on the way in, and the source on the way out."; }
} else {
var hst = hosts[+w], L = p4(hst[1]), O = p4(server[1]), sm = statics.filter(function (s) { return s.l === L; })[0];
var allowed = permit.some(function (c) { return inNet(L, c.ip, c.len); }), G = null, gp = null;
for (var k = 0; k < 4 && ok; k++) {
var pid = id++;
if (sm) { G = sm.g; }
else if (mode.value === "static" || !allowed) { G = null; }
else if (mode.value === "pat") {
G = P[0]; gp = pid; while (tr.some(function (e) { return e.g === G && e.gp === gp && e.l !== L; })) gp++;
tr.push({ p: "icmp", g: G, gp: gp, l: L, lp: pid, o: O });
} else {
var ex0 = tr.filter(function (e) { return e.l === L && !e.gp; })[0];
if (ex0) G = ex0.g; else { G = P.filter(function (a) { return !tr.some(function (e) { return e.g === a; }); })[0]; if (G == null) { ok = false; note = "The pool is used up: every public address is taken by another host. The packet is dropped. Overload (PAT) would let them share."; break; } tr.push({ p: "", g: G, l: L, o: O }); }
}
}
if (ok) {
if (G == null) {
steps.push([hst[0] + " → R2 inside", hst[1] + ":" + (id - 1), server[1]]); steps.push(["R2 outside → ISP", hst[1] + " (unchanged)", server[1]]);
note = (mode.value === "static" ? "Static only: this host has no mapping" : "The ACL does not permit " + hst[1]) + ", so NAT leaves the packet alone. It leaves with a private source address, and the reply can never find its way back.";
} else {
var gtxt = s4(G) + (gp ? ":" + gp : ""), ltxt = hst[1] + (gp ? ":" + (id - 1) : "");
steps.push([hst[0] + " → R2 inside", ltxt, server[1]]); steps.push(["R2 outside → ISP (after NAT)", gtxt, server[1]]);
steps.push(["Reply arrives at R2 outside", server[1], gtxt]); steps.push(["R2 inside → " + hst[0] + " (NAT undone)", server[1], ltxt]);
note = sm ? "This host has a static mapping, so it always appears as " + s4(G) + "." : mode.value === "pat" ? "PAT: every inside host shares " + s4(G) + "; the port (here the ICMP query ID) tells the replies apart." : "Dynamic NAT: " + hst[1] + " borrows " + s4(G) + " from the pool until the entry times out.";
}
}
}
last = { steps: steps, note: note, ok: ok };
draw(); pl.reset(Math.max(1, steps.length)); pl.set(0);
}
var pl = LT.player({ frames: 1, ms: 1000, render: function (i) {
walk.innerHTML = ""; if (!last) { ex.textContent = "Pick a sender and press Send 4 pings."; return; }
walk.append(LT.table(["Where", "Source", "Destination"], last.steps.slice(0, i + 1), { hi: function (k) { return k === i; } }));
ex.textContent = i === last.steps.length - 1 || !last.steps.length ? last.note : "Watch which address changes at R2.";
} });
function draw() {
var L = ["R2#show ip nat translations", "Pro  Inside global          Inside local          Outside local         Outside global"];
var pad = function (s, n) { return (s + "                        ").slice(0, n); };
tr.forEach(function (e) { L.push(pad(e.p || "---", 5) + pad(s4(e.g) + (e.gp ? ":" + e.gp : ""), 23) + pad(s4(e.l) + (e.lp ? ":" + e.lp : ""), 22) + pad(e.gp ? s4(e.o) + ":" + e.lp : s4(e.o), 22) + (e.gp ? s4(e.o) + ":" + e.lp : s4(e.o))); });
statics.forEach(function (s) { L.push("---  " + pad(s4(s.g), 23) + pad(s4(s.l), 22) + "---                   ---"); });
tbl.textContent = L.join("\n");
stat.innerHTML = ""; stat.append(LT.stats([["Total translations", tr.length + statics.length], ["Static", statics.length], ["Dynamic", tr.length]]));
}
el.append(LT.row(LT.field("Mode", mode), LT.field("Pool start", p1), LT.field("Pool end", p2)), LT.row(LT.field("Sender", who), LT.btn("Send 4 pings", send, "primary"), LT.btn("clear ip nat translation *", clear, "ghost")), err, pl.el, walk, ex, stat, tbl,
LT.note("Inside local: the private address of the host. Inside global: the public address it is seen as. Outside local and global are the same here, because the far side is not translated."));
draw(); pl.set(0);
});
LT.net.parseAcl = parseAcl; LT.net.aclCheck = aclCheck; LT.net.stpSolve = stpSolve; LT.net.ripRound = ripRound; LT.net.parseRoutes = parseRoutes; LT.net.lookup = lookup; LT.net.cableFor = cableFor;
})();
