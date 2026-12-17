/* dccn-svc.js: service and packet tools for the Data Communication and Computer Networks labs: IOS config checker,
   Frame Relay maps and LMI, NAT address names, ACL counters and logging, TCP segments, a capture with display
   filters, EUI-64 and IPv6 prefixes. Original code for amjad26.github.io. */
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
/* ---------- IOS configuration checker ---------- */
function ab(t, w, n) { return !!t && w.indexOf(t) === 0 && t.length >= n; }
function iosParse(text) {
  var st = { host: null, secret: null, epass: null, enc: false, nolookup: false, banner: null, ifs: {}, ifo: [], line: { con: {}, vty: {} }, pools: {}, ex: [], routes: [], saved: false, dirty: false, msgs: [] };
  var L = String(text).split(/\r?\n/), hasConf = L.some(function (x) { return /^\s*(\S+#\s*)?conf(i(g(u(r(e)?)?)?)?)?\s+t/i.test(x); });
  var mode = hasConf ? "user" : "conf", cur = null, skip = -1;
  if (!hasConf) st.msgs.push(["warn", "There is no <code>configure terminal</code>, so every line is read as if typed in global configuration mode (like a pasted running-config)."]);
  function msg(k, ln, s) { st.msgs.push([k, "Line " + ln + ": " + s]); }
  function touch() { if (st.saved) st.dirty = true; }
  // a global configuration command -> a function that applies it, or null
  function globAct(t, lo, raw, ln, i, strict) {
    var w = lo[0], rest = raw.replace(/^\s*\S+\s*/, "");
    function A(f) { return function () { mode = "conf"; cur = null; f(); touch(); }; }
    if (w === "hostname" && t[1]) return A(function () { st.host = t[1]; });
    if (ab(w, "enable", 2) && lo[1] === "secret") return A(function () { st.secret = t[t.length - 1]; });
    if (ab(w, "enable", 2) && lo[1] === "password") return A(function () { st.epass = t[t.length - 1]; });
    if (w === "no" && ab(lo[1], "enable", 2) && lo[2] === "password") return A(function () { st.epass = null; });
    if (ab(w, "service", 4) && ab(lo[1], "password-encryption", 10)) return A(function () { st.enc = true; });
    if (w === "no" && ab(lo[1], "service", 4)) return A(function () { st.enc = false; });
    if (w === "no" && lo[1] === "ip" && (lo[2] === "domain-lookup" || (lo[2] === "domain" && lo[3] === "lookup"))) return A(function () { st.nolookup = true; });
    if (w === "banner" && lo[1] === "motd") return A(function () {
      var b = raw.replace(/^\s*banner\s+motd\s*/i, ""), d = b.slice(0, 2) === "^C" ? "^C" : b.charAt(0), body = b.slice(d.length), end = body.indexOf(d);
      if (!d) { msg("bad", ln, "<code>banner motd</code> needs a delimiter, for example <code>banner motd #Authorized access only#</code>."); return; }
      if (end < 0) {
        var j = i + 1; while (j < L.length && L[j].indexOf(d) < 0) { body += "\n" + L[j]; j++; }
        if (j < L.length) body += "\n" + L[j].slice(0, L[j].indexOf(d)); else msg("warn", ln, "the banner never ends: the closing " + LT.esc(d) + " is missing.");
        skip = j;
      } else body = body.slice(0, end);
      st.banner = body.trim();
    });
    if (ab(w, "interface", 3)) {
      if (lo[1] === "range") return function () { mode = "ifr"; };
      var n = ifn(t.slice(1).join(""));
      return function () {
        if (!n) { msg("bad", ln, "<code>" + LT.esc(rest) + "</code> is not an interface name."); mode = "conf"; return; }
        if (!st.ifs[n]) { st.ifs[n] = { ip: null, m: null, up: /^Lo/.test(n), desc: null, clock: null }; st.ifo.push(n); }
        mode = "if"; cur = n;
      };
    }
    if (w === "line") return function () {
      mode = "line"; cur = ab(lo[1], "console", 3) ? "con" : lo[1] === "vty" ? "vty" : "other";
      if (cur === "vty") st.line.vty.range = (t[2] || "") + " " + (t[3] || "");
    };
    if (w === "ip" && lo[1] === "dhcp" && ab(lo[2], "pool", 4)) return function () { if (!t[3]) { msg("bad", ln, "a pool needs a name."); return; } cur = t[3]; st.pools[cur] = st.pools[cur] || {}; mode = "pool"; touch(); };
    if (w === "ip" && lo[1] === "dhcp" && ab(lo[2], "excluded-address", 3)) return A(function () { var a = p4(t[3]), b2 = t[4] ? p4(t[4]) : a; if (a == null || b2 == null) msg("bad", ln, "excluded-address needs one or two addresses."); else st.ex.push([a, b2]); });
    if (w === "ip" && lo[1] === "route") return A(function () { st.routes.push(t.slice(2).join(" ")); });
    if (w === "router") return function () { mode = "router"; touch(); };
    if (strict) return null;
    if (/^(vtp|vlan|access-list|logging|username|no|spanning-tree|cdp|clock|crypto|ntp|snmp-server)$/.test(w) || (w === "ip" && /^(default-gateway|host|classless|nat|access-list|http|ssh|domain-name)$/.test(lo[1]))) return A(function () {});
    return null;
  }
  L.forEach(function (raw0, i) {
    if (i <= skip) return;
    var ln = i + 1, raw = raw0.replace(/^\s*[A-Za-z][\w.-]*(\([a-z-]+\))?[>#]\s*/, ""), s = raw.trim();
    if (!s || s.charAt(0) === "!") return;
    var t = s.split(/\s+/), lo = t.map(function (x) { return x.toLowerCase(); }), w = lo[0], act;
    var inConf = mode !== "user" && mode !== "priv";
    if (w === "do" && t.length > 1 && inConf) { t.shift(); lo.shift(); w = lo[0]; raw = t.join(" "); inConf = false; var keep = mode; exec("priv"); mode = keep; return; }
    if (!inConf) return exec(mode);
    function exec(m0) {
      if (ab(w, "enable", 2) && t.length === 1) { mode = "priv"; return; }
      if (ab(w, "disable", 4)) { mode = "user"; return; }
      if (ab(w, "configure", 4)) { if (m0 === "user") msg("bad", ln, "<code>configure terminal</code> only works in privileged EXEC. Type <code>enable</code> first."); else mode = "conf"; return; }
      if ((w === "copy" && ab(lo[1], "running-config", 3) && ab(lo[2], "startup-config", 5)) || ab(w, "write", 2)) {
        if (m0 === "user") msg("bad", ln, "saving needs privileged EXEC (type <code>enable</code>)."); else { st.saved = true; st.dirty = false; }
        return;
      }
      if (/^(ping|traceroute|exit|end|logout|reload|erase|clear|debug|undebug|terminal|dir|delete|telnet)$/.test(w) || ab(w, "show", 2)) return;
      if (globAct(t, lo, raw, ln, i)) msg("bad", ln, "<code>" + LT.esc(s) + "</code> was typed in " + (m0 === "user" ? "user" : "privileged") + " EXEC mode, so IOS rejects it (% Invalid input). Type <code>configure terminal</code> first.");
      else msg("warn", ln, "<code>" + LT.esc(s) + "</code> is not a command this checker knows, so it was skipped.");
    }
    if (w === "end") { mode = "priv"; cur = null; return; }
    if (w === "exit") { mode = mode === "conf" ? "priv" : "conf"; cur = null; return; }
    if (mode === "if") {
      var I = st.ifs[cur];
      if (w === "ip" && ab(lo[1], "address", 3)) { var a = p4(t[2]), ml = pmask(t[3] || ""); if (a == null || ml < 1) msg("bad", ln, "<code>ip address</code> needs an address and a mask, for example <code>ip address 192.168.1.1 255.255.255.0</code>."); else { I.ip = a; I.m = ml; } return touch(); }
      if (w === "no" && ab(lo[1], "shutdown", 4)) { I.up = true; return touch(); }
      if (ab(w, "shutdown", 4)) { I.up = false; return touch(); }
      if (ab(w, "description", 4)) { I.desc = t.slice(1).join(" "); return touch(); }
      if (ab(w, "clock", 3) && ab(lo[1], "rate", 2)) { I.clock = +t[2]; if (!/^S/.test(cur)) msg("bad", ln, "clock rate only exists on serial interfaces."); return touch(); }
    } else if (mode === "line") {
      var Ln = st.line[cur] || {};
      if (ab(w, "password", 4)) { Ln.pass = t[t.length - 1]; return touch(); }
      if (w === "login") { Ln.login = true; return touch(); }
      if (w === "no" && lo[1] === "login") { Ln.login = false; return touch(); }
      if (/^(logging|exec-timeout|transport|history|access-class)$/.test(w)) return touch();
    } else if (mode === "pool") {
      var Pl = st.pools[cur];
      if (ab(w, "network", 3)) { var na = p4(t[1]), nm = t[2] ? pmask(t[2]) : -1; if (na == null || nm < 1) msg("bad", ln, "<code>network</code> needs an address and a mask."); else { Pl.net = na; Pl.m = nm; } return touch(); }
      if (ab(w, "default-router", 9)) { Pl.gw = p4(t[1]); return touch(); }
      if (ab(w, "dns-server", 4)) { Pl.dns = p4(t[1]); return touch(); }
      if (ab(w, "domain-name", 7)) { Pl.dom = t[1]; return touch(); }
      if (/^(netbios-name-server|lease|option)$/.test(w)) return touch();
    }
    act = globAct(t, lo, raw, ln, i, mode !== "conf");
    if (act) return act();
    if (mode === "router" || mode === "ifr" || (mode === "if" && /^(duplex|speed|switchport|encapsulation|ip|no|frame-relay|cdp|bandwidth|delay)$/.test(w))) return touch();
    msg("bad", ln, "<code>" + LT.esc(s) + "</code> is not understood here" + (mode === "conf" ? "" : " (in " + { if: "interface", line: "line", pool: "DHCP pool" }[mode] + " configuration mode)") + ".");
  });
  return st;
}
function sameRoute(a, b) { var f = function (s) { return s.trim().split(/\s+/).map(function (x) { return ifn(x) || x.toLowerCase(); }).join(" "); }; return f(a) === f(b); }
function iosCheck(st, need) {
  var R = [], q = function (ok, good, bad) { R.push([ok ? "ok" : "bad", ok ? good : bad]); };
  if (need.host) q(st.host === need.host, "Hostname is " + need.host + ".", st.host && st.host.toLowerCase() === need.host.toLowerCase() ? "Hostname is " + LT.esc(st.host) + ": check the capitals, it should be " + need.host + "." : "Set the hostname: <code>hostname " + need.host + "</code>.");
  if (need.secret) {
    q(st.secret === need.secret, "enable secret is set.", st.epass && !st.secret ? "Use <code>enable secret " + need.secret + "</code>, not enable password: the secret is stored as a hash." : "Set <code>enable secret " + need.secret + "</code>.");
    if (st.secret && st.epass) R.push(["warn", "An enable password is set as well. The secret always wins, so remove the weaker one with <code>no enable password</code>."]);
  }
  [["con", "console", "line console 0"], ["vty", "vty (telnet)", "line vty 0 4"]].forEach(function (x) {
    if (!need[x[0]]) return;
    var l = st.line[x[0]];
    q(l.pass === need[x[0]] && l.login, "The " + x[1] + " line asks for its password.", l.pass && !l.login ? "The " + x[1] + " line has a password but no <code>login</code>, so nobody is asked for it." : l.login && !l.pass ? "The " + x[1] + " line has <code>login</code> but no password: under <code>" + x[2] + "</code> add <code>password " + need[x[0]] + "</code>." : "Under <code>" + x[2] + "</code> add <code>password " + need[x[0]] + "</code> and <code>login</code>.");
  });
  if (need.enc) q(st.enc, "service password-encryption hides the plain passwords.", "Add <code>service password-encryption</code> so the console and vty passwords are not shown as plain text.");
  if (need.nolookup) q(st.nolookup, "DNS lookup is off.", "Add <code>no ip domain-lookup</code>, or every mistyped command is looked up as a host name.");
  if (need.banner) q(!!st.banner, "A message-of-the-day banner is set.", "Add a banner, for example <code>banner motd #Authorized access only#</code>.");
  (need.ifs || []).forEach(function (x) {
    var I = st.ifs[x.n], ip = p4(x.ip), m = pmask(x.m);
    if (!I) { q(false, "", "Interface " + x.n + " is not configured: <code>interface " + x.n.toLowerCase() + "</code>, then <code>ip address " + x.ip + " " + x.m + "</code>."); return; }
    q(I.ip === ip && I.m === m, x.n + " has " + x.ip + " " + x.m + ".", x.n + (I.ip == null ? " has no address yet" : " has " + s4(I.ip) + " " + s4(mk(I.m))) + ": it should be <code>ip address " + x.ip + " " + x.m + "</code>.");
    if (!/^Lo/.test(x.n)) q(I.up, x.n + " is turned on (no shutdown).", x.n + " is still shut down: add <code>no shutdown</code>. Router interfaces start shut down.");
    if (x.desc) q(!!I.desc && I.desc.toLowerCase() === x.desc.toLowerCase(), x.n + " has the description " + x.desc + ".", "Give " + x.n + " the description: <code>description " + x.desc + "</code>.");
    if (x.clock) q(I.clock === x.clock, x.n + " (the DCE end) sets clock rate " + x.clock + ".", x.n + " is the DCE end of the serial cable, so it needs <code>clock rate " + x.clock + "</code>.");
    else if (I.clock) R.push(["warn", x.n + " has a clock rate, but in this lab the other end is the DCE. Only the DCE end needs one."]);
  });
  if (need.pool) {
    var N = need.pool, P = st.pools[N.name], gw = p4(N.gw);
    if (!P) {
      var other = Object.keys(st.pools)[0];
      q(false, "", other ? "The pool is called " + LT.esc(other) + " but the lab uses " + N.name + " (pool names are case-sensitive)." : "Create the pool: <code>ip dhcp pool " + N.name + "</code>.");
      P = other ? st.pools[other] : null;
    } else q(true, "The pool " + N.name + " exists.", "");
    if (P) {
      q(P.net === p4(N.net) && P.m === pmask(N.m), "The pool hands out " + N.net + " " + N.m + ".", "Inside the pool add <code>network " + N.net + " " + N.m + "</code>.");
      q(P.gw === gw, "Clients get the gateway " + N.gw + ".", "Inside the pool add <code>default-router " + N.gw + "</code>.");
      if (N.dns) q(P.dns === p4(N.dns), "Clients get the DNS server " + N.dns + ".", "Inside the pool add <code>dns-server " + N.dns + "</code>.");
      if (N.domain) q(P.dom === N.domain, "Clients get the domain " + N.domain + ".", "Inside the pool add <code>domain-name " + N.domain + "</code>.");
      if (P.gw != null && P.net != null && !inNet(P.gw, P.net, P.m)) R.push(["warn", "The default-router " + s4(P.gw) + " is not inside the pool's network, so clients could never reach it."]);
    }
    if (N.ex) {
      var a = p4(N.ex[0]), b = p4(N.ex[1]);
      q(st.ex.some(function (e) { return e[0] <= a && e[1] >= b; }), N.ex[0] + " to " + N.ex[1] + " are kept out of the pool.", "Keep the fixed addresses out: <code>ip dhcp excluded-address " + N.ex[0] + " " + N.ex[1] + "</code> (a global command, after <code>exit</code>).");
      if (gw != null && !st.ex.some(function (e) { return e[0] <= gw && e[1] >= gw; })) R.push(["warn", "The router's own address " + N.gw + " is not excluded. IOS skips addresses it finds in use, but excluding it is the clean way."]);
    }
  }
  (need.routes || []).forEach(function (r) { q(st.routes.some(function (x) { return sameRoute(x, r); }), "The route <code>ip route " + r + "</code> is there.", "Add <code>ip route " + r + "</code>."); });
  if (need.save) q(st.saved && !st.dirty, "The configuration is saved to NVRAM.", st.saved ? "Changes were made after the last save. Run <code>copy running-config startup-config</code> again at the end." : "Save it: <code>copy running-config startup-config</code> (in privileged EXEC).");
  return R;
}
LT.register("ioscheck", function (el, cfg) {
  var need = cfg.need || {}, P = cfg.presets || [["Empty", [""]]];
  var box = ta(P[0][1], 14, "Configuration"), out = h("div"), brief = LT.out();
  function run() {
    out.innerHTML = "";
    var st = iosParse(box.value), R = iosCheck(st, need), n = R.filter(function (r) { return r[0] === "ok"; }).length, tot = R.filter(function (r) { return r[0] !== "warn"; }).length;
    out.append(LT.stats([["Requirements met", n + " of " + tot], ["Hostname", st.host ? LT.esc(st.host) : "(not set)"]]), resList(R));
    if (st.msgs.length) out.append(h("h4", "Line by line"), resList(st.msgs));
    if (n === tot && !st.msgs.some(function (m) { return m[0] === "bad"; })) out.append(h("p.lt-explain", { html: '<b class="lt-good">Everything the lab asks for is there.</b>' }));
    var host = st.host || "Router", L = [host + "#show ip interface brief", "Interface              IP-Address      OK? Method Status                Protocol"];
    st.ifo.forEach(function (n) { var I = st.ifs[n]; L.push(pad(ifLong(n), 23) + pad(I.ip == null ? "unassigned" : s4(I.ip), 16) + "YES " + pad(I.ip == null ? "unset" : "manual", 7) + pad(I.up ? "up" : "administratively down", 22) + (I.up ? "up" : "down")); });
    brief.textContent = L.join("\n") + (st.ifo.length ? "" : "\n(no interfaces configured)");
  }
  box.addEventListener("input", run);
  el.append(P.length > 1 ? h("div.lt-acts", P.map(function (p) { return LT.btn(p[0], function () { box.value = p[1].join("\n"); run(); }, "ghost"); })) : null,
    h("div.dc-tw", LT.field("Your commands (type or paste them, prompts are fine)", box)), out, h("h4", "What the interfaces look like"), brief,
    LT.note("The status column assumes the cable is plugged in. A serial link also needs the other router's side done before its protocol comes up."));
  run();
});
/* ---------- Frame Relay: maps, inverse ARP and LMI ---------- */
function q922(d) { return "0x" + d.toString(16).toUpperCase() + ",0x" + (((d >> 4) << 10) | ((d & 15) << 4)).toString(16).toUpperCase(); }
LT.register("frmap", function (el, cfg) {
  var A = cfg.a || { n: "R1", ifc: "S0/0/1", ip: "10.1.1.1", dlci: 102 }, B = cfg.b || { n: "R2", ifc: "S0/0/1", ip: "10.1.1.2", dlci: 201 }, sw = cfg.sw || "cisco", err = LT.err();
  var o = { map: LT.select([["none", "none"], ["plain", "static, no broadcast"], ["bc", "static with broadcast"]], cfg.map || "bc", safe(draw, err), "Map"),
    inarp: LT.select([["on", "on (default)"], ["off", "no frame-relay inverse-arp"]], "off", safe(draw, err), "Inverse ARP"),
    la: LT.select([["auto", "auto-sense"], ["cisco", "cisco"], ["ansi", "ansi"], ["q933a", "q933a"]], "auto", safe(draw, err), A.n + " LMI"),
    lb: LT.select([["auto", "auto-sense"], ["cisco", "cisco"], ["ansi", "ansi"], ["q933a", "q933a"]], "auto", safe(draw, err), B.n + " LMI"),
    ea: LT.select([["cisco", "cisco"], ["ietf", "ietf"]], "cisco", safe(draw, err), A.n + " encapsulation"),
    eb: LT.select([["cisco", "cisco"], ["ietf", "ietf"]], "cisco", safe(draw, err), B.n + " encapsulation"),
    rt: LT.select([["yes", "yes"], ["no", "missing"]], "yes", safe(draw, err), "Switch route") };
  var pic = h("div"), res = h("div"), outA = LT.out();
  function draw() {
    var lmiA = o.la.value === "auto" ? sw : o.la.value, lmiB = o.lb.value === "auto" ? sw : o.lb.value;
    var upA = lmiA === sw, upB = lmiB === sw, route = o.rt.value === "yes";
    var pvcA = !upA ? "none" : !route ? "DELETED" : upB ? "ACTIVE" : "INACTIVE", pvcB = !upB ? "none" : !route ? "DELETED" : upA ? "ACTIVE" : "INACTIVE";
    var dyn = o.inarp.value === "on" && pvcA === "ACTIVE" && o.map.value === "none", hasMap = o.map.value !== "none" || dyn, bcast = o.map.value === "bc" || dyn;
    var encOK = o.ea.value === o.eb.value, ping = upA && upB && route && hasMap && encOK, eig = ping && bcast;
    var sv = svgBox(380, 120, "Two routers through a Frame Relay switch");
    line(sv, 70, 60, 190, 60, upA ? (pvcA === "ACTIVE" ? "ok" : "") : "bad"); line(sv, 190, 60, 310, 60, upB ? (pvcB === "ACTIVE" ? "ok" : "") : "bad");
    node(sv, 50, 60, 70, 32, A.n, "on", A.ip); node(sv, 330, 60, 70, 32, B.n, "on", B.ip); node(sv, 190, 60, 90, 34, "FR switch", route ? "" : "bad", "LMI " + sw);
    txt(sv, 120, 48, "DLCI " + A.dlci, "dc-s"); txt(sv, 260, 48, "DLCI " + B.dlci, "dc-s");
    pic.innerHTML = ""; pic.appendChild(sv);
    var R = [
      [upA ? "ok" : "bad", A.n + " " + A.ifc + (upA ? " is up, line protocol is up." : " is up, line protocol is down: its LMI type (" + lmiA + ") does not match the switch (" + sw + "), so keepalives fail.")],
      [upB ? "ok" : "bad", B.n + " " + B.ifc + (upB ? " is up, line protocol is up." : " is up, line protocol is down: LMI " + lmiB + " does not match the switch.")],
      [pvcA === "ACTIVE" ? "ok" : "bad", "PVC " + A.dlci + " on " + A.n + ": " + (pvcA === "none" ? "no status, the line is down." : pvcA === "DELETED" ? "DELETED. The switch has no frame-relay route for DLCI " + A.dlci + ", so it does not report it." : pvcA === "INACTIVE" ? "INACTIVE. The switch knows the PVC but the far end is down." : "ACTIVE.")],
      [hasMap ? "ok" : "bad", hasMap ? (dyn ? "Inverse ARP learned " + B.ip + " on DLCI " + A.dlci + " (a dynamic map, broadcast allowed)." : "A static map sends " + B.ip + " out DLCI " + A.dlci + (bcast ? ", broadcasts too." : ", but not broadcasts or multicasts.")) : "No map for " + B.ip + ": " + (o.inarp.value === "off" ? "inverse ARP is off and there is no static map." : "inverse ARP needs an active PVC first.") + " Pings fail with \"encapsulation failed\"."],
      [encOK ? "ok" : "bad", encOK ? "Both ends use " + o.ea.value + " encapsulation." : "The ends use different encapsulation (" + o.ea.value + " and " + o.eb.value + "), so neither understands the other's frames."],
      [ping ? "ok" : "bad", "ping " + B.ip + " from " + A.n + ": " + (ping ? "!!!!!" : hasMap ? "....." : "encapsulation failed")],
      [eig ? "ok" : "bad", "EIGRP neighbours: " + (eig ? "they form." : ping ? "not formed. Hellos are multicast, and the map has no <code>broadcast</code> keyword, so they are never sent." : "not formed, the routers cannot even ping.")]
    ];
    res.innerHTML = ""; res.appendChild(resList(R));
    var L = [A.n + "#show frame-relay pvc", ""];
    if (pvcA !== "none") L.push("DLCI = " + A.dlci + ", DLCI USAGE = LOCAL, PVC STATUS = " + pvcA + ", INTERFACE = " + ifLong(A.ifc));
    else L.push("(no PVCs: the interface line protocol is down)");
    L.push("", A.n + "#show frame-relay map");
    if (hasMap) L.push(ifLong(A.ifc) + " (" + (upA ? "up" : "down") + "): ip " + B.ip + " dlci " + A.dlci + "(" + q922(A.dlci) + "), " + (dyn ? "dynamic," : "static,"), "              " + (bcast ? "broadcast, " : "") + o.ea.value.toUpperCase() + ", status defined, " + (pvcA === "ACTIVE" ? "active" : "inactive"));
    L.push("", A.n + "#show interfaces " + A.ifc.toLowerCase() + " | include LMI", "  LMI DLCI " + (lmiA === "cisco" ? 1023 : 0) + "  LMI type is " + (lmiA === "q933a" ? "CCITT" : lmiA.toUpperCase()) + "  frame relay DTE");
    outA.textContent = L.join("\n");
  }
  el.append(pic, h("div.dc-grid", LT.field(A.n + " map for " + B.ip, o.map), LT.field("Inverse ARP on " + A.n, o.inarp), LT.field(A.n + " LMI type", o.la), LT.field(B.n + " LMI type", o.lb),
    LT.field(A.n + " encapsulation", o.ea), LT.field(B.n + " encapsulation", o.eb), LT.field("Switch route " + A.dlci + " to " + B.dlci, o.rt)), err, res, outA,
    LT.note("The static map is <code>frame-relay map ip " + B.ip + " " + A.dlci + " broadcast</code>, with or without the last word. The switch uses LMI type " + sw + ". Cisco LMI uses DLCI 1023; ANSI and Q.933A use DLCI 0. " + B.n + " is assumed to have a correct map back to " + A.ip + "."));
  safe(draw, err)();
});
/* ---------- NAT address names ---------- */
LT.register("natterms", function (el, cfg) {
  var hosts = cfg.hosts || [["PC-A", "192.168.1.20", "209.165.200.225", "static"], ["PC-B", "192.168.1.21", "209.165.200.242", "dynamic"]], srv = cfg.server || ["ISP Lo0", "192.31.7.1"], gw = cfg.router || "Gateway";
  var T = [["il", "inside local"], ["ig", "inside global"], ["ol", "outside local"], ["og", "outside global"]];
  var spots = [["in-out", "inside, going out", "src", "il", "ol"], ["out-out", "outside, going out", "src", "ig", "og"], ["out-in", "outside, reply coming in", "dst", "ig", "og"], ["in-in", "inside, reply coming in", "dst", "il", "ol"]];
  var q, sS = LT.select(T, "il", null, "Source address is"), dS = LT.select(T, "il", null, "Destination address is"), box = h("div"), fb = h("div.lt-explain"), sc = [0, 0], tr = LT.out();
  function nq() {
    var hst = pickr(hosts), sp = pickr(spots), inside = sp[0].charAt(0) === "i", out = sp[2] === "src";
    var me = inside ? hst[1] : hst[2], them = srv[1];
    q = { h: hst, sp: sp, src: out ? me : them, dst: out ? them : me, sr: out ? sp[3] : sp[4], dr: out ? sp[4] : sp[3] };
    var sv = svgBox(400, 110, "Packet position"), x = inside ? 110 : 290;
    line(sv, 50, 50, 200, 50, inside ? "on" : ""); line(sv, 200, 50, 350, 50, inside ? "" : "on");
    node(sv, 50, 50, 70, 30, hst[0]); node(sv, 200, 50, 80, 30, gw, "ok", "NAT"); node(sv, 350, 50, 76, 30, srv[0]);
    txt(sv, 125, 30, "inside", "dc-s"); txt(sv, 275, 30, "outside", "dc-s");
    txt(sv, x, 80, (out ? "→ " : "← ") + "src " + q.src, "dc-a"); txt(sv, x, 96, "dst " + q.dst, "dc-a");
    box.innerHTML = ""; box.append(sv, h("p", { html: "A ping from <b>" + hst[0] + "</b> (" + hst[3] + " NAT) to " + srv[0] + ". The packet is <b>" + sp[1] + "</b>. Name its two addresses." }));
    fb.innerHTML = ""; tr.textContent = "";
  }
  function check() {
    var ok1 = sS.value === q.sr, ok2 = dS.value === q.dr, nm = function (k) { return T.filter(function (t) { return t[0] === k; })[0][1]; };
    sc[1]++; if (ok1 && ok2) sc[0]++;
    fb.innerHTML = (ok1 && ok2 ? '<b class="lt-good">Both right.</b> ' : '<b class="lt-badc">' + (ok1 || ok2 ? "One of two." : "Not yet.") + "</b> ") + "The source " + q.src + " is the <b>" + nm(q.sr) + "</b> address and the destination " + q.dst + " is the <b>" + nm(q.dr) + "</b> address. " +
      "Inside or outside says whose address it is; local or global says which side of the router you stand on to see it. With NAT only on the inside, outside local and outside global are the same number. Score " + sc[0] + " of " + sc[1] + ".";
    tr.textContent = gw + "#show ip nat translations\nPro Inside global      Inside local       Outside local      Outside global\n" +
      hosts.map(function (x) { return x[3] === "static" ? "--- " + pad(x[2], 19) + pad(x[1], 19) + pad("---", 19) + "---" : ""; }).filter(Boolean).join("\n") +
      "\nicmp " + pad(q.h[2] + ":1", 18) + pad(q.h[1] + ":1", 19) + pad(srv[1] + ":1", 19) + srv[1] + ":1";
  }
  el.append(box, LT.row(LT.field("Source address is", sS), LT.field("Destination address is", dS), LT.btn("Check", check, "primary"), LT.btn("Next packet", nq, "ghost")), fb, tr);
  nq();
});
/* ---------- extended ACL with counters and log messages ---------- */
var PORTS = { www: 80, http: 80, ftp: 21, "ftp-data": 20, telnet: 23, smtp: 25, domain: 53, pop3: 110, https: 443, tftp: 69, snmp: 161, ssh: 22 };
var PNAME = { 80: "www", 21: "ftp", 23: "telnet", 25: "smtp", 53: "domain", 443: "443", 22: "22", 110: "pop3" };
function aclAddr(t, i) { // returns [test, nextIndex, text] or null
  var w = (t[i] || "").toLowerCase();
  if (w === "any") return [function () { return true; }, i + 1, "any"];
  if (w === "host") { var a = p4(t[i + 1]); return a == null ? null : [function (x) { return x === a; }, i + 2, "host " + t[i + 1]]; }
  var n = p4(t[i]), wc = p4(t[i + 1]);
  if (n == null) return null;
  if (wc == null) return [function (x) { return x === n; }, i + 1, t[i]];
  return [function (x) { return ((x ^ n) & ~wc) >>> 0 === 0; }, i + 2, t[i] + " " + t[i + 1]];
}
function aclLine(s) {
  var t = s.trim().replace(/^access-list\s+\d+\s+/i, "").split(/\s+/), act = (t[0] || "").toLowerCase(), pr = (t[1] || "").toLowerCase();
  if (!/^(permit|deny)$/.test(act)) return { e: "must start with permit or deny" };
  if (!/^(ip|tcp|udp|icmp)$/.test(pr)) return { e: "the protocol must be ip, tcp, udp or icmp" };
  var a = aclAddr(t, 2); if (!a) return { e: "the source should be any, host A.B.C.D or an address and wildcard" };
  var b = aclAddr(t, a[1]); if (!b) return { e: "the destination should be any, host A.B.C.D or an address and wildcard" };
  var i = b[1], port = null, log = false;
  if ((t[i] || "").toLowerCase() === "eq") { var p = t[i + 1] || "", pn = /^\d+$/.test(p) ? +p : PORTS[p.toLowerCase()]; if (!pn || !/^(tcp|udp)$/.test(pr)) return { e: "eq needs tcp or udp and a port number or name" }; port = pn; i += 2; }
  if ((t[i] || "").toLowerCase() === "log") { log = true; i++; }
  if (t[i]) return { e: "\"" + t[i] + "\" is not understood" };
  return { act: act, pr: pr, s: a[0], d: b[0], port: port, log: log, txt: act + " " + pr + " " + a[2] + " " + b[2] + (port ? " eq " + (PNAME[port] || port) : "") + (log ? " log" : ""), n: 0 };
}
LT.register("acllog", function (el, cfg) {
  var num = cfg.num || 110, box = ta(cfg.acl || [], 6, "ACL lines"), err = LT.err(), flows = cfg.flows || [], A = [], cache = {}, logs = [], sport = 1030, clock = 0;
  var showO = LT.out(), logO = LT.out(), last = h("div"), perr = h("p.lt-errmsg");
  function parse() {
    var old = {}; A.forEach(function (l) { old[l.txt] = l.n; });
    A = []; perr.innerHTML = "";
    box.value.split("\n").forEach(function (s, i) { if (!s.trim()) return; var l = aclLine(s); if (l.e) perr.innerHTML += "Line " + (i + 1) + ": " + l.e + ". "; else { l.n = old[l.txt] || 0; A.push(l); } });
    show();
  }
  function show() {
    showO.textContent = "R1#show access-lists\nExtended IP access list " + num + "\n" + A.map(function (l, i) { return "    " + (i + 1) * 10 + " " + l.txt + (l.n ? " (" + l.n + " match" + (l.n === 1 ? "" : "es") + ")" : ""); }).join("\n");
    logO.textContent = logs.length ? logs.slice(-8).join("\n") : "(no log messages yet)";
  }
  function stamp() { var t = clock, m = Math.floor(t / 60); return "*Mar  1 00:" + ("0" + m % 60).slice(-2) + ":" + ("0" + t % 60).slice(-2) + ": "; }
  function msg(l, f, k) {
    return f.pr === "icmp" ? "%SEC-6-IPACCESSLOGDP: list " + num + " " + (l.act === "permit" ? "permitted" : "denied") + " icmp " + f.src + " -> " + f.dst + " (8/0), " + k + " packet" + (k === 1 ? "" : "s")
      : "%SEC-6-IPACCESSLOGP: list " + num + " " + (l.act === "permit" ? "permitted" : "denied") + " " + f.pr + " " + f.src + "(" + f.sp + ") -> " + f.dst + "(" + f.port + "), " + k + " packet" + (k === 1 ? "" : "s");
  }
  function send(f, count) {
    clock += 7;
    var s = p4(f.src), d = p4(f.dst), fl = { pr: f.pr, src: f.src, dst: f.dst, port: f.port || 0, sp: f.pr === "icmp" ? 0 : sport++ }, hit = null, i;
    for (i = 0; i < A.length; i++) {
      var l = A[i], pm = l.pr === "ip" || l.pr === f.pr;
      if (pm && l.s(s) && l.d(d) && (!l.port || l.port === f.port)) { hit = l; break; }
    }
    if (hit) hit.n += count;
    var ok = hit && hit.act === "permit";
    if (hit && hit.log) {
      var key = A.indexOf(hit) + "|" + fl.src + "|" + fl.dst + "|" + fl.sp + "|" + fl.port;
      if (cache[key]) cache[key].k += count;
      else { logs.push(stamp() + msg(hit, fl, 1)); cache[key] = { l: hit, f: fl, k: count - 1 }; }
    }
    last.innerHTML = "";
    last.appendChild(resList([[ok ? "ok" : "bad", LT.esc(f.name) + ": " + (hit ? (ok ? "permitted" : "denied") + " by line " + (A.indexOf(hit) + 1) * 10 + " (<code>" + LT.esc(hit.txt) + "</code>)" : "denied by the hidden <code>deny ip any any</code> at the end. Nothing counts or logs it") + (count > 1 ? ", " + count + " packets." : ".")]]));
    show();
  }
  function wait() {
    clock += 300;
    var k = Object.keys(cache).filter(function (x) { return cache[x].k > 0; });
    k.forEach(function (x) { var c = cache[x]; logs.push(stamp() + msg(c.l, c.f, c.k)); });
    cache = {};
    if (!k.length) logs.push(stamp() + "(five minutes pass with nothing new to report)");
    show();
  }
  box.addEventListener("input", safe(parse, err));
  el.append(h("div.dc-tw", LT.field("access-list " + num + " (one line each)", box)), perr, err,
    h("div.lt-acts", flows.map(function (f) { return LT.btn(f.name, safe(function () { send(f, f.pr === "icmp" ? 5 : 1); }, err)); })), last,
    LT.row(LT.btn("Wait 5 minutes", safe(wait, err), "ghost"), LT.btn("clear access-list counters", safe(function () { A.forEach(function (l) { l.n = 0; }); show(); }, err), "ghost")),
    showO, h("h4", "Console log"), logO,
    LT.note("A ping sends 5 echoes. IOS logs the first packet of a flow at once, then counts the rest and reports them about every five minutes, so the log cannot flood the console."));
  safe(parse, err)();
});
/* ---------- TCP segments: sequence and acknowledgement numbers ---------- */
function tcpSegs(o) {
  var c = o.cisn, s = o.sisn, S = [], cs = ["CLOSED", "LISTEN"];
  function add(dir, fl, seq, ack, len, st) { S.push({ dir: dir, fl: fl, seq: seq, ack: ack, len: len, cst: st[0], sst: st[1] }); }
  add(1, ["SYN"], c, 0, 0, ["SYN-SENT", "SYN-RECEIVED"]);
  add(0, ["SYN", "ACK"], s, c + 1, 0, ["ESTABLISHED", "SYN-RECEIVED"]);
  add(1, ["ACK"], c + 1, s + 1, 0, ["ESTABLISHED", "ESTABLISHED"]);
  var cq = c + 1, sq = s + 1, E = ["ESTABLISHED", "ESTABLISHED"];
  if (o.req > 0) { add(1, ["PSH", "ACK"], cq, sq, o.req, E); cq += o.req; }
  var left = o.resp;
  while (left > 0) { var n = Math.min(left, o.mss); left -= n; add(0, left ? ["ACK"] : ["PSH", "ACK"], sq, cq, n, E); sq += n; }
  if (o.resp > 0) add(1, ["ACK"], cq, sq, 0, E);
  if (o.close === "rst") add(1, ["RST", "ACK"], cq, sq, 0, ["CLOSED", "CLOSED"]);
  else {
    add(1, ["FIN", "ACK"], cq, sq, 0, ["FIN-WAIT-1", "CLOSE-WAIT"]);
    if (o.close === "four") { add(0, ["ACK"], sq, cq + 1, 0, ["FIN-WAIT-2", "CLOSE-WAIT"]); add(0, ["FIN", "ACK"], sq, cq + 1, 0, ["TIME-WAIT", "LAST-ACK"]); }
    else add(0, ["FIN", "ACK"], sq, cq + 1, 0, ["TIME-WAIT", "LAST-ACK"]);
    add(1, ["ACK"], cq + 1, sq + 1, 0, ["TIME-WAIT", "CLOSED"]);
  }
  return S;
}
function flagPills(fl) { return '<span class="dc-flags">' + ["SYN", "ACK", "PSH", "FIN", "RST"].map(function (f) { return '<span class="' + (fl.indexOf(f) >= 0 ? "on" : "") + '">' + f + "</span>"; }).join("") + "</span>"; }
LT.register("tcpflow", function (el, cfg) {
  var cl = cfg.client || "192.168.1.130:49223", sv = cfg.server || "142.250.181.68:443", err = LT.err();
  var ci = LT.input(cfg.cisn || 1000, { size: 11, label: "Client ISN" }), si = LT.input(cfg.sisn || 5000, { size: 11, label: "Server ISN" });
  var rq = LT.input(cfg.req || 300, { size: 6, label: "Request bytes" }), rs = LT.input(cfg.resp || 2000, { size: 6, label: "Reply bytes" });
  var mss = LT.select([[536, "536"], [1460, "1460"]], 1460, null, "MSS"), cls = LT.select([["four", "FIN, four segments"], ["three", "FIN, three segments"], ["rst", "RST (abort)"]], "four", null, "Close");
  var rel = LT.select([["rel", "relative (as Wireshark)"], ["abs", "absolute"]], "abs", null, "Numbers"), tb = h("div"), fb = h("div.lt-explain"), quiz = null, S = [], base;
  [ci, si, rq, rs].forEach(function (i) { i.addEventListener("input", safe(draw, err)); });
  [mss, cls, rel].forEach(function (s) { s.addEventListener("change", safe(draw, err)); });
  function num(i, lo, hi, name) { var v = i.value.trim(); if (!/^\d+$/.test(v) || +v < lo || +v > hi) throw new Error(name + " must be a whole number from " + lo + " to " + hi + "."); return +v; }
  function draw() {
    quiz = null; fb.innerHTML = "";
    var o = { cisn: num(ci, 0, 4294967295, "The client ISN"), sisn: num(si, 0, 4294967295, "The server ISN"), req: num(rq, 0, 100000, "The request size"), resp: num(rs, 0, 100000, "The reply size"), mss: +mss.value, close: cls.value };
    S = tcpSegs(o); base = o; render();
  }
  function shown(v, dir, isAck, s) { // value as displayed
    if (rel.value === "abs") return (v >>> 0);
    var b = (dir ? base.cisn : base.sisn); if (isAck) b = dir ? base.sisn : base.cisn;
    if (isAck && s.fl.length === 1 && s.fl[0] === "SYN") return 0;
    return ((v - b) >>> 0);
  }
  function render() {
    tb.innerHTML = "";
    var T = h("table.lt-tbl"), hd = h("tr");
    ["#", "Direction", "Flags", "Seq", "Ack", "Len", "Client", "Server"].forEach(function (x) { hd.appendChild(h("th", x)); });
    T.appendChild(h("thead", hd));
    var body = h("tbody");
    S.forEach(function (s, i) {
      var tr = h("tr" + (quiz && quiz.i === i ? ".hi" : ""));
      var seqC = h("td.lt-mono"), ackC = h("td.lt-mono");
      if (quiz && quiz.i === i) { seqC.appendChild(quiz.a); ackC.appendChild(quiz.b); }
      else { seqC.textContent = shown(s.seq, s.dir, false, s); ackC.textContent = s.fl.indexOf("ACK") < 0 ? "0" : shown(s.ack, s.dir, true, s); }
      tr.append(h("td", i + 1), h("td", s.dir ? "client → server" : "client ← server"), h("td", { html: flagPills(s.fl) }), seqC, ackC, h("td", s.len), h("td", s.cst), h("td", s.sst));
      body.appendChild(tr);
    });
    T.appendChild(body);
    tb.append(h("p.lt-note", "Client " + cl + ", server " + sv + ". Before the first segment the client is CLOSED and the server is LISTEN."), h("div.lt-tw", T));
  }
  function ask() {
    var i = rint(1, S.length - 1);
    quiz = { i: i, a: LT.input("", { size: 9, label: "Seq" }), b: LT.input("", { size: 9, label: "Ack" }) };
    render();
    fb.innerHTML = "Fill in Seq and Ack for row " + (i + 1) + ", then press Check. Seq = the last Seq from that side plus its Len (SYN and FIN count as 1). Ack = the next byte expected from the other side.";
  }
  function check() {
    if (!quiz) { fb.textContent = "Press Test me first."; return; }
    var s = S[quiz.i], ea = shown(s.seq, s.dir, false, s), eb = s.fl.indexOf("ACK") < 0 ? 0 : shown(s.ack, s.dir, true, s);
    var ga = quiz.a.value.trim(), gb = quiz.b.value.trim(), ok = +ga === ea && ga !== "" && +gb === eb && gb !== "";
    fb.innerHTML = ok ? '<b class="lt-good">Right: Seq ' + ea + ", Ack " + eb + ".</b>" : '<b class="lt-badc">Not quite.</b> Row ' + (quiz.i + 1) + " has Seq " + ea + " and Ack " + eb + ".";
    quiz = null; render();
  }
  el.append(h("div.dc-grid", LT.field("Client ISN", ci), LT.field("Server ISN", si), LT.field("Request bytes", rq), LT.field("Reply bytes", rs), LT.field("MSS", mss), LT.field("Close with", cls), LT.field("Numbers", rel)), err, tb,
    LT.row(LT.btn("Test me", safe(ask, err), "primary"), LT.btn("Check", safe(check, err), "ghost"), LT.btn("Random ISNs", safe(function () { ci.value = rint(1e6, 4e9); si.value = rint(1e6, 4e9); draw(); }, err), "ghost")), fb);
  safe(draw, err)();
});
/* ---------- a small capture with Wireshark-style display filters ---------- */
function capFrames(c) {
  var pc = c.pc || "192.168.1.130", gw = c.gw || "192.168.1.1", web = c.web || "142.250.181.68", P = c.port || 49223, dp = 53211, F = [], t = 0, cs = 0, ss = 0;
  var mac = { pc: c.mac || "c8:0a:a9:2b:11:6a", gw: c.gwmac || "00:1e:58:4a:0c:31" };
  function f(o) { t += o.dt || 0.0004; o.no = F.length + 1; o.time = t.toFixed(6); F.push(o); return o; }
  function tcp(src, dst, sp, dpt, fl, seq, ack, len, x) {
    var o = { pr: ["eth", "ip", "tcp"], src: src, dst: dst, sp: sp, dp: dpt, fl: fl, seq: seq, ack: ack, tl: len, flen: 54 + len + (fl.indexOf("SYN") >= 0 ? 12 : 0), dt: x && x.dt };
    if (x && x.tls) o.pr.push("tls");
    if (x && x.retx) o.retx = 1;
    o.info = sp + " → " + dpt + " [" + fl.join(", ") + "] Seq=" + seq + (fl.indexOf("ACK") >= 0 ? " Ack=" + ack : "") + " Win=" + (src === pc ? 64240 : 65535) + " Len=" + len + (fl.indexOf("SYN") >= 0 ? " MSS=1460" : "");
    if (x && x.tls) o.info = x.tls;
    if (x && x.retx) o.info = "[TCP Retransmission] " + o.info;
    return f(o);
  }
  f({ pr: ["eth", "arp"], src: null, dst: null, flen: 42, smac: mac.pc, dmac: "ff:ff:ff:ff:ff:ff", info: "Who has " + gw + "? Tell " + pc });
  f({ pr: ["eth", "arp"], src: null, dst: null, flen: 42, smac: mac.gw, dmac: mac.pc, info: gw + " is at " + mac.gw });
  f({ pr: ["eth", "ip", "udp", "dns"], src: pc, dst: gw, sp: dp, dp: 53, flen: 74, qry: "www.google.com", info: "Standard query 0x1a2b A www.google.com", dt: 0.01 });
  f({ pr: ["eth", "ip", "udp", "dns"], src: gw, dst: pc, sp: 53, dp: dp, flen: 90, qry: "www.google.com", info: "Standard query response 0x1a2b A www.google.com A " + web, dt: 0.018 });
  tcp(pc, web, P, 443, ["SYN"], 0, 0, 0, { dt: 0.002 });
  tcp(web, pc, 443, P, ["SYN", "ACK"], 0, 1, 0, { dt: 0.031 });
  tcp(pc, web, P, 443, ["ACK"], 1, 1, 0);
  tcp(pc, web, P, 443, ["PSH", "ACK"], 1, 1, 517, { tls: "Client Hello (SNI=www.google.com)" });
  tcp(web, pc, 443, P, ["ACK"], 1, 518, 0, { dt: 0.03 });
  tcp(web, pc, 443, P, ["ACK"], 1, 518, 1400, { tls: "Server Hello, Change Cipher Spec" });
  tcp(web, pc, 443, P, ["PSH", "ACK"], 1401, 518, 1200, { tls: "Application Data" });
  tcp(pc, web, P, 443, ["ACK"], 518, 2601, 0);
  tcp(pc, web, P, 443, ["PSH", "ACK"], 518, 2601, 92, { tls: "Application Data", dt: 0.004 });
  tcp(web, pc, 443, P, ["PSH", "ACK"], 2601, 610, 640, { tls: "Application Data", dt: 0.029 });
  tcp(web, pc, 443, P, ["PSH", "ACK"], 2601, 610, 640, { tls: "Application Data", retx: 1, dt: 0.21 });
  tcp(pc, web, P, 443, ["ACK"], 610, 3241, 0);
  f({ pr: ["eth", "ip", "icmp"], src: pc, dst: gw, flen: 74, icmp: 8, info: "Echo (ping) request  id=0x0001, seq=12/3072, ttl=128", dt: 0.5 });
  f({ pr: ["eth", "ip", "icmp"], src: gw, dst: pc, flen: 74, icmp: 0, info: "Echo (ping) reply    id=0x0001, seq=12/3072, ttl=255" });
  tcp(pc, gw, P + 1, 23, ["SYN"], 0, 0, 0, { dt: 0.3 });
  tcp(gw, pc, 23, P + 1, ["RST", "ACK"], 1, 1, 0);
  tcp(pc, web, P, 443, ["FIN", "ACK"], 610, 3241, 0, { dt: 1.2 });
  tcp(web, pc, 443, P, ["FIN", "ACK"], 3241, 611, 0, { dt: 0.03 });
  tcp(pc, web, P, 443, ["ACK"], 611, 3242, 0);
  F.forEach(function (o) { o.smac = o.smac || (o.src === pc ? mac.pc : mac.gw); o.dmac = o.dmac || (o.src === pc ? mac.gw : mac.pc); o.proto = o.pr[o.pr.length - 1].toUpperCase().replace("TLS", "TLSv1.3"); });
  return F;
}
function capField(o, name) { // returns array of values, or null if the field is absent
  var tc = o.pr.indexOf("tcp") >= 0, ud = o.pr.indexOf("udp") >= 0, fl = o.fl || [];
  var m = {
    "frame.number": [o.no], "frame.len": [o.flen], "eth.src": [o.smac], "eth.dst": [o.dmac], "eth.addr": [o.smac, o.dmac],
    "ip.src": o.src && [p4(o.src)], "ip.dst": o.dst && [p4(o.dst)], "ip.addr": o.src && [p4(o.src), p4(o.dst)],
    "tcp.srcport": tc && [o.sp], "tcp.dstport": tc && [o.dp], "tcp.port": tc && [o.sp, o.dp], "tcp.seq": tc && [o.seq], "tcp.ack": tc && [o.ack], "tcp.len": tc && [o.tl],
    "udp.srcport": ud && [o.sp], "udp.dstport": ud && [o.dp], "udp.port": ud && [o.sp, o.dp], "dns.qry.name": o.qry && [o.qry], "icmp.type": o.icmp != null && [o.icmp],
    "tcp.analysis.retransmission": o.retx && [1]
  };
  ["syn", "ack", "fin", "reset", "push"].forEach(function (k) { m["tcp.flags." + k] = tc && [fl.indexOf({ syn: "SYN", ack: "ACK", fin: "FIN", reset: "RST", push: "PSH" }[k]) >= 0 ? 1 : 0]; });
  if (name in m) return m[name] || null;
  return null;
}
var CAPF = "frame.number frame.len eth.src eth.dst eth.addr ip.src ip.dst ip.addr tcp.srcport tcp.dstport tcp.port tcp.seq tcp.ack tcp.len udp.srcport udp.dstport udp.port dns.qry.name icmp.type tcp.analysis.retransmission tcp.flags.syn tcp.flags.ack tcp.flags.fin tcp.flags.reset tcp.flags.push".split(" ");
var CAPP = ["eth", "arp", "ip", "tcp", "udp", "dns", "icmp", "tls"];
function capParse(s) { // returns predicate function(frame) or throws
  var T = [], re = /\s*(\(|\)|&&|\|\||==|!=|>=|<=|>|<|!|"[^"]*"|[A-Za-z0-9_.:\/-]+)/g, m, pos = 0;
  s = String(s);
  while (pos < s.length) {
    re.lastIndex = pos; m = re.exec(s);
    if (!m || m.index !== pos) { if (/^\s*$/.test(s.slice(pos))) break; throw new Error("I cannot read the filter near \"" + s.slice(pos).trim().slice(0, 12) + "\"."); }
    T.push(m[1]); pos = re.lastIndex;
  }
  var i = 0, W = { and: "&&", or: "||", not: "!", eq: "==", ne: "!=", gt: ">", lt: "<", ge: ">=", le: "<=" };
  T = T.map(function (x) { return W[x.toLowerCase()] || x; });
  function peek() { return T[i]; }
  function orE() { var a = andE(); while (peek() === "||") { i++; var b = andE(); a = (function (x, y) { return function (o) { return x(o) || y(o); }; })(a, b); } return a; }
  function andE() { var a = notE(); while (peek() === "&&") { i++; var b = notE(); a = (function (x, y) { return function (o) { return x(o) && y(o); }; })(a, b); } return a; }
  function notE() { if (peek() === "!") { i++; var a = notE(); return function (o) { return !a(o); }; } return prim(); }
  function val(v, fld) {
    if (v == null) throw new Error("A value is missing after the operator.");
    if (/^".*"$/.test(v)) return { s: v.slice(1, -1) };
    var c = v.indexOf("/") > 0 ? cidr(v) : null; if (c) return { net: c };
    var ip = p4(v); if (ip != null) return { n: ip };
    if (/^(0x[0-9a-f]+|\d+)$/i.test(v)) return { n: Number(v) };
    if (/^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/i.test(v)) return { s: v.toLowerCase() };
    if (/^(true|false)$/i.test(v)) return { n: /^t/i.test(v) ? 1 : 0 };
    throw new Error("\"" + v + "\" is not a value " + fld + " can take.");
  }
  function prim() {
    var t = T[i++];
    if (t === "(") { var e = orE(); if (T[i++] !== ")") throw new Error("A closing bracket is missing."); return e; }
    if (t == null) throw new Error("The filter ends too early.");
    var lt = t.toLowerCase();
    if (CAPP.indexOf(lt) >= 0) return function (o) { return o.pr.indexOf(lt) >= 0; };
    if (CAPF.indexOf(lt) < 0) throw new Error("\"" + t + "\" is not a protocol or field this capture knows.");
    var op = peek();
    if (!/^(==|!=|>=|<=|>|<)$/.test(op || "")) return function (o) { return !!capField(o, lt); };
    i++;
    var v = val(T[i++], lt);
    var cmp = function (x) {
      if (v.net) return typeof x === "number" && inNet(x, v.net.net, v.net.len) ? 0 : 1;
      if (v.s != null) return String(x) === v.s ? 0 : 1;
      return x - v.n;
    };
    var test = { "==": function (d) { return d === 0; }, ">": function (d) { return d > 0; }, "<": function (d) { return d < 0; }, ">=": function (d) { return d >= 0; }, "<=": function (d) { return d <= 0; } };
    var any = function (o, k) { var a = capField(o, lt); return !!a && a.some(function (x) { return test[k](cmp(x)); }); };
    if (op === "!=") return function (o) { return !any(o, "=="); };
    if (v.net && op !== "==") throw new Error("An address/prefix only works with ==.");
    return function (o) { return any(o, op); };
  }
  if (!T.length) return function () { return true; };
  var e = orE();
  if (i < T.length) throw new Error("I did not expect \"" + T[i] + "\" there.");
  return e;
}
LT.register("tcpcap", function (el, cfg) {
  var F = capFrames(cfg), fin = LT.input(cfg.filter || "", { size: 30, label: "Display filter", ph: "for example tcp.port == 443" }), msg = h("p"), list = h("div"), det = LT.out(), tasks = cfg.tasks || [], tsel, tfb = h("div.lt-explain"), shown = F;
  fin.style.width = "100%"; fin.classList.add("dc-in");
  function apply() {
    var p;
    try { p = capParse(fin.value); fin.classList.remove("bad"); fin.classList.add("ok"); } catch (e) { fin.classList.remove("ok"); fin.classList.add("bad"); msg.innerHTML = '<span class="lt-badc">' + LT.esc(e.message) + "</span>"; return; }
    shown = F.filter(p);
    msg.textContent = "Displayed: " + shown.length + " of " + F.length + " frames";
    list.innerHTML = "";
    var T = h("table.lt-tbl.dc-cap"), b = h("tbody");
    T.appendChild(h("thead", h("tr", ["No.", "Time", "Source", "Destination", "Protocol", "Length", "Info"].map(function (x) { return h("th", x); }))));
    shown.forEach(function (o) {
      var tr = h("tr", { tabindex: "0" }, h("td", o.no), h("td.lt-mono", o.time), h("td.lt-mono", o.src || o.smac), h("td.lt-mono", o.dst || (o.dmac === "ff:ff:ff:ff:ff:ff" ? "Broadcast" : o.dmac)), h("td", o.proto), h("td", o.flen), h("td.lt-mono", o.info));
      tr.addEventListener("click", function () { detail(o); }); tr.addEventListener("keydown", function (e) { if (e.key === "Enter") detail(o); });
      b.appendChild(tr);
    });
    T.appendChild(b); list.appendChild(h("div.lt-tw", T));
    if (!shown.length) list.appendChild(LT.note("No frame matches this filter."));
  }
  function detail(o) {
    var L = ["Frame " + o.no + ": " + o.flen + " bytes on wire", "Ethernet II, Src: " + o.smac + ", Dst: " + o.dmac];
    if (o.pr.indexOf("arp") >= 0) L.push("Address Resolution Protocol (" + (o.dmac === "ff:ff:ff:ff:ff:ff" ? "request" : "reply") + ")");
    if (o.src) L.push("Internet Protocol Version 4, Src: " + o.src + ", Dst: " + o.dst);
    if (o.pr.indexOf("udp") >= 0) L.push("User Datagram Protocol, Src Port: " + o.sp + ", Dst Port: " + o.dp);
    if (o.pr.indexOf("dns") >= 0) L.push("Domain Name System (" + (o.sp === 53 ? "response" : "query") + "), name " + o.qry);
    if (o.pr.indexOf("icmp") >= 0) L.push("Internet Control Message Protocol, Type: " + o.icmp + (o.icmp === 8 ? " (Echo request)" : " (Echo reply)"));
    if (o.pr.indexOf("tcp") >= 0) L.push("Transmission Control Protocol, Src Port: " + o.sp + ", Dst Port: " + o.dp + ", Seq: " + o.seq + ", Ack: " + o.ack + ", Len: " + o.tl, "    Flags: " + o.fl.join(", ") + (o.retx ? "\n    [This frame is a (suspected) retransmission]" : ""));
    if (o.pr.indexOf("tls") >= 0) L.push("Transport Layer Security: " + o.info.replace("[TCP Retransmission] ", ""));
    det.textContent = L.join("\n");
  }
  function check() {
    var t = tasks[+tsel.value]; if (!t) return;
    var want = F.filter(capParse(t[1])).map(function (o) { return o.no; }).join(), got;
    try { got = F.filter(capParse(fin.value)).map(function (o) { return o.no; }).join(); } catch (e) { tfb.innerHTML = "Fix the filter first: " + LT.esc(e.message); return; }
    tfb.innerHTML = got === want ? '<b class="lt-good">That shows exactly the right frames (' + (want ? want.split(",").length : 0) + ").</b> One filter that works: <code>" + LT.esc(t[1]) + "</code>" :
      '<b class="lt-badc">Not quite.</b> The right filter shows frames ' + want.replace(/,/g, ", ") + ".";
  }
  fin.addEventListener("input", apply);
  tsel = LT.select(tasks.map(function (t, i) { return [i, t[0]]; }), 0, function () { tfb.innerHTML = ""; }, "Task");
  el.append(LT.field("Display filter", fin), msg, tasks.length ? LT.row(LT.field("Task", tsel), LT.btn("Check my filter", check, "primary")) : null, tfb, list, h("h4", "Selected frame"), det,
    LT.note("Click a row to see its layers. Fields: ip.addr, ip.src, ip.dst, tcp.port, udp.port, tcp.flags.syn, tcp.flags.ack, tcp.flags.reset, tcp.len, dns.qry.name, tcp.analysis.retransmission, and protocol names like dns or arp. Join tests with &amp;&amp;, || and !."));
  det.textContent = "(click a frame)";
  apply();
});
/* ---------- IPv6: EUI-64 and prefixes ---------- */
function parse6(s) {
  s = String(s || "").trim().replace(/\/\d+$/, "");
  if (!/^[0-9a-f:]+$/i.test(s) || /:::/.test(s) || (s.match(/::/g) || []).length > 1) return null;
  var parts = s.split("::"), L = parts[0] ? parts[0].split(":") : [], R = parts.length > 1 && parts[1] ? parts[1].split(":") : [];
  if (L.concat(R).some(function (g) { return !/^[0-9a-f]{1,4}$/i.test(g); })) return null;
  var miss = 8 - L.length - R.length;
  if (parts.length === 1 ? miss !== 0 : miss < 1) return null;
  var z = []; for (var i = 0; i < miss; i++) z.push("0");
  return L.concat(parts.length > 1 ? z : [], R).map(function (g) { return parseInt(g, 16); });
}
function hx4(n) { return ("000" + n.toString(16).toUpperCase()).slice(-4); }
function full6(a) { return a.map(hx4).join(":"); }
function short6(a) {
  var best = -1, bl = 0;
  for (var i = 0; i < 8; i++) { if (a[i]) continue; var j = i; while (j < 8 && !a[j]) j++; if (j - i > bl) { bl = j - i; best = i; } i = j; }
  var g = a.map(function (n) { return n.toString(16).toUpperCase(); });
  if (bl < 2) return g.join(":");
  return g.slice(0, best).join(":") + "::" + g.slice(best + bl).join(":");
}
function type6(a) {
  if (a.every(function (x) { return !x; })) return "unspecified";
  if (a.slice(0, 7).every(function (x) { return !x; }) && a[7] === 1) return "loopback";
  if ((a[0] & 0xFFC0) === 0xFE80) return "link-local unicast";
  if ((a[0] & 0xFE00) === 0xFC00) return "unique local unicast";
  if ((a[0] & 0xFF00) === 0xFF00) return "multicast";
  if ((a[0] & 0xE000) === 0x2000) return "global unicast";
  return "reserved (not in use)";
}
LT.register("eui64", function (el, cfg) {
  var mac = LT.input(cfg.mac || "02-37-10-41-FB-48", { size: 18, label: "MAC address" }), pre = LT.input(cfg.prefix || "FE80::/64", { size: 22, label: "Prefix" }), err = LT.err(), out = h("div");
  function run() {
    out.innerHTML = "";
    var m = mac.value.trim().replace(/[-:.\s]/g, "");
    if (!/^[0-9a-f]{12}$/i.test(m)) { err.textContent = "Type a MAC address with 12 hex digits, like 02-37-10-41-FB-48."; return; }
    var p = parse6(pre.value), pl = /\/(\d+)$/.exec(pre.value.trim());
    if (!p || (pl && +pl[1] !== 64)) { err.textContent = "Type a /64 prefix, like FE80::/64 or 2001:DB8:ACAD:1::/64."; return; }
    err.textContent = "";
    var b = m.toUpperCase().match(/../g), f = parseInt(b[0], 16), f2 = f ^ 2, id = [b[0] + b[1], b[2] + "FF", "FE" + b[3], b[4] + b[5]];
    var idf = [hx4(f2 * 256 + parseInt(b[1], 16)), id[1], id[2], id[3]], a = p.slice(0, 4).concat(idf.map(function (x) { return parseInt(x, 16); }));
    out.append(h("div.dc-hx", { html: b.slice(0, 3).map(function (x) { return "<span>" + x + "</span>"; }).join("") + '<span class="g">FF</span><span class="g">FE</span>' + b.slice(3).map(function (x) { return "<span>" + x + "</span>"; }).join("") }),
      LT.table(["Step", "Result"], [
        ["1. Split the MAC in half", b.slice(0, 3).join("") + " | " + b.slice(3).join("")],
        ["2. Put FFFE in the middle", id.join(":")],
        ["3. Flip bit 7 of the first byte", b[0] + " = " + bin8(f) + " → " + bin8(f2) + " = " + hx4(f2).slice(2) + (f & 2 ? " (the bit was 1, so it becomes 0)" : " (the bit was 0, so it becomes 1)")],
        ["4. Interface ID", idf.join(":")],
        ["5. Add the prefix", full6(a)],
        ["Compressed", "<b>" + short6(a) + "</b>"]
      ]), LT.note("The flipped bit is the universal/local bit. Because of it, a MAC that starts with 02 gives an interface ID that starts with 00, which then disappears when the address is compressed."));
  }
  [mac, pre].forEach(function (i) { i.addEventListener("input", safe(run, err)); });
  el.append(LT.row(LT.field("MAC address", mac), LT.field("Prefix (/64)", pre)), err, out);
  safe(run, err)();
});
LT.register("v6prefix", function (el, cfg) {
  var ad = LT.input(cfg.addr || "2001:DB8:ACAD:1A::25/64", { size: 30, label: "IPv6 address with prefix" }), err = LT.err(), out = h("div");
  ad.style.maxWidth = "100%";
  function run() {
    out.innerHTML = "";
    var s = ad.value.trim(), m = /\/(\d{1,3})$/.exec(s), a = parse6(s), len = m ? +m[1] : 64;
    if (!a || len > 128) { err.textContent = "That is not a valid IPv6 address. Use hex groups split by colons, with :: at most once, and an optional /prefix."; return; }
    err.textContent = "";
    var net = a.map(function (g, i) { var bits = Math.max(0, Math.min(16, len - 16 * i)); return bits === 16 ? g : bits === 0 ? 0 : g & (0xFFFF << (16 - bits)) & 0xFFFF; });
    var rows = [["Full form", full6(a)], ["Compressed", short6(a)], ["Type", type6(a)], ["Prefix (network)", short6(net) + "/" + len], ["Bits for hosts", 128 - len]];
    if (len === 64) rows.push(["Interface ID", full6(a).split(":").slice(4).join(":")]);
    if (len === 64 && type6(a) === "global unicast") rows.push(["Global routing prefix (/48)", short6(a.slice(0, 3).concat([0, 0, 0, 0, 0])) + "/48"], ["Subnet ID", hx4(a[3]) + " (one of 65,536 /64 subnets in a /48)"]);
    var hx = full6(a).split(":"), cut = Math.floor(len / 16);
    out.append(h("div.dc-hx", { html: hx.map(function (g, i) { return '<span class="' + (len === 64 && i === 3 && type6(a) === "global unicast" ? "s" : i < cut ? "g" : "i") + '">' + g + "</span>"; }).join("") }), LT.table(["Part", "Value"], rows));
  }
  ad.addEventListener("input", safe(run, err));
  el.append(LT.field("IPv6 address with prefix", ad), err, out, LT.note("Gold groups are the network prefix, violet is the subnet ID and teal is the interface ID."));
  safe(run, err)();
});
})();
