/* sna.js: tools for the Systems and Network Administration labs (Red Hat): a Linux terminal, rpm, chmod, vi, GRUB,
Samba, dhcpd, BIND zones, NFS, Squid, mail, FTP, compilers, Apache, accounts and sockets. Original code for amjad26.github.io. */
(function () {
"use strict";
var LT = window.LT, h = LT.h, S = LT.svg;
LT.css("sna", [
".ls-term{font-family:var(--mono);font-size:.82rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;max-height:22rem;overflow:auto;white-space:pre-wrap;margin:.4rem 0}",
".ls-term .p{color:var(--teal)}.ls-term .e{color:var(--rose)}",
".ls-in{display:flex;gap:.4rem;align-items:center;font-family:var(--mono);font-size:.84rem}.ls-in input{flex:1 1 10rem;min-width:0}",
".ls-chk td{text-align:center}.ls-ok{color:var(--teal)}.ls-no{color:var(--rose)}",
".ls-vi{font-family:var(--mono);font-size:.84rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;min-height:9rem;white-space:pre}",
".ls-vi .c{background:color-mix(in srgb,var(--accent) 30%,transparent)}.ls-vi .t{color:var(--paper-dim)}",
".ls-bar{display:flex;height:1.8rem;border:1px solid var(--line);border-radius:6px;overflow:hidden;margin:.4rem 0;font-size:.72rem;font-family:var(--mono)}",
".ls-bar span{display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;color:var(--ink)}",
".ls-bar .b0{background:var(--accent)}.ls-bar .b1{background:var(--teal)}.ls-bar .b2{background:var(--violet)}.ls-bar .b3{background:var(--rose)}.ls-bar .bf{background:transparent;color:var(--paper-dim)}",
".ls-box{border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin:.35rem 0}.ls-box pre{margin:.3rem 0 0;white-space:pre-wrap}",
".ls-steps{list-style:none;padding:0;margin:.4rem 0}.ls-steps li{padding:.2rem 0;font-size:.9rem}",
".lt-svgbox text{pointer-events:none}.lt-svgbox .ls-s{font-size:10px;fill:var(--paper-dim)}.ls-ah{fill:var(--paper-dim)}.ls-ah.on{fill:var(--accent)}"
].join(""));
function p4(s) { var m = String(s == null ? "" : s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); if (!m) return null; var n = 0; for (var i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; } return n; }
function s4(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."); }
function mk(l) { return l <= 0 ? 0 : (0xFFFFFFFF << (32 - l)) >>> 0; }
function inNet(a, n, l) { return ((a & mk(l)) >>> 0) === ((n & mk(l)) >>> 0); }
function mlen(s) { s = String(s).trim(); if (/^\/?\d{1,2}$/.test(s)) return +s.replace("/", ""); var m = p4(s), l = 0; if (m == null) return -1; while (l < 32 && ((m >>> (31 - l)) & 1)) l++; return mk(l) === m ? l : -1; }
function ta(v, rows, label) { var t = h("textarea.lt-mono", { rows: rows || 8, "aria-label": label || "text", spellcheck: "false" }); t.value = Array.isArray(v) ? v.join("\n") : (v || ""); return t; }
function ok(b) { return b ? '<b class="ls-ok">✔</b>' : '<b class="ls-no">✘</b>'; }
function steps(list) { return h("ul.ls-steps", list.map(function (s) { return h("li", { html: ok(s[0]) + " " + s[1] }); })); }
function pad(s, n) { s = String(s); while (s.length < n) s += " "; return s; }
function box(w, hh, label) { return S("svg", { viewBox: "0 0 " + w + " " + hh, class: "lt-svgbox", role: "img", "aria-label": label }); }
function tx(g, x, y, s, cls, a) { g.appendChild(S("text", { x: x, y: y, "text-anchor": a || "middle", class: cls || "" }, s)); }
function nd(g, x, y, w, hh, t, cls, sub) { g.appendChild(S("rect", { x: x - w / 2, y: y - hh / 2, width: w, height: hh, rx: 7, class: "lt-node " + (cls || "") })); tx(g, x, sub ? y - 2 : y + 4, t); if (sub) tx(g, x, y + 11, sub, "ls-s"); }
function seq(lanes, msgs, upto, w) {
w = w || 600; var n = lanes.length, X = function (i) { return 30 + i * (w - 60) / (n - 1); }, hh = 44 + msgs.length * 28, svg = box(w, hh, "message sequence");
lanes.forEach(function (l, i) { tx(svg, X(i), 16, l, "", i === 0 ? "start" : i === n - 1 ? "end" : "middle"); svg.appendChild(S("line", { x1: X(i), y1: 24, x2: X(i), y2: hh - 4, class: "lt-wire" })); });
msgs.forEach(function (m, k) {
if (k > upto) return; var y = 46 + k * 28, x1 = X(m.f), x2 = X(m.t), d = x2 > x1 ? 1 : -1, on = k === upto ? " on" : "";
svg.appendChild(S("line", { x1: x1, y1: y, x2: x2 - d * 7, y2: y, class: "lt-edge" + on }));
svg.appendChild(S("polygon", { points: x2 + "," + y + " " + (x2 - d * 9) + "," + (y - 5) + " " + (x2 - d * 9) + "," + (y + 5), class: "ls-ah" + on }));
tx(svg, Math.min(x1, x2) + 6, y - 5, m.label, on ? "" : "ls-s", "start");
});
return svg;
}
function run(fn, err) { return function () { try { if (err) err.textContent = ""; fn.apply(this, arguments); } catch (e) { if (err) err.textContent = "That did not work: " + e.message; if (window.console) console.error(e); } }; }
LT.sna = {};
/* ---------- Linux terminal simulator (in-memory) ---------- */
function Sys(cfg) {
var root = { d: 1, k: {}, m: 493, o: "root", g: "root" }, U = {}, G = {}, db = {}, svc = {}, host = cfg.host || "server", ip = cfg.ip || "192.168.1.3";
var self = { root: root, U: U, G: G, db: db, svc: svc, user: "root", cwd: "/root", hist: [], stack: [] };
function split(p) { return p.split("/").filter(Boolean); }
function abs(p) {
if (!p) return self.cwd;
if (p === "~" || p.indexOf("~/") === 0) p = U[self.user].home + p.slice(1);
var parts = (p[0] === "/" ? [] : split(self.cwd)), out = [];
parts.concat(split(p)).forEach(function (x) { if (x === "..") out.pop(); else if (x !== ".") out.push(x); });
return "/" + out.join("/");
}
function get(p) { var n = root, a = split(abs(p)); for (var i = 0; i < a.length; i++) { if (!n.d || !n.k[a[i]]) return null; n = n.k[a[i]]; } return n; }
function parent(p) { var a = abs(p), i = a.lastIndexOf("/"); return { dir: get(a.slice(0, i) || "/"), name: a.slice(i + 1), path: a }; }
function can(n, bit) { // bit 4 r, 2 w, 1 x
var u = U[self.user]; if (u.uid === 0) return true;
var sh = n.o === self.user ? 6 : (G[n.g] && (G[n.g].mem.indexOf(self.user) >= 0 || G[n.g].gid === u.gid)) ? 3 : 0;
return ((n.m >> sh) & bit) === bit;
}
function mkfile(p, t, m, o) { var q = parent(p); mkdirs(q.path.slice(0, q.path.lastIndexOf("/")) || "/"); q = parent(p); q.dir.k[q.name] = { d: 0, t: t, m: m || 420, o: o || "root", g: o || "root" }; return q.dir.k[q.name]; }
function mkdirs(p, o) { var n = root; split(abs(p)).forEach(function (x) { if (!n.k[x]) n.k[x] = { d: 1, k: {}, m: 493, o: o || "root", g: o || "root" }; n = n.k[x]; }); return n; }
function writeAcct() {
var names = Object.keys(U).sort(function (a, b) { return U[a].uid - U[b].uid; });
mkfile("/etc/passwd", names.map(function (n) { var u = U[n]; return [n, "x", u.uid, u.gid, u.c, u.home, u.sh].join(":"); }).join("\n") + "\n");
mkfile("/etc/shadow", names.map(function (n) { var u = U[n]; return [n, (u.lock ? "!" : "") + (u.pw || "!!"), u.last, u.min, u.max, u.warn, "", "", ""].join(":"); }).join("\n") + "\n", 0, "root");
mkfile("/etc/group", Object.keys(G).sort(function (a, b) { return G[a].gid - G[b].gid; }).map(function (n) { return [n, "x", G[n].gid, G[n].mem.join(",")].join(":"); }).join("\n") + "\n");
}
function gidFree(g) { return !Object.keys(G).some(function (k) { return G[k].gid === g; }); }
function nextGid() { return Math.max.apply(null, [499].concat(Object.keys(G).map(function (k) { return G[k].gid; }))) + 1; }
function addUser(n, o) {
o = o || {}; var uid = o.uid || Math.max.apply(null, [499].concat(Object.keys(U).map(function (k) { return U[k].uid; }))) + 1;
if (!G[n]) G[n] = { gid: gidFree(uid) ? uid : nextGid(), mem: [], adm: [] };
U[n] = { uid: uid, gid: G[n].gid, c: o.c || "", home: o.home || "/home/" + n, sh: o.sh || "/bin/bash", pw: null, lock: false, last: 20801, min: 0, max: 99999, warn: 7 };
var hd = mkdirs(U[n].home); hd.o = n; hd.g = n; hd.m = 448;
}
U.root = { uid: 0, gid: 0, c: "root", home: "/root", sh: "/bin/bash", pw: "$6$Lab6salt$1v8...", lock: false, last: 20801, min: 0, max: 99999, warn: 7 };
G.root = { gid: 0, mem: [], adm: [] };
["bin", "boot", "dev", "home", "media", "mnt", "opt", "root", "sbin", "srv", "tmp", "usr/bin", "usr/share", "var/log", "var/spool/mail", "var/ftp/pub", "var/www/html", "etc/sysconfig"].forEach(function (d) { mkdirs("/" + d); });
get("/root").m = 360; get("/tmp").m = 1023;
mkfile("/etc/hostname", host + "\n");
mkfile("/etc/sysconfig/network", "NETWORKING=yes\nHOSTNAME=" + host + "\n");
mkfile("/etc/sudoers", "root    ALL=(ALL)       ALL\n", 288);
mkfile("/etc/motd", "Welcome to the lab server.\n");
(cfg.users || []).forEach(function (u) { addUser(u); U[u].pw = "$6$x$..."; });
writeAcct();
var BASE = [["bash", "4.1.2", "3.el6", "i686"], ["coreutils", "8.4", "9.el6", "i686"], ["rpm", "4.8.0", "12.el6", "i686"], ["vim-enhanced", "7.2.411", "1.4.el6", "i686"]];
BASE.forEach(function (b) { db[b[0]] = { n: b[0], v: b[1], r: b[2], a: b[3], files: {}, req: [], sum: "part of the base system" }; });
(cfg.installed || []).forEach(function (x) { var p = parsePkg(x + ".rpm"); if (p) { db[p.n] = { n: p.n, v: p.v, r: p.r, a: p.a, files: {}, req: [], sum: "installed with the system" }; } });
var RPMS = (cfg.rpms || []).map(function (r) { var p = parsePkg(r.file); p.file = r.file; p.files = r.files || {}; p.req = r.req || []; p.sum = r.sum || ""; return p; });
RPMS.forEach(function (p) { mkfile((cfg.pkgdir || "/root/Packages") + "/" + p.file, "(rpm package)", 420); });
(cfg.files || []).forEach(function (f) { mkfile(f[0], f[1], f[2]); });
if (cfg.cwd) self.cwd = cfg.cwd;
self.SVC = cfg.services || { network: "", iptables: "", sshd: "", smb: "samba", nmb: "samba", dhcpd: "dhcp", named: "bind", nfs: "nfs-utils", rpcbind: "rpcbind", squid: "squid", httpd: "httpd", vsftpd: "vsftpd", sendmail: "sendmail" };
["network", "iptables", "sshd", "rpcbind"].forEach(function (s) { svc[s] = { on: true, boot: true }; });
function nvr(p) { return p.n + "-" + p.v + "-" + p.r; }
function full(p) { return nvr(p) + "." + p.a; }
function owner(path) { for (var k in db) if (db[k].files[path] != null) return db[k]; return null; }
function fileRpm(f) { var n = get(f); if (!n || n.d) return null; var nm = abs(f).split("/").pop(); return RPMS.filter(function (r) { return r.file === nm; })[0] || null; }
function info(p, file) {
return ["Name        : " + p.n, "Version     : " + p.v, "Release     : " + p.r, "Architecture: " + p.a, "Install Date: " + (file && !db[p.n] ? "(not installed)" : "Mon 14 Dec 2026 08:01:00 AM PKT"), "Size        : " + Object.keys(p.files).reduce(function (s, k) { return s + p.files[k].length; }, 0), "License     : GPL", "Summary     : " + p.sum].join("\n");
}
function install(p, old, notes) {
Object.keys(p.files).forEach(function (f) {
var n = get(f);
if (old && n && /^\/etc\//.test(f) && old.files[f] != null && n.t !== old.files[f]) { if (p.files[f] !== old.files[f]) { mkfile(f + ".rpmnew", p.files[f]); notes.push("warning: " + f + " created as " + f + ".rpmnew"); } return; }
mkfile(f, p.files[f]);
});
db[p.n] = { n: p.n, v: p.v, r: p.r, a: p.a, files: p.files, req: p.req, sum: p.sum };
}
function bar(n) { return pad(n, 28) + "########################################### [100%]"; }
function rpm(a) {
var o = a[0] || "", args = a.slice(1);
if (!o) return "rpm: no operation given (try -q, -i, -U, -e or -V)";
if (/^-q/.test(o)) {
var f = /f/.test(o), pk = /p/.test(o), all = /a/.test(o), i = /i/.test(o), l = /l/.test(o);
if (all) return Object.keys(db).map(function (k) { return full(db[k]); }).join("\n");
if (!args.length) return "rpm: no arguments given for query";
return args.map(function (x) {
if (f) { var w = owner(abs(x)); return w ? full(w) : (get(x) ? "file " + abs(x) + " is not owned by any package" : "error: file " + abs(x) + ": No such file or directory"); }
var p = pk ? fileRpm(x) : db[x] || db[(parsePkg(x + ".rpm") || {}).n];
if (pk && !p) return "error: open of " + x + " failed: No such file or directory";
if (!p) return "package " + x + " is not installed";
return i ? info(p, pk) : l ? (Object.keys(p.files).join("\n") || "(contains no files)") : full(p);
}).join("\n");
}
if (/^-[iU]/.test(o)) {
var U2 = /^-U/.test(o), out = [], plist = [];
for (var j = 0; j < args.length; j++) { var p2 = fileRpm(args[j]); if (!p2) return "error: open of " + args[j] + " failed: No such file or directory"; plist.push(p2); }
if (!plist.length) return "rpm: no packages given for install";
for (j = 0; j < plist.length; j++) {
var p = plist[j], cur = db[p.n];
if (cur) { var c = vcmp(cur.v + "-" + cur.r, p.v + "-" + p.r); if (c === 0) return "Preparing...                ########################################### [100%]\n\tpackage " + full(p) + " is already installed"; if (c > 0) return "Preparing...                ########################################### [100%]\n\tpackage " + full(cur) + " (which is newer than " + full(p) + ") is already installed"; if (!U2) return "Preparing...                ########################################### [100%]\n\tfile " + Object.keys(p.files)[0] + " from install of " + full(p) + " conflicts with file from package " + full(cur); }
var miss = p.req.filter(function (r) { return !db[r] && !plist.some(function (q) { return q.n === r; }); });
if (miss.length) return "error: Failed dependencies:\n" + miss.map(function (r) { return "\t" + r + " is needed by " + full(p); }).join("\n");
}
out.push("Preparing...                ########################################### [100%]");
plist.forEach(function (p, k) { var old = db[p.n], notes = []; if (old) Object.keys(old.files).forEach(function (f) { if (p.files[f] == null) rmPath(f); }); install(p, old, notes); out = out.concat(notes); out.push(pad("   " + (k + 1) + ":" + p.n, 28) + "########################################### [100%]"); });
return out.join("\n");
}
if (o === "-e") {
if (!args.length) return "rpm: no packages given for erase";
var res = [];
for (var e = 0; e < args.length; e++) {
var p3 = db[args[e]] || db[(parsePkg(args[e] + ".rpm") || {}).n]; if (!p3) return "error: package " + args[e] + " is not installed";
var need = Object.keys(db).filter(function (k) { return db[k].req.indexOf(p3.n) >= 0 && args.indexOf(k) < 0; });
if (need.length) return "error: Failed dependencies:\n" + need.map(function (k) { return "\t" + p3.n + " is needed by (installed) " + full(db[k]); }).join("\n");
Object.keys(p3.files).forEach(function (f) { var n = get(f); if (!n) return; if (/^\/etc\//.test(f) && n.t !== p3.files[f]) { var q = parent(f); q.dir.k[q.name + ".rpmsave"] = n; delete q.dir.k[q.name]; res.push("warning: " + f + " saved as " + f + ".rpmsave"); } else rmPath(f); });
delete db[p3.n];
}
return res.join("\n");
}
if (o === "-V") {
var p4_ = db[args[0]]; if (!p4_) return "package " + args[0] + " is not installed";
return Object.keys(p4_.files).map(function (f) { var n = get(f), c = /^\/etc\//.test(f) ? "c" : " "; if (!n) return "missing   " + c + " " + f; return n.t !== p4_.files[f] ? "S.5....T.  " + c + " " + f : ""; }).filter(Boolean).join("\n");
}
return "rpm: unknown option " + o;
}
function rmPath(p) { var q = parent(p); if (q.dir && q.dir.k[q.name]) delete q.dir.k[q.name]; }
function mstr(n) { var s = n.d ? "d" : "-", r = "rwxrwxrwx"; for (var i = 8; i >= 0; i--) s += (n.m >> i) & 1 ? r[8 - i] : "-"; if (n.m & 512) s = s.slice(0, 9) + (n.m & 1 ? "t" : "T"); return s; }
function chmodApply(m, spec) {
if (/^[0-7]{3,4}$/.test(spec)) return parseInt(spec, 8);
var ok2 = true;
spec.split(",").forEach(function (part) {
var mm = part.match(/^([ugoa]*)([-+=])([rwx]*)$/); if (!mm) { ok2 = false; return; }
var who = mm[1] || "a", bits = (mm[3].indexOf("r") >= 0 ? 4 : 0) | (mm[3].indexOf("w") >= 0 ? 2 : 0) | (mm[3].indexOf("x") >= 0 ? 1 : 0);
[["u", 6], ["g", 3], ["o", 0]].forEach(function (w) { if (who.indexOf(w[0]) < 0 && who.indexOf("a") < 0) return; var b = bits << w[1], all = 7 << w[1]; m = mm[2] === "+" ? m | b : mm[2] === "-" ? m & ~b : (m & ~all) | b; });
});
return ok2 ? m : null;
}
self.chmodApply = chmodApply; self.mstr = mstr;
function ls(a) {
var fl = a.filter(function (x) { return x[0] === "-"; }).join(""), ps = a.filter(function (x) { return x[0] !== "-"; }), L = /l/.test(fl), A = /a/.test(fl), D = /d/.test(fl);
if (!ps.length) ps = ["."];
return ps.map(function (p) {
var n = get(p); if (!n) return "ls: cannot access " + p + ": No such file or directory";
if (n.d && !can(n, 4)) return "ls: cannot open directory " + p + ": Permission denied";
var items = n.d && !D ? Object.keys(n.k).sort().filter(function (k) { return A || k[0] !== "."; }).map(function (k) { return [k, n.k[k]]; }) : [[p, n]];
if (n.d && !D && A) items = [[".", n], ["..", n]].concat(items);
if (!L) return items.map(function (x) { return x[0]; }).join(self.piped ? "\n" : "  ");
return (n.d && !D ? "total " + items.length * 4 + "\n" : "") + items.map(function (x) { var q = x[1]; return mstr(q) + " " + (q.d ? 2 : 1) + " " + pad(q.o, 6) + " " + pad(q.g, 6) + " " + ("     " + (q.d ? 4096 : (q.t || "").length)).slice(-5) + " Dec 14 10:15 " + x[0]; }).join("\n");
}).join("\n");
}
function svcName(n) { return { smb: "smbd", nmb: "nmbd", nfs: "nfsd", named: "named", dhcpd: "dhcpd", httpd: "httpd", squid: "squid", vsftpd: "vsftpd", sendmail: "sendmail", sshd: "sshd", rpcbind: "rpcbind" }[n] || n; }
function service(a) {
var n = a[0], act = a[1];
if (!n || !(n in self.SVC) || (self.SVC[n] && !db[self.SVC[n]])) return n + ": unrecognized service";
var s = svc[n] = svc[n] || { on: false, boot: false }, lab = function (t) { return pad(t, 50) + "[  OK  ]"; };
if (n === "iptables") { if (act === "stop") { s.on = false; return lab("iptables: Flushing firewall rules:") + "\n" + lab("iptables: Setting chains to policy ACCEPT: filter"); } if (act === "status") return s.on ? "Table: filter\nChain INPUT (policy ACCEPT)\n... (rules listed)" : "iptables: Firewall is not running."; }
if (act === "start") { if (s.on && n !== "network") return lab("Starting " + svcName(n) + ":") ; s.on = true; return lab("Starting " + svcName(n) + ":"); }
if (act === "stop") { var w = s.on; s.on = false; return w ? lab("Stopping " + svcName(n) + ":") : pad("Stopping " + svcName(n) + ":", 50) + "[FAILED]"; }
if (act === "restart") { var w2 = s.on; s.on = true; return (w2 ? lab("Stopping " + svcName(n) + ":") : pad("Stopping " + svcName(n) + ":", 50) + "[FAILED]") + "\n" + lab("Starting " + svcName(n) + ":"); }
if (act === "status") return svcName(n) + (s.on ? " (pid " + (2400 + n.length * 7) + ") is running..." : " is stopped");
return "Usage: service " + n + " {start|stop|restart|status}";
}
function sudoOK(u) { var t = (get("/etc/sudoers") || {}).t || ""; return t.split("\n").some(function (l) { var m = l.trim().match(/^(%?)(\S+)\s+ALL\s*=\s*\(ALL\)\s+(NOPASSWD:\s*)?ALL$/); return m && (m[1] ? G[m[2]] && G[m[2]].mem.indexOf(u) >= 0 : m[2] === u); }); }
function dateOf(days) { var d = new Date(days * 864e5); return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " + ("0" + d.getUTCDate()).slice(-2) + ", " + d.getUTCFullYear(); }
function needRoot(c) { return U[self.user].uid === 0 ? null : c + ": Permission denied."; }
function exec(line) {
var red = null, m = line.match(/^(.*?)\s*(>>?)\s*(\S+)\s*$/);
if (m && !/^\s*(cat|echo|ls|rpm|grep|id|whoami|head|tail|hostname|pwd|history|chage|uname|date|ifconfig)\b/.test(m[1])) m = null;
if (m) { line = m[1]; red = [m[2], m[3]]; if (/^\s*cat\s*$/.test(line)) return "(In a real shell, cat > file waits for you to type lines and saves them when you press Ctrl+D. Here, use: echo \"some text\" >> " + red[1] + ")"; }
var pipe = line.split(/\s*\|\s*/); self.piped = pipe.length > 1 || !!red; var out = cmd(pipe[0].trim());
for (var k = 1; k < pipe.length; k++) {
var g = tok(pipe[k]); if (g[0] !== "grep") return "Only | grep is supported here.";
var inv = g[1] === "-v", pat = inv ? g[2] : g[1];
out = String(out).split("\n").filter(function (l) { return (l.indexOf(pat || "") >= 0) !== inv; }).join("\n");
}
if (red) {
var q = parent(red[1]); if (!q.dir || !q.dir.d) return "bash: " + red[1] + ": No such file or directory";
var ex = q.dir.k[q.name];
if (ex ? !can(ex, 2) : !can(q.dir, 2)) return "bash: " + red[1] + ": Permission denied";
if (!ex) ex = q.dir.k[q.name] = { d: 0, t: "", m: 420, o: self.user, g: self.user };
ex.t = red[0] === ">>" ? ex.t + out + (out ? "\n" : "") : out + (out ? "\n" : "");
return "";
}
return out;
}
function tok(s) { var out = [], re = /"([^"]*)"|'([^']*)'|(\S+)/g, m; while ((m = re.exec(s))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]); return out; }
function cmd(line) {
var a = tok(line), c = a.shift(), u = U[self.user];
if (!c) return "";
switch (c) {
case "help": return "Commands here: pwd cd ls mkdir touch cat head tail echo rm cp mv chmod chown chgrp whoami id hostname ifconfig\nuseradd userdel passwd groupadd gpasswd su exit sudo chage visudo rpm service chkconfig grep history uname clear\nRedirect with > or >>, and filter with | grep.";
case "pwd": return self.cwd;
case "cd": var t = get(a[0] || "~"); if (!t) return "bash: cd: " + a[0] + ": No such file or directory"; if (!t.d) return "bash: cd: " + a[0] + ": Not a directory"; if (!can(t, 1)) return "bash: cd: " + a[0] + ": Permission denied"; self.cwd = abs(a[0] || "~"); return "";
case "ls": return ls(a);
case "mkdir": var pflag = a[0] === "-p"; if (pflag) a.shift(); if (!a.length) return "mkdir: missing operand";
return a.map(function (p) { var q = parent(p); if (get(p)) return pflag ? "" : "mkdir: cannot create directory `" + p + "': File exists"; if (!q.dir) { if (pflag) { mkdirs(p, self.user); return ""; } return "mkdir: cannot create directory `" + p + "': No such file or directory"; } if (!can(q.dir, 2)) return "mkdir: cannot create directory `" + p + "': Permission denied"; q.dir.k[q.name] = { d: 1, k: {}, m: u.uid ? 509 : 493, o: self.user, g: self.user }; return ""; }).filter(Boolean).join("\n");
case "touch": return a.map(function (p) { var q = parent(p); if (!q.dir) return "touch: cannot touch `" + p + "': No such file or directory"; if (q.dir.k[q.name]) return ""; if (!can(q.dir, 2)) return "touch: cannot touch `" + p + "': Permission denied"; q.dir.k[q.name] = { d: 0, t: "", m: u.uid ? 436 : 420, o: self.user, g: self.user }; return ""; }).filter(Boolean).join("\n");
case "cat": if (!a.length) return "(cat with no file waits for typing. Here, use: echo \"text\" >> file)"; return a.map(function (p) { var n = get(p); if (!n) return "cat: " + p + ": No such file or directory"; if (n.d) return "cat: " + p + ": Is a directory"; if (!can(n, 4)) return "cat: " + p + ": Permission denied"; return n.t.replace(/\n$/, ""); }).join("\n");
case "echo": return a.join(" ");
case "rm": var r = a.some(function (x) { return /^-.*r/.test(x); }); return a.filter(function (x) { return x[0] !== "-"; }).map(function (p) { var q = parent(p), n = get(p); if (!n) return "rm: cannot remove `" + p + "': No such file or directory"; if (n.d && !r) return "rm: cannot remove `" + p + "': Is a directory"; if (!can(q.dir, 2)) return "rm: cannot remove `" + p + "': Permission denied"; delete q.dir.k[q.name]; return ""; }).filter(Boolean).join("\n");
case "cp": case "mv": if (a.length < 2) return c + ": missing file operand"; var src = get(a[0]); if (!src) return c + ": cannot stat `" + a[0] + "': No such file or directory"; var dst = get(a[1]), tq = dst && dst.d ? parent(abs(a[1]) + "/" + abs(a[0]).split("/").pop()) : parent(a[1]); if (!tq.dir) return c + ": cannot create `" + a[1] + "': No such file or directory";
tq.dir.k[tq.name] = c === "mv" ? src : JSON.parse(JSON.stringify(src)); if (c === "mv") { var sq = parent(a[0]); delete sq.dir.k[sq.name]; } return "";
case "chmod": var R = a[0] === "-R"; if (R) a.shift(); if (a.length < 2) return "chmod: missing operand";
return a.slice(1).map(function (p) { var n = get(p); if (!n) return "chmod: cannot access `" + p + "': No such file or directory"; if (u.uid && n.o !== self.user) return "chmod: changing permissions of `" + p + "': Operation not permitted"; var v = chmodApply(n.m, a[0]); if (v == null) return "chmod: invalid mode: `" + a[0] + "'"; (function set(x) { x.m = chmodApply(x.m, a[0]); if (R && x.d) Object.keys(x.k).forEach(function (k) { set(x.k[k]); }); })(n); return ""; }).filter(Boolean).join("\n");
case "chown": case "chgrp": if (needRoot(c)) return c + ": changing ownership: Operation not permitted"; if (a[0] === "-R") a.shift(); var spec = a[0] || "", us = c === "chgrp" ? null : spec.split(":")[0], gs = c === "chgrp" ? spec : spec.split(":")[1];
if (us && !U[us]) return c + ": invalid user: `" + spec + "'"; if (gs && !G[gs]) return c + ": invalid group: `" + spec + "'";
return a.slice(1).map(function (p) { var n = get(p); if (!n) return c + ": cannot access `" + p + "': No such file or directory"; if (us) n.o = us; if (gs) n.g = gs; return ""; }).filter(Boolean).join("\n");
case "whoami": return self.user;
case "id": var nm = a[0] || self.user, x = U[nm]; if (!x) return "id: " + nm + ": No such user"; var gr = Object.keys(G).filter(function (g) { return G[g].gid === x.gid || G[g].mem.indexOf(nm) >= 0; }).sort(function (p, q) { return (G[p].gid !== x.gid) - (G[q].gid !== x.gid); }); return "uid=" + x.uid + "(" + nm + ") gid=" + x.gid + "(" + Object.keys(G).filter(function (g) { return G[g].gid === x.gid; })[0] + ") groups=" + gr.map(function (g) { return G[g].gid + "(" + g + ")"; }).join(",");
case "hostname": if (!a.length) return host; if (a[0] === "-s") return host.split(".")[0]; if (needRoot("hostname")) return "hostname: you must be root to change the host name"; host = a[0]; return "";
case "uname": return a[0] === "-r" ? "2.6.32-71.el6.i686" : "Linux";
case "ifconfig": if (a.length >= 2) { if (needRoot("ifconfig")) return "SIOCSIFADDR: Permission denied"; if (!p4(a[1])) return a[1] + ": Unknown host"; ip = a[1]; return ""; } return "eth0      Link encap:Ethernet  HWaddr 08:00:27:3A:1C:5E\n          inet addr:" + ip + "  Bcast:" + ip.replace(/\.\d+$/, ".255") + "  Mask:255.255.255.0\n          UP BROADCAST RUNNING MULTICAST  MTU:1500  Metric:1";
case "useradd": if (needRoot("useradd")) return "useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.";
var o = {}, nmu = null; for (var i = 0; i < a.length; i++) { if (a[i] === "-u") o.uid = +a[++i]; else if (a[i] === "-c") o.c = a[++i]; else if (a[i] === "-s") o.sh = a[++i]; else if (a[i] === "-d") o.home = a[++i]; else if (a[i] === "-m") ; else nmu = a[i]; }
if (!nmu) return "Usage: useradd [options] LOGIN"; if (U[nmu]) return "useradd: user '" + nmu + "' already exists"; addUser(nmu, o); writeAcct(); return "";
case "userdel": if (needRoot("userdel")) return "userdel: Permission denied."; var rr = a[0] === "-r"; if (rr) a.shift(); if (!U[a[0]]) return "userdel: user '" + a[0] + "' does not exist"; if (rr) rmPath(U[a[0]].home); delete U[a[0]]; if (G[a[0]] && !G[a[0]].mem.length) delete G[a[0]]; writeAcct(); return "";
case "passwd": var who = a.filter(function (x) { return x[0] !== "-"; })[0] || self.user, fl = a.filter(function (x) { return x[0] === "-"; })[0];
if (!U[who]) return "passwd: Unknown user name '" + who + "'."; if (who !== self.user && u.uid) return "passwd: Only root can specify a user name.";
if (fl === "-S") { var w = U[who]; return who + " " + (w.lock ? "LK" : w.pw ? "PS" : "NP") + " 2026-12-14 " + w.min + " " + w.max + " " + w.warn + " -1 (" + (w.lock ? "Password locked." : w.pw ? "Password set, SHA512 crypt." : "Empty password.") + ")"; }
if (fl === "-l" || fl === "-u") { if (u.uid) return "passwd: Only root can do that."; U[who].lock = fl === "-l"; writeAcct(); return (fl === "-l" ? "Locking" : "Unlocking") + " password for user " + who + ".\npasswd: Success"; }
U[who].pw = "$6$" + who.slice(0, 4) + "salt$4fX..."; U[who].last = 20801; writeAcct(); return "Changing password for user " + who + ".\nNew password: (typed, not shown)\nRetype new password: (typed, not shown)\npasswd: all authentication tokens updated successfully.";
case "groupadd": if (needRoot("groupadd")) return "groupadd: Permission denied."; if (!a[0]) return "Usage: groupadd GROUP"; if (G[a[0]]) return "groupadd: group '" + a[0] + "' already exists"; G[a[0]] = { gid: nextGid(), mem: [], adm: [] }; writeAcct(); return "";
case "gpasswd": var gg = G[a[2]]; if (!gg) return "gpasswd: group '" + a[2] + "' does not exist in /etc/group"; if (u.uid && gg.adm.indexOf(self.user) < 0) return "gpasswd: Permission denied.";
if (a[0] === "-a") { if (!U[a[1]]) return "gpasswd: user '" + a[1] + "' does not exist"; if (gg.mem.indexOf(a[1]) < 0) gg.mem.push(a[1]); writeAcct(); return "Adding user " + a[1] + " to group " + a[2]; }
if (a[0] === "-d") { gg.mem = gg.mem.filter(function (x) { return x !== a[1]; }); writeAcct(); return "Removing user " + a[1] + " from group " + a[2]; }
if (a[0] === "-A") { gg.adm = a[1].split(","); return ""; } return "Usage: gpasswd -a USER GROUP | -d USER GROUP | -A USER GROUP";
case "su": var tu = a.filter(function (x) { return x !== "-"; })[0] || "root"; if (!U[tu]) return "su: user " + tu + " does not exist"; if (u.uid && U[tu].lock) return "Password: \nsu: incorrect password"; self.stack.push([self.user, self.cwd]); self.user = tu; if (a[0] === "-") self.cwd = U[tu].home; return u.uid ? "Password: (" + tu + "'s password)" : "";
case "exit": case "logout": if (!self.stack.length) return "(this is the first shell: nothing to exit to)"; var st = self.stack.pop(); self.user = st[0]; self.cwd = st[1]; return "logout";
case "sudo": if (!a.length) return "usage: sudo command"; if (!u.uid) return cmd(a.join(" ")); if (!sudoOK(self.user)) return "[sudo] password for " + self.user + ": \n" + self.user + " is not in the sudoers file.  This incident will be reported."; self.stack.push([self.user, self.cwd]); self.user = "root"; var r2 = cmd(a.map(function (x) { return /\s/.test(x) ? '"' + x + '"' : x; }).join(" ")); var b = self.stack.pop(); self.user = b[0]; return "[sudo] password for " + b[0] + ": \n" + r2;
case "visudo": if (needRoot("visudo")) return "visudo: /etc/sudoers: Permission denied"; return a[0] === "-c" ? "/etc/sudoers: parsed OK" : "(visudo opens /etc/sudoers in vi. Here, add a line with: echo \"smith ALL=(ALL) ALL\" >> /etc/sudoers)";
case "chage": var cu = U[a[a.length - 1]]; if (!cu) return "chage: user '" + a[a.length - 1] + "' does not exist in /etc/passwd"; if (u.uid) return "chage: Permission denied.";
if (a[0] === "-l") { var ex2 = cu.max >= 99999 ? "never" : dateOf(cu.last + cu.max); return ["Last password change\t\t\t\t\t: " + dateOf(cu.last), "Password expires\t\t\t\t\t: " + ex2, "Password inactive\t\t\t\t\t: never", "Account expires\t\t\t\t\t\t: never", "Minimum number of days between password change\t\t: " + cu.min, "Maximum number of days between password change\t\t: " + cu.max, "Number of days of warning before password expires\t: " + cu.warn].join("\n"); }
for (var j = 0; j < a.length - 1; j++) { var v = +a[j + 1]; if (a[j] === "-M") cu.max = v; else if (a[j] === "-m") cu.min = v; else if (a[j] === "-W") cu.warn = v; else if (a[j] === "-d") cu.last = v; else continue; j++; if (!(v >= 0)) return "chage: invalid numeric argument"; }
writeAcct(); return "";
case "rpm": if (needRoot("rpm") && !/^-q/.test(a[0] || "")) return "error: can't create transaction lock on /var/lib/rpm/__db.000 (Permission denied)"; return rpm(a);
case "service": if (needRoot("service") && a[1] !== "status") return "You need to be root to do that."; return service(a);
case "chkconfig": if (!a[0]) return ""; if (a[0] === "--list") return Object.keys(svc).map(function (k) { return pad(k, 16) + "0:off\t1:off\t2:" + (svc[k].boot ? "on" : "off") + "\t3:" + (svc[k].boot ? "on" : "off") + "\t4:" + (svc[k].boot ? "on" : "off") + "\t5:" + (svc[k].boot ? "on" : "off") + "\t6:off"; }).join("\n"); if (!(a[0] in self.SVC) || (self.SVC[a[0]] && !db[self.SVC[a[0]]])) return "error reading information on service " + a[0] + ": No such file or directory"; (svc[a[0]] = svc[a[0]] || { on: false }).boot = a[1] === "on"; return "";
case "grep": var gf = get(a[1] || ""); if (!a[1]) return "Usage: grep PATTERN FILE"; if (!gf) return "grep: " + a[1] + ": No such file or directory"; if (!can(gf, 4)) return "grep: " + a[1] + ": Permission denied"; return gf.t.split("\n").filter(function (l) { return l.indexOf(a[0]) >= 0; }).join("\n");
case "head": case "tail": var nn = 10; if (/^-n?\d+$/.test(a[0] || "")) nn = +a.shift().replace(/\D/g, ""); else if (a[0] === "-n") { a.shift(); nn = +a.shift(); } var hf = get(a[0] || ""); if (!a[0]) return "Usage: " + c + " FILE"; if (!hf || hf.d) return c + ": cannot open `" + a[0] + "' for reading: No such file or directory"; if (!can(hf, 4)) return c + ": cannot open `" + a[0] + "' for reading: Permission denied"; var hl = hf.t.replace(/\n$/, "").split("\n"); return (c === "head" ? hl.slice(0, nn) : hl.slice(-nn)).join("\n");
case "history": return self.hist.map(function (x, i) { return pad(String(i + 1), 5) + x; }).join("\n");
case "date": return "Mon Dec 14 10:20:00 PKT 2026";
case "shutdown": case "halt": case "reboot": case "init": return needRoot(c) || "(the simulator does not shut down; try the shutdown tab on Lab 1)";
default: return "bash: " + c + ": command not found";
}
}
self.exec = function (line) { self.hist.push(line); return exec(line); };
self.get = get; self.abs = abs; self.prompt = function () { var u = self.user, d = self.cwd === U[u].home ? "~" : self.cwd === "/" ? "/" : self.cwd.split("/").pop(); return "[" + u + "@" + host.split(".")[0] + " " + d + "]" + (U[u].uid ? "$ " : "# "); };
return self;
}
function parsePkg(f) { var m = String(f).trim().match(/^(.+)-([^-]+)-([^-]+)\.([^.]+)\.rpm$/); return m ? { n: m[1], v: m[2], r: m[3], a: m[4] } : null; }
function vcmp(a, b) { // rpm-like version compare
var A = String(a).match(/\d+|[a-z]+/gi) || [], B = String(b).match(/\d+|[a-z]+/gi) || [];
for (var i = 0; i < Math.max(A.length, B.length); i++) {
var x = A[i], y = B[i]; if (x == null) return -1; if (y == null) return 1;
var nx = /^\d/.test(x), ny = /^\d/.test(y);
if (nx && !ny) return 1; if (!nx && ny) return -1;
if (nx) { var d = (+x) - (+y); if (d) return d > 0 ? 1 : -1; } else if (x !== y) return x > y ? 1 : -1;
}
return 0;
}
LT.sna.Sys = Sys; LT.sna.vcmp = vcmp; LT.sna.parsePkg = parsePkg;
LT.register("term", function (el, cfg) {
var sys = Sys(cfg), scr = h("div.ls-term", { role: "log", "aria-live": "polite" }), pr = h("span.p"), inp = LT.input("", { label: "command", ph: "type a command, then Enter" }), hi = -1;
var tasks = cfg.tasks || [], done = {}, tl = h("ol.lt-note");
function go(line) {
var p = sys.prompt(), out;
if (line.trim() === "clear") { scr.innerHTML = ""; out = ""; }
else out = sys.exec(line);
if (line.trim() !== "clear") { scr.appendChild(h("div", h("span.p", p), line)); if (out) scr.appendChild(h("div" + (/(^bash|^error|: cannot|Permission denied|invalid|No such|unrecognized|not in the sudoers|Failed dependencies)/.test(out) ? ".e" : ""), out)); }
scr.scrollTop = scr.scrollHeight; pr.textContent = sys.prompt(); check();
}
function test(c) { // c: {file,has} {user} {pkg,v} {mode:[path,octal]} {group:[g,user]} {svc} {gone}
var n;
if (c.file) { n = sys.get(c.file); return !!n && (c.has == null || (n.t || "").indexOf(c.has) >= 0) && (c.dir == null || !!n.d === c.dir); }
if (c.gone) return !sys.get(c.gone);
if (c.user) { var u = sys.U[c.user]; return !!u && (c.uid == null || u.uid === c.uid) && (c.sh == null || u.sh === c.sh) && (c.lock == null || u.lock === c.lock) && (c.pw == null || !!u.pw === c.pw) && (c.max == null || u.max === c.max); }
if (c.nouser) return !sys.U[c.nouser];
if (c.pkg) { var p = sys.db[c.pkg]; return c.v === null ? !p : !!p && (c.v == null || p.v === c.v); }
if (c.mode) { n = sys.get(c.mode[0]); return !!n && (n.m & 511) === parseInt(c.mode[1], 8); }
if (c.group) { var g = sys.G[c.group[0]]; return !!g && (!c.group[1] || g.mem.indexOf(c.group[1]) >= 0); }
if (c.svc) return !!(sys.svc[c.svc] && sys.svc[c.svc].on) && (!c.boot || sys.svc[c.svc].boot);
if (c.as) return sys.user === c.as;
if (c.hist) return sys.hist.some(function (x) { return new RegExp(c.hist).test(x); });
return false;
}
function check() { tl.innerHTML = ""; tasks.forEach(function (t, i) { var okk = false; try { okk = test(t[1]); } catch (e) {} if (okk) done[i] = 1; tl.appendChild(h("li", { html: (done[i] ? '<b class="ls-ok">✔</b> ' : "") + t[0] })); }); }
inp.addEventListener("keydown", function (e) {
if (e.key === "Enter") { var v = inp.value; inp.value = ""; hi = -1; go(v); }
else if (e.key === "ArrowUp") { var H = sys.hist; if (H.length) { hi = hi < 0 ? H.length - 1 : Math.max(0, hi - 1); inp.value = H[hi]; } e.preventDefault(); }
});
pr.textContent = sys.prompt();
var quick = (cfg.try || []).map(function (c) { return LT.btn(c, function () { go(c); }, "ghost"); });
el.append(scr, h("label.ls-in", pr, inp), LT.row(LT.btn("Run", function () { var v = inp.value; inp.value = ""; go(v); }, "primary")), quick.length ? h("div.lt-acts", h("span.lt-note", "Try: "), quick) : null, tasks.length ? h("div", h("b", "Tasks"), tl) : null);
(cfg.run || []).forEach(function (c) { go(c); });
if (!cfg.run) { scr.appendChild(h("div", "Red Hat Enterprise Linux Server release 6.0 (practice shell). Type help for the commands it knows.")); }
check();
});
/* ---------- Lab 1: disk plan and shutdown ---------- */
LT.register("vmplan", function (el, cfg) {
var parts = (cfg.parts || [["/boot", 500, "ext4"], ["/", 10000, "ext4"], ["swap", 4000, "swap"]]).map(function (p) { return p.slice(); });
var disk = LT.input(cfg.disk || 20, { type: "number", min: 1, label: "disk size in GB", size: 5 }), ram = LT.input(cfg.ram || 1024, { type: "number", min: 128, label: "RAM in MB", size: 6 });
var list = h("div"), bar = h("div.ls-bar"), out = LT.out(), err = LT.err();
function draw() {
list.innerHTML = "";
parts.forEach(function (p, i) {
var mp = LT.input(p[0], { label: "mount point " + (i + 1), size: 8, on: function () { p[0] = mp.value.trim(); calc(); } }),
sz = LT.input(p[1], { type: "number", min: 1, label: "size in MB " + (i + 1), size: 7, on: function () { p[1] = +sz.value; calc(); } }),
fs = LT.select(["ext4", "ext3", "xfs", "swap"], p[2], function () { p[2] = fs.value; calc(); }, "file system " + (i + 1));
list.appendChild(LT.row(mp, sz, fs, LT.btn("Remove", function () { parts.splice(i, 1); draw(); })));
});
calc();
}
var calc = run(function () {
var D = +disk.value * 1024, R = +ram.value, msgs = [];
if (!(D > 0) || !(R > 0)) { err.textContent = "Type a disk size and a RAM size above zero."; return; }
var used = 0, bad = parts.filter(function (p) { return !(p[1] > 0); });
if (bad.length) { err.textContent = "Every partition needs a size above zero (in MB)."; return; }
bar.innerHTML = "";
parts.forEach(function (p, i) { used += p[1]; bar.appendChild(h("span.b" + (i % 4), { style: { flex: String(p[1]) }, title: p[0] }, p[0] + " " + p[1])); });
if (used < D) bar.appendChild(h("span.bf", { style: { flex: String(D - used) } }, "free " + (D - used)));
var mps = parts.map(function (p) { return p[0]; }), sw = parts.filter(function (p) { return p[2] === "swap"; }), swSize = sw.reduce(function (s, p) { return s + p[1]; }, 0);
var rec = R <= 2048 ? 2 * R : R <= 8192 ? R : 4096;
msgs.push([used <= D, "Space used: " + used + " MB of " + D + " MB" + (used > D ? ". The plan does not fit on the disk." : ".")]);
msgs.push([mps.indexOf("/") >= 0, "A root partition <code>/</code> is " + (mps.indexOf("/") >= 0 ? "there." : "missing. The installer will not go on without it.")]);
msgs.push([mps.indexOf("/boot") >= 0, "<code>/boot</code> " + (mps.indexOf("/boot") >= 0 ? "is its own small partition, so GRUB can always read the kernel." : "is not separate. That works, but labs keep it apart for safety.")]);
msgs.push([sw.length > 0 && swSize >= rec / 2, sw.length ? "Swap: " + swSize + " MB. A common Red Hat 6 rule for " + R + " MB RAM is about " + rec + " MB." : "No swap partition. With small RAM the system can run out of memory."]);
var dup = mps.filter(function (m, i) { return m !== "swap" && mps.indexOf(m) !== i; });
if (dup.length) msgs.push([false, "Mount point <code>" + LT.esc(dup[0]) + "</code> is used twice."]);
parts.forEach(function (p) { if (p[2] === "swap" && p[0] !== "swap") msgs.push([false, "A swap partition has no mount point. Write <code>swap</code> as its name."]); if (p[2] !== "swap" && p[0][0] !== "/") msgs.push([false, "<code>" + LT.esc(p[0]) + "</code> is not a valid mount point. It must start with <code>/</code>."]); });
out.innerHTML = ""; out.appendChild(steps(msgs));
out.appendChild(LT.table(["Partition", "Device", "GRUB name"], parts.map(function (p, i) { return ["<code>" + LT.esc(p[0]) + "</code>", "/dev/sda" + (i + 1), "(hd0," + i + ")"]; })));
out.appendChild(LT.note("Linux counts partitions from 1 (<code>sda1</code>), GRUB counts from 0 (<code>hd0,0</code>). Both mean the same first partition."));
}, err);
disk.addEventListener("input", calc); ram.addEventListener("input", calc);
el.append(LT.row(LT.field("Disk (GB)", disk), LT.field("RAM (MB)", ram)), list, LT.row(LT.btn("Add partition", function () { parts.push(["/home", 2000, "ext4"]); draw(); })), bar, err, out);
draw();
});
LT.register("shutdown", function (el, cfg) {
var act = LT.select([["-h", "Power off (-h)"], ["-r", "Reboot (-r)"], ["-c", "Cancel a pending one (-c)"]], "-h", go, "action"),
when = LT.select([["now", "now"], ["+5", "in 5 minutes"], ["+10", "in 10 minutes"], ["22:30", "at 22:30"]], "now", go, "when"),
msg = LT.input("", { label: "message", ph: "optional message to users", on: go }), out = LT.out(), err = LT.err(), rl = h("div");
function go() {
var a = act.value, w = when.value, m = msg.value.trim(), c = "shutdown " + a + (a === "-c" ? "" : " " + w) + (m ? ' "' + m.replace(/"/g, "") + '"' : "");
var say = a === "-c" ? "Cancels a shutdown that was set for later. It does nothing if none is waiting." : (a === "-h" ? "Stops all services and powers the machine off " : "Stops all services and restarts the machine ") + (w === "now" ? "straight away." : w[0] === "+" ? "after " + w.slice(1) + " minutes. Logged-in users get a warning first, and new logins are blocked near the end." : "at " + w + " by the server clock.");
out.innerHTML = "<pre><code>" + LT.esc(c) + "</code></pre><p>" + say + "</p>" + (a !== "-c" && w === "now" ? "<p>Same result: <code>" + (a === "-h" ? "init 0</code> or <code>halt -p" : "init 6</code> or <code>reboot") + "</code>.</p>" : "");
err.textContent = /[<>|;&]/.test(m) ? "The message has shell symbols. Keep it to plain words." : "";
}
var rls = [[0, "halt", "Power off"], [1, "single user", "Repair mode, root only, no network"], [3, "multi-user text", "Normal server mode"], [5, "graphical", "Like 3, plus the desktop"], [6, "reboot", "Restart"]];
rl.appendChild(LT.table(["Runlevel", "Name", "Meaning"], rls.map(function (r) { return ["<code>init " + r[0] + "</code>", r[1], r[2]]; }), { caption: "Red Hat 6 runlevels (set in /etc/inittab)" }));
el.append(LT.row(LT.field("Action", act), LT.field("When", when), LT.field("Message", msg)), err, out, rl);
go();
});
/* ---------- Lab 2: rpm file names and upgrades ---------- */
LT.register("rpmname", function (el, cfg) {
var a = LT.input(cfg.a || "labnotes-1.0-1.noarch.rpm", { label: "installed package file", on: go }), b = LT.input(cfg.b || "labnotes-1.1-1.noarch.rpm", { label: "new package file", on: go }), out = LT.out(), err = LT.err();
var pre = (cfg.presets || []).map(function (p) { return LT.btn(p[0], function () { a.value = p[1]; b.value = p[2]; go(); }, "ghost"); });
function go() {
err.textContent = ""; out.innerHTML = "";
var P = parsePkg(a.value), Q = parsePkg(b.value);
if (!P || !Q) { err.textContent = "A package file looks like name-version-release.arch.rpm, for example bash-4.1.2-3.el6.i686.rpm."; return; }
out.appendChild(LT.table(["Part", "Installed", "New"], [["name", P.n, Q.n], ["version", P.v, Q.v], ["release", P.r, Q.r], ["arch", P.a, Q.a]].map(function (r) { return [r[0], "<code>" + LT.esc(r[1]) + "</code>", "<code>" + LT.esc(r[2]) + "</code>"]; })));
if (P.n !== Q.n) { out.appendChild(LT.note("The names differ, so these are two different packages. <code>rpm -Uvh</code> would simply install the new one beside the old.")); return; }
var c = vcmp(Q.v, P.v), r = c || vcmp(Q.r, P.r), res;
if (r > 0) res = "The new file is newer (" + (c ? "higher version" : "same version, higher release") + "). <code>rpm -Uvh</code> upgrades it and removes the old one. <code>rpm -ivh</code> would fail with a file conflict.";
else if (r === 0) res = "Same version and release. <code>rpm -Uvh</code> says the package is already installed and does nothing.";
else res = "The new file is older. <code>rpm -Uvh</code> refuses, because a newer one is installed. Only <code>--oldpackage</code> would force a downgrade.";
out.appendChild(h("p", { html: res }));
out.appendChild(LT.note("Version parts are compared piece by piece as numbers, so 1.10 is newer than 1.9. The arch <code>noarch</code> means the package has no compiled code and runs on any CPU."));
}
el.append(LT.field("Installed", a), LT.field("New file", b), pre.length ? h("div.lt-acts", pre) : null, err, out);
go();
});
/* ---------- Lab 3: permissions ---------- */
LT.register("chmod", function (el, cfg) {
var m = parseInt(cfg.mode || "644", 8), boxes = [], oct = LT.input("", { label: "octal mode", size: 5 }), sym = LT.input("", { label: "symbolic change", ph: "g+w or u=rwx,o-r", size: 14 }), out = LT.out(), err = LT.err(), tb = h("table.lt-tbl.ls-chk");
var name = cfg.file || "notes.txt", isDir = !!cfg.dir;
tb.appendChild(h("thead", h("tr", h("th", "who"), h("th", "read (4)"), h("th", "write (2)"), h("th", "run (1)"))));
var tbody = h("tbody"); tb.appendChild(tbody);
["user (owner)", "group", "others"].forEach(function (w, i) {
var tr = h("tr", h("td", w));
[4, 2, 1].forEach(function (b) { var bit = b << (6 - 3 * i), c = h("input", { type: "checkbox", "aria-label": w + " " + b }); c.addEventListener("change", function () { m = c.checked ? m | bit : m & ~bit; show(); }); boxes.push([c, bit]); tr.appendChild(h("td", c)); });
tbody.appendChild(tr);
});
function str() { var s = isDir ? "d" : "-", r = "rwxrwxrwx"; for (var i = 8; i >= 0; i--) s += (m >> i) & 1 ? r[8 - i] : "-"; return s; }
function show() {
boxes.forEach(function (b) { b[0].checked = !!(m & b[1]); });
var o = ("00" + (m & 511).toString(8)).slice(-3); oct.value = o;
var u = (m >> 6) & 7, g = (m >> 3) & 7, x = m & 7;
out.innerHTML = "<pre><code>" + str() + " 1 smith tyit 120 Dec 14 10:15 " + LT.esc(name) + "</code></pre><p>Command: <code>chmod " + o + " " + LT.esc(name) + "</code></p>" +
"<p>Owner can " + can(u) + ". Group members can " + can(g) + ". Everyone else can " + can(x) + ".</p>" +
(x & 2 ? '<p class="lt-badc">Anyone on the system can change this ' + (isDir ? "folder" : "file") + ". Mode 777 is handy in a lab but unsafe on a real server.</p>" : "");
}
function can(v) { var a = []; if (v & 4) a.push(isDir ? "list it" : "read it"); if (v & 2) a.push(isDir ? "add and delete files in it" : "change it"); if (v & 1) a.push(isDir ? "enter it" : "run it"); return a.length ? a.join(", ") : "do nothing"; }
oct.addEventListener("input", function () { if (/^[0-7]{3}$/.test(oct.value.trim())) { err.textContent = ""; m = parseInt(oct.value, 8); show(); } else err.textContent = "Octal mode is three digits from 0 to 7, like 755."; });
function applySym() {
var v = sym.value.trim(), ok2 = v && v.split(",").every(function (p) { return /^[ugoa]*[-+=][rwx]*$/.test(p); });
if (!ok2) { err.textContent = "Write who (u, g, o or a), then +, - or =, then letters r, w, x. Example: g+w"; return; }
err.textContent = ""; m = Sys({}).chmodApply(m, v); show();
}
var dirT = h("input", { type: "checkbox", "aria-label": "it is a folder" }); dirT.checked = isDir; dirT.addEventListener("change", function () { isDir = dirT.checked; show(); });
el.append(tb, LT.row(LT.field("Octal", oct), LT.field("Symbolic", sym), LT.btn("Apply", applySym), h("label", dirT, " it is a folder")), err, out,
h("div.lt-acts", (cfg.presets || ["644", "755", "700", "777"]).map(function (p) { return LT.btn(p, function () { m = parseInt(p, 8); err.textContent = ""; show(); }, "ghost"); })));
show();
});
/* ---------- Lab 3: vi modes ---------- */
LT.register("vi", function (el, cfg) {
var lines = (cfg.text || "Hello from the lab").split("\n"), r = 0, c = 0, mode = "NORMAL", cmdl = "", saved = lines.join("\n"), status = "", file = cfg.file || "notes.txt", quit = false, pend = "";
var scr = h("div.ls-vi", { tabindex: "0", role: "textbox", "aria-label": "vi editor, click and type keys" }), bar = h("div.lt-mono"), inp = LT.input("", { label: "keys", ph: "type keys here, for example i, Esc, :wq" }), log = h("p.lt-note");
function draw() {
scr.innerHTML = "";
if (quit) { scr.textContent = "[root@server ~]# (vi closed)" + (saved === lines.join("\n") ? "" : ""); bar.textContent = status; return; }
lines.forEach(function (l, i) { var d = h("div"); if (i === r) { var cc = Math.min(c, Math.max(0, l.length - (mode === "INSERT" ? 0 : 1))); d.append(l.slice(0, cc), h("span.c", l[cc] || " "), l.slice(cc + 1)); } else d.textContent = l || " "; scr.appendChild(d); });
for (var k = lines.length; k < 5; k++) scr.appendChild(h("div.t", "~"));
bar.textContent = mode === "COMMAND" ? ":" + cmdl : mode === "INSERT" ? "-- INSERT --" + (status ? "   " + status : "") : status || " ";
log.innerHTML = "Mode now: <b>" + (mode === "COMMAND" ? "command line (after :)" : mode.toLowerCase()) + "</b>. " + (mode === "NORMAL" ? "Keys are commands: <code>i</code> insert, <code>x</code> delete a letter, <code>dd</code> delete a line, <code>:</code> command line." : mode === "INSERT" ? "Keys type text. Press Esc to go back to normal mode." : "Type <code>w</code>, <code>q</code>, <code>wq</code> or <code>q!</code> and press Enter.");
}
function key(k) {
if (quit) { if (k === "Enter" || k === "r") { quit = false; status = '"' + file + '" ' + lines.length + "L"; } draw(); return; }
status = status && mode !== "INSERT" ? "" : status;
var L = lines[r];
if (mode === "INSERT") {
if (k === "Escape") { mode = "NORMAL"; c = Math.max(0, c - 1); status = ""; }
else if (k === "Enter") { lines.splice(r + 1, 0, L.slice(c)); lines[r] = L.slice(0, c); r++; c = 0; }
else if (k === "Backspace") { if (c > 0) { lines[r] = L.slice(0, c - 1) + L.slice(c); c--; } }
else if (k.length === 1) { lines[r] = L.slice(0, c) + k + L.slice(c); c++; }
} else if (mode === "COMMAND") {
if (k === "Escape") { mode = "NORMAL"; cmdl = ""; }
else if (k === "Backspace") { cmdl = cmdl.slice(0, -1); if (!cmdl) mode = "NORMAL"; }
else if (k === "Enter") {
var cm = cmdl.trim(); mode = "NORMAL"; cmdl = "";
var dirty = saved !== lines.join("\n");
if (cm === "w" || cm === "wq" || cm === "x") { saved = lines.join("\n"); status = '"' + file + '" ' + lines.length + "L, " + saved.length + "C written"; if (cm !== "w") { quit = true; status = "Saved and closed."; } }
else if (cm === "q") { if (dirty) status = "E37: No write since last change (add ! to override)"; else { quit = true; status = "Closed."; } }
else if (cm === "q!") { lines = saved.split("\n"); r = c = 0; quit = true; status = "Closed without saving. Changes are lost."; }
else if (/^\d+$/.test(cm)) { r = Math.min(lines.length, Math.max(1, +cm)) - 1; c = 0; }
else if (cm === "set nu") status = "(line numbers on)";
else status = "E492: Not an editor command: " + cm;
} else if (k.length === 1) cmdl += k;
} else {
var p = pend; pend = "";
if (k === "i") mode = "INSERT"; else if (k === "a") { mode = "INSERT"; c = Math.min(L.length, c + 1); } else if (k === "A") { mode = "INSERT"; c = L.length; }
else if (k === "o") { lines.splice(r + 1, 0, ""); r++; c = 0; mode = "INSERT"; } else if (k === "O") { lines.splice(r, 0, ""); c = 0; mode = "INSERT"; }
else if (k === ":") { mode = "COMMAND"; cmdl = ""; }
else if (k === "h" || k === "ArrowLeft") c = Math.max(0, c - 1); else if (k === "l" || k === "ArrowRight") c = Math.min(Math.max(0, L.length - 1), c + 1);
else if (k === "j" || k === "ArrowDown") r = Math.min(lines.length - 1, r + 1); else if (k === "k" || k === "ArrowUp") r = Math.max(0, r - 1);
else if (k === "0") c = 0; else if (k === "$") c = Math.max(0, L.length - 1);
else if (k === "x") lines[r] = L.slice(0, c) + L.slice(c + 1);
else if (k === "d") { if (p === "d") { lines.splice(r, 1); if (!lines.length) lines = [""]; r = Math.min(r, lines.length - 1); c = 0; } else pend = "d"; }
else if (k === "u") { lines = saved.split("\n"); r = Math.min(r, lines.length - 1); status = "(undo: back to the last saved text)"; }
else if (k === "Escape") status = "(already in normal mode)";
else if (k.length === 1) status = "In normal mode \"" + k + "\" is not a typing key. Press i to insert text.";
r = Math.min(r, lines.length - 1);
}
draw();
}
scr.addEventListener("keydown", function (e) { if (e.ctrlKey || e.metaKey || e.key === "Tab") return; e.preventDefault(); key(e.key); });
function feed(s) { var toks = s.match(/<esc>|<cr>|./gi) || []; toks.forEach(function (t) { key(/^<esc>$/i.test(t) ? "Escape" : /^<cr>$/i.test(t) ? "Enter" : t); }); }
inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { feed(inp.value); inp.value = ""; } });
el.append(LT.note("Click the box and type, or use the buttons. In the key line, write <code>&lt;esc&gt;</code> for Esc and <code>&lt;cr&gt;</code> for Enter."), scr, bar, log,
h("div.lt-acts", [["i", "i"], ["Esc", "Escape"], [":wq ↵", ":wq\n"], [":q ↵", ":q\n"], [":q! ↵", ":q!\n"], ["dd", "dd"], ["x", "x"], ["o", "o"]].map(function (b) { return LT.btn(b[0], function () { if (b[1] === "Escape") key("Escape"); else b[1].split("").forEach(function (ch) { key(ch === "\n" ? "Enter" : ch); }); scr.focus(); }, "ghost"); })),
LT.row(inp, LT.btn("Send keys", function () { feed(inp.value); inp.value = ""; })));
draw();
});
/* ---------- Lab 4: grub.conf ---------- */
function parseGrub(t) {
var g = { opts: {}, titles: [], errs: [] }, cur = null;
t.split("\n").forEach(function (raw, i) {
var l = raw.replace(/#.*/, "").trim(); if (!l) return;
var m = l.match(/^(\S+)\s*=?\s*(.*)$/), k = m[1].replace(/=.*/, ""), v = (l.indexOf("=") === k.length ? l.slice(k.length + 1) : m[2]).trim();
if (k === "title") { cur = { title: v, line: i + 1 }; g.titles.push(cur); }
else if (["root", "kernel", "initrd"].indexOf(k) >= 0) { if (!cur) g.errs.push("Line " + (i + 1) + ": <code>" + k + "</code> appears before any <code>title</code> line."); else cur[k] = v; }
else if (["default", "timeout", "splashimage", "hiddenmenu", "password", "fallback"].indexOf(k) >= 0) { if (cur) g.errs.push("Line " + (i + 1) + ": <code>" + k + "</code> is a global option. Put it above the first title."); g.opts[k] = v === "" ? true : v; }
else g.errs.push("Line " + (i + 1) + ": GRUB does not know <code>" + LT.esc(k) + "</code>.");
});
return g;
}
LT.sna.parseGrub = parseGrub;
LT.register("grub", function (el, cfg) {
var parts = cfg.parts || ["/boot", "/", "swap"], files = cfg.files || ["/vmlinuz-2.6.32-71.el6.i686", "/initramfs-2.6.32-71.el6.i686.img", "/grub/grub.conf", "/grub/splash.xpm.gz"];
var t = ta(cfg.conf, 12, "grub.conf"), out = LT.out(), menu = h("div.ls-term"), err = LT.err(), boot = LT.out(), pick = 0, g;
function go() {
err.textContent = ""; boot.innerHTML = "";
g = parseGrub(t.value); var msgs = g.errs.map(function (e) { return [false, e]; }), n = g.titles.length, d = g.opts.default == null ? 0 : +g.opts.default, to = g.opts.timeout;
if (!n) msgs.push([false, "No <code>title</code> entries, so GRUB has nothing to boot."]);
if (!(d >= 0 && d < n)) msgs.push([false, "<code>default=" + LT.esc(g.opts.default) + "</code> points to entry " + d + ", but entries are counted from 0 and there are only " + n + "."]);
else msgs.push([true, "<code>default=" + d + "</code> picks entry " + d + " (counting from 0): " + LT.esc(g.titles[d].title)]);
if (to != null && !/^\d+$/.test(to)) msgs.push([false, "<code>timeout</code> must be a whole number of seconds."]);
g.titles.forEach(function (e, i) {
var nm = "Entry " + i + " (" + LT.esc(e.title) + ")";
if (!e.root) msgs.push([false, nm + " has no <code>root (hd0,N)</code> line."]);
else if (!/^\(hd\d+,\d+\)$/.test(e.root.replace(/\s/g, ""))) msgs.push([false, nm + ": <code>root " + LT.esc(e.root) + "</code> should look like <code>(hd0,0)</code>."]);
if (!e.kernel) msgs.push([false, nm + " has no <code>kernel</code> line."]);
var kv = (e.kernel || "").match(/vmlinuz-(\S+)/), iv = (e.initrd || "").match(/initramfs-(\S+)\.img/);
if (kv && iv && kv[1] !== iv[1]) msgs.push([false, nm + ": the kernel is " + kv[1] + " but the initrd is " + iv[1] + ". They must match."]);
});
if (!g.errs.length && msgs.every(function (x) { return x[0]; })) msgs.push([true, "The file looks fine."]);
out.innerHTML = ""; out.appendChild(steps(msgs));
pick = d >= 0 && d < n ? d : 0; drawMenu();
}
function drawMenu() {
menu.innerHTML = "";
if (!g.titles.length) { menu.textContent = "(no menu)"; return; }
if (g.opts.hiddenmenu) menu.appendChild(h("div.p", "hiddenmenu is on: users see only a countdown. Pressing a key shows this menu."));
menu.appendChild(h("div", "    GNU GRUB  version 0.97"));
g.titles.forEach(function (e, i) { menu.appendChild(h("div", { style: { cursor: "pointer" }, onclick: function () { pick = i; drawMenu(); } }, (i === pick ? " ▶ " : "   ") + e.title)); });
menu.appendChild(h("div.p", "Booting \"" + g.titles[pick].title + "\" in " + (g.opts.timeout || 0) + " seconds..."));
}
function doBoot() {
if (!g || !g.titles.length) { err.textContent = "Fix the file first: there is no entry to boot."; return; }
var e = g.titles[pick], st = [[true, "BIOS runs its self test and reads the first sector (MBR) of the boot disk."], [true, "The MBR holds GRUB stage 1, which loads GRUB stage 2 from <code>/boot</code>."], [true, "GRUB reads <code>/boot/grub/grub.conf</code> and shows the menu."]];
var rm = (e.root || "").replace(/\s/g, "").match(/^\(hd(\d+),(\d+)\)$/);
function stop(x) { st.push([false, x]); boot.innerHTML = ""; boot.appendChild(steps(st)); }
if (!rm) return stop("Error 11: Unrecognized device string. The <code>root</code> line is missing or wrong.");
if (+rm[1] > 0 || +rm[2] >= parts.length) return stop("Error 22: No such partition. Disk " + rm[1] + " partition " + rm[2] + " does not exist (this disk has " + parts.length + " partitions, counted from 0).");
st.push([true, "<code>root " + e.root + "</code> means /dev/sda" + (+rm[2] + 1) + ", which holds <code>" + parts[+rm[2]] + "</code>."]);
if (parts[+rm[2]] !== "/boot") return stop("Error 15: File not found. GRUB looked for the kernel on the " + parts[+rm[2]] + " partition, but the kernel lives on /boot.");
var kf = (e.kernel || "").split(/\s+/)[0], inf = (e.initrd || "").trim();
if (files.indexOf(kf) < 0) return stop("Error 15: File not found: <code>" + LT.esc(kf || "(none)") + "</code>. Paths are relative to the /boot partition, so they start with <code>/vmlinuz</code>, not <code>/boot/vmlinuz</code>.");
st.push([true, "GRUB loads the kernel <code>" + LT.esc(kf) + "</code>."]);
if (inf && files.indexOf(inf) < 0) return stop("Error 15: File not found: <code>" + LT.esc(inf) + "</code>.");
if (inf) st.push([true, "GRUB loads the initramfs, a small file system with the drivers needed to reach the real root disk."]);
var args = (e.kernel || "").split(/\s+/).slice(1), rootDev = (args.filter(function (a) { return /^root=/.test(a); })[0] || "").slice(5);
if (!rootDev) return stop("Kernel panic: VFS: Unable to mount root fs. The kernel line has no <code>root=</code>.");
var rn = (rootDev.match(/sda(\d+)$/) || [])[1];
if (rn && parts[rn - 1] !== "/") return stop("Kernel panic: " + rootDev + " is not the / partition (it holds " + (parts[rn - 1] || "nothing") + ").");
st.push([true, "The kernel mounts <code>" + LT.esc(rootDev) + "</code> as / " + (args.indexOf("ro") >= 0 ? "read-only first (<code>ro</code>), checks it, then remounts it read-write." : ".")]);
var single = args.some(function (a) { return a === "single" || a === "1" || a === "s"; });
st.push([true, "The kernel starts <code>init</code> (process 1), which reads <code>/etc/inittab</code>."]);
st.push([true, single ? "<code>single</code> on the kernel line gives runlevel 1: a root shell with no network, used to fix a broken system or a lost root password." : "init enters the default runlevel (3 or 5) and starts the services."]);
if (args.indexOf("rhgb") >= 0) st.push([true, "<code>rhgb quiet</code> shows the graphical progress bar and hides most kernel messages."]);
boot.innerHTML = ""; boot.appendChild(steps(st));
}
t.addEventListener("input", go);
el.append(t, err, out, h("b", "Menu preview (click an entry)"), menu, LT.row(LT.btn("Boot this entry", doBoot, "primary")), boot);
go();
});
/* ---------- Lab 5: Samba access check ---------- */
function parseIni(t) {
var o = {}, sec = null, errs = [];
t.split("\n").forEach(function (raw, i) {
var l = raw.replace(/^\s*[#;].*/, "").trim(); if (!l) return;
var m = l.match(/^\[([^\]]+)\]$/);
if (m) { sec = m[1].toLowerCase(); o[sec] = o[sec] || {}; return; }
m = l.match(/^([^=]+?)\s*=\s*(.*)$/);
if (!m) { errs.push("Line " + (i + 1) + " is not <code>key = value</code>: " + LT.esc(l)); return; }
if (!sec) { errs.push("Line " + (i + 1) + " is outside any [section]."); return; }
o[sec][m[1].toLowerCase().replace(/\s+/g, " ")] = m[2].trim();
});
return { s: o, errs: errs };
}
function yes(v) { return /^(yes|true|1)$/i.test(v || ""); }
LT.sna.parseIni = parseIni;
LT.register("smb", function (el, cfg) {
var t = ta(cfg.conf, 11, "smb.conf"), users = cfg.users || [["test1", true, "test1"]], dirs = cfg.dirs || {};
var u = LT.select(users.map(function (x) { return [x[0], x[0] + (x[1] ? "" : " (no Samba password)")]; }).concat([["guest", "guest (no login)"]]), users[0][0], go, "user"),
ip = LT.input(cfg.ip || "192.168.1.2", { label: "client IP", size: 13, on: go }), share = LT.input(cfg.share || "tyit", { label: "share name", size: 8, on: go }),
act = LT.select([["read", "open and read"], ["write", "create a file"]], "write", go, "action"), se = h("input", { type: "checkbox", "aria-label": "SELinux label set" }), out = LT.out(), err = LT.err();
se.checked = cfg.selinux !== false; se.addEventListener("change", go);
function go() {
err.textContent = ""; out.innerHTML = "";
var P = parseIni(t.value), G = P.s.global || {}, sh = P.s[share.value.trim().toLowerCase()], who = u.value, U = users.filter(function (x) { return x[0] === who; })[0], a = act.value, c = [], dead = false;
P.errs.forEach(function (e) { err.innerHTML = e; });
function add(okk, s) { if (dead) return; c.push([okk, s]); if (!okk) dead = true; }
if (p4(ip.value) == null) { err.textContent = "Type a client IP like 192.168.1.2."; return; }
var ha = (G["hosts allow"] || "").split(/[\s,]+/).filter(Boolean);
add(!ha.length || ha.some(function (p) { return ip.value.trim().indexOf(p) === 0 || p === ip.value.trim(); }), ha.length ? "<code>hosts allow = " + LT.esc(ha.join(" ")) + "</code> " + (ha.some(function (p) { return ip.value.trim().indexOf(p) === 0; }) ? "lets " + LT.esc(ip.value) + " connect." : "does not list " + LT.esc(ip.value) + ". The connection is dropped.") : "No <code>hosts allow</code>, so any address may connect.");
add(!!sh, sh ? "Share <code>[" + LT.esc(share.value) + "]</code> exists, path <code>" + LT.esc(sh.path || "(none)") + "</code>." : "There is no share called <code>[" + LT.esc(share.value) + "]</code>. Windows shows \"network path not found\".");
if (!sh) return show(c);
var guestOK = yes(sh.public) || yes(sh["guest ok"]);
if (who === "guest") add(guestOK, guestOK ? "<code>public = yes</code> lets guests in without a password." : "Guests are not allowed. Set <code>public = yes</code> or log in as a Samba user.");
else add(U && U[1], U && U[1] ? who + " has a Samba password (made with <code>smbpasswd -a " + who + "</code>)." : who + " has no Samba password. Samba keeps its own password list, so run <code>smbpasswd -a " + who + "</code>.");
var vu = sh["valid users"]; if (vu && who !== "guest") add(vu.split(/[\s,]+/).indexOf(who) >= 0, "<code>valid users = " + LT.esc(vu) + "</code> " + (vu.split(/[\s,]+/).indexOf(who) >= 0 ? "includes " : "does not include ") + who + ".");
if (a === "write") {
var wl = (sh["write list"] || "").split(/[\s,]+/), w = yes(sh.writable) || yes(sh.writeable) || /^no$/i.test(sh["read only"] || "");
add(w || wl.indexOf(who) >= 0, w ? "The share is writable for Samba." : wl.indexOf(who) >= 0 ? who + " is on the <code>write list</code>, so may write even on a read-only share." : "The share is read-only for " + who + ". Add <code>writable = yes</code> or put the user on <code>write list</code>.");
var d = dirs[sh.path] || { mode: "755", owner: "root" }, md = parseInt(d.mode, 8), lu = who === "guest" ? "nobody" : U[2] || who;
var lw = lu === d.owner ? md & 128 : md & 2;
add(!!lw, "Linux permissions on <code>" + LT.esc(sh.path) + "</code> are <code>" + d.mode + "</code>, owner " + d.owner + ". " + (lw ? "The Linux user " + lu + " may write there." : "The Linux user " + lu + " may not write. Samba cannot give more than Linux allows. Try <code>chmod 777 " + LT.esc(sh.path) + "</code> in the lab."));
}
add(se.checked, se.checked ? "SELinux label <code>samba_share_t</code> is on the folder." : "SELinux blocks Samba from the folder. Fix: <code>chcon -t samba_share_t " + LT.esc(sh.path) + "</code>.");
if (!dead) c.push([true, "<b>Result: " + (a === "write" ? "the file is created." : "the share opens.") + "</b>"]);
show(c);
}
function show(c) { out.innerHTML = ""; out.appendChild(steps(c)); out.appendChild(LT.note("Samba checks in this order and stops at the first failure.")); }
t.addEventListener("input", go);
el.append(t, LT.row(LT.field("User", u), LT.field("From IP", ip), LT.field("Share", share), LT.field("Action", act)), h("label", se, " SELinux label set on the folder"), err, out);
go();
});
/* ---------- troubleshooting chain (mystery fault) ---------- */
LT.register("fixit", function (el, cfg) {
var L = cfg.layers || [], fault = -1, seen = {}, out = h("div"), res = LT.out(), err = LT.err(), guess = LT.select([["", "Pick the broken step"]].concat(L.map(function (l, i) { return [String(i), l.name]; })), "", null, "your answer"), tries = 0;
function newCase() { fault = Math.floor(Math.random() * L.length); seen = {}; tries = 0; res.innerHTML = ""; err.textContent = ""; guess.value = ""; draw(); }
function draw() {
out.innerHTML = "";
out.appendChild(h("p", { html: cfg.symptom || "A client says the service does not work. Run the checks, then name the broken step." }));
L.forEach(function (l, i) {
var row = h("div.ls-box", h("b", (i + 1) + ". " + l.name), " ", LT.btn("Run: " + l.cmd, function () { seen[i] = 1; draw(); }, "ghost"));
if (seen[i]) row.appendChild(h("pre", h("code", i === fault ? l.bad : l.good)));
out.appendChild(row);
});
}
function check() {
if (guess.value === "") { err.textContent = "Choose a step from the list first."; return; }
err.textContent = ""; tries++;
var g = +guess.value;
if (g === fault) res.innerHTML = '<p class="lt-good">Right: ' + LT.esc(L[g].name) + " was broken" + (Object.keys(seen).length <= fault + 1 ? ", and you found it by working in order." : ".") + "</p><p>Fix: " + L[g].fix + "</p>";
else res.innerHTML = '<p class="lt-badc">Not that one. ' + (seen[g] ? "Its check came back fine." : "Run its check first, it may be fine.") + " Work from step 1 down, and stop at the first check that fails.</p>";
}
el.append(out, LT.row(LT.field("Broken step", guess), LT.btn("Check my answer", check, "primary"), LT.btn("New fault", newCase)), err, res);
if (!L.length) el.appendChild(LT.note("No steps set."));
newCase();
});
/* ---------- Lab 6: dhcpd.conf ---------- */
function parseDhcpd(t) {
var src = t.replace(/#.*$/gm, ""), st = [], cur = "", depth = 0, errs = [], g = { opt: {}, subs: [] }, sub = null;
for (var i = 0; i < src.length; i++) {
var ch = src[i];
if (ch === ";" || ch === "{" || ch === "}") {
var s = cur.trim(); cur = "";
if (s && /\n/.test(s) && ch !== "{") errs.push("A <code>;</code> is missing after <code>" + LT.esc(s.split("\n")[0].trim()) + "</code>.");
s = s.replace(/\s+/g, " ");
if (ch === "{") { depth++; var m = s.match(/^subnet (\S+) netmask (\S+)$/); if (m) { sub = { net: m[1], mask: m[2], opt: {} }; g.subs.push(sub); } else errs.push("Unknown block: <code>" + LT.esc(s) + "</code>."); }
else if (ch === "}") { if (s) errs.push("A <code>;</code> is missing after <code>" + LT.esc(s) + "</code>."); depth--; sub = null; if (depth < 0) { errs.push("There is an extra <code>}</code>."); depth = 0; } }
else if (s) { var k = s.match(/^(option \S+|\S+)\s*(.*)$/); (sub ? sub.opt : g.opt)[k[1]] = k[2].replace(/"/g, ""); }
} else cur += ch;
}
if (cur.trim()) errs.push("The file ends with <code>" + LT.esc(cur.trim().split("\n")[0]) + "</code> with no <code>;</code>.");
if (depth > 0) errs.push("A <code>{</code> is never closed with <code>}</code>.");
return { g: g, errs: errs };
}
LT.sna.parseDhcpd = parseDhcpd;
LT.register("dhcpd", function (el, cfg) {
var t = ta(cfg.conf, 13, "dhcpd.conf"), srv = LT.input(cfg.server || "192.168.1.3", { label: "server IP", size: 13 }), out = LT.out(), err = LT.err(), lz = h("div"), leases = [], pool = null, lt = 600;
function go() {
err.textContent = ""; out.innerHTML = ""; leases = []; lz.innerHTML = ""; pool = null;
var P = parseDhcpd(t.value), m = P.errs.map(function (e) { return [false, e]; }), S = p4(srv.value);
if (S == null) { err.textContent = "Type the server IP, for example 192.168.1.3."; return; }
var sub = P.g.subs.filter(function (s) { var n = p4(s.net), l = mlen(s.mask); return n != null && l >= 0 && inNet(S, n, l); })[0];
if (!P.g.subs.length) m.push([false, "There is no <code>subnet ... netmask ... { }</code> block."]);
else if (!sub) m.push([false, "dhcpd will not start: \"No subnet declaration for eth0 (" + LT.esc(srv.value.trim()) + ")\". The server's own network must have a subnet block."]);
else {
var n = p4(sub.net), l = mlen(sub.mask);
m.push([((n & mk(l)) >>> 0) === n, "Subnet <code>" + sub.net + "/" + l + "</code> matches the server's address."]);
var r = (sub.opt.range || "").split(" "), a = p4(r[0]), b = p4(r[1]);
if (a == null || b == null) m.push([false, "The subnet needs <code>range FIRST LAST;</code> with two addresses."]);
else {
m.push([inNet(a, n, l) && inNet(b, n, l), "Range " + r[0] + " to " + r[1] + (inNet(a, n, l) && inNet(b, n, l) ? " is inside the subnet." : " is not inside the subnet.")]);
m.push([a <= b, a <= b ? "The pool holds " + (b - a + 1) + " addresses." : "The first address is bigger than the last."]);
if (S >= a && S <= b) m.push([false, "The server's own address " + s4(S) + " is in the pool. Another machine could be given it."]);
if (a <= b && inNet(a, n, l)) pool = [a, b];
}
var gw = sub.opt["option routers"] || P.g.opt["option routers"]; if (gw) m.push([p4(gw) != null && inNet(p4(gw), n, l), "Gateway <code>" + LT.esc(gw) + "</code>" + (p4(gw) != null && inNet(p4(gw), n, l) ? " is on the subnet." : " is not on the subnet, so clients cannot reach it.")]);
}
lt = +(sub && sub.opt["default-lease-time"] || P.g.opt["default-lease-time"] || 43200);
var mx = +(sub && sub.opt["max-lease-time"] || P.g.opt["max-lease-time"] || 86400);
if (!(lt > 0)) lt = 43200;
m.push([lt <= mx, "Lease " + lt + " s (" + Math.round(lt / 60) + " min), max " + mx + " s. A client tries to renew at half time (T1 = " + lt / 2 + " s) and asks any server at 7/8 (T2 = " + lt * 7 / 8 + " s)."]);
if (yes(P.g.opt.authoritative != null ? "yes" : "")) m.push([true, "<code>authoritative;</code> lets this server send NAK to clients that ask for a wrong address."]);
out.appendChild(steps(m));
}
function add() {
if (!pool) { err.textContent = "Fix the config first. There is no working pool."; return; }
var used = leases.map(function (x) { return x[1]; }), ip = null;
for (var a = pool[0]; a <= pool[1]; a++) if (used.indexOf(a) < 0) { ip = a; break; }
lz.innerHTML = "";
var mac = "08:00:27:" + ("0" + (16 + leases.length).toString(16)).slice(-2) + ":4c:" + ("0" + (leases.length * 7 % 256).toString(16)).slice(-2);
if (ip == null) { lz.appendChild(h("p.lt-badc", "DHCPDISCOVER from " + mac + ": network 192.168.1.0/24: no free leases. The pool is full.")); }
else leases.push([mac, ip]);
lz.appendChild(LT.table(["Client MAC", "Got", "Renew at (T1)", "Rebind at (T2)", "Ends"], leases.map(function (x) { return [x[0], s4(x[1]), lt / 2 + " s", lt * 7 / 8 + " s", lt + " s"]; }), { caption: "Each client does Discover, Offer, Request, Ack" }));
}
t.addEventListener("input", go); srv.addEventListener("input", go);
el.append(t, LT.field("Server IP (eth0)", srv), err, out, LT.row(LT.btn("A client boots", add, "primary"), LT.btn("Clear leases", function () { leases = []; lz.innerHTML = ""; })), lz);
go();
});
/* ---------- Lab 7: zone files ---------- */
function parseZone(text, origin) {
var o = origin.replace(/\.?$/, "."), recs = [], errs = [], last = o, ttl = null, s = text.replace(/;.*$/gm, "").replace(/\(([^)]*)\)/g, function (_, x) { return x.replace(/\n/g, " "); });
s.split("\n").forEach(function (raw, i) {
if (!raw.trim()) return;
var t = raw.trim().split(/\s+/), lead = /^\s/.test(raw), name;
if (t[0] === "$TTL") { ttl = t[1]; return; } if (t[0] === "$ORIGIN") { o = t[1]; return; }
if (lead) name = last; else { name = t.shift(); name = name === "@" ? o : /\.$/.test(name) ? name : name + "." + o; last = name; }
if (/^\d+[smhdw]?$/i.test(t[0])) t.shift();
if (t[0] === "IN") t.shift();
var type = (t.shift() || "").toUpperCase(), v = t;
if (["SOA", "NS", "A", "PTR", "MX", "CNAME", "AAAA", "TXT"].indexOf(type) < 0) { errs.push("Line " + (i + 1) + ": unknown record type <code>" + LT.esc(type || "(none)") + "</code>."); return; }
function fq(x) { return !x ? "" : x === "@" ? o : /\.$/.test(x) ? x : x + "." + o; }
var val = type === "A" ? v[0] : type === "MX" ? v[0] + " " + fq(v[1]) : type === "SOA" ? fq(v[0]) + " " + fq(v[1]) + " " + v.slice(2).join(" ") : fq(v[0]);
if (type === "A" && p4(v[0]) == null) errs.push("Line " + (i + 1) + ": <code>" + LT.esc(v[0] || "") + "</code> is not an IPv4 address.");
if (type === "MX" && !/^\d+$/.test(v[0])) errs.push("Line " + (i + 1) + ": MX needs a number (preference) before the host name.");
if (type === "SOA" && v.length < 7) errs.push("Line " + (i + 1) + ": SOA needs the primary server, the admin mailbox and five numbers.");
recs.push({ name: name.toLowerCase(), type: type, val: val, raw: v.join(" "), line: i + 1 });
});
if (!ttl) errs.push("There is no <code>$TTL</code> line at the top.");
if (!recs.some(function (r) { return r.type === "SOA"; })) errs.push("There is no SOA record. A zone must start with one.");
if (!recs.some(function (r) { return r.type === "NS"; })) errs.push("There is no NS record.");
return { recs: recs, errs: errs, origin: origin.replace(/\.?$/, ".") };
}
function revName(ip) { var a = ip.trim().split("."); return a.reverse().join(".") + ".in-addr.arpa."; }
LT.sna.parseZone = parseZone; LT.sna.revName = revName;
LT.register("zone", function (el, cfg) {
var files = cfg.files || [], cur = 0, t = ta(files[0] ? files[0].text : "", 12, "zone file"), err = LT.err(), chk = LT.out(), ans = LT.out(), Z;
var fsel = LT.select(files.map(function (f, i) { return [String(i), f.name + " (" + f.origin + ")"]; }), "0", function () { files[cur].text = t.value; cur = +fsel.value; t.value = files[cur].text; go(); }, "zone file");
var q = LT.input(cfg.q || "server.tyit.com", { label: "name to look up", size: 18 }), qt = LT.select(["A", "PTR", "MX", "NS", "CNAME", "SOA"], cfg.qt || "A", look, "record type");
function go() {
err.textContent = "";
Z = parseZone(t.value, files[cur] ? files[cur].origin : "example.com");
var m = Z.errs.map(function (e) { return [false, e]; });
Z.recs.forEach(function (r) { if (/\.$/.test(r.raw.split(" ").pop()) || r.type === "A" || r.type === "SOA") return; var last = r.raw.split(" ").pop(); if (/\./.test(last) && !/\.$/.test(last)) m.push([false, "Line " + r.line + ": <code>" + LT.esc(last) + "</code> has no dot at the end, so BIND reads it as <code>" + LT.esc(r.val.split(" ").pop()) + "</code>."]); });
Z.recs.filter(function (r) { return r.type === "NS"; }).forEach(function (r) { if (r.val.indexOf(Z.origin) >= 0 && r.val.slice(-Z.origin.length) === Z.origin && !Z.recs.some(function (x) { return x.type === "A" && x.name === r.val; }) && !/in-addr/.test(Z.origin)) m.push([false, "NS " + r.val + " is inside this zone but has no A record (a glue address)."]); });
if (!m.length) m.push([true, "No problems found. Before reloading, check with <code>named-checkzone " + Z.origin.slice(0, -1) + " FILE</code>, and raise the serial number after each edit."]);
chk.innerHTML = ""; chk.appendChild(steps(m)); look();
}
function look() {
if (!Z) return; ans.innerHTML = "";
var name = q.value.trim().toLowerCase(), type = qt.value;
if (!name) { err.textContent = "Type a name or an IP to look up."; return; }
if (type === "PTR" && p4(name) != null) name = revName(name);
name = name.replace(/\.?$/, ".");
if (name.slice(-Z.origin.length) !== Z.origin) { ans.innerHTML = "<p>This file is the zone <code>" + Z.origin + "</code>. The name <code>" + LT.esc(name) + "</code> is not part of it, so this server would ask elsewhere (or say REFUSED).</p>"; return; }
var hits = [], n = name, hop = 0;
while (hop++ < 5) {
var cn = Z.recs.filter(function (r) { return r.name === n && r.type === "CNAME"; })[0];
if (cn && type !== "CNAME") { hits.push(cn); n = cn.val; continue; }
hits = hits.concat(Z.recs.filter(function (r) { return r.name === n && r.type === type; })); break;
}
var exists = Z.recs.some(function (r) { return r.name === name; });
ans.innerHTML = "<pre><code>;; QUESTION SECTION:\n;" + LT.esc(name) + "\t\tIN\t" + type + "\n\n" + (hits.length ? ";; ANSWER SECTION:\n" + hits.map(function (r) { return LT.esc(r.name) + "\t86400\tIN\t" + r.type + "\t" + LT.esc(r.val); }).join("\n") : ";; status: " + (exists ? "NOERROR, but no " + type + " record (empty answer)" : "NXDOMAIN (no such name)")) + "</code></pre>";
}
var rip = LT.input("192.168.1.3", { label: "IP for reverse name", size: 13 }), rout = h("code");
function rv() { rout.textContent = p4(rip.value) != null ? revName(rip.value) : "(type an IPv4 address)"; }
rip.addEventListener("input", rv);
t.addEventListener("input", go); q.addEventListener("keydown", function (e) { if (e.key === "Enter") look(); });
el.append(files.length > 1 ? LT.field("File", fsel) : null, t, err, chk, LT.row(LT.field("Look up", q), LT.field("Type", qt), LT.btn("dig", look, "primary")), ans, LT.row(LT.field("Reverse name of", rip), rout));
go(); rv();
});
/* ---------- Lab 8: /etc/exports ---------- */
function parseExports(t) {
var out = [], errs = [];
t.split("\n").forEach(function (raw, i) {
var l = raw.replace(/#.*/, "").trim(); if (!l) return;
var parts = l.split(/\s+/), path = parts.shift(), cl = [];
if (path[0] !== "/") { errs.push("Line " + (i + 1) + ": the path must start with /."); return; }
parts.forEach(function (p) {
var m = p.match(/^([^(]*)(?:\(([^)]*)\))?$/);
if (!m) { errs.push("Line " + (i + 1) + ": cannot read <code>" + LT.esc(p) + "</code>."); return; }
if (!m[1]) { cl.push({ who: "*", opts: m[2].split(","), loose: true }); return; }
cl.push({ who: m[1], opts: m[2] ? m[2].split(",") : [] });
});
out.push({ path: path, cl: cl, line: i + 1 });
});
return { ex: out, errs: errs };
}
function cliMatch(who, ip, host) { if (who === "*") return true; var m = who.match(/^([\d.]+)\/(\S+)$/); if (m) { var n = p4(m[1]), l = mlen(m[2]); return n != null && l >= 0 && inNet(p4(ip), n, l); } if (p4(who) != null) return who === ip; var re = new RegExp("^" + who.replace(/\./g, "\\.").replace(/\*/g, ".*") + "$", "i"); return re.test(host || ""); }
LT.sna.parseExports = parseExports;
LT.register("exports", function (el, cfg) {
var t = ta(cfg.conf || "/nfsshare 192.168.1.0/24(rw,sync)", 4, "/etc/exports"), ip = LT.input(cfg.ip || "192.168.1.2", { label: "client IP", size: 13 }),
usr = LT.select([["root", "root (uid 0)"], ["user", "normal user (uid 500)"]], "root", go, "user on client"), act = LT.select([["read", "list and read"], ["write", "create a file"]], "write", go, "action"),
mode = LT.input(cfg.mode || "777", { label: "folder mode", size: 4 }), out = LT.out(), sm = h("pre"), err = LT.err();
function go() {
err.textContent = ""; out.innerHTML = "";
var P = parseExports(t.value), c = [], C = ip.value.trim(), md = parseInt(mode.value, 8), dead = false;
if (p4(C) == null) { err.textContent = "Type a client IP like 192.168.1.2."; return; }
if (!/^[0-7]{3}$/.test(mode.value.trim())) { err.textContent = "Folder mode is three octal digits, like 755."; return; }
P.errs.forEach(function (e) { c.push([false, e]); });
sm.textContent = "# showmount -e localhost\nExport list for localhost:\n" + P.ex.map(function (e) { return pad(e.path, 12) + " " + e.cl.map(function (x) { return x.who; }).join(","); }).join("\n");
P.ex.forEach(function (e) { e.cl.forEach(function (x) { if (x.loose) c.push([false, "Line " + e.line + ": there is a space before <code>(" + x.opts.join(",") + ")</code>. Those options now apply to <b>everyone</b>, and the host before the space gets the default (read-only)."]); }); });
function add(o, s) { if (!dead) c.push([o, s]); if (!o) dead = true; }
var e = P.ex[0];
add(!!e, e ? "Export <code>" + LT.esc(e.path) + "</code> found." : "Nothing is exported.");
if (e) {
var hit = e.cl.filter(function (x) { return cliMatch(x.who, C, cfg.host); })[0];
add(!!hit, hit ? "The client matches <code>" + LT.esc(hit.who) + "</code> with options <code>" + (hit.opts.join(",") || "(defaults: ro,sync,root_squash)") + "</code>." : C + " is not in the client list. mount says: access denied by server.");
if (hit) {
var rw = hit.opts.indexOf("rw") >= 0, all = hit.opts.indexOf("all_squash") >= 0, sq = all || usr.value === "root" && hit.opts.indexOf("no_root_squash") < 0;
if (act.value === "write") add(rw, rw ? "<code>rw</code>: NFS allows writing." : "No <code>rw</code>, so the export is read-only. The client sees \"Read-only file system\".");
var as = sq ? "nfsnobody (" + (all ? "all_squash" : "root_squash") + " maps the user to nobody)" : usr.value === "root" ? "root (no_root_squash is set)" : "uid 500";
var bit = act.value === "write" ? 2 : 4, okk = usr.value === "root" && !sq ? true : ((md & bit) === bit);
add(okk, "On the server the request runs as " + as + ". Folder mode <code>" + mode.value + "</code> " + (okk ? "lets it " + act.value + "." : "does not let it " + act.value + ". Permission denied."));
if (!dead) c.push([true, "<b>Result: it works.</b> Mount with <code>mount -t nfs " + (cfg.server || "192.168.1.3") + ":" + LT.esc(e.path) + " /nfsclient</code>."]);
}
}
out.appendChild(steps(c)); out.appendChild(LT.note("After editing /etc/exports, run <code>exportfs -r</code> (or restart nfs) so the server reads it again."));
}
[t, ip, mode].forEach(function (x) { x.addEventListener("input", go); });
el.append(t, LT.row(LT.field("Client IP", ip), LT.field("Client user", usr), LT.field("Action", act), LT.field("Folder mode", mode)), err, out, sm);
go();
});
/* ---------- Lab 9: Squid http_access ---------- */
function squidEval(text, req, files) {
var acl = { all: { type: "src", v: ["0.0.0.0/0"] } }, rules = [], errs = [];
text.split("\n").forEach(function (raw, i) {
var l = raw.replace(/#.*/, "").trim(); if (!l) return; var t = l.split(/\s+/);
if (t[0] === "acl") {
if (t.length < 4) { errs.push("Line " + (i + 1) + ": acl needs a name, a type and a value."); return; }
var vals = t.slice(3).filter(function (v) { return v !== "-i"; }), ci = t.indexOf("-i") > 0;
vals = [].concat.apply([], vals.map(function (v) { var m = v.match(/^"(.+)"$/); if (m) { if (!(m[1] in files)) { errs.push("Line " + (i + 1) + ": file " + m[1] + " does not exist."); return []; } return files[m[1]].split(/\s+/).filter(Boolean); } return [v]; }));
(acl[t[1]] = acl[t[1]] || { type: t[2], v: [], ci: ci, line: i + 1 }).v = acl[t[1]].v.concat(vals);
if (["src", "dstdomain", "url_regex", "port", "dst"].indexOf(t[2]) < 0) errs.push("Line " + (i + 1) + ": this tool knows acl types src, dst, dstdomain, url_regex and port.");
} else if (t[0] === "http_access") {
if (t[1] !== "allow" && t[1] !== "deny") { errs.push("Line " + (i + 1) + ": http_access must be followed by allow or deny."); return; }
rules.push({ act: t[1], acls: t.slice(2), line: i + 1, text: l });
} else if (t[0] !== "http_port" && t[0] !== "visible_hostname" && t[0] !== "cache_dir") errs.push("Line " + (i + 1) + ": directive <code>" + LT.esc(t[0]) + "</code> is not checked here.");
});
function test(name) {
var neg = name[0] === "!", a = acl[name.replace(/^!/, "")]; if (!a) return { err: "acl <code>" + LT.esc(name.replace(/^!/, "")) + "</code> is used but never defined" };
var r = a.v.some(function (v) {
if (a.type === "src" || a.type === "dst") { var ipx = a.type === "src" ? req.ip : req.dstip; if (!ipx) return false; var m = v.match(/^([\d.]+)(?:\/(\S+))?$/); if (!m) return v === "all"; return inNet(p4(ipx), p4(m[1]), m[2] ? mlen(m[2]) : 32); }
if (a.type === "dstdomain") { var d = req.host.toLowerCase(), w = v.toLowerCase(); return w[0] === "." ? d === w.slice(1) || d.slice(-w.length) === w : d === w; }
if (a.type === "url_regex") { try { return new RegExp(v, a.ci ? "i" : "").test(req.url); } catch (e) { return false; } }
if (a.type === "port") return String(req.port) === v;
});
return { m: neg ? !r : r };
}
var trace = [], verdict = null;
for (var i = 0; i < rules.length && verdict == null; i++) {
var R = rules[i], all = true, why = [];
for (var k = 0; k < R.acls.length; k++) { var x = test(R.acls[k]); if (x.err) { errs.push("Line " + R.line + ": " + x.err + "."); all = false; break; } why.push(R.acls[k] + (x.m ? " matches" : " does not match")); if (!x.m) { all = false; break; } }
trace.push([R.text, why.join(", "), all]);
if (all) verdict = { act: R.act, line: R.line };
}
if (verdict == null) verdict = { act: rules.length ? (rules[rules.length - 1].act === "allow" ? "deny" : "allow") : "deny", dflt: true };
return { trace: trace, verdict: verdict, errs: errs };
}
LT.sna.squidEval = squidEval;
LT.register("squid", function (el, cfg) {
var t = ta(cfg.conf, 9, "squid.conf"), files = cfg.files || {}, ip = LT.input(cfg.ip || "192.168.1.10", { label: "client IP", size: 13 }), url = LT.input(cfg.url || "http://www.yahoo.com/", { label: "URL", size: 24 }), out = LT.out(), err = LT.err();
var fl = Object.keys(files).map(function (f) { var x = ta(files[f], 2, f); x.addEventListener("input", function () { files[f] = x.value; go(); }); return LT.field(f, x); });
function go() {
err.textContent = ""; out.innerHTML = "";
var u = url.value.trim(), m = u.match(/^(?:https?:\/\/)?([^\/:\s]+)(?::(\d+))?/i);
if (p4(ip.value) == null) { err.textContent = "Type a client IP like 192.168.1.10."; return; }
if (!m) { err.textContent = "Type a web address like http://www.example.com/"; return; }
var R = squidEval(t.value, { ip: ip.value.trim(), host: m[1], url: u, port: m[2] || (/^https/i.test(u) ? 443 : 80), dstip: p4(m[1]) != null ? m[1] : null }, files);
R.errs.forEach(function (e) { out.appendChild(h("p.lt-badc", { html: e })); });
out.appendChild(LT.table(["http_access rule", "Check", "Hit?"], R.trace.map(function (r) { return ["<code>" + LT.esc(r[0]) + "</code>", LT.esc(r[1]), ok(r[2])]; }), { hi: function (i, r) { return r[2] === ok(true); } }));
var v = R.verdict;
out.appendChild(h("p", { html: "<b>" + (v.act === "allow" ? "Allowed" : "Denied: the browser shows \"Access Denied\" from Squid") + ".</b> " + (v.dflt ? "No rule matched, so Squid does the opposite of the last rule." : "The first rule that matches wins, and the rest are not read.") }));
}
[t, ip, url].forEach(function (x) { x.addEventListener("input", go); });
el.append(t, h("div", fl), LT.row(LT.field("Client IP", ip), LT.field("URL", url)), h("div.lt-acts", (cfg.tests || []).map(function (s) { return LT.btn(s[0], function () { ip.value = s[1]; url.value = s[2]; go(); }, "ghost"); })), err, out);
go();
});
/* ---------- Lab 10: SMTP by hand ---------- */
LT.register("smtp", function (el, cfg) {
var dom = cfg.domain || "tyit.com", host = cfg.host || "server." + dom, users = cfg.users || ["test", "root"];
var from = LT.select([["127.0.0.1", "the server itself (127.0.0.1)"], ["192.168.1.2", "another PC (192.168.1.2)"]], "127.0.0.1", reset, "client"),
dnl = h("input", { type: "checkbox", "aria-label": "DAEMON_OPTIONS commented out" }), m4 = h("input", { type: "checkbox", "aria-label": "m4 run and sendmail restarted" }),
scr = h("div.ls-term", { role: "log" }), inp = LT.input("", { label: "SMTP command", ph: "HELO client" }), box = h("div"), mail = {}, st, data, di = 0;
dnl.addEventListener("change", reset); m4.addEventListener("change", reset);
function say(s, c) { scr.appendChild(h("div" + (c ? "." + c : ""), s)); scr.scrollTop = scr.scrollHeight; }
function reset() {
scr.innerHTML = ""; di = 0; st = { helo: false, from: null, rcpt: [], closed: false }; data = null;
var all = dnl.checked && m4.checked, local = from.value === "127.0.0.1";
say("$ telnet " + (local ? "localhost" : "192.168.1.3") + " 25", "p");
if (!local && !all) { say("telnet: connect to address 192.168.1.3: Connection refused", "e"); say(dnl.checked ? "(sendmail.mc is changed, but sendmail reads only sendmail.cf. Run m4 and restart sendmail.)" : "(sendmail listens on 127.0.0.1 only, because of the DAEMON_OPTIONS line.)"); st.closed = true; return; }
say("220 " + host + " ESMTP Sendmail 8.14.4/8.14.4; Mon, 14 Dec 2026 10:30:00 +0500");
}
function addr(s) { var m = s.match(/<\s*([^>\s]*)\s*>/) || s.match(/:\s*(\S+)/); return m ? m[1] : null; }
function cmd(line) {
if (st.closed) { say("(the connection is closed. Change a setting or press Start again)", "e"); return; }
if (data) { say(line); if (line === ".") { st.rcpt.forEach(function (r) { (mail[r] = mail[r] || []).push({ from: st.from, body: data.join("\n") }); }); say("250 2.0.0 Message accepted for delivery"); data = null; st.from = null; st.rcpt = []; drawBox(); } else data.push(line); return; }
say(line, "p"); var u = line.trim().toUpperCase();
if (/^(HELO|EHLO)\s+\S/.test(u)) { st.helo = true; say("250 " + host + " Hello " + line.trim().split(/\s+/)[1] + ", pleased to meet you"); }
else if (/^(HELO|EHLO)$/.test(u)) say("501 5.0.0 " + u + " requires domain address", "e");
else if (/^MAIL FROM:/.test(u)) { if (!st.helo) say("503 5.0.0 Polite people say HELO first", "e"); else if (st.from) say("503 5.5.0 Sender already specified", "e"); else { var a = addr(line); if (a == null) say("501 5.5.2 Syntax error in parameters", "e"); else { st.from = a || "<>"; say("250 2.1.0 <" + a + ">... Sender ok"); } } }
else if (/^RCPT TO:/.test(u)) {
if (!st.from) { say("503 5.0.0 Need MAIL before RCPT", "e"); return; }
var r = addr(line) || "", p = r.split("@"), d = (p[1] || dom).toLowerCase();
if (d !== dom && d !== host && d !== "localhost") { if (from.value === "127.0.0.1") say("250 2.1.5 <" + r + ">... Recipient ok (will be sent on to the MX of " + d + ")"); else say("550 5.7.1 <" + r + ">... Relaying denied", "e"); return; }
if (users.indexOf(p[0]) < 0) say("550 5.1.1 <" + r + ">... User unknown", "e"); else { st.rcpt.push(p[0]); say("250 2.1.5 <" + r + ">... Recipient ok"); }
}
else if (u === "DATA") { if (!st.rcpt.length) say("503 5.0.0 Need RCPT (recipient)", "e"); else { data = []; say("354 Enter mail, end with \".\" on a line by itself"); } }
else if (u === "RSET") { st.from = null; st.rcpt = []; say("250 2.0.0 Reset state"); }
else if (u === "QUIT") { say("221 2.0.0 " + host + " closing connection"); st.closed = true; }
else if (u === "NOOP") say("250 2.0.0 OK");
else say("500 5.5.1 Command unrecognized: \"" + line.trim() + "\"", "e");
}
function drawBox() { box.innerHTML = ""; Object.keys(mail).forEach(function (k) { box.appendChild(h("div.ls-box", h("b", "/var/spool/mail/" + k + " (" + mail[k].length + " message" + (mail[k].length > 1 ? "s" : "") + ")"), mail[k].map(function (m, i) { return h("pre", "From " + m.from + "\n" + m.body); }))); }); }
inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { cmd(inp.value); inp.value = ""; } });
var demo = ["HELO client", "MAIL FROM:<root@" + host + ">", "RCPT TO:<" + users[0] + "@" + dom + ">", "DATA", "Subject: testmail", "This is my first sendmail program.", ".", "QUIT"];
el.append(h("label", dnl, " ", h("code", "dnl #"), " in front of the DAEMON_OPTIONS line"), h("br"), h("label", m4, " ran ", h("code", "m4 sendmail.mc > sendmail.cf"), " and restarted sendmail"), LT.row(LT.field("Connect from", from), LT.btn("Start again", reset)),
scr, LT.row(inp, LT.btn("Send", function () { cmd(inp.value); inp.value = ""; }, "primary"), LT.btn("Next demo line", function () { if (st.closed && di < demo.length) reset(); if (di < demo.length) cmd(demo[di++]); }, "ghost")), box);
reset();
});
LT.register("mx", function (el, cfg) {
var rs = (cfg.mx || [[10, "server.tyit.com."], [20, "backup.tyit.com."]]).map(function (r) { return { p: r[0], h: r[1], up: true }; }), list = h("div"), out = LT.out(), err = LT.err();
function draw() {
list.innerHTML = "";
rs.forEach(function (r, i) {
var p = LT.input(r.p, { type: "number", min: 0, label: "preference " + (i + 1), size: 4, on: function () { r.p = p.value; go(); } }), u = h("input", { type: "checkbox", "aria-label": r.h + " up" });
u.checked = r.up; u.addEventListener("change", function () { r.up = u.checked; go(); });
list.appendChild(LT.row(h("code", (cfg.domain || "tyit.com") + ". IN MX"), p, h("code", r.h), h("label", u, " up")));
});
go();
}
function go() {
err.textContent = ""; out.innerHTML = "";
if (rs.some(function (r) { return !/^\d+$/.test(String(r.p).trim()) || +r.p > 65535; })) { err.textContent = "A preference is a whole number from 0 to 65535."; return; }
var o = rs.slice().sort(function (a, b) { return a.p - b.p; }), s = [], done = false;
o.forEach(function (r) { if (done) return; s.push([r.up, "Try " + r.h + " (preference " + r.p + "): " + (r.up ? "accepted. Delivery done." : "no answer, try the next one.")]); if (r.up) done = true; });
if (!done) s.push([false, "Every MX is down. The sender keeps the mail in its queue and tries again later, for up to a few days."]);
out.appendChild(steps(s)); out.appendChild(LT.note("The lowest number is tried first. Equal numbers share the load in random order."));
}
el.append(list, err, out); draw();
});
/* ---------- Lab 11: FTP data connections ---------- */
LT.register("ftp", function (el, cfg) {
var mode = LT.select([["pasv", "passive (PASV)"], ["port", "active (PORT)"]], "pasv", go, "mode"), cfw = h("input", { type: "checkbox", "aria-label": "client firewall blocks incoming" }), sfw = h("input", { type: "checkbox", "aria-label": "server firewall allows only port 21" }),
p1 = LT.input(cfg.p1 || 156, { type: "number", min: 0, max: 255, label: "p1", size: 4 }), p2 = LT.input(cfg.p2 || 184, { type: "number", min: 0, max: 255, label: "p2", size: 4 }), pic = h("div"), out = LT.out(), err = LT.err();
cfw.checked = true; [cfw, sfw].forEach(function (x) { x.addEventListener("change", go); }); [p1, p2].forEach(function (x) { x.addEventListener("input", go); });
var S = cfg.server || "192.168.1.1", C = cfg.client || "192.168.1.2";
function go() {
err.textContent = ""; out.innerHTML = ""; pic.innerHTML = "";
var a = +p1.value, b = +p2.value;
if (!/^\d+$/.test(p1.value) || !/^\d+$/.test(p2.value) || a > 255 || b > 255) { err.textContent = "p1 and p2 are whole numbers from 0 to 255."; return; }
var port = a * 256 + b, pas = mode.value === "pasv", m = [{ f: 0, t: 1, label: "SYN to port 21 (control)" }, { f: 1, t: 0, label: "220, 331, 230: logged in" }];
if (pas) { m.push({ f: 0, t: 1, label: "PASV" }, { f: 1, t: 0, label: "227 Entering Passive Mode (" + S.replace(/\./g, ",") + "," + a + "," + b + ")" }, { f: 0, t: 1, label: "client opens data link to port " + port }); }
else { m.push({ f: 0, t: 1, label: "PORT " + C.replace(/\./g, ",") + "," + a + "," + b }, { f: 1, t: 0, label: "200 PORT command successful" }, { f: 1, t: 0, label: "server from port 20 opens link to client port " + port }); }
var blocked = pas ? sfw.checked : cfw.checked;
m.push({ f: 1, t: 0, label: blocked ? "(data link blocked by a firewall)" : "150 ... 226 Transfer complete" });
pic.appendChild(seq(["client " + C, "server " + S], m, m.length - 1, 520));
out.innerHTML = "<p>Data port = p1 × 256 + p2 = " + a + " × 256 + " + b + " = <b>" + port + "</b>.</p><p>" + (blocked ? '<span class="lt-badc">The listing hangs, then fails.</span> ' + (pas ? "In passive mode the client connects in to a high port on the server. A server firewall that opens only port 21 drops it. Open the passive port range, or load the FTP helper for iptables." : "In active mode the server connects back in to the client. A client firewall or a home router drops that incoming link.") : '<span class="lt-good">The transfer works.</span> ' + (pas ? "Both links go from client to server, which suits clients behind a firewall." : "The client accepts the server's incoming link.")) + "</p>";
}
el.append(LT.row(LT.field("Mode", mode), LT.field("p1", p1), LT.field("p2", p2)), h("label", cfw, " client firewall blocks incoming links"), h("br"), h("label", sfw, " server firewall opens only port 21"), err, pic, out);
go();
});
LT.register("vsftpd", function (el, cfg) {
var O = { anonymous_enable: true, local_enable: true, write_enable: true, anon_upload_enable: false, userlist_enable: true, userlist_deny: true }, k;
for (k in (cfg.opts || {})) O[k] = cfg.opts[k];
var ul = ta(cfg.user_list || "root\nbin\nmanish", 4, "/etc/vsftpd/user_list"), fu = ta(cfg.ftpusers || "root\nbin", 3, "/etc/vsftpd/ftpusers"), users = cfg.users || ["shreyash", "manish", "root"], files = cfg.files || { anonymous: ["ftpfile"], shreyash: ["test.txt"] };
var who = LT.select(["anonymous"].concat(users).concat(["guest123"]), "shreyash", go, "login name"), act = LT.select([["login", "log in"], ["get", "get a file"], ["put", "put a file"]], "get", go, "action"),
fn = LT.input("test.txt", { label: "file name", size: 12, on: go }), pubw = h("input", { type: "checkbox", "aria-label": "pub folder writable by ftp" }), out = h("div.ls-term"), why = LT.out(), err = LT.err();
pubw.addEventListener("change", go);
var opts = h("div", Object.keys(O).map(function (key) { var c = h("input", { type: "checkbox", "aria-label": key }); c.checked = O[key]; c.addEventListener("change", function () { O[key] = c.checked; go(); }); return h("label", { style: { "margin-right": ".8rem", display: "inline-block" } }, c, " ", h("code", key + "=" + (O[key] ? "YES" : "NO"))); }));
function go() {
opts.querySelectorAll("label").forEach(function (l, i) { var key = Object.keys(O)[i]; l.lastChild.textContent = key + "=" + (O[key] ? "YES" : "NO"); });
err.textContent = ""; out.innerHTML = ""; why.innerHTML = "";
var u = who.value, L = function (s, c) { out.appendChild(h("div" + (c ? "." + c : ""), s)); }, f = fn.value.trim(), anon = u === "anonymous" && O.anonymous_enable, inList = ul.value.split(/\s+/).indexOf(u) >= 0, W = function (s) { why.innerHTML = "<p>" + s + "</p>"; };
if (act.value !== "login" && !/^[\w.-]+$/.test(f)) { err.textContent = "Type a plain file name, like test.txt."; return; }
L("$ ftp " + (cfg.server || "192.168.1.1"), "p"); L("220 (vsFTPd 2.2.2)"); L("Name: " + u, "p");
if (!anon && O.userlist_enable && (O.userlist_deny ? inList : !inList)) { L("530 Permission denied.", "e"); L("Login failed."); return W(O.userlist_deny ? u + " is in <code>user_list</code>, and <code>userlist_deny=YES</code> turns that list into a block list. vsftpd refuses before even asking for a password." : "<code>userlist_deny=NO</code> makes <code>user_list</code> an allow list, and " + u + " is not on it."); }
if (!anon && !O.local_enable && u !== "anonymous") { L("331 Please specify the password."); L("Password:", "p"); L("530 This FTP server is anonymous only.", "e"); return W("<code>local_enable=NO</code> stops every local user."); }
L(anon ? "331 Please specify the password. (any password, or none)" : "331 Please specify the password."); L("Password:", "p");
if (!anon && (users.indexOf(u) < 0 || fu.value.split(/\s+/).indexOf(u) >= 0)) { L("530 Login incorrect.", "e"); L("Login failed."); return W(u === "anonymous" ? "<code>anonymous_enable=NO</code>, so anonymous is treated as a normal user name, and there is no such account." : users.indexOf(u) < 0 ? "There is no local account called " + u + "." : u + " is in <code>ftpusers</code>. PAM refuses it after the password, and nothing can override that file."); }
L("230 Login successful."); var home = anon ? "/var/ftp" : (u === "root" ? "/root" : "/home/" + u);
if (act.value === "login") return W("Logged in. The user starts in <code>" + home + "</code>.");
var path = anon && act.value === "put" ? "pub/" + f : f; L("ftp> " + act.value + " " + path, "p"); L("227 Entering Passive Mode (192,168,1,1,156,184).");
if (act.value === "get") { var have = (files[anon ? "anonymous" : u] || []).concat(anon ? [] : []); if (have.indexOf(f) < 0 && !(anon && have.indexOf(f.replace(/^pub\//, "")) >= 0)) { L("550 Failed to open file.", "e"); return W("There is no <code>" + LT.esc(f) + "</code> in " + home + (anon ? "/pub" : "") + ", or the user may not read it."); } L("150 Opening BINARY mode data connection for " + f + " (40 bytes)."); L("226 Transfer complete."); return W("Download done. Reading needs no extra option."); }
if (!O.write_enable) { L("550 Permission denied.", "e"); return W("<code>write_enable=NO</code> blocks every command that changes files."); }
if (anon && !O.anon_upload_enable) { L("550 Permission denied.", "e"); return W("Anonymous users also need <code>anon_upload_enable=YES</code>."); }
if (anon && !pubw.checked) { L("553 Could not create file.", "e"); return W("vsftpd allowed it, but Linux did not: <code>/var/ftp/pub</code> must belong to the user ftp (and on Red Hat, SELinux needs <code>allow_ftpd_anon_write</code> and the label <code>public_content_rw_t</code>)."); }
L("150 Ok to send data."); L("226 Transfer complete."); (files[anon ? "anonymous" : u] = files[anon ? "anonymous" : u] || []).push(f); W("Upload done. The file is now in " + home + (anon ? "/pub" : "") + ".");
}
[ul, fu].forEach(function (x) { x.addEventListener("input", go); });
el.append(h("b", "vsftpd.conf"), opts, h("div.lt-split", LT.field("user_list", ul), LT.field("ftpusers", fu)), LT.row(LT.field("Log in as", who), LT.field("Action", act), LT.field("File", fn)), h("label", pubw, " anonymous upload folder pub is owned by ftp"), err, out, why);
go();
});
/* ---------- Labs 12, 13, 16: compile pipeline ---------- */
function parseBuild(line, lang) {
var t = line.trim().split(/\s+/), c = t.shift(), r = { cc: c, files: [], out: null, stop: null, flags: [], libs: [], errs: [] };
if (lang === "java") { r.files = t; return r; }
if (["gcc", "g++", "cc", "c++"].indexOf(c) < 0) { r.errs.push("Start the line with <code>gcc</code> or <code>g++</code>."); return r; }
for (var i = 0; i < t.length; i++) {
var x = t[i];
if (x === "-o") { r.out = t[++i]; if (!r.out) r.errs.push("<code>-o</code> needs a file name after it."); }
else if (x === "-E" || x === "-S" || x === "-c") r.stop = r.stop && "-E-S-c".indexOf(r.stop) < "-E-S-c".indexOf(x) ? r.stop : x;
else if (/^-l/.test(x)) r.libs.push(x);
else if (/^-/.test(x)) r.flags.push(x);
else r.files.push(x);
}
if (!r.files.length) r.errs.push(c + ": fatal error: no input files");
return r;
}
LT.sna.parseBuild = parseBuild;
LT.register("build", function (el, cfg) {
var lang = cfg.lang || "c", src = cfg.file || (lang === "java" ? "HelloWorld.java" : lang === "cpp" ? "hello.cpp" : "hello.c"), cls = cfg.cls || "HelloWorld";
var line = LT.input(cfg.cmd || (lang === "java" ? "javac " + src : (lang === "cpp" ? "g++ " : "gcc ") + src + " -o hello.out"), { label: "compile command" }), runl = LT.input(cfg.run || (lang === "java" ? "java " + cls : "./hello.out"), { label: "run command" });
var out = LT.out(), res = h("div.ls-term"), err = LT.err(), made = [];
var stages = lang === "java" ? [["Compile", "javac checks the code and writes bytecode", ".class"], ["Load", "java starts the JVM and loads the class", ""], ["Run", "the JVM runs main()", ""]] :
[["Preprocess", "#include and #define are expanded", lang === "cpp" ? ".ii" : ".i"], ["Compile", "C" + (lang === "cpp" ? "++" : "") + " becomes assembly code", ".s"], ["Assemble", "assembly becomes machine code", ".o"], ["Link", "adds library code and makes the program", ""]];
function go() {
err.textContent = ""; out.innerHTML = ""; made = [];
var r = parseBuild(line.value, lang), base, last = stages.length - 1, s = [];
if (lang === "java") {
if (r.cc !== "javac") { err.innerHTML = "Compile Java with <code>javac</code>. The command <code>" + LT.esc(r.cc || "") + "</code> " + (r.cc === "java" ? "runs a class that is already compiled." : "is not a Java compiler."); return; }
if (!r.files.length) { err.textContent = "javac: no source files"; return; }
var f = r.files[0];
if (!/\.java$/.test(f)) s.push([false, "error: Class names, '" + LT.esc(f) + "', are only accepted if annotation processing is explicitly requested. (Give the file name with .java.)"]);
else if (f !== src) s.push([false, "error: file not found: " + LT.esc(f) + (f.toLowerCase() === src.toLowerCase() ? ". Linux file names are case sensitive." : "")]);
else { s.push([true, "<code>javac " + LT.esc(f) + "</code> makes <code>" + cls + ".class</code> (bytecode, not machine code)."]); made.push(cls + ".class"); }
out.appendChild(steps(s)); out.appendChild(pipe(made.length ? 0 : -1));
return;
}
if (r.errs.length) { err.innerHTML = r.errs.join(" "); return; }
var f2 = r.files[0], ext = (f2.match(/\.(\w+)$/) || [])[1] || "";
if (r.files.some(function (x) { return x !== src && !/\.o$/.test(x); })) { s.push([false, r.cc + ": " + LT.esc(r.files.filter(function (x) { return x !== src; })[0]) + ": No such file or directory"]); out.appendChild(steps(s)); return; }
base = src.replace(/\.\w+$/, "");
last = r.stop === "-E" ? 0 : r.stop === "-S" ? 1 : r.stop === "-c" ? 2 : 3;
var outName = r.out || (last === 0 ? "(printed on the screen)" : last === 3 ? "a.out" : base + stages[last][2]);
if (lang === "cpp" && r.cc === "gcc" && last === 3) {
s.push([true, "gcc sees <code>." + ext + "</code> and compiles it as C++."]);
s.push([false, "Link fails: the linker cannot find <code>std::cout</code> and the other C++ library parts, because gcc does not add the C++ library. Use <code>g++</code>, or add <code>-lstdc++</code>."]);
out.appendChild(steps(s)); out.appendChild(pipe(2)); return;
}
if (lang === "c" && r.cc === "g++") s.push([true, "g++ compiles a .c file as C++. Simple C programs usually still work."]);
s.push([true, "Stops after: <b>" + stages[last][0].toLowerCase() + "</b>" + (r.stop ? " (because of <code>" + r.stop + "</code>)" : "") + ". Output: <code>" + LT.esc(outName) + "</code>"]);
if (r.flags.indexOf("-Wall") >= 0) s.push([true, "<code>-Wall</code> turns on most warnings. Worth using every time."]);
if (r.out && r.out === src) s.push([false, "Careful: <code>-o " + LT.esc(src) + "</code> would overwrite your source file."]);
if (last === 3) made.push(outName);
out.appendChild(steps(s)); out.appendChild(pipe(last));
}
function pipe(n) {
return h("div.ls-bar", stages.map(function (st, i) { return h("span" + (i <= n ? ".b" + (i % 4) : ".bf"), { style: { flex: "1" }, title: st[1] }, st[0]); }));
}
function run() {
res.innerHTML = ""; var c = runl.value.trim(), L = function (s, k) { res.appendChild(h("div" + (k ? "." + k : ""), s)); };
L("$ " + c, "p");
if (lang === "java") {
var m = c.match(/^java\s+(\S+)$/);
if (!m) return L("Run a class with: java ClassName", "e");
if (!made.length) return L("Error: Could not find or load main class " + m[1] + " (compile it first)", "e");
if (m[1] !== cls) return L("Error: Could not find or load main class " + m[1] + (/\.class$/.test(m[1]) ? "  (give the class name, without .class)" : ""), "e");
return (cfg.output || ["Hello World from Java on Red Hat Linux"]).forEach(function (x) { L(x); });
}
var name = c.replace(/^\.\//, "");
if (!/^\.\//.test(c) && c.indexOf("/") < 0) return L("bash: " + c + ": command not found  (the current folder is not on the search path; use ./" + c + ")", "e");
if (made.indexOf(name) < 0) return L("bash: " + c + ": No such file or directory", "e");
(cfg.output || ["Hello World"]).forEach(function (x) { L(x); });
}
line.addEventListener("input", go);
el.append(LT.field("Compile", line), h("div.lt-acts", (cfg.presets || []).map(function (p) { return LT.btn(p, function () { line.value = p; go(); }, "ghost"); })), err, out, LT.row(LT.field("Run", runl), LT.btn("Run", run, "primary")), res);
go();
});
/* ---------- Labs 12, 13: trace the programs ---------- */
function trace(prog, n, lang) {
var rows = [], outp = "";
if (prog === "palin") {
var o = n, rev = 0, d; rows.push(["start", "n=" + n, "reversed=0"]);
while (n > 0) { d = n % 10; rev = rev * 10 + d; n = Math.floor(n / 10); rows.push(["loop", "digit=" + d, "reversed=" + rev, "n=" + n]); }
outp = o + (o === rev ? " is a palindrome" : " is not a palindrome");
} else if (prog === "fibo") {
var a = 0, b = 1, nx, seq2 = [];
for (var i = 1; i <= n; i++) { seq2.push(a); nx = a + b; rows.push(["i=" + i, "print " + a, "next=" + nx, "a=" + b + ", b=" + nx]); a = b; b = nx; }
outp = "Fibonacci series:" + seq2.map(function (x) { return " " + x; }).join("");
} else {
var p = n >= 2; rows.push(["start", "n=" + n, n < 2 ? (lang === "cpp" ? "n &lt; 2: return false" : "n &lt; 2: prime=0") : "prime=1"]);
for (var j = 2; j * j <= n; j++) { var r = n % j; rows.push(["i=" + j, "i*i=" + j * j, n + " % " + j + " = " + r, r ? "go on" : (lang === "cpp" ? "return false" : "prime=0, break")]); if (!r) { p = false; break; } }
if (n >= 2) rows.push(["end", "loop stops", p ? "no divisor up to √" + n : "", ""]);
outp = n + (p ? " is a prime number" : " is not a prime number");
}
return { rows: rows, out: outp };
}
LT.sna.trace = trace;
LT.register("ctrace", function (el, cfg) {
var lang = cfg.lang || "c", prog = LT.select([["palin", "palindrome"], ["fibo", "Fibonacci"], ["prime", "prime"]], cfg.prog || "palin", go, "program"), n = LT.input(cfg.n || 121, { type: "number", label: "input number", size: 8, on: go }), out = h("div"), err = LT.err(), code = h("pre");
var SRC = {
palin: lang === "cpp" ? "while (n > 0) {\n    digit = n % 10;\n    reversed = reversed * 10 + digit;\n    n = n / 10;\n}\nif (original == reversed) cout << original << \" is a palindrome\" << endl;" : "while (n > 0) {\n    digit = n % 10;\n    reversed = reversed * 10 + digit;\n    n = n / 10;\n}\nif (original == reversed) printf(\"%d is a palindrome\\n\", original);",
fibo: lang === "cpp" ? "for (int i = 1; i <= n; i++) {\n    cout << \" \" << a;\n    long next = a + b;\n    a = b;\n    b = next;\n}" : "for (i = 1; i <= n; i++) {\n    printf(\" %ld\", a);\n    next = a + b;\n    a = b;\n    b = next;\n}",
prime: lang === "cpp" ? "bool isPrime(int n) {\n    if (n < 2) return false;\n    for (int i = 2; i * i <= n; i++)\n        if (n % i == 0) return false;\n    return true;\n}" : "if (n < 2) prime = 0;\nfor (i = 2; i * i <= n; i++) {\n    if (n % i == 0) { prime = 0; break; }\n}"
};
function go() {
err.textContent = ""; out.innerHTML = ""; code.textContent = SRC[prog.value];
var v = n.value.trim(), lim = prog.value === "fibo" ? [0, 40] : prog.value === "palin" ? [-99999999, 99999999] : [-1000000, 2000000000];
if (!/^-?\d+$/.test(v) || +v < lim[0] || +v > lim[1]) { err.textContent = prog.value === "fibo" ? "Type how many terms, from 0 to 40." : "Type a whole number between " + lim[0] + " and " + lim[1] + "."; return; }
var T = trace(prog.value, +v, lang), shown = T.rows.slice(0, 60);
out.appendChild(LT.table(null, shown.map(function (r) { return r.map(function (c) { return "<code>" + c + "</code>"; }); })));
if (T.rows.length > 60) out.appendChild(LT.note("(only the first 60 steps are shown)"));
out.appendChild(h("div.ls-term", h("div.p", "$ ./" + prog.value + ".out"), h("div", (prog.value === "fibo" ? "How many terms? " : "Enter a number: ") + v), h("div", T.out)));
if (prog.value === "prime") out.appendChild(LT.note("The loop checked " + Math.max(0, T.rows.length - 2) + " divisors instead of " + Math.max(0, +v - 2) + ". If n has a factor bigger than its square root, it also has one smaller, so stopping at √n is enough."));
if (prog.value === "palin" && +v < 0) out.appendChild(LT.note("For a negative number the loop never runs, so reversed stays 0 and the answer is \"not a palindrome\"."));
if (prog.value === "fibo") out.appendChild(LT.note("On 32-bit Red Hat (i686), <code>long</code> is 32 bits, so terms past about the 47th would overflow."));
}
el.append(LT.row(LT.field("Program", prog), LT.field("Input", n)), code, err, out); go();
});
/* ---------- Lab 14: Apache virtual hosts ---------- */
function parseVhosts(t) {
var v = [], cur = null, errs = [], nvh = false;
t.split("\n").forEach(function (raw, i) {
var l = raw.replace(/#.*/, "").trim(); if (!l) return;
var m;
if (/^NameVirtualHost\s+\S+/i.test(l)) nvh = true;
else if ((m = l.match(/^<VirtualHost\s+([^>]+)>$/i))) { if (cur) errs.push("Line " + (i + 1) + ": a VirtualHost opens inside another one."); cur = { addr: m[1], names: [], line: i + 1 }; }
else if (/^<\/VirtualHost>$/i.test(l)) { if (!cur) errs.push("Line " + (i + 1) + ": &lt;/VirtualHost&gt; with no opening tag."); else v.push(cur); cur = null; }
else if (/^</.test(l)) errs.push("Line " + (i + 1) + ": a tag must be written exactly as <code>&lt;VirtualHost *:80&gt;</code>.");
else if (cur && (m = l.match(/^(ServerName|ServerAlias|DocumentRoot|ServerAdmin|ErrorLog|CustomLog)\s+(.+)$/i))) { var k = m[1].toLowerCase(); if (k === "servername") cur.names.unshift(m[2].trim()); else if (k === "serveralias") cur.names = cur.names.concat(m[2].trim().split(/\s+/)); else cur[k] = m[2].trim().replace(/^"|"$/g, ""); }
else if (cur) errs.push("Line " + (i + 1) + ": Invalid command '" + LT.esc(l.split(/\s+/)[0]) + "', perhaps misspelled.");
});
if (cur) errs.push("A &lt;VirtualHost&gt; is never closed.");
return { v: v, errs: errs, nvh: nvh };
}
LT.sna.parseVhosts = parseVhosts;
LT.register("vhost", function (el, cfg) {
var t = ta(cfg.conf, 10, "httpd.conf (end)"), hosts = ta(cfg.hosts || "192.168.1.1 www.svkm.com server.svkm.com", 2, "/etc/hosts"), files = cfg.files || [], url = LT.input(cfg.url || "http://www.svkm.com/", { label: "address", size: 26 }), out = LT.out(), err = LT.err(), chk = LT.out();
function go() {
err.textContent = ""; out.innerHTML = ""; chk.innerHTML = "";
var P = parseVhosts(t.value), m = url.value.trim().match(/^(?:http:\/\/)?([^\/:\s]+)(\/\S*)?$/i);
chk.appendChild(steps(P.errs.length ? P.errs.map(function (e) { return [false, e]; }) : [[true, "<code>httpd -t</code>: Syntax OK"]].concat(P.v.length > 1 && !P.nvh ? [[false, "[warn] _default_ VirtualHost overlap on port 80, the first has precedence. Apache 2.2 needs <code>NameVirtualHost *:80</code> for name-based hosts."]] : [])));
if (!m) { err.textContent = "Type an address like http://www.svkm.com/"; return; }
if (P.errs.length) { out.innerHTML = "<p>httpd will not restart until the syntax errors are fixed.</p>"; return; }
var name = m[1].toLowerCase(), path = m[2] || "/", ip = p4(name) != null ? name : null, s = [];
if (!ip) hosts.value.split("\n").forEach(function (l) { var x = l.trim().split(/\s+/); if (x.slice(1).map(function (y) { return y.toLowerCase(); }).indexOf(name) >= 0 && !ip) ip = x[0]; });
if (!ip) { out.appendChild(steps([[false, "The browser cannot find <code>" + LT.esc(name) + "</code>. Add it to <code>/etc/hosts</code> or to DNS."]])); return; }
s.push([true, "<code>" + LT.esc(name) + "</code> resolves to " + ip + ". The browser sends <code>Host: " + LT.esc(name) + "</code>."]);
var hit = P.nvh || P.v.length === 1 ? P.v.filter(function (v) { return v.names.some(function (n) { return n.toLowerCase() === name; }); })[0] : null, vh = hit || P.v[0];
if (!vh) { s.push([true, "No virtual hosts, so the main server answers from <code>/var/www/html</code>."]); out.appendChild(steps(s)); return; }
s.push([true, hit ? "It matches the VirtualHost with ServerName <code>" + LT.esc(vh.names[0] || "") + "</code>." : "No ServerName matches, so the <b>first</b> VirtualHost answers (it is the default)."]);
var dr = (vh.documentroot || "").replace(/\/$/, ""), file = dr + (path === "/" || /\/$/.test(path) ? path + "index.html" : path);
if (!dr) { s.push([false, "This VirtualHost has no DocumentRoot."]); out.appendChild(steps(s)); return; }
var dirOK = files.some(function (f) { return f.indexOf(dr + "/") === 0; }), fOK = files.indexOf(file) >= 0;
s.push([fOK, "Apache looks for <code>" + LT.esc(file) + "</code>: " + (fOK ? "found. <b>200 OK</b>, the page is shown." : dirOK ? "not there. <b>404 Not Found</b>." : "the DocumentRoot folder does not exist. httpd warns at restart, and the request gets <b>404</b>.")]);
out.appendChild(steps(s));
}
[t, hosts, url].forEach(function (x) { x.addEventListener("input", go); });
el.append(t, chk, LT.field("/etc/hosts", hosts), LT.row(LT.field("Browse to", url)), h("div.lt-acts", (cfg.tests || []).map(function (u) { return LT.btn(u, function () { url.value = u; go(); }, "ghost"); })), err, out);
go();
});
/* ---------- Lab 15: account files ---------- */
function dstr(days) { var d = new Date(days * 864e5); return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2); }
function decode(line) {
var l = line.trim(), f = l.split(":"), r = [];
if (!l) return null;
var su = l.match(/^(%?[\w.-]+)\s+([\w.-]+)\s*=\s*\(([^)]*)\)\s*(NOPASSWD:\s*)?(.+)$/);
if (su) return { kind: "/etc/sudoers", rows: [["who", su[1], su[1][0] === "%" ? "members of group " + su[1].slice(1) : "user " + su[1]], ["host", su[2], su[2] === "ALL" ? "on any machine" : "only on " + su[2]], ["run as", su[3], su[3] === "ALL" ? "as any user, root too" : "as " + su[3]], ["commands", su[5], su[5] === "ALL" ? "any command" : "only these commands"]].concat(su[4] ? [["NOPASSWD", "yes", "no password asked"]] : []) };
if (f.length === 7) return { kind: "/etc/passwd", rows: [["login", f[0], ""], ["password", f[1], f[1] === "x" ? "the real hash is in /etc/shadow" : "an old style password field"], ["UID", f[2], +f[2] === 0 ? "root" : +f[2] < 500 ? "system account (below 500 on Red Hat 6)" : "normal user"], ["GID", f[3], "primary group"], ["comment", f[4], "full name, set with useradd -c"], ["home", f[5], ""], ["shell", f[6], /nologin|false/.test(f[6]) ? "cannot log in to a shell" : "login shell, change with chsh"]] };
if (f.length === 9) {
var pw = f[1], last = +f[2], max = f[4] === "" ? null : +f[4], warn = +f[5];
var st = pw === "!!" ? "no password set yet" : pw[0] === "!" ? "locked (passwd -l puts ! in front)" : pw === "*" ? "cannot log in with a password" : pw.indexOf("$6$") === 0 ? "SHA-512 hash" : pw.indexOf("$1$") === 0 ? "MD5 hash" : "hash";
r = [["login", f[0], ""], ["password", pw.length > 16 ? pw.slice(0, 14) + "..." : pw, st], ["last change", f[2], f[2] ? dstr(last) + " (days since 1 Jan 1970)" : "never"], ["min days", f[3], "wait this long before changing again"], ["max days", f[4], max >= 99999 ? "never expires" : max != null && f[2] ? "expires " + dstr(last + max) + " (chage -M)" : ""], ["warn days", f[5], f[5] && max < 99999 && f[2] ? "warnings from " + dstr(last + max - warn) + " (chage -W)" : ""], ["inactive", f[6], ""], ["expire", f[7], f[7] ? "account ends " + dstr(+f[7]) : "account never ends"]];
return { kind: "/etc/shadow", rows: r };
}
if (f.length === 4) return { kind: "/etc/group", rows: [["group", f[0], ""], ["password", f[1], "x: kept in /etc/gshadow"], ["GID", f[2], ""], ["members", f[3] || "(none)", f[3] ? "extra members, added with gpasswd -a or usermod -aG" : "users with this as primary group are not listed here"]] };
return { kind: null };
}
LT.sna.decode = decode;
LT.register("acct", function (el, cfg) {
var inp = ta(cfg.line || "rahul:x:1500:1500:Rahul Sharma:/home/rahul:/bin/bash", 2, "account line"), out = LT.out(), err = LT.err();
function go() {
err.textContent = ""; out.innerHTML = "";
var d = decode(inp.value.split("\n")[0]);
if (!d) { err.textContent = "Paste one line from /etc/passwd, /etc/shadow, /etc/group or /etc/sudoers."; return; }
if (!d.kind) { err.textContent = "That line has " + inp.value.split(":").length + " fields. passwd lines have 7, shadow 9, group 4, separated by colons."; return; }
out.appendChild(h("p", { html: "This is a line from <code>" + d.kind + "</code>." }));
out.appendChild(LT.table(["Field", "Value", "Meaning"], d.rows.map(function (r) { return [r[0], "<code>" + LT.esc(r[1]) + "</code>", LT.esc(r[2])]; })));
}
inp.addEventListener("input", go);
el.append(inp, h("div.lt-acts", (cfg.samples || []).map(function (s) { return LT.btn(s[0], function () { inp.value = s[1]; go(); }, "ghost"); })), err, out); go();
});
/* ---------- Lab 16: Java sockets ---------- */
function utf(s) { var b = []; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c >= 1 && c < 128) b.push(c); else if (c < 2048) b.push(192 | c >> 6, 128 | c & 63); else b.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63); } return [b.length >> 8, b.length & 255].concat(b); }
LT.sna.utf = utf;
LT.register("socket", function (el, cfg) {
var msg = LT.input(cfg.msg || "Hello Server", { label: "message", size: 18 }), ip = LT.input(cfg.ip || "192.168.1.3", { label: "server address in the client", size: 13 }), port = LT.input(cfg.port || 6666, { type: "number", label: "client port", size: 6 }),
fault = LT.select([["none", "everything right"], ["noserver", "server not started"], ["fw", "server firewall on"], ["twice", "start the server twice"]], "none", build, "what goes wrong"), pic = h("div"), info = h("div"), hex = h("pre"), err = LT.err(), frames = [], pl;
function build() {
err.textContent = "";
var P = +port.value, A = ip.value.trim(), real = cfg.server || "192.168.1.3", f = fault.value, M = msg.value;
if (!/^\d+$/.test(port.value) || P < 1 || P > 65535) { err.textContent = "A port is a number from 1 to 65535."; return; }
if (p4(A) == null) { err.textContent = "Type the server's IPv4 address."; return; }
if (M.length > 200) { err.textContent = "Keep the message under 200 characters for this demo."; return; }
var F = [];
if (f === "twice") F.push({ m: [], t: "A second <code>java MyServer</code> fails: <code>java.net.BindException: Address already in use</code>. Only one program may listen on a port." });
else {
F.push({ m: [], t: "Server: <code>new ServerSocket(6666)</code> " + (f === "noserver" ? "never ran. Nothing listens on port 6666." : "opens port 6666, then <code>accept()</code> waits.") });
F.push({ m: [{ f: 0, t: 1, label: "SYN to " + A + ":" + P }], t: "Client: <code>new Socket(\"" + LT.esc(A) + "\", " + P + ")</code> starts a TCP connection." });
if (A !== real) F.push({ m: [{ f: 0, t: 1, label: "SYN ... no reply" }], t: "No machine answers at " + LT.esc(A) + ". After a while: <code>java.net.ConnectException: Connection timed out</code>." });
else if (f === "fw") F.push({ m: [{ f: 0, t: 1, label: "SYN" }, { f: 1, t: 0, label: "ICMP host prohibited" }], t: "iptables on the server rejects the packet: <code>java.net.NoRouteToHostException: No route to host</code>. Open the port or run <code>service iptables stop</code>." });
else if (f === "noserver" || P !== 6666) F.push({ m: [{ f: 0, t: 1, label: "SYN" }, { f: 1, t: 0, label: "RST" }], t: "Nothing listens on port " + P + ", so the server's kernel answers with a reset: <code>java.net.ConnectException: Connection refused</code>." });
else {
var b = utf(M);
F.push({ m: [{ f: 0, t: 1, label: "SYN" }, { f: 1, t: 0, label: "SYN, ACK" }, { f: 0, t: 1, label: "ACK" }], t: "Three-way handshake done. <code>accept()</code> returns a Socket for this client." });
F.push({ m: [{ f: 0, t: 1, label: "writeUTF: " + b.length + " bytes" }], t: "<code>writeUTF</code> sends 2 bytes of length (" + (b.length - 2) + "), then the text." });
F.push({ m: [{ f: 0, t: 1, label: "FIN (client closes)" }], t: "Server prints: <code>Message from client: " + LT.esc(M) + "</code>. Both sides call <code>close()</code>." });
hex.textContent = "Bytes on the wire:\n" + b.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(" ");
}
}
if (!(f === "none" && A === real && P === 6666)) hex.textContent = "";
frames = F; pl.reset(F.length);
}
pl = LT.player({ frames: 1, render: function (i) { if (!frames.length) return; var all = []; frames.slice(0, i + 1).forEach(function (x) { all = all.concat(x.m); }); pic.innerHTML = ""; if (all.length) pic.appendChild(seq(["client", "server"], all, all.length - 1, 480)); info.innerHTML = "<p>" + frames[i].t + "</p>"; } });
[msg, ip, port].forEach(function (x) { x.addEventListener("input", build); });
el.append(LT.row(LT.field("Message", msg), LT.field("Server IP", ip), LT.field("Port", port), LT.field("Fault", fault)), err, pl.el, pic, info, hex);
build();
});
})();
