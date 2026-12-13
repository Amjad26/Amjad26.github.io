/* A small 8086 assembler, disassembler and CPU for the Computer Organization & Assembly Language labs.
   Assembles MASM-style programs (.model small, .data, .code, PROC, MACRO, DB/DW) and DEBUG-style lines to real 8086 machine code,
   then runs the machine code. Works in the browser (window.X86) and in Node (module.exports). */
(function (root) {
  "use strict";
  const R8 = ["al", "cl", "dl", "bl", "ah", "ch", "dh", "bh"], R16 = ["ax", "cx", "dx", "bx", "sp", "bp", "si", "di"], SR = ["es", "cs", "ss", "ds"];
  const ALU = ["add", "or", "adc", "sbb", "and", "sub", "xor", "cmp"];
  const SHF = ["rol", "ror", "rcl", "rcr", "shl", "shr", "sal", "sar"];
  const JCC = { jo: 0, jno: 1, jb: 2, jc: 2, jnae: 2, jae: 3, jnb: 3, jnc: 3, je: 4, jz: 4, jne: 5, jnz: 5, jbe: 6, jna: 6, ja: 7, jnbe: 7, js: 8, jns: 9, jp: 10, jpe: 10, jnp: 11, jpo: 11, jl: 12, jnge: 12, jge: 13, jnl: 13, jle: 14, jng: 14, jg: 15, jnle: 15 };
  const JCCN = ["jo", "jno", "jb", "jnb", "jz", "jnz", "jbe", "ja", "js", "jns", "jpe", "jpo", "jl", "jge", "jle", "jg"];
  const RM16 = [["bx", "si"], ["bx", "di"], ["bp", "si"], ["bp", "di"], ["si"], ["di"], ["bp"], ["bx"]];
  const hex = (v, n) => (v >>> 0).toString(16).toUpperCase().padStart(n, "0");
  class AsmError extends Error { constructor(msg, line) { super(msg); this.line = line; } }

  // ---------- operand parsing ----------
  function parseNum(s, hexDefault) {
    s = s.trim();
    let m;
    if (/^'.'$/.test(s) || /^".?"$/.test(s)) return s.length === 3 ? s.charCodeAt(1) : 0;
    if (/^0x[0-9a-f]+$/i.test(s)) return parseInt(s.slice(2), 16);
    if ((m = /^([0-9][0-9a-f]*)h$/i.exec(s))) return parseInt(m[1], 16);
    if ((m = /^([01]+)b$/i.exec(s)) && !hexDefault) return parseInt(m[1], 2);
    if (hexDefault && /^[0-9a-f]+$/i.test(s)) return parseInt(s, 16);
    if (/^[0-9]+d?$/i.test(s)) return parseInt(s, 10);
    return null;
  }
  // evaluates "a+b-c" where terms are numbers or symbols (symbol values via sym(name))
  function evalExpr(s, hexDefault, sym) {
    const t = s.replace(/\s+/g, "").match(/[+-]?[^+-]+/g) || [];
    let v = 0;
    for (const term of t) {
      const neg = term[0] === "-", body = term.replace(/^[+-]/, "");
      let n = parseNum(body, hexDefault);
      if (n === null) { n = sym(body); if (n === null || n === undefined) return null; }
      v += neg ? -n : n;
    }
    return v;
  }
  function splitArgs(s) {
    const out = []; let cur = "", q = null, depth = 0;
    for (const ch of s) {
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; }
      if (ch === "[") depth++; if (ch === "]") depth--;
      if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  // operand: {t:"r8"|"r16"|"sr"|"imm"|"mem", n, v, size, base:[], disp, label}
  function parseOperand(s, ctx) {
    let size = null, x = s.trim(), low = x.toLowerCase();
    let m = /^(byte|word)\s+ptr\s+(.*)$/i.exec(x);
    if (m) { size = m[1].toLowerCase() === "byte" ? 1 : 2; x = m[2].trim(); low = x.toLowerCase(); }
    else if ((m = /^(byte|word)\s+(\[.*)$/i.exec(x))) { size = m[1].toLowerCase() === "byte" ? 1 : 2; x = m[2].trim(); low = x.toLowerCase(); }
    if (R8.includes(low)) return { t: "r8", n: R8.indexOf(low), size: 1 };
    if (R16.includes(low)) return { t: "r16", n: R16.indexOf(low), size: 2 };
    if (SR.includes(low)) return { t: "sr", n: SR.indexOf(low), size: 2 };
    if ((m = /^offset\s+(.+)$/i.exec(x))) { const v = evalExpr(m[1], ctx.hex, n => ctx.sym(n, "offset")); return { t: "imm", v: v === null ? 0 : v, unknown: v === null }; }
    if (low === "@data") return { t: "imm", v: ctx.dataSeg || 0, seg: true };
    let segOv = null;
    if ((m = /^(es|cs|ss|ds):(.*)$/i.exec(x))) { segOv = SR.indexOf(m[1].toLowerCase()); x = m[2].trim(); }
    // memory: [ ... ] possibly with a variable outside, e.g. var[si], var+2, [bx+2]
    const memLike = /\[/.test(x) || (ctx.isVar && ctx.isVar(x.replace(/[\s+\-\[].*$/, "")));
    if (memLike) {
      let inside = x.replace(/\]\s*\[/g, "+").replace(/[\[\]]/g, "+");
      const parts = inside.replace(/\s+/g, "").split(/(?=[+-])/).map(p => p.replace(/^\+/, "")).filter(Boolean);
      const base = []; let disp = 0, varSize = null, unknown = false;
      for (const p0 of parts) {
        const neg = p0[0] === "-", p = p0.replace(/^-/, "").toLowerCase();
        if (["bx", "bp", "si", "di"].includes(p)) { base.push(p); continue; }
        let n = parseNum(p, ctx.hex);
        if (n === null) { const v = ctx.sym(p0.replace(/^-/, ""), "mem"); if (v === null || v === undefined) { unknown = true; n = 0; } else { n = v; if (ctx.varSize) varSize = varSize || ctx.varSize(p0.replace(/^-/, "")); } }
        disp += neg ? -n : n;
      }
      base.sort((a, b) => ["bx", "bp", "si", "di"].indexOf(a) - ["bx", "bp", "si", "di"].indexOf(b));
      return { t: "mem", base, disp: disp & 0xffff, size: size || varSize, seg: segOv, unknown };
    }
    const v = evalExpr(x, ctx.hex, n => ctx.sym(n, "imm"));
    if (v !== null) return { t: "imm", v, size };
    return { t: "label", name: x, size };
  }

  // ---------- encoder ----------
  function modrm(op, regField) {
    // returns bytes for a ModRM (+disp) addressing op (mem or register)
    if (op.t === "r8" || op.t === "r16") return [0xC0 | (regField << 3) | op.n];
    const b = op.base.join("+"), d = op.disp & 0xffff, ds = d >= 0x8000 ? d - 0x10000 : d;
    if (!op.base.length) return [0x06 | (regField << 3), d & 0xff, d >> 8];
    const rm = RM16.findIndex(r => r.join("+") === b);
    if (rm < 0) throw new Error("bad addressing mode [" + b + "]");
    if (ds === 0 && rm !== 6 && !op.forceDisp) return [(regField << 3) | rm];
    if (ds >= -128 && ds <= 127) return [0x40 | (regField << 3) | rm, ds & 0xff];
    return [0x80 | (regField << 3) | rm, d & 0xff, d >> 8];
  }
  const segPrefix = op => (op && op.t === "mem" && op.seg !== null && op.seg !== undefined) ? [0x26 + 8 * op.seg] : [];
  const w = v => [v & 0xff, (v >> 8) & 0xff];
  function fits8s(v) { v &= 0xffff; const s = v >= 0x8000 ? v - 0x10000 : v; return s >= -128 && s <= 127; }
  function needSize(a, b, mn) {
    const s = (a && a.size) || (b && b.size);
    if (!s) throw new Error(`operand size unknown in ${mn}: use BYTE PTR or WORD PTR`);
    return s;
  }
  function encode(mn, ops, pc, final) {
    const [a, b] = ops;
    const W = op => (op.size === 2 ? 1 : 0);
    if (mn === "nop") return [0x90];
    if (mn === "hlt") return [0xF4];
    if (mn === "ret") return a ? [0xC2, ...w(a.v)] : [0xC3];
    if (mn === "retf") return [0xCB];
    if (mn === "int") return a.v === 3 ? [0xCC] : [0xCD, a.v & 0xff];
    if (mn === "into") return [0xCE];
    if (mn === "iret") return [0xCF];
    const simple = { clc: 0xF8, stc: 0xF9, cmc: 0xF5, cld: 0xFC, std: 0xFD, cli: 0xFA, sti: 0xFB, cbw: 0x98, cwd: 0x99, lahf: 0x9F, sahf: 0x9E, pushf: 0x9C, popf: 0x9D, xlat: 0xD7, movsb: 0xA4, movsw: 0xA5, cmpsb: 0xA6, cmpsw: 0xA7, stosb: 0xAA, stosw: 0xAB, lodsb: 0xAC, lodsw: 0xAD, scasb: 0xAE, scasw: 0xAF, aaa: 0x37, aas: 0x3F, daa: 0x27, das: 0x2F, rep: 0xF3, repe: 0xF3, repz: 0xF3, repne: 0xF2, repnz: 0xF2 };
    if (mn in simple && !a) return [simple[mn]];
    if (mn === "aam") return [0xD4, 0x0A];
    if (mn === "aad") return [0xD5, 0x0A];
    if (ALU.includes(mn)) {
      const k = ALU.indexOf(mn);
      if (b.t === "imm") {
        const s = needSize(a, null, mn);
        if ((a.t === "r8" || a.t === "r16") && a.n === 0) {
          // short forms 04/05 (al/ax); nasm prefers 83 for ax with a small immediate except when it equals the same length
          if (s === 2 && fits8s(b.v) && !a.noShort) return [0x83, 0xC0 | (k << 3), b.v & 0xff];
          return s === 1 ? [0x04 + 8 * k, b.v & 0xff] : [0x05 + 8 * k, ...w(b.v)];
        }
        if (s === 1) return [...segPrefix(a), 0x80, ...modrm(a, k), b.v & 0xff];
        if (fits8s(b.v)) return [...segPrefix(a), 0x83, ...modrm(a, k), b.v & 0xff];
        return [...segPrefix(a), 0x81, ...modrm(a, k), ...w(b.v)];
      }
      if (b.t === "r8" || b.t === "r16") return [...segPrefix(a), 0x00 + 8 * k + W(b), ...modrm(a, b.n)];
      if (b.t === "mem") return [...segPrefix(b), 0x02 + 8 * k + W(a), ...modrm(b, a.n)];
    }
    if (mn === "test") {
      if (b.t === "imm") { const s = needSize(a, null, mn); if ((a.t === "r8" || a.t === "r16") && a.n === 0) return s === 1 ? [0xA8, b.v & 0xff] : [0xA9, ...w(b.v)]; return [...segPrefix(a), 0xF6 + (s === 2), ...modrm(a, 0), ...(s === 1 ? [b.v & 0xff] : w(b.v))]; }
      const r = (b.t === "r8" || b.t === "r16") ? b : a, m = r === b ? a : b;
      return [...segPrefix(m), 0x84 + W(r), ...modrm(m, r.n)];
    }
    if (mn === "mov") {
      if (a.t === "sr") return [...segPrefix(b), 0x8E, ...modrm(b, a.n)];
      if (b.t === "sr") return [...segPrefix(a), 0x8C, ...modrm(a, b.n)];
      if (b.t === "imm") {
        const s = needSize(a, null, mn);
        if (a.t === "r8") return [0xB0 + a.n, b.v & 0xff];
        if (a.t === "r16") return [0xB8 + a.n, ...w(b.v)];
        return [...segPrefix(a), s === 1 ? 0xC6 : 0xC7, ...modrm(a, 0), ...(s === 1 ? [b.v & 0xff] : w(b.v))];
      }
      if ((a.t === "r8" || a.t === "r16") && a.n === 0 && b.t === "mem" && !b.base.length) return [...segPrefix(b), a.t === "r8" ? 0xA0 : 0xA1, ...w(b.disp)];
      if ((b.t === "r8" || b.t === "r16") && b.n === 0 && a.t === "mem" && !a.base.length) return [...segPrefix(a), b.t === "r8" ? 0xA2 : 0xA3, ...w(a.disp)];
      if (b.t === "r8" || b.t === "r16") return [...segPrefix(a), 0x88 + W(b), ...modrm(a, b.n)];
      if (b.t === "mem") return [...segPrefix(b), 0x8A + W(a), ...modrm(b, a.n)];
    }
    if (mn === "lea") return [0x8D, ...modrm(b, a.n)];
    if (mn === "xchg") {
      if (a.t === "r16" && b.t === "r16" && (a.n === 0 || b.n === 0)) return [0x90 + (a.n || b.n)];
      const r = (a.t === "r8" || a.t === "r16") ? a : b, m = r === a ? b : a;
      return [...segPrefix(m), 0x86 + W(r), ...modrm(m, r.n)];
    }
    if (mn === "inc" || mn === "dec") {
      const k = mn === "inc" ? 0 : 1;
      if (a.t === "r16") return [0x40 + 8 * k + a.n];
      const s = needSize(a, null, mn);
      return [...segPrefix(a), s === 1 ? 0xFE : 0xFF, ...modrm(a, k)];
    }
    const G3 = { not: 2, neg: 3, mul: 4, imul: 5, div: 6, idiv: 7 };
    if (mn in G3) { const s = needSize(a, null, mn); return [...segPrefix(a), s === 1 ? 0xF6 : 0xF7, ...modrm(a, G3[mn])]; }
    if (SHF.includes(mn)) {
      const k = mn === "sal" ? 4 : SHF.indexOf(mn), s = needSize(a, null, mn);
      if (b && b.t === "r8" && b.n === 1) return [...segPrefix(a), s === 1 ? 0xD2 : 0xD3, ...modrm(a, k)];
      const n = b ? b.v : 1;
      if (n === 1) return [...segPrefix(a), s === 1 ? 0xD0 : 0xD1, ...modrm(a, k)];
      throw new Error(`8086 shifts by 1 or by CL only (use MOV CL,${n} then ${mn.toUpperCase()} ...,CL)`);
    }
    if (mn === "push") { if (a.t === "r16") return [0x50 + a.n]; if (a.t === "sr") return [0x06 + 8 * a.n]; if (a.t === "mem") return [...segPrefix(a), 0xFF, ...modrm(a, 6)]; throw new Error("8086 cannot PUSH an immediate value"); }
    if (mn === "pop") { if (a.t === "r16") return [0x58 + a.n]; if (a.t === "sr") return [0x07 + 8 * a.n]; return [...segPrefix(a), 0x8F, ...modrm(a, 0)]; }
    if (mn === "in") { const port = b; if (port.t === "imm") return [a.t === "r8" ? 0xE4 : 0xE5, port.v & 0xff]; return [a.t === "r8" ? 0xEC : 0xED]; }
    if (mn === "out") { if (a.t === "imm") return [b.t === "r8" ? 0xE6 : 0xE7, a.v & 0xff]; return [b.t === "r8" ? 0xEE : 0xEF]; }
    // jumps: a is {t:"label"} resolved to target address, or imm (absolute offset in DEBUG)
    const tgt = () => a.target !== undefined ? a.target : (a.t === "imm" ? a.v : null);
    if (mn in JCC || mn === "loop" || mn === "loope" || mn === "loopz" || mn === "loopne" || mn === "loopnz" || mn === "jcxz") {
      const op = mn in JCC ? 0x70 + JCC[mn] : { loop: 0xE2, loope: 0xE1, loopz: 0xE1, loopne: 0xE0, loopnz: 0xE0, jcxz: 0xE3 }[mn];
      const t = tgt(); const rel = t === null ? 0 : t - (pc + 2);
      if (final && (rel < -128 || rel > 127)) throw new Error(`jump out of range (${rel} bytes): 8086 conditional jumps reach -128..127 bytes`);
      return [op, rel & 0xff];
    }
    if (mn === "jmp") {
      if (a.t === "r16" || a.t === "mem") return [...segPrefix(a), 0xFF, ...modrm(a, 4)];
      const t = tgt(), rel = t === null ? 0 : t - (pc + 2);
      if (!a.near && t !== null && rel >= -128 && rel <= 127) return [0xEB, rel & 0xff];
      const r3 = t === null ? 0 : t - (pc + 3);
      return [0xE9, ...w(r3)];
    }
    if (mn === "call") {
      if (a.t === "r16" || a.t === "mem") return [...segPrefix(a), 0xFF, ...modrm(a, 2)];
      const t = tgt(); return [0xE8, ...w(t === null ? 0 : t - (pc + 3))];
    }
    throw new Error(`instruction not supported by this simulator: ${mn.toUpperCase()}`);
  }

  // ---------- assembler for MASM-style programs ----------
  function stripComment(line) { let q = null; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === q) q = null; } else if (c === "'" || c === '"') q = c; else if (c === ";") return line.slice(0, i); } return line; }
  function dataBytes(kind, args, ctx, lineNo) {
    const out = [];
    for (const a of args) {
      const m = /^(\d+|[0-9a-f]+h)\s+dup\s*\((.*)\)$/i.exec(a);
      if (m) { const n = parseNum(m[1], false), inner = m[2].trim(); for (let i = 0; i < n; i++) out.push(...dataBytes(kind, [inner], ctx, lineNo)); continue; }
      if (/^(['"]).*\1$/.test(a) && a.length > 3) { for (const ch of a.slice(1, -1)) { out.push(ch.charCodeAt(0)); if (kind === "dw") out.push(0); } continue; }
      if (a === "?") { out.push(...(kind === "dw" ? [0, 0] : [0])); continue; }
      const v = evalExpr(a, ctx.hex, n => ctx.sym(n, "imm"));
      if (v === null) { if (ctx.final) throw new AsmError(`unknown value '${a}'`, lineNo); out.push(...(kind === "dw" ? [0, 0] : [0])); continue; }
      out.push(...(kind === "dw" ? w(v) : [v & 0xff]));
    }
    return out;
  }
  function expandMacros(lines) {
    const macros = {}, out = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], s = stripComment(raw.text).trim();
      const m = /^(\w+)\s+macro\b\s*(.*)$/i.exec(s);
      if (m) {
        const name = m[1].toLowerCase(), params = m[2].split(",").map(x => x.trim()).filter(Boolean), body = [];
        for (i++; i < lines.length && !/^\s*endm\b/i.test(stripComment(lines[i].text)); i++) body.push(lines[i]);
        macros[name] = { params, body };
        continue;
      }
      const w0 = s.split(/\s+/)[0] ? s.split(/\s+/)[0].toLowerCase() : "";
      if (macros[w0]) {
        const args = splitArgs(s.slice(w0.length));
        macros[w0].body.forEach(b => { let t = b.text; macros[w0].params.forEach((p, k) => t = t.replace(new RegExp("\\b" + p + "\\b", "gi"), args[k] || "")); out.push({ text: t, line: raw.line, macro: w0 }); });
        continue;
      }
      out.push(raw);
    }
    return out;
  }
  // Assemble a full program. mode: "masm" (segments, DOS EXE-like) or "com" (DEBUG / kit: one segment, org)
  function assemble(source, opts = {}) {
    const hexDefault = !!opts.hex, org = opts.org || 0;
    let lines = source.split("\n").map((text, i) => ({ text, line: i + 1 }));
    lines = expandMacros(lines);
    const symbols = {}, vars = {};
    let codeSize = 0, dataSize = 0, items = [];
    const errors = [];
    // pass structure: run layout repeatedly until label addresses settle
    let prevSig = "";
    for (let pass = 0; pass < 6; pass++) {
      const final = pass > 0 && prevSig === JSON.stringify(symbols);
      items = []; let seg = opts.mode === "com" ? "code" : "code", pcC = org, pcD = 0, entry = null, sawData = false;
      const ctx = { hex: hexDefault, final, dataSeg: opts.dataSeg, sym: (n) => { const k = n.toLowerCase(); return k in symbols ? symbols[k].addr : (final ? null : 0); }, isVar: n => n && vars[n.toLowerCase()] !== undefined, varSize: n => vars[n.toLowerCase()] };
      for (const L of lines) {
        let s = stripComment(L.text).trim();
        if (!s) continue;
        const low = s.toLowerCase();
        if (/^(title|page|\.model|\.stack|\.386|\.8086|assume|include)\b/i.test(s)) { if (/^\.stack/i.test(s)) items.push({ kind: "dir", line: L.line, text: s }); continue; }
        if (/^\.data\b/i.test(s)) { seg = "data"; sawData = true; continue; }
        if (/^\.code\b/i.test(s)) { seg = "code"; continue; }
        let m;
        if ((m = /^end\b\s*(\w*)/i.exec(s))) { if (m[1]) entry = m[1].toLowerCase(); break; }
        if ((m = /^org\s+(.+)$/i.exec(s))) { const v = evalExpr(m[1], hexDefault, () => 0); if (seg === "code") pcC = v; else pcD = v; continue; }
        if ((m = /^(\w+)\s+proc\b/i.exec(s))) { symbols[m[1].toLowerCase()] = { addr: pcC, seg: "code" }; continue; }
        if (/^\w+\s+endp\b/i.test(s)) continue;
        if ((m = /^(\w+)\s+equ\s+(.+)$/i.exec(s))) { const v = evalExpr(m[2], hexDefault, n => ctx.sym(n)); symbols[m[1].toLowerCase()] = { addr: v === null ? 0 : v, seg: "equ" }; continue; }
        // label:
        if ((m = /^([a-z_.$@?][\w.$@?]*)\s*:\s*(.*)$/i.exec(s)) && !/^(es|cs|ss|ds)$/i.test(m[1])) {
          symbols[m[1].toLowerCase()] = { addr: seg === "code" ? pcC : pcD, seg };
          s = m[2].trim(); if (!s) continue;
        }
        // data definition with or without a name
        if ((m = /^(?:([a-z_.$@?][\w.$@?]*)\s+)?(db|dw)\s+(.*)$/i.exec(s))) {
          const name = m[1], kind = m[2].toLowerCase();
          const here = seg === "code" ? pcC : pcD;
          if (name) { symbols[name.toLowerCase()] = { addr: here, seg }; vars[name.toLowerCase()] = kind === "dw" ? 2 : 1; }
          let bytes;
          try { bytes = dataBytes(kind, splitArgs(m[3]), ctx, L.line); } catch (e) { errors.push(e); bytes = []; }
          items.push({ kind: "data", seg, addr: here, bytes, line: L.line, text: s, macro: L.macro });
          if (seg === "code") pcC += bytes.length; else pcD += bytes.length;
          continue;
        }
        // instruction (optionally with prefix like rep)
        const parts = /^([a-z]+)\b\s*(.*)$/i.exec(s);
        if (!parts) { errors.push(new AsmError(`cannot understand '${s}'`, L.line)); continue; }
        let mn = parts[1].toLowerCase(), rest = parts[2];
        let near = false;
        if (/^(short|near)\s+/i.test(rest)) { near = /^near/i.test(rest); rest = rest.replace(/^(short|near)\s+(ptr\s+)?/i, ""); }
        let ops = [];
        try {
          ops = splitArgs(rest).map(x => parseOperand(x, ctx));
          ops.forEach(o => { if (o.t === "label") { const k = o.name.toLowerCase(); o.target = k in symbols ? symbols[k].addr : undefined; if (final && o.target === undefined && !(mn === "jmp" || mn === "call" || mn in JCC || /^loop|jcxz/.test(mn))) throw new Error(`unknown name '${o.name}'`); if (final && o.target === undefined) throw new Error(`unknown label '${o.name}'`); } });
          if (near && ops[0]) ops[0].near = true;
          if (ops.length === 2 && ops[0].t !== "imm" && !ops[0].size && ops[1].size && ops[1].t !== "imm") ops[0].size = ops[1].size;
          if (ops.length === 2 && ops[1].t === "mem" && !ops[1].size && ops[0].size) ops[1].size = ops[0].size;
          if (ops.length === 2 && ops[0].t === "mem" && !ops[0].size && (ops[1].t === "r8" || ops[1].t === "r16")) ops[0].size = ops[1].size;
          if (ops.length >= 1 && ops[0].t === "mem" && ops[0].unknown && final) throw new Error("unknown variable name");
          if (ops.length === 2 && (ops[0].t === "r8" || ops[0].t === "r16") && ops[1].t === "mem" && ops[1].size && ops[1].size !== ops[0].size && !/^(lea|les|lds)$/.test(mn) && final && !ops[1].explicitSize) throw new Error(`operand sizes do not match (${ops[0].size * 8}-bit register, ${ops[1].size * 8}-bit variable)`);
          if (ops.length === 2 && (ops[1].t === "r8" || ops[1].t === "r16") && ops[0].t === "mem" && ops[0].size && ops[0].size !== ops[1].size && final) throw new Error(`operand sizes do not match`);
          if (ops.length === 2 && ops[0].t === "imm" && !/^(out)$/.test(mn)) throw new Error("the destination cannot be a number");
          if (mn === "mov" && ops[0].t === "mem" && ops[1].t === "mem") throw new Error("MOV cannot copy memory to memory: go through a register");
          if (mn === "mov" && ops[0].t === "sr" && ops[1].t === "imm") throw new Error("a number cannot be moved straight into a segment register: use MOV AX,... then MOV DS,AX");
          if (ops.length === 2 && (ops[0].t === "r8" && ops[1].t === "r16" || ops[0].t === "r16" && ops[1].t === "r8") && mn !== "out" && mn !== "in") throw new Error("operand sizes do not match (8-bit and 16-bit registers)");
          const here = seg === "code" ? pcC : pcD;
          const bytes = encode(mn, ops, here, final);
          items.push({ kind: "ins", seg, addr: here, bytes, line: L.line, text: s, macro: L.macro });
          if (seg === "code") pcC += bytes.length; else pcD += bytes.length;
        } catch (e) {
          if (final) errors.push(new AsmError(e.message, L.line));
          const here = seg === "code" ? pcC : pcD;
          items.push({ kind: "ins", seg, addr: here, bytes: [0x90], line: L.line, text: s, bad: true });
          if (seg === "code") pcC += 1; else pcD += 1;
        }
      }
      codeSize = pcC; dataSize = pcD;
      if (final) {
        const startSym = entry && symbols[entry] ? symbols[entry].addr : org;
        return { items, symbols, vars, codeSize, dataSize, entry: startSym, errors, hasData: sawData };
      }
      prevSig = JSON.stringify(symbols);
    }
    return { items, symbols, vars, codeSize, dataSize, entry: org, errors: errors.length ? errors : [new AsmError("labels did not settle", 0)] };
  }

  // ---------- disassembler (decoder) ----------
  function decode(read, cs, ip) {
    let p = ip; const b = () => read(cs, p++ & 0xffff), w16 = () => { const lo = b(); return lo | (b() << 8); };
    const s8 = v => (v & 0x80 ? v - 256 : v);
    let seg = null, rep = null, op = b();
    while ([0x26, 0x2E, 0x36, 0x3E, 0xF2, 0xF3].includes(op)) { if (op & 0x20 && (op & 7) === 6) seg = (op >> 3) & 3; else rep = op; op = b(); }
    const rmOp = (size, modrmByte) => {
      const mod = modrmByte >> 6, rm = modrmByte & 7;
      if (mod === 3) return size === 1 ? { t: "r8", n: rm, size } : { t: "r16", n: rm, size };
      let disp = 0, base = RM16[rm].slice();
      if (mod === 0 && rm === 6) { base = []; disp = w16(); }
      else if (mod === 1) disp = s8(b()) & 0xffff;
      else if (mod === 2) disp = w16();
      return { t: "mem", base, disp, size, seg };
    };
    const reg = (n, size) => size === 1 ? { t: "r8", n, size } : { t: "r16", n, size };
    let mn = null, ops = [];
    const done = () => ({ mn, ops, len: (p - ip) & 0xffff, rep, seg });
    if (op < 0x40 && (op & 7) < 6) {
      const k = op >> 3, kind = op & 7; mn = ALU[k];
      if (kind < 4) { const m = b(), size = kind & 1 ? 2 : 1, r = reg((m >> 3) & 7, size), x = rmOp(size, m); ops = kind & 2 ? [r, x] : [x, r]; }
      else if (kind === 4) ops = [reg(0, 1), { t: "imm", v: b() }];
      else ops = [reg(0, 2), { t: "imm", v: w16() }];
      return done();
    }
    if (op < 0x40 && (op & 7) >= 6 && op !== 0x27 && op !== 0x2F && op !== 0x37 && op !== 0x3F) { mn = (op & 1) ? "pop" : "push"; ops = [{ t: "sr", n: (op >> 3) & 3 }]; return done(); }
    const one = { 0x27: "daa", 0x2F: "das", 0x37: "aaa", 0x3F: "aas", 0x90: "nop", 0x98: "cbw", 0x99: "cwd", 0x9C: "pushf", 0x9D: "popf", 0x9E: "sahf", 0x9F: "lahf", 0xC3: "ret", 0xCB: "retf", 0xCC: "int3", 0xCE: "into", 0xCF: "iret", 0xF4: "hlt", 0xF5: "cmc", 0xF8: "clc", 0xF9: "stc", 0xFA: "cli", 0xFB: "sti", 0xFC: "cld", 0xFD: "std", 0xD7: "xlat", 0xA4: "movsb", 0xA5: "movsw", 0xA6: "cmpsb", 0xA7: "cmpsw", 0xAA: "stosb", 0xAB: "stosw", 0xAC: "lodsb", 0xAD: "lodsw", 0xAE: "scasb", 0xAF: "scasw" };
    if (op in one) { mn = one[op]; return done(); }
    if (op >= 0x40 && op < 0x50) { mn = op < 0x48 ? "inc" : "dec"; ops = [reg(op & 7, 2)]; return done(); }
    if (op >= 0x50 && op < 0x60) { mn = op < 0x58 ? "push" : "pop"; ops = [reg(op & 7, 2)]; return done(); }
    if (op >= 0x70 && op < 0x80) { mn = JCCN[op & 15]; const r = s8(b()); ops = [{ t: "addr", v: (p + r) & 0xffff }]; return done(); }
    if (op >= 0x80 && op <= 0x83) { const m = b(), size = op & 1 ? 2 : 1; mn = ALU[(m >> 3) & 7]; const x = rmOp(size, m); const v = op === 0x81 ? w16() : op === 0x83 ? s8(b()) & 0xffff : b(); ops = [x, { t: "imm", v }]; return done(); }
    if (op === 0x84 || op === 0x85) { const m = b(), size = op & 1 ? 2 : 1; mn = "test"; ops = [rmOp(size, m), reg((m >> 3) & 7, size)]; return done(); }
    if (op === 0x86 || op === 0x87) { const m = b(), size = op & 1 ? 2 : 1; mn = "xchg"; ops = [rmOp(size, m), reg((m >> 3) & 7, size)]; return done(); }
    if (op >= 0x88 && op <= 0x8B) { const m = b(), size = op & 1 ? 2 : 1, r = reg((m >> 3) & 7, size), x = rmOp(size, m); mn = "mov"; ops = op & 2 ? [r, x] : [x, r]; return done(); }
    if (op === 0x8C || op === 0x8E) { const m = b(), x = rmOp(2, m), s = { t: "sr", n: (m >> 3) & 3 }; mn = "mov"; ops = op === 0x8C ? [x, s] : [s, x]; return done(); }
    if (op === 0x8D) { const m = b(); mn = "lea"; ops = [reg((m >> 3) & 7, 2), rmOp(2, m)]; return done(); }
    if (op === 0x8F) { const m = b(); mn = "pop"; ops = [rmOp(2, m)]; return done(); }
    if (op > 0x90 && op < 0x98) { mn = "xchg"; ops = [reg(0, 2), reg(op & 7, 2)]; return done(); }
    if (op >= 0xA0 && op <= 0xA3) { const a = w16(), size = op & 1 ? 2 : 1, m = { t: "mem", base: [], disp: a, size, seg }; mn = "mov"; ops = op < 0xA2 ? [reg(0, size), m] : [m, reg(0, size)]; return done(); }
    if (op === 0xA8) { mn = "test"; ops = [reg(0, 1), { t: "imm", v: b() }]; return done(); }
    if (op === 0xA9) { mn = "test"; ops = [reg(0, 2), { t: "imm", v: w16() }]; return done(); }
    if (op >= 0xB0 && op < 0xB8) { mn = "mov"; ops = [reg(op & 7, 1), { t: "imm", v: b() }]; return done(); }
    if (op >= 0xB8 && op < 0xC0) { mn = "mov"; ops = [reg(op & 7, 2), { t: "imm", v: w16() }]; return done(); }
    if (op === 0xC2) { mn = "ret"; ops = [{ t: "imm", v: w16() }]; return done(); }
    if (op === 0xC6 || op === 0xC7) { const m = b(), size = op & 1 ? 2 : 1, x = rmOp(size, m); mn = "mov"; ops = [x, { t: "imm", v: size === 2 ? w16() : b() }]; return done(); }
    if (op === 0xCD) { mn = "int"; ops = [{ t: "imm", v: b() }]; return done(); }
    if (op >= 0xD0 && op <= 0xD3) { const m = b(), size = op & 1 ? 2 : 1; mn = SHF[(m >> 3) & 7]; if (mn === "sal") mn = "shl"; ops = [rmOp(size, m), op >= 0xD2 ? reg(1, 1) : { t: "imm", v: 1 }]; return done(); }
    if (op === 0xD4) { b(); mn = "aam"; return done(); }
    if (op === 0xD5) { b(); mn = "aad"; return done(); }
    if (op >= 0xE0 && op <= 0xE3) { mn = ["loopnz", "loopz", "loop", "jcxz"][op - 0xE0]; const r = s8(b()); ops = [{ t: "addr", v: (p + r) & 0xffff }]; return done(); }
    if (op === 0xE4 || op === 0xE5) { mn = "in"; ops = [reg(0, op & 1 ? 2 : 1), { t: "imm", v: b() }]; return done(); }
    if (op === 0xE6 || op === 0xE7) { mn = "out"; ops = [{ t: "imm", v: b() }, reg(0, op & 1 ? 2 : 1)]; return done(); }
    if (op === 0xEC || op === 0xED) { mn = "in"; ops = [reg(0, op & 1 ? 2 : 1), reg(2, 2)]; return done(); }
    if (op === 0xEE || op === 0xEF) { mn = "out"; ops = [reg(2, 2), reg(0, op & 1 ? 2 : 1)]; return done(); }
    if (op === 0xE8) { mn = "call"; const r = w16(); ops = [{ t: "addr", v: (p + r) & 0xffff }]; return done(); }
    if (op === 0xE9) { mn = "jmp"; const r = w16(); ops = [{ t: "addr", v: (p + r) & 0xffff }]; return done(); }
    if (op === 0xEB) { mn = "jmp"; const r = s8(b()); ops = [{ t: "addr", v: (p + r) & 0xffff }]; return done(); }
    if (op === 0xF6 || op === 0xF7) { const m = b(), size = op & 1 ? 2 : 1, k = (m >> 3) & 7, x = rmOp(size, m); mn = ["test", "test", "not", "neg", "mul", "imul", "div", "idiv"][k]; ops = [x]; if (k < 2) ops.push({ t: "imm", v: size === 2 ? w16() : b() }); return done(); }
    if (op === 0xFE || op === 0xFF) { const m = b(), size = op & 1 ? 2 : 1, k = (m >> 3) & 7; mn = ["inc", "dec", "call", "callf", "jmp", "jmpf", "push", "?"][k]; ops = [rmOp(size, m)]; return done(); }
    mn = "db"; ops = [{ t: "imm", v: op }]; return done();
  }
  function opText(o, hexStyle) {
    if (!o) return "";
    if (o.t === "r8") return R8[o.n].toUpperCase();
    if (o.t === "r16") return R16[o.n].toUpperCase();
    if (o.t === "sr") return SR[o.n].toUpperCase();
    if (o.t === "imm") return hex(o.v & (o.v > 0xff || o.size === 2 ? 0xffff : 0xffff), o.v > 0xff ? 4 : 2);
    if (o.t === "addr") return hex(o.v, 4);
    if (o.t === "mem") { const s = (o.seg !== null && o.seg !== undefined ? SR[o.seg].toUpperCase() + ":" : ""); const parts = o.base.map(x => x.toUpperCase()); if (o.disp || !parts.length) parts.push(hex(o.disp, o.base.length ? 2 : 4)); return s + "[" + parts.join("+") + "]"; }
    return "?";
  }
  function insText(d) {
    if (d.mn === "int3") return "INT\t3";
    const needPtr = d.ops.length && d.ops[0].t === "mem" && (d.ops.length === 1 || d.ops[1].t === "imm");
    const wide = d.ops.some(o => o.t !== "imm" && o.size === 2) && !/^(int|in|out|ret|enter)$/.test(d.mn) && !/^(shl|shr|sal|sar|rol|ror|rcl|rcr)$/.test(d.mn);
    const ops = d.ops.map((o, i) => (i === 0 && needPtr ? (o.size === 1 ? "BYTE PTR " : "WORD PTR ") : "") + (o.t === "imm" ? hex(o.v & (wide ? 0xffff : 0xff), wide ? 4 : 2) : opText(o)));
    return (d.rep ? (d.rep === 0xF3 ? "REPZ " : "REPNZ ") : "") + d.mn.toUpperCase() + (ops.length ? "\t" + ops.join(",") : "");
  }

  // ---------- CPU ----------
  const parity = v => { v &= 0xff; v ^= v >> 4; v ^= v >> 2; v ^= v >> 1; return (v & 1) === 0; };
  class CPU {
    constructor(opts = {}) {
      this.mem = new Uint8Array(0x100000);
      this.r = new Uint16Array(8); this.s = new Uint16Array(4); this.ip = 0;
      this.f = { cf: 0, pf: 0, af: 0, zf: 0, sf: 0, tf: 0, if: 1, df: 0, of: 0 };
      this.out = ""; this.input = []; this.ports = {}; this.portLog = []; this.halted = false; this.waitingInput = false; this.steps = 0; this.exitCode = null;
      this.onOut = opts.onOut || null; this.onPort = opts.onPort || null; this.int3Stops = opts.int3Stops !== false;
    }
    lin(seg, off) { return ((seg << 4) + (off & 0xffff)) & 0xfffff; }
    rb(seg, off) { return this.mem[this.lin(seg, off)]; }
    rw(seg, off) { return this.rb(seg, off) | (this.rb(seg, (off + 1) & 0xffff) << 8); }
    wb(seg, off, v) { this.mem[this.lin(seg, off)] = v & 0xff; }
    ww(seg, off, v) { this.wb(seg, off, v); this.wb(seg, (off + 1) & 0xffff, v >> 8); }
    get8(n) { return n < 4 ? this.r[n] & 0xff : this.r[n - 4] >> 8; }
    set8(n, v) { v &= 0xff; if (n < 4) this.r[n] = (this.r[n] & 0xff00) | v; else this.r[n - 4] = (this.r[n - 4] & 0xff) | (v << 8); }
    ea(o) { let off = o.disp; for (const b of o.base) off += this.r[R16.indexOf(b)]; const seg = o.seg !== null && o.seg !== undefined ? o.seg : (o.base.includes("bp") ? 2 : 3); return [this.s[seg], off & 0xffff]; }
    get(o, size) { size = size || o.size;
      if (o.t === "r8") return this.get8(o.n); if (o.t === "r16") return this.r[o.n]; if (o.t === "sr") return this.s[o.n];
      if (o.t === "imm") return o.v & (size === 1 ? 0xff : 0xffff);
      const [s, off] = this.ea(o); return size === 1 ? this.rb(s, off) : this.rw(s, off); }
    set(o, v, size) { size = size || o.size;
      if (o.t === "r8") return this.set8(o.n, v); if (o.t === "r16") { this.r[o.n] = v; return; } if (o.t === "sr") { this.s[o.n] = v; return; }
      const [s, off] = this.ea(o); if (size === 1) this.wb(s, off, v); else this.ww(s, off, v); }
    szp(v, size) { const m = size === 1 ? 0xff : 0xffff, sb = size === 1 ? 0x80 : 0x8000; v &= m; this.f.zf = +(v === 0); this.f.sf = +!!(v & sb); this.f.pf = +parity(v); return v; }
    alu(k, a, b, size) {
      const m = size === 1 ? 0xff : 0xffff, sb = size === 1 ? 0x80 : 0x8000, F = this.f; let r;
      switch (k) {
        case 0: case 2: { const c = k === 2 ? F.cf : 0; r = a + b + c; F.cf = +(r > m); F.af = +(((a & 0xf) + (b & 0xf) + c) > 0xf); F.of = +!!(~(a ^ b) & (a ^ r) & sb); break; }
        case 3: case 5: case 7: { const c = k === 3 ? F.cf : 0; r = a - b - c; F.cf = +(r < 0); F.af = +(((a & 0xf) - (b & 0xf) - c) < 0); F.of = +!!((a ^ b) & (a ^ r) & sb); break; }
        case 1: r = a | b; F.cf = 0; F.of = 0; F.af = 0; break;
        case 4: r = a & b; F.cf = 0; F.of = 0; F.af = 0; break;
        case 6: r = a ^ b; F.cf = 0; F.of = 0; F.af = 0; break;
      }
      return this.szp(r, size);
    }
    push(v) { this.r[4] = (this.r[4] - 2) & 0xffff; this.ww(this.s[2], this.r[4], v); }
    pop() { const v = this.rw(this.s[2], this.r[4]); this.r[4] = (this.r[4] + 2) & 0xffff; return v; }
    cond(n) { const F = this.f; const c = [F.of, !F.of, F.cf, !F.cf, F.zf, !F.zf, F.cf || F.zf, !F.cf && !F.zf, F.sf, !F.sf, F.pf, !F.pf, F.sf !== F.of, F.sf === F.of, F.zf || F.sf !== F.of, !F.zf && F.sf === F.of][n]; return !!c; }
    flagsWord() { const F = this.f; return 0xF002 | F.cf | (F.pf << 2) | (F.af << 4) | (F.zf << 6) | (F.sf << 7) | (F.tf << 8) | (F.if << 9) | (F.df << 10) | (F.of << 11); }
    setFlagsWord(v) { const F = this.f; F.cf = v & 1; F.pf = (v >> 2) & 1; F.af = (v >> 4) & 1; F.zf = (v >> 6) & 1; F.sf = (v >> 7) & 1; F.tf = (v >> 8) & 1; F.if = (v >> 9) & 1; F.df = (v >> 10) & 1; F.of = (v >> 11) & 1; }
    print(s) { this.out += s; if (this.onOut) this.onOut(s); }
    dosInt() {
      const ah = this.r[0] >> 8;
      if (ah === 0x01 || ah === 0x08 || ah === 0x07) {
        if (!this.input.length) { this.waitingInput = true; return false; }
        const ch = this.input.shift(); this.set8(0, ch); if (ah === 0x01) this.print(ch === 13 ? "\r" : String.fromCharCode(ch)); return true;
      }
      if (ah === 0x02) { const dl = this.r[2] & 0xff; this.print(String.fromCharCode(dl)); this.set8(0, dl); return true; }
      if (ah === 0x09) { let off = this.r[2], s = "", n = 0; while (this.rb(this.s[3], off) !== 0x24 && n++ < 4000) { s += String.fromCharCode(this.rb(this.s[3], off)); off = (off + 1) & 0xffff; } this.print(s); this.set8(0, 0x24); return true; }
      if (ah === 0x4C) { this.halted = true; this.exitCode = this.r[0] & 0xff; return true; }
      if (ah === 0x0A) { this.halted = true; this.print("\n[function 0Ah, buffered input, is not simulated]\n"); return true; }
      this.print(`\n[INT 21h function ${hex(ah, 2)}h is not simulated]\n`); return true;
    }
    step() {
      if (this.halted) return false;
      const cs = this.s[1], d = decode((s, o) => this.rb(s, o), cs, this.ip);
      const ipNext = (this.ip + d.len) & 0xffff;
      const F = this.f, [a, b] = d.ops, size = (a && a.size) || (b && b.size) || 2;
      let jump = null;
      const segOv = d.seg;
      if (segOv !== null) d.ops.forEach(o => { if (o.t === "mem") o.seg = segOv; });
      const mn = d.mn;
      if (ALU.includes(mn)) { const k = ALU.indexOf(mn), r = this.alu(k, this.get(a, size), this.get(b, size), size); if (k !== 7) this.set(a, r, size); }
      else if (mn === "test") this.alu(4, this.get(a, size), this.get(b, size), size);
      else if (mn === "mov") this.set(a, this.get(b, a.t === "sr" || (b && b.t === "sr") ? 2 : size), a.t === "sr" || (b && b.t === "sr") ? 2 : size);
      else if (mn === "lea") { const [, off] = this.ea(b); this.r[a.n] = off; }
      else if (mn === "xchg") { const x = this.get(a, size), y = this.get(b, size); this.set(a, y, size); this.set(b, x, size); }
      else if (mn === "inc" || mn === "dec") { const c = F.cf, v = this.get(a, size); this.alu(mn === "inc" ? 0 : 5, v, 1, size); const m = size === 1 ? 0xff : 0xffff; this.set(a, (mn === "inc" ? v + 1 : v - 1) & m, size); F.cf = c; }
      else if (mn === "not") this.set(a, ~this.get(a, size), size);
      else if (mn === "neg") { const v = this.get(a, size), r = this.alu(5, 0, v, size); this.set(a, r, size); F.cf = +(v !== 0); }
      else if (mn === "mul" || mn === "imul") {
        const v = this.get(a, size);
        if (size === 1) { let x = this.r[0] & 0xff, y = v; if (mn === "imul") { x = (x << 24) >> 24; y = (y << 24) >> 24; } const r = (x * y) & 0xffff; this.r[0] = r; const hi = r >> 8, ext = mn === "imul" ? ((r & 0x80) ? 0xff : 0) : 0; F.cf = F.of = +(hi !== ext); }
        else { let x = this.r[0], y = v; if (mn === "imul") { x = (x << 16) >> 16; y = (y << 16) >> 16; } const r = x * y, lo = r & 0xffff, hi = Math.floor(r / 65536) & 0xffff; this.r[0] = lo; this.r[2] = hi; const ext = mn === "imul" ? ((lo & 0x8000) ? 0xffff : 0) : 0; F.cf = F.of = +(hi !== ext); }
        this.szp(size === 1 ? this.r[0] >> 8 : this.r[2], size);
      }
      else if (mn === "div" || mn === "idiv") {
        const v = this.get(a, size);
        if (v === 0) { this.print("\nDivide overflow\n"); this.halted = true; return false; }
        if (size === 1) { let n = this.r[0], dv = v; if (mn === "idiv") { n = (n << 16) >> 16; dv = (dv << 24) >> 24; } const q = Math.trunc(n / dv), rm = n - q * dv; if ((mn === "div" && q > 0xff) || (mn === "idiv" && (q > 127 || q < -128))) { this.print("\nDivide overflow\n"); this.halted = true; return false; } this.r[0] = ((rm & 0xff) << 8) | (q & 0xff); }
        else { let n = this.r[2] * 65536 + this.r[0], dv = v; if (mn === "idiv") { n = ((this.r[2] << 16) | this.r[0]); dv = (dv << 16) >> 16; } const q = Math.trunc(n / dv), rm = n - q * dv; if ((mn === "div" && q > 0xffff) || (mn === "idiv" && (q > 32767 || q < -32768))) { this.print("\nDivide overflow\n"); this.halted = true; return false; } this.r[0] = q & 0xffff; this.r[2] = rm & 0xffff; }
      }
      else if (SHF.includes(mn)) {
        const cnt = (b.t === "r8" ? this.get8(1) : b.v) & 0x1f, m = size === 1 ? 0xff : 0xffff, bits = size * 8, sb = 1 << (bits - 1);
        let v = this.get(a, size);
        if (cnt) {
          for (let i = 0; i < cnt; i++) {
            if (mn === "shl" || mn === "sal") { F.cf = +!!(v & sb); v = (v << 1) & m; }
            else if (mn === "shr") { F.cf = v & 1; v >>= 1; }
            else if (mn === "sar") { F.cf = v & 1; v = (v >> 1) | (v & sb); }
            else if (mn === "rol") { F.cf = +!!(v & sb); v = ((v << 1) | F.cf) & m; }
            else if (mn === "ror") { F.cf = v & 1; v = (v >> 1) | (F.cf ? sb : 0); }
            else if (mn === "rcl") { const c = F.cf; F.cf = +!!(v & sb); v = ((v << 1) | c) & m; }
            else if (mn === "rcr") { const c = F.cf; F.cf = v & 1; v = (v >> 1) | (c ? sb : 0); }
          }
          if (["shl", "sal", "shr", "sar"].includes(mn)) { this.szp(v, size); F.af = 0; }
          const msb = +!!(v & sb);
          if (mn === "shl" || mn === "sal" || mn === "rol" || mn === "rcl") F.of = msb ^ F.cf;
          else if (mn === "shr") F.of = +!!(this.get(a, size) & sb);
          else if (mn === "sar") F.of = 0;
          else F.of = msb ^ +!!(v & (sb >> 1));
          this.set(a, v, size);
        }
      }
      else if (mn === "push") this.push(this.get(a, 2));
      else if (mn === "pop") this.set(a, this.pop(), 2);
      else if (mn === "pushf") this.push(this.flagsWord());
      else if (mn === "popf") this.setFlagsWord(this.pop());
      else if (mn === "call") { this.push(ipNext); jump = a.t === "addr" ? a.v : this.get(a, 2); }
      else if (mn === "ret") { jump = this.pop(); if (a) this.r[4] = (this.r[4] + a.v) & 0xffff; }
      else if (mn === "jmp") jump = a.t === "addr" ? a.v : this.get(a, 2);
      else if (JCCN.includes(mn)) { if (this.cond(JCCN.indexOf(mn))) jump = a.v; }
      else if (mn === "loop" || mn === "loopz" || mn === "loopnz") { this.r[1] = (this.r[1] - 1) & 0xffff; if (this.r[1] !== 0 && (mn === "loop" || (mn === "loopz" ? F.zf : !F.zf))) jump = a.v; }
      else if (mn === "jcxz") { if (this.r[1] === 0) jump = a.v; }
      else if (mn === "cbw") this.r[0] = (this.r[0] & 0x80) ? (this.r[0] | 0xff00) : (this.r[0] & 0xff);
      else if (mn === "cwd") this.r[2] = (this.r[0] & 0x8000) ? 0xffff : 0;
      else if (mn === "clc") F.cf = 0; else if (mn === "stc") F.cf = 1; else if (mn === "cmc") F.cf ^= 1;
      else if (mn === "cld") F.df = 0; else if (mn === "std") F.df = 1; else if (mn === "cli") F.if = 0; else if (mn === "sti") F.if = 1;
      else if (mn === "lahf") this.set8(4, this.flagsWord() & 0xff); else if (mn === "sahf") this.setFlagsWord((this.flagsWord() & 0xff00) | this.get8(4));
      else if (mn === "nop") {}
      else if (mn === "hlt") { this.halted = true; this.ip = ipNext; this.steps++; return false; }
      else if (mn === "int3") { this.ip = ipNext; this.steps++; if (this.int3Stops) { this.halted = true; this.stoppedAtInt3 = true; return false; } }
      else if (mn === "int") {
        const n = a.v;
        if (n === 0x21) { if (!this.dosInt()) return false; }
        else if (n === 0x20) this.halted = true;
        else if (n === 3) { this.halted = true; this.stoppedAtInt3 = true; }
        else this.print(`\n[INT ${hex(n, 2)}h is not simulated]\n`);
      }
      else if (mn === "out") { const port = a.t === "imm" ? a.v : this.r[2], v = this.get(b, b.size); this.ports[port] = v; this.portLog.push([this.steps, port, v]); if (this.onPort) this.onPort(port, v); }
      else if (mn === "in") { const port = b.t === "imm" ? b.v : this.r[2]; this.set(a, this.ports["in" + port] !== undefined ? this.ports["in" + port] : 0xff, a.size); }
      else if (["movsb", "movsw", "stosb", "stosw", "lodsb", "lodsw"].includes(mn)) {
        const sz = mn.endsWith("w") ? 2 : 1, dlt = F.df ? -sz : sz; let count = d.rep ? this.r[1] : 1;
        while (count-- > 0) {
          if (mn.startsWith("movs")) { const v = sz === 1 ? this.rb(this.s[d.seg !== null ? d.seg : 3], this.r[6]) : this.rw(this.s[d.seg !== null ? d.seg : 3], this.r[6]); if (sz === 1) this.wb(this.s[0], this.r[7], v); else this.ww(this.s[0], this.r[7], v); this.r[6] += dlt; this.r[7] += dlt; }
          else if (mn.startsWith("stos")) { if (sz === 1) this.wb(this.s[0], this.r[7], this.r[0]); else this.ww(this.s[0], this.r[7], this.r[0]); this.r[7] += dlt; }
          else { const v = sz === 1 ? this.rb(this.s[3], this.r[6]) : this.rw(this.s[3], this.r[6]); if (sz === 1) this.set8(0, v); else this.r[0] = v; this.r[6] += dlt; }
          if (d.rep) this.r[1]--;
        }
      }
      else if (mn === "xlat") this.set8(0, this.rb(this.s[3], (this.r[3] + (this.r[0] & 0xff)) & 0xffff));
      else if (mn === "aam") { const al = this.r[0] & 0xff; this.r[0] = (Math.floor(al / 10) << 8) | (al % 10); this.szp(this.r[0] & 0xff, 1); }
      else if (mn === "aad") { const v = ((this.r[0] >> 8) * 10 + (this.r[0] & 0xff)) & 0xff; this.r[0] = v; this.szp(v, 1); }
      else { this.print(`\n[instruction ${mn.toUpperCase()} at ${hex(cs, 4)}:${hex(this.ip, 4)} is not simulated]\n`); this.halted = true; return false; }
      this.ip = jump !== null ? jump : ipNext;
      this.steps++;
      return !this.halted;
    }
    run(maxSteps = 200000) { let n = 0; while (n++ < maxSteps && this.step()); return this; }
    regsLine() {
      const r = this.r, s = this.s, F = this.f;
      const fl = [F.of ? "OV" : "NV", F.df ? "DN" : "UP", F.if ? "EI" : "DI", F.sf ? "NG" : "PL", F.zf ? "ZR" : "NZ", F.af ? "AC" : "NA", F.pf ? "PE" : "PO", F.cf ? "CY" : "NC"].join(" ");
      return `AX=${hex(r[0], 4)}  BX=${hex(r[3], 4)}  CX=${hex(r[1], 4)}  DX=${hex(r[2], 4)}  SP=${hex(r[4], 4)}  BP=${hex(r[5], 4)}  SI=${hex(r[6], 4)}  DI=${hex(r[7], 4)}\nDS=${hex(s[3], 4)}  ES=${hex(s[0], 4)}  SS=${hex(s[2], 4)}  CS=${hex(s[1], 4)}  IP=${hex(this.ip, 4)}   ${fl}`;
    }
    unasm(seg, off) { const d = decode((s, o) => this.rb(s, o), seg, off); let bytes = ""; for (let i = 0; i < d.len; i++) bytes += hex(this.rb(seg, off + i), 2); return { d, bytes, text: insText(d), len: d.len }; }
  }

  // ---------- loading programs ----------
  const PSP = 0x0D62;
  // Load a MASM-style program the way DOS loads an .EXE: code, then data, then stack, each in its own segment.
  function loadProgram(source, opts = {}) {
    let pre = assemble(source, { mode: "masm" });
    const codeSeg = PSP + 0x10, codeParas = Math.ceil(Math.max(pre.codeSize, 1) / 16);
    const dataSeg = codeSeg + codeParas;
    const asm = assemble(source, { mode: "masm", dataSeg });
    const cpu = new CPU(opts);
    if (asm.errors.length) return { asm, cpu, errors: asm.errors };
    const stackParas = 0x10, dataParas = Math.ceil(Math.max(asm.dataSize, 1) / 16);
    const stackSeg = dataSeg + dataParas;
    for (const it of asm.items) { if (it.kind === "dir") continue; const seg = it.seg === "code" ? codeSeg : dataSeg; it.bytes.forEach((b, i) => cpu.wb(seg, it.addr + i, b)); }
    cpu.s[1] = codeSeg; cpu.s[3] = PSP; cpu.s[0] = PSP; cpu.s[2] = stackSeg; cpu.r[4] = 0x100; cpu.ip = asm.entry;
    cpu.codeSeg = codeSeg; cpu.dataSeg = dataSeg;
    if (opts.input !== undefined) cpu.input = Array.from(opts.input).map(c => c === "\n" ? 13 : c.charCodeAt(0));
    return { asm, cpu, errors: [] };
  }
  // Assemble DEBUG-style or kit-style lines (all numbers hex) at seg:off and write them to memory
  function assembleAt(cpu, seg, off, lines) {
    const src = lines.join("\n");
    const asm = assemble(src, { mode: "com", hex: true, org: off });
    for (const it of asm.items) it.bytes.forEach((b, i) => cpu.wb(seg, it.addr + i, b));
    return asm;
  }

  const api = { assemble, decode, insText, opText, CPU, loadProgram, assembleAt, hex, R8, R16, SR, PSP, parseNum };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.X86 = api;
})(typeof window !== "undefined" ? window : globalThis);
