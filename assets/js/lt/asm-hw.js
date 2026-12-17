/* asm-hw.js: COAL trainer tools: MDA-8086 kit and serial monitor, 7-segment, dot matrix and 8255 helpers,
   and an 8051 board simulator with delay and Intel HEX tools. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  LT.load("asm").then(function () {
  var A = LT.asm, X86 = A.X86, num = A.num, hexIn = A.hexIn, bin = A.bin, bits = A.bits, sgn = A.sgn, flagPills = A.flagPills, regGrid = A.regGrid, snapCpu = A.snapCpu, errBox = A.errBox, presetSel = A.presetSel, screenPre = A.screenPre, biosKey = A.biosKey;
  var hx = X86.hx, R16 = X86.R16, R8 = X86.R8, SR = X86.SR;
  /* ===== MDA-8086 trainer pieces ===== */
  var SEGN = ["a", "b", "c", "d", "e", "f", "g", "dp"];
  var SEGP = { a: "12,6 48,6 42,12 18,12", b: "50,8 50,47 44,43 44,14", c: "50,53 50,92 44,86 44,57", d: "12,94 48,94 42,88 18,88", e: "10,53 16,57 16,86 10,92", f: "10,8 16,14 16,43 10,47", g: "12,50 18,46 42,46 48,50 42,54 18,54" };
  var SEG7 = { "0": 0xC0, "1": 0xF9, "2": 0xA4, "3": 0xB0, "4": 0x99, "5": 0x92, "6": 0x82, "7": 0xF8, "8": 0x80, "9": 0x90, A: 0x88, b: 0x83, C: 0xC6, d: 0xA1, E: 0x86, F: 0x8E };
  function seg7box(click) {
    var d = h("div.lt-svgbox"); d.style.maxWidth = "7.5rem";
    d.innerHTML = '<svg viewBox="0 0 64 100" role="img" aria-label="7-segment digit">' + SEGN.map(function (s, i) { return s === "dp" ? '<circle class="as-seg" data-s="7" cx="57" cy="92" r="4"/>' : '<polygon class="as-seg" data-s="' + i + '" points="' + SEGP[s] + '"/>'; }).join("") + "</svg>";
    if (click) d.addEventListener("click", function (e) { var s = e.target.getAttribute && e.target.getAttribute("data-s"); if (s != null) click(+s); });
    return d;
  }
  function seg7set(box, code) { [].forEach.call(box.querySelectorAll("[data-s]"), function (p) { var on = !((code >> +p.getAttribute("data-s")) & 1); p.setAttribute("class", "as-seg" + (on ? " hi" : "")); }); }
  function segList(code) { var l = []; for (var i = 0; i < 8; i++) if (!((code >> i) & 1)) l.push(SEGN[i]); return l.length ? l.join(" ") : "none"; }
  function dotBox(click) {
    var g = h("div.as-dm", { role: "group", "aria-label": "8 by 8 dot matrix" });
    for (var i = 0; i < 64; i++) (function (i) { g.appendChild(h("i", { title: "row " + (Math.floor(i / 8) + 1) + ", column " + (i % 8 + 1), onclick: click ? function () { click(i); } : null })); })(i);
    return g;
  }
  function dotSet(g, cells) { for (var i = 0; i < 64; i++) g.children[i].className = ["", "g", "r", "o"][cells[i]] || ""; }

  /* approximate 8086 clock counts, enough for delay loops */
  function clocks(I, taken) {
    var op = I.op, mem = (I.a && I.a.k === "m") || (I.b && I.b.k === "m"), ea = mem ? 9 : 0, imm = I.b && I.b.k === "i";
    if (I.cc != null && op[0] === "J") return taken ? 16 : 4;
    switch (op) {
      case "LOOP": return taken ? 17 : 5;
      case "LOOPE": case "LOOPZ": return taken ? 18 : 6;
      case "LOOPNE": case "LOOPNZ": return taken ? 19 : 5;
      case "JCXZ": return taken ? 18 : 6;
      case "JMP": return I.ind ? 11 + ea : 15;
      case "CALL": return I.ind ? 16 + ea : 19;
      case "RET": return 8;
      case "PUSH": return mem ? 16 + ea : 11;
      case "POP": return mem ? 17 + ea : 8;
      case "INC": case "DEC": return mem ? 15 + ea : I.w ? 2 : 3;
      case "IN": case "OUT": return 10;
      case "NOP": case "CLC": case "STC": case "CLD": case "STD": return 2;
      case "NOT": case "NEG": return mem ? 16 + ea : 3;
      case "MUL": return I.w ? 124 : 70; case "IMUL": return I.w ? 134 : 80;
      case "DIV": return I.w ? 144 : 80; case "IDIV": return I.w ? 165 : 101;
      case "MOV": return mem ? 10 + ea : imm ? 4 : 2;
      case "SHL": case "SAL": case "SHR": case "SAR": case "ROL": case "ROR": case "RCL": case "RCR": return (I.b && I.b.k === "r" ? 8 + 4 * (0) : 2) + (mem ? 13 + ea : 0);
      case "INT": return 51;
    }
    return mem ? 16 + ea : imm ? 4 : 3;
  }
  var MHZ = 4915200;
  function Kit(dev) {
    var me = this; this.c = new X86.CPU(); this.dev = dev; this.port = {}; this.lit = new Float64Array(64); this.t = 0;
    this.c.onint = function (n) { return n === 3 ? { stop: "INT 3: back to the monitor." } : { err: "INT " + hx(n, 2) + "h has no handler on the kit in this simulator." }; };
    this.c.io = { inp: function () { return 0xFF; }, out: function (p, v) { me.port[p] = v; if (me.onout) me.onout(p, v); me.mark(); } };
    this.c.mem.fill(0xFF, 0, 0x10000); this.reset();
  }
  Kit.prototype = {
    reset: function () { var c = this.c; c.r = [0, 0, 0, 0, 0x0540, 0, 0, 0]; c.s = [0, 0, 0, 0]; c.ip = 0x1000; c.f = 0; },
    step: function () {
      var c = this.c, I = c.fetch(), next = (c.ip + I.len) & 0xFFFF, res = c.step();
      this.t += clocks(I, c.ip !== next); this.mark(); return res;
    },
    /* which dots are lit right now (dot matrix): column select 1Ch (1 = on), green rows 1Ah and red rows 18h (0 = on) */
    now: function () {
      var col = this.port[0x1C] || 0, gr = this.port[0x1A] == null ? 0xFF : this.port[0x1A], rd = this.port[0x18] == null ? 0xFF : this.port[0x18], out = [];
      for (var r = 0; r < 8; r++) for (var k = 0; k < 8; k++) { var on = (col >> k) & 1; out.push(on ? (!((gr >> r) & 1) ? 1 : 0) | (!((rd >> r) & 1) ? 2 : 0) : 0); }
      return out;
    },
    mark: function () { if (this.dev !== "dot") return; var n = this.now(); for (var i = 0; i < 64; i++) if (n[i]) this.lit[i] = this.t, this["c" + i] = n[i]; },
    seen: function () { var n = this.now(), out = []; for (var i = 0; i < 64; i++) out.push(n[i] || (this.t - this.lit[i] < MHZ * 0.03 ? this["c" + i] || 0 : 0)); return out; }
  };
  function loadKitProgram(kit, p) {
    var a = X86.assemble(p.code, { hex: true, base: 0, org: p.org != null ? p.org : 0x1000 });
    if (!a.ok) return a;
    a.listing.forEach(function (L) { L.bytes.forEach(function (b, i) { kit.c.mem[(L.seg << 4) + L.off + i] = b; }); });
    (p.mem || []).forEach(function (m) { var o = parseInt(m[0], 16); m[1].split(/\s+/).forEach(function (b, i) { kit.c.mem[o + i] = parseInt(b, 16); }); });
    return a;
  }
  function listingTable(a) { return LT.table(["Address", "Machine code", "Instruction"], a.listing.filter(function (L) { return L.bytes.length; }).map(function (L) { return [hx(L.seg, 4) + ":" + hx(L.off, 4), L.bytes.map(function (b) { return hx(b, 2); }).join(" "), LT.esc(L.src.trim())]; })); }

  LT.register("asm-kit", function (el, cfg) {
    var kit = new Kit(cfg.dev), c = kit.c, lcd = h("div.as-lcd", { "aria-live": "polite" }), side = h("div"), dev = h("div"), stat = h("p.as-st"), lst = h("div"), err = errBox();
    var mode = "idle", seg = 0, off = 0x1000, ent = "", part = "seg", regRow = 0, timer = null, msg = "";
    var seg7 = cfg.dev === "seg7" ? seg7box() : null, dm = cfg.dev === "dot" ? dotBox() : null;
    function pad(s) { s = String(s); while (s.length < 16) s += " "; return s.slice(0, 16); }
    function addrOf() { return ((seg << 4) + off) & 0xFFFFF; }
    function lcdText() {
      if (timer) return ["RUNNING...", "MON stops it"];
      if (mode === "idle") return [msg || "MDA-8086 KIT", "AD, REG or GO"];
      if (mode === "addr") { var s = part === "seg" ? ent.padStart(4, "0").slice(-4) + ":" + hx(off, 4) : hx(seg, 4) + ":" + ent.padStart(4, "0").slice(-4); return [s, part === "seg" ? "segment, then :" : "offset, then DA"]; }
      if (mode === "data") { var b = ent ? ent.padStart(2, "0").slice(-2) : hx(c.mem[addrOf()], 2); var I = X86.decode(function (x) { return c.mem[x]; }, seg, off); return [hx(seg, 4) + ":" + hx(off, 4) + "  " + b + (ent ? "_" : ""), X86.disasm(I)]; }
      if (mode === "reg") { var R = regPairs(); return [R[regRow], R[regRow + 1] || ""]; }
      return [msg, ""];
    }
    function regPairs() { var v = function (n) { return n === "FL" ? c.f : R16.indexOf(n) >= 0 ? c.r[R16.indexOf(n)] : n === "IP" ? c.ip : c.s[SR.indexOf(n)]; }; return [["AX", "BX"], ["CX", "DX"], ["SP", "BP"], ["SI", "DI"], ["CS", "DS"], ["SS", "ES"], ["IP", "FL"]].map(function (p) { return p[0] + "=" + hx(v(p[0]), 4) + " " + p[1] + "=" + hx(v(p[1]), 4); }); }
    function show() {
      var t = lcdText(); lcd.textContent = pad(t[0]) + "\n" + pad(t[1]);
      side.innerHTML = ""; side.append(regGrid(c, kit.prev), flagPills(c.f, kit.prev ? kit.prev.f : null, X86.FLAGS.slice(0, 6)));
      var a = addrOf() & 0xFFFF0, cells = h("div.lt-cells");
      for (var i = 0; i < 16; i++) cells.appendChild(h("div.lt-cell" + (a + i === addrOf() && mode === "data" ? ".cmp" : ""), h("small", hx((a + i) & 0xFFFF, 4)), hx(c.mem[a + i], 2)));
      side.append(h("small", "Memory near " + hx(seg, 4) + ":" + hx(off & 0xFFF0, 4)), cells);
      if (seg7) seg7set(seg7, kit.port[0x19] == null ? 0xFF : kit.port[0x19]);
      if (dm) dotSet(dm, kit.seen());
      stat.textContent = "Simulated time: " + (kit.t / MHZ * 1000).toFixed(1) + " ms at 4.9152 MHz (clock counts are approximate)." + (kit.port[0x1F] != null ? " Port 1Fh got " + hx(kit.port[0x1F], 2) + "h." : "") + (kit.port[0x19] != null ? " Port 19h holds " + hx(kit.port[0x19], 2) + "h." : "") + (kit.port[0x1C] != null ? " Ports 1Ch, 1Ah, 18h: " + [0x1C, 0x1A, 0x18].map(function (p) { return hx(kit.port[p] == null ? 0xFF : kit.port[p], 2); }).join(", ") + "." : "");
    }
    function commit() { if (mode === "data" && ent) { c.mem[addrOf()] = parseInt(ent, 16) & 255; ent = ""; } }
    function key(k) {
      if (timer && k !== "MON" && k !== "RES") return;
      msg = ""; err.textContent = "";
      if (/^[0-9A-F]$/.test(k)) {
        if (mode === "addr" || mode === "data") ent = (ent + k).slice(mode === "data" ? -2 : -4);
        else { msg = "Press AD first"; mode = "msg"; }
      } else if (k === "AD") { mode = "addr"; part = "seg"; ent = ""; }
      else if (k === ":") { commit(); if (mode === "addr" && part === "seg") { seg = ent ? parseInt(ent, 16) : seg; } mode = "addr"; part = "off"; ent = ""; }
      else if (k === "DA") { if (mode === "addr") { if (part === "seg") seg = ent ? parseInt(ent, 16) : seg; else off = ent ? parseInt(ent, 16) : off; } c.s[1] = seg; c.ip = off; mode = "data"; ent = ""; }
      else if (k === "+" || k === "-") {
        if (mode === "reg") regRow = Math.max(0, Math.min(5, regRow + (k === "+" ? 1 : -1)));
        else if (mode === "data") { commit(); off = (off + (k === "+" ? 1 : 0xFFFF)) & 0xFFFF; }
      }
      else if (k === "REG") { commit(); mode = "reg"; regRow = 0; }
      else if (k === "STP") { commit(); if (mode === "addr" || mode === "data") { c.s[1] = seg; c.ip = off; } kit.prev = snapCpu(c); var r = kit.step(); after(r); mode = "reg"; regRow = 0; seg = c.s[1]; off = c.ip; }
      else if (k === "GO") { commit(); if (mode === "addr" || mode === "data") { c.s[1] = seg; c.ip = off; } kit.prev = snapCpu(c); go(); }
      else if (k === "MON") { if (timer) { clearTimeout(timer); timer = null; msg = "Stopped by MON"; } mode = timer ? mode : "msg"; seg = c.s[1]; off = c.ip; }
      else if (k === "RES") { if (timer) { clearTimeout(timer); timer = null; } kit.reset(); kit.port = {}; kit.lit.fill(-1e12); kit.t = 0; mode = "idle"; seg = 0; off = 0x1000; ent = ""; }
      show();
    }
    function after(r) { if (r) { msg = r.stop ? "INT 3: stopped" : "Error"; if (r.err) err.textContent = r.err; mode = "msg"; } }
    function go() {
      var t0 = Date.now(), base = kit.t;
      function tick() {
        timer = null;
        if (!el.isConnected && t0 + 2000 < Date.now()) return;
        var want = base + (Date.now() - t0) / 1000 * MHZ, n = 0, r = null;
        while (kit.t < want && n < 40000 && !r) { r = kit.step(); n++; }
        if (r) { after(r); seg = c.s[1]; off = c.ip; show(); if (!r.err) { mode = "reg"; regRow = 0; show(); } return; }
        timer = setTimeout(tick, 40); show();
      }
      tick();
    }
    var keys = ["C", "D", "E", "F", "RES", "8", "9", "A", "B", "AD", "4", "5", "6", "7", "DA", "0", "1", "2", "3", ":", "+", "-", "STP", "GO", "REG", "MON"];
    var padEl = h("div.as-pad", keys.map(function (k) { return h("button" + (/^[0-9A-F]$/.test(k) ? "" : ".fn"), { type: "button", onclick: function () { key(k); } }, k === "-" ? "−" : k); }));
    lcd.tabIndex = 0;
    lcd.addEventListener("keydown", function (e) { var k = e.key.toUpperCase(); var map = { ENTER: "DA", "=": "+", "_": "-", R: "REG", S: "STP", G: "GO", ESCAPE: "MON" }; k = map[k] || k; if (/^[0-9A-F:+-]$|^(DA|REG|STP|GO|MON)$/.test(k)) { e.preventDefault(); key(k); } });
    var presets = cfg.presets || [];
    function loadP(p) {
      err.textContent = ""; lst.innerHTML = "";
      var a = loadKitProgram(kit, p);
      if (!a.ok) { err.textContent = "Line " + a.errors[0].line + ": " + a.errors[0].msg; return; }
      lst.append(h("small", "Loaded into memory, as if you had typed it with AD, DA and +:"), listingTable(a));
      key("RES"); seg = 0; off = a.listing.filter(function (L) { return L.bytes.length; })[0].off; mode = "data"; c.s[1] = 0; c.ip = off; show();
    }
    el.append(h("div.lt-split", h("div", lcd, padEl, h("small.lt-note", "Keyboard: click the display, then type hex digits, :, +, -, Enter for DA, R for REG, S for STP, G for GO, Esc for MON.")), h("div", seg7 || dm ? h("div", h("b", cfg.dev === "seg7" ? "7-segment display (port 19h)" : "Dot matrix (ports 1Ch, 1Ah, 18h)"), seg7 || dm) : "", side)),
      stat, err, presets.length ? h("div", presetSel(presets, loadP, "Program to load"), LT.btn("Load it", function () { loadP(presets[+el.querySelector("select").value || 0]); })) : "", lst);
    kit.lit.fill(-1e12); show();
    if (presets.length && cfg.autoload !== false) loadP(presets[0]);
  });

  /* ===== kind: serial monitor terminal (PC mode) ===== */
  LT.register("asm-mon", function (el, cfg) {
    var kit = new Kit(), c = kit.c, term = h("div.as-term", { "aria-live": "polite" }), inp = LT.input("", { size: 30, label: "Command", ph: "type a command, then Enter" }), pend = null;
    function out(s) { term.textContent += s; term.scrollTop = term.scrollHeight; }
    function prompt() { out("8086 > "); }
    function addr(s) { var m = /^([0-9A-F]{1,4}):([0-9A-F]{1,4})$/i.exec(s) || /^()([0-9A-F]{1,5})$/i.exec(s); if (!m) throw new Error("Address? Write it as 0000:1000."); return m[1] === "" ? [0, parseInt(m[2], 16)] : [parseInt(m[1], 16), parseInt(m[2], 16)]; }
    function lin(a) { return ((a[0] << 4) + a[1]) & 0xFFFFF; }
    function hexv(s, max) { if (!/^[0-9A-F]+$/i.test(s)) throw new Error("\"" + s + "\" is not a hex number."); var v = parseInt(s, 16); if (max != null && v > max) throw new Error(s + " is too big."); return v; }
    function regs() {
      var fl = "ODITSZAPC".split("").map(function (n, i) { return (c.f >> [11, 10, 9, 8, 7, 6, 4, 2, 0][i]) & 1 ? n : "."; }).join(" ");
      return "AX=" + hx(c.r[0], 4) + "  BX=" + hx(c.r[3], 4) + "  CX=" + hx(c.r[1], 4) + "  DX=" + hx(c.r[2], 4) + "\nSP=" + hx(c.r[4], 4) + "  BP=" + hx(c.r[5], 4) + "  SI=" + hx(c.r[6], 4) + "  DI=" + hx(c.r[7], 4) +
        "\nDS=" + hx(c.s[3], 4) + "  ES=" + hx(c.s[0], 4) + "  SS=" + hx(c.s[2], 4) + "  CS=" + hx(c.s[1], 4) + "\nIP=" + hx(c.ip, 4) + "  FL=" + hx(c.f, 4) + " = " + fl + "\n";
    }
    function dump(a, n) {
      var s = "", p = a[1] & 0xFFF0, end = a[1] + n;
      for (; p < end && p < 0x10000; p += 16) { s += hx(a[0], 4) + ":" + hx(p, 4) + " "; for (var i = 0; i < 16; i++) { var o = p + i; s += (i === 8 ? " -" : "") + " " + (o < a[1] || o >= end ? "  " : hx(c.mem[lin([a[0], o])], 2)); } s += "\n"; }
      return s;
    }
    function run(line) {
      var t = line.trim(), m, up = t.toUpperCase();
      if (pend) { var p = pend; pend = null; p(t); return; }
      out(t + "\n");
      try {
        if (!t) { prompt(); return; }
        var cmd = up[0], rest = up.slice(1).trim(), args = rest ? rest.split(/[\s,]+/) : [];
        if (cmd === "?" || cmd === "H") out("E addr        enter data, Enter alone stops\nD addr [len]  dump memory (hex length)\nR [reg]       show or change registers\nF addr,len,data  fill with a pattern\nM addr,len,addr  move a block\nG [addr]      run until INT 3 (CC)\nT [addr]      execute one instruction\nU [addr]      show the next instructions\n");
        else if (cmd === "E") { var a = addr(args[0] || ""); var ask = function () { out("       " + hx(a[0], 4) + ":" + hx(a[1], 4) + " " + hx(c.mem[lin(a)], 2) + " ? "); pend = function (v) { out(v + "\n"); if (!v) { prompt(); return; } try { c.mem[lin(a)] = hexv(v, 255); } catch (e) { out(e.message + "\n"); } a[1] = (a[1] + 1) & 0xFFFF; ask(); }; }; ask(); return; }
        else if (cmd === "D") { var a2 = addr(args[0] || "0000:1000"), n = args[1] ? hexv(args[1], 0x1000) : 0x80; out(dump(a2, n)); }
        else if (cmd === "R") {
          if (!args.length) out(regs());
          else { var nm = args[0], isR = R16.indexOf(nm), isS = SR.indexOf(nm); if (isR < 0 && isS < 0 && nm !== "IP" && nm !== "FL") throw new Error("Unknown register " + nm + ".");
            var get = function () { return isR >= 0 ? c.r[isR] : isS >= 0 ? c.s[isS] : nm === "IP" ? c.ip : c.f; };
            out(nm + " = " + hx(get(), 4) + " "); pend = function (v) { out(v + "\n"); if (v) { try { var x = hexv(v, 0xFFFF); if (isR >= 0) c.r[isR] = x; else if (isS >= 0) c.s[isS] = x; else if (nm === "IP") c.ip = x; else c.f = x & 0x0FD5; } catch (e) { out(e.message + "\n"); } } prompt(); }; return; }
        }
        else if (cmd === "F") { if (args.length < 3) throw new Error("Use F addr,len,data, for example F 0000:4000,100,56781234."); var a3 = addr(args[0]), n3 = hexv(args[1], 0x10000), d = args[2]; if (d.length % 2) d = "0" + d; var bytes = d.match(/../g).map(function (x) { return hexv(x); }); for (var i = 0; i < n3; i++) c.mem[lin([a3[0], (a3[1] + i) & 0xFFFF])] = bytes[i % bytes.length]; }
        else if (cmd === "M") { if (args.length < 3) throw new Error("Use M from,len,to, for example M 0000:4000,100,0000:2000."); var f = addr(args[0]), n4 = hexv(args[1], 0x10000), to = addr(args[2]), tmp = []; for (var j = 0; j < n4; j++) tmp.push(c.mem[lin([f[0], (f[1] + j) & 0xFFFF])]); tmp.forEach(function (b, j) { c.mem[lin([to[0], (to[1] + j) & 0xFFFF])] = b; }); }
        else if (cmd === "G" || cmd === "T") {
          if (args[0]) { var a5 = addr(args[0]); c.s[1] = a5[0]; c.ip = a5[1]; }
          if (cmd === "T") { var I = c.fetch(); out(hx(c.s[1], 4) + ":" + hx(c.ip, 4) + "  " + X86.disasm(I) + "\n"); var r1 = kit.step(); if (r1 && r1.err) out(r1.err + "\n"); out(regs()); }
          else { var r2 = null, k = 0; for (; k < 200000 && !r2; k++) r2 = kit.step(); out(r2 ? (r2.err || "INT 3 reached after " + k + " instructions.") + "\n" : "Still running after 200000 instructions: the program has no INT 3, so the kit would only stop when you press MON or reset it.\n"); out(regs()); }
        }
        else if (cmd === "U") { if (args[0]) { var a6 = addr(args[0]); c.s[1] = a6[0]; c.ip = a6[1]; } var ip = c.ip; for (var q = 0; q < 8; q++) { var I2 = X86.decode(function (x) { return c.mem[x]; }, c.s[1], ip), bs = []; for (var z = 0; z < I2.len; z++) bs.push(hx(c.mem[lin([c.s[1], ip + z])], 2)); out(hx(c.s[1], 4) + ":" + hx(ip, 4) + "  " + (bs.join(" ") + "            ").slice(0, 15) + X86.disasm(I2) + "\n"); ip = (ip + I2.len) & 0xFFFF; } }
        else throw new Error("Unknown command " + cmd + ". Type ? for the list.");
      } catch (e) { out(e.message + "\n"); }
      prompt();
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); var v = inp.value; inp.value = ""; run(v); } });
    var demo = cfg.demo || [];
    el.append(term, LT.row(inp, LT.btn("Enter", function () { var v = inp.value; inp.value = ""; run(v); }, "primary"), LT.btn("Reset kit", function () { kit = new Kit(); c = kit.c; pend = null; term.textContent = ""; out("Kit reset: memory is FF, SP = 0540, IP = 1000.\n"); prompt(); })),
      demo.length ? h("div.lt-acts", h("small", "Type for me: "), demo.map(function (d) { return LT.btn(d.name, function () { if (pend) run(""); d.lines.forEach(run); }, "ghost"); })) : "");
    out("MDA-8086 serial monitor (simulated). Type ? for the commands.\n"); prompt();
  });

  /* ===== kind: 7-segment code builder ===== */
  LT.register("asm-seg7", function (el, cfg) {
    var code = SEG7[cfg.digit || "3"] || 0xB0, box = seg7box(function (s) { code ^= 1 << s; show(); }), info = h("div"), prog = h("div.lt-out");
    var dig = LT.select(Object.keys(SEG7).map(function (k) { return [k, "Digit " + k]; }), cfg.digit || "3", function () { code = SEG7[dig.value]; show(); }, "Pattern");
    var cin = LT.input(hx(code, 2) + "h", { size: 5, label: "Code" }), err = errBox();
    cin.addEventListener("change", function () { err.textContent = ""; try { code = num(/^[0-9a-f]{2}$/i.test(cin.value.trim()) ? cin.value.trim() + "h" : cin.value, 0); show(); } catch (e) { err.textContent = e.message; } });
    function show() {
      seg7set(box, code); cin.value = hx(code, 2) + "h";
      var match = Object.keys(SEG7).filter(function (k) { return SEG7[k] === code; })[0];
      info.innerHTML = "";
      info.append(LT.table(["Bit", "7", "6", "5", "4", "3", "2", "1", "0"], [["Segment", "dp", "g", "f", "e", "d", "c", "b", "a"], ["Bit value"].concat([7, 6, 5, 4, 3, 2, 1, 0].map(function (i) { return String((code >> i) & 1); })), ["Lit?"].concat([7, 6, 5, 4, 3, 2, 1, 0].map(function (i) { return (code >> i) & 1 ? "off" : "on"; }))]),
        h("p", "Lit segments: " + segList(code) + ". Code for the kit (a 0 lights a segment): ", h("b", hx(code, 2) + "h"), ". On a display where a 1 lights a segment the code would be " + hx(~code & 255, 2) + "h." + (match ? " This is the pattern for " + match + "." : "")));
      prog.textContent = "MOV AL,80     B0 80   ; 8255: all ports outputs\nOUT 1F,AL     E6 1F   ; control port\nMOV AL," + hx(code, 2) + "     B0 " + hx(code, 2) + "\nOUT 19,AL     E6 19   ; port A drives the segments\nINT 3         CC      ; back to the monitor";
    }
    var player = LT.player({ frames: 10, ms: 600, render: function (i) { code = SEG7[String(i)]; dig.value = String(i); show(); } });
    el.append(h("div.lt-split", h("div", box, h("small.lt-note", "Click a segment to switch it on or off.")), h("div", LT.row(LT.field("Pattern", dig), LT.field("Code", cin)), err, info)),
      h("b", "Count 0 to 9"), player.el, h("b", "Program for the kit"), prog,
      h("details", h("summary", "All the codes"), LT.table(["Digit"].concat(Object.keys(SEG7)), [["Code"].concat(Object.keys(SEG7).map(function (k) { return hx(SEG7[k], 2); }))])));
    show();
  });

  /* ===== kind: dot matrix editor and scan ===== */
  var FONT5 = { // 5 columns by 7 rows, my own drawing: one string per row, # = lit
    A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"], B: ["#### ", "#   #", "#   #", "#### ", "#   #", "#   #", "#### "], C: [" ####", "#    ", "#    ", "#    ", "#    ", "#    ", " ####"],
    D: ["#### ", "#   #", "#   #", "#   #", "#   #", "#   #", "#### "], E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"], F: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#    "],
    G: [" ####", "#    ", "#    ", "#  ##", "#   #", "#   #", " ### "], H: ["#   #", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"], I: [" ### ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
    J: ["  ###", "   # ", "   # ", "   # ", "   # ", "#  # ", " ##  "], K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"], L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
    M: ["#   #", "## ##", "# # #", "#   #", "#   #", "#   #", "#   #"], N: ["#   #", "##  #", "# # #", "#  ##", "#   #", "#   #", "#   #"], O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
    P: ["#### ", "#   #", "#   #", "#### ", "#    ", "#    ", "#    "], Q: [" ### ", "#   #", "#   #", "#   #", "# # #", "#  # ", " ## #"], R: ["#### ", "#   #", "#   #", "#### ", "# #  ", "#  # ", "#   #"],
    S: [" ####", "#    ", "#    ", " ### ", "    #", "    #", "#### "], T: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  "], U: ["#   #", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
    V: ["#   #", "#   #", "#   #", "#   #", "#   #", " # # ", "  #  "], W: ["#   #", "#   #", "#   #", "#   #", "# # #", "## ##", "#   #"], X: ["#   #", "#   #", " # # ", "  #  ", " # # ", "#   #", "#   #"],
    Y: ["#   #", "#   #", " # # ", "  #  ", "  #  ", "  #  ", "  #  "], Z: ["#####", "    #", "   # ", "  #  ", " #   ", "#    ", "#####"],
    "0": [" ### ", "#   #", "#  ##", "# # #", "##  #", "#   #", " ### "], "1": ["  #  ", " ##  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "], "2": [" ### ", "#   #", "    #", "   # ", "  #  ", " #   ", "#####"],
    "3": ["#### ", "    #", "    #", " ### ", "    #", "    #", "#### "], "4": ["   # ", "  ## ", " # # ", "#  # ", "#####", "   # ", "   # "], "5": ["#####", "#    ", "#### ", "    #", "    #", "#   #", " ### "],
    "6": [" ### ", "#    ", "#    ", "#### ", "#   #", "#   #", " ### "], "7": ["#####", "    #", "   # ", "  #  ", "  #  ", "  #  ", "  #  "], "8": [" ### ", "#   #", "#   #", " ### ", "#   #", "#   #", " ### "],
    "9": [" ### ", "#   #", "#   #", " ####", "    #", "    #", " ### "]
  };
  LT.register("asm-dot", function (el, cfg) {
    var cells = new Array(64).fill(0), paint = LT.select([["1", "Green"], ["2", "Red"], ["3", "Orange (both)"], ["0", "Off"]], "1", null, "Colour");
    var g = dotBox(function (i) { cells[i] = cells[i] === +paint.value ? 0 : +paint.value; show(); }), tbl = h("div"), prog = h("div.lt-out");
    var letter = LT.input(cfg.letter || "K", { size: 3, label: "Letter or digit" }), err = errBox();
    function loadLetter() {
      err.textContent = ""; var ch = (letter.value.trim()[0] || "").toUpperCase(), f = FONT5[ch];
      if (!f) { err.textContent = "I have patterns for A to Z and 0 to 9."; return; }
      cells.fill(0); f.forEach(function (row, r) { for (var k = 0; k < 5; k++) if (row[k] === "#") cells[r * 8 + k + 1] = +paint.value || 1; }); show();
    }
    function colBytes() { var res = []; for (var k = 0; k < 8; k++) { var gr = 0xFF, rd = 0xFF, font = 0; for (var r = 0; r < 8; r++) { var v = cells[r * 8 + k]; if (v & 1) gr &= ~(1 << r); if (v & 2) rd &= ~(1 << r); if (v) font |= 1 << r; } res.push({ col: 1 << k, gr: gr, rd: rd, font: font }); } return res; }
    function show() {
      dotSet(g, cells); var cb = colBytes();
      tbl.innerHTML = "";
      tbl.append(LT.table(["Column", "1Ch (column)", "1Ah (green rows)", "18h (red rows)", "Font byte"], cb.map(function (b, k) { return [k + 1, hx(b.col, 2), hx(b.gr, 2), hx(b.rd, 2), hx(b.font, 2)]; })));
      prog.textContent = "DB " + cb.map(function (b) { return hx(b.font, 2); }).join(",") + "   ; one byte per column, bit 0 = top row, 1 = lit\n\n; to show column 1 alone:\nMOV AL,80\nOUT 1E,AL   ; second 8255: all ports outputs\nMOV AL," + hx(cb[0].col, 2) + "\nOUT 1C,AL   ; select column 1\nMOV AL," + hx(cb[0].gr, 2) + "\nOUT 1A,AL   ; green rows (0 = on)\nMOV AL," + hx(cb[0].rd, 2) + "\nOUT 18,AL   ; red rows (0 = on)\nINT 3";
    }
    // scanning demo
    var sg = dotBox(), rate = LT.slider ? null : null, k = 0, timer = null, note = h("p.as-st");
    var sp = h("input", { type: "range", min: "1", max: "1000", value: "4", "aria-label": "Column changes per second" });
    function scanTick() {
      timer = null; if (!el.isConnected && k > 8) return;
      var r = +sp.value, refresh = r / 8;
      if (r >= 200) { dotSet(sg, cells); note.textContent = r + " column changes a second: each column is lit " + refresh.toFixed(0) + " times a second, so the eye sees the whole picture" + (refresh < 50 ? ", but it flickers" : " without flicker") + "."; timer = setTimeout(scanTick, 300); return; }
      var cur = cells.map(function (v, i) { return i % 8 === k ? v : 0; }); dotSet(sg, cur); var cb = colBytes()[k];
      note.textContent = "Column " + (k + 1) + ": OUT 1C," + hx(cb.col, 2) + "  OUT 1A," + hx(cb.gr, 2) + "  OUT 18," + hx(cb.rd, 2) + ". At " + r + " column changes a second you can see the scan; go above 400 for a steady picture.";
      k = (k + 1) % 8; timer = setTimeout(scanTick, Math.max(1000 / r, 33));
    }
    sp.addEventListener("input", function () { if (timer) clearTimeout(timer); scanTick(); });
    el.append(h("div.lt-split", h("div", g, LT.row(LT.field("Colour", paint), LT.field("Letter or digit", letter), LT.btn("Draw it", loadLetter), LT.btn("Clear", function () { cells.fill(0); show(); }))), h("div", err, tbl)),
      h("b", "The values to send"), prog, h("b", "Scanning: one column at a time"), h("div.lt-split", sg, h("div", LT.field("Column changes per second", sp), note)));
    if (cfg.cells) cfg.cells.forEach(function (v, i) { cells[i] = v; }); else loadLetter();
    show(); scanTick();
  });

  /* ===== kind: 8255 control word ===== */
  LT.register("asm-ppi", function (el, cfg) {
    var io = [["0", "output"], ["1", "input"]];
    var mA = LT.select([["0", "mode 0"], ["1", "mode 1"], ["2", "mode 2"]], "0", show, "Group A mode"), pA = LT.select(io, "0", show, "Port A"), pCu = LT.select(io, "0", show, "Port C upper");
    var mB = LT.select([["0", "mode 0"], ["1", "mode 1"]], "0", show, "Group B mode"), pB = LT.select(io, "0", show, "Port B"), pCl = LT.select(io, "0", show, "Port C lower");
    var win = LT.input("80h", { size: 5, label: "Control word" }), err = errBox(), out = h("div"), ports = cfg.ports || { A: "19h", Control: "1Fh" };
    win.addEventListener("change", function () {
      err.textContent = ""; var v; try { v = num(/^[0-9a-f]{2}$/i.test(win.value.trim()) ? win.value.trim() + "h" : win.value, 0); } catch (e) { err.textContent = e.message; return; }
      if (!(v & 0x80)) { err.textContent = ""; bsr(v); return; }
      mA.value = String(v & 0x40 ? 2 : (v >> 5) & 1); pA.value = String((v >> 4) & 1); pCu.value = String((v >> 3) & 1); mB.value = String((v >> 2) & 1); pB.value = String((v >> 1) & 1); pCl.value = String(v & 1); show();
    });
    function word() { return 0x80 | ((+mA.value === 2 ? 2 : +mA.value) << 5) | (+pA.value << 4) | (+pCu.value << 3) | (+mB.value << 2) | (+pB.value << 1) | +pCl.value; }
    function bsr(v) { out.innerHTML = ""; out.append(h("p", hx(v, 2) + "h has bit 7 = 0, so it is a bit set/reset word: it " + (v & 1 ? "sets" : "clears") + " bit " + ((v >> 1) & 7) + " of port C and leaves the other bits alone.")); }
    function show() {
      var v = word(); win.value = hx(v, 2) + "h";
      out.innerHTML = "";
      out.append(LT.table(["Bit", "7", "6 5", "4", "3", "2", "1", "0"], [["Meaning", "1 = mode set", "group A mode", "port A", "port C upper", "group B mode", "port B", "port C lower"], ["Value", "1", bin((v >> 5) & 3, 2), String((v >> 4) & 1), String((v >> 3) & 1), String((v >> 2) & 1), String((v >> 1) & 1), String(v & 1)]]),
        h("p", "Control word ", h("b", hx(v, 2) + "h"), " = " + bin(v, 8) + "b. A 1 in a port bit makes that port an input, a 0 an output." + (v === 0x80 ? " 80h makes all three ports outputs in mode 0, which is what the display programs use." : "")),
        h("div.lt-out", "MOV AL," + hx(v, 2) + "\nOUT " + (ports.Control || "1Fh").replace(/h$/i, "") + ",AL   ; write the control word first"), LT.table(Object.keys(ports), [Object.keys(ports).map(function (k) { return ports[k]; })]));
    }
    el.append(LT.row(LT.field("Group A mode", mA), LT.field("Port A", pA), LT.field("Port C upper", pCu)), LT.row(LT.field("Group B mode", mB), LT.field("Port B", pB), LT.field("Port C lower", pCl)), LT.field("Or type a control word", win), err, out);
    show();
  });

  /* ===== 8051 subset: assembler, simulator, delays and Intel HEX ===== */
  var SFR51 = { P0: 0x80, SP: 0x81, DPL: 0x82, DPH: 0x83, PCON: 0x87, TCON: 0x88, TMOD: 0x89, TL0: 0x8A, TL1: 0x8B, TH0: 0x8C, TH1: 0x8D, P1: 0x90, SCON: 0x98, SBUF: 0x99, P2: 0xA0, IE: 0xA8, P3: 0xB0, IP: 0xB8, PSW: 0xD0, ACC: 0xE0, B: 0xF0 };
  var BIT51 = { CY: 0xD7, C: 0xD7, AC: 0xD6, F0: 0xD5, RS1: 0xD4, RS0: 0xD3, OV: 0xD2, P: 0xD0, TF1: 0x8F, TR1: 0x8E, TF0: 0x8D, TR0: 0x8C, EA: 0xAF, RI: 0x98, TI: 0x99 };
  function asm51(src) {
    var lines = src.split("\n"), sym = {}, out = [], errors = [], pc = 0;
    for (var k in SFR51) sym[k] = SFR51[k];
    function val(s, pass) {
      s = s.trim(); var u = s.toUpperCase(), m;
      if (u === "$") return pc;
      if ((m = /^'(.)'$/.exec(s))) return m[1].charCodeAt(0);
      if ((m = /^([0-9][0-9A-F]*)H$/.exec(u))) return parseInt(m[1], 16);
      if ((m = /^([01]+)B$/.exec(u))) return parseInt(m[1], 2);
      if ((m = /^(\d+)D?$/.exec(u))) return parseInt(m[1], 10);
      if ((m = /^([A-Z_?][\w?]*)\s*([+-])\s*(.+)$/.exec(u))) { var a = val(m[1], pass), b = val(m[3], pass); return m[2] === "+" ? a + b : a - b; }
      if (/^[A-Z_?][\w?]*$/.test(u)) { if (u in sym) return sym[u]; if (pass === 2) throw new Error("Unknown name " + s + "."); return 0; }
      if (/^[0-9A-F]+$/.test(u) && /[A-F]/.test(u)) throw new Error(s + " looks like hex: write it as " + (/^[A-F]/.test(u) ? "0" : "") + u + "H.");
      throw new Error("I cannot read the number " + s + ".");
    }
    function bitAddr(s, pass) {
      var u = s.trim().toUpperCase(), m;
      if (u in BIT51) return BIT51[u];
      if ((m = /^(\w+)\.([0-7])$/.exec(u))) { var b = val(m[1], pass); if (b < 0x80 || b & 7) { if (b >= 0x20 && b < 0x30) return (b - 0x20) * 8 + +m[2]; throw new Error(m[1] + " is not bit addressable."); } return b + +m[2]; }
      return val(u, pass);
    }
    for (var pass = 1; pass <= 2; pass++) {
      pc = 0; out = []; errors = [];
      lines.forEach(function (raw, li) {
        var line = raw.replace(/;.*$/, ""), m, L = { n: li + 1, addr: pc, bytes: [], src: raw.replace(/\s+$/, "") };
        try {
          if ((m = /^\s*([A-Za-z_?][\w?]*)\s*:(.*)$/.exec(line))) { var nm = m[1].toUpperCase(); if (pass === 1) { if (nm in sym && !(nm in SFR51)) throw new Error("The label " + m[1] + " is defined twice."); sym[nm] = pc; } line = m[2]; }
          line = line.trim(); if (!line) { out.push(L); return; }
          if ((m = /^([A-Za-z_?][\w?]*)\s+EQU\s+(.+)$/i.exec(line))) { if (pass === 1) sym[m[1].toUpperCase()] = val(m[2], 1); out.push(L); return; }
          var sp = line.search(/\s/), mn = (sp < 0 ? line : line.slice(0, sp)).toUpperCase(), rest = sp < 0 ? "" : line.slice(sp).trim();
          var ops = rest ? rest.split(/\s*,\s*/) : [], U = ops.map(function (o) { return o.toUpperCase(); }), B = [];
          if (mn === "ORG") { pc = val(rest, pass); L.addr = pc; out.push(L); return; }
          if (mn === "END") { out.push(L); return; }
          if (mn === "DB") { ops.forEach(function (o) { var q = /^'(.*)'$/.exec(o); if (q && q[1].length > 1) q[1].split("").forEach(function (c) { B.push(c.charCodeAt(0)); }); else B.push(val(o, pass) & 255); }); L.bytes = B; L.data = 1; pc += B.length; out.push(L); return; }
          var rn = function (o) { var q = /^R([0-7])$/.exec(o); return q ? +q[1] : -1; }, ri = function (o) { var q = /^@R([01])$/.exec(o); return q ? +q[1] : -1; };
          var imm = function (o) { return o[0] === "#" ? val(o.slice(1), pass) & 255 : null; };
          var rel = function (o, len) { var t = val(o, pass), d = t - (pc + len); if (pass === 2 && (d < -128 || d > 127)) throw new Error("The jump to " + o + " is " + d + " bytes away; a relative jump reaches only -128 to +127."); return d & 255; };
          var need = function (n) { if (ops.length !== n) throw new Error(mn + " takes " + n + " operand" + (n === 1 ? "" : "s") + "."); };
          var srcA = function (base) { // ADD-style A,src
            need(2); if (U[0] !== "A") throw new Error(mn + " needs A as its first operand.");
            var s = U[1], r;
            if (s[0] === "#") return [base + 4, imm(s)];
            if ((r = rn(s)) >= 0) return [base + 8 + r];
            if ((r = ri(s)) >= 0) return [base + 6 + r];
            return [base + 5, val(s, pass) & 255];
          };
          var r, d;
          switch (mn) {
            case "NOP": B = [0]; break;
            case "RET": B = [0x22]; break;
            case "RETI": B = [0x32]; break;
            case "RL": case "RR": case "RLC": case "RRC": case "SWAP": case "DA":
              need(1); B = [{ RL: 0x23, RR: 0x03, RLC: 0x33, RRC: 0x13, SWAP: 0xC4, DA: 0xD4 }[mn]]; break;
            case "MUL": case "DIV": B = [mn === "MUL" ? 0xA4 : 0x84]; break;
            case "ADD": B = srcA(0x20); break; case "ADDC": B = srcA(0x30); break; case "SUBB": B = srcA(0x90); break;
            case "ANL": case "ORL": case "XRL":
              var bs = { ORL: 0x40, ANL: 0x50, XRL: 0x60 }[mn];
              if (U[0] === "A") B = srcA(bs);
              else if (U[0] === "C") { need(2); B = U[1][0] === "/" ? [mn === "ANL" ? 0xB0 : 0xA0, bitAddr(U[1].slice(1), pass)] : [mn === "ANL" ? 0x82 : 0x72, bitAddr(U[1], pass)]; }
              else { need(2); d = val(U[0], pass) & 255; B = U[1] === "A" ? [bs + 2, d] : [bs + 3, d, imm(U[1])]; }
              break;
            case "INC": case "DEC":
              need(1); var ib = mn === "INC" ? 0 : 0x10;
              if (U[0] === "A") B = [ib + 4]; else if (U[0] === "DPTR" && mn === "INC") B = [0xA3]; else if ((r = rn(U[0])) >= 0) B = [ib + 8 + r]; else if ((r = ri(U[0])) >= 0) B = [ib + 6 + r]; else B = [ib + 5, val(U[0], pass) & 255];
              break;
            case "CLR": case "CPL": case "SETB":
              need(1);
              if (U[0] === "A" && mn !== "SETB") B = [mn === "CLR" ? 0xE4 : 0xF4];
              else if (U[0] === "C") B = [{ CLR: 0xC3, CPL: 0xB3, SETB: 0xD3 }[mn]];
              else B = [{ CLR: 0xC2, CPL: 0xB2, SETB: 0xD2 }[mn], bitAddr(U[0], pass)];
              break;
            case "MOV":
              need(2); var a0 = U[0], a1 = U[1];
              if (a0 === "A") { if (a1[0] === "#") B = [0x74, imm(a1)]; else if ((r = rn(a1)) >= 0) B = [0xE8 + r]; else if ((r = ri(a1)) >= 0) B = [0xE6 + r]; else B = [0xE5, val(a1, pass) & 255]; }
              else if ((r = rn(a0)) >= 0) { if (a1 === "A") B = [0xF8 + r]; else if (a1[0] === "#") B = [0x78 + r, imm(a1)]; else B = [0xA8 + r, val(a1, pass) & 255]; }
              else if ((r = ri(a0)) >= 0) { if (a1 === "A") B = [0xF6 + r]; else if (a1[0] === "#") B = [0x76 + r, imm(a1)]; else B = [0xA6 + r, val(a1, pass) & 255]; }
              else if (a0 === "DPTR") { var v16 = val(a1.slice(1), pass); B = [0x90, (v16 >> 8) & 255, v16 & 255]; }
              else if (a0 === "C") B = [0xA2, bitAddr(a1, pass)];
              else if (a1 === "C") B = [0x92, bitAddr(a0, pass)];
              else { d = val(a0, pass) & 255; if (a1 === "A") B = [0xF5, d]; else if (a1[0] === "#") B = [0x75, d, imm(a1)]; else if ((r = rn(a1)) >= 0) B = [0x88 + r, d]; else if ((r = ri(a1)) >= 0) B = [0x86 + r, d]; else B = [0x85, val(a1, pass) & 255, d]; }
              break;
            case "MOVC": B = [U[1] === "@A+PC" ? 0x83 : 0x93]; break;
            case "XCH": need(2); if ((r = rn(U[1])) >= 0) B = [0xC8 + r]; else if ((r = ri(U[1])) >= 0) B = [0xC6 + r]; else B = [0xC5, val(U[1], pass) & 255]; break;
            case "PUSH": case "POP": need(1); B = [mn === "PUSH" ? 0xC0 : 0xD0, val(U[0], pass) & 255]; break;
            case "SJMP": need(1); B = [0x80, rel(ops[0], 2)]; break;
            case "JZ": case "JNZ": case "JC": case "JNC": need(1); B = [{ JZ: 0x60, JNZ: 0x70, JC: 0x40, JNC: 0x50 }[mn], rel(ops[0], 2)]; break;
            case "JB": case "JNB": case "JBC": need(2); B = [{ JB: 0x20, JNB: 0x30, JBC: 0x10 }[mn], bitAddr(U[0], pass), rel(ops[1], 3)]; break;
            case "DJNZ": need(2); if ((r = rn(U[0])) >= 0) B = [0xD8 + r, rel(ops[1], 2)]; else B = [0xD5, val(U[0], pass) & 255, rel(ops[1], 3)]; break;
            case "CJNE": need(3);
              if (U[0] === "A") B = U[1][0] === "#" ? [0xB4, imm(U[1]), rel(ops[2], 3)] : [0xB5, val(U[1], pass) & 255, rel(ops[2], 3)];
              else if ((r = rn(U[0])) >= 0) B = [0xB8 + r, imm(U[1]), rel(ops[2], 3)];
              else if ((r = ri(U[0])) >= 0) B = [0xB6 + r, imm(U[1]), rel(ops[2], 3)];
              else throw new Error("CJNE compares A, a register Rn or @Ri.");
              break;
            case "AJMP": case "ACALL": need(1); var t = val(ops[0], pass); if (pass === 2 && ((t & 0xF800) !== ((pc + 2) & 0xF800))) throw new Error(mn + " reaches only inside the same 2 KB block; use L" + mn.slice(1) + "."); B = [((t >> 3) & 0xE0) | (mn === "AJMP" ? 0x01 : 0x11), t & 255]; break;
            case "LJMP": case "LCALL": need(1); var t2 = val(ops[0], pass); B = [mn === "LJMP" ? 0x02 : 0x12, (t2 >> 8) & 255, t2 & 255]; break;
            default: throw new Error("I do not know the 8051 instruction " + mn + " (or it is not in this simulator).");
          }
          B.forEach(function (x) { if (x == null) throw new Error("A number is missing: an immediate value needs #."); });
          L.bytes = B; pc += B.length;
        } catch (e) { errors.push({ line: li + 1, msg: e.message }); }
        out.push(L);
      });
    }
    return { ok: !errors.length, errors: errors, listing: out, sym: sym };
  }
  /* cycle counts: [classic machine cycles, DS89C4x0 cycles] */
  function cyc51(op, n) {
    if (op === 0xA4 || op === 0x84) return [4, op === 0xA4 ? 9 : 10];
    if ((op & 0x1F) === 0x11) return [2, 3]; if ((op & 0x1F) === 0x01) return [2, 3];
    var two = { 0x02: 4, 0x12: 4, 0x22: 3, 0x32: 3, 0x80: 3, 0x60: 3, 0x70: 3, 0x40: 3, 0x50: 3, 0x20: 4, 0x30: 4, 0x10: 4, 0xD5: 5, 0xB4: 4, 0xB5: 4, 0x83: 3, 0x93: 3, 0xC0: 2, 0xD0: 2, 0x90: 3, 0xA3: 1, 0x85: 3, 0x75: 3, 0x92: 2, 0x82: 2, 0x72: 2, 0xB0: 2, 0xA0: 2 };
    if (op >= 0xD8 && op <= 0xDF) return [2, 4];
    if (op >= 0xB6 && op <= 0xBF) return [2, 4];
    if (two[op] != null) return [2, two[op]];
    if ((op >= 0xA8 && op <= 0xAF) || (op >= 0x88 && op <= 0x8F) || op === 0xA6 || op === 0xA7 || op === 0x86 || op === 0x87) return [2, 2];
    if (op === 0x43 || op === 0x53 || op === 0x63) return [2, 3];
    return [1, n];
  }
  var LEN51 = function (op) {
    if (op === 0x02 || op === 0x12 || op === 0x90 || op === 0x85 || op === 0x75 || op === 0x43 || op === 0x53 || op === 0x63 || op === 0x10 || op === 0x20 || op === 0x30 || op === 0xD5 || (op >= 0xB4 && op <= 0xBF)) return 3;
    if ((op & 0x1F) === 0x01 || (op & 0x1F) === 0x11) return 2;
    if ([0x80, 0x60, 0x70, 0x40, 0x50, 0xC0, 0xD0, 0x92, 0xA2, 0x82, 0x72, 0xB0, 0xA0, 0xC2, 0xB2, 0xD2, 0x74, 0x24, 0x34, 0x94, 0x44, 0x54, 0x64, 0x25, 0x35, 0x95, 0x45, 0x55, 0x65, 0x42, 0x52, 0x62, 0xE5, 0xF5, 0xC5, 0x05, 0x15].indexOf(op) >= 0) return 2;
    if ((op >= 0x78 && op <= 0x7F) || (op >= 0xD8 && op <= 0xDF) || (op >= 0xA8 && op <= 0xAF) || (op >= 0x88 && op <= 0x8F) || op === 0x76 || op === 0x77 || op === 0xA6 || op === 0xA7 || op === 0x86 || op === 0x87) return 2;
    return 1;
  };
  function M51() { this.code = new Uint8Array(65536); this.ext = { 0x80: 0xFF, 0x90: 0xFF, 0xA0: 0xFF, 0xB0: 0xFF }; this.reset(); }
  M51.prototype = {
    reset: function () { this.ram = new Uint8Array(128); this.sfr = new Uint8Array(128); this.pc = 0; this.cyc = [0, 0]; this.sfr[1] = 7; [0, 0x10, 0x20, 0x30].forEach(function (p) { this.sfr[p] = 0xFF; }, this); this.log = []; },
    bank: function () { return this.sfr[0x50] & 0x18; },
    R: function (n, v) { var a = this.bank() + n; if (v == null) return this.ram[a]; this.ram[a] = v & 255; },
    rd: function (a, latch) { if (a < 0x80) return this.ram[a]; if (!latch && this.ext[a] != null) return this.sfr[a - 0x80] & this.ext[a]; if (a === 0xD0) this.par(); return this.sfr[a - 0x80]; },
    wr: function (a, v) { v &= 255; if (a < 0x80) { this.ram[a] = v; return; } this.sfr[a - 0x80] = v; if (this.ext[a] != null) this.log.push([this.time(), a, v]); },
    ind: function (i, v) { var a = this.R(i); if (v == null) return a < 128 ? this.ram[a] : 0; if (a < 128) this.ram[a] = v & 255; },
    get A() { return this.sfr[0x60]; }, set A(v) { this.sfr[0x60] = v & 255; },
    C: function (v) { if (v == null) return this.sfr[0x50] >> 7; this.sfr[0x50] = (this.sfr[0x50] & 0x7F) | (v ? 0x80 : 0); },
    par: function () { var a = this.sfr[0x60], p = 0; while (a) { p ^= a & 1; a >>= 1; } this.sfr[0x50] = (this.sfr[0x50] & 0xFE) | p; },
    bit: function (b, v, latch) { var a = b < 0x80 ? 0x20 + (b >> 3) : b & 0xF8, m = 1 << (b & 7), x = this.rd(a, latch || v != null); if (v == null) return (x & m) ? 1 : 0; this.wr(a, v ? x | m : x & ~m); },
    push: function (v) { this.sfr[1] = (this.sfr[1] + 1) & 255; if (this.sfr[1] < 128) this.ram[this.sfr[1]] = v & 255; },
    pop: function () { var v = this.sfr[1] < 128 ? this.ram[this.sfr[1]] : 0; this.sfr[1] = (this.sfr[1] - 1) & 255; return v; },
    time: function () { return this.cyc; },
    addc: function (b, c) { var a = this.A, r = a + b + c; this.C(r > 255); var ac = ((a & 15) + (b & 15) + c) > 15, ov = (~(a ^ b) & (a ^ r) & 0x80) !== 0; this.sfr[0x50] = (this.sfr[0x50] & ~0x44) | (ac ? 0x40 : 0) | (ov ? 4 : 0); this.A = r; },
    subb: function (b) { var a = this.A, c = this.C(), r = a - b - c; this.C(r < 0); var ac = ((a & 15) - (b & 15) - c) < 0, ov = ((a ^ b) & (a ^ r) & 0x80) !== 0; this.sfr[0x50] = (this.sfr[0x50] & ~0x44) | (ac ? 0x40 : 0) | (ov ? 4 : 0); this.A = r; },
    step: function () {
      var me = this, pc = this.pc, op = this.code[pc], n = LEN51(op), b1 = this.code[(pc + 1) & 0xFFFF], b2 = this.code[(pc + 2) & 0xFFFF];
      var s8 = function (x) { return x & 0x80 ? x - 256 : x; }, next = (pc + n) & 0xFFFF, jr = function (d, ok) { if (ok) next = (next + s8(d)) & 0xFFFF; };
      var cy = cyc51(op, n);
      // fast path for a tight DJNZ Rn,$ loop: the same timing, done at once
      if (op >= 0xD8 && op <= 0xDF && b1 === 0xFE) { var k = this.R(op & 7) || 256; this.R(op & 7, 0); this.cyc = [this.cyc[0] + 2 * k, this.cyc[1] + 4 * k]; this.pc = next; return { loop: k }; }
      var src = function (base) { var lo = op & 15; return lo === 4 ? b1 : lo === 5 ? me.rd(b1) : lo === 6 || lo === 7 ? me.ind(lo - 6) : me.R(lo - 8); };
      var hi = op & 0xF0, lo = op & 15, t;
      if (lo === 1) { var tg = (next & 0xF800) | ((op & 0xE0) << 3) | b1; if (op & 0x10) { this.push(next & 255); this.push(next >> 8); } next = tg; }
      else if (lo >= 4 && [0x20, 0x30, 0x40, 0x50, 0x60].indexOf(hi) >= 0) {
        var v = src();
        if (hi === 0x20) this.addc(v, 0); else if (hi === 0x30) this.addc(v, this.C()); else if (hi === 0x40) this.A = this.A | v; else if (hi === 0x50) this.A = this.A & v; else if (hi === 0x60) this.A = this.A ^ v;
      }
      else if (hi === 0x90 && lo >= 4) this.subb(src());
      else switch (op) {
        case 0x00: break;
        case 0x02: next = (b1 << 8) | b2; break;
        case 0x12: this.push(next & 255); this.push(next >> 8); next = (b1 << 8) | b2; break;
        case 0x22: case 0x32: t = this.pop() << 8; next = t | this.pop(); break;
        case 0x23: this.A = (this.A << 1) | (this.A >> 7); break;
        case 0x03: this.A = (this.A >> 1) | (this.A << 7); break;
        case 0x33: t = this.A >> 7; this.A = (this.A << 1) | this.C(); this.C(t); break;
        case 0x13: t = this.A & 1; this.A = (this.A >> 1) | (this.C() << 7); this.C(t); break;
        case 0xC4: this.A = (this.A << 4) | (this.A >> 4); break;
        case 0xE4: this.A = 0; break; case 0xF4: this.A = ~this.A; break;
        case 0xC3: this.C(0); break; case 0xD3: this.C(1); break; case 0xB3: this.C(!this.C()); break;
        case 0xC2: this.bit(b1, 0); break; case 0xD2: this.bit(b1, 1); break; case 0xB2: this.bit(b1, !this.bit(b1, null, 1)); break;
        case 0xA2: this.C(this.bit(b1)); break; case 0x92: this.bit(b1, this.C()); break;
        case 0x82: this.C(this.C() & this.bit(b1)); break; case 0x72: this.C(this.C() | this.bit(b1)); break;
        case 0xB0: this.C(this.C() & !this.bit(b1)); break; case 0xA0: this.C(this.C() | !this.bit(b1)); break;
        case 0x04: this.A = this.A + 1; break; case 0x14: this.A = this.A - 1; break;
        case 0x05: this.wr(b1, this.rd(b1, 1) + 1); break; case 0x15: this.wr(b1, this.rd(b1, 1) - 1); break;
        case 0xA3: t = ((this.sfr[3] << 8) | this.sfr[2]) + 1; this.sfr[2] = t & 255; this.sfr[3] = (t >> 8) & 255; break;
        case 0xA4: t = this.A * this.sfr[0x70]; this.A = t; this.sfr[0x70] = t >> 8; this.C(0); this.sfr[0x50] = (this.sfr[0x50] & ~4) | (t > 255 ? 4 : 0); break;
        case 0x84: var bb = this.sfr[0x70]; this.C(0); if (!bb) this.sfr[0x50] |= 4; else { this.sfr[0x50] &= ~4; t = this.A; this.A = Math.floor(t / bb); this.sfr[0x70] = t % bb; } break;
        case 0x74: this.A = b1; break; case 0xE5: this.A = this.rd(b1); break; case 0xF5: this.wr(b1, this.A); break;
        case 0x75: this.wr(b1, b2); break; case 0x85: this.wr(b2, this.rd(b1)); break;
        case 0x90: this.sfr[3] = b1; this.sfr[2] = b2; break;
        case 0x93: this.A = this.code[(((this.sfr[3] << 8) | this.sfr[2]) + this.A) & 0xFFFF]; break;
        case 0x83: this.A = this.code[(next + this.A) & 0xFFFF]; break;
        case 0xC5: t = this.rd(b1); this.wr(b1, this.A); this.A = t; break;
        case 0xC0: this.push(this.rd(b1)); break; case 0xD0: this.wr(b1, this.pop()); break;
        case 0x42: case 0x52: case 0x62: t = this.rd(b1, 1); this.wr(b1, op === 0x42 ? t | this.A : op === 0x52 ? t & this.A : t ^ this.A); break;
        case 0x43: case 0x53: case 0x63: t = this.rd(b1, 1); this.wr(b1, op === 0x43 ? t | b2 : op === 0x53 ? t & b2 : t ^ b2); break;
        case 0x80: jr(b1, 1); break;
        case 0x60: jr(b1, this.A === 0); break; case 0x70: jr(b1, this.A !== 0); break;
        case 0x40: jr(b1, this.C()); break; case 0x50: jr(b1, !this.C()); break;
        case 0x20: jr(b2, this.bit(b1)); break; case 0x30: jr(b2, !this.bit(b1)); break;
        case 0x10: if (this.bit(b1)) { this.bit(b1, 0); jr(b2, 1); } break;
        case 0xD5: t = (this.rd(b1, 1) - 1) & 255; this.wr(b1, t); jr(b2, t); break;
        case 0xB4: case 0xB5: t = op === 0xB4 ? b1 : this.rd(b1); this.C(this.A < t); jr(b2, this.A !== t); break;
        default:
          if (op >= 0xD8 && op <= 0xDF) { t = (this.R(op & 7) - 1) & 255; this.R(op & 7, t); jr(b1, t); }
          else if (op >= 0xB6 && op <= 0xBF) { var x = op >= 0xB8 ? this.R(op & 7) : this.ind(op & 1); this.C(x < b1); jr(b2, x !== b1); }
          else if (op >= 0xE8 && op <= 0xEF) this.A = this.R(op & 7);
          else if (op === 0xE6 || op === 0xE7) this.A = this.ind(op & 1);
          else if (op >= 0xF8) this.R(op & 7, this.A);
          else if (op === 0xF6 || op === 0xF7) this.ind(op & 1, this.A);
          else if (op >= 0x78 && op <= 0x7F) this.R(op & 7, b1);
          else if (op === 0x76 || op === 0x77) this.ind(op & 1, b1);
          else if (op >= 0xA8 && op <= 0xAF) this.R(op & 7, this.rd(b1));
          else if (op === 0xA6 || op === 0xA7) this.ind(op & 1, this.rd(b1));
          else if (op >= 0x88 && op <= 0x8F) this.wr(b1, this.R(op & 7));
          else if (op === 0x86 || op === 0x87) this.wr(b1, this.ind(op & 1));
          else if (op >= 0x08 && op <= 0x0F) this.R(op & 7, this.R(op & 7) + 1);
          else if (op >= 0x18 && op <= 0x1F) this.R(op & 7, this.R(op & 7) - 1);
          else if (op === 0x06 || op === 0x07) this.ind(op & 1, this.ind(op & 1) + 1);
          else if (op === 0x16 || op === 0x17) this.ind(op & 1, this.ind(op & 1) - 1);
          else if (op >= 0xC8 && op <= 0xCF) { t = this.R(op & 7); this.R(op & 7, this.A); this.A = t; }
          else if (op === 0xC6 || op === 0xC7) { t = this.ind(op & 1); this.ind(op & 1, this.A); this.A = t; }
          else { this.pc = pc; return { err: "Unknown or unsupported 8051 code " + hx(op, 2) + "h at " + hx(pc, 4) + "h." }; }
      }
      this.cyc = [this.cyc[0] + cy[0], this.cyc[1] + cy[1]]; this.pc = next;
      return null;
    }
  };
  var XTAL = 11059200;
  function secs51(cyc, chip) { return chip === "ds" ? cyc[1] / XTAL : cyc[0] * 12 / XTAL; }
  function fmtT(s) { return s >= 1 ? s.toFixed(3) + " s" : s >= 1e-3 ? (s * 1000).toFixed(2) + " ms" : s >= 1e-6 ? (s * 1e6).toFixed(3) + " µs" : (s * 1e9).toFixed(2) + " ns"; }
  function ihexOf(listing) {
    var by = []; listing.forEach(function (L) { L.bytes.forEach(function (b, i) { by.push([L.addr + i, b]); }); });
    by.sort(function (a, b) { return a[0] - b[0]; });
    var recs = [], i = 0;
    while (i < by.length) { var st = by[i][0], d = []; while (i < by.length && d.length < 16 && by[i][0] === st + d.length) d.push(by[i++][1]); recs.push(hexRec(st, 0, d)); }
    recs.push(":00000001FF"); return recs;
  }
  function hexRec(addr, type, d) { var s = d.length + (addr >> 8) + (addr & 255) + type; d.forEach(function (b) { s += b; }); return ":" + hx(d.length, 2) + hx(addr, 4) + hx(type, 2) + d.map(function (b) { return hx(b, 2); }).join("") + hx((256 - (s & 255)) & 255, 2); }

  LT.register("asm-b51", function (el, cfg) {
    var P = cfg.presets || [{ name: "Walking LED", code: "        ORG 0\n        MOV A,#01H\nAGAIN:  MOV P2,A\n        RL A\n        SJMP AGAIN\n        END" }];
    var ta = h("textarea.lt-mono.as-src", { spellcheck: "false", "aria-label": "8051 program" }), err = errBox(), m = new M51(), asmd = null, timer = null, t0 = 0, c0 = 0;
    var chip = LT.select([["ds", "DS89C420 at 11.0592 MHz (1 clock per cycle)"], ["cl", "Classic 8051 at 11.0592 MHz (12 clocks per cycle)"]], cfg.chip || "ds", show, "Chip");
    var leds = h("div"), sws = h("div.as-sw8.as-leds"), regs = h("div"), logT = h("div"), lst = h("div"), hexT = h("div.lt-out"), st = h("p.as-st");
    var ports = cfg.leds || ["P2"], swv = cfg.sw != null ? cfg.sw : 0x0F;
    function setSw(v) { swv = v & 255; m.ext[0x90] = cfg.switches ? swv : 0xFF; }
    function build() {
      stop(); err.textContent = ""; lst.innerHTML = ""; hexT.textContent = "";
      var a = asm51(ta.value); asmd = a;
      if (!a.ok) { err.textContent = a.errors.slice(0, 3).map(function (e) { return "Line " + e.line + ": " + e.msg; }).join("  "); show(); return; }
      m = new M51(); setSw(swv); a.listing.forEach(function (L) { L.bytes.forEach(function (b, i) { m.code[L.addr + i] = b; }); });
      lst.append(LT.table(["Address", "Machine code", "Source"], a.listing.filter(function (L) { return L.bytes.length; }).map(function (L) { return [hx(L.addr, 4), L.bytes.map(function (b) { return hx(b, 2); }).join(" "), LT.esc(L.src.trim())]; })));
      hexT.textContent = ihexOf(a.listing).join("\n");
      show();
    }
    function stop() { if (timer) { clearTimeout(timer); timer = null; } }
    function run() {
      if (timer) { stop(); show(); return; }
      if (!asmd || !asmd.ok) return;
      t0 = Date.now(); c0 = secs51(m.cyc, chip.value);
      (function tick() {
        timer = null; if (!el.isConnected && Date.now() - t0 > 2000) return;
        var want = c0 + (Date.now() - t0) / 1000, n = 0, r = null;
        while (secs51(m.cyc, chip.value) < want && n < 60000 && !(r && r.err)) { r = m.step(); n++; }
        if (r && r.err) { err.textContent = r.err; show(); return; }
        timer = setTimeout(tick, 50); show();
      })();
      show();
    }
    function step() { stop(); if (!asmd || !asmd.ok) return; var r = m.step(); if (r && r.err) err.textContent = r.err; else if (r && r.loop) st.dataset.loop = r.loop; show(true); }
    function ledRow(name, v, sw) { return h("div.as-leds", h("b", { style: { width: "2rem" } }, name), [7, 6, 5, 4, 3, 2, 1, 0].map(function (i) { return h("span.as-led", h("i" + ((v >> i) & 1 ? ".on" : "")), "." + i); }), h("small", " " + hx(v, 2) + "h")); }
    function show(stepped) {
      leds.innerHTML = ""; ports.forEach(function (p) { leds.append(ledRow(p, m.sfr[SFR51[p] - 0x80])); });
      sws.innerHTML = "";
      if (cfg.switches) { sws.append(h("b", { style: { width: "2rem" } }, "P1"), [7, 6, 5, 4, 3, 2, 1, 0].map(function (i) { return h("button" + ((swv >> i) & 1 ? ".on" : ""), { type: "button", title: "switch P1." + i, onclick: function () { setSw(swv ^ (1 << i)); show(); } }, ((swv >> i) & 1 ? "on" : "off") + "\n." + i); }), h("small", " switches = " + hx(swv, 2) + "h, MOV A,P1 reads " + hx(m.rd(0x90), 2) + "h")); }
      var R = []; for (var i = 0; i < 8; i++) R.push(["R" + i, hx(m.R(i), 2)]);
      regs.innerHTML = ""; regs.append(LT.stats([["PC", hx(m.pc, 4)], ["A", hx(m.A, 2)], ["B", hx(m.sfr[0x70], 2)], ["C", m.C()], ["SP", hx(m.sfr[1], 2)], ["DPTR", hx(m.sfr[3], 2) + hx(m.sfr[2], 2)]].concat(R)));
      var L = asmd && asmd.ok ? asmd.listing.filter(function (x) { return x.addr === m.pc && x.bytes.length; })[0] : null;
      st.textContent = "Time: " + fmtT(secs51(m.cyc, chip.value)) + " (" + (chip.value === "ds" ? m.cyc[1] + " clocks" : m.cyc[0] + " machine cycles") + ")." + (L ? " Next: " + L.src.trim().replace(/\s*;.*$/, "") : "") + (stepped && st.dataset.loop ? " The last step ran a whole DJNZ loop: " + st.dataset.loop + " passes." : "");
      st.dataset.loop = "";
      logT.innerHTML = "";
      if (m.log.length) logT.append(LT.table(["Time", "Port", "Value", "Bits 7 to 0"], m.log.slice(0, 12).map(function (e) { return [fmtT(secs51(e[0], chip.value)), Object.keys(SFR51).filter(function (k) { return SFR51[k] === e[1]; })[0], hx(e[2], 2), bin(e[2], 8)]; })));
      runB.textContent = timer ? "Pause" : "Run (real time)";
    }
    var runB = LT.btn("Run (real time)", run, "primary");
    el.append(presetSel(P, function (p) { ta.value = p.code; if (p.sw != null) swv = p.sw; build(); }, "Program") || "", ta,
      h("div.lt-acts", LT.btn("Assemble and reset", build), runB, LT.btn("Step", step), LT.field("Chip", chip)), err,
      h("b", "Port LEDs (a 1 lights an LED)"), leds, sws, regs, st,
      h("details", { open: true }, h("summary", "Port writes over time (first 12)"), logT),
      h("details", h("summary", "Machine code"), lst), h("details", h("summary", "Intel HEX file"), hexT));
    ta.value = P[0].code; if (P[0].sw != null) swv = P[0].sw; build();
  });

  LT.register("asm-delay51", function (el, cfg) {
    var chip = LT.select([["ds", "DS89C420 (1 clock per machine cycle, DJNZ = 4)"], ["cl", "Classic 8051 (12 clocks per machine cycle, DJNZ = 2)"]], "ds", go, "Chip");
    var xt = LT.select([["11.0592", "11.0592 MHz"], ["12", "12 MHz"], ["24", "24 MHz"]], "11.0592", go, "Crystal");
    var lv = LT.select([["1", "1 loop"], ["2", "2 nested loops"], ["3", "3 nested loops"]], "3", go, "Loops");
    var cnt = (cfg.counts || [12, 240, 240]).map(function (v, i) { var x = LT.input(String(v), { size: 4, label: "R" + (5 - i) }); x.addEventListener("input", go); return x; });
    var tgt = LT.input(cfg.target || "250", { size: 6, label: "Target (ms)" }), out = h("div"), code = h("div.lt-out"), err = errBox();
    function costs() { return chip.value === "ds" ? { mov: 2, dj: 4, call: 3, ret: 3, clk: 1 } : { mov: 1, dj: 2, call: 2, ret: 2, clk: 12 }; }
    function total(c, n) { // n = counts outer first
      var k = costs(), inner = 0;
      for (var i = n.length - 1; i >= 0; i--) inner = k.mov + n[i] * (inner + k.dj);
      return k.call + inner + k.ret;
    }
    function go() {
      err.textContent = ""; out.innerHTML = ""; var L = +lv.value, n = [], k = costs(), f = +xt.value * 1e6;
      cnt.forEach(function (x, i) { x.parentNode.hidden = i >= L; });
      for (var i = 0; i < L; i++) { var v = parseInt(cnt[i].value, 10); if (!(v >= 0 && v <= 255)) { err.textContent = "Each count must be 0 to 255 (0 means 256 passes)."; return; } n.push(v || 256); }
      var passes = n.reduce(function (a, b) { return a * b; }, 1), cyc = total(k, n), mc = 1 / f * k.clk;
      out.append(LT.table(null, [
        ["Machine cycle", k.clk + " clock" + (k.clk > 1 ? "s" : "") + " / " + xt.value + " MHz = " + fmtT(mc)],
        ["Inner DJNZ passes", n.join(" × ") + " = " + passes.toLocaleString("en")],
        ["DJNZ time alone", passes.toLocaleString("en") + " × " + k.dj + " × " + fmtT(mc) + " = <b>" + fmtT(passes * k.dj * mc) + "</b>"],
        ["With MOV, outer DJNZ, ACALL and RET", cyc.toLocaleString("en") + " machine cycles = <b>" + fmtT(cyc * mc) + "</b>"]
      ]));
      var labs = ["L3", "L2", "L1"].slice(3 - L), regsN = ["R5", "R4", "R3"].slice(3 - L), pad = function (t) { return (t ? t + ":" : "") + "        ".slice((t ? t + ":" : "").length); }, s = "";
      for (var j = 0; j < L; j++) s += pad(j ? labs[j - 1] : "DELAY") + "MOV " + regsN[j] + ",#" + (n[j] === 256 ? 0 : n[j]) + "\n";
      s += pad(labs[L - 1]) + "DJNZ " + regsN[L - 1] + "," + labs[L - 1] + "\n";
      for (var q = L - 2; q >= 0; q--) s += pad("") + "DJNZ " + regsN[q] + "," + labs[q] + "\n";
      code.textContent = s + "        RET";
    }
    function solve() {
      err.textContent = ""; var T = parseFloat(tgt.value) / 1000, L = +lv.value, k = costs(), mc = k.clk / (+xt.value * 1e6), best = null;
      if (!(T > 0)) { err.textContent = "Type a target time in milliseconds."; return; }
      var tryN = function (n) { var e = Math.abs(total(k, n) * mc - T); if (!best || e < best.e - 1e-12) best = { n: n.slice(), e: e }; };
      if (L === 1) for (var a = 1; a <= 256; a++) tryN([a]);
      else for (var b = 1; b <= 256; b++) for (var c = (L === 2 ? 1 : 1); c <= 256; c++) {
        if (L === 2) tryN([b, c]);
        else { var per = total(k, [1, b, c]) - k.call - k.ret - k.mov, o = Math.round((T / mc - k.call - k.ret - k.mov) / per); if (o >= 1 && o <= 256) tryN([o, b, c]); }
      }
      if (!best) { err.textContent = "That time cannot be reached with " + L + " loop(s) of at most 256 passes. Add a loop."; return; }
      best.n.forEach(function (v, i) { cnt[i].value = v === 256 ? 0 : v; }); go();
      out.append(h("p", "Closest: " + fmtT(total(k, best.n) * mc) + ", off by " + fmtT(best.e) + "."));
    }
    el.append(LT.row(LT.field("Chip", chip), LT.field("Crystal", xt), LT.field("Loops", lv)), LT.row.apply(null, cnt.map(function (x, i) { return LT.field("R" + (5 - i) + " count", x); })), err, out, h("b", "The delay routine"), code,
      LT.row(LT.field("Target (ms)", tgt), LT.btn("Find counts", solve)));
    go();
  });

  LT.register("asm-ihex", function (el, cfg) {
    var ta = h("textarea.lt-mono.as-src", { spellcheck: "false", "aria-label": "Intel HEX lines" }); ta.style.minHeight = "6rem";
    ta.value = (cfg.lines || [":100000007401F5A011092380F97D047CC87BFADB1B", ":06001000FEDCFADDF62221", ":00000001FF"]).join("\n");
    var out = h("div"), mem = h("div"), bytes = LT.input(cfg.bytes || "74 01 F5 A0", { size: 30, label: "Bytes" }), addr = LT.input("0000", { size: 5, label: "Load address" }), made = h("div.lt-out"), err = errBox();
    function parse() {
      out.innerHTML = ""; mem.innerHTML = ""; var rows = [], all = [];
      ta.value.split("\n").forEach(function (l, i) {
        l = l.trim(); if (!l) return;
        var m = /^:([0-9A-F]{2})([0-9A-F]{4})([0-9A-F]{2})((?:[0-9A-F]{2})*)([0-9A-F]{2})$/i.exec(l);
        if (!m) { rows.push([i + 1, "", "", "", LT.esc(l.slice(0, 30)), "", "not a valid record: it must start with : and hold only hex pairs"]); return; }
        var n = parseInt(m[1], 16), ad = parseInt(m[2], 16), ty = parseInt(m[3], 16), d = (m[4].match(/../g) || []).map(function (x) { return parseInt(x, 16); }), ck = parseInt(m[5], 16);
        var sum = n + (ad >> 8) + (ad & 255) + ty; d.forEach(function (b) { sum += b; }); var want = (256 - (sum & 255)) & 255;
        var note = d.length !== n ? "the count says " + n + " bytes but there are " + d.length : want !== ck ? "bad checksum: it should be " + hx(want, 2) : "ok";
        rows.push([i + 1, hx(n, 2) + " (" + n + ")", hx(ad, 4), hx(ty, 2) + (ty === 0 ? " data" : ty === 1 ? " end" : ""), d.map(function (b) { return hx(b, 2); }).join(" "), hx(ck, 2), note]);
        if (ty === 0) d.forEach(function (b, j) { all.push([ad + j, b]); });
      });
      out.append(LT.table(["Line", "Count", "Address", "Type", "Data", "Check", "Result"], rows));
      if (all.length) { mem.append(h("small", "The loader puts " + all.length + " bytes into flash, starting at " + hx(all[0][0], 4) + "h:"), h("div.lt-cells", all.slice(0, 48).map(function (p) { return h("div.lt-cell", h("small", hx(p[0], 4)), hx(p[1], 2)); }))) }
    }
    function make() {
      err.textContent = ""; made.textContent = "";
      var t = bytes.value.trim().split(/[\s,]+/).filter(Boolean), d = [];
      for (var i = 0; i < t.length; i++) { if (!/^[0-9A-F]{1,2}$/i.test(t[i].replace(/H$/i, ""))) { err.textContent = "\"" + t[i] + "\" is not a hex byte."; return; } d.push(parseInt(t[i].replace(/H$/i, ""), 16)); }
      if (!/^[0-9A-F]{1,4}$/i.test(addr.value.trim())) { err.textContent = "The load address is 1 to 4 hex digits."; return; }
      var a0 = parseInt(addr.value, 16), lines = [], sumTxt = [];
      for (var k = 0; k < d.length; k += 16) { var part = d.slice(k, k + 16), ad = a0 + k; lines.push(hexRec(ad, 0, part)); var s = part.length + (ad >> 8) + (ad & 255); part.forEach(function (b) { s += b; }); sumTxt.push("sum of " + hx(part.length, 2) + ", " + hx(ad >> 8, 2) + ", " + hx(ad & 255, 2) + ", 00 and the data = " + hx(s, 3) + "h; low byte " + hx(s & 255, 2) + "h; checksum = 100h - " + hx(s & 255, 2) + "h = " + hx((256 - (s & 255)) & 255, 2) + "h"); }
      lines.push(":00000001FF");
      made.textContent = lines.join("\n") + "\n\n" + sumTxt.join("\n");
    }
    ta.addEventListener("input", parse); bytes.addEventListener("input", make); addr.addEventListener("input", make);
    el.append(h("b", "Read a HEX file"), ta, out, mem, h("b", "Make a record"), LT.row(LT.field("Bytes (hex)", bytes), LT.field("Load address", addr)), err, made);
    parse(); make();
  });
  A.hw = { Kit: Kit, loadKitProgram: loadKitProgram, asm51: asm51, M51: M51, ihexOf: ihexOf, secs51: secs51, SEG7: SEG7 };
  });
})();
