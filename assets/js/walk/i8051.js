/* A small 8051 assembler and CPU for the microcontroller labs (a useful subset of the instruction set).
   Ports P0..P3 have output latches; reading a port gives latch AND the outside pins (switches).
   Machine-cycle counts follow the DS89C4x0 (one clock per machine cycle) for the instructions used here.
   Browser: window.I8051; Node: module.exports. */
(function (root) {
  "use strict";
  const SFR = { p0: 0x80, sp: 0x81, dpl: 0x82, dph: 0x83, tcon: 0x88, tmod: 0x89, tl0: 0x8A, tl1: 0x8B, th0: 0x8C, th1: 0x8D, p1: 0x90, scon: 0x98, sbuf: 0x99, p2: 0xA0, ie: 0xA8, p3: 0xB0, ip: 0xB8, psw: 0xD0, acc: 0xE0, a: 0xE0, b: 0xF0 };
  const BITS = { tr0: 0x8C, tf0: 0x8D, tr1: 0x8E, tf1: 0x8F, ri: 0x98, ti: 0x99, c: 0xD7, cy: 0xD7 };
  const hex = (v, n) => (v >>> 0).toString(16).toUpperCase().padStart(n, "0");
  function num(s, sym) {
    s = s.trim(); let m;
    if ((m = /^([0-9][0-9a-f]*)h$/i.exec(s))) return parseInt(m[1], 16);
    if ((m = /^([01]+)b$/i.exec(s))) return parseInt(m[1], 2);
    if (/^[0-9]+d?$/i.test(s)) return parseInt(s, 10);
    if (/^'.'$/.test(s)) return s.charCodeAt(1);
    const k = s.toLowerCase();
    if (k in SFR) return SFR[k];
    if (sym && k in sym) return sym[k];
    return null;
  }
  function bitAddr(s, sym) {
    const k = s.trim().toLowerCase(); let m;
    if (k in BITS) return BITS[k];
    if ((m = /^(\w+)\.([0-7])$/.exec(k))) { const base = num(m[1], sym); if (base === null) return null; return base >= 0x80 ? base + +m[2] : ((base - 0x20) * 8 + +m[2]); }
    return num(k, sym);
  }
  // returns [bytes] for one instruction; pc = address of the instruction; sym = labels
  function encode(mn, ops, pc, sym, final) {
    const op = ops.map(o => o.trim()), lo = op.map(o => o.toLowerCase());
    const imm = s => { const v = num(s.replace(/^#/, ""), sym); if (v === null && final) throw new Error(`unknown value ${s}`); return (v || 0) & 0xFF; };
    const dir = s => { const v = num(s, sym); if (v === null && final) throw new Error(`unknown address ${s}`); return (v || 0) & 0xFF; };
    const rel = (s, len) => { const t = num(s, sym); if (t === null) { if (final) throw new Error(`unknown label ${s}`); return 0; } const r = t - (pc + len); if (final && (r < -128 || r > 127)) throw new Error("jump out of range"); return r & 0xFF; };
    const addr16 = s => { const t = num(s, sym); if (t === null && final) throw new Error(`unknown label ${s}`); return t || 0; };
    const rn = s => { const m = /^r([0-7])$/i.exec(s); return m ? +m[1] : -1; };
    const ind = s => { const m = /^@r([01])$/i.exec(s); return m ? +m[1] : -1; };
    const isA = s => s === "a";
    switch (mn) {
      case "nop": return [0x00];
      case "ret": return [0x22];
      case "reti": return [0x32];
      case "mov": {
        const [d, s] = lo;
        if (d === "dptr") { const v = addr16(op[1].replace(/^#/, "")); return [0x90, v >> 8, v & 0xFF]; }
        if (d === "c") return [0xA2, bitAddr(s, sym)];
        if (s === "c") return [0x92, bitAddr(d, sym)];
        if (isA(d)) { if (s[0] === "#") return [0x74, imm(op[1])]; if (rn(s) >= 0) return [0xE8 + rn(s)]; if (ind(s) >= 0) return [0xE6 + ind(s)]; return [0xE5, dir(op[1])]; }
        if (rn(d) >= 0) { if (isA(s)) return [0xF8 + rn(d)]; if (s[0] === "#") return [0x78 + rn(d), imm(op[1])]; return [0xA8 + rn(d), dir(op[1])]; }
        if (ind(d) >= 0) { if (isA(s)) return [0xF6 + ind(d)]; if (s[0] === "#") return [0x76 + ind(d), imm(op[1])]; return [0xA6 + ind(d), dir(op[1])]; }
        if (isA(s)) return [0xF5, dir(op[0])];
        if (s[0] === "#") return [0x75, dir(op[0]), imm(op[1])];
        if (rn(s) >= 0) return [0x88 + rn(s), dir(op[0])];
        if (ind(s) >= 0) return [0x86 + ind(s), dir(op[0])];
        return [0x85, dir(op[1]), dir(op[0])];
      }
      case "add": case "addc": case "subb": case "orl": case "anl": case "xrl": {
        const base = { add: 0x20, addc: 0x30, subb: 0x90, orl: 0x40, anl: 0x50, xrl: 0x60 }[mn];
        const [d, s] = lo;
        if (isA(d)) { if (s[0] === "#") return [base + 4, imm(op[1])]; if (rn(s) >= 0) return [base + 8 + rn(s)]; if (ind(s) >= 0) return [base + 6 + ind(s)]; return [base + 5, dir(op[1])]; }
        if (isA(s)) return [base + 2, dir(op[0])];
        return [base + 3, dir(op[0]), imm(op[1])];
      }
      case "inc": case "dec": {
        const base = mn === "inc" ? 0x00 : 0x10, d = lo[0];
        if (isA(d)) return [base + 4]; if (rn(d) >= 0) return [base + 8 + rn(d)]; if (d === "dptr") return [0xA3];
        return [base + 5, dir(op[0])];
      }
      case "cpl": if (isA(lo[0])) return [0xF4]; if (lo[0] === "c") return [0xB3]; return [0xB2, bitAddr(op[0], sym)];
      case "clr": if (isA(lo[0])) return [0xE4]; if (lo[0] === "c") return [0xC3]; return [0xC2, bitAddr(op[0], sym)];
      case "setb": if (lo[0] === "c") return [0xD3]; return [0xD2, bitAddr(op[0], sym)];
      case "rl": return [0x23]; case "rr": return [0x03]; case "rlc": return [0x33]; case "rrc": return [0x13]; case "swap": return [0xC4];
      case "mul": return [0xA4]; case "div": return [0x84];
      case "djnz": { const d = lo[0]; if (rn(d) >= 0) return [0xD8 + rn(d), rel(op[1], 2)]; return [0xD5, dir(op[0]), rel(op[1], 3)]; }
      case "cjne": { const [d, s] = lo; if (isA(d) && s[0] === "#") return [0xB4, imm(op[1]), rel(op[2], 3)]; if (isA(d)) return [0xB5, dir(op[1]), rel(op[2], 3)]; if (rn(d) >= 0) return [0xB8 + rn(d), imm(op[1]), rel(op[2], 3)]; break; }
      case "sjmp": return [0x80, rel(op[0], 2)];
      case "jz": return [0x60, rel(op[0], 2)]; case "jnz": return [0x70, rel(op[0], 2)];
      case "jc": return [0x40, rel(op[0], 2)]; case "jnc": return [0x50, rel(op[0], 2)];
      case "jb": return [0x20, bitAddr(op[0], sym), rel(op[1], 3)];
      case "jnb": return [0x30, bitAddr(op[0], sym), rel(op[1], 3)];
      case "jbc": return [0x10, bitAddr(op[0], sym), rel(op[1], 3)];
      case "ljmp": { const a = addr16(op[0]); return [0x02, a >> 8, a & 0xFF]; }
      case "lcall": { const a = addr16(op[0]); return [0x12, a >> 8, a & 0xFF]; }
      case "ajmp": case "acall": { const a = addr16(op[0]); if (final && ((a & 0xF800) !== ((pc + 2) & 0xF800))) throw new Error("target not in the same 2K page"); return [((a >> 3) & 0xE0) | (mn === "ajmp" ? 0x01 : 0x11), a & 0xFF]; }
      case "push": return [0xC0, dir(op[0])]; case "pop": return [0xD0, dir(op[0])];
      case "xch": { const s = lo[1]; if (rn(s) >= 0) return [0xC8 + rn(s)]; return [0xC5, dir(op[1])]; }
    }
    throw new Error(`instruction not supported by this simulator: ${mn.toUpperCase()} ${op.join(",")}`);
  }
  function strip(l) { const i = l.indexOf(";"); return i < 0 ? l : l.slice(0, i); }
  function assemble(src) {
    const lines = src.split("\n");
    let sym = {}, prev = "", items = [], errors = [];
    for (let pass = 0; pass < 5; pass++) {
      const final = pass > 0 && JSON.stringify(sym) === prev; prev = JSON.stringify(sym);
      items = []; errors = []; let pc = 0;
      for (let i = 0; i < lines.length; i++) {
        let s = strip(lines[i]).trim(); if (!s) continue;
        let m;
        if ((m = /^(\w+)\s+equ\s+(.+)$/i.exec(s))) { sym[m[1].toLowerCase()] = num(m[2], sym) || 0; continue; }
        if ((m = /^(\w+):\s*(.*)$/.exec(s))) { sym[m[1].toLowerCase()] = pc; s = m[2].trim(); if (!s) continue; }
        if ((m = /^org\s+(.+)$/i.exec(s))) { pc = num(m[1], sym) || 0; continue; }
        if (/^end\b/i.test(s)) break;
        if ((m = /^db\s+(.+)$/i.exec(s))) { const b = m[1].split(",").map(x => num(x, sym) & 0xFF); items.push({ addr: pc, bytes: b, line: i + 1, text: s }); pc += b.length; continue; }
        m = /^([a-z]+)\s*(.*)$/i.exec(s);
        const mn = m[1].toLowerCase(), ops = m[2] ? m[2].split(",") : [];
        try { const b = encode(mn, ops, pc, sym, final); items.push({ addr: pc, bytes: b, line: i + 1, text: s }); pc += b.length; }
        catch (e) { if (final) errors.push({ line: i + 1, message: e.message }); items.push({ addr: pc, bytes: [0], line: i + 1, text: s }); pc += 1; }
      }
      if (final) return { items, sym, errors, size: pc };
    }
    return { items, sym, errors: errors.length ? errors : [{ line: 0, message: "labels did not settle" }] };
  }
  // DS89C4x0 machine cycles (1 clock each) for the instructions this simulator runs
  const CYC = { djnz: 4, sjmp: 3, ljmp: 4, ajmp: 3, acall: 3, lcall: 4, ret: 3, reti: 3, jz: 3, jnz: 3, jc: 3, jnc: 3, jb: 4, jnb: 4, jbc: 4, cjne: 4, mul: 9, div: 10, push: 2, pop: 2 };
  class CPU {
    constructor() {
      this.code = new Uint8Array(0x10000); this.iram = new Uint8Array(256);
      this.pc = 0; this.cycles = 0; this.pins = { 0x80: 0xFF, 0x90: 0xFF, 0xA0: 0xFF, 0xB0: 0xFF };
      this.reset();
    }
    reset() { this.iram.fill(0); this.iram[0x81] = 0x07; [0x80, 0x90, 0xA0, 0xB0].forEach(p => this.iram[p] = 0xFF); this.pc = 0; this.cycles = 0; this.writes = []; }
    load(asm) { asm.items.forEach(it => it.bytes.forEach((b, i) => this.code[it.addr + i] = b)); this.asm = asm; }
    get a() { return this.iram[0xE0]; } set a(v) { this.iram[0xE0] = v & 0xFF; this.parity(); }
    parity() { let v = this.iram[0xE0], p = 0; while (v) { p ^= v & 1; v >>= 1; } this.iram[0xD0] = (this.iram[0xD0] & 0xFE) | p; }
    get cy() { return this.iram[0xD0] >> 7; } set cy(v) { this.iram[0xD0] = (this.iram[0xD0] & 0x7F) | (v ? 0x80 : 0); }
    bank() { return (this.iram[0xD0] >> 3) & 3; }
    R(n) { return this.iram[this.bank() * 8 + n]; } setR(n, v) { this.iram[this.bank() * 8 + n] = v & 0xFF; }
    // reading a port as a source gives the pins: latch AND what the outside world drives (switches pull low)
    rd(a) { if (a in this.pins) return this.iram[a] & this.pins[a]; return this.iram[a]; }
    wr(a, v) { v &= 0xFF; if (a in this.pins && this.iram[a] !== v) this.writes.push([this.cycles, a, v]); this.iram[a] = v; if (a === 0xE0) this.parity(); }
    bitAddrToByte(b) { return b < 0x80 ? [0x20 + (b >> 3), b & 7] : [b & 0xF8, b & 7]; }
    getBit(b, pin) { const [a, k] = this.bitAddrToByte(b); return ((pin ? this.rd(a) : this.iram[a]) >> k) & 1; }
    setBit(b, v) { const [a, k] = this.bitAddrToByte(b); this.wr(a, v ? this.iram[a] | (1 << k) : this.iram[a] & ~(1 << k)); }
    push(v) { this.iram[0x81] = (this.iram[0x81] + 1) & 0xFF; this.iram[this.iram[0x81]] = v & 0xFF; }
    pop() { const v = this.iram[this.iram[0x81]]; this.iram[0x81] = (this.iram[0x81] - 1) & 0xFF; return v; }
    step() {
      const c = this.code, pc = this.pc, o = c[pc], b1 = c[(pc + 1) & 0xFFFF], b2 = c[(pc + 2) & 0xFFFF];
      const s8 = v => v & 0x80 ? v - 256 : v;
      let len = 1, cyc = 1, jump = null;
      const add = (v, carry) => { const a = this.a, r = a + v + carry; this.cy = r > 0xFF; const ac = ((a & 0xF) + (v & 0xF) + carry) > 0xF, ov = (~(a ^ v) & (a ^ r) & 0x80) !== 0; this.iram[0xD0] = (this.iram[0xD0] & ~0x44) | (ac ? 0x40 : 0) | (ov ? 0x04 : 0); this.a = r; };
      const sub = (v) => { const a = this.a, cy = this.cy, r = a - v - cy; this.cy = r < 0; const ac = ((a & 0xF) - (v & 0xF) - cy) < 0, ov = ((a ^ v) & (a ^ r) & 0x80) !== 0; this.iram[0xD0] = (this.iram[0xD0] & ~0x44) | (ac ? 0x40 : 0) | (ov ? 0x04 : 0); this.a = r; };
      const lowN = o & 0x0F, hi = o & 0xF0;
      const src = () => { if (lowN >= 8) return this.R(lowN - 8); if (lowN === 6 || lowN === 7) return this.iram[this.R(lowN - 6)]; if (lowN === 5) { len = 2; return this.rd(b1); } len = 2; return b1; };
      let name = "";
      if (o === 0x00) name = "nop";
      else if (o === 0x02) { len = 3; cyc = 4; jump = (b1 << 8) | b2; }
      else if (o === 0x12) { len = 3; cyc = 4; this.push((pc + 3) & 0xFF); this.push((pc + 3) >> 8); jump = (b1 << 8) | b2; }
      else if ((o & 0x1F) === 0x01) { len = 2; cyc = 3; jump = (((pc + 2) & 0xF800) | ((o & 0xE0) << 3) | b1); }
      else if ((o & 0x1F) === 0x11) { len = 2; cyc = 3; this.push((pc + 2) & 0xFF); this.push((pc + 2) >> 8); jump = (((pc + 2) & 0xF800) | ((o & 0xE0) << 3) | b1); }
      else if (o === 0x22 || o === 0x32) { cyc = 3; const h = this.pop(), l = this.pop(); jump = (h << 8) | l; }
      else if (o === 0x80) { len = 2; cyc = 3; jump = (pc + 2 + s8(b1)) & 0xFFFF; }
      else if (o === 0x60 || o === 0x70 || o === 0x40 || o === 0x50) { len = 2; cyc = 3; const t = { 0x60: this.a === 0, 0x70: this.a !== 0, 0x40: !!this.cy, 0x50: !this.cy }[o]; if (t) jump = (pc + 2 + s8(b1)) & 0xFFFF; }
      else if (o === 0x20 || o === 0x30 || o === 0x10) { len = 3; cyc = 4; const v = this.getBit(b1, true); if ((o === 0x30) ? !v : v) { jump = (pc + 3 + s8(b2)) & 0xFFFF; if (o === 0x10) this.setBit(b1, 0); } }
      else if (o >= 0xD8 && o <= 0xDF) { len = 2; cyc = 4; const n = o - 0xD8, v = (this.R(n) - 1) & 0xFF; this.setR(n, v); if (v) jump = (pc + 2 + s8(b1)) & 0xFFFF; }
      else if (o === 0xD5) { len = 3; cyc = 4; const v = (this.iram[b1] - 1) & 0xFF; this.wr(b1, v); if (v) jump = (pc + 3 + s8(b2)) & 0xFFFF; }
      else if (o === 0xB4 || o === 0xB5 || (o >= 0xB8 && o <= 0xBF)) { len = 3; cyc = 4; const a = o >= 0xB8 ? this.R(o - 0xB8) : this.a, v = o === 0xB5 ? this.rd(b1) : b1; this.cy = a < v; if (a !== v) jump = (pc + 3 + s8(b2)) & 0xFFFF; }
      else if (o === 0x74) { len = 2; cyc = 2; this.a = b1; }
      else if (o === 0xE5) { len = 2; cyc = 2; this.a = this.rd(b1); }
      else if (o >= 0xE8 && o <= 0xEF) this.a = this.R(o - 0xE8);
      else if (o === 0xE6 || o === 0xE7) this.a = this.iram[this.R(o - 0xE6)];
      else if (o >= 0x78 && o <= 0x7F) { len = 2; cyc = 2; this.setR(o - 0x78, b1); }
      else if (o >= 0xF8 && o <= 0xFF) this.setR(o - 0xF8, this.a);
      else if (o >= 0xA8 && o <= 0xAF) { len = 2; cyc = 2; this.setR(o - 0xA8, this.rd(b1)); }
      else if (o === 0xF5) { len = 2; cyc = 2; this.wr(b1, this.a); }
      else if (o === 0x75) { len = 3; cyc = 3; this.wr(b1, b2); }
      else if (o >= 0x88 && o <= 0x8F) { len = 2; cyc = 2; this.wr(b1, this.R(o - 0x88)); }
      else if (o === 0x85) { len = 3; cyc = 3; this.wr(b2, this.rd(b1)); }
      else if (o === 0xF6 || o === 0xF7) this.iram[this.R(o - 0xF6)] = this.a;
      else if (o === 0x76 || o === 0x77) { len = 2; cyc = 2; this.iram[this.R(o - 0x76)] = b1; }
      else if (o === 0x90) { len = 3; cyc = 3; this.iram[0x83] = b1; this.iram[0x82] = b2; }
      else if (hi === 0x20 && lowN >= 4) { add(src(), 0); cyc = len; }
      else if (hi === 0x30 && lowN >= 4) { add(src(), this.cy); cyc = len; }
      else if (hi === 0x90 && lowN >= 4) { sub(src()); cyc = len; }
      else if ((hi === 0x40 || hi === 0x50 || hi === 0x60) && lowN >= 2) {
        const f = { 0x40: (x, y) => x | y, 0x50: (x, y) => x & y, 0x60: (x, y) => x ^ y }[hi];
        if (lowN === 2) { len = 2; cyc = 2; this.wr(b1, f(this.iram[b1], this.a)); }
        else if (lowN === 3) { len = 3; cyc = 3; this.wr(b1, f(this.iram[b1], b2)); }
        else { const v = src(); this.a = f(this.a, v); cyc = len; }
      }
      else if (o === 0x04) this.a = this.a + 1; else if (o === 0x14) this.a = this.a - 1;
      else if (o >= 0x08 && o <= 0x0F) this.setR(o - 8, this.R(o - 8) + 1); else if (o >= 0x18 && o <= 0x1F) this.setR(o - 0x18, this.R(o - 0x18) - 1);
      else if (o === 0x05) { len = 2; cyc = 2; this.wr(b1, this.iram[b1] + 1); } else if (o === 0x15) { len = 2; cyc = 2; this.wr(b1, this.iram[b1] - 1); }
      else if (o === 0xA3) { const d = ((this.iram[0x83] << 8) | this.iram[0x82]) + 1; this.iram[0x83] = (d >> 8) & 0xFF; this.iram[0x82] = d & 0xFF; cyc = 3; }
      else if (o === 0xF4) this.a = ~this.a; else if (o === 0xE4) this.a = 0;
      else if (o === 0xB3) this.cy = !this.cy; else if (o === 0xC3) this.cy = 0; else if (o === 0xD3) this.cy = 1;
      else if (o === 0xB2) { len = 2; cyc = 2; this.setBit(b1, !this.getBit(b1, false)); }
      else if (o === 0xC2) { len = 2; cyc = 2; this.setBit(b1, 0); }
      else if (o === 0xD2) { len = 2; cyc = 2; this.setBit(b1, 1); }
      else if (o === 0xA2) { len = 2; cyc = 2; this.cy = this.getBit(b1, true); }
      else if (o === 0x92) { len = 2; cyc = 2; this.setBit(b1, this.cy); }
      else if (o === 0x23) this.a = (this.a << 1) | (this.a >> 7); else if (o === 0x03) this.a = (this.a >> 1) | ((this.a & 1) << 7);
      else if (o === 0x33) { const c0 = this.cy; this.cy = this.a >> 7; this.a = (this.a << 1) | c0; }
      else if (o === 0x13) { const c0 = this.cy; this.cy = this.a & 1; this.a = (this.a >> 1) | (c0 << 7); }
      else if (o === 0xC4) this.a = ((this.a << 4) | (this.a >> 4)) & 0xFF;
      else if (o === 0xA4) { const r = this.a * this.iram[0xF0]; this.a = r & 0xFF; this.iram[0xF0] = r >> 8; this.cy = 0; cyc = 9; }
      else if (o === 0x84) { const bb = this.iram[0xF0]; if (bb) { const q = Math.floor(this.a / bb), r = this.a % bb; this.a = q; this.iram[0xF0] = r; } this.cy = 0; cyc = 10; }
      else if (o === 0xC0) { len = 2; cyc = 2; this.push(this.rd(b1)); } else if (o === 0xD0) { len = 2; cyc = 2; this.wr(b1, this.pop()); }
      else if (o >= 0xC8 && o <= 0xCF) { const t = this.a; this.a = this.R(o - 0xC8); this.setR(o - 0xC8, t); }
      else if (o === 0xC5) { len = 2; cyc = 2; const t = this.a; this.a = this.iram[b1]; this.wr(b1, t); }
      else throw new Error(`opcode ${hex(o, 2)} at ${hex(pc, 4)} is not simulated`);
      this.cycles += cyc;
      this.pc = jump !== null ? jump : (pc + len) & 0xFFFF;
      return cyc;
    }
    // run until the cycle counter reaches `until`
    runTo(until, maxSteps = 5e6) { let n = 0; while (this.cycles < until && n++ < maxSteps) this.step(); return this; }
  }
  // Intel HEX for the program, as it would be downloaded to the board
  function intelHex(asm) {
    const bytes = []; asm.items.forEach(it => it.bytes.forEach((b, i) => bytes[it.addr + i] = b));
    const out = [];
    for (let a = 0; a < bytes.length; a += 16) {
      const chunk = []; for (let i = a; i < Math.min(a + 16, bytes.length); i++) chunk.push(bytes[i] === undefined ? 0 : bytes[i]);
      const rec = [chunk.length, a >> 8, a & 0xFF, 0, ...chunk], sum = (256 - rec.reduce((x, y) => x + y, 0) % 256) % 256;
      out.push(":" + rec.map(x => hex(x, 2)).join("") + hex(sum, 2));
    }
    out.push(":00000001FF");
    return out.join("\n");
  }
  const api = { assemble, CPU, intelHex, hex, SFR };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.I8051 = api;
})(typeof window !== "undefined" ? window : globalThis);
