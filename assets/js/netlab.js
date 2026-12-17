/* NetLab: the network simulator and editor of the Computer Networks and Data Communication labs */
/* NetLab core: the network model and its simulation, with no page code (so it also runs in Node for tests).
   A network is plain JSON: { devices: [...], links: [...] }. NETCORE computes link state, VLANs and trunks,
   spanning tree, ARP and IP forwarding, static/RIP/OSPF/EIGRP routing, DHCP, DNS, HTTP, ACLs, NAT and frame relay,
   and returns each packet's journey as a list of events for the page to animate. */
(function (root) {
  "use strict";
  const NC = {};

  /* ---------------- addresses ---------------- */
  const ip2n = s => {
    if (typeof s !== "string") return NaN;
    const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!m) return NaN;
    const o = m.slice(1).map(Number);
    if (o.some(x => x > 255)) return NaN;
    return ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
  };
  const n2ip = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
  const lenMask = l => (l === 0 ? 0 : (0xffffffff << (32 - l)) >>> 0);
  const maskLen = m => { const n = typeof m === "number" ? m : ip2n(m); if (isNaN(n)) return -1; let l = 0; while (l < 32 && (n & (0x80000000 >>> l))) l++; return lenMask(l) === n ? l : -1; };
  const isIP = s => !isNaN(ip2n(s));
  const isMask = s => maskLen(s) >= 0;
  const and = (a, b) => (a & b) >>> 0;
  const netOf = (ip, mask) => and(ip2n(ip), ip2n(mask));
  const classOf = ip => { const f = ip2n(ip) >>> 24; return f < 128 ? "A" : f < 192 ? "B" : f < 224 ? "C" : f < 240 ? "D" : "E"; };
  const classMaskN = n => { const f = n >>> 24; return f < 128 ? lenMask(8) : f < 192 ? lenMask(16) : lenMask(24); };
  const majorNet = n => and(n, classMaskN(n));
  const wildMatch = (ip, net, wild) => (((ip2n(ip) ^ ip2n(net)) & ~ip2n(wild)) >>> 0) === 0;
  const prefixStr = (n, l) => n2ip(n) + "/" + l;
  Object.assign(NC, { ip2n, n2ip, lenMask, maskLen, isIP, isMask, netOf, classOf, classMaskN, majorNet, wildMatch, prefixStr });

  /* ---------------- interface names ---------------- */
  const IFTYPES = [["GigabitEthernet", "Gig", /^g(i(g(a(b(i(t(e(t(h(e(r(n(e(t)?)?)?)?)?)?)?)?)?)?)?)?)?)?$/],
    ["FastEthernet", "Fa", /^f(a(s(t(e(t(h(e(r(n(e(t)?)?)?)?)?)?)?)?)?)?)?$/],
    ["Ethernet", "Eth", /^e(t(h(e(r(n(e(t)?)?)?)?)?)?)?$/],
    ["Serial", "Se", /^s(e(r(i(a(l)?)?)?)?)?$/],
    ["Vlan", "Vlan", /^v(l(a(n)?)?)?$/],
    ["Loopback", "Lo", /^l(o(o(p(b(a(c(k)?)?)?)?)?)?)?$/],
    ["Port", "Port", /^p(o(r(t)?)?)?$/]];
  // "fa0/1", "FastEthernet 0/1.100", "s0/0/0" -> "FastEthernet0/1" etc. Returns "" if it does not look like an interface.
  function canonIf(s) {
    const m = String(s).replace(/\s+/g, "").match(/^([a-z]+)([\d/.:]+)$/i);
    if (!m) return "";
    for (const [long, , re] of IFTYPES) if (re.test(m[1].toLowerCase())) return long + m[2];
    return "";
  }
  function shortIf(n) {
    for (const [long, short] of IFTYPES) if (n.startsWith(long)) return short + n.slice(long.length);
    return n;
  }
  const ifSpeed = n => n.startsWith("Loop") ? 8e9 : n.startsWith("Gig") ? 1e9 : n.startsWith("Fast") ? 1e8 : n.startsWith("Serial") ? 1544000 : n.startsWith("Eth") ? 1e7 : 1e8;
  Object.assign(NC, { canonIf, shortIf, ifSpeed });

  /* ---------------- devices ---------------- */
  const HOSTS = ["pc", "laptop", "server"];
  const isHost = d => HOSTS.includes(d.type);
  const isL2 = d => d.type === "switch" || d.type === "hub";
  NC.isHost = isHost; NC.isL2 = isL2;

  function macFor(id, i) {
    let h = 2166136261;
    for (const c of id + ":" + i) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    const x = (h >>> 0).toString(16).padStart(8, "0").toUpperCase(), y = ((Math.imul(h, 2654435761) >>> 0) & 0xffff).toString(16).padStart(4, "0").toUpperCase();
    return `00${x.slice(0, 2)}.${x.slice(2, 6)}.${y}`.replace(/^00(..)\./, (a, b) => "00" + b.slice(0, 2) + ".");
  }
  NC.macFor = macFor;

  const MODELS = {
    pc: () => ["FastEthernet0"], laptop: () => ["FastEthernet0"], server: () => ["FastEthernet0"],
    "switch:2950": () => Array.from({ length: 24 }, (_, i) => "FastEthernet0/" + (i + 1)).concat(["GigabitEthernet0/1", "GigabitEthernet0/2"]),
    "switch:2960": () => Array.from({ length: 24 }, (_, i) => "FastEthernet0/" + (i + 1)).concat(["GigabitEthernet0/1", "GigabitEthernet0/2"]),
    "switch:PT": () => ["FastEthernet0/1", "FastEthernet1/1", "FastEthernet2/1", "FastEthernet3/1", "FastEthernet4/1", "FastEthernet5/1"],
    "router:2811": () => ["FastEthernet0/0", "FastEthernet0/1", "Serial0/2/0", "Serial0/2/1", "Serial0/3/0", "Serial0/3/1"],
    "router:2911": () => ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2", "Serial0/0/0", "Serial0/0/1"],
    "router:1941": () => ["GigabitEthernet0/0", "GigabitEthernet0/1", "Serial0/0/0", "Serial0/0/1"],
    "router:1841": () => ["FastEthernet0/0", "FastEthernet0/1", "Serial0/0/0", "Serial0/0/1", "Serial0/1/0", "Serial0/1/1"],
    "router:PT": () => ["FastEthernet0/0", "FastEthernet1/0", "Serial2/0", "Serial3/0", "FastEthernet4/0", "FastEthernet5/0"],
    hub: () => Array.from({ length: 6 }, (_, i) => "Port" + i),
    cloud: () => ["Serial0", "Serial1", "Serial2", "Serial3"],
  };
  NC.MODELS = MODELS;
  const DEFAULT_MODEL = { switch: "2960", router: "2811" };

  function newDevice(type, o = {}) {
    const model = o.model || DEFAULT_MODEL[type] || "";
    const key = model ? type + ":" + model : type;
    const names = o.ports || (MODELS[key] || MODELS[type])();
    const d = { id: o.id || "d" + Math.random().toString(36).slice(2, 8), type, model, name: o.name || type, x: o.x || 100, y: o.y || 100 };
    if (isHost(d)) {
      d.ifs = names.map(n => ({ n, ip: "", mask: "" }));
      d.gw = ""; d.dns = ""; d.dhcp = false;
      if (type === "server") d.svc = { dns: { on: false, recs: [] }, http: { on: true, html: "<h1>Welcome</h1><p>This page is served by " + d.name + ".</p>" }, dhcp: { on: false, gw: "", dns: "", start: "", mask: "", max: 50 }, tftp: { on: false, files: [] } };
    } else if (type === "switch") {
      d.hostname = o.hostname || "Switch";
      d.ifs = names.map(n => ({ n, mode: "dynamic", vlan: 1, shut: false }));
      d.vlans = { 1: "default" }; d.stpMode = "pvst"; d.stpPrio = {};
    } else if (type === "router") {
      d.hostname = o.hostname || "Router";
      d.ifs = names.map(n => ({ n, ip: "", mask: "", shut: true }));
      d.routes = []; d.rip = null; d.ospf = []; d.eigrp = []; d.pools = []; d.excl = []; d.acls = {};
      d.nat = { pools: [], statics: [], dyn: [] }; d.vty = { acl: "", login: false, pass: "", transport: "all" };
      d.flash = model === "PT" ? [{ name: "pt1000-i-mz.122-28.bin", size: 5571584 }] : model === "2911" ? [{ name: "c2900-universalk9-mz.SPA.151-4.M4.bin", size: 33591768 }] : [{ name: "c2800nm-advipservicesk9-mz.124-15.T1.bin", size: 50938004 }];
      d.startup = null; d.dialog = true;
    } else if (type === "hub") {
      d.ifs = names.map(n => ({ n }));
    } else if (type === "cloud") {
      d.ifs = names.map(n => ({ n, dlcis: [] })); d.frmap = [];
    }
    return Object.assign(d, o.cfg || {});
  }
  NC.newDevice = newDevice;

  const dev = (net, id) => net.devices.find(d => d.id === id);
  const sviOf = d => { if (!d || d.type !== "switch") return null; if (!d.svi) d.svi = { ip: "", mask: "", shut: true }; d.svi.n = "Vlan" + (d.svi.vlan || 1); return d.svi; };
  const iface = (d, n) => { if (!d || !d.ifs) return null; const f = d.ifs.find(i => i.n === n); if (f) return f; if (d.type === "switch" && /^Vlan\d+$/.test(n)) { const s = sviOf(d); return s.n === n ? s : null; } return null; };
  NC.sviOf = sviOf;
  const physIfs = d => (d.ifs || []).filter(i => !i.parent && !i.lo);
  NC.dev = dev; NC.iface = iface; NC.physIfs = physIfs;
  NC.byName = (net, name) => net.devices.find(d => d.name === name || d.hostname === name);
  NC.hostIf = d => d.ifs[0];

  /* ---------------- links ---------------- */
  // link: { id, a:[devId, port], b:[devId, port], cable: "straight"|"cross"|"serial", dce: devId, cut: bool }
  const peerOf = (net, d, port) => {
    for (const l of net.links) {
      if (l.a[0] === d && l.a[1] === port) return { dev: l.b[0], port: l.b[1], link: l };
      if (l.b[0] === d && l.b[1] === port) return { dev: l.a[0], port: l.a[1], link: l };
    }
    return null;
  };
  NC.peerOf = peerOf;
  const group = d => (isHost(d) || d.type === "router") ? "dte" : "dce";
  function rightCable(net, a, b) {
    const A = dev(net, a[0]), B = dev(net, b[0]);
    const sa = a[1].startsWith("Serial"), sb = b[1].startsWith("Serial");
    if (sa || sb) return "serial";
    return group(A) === group(B) ? "cross" : "straight";
  }
  NC.rightCable = rightCable;
  NC.freePorts = (net, d) => physIfs(d).map(i => i.n).filter(n => !peerOf(net, d.id, n));

  // physical/line state of a link: {up, why}
  function linkState(net, l) {
    const A = dev(net, l.a[0]), B = dev(net, l.b[0]);
    if (!A || !B) return { up: false, why: "missing device" };
    if (l.cut) return { up: false, why: "the cable is cut" };
    const need = rightCable(net, l.a, l.b);
    if (need !== l.cable) return { up: false, why: need === "serial" ? "a serial port needs a serial cable" : `this pair needs a ${need === "cross" ? "cross-over" : "straight-through"} cable, not ${l.cable === "cross" ? "cross-over" : l.cable === "serial" ? "serial" : "straight-through"}` };
    for (const [D, p] of [[A, l.a[1]], [B, l.b[1]]]) {
      const i = iface(D, p);
      if (!i) return { up: false, why: "no such port " + p };
      if (i.shut) return { up: false, why: `${D.hostname || D.name} ${shortIf(p)} is administratively down (shutdown)`, admin: D.id };
      if (D.type === "router" && D.boot === "rommon") return { up: false, why: `${D.hostname} is in ROMmon (no IOS)` };
    }
    if (l.cable === "serial") {
      const dceId = l.dce || l.a[0], D = dev(net, dceId), p = dceId === l.a[0] ? l.a[1] : l.b[1];
      if (D.type === "router" && !(iface(D, p).clock > 0)) return { up: false, line: true, why: `line protocol down: no clock rate on the DCE end (${D.hostname} ${shortIf(p)})` };
      const ea = A.type === "router" ? (iface(A, l.a[1]).enc || "hdlc") : "frame-relay", eb = B.type === "router" ? (iface(B, l.b[1]).enc || "hdlc") : "frame-relay";
      if (ea !== eb) return { up: false, line: true, why: `line protocol down: encapsulation mismatch (${ea} / ${eb})` };
      const ra = A.type === "router" ? A : B.type === "router" ? B : null, cl = A.type === "cloud" ? [A, l.a[1]] : B.type === "cloud" ? [B, l.b[1]] : null;
      if (ra && cl) { const ri = iface(ra, ra === A ? l.a[1] : l.b[1]), ci = iface(cl[0], cl[1]) || {}; if ((ri.lmi || "cisco") !== (ci.lmi || "cisco")) return { up: false, line: true, why: `line protocol down: LMI type mismatch (${ri.lmi || "cisco"} on ${ra.hostname}, ${ci.lmi || "cisco"} on the frame relay switch)` }; }
    }
    return { up: true, why: "" };
  }
  NC.linkState = linkState;

  /* ---------------- switch ports: access / trunk ---------------- */
  function swMode(net, d, i) {
    if (i.mode === "access") return "access";
    if (i.mode === "trunk") return "trunk";
    const p = peerOf(net, d.id, i.n);
    if (p) { const P = dev(net, p.dev); if (P.type === "switch") { const pi = iface(P, p.port); if (pi.mode === "trunk") return "trunk"; if (pi.mode !== "access" && (i.dtp === "desirable" || pi.dtp === "desirable")) return "trunk"; } }
    return "access";
  }
  NC.swMode = swMode;
  const vlanExists = (sw, v) => v === 1 || (sw.vlans && sw.vlans[v] !== undefined);
  NC.vlanExists = vlanExists;

  /* ---------------- spanning tree ---------------- */
  const stpCost = n => ({ 1e9: 4, 1e8: 19, 1e7: 100 }[ifSpeed(n)] || 19);
  function bridgeId(sw, v) { const p = (sw.stpPrio && sw.stpPrio[v] !== undefined ? +sw.stpPrio[v] : 32768); return [p + v, swMac(sw)]; }
  const swMac = sw => sw.mac || macFor(sw.id, "br");
  const cmpBid = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  const cmpVec = (a, b) => cmpBid(a[0], b[0]) || a[1] - b[1] || cmpBid(a[2], b[2]) || a[3] - b[3];
  // does switch port i carry VLAN v (and is it up)?
  function carries(net, sw, i, v) {
    const p = peerOf(net, sw.id, i.n);
    if (!p || !linkState(net, p.link).up) return false;
    const m = swMode(net, sw, i);
    return m === "trunk" ? vlanExists(sw, v) : (i.vlan || 1) === v && vlanExists(sw, v);
  }
  // returns {vlans:{v:{root, bid:{sw:..}, roles:{"sw|port":"root"|"desg"|"altn"|"back"}, cost:{sw:n}, rootPort:{sw:port}}}}
  function computeSTP(net) {
    const sws = net.devices.filter(d => d.type === "switch");
    const vset = new Set([1]);
    sws.forEach(s => Object.keys(s.vlans || {}).forEach(v => vset.add(+v)));
    const out = {};
    for (const v of vset) {
      const members = sws.filter(s => vlanExists(s, v));
      if (!members.length) continue;
      // segments: switch ports that reach each other through a cable or a hub
      const ports = [], segOf = {};
      members.forEach(s => s.ifs.forEach((i, idx) => { if (!i.parent && carries(net, s, i, v)) ports.push({ sw: s, i, pid: 128 * 4096 + idx + 1, key: s.id + "|" + i.n }); }));
      const segs = [];
      const seen = new Set();
      for (const pt of ports) {
        if (seen.has(pt.key)) continue;
        const seg = { ports: [], hosts: false };
        const stack = [[pt.sw.id, pt.i.n]];
        const vis = new Set();
        while (stack.length) {
          const [d, p] = stack.pop();
          if (vis.has(d + "|" + p)) continue;
          vis.add(d + "|" + p);
          const D = dev(net, d);
          if (D.type === "switch") {
            const k = d + "|" + p, P = ports.find(x => x.key === k);
            if (P && !seen.has(k)) { seen.add(k); seg.ports.push(P); }
            if (D.id !== pt.sw.id || p === pt.i.n) { const pr = peerOf(net, d, p); if (pr && linkState(net, pr.link).up && !vis.has(pr.dev + "|" + pr.port)) stack.push([pr.dev, pr.port]); }
          } else if (D.type === "hub") {
            D.ifs.forEach(hi => { const pr = peerOf(net, d, hi.n); if (pr && linkState(net, pr.link).up) { vis.add(d + "|" + hi.n); stack.push([pr.dev, pr.port]); } });
          } else seg.hosts = true;
        }
        seg.ports.forEach(p => segOf[p.key] = segs.length);
        segs.push(seg);
      }
      const bid = {}; members.forEach(s => bid[s.id] = bridgeId(s, v));
      // iterate BPDUs until stable
      const best = {}; // per port: best vector received [rootBid, cost, senderBid, senderPid]
      let rootOf = {}, costOf = {}, rpOf = {};
      for (let it = 0; it < 40; it++) {
        // each switch picks root and root port from received BPDUs
        members.forEach(s => {
          let bestV = [bid[s.id], 0, bid[s.id], 0], rp = null;
          ports.filter(p => p.sw === s).forEach(p => {
            const r = best[p.key];
            if (!r) return;
            const cand = [r[0], r[1] + stpCost(p.i.n), r[2], r[3]];
            if (cmpBid(cand[0], bestV[0]) < 0 || (cmpBid(cand[0], bestV[0]) === 0 && rp !== null && (cand[1] - bestV[1] || cmpBid(cand[2], bestV[2]) || cand[3] - bestV[3] || p.pid - rp.pid) < 0) || (cmpBid(cand[0], bestV[0]) === 0 && rp === null && cmpBid(cand[0], bid[s.id]) < 0)) { bestV = cand; rp = p; }
          });
          rootOf[s.id] = bestV[0]; costOf[s.id] = rp ? bestV[1] : 0; rpOf[s.id] = rp;
        });
        // each port's offered BPDU; per segment the best one is received by the others
        const nb = {};
        segs.forEach(seg => {
          seg.ports.forEach(rx => {
            let b = null;
            seg.ports.forEach(tx => {
              if (tx === rx || rpOf[tx.sw.id] === tx) return;
              const vec = [rootOf[tx.sw.id], costOf[tx.sw.id], bid[tx.sw.id], tx.pid];
              if (!b || cmpVec(vec, b) < 0) b = vec;
            });
            if (b) nb[rx.key] = b;
          });
        });
        const same = JSON.stringify(nb) === JSON.stringify(best);
        Object.keys(best).forEach(k => delete best[k]); Object.assign(best, nb);
        if (same && it > 2) break;
      }
      const roles = {}, root = members.slice().sort((a, b) => cmpBid(bid[a.id], bid[b.id]))[0].id;
      ports.forEach(p => {
        const s = p.sw;
        if (rpOf[s.id] === p) { roles[p.key] = "root"; return; }
        const mine = [rootOf[s.id], costOf[s.id], bid[s.id], p.pid];
        const seg = segs[segOf[p.key]];
        let isDesg = true, beatBy = null;
        seg.ports.forEach(o => {
          if (o === p || rpOf[o.sw.id] === o) return;
          const vec = [rootOf[o.sw.id], costOf[o.sw.id], bid[o.sw.id], o.pid];
          if (cmpVec(vec, mine) < 0) { isDesg = false; if (!beatBy || cmpVec(vec, beatBy.v) < 0) beatBy = { v: vec, sw: o.sw }; }
        });
        roles[p.key] = isDesg ? "desg" : (beatBy && beatBy.sw === s ? "back" : "altn");
      });
      out[v] = { root, bid, roles, cost: costOf, rootPort: Object.fromEntries(Object.entries(rpOf).map(([k, p]) => [k, p ? p.i.n : null])), rootBid: rootOf };
    }
    return out;
  }
  NC.computeSTP = computeSTP;
  NC.stpCost = stpCost; NC.bridgeId = bridgeId; NC.swMac = swMac;

  /* ---------------- per-network runtime cache ---------------- */
  function rt(net) {
    if (!net._rt) Object.defineProperty(net, "_rt", { value: { ver: -1, arp: {}, mac: {}, nat: {}, aclHits: {}, bindings: {}, conns: [], stpTimers: {}, clock: 0 }, enumerable: false, writable: true });
    return net._rt;
  }
  NC.rt = rt;
  // call after any change to the configuration or the cabling
  NC.touch = net => { const r = rt(net); r.ver++; r.cache = null; };
  function vtpSync(net) {
    const sws = net.devices.filter(d => d.type === "switch" && d.vtp && d.vtp.domain);
    sws.forEach(s => { const j = JSON.stringify(s.vlans); if (s.vtp.mode !== "client" && s.vtp.mode !== "transparent" && s.vtp.last !== j) { if (s.vtp.last !== undefined) s.vtp.rev = (s.vtp.rev || 0) + 1; s.vtp.last = j; } });
    const done = new Set();
    sws.forEach(s0 => {
      if (done.has(s0.id) || s0.vtp.mode === "transparent") return;
      // switches reachable over trunk links (transparent switches pass the adverts on)
      const group = [], stack = [s0], seen = new Set([s0.id]);
      while (stack.length) {
        const s = stack.pop(); group.push(s);
        s.ifs.forEach(i => {
          if (i.shut || swMode(net, s, i) !== "trunk") return;
          const p = peerOf(net, s.id, i.n); if (!p || !linkState(net, p.link).up) return;
          const P = dev(net, p.dev); if (P.type !== "switch" || seen.has(P.id) || swMode(net, P, iface(P, p.port)) !== "trunk") return;
          if (P.vtp && P.vtp.mode === "transparent") { seen.add(P.id); stack.push(P); return; }
          if (!P.vtp || P.vtp.domain !== s0.vtp.domain || (P.vtp.pass || "") !== (s0.vtp.pass || "")) return;
          seen.add(P.id); stack.push(P);
        });
      }
      const members = group.filter(s => s.vtp && s.vtp.mode !== "transparent" && s.vtp.domain === s0.vtp.domain);
      members.forEach(s => done.add(s.id));
      const src = members.filter(s => s.vtp.mode !== "client").sort((a, b) => (b.vtp.rev || 0) - (a.vtp.rev || 0))[0];
      if (!src) return;
      members.forEach(s => { if (s === src) return; const j = JSON.stringify(src.vlans); if (JSON.stringify(s.vlans) !== j) { s.vlans = JSON.parse(j); } s.vtp.rev = src.vtp.rev || 0; if (s.vtp.mode !== "client") s.vtp.last = j; });
    });
  }
  NC.vtpSync = vtpSync;
  function cache(net) {
    const r = rt(net);
    if (!r.cache) {
      vtpSync(net);
      r.cache = { stp: computeSTP(net) };
      r.cache.routes = computeRouting(net);
    }
    return r.cache;
  }
  NC.cache = cache;

  // spanning-tree role/state of a switch port for a VLAN (forwarding unless blocked)
  function portFwd(net, sw, port, v) {
    const st = cache(net).stp[v];
    if (!st) return true;
    const role = st.roles[sw.id + "|" + port];
    if (!role) return true; // edge port (host) or not in this VLAN
    if (role === "altn" || role === "back") return false;
    const t = rt(net).stpTimers[sw.id + "|" + port + "|" + v];
    if (t !== undefined && rt(net).clock < t) return false;
    return true;
  }
  NC.portFwd = portFwd;

  /* ---------------- layer 2: flood a frame ---------------- */
  // An L3 endpoint is {dev, ifn} (host NIC, router interface or subinterface).
  // l2Flood(net, dev, ifn) -> { eps: [{dev, ifn, path:[hop...]}], tree: [hop...] }   hop = {from, to, link, vlan, tag}
  function l3Up(net, d, i) {
    if (!i) return false;
    if (d.type === "router") {
      if (d.boot === "rommon") return false;
      if (i.shut) return false;
      if (i.lo) return true;
      if (i.parent) { const p = iface(d, i.parent); if (!p || p.shut) return false; return physUp(net, d, p.n); }
      return physUp(net, d, i.n);
    }
    if (d.type === "switch" && i === d.svi) {
      const v = i.vlan || 1;
      if (i.shut || !vlanExists(d, v)) return false;
      return d.ifs.some(p => !p.shut && physUp(net, d, p.n) && (swMode(net, d, p) === "trunk" || (p.vlan || 1) === v));
    }
    return physUp(net, d, i.n);
  }
  function physUp(net, d, port) { const p = peerOf(net, typeof d === "string" ? d : d.id, port); return !!p && linkState(net, p.link).up; }
  NC.l3Up = (net, d, ifn) => l3Up(net, d, iface(d, ifn));
  NC.physUp = physUp;

  function l2Flood(net, d0, ifn0) {
    const D0 = d0, I0 = iface(D0, ifn0);
    const eps = [], tree = [];
    if (!l3Up(net, D0, I0)) return { eps, tree };
    let port0 = I0.parent || I0.n, tag0 = I0.dot1q && !I0.native ? I0.dot1q : 0;
    if (port0.startsWith("Serial")) return serialPeers(net, D0, I0);
    const q = [];
    if (D0.type === "switch" && I0 === D0.svi) q.push({ d: D0.id, p: "", tag: 0, path: [], v: I0.vlan || 1 });
    else {
      const first = peerOf(net, D0.id, port0);
      if (!first) return { eps, tree };
      q.push({ d: first.dev, p: first.port, tag: tag0, path: [{ from: D0.id, to: first.dev, link: first.link.id, tag: tag0 }] });
    }
    const seen = new Set();
    while (q.length) {
      const { d, p, tag, path } = q.shift();
      const D = dev(net, d), origin = p === "";
      const key = d + "|" + p + "|" + tag;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!origin) tree.push(path[path.length - 1]);
      if (isHost(D)) { if (!tag) eps.push({ dev: d, ifn: p, path }); continue; }
      if (D.type === "router") {
        const ri = D.ifs.filter(i => (i.parent || i.n) === p && l3Up(net, D, i));
        ri.forEach(i => {
          const want = i.dot1q && !i.native ? i.dot1q : 0;
          if (!i.parent && tag === 0) eps.push({ dev: d, ifn: i.n, path });
          else if (i.parent && i.dot1q && want === tag) eps.push({ dev: d, ifn: i.n, path });
        });
        continue;
      }
      if (D.type === "hub") {
        D.ifs.forEach(hi => {
          if (hi.n === p) return;
          const pr = peerOf(net, d, hi.n);
          if (pr && linkState(net, pr.link).up) q.push({ d: pr.dev, p: pr.port, tag, path: path.concat([{ from: d, to: pr.dev, link: pr.link.id, tag }]) });
        });
        continue;
      }
      if (D.type === "switch") {
        let v;
        if (origin) v = D.svi.vlan || 1;
        else {
          const ii = iface(D, p), mode = swMode(net, D, ii);
          if (mode === "access") { if (tag) continue; v = ii.vlan || 1; } else v = tag || (ii.native || 1);
          if (!vlanExists(D, v)) continue;
          if (!portFwd(net, D, p, v)) continue;
          // learn the MAC (for show mac address-table)
          const mt = rt(net).mac[d] || (rt(net).mac[d] = {});
          mt[v + "|" + path[0].from] = p;
          const sv = D.svi;
          if (sv && sv.ip && (sv.vlan || 1) === v && l3Up(net, D, sv) && !eps.some(e => e.dev === d)) eps.push({ dev: d, ifn: "Vlan" + v, path });
        }
        D.ifs.forEach(oi => {
          if (oi.n === p || oi.shut) return;
          const pr = peerOf(net, d, oi.n);
          if (!pr || !linkState(net, pr.link).up) return;
          const om = swMode(net, D, oi);
          if (om === "access" && (oi.vlan || 1) !== v) return;
          if (!portFwd(net, D, oi.n, v)) return;
          const otag = om === "trunk" ? (v === (oi.native || 1) ? 0 : v) : 0;
          q.push({ d: pr.dev, p: pr.port, tag: otag, path: path.concat([{ from: d, to: pr.dev, link: pr.link.id, tag: otag, vlan: v }]) });
        });
      }
    }
    return { eps: eps.filter(e => !(e.dev === D0.id && e.ifn === ifn0)), tree };
  }
  NC.l2Flood = l2Flood;

  // a serial interface's neighbors: the router at the other end (HDLC/PPP) or the PVC through a frame-relay cloud
  function serialPeers(net, D, I) {
    const port = I.parent || I.n, pr = peerOf(net, D.id, port), eps = [], tree = [];
    if (!pr) return { eps, tree };
    const P = dev(net, pr.dev);
    const hop = { from: D.id, to: P.id, link: pr.link.id, tag: 0 };
    if (P.type === "router") {
      if (I.parent) return { eps, tree };
      const pi = iface(P, pr.port);
      if (l3Up(net, P, pi)) { eps.push({ dev: P.id, ifn: pi.n, path: [hop] }); tree.push(hop); }
      return { eps, tree };
    }
    if (P.type === "cloud" && !I.parent && I.enc === "frame-relay") {
      (P.frmap || []).forEach(m => {
        let ld, op, od;
        if (m.a === pr.port) { ld = m.ad; op = m.b; od = m.bd; } else if (m.b === pr.port) { ld = m.bd; op = m.a; od = m.ad; } else return;
        const pr2 = peerOf(net, P.id, op);
        if (!pr2 || !linkState(net, pr2.link).up) return;
        const R = dev(net, pr2.dev); if (R.type !== "router") return;
        const ri = R.ifs.find(i => i.parent === pr2.port && +i.dlci === +od && l3Up(net, R, i)) || (iface(R, pr2.port).enc === "frame-relay" && !iface(R, pr2.port).parent && l3Up(net, R, iface(R, pr2.port)) ? iface(R, pr2.port) : null);
        const hop2 = { from: P.id, to: R.id, link: pr2.link.id, tag: 0 };
        tree.push(hop, hop2);
        if (ri) eps.push({ dev: R.id, ifn: ri.n, path: [hop, hop2], dlci: +ld, rdlci: +od });
      });
      return { eps, tree };
    }
    if (P.type === "cloud" && I.dlci) {
      const m = (P.frmap || []).find(x => (x.a === pr.port && +x.ad === +I.dlci) || (x.b === pr.port && +x.bd === +I.dlci));
      if (!m) return { eps, tree };
      const [op, od] = m.a === pr.port && +m.ad === +I.dlci ? [m.b, m.bd] : [m.a, m.ad];
      const pr2 = peerOf(net, P.id, op);
      if (!pr2 || !linkState(net, pr2.link).up) return { eps, tree };
      const R = dev(net, pr2.dev);
      if (R.type !== "router") return { eps, tree };
      const sub = R.ifs.find(i => (i.parent === pr2.port) && +i.dlci === +od && l3Up(net, R, i));
      const hop2 = { from: P.id, to: R.id, link: pr2.link.id, tag: 0 };
      tree.push(hop, hop2);
      if (sub) eps.push({ dev: R.id, ifn: sub.n, path: [hop, hop2], dlci: +I.dlci, rdlci: +od });
      else { const ph = iface(R, pr2.port); if (ph && ph.enc === "frame-relay" && l3Up(net, R, ph)) eps.push({ dev: R.id, ifn: ph.n, path: [hop, hop2], dlci: +I.dlci, rdlci: +od }); }
    }
    return { eps, tree };
  }

  /* ---------------- addresses on devices ---------------- */
  // all usable L3 interfaces with an address: [{dev, ifn, ip, mask}]
  function l3ifs(net, d) {
    if (isHost(d)) { const i = d.ifs[0]; return i.ip && i.mask && isIP(i.ip) && isMask(i.mask) ? [{ dev: d.id, ifn: i.n, ip: i.ip, mask: i.mask }] : []; }
    if (d.type === "switch") { const s = d.svi; return s && s.ip && s.mask && isIP(s.ip) && isMask(s.mask) && l3Up(net, d, s) ? [{ dev: d.id, ifn: "Vlan" + (s.vlan || 1), ip: s.ip, mask: s.mask }] : []; }
    if (d.type !== "router") return [];
    return d.ifs.filter(i => i.ip && i.mask && isIP(i.ip) && isMask(i.mask) && l3Up(net, d, i)).map(i => ({ dev: d.id, ifn: i.n, ip: i.ip, mask: i.mask }));
  }
  NC.l3ifs = l3ifs;
  NC.ownsIP = (net, d, ip) => (isHost(d) ? d.ifs[0].ip === ip : d.type === "switch" ? !!(d.svi && d.svi.ip === ip && l3Up(net, d, d.svi)) : d.type === "router" && d.ifs.some(i => i.ip === ip && l3Up(net, d, i)));
  // frame relay: may this interface send to ip over that PVC? (a static map, or inverse ARP unless it is turned off)
  NC.frOK = (net, D, ifn, ep, ip) => {
    const I = iface(D, ifn); if (!I || I.parent || I.enc !== "frame-relay") return true;
    const m = (I.frmaps || []).find(x => x.ip === ip && +x.dlci === +ep.dlci);
    if (m) return true;
    if ((I.frmaps || []).some(x => x.ip === ip)) return false;
    return !I.noinarp;
  };
  NC.frBcast = (net, D, ifn, ep) => { const I = iface(D, ifn); if (!I || I.parent || I.enc !== "frame-relay") return true; const E = dev(net, ep.dev), ei = iface(E, ep.ifn); const m = (I.frmaps || []).find(x => x.ip === ei.ip); if (m) return !!m.bc; return !I.noinarp; };

  /* ---------------- routing ---------------- */
  const AD = { C: 0, S: 1, D: 90, O: 110, R: 120 };
  // participating interfaces of a routing process on router r
  function ripIfs(net, r) {
    if (!r.rip) return [];
    return l3ifs(net, r).filter(x => r.rip.nets.some(n => majorNet(ip2n(n)) === majorNet(ip2n(x.ip))));
  }
  function ospfIfs(net, r, proc) {
    const out = [];
    l3ifs(net, r).forEach(x => { const m = proc.nets.find(n => wildMatch(x.ip, n.net, n.wild)); if (m) out.push(Object.assign({ area: +m.area }, x)); });
    return out;
  }
  function eigrpIfs(net, r, proc) {
    return l3ifs(net, r).filter(x => proc.nets.some(n => n.wild ? wildMatch(x.ip, n.net, n.wild) : majorNet(ip2n(n.net)) === majorNet(ip2n(x.ip))));
  }
  NC.ripIfs = ripIfs; NC.ospfIfs = ospfIfs; NC.eigrpIfs = eigrpIfs;

  // neighbors of an L3 interface on the same subnet: [{dev, ifn, ip}]
  function subnetNeighbors(net, x) {
    const D = dev(net, x.dev), fl = l2Flood(net, D, x.ifn), out = [];
    fl.eps.forEach(e => {
      const E = dev(net, e.dev); if (E.type !== "router") return;
      const ei = iface(E, e.ifn);
      if (e.dlci && !(NC.frBcast(net, D, x.ifn, e) && NC.frBcast(net, E, e.ifn, { dev: D.id, ifn: x.ifn }))) return;
      if (ei.ip && ei.mask && netOf(ei.ip, ei.mask) === netOf(x.ip, x.mask)) out.push({ dev: e.dev, ifn: e.ifn, ip: ei.ip, mask: ei.mask });
    });
    return out;
  }
  NC.subnetNeighbors = subnetNeighbors;

  const ifBw = (r, ifn) => { const i = iface(r, ifn); return i && i.bw ? i.bw * 1000 : ifSpeed(ifn); };
  const ifDelay = ifn => ifn.startsWith("Loop") ? 5000 : ifn.startsWith("Gig") ? 10 : ifn.startsWith("Fast") ? 100 : ifn.startsWith("Serial") ? 20000 : 1000; // microseconds
  const ospfCost = (r, ifn) => { const i = iface(r, ifn); if (i && i.cost) return i.cost; const ref = ((r.ospf || []).find(p => p.refbw) || {}).refbw || 100; return Math.max(1, Math.floor(ref * 1e6 / ifBw(r, ifn))); };
  // OSPF router ID: a pinned value (set when router-id changes on a running process) until "clear ip ospf process" or a reload
  const ospfRidLive = (net, R, p) => { if (p && p.rid) return p.rid; const all = l3ifs(net, R), lo = all.filter(x => (iface(R, x.ifn) || {}).lo); const pick = (lo.length ? lo : all).map(x => x.ip).sort((a, b) => ip2n(b) - ip2n(a)); return pick[0] || "0.0.0.0"; };
  NC.ospfRid = (net, R, p) => { p = p || (R.ospf || [])[0]; return (p && p.ridEff) || ospfRidLive(net, R, p); };
  NC.ospfRidLive = ospfRidLive;
  const eigrpMetric = (bwKbps, delayUs) => 256 * (Math.floor(1e7 / bwKbps) + Math.floor(delayUs / 10));
  NC.ospfCost = ospfCost; NC.eigrpMetric = eigrpMetric; NC.ifBw = ifBw; NC.ifDelay = ifDelay;

  // generic distance-vector convergence for RIP and EIGRP; records the rounds for the animation
  function dvConverge(net, proto) {
    const routers = net.devices.filter(d => d.type === "router" && d.boot !== "rommon");
    const inst = r => proto === "R" ? (r.rip ? [r.rip] : []) : (r.eigrp || []);
    const tables = {}, rounds = [], adj = [];
    routers.forEach(r => inst(r).forEach(p => {
      const ifs = proto === "R" ? ripIfs(net, r) : eigrpIfs(net, r, p);
      const key = r.id + (proto === "D" ? "#" + p.as : "");
      tables[key] = {};
      ifs.forEach(x => {
        const pn = netOf(x.ip, x.mask), pl = maskLen(x.mask);
        tables[key][pn + "/" + pl] = { net: pn, len: pl, metric: proto === "R" ? 0 : null, bw: ifBw(r, x.ifn) / 1000, delay: ifDelay(x.ifn), via: [], conn: true, ifn: x.ifn };
      });
      if (proto === "D" && p.redist) (r.routes || []).forEach(sr => {
        let ifn = sr.ifn;
        if (!ifn) { const c = l3ifs(net, r).find(y => netOf(sr.nh, y.mask) === netOf(y.ip, y.mask)); if (!c) return; ifn = c.ifn; }
        const i = iface(r, ifn); if (!i || !l3Up(net, r, i)) return;
        const pn = and(ip2n(sr.net), ip2n(sr.mask)), pl = maskLen(sr.mask);
        if (!tables[key][pn + "/" + pl]) tables[key][pn + "/" + pl] = { net: pn, len: pl, metric: null, bw: ifBw(r, ifn) / 1000, delay: ifDelay(ifn), via: [], conn: true, ext: true, ifn };
      });
      ifs.forEach(x => {
        if ((p.passive || []).includes(x.ifn)) return;
        subnetNeighbors(net, x).forEach(nb => {
          const R2 = dev(net, nb.dev);
          inst(R2).forEach(p2 => {
            if (proto === "D" && +p2.as !== +p.as) return;
            const ifs2 = proto === "R" ? ripIfs(net, R2) : eigrpIfs(net, R2, p2);
            const mine = ifs2.find(y => y.ifn === nb.ifn);
            if (!mine) return;
            if (proto === "R") { // version compatibility: sender's version vs what the receiver accepts
              const sv = p.ver === 2 ? 2 : 1, rv = p2.ver || 0;
              if (rv === 2 && sv !== 2) return;
              if (rv === 1 && sv !== 1) return;
              if ((p2.passive || []).includes(nb.ifn) && false) return;
            }
            adj.push({ from: key, fromDev: r.id, fromIf: x.ifn, fromIp: x.ip, to: R2.id + (proto === "D" ? "#" + p2.as : ""), toDev: R2.id, toIf: nb.ifn, ver: p.ver, auto: p.auto !== false });
          });
        });
      });
    }));
    const cmp = proto === "R" ? (a, b) => a - b : (a, b) => a - b;
    const metricOf = e => proto === "R" ? e.metric : eigrpMetric(e.bw, e.delay);
    for (let round = 0; round < 20; round++) {
      const msgs = [];
      const snapshot = JSON.parse(JSON.stringify(tables));
      let changed = false;
      adj.forEach(a => {
        const T = snapshot[a.from], R = dev(net, a.fromDev), Rx = dev(net, a.toDev);
        if (!T || !tables[a.to]) return;
        const outIf = iface(R, a.fromIf), outMajor = majorNet(netOf(outIf.ip, outIf.mask));
        const adv = {};
        Object.values(T).forEach(e => {
          if (!e.conn && e.via.some(v => v.ifn === a.fromIf)) return; // split horizon
          if (proto === "R" && e.metric >= 15) return;
          let pn = e.net, pl = e.len;
          const summarize = (proto === "R" ? (R.rip.ver !== 2 || a.auto) : a.auto) && pl > 0;
          const ms = proto === "D" ? (outIf.sum || []).find(x => +x.as === +a.from.split("#")[1] && pl >= maskLen(x.mask) && and(pn, ip2n(x.mask)) === ip2n(x.net)) : null;
          if (ms) { pn = ip2n(ms.net); pl = maskLen(ms.mask); }
          else if (majorNet(pn) !== outMajor && summarize) { pn = majorNet(pn); pl = maskLen(classMaskN(pn)); }
          else if (proto === "R" && R.rip.ver !== 2 && pl !== maskLen(outIf.mask) && majorNet(pn) === outMajor) return; // RIPv1 cannot carry a different mask
          const k = pn + "/" + pl, m = proto === "R" ? e.metric : eigrpMetric(e.bw, e.delay);
          if (!adv[k] || m < adv[k].m) adv[k] = { net: pn, len: pl, m, metric: e.metric, bw: e.bw, delay: e.delay, ext: e.ext && !ms };
        });
        const inIf = iface(Rx, a.toIf);
        const list = Object.values(adv);
        if (list.length) msgs.push({ from: a.fromDev, to: a.toDev, fromIf: a.fromIf, toIf: a.toIf, routes: list.map(x => prefixStr(x.net, x.len) + (proto === "R" ? " hops " + (x.metric + 1) : "")) });
        list.forEach(x => {
          let pn = x.net, pl = x.len;
          if (proto === "R" && R.rip.ver !== 2) { // v1 carries no mask: the receiver guesses it
            const im = ip2n(inIf.mask), inMajor = majorNet(netOf(inIf.ip, inIf.mask));
            if (majorNet(pn) === inMajor) pl = maskLen(im); else pl = maskLen(classMaskN(pn));
            pn = and(pn, lenMask(pl));
          }
          const k = pn + "/" + pl, cur = tables[a.to][k];
          if (cur && cur.conn) return;
          const cand = proto === "R" ? { metric: x.metric + 1 } : { bw: Math.min(x.bw, ifBw(Rx, a.toIf) / 1000), delay: x.delay + ifDelay(a.toIf) };
          if (proto === "R" && cand.metric > 15) return;
          const nm = proto === "R" ? cand.metric : eigrpMetric(cand.bw, cand.delay);
          const via = { ip: a.fromIp, ifn: a.toIf, dev: a.fromDev };
          if (!cur || nm < metricOf(cur)) { tables[a.to][k] = Object.assign({ net: pn, len: pl, via: [via], conn: false, ext: !!x.ext }, cand); changed = true; }
          else if (nm === metricOf(cur) && !cur.via.some(v => v.ip === via.ip)) { cur.via.push(via); changed = true; }
        });
      });
      rounds.push({ msgs, tables: JSON.parse(JSON.stringify(tables)) });
      if (!changed && round > 0) break;
    }
    return { tables, rounds, adj };
  }

  function ospfConverge(net) {
    const routers = net.devices.filter(d => d.type === "router" && d.boot !== "rommon" && (d.ospf || []).length);
    const parts = {}, adj = [];
    routers.forEach(r => { parts[r.id] = []; r.ospf.forEach(p => ospfIfs(net, r, p).forEach(x => parts[r.id].push(Object.assign({ pid: p.pid, passive: (p.passive || []).includes(x.ifn) }, x)))); });
    routers.forEach(r => parts[r.id].forEach(x => {
      if (x.passive) return;
      subnetNeighbors(net, x).forEach(nb => {
        const y = (parts[nb.dev] || []).find(z => z.ifn === nb.ifn);
        if (!y || y.passive || y.area !== x.area || y.mask !== x.mask) return;
        const hi = iface(r, x.ifn) || {}, hj = iface(dev(net, nb.dev), nb.ifn) || {};
        const h1 = hi.hello || 10, h2 = hj.hello || 10, d1 = hi.dead || h1 * 4, d2 = hj.dead || h2 * 4;
        if (h1 !== h2 || d1 !== d2) return;
        adj.push({ from: r.id, fromIf: x.ifn, fromIp: x.ip, to: nb.dev, toIf: nb.ifn, toIp: y.ip, area: x.area, cost: ospfCost(r, x.ifn) });
      });
    }));
    const tables = {};
    routers.forEach(src => {
      const dist = { [src.id]: 0 }, first = { [src.id]: [] }, done = new Set();
      while (true) {
        let u = null;
        Object.keys(dist).forEach(k => { if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k; });
        if (u === null) break;
        done.add(u);
        adj.filter(a => a.from === u).forEach(a => {
          const nd = dist[u] + a.cost, hop = u === src.id ? [{ ip: a.toIp, ifn: a.fromIf, dev: a.to }] : first[u];
          if (dist[a.to] === undefined || nd < dist[a.to]) { dist[a.to] = nd; first[a.to] = hop.slice(); }
          else if (nd === dist[a.to]) hop.forEach(h => { if (!first[a.to].some(x => x.ip === h.ip)) first[a.to].push(h); });
        });
      }
      const T = {}, myAreas = new Set(parts[src.id].map(x => x.area));
      routers.forEach(r => {
        if (dist[r.id] === undefined) return;
        parts[r.id].forEach(x => {
          const isLo = (iface(r, x.ifn) || {}).lo, pn = isLo ? ip2n(x.ip) : netOf(x.ip, x.mask), pl = isLo ? 32 : maskLen(x.mask), k = pn + "/" + pl;
          const c = dist[r.id] + ospfCost(r, x.ifn);
          if (r.id === src.id) { T[k] = { net: pn, len: pl, conn: true, metric: 0, via: [], area: x.area }; return; }
          if (T[k] && T[k].conn) return;
          if (!T[k] || c < T[k].metric) T[k] = { net: pn, len: pl, metric: c, via: first[r.id].slice(), ia: !myAreas.has(x.area), area: x.area };
          else if (c === T[k].metric) first[r.id].forEach(h => { if (!T[k].via.some(v => v.ip === h.ip)) T[k].via.push(h); });
        });
      });
      routers.forEach(r => {
        if (r.id === src.id || dist[r.id] === undefined || !r.ospf.some(p => p.defOrig)) return;
        if (!(r.routes || []).some(x => x.net === "0.0.0.0" && x.mask === "0.0.0.0")) return;
        if (!T["0/0"] || T["0/0"].metric > 1) T["0/0"] = { net: 0, len: 0, metric: 1, via: first[r.id].slice(), e2: true };
      });
      tables[src.id] = T;
    });
    return { tables, adj, parts };
  }

  function computeRouting(net) {
    const rip = dvConverge(net, "R"), eig = dvConverge(net, "D"), ospf = ospfConverge(net);
    const out = { rip, eigrp: eig, ospf, rib: {} };
    net.devices.filter(d => d.type === "router").forEach(r => {
      const rib = [];
      l3ifs(net, r).forEach(x => rib.push({ code: "C", net: netOf(x.ip, x.mask), len: maskLen(x.mask), ifn: x.ifn, ad: 0, metric: 0, via: [] }));
      const best = {};
      const offer = e => { const k = e.net + "/" + e.len; if (rib.some(c => c.code === "C" && c.net === e.net && c.len === e.len)) return; if (!best[k] || e.ad < best[k].ad || (e.ad === best[k].ad && e.metric < best[k].metric)) best[k] = e; };
      if (rip.tables[r.id]) Object.values(rip.tables[r.id]).forEach(e => { if (!e.conn) offer({ code: "R", net: e.net, len: e.len, ad: 120, metric: e.metric, via: e.via }); });
      (r.eigrp || []).forEach(p => { const T = eig.tables[r.id + "#" + p.as]; if (!T) return;
        Object.values(T).forEach(e => { if (!e.conn) offer({ code: e.ext ? (e.len === 0 ? "D*EX" : "D EX") : "D", net: e.net, len: e.len, ad: e.ext ? 170 : 90, metric: eigrpMetric(e.bw, e.delay), via: e.via }); });
        // automatic summarisation installs a summary to Null0 for each major network the router splits at a boundary
        if (p.auto !== false) { const conn = Object.values(T).filter(e => e.conn), majors = {};
          conn.forEach(e => { const mj = majorNet(e.net), ml = maskLen(classMaskN(mj)); if (e.len > ml && conn.some(o => majorNet(o.net) !== mj)) (majors[mj] = majors[mj] || []).push(e); });
          Object.keys(majors).forEach(mj => { const comp = Object.values(T).filter(e => majorNet(e.net) === +mj && e.len > maskLen(classMaskN(+mj))); offer({ code: "D", net: +mj, len: maskLen(classMaskN(+mj)), ad: 5, metric: Math.min(...comp.map(e => eigrpMetric(e.bw, e.delay))), via: [{ ip: "", ifn: "Null0" }], null0: true }); }); }
        // a manual summary installs a route to Null0 on the router that makes it
        r.ifs.forEach(i => (i.sum || []).forEach(sm => { if (+sm.as !== +p.as || !l3Up(net, r, i)) return; const sn = ip2n(sm.net), sl = maskLen(sm.mask); const comp = Object.values(T).filter(e => e.len >= sl && and(e.net, ip2n(sm.mask)) === sn && !(e.len === sl)); if (!comp.length) return; const mm = Math.min(...comp.map(e => eigrpMetric(e.bw, e.delay))); offer({ code: "D", net: sn, len: sl, ad: 5, metric: mm, via: [{ ip: "", ifn: "Null0" }], null0: true }); }));
      });
      if (ospf.tables[r.id]) Object.values(ospf.tables[r.id]).forEach(e => { if (!e.conn) offer({ code: e.e2 ? "O*E2" : e.ia ? "O IA" : "O", net: e.net, len: e.len, ad: 110, metric: e.metric, via: e.via }); });
      // static routes: next hop must be reachable through a connected network (recursion one level through other routes)
      (r.routes || []).forEach(s => {
        const pn = and(ip2n(s.net), ip2n(s.mask)), pl = maskLen(s.mask);
        if (pl < 0) return;
        const ad = s.ad || 1;
        if (s.ifn) { const i = iface(r, s.ifn); if (i && l3Up(net, r, i)) offer({ code: pl === 0 ? "S*" : "S", net: pn, len: pl, ad, metric: 0, via: [{ ip: s.nh || "", ifn: s.ifn }], exitOnly: !s.nh }); return; }
        const nh = ip2n(s.nh);
        const c = rib.find(e => and(nh, lenMask(e.len)) === e.net && e.code === "C");
        if (c) offer({ code: pl === 0 ? "S*" : "S", net: pn, len: pl, ad, metric: 0, via: [{ ip: s.nh, ifn: c.ifn }] });
        else { const viaR = Object.values(best).find(e => and(nh, lenMask(e.len)) === e.net); if (viaR) offer({ code: pl === 0 ? "S*" : "S", net: pn, len: pl, ad, metric: 0, via: [{ ip: s.nh, ifn: viaR.via[0] && viaR.via[0].ifn, recursive: true }] }); }
      });
      Object.values(best).forEach(e => rib.push(e));
      rib.sort((a, b) => a.net - b.net || b.len - a.len);
      out.rib[r.id] = rib;
    });
    return out;
  }
  NC.routes = (net, r) => cache(net).routes.rib[r.id] || [];
  NC.routing = net => cache(net).routes;
  function lookup(net, r, dst) {
    const n = ip2n(dst);
    let best = null;
    NC.routes(net, r).forEach(e => { if (and(n, lenMask(e.len)) === e.net && (!best || e.len > best.len)) best = e; });
    return best;
  }
  NC.lookup = lookup;

  root.NETCORE = NC;
  if (typeof module !== "undefined") module.exports = NC;
})(typeof window !== "undefined" ? window : globalThis);

/* NetLab packets: ARP, IP forwarding, ACLs, NAT, ICMP, DHCP, DNS, HTTP, telnet and TFTP.
   Every action returns {steps:[{hops:[{from,to,link,kind,tag}], note, dev}], ...}; the page animates the steps in order. */
(function (root) {
  "use strict";
  const NC = root.NETCORE || require("./netcore.js");
  const { ip2n, n2ip, netOf, isIP, isMask, maskLen, lenMask, wildMatch, dev, iface, isHost, shortIf, l2Flood, lookup, rt } = NC;
  const nm = d => d.type === "router" || d.type === "switch" ? d.hostname : d.name;
  NC.nm = nm;

  /* ---------------- helpers ---------------- */
  const revPath = path => path.slice().reverse().map(h => ({ from: h.to, to: h.from, link: h.link, tag: h.tag }));
  const withKind = (hops, kind) => hops.map(h => Object.assign({}, h, { kind }));
  function ownsOn(net, ep, ip) {
    const E = dev(net, ep.dev);
    if (isHost(E)) return E.ifs[0].ip === ip;
    if (E.type === "router") { const i = iface(E, ep.ifn); return i && i.ip === ip; }
    if (E.type === "switch") return !!(E.svi && E.svi.ip === ip && ep.ifn === "Vlan" + (E.svi.vlan || 1));
    return false;
  }
  // find the endpoint on fromIfn's link/LAN that owns ip; records ARP steps unless cached
  function arp(net, D, ifn, ip, steps, kind, p2p) {
    const fl = l2Flood(net, D, ifn);
    const ep = fl.eps.find(e => ownsOn(net, e, ip));
    const I = iface(D, ifn), serial = (I.parent || I.n).startsWith("Serial");
    // a static route out a point-to-point serial interface sends everything to the router at the other end
    if (serial && !ep && p2p && !I.parent && I.enc !== "frame-relay" && fl.eps.length === 1) return fl.eps[0];
    if (serial) return ep && NC.frOK(net, D, ifn, ep, ip) ? ep : null;
    const cache = rt(net).arp[D.id] || (rt(net).arp[D.id] = {});
    if (!ep) {
      steps.push({ hops: withKind(fl.tree, "arp"), note: `${nm(D)} broadcasts an ARP request: who has ${ip}? Nobody answers.`, dev: D.id, fail: true });
      delete cache[ip];
      return null;
    }
    if (!cache[ip] || cache[ip].dev !== ep.dev) {
      steps.push({ hops: withKind(fl.tree, "arp"), note: `${nm(D)} broadcasts an ARP request: who has ${ip}?`, dev: D.id });
      const E = dev(net, ep.dev);
      steps.push({ hops: withKind(revPath(ep.path), "arp"), note: `${nm(E)} answers: ${ip} is at ${macOf(E, ep.ifn)}.`, dev: E.id });
      cache[ip] = { dev: ep.dev, ifn: ifn, mac: macOf(E, ep.ifn) };
      const back = rt(net).arp[E.id] || (rt(net).arp[E.id] = {});
      const myIp = isHost(D) ? D.ifs[0].ip : I.ip;
      if (myIp) back[myIp] = { dev: D.id, ifn: ep.ifn, mac: macOf(D, ifn) };
    }
    return ep;
  }
  const macOf = (D, ifn) => { const i = iface(D, ifn); const p = i && i.parent ? i.parent : ifn; return (iface(D, p) && iface(D, p).mac) || NC.macFor(D.id, p); };
  NC.macOf = macOf;

  /* ---------------- ACLs ---------------- */
  const PORTS = { www: 80, http: 80, https: 443, telnet: 23, ftp: 21, "ftp-data": 20, domain: 53, tftp: 69, smtp: 25, pop3: 110, ssh: 22, bootps: 67, bootpc: 68 };
  NC.PORTS = PORTS;
  function aclMatch(rule, p, std) {
    if (!wildMatch(p.src, rule.src, rule.swild)) return false;
    if (std) return true;
    if (!wildMatch(p.dst, rule.dst, rule.dwild)) return false;
    if (rule.proto === "ip") return true;
    if (rule.proto !== p.proto) return false;
    if (rule.proto === "icmp") return !rule.icmp || rule.icmp === p.type;
    if (rule.sop && !portCmp(rule.sop, rule.sport, p.sport)) return false;
    if (rule.op && !portCmp(rule.op, rule.port, p.dport)) return false;
    return true;
  }
  const portCmp = (op, want, got) => op === "eq" ? +want === +got : op === "neq" ? +want !== +got : op === "lt" ? got < +want : op === "gt" ? got > +want : op === "range" ? got >= want[0] && got <= want[1] : true;
  // returns {permit, rule, acl}
  function aclCheck(net, R, name, p) {
    const acl = R.acls[name];
    if (!acl) return { permit: true, missing: true };
    const std = acl.type === "std";
    const hits = rt(net).aclHits[R.id] || (rt(net).aclHits[R.id] = {});
    for (let k = 0; k < acl.rules.length; k++) {
      const r = acl.rules[k];
      if (r.remark) continue;
      if (aclMatch(r, p, std)) {
        hits[name + "#" + k] = (hits[name + "#" + k] || 0) + 1;
        if (r.log) { // console message, shown on the router's command line
          const q = rt(net).logq || (rt(net).logq = {}), L = q[R.id] || (q[R.id] = []), act = r.act === "permit" ? "permitted" : "denied";
          let m;
          if (std) m = `%SEC-6-IPACCESSLOGS: list ${name} ${act} ${p.src} 1 packet`;
          else if (p.proto === "icmp") m = `%SEC-6-IPACCESSLOGDP: list ${name} ${act} icmp ${p.src} -> ${p.dst} (${p.type === "echo-reply" ? 0 : 8}/0), 1 packet`;
          else if (p.proto === "tcp" || p.proto === "udp") m = `%SEC-6-IPACCESSLOGP: list ${name} ${act} ${p.proto} ${p.src}(${p.sport || 0}) -> ${p.dst}(${p.dport || 0}), 1 packet`;
          else m = `%SEC-6-IPACCESSLOGNP: list ${name} ${act} ${p.proto} ${p.src} -> ${p.dst}, 1 packet`;
          // IOS logs the first packet of a flow at once and only sums up the rest every five minutes
          const seen = rt(net).logSeen || (rt(net).logSeen = {}), S = seen[R.id] || (seen[R.id] = {});
          if (!S[m]) { S[m] = 1; L.push(m); if (L.length > 30) L.shift(); }
        }
        return { permit: r.act === "permit", rule: r, acl: name, idx: k };
      }
    }
    return { permit: false, implicit: true, acl: name };
  }
  NC.aclCheck = aclCheck;
  NC.ruleText = (r, std) => {
    if (r.remark) return "remark " + r.remark;
    const a = (ip, w) => w === "0.0.0.0" ? "host " + ip : w === "255.255.255.255" ? "any" : ip + " " + w;
    if (std) return `${r.act} ${a(r.src, r.swild)}`;
    let s = `${r.act} ${r.proto} ${a(r.src, r.swild)}`;
    if (r.sop) s += ` ${r.sop} ${r.sport}`;
    s += ` ${a(r.dst, r.dwild)}`;
    if (r.op) s += ` ${r.op} ${portName(r.port)}`;
    if (r.icmp) s += " " + r.icmp;
    if (r.log) s += " log";
    return s;
  };
  const portName = n => { for (const k in PORTS) if (PORTS[k] === +n && k !== "http") return k; return String(n); };
  NC.portName = portName;

  /* ---------------- NAT ---------------- */
  function natTable(net, R) { return rt(net).nat[R.id] || (rt(net).nat[R.id] = []); }
  NC.natTable = natTable;
  // every translated conversation, as "show ip nat translations" lists it (with ports)
  function natFlows(net, R) { const F = rt(net).natFlows || (rt(net).natFlows = {}); return F[R.id] || (F[R.id] = []); }
  NC.natFlows = natFlows;
  function addFlow(net, R, f) { const F = natFlows(net, R); if (!F.some(x => x.proto === f.proto && x.il === f.il && x.ilp === f.ilp && x.ol === f.ol && x.olp === f.olp)) F.push(f); const S = rt(net).natStats || (rt(net).natStats = {}); (S[R.id] = S[R.id] || { hits: 0, misses: 0 }).hits++; }
  const portOf = (p, k) => p[k] !== undefined ? p[k] : (p.proto === "icmp" ? 1 : 0);
  function natOut(net, R, p, steps) { // inside -> outside: translate the source
    const T = natTable(net, R);
    const st = R.nat.statics.find(s => s.local === p.src);
    if (st) { note(); addFlow(net, R, { proto: p.proto, ig: st.global, igp: portOf(p, "sport"), il: p.src, ilp: portOf(p, "sport"), ol: p.dst, olp: portOf(p, p.proto === "icmp" ? "sport" : "dport") }); p.src = st.global; return true; }
    function note() { }
    let e = T.find(t => t.il === p.src && (!t.over || (t.ilp === p.sport && t.proto === p.proto)));
    if (!e) {
      const rule = R.nat.dyn.find(d => aclCheck(net, R, d.acl, { src: p.src, dst: p.dst, proto: "ip" }).permit && R.acls[d.acl]);
      if (!rule) return false;
      let ig;
      if (rule.ifn) { const i = iface(R, rule.ifn); ig = i && i.ip; }
      else {
        const pool = R.nat.pools.find(x => x.name === rule.pool);
        if (!pool) return false;
        const used = new Set(T.filter(t => !t.over).map(t => t.ig));
        for (let n = ip2n(pool.start); n <= ip2n(pool.end); n++) { const a = n2ip(n); if (rule.over || !used.has(a)) { ig = a; break; } }
      }
      if (!ig) { steps.push({ hops: [], note: `${nm(R)} has no free address left in NAT pool ${rule.pool}, so it drops the packet.`, dev: R.id, fail: true }); return null; }
      let igp = p.sport;
      if (rule.over) { const taken = new Set(T.filter(t => t.ig === ig).map(t => t.igp)); while (taken.has(igp)) igp++; }
      e = { proto: p.proto, il: p.src, ilp: p.sport, ig, igp, over: !!rule.over, ol: p.dst, olp: p.dport };
      T.push(e);
    }
    addFlow(net, R, { proto: p.proto, ig: e.ig, igp: e.over ? e.igp : portOf(p, "sport"), il: p.src, ilp: portOf(p, "sport"), ol: p.dst, olp: portOf(p, p.proto === "icmp" ? "sport" : "dport") });
    steps.push({ hops: [], note: `NAT on ${nm(R)}: inside local ${p.src}${e.over ? ":" + p.sport : ""} becomes inside global ${e.ig}${e.over ? ":" + e.igp : ""}.`, dev: R.id, nat: true });
    p.src = e.ig; if (e.over) p.sport = e.igp;
    return true;
  }
  function natIn(net, R, p, steps) { // outside -> inside: translate the destination
    const st = R.nat.statics.find(s => s.global === p.dst);
    if (st) { if (!/reply/i.test(p.type || "") && !/reply/i.test(p.label || "")) addFlow(net, R, { proto: p.proto, ig: st.global, igp: portOf(p, p.proto === "icmp" ? "sport" : "dport"), il: st.local, ilp: portOf(p, p.proto === "icmp" ? "sport" : "dport"), ol: p.src, olp: portOf(p, p.proto === "icmp" ? "sport" : "sport") }); steps.push({ hops: [], note: `NAT on ${nm(R)}: inside global ${p.dst} maps back to inside local ${st.local} (static).`, dev: R.id, nat: true }); p.dst = st.local; return; }
    const e = natTable(net, R).find(t => t.ig === p.dst && (!t.over || t.igp === p.dport) && t.proto === p.proto);
    if (e) { steps.push({ hops: [], note: `NAT on ${nm(R)}: ${p.dst}${e.over ? ":" + p.dport : ""} maps back to inside local ${e.il}${e.over ? ":" + e.ilp : ""}.`, dev: R.id, nat: true }); p.dst = e.il; if (e.over) p.dport = e.ilp; }
  }

  /* ---------------- moving one packet ---------------- */
  // pkt: {src, dst, proto:"icmp"|"tcp"|"udp", type, sport, dport, ttl, label}
  // returns {ok, at:{dev}, why, err:{type:"unreach"|"ttl", from}, steps}
  function travel(net, fromDev, pkt, steps, kind) {
    const p = Object.assign({}, pkt);
    let D = dev(net, fromDev), inIfn = null;
    const label = p.label || p.proto.toUpperCase();
    for (let guard = 0; guard < 64; guard++) {
      let outIfn, nh, p2p = false;
      if (isHost(D)) {
        const i = D.ifs[0];
        if (inIfn !== null) { // arrived at a host
          if (i.ip === p.dst) return { ok: true, at: D.id, p, steps };
          return { ok: false, why: `${nm(D)} is not ${p.dst}, so it ignores the packet.`, steps };
        }
        if (!i.ip || !isMask(i.mask)) return { ok: false, why: `${nm(D)} has no IP address.`, steps, noip: true };
        if (!NC.physUp(net, D.id, i.n)) return { ok: false, why: `${nm(D)}'s cable is not connected or the link is down.`, steps };
        outIfn = i.n;
        if (netOf(p.dst, i.mask) === netOf(i.ip, i.mask)) nh = p.dst;
        else if (D.gw && isIP(D.gw)) nh = D.gw;
        else return { ok: false, why: `${p.dst} is on another network and ${nm(D)} has no default gateway.`, steps };
      } else if (D.type === "switch") {
        const i = NC.sviOf(D);
        if (inIfn !== null) { if (i.ip === p.dst) return { ok: true, at: D.id, p, steps }; return { ok: false, why: `${nm(D)} is not ${p.dst}, so it ignores the packet.`, steps }; }
        if (!i.ip || !isMask(i.mask)) return { ok: false, why: `${nm(D)} has no management IP address (interface Vlan${i.vlan || 1}).`, steps, noip: true };
        if (!NC.l3Up(net, D, i.n)) return { ok: false, why: `${nm(D)} interface ${i.n} is down.`, steps };
        outIfn = i.n;
        if (netOf(p.dst, i.mask) === netOf(i.ip, i.mask)) nh = p.dst;
        else if (D.svigw && isIP(D.svigw)) nh = D.svigw;
        else return { ok: false, why: `${p.dst} is on another network and ${nm(D)} has no default gateway (ip default-gateway).`, steps };
      } else if (D.type === "router") {
        const I = inIfn === null ? {} : iface(D, inIfn);
        if (I.aclIn) { const c = aclCheck(net, D, I.aclIn, p); if (!c.permit) return deny(c, I, "in"); }
        if (I.nat === "outside") natIn(net, D, p, steps);
        if (inIfn !== null && NC.ownsIP(net, D, p.dst)) return { ok: true, at: D.id, p, steps };
        if (inIfn === null && NC.ownsIP(net, D, p.dst)) return { ok: true, at: D.id, p, steps };
        if (inIfn !== null && p.ttl !== undefined && --p.ttl <= 0) return { ok: false, why: `TTL ran out at ${nm(D)}.`, steps, err: { type: "ttl", from: I.ip || "", dev: D.id } };
        const r = lookup(net, D, p.dst);
        if (!r) return { ok: false, why: `${nm(D)} has no route to ${p.dst}, so it drops the packet.`, steps, err: inIfn === null ? null : { type: "unreach", from: I.ip, dev: D.id } };
        if (r.null0) return { ok: false, why: `${nm(D)} drops it: its best route is the summary ${n2ip(r.net)}/${r.len} to Null0.`, steps, err: inIfn === null ? null : { type: "unreach", from: I.ip, dev: D.id } };
        const v = r.via.length ? r.via[hashPick(p, r.via.length)] : null;
        outIfn = r.code === "C" ? r.ifn : v.ifn;
        nh = r.code === "C" || (v && !v.ip) ? p.dst : v.ip;
        p2p = r.code !== "C" && v && !v.ip;
        const O = iface(D, outIfn);
        if (I.nat === "inside" && O.nat === "outside") { const ok = natOut(net, D, p, steps); if (ok === null) return { ok: false, steps, why: "NAT pool exhausted" }; }
        if (O.aclOut) { const c = aclCheck(net, D, O.aclOut, p); if (!c.permit) return deny(c, O, "out"); }
        steps.push({ hops: [], note: `${nm(D)} looks up ${p.dst}: ${r.code === "C" ? "directly connected on " + shortIf(outIfn) : `route ${n2ip(r.net)}/${r.len} [${r.code}] via ${nh}, out ${shortIf(outIfn)}`}.`, dev: D.id, route: true });
      } else return { ok: false, why: "stuck", steps };
      const ep = arp(net, D, outIfn, nh, steps, undefined, p2p);
      if (!ep) return { ok: false, why: `${nm(D)} cannot reach the next hop ${nh} (no ARP reply).`, steps, arpFail: true };
      const E = dev(net, ep.dev);
      steps.push({ hops: withKind(ep.path, kind || "data"), note: `${label} ${p.src} → ${p.dst} goes from ${nm(D)} to ${nm(E)}.`, dev: D.id, pkt: label });
      D = E; inIfn = ep.ifn;
    }
    return { ok: false, why: "routing loop (TTL)", steps };
    function deny(c, I, dir) {
      return { ok: false, why: `${nm(D)} ${shortIf(I.n)} ${dir}bound ACL ${c.acl} ${c.implicit ? "drops it with the implicit deny any at the end" : "denies it (" + NC.ruleText(c.rule, D.acls[c.acl].type === "std") + ")"}.`, steps, err: { type: "admin", from: (iface(D, inIfn) || {}).ip || I.ip, dev: D.id }, acl: true };
    }
  }
  const hashPick = (p, n) => (ip2n(p.dst) + ip2n(p.src)) % n;
  NC.travel = travel;

  // send a packet and, if it arrives, the answer; returns {ok, reply:{from,ttl}, err, steps, why}
  function roundTrip(net, fromDev, pkt, answer) {
    const steps = [];
    const go = travel(net, fromDev, pkt, steps, pkt.kind);
    if (!go.ok) {
      if (go.err && go.err.from) { // the router sends an ICMP error back
        const R = dev(net, go.err.dev);
        const back = travel(net, R.id, { src: go.err.from, dst: pkt.src, proto: "icmp", type: go.err.type, label: go.err.type === "ttl" ? "ICMP time exceeded" : "ICMP unreachable", ttl: 255 }, steps, "err");
        if (back.ok) return { ok: false, err: go.err, ttlLeft: back.p.ttl, steps, why: go.why };
      }
      steps.push({ hops: [], note: go.why, dev: fromDev, fail: true });
      return { ok: false, steps, why: go.why, noip: go.noip };
    }
    const at = dev(net, go.at);
    const ans = answer(at, go.p);
    if (!ans) { steps.push({ hops: [], note: `${nm(at)} got it but does not answer.`, dev: at.id, fail: true }); return { ok: false, steps, why: "no answer" }; }
    if (ans.refuse) { steps.push({ hops: [], note: ans.refuse, dev: at.id, fail: true }); return { ok: false, steps, why: ans.refuse, refused: true }; }
    const rp = Object.assign({ src: go.p.dst, dst: go.p.src, proto: go.p.proto, sport: go.p.dport, dport: go.p.sport, ttl: isHost(at) ? 128 : 255 }, ans.pkt);
    const back = travel(net, at.id, rp, steps, ans.kind || "reply");
    if (!back.ok) { steps.push({ hops: [], note: "The answer is lost: " + back.why, dev: at.id, fail: true }); return { ok: false, steps, why: back.why, lostBack: true }; }
    return { ok: true, reply: { from: rp.src, ttl: back.p.ttl, data: ans.data }, steps, p: go.p, at: at.id };
  }
  NC.roundTrip = roundTrip;

  /* ---------------- ICMP ping and traceroute ---------------- */
  let seq = 1;
  const srcIpOf = (net, D, dst) => {
    if (isHost(D)) return D.ifs[0].ip;
    if (D.type === "switch") return (D.svi || {}).ip || "";
    const r = lookup(net, D, dst);
    if (!r) return "";
    const ifn = r.code === "C" ? r.ifn : r.via[0] && r.via[0].ifn;
    return (iface(D, ifn) || {}).ip || "";
  };
  NC.srcIpOf = srcIpOf;
  function ping(net, fromDev, dst, o = {}) {
    const D = dev(net, fromDev);
    const src = o.src || srcIpOf(net, D, dst);
    if (!src && D.type === "router") return { ok: false, steps: [], why: "no route", noroute: true };
    const id = o.id || 1000 + (seq++ % 5000);
    return roundTrip(net, fromDev, { src, dst, proto: "icmp", type: "echo", sport: id, dport: id, ttl: o.ttl || (isHost(D) ? 128 : 255), label: "ICMP echo", kind: "data" },
      () => ({ pkt: { type: "echo-reply", label: "ICMP reply" }, kind: "reply" }));
  }
  NC.ping = ping;
  // traceroute hops: [{n, ip, ok, final}]
  function trace(net, fromDev, dst, max = 30) {
    const hops = [], steps = [];
    for (let t = 1; t <= max; t++) {
      const r = ping(net, fromDev, dst, { ttl: t });
      steps.push(...r.steps);
      if (r.ok) { hops.push({ n: t, ip: r.reply.from, ok: true, final: true }); break; }
      if (r.err && r.err.type === "ttl") hops.push({ n: t, ip: r.err.from, ok: true });
      else if (r.err) { hops.push({ n: t, ip: r.err.from, ok: true, unreach: true, final: true }); break; }
      else { hops.push({ n: t, ok: false }); if (hops.filter(h => !h.ok).length >= 4) break; }
    }
    return { hops, steps };
  }
  NC.trace = trace;

  /* ---------------- TCP/UDP services ---------------- */
  function service(net, fromDev, dst, proto, dport, ask) {
    const D = dev(net, fromDev);
    const sport = 1025 + (seq++ % 60000);
    return roundTrip(net, fromDev, { src: srcIpOf(net, D, dst), dst, proto, sport, dport, label: (NC.portName(dport) || proto).toUpperCase(), kind: "data" }, (at, p) => {
      const r = serve(net, at, p, ask);
      if (r && !r.refuse) { const c = rt(net).conns; c.unshift({ dev: fromDev, proto, local: p.src + ":" + p.sport, remote: p.dst + ":" + p.dport, at: Date.now() }); c.length = Math.min(c.length, 12); }
      return r;
    });
  }
  NC.service = service;
  function serve(net, at, p, ask) {
    if (at.type === "server") {
      const s = at.svc;
      if (p.dport === 53 && s.dns.on) { const rec = s.dns.recs.find(x => x.name.toLowerCase() === String(ask).toLowerCase()); return { pkt: { label: "DNS reply" }, data: rec ? rec.ip : null }; }
      if ((p.dport === 80 || p.dport === 443) && s.http.on) return { pkt: { label: p.dport === 443 ? "HTTPS" : "HTTP reply" }, data: s.http.html };
      if (p.dport === 69 && s.tftp.on) return { pkt: { label: "TFTP" }, data: true };
      if (p.dport === 23 && s.telnet) return { pkt: { label: "TELNET" }, data: true };
      if ((p.dport === 21 || p.dport === 20) && s.ftp !== false) return { pkt: { label: "FTP" }, data: true };
      return { refuse: `${nm(at)} has no ${NC.portName(p.dport)} service turned on, so the connection is refused.` };
    }
    if (at.type === "router" && p.dport === 23) {
      if (at.vty.acl) { const c = aclCheck(net, at, at.vty.acl, { src: p.src, dst: p.dst, proto: "tcp", sport: p.sport, dport: 23 }); if (!c.permit) return { refuse: `${nm(at)} refuses the telnet session: access-class ${at.vty.acl} on line vty does not permit ${p.src}.` }; }
      if (at.vty.transport === "none" || at.vty.transport === "ssh") return { refuse: `${nm(at)} refuses telnet (transport input ${at.vty.transport}).` };
      if (!at.vty.login || !at.vty.pass) return { refuse: `${nm(at)}: password required, but none set on line vty.` };
      return { pkt: { label: "TELNET" }, data: true };
    }
    if (at.type === "router" && p.dport === 80 && at.http) return { pkt: { label: "HTTP reply" }, data: `<h1>${at.hostname} home page</h1><p>This page is served by the router itself (ip http server).${at.http.auth ? " It asks for a user name and password from the router's local user list (ip http authentication local)." : ""}</p>` };
    if (isHost(at) && p.dport === 23) return { refuse: `${nm(at)} refuses the connection.` };
    return { refuse: `${nm(at)} refuses the connection to port ${p.dport}.` };
  }

  function dnsLookup(net, fromDev, name) {
    if (isIP(name)) return { ok: true, ip: name, steps: [] };
    const D = dev(net, fromDev), srv = D.dns;
    if (!srv) return { ok: false, steps: [], why: "no DNS server is set" };
    const r = service(net, fromDev, srv, "udp", 53, name);
    if (!r.ok) return { ok: false, steps: r.steps, why: "the DNS server " + srv + " did not answer", server: srv };
    if (!r.reply.data) { r.steps.push({ hops: [], note: `The DNS server has no record for ${name}.`, dev: fromDev, fail: true }); return { ok: false, steps: r.steps, why: `no DNS record for ${name}`, server: srv, nx: true }; }
    r.steps.push({ hops: [], note: `DNS: ${name} is ${r.reply.data}.`, dev: fromDev });
    return { ok: true, ip: r.reply.data, steps: r.steps, server: srv };
  }
  NC.dnsLookup = dnsLookup;
  function web(net, fromDev, url) {
    const m = String(url).trim().match(/^(?:(https?):\/\/)?([^/:]+)/i);
    if (!m) return { ok: false, steps: [], why: "bad address" };
    const port = (m[1] || "http").toLowerCase() === "https" ? 443 : 80;
    const d = dnsLookup(net, fromDev, m[2]);
    if (!d.ok) return { ok: false, steps: d.steps, why: "Host Name Unresolved" };
    const r = service(net, fromDev, d.ip, "tcp", port);
    r.steps = d.steps.concat(r.steps);
    if (!r.ok) return { ok: false, steps: r.steps, why: r.refused ? "Server Reset Connection" : "Request Timeout" };
    return { ok: true, html: r.reply.data, steps: r.steps, ip: d.ip };
  }
  NC.web = web;

  /* ---------------- DHCP ---------------- */
  function dhcp(net, hostId) {
    const H = dev(net, hostId), I = H.ifs[0], steps = [], mac = macOf(H, I.n);
    if (!NC.physUp(net, H.id, I.n)) return { ok: false, steps, why: "the cable is not connected" };
    const fl = l2Flood(net, H, I.n);
    steps.push({ hops: withKind(fl.tree, "dhcp"), note: `${H.name} broadcasts DHCP DISCOVER (from 0.0.0.0 to 255.255.255.255).`, dev: H.id, pkt: "DISCOVER" });
    let offer = null;
    for (const ep of fl.eps) {
      const E = dev(net, ep.dev);
      if (E.type === "server" && E.svc.dhcp.on && E.ifs[0].ip) {
        const s = E.svc.dhcp, b = rt(net).bindings[E.id] || (rt(net).bindings[E.id] = {});
        const owned = new Set(fl.eps.map(e => ownIp(net, e)).filter(Boolean).concat([E.ifs[0].ip]));
        let ip = b[mac];
        if (!ip) for (let k = 0, n = ip2n(s.start); k < (+s.max || 50); k++, n++) { const a = n2ip(n); if (!owned.has(a) && !Object.values(b).includes(a)) { ip = a; break; } }
        if (ip) { offer = { E, ep, ip, mask: s.mask, gw: s.gw, dns: s.dns, b }; break; }
      }
      if (E.type === "router") {
        const ri = iface(E, ep.ifn);
        if (!ri.ip) continue;
        const pool = E.pools.find(pl => pl.net && pl.mask && netOf(ri.ip, ri.mask) === netOf(pl.net, pl.mask));
        if (!pool) continue;
        const b = rt(net).bindings[E.id] || (rt(net).bindings[E.id] = {});
        const owned = new Set(fl.eps.map(e => ownIp(net, e)).filter(Boolean));
        const excl = a => E.excl.some(x => ip2n(a) >= ip2n(x[0]) && ip2n(a) <= ip2n(x[1] || x[0]));
        let ip = b[mac] && b[mac].ip;
        const base = netOf(pool.net, pool.mask), last = (base | (~ip2n(pool.mask) >>> 0)) >>> 0;
        if (!ip) for (let n = base + 1; n < last; n++) { const a = n2ip(n); if (!excl(a) && !owned.has(a) && !Object.values(b).some(x => x.ip === a)) { ip = a; break; } }
        if (ip) { offer = { E, ep, ip, mask: pool.mask, gw: pool.gw, dns: pool.dns, domain: pool.domain || "", b, router: true, pool: pool.name }; break; }
      }
    }
    if (!offer) {
      steps.push({ hops: [], note: "No DHCP server answers. Windows then gives itself an APIPA address 169.254.x.x.", dev: H.id, fail: true });
      I.ip = "169.254." + (parseInt(mac.slice(-4, -2), 16) || 1) + "." + (parseInt(mac.slice(-2), 16) || 1); I.mask = "255.255.0.0"; H.gw = ""; H.dns = "";
      NC.touch(net);
      return { ok: false, steps, why: "DHCP request failed" };
    }
    const E = offer.E, back = withKind(revPath(offer.ep.path), "dhcp");
    steps.push({ hops: back, note: `${nm(E)} offers ${offer.ip} (mask ${offer.mask}${offer.gw ? ", gateway " + offer.gw : ""}${offer.dns ? ", DNS " + offer.dns : ""}).`, dev: E.id, pkt: "OFFER" });
    steps.push({ hops: withKind(fl.tree, "dhcp"), note: `${H.name} broadcasts DHCP REQUEST: it asks to use ${offer.ip}.`, dev: H.id, pkt: "REQUEST" });
    steps.push({ hops: back, note: `${nm(E)} sends DHCP ACK: ${offer.ip} is leased to ${H.name} (MAC ${mac}).`, dev: E.id, pkt: "ACK" });
    offer.b[mac] = offer.router ? { ip: offer.ip, host: H.id } : offer.ip;
    I.ip = offer.ip; I.mask = offer.mask; H.gw = offer.gw || ""; H.dns = offer.dns || ""; H.domain = offer.domain || ""; H.dhcp = true; H.dhcpFrom = offer.router ? "" : E.ifs[0].ip;
    NC.touch(net);
    return { ok: true, steps, ip: offer.ip, server: offer.router ? (iface(E, offer.ep.ifn).ip) : E.ifs[0].ip };
  }
  const ownIp = (net, e) => { const E = dev(net, e.dev); return isHost(E) ? E.ifs[0].ip : (iface(E, e.ifn) || {}).ip; };
  NC.dhcp = dhcp;
  NC.release = (net, hostId) => {
    const H = dev(net, hostId), mac = macOf(H, H.ifs[0].n);
    Object.values(rt(net).bindings).forEach(b => Object.keys(b).forEach(k => { if (k === mac) delete b[k]; }));
    H.ifs[0].ip = "0.0.0.0"; H.ifs[0].mask = "0.0.0.0"; H.gw = ""; H.dns = ""; NC.touch(net);
  };

  /* ---------------- routing updates, for the animation ---------------- */
  NC.routingSteps = (net, proto) => {
    const R = NC.routing(net), steps = [];
    if (proto === "ospf") {
      const seen = new Set();
      R.ospf.adj.forEach(a => { const k = [a.from, a.to].sort().join(); if (seen.has(k)) return; seen.add(k); const l = NC.peerOf(net, a.from, iface(dev(net, a.from), a.fromIf).parent || a.fromIf); steps.push({ hops: l ? [{ from: a.from, to: a.to, link: l.link.id, kind: "ospf" }, { from: a.to, to: a.from, link: l.link.id, kind: "ospf" }] : [], note: `${nm(dev(net, a.from))} and ${nm(dev(net, a.to))} exchange OSPF hellos (224.0.0.5) and become neighbors in area ${a.area}; then they swap their link-state database.`, dev: a.from }); });
      if (seen.size) steps.push({ hops: [], note: "Every router runs SPF (Dijkstra) on the same map and installs the cheapest paths (cost = 100,000,000 / bandwidth).", dev: "" });
      return steps;
    }
    const run = proto === "rip" ? R.rip : R.eigrp;
    run.rounds.forEach((rd, k) => {
      if (!rd.msgs.length) return;
      const hops = rd.msgs.map(m => { const l = NC.peerOf(net, m.from, iface(dev(net, m.from), m.fromIf).parent || m.fromIf); return l ? { from: m.from, to: m.to, link: l.link.id, kind: proto } : null; }).filter(Boolean);
      steps.push({ hops, note: `${proto === "rip" ? "RIP" : "EIGRP"} round ${k + 1}: ` + rd.msgs.map(m => `${nm(dev(net, m.from))} tells ${nm(dev(net, m.to))} ${m.routes.join(", ")}`).join("; ") + ".", dev: "" });
    });
    return steps;
  };

  /* ---------------- spanning-tree timers after a change ---------------- */
  // compares roles before and after a change and makes ports that start forwarding wait like real STP/RSTP would
  NC.stpAfterChange = (net, before) => {
    const after = NC.cache(net).stp, r = rt(net), events = [];
    Object.keys(after).forEach(v => {
      const A = after[v], B = before && before[v];
      Object.keys(A.roles).forEach(k => {
        const now = A.roles[k], was = B && B.roles[k];
        const fwd = x => x === "root" || x === "desg";
        if (fwd(now) && !fwd(was)) {
          const [sid, port] = k.split("|"), S = dev(net, sid);
          const rapid = S.stpMode === "rapid-pvst";
          const ii = iface(S, port);
          let wait;
          if (rapid) wait = was === "altn" ? 0 : (ii.portfast ? 0 : 1);
          else wait = ii.portfast ? 0 : (was === "altn" ? 50 : 30);
          if (wait) r.stpTimers[k + "|" + v] = r.clock + wait;
          events.push({ sw: sid, port, vlan: +v, from: was || "down", to: now, wait });
        }
      });
    });
    return events;
  };
  NC.portState = (net, sw, port, v) => {
    const st = NC.cache(net).stp[v]; if (!st) return "FWD";
    const role = st.roles[sw.id + "|" + port]; if (!role) return "";
    if (role === "altn" || role === "back") return "BLK";
    const t = rt(net).stpTimers[sw.id + "|" + port + "|" + v];
    if (t !== undefined && rt(net).clock < t) { const left = t - rt(net).clock; return sw.stpMode === "rapid-pvst" ? "LRN" : left > 15 ? (left > 30 ? "BLK" : "LSN") : "LRN"; }
    return "FWD";
  };
})(typeof window !== "undefined" ? window : globalThis);

/* NetLab command lines: a Cisco IOS subset for routers and switches, ROMmon, and the Windows command prompt for PCs.
   NETCORE.term(net, devId) returns a terminal: {prompt(), run(line) -> {out, steps, repeat}, complete(line)} */
(function (root) {
  "use strict";
  const NC = root.NETCORE || require("./netcore.js");
  if (!NC.ping) require("./netsim.js");
  const { ip2n, n2ip, isIP, isMask, maskLen, lenMask, netOf, dev, iface, isHost, shortIf, canonIf, rt, nm } = NC;

  const CFG_KEYS = {
    router: ["hostname", "ifs", "routes", "rip", "ospf", "eigrp", "pools", "excl", "acls", "nat", "vty", "secret", "enpass", "con", "nolookup", "banner", "hosts", "http", "users"],
    switch: ["hostname", "ifs", "vlans", "stpMode", "stpPrio", "vty", "secret", "enpass", "con", "nolookup", "banner", "svi", "svigw", "vtp"],
  };
  const imageOf = d => (d.flash || []).find(f => /\.bin$/i.test(f.name)) || (d.flash || [])[0];
  const clone = o => JSON.parse(JSON.stringify(o === undefined ? null : o));
  NC.snapshot = d => { const o = {}; (CFG_KEYS[d.type] || []).forEach(k => { if (d[k] !== undefined) o[k] = clone(d[k]); }); return o; };
  NC.factory = d => { const f = NC.newDevice(d.type, { model: d.model, id: d.id, ports: d.ifs.filter(i => !i.parent && !i.lo).map(i => i.n) }); return NC.snapshot(f); };
  function restore(d, snap) { (CFG_KEYS[d.type] || []).forEach(k => { delete d[k]; }); Object.assign(d, clone(snap)); }
  NC.unsaved = d => d.startup === null || d.startup === undefined ? JSON.stringify(NC.snapshot(d)) !== JSON.stringify(NC.factory(d)) : JSON.stringify(NC.snapshot(d)) !== JSON.stringify(d.startup);

  /* ---------------- keyword matching ---------------- */
  class CliErr extends Error { constructor(kind, pos, tok) { super(kind); this.kind = kind; this.pos = pos; this.tok = tok; } }
  function kw(toks, i, words, optional) {
    const t = (toks[i] || "").toLowerCase();
    if (!t) { if (optional) return null; throw new CliErr("incomplete"); }
    if (words.includes(t)) return t;
    const m = words.filter(w => w.startsWith(t));
    if (m.length === 1) return m[0];
    if (m.length > 1) throw new CliErr("ambiguous", i, toks[i]);
    if (optional) return null;
    throw new CliErr("invalid", i);
  }
  const need = (toks, i) => { if (toks[i] === undefined) throw new CliErr("incomplete"); return toks[i]; };
  const needIP = (toks, i) => { const v = need(toks, i); if (!isIP(v)) throw new CliErr("invalid", i); return v; };
  const needNum = (toks, i, lo, hi) => { const v = need(toks, i); if (!/^\d+$/.test(v) || +v < lo || +v > hi) throw new CliErr("invalid", i); return +v; };

  /* ---------------- show commands ---------------- */
  function runConfig(net, d, snap) {
    const c = snap || NC.snapshot(d), L = [];
    L.push("!", "version 12.4", "no service timestamps log datetime msec", "no service timestamps debug datetime msec", c.secret || c.enpass ? "service password-encryption" : "no service password-encryption", "!", "hostname " + c.hostname, "!");
    if (c.secret) L.push("enable secret 5 $1$mERr$" + hash(c.secret));
    if (c.enpass) L.push("enable password " + c.enpass);
    if (c.secret || c.enpass) L.push("!");
    if (d.type === "router") {
      (c.excl || []).forEach(x => L.push(`ip dhcp excluded-address ${x[0]}${x[1] && x[1] !== x[0] ? " " + x[1] : ""}`));
      if ((c.excl || []).length) L.push("!");
      (c.pools || []).forEach(p => { L.push("ip dhcp pool " + p.name); if (p.net) L.push(` network ${p.net} ${p.mask}`); if (p.gw) L.push(" default-router " + p.gw); if (p.dns) L.push(" dns-server " + p.dns); if (p.domain) L.push(" domain-name " + p.domain); if (p.wins) L.push(" netbios-name-server " + p.wins); L.push("!"); });
    }
    if (c.nolookup) L.push("no ip domain-lookup", "!");
    Object.entries(c.hosts || {}).forEach(([h, ips]) => L.push(`ip host ${h} ${ips.join(" ")}`));
    (c.users || []).forEach(u => L.push(`username ${u.name} privilege ${u.priv || 1} secret 5 $1$mERr$${hash(u.pass)}`));
    if (c.http) L.push("ip http server" + (c.http.auth ? "\nip http authentication local" : ""));
    if (Object.keys(c.hosts || {}).length || (c.users || []).length || c.http) L.push("!");
    if (d.type === "switch") {
      if (c.stpMode === "rapid-pvst") L.push("spanning-tree mode rapid-pvst");
      Object.entries(c.stpPrio || {}).forEach(([v, p]) => L.push(`spanning-tree vlan ${v} priority ${p}`));
      L.push("!");
    }
    (c.ifs || []).forEach(i => {
      L.push("interface " + i.n + (i.p2p ? " point-to-point" : ""));
      if (i.desc) L.push(" description " + i.desc);
      if (d.type === "switch") {
        if (i.mode === "access" && (i.vlan || 1) !== 1) L.push(" switchport access vlan " + i.vlan);
        else if (i.vlan && i.vlan !== 1 && i.mode !== "trunk") L.push(" switchport access vlan " + i.vlan);
        if (i.native && i.native !== 1) L.push(" switchport trunk native vlan " + i.native);
        if (i.mode === "access") L.push(" switchport mode access");
        if (i.mode === "trunk") L.push(" switchport mode trunk");
        if (i.mode === "dynamic" && i.dtp === "desirable") L.push(" switchport mode dynamic desirable");
        if (i.portfast) L.push(" spanning-tree portfast");
        if (i.shut) L.push(" shutdown");
      } else {
        if (i.enc === "frame-relay") L.push(" encapsulation frame-relay" + (i.fret === "ietf" ? " ietf" : ""));
        if (i.dot1q) L.push(` encapsulation dot1Q ${i.dot1q}${i.native ? " native" : ""}`);
        if (i.ip) L.push(` ip address ${i.ip} ${i.mask}`); else L.push(" no ip address");
        (i.frmaps || []).forEach(m => L.push(` frame-relay map ip ${m.ip} ${m.dlci}${m.bc ? " broadcast" : ""}`));
        if (i.noinarp) L.push(" no frame-relay inverse-arp");
        if (i.lmi && i.lmi !== "cisco") L.push(" frame-relay lmi-type " + i.lmi);
        if (i.helper) L.push(" ip helper-address " + i.helper);
        if (i.aclIn) L.push(` ip access-group ${i.aclIn} in`);
        if (i.aclOut) L.push(` ip access-group ${i.aclOut} out`);
        if (i.nat) L.push(" ip nat " + i.nat);
        if (i.dlci) L.push(" frame-relay interface-dlci " + i.dlci);
        if (i.enc === "ppp") L.push(" encapsulation ppp");
        if (i.bw) L.push(" bandwidth " + i.bw);
        if (i.cost) L.push(" ip ospf cost " + i.cost);
        if (i.hello) L.push(" ip ospf hello-interval " + i.hello);
        if (i.dead) L.push(" ip ospf dead-interval " + i.dead);
        (i.sum || []).forEach(x => L.push(` ip summary-address eigrp ${x.as} ${x.net} ${x.mask}`));
        if (!i.parent && !i.lo && !i.n.startsWith("Serial")) L.push(" duplex auto", " speed auto");
        if (i.clock) L.push(" clock rate " + i.clock);
        if (i.shut) L.push(" shutdown");
      }
      L.push("!");
    });
    if (d.type === "switch") { const sv = c.svi || { shut: true }; if ((sv.vlan || 1) !== 1) L.push("interface Vlan1", " no ip address", " shutdown", "!"); L.push("interface Vlan" + (sv.vlan || 1), sv.ip ? ` ip address ${sv.ip} ${sv.mask}` : " no ip address", sv.shut === false ? "" : " shutdown", "!"); if (c.svigw) L.push("ip default-gateway " + c.svigw, "!"); }
    if (d.type === "router") {
      if (c.rip) { L.push("router rip"); if (c.rip.ver) L.push(" version " + c.rip.ver); (c.rip.passive || []).forEach(p => L.push(" passive-interface " + p)); c.rip.nets.forEach(n => L.push(" network " + n)); if (c.rip.auto === false) L.push(" no auto-summary"); L.push("!"); }
      (c.ospf || []).forEach(p => { L.push("router ospf " + p.pid); if (p.rid) L.push(" router-id " + p.rid); if (p.refbw) L.push(" auto-cost reference-bandwidth " + p.refbw); (p.passive || []).forEach(x => L.push(" passive-interface " + x)); p.nets.forEach(n => L.push(` network ${n.net} ${n.wild} area ${n.area}`)); if (p.defOrig) L.push(" default-information originate"); L.push("!"); });
      (c.eigrp || []).forEach(p => { L.push("router eigrp " + p.as); if (p.redist) L.push(" redistribute static"); (p.passive || []).forEach(x => L.push(" passive-interface " + x)); p.nets.forEach(n => L.push(" network " + n.net + (n.wild ? " " + n.wild : ""))); if (p.auto === false) L.push(" no auto-summary"); L.push("!"); });
      (c.nat.pools || []).forEach(p => L.push(`ip nat pool ${p.name} ${p.start} ${p.end} netmask ${p.mask}`));
      (c.nat.dyn || []).forEach(x => L.push(`ip nat inside source list ${x.acl} ${x.ifn ? "interface " + x.ifn : "pool " + x.pool}${x.over ? " overload" : ""}`));
      (c.nat.statics || []).forEach(x => L.push(`ip nat inside source static ${x.local} ${x.global}`));
      L.push("ip classless");
      (c.routes || []).forEach(r => L.push(`ip route ${r.net} ${r.mask} ${r.ifn ? r.ifn + (r.nh ? " " + r.nh : "") : r.nh}${r.ad ? " " + r.ad : ""}`));
      L.push("!", "ip flow-export version 9", "!");
      Object.entries(c.acls || {}).forEach(([name, a]) => {
        const std = a.type === "std";
        if (/^\d+$/.test(name)) a.rules.forEach(r => L.push(`access-list ${name} ${NC.ruleText(r, std)}`));
        else { L.push(`ip access-list ${std ? "standard" : "extended"} ${name}`); a.rules.forEach(r => L.push(" " + NC.ruleText(r, std))); }
      });
      if (Object.keys(c.acls || {}).length) L.push("!");
    }
    if (c.banner) L.push("banner motd ^C" + c.banner + "^C", "!");
    L.push("line con 0"); if (c.con && c.con.pass) L.push(" password " + c.con.pass); if (c.con && c.con.login) L.push(" login");
    L.push("!");
    if (d.type === "router") L.push("line aux 0", "!");
    L.push("line vty 0 4");
    const v = c.vty || {};
    if (v.acl) L.push(" access-class " + v.acl + " in");
    if (v.pass) L.push(" password " + v.pass);
    if (v.login) L.push(" login");
    if (v.transport && v.transport !== "all") L.push(" transport input " + v.transport);
    if (d.type === "switch") L.push("line vty 5 15", v.login ? " login" : "", "!"); else L.push("!");
    L.push("!", "end");
    const body = L.filter(x => x !== "").join("\n");
    return `Building configuration...\n\nCurrent configuration : ${body.length + 40} bytes\n${body}\n`;
  }
  NC.runConfig = runConfig;
  const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h.toString(36).padStart(7, "x").slice(0, 7) + "." + (h % 997).toString(36); };

  function showIpRoute(net, R) {
    const rib = NC.routes(net, R);
    const codes = `Codes: C - connected, S - static, I - IGRP, R - RIP, M - mobile, B - BGP
       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area
       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2
       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP
       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area
       * - candidate default, U - per-user static route, o - ODR
       P - periodic downloaded static route\n\n`;
    const def = rib.find(e => e.len === 0);
    let out = codes + (def ? `Gateway of last resort is ${def.via[0] && def.via[0].ip ? def.via[0].ip : "0.0.0.0"} to network 0.0.0.0\n\n` : "Gateway of last resort is not set\n\n");
    const groups = {};
    rib.forEach(e => { const maj = NC.majorNet(e.net), k = e.len === 0 ? "z" : String(maj); (groups[k] = groups[k] || { maj, list: [] }).list.push(e); });
    Object.values(groups).sort((a, b) => a.maj - b.maj).forEach(g => {
      const cl = maskLen(NC.classMaskN(g.maj));
      const sub = g.list.some(e => e.len > cl && e.len !== 0);
      if (sub) { const lens = new Set(g.list.map(e => e.len)); out += lens.size > 1 ? `     ${n2ip(g.maj)}/${cl} is variably subnetted, ${g.list.length} subnets, ${lens.size} masks\n` : `     ${n2ip(g.maj)}/${g.list[0].len} is subnetted, ${g.list.length} subnets\n`; }
      g.list.forEach(e => {
        const code = (e.code === "S*" ? "S*" : e.code).padEnd(5);
        const pfx = sub && new Set(g.list.map(x => x.len)).size === 1 ? n2ip(e.net) : n2ip(e.net) + "/" + e.len;
        const ind = sub ? code.slice(0, 2) + "      " : code;
        const lead = e.code.length > 2 ? e.code.padEnd(sub ? 8 : 5) : (sub ? (e.code.padEnd(2) + "      ") : code);
        if (e.code === "C") out += `${sub ? "C       " : "C    "}${pfx} is directly connected, ${e.ifn}\n`;
        else if (e.null0) out += `${lead}${pfx} is a summary, 00:00:${String(10 + e.net % 40).padStart(2, "0")}, Null0\n`;
        else if (e.code.startsWith("S") && e.via[0] && !e.via[0].ip) out += `${sub ? (e.code.padEnd(2) + "      ") : code}${pfx} is directly connected, ${e.via[0].ifn}\n`;
        else e.via.forEach((v, k) => {
          const age = e.code.startsWith("S") ? "" : ", 00:00:" + String(10 + (k * 7 + e.net) % 40).padStart(2, "0") + ", " + v.ifn;
          out += (k === 0 ? (e.code === "O IA" ? (sub ? (e.code.padEnd(2) + "      ") : code) : lead) + pfx : " ".repeat((sub ? 8 : 5) + pfx.length)) + ` [${e.ad}/${e.metric}] via ${v.ip}${age}\n`;
        });
      });
    });
    return out;
  }
  NC.showIpRoute = showIpRoute;

  function ifStatus(net, d, i) {
    if (i.shut) return ["administratively down", "down"];
    if (i.lo) return ["up", "up"];
    if (d.type === "switch") { const up = NC.physUp(net, d.id, i.n); return up ? ["up", "up"] : ["down", "down"]; }
    if (i.parent) { const p = iface(d, i.parent); if (p.shut) return ["administratively down", "down"]; }
    const port = i.parent || i.n, pr = NC.peerOf(net, d.id, port);
    if (!pr) return ["down", "down"];
    const st = NC.linkState(net, pr.link);
    if (st.up) return ["up", "up"];
    if (st.line) return ["up", "down"];
    return ["down", "down"];
  }
  NC.ifStatus = ifStatus;
  function showIpIntBrief(net, d) {
    let out = "Interface              IP-Address      OK? Method Status                Protocol \n";
    d.ifs.forEach(i => { const [s, p] = ifStatus(net, d, i); out += `${i.n.padEnd(23)}${(i.ip || "unassigned").padEnd(16)}YES ${i.ip ? "manual" : "unset "} ${s.padEnd(22)}${p} \n`; });
    if (d.type === "switch") { const s = NC.sviOf(d); const st = s.shut ? ["administratively down", "down"] : NC.l3Up(net, d, s.n) ? ["up", "up"] : ["up", "down"]; out += `${s.n.padEnd(23)}${(s.ip || "unassigned").padEnd(16)}YES ${s.ip ? "manual" : "unset "} ${st[0].padEnd(22)}${st[1]} \n`; }
    return out;
  }
  function showVlan(net, d, brief) {
    const vl = Object.assign({}, d.vlans);
    let out = "\nVLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n";
    Object.keys(vl).map(Number).sort((a, b) => a - b).forEach(v => {
      const ports = d.ifs.filter(i => NC.swMode(net, d, i) !== "trunk" && (i.vlan || 1) === v).map(i => shortIf(i.n));
      const lines = []; for (let k = 0; k < ports.length; k += 4) lines.push(ports.slice(k, k + 4).join(", "));
      out += `${String(v).padEnd(5)}${vl[v].padEnd(33)}active    ${lines[0] || ""}\n`;
      lines.slice(1).forEach(l => out += " ".repeat(48) + l + "\n");
    });
    out += "1002 fddi-default                     active    \n1003 token-ring-default               active    \n1004 fddinet-default                  active    \n1005 trnet-default                    active    \n";
    return out;
  }
  function showTrunk(net, d) {
    const tr = d.ifs.filter(i => NC.swMode(net, d, i) === "trunk" && NC.physUp(net, d.id, i.n));
    if (!tr.length) return "";
    let out = "Port        Mode         Encapsulation  Status        Native vlan\n";
    tr.forEach(i => out += `${shortIf(i.n).padEnd(12)}${(i.mode === "trunk" ? "on" : i.dtp === "desirable" ? "desirable" : "auto").padEnd(13)}802.1q         trunking      ${i.native || 1}\n`);
    out += "\nPort        Vlans allowed on trunk\n"; tr.forEach(i => out += `${shortIf(i.n).padEnd(12)}1-1005\n`);
    out += "\nPort        Vlans allowed and active in management domain\n"; tr.forEach(i => out += `${shortIf(i.n).padEnd(12)}${Object.keys(d.vlans).join(",")}\n`);
    return out;
  }
  function showSTP(net, d, only) {
    const all = NC.cache(net).stp;
    let out = "";
    Object.keys(all).map(Number).sort((a, b) => a - b).forEach(v => {
      if (only && v !== only) return;
      const st = all[v];
      if (!NC.vlanExists(d, v) || !st.bid[d.id]) return;
      const myB = st.bid[d.id], rootB = st.rootBid[d.id] || myB, iAmRoot = st.root === d.id && NC.cache(net).stp[v].rootPort[d.id] == null;
      out += `VLAN${String(v).padStart(4, "0")}\n  Spanning tree enabled protocol ${d.stpMode === "rapid-pvst" ? "rstp" : "ieee"}\n`;
      out += `  Root ID    Priority    ${rootB[0]}\n             Address     ${rootB[1]}\n`;
      if (iAmRoot) out += "             This bridge is the root\n";
      else { const rp = st.rootPort[d.id]; out += `             Cost        ${st.cost[d.id]}\n             Port        ${d.ifs.findIndex(i => i.n === rp) + 1}(${rp})\n`; }
      out += "             Hello Time  2 sec  Max Age 20 sec  Forward Delay 15 sec\n\n";
      out += `  Bridge ID  Priority    ${myB[0]}  (priority ${myB[0] - v} sys-id-ext ${v})\n             Address     ${myB[1]}\n             Hello Time  2 sec  Max Age 20 sec  Forward Delay 15 sec\n             Aging Time  20\n\n`;
      out += "Interface        Role Sts Cost      Prio.Nbr Type\n---------------- ---- --- --------- -------- --------------------------------\n";
      d.ifs.forEach((i, k) => {
        const role = st.roles[d.id + "|" + i.n];
        const host = !role && NC.physUp(net, d.id, i.n) && (NC.swMode(net, d, i) === "trunk" || (i.vlan || 1) === v);
        if (!role && !host) return;
        const R = role ? { root: "Root", desg: "Desg", altn: "Altn", back: "Back" }[role] : "Desg";
        const S = role ? NC.portState(net, d, i.n, v) : (NC.portState(net, d, i.n, v) || "FWD");
        out += `${shortIf(i.n).padEnd(17)}${R} ${(S || "FWD").padEnd(4)}${String(NC.stpCost(i.n)).padEnd(10)}128.${String(k + 1).padEnd(5)}P2p\n`;
      });
      out += "\n";
    });
    return out;
  }
  NC.showSTP = showSTP;
  function showNatStats(net, R) {
    const tab = NC.natTable(net, R), st = R.nat.statics.length, flows = NC.natFlows(net, R), simple = tab.filter(x => !x.over).length;
    const dyn = simple + flows.length - flows.filter(f => R.nat.statics.some(x => x.global === f.ig)).length - 0, ext = flows.length;
    const ins = R.ifs.filter(i => i.nat === "inside").map(i => i.n), outs = R.ifs.filter(i => i.nat === "outside").map(i => i.n);
    const S = (rt(net).natStats || {})[R.id] || { hits: 0, misses: 0 };
    let o = `Total active translations: ${st + simple + flows.length} (${st} static, ${simple + flows.length} dynamic; ${ext} extended)\nOutside interfaces:\n  ${outs.join(", ")}\nInside interfaces:\n  ${ins.join(", ")}\nHits: ${S.hits}  Misses: ${S.misses}\nExpired translations: 0\nDynamic mappings:\n`;
    R.nat.dyn.forEach(x => {
      o += `-- Inside Source\n[Id: 1] access-list ${x.acl} ${x.ifn ? "interface " + x.ifn : "pool " + x.pool} refcount ${tab.length}\n`;
      const p = R.nat.pools.find(q => q.name === x.pool);
      if (p) { const n = NC.ip2n(p.end) - NC.ip2n(p.start) + 1, used = new Set(tab.map(t => t.ig)).size; o += ` pool ${p.name}: netmask ${p.mask}\n\tstart ${p.start} end ${p.end}\n\ttype generic, total addresses ${n}, allocated ${used} (${Math.round(100 * used / n)}%), misses 0\n`; }
    });
    void dyn;
    return o;
  }
  function showNat(net, R) {
    let out = "Pro  " + "Inside global".padEnd(22) + "Inside local".padEnd(22) + "Outside local".padEnd(22) + "Outside global\n";
    NC.natFlows(net, R).forEach(t => { out += `${t.proto.padEnd(5)}${(t.ig + ":" + t.igp).padEnd(21)} ${(t.il + ":" + t.ilp).padEnd(21)} ${(t.ol + ":" + t.olp).padEnd(21)} ${t.ol + ":" + t.olp}\n`; });
    NC.natTable(net, R).filter(t => !t.over).forEach(t => out += `---  ${t.ig.padEnd(21)} ${t.il.padEnd(21)} ---                   ---\n`);
    R.nat.statics.forEach(s => out += `---  ${s.global.padEnd(21)} ${s.local.padEnd(21)} ---                   ---\n`);
    return out;
  }
  function showAcl(net, R, only) {
    let out = "";
    const hits = rt(net).aclHits[R.id] || {};
    Object.entries(R.acls).forEach(([name, a]) => {
      if (only && only !== name) return;
      const std = a.type === "std";
      out += `${std ? "Standard" : "Extended"} IP access list ${name}\n`;
      let seq = 0; a.rules.forEach((r, k) => { if (r.remark) return; const h = hits[name + "#" + k]; out += `    ${(seq += 10)} ${NC.ruleText(r, std)}${h ? ` (${h} match(es))` : ""}\n`; });
    });
    return out;
  }
  function showVersion(d) {
    const img = imageOf(d);
    const model = d.type === "switch" ? "WS-C" + (d.model || "2960") + "-24TT" : d.model === "PT" ? "PT 1001 (PTSC2005)" : "Cisco " + (d.model || "2811");
    return `Cisco IOS Software, ${d.type === "switch" ? "C" + (d.model || "2960") : d.model === "PT" ? "1841" : "C" + (d.model || "2800")} Software (${img ? img.name.toUpperCase().replace(/\.BIN$/, "") : "unknown"}), Version 12.4(15)T1, RELEASE SOFTWARE (fc2)
Technical Support: http://www.cisco.com/techsupport
Copyright (c) 1986-2007 by Cisco Systems, Inc.

ROM: System Bootstrap, Version 12.1(3r)T2, RELEASE SOFTWARE (fc1)

${d.hostname} uptime is 12 minutes
System returned to ROM by power-on
System image file is "flash:${img ? img.name : ""}"

${model} processor with 60416K/5120K bytes of memory
${d.ifs.filter(i => i.n.startsWith("Fast")).length} FastEthernet interfaces
${d.ifs.filter(i => i.n.startsWith("Gig")).length ? d.ifs.filter(i => i.n.startsWith("Gig")).length + " Gigabit Ethernet interfaces\n" : ""}${d.ifs.filter(i => i.n.startsWith("Serial") && !i.parent).length ? d.ifs.filter(i => i.n.startsWith("Serial") && !i.parent).length + " Low-speed serial(sync/async) network interface(s)\n" : ""}32K bytes of non-volatile configuration memory.
63488K bytes of ATA CompactFlash (Read/Write)

Configuration register is 0x2102
`;
  }
  function showFlash(d) {
    let used = 0, out = "System flash directory:\nFile  Length   Name/status\n";
    (d.flash || []).forEach((f, k) => { used += f.size; out += `${String(k + 3).padEnd(6)}${String(f.size).padEnd(9)}${f.name}\n`; });
    out += `[${used} bytes used, ${64016384 - used} available, 64016384 total]\n63488K bytes of processor board System flash (Read/Write)\n`;
    return out;
  }
  function showDhcpBinding(net, R) {
    let out = "IP address       Client-ID/              Lease expiration        Type\n                 Hardware address\n";
    Object.entries(rt(net).bindings[R.id] || {}).forEach(([mac, b]) => out += `${b.ip.padEnd(17)}${mac.padEnd(24)}--                      Automatic\n`);
    return out;
  }
  function showNeighbors(net, R, proto) {
    const rtg = NC.routing(net);
    if (proto === "ospf") {
      let out = "\nNeighbor ID     Pri   State           Dead Time   Address         Interface\n";
      rtg.ospf.adj.filter(a => a.from === R.id).forEach(a => { const N = dev(net, a.to), fi = iface(R, a.fromIf) || {}, dead = fi.dead || (fi.hello || 10) * 4, ser = /^Serial/.test(a.fromIf), dt = String(Math.max(1, dead - 4 - (a.cost % 3))).padStart(2, "0"); out += `${rid(net, N).padEnd(16)}${ser ? "0" : "1"}     FULL/  -        00:00:${dt}    ${a.toIp.padEnd(16)}${a.fromIf}\n`; });
      return out;
    }
    let out = `IP-EIGRP neighbors for process ${(R.eigrp[0] || {}).as || 1}\nH   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq\n                                   (sec)          (ms)        Cnt Num\n`;
    rtg.eigrp.adj.filter(a => a.fromDev === R.id).forEach((a, k) => { const N = dev(net, a.toDev), ni = iface(N, a.toIf); out += `${String(k).padEnd(4)}${ni.ip.padEnd(16)}${shortIf(a.fromIf).padEnd(15)}12   00:05:1${k}  40     1000  0   ${10 + k}\n`; });
    return out;
  }
  const rid = (net, R) => NC.ospfRid(net, R);
  function showOspf(net, R) {
    return (R.ospf || []).map(p => ` Routing Process "ospf ${p.pid}" with ID ${rid(net, R)}\n Supports only single TOS(TOS0) routes\n SPF schedule delay 5 secs, Hold time between two SPFs 10 secs\n Reference bandwidth unit is ${p.refbw || 100} mbps\n Number of areas in this router is ${new Set(p.nets.map(n => n.area)).size}. ${new Set(p.nets.map(n => n.area)).size} normal 0 stub 0 nssa\n${p.defOrig ? " This router is an autonomous system boundary router (it originates a default route)\n" : ""}`).join("\n");
  }
  function showOspfIf(net, R, only) {
    const rtg = NC.routing(net), parts = (rtg.ospf.parts[R.id] || []);
    let out = "";
    parts.forEach(x => {
      if (only && x.ifn !== only) return;
      const i = iface(R, x.ifn), hello = i.hello || 10, dead = i.dead || hello * 4, nbs = rtg.ospf.adj.filter(a => a.from === R.id && a.fromIf === x.ifn);
      const ser = x.ifn.startsWith("Serial");
      out += `${x.ifn} is up, line protocol is up\n  Internet address is ${x.ip}/${maskLen(x.mask)}, Area ${x.area}\n  Process ID ${x.pid}, Router ID ${rid(net, R)}, Network Type ${i.lo ? "LOOPBACK" : ser ? "POINT-TO-POINT" : "BROADCAST"}, Cost: ${NC.ospfCost(R, x.ifn)}\n`;
      if (i.lo) { out += "  Loopback interface is treated as a stub Host\n"; return; }
      out += `  Transmit Delay is 1 sec, State ${ser ? "POINT-TO-POINT" : nbs.length ? "DR" : "WAITING"},${ser ? "" : " Priority 1"}\n  Timer intervals configured, Hello ${hello}, Dead ${dead}, Wait ${dead}, Retransmit 5\n    Hello due in 00:00:0${hello % 10}\n  Neighbor Count is ${nbs.length}, Adjacent neighbor count is ${nbs.length}\n`;
      nbs.forEach(a => out += `    Adjacent with neighbor ${rid(net, dev(net, a.to))}\n`);
      out += "  Suppress hello for 0 neighbor(s)\n";
    });
    return out;
  }
  function showEigrpTopo(net, R) {
    const rtg = NC.routing(net), E = rtg.eigrp, met = e => NC.eigrpMetric(e.bw, e.delay);
    let out = "";
    (R.eigrp || []).forEach(p => {
      const key = R.id + "#" + p.as, T = E.tables[key] || {};
      const myId = NC.l3ifs(net, R).map(x => x.ip).sort((a, b) => ip2n(b) - ip2n(a))[0] || "0.0.0.0";
      out += `IP-EIGRP Topology Table for AS ${p.as}/ID(${myId})\n\nCodes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,\n       r - Reply status\n\n`;
      const rows = [], sumKeys = new Set();
      (rtg.rib[R.id] || []).filter(x => x.null0 && x.code === "D").forEach(x => { sumKeys.add(x.net + "/" + x.len); rows.push([x.net, x.len, `P ${n2ip(x.net)}/${x.len}, 1 successors, FD is ${x.metric}\n         via Summary (${x.metric}/0), Null0\n`]); });
      Object.values(T).forEach(e => {
        const pfx = n2ip(e.net) + "/" + e.len;
        if (sumKeys.has(e.net + "/" + e.len)) return;
        if (e.conn) { rows.push([e.net, e.len, `P ${pfx}, 1 successors, FD is ${met(e)}\n         via ${e.ext ? "Rstatic (" + met(e) + "/0)" : "Connected, " + e.ifn}\n`]); return; }
        // every neighbour that advertises this prefix: its reported distance and the distance through it
        const cands = [];
        E.adj.filter(a => a.to === key).forEach(a => {
          const T2 = E.tables[a.from] || {}; let n2 = T2[e.net + "/" + e.len];
          if (!n2 && e.len === maskLen(NC.classMaskN(e.net))) { const comps = Object.values(T2).filter(x => NC.majorNet(x.net) === e.net && x.len > e.len && !(!x.conn && x.via.some(v => v.dev === R.id))); if (comps.length) n2 = comps.sort((x, y) => met(x) - met(y))[0]; }
          if (!n2) return;
          if (!n2.conn && n2.via.some(v => v.dev === R.id)) return; // split horizon
          const rd = met(n2), fd = NC.eigrpMetric(Math.min(n2.bw, NC.ifBw(R, a.toIf) / 1000), n2.delay + NC.ifDelay(a.toIf));
          cands.push({ ip: a.fromIp, ifn: a.toIf, rd, fd });
        });
        if (!cands.length) return;
        cands.sort((x, y) => x.fd - y.fd);
        const best = cands[0].fd, succ = cands.filter(c => c.fd === best), fs = cands.filter(c => c.fd !== best && c.rd < best);
        rows.push([e.net, e.len, `P ${pfx}, ${succ.length} successors, FD is ${best}\n` + succ.concat(fs).map(c => `         via ${c.ip} (${c.fd}/${c.rd}), ${c.ifn}\n`).join("")]);
      });
      R.ifs.forEach(i => (i.sum || []).forEach(sm => { if (+sm.as !== +p.as) return; const sn = ip2n(sm.net), sl = maskLen(sm.mask); const comp = Object.values(T).filter(e => e.len > sl && (e.net & lenMask(sl)) >>> 0 === sn); if (comp.length) rows.push([sn, sl, `P ${sm.net}/${sl}, 1 successors, FD is ${Math.min(...comp.map(met))}\n         via Summary (${Math.min(...comp.map(met))}/0), Null0\n`]); }));
      rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(r => out += r[2]);
    });
    return out;
  }
  function showProtocols(net, R) {
    let out = "";
    if (R.rip) out += `Routing Protocol is "rip"\n  Sending updates every 30 seconds, next due in 12 seconds\n  Invalid after 180 seconds, hold down 180, flushed after 240\n  Default version control: send version ${R.rip.ver || 1}, receive ${R.rip.ver ? "version " + R.rip.ver : "any version"}\n  Automatic network summarization is ${R.rip.auto === false ? "not " : ""}in effect\n  Maximum path: 4\n  Routing for Networks:\n${R.rip.nets.map(n => "\t" + n).join("\n")}\n  Distance: (default is 120)\n\n`;
    R.ospf.forEach(p => out += `Routing Protocol is "ospf ${p.pid}"\n  Router ID ${rid(net, R)}\n  Number of areas in this router is ${new Set(p.nets.map(n => n.area)).size}\n  Routing for Networks:\n${p.nets.map(n => `    ${n.net} ${n.wild} area ${n.area}`).join("\n")}\n  Distance: (default is 110)\n\n`);
    R.eigrp.forEach(p => out += `Routing Protocol is "eigrp  ${p.as}"\n  EIGRP metric weight K1=1, K2=0, K3=1, K4=0, K5=0\n  Automatic network summarization is ${p.auto === false ? "not " : ""}in effect\n  Routing for Networks:\n${p.nets.map(n => "     " + n.net).join("\n")}\n  Distance: internal 90 external 170\n\n`);
    return out;
  }
  function showInterfaces(net, d, only) {
    let out = "";
    d.ifs.forEach(i => {
      if (only && i.n !== only) return;
      const [s, p] = ifStatus(net, d, i);
      out += `${i.n} is ${s}, line protocol is ${p}\n  Hardware is ${i.n.startsWith("Serial") ? "PowerQUICC Serial" : "Lance"}, address is ${NC.macOf(d, i.n)}\n`;
      if (i.ip) out += `  Internet address is ${i.ip}/${maskLen(i.mask)}\n`;
      const bw = i.bw || NC.ifSpeed(i.n) / 1000;
      out += `  MTU 1500 bytes, BW ${bw} Kbit, DLY ${i.n.startsWith("Serial") ? 20000 : 100} usec,\n     reliability 255/255, txload 1/255, rxload 1/255\n  Encapsulation ${i.dot1q ? "802.1Q Virtual LAN, Vlan ID " + i.dot1q : i.enc === "frame-relay" ? "FRAME-RELAY" : i.n.startsWith("Serial") ? (i.enc || "hdlc").toUpperCase() : "ARPA"}, loopback not set\n`;
      if (i.n.startsWith("Serial") && !i.parent) { const pr = NC.peerOf(net, d.id, i.n); const dce = pr && (pr.link.dce ? pr.link.dce === d.id : pr.link.a[0] === d.id); out += `  ${pr ? (dce ? "DCE V.35, clock rate " + (i.clock || "not set") : "DTE V.35") : "No cable"}\n`; }
    });
    return out;
  }
  function showMac(net, d) {
    let out = "          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n";
    Object.entries(rt(net).mac[d.id] || {}).forEach(([k, port]) => { const [v, src] = k.split("|"); const S = dev(net, src); if (!S) return; const sp = isHost(S) ? S.ifs[0].n : (S.ifs.find(i => NC.physUp(net, S.id, i.n)) || {}).n || ""; out += `   ${v.padEnd(5)}${NC.macOf(S, sp).padEnd(18)}DYNAMIC     ${shortIf(port)}\n`; });
    return out;
  }
  function showArp(net, d) {
    let out = "Protocol  Address          Age (min)  Hardware Addr   Type   Interface\n";
    NC.l3ifs(net, d).forEach(x => out += `Internet  ${x.ip.padEnd(17)}-          ${NC.macOf(d, x.ifn).padEnd(16)}ARPA   ${x.ifn}\n`);
    Object.entries(rt(net).arp[d.id] || {}).forEach(([ip, e]) => out += `Internet  ${ip.padEnd(17)}0          ${e.mac.padEnd(16)}ARPA   ${e.ifn}\n`);
    return out;
  }
  function frPvcs(net, R) {
    const out = [];
    R.ifs.filter(i => !i.parent && i.enc === "frame-relay").forEach(I => {
      const pr = NC.peerOf(net, R.id, I.n); if (!pr) return;
      const C = dev(net, pr.dev); if (!C || C.type !== "cloud") return;
      const lineUp = ifStatus(net, R, I)[1] === "up";
      (C.frmap || []).forEach(m => { let ld, op, od; if (m.a === pr.port) { ld = m.ad; op = m.b; od = m.bd; } else if (m.b === pr.port) { ld = m.bd; op = m.a; od = m.ad; } else return;
        const sub = R.ifs.find(i => i.parent === I.n && +i.dlci === +ld);
        const ep = lineUp ? NC.l2Flood(net, R, (sub || I).n).eps.find(e => +e.dlci === +ld) : null;
        out.push({ I, sub, dlci: +ld, ep, active: !!ep });
      });
    });
    return out;
  }
  function showPvc(net, R) {
    const list = frPvcs(net, R); if (!list.length) return "";
    let out = "\nPVC Statistics for interface " + list[0].I.n + " (Frame Relay DTE)\n\n              Active     Inactive      Deleted       Static\n  Local          " + list.filter(x => x.active).length + "            " + list.filter(x => !x.active).length + "            0            0\n  Switched       0            0            0            0\n  Unused         0            0            0            0\n\n";
    list.forEach(x => out += `DLCI = ${x.dlci}, DLCI USAGE = LOCAL, PVC STATUS = ${x.active ? "ACTIVE" : "INACTIVE"}, INTERFACE = ${(x.sub || x.I).n}\n\n  input pkts 14          output pkts 13           in bytes 1074\n  out bytes 1014           dropped pkts 0           in pkts dropped 0\n  out pkts dropped 0                out bytes dropped 0\n  in FECN pkts 0           in BECN pkts 0           out FECN pkts 0\n  out BECN pkts 0          in DE pkts 0             out DE pkts 0\n  out bcast pkts 0         out bcast bytes 0\n  pvc create time 00:10:31, last time pvc status changed 00:10:21\n\n`);
    return out;
  }
  function showLmi(net, R) {
    let out = "";
    R.ifs.filter(i => !i.parent && i.enc === "frame-relay").forEach(I => { const lmi = I.lmi || "cisco", up = ifStatus(net, R, I)[1] === "up"; out += `\nLMI Statistics for interface ${I.n} (Frame Relay DTE) LMI TYPE = ${lmi === "cisco" ? "CISCO" : lmi === "ansi" ? "ANSI" : "Q933A"}\n  Invalid Unnumbered info 0             Invalid Prot Disc 0\n  Invalid dummy Call Ref 0              Invalid Msg Type 0\n  Invalid Status Message 0              Invalid Lock Shift 0\n  Invalid Information ID 0              Invalid Report IE Len 0\n  Invalid Report Request 0              Invalid Keep IE Len 0\n  Num Status Enq. Sent 61               Num Status msgs Rcvd ${up ? 61 : 0}\n  Num Update Status Rcvd 0              Num Status Timeouts ${up ? 0 : 16}\n  Last Full Status Req 00:00:07         Last Full Status Rcvd ${up ? "00:00:07" : "never"}\n`; });
    return out;
  }
  function showFR(net, R) {
    let out = "";
    frPvcs(net, R).forEach(x => {
      if (x.sub) return;
      const st = ifStatus(net, R, x.I)[1];
      (x.I.frmaps || []).filter(m => +m.dlci === x.dlci).forEach(m => out += `${x.I.n} (${st}): ip ${m.ip} dlci ${x.dlci}(0x${x.dlci.toString(16).toUpperCase()},0x${(x.dlci * 16).toString(16).toUpperCase()}), static,\n              ${m.bc ? "broadcast,\n              " : ""}CISCO, status ${x.active ? "defined, active" : "defined, inactive"}\n`);
      if (!x.I.noinarp && x.ep && !(x.I.frmaps || []).some(m => +m.dlci === x.dlci)) { const ei = iface(dev(net, x.ep.dev), x.ep.ifn); out += `${x.I.n} (${st}): ip ${ei.ip} dlci ${x.dlci}(0x${x.dlci.toString(16).toUpperCase()},0x${(x.dlci * 16).toString(16).toUpperCase()}), dynamic,\n              broadcast,, status defined, active\n`; }
    });
    R.ifs.filter(i => i.dlci).forEach(i => { const ep = NC.l2Flood(net, R, i.n).eps[0]; out += `${i.n} (${ifStatus(net, R, i)[1]}): point-to-point dlci, dlci ${i.dlci}(0x${(+i.dlci).toString(16).toUpperCase()},0x${((+i.dlci) * 16).toString(16).toUpperCase()}), broadcast, status ${ep ? "defined, active" : "defined, inactive"}\n`; });
    return out;
  }
  function showCdp(net, d) {
    let out = "Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge\n                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone\nDevice ID    Local Intrfce   Holdtme    Capability   Platform    Port ID\n";
    d.ifs.forEach(i => { const pr = NC.peerOf(net, d.id, i.n); if (!pr || !NC.linkState(net, pr.link).up) return; const P = dev(net, pr.dev); if (P.type !== "router" && P.type !== "switch") return; out += `${nm(P).padEnd(13)}${shortIf(i.n).padEnd(16)}${"150".padEnd(11)}${(P.type === "router" ? "R" : "S").padEnd(13)}${(P.model || "").padEnd(12)}${shortIf(pr.port)}\n`; });
    return out;
  }

  /* ---------------- IOS terminal ---------------- */
  const MODE_PROMPT = { user: ">", exec: "#", config: "(config)#", if: "(config-if)#", "if-range": "(config-if-range)#", subif: "(config-subif)#", router: "(config-router)#", dhcp: "(dhcp-config)#", vlan: "(config-vlan)#", vlandb: "(vlan)#", line: "(config-line)#", std: "(config-std-nacl)#", ext: "(config-ext-nacl)#" };

  function iosTerm(net, d) {
    const S = { mode: "user", ctx: null, ask: null, rom: 1 };
    if (d.type === "router" && d.dialog) S.ask = { q: "Would you like to enter the initial configuration dialog? [yes/no]: ", fn: a => { if (/^n/i.test(a)) { d.dialog = false; return "\n\nPress RETURN to get started!\n\n"; } if (/^y/i.test(a)) { d.dialog = false; return "\nThe setup dialog is not part of this lab, so it is skipped here.\n\nPress RETURN to get started!\n\n"; } return "% Please answer 'yes' or 'no'.\n" + again(); } };
    function again() { const q = S.ask; S.ask = q; return ""; }
    const host = () => d.hostname;
    const T = {
      dev: d, S,
      banner() {
        if (d.type === "router" && d.boot === "rommon") return romBanner();
        if (d.type === "router" && d.dialog) return bootText() + "\n         --- System Configuration Dialog ---\n\nContinue with configuration dialog? [yes/no]: ".replace("Continue with configuration dialog? [yes/no]: ", "");
        return "";
      },
      prompt() {
        if (S.ask) return S.ask.q;
        if (d.boot === "rommon") return `rommon ${S.rom} > `;
        return host() + MODE_PROMPT[S.mode];
      },
      run(line) {
        let r; try { r = run(line); } catch (e) { if (e instanceof CliErr) r = { out: err(e, line) }; else throw e; }
        const q = (rt(net).logq || {})[d.id];
        if (q && q.length) { r.out = (r.out || "") + "\n" + q.map(m => m + "\n").join("\n"); q.length = 0; }
        return r;
      },
      complete(line) { return complete(line); },
    };
    function err(e, line) {
      if (e.kind === "incomplete") return "% Incomplete command.\n";
      if (e.kind === "ambiguous") return `% Ambiguous command: "${line.trim()}"\n`;
      const toks = line.trim().split(/\s+/), pre = toks.slice(0, e.pos || 0).join(" ");
      return " ".repeat(T.prompt().length + (pre ? pre.length + 1 : 0) + (line.length - line.trimStart().length)) + "^\n% Invalid input detected at '^' marker.\n";
    }
    const done = (out, extra) => Object.assign({ out: out || "" }, extra || {});

    function run(line) {
      if (S.ask) { const q = S.ask; S.ask = null; const r = q.fn(line.trim()); return typeof r === "string" ? done(r) : r; }
      if (d.type === "router" && d.boot === "rommon") return rommon(line);
      let raw = line.trim();
      if (!raw || raw.startsWith("!")) return done("");
      if (raw.endsWith("?")) return done(help(raw.slice(0, -1)));
      let toks = raw.split(/\s+/);
      if (["config", "if", "if-range", "subif", "router", "dhcp", "vlan", "line", "std", "ext"].includes(S.mode) && /^do$/i.test(toks[0]) && toks.length > 1) {
        const keep = S.mode; S.mode = "exec"; try { return run(toks.slice(1).join(" ")); } finally { S.mode = keep; }
      }
      const f = MODES[S.mode];
      if (!["user", "exec", "config", "vlandb"].includes(S.mode)) {
        // like IOS, a global command typed in a sub-mode drops back to global configuration
        try { return f(toks, raw); }
        catch (e) {
          if (!(e instanceof CliErr) || e.kind !== "invalid" || e.pos > 1) throw e;
          const keep = [S.mode, S.ctx];
          try { S.mode = "config"; return config(toks); } catch (e2) { S.mode = keep[0]; S.ctx = keep[1]; throw e; }
        }
      }
      return f(toks, raw);
    }

    /* user and privileged EXEC */
    const EXEC_USER = ["enable", "exit", "logout", "ping", "traceroute", "show", "telnet", "disable", "connect", "terminal"];
    const EXEC_PRIV = EXEC_USER.concat(["configure", "copy", "write", "reload", "delete", "dir", "erase", "vlan", "clear", "debug", "undebug", "no", "clock"]);
    const MODES = {
      user: toks => exec(toks, false),
      exec: toks => exec(toks, true),
      config: toks => config(toks),
      if: toks => ifCmd(toks), "if-range": toks => ifCmd(toks), subif: toks => ifCmd(toks),
      router: toks => routerCmd(toks), dhcp: toks => dhcpCmd(toks), vlan: toks => vlanCmd(toks), vlandb: toks => vlanDb(toks), line: toks => lineCmd(toks),
      std: toks => aclCmd(toks, "std"), ext: toks => aclCmd(toks, "ext"),
    };
    function exec(toks, priv) {
      let c;
      try { c = kw(toks, 0, priv ? EXEC_PRIV : EXEC_USER); }
      catch (e) {
        if (e.kind === "invalid" && toks.length === 1 && !(priv ? EXEC_PRIV : EXEC_USER).some(w => w.startsWith(toks[0].toLowerCase()))) {
          if (d.nolookup) return done(`Translating "${toks[0]}"\n% Unknown command or computer name, or unable to find computer address\n`);
          return done(`Translating "${toks[0]}"...domain server (255.255.255.255)\n% Unknown command or computer name, or unable to find computer address\n`);
        }
        throw e;
      }
      switch (c) {
        case "enable":
          if (priv) return done("");
          if (d.secret || d.enpass) { S.ask = { q: "Password: ", secret: true, fn: a => { if (a === (d.secret || d.enpass)) { S.mode = "exec"; return ""; } S.ask = { q: "Password: ", secret: true, fn: a2 => { if (a2 === (d.secret || d.enpass)) { S.mode = "exec"; return ""; } return "% Bad secrets\n\n"; } }; return ""; } }; return done(""); }
          S.mode = "exec"; return done("");
        case "disable": S.mode = "user"; return done("");
        case "exit": case "logout": S.mode = "user"; return done(d.dialog ? "" : `\n\n\n\n${host()} con0 is now available\n\n\n\n\n\nPress RETURN to get started.\n\n`, { logout: true });
        case "terminal": return done("");
        case "show": return done(show(toks.slice(1), priv));
        case "ping": return pingCmd(toks);
        case "traceroute": return traceCmd(toks);
        case "telnet": case "connect": return done(`Trying ${toks[1] || ""} ...\n% Connection timed out; remote host not responding\n`);
        case "configure": { const t = kw(toks, 1, ["terminal", "memory", "network"], true); if (t && t !== "terminal") return done(""); if (!t) { S.ask = { q: "Configuring from terminal, memory, or network [terminal]? ", fn: () => { S.mode = "config"; return "Enter configuration commands, one per line.  End with CNTL/Z.\n"; } }; return done(""); } S.mode = "config"; return done("Enter configuration commands, one per line.  End with CNTL/Z.\n"); }
        case "write": { const t = kw(toks, 1, ["memory", "terminal", "erase"], true); if (t === "terminal") return done(runConfig(net, d)); if (t === "erase") return eraseStartup(); return save(); }
        case "copy": return copyCmd(toks);
        case "reload": return reloadCmd();
        case "delete": return deleteCmd(toks);
        case "dir": return done("Directory of flash:/\n\n" + (d.flash || []).map((f, k) => `    ${k + 3}  -rw-    ${String(f.size).padStart(10)}          <no date>  ${f.name}`).join("\n") + `\n\n64016384 bytes total (${64016384 - (d.flash || []).reduce((a, f) => a + f.size, 0)} bytes free)\n`);
        case "erase": kw(toks, 1, ["startup-config", "nvram:"]); return eraseStartup();
        case "vlan": if (d.type !== "switch") throw new CliErr("invalid", 0); kw(toks, 1, ["database"]); S.mode = "vlandb"; return done("% Warning: It is recommended to configure VLAN from config mode,\n  as VLAN database mode is being deprecated. Please consult user\n  documentation for configuring VTP/VLAN in config mode.\n\n");
        case "clear": { const a = kw(toks, 1, ["ip", "arp-cache", "mac-address-table", "access-list"]); if (a === "arp-cache") { rt(net).arp[d.id] = {}; return done(""); } if (a === "ip") { const b = kw(toks, 2, ["nat", "ospf"]); if (b === "ospf") { kw(toks, 3, ["process"]); S.ask = { q: "Reset ALL OSPF processes? [no]: ", fn: ans => { if (!/^y/i.test(ans)) return ""; (d.ospf || []).forEach(p => delete p.ridEff); NC.touch(net); return ""; } }; return done(""); } const c2 = kw(toks, 3, ["translation", "statistics"]); if (c2 === "statistics") { rt(net).natStats = rt(net).natStats || {}; rt(net).natStats[d.id] = { hits: 0, misses: 0 }; return done(""); } NC.natTable(net, d).length = 0; NC.natFlows(net, d).length = 0; return done(""); } if (a === "access-list") { rt(net).aclHits[d.id] = {}; return done(""); } rt(net).mac[d.id] = {}; return done(""); }
        case "debug": case "undebug": return done("All possible debugging has been turned off\n".replace("All possible debugging has been turned off\n", toks[0].startsWith("u") ? "All possible debugging has been turned off\n" : "This simulator does not print debug messages; watch the animation and the event log instead.\n"));
        case "no": return done("");
        case "clock": return done("");
      }
      return done("");
    }
    function save() { d.startup = NC.snapshot(d); return done("Building configuration...\n[OK]\n", { saved: true }); }
    function eraseStartup() { S.ask = { q: "Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]", fn: a => { if (/^n/i.test(a)) return "\n"; d.startup = null; return "[OK]\nErase of nvram: complete\n%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram\n"; } }; return done(""); }

    function show(t, priv) {
      if (!t.length) throw new CliErr("incomplete");
      const opts = ["running-config", "startup-config", "ip", "interfaces", "vlan", "spanning-tree", "version", "flash:", "access-lists", "mac-address-table", "arp", "frame-relay", "cdp", "history", "clock", "users", "controllers", "vtp", "hosts"];
      const w = kw(t, 0, priv ? opts : ["ip", "interfaces", "vlan", "spanning-tree", "version", "flash:", "arp", "cdp", "history", "clock", "users", "mac-address-table", "frame-relay", "controllers"]);
      const R = d.type === "router";
      switch (w) {
        case "running-config": return runConfig(net, d);
        case "startup-config": return d.startup ? runConfig(net, d, d.startup).replace("Current configuration", "Using " + (JSON.stringify(d.startup).length) + " out of 245752 bytes\n! Startup configuration") : "startup-config is not present\n";
        case "ip": {
          const a = kw(t, 1, R ? ["route", "interface", "nat", "dhcp", "ospf", "eigrp", "protocols", "access-lists", "arp"] : ["interface", "arp"]);
          if (a === "route") return showIpRoute(net, d);
          if (a === "interface") { kw(t, 2, ["brief"]); return showIpIntBrief(net, d); }
          if (a === "nat") { return kw(t, 2, ["translations", "statistics"]) === "statistics" ? showNatStats(net, d) : showNat(net, d); }
          if (a === "dhcp") { kw(t, 2, ["binding", "pool"]); return showDhcpBinding(net, d); }
          if (a === "ospf") { const b = kw(t, 2, ["neighbor", "interface", "database"], true); if (!b) return showOspf(net, d); if (b === "interface") return showOspfIf(net, d, t[3] ? canonIf(t.slice(3).join("")) : ""); return showNeighbors(net, d, "ospf"); }
          if (a === "eigrp") { const b = kw(t, 2, ["neighbors", "topology", "interfaces"]); if (b === "topology") return showEigrpTopo(net, d); return showNeighbors(net, d, "eigrp"); }
          if (a === "protocols") return showProtocols(net, d);
          if (a === "access-lists") return showAcl(net, d, t[2]);
          if (a === "arp") return showArp(net, d);
          break;
        }
        case "interfaces": {
          if (t[1] && /^tr/i.test(t[1]) && d.type === "switch") return showTrunk(net, d);
          if (t[1]) { const n = canonIf(t.slice(1).join("")); if (!n || !iface(d, n)) throw new CliErr("invalid", 1); return showInterfaces(net, d, n); }
          return showInterfaces(net, d);
        }
        case "vlan": if (d.type !== "switch") throw new CliErr("invalid", 0); return showVlan(net, d, true);
        case "spanning-tree": { if (d.type !== "switch") throw new CliErr("invalid", 0); let v; if (t[1]) { kw(t, 1, ["vlan", "summary"]); v = t[2] ? needNum(t, 2, 1, 4094) : undefined; } return showSTP(net, d, v); }
        case "version": return showVersion(d);
        case "vtp": { if (d.type !== "switch") throw new CliErr("invalid", 0); NC.cache(net); const v = d.vtp || { mode: "server", domain: "" }; kw(t, 1, ["status", "password", "counters"]); if (/^p/i.test(t[1])) return `VTP Password: ${v.pass || ""}\n`; return `VTP Version                     : 2\nConfiguration Revision          : ${v.rev || 0}\nMaximum VLANs supported locally : 255\nNumber of existing VLANs        : ${5 + Object.keys(d.vlans).filter(x => x !== "1").length}\nVTP Operating Mode              : ${v.mode[0].toUpperCase() + v.mode.slice(1)}\nVTP Domain Name                 : ${v.domain}\nVTP Pruning Mode                : Disabled\nVTP V2 Mode                     : Disabled\nVTP Traps Generation            : Disabled\nMD5 digest                      : 0x8C 0x29 0x40 0xDD 0x7F 0x7A 0x63 0x17\nConfiguration last modified by 0.0.0.0 at 3-1-93 00:00:00\n`; }
        case "hosts": { if (d.type !== "router") throw new CliErr("invalid", 0); let o = "Default domain is not set\nName/address lookup uses domain service\nName servers are 255.255.255.255\n\nCodes: u - unknown, e - expired, * - OK, ? - revalidate\n       t - temporary, p - permanent\n\nHost                      Port  Flags      Age Type   Address(es)\n"; Object.entries(d.hosts || {}).forEach(([h, ips]) => o += `${h.padEnd(26)}None  (perm, OK)  0   IP     ${ips.join("\n" + " ".repeat(54))}\n`); return o; }
        case "flash:": return showFlash(d);
        case "access-lists": if (!R) throw new CliErr("invalid", 0); return showAcl(net, d, t[1]);
        case "mac-address-table": return showMac(net, d);
        case "arp": return showArp(net, d);
        case "frame-relay": { const w = kw(t, 1, ["map", "pvc", "lmi", "route"]); if (w === "route" && d.type === "cloud") return ""; return w === "pvc" ? showPvc(net, d) : w === "lmi" ? showLmi(net, d) : showFR(net, d); }
        case "cdp": kw(t, 1, ["neighbors"]); return showCdp(net, d);
        case "history": return (T.hist || []).map(x => "  " + x).join("\n") + "\n";
        case "clock": return "*0:12:" + String(Math.floor(rt(net).clock) % 60).padStart(2, "0") + ".000 UTC Mon Mar 1 1993\n";
        case "users": return "    Line       User       Host(s)              Idle       Location\n*  0 con 0                idle                 00:00:00 \n";
        case "controllers": { const n = canonIf(t.slice(1).join("")); const i = iface(d, n); if (!i) throw new CliErr("incomplete"); const pr = NC.peerOf(net, d.id, n); return `Interface ${n}\nHardware is PowerQUICC MPC860\n${pr ? ((pr.link.dce || pr.link.a[0]) === d.id ? "DCE V.35, clock rate " + (i.clock || "not set") : "DTE V.35 TX and RX clocks detected") : "No serial cable attached"}\n`; }
      }
      return "";
    }

    function rttFrom(steps) { let s = 0; steps.forEach(st => st.hops.forEach(h => { const l = net.links.find(x => x.id === h.link); if (l && l.cable === "serial") s++; })); return s; }
    const resolveName = n => { if (isIP(n)) return n; const h = Object.entries(d.hosts || {}).find(([k]) => k.toLowerCase() === String(n).toLowerCase()); return h ? h[1][0] : ""; };
    const nameOf = ip => { const h = Object.entries(d.hosts || {}).find(([, ips]) => ips.includes(ip)); return h ? h[0] : ""; };
    const notFound = n => `Translating "${n}"...domain server (255.255.255.255)\n% Unrecognized host or address, or protocol not running.\n`;
    function pingCmd(toks) {
      let target = toks[1];
      if (!target) { // extended ping
        const o = { count: 5, size: 100, timeout: 2, src: "" };
        // each step: [question, fn(answer)] where fn returns an error text, or {more: [steps]} to ask more first
        const askNext = list => {
          if (!list.length) { const r = runPing(o.target, o); return r.out; }
          const [q, f] = list[0];
          S.ask = { q, fn: a => { const r = f(a.trim()); if (typeof r === "string") return r; return askNext((r && r.more ? r.more : []).concat(list.slice(1))); } };
          return "";
        };
        const ext = [["Source address or interface: ", a => { if (!a) return; const n = canonIf(a); const i = n && iface(d, n); if (i && i.ip) o.src = i.ip; else if (isIP(a) && NC.ownsIP(net, d, a)) o.src = a; else return "% Invalid source address- IP address not on any of our up interfaces\n"; }],
          ["Type of service [0]: ", () => {}], ["Set DF bit in IP header? [no]: ", () => {}], ["Validate reply data? [no]: ", () => {}], ["Data pattern [0xABCD]: ", () => {}],
          ["Loose, Strict, Record, Timestamp, Verbose[none]: ", () => {}]];
        return done(askNext([["Protocol [ip]: ", () => {}],
          ["Target IP address: ", a => { const ip = resolveName(a); if (!ip) return notFound(a); o.target = ip; }],
          ["Repeat count [5]: ", a => { if (a) { if (!/^\d+$/.test(a) || +a < 1) return "% A decimal number between 1 and 2147483647.\n"; o.count = Math.min(+a, 100000); } }],
          ["Datagram size [100]: ", a => { if (a) { if (!/^\d+$/.test(a) || +a < 36 || +a > 18024) return "% A decimal number between 36 and 18024.\n"; o.size = +a; } }],
          ["Timeout in seconds [2]: ", a => { if (a && /^\d+$/.test(a)) o.timeout = +a; }],
          ["Extended commands [n]: ", a => (/^y/i.test(a) ? { more: ext } : undefined)],
          ["Sweep range of sizes [n]: ", () => {}]]));
      }
      const ip = resolveName(target);
      if (!ip) return done(notFound(target));
      const o = { count: 5, size: 100, timeout: 2, src: "" };
      for (let k = 2; k < toks.length; k++) {
        const w = toks[k].toLowerCase();
        if ("repeat".startsWith(w) && w.length > 1) { o.count = Math.min(needNum(toks, k + 1, 1, 2147483647), 100000); k++; }
        else if ("size".startsWith(w) && w.length > 1) { o.size = needNum(toks, k + 1, 36, 18024); k++; }
        else if ("source".startsWith(w) && w.length > 1) { const a = need(toks, k + 1); const n = canonIf(a + (toks[k + 2] && /^[\d/.]+$/.test(toks[k + 2]) ? toks[k + 2] : "")); const i = n && iface(d, n); if (i && i.ip) o.src = i.ip; else if (isIP(a)) o.src = a; else throw new CliErr("invalid", k + 1); k += toks[k + 2] && /^[\d/.]+$/.test(toks[k + 2]) ? 2 : 1; }
        else if ("timeout".startsWith(w) && w.length > 1) { o.timeout = needNum(toks, k + 1, 0, 3600); k++; }
        else throw new CliErr("invalid", k);
      }
      const r = runPing(ip, o);
      return typeof r === "string" ? done(r) : r;
    }
    function runPing(ip, o) {
      let line = "", ok = 0, steps = null, times = [], last = null;
      const pid = (rt(net).pingId = (rt(net).pingId || 0) + 1);
      for (let k = 0; k < o.count; k++) {
        // after the first two, every echo goes the same way: reuse the result
        const r = k < 2 ? NC.ping(net, d.id, ip, o.src ? { src: o.src, id: pid } : { id: pid }) : last;
        last = r;
        if (!steps) steps = r.steps;
        const firstArp = k === 0 && r.steps.some(s => s.hops.some(h => h.kind === "arp")) && r.ok;
        if (r.ok && !firstArp) { line += "!"; ok++; times.push(rttFrom(r.steps)); }
        else if (r.ok) line += ".";
        else if (r.err && (r.err.type === "unreach" || r.err.type === "admin")) line += "U";
        else line += ".";
        if ((k + 1) % 70 === 0 && k + 1 < o.count) line += "\n";
      }
      const out = `Type escape sequence to abort.\nSending ${o.count}, ${o.size}-byte ICMP Echos to ${ip}, timeout is ${o.timeout} seconds:\n${o.src ? "Packet sent with a source address of " + o.src + "\n" : ""}${line}\nSuccess rate is ${Math.floor(ok * 100 / o.count)} percent (${ok}/${o.count})` + (ok ? `, round-trip min/avg/max = ${Math.min(...times)}/${Math.round(times.reduce((a, b) => a + b, 0) / ok)}/${Math.max(...times) + 1} ms\n` : "\n");
      return done(out, { steps });
    }
    function traceCmd(toks) {
      const t = need(toks, 1), ip = resolveName(t);
      if (!ip) return done(notFound(t));
      const r = NC.trace(net, d.id, ip);
      let out = `Type escape sequence to abort.\nTracing the route to ${nameOf(ip) ? nameOf(ip) + " (" + ip + ")" : ip}\n\n`;
      r.hops.forEach(h => { const nmh = h.ok && nameOf(h.ip) ? nameOf(h.ip) + " (" + h.ip + ")" : h.ip; out += `  ${String(h.n).padStart(2)} ${h.ok ? nmh + (h.unreach ? " !H  !H  !H" : " " + h.n * 4 + " msec " + h.n * 4 + " msec " + (h.n * 4 + 1) + " msec") : "  *    *    *"}\n`; });
      return done(out, { steps: r.steps });
    }

    function copyCmd(toks) {
      const a = kw(toks, 1, ["running-config", "startup-config", "flash:", "tftp:"]);
      const b = kw(toks, 2, ["running-config", "startup-config", "flash:", "tftp:"], true);
      if (a === "running-config" && b === "startup-config") { S.ask = { q: "Destination filename [startup-config]? ", fn: () => save() }; return done(""); }
      if (a === "startup-config" && b === "running-config") { if (d.startup) { restore(d, Object.assign(NC.snapshot(d), d.startup)); NC.touch(net); } return done(`Destination filename [running-config]? \n${JSON.stringify(d.startup || {}).length} bytes copied in 0.416 secs\n`, { changed: true }); }
      if (a === "flash:" && b === "tftp:") {
        S.ask = { q: "Source filename []? ", fn: src => {
          const f = (d.flash || []).find(x => x.name === src.trim());
          S.ask = { q: "Address or name of remote host []? ", fn: hostIp => {
            S.ask = { q: `Destination filename [${src.trim()}]? `, fn: dst => {
              const name = dst.trim() || src.trim();
              if (!f) return done(`%Error opening flash:${src.trim()} (No such file or directory)\n`);
              if (!isIP(hostIp.trim())) return done("%Error parsing filename (Bad IP address)\n");
              const r = NC.service(net, d.id, hostIp.trim(), "udp", 69);
              if (!r.ok) return done(`Writing ${name}....\n%Error opening tftp://${hostIp.trim()}/${name} (Timed out)\n`, { steps: r.steps });
              const srv = dev(net, r.at); const files = srv.svc.tftp.files; const old = files.findIndex(x => x.name === name); if (old >= 0) files.splice(old, 1); files.push({ name, size: f.size });
              return done(`Writing ${name}...!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!\n[OK - ${f.size} bytes]\n\n${f.size} bytes copied in 3.124 secs (${Math.round(f.size / 3.124)} bytes/sec)\n`, { steps: r.steps, changed: true });
            } }; return "";
          } }; return "";
        } };
        return done("");
      }
      if (a === "tftp:" && b === "flash:") {
        S.ask = { q: "Address or name of remote host []? ", fn: hostIp => { S.ask = { q: "Source filename []? ", fn: src => { S.ask = { q: `Destination filename [${src.trim()}]? `, fn: dst => {
          const r = NC.service(net, d.id, hostIp.trim(), "udp", 69);
          if (!r.ok) return done(`Accessing tftp://${hostIp.trim()}/${src.trim()}...\n%Error opening tftp://${hostIp.trim()}/${src.trim()} (Timed out)\n`, { steps: r.steps });
          const srv = dev(net, r.at), f = srv.svc.tftp.files.find(x => x.name === src.trim());
          if (!f) return done(`Accessing tftp://${hostIp.trim()}/${src.trim()}...\n%Error opening tftp://${hostIp.trim()}/${src.trim()} (No such file or directory)\n`, { steps: r.steps });
          d.flash = d.flash || []; d.flash.push({ name: dst.trim() || f.name, size: f.size });
          return done(`Accessing tftp://${hostIp.trim()}/${src.trim()}...\nLoading ${src.trim()} from ${hostIp.trim()}: !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!\n[OK - ${f.size} bytes]\n\n${f.size} bytes copied in 4.2 secs\n`, { steps: r.steps, changed: true });
        } }; return ""; } }; return ""; } };
        return done("");
      }
      if (a === "running-config" && b === "tftp:") return done("Address or name of remote host []? \nThis lab copies the IOS image with: copy flash: tftp:\n");
      throw new CliErr("invalid", 2);
    }
    function deleteCmd(toks) {
      const arg = toks.slice(1).join(" ");
      const m = arg.match(/^flash:\/?(.*)$/i);
      const start = name => {
        S.ask = { q: `Delete filename [${name}]? `, fn: a => { const fn = (a.trim() || name).replace(/^flash:\/?/i, ""); S.ask = { q: `Delete flash:/${fn}? [confirm]`, fn: c => { if (/^n/i.test(c)) return ""; const k = (d.flash || []).findIndex(f => f.name === fn); if (k < 0) return `%Error deleting flash:/${fn} (No such file or directory)\n`; d.flash.splice(k, 1); return done("", { changed: true }); } }; return ""; } };
        return done("");
      };
      if (m) return start(m[1] || "");
      return start(arg);
    }
    function reloadCmd() {
      const go = () => {
        let out = "%SYS-5-RELOAD: Reload requested by console. Reload Reason: Reload Command.\n";
        if (d.startup) restore(d, d.startup); else restore(d, NC.factory(d));
        (d.ospf || []).forEach(p => delete p.ridEff);
        rt(net).arp[d.id] = {}; NC.natTable(net, d).length = 0; NC.natFlows(net, d).length = 0;
        if (d.type === "router") d.dialog = !d.startup;
        const img = imageOf(d);
        S.mode = "user";
        if (d.type === "router" && !img) { d.boot = "rommon"; d.romvars = {}; NC.touch(net); return done(out + "\nSystem Bootstrap, Version 12.1(3r)T2, RELEASE SOFTWARE (fc1)\nCopyright (c) 2000 by cisco Systems, Inc.\n\nboot of \"flash:\" using boot helper \"flash:\" failed\nerror returned: File not found -- Boot from flash failed\nloadprog: error - Invalid image for platform\ne_machine = 0, cpu_type = 0, magic = 0x0\nProbable target: flash:\n\nNo valid IOS image found. The router stays in ROM monitor mode.\n\n", { changed: true }); }
        NC.touch(net);
        if (d.type === "router" && d.dialog) S.ask = iosTerm(net, d).S.ask;
        return done(out + bootText(img) + (d.type === "router" && d.dialog ? "\n         --- System Configuration Dialog ---\n\n" : "\nPress RETURN to get started!\n\n"), { changed: true });
      };
      const confirm = () => { S.ask = { q: "Proceed with reload? [confirm]", fn: a => /^n/i.test(a) ? "" : go() }; return ""; };
      if (NC.unsaved(d)) { S.ask = { q: "System configuration has been modified. Save? [yes/no]: ", fn: a => { if (/^y/i.test(a)) { save(); return "Building configuration...\n[OK]\n" + confirm(); } return confirm(); } }; return done(""); }
      confirm(); return done("");
    }
    function bootText(img) {
      img = img || imageOf(d);
      return `\nSystem Bootstrap, Version 12.1(3r)T2, RELEASE SOFTWARE (fc1)\nCopyright (c) 2000 by cisco Systems, Inc.\n\nReadonly ROMMON initialized\n\nSelf decompressing the image :\n##########################################################################[OK]\n\n${showVersion(d).split("\n").slice(0, 3).join("\n")}\n\n${d.ifs.filter(i => !i.parent).length} interfaces\n`;
    }
    function romBanner() { return "\nSystem Bootstrap, Version 12.1(3r)T2, RELEASE SOFTWARE (fc1)\nNo valid IOS image found in flash.\nUse tftpdnld to load an image over the network (set IP_ADDRESS, IP_SUBNET_MASK, DEFAULT_GATEWAY, TFTP_SERVER and TFTP_FILE first).\n\n"; }

    function rommon(line) {
      const raw = line.trim(); S.rom++;
      if (!raw) return done("");
      d.romvars = d.romvars || {};
      const m = raw.match(/^([A-Z_]+)\s*=\s*(\S*)$/i);
      if (m) {
        const k = m[1].toUpperCase();
        if (!["IP_ADDRESS", "IP_SUBNET_MASK", "DEFAULT_GATEWAY", "TFTP_SERVER", "TFTP_FILE"].includes(k)) return done(`monitor: command "${m[1]}" not found\n`);
        d.romvars[k] = m[2]; return done("");
      }
      const w = raw.split(/\s+/)[0].toLowerCase();
      if (w === "set") return done(Object.entries(d.romvars).map(([k, v]) => k + "=" + v).join("\n") + "\n");
      if (w === "dir") return done("         File size           Checksum   File name\n" + (d.flash || []).map(f => `   ${String(f.size).padStart(8)} bytes (0x${f.size.toString(16)})   0x1c1d    ${f.name}`).join("\n") + "\n");
      if (w === "reset" || w === "boot" || w === "i") {
        const img = imageOf(d);
        if (!img) return done("\nSystem Bootstrap, Version 12.1(3r)T2, RELEASE SOFTWARE (fc1)\n\nboot of \"flash:\" failed: no valid image. Still in ROM monitor.\n\n");
        d.boot = undefined; S.mode = "user"; S.rom = 1; NC.touch(net);
        if (d.startup) restore(d, d.startup);
        d.dialog = !d.startup;
        if (d.dialog) S.ask = iosTerm(net, d).S.ask;
        return done(bootText(img) + (d.dialog ? "\n         --- System Configuration Dialog ---\n\n" : "\nPress RETURN to get started!\n\n"), { changed: true });
      }
      if (w === "tftpdnld") {
        const v = d.romvars, miss = ["IP_ADDRESS", "IP_SUBNET_MASK", "DEFAULT_GATEWAY", "TFTP_SERVER", "TFTP_FILE"].filter(k => !v[k]);
        if (miss.length) return done(`Missing or illegal ip address for variable ${miss[0]}\nIllegal IP address.\n\nusage: tftpdnld [-hr]\n  Use this command for disaster recovery only to recover an image via TFTP.\n  Monitor variables are used to set up parameters for the transfer.\n  (Syntax: "VARIABLE_NAME=value" and use "set" to show current variables.)\n  "ctrl-c" or "break" stops the transfer before flash erase begins.\n\n  The following variables are REQUIRED to be set for tftpdnld:\n            IP_ADDRESS: The IP address for this unit\n        IP_SUBNET_MASK: The subnet mask for this unit\n       DEFAULT_GATEWAY: The default gateway for this unit\n           TFTP_SERVER: The IP address of the server to fetch from\n             TFTP_FILE: The filename to fetch\n`);
        let out = `\n          IP_ADDRESS: ${v.IP_ADDRESS}\n      IP_SUBNET_MASK: ${v.IP_SUBNET_MASK}\n     DEFAULT_GATEWAY: ${v.DEFAULT_GATEWAY}\n         TFTP_SERVER: ${v.TFTP_SERVER}\n           TFTP_FILE: ${v.TFTP_FILE}\nInvoke this command for disaster recovery only.\nWARNING: all existing data in all partitions on flash will be lost!\n`;
        S.ask = { q: "Do you wish to continue? y/n:  [n]:  ", fn: a => {
          if (!/^y/i.test(a)) return done("");
          const r = romFetch(v);
          if (!r.ok) return done(`\nReceiving ${v.TFTP_FILE} from ${v.TFTP_SERVER} \n${r.why}\nrommon ${S.rom} > `.replace(/rommon \d+ > $/, ""), { steps: r.steps });
          d.flash = [{ name: v.TFTP_FILE, size: r.size }];
          return done(`\nReceiving ${v.TFTP_FILE} from ${v.TFTP_SERVER} !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!\nFile reception completed.\nCopying file ${v.TFTP_FILE} to flash.\nErasing flash at 0x60000000\nprogram flash location 0x60000000\n[OK - ${r.size} bytes]\nType "reset" to boot the new image.\n`, { steps: r.steps, changed: true });
        } };
        return done(out);
      }
      return done(`monitor: command "${w}" not found\n`);
    }
    function romFetch(v) {
      const eth = d.ifs.find(i => !i.parent && !i.n.startsWith("Serial"));
      const keep = { boot: d.boot, shut: eth.shut, ip: eth.ip, mask: eth.mask };
      d.boot = undefined; eth.shut = false; eth.ip = v.IP_ADDRESS; eth.mask = v.IP_SUBNET_MASK; NC.touch(net);
      try {
        const steps = [];
        if (!isIP(v.IP_ADDRESS) || !isMask(v.IP_SUBNET_MASK)) return { ok: false, why: "Illegal IP address.", steps };
        const fl = NC.l2Flood(net, d, eth.n);
        const ep = fl.eps.find(e => { const E = dev(net, e.dev); return isHost(E) && E.ifs[0].ip === v.TFTP_SERVER; });
        if (!ep) { steps.push({ hops: fl.tree.map(h => Object.assign({ kind: "arp" }, h)), note: "ROMmon asks for " + v.TFTP_SERVER + " on " + shortIf(eth.n) + " but nobody answers.", dev: d.id, fail: true }); return { ok: false, why: "Timed out: no reply from the TFTP server on " + eth.n + ".", steps }; }
        const S2 = dev(net, ep.dev);
        steps.push({ hops: ep.path.map(h => Object.assign({ kind: "data" }, h)), note: `ROMmon asks ${S2.name} for ${v.TFTP_FILE} by TFTP.`, dev: d.id });
        if (S2.type !== "server" || !S2.svc.tftp.on) return { ok: false, why: "Timed out: TFTP service is not running on " + v.TFTP_SERVER + ".", steps };
        const f = S2.svc.tftp.files.find(x => x.name === v.TFTP_FILE);
        if (!f) return { ok: false, why: `File not found: ${v.TFTP_FILE}`, steps };
        steps.push({ hops: ep.path.slice().reverse().map(h => ({ from: h.to, to: h.from, link: h.link, kind: "reply" })), note: `${S2.name} sends ${f.name} (${f.size} bytes) back to the router.`, dev: S2.id });
        return { ok: true, size: f.size, steps };
      } finally { d.boot = keep.boot; eth.shut = keep.shut; eth.ip = keep.ip; eth.mask = keep.mask; NC.touch(net); }
    }

    /* global configuration */
    const CONF_R = ["hostname", "interface", "ip", "router", "no", "access-list", "line", "enable", "end", "exit", "banner", "service", "do", "username", "cdp", "spanning-tree"];
    const CONF_S = ["hostname", "interface", "vlan", "no", "spanning-tree", "line", "enable", "end", "exit", "banner", "service", "ip", "do", "username", "cdp", "vtp"];
    function config(toks) {
      const R = d.type === "router";
      let c = kw(toks, 0, R ? CONF_R : CONF_S), neg = false;
      if (c === "no") { neg = true; toks = toks.slice(1); c = kw(toks, 0, (R ? CONF_R : CONF_S).filter(x => x !== "no")); }
      const changed = (o) => { NC.touch(net); return done(o || "", { changed: true }); };
      switch (c) {
        case "end": S.mode = "exec"; return done("%SYS-5-CONFIG_I: Configured from console by console\n");
        case "exit": S.mode = "exec"; return done("");
        case "hostname": { if (neg) { d.hostname = R ? "Router" : "Switch"; return changed(); } const h = need(toks, 1); if (!/^[A-Za-z][\w-]*$/.test(h)) throw new CliErr("invalid", 1); d.hostname = h; return changed(); }
        case "service": case "cdp": return done("");
        case "username": { if (!R) return done(""); const name = need(toks, 1); d.users = (d.users || []).filter(u => u.name !== name); if (neg) return changed(); const k = toks.findIndex((x, j) => j > 1 && /^(secret|password)$/i.test(x)); const pk = toks.findIndex((x, j) => j > 1 && /^privilege$/i.test(x)); const pass = k > 0 ? toks.slice(k + 1).filter(x => !/^[05]$/.test(x)).join(" ") : ""; d.users.push({ name, priv: pk > 0 ? +toks[pk + 1] : 1, pass }); return changed(); }
        case "vtp": {
          if (R) throw new CliErr("invalid", 0);
          const w = kw(toks, 1, ["mode", "domain", "password", "version"]); d.vtp = d.vtp || { mode: "server", domain: "" };
          if (w === "mode") { const m = kw(toks, 2, ["server", "client", "transparent"]); if (d.vtp.mode === m) return done(`Device mode already VTP ${m.toUpperCase()}.\n`); d.vtp.mode = m; return changed(`Setting device to VTP ${m.toUpperCase()} mode.\n`); }
          if (w === "domain") { const n = need(toks, 2); const was = d.vtp.domain || "NULL"; d.vtp.domain = n; return changed(`Changing VTP domain name from ${was} to ${n}\n`); }
          if (w === "password") { if (neg) { delete d.vtp.pass; return changed("Clearing device VLAN database password.\n"); } d.vtp.pass = need(toks, 2); return changed(`Setting device VLAN database password to ${d.vtp.pass}\n`); }
          return done("");
        }
        case "banner": { const txt = toks.slice(2).join(" ").replace(/^[#^]|[#^]$/g, ""); d.banner = neg ? "" : txt; return changed(); }
        case "enable": { const t = kw(toks, 1, ["secret", "password"]); const v = toks.slice(2).filter(x => !/^[05]$/.test(x)).join(" "); if (t === "secret") d.secret = neg ? "" : v; else d.enpass = neg ? "" : v; return changed(); }
        case "interface": {
          if (neg) { const n = canonIf(toks.slice(1).join("")); const i = iface(d, n); if (i && (i.lo || i.parent)) { d.ifs = d.ifs.filter(x => x !== i && x.parent !== n); return changed(); } if (!i) throw new CliErr("invalid", 1); return done("% Physical interfaces cannot be deleted\n"); }
          return enterIf(toks.slice(1));
        }
        case "line": { const t = kw(toks, 1, ["console", "vty", "aux"]); S.mode = "line"; S.ctx = t; return done(""); }
        case "spanning-tree": {
          const t = kw(toks, 1, ["mode", "vlan", "portfast"]);
          if (t === "mode") { const m = kw(toks, 2, ["pvst", "rapid-pvst", "mst"]); const before = NC.cache(net).stp; d.stpMode = neg ? "pvst" : (m === "mst" ? "pvst" : m); NC.touch(net); return done("", { changed: true, stpBefore: before }); }
          if (t === "vlan") {
            const vs = parseList(need(toks, 2)); const what = kw(toks, 3, ["priority", "root"]);
            d.stpPrio = d.stpPrio || {};
            const before = NC.cache(net).stp;
            vs.forEach(v => {
              if (neg) { delete d.stpPrio[v]; return; }
              if (what === "priority") { const p = needNum(toks, 4, 0, 61440); if (p % 4096) throw new CliErr("invalid", 4); d.stpPrio[v] = p; }
              else { const pr = kw(toks, 4, ["primary", "secondary"]); if (pr === "secondary") d.stpPrio[v] = 28672; else { const st = NC.cache(net).stp[v]; let lo = 32768; if (st) Object.entries(st.bid).forEach(([id, b]) => { if (id !== d.id) lo = Math.min(lo, b[0] - v); }); d.stpPrio[v] = lo > 24576 ? 24576 : Math.max(0, lo - 4096); } }
            });
            NC.touch(net); return done("", { changed: true, stpBefore: before });
          }
          return done("");
        }
        case "vlan": {
          if (R) throw new CliErr("invalid", 0);
          const vs = parseList(need(toks, 1));
          if (d.vtp && d.vtp.mode === "client" && d.vtp.domain) return done("VTP VLAN configuration not allowed when device is in CLIENT mode.\n");
          if (neg) { vs.forEach(v => { if (v !== 1) delete d.vlans[v]; }); return changed(); }
          vs.forEach(v => { if (v < 1 || v > 4094) throw new CliErr("invalid", 1); if (d.vlans[v] === undefined) d.vlans[v] = "VLAN" + String(v).padStart(4, "0"); });
          S.mode = "vlan"; S.ctx = vs; NC.touch(net); return done("", { changed: true });
        }
        case "access-list": return numberedAcl(toks, neg);
        case "router": {
          const p = kw(toks, 1, ["rip", "ospf", "eigrp"]);
          if (p === "rip") { if (neg) { d.rip = null; return changed(); } d.rip = d.rip || { ver: 0, nets: [], auto: true, passive: [] }; S.mode = "router"; S.ctx = { p: "rip" }; return changed(); }
          if (p === "ospf") { const id = needNum(toks, 2, 1, 65535); if (neg) { d.ospf = d.ospf.filter(x => x.pid !== id); return changed(); } if (!d.ospf.find(x => x.pid === id)) d.ospf.push({ pid: id, nets: [], passive: [] }); S.mode = "router"; S.ctx = { p: "ospf", id }; return changed(); }
          if (p === "eigrp") { const id = needNum(toks, 2, 1, 65535); if (neg) { d.eigrp = d.eigrp.filter(x => x.as !== id); return changed(); } if (!d.eigrp.find(x => x.as === id)) d.eigrp.push({ as: id, nets: [], auto: true, passive: [] }); S.mode = "router"; S.ctx = { p: "eigrp", id }; return changed(); }
          break;
        }
        case "ip": return ipGlobal(toks, neg);
      }
      return done("");
    }
    function parseList(s) { const out = []; String(s).split(",").forEach(p => { const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) throw new CliErr("invalid", 1); for (let v = +m[1]; v <= +(m[2] || m[1]); v++) out.push(v); }); return out; }
    function enterIf(t) {
      if (!t.length) throw new CliErr("incomplete");
      if (/^range$/i.test(t[0])) {
        const spec = t.slice(1).join("").replace(/\s+/g, "");
        const list = [];
        spec.split(",").forEach(part => { const m = part.match(/^([a-z]+[\d/]*\/)(\d+)-(\d+)$/i) || part.match(/^([a-z]+[\d/]*\/)(\d+)$/i); if (!m) throw new CliErr("invalid", 1); for (let k = +m[2]; k <= +(m[3] || m[2]); k++) { const n = canonIf(m[1] + k); if (!iface(d, n)) throw new CliErr("invalid", 1); list.push(n); } });
        S.mode = "if-range"; S.ctx = list; return done("");
      }
      const p2p = /^point-to-point$/i.test(t[t.length - 1]) || /^multipoint$/i.test(t[t.length - 1]);
      const name = canonIf(t.slice(0, p2p ? -1 : undefined).join(""));
      if (!name) throw new CliErr("invalid", 1);
      if (/^Loopback\d+$/.test(name)) {
        if (d.type !== "router") throw new CliErr("invalid", 1);
        let lo = iface(d, name), out = "";
        if (!lo) { lo = { n: name, ip: "", mask: "", shut: false, lo: true }; d.ifs.push(lo); NC.touch(net); out = `\n%LINK-5-CHANGED: Interface ${name}, changed state to up\n\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to up\n`; }
        S.mode = "if"; S.ctx = [name]; return done(out, { changed: !!out });
      }
      if (/^Vlan\d+$/.test(name) && d.type === "switch") {
        const v = +name.slice(4); if (v < 1 || v > 4094) throw new CliErr("invalid", 1);
        const sv = NC.sviOf(d); let out = "";
        if ((sv.vlan || 1) !== v && !sv.ip) { sv.vlan = v; if (v !== 1) sv.shut = false; NC.sviOf(d); NC.touch(net); out = v !== 1 ? `\n%LINK-5-CHANGED: Interface ${name}, changed state to up\n` : ""; }
        S.mode = "if"; S.ctx = [name]; return done(out, { changed: !!out });
      }
      const m = name.match(/^(.+)\.(\d+)$/);
      if (m) {
        if (d.type !== "router") throw new CliErr("invalid", 1);
        const par = iface(d, m[1]);
        if (!par) throw new CliErr("invalid", 1);
        let sub = iface(d, name);
        if (!sub) { sub = { n: name, parent: m[1], ip: "", mask: "", shut: false }; if (p2p) sub.p2p = true; const at = d.ifs.indexOf(par) + 1 + d.ifs.filter(i => i.parent === m[1]).length; d.ifs.splice(at, 0, sub); NC.touch(net); }
        S.mode = "subif"; S.ctx = [name];
        return done(sub.created ? "" : `%LINK-5-CHANGED: Interface ${name}, changed state to up\n`.replace(/.*/s, ""), { changed: true });
      }
      if (!iface(d, name)) throw new CliErr("invalid", 1);
      S.mode = "if"; S.ctx = [name]; return done("");
    }
    function ipGlobal(toks, neg) {
      const R = d.type === "router";
      const t = kw(toks, 1, R ? ["route", "dhcp", "access-list", "nat", "domain-lookup", "routing", "classless", "domain-name", "host", "name-server", "default-gateway", "http"] : ["default-gateway", "domain-lookup", "domain-name", "routing"]);
      const changed = o => { NC.touch(net); return done(o || "", { changed: true }); };
      if (t === "domain-lookup") { d.nolookup = neg; return changed(); }
      if (t === "default-gateway" && !R) { if (neg) delete d.svigw; else d.svigw = needIP(toks, 2); return changed(); }
      if (t === "host" && R) { const h = need(toks, 2); if (neg) { if (d.hosts) delete d.hosts[h]; return changed(); } const ips = toks.slice(3).filter(x => !/^\d+$/.test(x)); if (!ips.length || !ips.every(isIP)) throw new CliErr(ips.length ? "invalid" : "incomplete", 3); d.hosts = d.hosts || {}; d.hosts[h] = ips; return changed(); }
      if (t === "http" && R) { const w = kw(toks, 2, ["server", "authentication", "secure-server"]); if (w === "server") { if (neg) delete d.http; else d.http = d.http || {}; } if (w === "authentication") { kw(toks, 3, ["local", "enable"]); d.http = d.http || {}; if (neg) delete d.http.auth; else d.http.auth = "local"; } return changed(); }
      if (["routing", "classless", "domain-name", "host", "name-server", "default-gateway"].includes(t)) return done("");
      if (t === "route") {
        const a = needIP(toks, 2), m = needIP(toks, 3); if (!isMask(m)) throw new CliErr("invalid", 3);
        let nh = "", ifn = "", k = 4;
        if (isIP(toks[4] || "")) { nh = toks[4]; k = 5; } else { ifn = canonIf(need(toks, 4) + (toks[5] && /^[\d/.]+$/.test(toks[5]) ? toks[5] : "")); if (!ifn || !iface(d, ifn)) throw new CliErr("invalid", 4); k = toks[5] && /^[\d/.]+$/.test(toks[5]) ? 6 : 5; if (isIP(toks[k] || "")) { nh = toks[k]; k++; } }
        const ad = toks[k] && /^\d+$/.test(toks[k]) ? +toks[k] : 0;
        const key = r => r.net === a && r.mask === m && (neg && !nh && !ifn ? true : r.nh === nh && (r.ifn || "") === ifn);
        if (neg) { const before = d.routes.length; d.routes = d.routes.filter(r => !key(r)); if (d.routes.length === before) return done("%No matching route to delete\n"); return changed(); }
        if (netOf(a, m) !== ip2n(a)) return done("%Inconsistent address and mask\n");
        if (!d.routes.some(key)) d.routes.push({ net: a, mask: m, nh, ifn, ad });
        return changed();
      }
      if (t === "dhcp") {
        const s = kw(toks, 2, ["pool", "excluded-address"]);
        if (s === "excluded-address") { const a = needIP(toks, 3), b = toks[4] ? needIP(toks, 4) : a; if (neg) d.excl = d.excl.filter(x => !(x[0] === a && (x[1] || x[0]) === b)); else d.excl.push([a, b]); return changed(); }
        const name = need(toks, 3);
        if (neg) { d.pools = d.pools.filter(p => p.name !== name); return changed(); }
        if (!d.pools.find(p => p.name === name)) d.pools.push({ name, net: "", mask: "", gw: "", dns: "" });
        S.mode = "dhcp"; S.ctx = name; return changed();
      }
      if (t === "access-list") {
        const ty = kw(toks, 2, ["standard", "extended"]), name = need(toks, 3);
        if (neg) { delete d.acls[name]; return changed(); }
        if (!d.acls[name]) d.acls[name] = { type: ty === "standard" ? "std" : "ext", rules: [] };
        S.mode = ty === "standard" ? "std" : "ext"; S.ctx = name; return changed();
      }
      if (t === "nat") {
        const s = kw(toks, 2, ["pool", "inside"]);
        if (s === "pool") {
          const name = need(toks, 3);
          if (neg) { d.nat.pools = d.nat.pools.filter(p => p.name !== name); return changed(); }
          const a = needIP(toks, 4), b = needIP(toks, 5); let mask;
          const w = kw(toks, 6, ["netmask", "prefix-length"]);
          if (w === "netmask") mask = needIP(toks, 7); else mask = n2ip(lenMask(needNum(toks, 7, 1, 32)));
          d.nat.pools = d.nat.pools.filter(p => p.name !== name); d.nat.pools.push({ name, start: a, end: b, mask }); return changed();
        }
        kw(toks, 3, ["source"]);
        const k2 = kw(toks, 4, ["list", "static"]);
        if (k2 === "static") { const l = needIP(toks, 5), g = needIP(toks, 6); if (neg && NC.natFlows(net, d).some(f => f.il === l && f.ig === g)) { S.ask = { q: "Static entry in use, do you want to delete child entries? [no]: ", fn: ans => { if (!/^y/i.test(ans)) return ""; const F = NC.natFlows(net, d); for (let k = F.length - 1; k >= 0; k--) if (F[k].il === l && F[k].ig === g) F.splice(k, 1); d.nat.statics = d.nat.statics.filter(x => x.local !== l); NC.touch(net); return ""; } }; return done(""); } d.nat.statics = d.nat.statics.filter(x => x.local !== l); if (!neg) d.nat.statics.push({ local: l, global: g }); return changed(); }
        const acl = need(toks, 5), w = kw(toks, 6, ["pool", "interface"]);
        const rule = { acl, over: /^o/i.test(toks[toks.length - 1] || "") };
        if (w === "pool") rule.pool = need(toks, 7); else { rule.ifn = canonIf(need(toks, 7) + (toks[8] && /^[\d/.]+$/.test(toks[8]) ? toks[8] : "")); rule.over = true; }
        d.nat.dyn = d.nat.dyn.filter(x => x.acl !== acl);
        if (!neg) d.nat.dyn.push(rule);
        return changed();
      }
      return done("");
    }
    // access-list N permit|deny ...
    function parseAddr(toks, i) {
      const t = (toks[i] || "").toLowerCase();
      if (!t) throw new CliErr("incomplete");
      if (t === "any") return { ip: "0.0.0.0", w: "255.255.255.255", n: 1 };
      if (t === "host") return { ip: needIP(toks, i + 1), w: "0.0.0.0", n: 2 };
      if (!isIP(toks[i])) throw new CliErr("invalid", i);
      if (toks[i + 1] && isIP(toks[i + 1])) return { ip: toks[i], w: toks[i + 1], n: 2 };
      return { ip: toks[i], w: "0.0.0.0", n: 1 };
    }
    const portVal = (toks, i) => { const v = need(toks, i).toLowerCase(); if (/^\d+$/.test(v)) return +v; if (NC.PORTS[v]) return NC.PORTS[v]; throw new CliErr("invalid", i); };
    function parseRule(toks, i, std) {
      const act = kw(toks, i, ["permit", "deny", "remark"]);
      if (act === "remark") return { remark: toks.slice(i + 1).join(" ") };
      if (toks.length > i + 2 && /^log(-input)?$/i.test(toks[toks.length - 1])) { const r = parseRule(toks.slice(0, -1), i, std); r.log = true; return r; }
      if (std) { const a = parseAddr(toks, i + 1); return { act, src: a.ip, swild: a.w }; }
      const proto = kw(toks, i + 1, ["ip", "tcp", "udp", "icmp"]);
      let k = i + 2;
      const s = parseAddr(toks, k); k += s.n;
      const r = { act, proto, src: s.ip, swild: s.w };
      if ((proto === "tcp" || proto === "udp") && /^(eq|neq|lt|gt)$/i.test(toks[k] || "")) { r.sop = toks[k].toLowerCase(); r.sport = portVal(toks, k + 1); k += 2; }
      const t = parseAddr(toks, k); k += t.n;
      r.dst = t.ip; r.dwild = t.w;
      if ((proto === "tcp" || proto === "udp") && /^(eq|neq|lt|gt)$/i.test(toks[k] || "")) { r.op = toks[k].toLowerCase(); r.port = portVal(toks, k + 1); k += 2; }
      if (proto === "icmp" && toks[k]) { const ty = kw(toks, k, ["echo", "echo-reply", "unreachable", "time-exceeded"]); r.icmp = ty; k++; }
      return r;
    }
    function numberedAcl(toks, neg) {
      const num = needNum(toks, 1, 1, 2699);
      const std = num < 100 || (num >= 1300 && num <= 1999);
      if (neg) { delete d.acls[num]; NC.touch(net); return done("", { changed: true }); }
      const r = parseRule(toks, 2, std);
      if (!d.acls[num]) d.acls[num] = { type: std ? "std" : "ext", rules: [] };
      d.acls[num].rules.push(r); NC.touch(net);
      return done("", { changed: true });
    }
    function aclCmd(toks, ty) {
      const w = kw(toks, 0, ["permit", "deny", "remark", "exit", "end", "no"]);
      if (w === "exit") { S.mode = "config"; return done(""); }
      if (w === "end") { S.mode = "exec"; return done(""); }
      const a = d.acls[S.ctx];
      if (w === "no") { const r = parseRule(toks, 1, ty === "std"); const k = a.rules.findIndex(x => JSON.stringify(x) === JSON.stringify(r)); if (k >= 0) a.rules.splice(k, 1); NC.touch(net); return done("", { changed: true }); }
      a.rules.push(parseRule(toks, 0, ty === "std")); NC.touch(net); return done("", { changed: true });
    }

    /* interface configuration */
    function ifCmd(toks) {
      const R = d.type === "router";
      const words = R ? ["ip", "shutdown", "no", "clock", "bandwidth", "encapsulation", "frame-relay", "description", "duplex", "speed", "exit", "end", "interface", "mtu", "delay"]
        : ["switchport", "shutdown", "no", "spanning-tree", "description", "duplex", "speed", "exit", "end", "interface", "ip", "channel-group"];
      let c = kw(toks, 0, words), neg = false;
      if (c === "no") { neg = true; toks = toks.slice(1); c = kw(toks, 0, words.filter(w => w !== "no")); }
      if (c === "exit") { S.mode = "config"; return done(""); }
      if (c === "end") { S.mode = "exec"; return done("%SYS-5-CONFIG_I: Configured from console by console\n"); }
      if (c === "interface") return enterIf(toks.slice(1));
      if (d.type === "switch" && /^Vlan/.test(S.ctx[0])) return sviCmd(c, toks, neg);
      let out = "", stpBefore;
      const list = S.ctx.map(n => iface(d, n));
      const prevUp = list.map(i => NC.ifStatus(net, d, i).join("/"));
      if (["shutdown", "switchport"].includes(c) || (c === "spanning-tree")) stpBefore = NC.cache(net).stp;
      for (const i of list) {
        switch (c) {
          case "shutdown": i.shut = !neg; break;
          case "description": i.desc = neg ? "" : toks.slice(1).join(" "); break;
          case "duplex": case "speed": case "mtu": case "delay": case "channel-group": break;
          case "clock": { kw(toks, 1, ["rate"]); if (neg) { delete i.clock; break; } if (!i.n.startsWith("Serial")) throw new CliErr("invalid", 0); const r = needNum(toks, 2, 1200, 8000000); const ok = [1200, 2400, 4800, 9600, 19200, 38400, 56000, 64000, 72000, 125000, 128000, 148000, 250000, 500000, 800000, 1000000, 1300000, 2000000, 4000000]; if (!ok.includes(r)) return done("Unknown clock rate\n"); const pr = NC.peerOf(net, d.id, i.n); if (pr && pr.link.cable === "serial" && (pr.link.dce || pr.link.a[0]) !== d.id) out += "This command applies only to DCE interfaces\n"; i.clock = r; break; }
          case "bandwidth": if (neg) delete i.bw; else i.bw = needNum(toks, 1, 1, 10000000); break;
          case "encapsulation": {
            const e = kw(toks, 1, R ? ["dot1q", "frame-relay", "hdlc", "ppp"] : ["dot1q"]);
            if (e === "dot1q") { if (!i.parent) throw new CliErr("invalid", 1); i.dot1q = neg ? 0 : needNum(toks, 2, 1, 4094); i.native = /^n/i.test(toks[3] || ""); }
            else if (neg) { delete i.enc; delete i.fret; } else { if (!i.n.startsWith("Serial")) throw new CliErr("invalid", 1); i.enc = e === "hdlc" ? undefined : e; if (!i.enc) delete i.enc; if (e === "frame-relay" && /^i/i.test(toks[2] || "")) i.fret = "ietf"; else delete i.fret; }
            break;
          }
          case "frame-relay": {
            const w = kw(toks, 1, ["interface-dlci", "map", "lmi-type", "inverse-arp"]);
            if (w === "interface-dlci") { if (!i.parent) return done("% Use the interface-dlci command on a subinterface; on the physical interface use frame-relay map.\n"); i.dlci = neg ? 0 : needNum(toks, 2, 16, 1007); }
            if (w === "inverse-arp") { if (neg) i.noinarp = true; else delete i.noinarp; }
            if (w === "lmi-type") { if (neg) delete i.lmi; else { i.lmi = kw(toks, 2, ["cisco", "ansi", "q933a"]); if (i.lmi === "cisco") delete i.lmi; } }
            if (w === "map") { kw(toks, 2, ["ip"]); const mip = needIP(toks, 3), dl = needNum(toks, 4, 16, 1007), bc = toks.slice(5).some(x => /^b/i.test(x)); i.frmaps = (i.frmaps || []).filter(m => m.ip !== mip); if (!neg) i.frmaps.push(bc ? { ip: mip, dlci: dl, bc: true } : { ip: mip, dlci: dl }); if (!i.frmaps.length) delete i.frmaps; }
            break;
          }
          case "ip": {
            const a = kw(toks, 1, ["address", "access-group", "nat", "helper-address", "ospf", "route-cache", "summary-address"]);
            if (a === "route-cache" && /^route$/i.test(toks[1])) throw new CliErr("invalid", 1);
            if (a === "summary-address") { kw(toks, 2, ["eigrp"]); const as = needNum(toks, 3, 1, 65535), sn = needIP(toks, 4), sm = needIP(toks, 5); if (!isMask(sm)) throw new CliErr("invalid", 5); i.sum = (i.sum || []).filter(x => !(+x.as === as && x.net === sn && x.mask === sm)); if (!neg) i.sum.push({ as, net: sn, mask: sm }); if (!i.sum.length) delete i.sum; break; }
            if (a === "address") { if (neg) { i.ip = ""; i.mask = ""; break; } if (/^d/i.test(toks[2] || "")) return done("% DHCP client on router interfaces is not part of these labs.\n"); const ip = needIP(toks, 2), m = needIP(toks, 3); if (!isMask(m)) return done("% Bad mask 0x" + ip2n(m).toString(16).toUpperCase() + " for address " + ip + "\n"); const n = ip2n(ip), mm = ip2n(m); if (maskLen(m) < 31 && ((n & ~mm) >>> 0 === 0 || ((n | ~mm) >>> 0) === 0xffffffff)) return done("Bad mask /" + maskLen(m) + " for address " + ip + "\n"); const clash = d.ifs.find(o => o !== i && o.ip && o.mask && netOf(o.ip, o.mask) === netOf(ip, m) && !(o.parent && i.parent && o.parent !== i.parent)); if (clash) return done(`% ${netOf(ip, m) && n2ip(netOf(ip, m))} overlaps with ${clash.n}\n`); i.ip = ip; i.mask = m; break; }
            if (a === "access-group") { const name = need(toks, 2); const dir = kw(toks, 3, ["in", "out"]); if (dir === "in") i.aclIn = neg ? "" : name; else i.aclOut = neg ? "" : name; break; }
            if (a === "nat") { const w = kw(toks, 2, ["inside", "outside"]); i.nat = neg ? "" : w; break; }
            if (a === "helper-address") { i.helper = neg ? "" : needIP(toks, 2); break; }
            if (a === "ospf") { const w = kw(toks, 2, ["cost", "hello-interval", "dead-interval"]); const key = w === "cost" ? "cost" : w === "hello-interval" ? "hello" : "dead"; if (neg) delete i[key]; else i[key] = needNum(toks, 3, 1, 65535); break; }
            break;
          }
          case "switchport": {
            const a = kw(toks, 1, ["mode", "access", "trunk", "nonegotiate", "port-security", "voice"]);
            if (a === "mode") { if (neg) { i.mode = "dynamic"; delete i.dtp; break; } const m = kw(toks, 2, ["access", "trunk", "dynamic"]); i.mode = m; if (m === "dynamic" && kw(toks, 3, ["desirable", "auto"], true) === "desirable") i.dtp = "desirable"; else delete i.dtp; break; }
            if (a === "access") { kw(toks, 2, ["vlan"]); if (neg) { i.vlan = 1; break; } const v = needNum(toks, 3, 1, 4094); if (d.vlans[v] === undefined) { if (d.vtp && d.vtp.mode === "client" && d.vtp.domain) out = `% Access VLAN does not exist. The port stays inactive until VLAN ${v} arrives from the VTP server.\n`; else { d.vlans[v] = "VLAN" + String(v).padStart(4, "0"); out = `% Access VLAN does not exist. Creating vlan ${v}\n`; } } i.vlan = v; break; }
            if (a === "trunk") { const w = kw(toks, 2, ["native", "allowed", "encapsulation"]); if (w === "native") { kw(toks, 3, ["vlan"]); i.native = neg ? 1 : needNum(toks, 4, 1, 4094); } break; }
            break;
          }
          case "spanning-tree": { const w = kw(toks, 1, ["portfast", "cost", "port-priority", "bpduguard"]); if (w === "portfast") { i.portfast = !neg; if (!neg) out = "%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION\n\n%Portfast has been configured on " + i.n + " but will only\n have effect when the interface is in a non-trunking mode.\n"; } break; }
        }
      }
      NC.touch(net);
      list.forEach((i, k) => {
        const now = NC.ifStatus(net, d, i).join("/");
        if (now !== prevUp[k]) {
          const [s, p] = now.split("/");
          if (s === "administratively down") out += `\n%LINK-5-CHANGED: Interface ${i.n}, changed state to administratively down\n`;
          else { out += `\n%LINK-5-CHANGED: Interface ${i.n}, changed state to ${s}\n`; if (p === "up") out += `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${i.n}, changed state to up\n`; }
          if (prevUp[k].endsWith("/up") && p !== "up" && s !== "administratively down") out += `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${i.n}, changed state to down\n`;
          const pr = NC.peerOf(net, d.id, i.parent || i.n);
          if (pr) { const P = dev(net, pr.dev); if (P.type !== "router" || true) peerNotes.push({ dev: P.id, ifn: pr.port }); }
        }
      });
      return done(out, { changed: true, stpBefore });
    }
    const peerNotes = [];
    function sviCmd(c, toks, neg) {
      const sv = NC.sviOf(d), v = +S.ctx[0].slice(4), before = NC.l3Up(net, d, sv.n) ? "up" : "down";
      if (c === "ip" && !/^a/i.test(toks[1] || "")) throw new CliErr("invalid", 0);
      if (c === "ip") { kw(toks, 1, ["address"]); if (neg) { if ((sv.vlan || 1) === v) { sv.ip = ""; sv.mask = ""; } } else { const a = needIP(toks, 2), m = needIP(toks, 3); if ((sv.vlan || 1) !== v) { sv.vlan = v; sv.shut = v === 1 ? sv.shut : false; } sv.ip = a; sv.mask = m; } }
      else if ((sv.vlan || 1) !== v) return done("", { changed: true }); // another VLAN interface: nothing to manage
      if (c === "shutdown") sv.shut = !neg;
      if (c === "description") sv.desc = neg ? "" : toks.slice(1).join(" ");
      NC.sviOf(d); NC.touch(net);
      let out = "";
      if (c === "shutdown") out = neg ? `\n%LINK-5-CHANGED: Interface ${sv.n}, changed state to up\n` : `\n%LINK-5-CHANGED: Interface ${sv.n}, changed state to administratively down\n`;
      const after = NC.l3Up(net, d, sv.n) ? "up" : "down";
      if (after !== before) out += `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${sv.n}, changed state to ${after}\n`;
      return done(out, { changed: true });
    }
    function routerCmd(toks) {
      const ctx = S.ctx, words = ["network", "version", "no", "auto-summary", "passive-interface", "exit", "end", "router-id", "redistribute", "default-information", "auto-cost"];
      let c = kw(toks, 0, words), neg = false;
      if (c === "no") { neg = true; toks = toks.slice(1); c = kw(toks, 0, words.filter(w => w !== "no")); }
      if (c === "exit") { S.mode = "config"; return done(""); }
      if (c === "end") { S.mode = "exec"; return done("%SYS-5-CONFIG_I: Configured from console by console\n"); }
      const P = ctx.p === "rip" ? d.rip : ctx.p === "ospf" ? d.ospf.find(x => x.pid === ctx.id) : d.eigrp.find(x => x.as === ctx.id);
      const changed = o => { NC.touch(net); return done(o || "", { changed: true }); };
      if (c === "version") { if (ctx.p !== "rip") throw new CliErr("invalid", 0); P.ver = neg ? 0 : needNum(toks, 1, 1, 2); return changed(); }
      if (c === "auto-summary") { if (ctx.p === "ospf") throw new CliErr("invalid", 0); P.auto = !neg; return changed(); }
      if (c === "passive-interface") { const n = canonIf(toks.slice(1).join("")); if (!n) throw new CliErr("invalid", 1); P.passive = (P.passive || []).filter(x => x !== n); if (!neg) P.passive.push(n); return changed(); }
      if (c === "router-id") {
        if (ctx.p !== "ospf") throw new CliErr("invalid", 0);
        const before = NC.ospfRid(net, d, P), id = neg ? "" : needIP(toks, 1);
        if (P.nets.length && !P.ridEff) P.ridEff = before;
        P.rid = id; if (!P.rid) delete P.rid;
        if (P.ridEff && P.ridEff === NC.ospfRidLive(net, d, P)) delete P.ridEff;
        return changed(P.ridEff ? "% OSPF: Reload or use \"clear ip ospf process\" command, for this to take effect\n" : "");
      }
      if (c === "auto-cost") { if (ctx.p !== "ospf") throw new CliErr("invalid", 0); kw(toks, 1, ["reference-bandwidth"]); if (neg) delete P.refbw; else P.refbw = needNum(toks, 2, 1, 4294967); return changed("% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.\n"); }
      if (c === "default-information") { if (ctx.p !== "ospf") throw new CliErr("invalid", 0); kw(toks, 1, ["originate"]); P.defOrig = !neg; if (neg) delete P.defOrig; return changed(); }
      if (c === "redistribute") { const w = kw(toks, 1, ["static", "connected", "rip", "ospf", "eigrp"]); if (w !== "static" || ctx.p !== "eigrp") return done("% Only \"redistribute static\" under EIGRP is part of these labs.\n"); P.redist = !neg; if (neg) delete P.redist; return changed(); }
      if (c === "network") {
        const a = needIP(toks, 1);
        if (ctx.p === "rip") { const maj = n2ip(NC.majorNet(ip2n(a))); if (neg) P.nets = P.nets.filter(x => x !== maj); else if (!P.nets.includes(maj)) P.nets.push(maj); return changed(); }
        if (ctx.p === "ospf") {
          const w = needIP(toks, 2); kw(toks, 3, ["area"]); const area = needNum(toks, 4, 0, 4294967295);
          if (neg) { P.nets = P.nets.filter(x => !(x.net === a && x.wild === w)); return changed(); }
          let note = "";
          if (isMask(w) && maskLen(w) > 0 && w !== "255.255.255.255") note = `% Note: ${w} looks like a subnet mask. OSPF wants a wildcard mask here (the inverse, e.g. ${n2ip((~ip2n(w)) >>> 0)}); with this value the network statement will not match the intended interfaces.\n`;
          P.nets.push({ net: a, wild: w, area }); return changed(note);
        }
        const w = toks[2] && isIP(toks[2]) ? toks[2] : "";
        if (neg) { P.nets = P.nets.filter(x => !(x.net === a)); return changed(); }
        P.nets.push(w ? { net: a, wild: w } : { net: n2ip(NC.majorNet(ip2n(a))) }); return changed();
      }
      return done("");
    }
    function dhcpCmd(toks) {
      const words = ["network", "default-router", "dns-server", "exit", "end", "no", "domain-name", "lease", "netbios-name-server"];
      let c = kw(toks, 0, words), neg = false;
      if (c === "no") { neg = true; toks = toks.slice(1); c = kw(toks, 0, words.filter(w => w !== "no")); }
      if (c === "exit") { S.mode = "config"; return done(""); }
      if (c === "end") { S.mode = "exec"; return done(""); }
      const p = d.pools.find(x => x.name === S.ctx);
      if (c === "network") { if (neg) { p.net = ""; p.mask = ""; } else { p.net = needIP(toks, 1); p.mask = toks[2] && toks[2].startsWith("/") ? n2ip(lenMask(+toks[2].slice(1))) : needIP(toks, 2); } }
      if (c === "default-router") p.gw = neg ? "" : needIP(toks, 1);
      if (c === "dns-server") p.dns = neg ? "" : needIP(toks, 1);
      if (c === "domain-name") p.domain = neg ? "" : need(toks, 1);
      if (c === "netbios-name-server") p.wins = neg ? "" : needIP(toks, 1);
      NC.touch(net); return done("", { changed: true });
    }
    function vlanCmd(toks) {
      const c = kw(toks, 0, ["name", "exit", "end", "no", "vlan"]);
      if (c === "exit") { S.mode = "config"; return done(""); }
      if (c === "end") { S.mode = "exec"; return done(""); }
      if (c === "vlan") { S.mode = "config"; return config(toks); }
      if (c === "name") { S.ctx.forEach(v => d.vlans[v] = need(toks, 1)); NC.touch(net); }
      return done("", { changed: true });
    }
    function vlanDb(toks) {
      const c = kw(toks, 0, ["vlan", "exit", "apply", "abort", "no", "show"]);
      if (c === "exit" || c === "apply") { if (c === "exit") S.mode = "exec"; return done("APPLY completed.\n" + (c === "exit" ? "Exiting....\n" : "")); }
      if (c === "abort") { S.mode = "exec"; return done("Aborting....\n"); }
      if (c === "show") return done(showVlan(net, d));
      if (c === "no") { const v = needNum(toks, 2, 2, 4094); delete d.vlans[v]; NC.touch(net); return done(`Deleting VLAN ${v}...\n`, { changed: true }); }
      const v = needNum(toks, 1, 1, 4094); let name = "VLAN" + String(v).padStart(4, "0");
      if (toks[2]) { kw(toks, 2, ["name"]); name = need(toks, 3); }
      const isNew = d.vlans[v] === undefined; d.vlans[v] = name; NC.touch(net);
      return done(isNew ? `VLAN ${v} added:\n    Name: ${name}\n` : `VLAN ${v} modified:\n    Name: ${name}\n`, { changed: true });
    }
    function lineCmd(toks) {
      const words = ["password", "login", "transport", "access-class", "exit", "end", "no", "exec-timeout", "logging", "line"];
      let c = kw(toks, 0, words), neg = false;
      if (c === "no") { neg = true; toks = toks.slice(1); c = kw(toks, 0, words.filter(w => w !== "no")); }
      if (c === "exit") { S.mode = "config"; return done(""); }
      if (c === "end") { S.mode = "exec"; return done(""); }
      if (c === "line") { S.mode = "config"; return config(toks); }
      const L = S.ctx === "vty" ? (d.vty = d.vty || {}) : (d.con = d.con || {});
      if (c === "password") L.pass = neg ? "" : toks.slice(1).join(" ");
      if (c === "login") { if (!neg && !L.pass && !/^local/i.test(toks[1] || "")) { L.login = true; NC.touch(net); return done("% Login disabled on line, until 'password' is set\n", { changed: true }); } L.login = !neg; }
      if (c === "transport") { kw(toks, 1, ["input", "output"]); L.transport = neg ? "all" : kw(toks, 2, ["telnet", "ssh", "all", "none"]); if (toks[3]) L.transport = "all"; }
      if (c === "access-class") { if (S.ctx !== "vty") throw new CliErr("invalid", 0); L.acl = neg ? "" : need(toks, 1); }
      NC.touch(net); return done("", { changed: true });
    }

    /* help and completion */
    function help(prefix) {
      const toks = prefix.trim().split(/\s+/).filter(Boolean);
      const lists = { user: EXEC_USER, exec: EXEC_PRIV, config: d.type === "router" ? CONF_R : CONF_S };
      const base = lists[S.mode] || ({ if: ["ip", "shutdown", "no", "clock", "bandwidth", "encapsulation", "switchport", "spanning-tree", "description", "exit", "end"], subif: ["ip", "encapsulation", "frame-relay", "shutdown", "no", "exit"], router: ["network", "version", "auto-summary", "passive-interface", "no", "exit"], dhcp: ["network", "default-router", "dns-server", "exit"], vlan: ["name", "exit"], vlandb: ["vlan", "exit", "apply", "show"], line: ["password", "login", "transport", "access-class", "exit"], std: ["permit", "deny", "remark", "exit"], ext: ["permit", "deny", "remark", "exit"] })[S.mode] || [];
      if (!toks.length || (toks.length === 1 && !prefix.endsWith(" "))) {
        const p = (toks[0] || "").toLowerCase();
        return base.filter(w => w.startsWith(p)).map(w => "  " + w).join("\n") + "\n";
      }
      const sub = { show: ["running-config", "startup-config", "ip route", "ip interface brief", "ip nat translations", "ip dhcp binding", "ip protocols", "access-lists", "vlan brief", "spanning-tree", "interfaces", "version", "flash:", "mac-address-table", "arp"], ip: ["address", "route", "dhcp pool", "dhcp excluded-address", "access-group", "nat inside", "nat outside", "nat pool", "access-list"], router: ["rip", "ospf <process-id>", "eigrp <as-number>"], switchport: ["mode access", "mode trunk", "access vlan <id>", "trunk native vlan <id>"], copy: ["running-config startup-config", "flash: tftp:", "tftp: flash:"], "spanning-tree": ["mode pvst", "mode rapid-pvst", "vlan <id> priority <n>", "vlan <id> root primary", "portfast"] };
      const k = Object.keys(sub).find(x => x.startsWith(toks[0].toLowerCase()));
      return k ? sub[k].map(w => "  " + w).join("\n") + "\n" : "  <cr>\n";
    }
    function complete(line) {
      const toks = line.split(/\s+/);
      if (toks.length !== 1) return line;
      const lists = { user: EXEC_USER, exec: EXEC_PRIV, config: d.type === "router" ? CONF_R : CONF_S };
      const base = lists[S.mode] || [];
      const m = base.filter(w => w.startsWith(toks[0].toLowerCase()));
      return m.length === 1 ? m[0] + " " : line;
    }
    T.takePeerNotes = () => peerNotes.splice(0);
    return T;
  }

  /* ---------------- Windows command prompt ---------------- */
  function pcTerm(net, d) {
    const S = { telnet: null };
    const T = {
      dev: d, S,
      banner() { return "\nPacket Tracer PC Command Line 1.0\n"; },
      prompt() { if (S.telnet) return S.telnet.prompt(); return "C:\\>"; },
      run(line) {
        if (S.telnet) { const r = S.telnet.run(line); if (r.logout) { S.telnet = null; r.out = "\n[Connection to " + S.telHost + " closed by foreign host]\n"; } return r; }
        const toks = line.trim().split(/\s+/).filter(Boolean);
        if (!toks.length) return { out: "" };
        const c = toks[0].toLowerCase(), I = d.ifs[0];
        const args = toks.slice(1).map(x => x.toLowerCase());
        switch (c) {
          case "help": case "?": return { out: "Available Commands:\n?           Display the list of available commands\narp         Display the arp table\ndelete      Deletes the specified file\nftp         Transfers files to and from a computer running an FTP server\ngetmac      Display the MAC address\nhelp        Display the list of available commands\nhostname    Display the host name\nipconfig    Display network configuration for each network adapter\nnetstat     Displays protocol statistics and current TCP/IP network connections\nnslookup    DNS Lookup\nping        Send echo messages\ntelnet      Telnet client\ntracert     Trace route to remote host\n" };
          case "cls": return { out: "", clear: true };
          case "hostname": return { out: d.name + "\n" };
          case "getmac": return { out: `\nPhysical Address    Transport Name\n=================== ==========================================================\n${NC.macOf(d, I.n).replace(/\./g, "").replace(/(..)(?=.)/g, "$1-").toUpperCase()}   \\Device\\Tcpip_{${d.id.toUpperCase()}}\n` };
          case "ipconfig": {
            if (args[0] === "/release") { if (!d.dhcp) return { out: "\nCommand not supported in static IP mode. Turn DHCP on in the IP Configuration first.\n" }; NC.release(net, d.id); return { out: "\n   IP Address......................: 0.0.0.0\n   Subnet Mask.....................: 0.0.0.0\n   Default Gateway.................: 0.0.0.0\n   DNS Server......................: 0.0.0.0\n", changed: true }; }
            if (args[0] === "/renew") { if (!d.dhcp) return { out: "\nCommand not supported in static IP mode. Turn DHCP on in the IP Configuration first.\n" }; const r = NC.dhcp(net, d.id); return { out: r.ok ? `\n   IP Address......................: ${I.ip}\n   Subnet Mask.....................: ${I.mask}\n   Default Gateway.................: ${d.gw || "0.0.0.0"}\n   DNS Server......................: ${d.dns || "0.0.0.0"}\n` : "\nDHCP request failed. \n", steps: r.steps, changed: true }; }
            const all = args[0] === "/all";
            let o = `\nFastEthernet0 Connection:(default port)\n\n`;
            if (all) o += `   Connection-specific DNS Suffix..: ${d.dhcp && d.domain ? d.domain : ""}\n   Physical Address................: ${NC.macOf(d, I.n)}\n   DHCP Enabled....................: ${d.dhcp ? "Yes" : "No"}\n`;
            o += `   Link-local IPv6 Address.........: FE80::${NC.macOf(d, I.n).slice(2).replace(/\./g, ":").toUpperCase()}\n   IP Address......................: ${I.ip || "0.0.0.0"}\n   Subnet Mask.....................: ${I.mask || "0.0.0.0"}\n   Default Gateway.................: ${d.gw || "0.0.0.0"}\n`;
            if (all) o += `   DHCP Servers....................: ${d.dhcp ? (d.dhcpFrom || d.gw || "0.0.0.0") : "0.0.0.0"}\n   DNS Servers.....................: ${d.dns || "0.0.0.0"}\n`;
            return { out: o };
          }
          case "arp": {
            if (args[0] === "-d") { rt(net).arp[d.id] = {}; return { out: "" }; }
            const e = Object.entries(rt(net).arp[d.id] || {});
            if (!e.length) return { out: "No ARP Entries Found\n" };
            return { out: `  Internet Address      Physical Address      Type\n` + e.map(([ip, x]) => `  ${ip.padEnd(22)}${x.mac.toLowerCase().padEnd(22)}dynamic`).join("\n") + "\n" };
          }
          case "netstat": {
            const cs = rt(net).conns.filter(x => x.dev === d.id);
            return { out: "\nActive Connections\n\n  Proto  Local Address          Foreign Address        State\n" + cs.map(x => `  ${x.proto.toUpperCase().padEnd(7)}${x.local.padEnd(23)}${x.remote.padEnd(23)}${x.proto === "tcp" ? "CLOSED" : ""}`).join("\n") + "\n" };
          }
          case "nslookup": {
            if (!toks[1]) return { out: `Server: ${d.dns || "[]"}\nAddress: ${d.dns || ""}\n` };
            const r = NC.dnsLookup(net, d.id, toks[1]);
            if (r.ok) return { out: `\nServer: ${r.server}\nAddress: ${r.server}\n\nNon-authoritative answer:\nName:\t${toks[1]}\nAddress:  ${r.ip}\n`, steps: r.steps };
            return { out: `\nServer: ${r.server || "[unknown]"}\nAddress: ${r.server || ""}\n\n*** ${r.server || "UnKnown"} can't find ${toks[1]}: ${r.nx ? "Non-existent domain" : "Timed out"}\n`, steps: r.steps };
          }
          case "ping": return pcPing(toks);
          case "tracert": {
            const host = toks.slice(1).find(t => !t.startsWith("-"));
            if (!host) return { out: "Usage: tracert target_name\n" };
            const dn = NC.dnsLookup(net, d.id, host);
            if (!dn.ok) return { out: `Unable to resolve target system name ${host}.\n`, steps: dn.steps };
            const r = NC.trace(net, d.id, dn.ip);
            let o = host === dn.ip ? `\nTracing route to ${dn.ip} over a maximum of 30 hops\n\n` : `\nTracing route to ${host} [${dn.ip}]\nover a maximum of 30 hops:\n\n`;
            const ms = (n, k) => (n === 1 ? "<1" : String((n - 1) * 2 + (k === 1 ? 1 : 0))).padStart(6) + " ms";
            r.hops.forEach(h => {
              const n = String(h.n).padStart(3);
              if (!h.ok) o += `${n}     *        *        *     Request timed out.\n`;
              else if (h.unreach) o += `${n}  ${h.ip}  reports: Destination host unreachable.\n`;
              else o += `${n}${ms(h.n, 0)}${ms(h.n, 1)}${ms(h.n, 2)}  ${h.ip}\n`;
            });
            o += "\nTrace complete.\n";
            return { out: o, steps: dn.steps.concat(r.steps) };
          }
          case "telnet": {
            const ip = toks[1];
            if (!ip) return { out: "Usage: telnet <host>\n" };
            const dn = NC.dnsLookup(net, d.id, ip);
            if (!dn.ok) return { out: `Trying ${ip} ...\n% Unknown host\n`, steps: dn.steps };
            const r = NC.service(net, d.id, dn.ip, "tcp", 23);
            if (!r.ok) return { out: `Trying ${dn.ip} ...${r.refused ? "\n% Connection refused by remote host" : "\n% Connection timed out; remote host not responding"}\n`, steps: r.steps };
            if (dev(net, r.at).type === "server") return { out: `Trying ${dn.ip} ...Open\n\nConnected to the Telnet service on ${dev(net, r.at).name}.\n\n[Connection to ${dn.ip} closed by foreign host]\n`, steps: r.steps };
            const R = dev(net, r.at), t = iosTerm(net, R);
            t.S.ask = { q: "Password: ", secret: true, fn: a => { if (a === R.vty.pass) return ""; t.S.ask = { q: "Password: ", secret: true, fn: b => { if (b === R.vty.pass) return ""; return { out: "% Bad passwords\n", logout: true }; } }; return ""; } };
            S.telnet = t; S.telHost = dn.ip;
            return { out: `Trying ${dn.ip} ...Open\n\nUser Access Verification\n\n`, steps: r.steps };
          }
          case "ftp": {
            const ip = toks[1];
            if (!ip) return { out: "Usage: ftp <host>\n" };
            const dn = NC.dnsLookup(net, d.id, ip);
            if (!dn.ok) return { out: `Trying to connect...${ip}\n%Error opening ftp://${ip}/ (Unknown host)\n`, steps: dn.steps };
            const r = NC.service(net, d.id, dn.ip, "tcp", 21);
            return r.ok ? { out: `Trying to connect...${dn.ip}\nConnected to ${dn.ip}\n220- Welcome to PT Ftp server\nUsername:cisco\n331- Username ok, need password\nPassword:\n230- Logged in\n(passive mode On)\nftp>quit\n\n221- Service closing control connection.\n`, steps: r.steps } : { out: `Trying to connect...${dn.ip}\n%Error opening ftp://${dn.ip}/ (Timed out)\n`, steps: r.steps };
          }
          case "delete": case "dir": return { out: "\nVolume in drive C has no label.\nVolume Serial Number is 5E12-4AF3\nDirectory of C:\\\n\n0 bytes          0 File(s)\n" };
        }
        return { out: "Invalid Command.\n" };
      },
      complete(line) { const c = ["arp", "ftp", "getmac", "help", "hostname", "ipconfig", "netstat", "nslookup", "ping", "telnet", "tracert"].filter(w => w.startsWith(line.toLowerCase())); return c.length === 1 ? c[0] + " " : line; },
    };
    function pcPing(toks) {
      let n = 4, forever = false, host = null, size = 32;
      for (let k = 1; k < toks.length; k++) { const t = toks[k].toLowerCase(); if (t === "-t") forever = true; else if (t === "-n") n = Math.max(1, Math.min(50, +toks[++k] || 4)); else if (t === "-l") size = Math.max(0, Math.min(65500, +toks[++k] || 32)); else if (t === "-i") k++; else host = toks[k]; }
      if (!host) return { out: "Usage: ping [-t] [-n count] target_name\n" };
      const dn = NC.dnsLookup(net, d.id, host);
      if (!dn.ok) return { out: `Ping request could not find host ${host}. Please check the name and try again.\n`, steps: dn.steps };
      const ip = dn.ip;
      let o = `\nPinging ${ip} with ${size} bytes of data:\n\n`, got = 0, errs = 0, steps = dn.steps.slice(), times = [];
      const pid = (rt(net).pingId = (rt(net).pingId || 0) + 1);
      const one = () => {
        const r = NC.ping(net, d.id, ip, { id: pid });
        if (!steps.length || steps === dn.steps || steps.length === dn.steps.length) steps = steps.concat(r.steps);
        if (r.ok) { const t = r.steps.reduce((a, s) => a + s.hops.filter(h => { const l = net.links.find(x => x.id === h.link); return l && l.cable === "serial"; }).length, 0); times.push(t); got++; return `Reply from ${r.reply.from}: bytes=${size} time${t ? "=" + t + "ms" : "<1ms"} TTL=${r.reply.ttl}\n`; }
        // Windows counts an error reply from a router as received, so it is not lost
        if (r.err && (r.err.type === "unreach" || r.err.type === "admin")) { errs++; return `Reply from ${r.err.from}: Destination host unreachable.\n`; }
        if (r.err && r.err.type === "ttl") { errs++; return `Reply from ${r.err.from}: TTL expired in transit.\n`; }
        return "Request timed out.\n";
      };
      if (forever) {
        o += one();
        return { out: o, steps, repeat: { next: () => ({ out: one() }), stop: () => ({ out: "\nPing statistics for " + ip + ":\n    Control-C\n^C\n" }) } };
      }
      for (let k = 0; k < n; k++) o += one();
      const lost = n - got - errs;
      o += `\nPing statistics for ${ip}:\n    Packets: Sent = ${n}, Received = ${got + errs}, Lost = ${lost} (${Math.round(lost * 100 / n)}% loss),\n`;
      if (got) o += `Approximate round trip times in milli-seconds:\n    Minimum = ${Math.min(...times)}ms, Maximum = ${Math.max(...times)}ms, Average = ${Math.round(times.reduce((a, b) => a + b, 0) / got)}ms\n`;
      return { out: o, steps };
    }
    return T;
  }

  /* one terminal per device, kept with the network's runtime state */
  NC.term = (net, id) => {
    const r = rt(net); r.terms = r.terms || {};
    const d = dev(net, id);
    if (!r.terms[id] || r.terms[id].dev !== d) r.terms[id] = isHost(d) ? pcTerm(net, d) : iosTerm(net, d);
    return r.terms[id];
  };
  NC.resetTerms = net => { rt(net).terms = {}; };
  // run several lines in a row (used by presets and tests); returns the joined output
  NC.script = (net, id, text) => { const t = NC.term(net, id); let out = ""; String(text).split("\n").forEach(l => { out += t.prompt() + l + "\n" + t.run(l).out; }); return out; };
})(typeof window !== "undefined" ? window : globalThis);

/* NetLab presets: the network of each Computer Networks lab, as a starting network and a finished one.
   The finished networks are configured by typing the lab's own commands into the simulated devices. */
(function (root) {
  "use strict";
  const NC = root.NETCORE || require("./netcore.js");
  if (!NC.script) { require("./netsim.js"); require("./netcli.js"); }

  function Net() { return { v: 1, devices: [], links: [], notes: [] }; }
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  function add(net, type, name, x, y, o = {}) {
    const d = NC.newDevice(type, Object.assign({ id: slug(name), name, x, y }, o));
    if (d.hostname !== undefined) d.hostname = o.hostname || (type === "router" ? "Router" : "Switch");
    if (o.mac) d.mac = o.mac;
    net.devices.push(d);
    return d;
  }
  function wire(net, a, ap, b, bp, o = {}) {
    const A = NC.byName(net, a), B = NC.byName(net, b);
    const l = { id: "l" + (net.links.length + 1), a: [A.id, NC.canonIf(ap) || ap], b: [B.id, NC.canonIf(bp) || bp] };
    l.cable = o.cable || NC.rightCable(net, l.a, l.b);
    if (l.cable === "serial") l.dce = o.dce ? NC.byName(net, o.dce).id : A.id;
    net.links.push(l);
    return l;
  }
  function ip(net, name, addr, mask, gw, dns) { const d = NC.byName(net, name); d.ifs[0].ip = addr; d.ifs[0].mask = mask; d.gw = gw || ""; d.dns = dns || ""; d.dhcp = false; }
  function dhcpOn(net, name) { const d = NC.byName(net, name); d.dhcp = true; d.ifs[0].ip = ""; d.ifs[0].mask = ""; d.gw = ""; d.dns = ""; }
  // type commands into a router or switch, as a student would
  function cfg(net, name, text, save = true) {
    const d = NC.byName(net, name);
    d.dialog = false;
    NC.term(net, d.id).S.mode = "user";
    const pw = d.secret || d.enpass ? (d.secret || d.enpass) + "\n" : "";
    const out = NC.script(net, d.id, "enable\n" + pw + "configure terminal\n" + text.trim().split("\n").map(s => s.trim()).join("\n") + "\nend" + (save ? "\nwrite memory" : ""));
    if (/Invalid input|Incomplete command|Ambiguous/.test(out)) (root.console || console).warn("preset command problem on " + name + ":\n" + out);
    return out;
  }
  function done(net) { NC.resetTerms(net); NC.touch(net); return net; }
  function fresh(net) { net.devices.forEach(d => { if (d.type === "router") d.dialog = true; }); return net; }

  const P = {};
  const M24 = "255.255.255.0", M8 = "255.0.0.0";

  /* Lab 1: basic network commands, on a small home network with two web sites */
  function lab1() {
    const n = Net();
    add(n, "pc", "PC0", 90, 300); add(n, "laptop", "Laptop0", 90, 140);
    add(n, "switch", "Switch0", 250, 220);
    add(n, "router", "Home-Router", 420, 220, { model: "2811" });
    add(n, "router", "ISP", 620, 220, { model: "2811" });
    add(n, "server", "google.com", 820, 120); add(n, "server", "yahoo.com", 820, 330);
    wire(n, "PC0", "Fa0", "Switch0", "Fa0/1"); wire(n, "Laptop0", "Fa0", "Switch0", "Fa0/2");
    wire(n, "Switch0", "Fa0/24", "Home-Router", "Fa0/0");
    wire(n, "Home-Router", "Se0/2/0", "ISP", "Se0/2/0");
    wire(n, "ISP", "Fa0/0", "google.com", "Fa0"); wire(n, "ISP", "Fa0/1", "yahoo.com", "Fa0");
    ip(n, "PC0", "192.168.1.10", M24, "192.168.1.1", "74.125.24.100");
    ip(n, "Laptop0", "192.168.1.11", M24, "192.168.1.1", "74.125.24.100");
    ip(n, "google.com", "74.125.24.100", M24, "74.125.24.1");
    ip(n, "yahoo.com", "206.190.36.45", M24, "206.190.36.1");
    const g = NC.byName(n, "google.com");
    g.svc.dns = { on: true, recs: [{ name: "google.com", ip: "74.125.24.100" }, { name: "www.google.com", ip: "74.125.24.100" }, { name: "yahoo.com", ip: "206.190.36.45" }, { name: "www.yahoo.com", ip: "206.190.36.45" }] };
    g.svc.http.html = "<h1>Google</h1><p>A pretend search page served by the simulated google.com server.</p>";
    NC.byName(n, "yahoo.com").svc.http.html = "<h1>Yahoo!</h1><p>A pretend home page served by the simulated yahoo.com server.</p>";
    cfg(n, "Home-Router", `hostname Home-Router
interface fa0/0
ip address 192.168.1.1 255.255.255.0
no shutdown
interface se0/2/0
ip address 100.0.0.1 255.255.255.252
clock rate 64000
no shutdown
exit
ip route 0.0.0.0 0.0.0.0 100.0.0.2`);
    cfg(n, "ISP", `hostname ISP
interface se0/2/0
ip address 100.0.0.2 255.255.255.252
no shutdown
interface fa0/0
ip address 74.125.24.1 255.255.255.0
no shutdown
interface fa0/1
ip address 206.190.36.1 255.255.255.0
no shutdown
exit
ip route 192.168.1.0 255.255.255.0 100.0.0.1`);
    return done(n);
  }
  P[1] = [{ id: "home", title: "Home network and two web sites", desc: "PC0 and Laptop0 reach google.com and yahoo.com through a home router and an ISP router. Try ipconfig, ping, tracert, arp -a and netstat on PC0.", start: lab1, finish: lab1 }];

  /* Lab 2: cabling two PCs and a switch */
  function lab2(finished) {
    const n = Net();
    add(n, "pc", "HP", 120, 150); add(n, "pc", "Dell", 360, 150);
    add(n, "switch", "Switch0", 650, 160, { model: "PT" });
    add(n, "pc", "PC0", 540, 360); add(n, "pc", "PC1", 780, 360);
    n.notes.push({ x: 240, y: 60, text: "Topology 1: two PCs, cross-over cable" }, { x: 660, y: 60, text: "Topology 2: switch, straight-through cables" });
    if (finished) {
      wire(n, "HP", "Fa0", "Dell", "Fa0", { cable: "cross" });
      wire(n, "PC0", "Fa0", "Switch0", "Fa0/1"); wire(n, "PC1", "Fa0", "Switch0", "Fa1/1");
      ip(n, "HP", "192.168.1.1", M24); ip(n, "Dell", "192.168.1.2", M24);
      ip(n, "PC0", "192.168.2.1", M24); ip(n, "PC1", "192.168.2.2", M24);
    }
    return done(n);
  }
  P[2] = [{ id: "cables", title: "Two PCs, then a switch", desc: "Connect HP to Dell with a cross-over cable and PC0, PC1 to the switch with straight-through cables, give each PC an address, then ping.", start: () => lab2(false), finish: () => lab2(true) }];

  /* Lab 3: topologies, router command modes, DNS and HTTP */
  function lab3(finished) {
    const n = Net();
    add(n, "pc", "PC0", 110, 330); add(n, "laptop", "Laptop0", 110, 140);
    add(n, "switch", "Switch0", 320, 230);
    add(n, "server", "Server0", 540, 380);
    add(n, "router", "Router0", 560, 140, { model: "2811" });
    wire(n, "PC0", "Fa0", "Switch0", "Fa0/1"); wire(n, "Laptop0", "Fa0", "Switch0", "Fa0/2");
    wire(n, "Server0", "Fa0", "Switch0", "Fa0/3"); wire(n, "Router0", "Fa0/0", "Switch0", "Fa0/24");
    ip(n, "PC0", "192.168.1.3", M24, "192.168.1.1", "192.168.1.2");
    ip(n, "Laptop0", "192.168.1.4", M24, "192.168.1.1", "192.168.1.2");
    ip(n, "Server0", "192.168.1.2", M24, "192.168.1.1");
    const s = NC.byName(n, "Server0");
    s.svc.http.html = "<h1>My Page</h1><p>This is index.html on Server0. Edit it in the server's HTTP service.</p>";
    if (finished) {
      s.svc.dns = { on: true, recs: [{ name: "www.mypage.com", ip: "192.168.1.2" }] };
      cfg(n, "Router0", "hostname Router0\ninterface fa0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown");
    } else fresh(n);
    return done(n);
  }
  function topo(kind) {
    const n = Net(), cx = 460, cy = 250, R = 170;
    const k = 5;
    const pos = i => [Math.round(cx + R * Math.cos(-Math.PI / 2 + i * 2 * Math.PI / k)), Math.round(cy + R * Math.sin(-Math.PI / 2 + i * 2 * Math.PI / k))];
    if (kind === "star") {
      add(n, "switch", "Hub-Switch", cx, cy);
      for (let i = 0; i < k; i++) { const [x, y] = pos(i); add(n, "pc", "PC" + i, x, y); wire(n, "PC" + i, "Fa0", "Hub-Switch", "Fa0/" + (i + 1)); ip(n, "PC" + i, "10.0.0." + (i + 1), M8); }
    } else if (kind === "bus") {
      for (let i = 0; i < 4; i++) { add(n, "hub", "Tap" + i, 160 + i * 200, 250); add(n, "pc", "PC" + i, 160 + i * 200, i % 2 ? 400 : 100); wire(n, "PC" + i, "Fa0", "Tap" + i, "Port0"); ip(n, "PC" + i, "10.0.0." + (i + 1), M8); if (i) wire(n, "Tap" + (i - 1), "Port1", "Tap" + i, "Port2", { cable: "cross" }); }
      n.notes.push({ x: 460, y: 300, text: "The hubs stand in for taps on one shared bus cable" });
    } else if (kind === "ring" || kind === "mesh") {
      for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2; add(n, "switch", "SW" + i, Math.round(cx + 150 * Math.cos(a)), Math.round(cy + 150 * Math.sin(a)), { model: "2960" }); }
      for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2; add(n, "pc", "PC" + i, Math.round(cx + 280 * Math.cos(a)), Math.round(cy + 240 * Math.sin(a))); wire(n, "PC" + i, "Fa0", "SW" + i, "Fa0/1"); ip(n, "PC" + i, "10.0.0." + (i + 1), M8); }
      for (let i = 0; i < 4; i++) wire(n, "SW" + i, "Fa0/2" , "SW" + ((i + 1) % 4), "Fa0/3");
      if (kind === "mesh") { wire(n, "SW0", "Fa0/4", "SW2", "Fa0/4"); wire(n, "SW1", "Fa0/4", "SW3", "Fa0/4"); }
      n.notes.push({ x: 460, y: 30, text: kind === "ring" ? "Ring: one blocked port stops frames looping (spanning tree)" : "Full mesh: every switch has a direct link to every other one" });
    }
    return done(n);
  }
  P[3] = [
    { id: "dns", title: "Router CLI, DNS and a web page", desc: "Configure Router0 from a fresh start, add an A record for www.mypage.com on Server0, then browse to it from PC0.", start: () => lab3(false), finish: () => lab3(true) },
    { id: "star", title: "Star topology", desc: "Every PC has its own cable to one central switch.", start: () => topo("star"), finish: () => topo("star") },
    { id: "bus", title: "Bus topology", desc: "All PCs share one cable, so every frame reaches every PC.", start: () => topo("bus"), finish: () => topo("bus") },
    { id: "ring", title: "Ring topology", desc: "Each switch links to the next one round the ring.", start: () => topo("ring"), finish: () => topo("ring") },
    { id: "mesh", title: "Mesh topology", desc: "Every switch has a direct link to every other switch.", start: () => topo("mesh"), finish: () => topo("mesh") },
  ];

  /* Lab 4: DHCP from a server, and from a router */
  function lab4server(finished) {
    const n = Net();
    add(n, "server", "Server0", 470, 90); add(n, "switch", "Switch0", 470, 250);
    ["PC0", "PC1", "PC2"].forEach((p, i) => { add(n, "pc", p, 250 + i * 220, 420); wire(n, p, "Fa0", "Switch0", "Fa0/" + (i + 1)); dhcpOn(n, p); });
    wire(n, "Server0", "Fa0", "Switch0", "Fa0/24");
    ip(n, "Server0", "192.168.1.2", M24, "192.168.1.1", "192.168.1.2");
    if (finished) NC.byName(n, "Server0").svc.dhcp = { on: true, gw: "192.168.1.1", dns: "192.168.1.2", start: "192.168.1.10", mask: M24, max: 50 };
    return done(n);
  }
  function lab4router(finished) {
    const n = Net();
    add(n, "router", "DHCP-server", 470, 80, { model: "2811" }); add(n, "switch", "Switch0", 470, 240);
    add(n, "server", "DNS-Server", 780, 240);
    ["PC0", "PC1", "PC2"].forEach((p, i) => { add(n, "pc", p, 250 + i * 220, 420); wire(n, p, "Fa0", "Switch0", "Fa0/" + (i + 1)); dhcpOn(n, p); });
    wire(n, "DHCP-server", "Fa0/0", "Switch0", "Fa0/24"); wire(n, "DNS-Server", "Fa0", "Switch0", "Fa0/23");
    ip(n, "DNS-Server", "192.168.1.2", M24, "192.168.1.1");
    const s = NC.byName(n, "DNS-Server");
    s.svc.dns = { on: true, recs: [{ name: "www.cisco.com", ip: "192.168.1.2" }] };
    s.svc.http.html = "<h1>www.cisco.com</h1><p>Served by DNS-Server at 192.168.1.2. Your PC found this page by name through DNS.</p>";
    if (finished) cfg(n, "DHCP-server", `hostname DHCP-server
interface fa0/0
ip address 192.168.1.1 255.255.255.0
no shutdown
exit
ip dhcp pool deply
network 192.168.1.0 255.255.255.0
default-router 192.168.1.1
dns-server 192.168.1.2
exit
ip dhcp excluded-address 192.168.1.1 192.168.1.5`);
    else fresh(n);
    return done(n);
  }
  P[4] = [
    { id: "server", title: "Task 1: DHCP from a server", desc: "Turn on the DHCP service on Server0, then ask for an address on each PC (ipconfig /renew, or DHCP in its IP settings).", start: () => lab4server(false), finish: () => lab4server(true) },
    { id: "router", title: "Task 2: DHCP from a router", desc: "Make the router hand out 192.168.1.6 onwards, with gateway 192.168.1.1 and DNS 192.168.1.2, then browse to www.cisco.com.", start: () => lab4router(false), finish: () => lab4router(true) },
  ];

  /* Labs 5 and 6: VLANs on two switches, then routing between them */
  function vlanNet(withRouter) {
    const n = Net();
    add(n, "switch", "Switch0", 280, 220, { model: "PT" }); add(n, "switch", "Switch1", 640, 220, { model: "PT" });
    const ports = ["Fa0/1", "Fa1/1", "Fa2/1"];
    const left = ["PC1", "PC2", "PC3"], right = ["PC4", "PC5", "PC6"];
    left.forEach((p, i) => { add(n, "pc", p, 110 + i * 170, 410); wire(n, p, "Fa0", "Switch0", ports[i]); });
    right.forEach((p, i) => { add(n, "pc", p, 470 + i * 170, 410); wire(n, p, "Fa0", "Switch1", ports[i]); });
    wire(n, "Switch0", "Fa3/1", "Switch1", "Fa3/1", { cable: "cross" });
    if (withRouter) { add(n, "router", "Router0", 640, 60, { model: "PT" }); wire(n, "Router0", "Fa4/0", "Switch1", "Fa4/1"); }
    return n;
  }
  function lab5(finished) {
    const n = vlanNet(false);
    ["PC1", "PC2", "PC3", "PC4", "PC5", "PC6"].forEach((p, i) => ip(n, p, "10.0.0." + (i + 1), M8));
    n.notes.push({ x: 200, y: 470, text: "PC1/PC4 Sales (VLAN 100) · PC2/PC5 Marketing (200) · PC3/PC6 Finance (300)" });
    if (finished) ["Switch0", "Switch1"].forEach(s => cfg(n, s, `hostname ${s}
vlan 100
name sales
vlan 200
name marketing
vlan 300
name finance
exit
interface fa0/1
switchport mode access
switchport access vlan 100
interface fa1/1
switchport mode access
switchport access vlan 200
interface fa2/1
switchport mode access
switchport access vlan 300
interface fa3/1
switchport mode trunk`));
    return done(n);
  }
  P[5] = [{ id: "intra", title: "Three VLANs across two switches", desc: "Make VLANs 100, 200 and 300 on both switches, put each PC's port in its VLAN, and make Fa3/1 a trunk. PCs in the same VLAN can then talk; PCs in different VLANs cannot.", start: () => lab5(false), finish: () => lab5(true) }];

  function lab6(finished) {
    const n = vlanNet(true);
    const ips = [["PC1", "10.0.0.1"], ["PC2", "20.0.0.1"], ["PC3", "30.0.0.1"], ["PC4", "10.0.0.2"], ["PC5", "20.0.0.2"], ["PC6", "30.0.0.2"]];
    ips.forEach(([p, a]) => ip(n, p, a, M8, a.split(".")[0] + ".0.0.10"));
    if (finished) {
      ["Switch0", "Switch1"].forEach(s => {
        const sw = NC.byName(n, s); sw.dialog = false; NC.term(n, sw.id).S.mode = "user";
        NC.script(n, sw.id, "enable\nvlan database\nvlan 100 name sales\nvlan 200 name marketing\nvlan 300 name finance\nexit");
        cfg(n, s, `hostname ${s}
interface fa0/1
switchport access vlan 100
interface fa1/1
switchport access vlan 200
interface fa2/1
switchport access vlan 300
interface fa3/1
switchport mode trunk` + (s === "Switch1" ? "\ninterface fa4/1\nswitchport mode trunk" : ""));
      });
      cfg(n, "Router0", `hostname Router0
interface fa4/0
no shutdown
interface fa4/0.100
encapsulation dot1Q 100
ip address 10.0.0.10 255.0.0.0
interface fa4/0.200
encapsulation dot1Q 200
ip address 20.0.0.10 255.0.0.0
interface fa4/0.300
encapsulation dot1Q 300
ip address 30.0.0.10 255.0.0.0`);
    } else fresh(n);
    return done(n);
  }
  P[6] = [{ id: "inter", title: "Router on a stick", desc: "Add the VLANs, trunk Switch1 to the router, and give the router one subinterface per VLAN. Then every PC can reach every other PC through the router.", start: () => lab6(false), finish: () => lab6(true) }];

  /* Labs 7 and 8: spanning tree on a triangle of switches */
  function stpNet(rapid, hub) {
    const n = Net();
    add(n, "switch", "SwitchA", 230, 330, { model: "2950", mac: "0060.47C2.8B02" });
    add(n, "switch", "SwitchB", 690, 330, { model: "2950", mac: "000A.F3A4.3C11" });
    add(n, "switch", "SwitchC", 460, 120, { model: "2950", mac: "0001.4366.B9C1" });
    NC.byName(n, "SwitchA").hostname = "SwitchA"; NC.byName(n, "SwitchB").hostname = "SwitchB"; NC.byName(n, "SwitchC").hostname = "SwitchC";
    wire(n, "SwitchA", "Fa0/1", "SwitchB", "Fa0/1", { cable: "cross" });
    wire(n, "SwitchA", "Fa0/2", "SwitchC", "Fa0/2", { cable: "cross" });
    wire(n, "SwitchB", "Fa0/2", "SwitchC", "Fa0/1", { cable: "cross" });
    add(n, "pc", "PC0", 90, 460); add(n, "pc", "PC1", 830, 460); add(n, "server", "Server0", 460, 20);
    wire(n, "PC0", "Fa0", "SwitchA", "Fa0/3"); wire(n, "PC1", "Fa0", "SwitchB", "Fa0/3"); wire(n, "Server0", "Fa0", "SwitchC", "Fa0/3");
    ip(n, "Server0", "192.168.0.1", M24); ip(n, "PC0", "192.168.0.2", M24); ip(n, "PC1", "192.168.0.3", M24);
    if (hub) { add(n, "hub", "Hub0", 230, 470); wire(n, "SwitchA", "Fa0/4", "Hub0", "Port0"); wire(n, "SwitchA", "Fa0/5", "Hub0", "Port1"); }
    if (rapid) ["SwitchA", "SwitchB", "SwitchC"].forEach(s => cfg(n, s, "spanning-tree mode rapid-pvst"));
    return done(n);
  }
  P[7] = [{ id: "stp", title: "Three switches in a triangle", desc: "SwitchC wins the root election (lowest MAC). SwitchA Fa0/1 blocks. Try spanning-tree vlan 1 root primary on SwitchA, or shut SwitchC Fa0/1 and watch the tree rebuild.", start: () => stpNet(false), finish: () => stpNet(false) }];
  P[8] = [
    { id: "rstp", title: "The same triangle with Rapid PVST+", desc: "Start with PVST+, break a link and time the outage. Then set spanning-tree mode rapid-pvst on all three switches and do it again.", start: () => stpNet(false), finish: () => stpNet(true) },
    { id: "backup", title: "Backup port through a hub", desc: "Two ports of SwitchA go to the same hub, so one of them becomes a backup port.", start: () => stpNet(true, true), finish: () => stpNet(true, true) },
  ];

  /* Lab 10: static routes, RIP v1 and RIP v2 between Lahore and Karachi */
  function lab10(mode) {
    const n = Net();
    add(n, "pc", "PC0", 90, 320); add(n, "switch", "Switch0", 230, 220);
    add(n, "router", "Lahore", 380, 220, { model: "PT" }); add(n, "router", "Karachi", 590, 220, { model: "PT" });
    add(n, "switch", "Switch1", 740, 220); add(n, "pc", "PC1", 870, 320);
    wire(n, "PC0", "Fa0", "Switch0", "Fa0/1"); wire(n, "Switch0", "Fa0/2", "Lahore", "Fa0/0");
    wire(n, "Lahore", "Se2/0", "Karachi", "Se2/0", { dce: "Lahore" });
    wire(n, "Karachi", "Fa0/0", "Switch1", "Fa0/2"); wire(n, "Switch1", "Fa0/1", "PC1", "Fa0");
    ip(n, "PC0", "10.0.0.1", M8, "10.0.0.10"); ip(n, "PC1", "192.168.30.1", M24, "192.168.30.10");
    if (!mode) return done(fresh(n));
    cfg(n, "Lahore", "hostname Lahore\ninterface fa0/0\nip address 10.0.0.10 255.0.0.0\nno shutdown\ninterface serial2/0\nip address 172.16.0.1 255.255.0.0\nclock rate 64000\nno shutdown");
    cfg(n, "Karachi", "hostname Karachi\ninterface fa0/0\nip address 192.168.30.10 255.255.255.0\nno shutdown\ninterface serial2/0\nip address 172.16.0.2 255.255.0.0\nno shutdown");
    if (mode === "static") { cfg(n, "Lahore", "ip route 192.168.30.0 255.255.255.0 172.16.0.2"); cfg(n, "Karachi", "ip route 10.0.0.0 255.0.0.0 172.16.0.1"); }
    if (mode === "rip1" || mode === "rip2") {
      const v = mode === "rip2" ? "\nversion 2" : "";
      cfg(n, "Lahore", "router rip" + v + "\nnetwork 172.16.0.0\nnetwork 10.0.0.0");
      cfg(n, "Karachi", "router rip" + v + "\nnetwork 172.16.0.0\nnetwork 192.168.30.0");
    }
    return done(n);
  }
  P[10] = [
    { id: "static", title: "Experiment 1: static routes", desc: "Give each router a static route to the other router's LAN.", start: () => lab10(""), finish: () => lab10("static") },
    { id: "rip1", title: "Experiment 2: RIP version 1", desc: "Replace the static routes with RIP. Watch the routing updates cross the serial link.", start: () => lab10(""), finish: () => lab10("rip1") },
    { id: "rip2", title: "Experiment 3: RIP version 2", desc: "Switch RIP to version 2 (multicast updates that carry the subnet mask).", start: () => lab10(""), finish: () => lab10("rip2") },
  ];

  /* Lab 11: OSPF and EIGRP */
  function lab11(mode) {
    const n = Net();
    add(n, "pc", "PC0", 90, 320); add(n, "switch", "Switch0", 230, 220);
    add(n, "router", "RouterA", 390, 220, { model: "2811" }); add(n, "router", "RouterB", 590, 220, { model: "2811" });
    add(n, "switch", "Switch1", 740, 220); add(n, "pc", "PC1", 870, 320);
    wire(n, "PC0", "Fa0", "Switch0", "Fa0/1"); wire(n, "Switch0", "Fa0/2", "RouterA", "Fa0/0");
    wire(n, "RouterA", "Se0/2/0", "RouterB", "Se0/2/0", { dce: "RouterA" });
    wire(n, "RouterB", "Fa0/0", "Switch1", "Fa0/2"); wire(n, "Switch1", "Fa0/1", "PC1", "Fa0");
    ip(n, "PC0", "10.0.0.1", M8, "10.0.0.10"); ip(n, "PC1", "20.0.0.1", M8, "20.0.0.10");
    if (!mode) return done(fresh(n));
    cfg(n, "RouterA", "hostname RouterA\ninterface fa0/0\nip address 10.0.0.10 255.0.0.0\nno shutdown\ninterface se0/2/0\nip address 120.20.0.1 255.0.0.0\nclock rate 64000\nno shutdown");
    cfg(n, "RouterB", "hostname RouterB\ninterface fa0/0\nip address 20.0.0.10 255.0.0.0\nno shutdown\ninterface se0/2/0\nip address 120.20.0.2 255.0.0.0\nno shutdown");
    if (mode === "ospf") { cfg(n, "RouterA", "router ospf 1\nnetwork 10.0.0.0 0.255.255.255 area 1\nnetwork 120.0.0.0 0.255.255.255 area 1"); cfg(n, "RouterB", "router ospf 1\nnetwork 20.0.0.0 0.255.255.255 area 1\nnetwork 120.0.0.0 0.255.255.255 area 1"); }
    if (mode === "eigrp") { cfg(n, "RouterA", "router eigrp 1\nnetwork 10.0.0.0\nnetwork 120.0.0.0"); cfg(n, "RouterB", "router eigrp 1\nnetwork 20.0.0.0\nnetwork 120.0.0.0"); }
    return done(n);
  }
  function triangle(proto) {
    const n = Net();
    add(n, "router", "R1", 200, 330, { model: "2811" }); add(n, "router", "R2", 460, 110, { model: "2811" }); add(n, "router", "R3", 720, 330, { model: "2811" });
    add(n, "pc", "PC1", 80, 460); add(n, "pc", "PC3", 840, 460);
    wire(n, "R1", "Se0/2/0", "R2", "Se0/2/0"); wire(n, "R2", "Se0/2/1", "R3", "Se0/2/0", { dce: "R2" });
    wire(n, "R1", "Fa0/1", "R3", "Fa0/1", { cable: "cross" });
    wire(n, "PC1", "Fa0", "R1", "Fa0/0", { cable: "cross" }); wire(n, "PC3", "Fa0", "R3", "Fa0/0", { cable: "cross" });
    ip(n, "PC1", "192.168.1.10", M24, "192.168.1.1"); ip(n, "PC3", "192.168.3.10", M24, "192.168.3.1");
    cfg(n, "R1", "hostname R1\ninterface fa0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface se0/2/0\nip address 10.1.12.1 255.255.255.0\nclock rate 64000\nno shutdown\ninterface fa0/1\nip address 10.1.13.1 255.255.255.0\nno shutdown");
    cfg(n, "R2", "hostname R2\ninterface se0/2/0\nip address 10.1.12.2 255.255.255.0\nno shutdown\ninterface se0/2/1\nip address 10.1.23.2 255.255.255.0\nclock rate 64000\nno shutdown");
    cfg(n, "R3", "hostname R3\ninterface fa0/0\nip address 192.168.3.1 255.255.255.0\nno shutdown\ninterface se0/2/0\nip address 10.1.23.3 255.255.255.0\nno shutdown\ninterface fa0/1\nip address 10.1.13.3 255.255.255.0\nno shutdown");
    const o = proto === "ospf" ? "router ospf 1\nnetwork 10.0.0.0 0.255.255.255 area 0\nnetwork 192.168.0.0 0.0.255.255 area 0" : "router rip\nversion 2\nno auto-summary\nnetwork 10.0.0.0\nnetwork 192.168.1.0\nnetwork 192.168.3.0";
    ["R1", "R2", "R3"].forEach(r => cfg(n, r, o));
    return done(n);
  }
  P[11] = [
    { id: "ospf", title: "OSPF between Router A and Router B", desc: "Advertise each router's networks into OSPF area 1 with wildcard masks.", start: () => lab11(""), finish: () => lab11("ospf") },
    { id: "eigrp", title: "EIGRP between Router A and Router B", desc: "Run EIGRP autonomous system 1 on both routers.", start: () => lab11(""), finish: () => lab11("eigrp") },
    { id: "tri", title: "Why OSPF uses cost: three routers", desc: "R1 can reach R3 directly over FastEthernet, or through R2 over two slow serial links. OSPF picks the fast link by cost. Turn off the Fa0/1 link and watch it fail over.", start: () => triangle("ospf"), finish: () => triangle("ospf") },
  ];

  /* Lab 12: back up and restore the IOS image with TFTP */
  function lab12(finished) {
    const n = Net();
    add(n, "server", "TFTP-Server", 160, 250); add(n, "switch", "Switch0", 420, 250); add(n, "router", "Router0", 680, 250, { model: "PT" });
    wire(n, "TFTP-Server", "Fa0", "Switch0", "Fa0/1"); wire(n, "Switch0", "Fa0/2", "Router0", "Fa0/0");
    ip(n, "TFTP-Server", "10.0.0.1", M8, "10.0.0.10");
    const s = NC.byName(n, "TFTP-Server"); s.svc.tftp = { on: true, files: [] };
    cfg(n, "Router0", "hostname Router0\ninterface fa0/0\nip address 10.0.0.10 255.0.0.0\nno shutdown");
    if (finished) s.svc.tftp.files.push({ name: "nadeem", size: 5571584 });
    return done(n);
  }
  P[12] = [{ id: "ios", title: "Router, switch and TFTP server", desc: "Copy the router's IOS image to the TFTP server, delete it from flash, reload into ROMmon, and bring it back with tftpdnld.", start: () => lab12(false), finish: () => lab12(true) }];

  /* Lab 13: frame relay hub and spoke */
  function lab13(finished) {
    const n = Net();
    add(n, "cloud", "Cloud0", 460, 250);
    const R = [["R1", 200, 110, "Serial0"], ["R2", 200, 400, "Serial1"], ["R3", 720, 400, "Serial2"], ["R4", 720, 110, "Serial3"]];
    R.forEach(([r, x, y, cp], i) => {
      add(n, "router", r, x, y, { model: "2811" });
      wire(n, r, "Se0/2/0", "Cloud0", cp, { dce: "Cloud0" });
      add(n, "pc", "PC" + (i + 1), x < 460 ? x - 130 : x + 130, y);
      wire(n, "PC" + (i + 1), "Fa0", r, "Fa0/0", { cable: "cross" });
      ip(n, "PC" + (i + 1), `${(i + 1) * 10}.0.0.1`, M8, `${(i + 1) * 10}.0.0.10`);
    });
    const c = NC.byName(n, "Cloud0");
    c.ifs.forEach(i => i.dlcis = []);
    c.frmap = [{ a: "Serial0", ad: 101, b: "Serial3", bd: 104 }, { a: "Serial1", ad: 101, b: "Serial3", bd: 103 }, { a: "Serial2", ad: 101, b: "Serial3", bd: 102 }];
    if (!finished) return done(fresh(n));
    const spoke = (r, k, ipA, gw) => cfg(n, r, `hostname ${r}
interface fa0/0
ip address ${k}0.0.0.10 255.0.0.0
no shutdown
interface s0/2/0
encapsulation frame-relay
no shutdown
interface s0/2/0.101 point-to-point
ip address ${ipA} 255.0.0.0
frame-relay interface-dlci 101
exit
ip route 0.0.0.0 0.0.0.0 ${gw}`);
    spoke("R1", 1, "50.0.0.1", "50.0.0.2"); spoke("R2", 2, "60.0.0.1", "60.0.0.2"); spoke("R3", 3, "70.0.0.1", "70.0.0.2");
    cfg(n, "R4", `hostname R4
interface fa0/0
ip address 40.0.0.10 255.0.0.0
no shutdown
interface s0/2/0
encapsulation frame-relay
no shutdown
interface s0/2/0.102 point-to-point
ip address 70.0.0.2 255.0.0.0
frame-relay interface-dlci 102
interface s0/2/0.103 point-to-point
ip address 60.0.0.2 255.0.0.0
frame-relay interface-dlci 103
interface s0/2/0.104 point-to-point
ip address 50.0.0.2 255.0.0.0
frame-relay interface-dlci 104
exit
ip route 10.0.0.0 255.0.0.0 50.0.0.1
ip route 20.0.0.0 255.0.0.0 60.0.0.1
ip route 30.0.0.0 255.0.0.0 70.0.0.1`);
    return done(n);
  }
  P[13] = [{ id: "fr", title: "Four routers through a frame relay cloud", desc: "R4 is the hub. Each spoke has one point-to-point subinterface and PVC to R4; R4 has three.", start: () => lab13(false), finish: () => lab13(true) }];

  /* Lab 14: access control lists */
  function lab14(finished) {
    const n = Net();
    add(n, "router", "R1", 330, 250, { model: "2911" }); add(n, "router", "R2", 630, 250, { model: "2911" });
    add(n, "switch", "SW1", 140, 120, { model: "2950" }); add(n, "switch", "SW2", 140, 380, { model: "2950" });
    add(n, "switch", "SW3", 330, 450, { model: "2950" }); add(n, "switch", "SW4", 820, 250, { model: "2950" });
    add(n, "switch", "SW5", 630, 450, { model: "2950" });
    add(n, "pc", "PC1", 40, 40); add(n, "server", "FTP-Server", 240, 30);
    add(n, "pc", "PC2", 30, 300); add(n, "pc", "PC3", 30, 460);
    add(n, "pc", "PC4", 220, 520); add(n, "pc", "PC5", 440, 520);
    add(n, "pc", "PC6", 920, 160); add(n, "server", "Web-Server", 920, 340);
    add(n, "pc", "PC7", 630, 540);
    wire(n, "R1", "Gig0/0", "SW1", "Gig0/1"); wire(n, "PC1", "Fa0", "SW1", "Fa0/1"); wire(n, "FTP-Server", "Fa0", "SW1", "Fa0/2");
    wire(n, "R1", "Gig0/1", "SW2", "Gig0/1"); wire(n, "PC2", "Fa0", "SW2", "Fa0/1"); wire(n, "PC3", "Fa0", "SW2", "Fa0/2");
    wire(n, "R1", "Gig0/2", "SW3", "Gig0/1"); wire(n, "PC4", "Fa0", "SW3", "Fa0/1"); wire(n, "PC5", "Fa0", "SW3", "Fa0/2");
    wire(n, "R2", "Gig0/2", "SW4", "Gig0/1"); wire(n, "PC6", "Fa0", "SW4", "Fa0/1"); wire(n, "Web-Server", "Fa0", "SW4", "Fa0/2");
    wire(n, "R2", "Gig0/0", "SW5", "Gig0/1"); wire(n, "PC7", "Fa0", "SW5", "Fa0/1");
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R1" });
    ip(n, "PC1", "192.168.10.10", M24, "192.168.10.1"); ip(n, "FTP-Server", "192.168.10.11", M24, "192.168.10.1");
    ip(n, "PC2", "192.168.12.10", M24, "192.168.12.1"); ip(n, "PC3", "192.168.12.11", M24, "192.168.12.1");
    ip(n, "PC4", "192.169.11.1", M24, "192.169.11.254"); ip(n, "PC5", "192.169.11.2", M24, "192.169.11.254");
    ip(n, "PC6", "192.169.10.1", M24, "192.169.10.254"); ip(n, "Web-Server", "192.169.10.10", M24, "192.169.10.254");
    ip(n, "PC7", "192.170.10.10", M24, "192.170.10.1");
    NC.byName(n, "Web-Server").svc.http.html = "<h1>Web-Server</h1><p>192.169.10.10, serving HTTP on port 80 and HTTPS on port 443.</p>";
    cfg(n, "R1", `hostname R1
interface gig0/0
ip address 192.168.10.1 255.255.255.0
no shutdown
interface gig0/1
ip address 192.168.12.1 255.255.255.0
no shutdown
interface gig0/2
ip address 192.169.11.254 255.255.255.0
no shutdown
interface se0/0/0
ip address 10.0.0.1 255.255.255.252
clock rate 64000
no shutdown
router rip
version 2
no auto-summary
network 192.168.10.0
network 192.168.12.0
network 192.169.11.0
network 10.0.0.0`);
    cfg(n, "R2", `hostname R2
interface gig0/0
ip address 192.170.10.1 255.255.255.0
no shutdown
interface gig0/2
ip address 192.169.10.254 255.255.255.0
no shutdown
interface se0/0/0
ip address 10.0.0.2 255.255.255.252
no shutdown
router rip
version 2
no auto-summary
network 192.169.10.0
network 192.170.10.0
network 10.0.0.0`);
    if (finished === "std") cfg(n, "R2", "access-list 10 deny 192.168.10.0 0.0.0.255\naccess-list 10 permit any\ninterface gig0/2\nip access-group 10 out");
    if (finished === "ext") {
      cfg(n, "R1", "access-list 104 deny tcp 192.168.10.0 0.0.0.255 host 192.169.10.10 eq 443\naccess-list 104 permit ip any any\ninterface gig0/0\nip access-group 104 in\nexit\naccess-list 105 deny icmp 192.168.12.0 0.0.0.255 host 192.169.11.1 echo\naccess-list 105 permit icmp any any echo-reply\naccess-list 105 permit ip any any\ninterface gig0/1\nip access-group 105 in");
    }
    if (finished === "telnet") {
      cfg(n, "R2", "access-list 106 permit tcp host 192.169.10.1 host 192.170.10.1 eq telnet\naccess-list 106 deny tcp host 192.169.10.1 any eq telnet\naccess-list 106 permit ip any any\ninterface gig0/2\nip access-group 106 in");
      cfg(n, "R1", "line vty 0 4\npassword cisco\nlogin");
      cfg(n, "R2", "access-list 107 permit tcp host 192.169.10.1 host 192.170.10.1 eq telnet\naccess-list 107 deny tcp host 192.169.10.1 any eq telnet\naccess-list 107 permit ip any any\nline vty 0 4\naccess-class 107 in\ntransport input telnet\npassword cisco\nlogin");
    }
    return done(n);
  }
  P[14] = [
    { id: "std", title: "Standard ACL 10 on R2", desc: "Stop the 192.168.10.0/24 network from reaching the 192.169.10.0/24 LAN behind R2 Gig0/2, and let everything else through.", start: () => lab14(""), finish: () => lab14("std") },
    { id: "ext", title: "Extended ACLs 104 and 105 on R1", desc: "Block HTTPS from 192.168.10.0/24 to the web server, and block pings from 192.168.12.0/24 to PC4 (192.169.11.1).", start: () => lab14(""), finish: () => lab14("ext") },
    { id: "telnet", title: "Telnet only from one host", desc: "PC6 (192.169.10.1) may telnet to R2 at 192.170.10.1 but nowhere else (ACL 106 on R2 Gig0/2). ACL 107 with access-class guards R2's vty lines the same way.", start: () => lab14(""), finish: () => lab14("telnet") },
  ];

  /* Lab 15: NAT and PAT */
  function lab15(finished) {
    const n = Net();
    add(n, "router", "R1", 160, 130, { model: "1841" }); add(n, "router", "R2", 400, 250, { model: "1841" }); add(n, "router", "R3", 160, 380, { model: "1841" });
    add(n, "router", "ISP", 650, 250, { model: "1841" });
    add(n, "pc", "PC1", 40, 40); add(n, "pc", "PC3", 40, 470);
    add(n, "switch", "SW2", 400, 420, { model: "2960" }); add(n, "pc", "PC2", 320, 520); add(n, "server", "local.pka", 490, 520);
    add(n, "switch", "SW-ISP", 830, 250, { model: "2960" }); add(n, "server", "cisco.pka", 900, 120); add(n, "pc", "PC4", 900, 380);
    wire(n, "PC1", "Fa0", "R1", "Fa0/0", { cable: "cross" }); wire(n, "PC3", "Fa0", "R3", "Fa0/0", { cable: "cross" });
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R2" }); wire(n, "R3", "Se0/0/0", "R2", "Se0/0/1", { dce: "R2" });
    wire(n, "R2", "Fa0/0", "SW2", "Fa0/1"); wire(n, "PC2", "Fa0", "SW2", "Fa0/2"); wire(n, "local.pka", "Fa0", "SW2", "Fa0/3");
    wire(n, "R2", "Se0/1/0", "ISP", "Se0/0/0", { dce: "ISP" });
    wire(n, "ISP", "Fa0/0", "SW-ISP", "Fa0/1"); wire(n, "cisco.pka", "Fa0", "SW-ISP", "Fa0/2"); wire(n, "PC4", "Fa0", "SW-ISP", "Fa0/3");
    ip(n, "PC1", "192.168.10.10", M24, "192.168.10.1", "209.165.201.30");
    ip(n, "PC3", "192.168.30.10", M24, "192.168.30.1", "209.165.201.30");
    ip(n, "PC2", "192.168.20.10", M24, "192.168.20.1", "209.165.201.30");
    ip(n, "local.pka", "192.168.20.254", M24, "192.168.20.1");
    ip(n, "cisco.pka", "209.165.201.30", "255.255.255.224", "209.165.201.1");
    ip(n, "PC4", "209.165.201.10", "255.255.255.224", "209.165.201.1", "209.165.201.30");
    const c = NC.byName(n, "cisco.pka");
    c.svc.dns = { on: true, recs: [{ name: "cisco.pka", ip: "209.165.201.30" }, { name: "local.pka", ip: "209.165.202.130" }] };
    c.svc.http.html = "<h1>cisco.pka</h1><p>An outside web server on the ISP's network. Inside hosts reach it through R2's NAT.</p>";
    NC.byName(n, "local.pka").svc.http.html = "<h1>local.pka</h1><p>An inside web server (192.168.20.254). Outside users reach it at 209.165.202.130 through static NAT on R2.</p>";
    cfg(n, "R1", "hostname R1\ninterface fa0/0\nip address 192.168.10.1 255.255.255.0\nno shutdown\ninterface se0/0/0\nip address 10.1.1.1 255.255.255.252\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 10.1.1.2");
    cfg(n, "R3", "hostname R3\ninterface fa0/0\nip address 192.168.30.1 255.255.255.0\nno shutdown\ninterface se0/0/0\nip address 10.2.2.1 255.255.255.252\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 10.2.2.2");
    cfg(n, "R2", "hostname R2\ninterface fa0/0\nip address 192.168.20.1 255.255.255.0\nno shutdown\ninterface se0/0/0\nip address 10.1.1.2 255.255.255.252\nclock rate 64000\nno shutdown\ninterface se0/0/1\nip address 10.2.2.2 255.255.255.252\nclock rate 64000\nno shutdown\ninterface se0/1/0\nip address 209.165.200.225 255.255.255.252\nno shutdown\nexit\nip route 192.168.10.0 255.255.255.0 10.1.1.1\nip route 192.168.30.0 255.255.255.0 10.2.2.1\nip route 0.0.0.0 0.0.0.0 209.165.200.226");
    cfg(n, "ISP", "hostname ISP\ninterface se0/0/0\nip address 209.165.200.226 255.255.255.252\nclock rate 64000\nno shutdown\ninterface fa0/0\nip address 209.165.201.1 255.255.255.224\nno shutdown\nexit\nip route 209.165.202.128 255.255.255.252 209.165.200.225");
    if (finished) cfg(n, "R2", `ip access-list standard R2NAT
permit 192.168.10.0 0.0.0.255
permit 192.168.20.0 0.0.0.255
permit 192.168.30.0 0.0.0.255
exit
ip nat pool R2POOL 209.165.202.129 209.165.202.129 netmask 255.255.255.252
ip nat inside source list R2NAT pool R2POOL overload
ip nat inside source static 192.168.20.254 209.165.202.130
interface fa0/0
ip nat inside
interface s0/0/0
ip nat inside
interface s0/0/1
ip nat inside
interface s0/1/0
ip nat outside`);
    return done(n);
  }
  P[15] = [{ id: "nat", title: "PAT and static NAT on R2", desc: "Inside hosts share one public address (209.165.202.129) to reach cisco.pka; local.pka is published as 209.165.202.130.", start: () => lab15(false), finish: () => lab15(true) }];

  /* "Try this" buttons shown beside each network (device names must match the preset) */
  const TRY = {
    "1/home": [{ label: "Ping google.com's address from PC0", ping: ["PC0", "74.125.24.100"] }, { label: "Open http://google.com on PC0", web: ["PC0", "http://google.com"] }, { label: "tracert yahoo.com on PC0", cli: ["PC0", "tracert yahoo.com"], why: "Shows each router on the way." }, { label: "arp -a on PC0", cli: ["PC0", "arp -a"] }],
    "2/cables": [{ label: "Ping Dell from HP", ping: ["HP", "192.168.1.2"] }, { label: "Ping PC1 from PC0", ping: ["PC0", "192.168.2.2"] }],
    "3/dns": [{ label: "Browse to www.mypage.com from PC0", web: ["PC0", "http://www.mypage.com"] }, { label: "show ip interface brief on Router0", cli: ["Router0", "enable\nshow ip interface brief"] }],
    "3/star": [{ label: "Ping PC2 from PC0", ping: ["PC0", "10.0.0.3"] }],
    "3/bus": [{ label: "Ping PC2 from PC0", ping: ["PC0", "10.0.0.3"], why: "Watch the frame reach every PC on the shared cable." }],
    "3/ring": [{ label: "Ping PC2 from PC0", ping: ["PC0", "10.0.0.3"] }, { label: "Watch the spanning-tree election", stp: true, why: "A ring is a loop, so one port must block." }],
    "3/mesh": [{ label: "Ping PC2 from PC0", ping: ["PC0", "10.0.0.3"] }, { label: "Watch the spanning-tree election", stp: true }],
    "4/server": [{ label: "PC0 asks for an address by DHCP", dhcp: "PC0" }, { label: "ipconfig /all on PC0", cli: ["PC0", "ipconfig /all"] }],
    "4/router": [{ label: "PC0 asks for an address by DHCP", dhcp: "PC0" }, { label: "show ip dhcp binding on the router", cli: ["DHCP-server", "enable\nshow ip dhcp binding"] }, { label: "Browse to www.cisco.com from PC0", web: ["PC0", "http://www.cisco.com"] }],
    "5/intra": [{ label: "Ping PC4 (same VLAN) from PC1", ping: ["PC1", "10.0.0.4"] }, { label: "Ping PC5 (other VLAN) from PC1", ping: ["PC1", "10.0.0.5"], why: "Fails: VLANs keep the traffic apart." }, { label: "show vlan brief on Switch0", cli: ["Switch0", "enable\nshow vlan brief"] }],
    "6/inter": [{ label: "Ping across VLANs, PC1 to PC6", ping: ["PC1", "30.0.0.2"] }, { label: "show ip route on Router0", cli: ["Router0", "enable\nshow ip route"] }],
    "7/stp": [{ label: "Watch the spanning-tree election", stp: true }, { label: "show spanning-tree on SwitchA", cli: ["SwitchA", "enable\nshow spanning-tree"] }, { label: "Make SwitchA the root", cli: ["SwitchA", "enable\nconfigure terminal\nspanning-tree vlan 1 root primary\nend"], why: "Watch the ports change roles and wait 30 s." }, { label: "Ping Server0 from PC1", ping: ["PC1", "192.168.0.1"] }],
    "8/rstp": [{ label: "Unplug SwitchC Fa0/1", cut: ["SwitchC", "Fa0/1"], why: "With PVST+ the blocked port takes 50 s to forward." }, { label: "Ping Server0 from PC1", ping: ["PC1", "192.168.0.1"] }, { label: "Skip ahead 30 s", ff: 30 }, { label: "show spanning-tree on SwitchA", cli: ["SwitchA", "enable\nshow spanning-tree"] }],
    "8/backup": [{ label: "Watch the spanning-tree election", stp: true }, { label: "show spanning-tree on SwitchA", cli: ["SwitchA", "enable\nshow spanning-tree"] }],
    "10/static": [{ label: "Ping across the serial link", ping: ["PC0", "192.168.30.1"] }, { label: "show ip route on Lahore", cli: ["Lahore", "enable\nshow ip route"] }],
    "10/rip1": [{ label: "Watch the RIP updates", routing: "rip" }, { label: "show ip route on Lahore", cli: ["Lahore", "enable\nshow ip route"] }, { label: "Ping across the serial link", ping: ["PC0", "192.168.30.1"] }],
    "10/rip2": [{ label: "Watch the RIP updates", routing: "rip" }, { label: "show ip protocols on Karachi", cli: ["Karachi", "enable\nshow ip protocols"] }],
    "11/ospf": [{ label: "Watch OSPF build its neighbors", routing: "ospf" }, { label: "show ip ospf neighbor on RouterA", cli: ["RouterA", "enable\nshow ip ospf neighbor"] }, { label: "show ip route on RouterA", cli: ["RouterA", "enable\nshow ip route"] }],
    "11/eigrp": [{ label: "Watch the EIGRP updates", routing: "eigrp" }, { label: "show ip route on RouterB", cli: ["RouterB", "enable\nshow ip route"] }],
    "11/tri": [{ label: "show ip route on R1", cli: ["R1", "enable\nshow ip route"] }, { label: "Unplug R1 Fa0/1", cut: ["R1", "Fa0/1"], why: "OSPF moves the route to the serial path." }, { label: "show ip route on R1 again", cli: ["R1", "show ip route"] }],
    "12/ios": [{ label: "show flash: on Router0", cli: ["Router0", "enable\nshow flash:"] }, { label: "Ping the TFTP server from Router0", cli: ["Router0", "ping 10.0.0.1"] }],
    "13/fr": [{ label: "Ping PC1 (behind R1) from PC2 (behind R2)", ping: ["PC2", "10.0.0.1"] }, { label: "show frame-relay map on R4", cli: ["R4", "enable\nshow frame-relay map"] }],
    "14/std": [{ label: "Ping the web server from PC1", ping: ["PC1", "192.169.10.10"], why: "Blocked by ACL 10." }, { label: "Ping the web server from PC2", ping: ["PC2", "192.169.10.10"] }, { label: "show access-lists on R2", cli: ["R2", "enable\nshow access-lists"] }],
    "14/ext": [{ label: "Open https://192.169.10.10 on PC1", web: ["PC1", "https://192.169.10.10"], why: "Blocked by ACL 104." }, { label: "Open http://192.169.10.10 on PC1", web: ["PC1", "http://192.169.10.10"] }, { label: "Ping PC4 from PC2", ping: ["PC2", "192.169.11.1"], why: "Blocked by ACL 105." }],
    "14/telnet": [{ label: "Telnet to R2 from PC6", cli: ["PC6", "telnet 192.170.10.1\ncisco\nexit"], why: "The password is cisco." }, { label: "Telnet from PC6 to R1", cli: ["PC6", "telnet 10.0.0.1"], why: "ACL 106 on R2 stops PC6 telnetting anywhere but R2." }],
    "15/nat": [{ label: "Open http://cisco.pka on PC1", web: ["PC1", "http://cisco.pka"] }, { label: "show ip nat translations on R2", cli: ["R2", "enable\nshow ip nat translations"] }, { label: "Open http://local.pka on PC4", web: ["PC4", "http://local.pka"], why: "Reaches the inside server through static NAT." }],
  };
  Object.entries(TRY).forEach(([k, v]) => { const [lab, id] = k.split("/"); const p = (P[lab] || []).find(x => x.id === id); if (p) p.try = v; });

  NC.PRESETS = P;
  NC.makeNet = { Net, add, wire, ip, cfg, done, dhcpOn, fresh };
})(typeof window !== "undefined" ? window : globalThis);

/* NetLab presets for the Data Communication & Computer Networks labs: each lab's network as a start and a finish.
   The finished networks are configured by typing the lab's own commands into the simulated devices. */
(function (root) {
  "use strict";
  const NC = root.NETCORE || require("../../cn/js/netcore.js");
  if (!NC.makeNet) { require("../../cn/js/netsim.js"); require("../../cn/js/netcli.js"); require("../../cn/js/presets.js"); }
  const { Net, add, wire, ip, cfg, done, dhcpOn, fresh } = NC.makeNet;
  const P = {};
  const M24 = "255.255.255.0", M30 = "255.255.255.252";
  const base = (h, extra = "") => `hostname ${h}
no ip domain-lookup
enable secret class
line console 0
password cisco
login
line vty 0 4
password cisco
login
${extra}`;

  /* Lab 1: a subnetted 192.168.0.0/24 on one router, and a VLSM plan for three routers */
  function lab1(finished) {
    const n = Net();
    add(n, "pc", "PC-A", 100, 330); add(n, "switch", "S1", 280, 330, { model: "2960" });
    add(n, "router", "R1", 480, 180, { model: "1941" }); add(n, "pc", "PC-B", 720, 330);
    wire(n, "PC-A", "Fa0", "S1", "Fa0/6"); wire(n, "R1", "G0/1", "S1", "Fa0/5"); wire(n, "R1", "G0/0", "PC-B", "Fa0");
    if (!finished) return done(fresh(n));
    ip(n, "PC-A", "192.168.0.62", "255.255.255.224", "192.168.0.33"); ip(n, "PC-B", "192.168.0.30", "255.255.255.224", "192.168.0.1");
    cfg(n, "R1", base("R1", `interface g0/0
ip address 192.168.0.1 255.255.255.224
no shutdown
interface g0/1
ip address 192.168.0.33 255.255.255.224
no shutdown
interface lo0
ip address 192.168.0.65 255.255.255.224
interface lo1
ip address 192.168.0.97 255.255.255.224`));
    return done(n);
  }
  function lab1v(finished) {
    const n = Net();
    add(n, "router", "HQ", 480, 120, { model: "1941" }); add(n, "router", "BR1", 250, 330, { model: "1941" }); add(n, "router", "BR2", 710, 330, { model: "1941" });
    add(n, "switch", "HQ-LAN0", 380, 40, { model: "2960" }); add(n, "switch", "HQ-LAN1", 580, 40, { model: "2960" });
    add(n, "switch", "BR1-LAN0", 90, 260, { model: "2960" }); add(n, "switch", "BR1-LAN1", 120, 420, { model: "2960" });
    add(n, "switch", "BR2-LAN0", 870, 260, { model: "2960" }); add(n, "switch", "BR2-LAN1", 840, 420, { model: "2960" });
    wire(n, "HQ", "G0/0", "HQ-LAN0", "G0/1"); wire(n, "HQ", "G0/1", "HQ-LAN1", "G0/1");
    wire(n, "BR1", "G0/0", "BR1-LAN0", "G0/1"); wire(n, "BR1", "G0/1", "BR1-LAN1", "G0/1");
    wire(n, "BR2", "G0/0", "BR2-LAN0", "G0/1"); wire(n, "BR2", "G0/1", "BR2-LAN1", "G0/1");
    wire(n, "HQ", "Se0/0/0", "BR1", "Se0/0/0", { dce: "HQ" }); wire(n, "HQ", "Se0/0/1", "BR2", "Se0/0/1", { dce: "HQ" });
    wire(n, "BR1", "Se0/0/1", "BR2", "Se0/0/0", { dce: "BR1" });
    if (!finished) return done(fresh(n));
    cfg(n, "HQ", base("HQ", `interface g0/0
ip address 172.16.128.1 255.255.192.0
no shutdown
interface g0/1
ip address 172.16.192.1 255.255.224.0
no shutdown
interface s0/0/0
ip address 172.16.254.1 255.255.255.252
clock rate 128000
no shutdown
interface s0/0/1
ip address 172.16.254.5 255.255.255.252
clock rate 128000
no shutdown`));
    cfg(n, "BR1", base("BR1", `interface g0/1
ip address 172.16.224.1 255.255.240.0
no shutdown
interface g0/0
ip address 172.16.240.1 255.255.248.0
no shutdown
interface s0/0/0
ip address 172.16.254.2 255.255.255.252
no shutdown
interface s0/0/1
ip address 172.16.254.9 255.255.255.252
clock rate 128000
no shutdown`));
    cfg(n, "BR2", base("BR2", `interface g0/1
ip address 172.16.248.1 255.255.252.0
no shutdown
interface g0/0
ip address 172.16.252.1 255.255.254.0
no shutdown
interface s0/0/0
ip address 172.16.254.10 255.255.255.252
no shutdown
interface s0/0/1
ip address 172.16.254.6 255.255.255.252
no shutdown`));
    return done(n);
  }
  P[1] = [
    { id: "subnets", title: "192.168.0.0/24 cut into /27 subnets", desc: "R1 uses the first address of four /27 subnets: G0/0 for PC-B's LAN, G0/1 for PC-A's LAN behind S1, and loopbacks 0 and 1 for two more LANs. Two /27 subnets stay free.", start: () => lab1(false), finish: () => lab1(true) },
    { id: "vlsm", title: "The VLSM plan for HQ, BR1 and BR2", desc: "172.16.128.0/17 split by size: /18 and /19 at HQ, /20 and /21 at BR1, /22 and /23 at BR2, and three /30 serial links. Only the interfaces are configured; routing between the routers comes in later labs.", start: () => lab1v(false), finish: () => lab1v(true) },
  ];

  /* Lab 2: basic Cisco IOS configuration */
  function lab2(finished) {
    const n = Net();
    add(n, "pc", "PC1", 90, 330); add(n, "switch", "S1", 260, 330, { model: "2960" });
    add(n, "router", "R1", 430, 170, { model: "1841" }); add(n, "router", "R2", 730, 170, { model: "1841" }); add(n, "pc", "PC2", 900, 330);
    wire(n, "R1", "Fa0/0", "S1", "Fa0/1"); wire(n, "PC1", "Fa0", "S1", "Fa0/2");
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R1" });
    wire(n, "PC2", "Fa0", "R2", "Fa0/0", { cable: "cross" });
    if (!finished) return done(fresh(n));
    ip(n, "PC1", "192.168.1.10", M24, "192.168.1.1"); ip(n, "PC2", "192.168.3.10", M24, "192.168.3.1");
    cfg(n, "R1", base("R1", `banner motd #Authorized access only#
interface fa0/0
description R1 LAN
ip address 192.168.1.1 255.255.255.0
no shutdown
interface s0/0/0
description Link to R2
ip address 192.168.2.1 255.255.255.0
clock rate 64000
no shutdown`));
    cfg(n, "R2", base("R2", `banner motd #Authorized access only#
interface s0/0/0
description Link to R1
ip address 192.168.2.2 255.255.255.0
no shutdown
interface fa0/0
description R2 LAN
ip address 192.168.3.1 255.255.255.0
no shutdown`));
    return done(n);
  }
  P[2] = [{ id: "ios", title: "Two routers, a switch and two PCs", desc: "Give R1 and R2 their names, passwords, banner and interface addresses, set the clock rate on R1's serial (DCE) end, save, then ping each neighbour. There is no route between the two LANs yet: that comes in Lab 4.", start: () => lab2(false), finish: () => lab2(true) }];

  /* Lab 3: VLANs and trunking */
  function lab3(finished, desirable) {
    const n = Net();
    add(n, "switch", "S1", 300, 170, { model: "2960" }); add(n, "switch", "S2", 640, 170, { model: "2960" });
    add(n, "pc", "PC-A", 300, 380); add(n, "pc", "PC-B", 560, 380); add(n, "pc", "PC-C", 760, 380);
    wire(n, "S1", "Fa0/1", "S2", "Fa0/1"); wire(n, "PC-A", "Fa0", "S1", "Fa0/6"); wire(n, "PC-B", "Fa0", "S2", "Fa0/11"); wire(n, "PC-C", "Fa0", "S2", "Fa0/18");
    ip(n, "PC-A", "192.168.10.3", M24, "192.168.10.1"); ip(n, "PC-B", "192.168.10.4", M24, "192.168.10.1"); ip(n, "PC-C", "192.168.20.3", M24, "192.168.20.1");
    const sw = (h, a) => cfg(n, h, base(h, `interface vlan 1
ip address 192.168.1.${a} 255.255.255.0
no shutdown`));
    sw("S1", 11); sw("S2", 12);
    if (!finished) return done(n);
    const vl = "vlan 10\nname Student\nvlan 20\nname Faculty\nvlan 99\nname Management\nexit";
    cfg(n, "S1", `${vl}
interface f0/6
switchport mode access
switchport access vlan 10
interface vlan 1
no ip address
shutdown
interface vlan 99
ip address 192.168.1.11 255.255.255.0
no shutdown
interface f0/1
${desirable ? "switchport mode dynamic desirable" : "switchport mode trunk\nswitchport trunk native vlan 99"}`);
    cfg(n, "S2", `${vl}
interface range f0/11-24
switchport mode access
switchport access vlan 10
interface f0/18
switchport access vlan 20
interface vlan 1
no ip address
shutdown
interface vlan 99
ip address 192.168.1.12 255.255.255.0
no shutdown
${desirable ? "" : "interface f0/1\nswitchport mode trunk\nswitchport trunk native vlan 99"}`);
    return done(n);
  }
  P[3] = [
    { id: "vlans", title: "Two switches, three VLANs, one trunk", desc: "Make VLANs 10, 20 and 99, put PC-A and PC-B in VLAN 10 and PC-C in VLAN 20, move the switches' addresses to VLAN 99 and make Fa0/1 a trunk. PC-A then reaches PC-B but not PC-C.", start: () => lab3(false), finish: () => lab3(true) },
    { id: "dtp", title: "The same network with DTP forming the trunk", desc: "S1 Fa0/1 is dynamic desirable and S2 Fa0/1 is left at dynamic auto, so the two switches agree to trunk by themselves. Compare show interfaces trunk with the first network.", start: () => lab3(true, true), finish: () => lab3(true, true) },
  ];

  /* Lab 4: static and default routes */
  function lab4(finished) {
    const n = Net();
    add(n, "pc", "PC-A", 80, 340); add(n, "switch", "S1", 240, 340, { model: "2960" }); add(n, "router", "R1", 400, 180, { model: "2911" });
    add(n, "router", "R3", 700, 180, { model: "2911" }); add(n, "switch", "S3", 860, 340, { model: "2960" }); add(n, "pc", "PC-C", 1020, 340);
    wire(n, "R1", "Gig0/1", "S1", "Fa0/5"); wire(n, "PC-A", "Fa0", "S1", "Fa0/6");
    wire(n, "R1", "Se0/0/1", "R3", "Se0/0/0", { dce: "R3" });
    wire(n, "R3", "Gig0/1", "S3", "Fa0/5"); wire(n, "PC-C", "Fa0", "S3", "Fa0/18");
    ip(n, "PC-A", "192.168.0.10", M24, "192.168.0.1"); ip(n, "PC-C", "192.168.1.10", M24, "192.168.1.1");
    cfg(n, "R1", base("R1", `interface g0/1
ip address 192.168.0.1 255.255.255.0
no shutdown
interface s0/0/1
ip address 10.1.1.1 255.255.255.252
no shutdown`));
    cfg(n, "R3", base("R3", `interface g0/1
ip address 192.168.1.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 10.1.1.2 255.255.255.252
clock rate 128000
no shutdown
interface lo0
ip address 209.165.200.225 255.255.255.224
interface lo1
ip address 198.133.219.1 255.255.255.0`));
    if (!finished) return done(n);
    cfg(n, "R1", "ip route 192.168.1.0 255.255.255.0 10.1.1.2\nip route 0.0.0.0 0.0.0.0 s0/0/1");
    cfg(n, "R3", "ip route 192.168.0.0 255.255.255.0 s0/0/0");
    return done(n);
  }
  P[4] = [{ id: "static", title: "R1 and R3 with two LANs and two loopbacks", desc: "Add a recursive static route on R1, a directly connected static route on R3, then a default route on R1 so PC-A reaches R3's loopbacks.", start: () => lab4(false), finish: () => lab4(true) }];

  /* Lab 5: RIP version 2 and a discontiguous network */
  function lab5(stage) {
    const n = Net();
    add(n, "router", "R1", 260, 200, { model: "1841" }); add(n, "router", "R2", 520, 110, { model: "1841" }); add(n, "router", "R3", 780, 200, { model: "1841" });
    add(n, "pc", "PC1", 110, 340); add(n, "pc", "PC2", 300, 400); add(n, "pc", "PC3", 520, 300); add(n, "pc", "PC4", 860, 380);
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R1" }); wire(n, "R2", "Se0/0/1", "R3", "Se0/0/1", { dce: "R2" });
    wire(n, "PC1", "Fa0", "R1", "Fa0/0", { cable: "cross" }); wire(n, "PC2", "Fa0", "R1", "Fa0/1", { cable: "cross" });
    wire(n, "PC3", "Fa0", "R2", "Fa0/0", { cable: "cross" }); wire(n, "PC4", "Fa0", "R3", "Fa0/0", { cable: "cross" });
    ip(n, "PC1", "172.30.1.10", M24, "172.30.1.1"); ip(n, "PC2", "172.30.2.10", M24, "172.30.2.1"); ip(n, "PC3", "10.1.0.10", "255.255.0.0", "10.1.0.1"); ip(n, "PC4", "172.30.100.10", M24, "172.30.100.1");
    cfg(n, "R1", base("R1", `interface fa0/0
ip address 172.30.1.1 255.255.255.0
no shutdown
interface fa0/1
ip address 172.30.2.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 209.165.200.230 255.255.255.252
clock rate 64000
no shutdown`));
    cfg(n, "R2", base("R2", `interface fa0/0
ip address 10.1.0.1 255.255.0.0
no shutdown
interface s0/0/0
ip address 209.165.200.229 255.255.255.252
no shutdown
interface s0/0/1
ip address 209.165.200.233 255.255.255.252
clock rate 64000
no shutdown`));
    cfg(n, "R3", base("R3", `interface fa0/0
ip address 172.30.100.1 255.255.255.0
no shutdown
interface s0/0/1
ip address 209.165.200.234 255.255.255.252
no shutdown
interface lo0
ip address 172.30.110.1 255.255.255.0
interface lo1
ip address 172.30.200.17 255.255.255.240
interface lo2
ip address 172.30.200.33 255.255.255.240`));
    if (stage === 0) return done(n);
    const v2 = stage === 2 ? "version 2\nno auto-summary\n" : "";
    cfg(n, "R1", `router rip\n${v2}network 172.30.0.0\nnetwork 209.165.200.0`);
    cfg(n, "R2", `router rip\n${v2}network 10.0.0.0\nnetwork 209.165.200.0`);
    cfg(n, "R3", `router rip\n${v2}network 172.30.0.0\nnetwork 209.165.200.0`);
    return done(n);
  }
  P[5] = [
    { id: "ripv2", title: "Three routers, 172.30.0.0 split by R2", desc: "Turn on RIP everywhere, see R2 get two equal routes to 172.30.0.0/16, then switch to version 2 and turn off auto-summary so every subnet is carried with its own mask.", start: () => lab5(0), finish: () => lab5(2) },
    { id: "ripv1", title: "RIP version 1: the discontiguous problem", desc: "RIPv1 is running. R1 and R3 both summarise to 172.30.0.0/16, so R2 load-shares between them and half the pings from PC3 to PC1 or PC4 go the wrong way.", start: () => lab5(1), finish: () => lab5(2) },
  ];

  /* Lab 6: EIGRP */
  function lab6(finished) {
    const n = Net();
    add(n, "router", "R1", 260, 160, { model: "1841" }); add(n, "router", "R2", 760, 160, { model: "1841" }); add(n, "router", "R3", 510, 400, { model: "1841" });
    add(n, "pc", "PC1", 90, 300); add(n, "pc", "PC2", 930, 300); add(n, "pc", "PC3", 510, 560);
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R1" }); wire(n, "R1", "Se0/0/1", "R3", "Se0/0/0", { dce: "R3" }); wire(n, "R2", "Se0/0/1", "R3", "Se0/0/1", { dce: "R2" });
    wire(n, "PC1", "Fa0", "R1", "Fa0/0", { cable: "cross" }); wire(n, "PC2", "Fa0", "R2", "Fa0/0", { cable: "cross" }); wire(n, "PC3", "Fa0", "R3", "Fa0/0", { cable: "cross" });
    ip(n, "PC1", "172.16.1.10", M24, "172.16.1.1"); ip(n, "PC2", "172.16.2.10", M24, "172.16.2.1"); ip(n, "PC3", "192.168.1.10", M24, "192.168.1.1");
    cfg(n, "R1", base("R1", `interface fa0/0
ip address 172.16.1.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 172.16.3.1 255.255.255.252
clock rate 64000
no shutdown
interface s0/0/1
ip address 192.168.10.5 255.255.255.252
no shutdown`));
    cfg(n, "R2", base("R2", `interface fa0/0
ip address 172.16.2.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 172.16.3.2 255.255.255.252
no shutdown
interface s0/0/1
ip address 192.168.10.9 255.255.255.252
clock rate 64000
no shutdown
interface lo1
ip address 10.1.1.1 255.255.255.252`));
    cfg(n, "R3", base("R3", `interface fa0/0
ip address 192.168.1.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 192.168.10.6 255.255.255.252
clock rate 64000
no shutdown
interface s0/0/1
ip address 192.168.10.10 255.255.255.252
no shutdown`));
    if (!finished) return done(n);
    cfg(n, "R1", `router eigrp 1
network 172.16.1.0 0.0.0.255
network 172.16.3.0 0.0.0.3
network 192.168.10.4 0.0.0.3
no auto-summary
interface s0/0/0
bandwidth 64`);
    cfg(n, "R2", `router eigrp 1
network 172.16.2.0 0.0.0.255
network 172.16.3.0 0.0.0.3
network 192.168.10.8 0.0.0.3
no auto-summary
redistribute static
interface s0/0/0
bandwidth 64
interface s0/0/1
bandwidth 1024
ip route 0.0.0.0 0.0.0.0 loopback1`);
    cfg(n, "R3", `interface lo1
ip address 192.168.2.1 255.255.255.0
interface lo2
ip address 192.168.3.1 255.255.255.0
router eigrp 1
network 192.168.1.0
network 192.168.2.0
network 192.168.3.0
network 192.168.10.4 0.0.0.3
network 192.168.10.8 0.0.0.3
no auto-summary
interface s0/0/0
ip summary-address eigrp 1 192.168.0.0 255.255.252.0
interface s0/0/1
bandwidth 1024
ip summary-address eigrp 1 192.168.0.0 255.255.252.0`);
    return done(n);
  }
  P[6] = [{ id: "eigrp", title: "Three routers in a triangle", desc: "Run EIGRP AS 1 with wildcard masks, set the real bandwidths, look at successors and feasible successors, summarise R3's networks to 192.168.0.0/22 and spread R2's default route.", start: () => lab6(false), finish: () => lab6(true) }];

  /* Lab 7: VTP and inter-VLAN routing */
  function lab7(finished) {
    const n = Net();
    add(n, "router", "R1", 510, 70, { model: "2811" }); add(n, "server", "Server", 820, 70);
    add(n, "switch", "S1", 510, 220, { model: "2960" }); add(n, "switch", "S2", 280, 370, { model: "2960" }); add(n, "switch", "S3", 740, 370, { model: "2960" });
    add(n, "pc", "PC1", 110, 520); add(n, "pc", "PC2", 280, 540); add(n, "pc", "PC3", 450, 520);
    wire(n, "R1", "Fa0/0", "S1", "Fa0/5"); wire(n, "R1", "Fa0/1", "Server", "Fa0", { cable: "cross" });
    wire(n, "S1", "Fa0/1", "S2", "Fa0/1"); wire(n, "S1", "Fa0/2", "S3", "Fa0/2");
    wire(n, "PC1", "Fa0", "S2", "Fa0/11"); wire(n, "PC2", "Fa0", "S2", "Fa0/18"); wire(n, "PC3", "Fa0", "S2", "Fa0/6");
    ip(n, "PC1", "172.17.10.21", M24, "172.17.10.1"); ip(n, "PC2", "172.17.20.22", M24, "172.17.20.1"); ip(n, "PC3", "172.17.30.23", M24, "172.17.30.1"); ip(n, "Server", "172.17.50.254", M24, "172.17.50.1");
    ["S1", "S2", "S3"].forEach(s => cfg(n, s, base(s)));
    cfg(n, "R1", base("R1"));
    if (!finished) return done(n);
    cfg(n, "S1", `vtp mode server
vtp domain Lab6
vtp password cisco
vlan 99
name management
vlan 10
name faculty-staff
vlan 20
name students
vlan 30
name guest
exit
interface range fa0/1-5
switchport mode trunk
switchport trunk native vlan 99
interface vlan 99
ip address 172.17.99.11 255.255.255.0
no shutdown
ip default-gateway 172.17.99.1`);
    ["S2", "S3"].forEach((s, k) => cfg(n, s, `vtp mode client
vtp domain Lab6
vtp password cisco
interface range fa0/1-5
switchport mode trunk
switchport trunk native vlan 99
interface vlan 99
ip address 172.17.99.${12 + k} 255.255.255.0
no shutdown
ip default-gateway 172.17.99.1`));
    cfg(n, "S2", `interface range fa0/6-10
switchport mode access
switchport access vlan 30
interface range fa0/11-17
switchport mode access
switchport access vlan 10
interface range fa0/18-24
switchport mode access
switchport access vlan 20`);
    cfg(n, "R1", `interface fa0/0
no shutdown
interface fa0/0.1
encapsulation dot1q 1
ip address 172.17.1.1 255.255.255.0
interface fa0/0.10
encapsulation dot1q 10
ip address 172.17.10.1 255.255.255.0
interface fa0/0.20
encapsulation dot1q 20
ip address 172.17.20.1 255.255.255.0
interface fa0/0.30
encapsulation dot1q 30
ip address 172.17.30.1 255.255.255.0
interface fa0/0.99
encapsulation dot1q 99 native
ip address 172.17.99.1 255.255.255.0
interface fa0/1
ip address 172.17.50.1 255.255.255.0
no shutdown`);
    return done(n);
  }
  P[7] = [{ id: "intervlan", title: "Router on a stick with three switches and VTP", desc: "S1 is the VTP server for domain Lab6; S2 and S3 learn its VLANs. R1 routes between VLANs 10, 20 and 30 through one trunk, and reaches the server on Fa0/1.", start: () => lab7(false), finish: () => lab7(true) }];

  /* Labs 8 and 9: OSPF */
  function lab8(stage) {
    const n = Net();
    add(n, "router", "R1", 260, 160, { model: "1841" }); add(n, "router", "R2", 760, 160, { model: "1841" }); add(n, "router", "R3", 510, 400, { model: "1841" });
    add(n, "pc", "PC1", 90, 300); add(n, "pc", "PC2", 930, 300); add(n, "pc", "PC3", 510, 560);
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R1" }); wire(n, "R1", "Se0/0/1", "R3", "Se0/0/0", { dce: "R3" }); wire(n, "R2", "Se0/0/1", "R3", "Se0/0/1", { dce: "R2" });
    wire(n, "PC1", "Fa0", "R1", "Fa0/0", { cable: "cross" }); wire(n, "PC2", "Fa0", "R2", "Fa0/0", { cable: "cross" }); wire(n, "PC3", "Fa0", "R3", "Fa0/0", { cable: "cross" });
    ip(n, "PC1", "172.16.1.20", "255.255.255.240", "172.16.1.17"); ip(n, "PC2", "10.10.10.10", M24, "10.10.10.1"); ip(n, "PC3", "172.16.1.35", "255.255.255.248", "172.16.1.33");
    cfg(n, "R1", base("R1", `interface fa0/0
ip address 172.16.1.17 255.255.255.240
no shutdown
interface s0/0/0
ip address 192.168.10.1 255.255.255.252
clock rate 64000
no shutdown
interface s0/0/1
ip address 192.168.10.5 255.255.255.252
no shutdown`));
    cfg(n, "R2", base("R2", `interface fa0/0
ip address 10.10.10.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 192.168.10.2 255.255.255.252
no shutdown
interface s0/0/1
ip address 192.168.10.9 255.255.255.252
clock rate 64000
no shutdown`));
    cfg(n, "R3", base("R3", `interface fa0/0
ip address 172.16.1.33 255.255.255.248
no shutdown
interface s0/0/0
ip address 192.168.10.6 255.255.255.252
clock rate 64000
no shutdown
interface s0/0/1
ip address 192.168.10.10 255.255.255.252
no shutdown`));
    if (stage === 0) return done(n);
    cfg(n, "R1", "interface lo0\nip address 10.1.1.1 255.255.255.255\nrouter ospf 1\nnetwork 172.16.1.16 0.0.0.15 area 0\nnetwork 192.168.10.0 0.0.0.3 area 0\nnetwork 192.168.10.4 0.0.0.3 area 0");
    cfg(n, "R2", "interface lo0\nip address 10.2.2.2 255.255.255.255\nrouter ospf 1\nnetwork 10.10.10.0 0.0.0.255 area 0\nnetwork 192.168.10.0 0.0.0.3 area 0\nnetwork 192.168.10.8 0.0.0.3 area 0");
    cfg(n, "R3", "interface lo0\nip address 10.3.3.3 255.255.255.255\nrouter ospf 1\nnetwork 172.16.1.32 0.0.0.7 area 0\nnetwork 192.168.10.4 0.0.0.3 area 0\nnetwork 192.168.10.8 0.0.0.3 area 0");
    if (stage === 1) return done(n);
    cfg(n, "R1", "interface s0/0/0\nbandwidth 64\nip ospf hello-interval 5\nip ospf dead-interval 20\ninterface s0/0/1\nbandwidth 64\ninterface lo1\nip address 172.30.1.1 255.255.255.252\nip route 0.0.0.0 0.0.0.0 loopback1\nrouter ospf 1\ndefault-information originate\nauto-cost reference-bandwidth 10000");
    cfg(n, "R2", "interface s0/0/0\nbandwidth 64\nip ospf hello-interval 5\nip ospf dead-interval 20\ninterface s0/0/1\nbandwidth 64\nrouter ospf 1\nauto-cost reference-bandwidth 10000");
    cfg(n, "R3", "interface s0/0/0\nip ospf cost 1562\ninterface s0/0/1\nip ospf cost 1562\nrouter ospf 1\nauto-cost reference-bandwidth 10000");
    return done(n);
  }
  P[8] = [
    { id: "ospf", title: "Three routers in a triangle (Lab 8)", desc: "Turn on OSPF process 1 in area 0 with wildcard masks, add loopbacks so each router ID is stable, and read the neighbour table and the O routes.", start: () => lab8(0), finish: () => lab8(1) },
    { id: "tuning", title: "The same network, tuned (Lab 9)", desc: "Set the real 64 kbps bandwidths, a cost of 1562 on R3, a default route from R1's loopback1 spread with default-information originate, a 10000 reference bandwidth and 5/20 second timers on the R1 to R2 link.", start: () => lab8(1), finish: () => lab8(2) },
  ];

  /* Lab 10: DHCP on a router */
  function lab10(finished) {
    const n = Net();
    add(n, "pc", "PC1", 90, 230); add(n, "pc", "PC2", 90, 410); add(n, "switch", "S1", 260, 320, { model: "2960" });
    add(n, "router", "Campus", 470, 320, { model: "1841" }); add(n, "router", "ISP", 760, 320, { model: "1841" }); add(n, "server", "DNS-Server", 940, 170);
    wire(n, "PC1", "Fa0", "S1", "Fa0/2"); wire(n, "PC2", "Fa0", "S1", "Fa0/3"); wire(n, "Campus", "Fa0/0", "S1", "Fa0/1");
    wire(n, "Campus", "Se0/0/0", "ISP", "Se0/0/0", { dce: "ISP" }); wire(n, "ISP", "Fa0/0", "DNS-Server", "Fa0", { cable: "cross" });
    dhcpOn(n, "PC1"); dhcpOn(n, "PC2");
    ip(n, "DNS-Server", "172.16.1.2", M30, "172.16.1.1");
    const s = NC.byName(n, "DNS-Server"); s.svc.dns.on = true; s.svc.dns.recs = [{ name: "www.foo.com", ip: "172.16.1.2" }]; s.svc.http.html = "<h1>foo.com</h1><p>The campus web page, reached by name through the DNS server the DHCP pool hands out.</p>";
    cfg(n, "Campus", base("campus", `interface fa0/0
ip address 172.16.12.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 172.16.1.6 255.255.255.252
no shutdown`));
    cfg(n, "ISP", base("ISP", `interface s0/0/0
ip address 172.16.1.5 255.255.255.252
clock rate 64000
no shutdown
interface fa0/0
ip address 172.16.1.1 255.255.255.252
no shutdown
interface lo0
ip address 199.99.9.33 255.255.255.224`));
    if (!finished) return done(n);
    cfg(n, "ISP", "ip route 172.16.12.0 255.255.255.0 172.16.1.6");
    cfg(n, "Campus", `ip route 0.0.0.0 0.0.0.0 172.16.1.5
ip dhcp pool campus
network 172.16.12.0 255.255.255.0
default-router 172.16.12.1
dns-server 172.16.1.2
domain-name foo.com
netbios-name-server 172.16.1.10
ip dhcp excluded-address 172.16.12.1 172.16.12.10`);
    return done(n);
  }
  P[10] = [{ id: "dhcp", title: "A campus router that hands out addresses", desc: "Add the static and default routes, then a DHCP pool on the campus router with 172.16.12.1 to .10 kept back. The two PCs are set to obtain an address automatically.", start: () => lab10(false), finish: () => lab10(true) }];

  /* Lab 11: frame relay */
  function lab11(stage, pvc2) {
    const n = Net();
    add(n, "pc", "PC1", 80, 330); add(n, "switch", "S1", 230, 330, { model: "2960" }); add(n, "router", "R1", 400, 200, { model: "1841" });
    add(n, "cloud", "FR-Switch", 620, 120); add(n, "router", "R2", 840, 200, { model: "1841" });
    wire(n, "PC1", "Fa0", "S1", "Fa0/2"); wire(n, "R1", "Fa0/0", "S1", "Fa0/1");
    wire(n, "R1", "Se0/0/1", "FR-Switch", "Serial0", { dce: "FR-Switch" }); wire(n, "R2", "Se0/0/1", "FR-Switch", "Serial1", { dce: "FR-Switch" });
    const c = NC.byName(n, "FR-Switch"); c.ifs.forEach(i => i.dlcis = []);
    c.frmap = [{ a: "Serial0", ad: 102, b: "Serial1", bd: 201 }];
    if (stage === 2 || pvc2) c.frmap.push({ a: "Serial0", ad: 112, b: "Serial1", bd: 212 });
    ip(n, "PC1", "192.168.10.10", M24, "192.168.10.1");
    cfg(n, "S1", base("S1", "interface vlan 1\nip address 192.168.10.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.10.1"));
    cfg(n, "R1", base("R1", `interface fa0/0
ip address 192.168.10.1 255.255.255.0
no shutdown
interface s0/0/1
ip address 10.1.1.1 255.255.255.252
router eigrp 1
no auto-summary
network 10.0.0.0
network 192.168.10.0`));
    cfg(n, "R2", base("R2", `interface s0/0/1
ip address 10.1.1.2 255.255.255.252
interface lo0
ip address 209.165.200.225 255.255.255.224
router eigrp 1
no auto-summary
network 10.0.0.0
network 209.165.200.0`));
    if (stage === 0) return done(n);
    cfg(n, "R1", "interface s0/0/1\nencapsulation frame-relay\nno frame-relay inverse-arp\nframe-relay map ip 10.1.1.2 102 broadcast\nno shutdown");
    cfg(n, "R2", "interface s0/0/1\nencapsulation frame-relay\nno frame-relay inverse-arp\nframe-relay map ip 10.1.1.1 201 broadcast\nno shutdown");
    if (stage === 1) return done(n);
    cfg(n, "R1", "interface s0/0/1.112 point-to-point\nip address 10.1.1.5 255.255.255.252\nframe-relay interface-dlci 112");
    cfg(n, "R2", "interface s0/0/1.212 point-to-point\nip address 10.1.1.6 255.255.255.252\nframe-relay interface-dlci 212");
    return done(n);
  }
  P[11] = [
    { id: "fr", title: "R1 and R2 through a frame relay switch", desc: "The frame relay switch (shown as a cloud) connects DLCI 102 on its Serial0 to DLCI 201 on its Serial1. Turn on frame relay on both routers with a static map that carries broadcasts, so EIGRP can form a neighbour.", start: () => lab11(0), finish: () => lab11(1) },
    { id: "subif", title: "A second PVC on point-to-point subinterfaces", desc: "The switch also connects DLCI 112 to DLCI 212. R1 S0/0/1.112 (10.1.1.5) and R2 S0/0/1.212 (10.1.1.6) use it as a point-to-point link.", start: () => lab11(1, true), finish: () => lab11(2) },
  ];

  /* Lab 12: static and dynamic NAT */
  function lab12(finished) {
    const n = Net();
    add(n, "server", "PC-A", 90, 220); add(n, "pc", "PC-B", 90, 430); add(n, "switch", "S1", 260, 320, { model: "2960" });
    add(n, "router", "Gateway", 470, 320, { model: "2911" }); add(n, "router", "ISP", 780, 320, { model: "2911" });
    wire(n, "PC-A", "Fa0", "S1", "Fa0/6"); wire(n, "PC-B", "Fa0", "S1", "Fa0/18"); wire(n, "Gateway", "Gig0/1", "S1", "Fa0/5");
    wire(n, "Gateway", "Se0/0/1", "ISP", "Se0/0/0", { dce: "ISP" });
    ip(n, "PC-A", "192.168.1.20", M24, "192.168.1.1"); ip(n, "PC-B", "192.168.1.21", M24, "192.168.1.1");
    const a = NC.byName(n, "PC-A"); a.svc.http.html = "<h1>PC-A web server</h1><p>Inside address 192.168.1.20, published to the Internet as 209.165.200.225 by static NAT.</p>";
    cfg(n, "Gateway", base("Gateway", `interface g0/1
ip address 192.168.1.1 255.255.255.0
no shutdown
interface s0/0/1
ip address 209.165.201.18 255.255.255.252
no shutdown
ip route 0.0.0.0 0.0.0.0 209.165.201.17`));
    cfg(n, "ISP", base("ISP", `interface s0/0/0
ip address 209.165.201.17 255.255.255.252
clock rate 128000
no shutdown
interface lo0
ip address 192.31.7.1 255.255.255.0
username webuser privilege 15 secret webpass
ip http server
ip http authentication local
ip route 209.165.200.224 255.255.255.224 209.165.201.18`));
    if (!finished) return done(n);
    cfg(n, "Gateway", `ip nat inside source static 192.168.1.20 209.165.200.225
interface g0/1
ip nat inside
interface s0/0/1
ip nat outside
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat pool public_access 209.165.200.242 209.165.200.254 netmask 255.255.255.224
ip nat inside source list 1 pool public_access`);
    return done(n);
  }
  P[12] = [{ id: "nat", title: "An inside LAN behind the Gateway router", desc: "Publish PC-A's web server as 209.165.200.225 with static NAT, then give the other inside hosts addresses from the pool 209.165.200.242 to .254. The ISP router's loopback 192.31.7.1 stands for the Internet and serves a web page.", start: () => lab12(false), finish: () => lab12(true) }];

  /* Lab 13: an extended ACL */
  function lab13(stage) {
    const n = Net();
    add(n, "pc", "Host1", 90, 220); add(n, "pc", "Host2", 90, 430); add(n, "switch", "S1", 260, 320, { model: "2960" });
    add(n, "router", "R1", 470, 320, { model: "1841" }); add(n, "router", "R2", 760, 320, { model: "1841" }); add(n, "server", "Server", 940, 320);
    wire(n, "Host1", "Fa0", "S1", "Fa0/3"); wire(n, "Host2", "Fa0", "S1", "Fa0/2"); wire(n, "R1", "Fa0/0", "S1", "Fa0/1");
    wire(n, "R1", "Se0/0/0", "R2", "Se0/0/0", { dce: "R1" }); wire(n, "Server", "Fa0", "R2", "Fa0/0", { cable: "cross" });
    ip(n, "Host1", "192.168.1.5", M24, "192.168.1.1"); ip(n, "Host2", "192.168.1.6", M24, "192.168.1.1"); ip(n, "Server", "172.17.1.1", "255.255.0.0", "172.17.0.1");
    const s = NC.byName(n, "Server"); s.svc.telnet = true; s.svc.http.html = "<h1>Lab server</h1><p>172.17.1.1: web, FTP and Telnet are what ACL 110 sorts out.</p>";
    cfg(n, "R1", base("R1", `interface fa0/0
ip address 192.168.1.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 192.168.5.1 255.255.255.252
clock rate 64000
no shutdown
router rip
network 192.168.1.0
network 192.168.5.0`));
    cfg(n, "R2", base("R2", `interface fa0/0
ip address 172.17.0.1 255.255.0.0
no shutdown
interface s0/0/0
ip address 192.168.5.2 255.255.255.252
no shutdown
router rip
network 192.168.5.0
network 172.17.0.0`));
    if (stage === 0) return done(n);
    const log = stage === 2 ? " log" : "";
    cfg(n, "R1", `access-list 110 permit tcp host 192.168.1.5 host 172.17.1.1 eq www${log}
access-list 110 permit tcp host 192.168.1.5 host 172.17.1.1 eq ftp${log}
access-list 110 permit tcp host 192.168.1.6 host 172.17.1.1 eq telnet${log}
access-list 110 deny ip any any${log}
interface fa0/0
ip access-group 110 in`);
    return done(n);
  }
  P[13] = [
    { id: "acl", title: "Two hosts, a router with ACL 110, a server", desc: "Host1 may use the web and FTP on the server, Host2 only Telnet, and everything else from the LAN is dropped as it enters R1 Fa0/0.", start: () => lab13(0), finish: () => lab13(1) },
    { id: "log", title: "The same ACL with log on every line", desc: "Each line ends in log, so R1 prints a %SEC-6 message whenever a packet matches. Try a web request from Host1 and a ping from Host2, then look at R1's command line.", start: () => lab13(2), finish: () => lab13(2) },
  ];

  /* Lab 16: ping and traceroute */
  function lab16(fixed) {
    const n = Net();
    add(n, "pc", "PC-A", 80, 330); add(n, "switch", "S1", 230, 330, { model: "2960" }); add(n, "router", "LOCAL", 390, 180, { model: "2911" });
    add(n, "router", "ISP", 620, 100, { model: "2911" }); add(n, "router", "REMOTE", 850, 180, { model: "2911" }); add(n, "switch", "S3", 1010, 330, { model: "2960" }); add(n, "pc", "PC-C", 1160, 330);
    wire(n, "PC-A", "Fa0", "S1", "Fa0/6"); wire(n, "LOCAL", "Gig0/1", "S1", "Fa0/5");
    wire(n, "LOCAL", "Se0/0/0", "ISP", "Se0/0/0", { dce: "LOCAL" }); wire(n, "REMOTE", "Se0/0/1", "ISP", "Se0/0/1", { dce: "ISP" });
    wire(n, "REMOTE", "Gig0/1", "S3", "Fa0/5"); wire(n, "PC-C", "Fa0", "S3", "Fa0/18");
    ip(n, "PC-A", "192.168.1.3", M24, "192.168.1.1"); ip(n, "PC-C", "192.168.3.3", M24, "192.168.3.1");
    cfg(n, "S1", base("S1", "interface vlan 1\nip address 192.168.1.11 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1"));
    cfg(n, "S3", base("S3", "interface vlan 1\nip address 192.168.3.11 255.255.255.0\nno shutdown\nip default-gateway 192.168.3.1"));
    cfg(n, "LOCAL", base("LOCAL", `interface g0/1
ip address 192.168.1.1 255.255.255.0
no shutdown
interface s0/0/0
ip address 10.1.1.1 255.255.255.252
clock rate 56000
no shutdown
router eigrp 1
network 192.168.1.0 0.0.0.255
network 10.1.1.0 0.0.0.3
no auto-summary
ip host REMOTE 10.2.2.1 192.168.3.1
ip host ISP 10.1.1.2 10.2.2.2
ip host LOCAL 192.168.1.1 10.1.1.1
ip host PC-C 192.168.3.3
ip host PC-A 192.168.1.3
ip host S1 192.168.1.11
ip host S3 192.168.3.11`));
    cfg(n, "ISP", base("ISP", `interface s0/0/0
ip address 10.1.1.2 255.255.255.252
no shutdown
interface s0/0/1
ip address 10.2.2.2 255.255.255.252
clock rate 56000
no shutdown
router eigrp 1
network 10.1.1.0 0.0.0.3
network 10.2.2.0 0.0.0.3
no auto-summary`));
    cfg(n, "REMOTE", base("REMOTE", `interface g0/1
ip address ${fixed ? "192.168.3.1" : "192.168.8.1"} 255.255.255.0
no shutdown
interface s0/0/1
ip address 10.2.2.1 255.255.255.252
no shutdown
router eigrp 1
network 10.2.2.0 0.0.0.3
network 192.168.3.0 0.0.0.255
no auto-summary`));
    return done(n);
  }
  P[16] = [
    { id: "ping", title: "Three routers end to end", desc: "Everything works: ping and trace from PC-A, the switches and the routers. LOCAL knows every device by name (ip host), so try ping PC-C and traceroute REMOTE on LOCAL.", start: () => lab16(true), finish: () => lab16(true) },
    { id: "fault", title: "A fault to find: REMOTE G0/1 has the wrong address", desc: "PC-A cannot reach PC-C. Use ping and tracert from PC-A, then show ip interface brief on REMOTE, to find that G0/1 is 192.168.8.1 instead of 192.168.3.1, and fix it.", start: () => lab16(false), finish: () => lab16(true) },
  ];

  const TRY = {
    "1/subnets": [{ label: "Ping PC-B from PC-A", ping: ["PC-A", "192.168.0.30"], why: "Two /27 subnets, joined by R1." }, { label: "Ping R1's Lo1 from PC-A", ping: ["PC-A", "192.168.0.97"] }, { label: "show ip interface brief on R1", cli: ["R1", "enable\nshow ip interface brief"] }, { label: "show ip route on R1", cli: ["R1", "enable\nshow ip route"], why: "Every subnet has the /27 mask." }],
    "1/vlsm": [{ label: "show ip interface brief on HQ", cli: ["HQ", "enable\nshow ip interface brief"] }, { label: "show ip route on BR1", cli: ["BR1", "enable\nshow ip route"], why: "Six masks, from /20 to /30." }, { label: "Ping BR2 from BR1", cli: ["BR1", "enable\nping 172.16.254.10"] }],
    "2/ios": [{ label: "Ping R2 from R1", cli: ["R1", "enable\nping 192.168.2.2"] }, { label: "Ping R1 from PC1", ping: ["PC1", "192.168.1.1"] }, { label: "show ip interface brief on R1", cli: ["R1", "enable\nshow ip interface brief"] }, { label: "Ping PC2 from PC1", ping: ["PC1", "192.168.3.10"], why: "It fails: neither router knows the other LAN yet." }],
    "3/vlans": [{ label: "Ping PC-B from PC-A", ping: ["PC-A", "192.168.10.4"], why: "Same VLAN, across the trunk." }, { label: "Ping PC-C from PC-A", ping: ["PC-A", "192.168.20.3"], why: "Different VLAN and no router: it fails." }, { label: "Ping S2 from S1", cli: ["S1", "enable\nping 192.168.1.12"] }, { label: "show vlan brief on S2", cli: ["S2", "enable\nshow vlan brief"] }, { label: "show interfaces trunk on S1", cli: ["S1", "enable\nshow interfaces trunk"] }],
    "3/dtp": [{ label: "show interfaces trunk on S1", cli: ["S1", "enable\nshow interfaces trunk"], why: "Mode reads desirable." }, { label: "Ping PC-B from PC-A", ping: ["PC-A", "192.168.10.4"] }],
    "4/static": [{ label: "Ping R3's Lo1 from PC-A", ping: ["PC-A", "198.133.219.1"] }, { label: "show ip route on R1", cli: ["R1", "enable\nshow ip route"] }, { label: "tracert PC-C from PC-A", cli: ["PC-A", "tracert 192.168.1.10"] }],
    "5/ripv2": [{ label: "Ping PC4 from PC1", ping: ["PC1", "172.30.100.10"] }, { label: "show ip route on R2", cli: ["R2", "enable\nshow ip route"], why: "Every 172.30 subnet with its own mask." }, { label: "show ip protocols on R1", cli: ["R1", "enable\nshow ip protocols"] }],
    "5/ripv1": [{ label: "show ip route on R2", cli: ["R2", "enable\nshow ip route"], why: "Two equal routes to 172.30.0.0/16." }, { label: "Ping PC1 from PC3", ping: ["PC3", "172.30.1.10"] }, { label: "Ping PC4 from PC3", ping: ["PC3", "172.30.100.10"] }],
    "6/eigrp": [{ label: "show ip eigrp topology on R1", cli: ["R1", "enable\nshow ip eigrp topology"] }, { label: "show ip route on R1", cli: ["R1", "enable\nshow ip route"], why: "Look for 192.168.0.0/22 and D*EX 0.0.0.0/0." }, { label: "show ip route on R3", cli: ["R3", "enable\nshow ip route"], why: "The summary points to Null0 on R3." }, { label: "Ping PC3 from PC1", ping: ["PC1", "192.168.1.10"] }],
    "7/intervlan": [{ label: "Ping PC2 from PC1", ping: ["PC1", "172.17.20.22"], why: "VLAN 10 to VLAN 20 through R1's subinterfaces." }, { label: "Browse to the server from PC3", web: ["PC3", "http://172.17.50.254"] }, { label: "show vtp status on S3", cli: ["S3", "enable\nshow vtp status"] }, { label: "show vlan brief on S3", cli: ["S3", "enable\nshow vlan brief"], why: "S3 learned these VLANs from S1." }],
    "8/ospf": [{ label: "show ip ospf neighbor on R1", cli: ["R1", "enable\nshow ip ospf neighbor"] }, { label: "show ip route on R2", cli: ["R2", "enable\nshow ip route"] }, { label: "show ip protocols on R1", cli: ["R1", "enable\nshow ip protocols"], why: "The router ID is the loopback address." }, { label: "Ping PC3 from PC1", ping: ["PC1", "172.16.1.35"] }],
    "8/tuning": [{ label: "show ip ospf interface s0/0/0 on R1", cli: ["R1", "enable\nshow ip ospf interface s0/0/0"] }, { label: "show ip route on R3", cli: ["R3", "enable\nshow ip route"], why: "Look for O*E2 0.0.0.0/0." }, { label: "show ip ospf neighbor on R2", cli: ["R2", "enable\nshow ip ospf neighbor"] }],
    "10/dhcp": [{ label: "Ask for an address on PC1", cli: ["PC1", "ipconfig /renew"] }, { label: "ipconfig /all on PC1", cli: ["PC1", "ipconfig /all"] }, { label: "show ip dhcp binding on Campus", cli: ["Campus", "enable\nshow ip dhcp binding"] }, { label: "Browse to www.foo.com from PC1", web: ["PC1", "http://www.foo.com"] }],
    "11/fr": [{ label: "show frame-relay map on R1", cli: ["R1", "enable\nshow frame-relay map"] }, { label: "show frame-relay pvc on R2", cli: ["R2", "enable\nshow frame-relay pvc"] }, { label: "show ip eigrp neighbors on R1", cli: ["R1", "enable\nshow ip eigrp neighbors"] }, { label: "Ping R2's loopback from PC1", ping: ["PC1", "209.165.200.225"] }],
    "11/subif": [{ label: "Ping 10.1.1.6 from R1", cli: ["R1", "enable\nping 10.1.1.6"] }, { label: "show frame-relay pvc on R1", cli: ["R1", "enable\nshow frame-relay pvc"] }],
    "12/nat": [{ label: "Browse to 192.31.7.1 from PC-B", web: ["PC-B", "http://192.31.7.1"] }, { label: "show ip nat translations on Gateway", cli: ["Gateway", "enable\nshow ip nat translations"] }, { label: "Ping 209.165.200.225 from ISP", cli: ["ISP", "enable\nping 209.165.200.225"], why: "Static NAT lets the outside reach PC-A." }],
    "13/acl": [{ label: "Browse to the server from Host1", web: ["Host1", "http://172.17.1.1"] }, { label: "Browse to the server from Host2", web: ["Host2", "http://172.17.1.1"], why: "Host2 may only use Telnet." }, { label: "Ping the server from Host1", ping: ["Host1", "172.17.1.1"] }, { label: "show access-lists on R1", cli: ["R1", "enable\nshow access-lists"] }],
    "13/log": [{ label: "Browse to the server from Host1", web: ["Host1", "http://172.17.1.1"] }, { label: "Ping the server from Host2", ping: ["Host2", "172.17.1.1"] }, { label: "show access-lists on R1", cli: ["R1", "enable\nshow access-lists"], why: "R1 also prints the log messages." }],
    "16/ping": [{ label: "tracert PC-C from PC-A", cli: ["PC-A", "tracert 192.168.3.3"] }, { label: "traceroute PC-C by name on LOCAL", cli: ["LOCAL", "enable\ntraceroute PC-C"] }, { label: "Ping REMOTE 500 times from LOCAL", cli: ["LOCAL", "enable\nping 192.168.3.1 repeat 500"] }, { label: "Ping S3 from S1", cli: ["S1", "enable\nping 192.168.3.11"] }],
    "16/fault": [{ label: "Ping PC-C from PC-A", ping: ["PC-A", "192.168.3.3"] }, { label: "tracert PC-C from PC-A", cli: ["PC-A", "tracert 192.168.3.3"] }, { label: "show ip interface brief on REMOTE", cli: ["REMOTE", "enable\nshow ip interface brief"] }],
  };
  Object.entries(TRY).forEach(([k, v]) => { const [lab, id] = k.split("/"); const p = (P[lab] || []).find(x => x.id === id); if (p) p.try = v; });

  NC.COURSES = NC.COURSES || {};
  NC.COURSES.dccn = P;
})(typeof window !== "undefined" ? window : globalThis);

/* NetLab editor: draw, edit and animate a network in the page (needs netcore.js, netsim.js, netcli.js, presets.js).
   NETUI.mount(el, {lab, title}) builds the editor for one lab's presets. */
(function () {
  "use strict";
  const NC = window.NETCORE;
  const $ = (r, s) => r.querySelector(s), $$ = (r, s) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SVGNS = "http://www.w3.org/2000/svg";
  const KIND = { data: "var(--accent)", reply: "#2f9e44", arp: "#e09b2d", dhcp: "#8e5bd0", rip: "#1f86c8", ospf: "#1f86c8", eigrp: "#1f86c8", bpdu: "#c2553b", err: "#d9480f" };
  const KIND_NAME = { data: "Packet", reply: "Reply", arp: "ARP", dhcp: "DHCP", rip: "RIP update", ospf: "OSPF", eigrp: "EIGRP", bpdu: "BPDU", err: "ICMP error" };

  /* ---------------- device icons (48 x 48, centred on 0,0) ---------------- */
  const ICON = {
    router: '<circle r="20" class="nl-body"/><ellipse cy="-4" rx="20" ry="7" class="nl-top"/><path d="M-11 -4h8m-3 -3l3 3-3 3M11 -4h-8m3 -3l-3 3 3 3" class="nl-mark"/>',
    switch: '<rect x="-23" y="-13" width="46" height="26" rx="4" class="nl-body"/><path d="M-13 -5h18m-4 -3.5l4 3.5-4 3.5M13 5h-18m4 -3.5l-4 3.5 4 3.5" class="nl-mark"/>',
    hub: '<rect x="-20" y="-10" width="40" height="20" rx="3" class="nl-body"/><path d="M-12 0h24M-6 -5v10M6 -5v10" class="nl-mark"/>',
    pc: '<rect x="-17" y="-17" width="34" height="23" rx="2.5" class="nl-body"/><rect x="-13.5" y="-13.5" width="27" height="16" class="nl-screen"/><path d="M-6 10h12M0 6v4" class="nl-mark nl-dark"/>',
    laptop: '<rect x="-14" y="-15" width="28" height="19" rx="2" class="nl-body"/><rect x="-11" y="-12" width="22" height="13" class="nl-screen"/><path d="M-19 7h38l-3 5h-32z" class="nl-body"/>',
    server: '<rect x="-12" y="-21" width="24" height="42" rx="2.5" class="nl-body"/><path d="M-7 -13h14M-7 -6h14M-7 1h14" class="nl-mark"/><circle cx="6" cy="13" r="2" class="nl-led"/>',
    cloud: '<path d="M-22 10c-7 0-9-10-2-12-1-8 9-12 14-6 3-8 17-7 17 2 7-1 10 9 4 13z" class="nl-body"/><text y="6" class="nl-cloudtxt">FR</text>',
  };
  const PALETTE = [["pc", "", "PC"], ["laptop", "", "Laptop"], ["server", "", "Server"], ["switch", "2960", "Switch 2960"], ["switch", "PT", "Switch-PT"], ["router", "2811", "Router 2811"], ["router", "2911", "Router 2911"], ["router", "PT", "Router-PT"], ["hub", "", "Hub"], ["cloud", "", "Frame relay cloud"]];
  const NAMEBASE = { pc: "PC", laptop: "Laptop", server: "Server", switch: "Switch", router: "Router", hub: "Hub", cloud: "Cloud" };

  function mount(root, opts) {
    const lab = opts.lab, course = opts.course || "cn", presets = ((course === "cn" ? NC.PRESETS : (NC.COURSES || {})[course]) || {})[lab] || [];
    if (!presets.length || root._netlab) return;
    const st = { net: null, pi: 0, sel: null, selLink: null, tool: "select", add: null, cable: "auto", pending: null, undo: [], speed: 1, anim: null, queue: [], log: [], pdus: [], tab: {}, labels: true, step: false, zoom: 1, pan: [0, 0] };
    const key = i => `netlab-${course}-${lab}-${presets[i].id}`;
    root._netlab = st;

    root.classList.add("netlab");
    root.innerHTML = `
      <div class="nl-bar">
        <label class="nl-preset"><span class="sr">Network</span><select data-a="preset">${presets.map((p, i) => `<option value="${i}">${esc(p.title)}</option>`).join("")}</select></label>
        <span class="nl-grp">
          <button type="button" data-a="load-start" title="Load this lab's starting network">Start</button>
          <button type="button" data-a="load-finish" title="Load the finished, working network">Finished</button>
        </span>
        <span class="nl-grp nl-tools" role="group" aria-label="Tools">
          <button type="button" data-tool="select" class="on" title="Select and move (drag devices)">Select</button>
          <button type="button" data-tool="cable" title="Connect two devices with a cable">Cable</button>
          <button type="button" data-tool="pdu" title="Send a ping: click the source, then the destination">Ping</button>
          <button type="button" data-tool="delete" title="Delete a device or a cable">Delete</button>
        </span>
        <label class="nl-cab" title="Cable type"><span class="sr">Cable type</span><select data-a="cable">
          <option value="auto">Cable: automatic</option><option value="straight">Copper straight-through</option><option value="cross">Copper cross-over</option><option value="serial">Serial (DCE at first end)</option></select></label>
        <details class="nl-add"><summary>Add device</summary><div class="nl-pal">${PALETTE.map(([t, m, l]) => `<button type="button" data-addt="${t}" data-addm="${m}"><svg viewBox="-26 -26 52 52" aria-hidden="true">${ICON[t]}</svg><span>${l}</span></button>`).join("")}</div></details>
        <span class="nl-grp nl-right">
          <button type="button" data-a="undo" title="Undo">Undo</button>
          <button type="button" data-a="zoomout" title="Zoom out">−</button><button type="button" data-a="fit" title="Fit to view">Fit</button><button type="button" data-a="zoomin" title="Zoom in">+</button>
          <button type="button" data-a="full" title="Full screen">⛶</button>
        </span>
      </div>
      <p class="nl-desc"></p>
      <div class="nl-main">
        <div class="nl-stage">
          <svg class="nl-svg" role="img" aria-label="Network diagram"><g class="nl-links"></g><g class="nl-devs"></g><g class="nl-toks"></g></svg>
          <div class="nl-hint" aria-live="polite"></div>
          <div class="nl-clock" title="Simulation time"><span>Sim time</span> <b>0:00</b> <button type="button" data-a="ff" title="Skip ahead 30 seconds (spanning tree timers)">+30 s</button></div>
          <div class="nl-pop" hidden></div>
        </div>
        <aside class="nl-side"></aside>
      </div>
      <div class="nl-play">
        <div class="nl-caption" aria-live="polite">Pick a tool or click a device. Pings, DHCP and routing updates play here as moving packets.</div>
        <div class="nl-ctl">
          <button type="button" data-a="pause" title="Pause or play">⏸</button>
          <button type="button" data-a="next" title="Next step">Next ▸</button>
          <label class="nl-stepmode"><input type="checkbox" data-a="stepmode"> step by step</label>
          <label class="nl-speed">speed <input type="range" min="0.25" max="3" step="0.25" value="1" data-a="speed"></label>
          <button type="button" data-a="clearlog" title="Clear the event list">Clear</button>
        </div>
        <ol class="nl-log"></ol>
      </div>
      <div class="nl-foot">
        <button type="button" data-a="export">Export file</button>
        <label class="nl-import">Import file<input type="file" accept=".json,application/json" data-a="import" hidden></label>
        <button type="button" data-a="share">Copy share link</button>
        <button type="button" data-a="reset">Reset to start</button>
        <label><input type="checkbox" data-a="labels" checked> port labels</label>
        <span class="nl-saved" aria-live="polite"></span>
      </div>`;
    const svg = $(root, ".nl-svg"), gL = $(root, ".nl-links"), gD = $(root, ".nl-devs"), gT = $(root, ".nl-toks"), side = $(root, ".nl-side"), pop = $(root, ".nl-pop"), hint = $(root, ".nl-hint"), cap = $(root, ".nl-caption"), logEl = $(root, ".nl-log");

    /* ---------------- loading and saving ---------------- */
    function setNet(n, keepView) {
      st.net = n; st.sel = null; st.selLink = null; st.pending = null; NC.touch(n);
      if (!keepView) fit();
      render(); panel();
    }
    function loadPreset(i, which) {
      st.pi = i; $(root, '[data-a="preset"]').value = i;
      $(root, ".nl-desc").textContent = presets[i].desc || "";
      let n = null;
      if (!which) { try { const s = JSON.parse(localStorage.getItem(key(i)) || "null"); if (s && s.net) { n = s.net; } } catch (e) { } }
      if (!n) n = which === "finish" ? presets[i].finish() : presets[i].start();
      st.undo = []; st.log = []; st.pdus = []; logEl.innerHTML = ""; st.queue = []; gT.innerHTML = ""; cap.textContent = "Pick a tool or click a device. Pings, DHCP and routing updates play here as moving packets."; cap.classList.remove("bad");
      setNet(n);
      if (which) save();
      tryList();
    }
    let saveT = 0;
    function save() {
      clearTimeout(saveT);
      saveT = setTimeout(() => { try { localStorage.setItem(key(st.pi), JSON.stringify({ net: st.net, at: Date.now() })); $(root, ".nl-saved").textContent = "Saved in this browser"; } catch (e) { } }, 400);
    }
    function snap() { st.undo.push(JSON.stringify(st.net)); if (st.undo.length > 40) st.undo.shift(); }
    // every change goes through here: snapshot for undo, spanning-tree timers, redraw, save
    function change(fn, o = {}) {
      if (!o.noUndo) snap();
      const before = NC.cache(st.net).stp;
      const r = fn();
      NC.touch(st.net);
      const ev = NC.stpAfterChange(st.net, before);
      ev.filter(e => e.wait).forEach(e => logNote({ note: `${NC.nm(NC.dev(st.net, e.sw))} ${NC.shortIf(e.port)} becomes ${e.to === "root" ? "a root port" : "a designated port"} and waits ${e.wait} s (${e.wait >= 30 ? "listening, then learning" : "rapid sync"}) before it forwards.`, dev: e.sw }));
      render(); if (!o.keepPanel) panel(); save();
      return r;
    }

    /* ---------------- view ---------------- */
    function bounds() {
      const ds = st.net.devices; if (!ds.length) return [0, 0, 900, 500];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      ds.forEach(d => { x0 = Math.min(x0, d.x); y0 = Math.min(y0, d.y); x1 = Math.max(x1, d.x); y1 = Math.max(y1, d.y); });
      (st.net.notes || []).forEach(n => { y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); });
      return [x0 - 70, y0 - 60, Math.max(320, x1 - x0 + 140), Math.max(240, y1 - y0 + 130)];
    }
    let vb = [0, 0, 900, 500];
    function fit() { vb = bounds(); applyVB(); }
    function applyVB() { svg.setAttribute("viewBox", vb.map(v => Math.round(v)).join(" ")); }
    function zoom(f) { const cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2; vb[2] /= f; vb[3] /= f; vb[0] = cx - vb[2] / 2; vb[1] = cy - vb[3] / 2; applyVB(); }
    function toSvg(e) { if (!svg.createSVGPoint) return { x: 0, y: 0 }; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const q = p.matrixTransform(m.inverse()); return { x: q.x, y: q.y }; }

    /* ---------------- drawing ---------------- */
    function linkGeom(l) {
      const A = NC.dev(st.net, l.a[0]), B = NC.dev(st.net, l.b[0]);
      const same = st.net.links.filter(x => (x.a[0] === l.a[0] && x.b[0] === l.b[0]) || (x.a[0] === l.b[0] && x.b[0] === l.a[0]));
      const k = same.indexOf(l), off = same.length > 1 ? (k - (same.length - 1) / 2) * 16 : 0;
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const sgn = l.a[0] < l.b[0] ? 1 : -1;
      return { ax: A.x + nx * off * sgn, ay: A.y + ny * off * sgn, bx: B.x + nx * off * sgn, by: B.y + ny * off * sgn, len, ux: dx / len, uy: dy / len };
    }
    function endState(d, port, up) {
      if (!up) return "down";
      if (d.type === "switch") {
        const i = NC.iface(d, port), v = NC.swMode(st.net, d, i) === "trunk" ? 1 : (i.vlan || 1);
        const s = NC.portState(st.net, d, port, v);
        if (s === "BLK") return "blk"; if (s === "LSN" || s === "LRN") return "lrn";
      }
      return "up";
    }
    function render() {
      const n = st.net;
      let L = "";
      n.links.forEach(l => {
        const A = NC.dev(n, l.a[0]), B = NC.dev(n, l.b[0]); if (!A || !B) return;
        const g = linkGeom(l), ls = NC.linkState(n, l);
        const cls = `nl-link ${l.cable} ${ls.up ? "up" : "down"}${st.selLink === l.id ? " sel" : ""}`;
        let path = `M${g.ax} ${g.ay}L${g.bx} ${g.by}`;
        if (l.cable === "serial") { const mx = (g.ax + g.bx) / 2, my = (g.ay + g.by) / 2, px = -g.uy * 7, py = g.ux * 7; path = `M${g.ax} ${g.ay}L${mx - g.ux * 6 + px} ${my - g.uy * 6 + py}L${mx + g.ux * 6 - px} ${my + g.uy * 6 - py}L${g.bx} ${g.by}`; }
        L += `<g class="${cls}" data-link="${l.id}"><path d="${path}" class="nl-hit"/><path d="${path}" class="nl-wire"/>`;
        [[A, l.a[1], g.ax, g.ay, 1], [B, l.b[1], g.bx, g.by, -1]].forEach(([D, p, x, y, s]) => {
          const r = D.type === "cloud" ? 30 : 30, ex = x + g.ux * r * s, ey = y + g.uy * r * s;
          const es = endState(D, p, ls.up);
          L += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.2" class="nl-led ${es}"><title>${esc(NC.nm(D) + " " + p + ": " + ({ up: "up", down: "down", blk: "blocking (spanning tree)", lrn: "listening/learning (spanning tree)" }[es]))}</title></circle>`;
          if (st.labels) { const tx = x + g.ux * (r + 16) * s - g.uy * 10, ty = y + g.uy * (r + 16) * s + g.ux * 10 + 3; L += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" class="nl-port">${esc(NC.shortIf(p))}</text>`; }
          if (l.cable === "serial" && (l.dce || l.a[0]) === D.id) L += `<text x="${(x + g.ux * 46 * s + g.uy * 12).toFixed(1)}" y="${(y + g.uy * 46 * s - g.ux * 12 + 3).toFixed(1)}" class="nl-port nl-dce">DCE</text>`;
        });
        L += "</g>";
      });
      (n.notes || []).forEach(t => L += `<text x="${t.x}" y="${t.y}" class="nl-note">${esc(t.text)}</text>`);
      gL.innerHTML = L;
      let D = "";
      n.devices.forEach(d => {
        const extra = d.type === "router" && d.boot === "rommon" ? " rommon" : "";
        const sub = d.type === "router" || d.type === "switch" ? (d.model ? (d.type === "router" ? (d.model === "PT" ? "Router-PT" : d.model) : (d.model === "PT" ? "Switch-PT" : d.model)) : "") : isHostT(d) ? (d.ifs[0].ip || (d.dhcp ? "DHCP" : "no IP")) : "";
        D += `<g class="nl-dev ${d.type}${st.sel === d.id ? " sel" : ""}${st.pending && st.pending.dev === d.id ? " pend" : ""}${extra}" data-dev="${d.id}" transform="translate(${d.x} ${d.y})" tabindex="0" role="button" aria-label="${esc(d.name)}">
          <circle r="30" class="nl-halo"/>${ICON[d.type]}<text y="${d.type === "server" ? 37 : 34}" class="nl-name">${esc(d.name)}</text>${sub ? `<text y="${d.type === "server" ? 50 : 47}" class="nl-sub">${esc(sub)}</text>` : ""}</g>`;
      });
      gD.innerHTML = D;
    }
    const isHostT = d => NC.isHost(d);

    /* ---------------- animation ---------------- */
    function waves(hops) {
      const depth = [];
      hops.forEach((h, i) => { let d = 0; for (let j = 0; j < i; j++) if (hops[j].to === h.from && hops[j].from !== h.to) d = Math.max(d, depth[j] + 1); depth[i] = d; });
      const out = []; hops.forEach((h, i) => { (out[depth[i]] = out[depth[i]] || []).push(h); });
      return out.filter(Boolean);
    }
    function play(steps, title) {
      if (!steps || !steps.length) return;
      if (title) logNote({ note: title, head: true });
      st.queue.push(...steps.map(s => Object.assign({}, s)));
      if (!st.anim) nextStep();
    }
    let paused = false, waitNext = null;
    function nextStep() {
      const s = st.queue.shift();
      if (!s) { st.anim = null; return; }
      st.anim = s;
      if (s.note) { logNote(s); cap.textContent = s.note; cap.classList.toggle("bad", !!s.fail); }
      const ws = waves(s.hops || []);
      let k = 0;
      const after = () => { if (st.step && st.queue.length) { waitNext = () => { waitNext = null; nextStep(); }; hint.textContent = "Press Next for the next step."; } else setTimeout(nextStep, s.hops && s.hops.length ? 120 : (s.note ? 650 / st.speed : 0)); };
      const runWave = () => { if (k >= ws.length) { after(); return; } animateWave(ws[k++], runWave); };
      runWave();
    }
    function animateWave(hops, done) {
      const dur = 650 / st.speed, t0 = performance.now(), toks = [];
      hops.forEach(h => {
        const l = st.net.links.find(x => x.id === h.link); if (!l) return;
        const g = linkGeom(l), fwd = l.a[0] === h.from;
        const el = document.createElementNS(SVGNS, "g");
        el.setAttribute("class", "nl-tok");
        el.innerHTML = `<rect x="-9" y="-6.5" width="18" height="13" rx="2" style="fill:${KIND[h.kind] || KIND.data}"/><path d="M-9 -6.5L0 1 9 -6.5" fill="none" stroke="#fff" stroke-width="1.4"/>${h.tag ? `<text y="-10" class="nl-tag">${h.tag}</text>` : ""}`;
        gT.appendChild(el);
        toks.push({ el, x0: fwd ? g.ax : g.bx, y0: fwd ? g.ay : g.by, x1: fwd ? g.bx : g.ax, y1: fwd ? g.by : g.ay });
      });
      if (!toks.length) { done(); return; }
      const tick = now => {
        if (paused) { requestAnimationFrame(tick); return; }
        const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        toks.forEach(t => t.el.setAttribute("transform", `translate(${t.x0 + (t.x1 - t.x0) * e} ${t.y0 + (t.y1 - t.y0) * e})`));
        if (p < 1) requestAnimationFrame(tick); else { toks.forEach(t => t.el.remove()); done(); }
      };
      requestAnimationFrame(tick);
    }
    function logNote(s) {
      if (!s.note) return;
      const li = document.createElement("li");
      li.className = s.head ? "head" : s.fail ? "bad" : s.nat ? "nat" : "";
      li.textContent = s.note;
      logEl.appendChild(li);
      while (logEl.children.length > 160) logEl.firstChild.remove();
      logEl.scrollTop = logEl.scrollHeight;
    }

    /* ---------------- the side panel ---------------- */
    function panel() {
      const n = st.net;
      if (st.selLink) { linkPanel(n.links.find(l => l.id === st.selLink)); return; }
      const d = st.sel && NC.dev(n, st.sel);
      if (!d) { overview(); return; }
      if (isHostT(d)) hostPanel(d);
      else if (d.type === "router" || d.type === "switch") iosPanel(d);
      else if (d.type === "cloud") cloudPanel(d);
      else side.innerHTML = head(d) + `<p class="nl-muted">A hub repeats every frame out of every other port. It has nothing to configure.</p>`;
    }
    function head(d) {
      return `<div class="nl-head"><input class="nl-rename" value="${esc(d.name)}" aria-label="Device name" data-f="name"><span class="nl-type">${esc(d.type === "router" ? "Router " + (d.model || "") : d.type === "switch" ? "Switch " + (d.model || "") : d.type)}</span><button type="button" class="nl-x" data-a="close" title="Close">×</button></div>`;
    }
    function tabs(d, list) {
      const cur = st.tab[d.id] && list.some(t => t[0] === st.tab[d.id]) ? st.tab[d.id] : list[0][0];
      st.tab[d.id] = cur;
      return { cur, html: `<div class="nl-tabs" role="tablist">${list.map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === cur}" data-tab="${k}">${l}</button>`).join("")}</div>` };
    }
    function overview() {
      const n = st.net, p = presets[st.pi];
      const routing = [];
      if (n.devices.some(d => d.type === "router" && d.rip)) routing.push(["rip", "RIP updates"]);
      if (n.devices.some(d => d.type === "router" && (d.ospf || []).length)) routing.push(["ospf", "OSPF neighbors and SPF"]);
      if (n.devices.some(d => d.type === "router" && (d.eigrp || []).length)) routing.push(["eigrp", "EIGRP updates"]);
      const sw = n.devices.some(d => d.type === "switch") && n.links.some(l => NC.dev(n, l.a[0]).type === "switch" && NC.dev(n, l.b[0]).type === "switch");
      side.innerHTML = `<h3 class="nl-h">${esc(p.title)}</h3>
        <p class="nl-muted">${n.devices.length} devices, ${n.links.length} cables. Click a device to configure it, open its command line, or browse from it.</p>
        <div class="nl-try"></div>
        ${routing.length || sw ? `<h4>Watch the protocols</h4><div class="nl-btns">${routing.map(([k, l]) => `<button type="button" data-run="${k}">${l}</button>`).join("")}${sw ? `<button type="button" data-run="stp">Spanning-tree election</button>` : ""}</div>` : ""}
        <h4>Pings sent</h4><ul class="nl-pdus">${st.pdus.map((x, i) => `<li class="${x.ok ? "ok" : "bad"}"><span>${esc(x.label)}</span><b>${x.ok ? "Successful" : "Failed"}</b><button type="button" data-replay="${i}" title="Play it again">▶</button></li>`).join("") || '<li class="nl-muted">None yet. Use the Ping tool, or a PC\'s Command Prompt.</li>'}</ul>
        <h4>How to use the editor</h4>
        <ul class="nl-help"><li><b>Move:</b> drag a device. Drag empty space to pan.</li><li><b>Cable:</b> choose Cable, click two devices and pick a port on each. Green dots mean the link is up, red down, orange a spanning-tree port that is not forwarding.</li><li><b>Ping:</b> choose Ping, click the source and then the destination.</li><li><b>Configure:</b> click a router or switch and type IOS commands in its CLI tab, just as in Packet Tracer.</li></ul>`;
      tryList();
    }
    function tryList() {
      const box = $(side, ".nl-try"); if (!box) return;
      const t = presets[st.pi].try || [];
      if (!t.length) { box.innerHTML = ""; return; }
      box.innerHTML = `<h4>Try this</h4><ol class="nl-trylist">${t.map((x, i) => `<li><button type="button" data-try="${i}">${esc(x.label)}</button>${x.why ? `<span>${esc(x.why)}</span>` : ""}</li>`).join("")}</ol>`;
    }

    function hostPanel(d) {
      const list = [["ip", "IP Configuration"], ["cmd", "Command Prompt"], ["web", "Web Browser"]];
      if (d.type === "server") list.push(["svc", "Services"]);
      const t = tabs(d, list), I = d.ifs[0];
      let body = "";
      if (t.cur === "ip") body = `<form class="nl-form" data-form="ip">
          <div class="nl-radio"><label><input type="radio" name="mode" value="dhcp" ${d.dhcp ? "checked" : ""}> DHCP</label><label><input type="radio" name="mode" value="static" ${d.dhcp ? "" : "checked"}> Static</label></div>
          <label>IPv4 address<input name="ip" value="${esc(I.ip)}" ${d.dhcp ? "readonly" : ""} inputmode="decimal" autocomplete="off"></label>
          <label>Subnet mask<input name="mask" value="${esc(I.mask)}" ${d.dhcp ? "readonly" : ""} inputmode="decimal" autocomplete="off"></label>
          <label>Default gateway<input name="gw" value="${esc(d.gw)}" ${d.dhcp ? "readonly" : ""} inputmode="decimal" autocomplete="off"></label>
          <label>DNS server<input name="dns" value="${esc(d.dns)}" ${d.dhcp ? "readonly" : ""} inputmode="decimal" autocomplete="off"></label>
          <div class="nl-btns">${d.dhcp ? '<button type="button" data-a="renew">Request an address (DHCP)</button>' : '<button type="submit">Apply</button>'}<button type="button" data-a="pingfrom">Ping from here…</button></div>
          <p class="nl-msg" aria-live="polite"></p>
          <p class="nl-muted">MAC address ${esc(NC.macOf(d, I.n))} on ${esc(I.n)}.</p></form>`;
      if (t.cur === "cmd") body = termHtml();
      if (t.cur === "web") body = `<form class="nl-url" data-form="web"><input name="url" value="${esc(st.lastUrl || "")}" placeholder="http://www.example.com" aria-label="Address" autocomplete="off"><button type="submit">Go</button></form><div class="nl-web"><p class="nl-muted">Type an address or a server's IP and press Go. The page comes from the simulated server's HTTP service.</p></div>`;
      if (t.cur === "svc") body = svcHtml(d);
      side.innerHTML = head(d) + t.html + `<div class="nl-tabbody">${body}</div>`;
      if (t.cur === "cmd") termBind(d);
    }
    function svcHtml(d) {
      const s = d.svc;
      return `<div class="nl-svc">
        <details open><summary>DNS <span class="nl-pill ${s.dns.on ? "on" : ""}">${s.dns.on ? "on" : "off"}</span></summary>
          <label class="nl-check"><input type="checkbox" data-svc="dns" ${s.dns.on ? "checked" : ""}> DNS service on</label>
          <table class="nl-tbl"><thead><tr><th>Name</th><th>Address (A record)</th><th></th></tr></thead><tbody>${s.dns.recs.map((r, i) => `<tr><td>${esc(r.name)}</td><td>${esc(r.ip)}</td><td><button type="button" data-delrec="${i}" title="Remove">×</button></td></tr>`).join("")}</tbody></table>
          <form class="nl-row" data-form="dnsadd"><input name="name" placeholder="www.mypage.com" aria-label="Name"><input name="ip" placeholder="192.168.1.2" aria-label="Address"><button type="submit">Add</button></form></details>
        <details><summary>HTTP <span class="nl-pill ${s.http.on ? "on" : ""}">${s.http.on ? "on" : "off"}</span></summary>
          <label class="nl-check"><input type="checkbox" data-svc="http" ${s.http.on ? "checked" : ""}> HTTP and HTTPS on</label>
          <label>index.html<textarea data-f="html" rows="6" spellcheck="false">${esc(s.http.html)}</textarea></label></details>
        <details ${s.dhcp.on ? "open" : ""}><summary>DHCP <span class="nl-pill ${s.dhcp.on ? "on" : ""}">${s.dhcp.on ? "on" : "off"}</span></summary>
          <form class="nl-form" data-form="dhcpsrv"><label class="nl-check"><input type="checkbox" name="on" ${s.dhcp.on ? "checked" : ""}> DHCP service on</label>
          <label>Default gateway<input name="gw" value="${esc(s.dhcp.gw)}"></label><label>DNS server<input name="dns" value="${esc(s.dhcp.dns)}"></label>
          <label>Start IP address<input name="start" value="${esc(s.dhcp.start)}"></label><label>Subnet mask<input name="mask" value="${esc(s.dhcp.mask)}"></label>
          <label>Maximum number of users<input name="max" value="${esc(s.dhcp.max)}" inputmode="numeric"></label><div class="nl-btns"><button type="submit">Save pool</button></div></form></details>
        <details ${s.tftp.on ? "open" : ""}><summary>TFTP <span class="nl-pill ${s.tftp.on ? "on" : ""}">${s.tftp.on ? "on" : "off"}</span></summary>
          <label class="nl-check"><input type="checkbox" data-svc="tftp" ${s.tftp.on ? "checked" : ""}> TFTP service on</label>
          <ul class="nl-files">${s.tftp.files.map(f => `<li>${esc(f.name)} <span>${f.size} bytes</span></li>`).join("") || '<li class="nl-muted">No files yet.</li>'}</ul></details></div>`;
    }

    /* ---------------- terminals ---------------- */
    function termHtml() { return `<div class="nl-term" tabindex="-1"><pre class="nl-out"></pre><div class="nl-inrow"><span class="nl-prompt"></span><input class="nl-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command"></div></div>`; }
    const outs = {};
    function termBind(d) {
      const T = NC.term(st.net, d.id), box = $(side, ".nl-term"), out = $(box, ".nl-out"), inp = $(box, ".nl-in"), pr = $(box, ".nl-prompt");
      if (outs[d.id] === undefined) outs[d.id] = (T.banner && T.banner()) || "";
      out.textContent = outs[d.id];
      const hist = T.hist || (T.hist = []); let hi = hist.length, rep = null;
      const sync = () => { pr.textContent = T.prompt(); inp.type = (T.S && T.S.ask && T.S.ask.secret) || /Password: ?$/.test(T.prompt()) ? "password" : "text"; out.scrollTop = out.scrollHeight; box.scrollTop = box.scrollHeight; };
      const write = s => { outs[d.id] = (outs[d.id] + s).slice(-60000); out.textContent = outs[d.id]; out.scrollTop = out.scrollHeight; };
      sync();
      inp.addEventListener("keydown", e => {
        if (e.key === "c" && e.ctrlKey) { if (rep) { clearInterval(rep.t); write(rep.r.stop().out); rep = null; sync(); } e.preventDefault(); return; }
        if (e.key === "Tab") { e.preventDefault(); inp.value = T.complete(inp.value); return; }
        if (e.key === "ArrowUp") { if (hi > 0) inp.value = hist[--hi]; e.preventDefault(); return; }
        if (e.key === "ArrowDown") { if (hi < hist.length - 1) inp.value = hist[++hi]; else { hi = hist.length; inp.value = ""; } e.preventDefault(); return; }
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (rep) return;
        const line = inp.value; inp.value = "";
        const secret = inp.type === "password";
        write(T.prompt() + (secret ? "" : line) + "\n");
        if (line.trim() && !secret) { hist.push(line); if (hist.length > 80) hist.shift(); hi = hist.length; }
        let r;
        const before = NC.cache(st.net).stp;
        snap();
        try { r = T.run(line); } catch (err) { r = { out: "% Simulator error: " + err.message + "\n" }; console.error(err); }
        if (r.clear) { outs[d.id] = ""; out.textContent = ""; }
        write(r.out || "");
        if (r.changed || r.stpBefore || /^(ipconfig|ping|tracert|telnet|nslookup)/i.test(line.trim()) || r.steps) {
          NC.touch(st.net);
          const ev = NC.stpAfterChange(st.net, r.stpBefore || before);
          ev.filter(x => x.wait).forEach(x => logNote({ note: `${NC.nm(NC.dev(st.net, x.sw))} ${NC.shortIf(x.port)} becomes ${x.to === "root" ? "a root port" : "a designated port"} and waits ${x.wait} s before it forwards.` }));
          render(); save();
        } else st.undo.pop();
        if (r.steps && r.steps.length) play(r.steps, `${d.name}: ${line.trim()}`);
        if (r.repeat) { rep = { r: r.repeat, t: setInterval(() => { write(r.repeat.next().out); }, 1000) }; write(""); }
        sync();
      });
      box.addEventListener("click", () => inp.focus());
      setTimeout(() => inp.focus({ preventScroll: true }), 0);
    }

    function iosPanel(d) {
      const list = [["cli", "CLI"], ["cfg", "Config"], ["show", "Show"]];
      const t = tabs(d, list);
      let body = "";
      if (t.cur === "cli") body = termHtml() + `<p class="nl-muted nl-small">Type IOS commands. Abbreviations work (conf t, int fa0/0, sh ip ro). Tab completes, ↑ repeats, Ctrl+C stops ping -t.</p>`;
      if (t.cur === "cfg") body = d.type === "router" ? routerForm(d) : switchForm(d);
      if (t.cur === "show") {
        const cmds = d.type === "router" ? ["show running-config", "show ip route", "show ip interface brief", "show ip protocols", "show ip nat translations", "show access-lists", "show ip dhcp binding", "show frame-relay map", "show flash:", "show version"] : ["show running-config", "show vlan brief", "show interfaces trunk", "show spanning-tree", "show mac-address-table", "show ip interface brief", "show version"];
        body = `<div class="nl-btns nl-showbtns">${cmds.map(c => `<button type="button" data-show="${esc(c)}">${esc(c.replace("show ", ""))}</button>`).join("")}</div><pre class="nl-showout">${esc(st.lastShow && st.lastShow.dev === d.id ? st.lastShow.out : "Pick a show command.")}</pre>`;
      }
      side.innerHTML = head(d) + t.html + `<div class="nl-tabbody">${body}</div>`;
      if (t.cur === "cli") termBind(d);
    }
    function equiv(d, cmds) {
      // run form changes as IOS commands on a private terminal so the model and the CLI never disagree
      const T = NC.term(st.net, d.id), keepMode = T.S.mode, keepCtx = T.S.ctx, keepAsk = T.S.ask;
      T.S.ask = null; T.S.mode = "exec";
      let out = "";
      ["configure terminal"].concat(cmds, ["end"]).forEach(c => { out += d.hostname + "#" + c + "\n"; const r = T.run(c); if (/Invalid|Incomplete|Bad mask|overlaps|Inconsistent/.test(r.out)) out += r.out; });
      T.S.mode = keepMode; T.S.ctx = keepCtx; T.S.ask = keepAsk;
      outs[d.id] = (outs[d.id] || "") + "\n! Equivalent IOS commands from the Config tab:\n" + cmds.map(c => " " + c).join("\n") + "\n";
      return out;
    }
    function routerForm(d) {
      const rows = d.ifs.map(i => `<tr data-if="${esc(i.n)}"><th scope="row">${esc(NC.shortIf(i.n))}</th><td><input name="ip" value="${esc(i.ip)}" placeholder="IP address" aria-label="${esc(i.n)} IP address"></td><td><input name="mask" value="${esc(i.mask)}" placeholder="mask" aria-label="${esc(i.n)} mask"></td><td><label class="nl-check"><input type="checkbox" name="on" ${i.shut ? "" : "checked"}> on</label></td><td>${i.n.startsWith("Serial") && !i.parent ? `<select name="clock" aria-label="clock rate"><option value="">no clock</option>${[64000, 128000, 2000000].map(c => `<option ${+i.clock === c ? "selected" : ""}>${c}</option>`).join("")}</select>` : ""}</td></tr>`).join("");
      return `<form class="nl-form" data-form="router"><label>Hostname<input name="hostname" value="${esc(d.hostname)}"></label>
        <div class="nl-tblwrap"><table class="nl-tbl nl-iftbl"><thead><tr><th>Port</th><th>IP address</th><th>Mask</th><th>Port</th><th>Clock</th></tr></thead><tbody>${rows}</tbody></table></div>
        <h4>Static routes</h4><table class="nl-tbl"><tbody>${d.routes.map((r, k) => `<tr><td>${esc(r.net)} ${esc(r.mask)} → ${esc(r.nh || r.ifn)}</td><td><button type="button" data-delroute="${k}" title="Remove">×</button></td></tr>`).join("") || '<tr><td class="nl-muted">none</td></tr>'}</tbody></table>
        <div class="nl-row"><input name="rnet" placeholder="network" aria-label="Route network"><input name="rmask" placeholder="mask" aria-label="Route mask"><input name="rnh" placeholder="next hop" aria-label="Next hop"></div>
        <div class="nl-btns"><button type="submit">Apply</button></div><pre class="nl-eq"></pre></form>`;
    }
    function switchForm(d) {
      const vl = Object.keys(d.vlans).map(Number).sort((a, b) => a - b);
      const rows = d.ifs.map(i => `<tr data-if="${esc(i.n)}"><th scope="row">${esc(NC.shortIf(i.n))}</th><td><select name="mode" aria-label="mode"><option value="dynamic" ${i.mode === "dynamic" ? "selected" : ""}>dynamic auto</option><option value="access" ${i.mode === "access" ? "selected" : ""}>access</option><option value="trunk" ${i.mode === "trunk" ? "selected" : ""}>trunk</option></select></td><td><select name="vlan" aria-label="VLAN">${vl.map(v => `<option ${(i.vlan || 1) === v ? "selected" : ""}>${v}</option>`).join("")}</select></td><td><label class="nl-check"><input type="checkbox" name="on" ${i.shut ? "" : "checked"}> on</label></td></tr>`).join("");
      return `<form class="nl-form" data-form="switch"><label>Hostname<input name="hostname" value="${esc(d.hostname)}"></label>
        <h4>VLANs</h4><p class="nl-vlans">${vl.map(v => `<span class="nl-pill on">${v} ${esc(d.vlans[v])}</span>`).join(" ")}</p>
        <div class="nl-row"><input name="vid" placeholder="VLAN id" inputmode="numeric" aria-label="VLAN id"><input name="vname" placeholder="name" aria-label="VLAN name"></div>
        <label>Spanning tree<select name="stp"><option value="pvst" ${d.stpMode !== "rapid-pvst" ? "selected" : ""}>PVST+ (802.1D)</option><option value="rapid-pvst" ${d.stpMode === "rapid-pvst" ? "selected" : ""}>Rapid PVST+ (802.1w)</option></select></label>
        <label>Bridge priority, VLAN 1<select name="prio">${[0, 4096, 8192, 12288, 16384, 20480, 24576, 28672, 32768, 36864, 40960, 61440].map(p => `<option ${((d.stpPrio || {})[1] ?? 32768) === p ? "selected" : ""}>${p}</option>`).join("")}</select></label>
        <div class="nl-tblwrap"><table class="nl-tbl nl-iftbl"><thead><tr><th>Port</th><th>Mode</th><th>VLAN</th><th>Port</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="nl-btns"><button type="submit">Apply</button></div><pre class="nl-eq"></pre></form>`;
    }
    function cloudPanel(d) {
      side.innerHTML = head(d) + `<p class="nl-muted">The frame relay switch connects a DLCI on one serial port to a DLCI on another (one PVC per row).</p>
        <table class="nl-tbl"><thead><tr><th>From</th><th>DLCI</th><th>To</th><th>DLCI</th><th></th></tr></thead><tbody>${(d.frmap || []).map((m, i) => `<tr><td>${m.a}</td><td>${m.ad}</td><td>${m.b}</td><td>${m.bd}</td><td><button type="button" data-delmap="${i}" title="Remove">×</button></td></tr>`).join("")}</tbody></table>
        <form class="nl-row" data-form="frmap"><select name="a">${d.ifs.map(i => `<option>${i.n}</option>`).join("")}</select><input name="ad" placeholder="DLCI" inputmode="numeric" aria-label="DLCI"><select name="b">${d.ifs.map((i, k) => `<option ${k === 3 ? "selected" : ""}>${i.n}</option>`).join("")}</select><input name="bd" placeholder="DLCI" inputmode="numeric" aria-label="DLCI"><button type="submit">Add</button></form>`;
    }
    function linkPanel(l) {
      if (!l) { st.selLink = null; overview(); return; }
      const A = NC.dev(st.net, l.a[0]), B = NC.dev(st.net, l.b[0]), s = NC.linkState(st.net, l), right = NC.rightCable(st.net, l.a, l.b);
      side.innerHTML = `<div class="nl-head"><b>Cable</b><span class="nl-type">${esc({ straight: "Copper straight-through", cross: "Copper cross-over", serial: "Serial" }[l.cable])}</span><button type="button" class="nl-x" data-a="close" title="Close">×</button></div>
        <p>${esc(NC.nm(A))} ${esc(l.a[1])} ↔ ${esc(NC.nm(B))} ${esc(l.b[1])}</p>
        <p class="${s.up ? "nl-ok" : "nl-bad"}">${s.up ? "The link is up." : "The link is down: " + esc(s.why) + "."}</p>
        ${right !== l.cable ? `<p class="nl-muted">These two devices need a ${right === "cross" ? "cross-over" : right === "serial" ? "serial" : "straight-through"} cable.</p>` : ""}
        <div class="nl-btns">${["straight", "cross", "serial"].map(c => `<button type="button" data-setcable="${c}" ${c === l.cable ? "disabled" : ""}>${c === "straight" ? "Straight-through" : c === "cross" ? "Cross-over" : "Serial"}</button>`).join("")}
        ${l.cable === "serial" ? `<button type="button" data-a="swapdce">Make ${esc(NC.nm((l.dce || l.a[0]) === A.id ? B : A))} the DCE end</button>` : ""}
        <button type="button" data-a="cut">${l.cut ? "Reconnect" : "Unplug (link failure)"}</button><button type="button" data-a="dellink" class="nl-danger">Delete cable</button></div>`;
    }

    /* ---------------- actions ---------------- */
    function hintSet(s) { hint.textContent = s || ""; hint.classList.toggle("on", !!s); }
    function setTool(t) {
      st.tool = t; st.pending = null; st.add = null;
      $$(root, "[data-tool]").forEach(b => b.classList.toggle("on", b.dataset.tool === t));
      hintSet({ cable: "Click the first device for the cable.", pdu: "Click the device that sends the ping.", delete: "Click a device or a cable to delete it.", select: "" }[t]);
      render();
    }
    function portPick(d, x, y, cb) {
      const used = new Set(st.net.links.flatMap(l => [l.a[0] === d.id ? l.a[1] : null, l.b[0] === d.id ? l.b[1] : null]).filter(Boolean));
      const ports = NC.physIfs(d).map(i => i.n);
      pop.innerHTML = `<b>${esc(d.name)}</b>: choose a port<div class="nl-ports">${ports.map(p => `<button type="button" data-port="${esc(p)}" ${used.has(p) ? "disabled" : ""}>${esc(p)}</button>`).join("")}</div><button type="button" class="nl-cancel" data-port="">Cancel</button>`;
      pop.hidden = false;
      const r = svg.getBoundingClientRect(), sr = $(root, ".nl-stage").getBoundingClientRect();
      const m = svg.getScreenCTM(), px = m ? x * m.a + m.e - sr.left : 20, py = m ? y * m.d + m.f - sr.top : 20;
      pop.style.left = Math.max(4, Math.min(sr.width - 230, px + 24)) + "px"; pop.style.top = Math.max(4, Math.min(sr.height - 160, py - 20)) + "px";
      const free = ports.filter(p => !used.has(p));
      if (!free.length) { pop.innerHTML = `<b>${esc(d.name)}</b> has no free port.<button type="button" class="nl-cancel" data-port="">OK</button>`; }
      pop.onclick = e => { const b = e.target.closest("[data-port]"); if (!b) return; pop.hidden = true; pop.onclick = null; if (b.dataset.port) cb(b.dataset.port); else { st.pending = null; render(); hintSet(st.tool === "cable" ? "Click the first device for the cable." : ""); } };
    }
    function clickDev(d, pt) {
      if (st.tool === "delete") { change(() => { st.net.links = st.net.links.filter(l => l.a[0] !== d.id && l.b[0] !== d.id); st.net.devices = st.net.devices.filter(x => x !== d); if (st.sel === d.id) st.sel = null; }); return; }
      if (st.tool === "cable") {
        if (d.type !== "cloud" && !NC.physIfs(d).length) return;
        portPick(d, d.x, d.y, port => {
          if (!st.pending) { st.pending = { dev: d.id, port }; hintSet(`Now click the device at the other end of the cable from ${d.name} ${NC.shortIf(port)}.`); render(); return; }
          if (st.pending.dev === d.id) { hintSet("A cable needs two different devices."); return; }
          const a = [st.pending.dev, st.pending.port], b = [d.id, port];
          change(() => {
            const l = { id: "l" + Date.now().toString(36), a, b };
            l.cable = st.cable === "auto" ? NC.rightCable(st.net, a, b) : st.cable;
            if (l.cable === "serial") l.dce = a[0];
            st.net.links.push(l);
            const s = NC.linkState(st.net, l);
            logNote({ note: `Cable ${NC.nm(NC.dev(st.net, a[0]))} ${NC.shortIf(a[1])} ↔ ${d.name} ${NC.shortIf(port)} (${l.cable === "cross" ? "cross-over" : l.cable === "serial" ? "serial" : "straight-through"}): ${s.up ? "link up" : "link down, " + s.why}.`, fail: !s.up });
          });
          st.pending = null; hintSet("Click the first device for the next cable, or choose Select.");
        });
        return;
      }
      if (st.tool === "pdu") {
        if (!NC.isHost(d) && d.type !== "router") { hintSet("Pick a PC, laptop, server or router."); return; }
        if (!st.pending) { st.pending = { dev: d.id }; hintSet(`Now click the device ${d.name} should ping.`); render(); return; }
        const src = NC.dev(st.net, st.pending.dev); st.pending = null;
        const dst = NC.isHost(d) ? d.ifs[0].ip : (NC.l3ifs(st.net, d)[0] || {}).ip;
        if (!dst) { hintSet(`${d.name} has no IP address to ping.`); render(); return; }
        doPing(src, dst, d.name);
        hintSet("Click another source to send another ping, or choose Select.");
        render();
        return;
      }
      st.sel = d.id; st.selLink = null; render(); panel();
    }
    function doPing(src, dst, label) {
      const before = JSON.stringify(st.net.devices.map(d => d.ifs && d.ifs[0] && d.ifs[0].ip));
      const r = NC.ping(st.net, src.id, dst);
      const rec = { label: `${src.name} → ${label && label !== dst ? label + " (" + dst + ")" : dst}`, ok: r.ok, steps: r.steps };
      st.pdus.unshift(rec); st.pdus.length = Math.min(st.pdus.length, 8);
      const tail = r.ok ? { note: `Ping ${src.name} → ${dst}: successful. ${r.reply.from} answered.`, hops: [] } : { note: `Ping ${src.name} → ${dst}: failed. ${r.why || ""}`, hops: [], fail: true };
      play(r.steps.concat([tail]), `Ping from ${src.name} to ${dst}`);
      render(); save();
      if (!st.sel) overview();
    }
    function runTry(x) {
      const n = st.net, D = name => NC.byName(n, name);
      if (x.ping) { const s = D(x.ping[0]); if (s) doPing(s, x.ping[1]); }
      if (x.cli) { const d = D(x.cli[0]); if (!d) return; st.sel = d.id; st.selLink = null; st.tab[d.id] = NC.isHost(d) ? "cmd" : "cli"; render(); panel(); setTimeout(() => typeLines(d, x.cli[1].split("\n")), 60); return; }
      if (x.dhcp) { const d = D(x.dhcp); change(() => { const r = NC.dhcp(n, d.id); play(r.steps, `${d.name} asks for an address by DHCP`); }); }
      if (x.web) { const d = D(x.web[0]); if (!d) return; st.sel = d.id; st.selLink = null; st.tab[d.id] = "web"; st.lastUrl = x.web[1]; render(); panel(); doWeb(d, x.web[1]); }
      if (x.routing) runRouting(x.routing);
      if (x.stp) runStp();
      if (x.cut) { const l = n.links.find(l => (NC.dev(n, l.a[0]).name === x.cut[0] && l.a[1] === NC.canonIf(x.cut[1])) || (NC.dev(n, l.b[0]).name === x.cut[0] && l.b[1] === NC.canonIf(x.cut[1]))); if (l) change(() => { l.cut = !l.cut; logNote({ note: `Cable at ${x.cut[0]} ${x.cut[1]} ${l.cut ? "unplugged" : "plugged back in"}.` }); }); }
      if (x.ff) skip(x.ff);
    }
    function typeLines(d, lines) {
      const inp = $(side, ".nl-in"); if (!inp) return;
      let k = 0;
      const go = () => { if (k >= lines.length) return; inp.value = lines[k++]; inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); setTimeout(go, 160); };
      go();
    }
    function runRouting(proto) {
      const steps = NC.routingSteps(st.net, proto);
      if (!steps.length) { logNote({ note: `No ${proto.toUpperCase()} neighbors yet. Check the network statements and that the links are up.`, fail: true }); return; }
      play(steps, proto === "rip" ? "RIP routing updates, round by round" : proto === "ospf" ? "OSPF: hellos, neighbors and SPF" : "EIGRP updates");
    }
    function runStp() {
      const all = NC.cache(st.net).stp, v1 = all[1]; if (!v1) return;
      const n = st.net, hops = [];
      n.links.forEach(l => { const A = NC.dev(n, l.a[0]), B = NC.dev(n, l.b[0]); if (A.type === "switch" && B.type === "switch" && NC.linkState(n, l).up) { hops.push({ from: A.id, to: B.id, link: l.id, kind: "bpdu" }, { from: B.id, to: A.id, link: l.id, kind: "bpdu" }); } });
      const R = NC.dev(n, v1.root), rb = v1.bid[v1.root];
      const steps = [{ hops, note: "Every switch starts by claiming to be the root and sends BPDUs out of each port (VLAN 1)." },
        { hops: [], note: `${NC.nm(R)} has the lowest bridge ID (priority ${rb[0]}, MAC ${rb[1]}), so it becomes the root bridge. All its ports are designated.` }];
      n.devices.filter(d => d.type === "switch" && d.id !== v1.root && v1.rootPort[d.id]).forEach(d => steps.push({ hops: [], note: `${NC.nm(d)} picks ${NC.shortIf(v1.rootPort[d.id])} as its root port (cost ${v1.cost[d.id]} to the root).` }));
      Object.entries(v1.roles).filter(([, r]) => r === "altn" || r === "back").forEach(([k, r]) => { const [id, p] = k.split("|"); steps.push({ hops: [], note: `${NC.nm(NC.dev(n, id))} ${NC.shortIf(p)} becomes ${r === "altn" ? "an alternate" : "a backup"} port and blocks, which breaks the loop.` }); });
      play(steps, "Spanning-tree election");
    }
    function doWeb(d, url) {
      st.lastUrl = url; const r = NC.web(st.net, d.id, url);
      play(r.steps, `${d.name} browses to ${url}`);
      const box = $(side, ".nl-web"); if (!box || st.sel !== d.id) return;
      if (r.ok) { box.innerHTML = '<iframe class="nl-frame" sandbox title="Web page"></iframe>'; $(box, "iframe").srcdoc = `<!doctype html><meta charset="utf-8"><style>body{font:15px/1.5 system-ui,sans-serif;margin:16px;color:#111;background:#fff}</style>${r.html}`; }
      else box.innerHTML = `<p class="nl-bad">${esc(r.why)}</p>`;
    }
    function skip(sec) { NC.rt(st.net).clock += sec; render(); clockShow(); }

    root.addEventListener("click", e => {
      const b = e.target.closest("button, [data-tool]");
      if (!b || !root.contains(b)) return;
      const a = b.dataset.a;
      if (b.dataset.tool) { setTool(b.dataset.tool); return; }
      if (b.dataset.addt) { st.add = { type: b.dataset.addt, model: b.dataset.addm }; hintSet(`Click an empty spot to place the ${b.textContent.trim()}.`); b.closest("details").open = false; return; }
      if (b.dataset.tab) { st.tab[st.sel] = b.dataset.tab; panel(); return; }
      if (b.dataset.try !== undefined) { runTry((presets[st.pi].try || [])[+b.dataset.try]); return; }
      if (b.dataset.run) { if (b.dataset.run === "stp") runStp(); else runRouting(b.dataset.run); return; }
      if (b.dataset.replay !== undefined) { const p = st.pdus[+b.dataset.replay]; if (p) play(p.steps, "Replay: " + p.label); return; }
      if (b.dataset.show) { const d = NC.dev(st.net, st.sel), T = NC.term(st.net, d.id); const keep = [T.S.mode, T.S.ask]; T.S.mode = "exec"; T.S.ask = null; const r = T.run(b.dataset.show); T.S.mode = keep[0]; T.S.ask = keep[1]; st.lastShow = { dev: d.id, out: d.hostname + "#" + b.dataset.show + "\n" + r.out }; $(side, ".nl-showout").textContent = st.lastShow.out; return; }
      if (b.dataset.setcable) { const l = st.net.links.find(x => x.id === st.selLink); change(() => { l.cable = b.dataset.setcable; if (l.cable === "serial" && !l.dce) l.dce = l.a[0]; }); return; }
      if (b.dataset.delrec !== undefined) { const d = NC.dev(st.net, st.sel); change(() => d.svc.dns.recs.splice(+b.dataset.delrec, 1)); return; }
      if (b.dataset.delroute !== undefined) { const d = NC.dev(st.net, st.sel), r = d.routes[+b.dataset.delroute]; change(() => equiv(d, [`no ip route ${r.net} ${r.mask} ${r.nh || r.ifn}`])); return; }
      if (b.dataset.delmap !== undefined) { const d = NC.dev(st.net, st.sel); change(() => d.frmap.splice(+b.dataset.delmap, 1)); return; }
      switch (a) {
        case "load-start": if (confirmLose()) loadPreset(st.pi, "start"); break;
        case "load-finish": if (confirmLose()) loadPreset(st.pi, "finish"); break;
        case "reset": if (confirmLose()) loadPreset(st.pi, "start"); break;
        case "undo": { const s = st.undo.pop(); if (s) { const n = JSON.parse(s); setNet(n, true); save(); logNote({ note: "Undone." }); } break; }
        case "zoomin": zoom(1.25); break;
        case "zoomout": zoom(0.8); break;
        case "fit": fit(); break;
        case "full": if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen(); break;
        case "pause": paused = !paused; b.textContent = paused ? "▶" : "⏸"; break;
        case "next": if (waitNext) waitNext(); else if (!st.anim && st.queue.length) nextStep(); hintSet(""); break;
        case "clearlog": logEl.innerHTML = ""; break;
        case "ff": skip(30); break;
        case "close": st.sel = null; st.selLink = null; render(); panel(); break;
        case "export": { const blob = new Blob([JSON.stringify({ app: "netlab", lab, preset: presets[st.pi].id, net: st.net }, null, 1)], { type: "application/json" }); const u = URL.createObjectURL(blob); const x = document.createElement("a"); x.href = u; x.download = `${course}-lab${String(lab).padStart(2, "0")}-${presets[st.pi].id}.json`; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); break; }
        case "share": share(b); break;
        case "renew": { const d = NC.dev(st.net, st.sel); change(() => { const r = NC.dhcp(st.net, d.id); play(r.steps, `${d.name} asks for an address by DHCP`); }, { keepPanel: false }); break; }
        case "pingfrom": { const d = NC.dev(st.net, st.sel); setTool("pdu"); st.pending = { dev: d.id }; hintSet(`Now click the device ${d.name} should ping.`); render(); break; }
        case "swapdce": { const l = st.net.links.find(x => x.id === st.selLink); change(() => { l.dce = (l.dce || l.a[0]) === l.a[0] ? l.b[0] : l.a[0]; }); break; }
        case "cut": { const l = st.net.links.find(x => x.id === st.selLink); change(() => { l.cut = !l.cut; logNote({ note: `Cable ${l.cut ? "unplugged" : "plugged back in"}.` }); }); break; }
        case "dellink": change(() => { st.net.links = st.net.links.filter(x => x.id !== st.selLink); st.selLink = null; }); break;
      }
    });
    function confirmLose() { return !st.undo.length || window.confirm("Replace the network on screen? Your changes to it will be lost (use Export file first to keep them)."); }
    root.addEventListener("change", e => {
      const t = e.target, a = t.dataset.a;
      if (a === "preset") { loadPreset(+t.value); return; }
      if (a === "cable") { st.cable = t.value; return; }
      if (a === "speed") { st.speed = +t.value; return; }
      if (a === "stepmode") { st.step = t.checked; return; }
      if (a === "labels") { st.labels = t.checked; render(); return; }
      if (a === "import") { const f = t.files[0]; if (!f) return; f.text().then(s => { try { const o = JSON.parse(s); const n = o.net || o; if (!n.devices || !n.links) throw new Error("not a network"); snap(); setNet(n); save(); logNote({ note: "Imported " + f.name + "." }); } catch (err) { alert("That file is not a network exported from this editor."); } }); t.value = ""; return; }
      const d = st.sel && NC.dev(st.net, st.sel);
      if (!d) return;
      if (t.dataset.f === "name") { const v = t.value.trim().slice(0, 24); if (v) change(() => { d.name = v; }, { keepPanel: true }); return; }
      if (t.dataset.f === "html") { change(() => { d.svc.http.html = t.value; }, { keepPanel: true }); return; }
      if (t.dataset.svc) { change(() => { d.svc[t.dataset.svc].on = t.checked; }); return; }
      if (t.name === "mode" && t.form && t.form.dataset.form === "ip") {
        if (t.value === "dhcp") change(() => { d.dhcp = true; const r = NC.dhcp(st.net, d.id); play(r.steps, `${d.name} asks for an address by DHCP`); });
        else change(() => { d.dhcp = false; });
      }
    });
    root.addEventListener("submit", e => {
      e.preventDefault();
      const f = e.target, F = new FormData(f), d = st.sel && NC.dev(st.net, st.sel), kind = f.dataset.form, msg = $(f, ".nl-msg");
      if (!d) return;
      const val = k => String(F.get(k) || "").trim();
      if (kind === "ip") {
        const ip = val("ip"), mask = val("mask"), gw = val("gw"), dns = val("dns");
        const bad = (ip && !NC.isIP(ip)) ? "The IP address is not valid." : (mask && !NC.isMask(mask)) ? "The subnet mask is not valid." : (gw && !NC.isIP(gw)) ? "The gateway is not a valid address." : (dns && !NC.isIP(dns)) ? "The DNS server is not a valid address." : "";
        if (bad) { msg.textContent = bad; msg.className = "nl-msg nl-bad"; return; }
        change(() => { d.ifs[0].ip = ip; d.ifs[0].mask = mask || (ip ? NC.n2ip(NC.classMaskN(NC.ip2n(ip))) : ""); d.gw = gw; d.dns = dns; });
        const m2 = $(side, ".nl-msg"); if (m2) { m2.textContent = "Saved."; m2.className = "nl-msg nl-ok"; }
      }
      if (kind === "web" && d) doWeb(d, val("url"));
      if (kind === "dnsadd") { const nme = val("name"), ip = val("ip"); if (!nme || !NC.isIP(ip)) return; change(() => { d.svc.dns.recs.push({ name: nme, ip }); }); }
      if (kind === "dhcpsrv") change(() => { Object.assign(d.svc.dhcp, { on: !!F.get("on"), gw: val("gw"), dns: val("dns"), start: val("start"), mask: val("mask"), max: +val("max") || 50 }); });
      if (kind === "frmap") { const ad = +val("ad"), bd = +val("bd"); if (!ad || !bd) return; change(() => { d.frmap.push({ a: val("a"), ad, b: val("b"), bd }); }); }
      if (kind === "router" || kind === "switch") {
        const cmds = [];
        if (val("hostname") && val("hostname") !== d.hostname) cmds.push("hostname " + val("hostname"));
        if (kind === "router") {
          $$(f, "tr[data-if]").forEach(tr => {
            const i = NC.iface(d, tr.dataset.if), ip = $(tr, '[name="ip"]').value.trim(), mask = $(tr, '[name="mask"]').value.trim(), on = $(tr, '[name="on"]').checked, ck = $(tr, '[name="clock"]');
            const c = [];
            if (ip !== (i.ip || "") || mask !== (i.mask || "")) c.push(ip ? `ip address ${ip} ${mask || NC.n2ip(NC.classMaskN(NC.ip2n(ip)))}` : "no ip address");
            if (ck && String(i.clock || "") !== ck.value) c.push(ck.value ? "clock rate " + ck.value : "no clock rate");
            if (on === !!i.shut) c.push(on ? "no shutdown" : "shutdown");
            if (c.length) cmds.push("interface " + i.n, ...c, "exit");
          });
          if (val("rnet") && val("rmask") && val("rnh")) cmds.push(`ip route ${val("rnet")} ${val("rmask")} ${val("rnh")}`);
        } else {
          if (val("vid")) { cmds.push("vlan " + val("vid")); if (val("vname")) cmds.push("name " + val("vname")); cmds.push("exit"); }
          if (val("stp") !== (d.stpMode === "rapid-pvst" ? "rapid-pvst" : "pvst")) cmds.push("spanning-tree mode " + val("stp"));
          if (+val("prio") !== ((d.stpPrio || {})[1] ?? 32768)) cmds.push("spanning-tree vlan 1 priority " + val("prio"));
          $$(f, "tr[data-if]").forEach(tr => {
            const i = NC.iface(d, tr.dataset.if), mode = $(tr, '[name="mode"]').value, vlan = +$(tr, '[name="vlan"]').value, on = $(tr, '[name="on"]').checked;
            const c = [];
            if (mode !== i.mode) c.push(mode === "dynamic" ? "switchport mode dynamic auto" : "switchport mode " + mode);
            if (vlan !== (i.vlan || 1)) c.push("switchport access vlan " + vlan);
            if (on === !!i.shut) c.push(on ? "no shutdown" : "shutdown");
            if (c.length) cmds.push("interface " + i.n, ...c, "exit");
          });
        }
        if (!cmds.length) return;
        let out = "";
        change(() => { out = equiv(d, cmds); });
        const eq = $(side, ".nl-eq"); if (eq) eq.textContent = "Equivalent IOS commands:\n" + cmds.join("\n") + (/[%]/.test(out) ? "\n\n" + out.split("\n").filter(x => /%|\^/.test(x)).join("\n") : "");
      }
    });

    /* ---------------- pointer: select, drag, pan, place ---------------- */
    let drag = null;
    svg.addEventListener("pointerdown", e => {
      const g = e.target.closest("[data-dev]"), lk = e.target.closest("[data-link]");
      const pt = toSvg(e);
      pop.hidden = true;
      if (st.add) {
        const t = st.add; st.add = null; hintSet("");
        change(() => {
          const base = NAMEBASE[t.type]; let k = 0; while (st.net.devices.some(d => d.name === base + k)) k++;
          const d = NC.newDevice(t.type, { id: t.type + Date.now().toString(36), name: base + k, x: Math.round(pt.x), y: Math.round(pt.y), model: t.model || undefined });
          st.net.devices.push(d); st.sel = d.id; st.selLink = null;
        });
        return;
      }
      if (g) {
        const d = NC.dev(st.net, g.dataset.dev);
        if (st.tool !== "select") { clickDev(d, pt); return; }
        drag = { d, dx: pt.x - d.x, dy: pt.y - d.y, moved: false, id: e.pointerId, start: JSON.stringify(st.net) };
        try { svg.setPointerCapture(e.pointerId); } catch (err) { }
        return;
      }
      if (lk) {
        const l = st.net.links.find(x => x.id === lk.dataset.link);
        if (st.tool === "delete") { change(() => { st.net.links = st.net.links.filter(x => x !== l); }); return; }
        st.selLink = l.id; st.sel = null; render(); panel(); return;
      }
      drag = { pan: true, x: e.clientX, y: e.clientY, vb: vb.slice(), id: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch (err) { }
    });
    svg.addEventListener("pointermove", e => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.pan) { const m = svg.getScreenCTM(); if (!m) return; vb[0] = drag.vb[0] - (e.clientX - drag.x) / m.a; vb[1] = drag.vb[1] - (e.clientY - drag.y) / m.d; applyVB(); return; }
      const pt = toSvg(e);
      const nx = Math.round(pt.x - drag.dx), ny = Math.round(pt.y - drag.dy);
      if (Math.abs(nx - drag.d.x) + Math.abs(ny - drag.d.y) > 1) drag.moved = true;
      drag.d.x = nx; drag.d.y = ny;
      if (!drag.raf) drag.raf = requestAnimationFrame(() => { if (drag) drag.raf = 0; render(); });
    });
    const endDrag = e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dr = drag; drag = null;
      if (dr.pan) { if (Math.abs(e.clientX - dr.x) + Math.abs(e.clientY - dr.y) < 4 && (st.sel || st.selLink)) { st.sel = null; st.selLink = null; render(); panel(); } return; }
      if (dr.moved) { st.undo.push(dr.start); save(); render(); }
      else clickDev(dr.d);
    };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
    svg.addEventListener("keydown", e => { const g = e.target.closest("[data-dev]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); clickDev(NC.dev(st.net, g.dataset.dev)); } });
    svg.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });

    /* ---------------- share link ---------------- */
    async function share(btn) {
      const json = JSON.stringify({ lab, preset: presets[st.pi].id, net: st.net });
      let data = "j" + btoa(unescape(encodeURIComponent(json)));
      try {
        if (window.CompressionStream) {
          const cs = new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"));
          const buf = new Uint8Array(await new Response(cs).arrayBuffer());
          let s = ""; buf.forEach(b => s += String.fromCharCode(b));
          data = "z" + btoa(s);
        }
      } catch (e) { }
      const url = location.href.split("#")[0] + "#net=" + data.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      try { await navigator.clipboard.writeText(url); btn.textContent = "Link copied"; } catch (e) { window.prompt("Copy this link:", url); }
      setTimeout(() => btn.textContent = "Copy share link", 2500);
    }
    async function fromHash() {
      const m = location.hash.match(/^#net=([zj])(.+)$/); if (!m) return null;
      try {
        const b = atob(m[2].replace(/-/g, "+").replace(/_/g, "/") + "===".slice((m[2].length + 3) % 4));
        let json;
        if (m[1] === "z") { const bytes = Uint8Array.from(b, c => c.charCodeAt(0)); const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")); json = await new Response(ds).text(); }
        else json = decodeURIComponent(escape(b));
        const o = JSON.parse(json);
        return o;
      } catch (e) { return null; }
    }

    /* ---------------- simulation clock ---------------- */
    function clockShow() { const c = Math.floor(NC.rt(st.net).clock), el = $(root, ".nl-clock b"); if (el) el.textContent = Math.floor(c / 60) + ":" + String(c % 60).padStart(2, "0"); }
    let lastT = performance.now();
    setInterval(() => {
      const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
      if (!st.net || document.hidden) return;
      const r = NC.rt(st.net), had = Object.values(r.stpTimers).some(t => t > r.clock);
      r.clock += dt;
      clockShow();
      if (had) { const still = Object.values(r.stpTimers).some(t => t > r.clock); render(); if (!still) logNote({ note: "Spanning tree has converged: every port is forwarding or blocking." }); }
    }, 1000);

    /* ---------------- start ---------------- */
    (async () => {
      const h = await fromHash();
      if (h && h.net && h.lab === lab) { const i = Math.max(0, presets.findIndex(p => p.id === h.preset)); st.pi = i; $(root, '[data-a="preset"]').value = i; $(root, ".nl-desc").textContent = presets[i].desc || ""; setNet(h.net); logNote({ note: "Loaded the network from the shared link." }); tryList(); }
      else loadPreset(0);
    })();
  }

  window.NETUI = { mount };
  const auto = () => document.querySelectorAll("[data-netlab]").forEach(el => mount(el, { lab: +el.dataset.netlab, course: el.dataset.netcourse || "cn" }));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();
