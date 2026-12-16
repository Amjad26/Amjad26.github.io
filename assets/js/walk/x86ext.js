/* Extra services for the 8086 simulator (x86.js), used by the EMU8086 labs of the COAL course:
   - string compare and scan: CMPSB, CMPSW, SCASB, SCASW with REP, REPE and REPNE (and REP on the same line as MOVSB, STOSB, LODSB)
   - a 16-bit register shifted or rotated by CL (SHR AX, CL)
   - full segment definitions (DATA SEGMENT ... ENDS, ASSUME, MOV AX,DATA)
   - BIOS INT 10h text screen: set mode, set and get cursor, scroll or clear a window, write a character, teletype (colours are not drawn)
   - BIOS INT 16h keyboard: AH=00h wait for a key, AH=01h check for a key (a key from the input arrives after the program has run a while)
   - DOS INT 21h function 0Ah, buffered keyboard input
   Load it after x86.js. Works in the browser (patches window.X86) and in Node (require it after x86.js). */
(function (root) {
  "use strict";
  const X = root.X86 || (typeof module !== "undefined" && module.exports ? require("./x86.js") : null);
  if (!X || X.extended) return;
  X.extended = true;
  const hex = X.hex;
  const STR = { movsb: 0xA4, movsw: 0xA5, cmpsb: 0xA6, cmpsw: 0xA7, stosb: 0xAA, stosw: 0xAB, lodsb: 0xAC, lodsw: 0xAD, scasb: 0xAE, scasw: 0xAF };
  const PFX = { rep: 0xF3, repe: 0xF3, repz: 0xF3, repne: 0xF2, repnz: 0xF2 };
  const ESC_CHAR = 0x238B;
  const SHK = { rol: 0, ror: 1, rcl: 2, rcr: 3, shl: 4, sal: 4, shr: 5, sar: 7 }, R16N = ["ax", "cx", "dx", "bx", "sp", "bp", "si", "di"]; // the character ⎋ in the keyboard input stands for the Esc key

  // ---------- source rewriting (line numbers are kept) ----------
  function rewrite(src) {
    const lines = src.split("\n"), repLines = new Set(), dataNames = [];
    const out = lines.map((raw, i) => {
      const code = raw.replace(/;.*$/, "");
      let m;
      if ((m = /^\s*(\w+)\s+segment\b/i.exec(code))) {
        const n = m[1];
        if (/stack/i.test(n)) return "";
        if (/data|dseg|^ds$|extra|^es$/i.test(n)) { dataNames.push(n.toLowerCase()); return ".data"; }
        return ".code";
      }
      if (/^\s*\w+\s+ends\b/i.test(code)) return "";
      if ((m = /^(\s*(?:[a-z_.$@?][\w.$@?]*\s*:\s*)?)(rep|repe|repz|repne|repnz)\s+(movs[bw]|cmps[bw]|stos[bw]|lods[bw]|scas[bw])\s*$/i.exec(code))) {
        repLines.add(i + 1);
        return `${m[1]}db ${PFX[m[2].toLowerCase()]}, ${STR[m[3].toLowerCase()]}`;
      }
      // x86.js refuses a 16-bit register shifted by CL (SHR AX, CL): emit its machine code directly
      if ((m = /^(\s*(?:[a-z_.$@?][\w.$@?]*\s*:\s*)?)(rol|ror|rcl|rcr|shl|sal|shr|sar)\s+(ax|cx|dx|bx|sp|bp|si|di)\s*,\s*cl\s*$/i.exec(code))) {
        repLines.add(i + 1);
        const k = SHK[m[2].toLowerCase()], r = R16N.indexOf(m[3].toLowerCase());
        return `${m[1]}db 0D3h, ${0xC0 | (k << 3) | r}`;
      }
      return raw;
    });
    if (dataNames.length) {
      const re = new RegExp("^(\\s*mov\\s+\\w+\\s*,\\s*)(" + dataNames.join("|") + ")\\s*(;.*)?$", "i");
      out.forEach((l, i) => { const m = re.exec(l); if (m) out[i] = m[1] + "@data"; });
    }
    return { text: out.join("\n"), repLines };
  }
  const origLoad = X.loadProgram;
  X.loadProgram = function (source, opts = {}) {
    const rw = rewrite(source);
    const P = origLoad(rw.text, opts);
    P.asm.items.forEach(it => { if (rw.repLines.has(it.line) && it.seg === "code") it.kind = "ins"; });
    P.cpu.input = P.cpu.input.map(c => c === ESC_CHAR ? 27 : c);
    // a .COM program (ORG 100h, no segments): DOS loads it at PSP:0100 with CS = DS = ES = SS and RET goes back to INT 20h at PSP:0000
    if (!P.errors.length && /^\s*org\s+100h\b/im.test(rw.text) && !/^\s*\.(code|data)\b/im.test(rw.text)) {
      const c = P.cpu, psp = X.PSP;
      c.mem.fill(0);
      P.asm.items.forEach(it => { if (it.kind !== "dir") it.bytes.forEach((b, i) => c.wb(psp, it.addr + i, b)); });
      c.wb(psp, 0, 0xCD); c.wb(psp, 1, 0x20);
      c.s[0] = c.s[1] = c.s[2] = c.s[3] = psp; c.ip = P.asm.entry >= 0x100 ? P.asm.entry : 0x100; c.r[4] = 0xFFFE;
      c.codeSeg = c.dataSeg = psp; P.com = true;
    }
    return P;
  };

  // ---------- text screen (used once a program calls INT 10h) ----------
  const ROWS = 25, COLS = 80;
  function blank() { return Array.from({ length: ROWS }, () => Array(COLS).fill(" ")); }
  function render(c) {
    const rows = c.grid.map(r => r.join("").replace(/\s+$/, ""));
    while (rows.length && !rows[rows.length - 1]) rows.pop();
    return rows.join("\r\n"); // CR as well: after a full 80-column row the next row must start at column 0
  }
  function scrollUp(c, n, r0 = 0, c0 = 0, r1 = ROWS - 1, c1 = COLS - 1) {
    for (let r = r0; r <= r1; r++) for (let k = c0; k <= c1; k++) {
      const from = r + n; c.grid[r][k] = n === 0 || from > r1 ? " " : c.grid[from][k];
    }
  }
  function scrollDown(c, n, r0, c0, r1, c1) {
    for (let r = r1; r >= r0; r--) for (let k = c0; k <= c1; k++) {
      const from = r - n; c.grid[r][k] = n === 0 || from < r0 ? " " : c.grid[from][k];
    }
  }
  function tty(c, ch) {
    if (ch === "\r") { c.cur[1] = 0; return; }
    if (ch === "\n") { c.cur[0]++; }
    else if (ch === "\b") { if (c.cur[1] > 0) c.cur[1]--; return; }
    else if (ch === "\x07") return;
    else { c.grid[c.cur[0]][c.cur[1]] = ch; c.cur[1]++; if (c.cur[1] >= COLS) { c.cur[1] = 0; c.cur[0]++; } }
    if (c.cur[0] >= ROWS) { scrollUp(c, 1); c.cur[0] = ROWS - 1; }
  }
  function gridOn(c) {
    if (c.grid) return;
    const old = c.out;
    c.grid = blank(); c.cur = [0, 0]; c.out = "";
    c.print = function (s) { for (const ch of s) tty(this, ch); this.out = render(this); if (this.onOut) this.onOut(s); };
    for (const ch of old) tty(c, ch);
    c.out = render(c);
  }

  const SCAN = { 13: 0x1C, 27: 0x01, 32: 0x39, 8: 0x0E, 9: 0x0F };
  "1234567890".split("").forEach((d, i) => SCAN[d.charCodeAt(0)] = 0x02 + i);
  [["qwertyuiop", 0x10], ["asdfghjkl", 0x1E], ["zxcvbnm", 0x2C]].forEach(([row, s]) => row.split("").forEach((ch, i) => { SCAN[ch.charCodeAt(0)] = s + i; SCAN[ch.toUpperCase().charCodeAt(0)] = s + i; }));

  function int10(c) {
    const ah = c.r[0] >> 8, al = c.r[0] & 0xff, bh = c.r[3] >> 8;
    const ch = c.r[1] >> 8, cl = c.r[1] & 0xff, dh = c.r[2] >> 8, dl = c.r[2] & 0xff;
    gridOn(c);
    if (ah === 0x00) { c.grid = blank(); c.cur = [0, 0]; }
    else if (ah === 0x01) { /* cursor shape: nothing to draw */ }
    else if (ah === 0x02) { c.cur = [Math.min(dh, ROWS - 1), Math.min(dl, COLS - 1)]; }
    else if (ah === 0x03) { c.r[2] = (c.cur[0] << 8) | c.cur[1]; c.r[1] = 0x0607; }
    else if (ah === 0x05) { /* one display page only */ }
    else if (ah === 0x06 || ah === 0x07) {
      const r0 = Math.min(ch, ROWS - 1), c0 = Math.min(cl, COLS - 1), r1 = Math.min(dh, ROWS - 1), c1 = Math.min(dl, COLS - 1);
      if (ah === 0x06) scrollUp(c, al, r0, c0, r1, c1); else scrollDown(c, al, r0, c0, r1, c1);
    }
    else if (ah === 0x08) { c.r[0] = (0x07 << 8) | c.grid[c.cur[0]][c.cur[1]].charCodeAt(0); }
    else if (ah === 0x09 || ah === 0x0A) {
      let r = c.cur[0], k = c.cur[1];
      for (let n = 0; n < c.r[1]; n++) { if (r >= ROWS) break; c.grid[r][k] = String.fromCharCode(al); k++; if (k >= COLS) { k = 0; r++; } }
    }
    else if (ah === 0x0E) { tty(c, String.fromCharCode(al)); }
    else if (ah === 0x0F) { c.r[0] = (COLS << 8) | 0x03; c.r[3] = (c.r[3] & 0x00ff); }
    else { c.out = render(c); c.print(`\n[INT 10h function ${hex(ah, 2)}h is not simulated]\n`); return; }
    void bh;
    c.out = render(c);
  }
  // INT 16h: returns false while it has to wait for a key
  function int16(c) {
    const ah = c.r[0] >> 8, gap = c.keyGap === undefined ? 300 : c.keyGap;
    if (ah === 0x00 || ah === 0x10) {
      if (!c.input.length) { c.waitingInput = true; return false; }
      const k = c.input.shift(); c.r[0] = ((SCAN[k] || 0) << 8) | (k & 0xff); c.lastKey = c.steps; return true;
    }
    if (ah === 0x01 || ah === 0x11) {
      const ready = c.input.length && c.steps - (c.lastKey || 0) >= gap;
      if (ready) { const k = c.input[0]; c.r[0] = ((SCAN[k] || 0) << 8) | (k & 0xff); c.f.zf = 0; } else c.f.zf = 1;
      return true;
    }
    if (ah === 0x02) { c.r[0] &= 0xff00; return true; }
    c.print(`\n[INT 16h function ${hex(ah, 2)}h is not simulated]\n`); return true;
  }
  // DOS 0Ah: buffered input into DS:DX (max, count, characters, 0Dh)
  function dos0A(c) {
    if (!c.input.includes(13)) { c.waitingInput = true; return false; }
    const ds = c.s[3], dx = c.r[2], max = c.rb(ds, dx);
    let n = 0;
    for (;;) {
      const k = c.input.shift();
      if (k === 13) break;
      if (k === 8) { if (n > 0) { n--; c.print("\b \b"); } continue; }
      if (n < max - 1) { c.wb(ds, dx + 2 + n, k); n++; c.print(String.fromCharCode(k)); }
    }
    c.wb(ds, dx + 1, n); c.wb(ds, dx + 2 + n, 13); c.print("\r");
    return true;
  }
  function strOp(c, d) {
    const mn = d.mn, sz = mn.endsWith("w") ? 2 : 1, dlt = c.f.df ? -sz : sz;
    const srcSeg = c.s[d.seg !== null && d.seg !== undefined ? d.seg : 3];
    const rd = (s, o) => sz === 1 ? c.rb(s, o) : c.rw(s, o);
    const once = () => {
      const b = rd(c.s[0], c.r[7]);
      if (mn.startsWith("cmps")) { const a = rd(srcSeg, c.r[6]); c.alu(7, a, b, sz); c.r[6] = (c.r[6] + dlt) & 0xffff; }
      else c.alu(7, sz === 1 ? c.r[0] & 0xff : c.r[0], b, sz);
      c.r[7] = (c.r[7] + dlt) & 0xffff;
    };
    if (!d.rep) once();
    else while (c.r[1] !== 0) { once(); c.r[1] = (c.r[1] - 1) & 0xffff; if (d.rep === 0xF3 && !c.f.zf) break; if (d.rep === 0xF2 && c.f.zf) break; }
  }

  const P = X.CPU.prototype, origStep = P.step;
  P.step = function () {
    if (this.halted) return false;
    const d = X.decode((s, o) => this.rb(s, o), this.s[1], this.ip), mn = d.mn;
    const next = () => { this.ip = (this.ip + d.len) & 0xffff; this.steps++; return !this.halted; };
    if (/^(cmps|scas)[bw]$/.test(mn)) { strOp(this, d); return next(); }
    if (mn === "int") {
      const n = d.ops[0].v;
      if (n === 0x10) { int10(this); return next(); }
      if (n === 0x16) { if (!int16(this)) return false; return next(); }
      if (n === 0x21 && (this.r[0] >> 8) === 0x0A) { if (!dos0A(this)) return false; return next(); }
    }
    return origStep.call(this);
  };
})(typeof window !== "undefined" ? window : globalThis);
