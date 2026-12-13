/* Tools built on x86.js for the COAL labs:
   Debug   - an MS-DOS DEBUG emulator (r, a, u, d, e, f, t, p, g, n, w, h, q)
   Monitor - the serial monitor of an 8086 trainer kit (E, D, R, M, F, G, T)
   Kit     - the trainer's memory, registers, 8255 ports, 7-segment and dot-matrix displays
   Works in the browser (window.X86T) and in Node (module.exports). */
(function (root) {
  "use strict";
  const X = typeof module !== "undefined" && module.exports ? require("./x86.js") : root.X86;
  const hex = X.hex;
  const isHex = s => /^[0-9a-f]+$/i.test(s);

  function pad(s, n) { s = String(s); return s + " ".repeat(Math.max(1, n - s.length)); }
  // DEBUG prints "MOV     AX,2864": mnemonic padded to 8 columns
  function debugIns(text) { const [m, rest] = text.split("\t"); return rest === undefined ? m : pad(m, 8) + rest; }

  class Debug {
    constructor(opts = {}) {
      this.seg = opts.seg || 0x0D62;
      this.cpu = new X.CPU({ int3Stops: true });
      const c = this.cpu;
      c.s[0] = c.s[1] = c.s[2] = c.s[3] = this.seg; c.ip = 0x100; c.r[4] = 0xFFEE;
      this.dumpNext = [this.seg, 0x100]; this.unNext = [this.seg, 0x100];
      this.asmAt = null; this.name = ""; this.log = [];
    }
    get prompt() { return this.asmAt ? `${hex(this.asmAt[0], 4)}:${hex(this.asmAt[1], 4)} ` : "-"; }
    addr(s, defSeg) {
      s = (s || "").trim(); let m = /^(?:([0-9a-f]{1,4}|cs|ds|es|ss):)?([0-9a-f]{1,4})$/i.exec(s);
      if (!m) return null;
      let seg = defSeg;
      if (m[1]) { const k = m[1].toLowerCase(); seg = ["es", "cs", "ss", "ds"].includes(k) ? this.cpu.s[["es", "cs", "ss", "ds"].indexOf(k)] : parseInt(m[1], 16); }
      return [seg, parseInt(m[2], 16)];
    }
    regs() { const c = this.cpu, u = c.unasm(c.s[1], c.ip); return c.regsLine() + "\n" + this.unLine(c.s[1], c.ip, u); }
    unLine(seg, off, u) {
      let t = debugIns(u.text);
      const mem = u.d.ops.find(o => o.t === "mem");
      return `${hex(seg, 4)}:${hex(off, 4)} ${pad(u.bytes, 14)}${t}`;
    }
    // memory dump in DEBUG layout, from start (inclusive) to end (inclusive)
    dump(seg, start, end) {
      const out = []; let line = start & 0xFFF0;
      while (line <= end) {
        let hx = "", asc = "";
        for (let i = 0; i < 16; i++) {
          const a = line + i, inR = a >= start && a <= end, b = this.cpu.rb(seg, a);
          hx += (inR ? hex(b, 2) : "  ") + (i === 7 ? (inR && a + 1 <= end ? "-" : " ") : " ");
          asc += inR ? (b >= 0x20 && b < 0x7F ? String.fromCharCode(b) : ".") : " ";
        }
        out.push(`${hex(seg, 4)}:${hex(line, 4)}  ${hx.trimEnd().padEnd(48)}  ${asc.trimEnd()}`);
        line += 16;
        if (line > 0xFFFF) break;
      }
      return out.join("\n");
    }
    range(args, seg, defLen) {
      // "120", "120 12F", "120 L 10"
      const a = args.replace(/\s+/g, " ").trim(); if (!a) return null;
      let m = /^(\S+)\s*l\s*([0-9a-f]+)$/i.exec(a);
      if (m) { const s = this.addr(m[1], seg); if (!s) return null; return [s[0], s[1], s[1] + parseInt(m[2], 16) - 1]; }
      const p = a.split(" ");
      const s = this.addr(p[0], seg); if (!s) return null;
      if (p[1]) { if (!isHex(p[1])) return null; return [s[0], s[1], parseInt(p[1], 16)]; }
      return [s[0], s[1], Math.min(0xFFFF, s[1] + defLen - 1)];
    }
    err(line, at) { return " ".repeat(Math.max(0, at)) + "^ Error"; }
    exec(line) {
      // returns text printed in response to one typed line
      const c = this.cpu;
      if (this.asmAt) {
        if (!line.trim()) { this.asmAt = null; return ""; }
        const a = X.assemble(line.trim(), { mode: "com", hex: true, org: this.asmAt[1] });
        if (a.errors.length || !a.items.length) return this.err(line, 10 + Math.max(0, line.search(/\S/))) ;
        const bytes = a.items[0].bytes; bytes.forEach((b, i) => c.wb(this.asmAt[0], this.asmAt[1] + i, b));
        this.asmAt = [this.asmAt[0], (this.asmAt[1] + bytes.length) & 0xFFFF];
        return "";
      }
      const t = line.trim(); if (!t) return "";
      const cmd = t[0].toLowerCase(), rest = t.slice(1).trim();
      if (cmd === "q") return "";
      if (cmd === "?") return "assemble A [address]\ndump D [range]\nenter E address [list]\nfill F range list\ngo G [=address] [addresses]\nhex H value1 value2\nname N [pathname]\nproceed P [=address] [number]\nquit Q\nregister R [register]\ntrace T [=address] [value]\nunassemble U [range]\nwrite W [address]";
      if (cmd === "r") {
        if (!rest) return this.regs();
        const k = rest.toLowerCase().split(/\s+/)[0], v = rest.split(/\s+/)[1];
        const idx = { ax: ["r", 0], bx: ["r", 3], cx: ["r", 1], dx: ["r", 2], sp: ["r", 4], bp: ["r", 5], si: ["r", 6], di: ["r", 7], es: ["s", 0], cs: ["s", 1], ss: ["s", 2], ds: ["s", 3], ip: ["ip"], pc: ["ip"] }[k];
        if (!idx) return "br Error";
        const cur = idx[0] === "ip" ? c.ip : c[idx[0]][idx[1]];
        let out = `${k.toUpperCase()} ${hex(cur, 4)}\n:`;
        if (v !== undefined && isHex(v)) { const n = parseInt(v, 16) & 0xFFFF; if (idx[0] === "ip") c.ip = n; else c[idx[0]][idx[1]] = n; out += v; }
        return out;
      }
      if (cmd === "a") { const a = rest ? this.addr(rest, c.s[1]) : [c.s[1], c.ip]; if (!a) return this.err(line, 1 + line.indexOf(rest)); this.asmAt = a; return ""; }
      if (cmd === "u") {
        let r = rest ? this.range(rest, c.s[1], 0x20) : [this.unNext[0], this.unNext[1], this.unNext[1] + 0x1F];
        if (!r) return this.err(line, 2);
        const out = []; let off = r[1];
        while (off <= r[2]) { const u = c.unasm(r[0], off); out.push(this.unLine(r[0], off, u)); off += u.len; if (off > 0xFFFF) break; }
        this.unNext = [r[0], off & 0xFFFF];
        return out.join("\n");
      }
      if (cmd === "d") {
        let r = rest ? this.range(rest, c.s[3], 0x80) : [this.dumpNext[0], this.dumpNext[1], this.dumpNext[1] + 0x7F];
        if (!r) return this.err(line, 2);
        this.dumpNext = [r[0], (r[2] + 1) & 0xFFFF];
        return this.dump(r[0], r[1], Math.min(r[2], 0xFFFF));
      }
      if (cmd === "e") {
        const p = rest.split(/\s+/), a = this.addr(p[0], c.s[3]);
        if (!a) return this.err(line, 2);
        const vals = p.slice(1);
        if (!vals.length) { this.enterAt = a; return `${hex(a[0], 4)}:${hex(a[1], 4)}  ${hex(c.rb(a[0], a[1]), 2)}.`; }
        let off = a[1];
        for (const v of vals) {
          if (/^(['"]).*\1$/.test(v)) { for (const ch of v.slice(1, -1)) c.wb(a[0], off++, ch.charCodeAt(0)); continue; }
          if (!isHex(v) || v.length > 2) return this.err(line, line.indexOf(v));
          c.wb(a[0], off++, parseInt(v, 16));
        }
        return "";
      }
      if (cmd === "f") {
        const m = /^(\S+(?:\s+l\s*[0-9a-f]+|\s+[0-9a-f]+))\s+(.+)$/i.exec(rest);
        if (!m) return this.err(line, 2);
        const r = this.range(m[1], c.s[3], 1), vals = m[2].split(/\s+/).map(v => parseInt(v, 16));
        for (let a = r[1], i = 0; a <= r[2]; a++, i++) c.wb(r[0], a, vals[i % vals.length]);
        return "";
      }
      if (cmd === "h") { const [a, b] = rest.split(/\s+/).map(v => parseInt(v, 16)); return `${hex((a + b) & 0xFFFF, 4)}  ${hex((a - b) & 0xFFFF, 4)}`; }
      if (cmd === "n") { this.name = rest; return ""; }
      if (cmd === "w") { if (!this.name) return "(W)rite error, no destination defined"; const n = (c.r[3] << 16) | c.r[1]; return `Writing ${hex(n, 5)} bytes`; }
      if (cmd === "t" || cmd === "p") {
        let m = /^(?:=(\S+))?\s*([0-9a-f]*)$/i.exec(rest);
        if (!m) return this.err(line, 2);
        if (m[1]) { const a = this.addr(m[1], c.s[1]); c.s[1] = a[0]; c.ip = a[1]; }
        const n = m[2] ? parseInt(m[2], 16) : 1, out = [];
        for (let i = 0; i < n; i++) {
          const u = c.unasm(c.s[1], c.ip);
          if (cmd === "p" && /^(call|loop|loopz|loopnz|int)$/.test(u.d.mn) && !(u.d.mn === "int" && u.d.ops[0].v === 0x20)) {
            const stop = (c.ip + u.len) & 0xFFFF; let k = 0;
            while (k++ < 200000) { if (!c.step() && c.halted) break; if (c.ip === stop) break; }
          } else {
            if (u.d.mn === "int" && u.d.ops[0].v === 0x21 || u.d.mn === "int" && u.d.ops[0].v === 0x20) { c.step(); }
            else c.step();
          }
          if (c.out) { out.push(c.out.replace(/\r\n?/g, "\n").replace(/\n$/, "")); c.out = ""; }
          if (c.halted && c.exitCode !== null || c.halted && !c.stoppedAtInt3) { out.push("\nProgram terminated normally"); c.halted = false; c.exitCode = null; break; }
          c.halted = false; c.stoppedAtInt3 = false;
          out.push((out.length ? "\n" : "") + this.regs());
        }
        return out.join("\n").replace(/\n{3,}/g, "\n\n");
      }
      if (cmd === "g") {
        const p = rest ? rest.split(/\s+/) : [];
        if (p[0] && p[0][0] === "=") { const a = this.addr(p.shift().slice(1), c.s[1]); c.s[1] = a[0]; c.ip = a[1]; }
        const bps = p.filter(Boolean).map(x => parseInt(x, 16));
        let k = 0; c.halted = false;
        while (k++ < 500000) { if (bps.includes(c.ip) && k > 1) break; if (!c.step()) break; }
        let out = c.out.replace(/\r\n?/g, "\n"); c.out = "";
        if (bps.includes(c.ip) && !c.halted) return (out ? out + "\n" : "") + this.regs();
        if (c.stoppedAtInt3) { c.halted = false; c.stoppedAtInt3 = false; return (out ? out + "\n" : "") + this.regs(); }
        c.halted = false; c.exitCode = null;
        return out + (out && !out.endsWith("\n") ? "\n" : "") + "Program terminated normally";
      }
      return this.err(line, 0);
    }
    // run a list of typed lines; returns the transcript as [[kind, text]] where kind is "p" (prompt + typed) or "o" (output)
    session(lines) {
      const tr = [];
      for (const l of lines) {
        const pr = this.prompt;
        tr.push(["p", pr, l]);
        const o = this.exec(l);
        if (o) tr.push(["o", o]);
      }
      if (this.asmAt) tr.push(["p", this.prompt, ""]);
      return tr;
    }
  }

  // ---------- trainer kit: memory, registers and peripherals ----------
  // 8255 PPI chips: one at even ports 18,1A,1C,1E (dot matrix: A = red rows, B = green rows, C = columns),
  // one at odd ports 19,1B,1D,1F (port A drives the 7-segment display, active low)
  const SEG = ["a", "b", "c", "d", "e", "f", "g", "dp"];
  const SEVEN = { 0: 0xC0, 1: 0xF9, 2: 0xA4, 3: 0xB0, 4: 0x99, 5: 0x92, 6: 0x82, 7: 0xF8, 8: 0x80, 9: 0x90 };
  // approximate 8086 clock counts, for timing the delays loops of the kit programs
  function clocks(d, taken) {
    const m = d.mn, a = d.ops[0], b = d.ops[1], mem = d.ops.some(o => o.t === "mem");
    if (m === "loop") return taken ? 17 : 5;
    if (/^j/.test(m) && m !== "jmp") return taken ? 16 : 4;
    if (m === "jmp") return 15; if (m === "call") return 19; if (m === "ret") return 16;
    if (m === "out" || m === "in") return 10; if (m === "push") return 11; if (m === "pop") return 8;
    if (m === "mov") return mem ? 14 : (b && b.t === "imm" ? 4 : 2);
    if (m === "inc" || m === "dec") return mem ? 15 : 2; if (m === "nop") return 3;
    if (m === "lodsb" || m === "lodsw") return 12; if (m === "mul") return 75; if (m === "div") return 85;
    if (/^(shl|shr|rol|ror|sar|rcl|rcr)$/.test(m)) return b && b.t === "r8" ? 8 + 4 : 2;
    return mem ? 16 : (b && b.t === "imm" ? 4 : 3);
  }
  class Kit {
    constructor() {
      this.cpu = new X.CPU({ int3Stops: true });
      const c = this.cpu; c.mem.fill(0xFF, 0, 0x10000); c.r[4] = 0x0540; c.ip = 0x1000; c.f.if = 0;
      this.cycles = 0; this.hz = 4915200;
      this.cpu.onPort = (p, v) => this.port(p, v);
      this.ppi = { 0x18: 0xFF, 0x1A: 0xFF, 0x1C: 0x00, 0x19: 0xFF, 0x1B: 0xFF, 0x1D: 0xFF };
      this.seven = 0xFF; this.events = [];
    }
    port(p, v) { if (p === 0x1E || p === 0x1F) { this.events.push([this.cycles, p, v]); return; } this.ppi[p] = v; if (p === 0x19) this.seven = v; this.events.push([this.cycles, p, v]); }
    // LEDs lit right now: 8x8 array of 0 (off), 1 (red), 2 (green), 3 (both = yellow)
    matrix() {
      const col = this.ppi[0x1C], red = ~this.ppi[0x18] & 0xFF, green = ~this.ppi[0x1A] & 0xFF, M = [];
      for (let r = 0; r < 8; r++) { M.push([]); for (let k = 0; k < 8; k++) { const on = (col >> k) & 1; M[r].push(on ? ((red >> r) & 1) | (((green >> r) & 1) << 1) : 0); } }
      return M;
    }
    load(lines, at = 0x1000) { return X.assembleAt(this.cpu, 0, at, lines); }
    step() { const c = this.cpu, d = c.unasm(c.s[1], c.ip).d, ip0 = c.ip; const ok = c.step(); const taken = c.ip !== ((ip0 + d.len) & 0xFFFF); this.cycles += clocks(d, taken); return ok; }
  }

  // ---------- the kit's serial monitor ----------
  class Monitor {
    constructor(kit) { this.kit = kit || new Kit(); this.pending = null; }
    get prompt() { return this.pending ? this.pending.prompt() : "8086 > "; }
    sa(s) { const m = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(s.trim()); return m ? [parseInt(m[1], 16), parseInt(m[2], 16)] : (isHex(s.trim()) ? [0, parseInt(s.trim(), 16)] : null); }
    regs() {
      const c = this.kit.cpu, r = c.r, s = c.s, F = c.f;
      const fl = [["O", F.of], ["D", F.df], ["I", F.if], ["T", F.tf], ["S", F.sf], ["Z", F.zf], ["A", F.af], ["P", F.pf], ["C", F.cf]].map(([n, v]) => v ? n : ".").join(" ");
      return `AX=${hex(r[0], 4)}  BX=${hex(r[3], 4)}  CX=${hex(r[1], 4)}  DX=${hex(r[2], 4)}\nSP=${hex(r[4], 4)}  BP=${hex(r[5], 4)}  SI=${hex(r[6], 4)}  DI=${hex(r[7], 4)}\nDS=${hex(s[3], 4)}  ES=${hex(s[0], 4)}  SS=${hex(s[2], 4)}  CS=${hex(s[1], 4)}\nIP=${hex(c.ip, 4)}  FL=${hex(c.flagsWord() & 0x0FD5, 4)} = ${fl}`;
    }
    dumpLines(seg, off, len) {
      const c = this.kit.cpu, out = [];
      for (let a = off; a < off + len; a += 16) {
        const b = []; for (let i = 0; i < 16; i++) b.push(hex(c.rb(seg, a + i), 2));
        out.push(`${hex(seg, 4)}:${hex(a & 0xFFFF, 4)}  ${b.slice(0, 8).join(" ")} - ${b.slice(8).join(" ")}`);
      }
      return out.join("\n");
    }
    exec(line) {
      const c = this.kit.cpu;
      if (this.pending) return this.pending.feed(line.trim());
      const t = line.trim(); if (!t) return "";
      const cmd = t[0].toUpperCase(), rest = t.slice(1).trim();
      if (cmd === "?" || cmd === "H") return "E segment : offset...............: Enter Data To Memory\nD segment : offset length........: Dump Memory Contents\nR [register name]................: Register Display & Change\nM address1, length, address2.....: Move Memory From 1 to 2\nF address, length, data..........: Fill Memory With Any Data\nG segment : offset...............: Execute Program\nT................................: Program 1 step execute";
      if (cmd === "E") {
        const a = this.sa(rest); if (!a) return "Error !";
        const self = this; let [seg, off] = a;
        this.pending = { prompt: () => `       ${hex(seg, 4)}:${hex(off, 4)} ${hex(c.rb(seg, off), 2)} ? `, feed(v) {
          if (v === "") { self.pending = null; return ""; }
          if (v === "/") { off = (off - 1) & 0xFFFF; return ""; }
          if (!isHex(v)) return "Error !";
          c.wb(seg, off, parseInt(v, 16)); off = (off + 1) & 0xFFFF; return ""; } };
        return "";
      }
      if (cmd === "D") {
        const p = rest.split(/[\s,]+/), a = this.sa(p[0] || "0000:1000"); if (!a) return "Error !";
        const len = p[1] ? parseInt(p[1], 16) : 0x80; return this.dumpLines(a[0], a[1], len);
      }
      if (cmd === "R") {
        if (!rest) return this.regs();
        const p = rest.split(/\s+/), k = p[0].toLowerCase();
        const idx = { ax: ["r", 0], bx: ["r", 3], cx: ["r", 1], dx: ["r", 2], sp: ["r", 4], bp: ["r", 5], si: ["r", 6], di: ["r", 7], es: ["s", 0], cs: ["s", 1], ss: ["s", 2], ds: ["s", 3], ip: ["ip"] }[k];
        if (!idx) return "Error !";
        const self = this, get = () => idx[0] === "ip" ? c.ip : c[idx[0]][idx[1]];
        this.pending = { prompt: () => `${k.toUpperCase()} = ${hex(get(), 4)} `, feed(v) { self.pending = null; if (v && isHex(v)) { const n = parseInt(v, 16) & 0xFFFF; if (idx[0] === "ip") c.ip = n; else c[idx[0]][idx[1]] = n; } return ""; } };
        return "";
      }
      if (cmd === "F") {
        const p = rest.split(/\s*,\s*/); if (p.length < 3) return "Error !";
        const a = this.sa(p[0]), len = parseInt(p[1], 16), data = p[2].replace(/\s+/g, "");
        if (!a || !isHex(data) || data.length % 2) return "Error !";
        const bytes = data.match(/../g).map(x => parseInt(x, 16));
        for (let i = 0; i < len; i++) c.wb(a[0], a[1] + i, bytes[i % bytes.length]);
        return "";
      }
      if (cmd === "M") {
        const p = rest.split(/\s*,\s*/); if (p.length < 3) return "Error !";
        const a = this.sa(p[0]), len = parseInt(p[1], 16), b = this.sa(p[2]);
        const tmp = []; for (let i = 0; i < len; i++) tmp.push(c.rb(a[0], a[1] + i));
        tmp.forEach((v, i) => c.wb(b[0], b[1] + i, v));
        return "";
      }
      if (cmd === "G") {
        if (rest) { const a = this.sa(rest); c.s[1] = a[0]; c.ip = a[1]; }
        let k = 0; c.halted = false;
        while (k++ < 2000000) { if (!this.kit.step()) break; }
        c.halted = false; c.stoppedAtInt3 = false;
        return this.regs();
      }
      if (cmd === "T") { this.kit.step(); c.halted = false; c.stoppedAtInt3 = false; return this.regs(); }
      return "Error !";
    }
    session(lines) {
      const tr = [];
      for (const l of lines) { const pr = this.prompt; tr.push(["p", pr, l]); const o = this.exec(l); if (o) tr.push(["o", o]); }
      return tr;
    }
  }

  // render DOS console output (CR returns to column 0, LF moves down, BS moves back) into lines of text
  function screen(text, width = 80) {
    const lines = [[]]; let row = 0, col = 0;
    for (const ch of text) {
      if (ch === "\r") { col = 0; continue; }
      if (ch === "\n") { row++; if (!lines[row]) lines[row] = []; continue; }
      if (ch === "\b") { if (col > 0) col--; continue; }
      if (ch === "\x07") continue;
      if (col >= width) { row++; col = 0; if (!lines[row]) lines[row] = []; }
      const L = lines[row]; while (L.length < col) L.push(" "); L[col++] = ch;
    }
    return lines.map(l => l.join("").replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
  }
  const api = { Debug, Kit, Monitor, SEVEN, SEG, clocks, debugIns, screen };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.X86T = api;
})(typeof window !== "undefined" ? window : globalThis);
