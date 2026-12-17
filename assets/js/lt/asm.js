/* asm.js: 8086 assembler and simulator (DOS and BIOS screen, keyboard), shared helpers and the
   asm-sim stepper for the COAL labs. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  /* ===== 8086 core: assembler, decoder, CPU, DOS/BIOS services ===== */
  var X86 = (function () {
    var R16 = ["AX", "CX", "DX", "BX", "SP", "BP", "SI", "DI"], R8 = ["AL", "CL", "DL", "BL", "AH", "CH", "DH", "BH"], SR = ["ES", "CS", "SS", "DS"];
    var CF = 1, PF = 4, AF = 16, ZF = 64, SF = 128, TF = 256, IF = 512, DF = 1024, OF = 2048;
    var FLAGS = [["CF", CF], ["ZF", ZF], ["SF", SF], ["OF", OF], ["PF", PF], ["AF", AF], ["DF", DF], ["IF", IF]];
    var RMS = ["BX+SI", "BX+DI", "BP+SI", "BP+DI", "SI", "DI", "BP", "BX"];
    var CC = ["O", "NO", "B", "AE", "E", "NE", "BE", "A", "S", "NS", "P", "NP", "L", "GE", "LE", "G"];
    var JAL = { JO: 0, JNO: 1, JB: 2, JC: 2, JNAE: 2, JAE: 3, JNB: 3, JNC: 3, JE: 4, JZ: 4, JNE: 5, JNZ: 5, JBE: 6, JNA: 6, JA: 7, JNBE: 7, JS: 8, JNS: 9, JP: 10, JPE: 10, JNP: 11, JPO: 11, JL: 12, JNGE: 12, JGE: 13, JNL: 13, JLE: 14, JNG: 14, JG: 15, JNLE: 15 };
    var ALU = ["ADD", "OR", "ADC", "SBB", "AND", "SUB", "XOR", "CMP"];
    var SHF = ["ROL", "ROR", "RCL", "RCR", "SHL", "SHR", "SHL", "SAR"];
    var G3 = ["TEST", "TEST", "NOT", "NEG", "MUL", "IMUL", "DIV", "IDIV"];
    var SIMPLE = { NOP: 0x90, HLT: 0xF4, CLC: 0xF8, STC: 0xF9, CMC: 0xF5, CLD: 0xFC, STD: 0xFD, CLI: 0xFA, STI: 0xFB, CBW: 0x98, CWD: 0x99, PUSHF: 0x9C, POPF: 0x9D, SAHF: 0x9E, LAHF: 0x9F, XLAT: 0xD7, XLATB: 0xD7, MOVSB: 0xA4, MOVSW: 0xA5, CMPSB: 0xA6, CMPSW: 0xA7, STOSB: 0xAA, STOSW: 0xAB, LODSB: 0xAC, LODSW: 0xAD, SCASB: 0xAE, SCASW: 0xAF, INTO: 0xCE, IRET: 0xCF, RETF: 0xCB, DAA: 0x27, DAS: 0x2F, AAA: 0x37, AAS: 0x3F };
    var SIMPLE_R = {}; Object.keys(SIMPLE).forEach(function (k) { if (k !== "XLATB") SIMPLE_R[SIMPLE[k]] = k; });
    function hx(v, n) { v = (v >>> 0).toString(16).toUpperCase(); while (v.length < n) v = "0" + v; return v.slice(-n); }
    function par(v) { v &= 255; v ^= v >> 4; v ^= v >> 2; v ^= v >> 1; return !(v & 1); }
    function sx(v, w) { return w ? (v & 0x8000 ? v - 0x10000 : v) : (v & 0x80 ? v - 0x100 : v); }

    /* ---------- decoder: bytes -> instruction object ---------- */
    function decode(rd, cs, ip) {
      var p = 0, I = { seg: -1, rep: 0 }, b;
      function nb() { var v = rd(((cs << 4) + ((ip + p) & 0xFFFF)) & 0xFFFFF); p++; return v; }
      function nw() { var l = nb(); return l | (nb() << 8); }
      function s8(v) { return v & 0x80 ? v - 256 : v; }
      for (var guard = 0; guard < 6; guard++) {
        b = nb();
        if ((b & 0xE7) === 0x26) { I.seg = (b >> 3) & 3; continue; }
        if (b === 0xF2 || b === 0xF3) { I.rep = b; continue; }
        if (b === 0xF0) continue;
        break;
      }
      I.opc = b; I.op0 = p - 1;
      function mrm(w) {
        var m = nb(); I.mrm = p - 1; var mod = m >> 6, o;
        I.reg = (m >> 3) & 7;
        if (mod === 3) o = { k: "r", n: m & 7, w: w };
        else {
          o = { k: "m", rm: m & 7, mod: mod, w: w, seg: I.seg, disp: 0 };
          if (mod === 0 && o.rm === 6) { o.direct = 1; o.disp = nw(); I.dl = 2; }
          else if (mod === 1) { o.disp = s8(nb()); I.dl = 1; }
          else if (mod === 2) { o.disp = nw(); I.dl = 2; }
        }
        return o;
      }
      function imm(w) { I.il = w ? 2 : 1; return { k: "i", v: w ? nw() : nb(), w: w }; }
      function rel(n) { var d = n === 1 ? s8(nb()) : sx(nw(), 1); return { k: "j", t: (ip + p + d) & 0xFFFF }; }
      var w = b & 1, o;
      if (b < 0x40 && (b & 7) < 6) {
        I.op = ALU[b >> 3]; I.w = w;
        switch (b & 7) {
          case 0: case 1: o = mrm(w); I.a = o; I.b = { k: "r", n: I.reg, w: w }; break;
          case 2: case 3: o = mrm(w); I.a = { k: "r", n: I.reg, w: w }; I.b = o; break;
          default: I.a = { k: "r", n: 0, w: w }; I.b = imm(w);
        }
      } else if (b < 0x40 && (b & 6) === 6 && b !== 0x0F && (b & 0xE7) !== 0x26 && (b & 0xE7) !== 0x27) {
        I.op = b & 1 ? "POP" : "PUSH"; I.a = { k: "s", n: (b >> 3) & 3 }; I.w = 1;
      } else if (b >= 0x40 && b < 0x60) {
        I.op = ["INC", "DEC", "PUSH", "POP"][(b - 0x40) >> 3]; I.a = { k: "r", n: b & 7, w: 1 }; I.w = 1;
      } else if (b >= 0x70 && b < 0x80) { I.op = "J" + CC[b & 15]; I.cc = b & 15; I.a = rel(1); }
      else if (b >= 0x80 && b <= 0x83) {
        o = mrm(w); I.op = ALU[I.reg]; I.w = w; I.a = o;
        if (b === 0x83) { I.il = 1; var v = nb(); I.b = { k: "i", v: v & 0x80 ? v | 0xFF00 : v, w: 1 }; } else I.b = imm(b === 0x81 ? 1 : 0);
      } else if (b >= 0x84 && b <= 0x8B) {
        I.op = b < 0x86 ? "TEST" : b < 0x88 ? "XCHG" : "MOV"; I.w = w; o = mrm(w);
        if (b === 0x8A || b === 0x8B) { I.a = { k: "r", n: I.reg, w: w }; I.b = o; } else { I.a = o; I.b = { k: "r", n: I.reg, w: w }; }
      } else if (b === 0x8C || b === 0x8E) { o = mrm(1); I.op = "MOV"; I.w = 1; if (I.reg > 3) return bad(); var s = { k: "s", n: I.reg }; if (b === 0x8C) { I.a = o; I.b = s; } else { I.a = s; I.b = o; } }
      else if (b === 0x8D) { o = mrm(1); I.op = "LEA"; I.w = 1; I.a = { k: "r", n: I.reg, w: 1 }; I.b = o; if (o.k !== "m") return bad(); }
      else if (b === 0x8F) { o = mrm(1); I.op = "POP"; I.w = 1; I.a = o; }
      else if (b === 0x90) I.op = "NOP";
      else if (b > 0x90 && b < 0x98) { I.op = "XCHG"; I.w = 1; I.a = { k: "r", n: 0, w: 1 }; I.b = { k: "r", n: b & 7, w: 1 }; }
      else if (b >= 0xA0 && b <= 0xA3) {
        I.op = "MOV"; I.w = w; var m = { k: "m", rm: 6, mod: 0, direct: 1, disp: nw(), w: w, seg: I.seg }; I.dl = 2;
        if (b < 0xA2) { I.a = { k: "r", n: 0, w: w }; I.b = m; } else { I.a = m; I.b = { k: "r", n: 0, w: w }; }
      } else if (b === 0xA8 || b === 0xA9) { I.op = "TEST"; I.w = w; I.a = { k: "r", n: 0, w: w }; I.b = imm(w); }
      else if (b >= 0xB0 && b < 0xC0) { w = b >= 0xB8 ? 1 : 0; I.op = "MOV"; I.w = w; I.a = { k: "r", n: b & 7, w: w }; I.b = imm(w); }
      else if (b === 0xC2 || b === 0xCA) { I.op = b === 0xC2 ? "RET" : "RETF"; I.a = imm(1); }
      else if (b === 0xC3) I.op = "RET";
      else if (b === 0xC6 || b === 0xC7) { o = mrm(w); I.op = "MOV"; I.w = w; I.a = o; I.b = imm(w); }
      else if (b === 0xCC) { I.op = "INT"; I.a = { k: "i", v: 3 }; }
      else if (b === 0xCD) { I.op = "INT"; I.a = imm(0); }
      else if (b >= 0xD0 && b <= 0xD3) { o = mrm(w); I.op = SHF[I.reg]; I.w = w; I.a = o; I.b = b < 0xD2 ? { k: "one" } : { k: "r", n: 1, w: 0 }; }
      else if (b >= 0xE0 && b <= 0xE3) { I.op = ["LOOPNE", "LOOPE", "LOOP", "JCXZ"][b - 0xE0]; I.a = rel(1); }
      else if (b >= 0xE4 && b <= 0xE7) { I.w = w; var pt = { k: "p", v: nb() }, ac = { k: "r", n: 0, w: w }; if (b < 0xE6) { I.op = "IN"; I.a = ac; I.b = pt; } else { I.op = "OUT"; I.a = pt; I.b = ac; } }
      else if (b >= 0xEC && b <= 0xEF) { I.w = w; var dx = { k: "r", n: 2, w: 1 }, ac2 = { k: "r", n: 0, w: w }; if (b < 0xEE) { I.op = "IN"; I.a = ac2; I.b = dx; } else { I.op = "OUT"; I.a = dx; I.b = ac2; } }
      else if (b === 0xE8) { I.op = "CALL"; I.a = rel(2); }
      else if (b === 0xE9) { I.op = "JMP"; I.a = rel(2); }
      else if (b === 0xEB) { I.op = "JMP"; I.a = rel(1); I.short = 1; }
      else if (b === 0xF6 || b === 0xF7) { o = mrm(w); I.op = G3[I.reg]; I.w = w; I.a = o; if (I.reg < 2) I.b = imm(w); }
      else if (b === 0xFE) { o = mrm(0); if (I.reg > 1) return bad(); I.op = I.reg ? "DEC" : "INC"; I.w = 0; I.a = o; }
      else if (b === 0xFF) { o = mrm(1); var g = ["INC", "DEC", "CALL", "", "JMP", "", "PUSH", ""][I.reg]; if (!g) return bad(); I.op = g; I.w = 1; I.a = o; I.ind = 1; }
      else if (b === 0xD4 || b === 0xD5) { I.op = b === 0xD4 ? "AAM" : "AAD"; I.a = imm(0); if (I.a.v === 10) I.a = null; else I.base = I.a.v; }
      else if (SIMPLE_R[b]) { I.op = SIMPLE_R[b]; }
      else return bad();
      I.len = p;
      return I;
      function bad() { I.op = "DB"; I.bad = 1; I.len = I.op0 + 1; I.a = { k: "i", v: b }; return I; }
    }

    function memText(o) {
      var s = o.direct ? hx(o.disp, 4) : RMS[o.rm] + (o.disp ? (o.disp < 0 ? "-" + hx(-o.disp, o.mod === 1 ? 2 : 4) : "+" + hx(o.disp, o.mod === 1 ? 2 : 4)) : "");
      return (o.seg >= 0 ? SR[o.seg] + ":" : "") + "[" + s + "]";
    }
    function opText(o, I, other) {
      switch (o.k) {
        case "r": return o.w ? R16[o.n] : R8[o.n];
        case "s": return SR[o.n];
        case "m": return ((!other || other.k === "i" || other.k === "one" || (other.k === "r" && other.n === 1 && other.w === 0 && /^(RO|RC|SH|SA)/.test(I.op))) && I.op !== "LEA" ? (o.w ? "WORD PTR " : "BYTE PTR ") : "") + memText(o);
        case "i": return hx(o.v, o.w ? 4 : 2);
        case "j": return hx(o.t, 4);
        case "p": return hx(o.v, 2);
        case "one": return "1";
      }
      return "?";
    }
    function disasm(I) {
      if (I.bad) return "DB " + hx(I.a.v, 2);
      var s = (I.rep ? (I.rep === 0xF3 ? (/CMPS|SCAS/.test(I.op) ? "REPE " : "REP ") : "REPNE ") : "") + I.op;
      if (I.op === "INT") return "INT " + hx(I.a.v, 2);
      if (I.a) s += " " + opText(I.a, I, I.b);
      if (I.b) s += "," + opText(I.b, I, I.a);
      return s;
    }

    /* ---------- screen (80 x 25 text mode) ---------- */
    var CP = "\u263A\u263B\u2665\u2666\u2663\u2660\u2022\u25D8\u25CB\u25D9\u2642\u2640\u266A\u266B\u263C\u25BA\u25C4\u2195\u203C\u00B6\u00A7\u25AC\u21A8\u2191\u2193\u2192\u2190\u221F\u2194\u25B2\u25BC";
    var CPH = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00A0";
    function glyph(c) { return c === 0 ? " " : c < 32 ? CP[c - 1] : c === 127 ? "⌂" : c < 128 ? String.fromCharCode(c) : CPH[c - 128]; }
    function Screen() { this.ch = new Uint8Array(2000); this.at = new Uint8Array(2000); this.clear(7); }
    Screen.prototype = {
      clear: function (a) { this.ch.fill(32); this.at.fill(a == null ? 7 : a); this.r = 0; this.c = 0; },
      put: function (code, attr, keepAttr) { var i = this.r * 80 + this.c; this.ch[i] = code; if (!keepAttr) this.at[i] = attr; },
      scroll: function (n, t, l, b, rt, attr, down) {
        t = Math.min(t, 24); b = Math.min(b, 24); l = Math.min(l, 79); rt = Math.min(rt, 79);
        if (t > b || l > rt) return;
        var h = b - t + 1; if (!n || n > h) n = h;
        for (var k = 0; k < h; k++) {
          var row = down ? b - k : t + k, src = down ? row - n : row + n;
          for (var c = l; c <= rt; c++) {
            var i = row * 80 + c;
            if (down ? src >= t : src <= b) { this.ch[i] = this.ch[src * 80 + c]; this.at[i] = this.at[src * 80 + c]; } else { this.ch[i] = 32; this.at[i] = attr; }
          }
        }
      },
      tty: function (code) {
        if (code === 13) this.c = 0;
        else if (code === 10) this.r++;
        else if (code === 8) { if (this.c > 0) this.c--; }
        else if (code === 7) { /* bell */ }
        else { this.put(code, 7, true); this.c++; if (this.c >= 80) { this.c = 0; this.r++; } }
        if (this.r > 24) { this.scroll(1, 0, 0, 24, 79, 7); this.r = 24; }
      },
      snap: function () { return { ch: this.ch.slice(), at: this.at.slice(), r: this.r, c: this.c }; },
      load: function (s) { this.ch.set(s.ch); this.at.set(s.at); this.r = s.r; this.c = s.c; },
      lines: function () { var out = []; for (var r = 0; r < 25; r++) { var s = ""; for (var c = 0; c < 80; c++) s += glyph(this.ch[r * 80 + c]); out.push(s.replace(/[\s\u00A0]+$/, "")); } return out; },
      used: function () { var n = this.r + 1; for (var r = 24; r >= n; r--) { for (var c = 0; c < 80; c++) if (this.ch[r * 80 + c] !== 32 && this.ch[r * 80 + c] !== 0) return r + 1; } return n; }
    };

    /* ---------- CPU ---------- */
    function CPU() { this.mem = new Uint8Array(0x100000); this.reset(); }
    CPU.prototype = {
      reset: function () { this.r = [0, 0, 0, 0, 0, 0, 0, 0]; this.s = [0, 0, 0, 0]; this.ip = 0; this.f = 0; this.log = null; },
      rb: function (a) { return this.mem[a & 0xFFFFF]; },
      wb: function (a, v) { a &= 0xFFFFF; if (this.log) this.log.push(a, this.mem[a]); this.mem[a] = v & 255; if (this.onwrite) this.onwrite(a); },
      lin: function (seg, off) { return ((seg << 4) + (off & 0xFFFF)) & 0xFFFFF; },
      rd: function (seg, off, w) { var v = this.rb(this.lin(seg, off)); return w ? v | (this.rb(this.lin(seg, off + 1)) << 8) : v; },
      wr: function (seg, off, v, w) { this.wb(this.lin(seg, off), v); if (w) this.wb(this.lin(seg, off + 1), v >> 8); },
      g8: function (n) { return n < 4 ? this.r[n] & 255 : this.r[n - 4] >> 8; },
      s8: function (n, v) { v &= 255; if (n < 4) this.r[n] = (this.r[n] & 0xFF00) | v; else this.r[n - 4] = (this.r[n - 4] & 255) | (v << 8); },
      flag: function (m) { return (this.f & m) ? 1 : 0; },
      setf: function (m, on) { if (on) this.f |= m; else this.f &= ~m; },
      ea: function (o) {
        if (o.direct) return o.disp & 0xFFFF;
        var r = this.r, v = [r[3] + r[6], r[3] + r[7], r[5] + r[6], r[5] + r[7], r[6], r[7], r[5], r[3]][o.rm];
        return (v + o.disp) & 0xFFFF;
      },
      segOf: function (o) { return o.seg >= 0 ? o.seg : (!o.direct && (o.rm === 2 || o.rm === 3 || o.rm === 6)) ? 2 : 3; },
      get: function (o) {
        switch (o.k) {
          case "r": return o.w ? this.r[o.n] : this.g8(o.n);
          case "s": return this.s[o.n];
          case "m": return this.rd(this.s[this.segOf(o)], this.ea(o), o.w);
          case "i": return o.v;
          case "one": return 1;
        }
      },
      set: function (o, v) {
        switch (o.k) {
          case "r": if (o.w) this.r[o.n] = v & 0xFFFF; else this.s8(o.n, v); break;
          case "s": this.s[o.n] = v & 0xFFFF; break;
          case "m": this.wr(this.s[this.segOf(o)], this.ea(o), v, o.w); break;
        }
      },
      push: function (v) { this.r[4] = (this.r[4] - 2) & 0xFFFF; this.wr(this.s[2], this.r[4], v, 1); },
      pop: function () { var v = this.rd(this.s[2], this.r[4], 1); this.r[4] = (this.r[4] + 2) & 0xFFFF; return v; },
      szp: function (v, w) { v &= w ? 0xFFFF : 0xFF; this.setf(ZF, v === 0); this.setf(SF, v & (w ? 0x8000 : 0x80)); this.setf(PF, par(v)); },
      add: function (a, b, c, w) {
        var m = w ? 0xFFFF : 0xFF, sb = w ? 0x8000 : 0x80, r = a + b + c;
        this.setf(CF, r > m); r &= m; this.setf(OF, (a ^ r) & (b ^ r) & sb); this.setf(AF, (a ^ b ^ r) & 16); this.szp(r, w); return r;
      },
      sub: function (a, b, c, w) {
        var m = w ? 0xFFFF : 0xFF, sb = w ? 0x8000 : 0x80, r = a - b - c;
        this.setf(CF, r < 0); r &= m; this.setf(OF, (a ^ b) & (a ^ r) & sb); this.setf(AF, (a ^ b ^ r) & 16); this.szp(r, w); return r;
      },
      logic: function (r, w) { this.setf(CF, 0); this.setf(OF, 0); this.setf(AF, 0); this.szp(r, w); return r; },
      alu: function (k, a, b, w) {
        switch (k) {
          case 0: return this.add(a, b, 0, w);
          case 1: return this.logic(a | b, w);
          case 2: return this.add(a, b, this.flag(CF), w);
          case 3: return this.sub(a, b, this.flag(CF), w);
          case 4: return this.logic(a & b, w);
          case 5: case 7: return this.sub(a, b, 0, w);
          case 6: return this.logic(a ^ b, w);
        }
      },
      shift: function (op, v, n, w) {
        var m = w ? 0xFFFF : 0xFF, sb = w ? 0x8000 : 0x80, c = this.flag(CF), of = this.flag(OF), i, o0 = v;
        if (!n) return v;
        for (i = 0; i < n; i++) {
          o0 = v;
          switch (op) {
            case "ROL": c = v & sb ? 1 : 0; v = ((v << 1) | c) & m; break;
            case "ROR": c = v & 1; v = (v >> 1) | (c ? sb : 0); break;
            case "RCL": var t = v & sb ? 1 : 0; v = ((v << 1) | c) & m; c = t; break;
            case "RCR": var t2 = v & 1; v = (v >> 1) | (c ? sb : 0); c = t2; break;
            case "SHL": c = v & sb ? 1 : 0; v = (v << 1) & m; break;
            case "SHR": c = v & 1; v = v >> 1; break;
            case "SAR": c = v & 1; v = (v >> 1) | (v & sb); break;
          }
        }
        this.setf(CF, c);
        var msb = v & sb ? 1 : 0, nxt = v & (sb >> 1) ? 1 : 0;
        if (op === "ROL" || op === "RCL" || op === "SHL") of = msb ^ c;
        else if (op === "ROR" || op === "RCR") of = msb ^ nxt;
        else if (op === "SHR") of = o0 & sb ? 1 : 0;
        else of = 0;
        this.setf(OF, of);
        if (op[0] === "S") this.szp(v, w);
        return v;
      },
      cond: function (cc) {
        var f = this, c = f.flag(CF), z = f.flag(ZF), s = f.flag(SF), o = f.flag(OF), p = f.flag(PF), r;
        switch (cc >> 1) { case 0: r = o; break; case 1: r = c; break; case 2: r = z; break; case 3: r = c | z; break; case 4: r = s; break; case 5: r = p; break; case 6: r = s ^ o; break; case 7: r = z | (s ^ o); break; }
        return (cc & 1) ? !r : !!r;
      },
      fetch: function () { var me = this; return decode(function (a) { return me.mem[a]; }, this.s[1], this.ip); },
      /* run one instruction; returns null, or {stop: text} / {wait: text} / {err: text} */
      step: function () {
        var I = this.fetch(), at = this.ip;
        this.last = I;
        if (I.bad) return { err: "Unknown machine code " + hx(I.a.v, 2) + " at " + hx(this.s[1], 4) + ":" + hx(at, 4) + "." };
        this.ip = (this.ip + I.len) & 0xFFFF;
        var res = this.exec(I);
        if (res && res.wait) this.ip = at;
        return res || null;
      },
      exec: function (I) {
        var a = I.a, b = I.b, w = I.w, v, k, r = this.r, op = I.op;
        if ((k = ALU.indexOf(op)) >= 0) { v = this.alu(k, this.get(a), this.get(b) & (w ? 0xFFFF : 0xFF), w); if (k !== 7) this.set(a, v); return; }
        if (op[0] === "J" && I.cc != null) { if (this.cond(I.cc)) this.ip = a.t; return; }
        switch (op) {
          case "MOV": this.set(a, this.get(b)); return;
          case "XCHG": v = this.get(a); this.set(a, this.get(b)); this.set(b, v); return;
          case "LEA": this.set(a, this.ea(b)); return;
          case "TEST": this.logic(this.get(a) & this.get(b), w); return;
          case "INC": case "DEC": var cf = this.flag(CF); v = op === "INC" ? this.add(this.get(a), 1, 0, w) : this.sub(this.get(a), 1, 0, w); this.setf(CF, cf); this.set(a, v); return;
          case "NOT": this.set(a, ~this.get(a)); return;
          case "NEG": this.set(a, this.sub(0, this.get(a), 0, w)); return;
          case "PUSH": v = this.get(a); if (a.k === "r" && a.n === 4) v = (v - 2) & 0xFFFF; this.push(v); return;
          case "POP": v = this.pop(); this.set(a, v); return;
          case "PUSHF": this.push(this.f | 0xF002); return;
          case "POPF": this.f = this.pop() & 0x0FD5; return;
          case "LAHF": this.s8(4, this.f & 0xD5); return;
          case "SAHF": this.f = (this.f & 0xFF00) | (this.g8(4) & 0xD5); return;
          case "CBW": r[0] = sx(r[0] & 255, 0) & 0xFFFF; return;
          case "CWD": r[2] = r[0] & 0x8000 ? 0xFFFF : 0; return;
          case "CLC": this.setf(CF, 0); return;
          case "STC": this.setf(CF, 1); return;
          case "CMC": this.setf(CF, !this.flag(CF)); return;
          case "CLD": this.setf(DF, 0); return;
          case "STD": this.setf(DF, 1); return;
          case "CLI": this.setf(IF, 0); return;
          case "STI": this.setf(IF, 1); return;
          case "NOP": return;
          case "HLT": return { stop: "HLT: the processor stopped." };
          case "ROL": case "ROR": case "RCL": case "RCR": case "SHL": case "SHR": case "SAR":
            this.set(a, this.shift(op, this.get(a), b.k === "one" ? 1 : this.g8(1), w)); return;
          case "MUL": case "IMUL":
            if (!w) {
              v = op === "MUL" ? (r[0] & 255) * this.get(a) : sx(r[0] & 255, 0) * sx(this.get(a), 0);
              r[0] = v & 0xFFFF;
              k = op === "MUL" ? (r[0] >> 8) !== 0 : sx(r[0] & 255, 0) !== sx(r[0], 1);
            } else {
              v = op === "MUL" ? r[0] * this.get(a) : sx(r[0], 1) * sx(this.get(a), 1);
              var lo = ((v % 65536) + 65536) % 65536, hi = Math.floor((v - lo) / 65536);
              r[0] = lo; r[2] = hi & 0xFFFF;
              k = op === "MUL" ? r[2] !== 0 : sx(lo, 1) !== v;
            }
            this.setf(CF, k); this.setf(OF, k); return;
          case "DIV": case "IDIV":
            var d = this.get(a), n, q, rem;
            if (op === "DIV") { n = w ? r[2] * 65536 + r[0] : r[0]; if (!d) return this.de(0); q = Math.floor(n / d); rem = n % d; if (q > (w ? 0xFFFF : 0xFF)) return this.de(1); }
            else {
              d = sx(d, w); n = w ? ((r[2] << 16) | r[0]) : sx(r[0], 1);
              if (!d) return this.de(0);
              q = Math.trunc(n / d); rem = n - q * d;
              if (q > (w ? 32767 : 127) || q < (w ? -32767 : -127)) return this.de(1);
            }
            if (w) { r[0] = q & 0xFFFF; r[2] = rem & 0xFFFF; } else { r[0] = ((rem & 255) << 8) | (q & 255); }
            return;
          case "CALL": v = I.ind ? this.get(a) : a.t; this.push(this.ip); this.ip = v; return;
          case "JMP": this.ip = I.ind ? this.get(a) : a.t; return;
          case "RET": this.ip = this.pop(); if (a) r[4] = (r[4] + a.v) & 0xFFFF; return;
          case "RETF": this.ip = this.pop(); this.s[1] = this.pop(); if (a) r[4] = (r[4] + a.v) & 0xFFFF; return;
          case "LOOP": case "LOOPE": case "LOOPNE":
            r[1] = (r[1] - 1) & 0xFFFF;
            if (r[1] && (op === "LOOP" || (op === "LOOPE") === !!this.flag(ZF))) this.ip = a.t; return;
          case "JCXZ": if (!r[1]) this.ip = a.t; return;
          case "INT": return this.intr(a.v);
          case "INTO": if (this.flag(OF)) return this.intr(4); return;
          case "IRET": this.ip = this.pop(); this.s[1] = this.pop(); this.f = this.pop() & 0x0FD5; return;
          case "IN": v = this.io ? this.io.inp(b.k === "p" ? b.v : r[2]) : 0xFF; this.set(a, w ? v | (v << 8) : v); return;
          case "OUT": if (this.io) this.io.out(a.k === "p" ? a.v : r[2], this.get(b) & 255); return;
          case "AAM": case "AAD":
            k = I.a ? I.a.v : 10;
            if (op === "AAM") { if (!k) return this.de(0); v = r[0] & 255; r[0] = (Math.floor(v / k) << 8) | (v % k); }
            else { r[0] = ((r[0] >> 8) * k + (r[0] & 255)) & 255; }
            this.szp(r[0] & 255, 0); return;
          case "AAA": case "AAS":
            if ((r[0] & 15) > 9 || this.flag(AF)) { r[0] = op === "AAA" ? (r[0] + 0x106) & 0xFFFF : (r[0] - 0x106) & 0xFFFF; this.setf(AF, 1); this.setf(CF, 1); } else { this.setf(AF, 0); this.setf(CF, 0); }
            r[0] &= 0xFF0F; return;
          case "DAA": case "DAS":
            var al0 = r[0] & 255, cf0 = this.flag(CF), al = al0, sg = op === "DAA" ? 1 : -1;
            if ((al & 15) > 9 || this.flag(AF)) { al = al + 6 * sg; this.setf(AF, 1); } else this.setf(AF, 0);
            if (al0 > 0x99 || cf0) { al = al + 0x60 * sg; this.setf(CF, 1); } else this.setf(CF, 0);
            this.s8(0, al); this.szp(al & 255, 0); return;
          case "XLAT": this.s8(0, this.rd(this.s[I.seg >= 0 ? I.seg : 3], r[3] + (r[0] & 255), 0)); return;
        }
        if (/^(MOVS|CMPS|STOS|LODS|SCAS)/.test(op)) return this.str(I);
        return { err: op + " is not simulated here." };
      },
      de: function (ovf) { return { de: 1, err: ovf ? "Divide overflow: the quotient does not fit in the result register (INT 0). DOS would stop the program here." : "Divide by zero (INT 0). DOS prints \"Divide overflow\" and stops the program." }; },
      str1: function (op, w) {
        var r = this.r, d = this.flag(DF) ? -(w + 1) : w + 1, sseg = this.s[3], v;
        if (this.curSeg >= 0) sseg = this.s[this.curSeg];
        switch (op) {
          case "MOVS": this.wr(this.s[0], r[7], this.rd(sseg, r[6], w), w); r[6] = (r[6] + d) & 0xFFFF; r[7] = (r[7] + d) & 0xFFFF; break;
          case "STOS": this.wr(this.s[0], r[7], r[0], w); r[7] = (r[7] + d) & 0xFFFF; break;
          case "LODS": v = this.rd(sseg, r[6], w); if (w) r[0] = v; else this.s8(0, v); r[6] = (r[6] + d) & 0xFFFF; break;
          case "CMPS": this.sub(this.rd(sseg, r[6], w), this.rd(this.s[0], r[7], w), 0, w); r[6] = (r[6] + d) & 0xFFFF; r[7] = (r[7] + d) & 0xFFFF; break;
          case "SCAS": this.sub(w ? r[0] : r[0] & 255, this.rd(this.s[0], r[7], w), 0, w); r[7] = (r[7] + d) & 0xFFFF; break;
        }
      },
      str: function (I) {
        var op = I.op.slice(0, 4), w = I.op[4] === "W" ? 1 : 0, r = this.r, n = 0;
        this.curSeg = I.seg;
        if (!I.rep) { this.str1(op, w); return; }
        while (r[1] && n++ < 70000) {
          this.str1(op, w); r[1] = (r[1] - 1) & 0xFFFF;
          if ((op === "CMPS" || op === "SCAS") && (I.rep === 0xF3) !== !!this.flag(ZF)) break;
        }
      },
      intr: function (n) {
        var h = this.onint ? this.onint(n, this) : undefined;
        if (h === undefined) return { err: "INT " + hx(n, 2) + "h is not simulated here." };
        return h || undefined;
      }
    };

    /* ---------- assembler ---------- */
    var KW_DATA = { DB: 1, DW: 2, DD: 4 };
    function AsmError(msg) { this.msg = msg; }
    function fail(msg) { throw new AsmError(msg); }
    function splitTop(s, ch) { // split at top-level commas (outside quotes and brackets)
      var out = [], cur = "", q = "", d = 0;
      for (var i = 0; i < s.length; i++) {
        var c = s[i];
        if (q) { cur += c; if (c === q) q = ""; continue; }
        if (c === "'" || c === '"') { q = c; cur += c; continue; }
        if (c === "(" || c === "[") d++; if (c === ")" || c === "]") d--;
        if (c === ch && d === 0) { out.push(cur.trim()); cur = ""; continue; }
        cur += c;
      }
      if (cur.trim() !== "" || out.length) out.push(cur.trim());
      return out;
    }
    function stripComment(s) { var q = ""; for (var i = 0; i < s.length; i++) { var c = s[i]; if (q) { if (c === q) q = ""; } else if (c === "'" || c === '"') q = c; else if (c === ";") return s.slice(0, i); } return s; }
    function tokenize(s) {
      var t = [], m, re = /\s*(?:('(?:[^']|'')*'|"(?:[^"]|"")*")|([A-Za-z_@?$.][\w@?$.]*)|(\d[\w]*)|(\S))/y;
      re.lastIndex = 0;
      while (re.lastIndex < s.length) {
        var at = re.lastIndex; m = re.exec(s);
        if (!m) break;
        if (m[1]) t.push({ s: m[1].slice(1, -1), k: "str" });
        else if (m[2]) t.push({ s: m[2], u: m[2].toUpperCase(), k: "id" });
        else if (m[3]) t.push({ s: m[3], k: "num" });
        else if (m[4]) t.push({ s: m[4], k: "p" });
        if (re.lastIndex === at) break;
      }
      return t;
    }
    function parseNum(s, hexMode) {
      var u = s.toUpperCase(), m;
      if ((m = /^0X([0-9A-F]+)$/.exec(u))) return parseInt(m[1], 16);
      if (!hexMode && (m = /^0B([01]+)$/.exec(u))) fail(s + " is C notation. In assembly write the binary number with b at the end: " + m[1] + "b.");
      if ((m = /^([0-9A-F]+)H$/.exec(u))) return parseInt(m[1], 16);
      if (hexMode && /^[0-9A-F]+$/.test(u)) return parseInt(u, 16);
      if ((m = /^([01]+)[BY]$/.exec(u))) return parseInt(m[1], 2);
      if ((m = /^([0-7]+)[OQ]$/.exec(u))) return parseInt(m[1], 8);
      if ((m = /^(\d+)D?$/.exec(u))) return parseInt(m[1], 10);
      if (/^\d[0-9A-F]*$/.test(u)) fail("The number " + s + " has hex digits: add h at the end (" + s + "h).");
      fail("I cannot read the number " + s + ".");
    }

    function assemble(src, opt) {
      opt = opt || {};
      var hexMode = !!opt.hex, errors = [], warnings = [];
      /* 1. lines, comments and macros */
      var raw = String(src).replace(/\r/g, "").split("\n"), lines = [], macros = {}, mc = 0;
      (function expand(list, depth) {
        for (var i = 0; i < list.length; i++) {
          var L = list[i], text = stripComment(L.t).trim();
          if (!text) continue;
          var m = /^([A-Za-z_@?$][\w@?$]*)\s+MACRO\b(.*)$/i.exec(text);
          if (m) {
            var body = [], j = i + 1;
            for (; j < list.length; j++) { if (/^\s*ENDM\b/i.test(stripComment(list[j].t))) break; body.push(list[j]); }
            if (j >= list.length) errors.push({ line: L.n, msg: "MACRO " + m[1] + " has no ENDM." });
            macros[m[1].toUpperCase()] = { params: m[2].split(",").map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean), body: body };
            i = j; continue;
          }
          var first = /^([A-Za-z_@?$][\w@?$]*)(.*)$/.exec(text), mac = first && macros[first[1].toUpperCase()];
          if (mac && depth < 8) {
            var args = first[2].trim() ? splitTop(first[2].trim(), ",") : [], locals = {}, id = ++mc;
            var bodyx = mac.body.map(function (B) {
              var t = stripComment(B.t);
              var lm = /^\s*LOCAL\s+(.*)$/i.exec(t);
              if (lm) { lm[1].split(",").forEach(function (x) { locals[x.trim().toUpperCase()] = "??" + x.trim() + id; }); return null; }
              t = t.replace(/[A-Za-z_@?$][\w@?$]*/g, function (wd) { var k = mac.params.indexOf(wd.toUpperCase()); if (k >= 0) return args[k] != null ? args[k] : ""; return locals[wd.toUpperCase()] || wd; });
              return { t: t, n: L.n };
            }).filter(Boolean);
            expand(bodyx, depth + 1); continue;
          }
          if (/^ENDM\b/i.test(text)) continue;
          lines.push({ t: text, n: L.n });
        }
      })(raw.map(function (t, i) { return { t: t, n: i + 1 }; }), 0);

      /* 2. parse statements */
      var exe = lines.some(function (L) { return /^\.(CODE|DATA)\b/i.test(L.t) || /^\w+\s+SEGMENT\b/i.test(L.t); });
      var stmts = [];
      lines.forEach(function (L) {
        try {
          var t = L.t, st = { n: L.n, src: t }, m;
          m = /^([A-Za-z_@?$][\w@?$]*)\s*:(?!\s*\[)(.*)$/.exec(t);
          if (m && !/^(ES|CS|SS|DS)$/i.test(m[1])) { stmts.push({ n: L.n, kind: "label", name: m[1].toUpperCase(), src: t }); t = m[2].trim(); if (!t) return; }
          if (/^\./.test(t)) { m = /^\.(\w+\??)\s*(.*)$/.exec(t); if (!m) fail("I cannot read this line."); st.kind = "dot"; st.d = m[1].toUpperCase(); st.arg = m[2]; stmts.push(st); return; }
          m = /^([A-Za-z_@?$][\w@?$]*)\s+(DB|DW|DD|EQU|PROC|ENDP|SEGMENT|ENDS|LABEL)\b\s*(.*)$/i.exec(t) || /^([A-Za-z_@?$][\w@?$]*)\s*(=)\s*(.*)$/.exec(t);
          if (m) { st.kind = m[2].toUpperCase(); st.name = m[1].toUpperCase(); st.arg = m[3].trim(); stmts.push(st); return; }
          m = /^(DB|DW|DD)\b\s*(.*)$/i.exec(t);
          if (m) { st.kind = m[1].toUpperCase(); st.arg = m[2]; stmts.push(st); return; }
          m = /^([A-Za-z]+)\b\s*(.*)$/.exec(t);
          if (!m) fail("I cannot read this line.");
          var mn = m[1].toUpperCase(), rest = m[2].trim();
          if (/^(ORG|END|ASSUME|TITLE|PAGE|EVEN|ALIGN|INCLUDE|PUBLIC|EXTRN|NAME|SUBTTL)$/.test(mn)) { st.kind = "dir"; st.d = mn; st.arg = rest; stmts.push(st); return; }
          var pre = 0;
          if (/^(REP|REPE|REPZ|REPNE|REPNZ|LOCK)$/.test(mn)) {
            pre = /^(REPNE|REPNZ)$/.test(mn) ? 0xF2 : mn === "LOCK" ? 0xF0 : 0xF3;
            m = /^([A-Za-z]+)\b\s*(.*)$/.exec(rest); if (!m) fail(mn + " must be followed by a string instruction on the same line.");
            mn = m[1].toUpperCase(); rest = m[2].trim();
          }
          st.kind = "ins"; st.mn = mn; st.pre = pre; st.ops = rest ? splitTop(rest, ",") : [];
          stmts.push(st);
        } catch (e) { if (e instanceof AsmError) errors.push({ line: L.n, msg: e.msg }); else throw e; }
      });

      /* 3. passes */
      var syms = {}, segs, segList, cur, stackSize = 0, entry = null, isCom = !exe, lastPass = false, changed;
      var base = opt.base != null ? opt.base : 0x0700, listing;
      function newSeg(name) { if (!segs[name]) { segs[name] = { name: name, lc: 0, size: 0, para: syms["@" + name] ? syms["@" + name].v : null, bytes: [] }; segList.push(segs[name]); } return segs[name]; }
      function defSym(name, v, type, kind) {
        var old = syms[name];
        if (old && old.pass === pass && kind !== "seg") fail(name + " is defined twice.");
        if (/^(AX|BX|CX|DX|SI|DI|BP|SP|AL|AH|BL|BH|CL|CH|DL|DH|CS|DS|ES|SS)$/.test(name)) fail(name + " is a register name and cannot be a label.");
        if (old && old.v !== v) changed = true;
        syms[name] = { v: v, type: type, kind: kind, seg: cur ? cur.name : "", pass: pass };
      }
      // expression evaluator: returns {v, regs:[], vars:[], code:bool, unk:bool}
      function evalExpr(toks) {
        var i = 0;
        function peek() { return toks[i]; }
        function isP(c) { return toks[i] && toks[i].k === "p" && toks[i].s === c; }
        function prim() {
          var t = toks[i++];
          if (!t) fail("An expression is missing.");
          if (t.k === "p" && t.s === "(") { var v = add(); if (!isP(")")) fail("A ) is missing."); i++; return v; }
          if (t.k === "p" && t.s === "[") { var v2 = add(); if (!isP("]")) fail("A ] is missing."); i++; v2.mem = true; return v2; }
          if (t.k === "p" && t.s === "-") { var u = prim(); if (u.regs.length) fail("A register cannot be negative."); u.v = -u.v; return u; }
          if (t.k === "p" && t.s === "+") return prim();
          if (t.k === "num") return { v: parseNum(t.s, hexMode), regs: [], vars: [] };
          if (t.k === "str") { if (t.s.length > 2 || !t.s.length) fail("Use a single character in quotes here."); var c = t.s.length === 1 ? t.s.charCodeAt(0) : (t.s.charCodeAt(0) << 8) | t.s.charCodeAt(1); return { v: c, regs: [], vars: [] }; }
          if (t.k === "id") {
            var u2 = t.u;
            if (/^(BX|BP|SI|DI)$/.test(u2)) return { v: 0, regs: [u2], vars: [] };
            if (/^(AX|CX|DX|SP|AL|AH|BL|BH|CL|CH|DL|DH)$/.test(u2)) return { v: 0, regs: [u2], vars: [], badreg: true };
            if (u2 === "OFFSET") { var o = prim(); return { v: o.v, regs: [], vars: [], unk: o.unk }; }
            if (u2 === "SEG") { var o2 = prim(); var sg = o2.vars[0] || o2.code; var ss2 = sg && syms["@" + sg.seg]; return { v: ss2 ? ss2.v : 0, regs: [], vars: [], unk: !ss2 }; }
            if (u2 === "$") return { v: cur ? cur.lc : 0, regs: [], vars: [] };
            if (u2 === "@DATA") { var d = syms["@_DATA"]; if (!d) fail("@DATA is used but there is no .DATA section."); return { v: d.v, regs: [], vars: [], unk: d.v == null }; }
            if (u2 === "@CODE") { var dc = syms["@_TEXT"]; return { v: dc ? dc.v : 0, regs: [], vars: [], unk: !dc || dc.v == null }; }
            var s = syms[u2];
            if (!s) { if (hexMode && /^[0-9A-F]+$/.test(u2)) return { v: parseInt(u2, 16), regs: [], vars: [] }; if (lastPass) fail("Unknown name " + t.s + "."); return { v: 0, regs: [], vars: [], unk: true }; }
            if (s.kind === "seg") return { v: s.v || 0, regs: [], vars: [], unk: s.v == null };
            if (s.kind === "const") return { v: s.v, regs: [], vars: [] };
            if (s.kind === "var") return { v: s.v, regs: [], vars: [s], sym: true };
            return { v: s.v, regs: [], vars: [], code: s, sym: true };
          }
          fail("Unexpected " + t.s + ".");
        }
        function mul() {
          var a = prim();
          while (isP("*") || isP("/") || (peek() && peek().u === "MOD")) {
            var o = toks[i++].s.toUpperCase(), b = prim();
            if (a.regs.length || b.regs.length) fail("Registers cannot be multiplied on the 8086.");
            a = { v: o === "*" ? a.v * b.v : b.v ? (o === "/" ? Math.trunc(a.v / b.v) : a.v % b.v) : 0, regs: [], vars: a.vars.concat(b.vars), unk: a.unk || b.unk };
          }
          return a;
        }
        function add() {
          var a = mul();
          for (;;) {
            if (isP("+") || isP("-") || isP("[")) {
              var o = toks[i].s; if (o !== "[") i++;
              var b = mul();
              if (o === "-") { if (b.regs.length) fail("A register cannot be subtracted."); b.v = -b.v; if (b.vars.length || b.code) { b.vars = []; b.code = null; b.sym = false; a = { v: a.v, regs: a.regs, vars: [], unk: a.unk, mem: a.mem, badreg: a.badreg }; } }
              a = { v: a.v + b.v, regs: a.regs.concat(b.regs), vars: a.vars.concat(b.vars), code: a.code || b.code, unk: a.unk || b.unk, mem: a.mem || b.mem, sym: a.sym || b.sym, badreg: a.badreg || b.badreg };
            } else return a;
          }
        }
        var r = add();
        if (i < toks.length) fail("Unexpected " + toks[i].s + ".");
        return r;
      }
      function operand(str) {
        var s = str.trim(), U = s.toUpperCase(), m, size = 0, seg = -1, short = false;
        if (!s) fail("An operand is missing.");
        if ((m = /^(BYTE|WORD|DWORD)\s+PTR\s+(.*)$/i.exec(s))) { size = { BYTE: 1, WORD: 2, DWORD: 4 }[m[1].toUpperCase()]; s = m[2]; U = s.toUpperCase(); }
        if ((m = /^SHORT\s+(.*)$/i.exec(s))) { short = true; s = m[1]; U = s.toUpperCase(); }
        if ((m = /^(NEAR|FAR)\s+PTR\s+(.*)$/i.exec(s))) { s = m[2]; U = s.toUpperCase(); }
        if (!size && R8.indexOf(U) >= 0) return { k: "r", n: R8.indexOf(U), w: 0 };
        if (!size && R16.indexOf(U) >= 0) return { k: "r", n: R16.indexOf(U), w: 1 };
        if (!size && SR.indexOf(U) >= 0) return { k: "s", n: SR.indexOf(U) };
        if ((m = /^(ES|CS|SS|DS)\s*:\s*(.*)$/i.exec(s))) { seg = SR.indexOf(m[1].toUpperCase()); s = m[2]; }
        var toks = tokenize(s), e = evalExpr(toks);
        if (e.badreg) fail("Only BX, BP, SI and DI can be used inside [ ] on the 8086.");
        var isMem = e.mem || e.regs.length || e.vars.length || seg >= 0;
        if (!isMem) return { k: "i", v: e.v, unk: e.unk, code: e.code, short: short, size: size };
        var base = null, index = null;
        e.regs.forEach(function (r) {
          if (r === "BX" || r === "BP") { if (base) fail("[" + base + "+" + r + "] is not allowed: use one base register (BX or BP) at most."); base = r; }
          else { if (index) fail("[" + index + "+" + r + "] is not allowed: use one index register (SI or DI) at most."); index = r; }
        });
        if (!size && e.vars.length) size = e.vars[0].type;
        return { k: "m", base: base, index: index, disp: e.v, sym: !!e.sym, unk: e.unk, seg: seg, size: size };
      }
      function rmOf(o) { var key = o.base && o.index ? o.base + "+" + o.index : o.base || o.index; return key ? RMS.indexOf(key) : -1; }
      function modrm(reg, o) {
        if (o.k === "r") return [0xC0 | (reg << 3) | o.n];
        var rm = rmOf(o), d = o.disp, out;
        if (rm < 0) out = [(reg << 3) | 6, d & 255, (d >> 8) & 255];
        else if (d === 0 && !o.sym && !o.unk && rm !== 6) out = [(reg << 3) | rm];
        else if (!o.sym && !o.unk && d >= -128 && d <= 127) out = [0x40 | (reg << 3) | rm, d & 255];
        else out = [0x80 | (reg << 3) | rm, d & 255, (d >> 8) & 255];
        return out;
      }
      function segPre(o) { if (o.k !== "m" || o.seg < 0) return []; var def = o.base === "BP" ? 2 : 3; return o.seg === def ? [] : [0x26 | (o.seg << 3)]; }
      function width(a, b, mn) {
        var wa = a.k === "r" ? a.w : a.k === "s" ? 1 : a.k === "m" && a.size ? (a.size === 1 ? 0 : 1) : null;
        var wb = b ? (b.k === "r" ? b.w : b.k === "s" ? 1 : b.k === "m" && b.size ? (b.size === 1 ? 0 : 1) : null) : null;
        if (wa != null && wb != null && wa !== wb) fail("The two operands of " + mn + " are different sizes (" + (wa ? 16 : 8) + " and " + (wb ? 16 : 8) + " bits).");
        var w = wa != null ? wa : wb;
        if (w == null) fail("The size is not known: write BYTE PTR or WORD PTR before the memory operand.");
        return w;
      }
      function immB(v, w, unk) {
        if (!unk && (w ? (v < -32768 || v > 65535) : (v < -128 || v > 255))) fail("The value " + v + " does not fit in " + (w ? 16 : 8) + " bits.");
        return w ? [v & 255, (v >> 8) & 255] : [v & 255];
      }
      function rel(o, lc, len, mn) {
        if (o.k !== "i") fail(mn + " needs a label.");
        var d = o.v - (lc + len);
        return d;
      }
      function encode(st, lc) {
        var mn = st.mn, ops = st.ops.map(operand), a = ops[0], b = ops[1], w, k, out, n = ops.length;
        function need(c) { if (n !== c) fail(mn + " takes " + (c === 0 ? "no operands" : c === 1 ? "one operand" : "two operands") + "."); }
        var pre = st.pre ? [st.pre] : [];
        if (SIMPLE[mn] != null && !(mn === "RETF" && n)) { need(0); return pre.concat([SIMPLE[mn]]); }
        if (mn === "AAM" || mn === "AAD") { need(0); return [mn === "AAM" ? 0xD4 : 0xD5, 0x0A]; }
        if (st.pre && st.pre !== 0xF0) fail(mn + " cannot have a REP prefix.");
        if ((k = ALU.indexOf(mn)) >= 0) {
          need(2); w = width(a, b, mn);
          if (a.k === "s" || b.k === "s") fail("Segment registers cannot be used in arithmetic.");
          if (a.k === "i") fail("The destination cannot be a number.");
          if (b.k === "i") {
            if (a.k === "r" && a.n === 0) return [k * 8 + 4 + w].concat(immB(b.v, w, b.unk));
            if (w && !b.unk && b.v >= -128 && b.v <= 127 || w && (b.v >= 0xFF80 && b.v <= 0xFFFF)) return segPre(a).concat([0x83], modrm(k, a), [b.v & 255]);
            return segPre(a).concat([0x80 + w], modrm(k, a), immB(b.v, w, b.unk));
          }
          if (a.k === "m" && b.k === "m") fail("Memory to memory is not allowed: go through a register.");
          if (b.k === "r") return segPre(a).concat([k * 8 + w], modrm(b.n, a));
          return segPre(b).concat([k * 8 + 2 + w], modrm(a.n, b));
        }
        if (JAL[mn] != null) { need(1); var d = rel(a, lc, 2, mn); if (!a.unk && (d < -128 || d > 127)) fail(mn + " is too far (" + d + " bytes). A conditional jump reaches only -128 to +127 bytes: jump over a JMP instead."); return [0x70 + JAL[mn], d & 255]; }
        switch (mn) {
          case "MOV":
            need(2);
            if (a.k === "i") fail("The destination cannot be a number.");
            if (a.k === "s") {
              if (a.n === 1) fail("MOV cannot change CS. Use JMP or CALL.");
              if (b.k === "i") fail("A number cannot go straight into a segment register: MOV AX, value then MOV " + SR[a.n] + ", AX.");
              if (b.k === "s") fail("Segment register to segment register is not allowed: go through AX.");
              width(a, b, mn); return segPre(b).concat([0x8E], modrm(a.n, b));
            }
            if (b.k === "s") { width(a, b, mn); return segPre(a).concat([0x8C], modrm(b.n, a)); }
            w = width(a, b, mn);
            if (a.k === "m" && b.k === "m") fail("Memory to memory is not allowed: go through a register.");
            if (b.k === "i") { if (a.k === "r") return [0xB0 + w * 8 + a.n].concat(immB(b.v, w, b.unk)); return segPre(a).concat([0xC6 + w], modrm(0, a), immB(b.v, w, b.unk)); }
            if (a.k === "r" && b.k === "r") return [0x88 + w].concat(modrm(b.n, a));
            if (a.k === "r") { if (a.n === 0 && rmOf(b) < 0) return segPre(b).concat([0xA0 + w], [b.disp & 255, (b.disp >> 8) & 255]); return segPre(b).concat([0x8A + w], modrm(a.n, b)); }
            if (b.n === 0 && rmOf(a) < 0) return segPre(a).concat([0xA2 + w], [a.disp & 255, (a.disp >> 8) & 255]);
            return segPre(a).concat([0x88 + w], modrm(b.n, a));
          case "XCHG":
            need(2); w = width(a, b, mn);
            if (a.k === "i" || b.k === "i" || a.k === "s" || b.k === "s") fail("XCHG works on registers and memory only.");
            if (w && a.k === "r" && b.k === "r" && (a.n === 0 || b.n === 0)) return [0x90 + (a.n || b.n)];
            if (a.k === "m" && b.k === "m") fail("Memory to memory is not allowed.");
            if (a.k === "r") return segPre(b).concat([0x86 + w], modrm(a.n, b));
            return segPre(a).concat([0x86 + w], modrm(b.n, a));
          case "TEST":
            need(2); w = width(a, b, mn);
            if (b.k === "i") { if (a.k === "r" && a.n === 0) return [0xA8 + w].concat(immB(b.v, w, b.unk)); return segPre(a).concat([0xF6 + w], modrm(0, a), immB(b.v, w, b.unk)); }
            if (a.k === "m" && b.k === "m") fail("Memory to memory is not allowed.");
            if (b.k === "r") return segPre(a).concat([0x84 + w], modrm(b.n, a));
            return segPre(b).concat([0x84 + w], modrm(a.n, b));
          case "LEA":
            need(2); if (a.k !== "r" || !a.w) fail("LEA needs a 16-bit register first."); if (b.k !== "m") fail("LEA needs a memory operand, such as LEA DX, MSG.");
            return segPre(b).concat([0x8D], modrm(a.n, b));
          case "INC": case "DEC":
            need(1); k = mn === "DEC" ? 1 : 0;
            if (a.k === "i" || a.k === "s") fail(mn + " needs a register or memory.");
            if (a.k === "r" && a.w) return [0x40 + k * 8 + a.n];
            w = width(a, null, mn); return segPre(a).concat([0xFE + w], modrm(k, a));
          case "PUSH": case "POP":
            need(1); k = mn === "POP";
            if (a.k === "i") fail("PUSH of a number is not an 8086 instruction (it came with the 80186). Load it into a register first.");
            if (a.k === "s") { if (k && a.n === 1) fail("POP CS is not allowed."); return [0x06 + (a.n << 3) + (k ? 1 : 0)]; }
            if (a.k === "r") { if (!a.w) fail(mn + " works on 16-bit registers only: use " + mn + " " + R16[a.n & 3] + "."); return [(k ? 0x58 : 0x50) + a.n]; }
            if (a.size === 1) fail("Only words can be pushed and popped.");
            return segPre(a).concat(k ? [0x8F].concat(modrm(0, a)) : [0xFF].concat(modrm(6, a)));
          case "NOT": case "NEG": case "MUL": case "IMUL": case "DIV": case "IDIV":
            if (n > 1) fail(mn + " takes one operand on the 8086 (the other is AL or AX).");
            need(1); if (a.k === "i") fail(mn + " cannot take a number. Put it in a register first."); if (a.k === "s") fail(mn + " cannot use a segment register.");
            w = width(a, null, mn); return segPre(a).concat([0xF6 + w], modrm(G3.indexOf(mn), a));
          case "SHL": case "SAL": case "SHR": case "SAR": case "ROL": case "ROR": case "RCL": case "RCR":
            need(2); w = width(a, null, mn); k = SHF.indexOf(mn === "SAL" ? "SHL" : mn);
            if (b.k === "r" && b.n === 1 && !b.w) return segPre(a).concat([0xD2 + w], modrm(k, a));
            if (b.k === "i" && b.v === 1) return segPre(a).concat([0xD0 + w], modrm(k, a));
            fail("The 8086 can shift by 1 or by CL only. Put the count in CL first: MOV CL, " + (b.k === "i" ? b.v : "n") + ".");
            break;
          case "JMP":
            need(1);
            if (a.k === "i") {
              var dj = rel(a, lc, 2, mn);
              var near = st.near || (!a.short && (a.unk || dj < -128 || dj > 127));
              if (a.short && !a.unk && (dj < -128 || dj > 127)) fail("SHORT jump is too far.");
              if (near) { st.near = true; var d3 = rel(a, lc, 3, mn); return [0xE9, d3 & 255, (d3 >> 8) & 255]; }
              return [0xEB, dj & 255];
            }
            return segPre(a).concat([0xFF], modrm(4, a));
          case "CALL":
            need(1);
            if (a.k === "i") { var dc = rel(a, lc, 3, mn); return [0xE8, dc & 255, (dc >> 8) & 255]; }
            return segPre(a).concat([0xFF], modrm(2, a));
          case "RET": case "RETN": case "RETF":
            if (!n) return [mn === "RETF" ? 0xCB : 0xC3];
            need(1); return [mn === "RETF" ? 0xCA : 0xC2].concat(immB(a.v, 1));
          case "LOOP": case "LOOPE": case "LOOPZ": case "LOOPNE": case "LOOPNZ": case "JCXZ":
            need(1); var dl = rel(a, lc, 2, mn);
            if (!a.unk && (dl < -128 || dl > 127)) fail(mn + " is too far (" + dl + " bytes): it reaches only -128 to +127 bytes.");
            return [{ LOOP: 0xE2, LOOPE: 0xE1, LOOPZ: 0xE1, LOOPNE: 0xE0, LOOPNZ: 0xE0, JCXZ: 0xE3 }[mn], dl & 255];
          case "INT":
            need(1); if (a.k !== "i") fail("INT needs a number, such as INT 21h.");
            return a.v === 3 ? [0xCC] : [0xCD, a.v & 255];
          case "IN":
            need(2); if (a.k !== "r" || a.n !== 0) fail("IN reads into AL or AX only.");
            if (b.k === "r" && b.w && b.n === 2) return [0xEC + a.w];
            if (b.k === "i") return [0xE4 + a.w, b.v & 255];
            fail("The port must be a number (0 to FFh) or DX.");
            break;
          case "OUT":
            need(2); if (b.k !== "r" || b.n !== 0) fail("OUT sends AL or AX only.");
            if (a.k === "r" && a.w && a.n === 2) return [0xEE + b.w];
            if (a.k === "i") return [0xE6 + b.w, a.v & 255];
            fail("The port must be a number (0 to FFh) or DX.");
            break;
        }
        if (/^(MOVS|CMPS|STOS|LODS|SCAS)$/.test(mn)) fail("Write " + mn + "B or " + mn + "W.");
        fail("Unknown instruction " + mn + ".");
      }
      function dataBytes(kind, arg, lc) {
        var size = KW_DATA[kind], out = [];
        function item(s) {
          s = s.trim();
          var m = /^(.+?)\s+DUP\s*\((.*)\)$/i.exec(s);
          if (m) { var cnt = evalExpr(tokenize(m[1])).v; if (cnt < 0 || cnt > 65535) fail("DUP count out of range."); var inner = []; splitTop(m[2], ",").forEach(function (x) { inner = inner.concat(itemB(x)); }); for (var i = 0; i < cnt; i++) out = out.concat(inner); return; }
          out = out.concat(itemB(s));
        }
        function itemB(s) {
          s = s.trim();
          if (s === "?") return size === 1 ? [0] : size === 2 ? [0, 0] : [0, 0, 0, 0];
          var m = /^(['"])(.*)\1$/.exec(s);
          if (m && (size === 1 || m[2].length > 2)) { if (size !== 1) fail("Long strings need DB."); var t = m[2].replace(m[1] + m[1], m[1]); return t.split("").map(function (c) { return c.charCodeAt(0) & 255; }); }
          var e = evalExpr(tokenize(s)), v = e.v;
          if (e.regs.length) fail("Registers cannot be data.");
          if (size === 1) { if (!e.unk && (v < -128 || v > 255)) fail("The value " + v + " does not fit in a byte: use DW."); return [v & 255]; }
          if (size === 2) return [v & 255, (v >> 8) & 255];
          return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
        }
        splitTop(arg, ",").forEach(function (x) { if (x === "") fail("A value is missing between commas."); item(x); });
        if (!out.length) fail(kind + " needs at least one value.");
        return out;
      }
      var pass;
      for (pass = 0; pass < 9; pass++) {
        lastPass = (pass >= 2 && !changed) || pass === 8; changed = false;
        segs = {}; segList = []; cur = null; entry = null; stackSize = 0; listing = [];
        var errs = [];
        if (!exe) { cur = newSeg("_TEXT"); cur.lc = opt.org != null ? opt.org : 0x100; cur.org0 = cur.lc; }
        for (var si = 0; si < stmts.length; si++) {
          var st = stmts[si];
          try {
            if (st.kind === "dot") {
              var D = st.d;
              if (D === "CODE") { cur = newSeg("_TEXT"); defSym("@_TEXT", syms["@_TEXT"] ? syms["@_TEXT"].v : null, 0, "seg"); }
              else if (D === "DATA" || D === "DATA?" || D === "CONST") { cur = newSeg("_DATA"); defSym("@_DATA", syms["@_DATA"] ? syms["@_DATA"].v : null, 0, "seg"); }
              else if (D === "STACK") { stackSize = st.arg.trim() ? evalExpr(tokenize(st.arg)).v : 1024; }
              else if (D === "MODEL") { if (/TINY/i.test(st.arg)) warnings.push("Line " + st.n + ": .MODEL TINY is run as a small program here."); }
              else if (/^(8086|8087|186|286|386|486|586|286P|386P|LIST|NOLIST|XLIST|STARTUP|EXIT)$/i.test(D)) { if (/86/.test(D) && D !== "8086") warnings.push("Line " + st.n + ": ." + D + " is ignored. This simulator is an 8086."); if (D === "STARTUP" || D === "EXIT") fail("." + D + " is not supported here: write the start-up and exit code yourself."); }
              else fail("Unknown directive ." + D + ".");
              continue;
            }
            if (st.kind === "SEGMENT") { cur = newSeg(st.name); defSym("@" + st.name, syms["@" + st.name] ? syms["@" + st.name].v : null, 0, "seg"); syms[st.name] = syms["@" + st.name]; if (/\bSTACK\b/i.test(st.arg)) cur.isStack = true; continue; }
            if (st.kind === "ENDS") { cur = null; continue; }
            if (st.kind === "EQU" || st.kind === "=") { var ev = evalExpr(tokenize(st.arg)); if (ev.regs.length) fail("EQU of a register is not supported here."); var old = syms[st.name]; if (old && old.pass === pass && st.kind === "EQU") fail(st.name + " is defined twice."); if (old && old.v !== ev.v) changed = true; syms[st.name] = { v: ev.v, kind: "const", pass: pass }; if (ev.unk) changed = true; continue; }
            if (st.kind === "dir") {
              if (st.d === "ORG") { if (!cur) fail("ORG must be inside a segment."); var ov = evalExpr(tokenize(st.arg)); cur.lc = ov.v; if (cur.org0 == null || cur.org0 > ov.v) cur.org0 = ov.v; continue; }
              if (st.d === "END") { if (st.arg) { var es = syms[st.arg.toUpperCase()]; if (!es && lastPass) fail("END names " + st.arg + ", which is not a label."); entry = es; } break; }
              if (st.d === "INCLUDE") fail("INCLUDE is not supported here: paste the code instead.");
              if (st.d === "EVEN" && cur && cur.lc & 1) { cur.lc++; cur.bytes.push([cur.lc - 1, [0x90]]); }
              continue;
            }
            if (!cur) { if (st.kind === "ENDP") continue; fail("This line is outside any segment: add .CODE or .DATA above it."); }
            if (st.kind === "label" || st.kind === "PROC" || st.kind === "LABEL") {
              var lt = st.kind === "LABEL" ? ({ BYTE: 1, WORD: 2 }[st.arg.toUpperCase()] || 0) : 0;
              defSym(st.name, cur.lc, lt, lt ? "var" : "code");
              if (st.kind === "PROC") listing.push({ n: st.n, seg: cur.name, off: cur.lc, bytes: [], src: st.src });
              continue;
            }
            if (st.kind === "ENDP") continue;
            var bytes;
            if (KW_DATA[st.kind]) {
              if (st.name) defSym(st.name, cur.lc, KW_DATA[st.kind], "var");
              bytes = dataBytes(st.kind, st.arg, cur.lc);
              if (st.name) syms[st.name].count = bytes.length / KW_DATA[st.kind];
            } else bytes = encode(st, cur.lc);
            if (st.size != null && st.size !== bytes.length) changed = true;
            st.size = bytes.length;
            listing.push({ n: st.n, seg: cur.name, off: cur.lc, bytes: bytes, src: st.src, data: !!KW_DATA[st.kind] });
            cur.bytes.push([cur.lc, bytes]);
            cur.lc += bytes.length;
            if (cur.lc > 0x10000) fail("The segment is bigger than 64 KB.");
          } catch (e) { if (e instanceof AsmError) errs.push({ line: st.n, msg: e.msg }); else throw e; }
        }
        // lay out segments
        var para = exe ? base + 0x10 : base;
        segList.forEach(function (S) {
          S.size = 0; S.bytes.forEach(function (bb) { S.size = Math.max(S.size, bb[0] + bb[1].length); }); S.size = Math.max(S.size, S.lc);
          if (!exe) { S.para = base; return; }
          var key = "@" + S.name; if (!syms[key] || syms[key].v !== para) changed = true;
          syms[key] = { v: para, kind: "seg", pass: pass }; if (syms[S.name] && syms[S.name].kind === "seg") syms[S.name] = syms[key];
          S.para = para; para += Math.ceil(Math.max(S.size, 1) / 16);
        });
        if (lastPass) { errors = errors.concat(errs); break; }
      }
      errors.sort(function (a, b) { return a.line - b.line; });
      var res = { ok: !errors.length, errors: errors, warnings: warnings, listing: listing, syms: syms, segs: segList, exe: exe, base: base };
      if (!errors.length) {
        var code = segs._TEXT || segList.filter(function (S) { return !S.isStack && S.bytes.length; })[0] || segList[0];
        if (!code) { res.ok = false; res.errors = [{ line: 1, msg: "There is no code to run." }]; return res; }
        var ent = entry && entry.seg ? segs[entry.seg] : null;
        var firstCode = null;
        listing.forEach(function (L) { if (!firstCode && !L.data && L.bytes.length && segs[L.seg] === code) firstCode = L; });
        res.cs = ent ? ent.para : code.para;
        res.ip = entry ? entry.v : !exe ? (code.org0 || 0) : firstCode ? firstCode.off : 0;
        var stk = segList.filter(function (S) { return S.isStack; })[0];
        if (!exe) { res.ss = res.cs; res.sp = opt.sp != null ? opt.sp : 0xFFFE; res.ds = res.es = res.cs; }
        else {
          if (stk) { res.ss = stk.para; res.sp = stk.size & 0xFFFF; }
          else {
            var top = segList.reduce(function (m, S) { return Math.max(m, S.para + Math.ceil(Math.max(S.size, 1) / 16)); }, base + 0x10);
            res.ss = top; res.sp = stackSize || 0x400;
          }
          res.ds = res.es = base;
        }
        res.data = segs._DATA || segList.filter(function (S) { return S !== code && !S.isStack; })[0] || code;
        res.vars = Object.keys(syms).filter(function (k) { return syms[k].kind === "var"; }).map(function (k) { var s = syms[k]; return { name: k, seg: segs[s.seg] ? segs[s.seg].para : base, off: s.v, type: s.type, count: s.count || 1 }; }).sort(function (a, b) { return a.seg - b.seg || a.off - b.off; });
        res.load = function (mem) { segList.forEach(function (S) { S.bytes.forEach(function (bb) { var a0 = (S.para << 4) + bb[0]; bb[1].forEach(function (x, i) { mem[(a0 + i) & 0xFFFFF] = x; }); }); }); };
        res.lineAt = function (seg, off) { for (var i = 0; i < listing.length; i++) { var L = listing[i]; if (segs[L.seg].para === seg && L.off === off && L.bytes.length && !L.data) return L; } return null; };
      }
      return res;
    }

    /* ---------- a PC: CPU + screen + keyboard + DOS/BIOS ---------- */
    var SCAN = {}; // ascii -> scan code for typed characters (US layout)
    (function () {
      var rows = [["1234567890-=", 2], ["qwertyuiop[]", 0x10], ["asdfghjkl;'`", 0x1E], ["\\zxcvbnm,./", 0x2B]], sh = "!@#$%^&*()_+QWERTYUIOP{}ASDFGHJKL:\"~|ZXCVBNM<>?", k = 0;
      rows.forEach(function (r) { for (var i = 0; i < r[0].length; i++) { SCAN[r[0].charCodeAt(i)] = r[1] + i; SCAN[sh.charCodeAt(k++)] = r[1] + i; } });
      SCAN[32] = 0x39; SCAN[13] = 0x1C; SCAN[8] = 0x0E; SCAN[27] = 1; SCAN[9] = 0x0F;
    })();
    function PC() { this.cpu = new CPU(); this.scr = new Screen(); this.keys = []; var me = this; this.cpu.onint = function (n) { return me.service(n); }; }
    PC.prototype = {
      load: function (asm) {
        var c = this.cpu; c.mem.fill(0); c.reset(); this.scr.clear(7); this.keys = []; this.done = null; this.steps = 0;
        var psp = asm.base << 4; c.mem[psp] = 0xCD; c.mem[psp + 1] = 0x20;
        asm.load(c.mem);
        c.s = [asm.es, asm.cs, asm.ss, asm.ds]; c.ip = asm.ip; c.r[4] = asm.sp; c.f = 0x0200;
        this.asm = asm;
      },
      key: function (a, s) { this.keys.push({ a: a, s: s != null ? s : (SCAN[a] || 0) }); },
      typeText: function (t) { for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); this.key(c === 10 ? 13 : c & 255); } },
      service: function (n) {
        var c = this.cpu, r = c.r, ah = r[0] >> 8, al = r[0] & 255, scr = this.scr, k;
        if (n === 0x20) return { stop: "Program ended (INT 20h)." };
        if (n === 3) return { stop: "INT 3: breakpoint, the program stopped." };
        if (n === 0x21) {
          switch (ah) {
            case 0x00: return { stop: "Program ended (INT 21h, AH = 00h)." };
            case 0x01: case 0x07: case 0x08:
              if (!this.keys.length) return { wait: "Waiting for a key (INT 21h, AH = " + hx(ah, 2) + "h)." };
              k = this.keys.shift(); c.s8(0, k.a); if (ah === 1) this.echo(k.a); return null;
            case 0x02: this.echo(r[2] & 255); c.s8(0, r[2] & 255); return null;
            case 0x06:
              if ((r[2] & 255) === 0xFF) { if (this.keys.length) { k = this.keys.shift(); c.s8(0, k.a); c.setf(ZF, 0); } else { c.s8(0, 0); c.setf(ZF, 1); } return null; }
              this.echo(r[2] & 255); c.s8(0, r[2] & 255); return null;
            case 0x09:
              var off = r[2], cnt = 0;
              for (; cnt < 4000; cnt++) { var ch = c.rd(c.s[3], off + cnt, 0); if (ch === 36) break; this.echo(ch); }
              c.s8(0, 0x24);
              if (cnt >= 4000) return { stop: "Function 09h found no $ in 4000 bytes: the string has no end mark, so DOS prints whatever bytes follow it." };
              return null;
            case 0x0A:
              var bi = -1; for (var i = 0; i < this.keys.length; i++) if (this.keys[i].a === 13) { bi = i; break; }
              if (bi < 0) return { wait: "Waiting for a line ending with Enter (INT 21h, AH = 0Ah)." };
              var max = c.rd(c.s[3], r[2], 0), buf = [];
              var got = this.keys.splice(0, bi + 1);
              got.forEach(function (kk) {
                if (kk.a === 13) return;
                if (kk.a === 8) { if (buf.length) { buf.pop(); this.echo(8); this.echo(32); this.echo(8); } return; }
                if (buf.length < max - 1) { buf.push(kk.a); this.echo(kk.a); } else this.echo(7);
              }, this);
              this.echo(13);
              if (max) { c.wr(c.s[3], r[2] + 1, buf.length, 0); buf.forEach(function (x, j) { c.wr(c.s[3], r[2] + 2 + j, x, 0); }); c.wr(c.s[3], r[2] + 2 + buf.length, 13, 0); }
              return null;
            case 0x0B: c.s8(0, this.keys.length ? 0xFF : 0); return null;
            case 0x4C: this.code = al; return { stop: "Program ended (INT 21h, AH = 4Ch), exit code " + hx(al, 2) + "h." };
          }
          return { err: "INT 21h function " + hx(ah, 2) + "h is not simulated here." };
        }
        if (n === 0x10) {
          var bl = r[3] & 255, bh = r[3] >> 8, cx = r[1], dh = r[2] >> 8, dl = r[2] & 255;
          switch (ah) {
            case 0x00: scr.clear(7); return null;
            case 0x01: case 0x05: return null;
            case 0x02: scr.r = Math.min(dh, 24); scr.c = Math.min(dl, 79); return null;
            case 0x03: r[2] = (scr.r << 8) | scr.c; r[1] = 0x0607; return null;
            case 0x06: case 0x07: scr.scroll(al, cx >> 8, cx & 255, dh, dl, bh, ah === 7); return null;
            case 0x08: var ii = scr.r * 80 + scr.c; r[0] = (scr.at[ii] << 8) | scr.ch[ii]; return null;
            case 0x09: case 0x0A:
              for (var j = 0, p = scr.r * 80 + scr.c; j < cx && p < 2000; j++, p++) { scr.ch[p] = al; if (ah === 9) scr.at[p] = bl; }
              return null;
            case 0x0E: scr.tty(al); return null;
            case 0x0F: r[0] = (80 << 8) | 3; r[3] = r[3] & 255; return null;
          }
          return { err: "INT 10h function " + hx(ah, 2) + "h is not simulated here." };
        }
        if (n === 0x16) {
          if (ah === 0 || ah === 0x10) { if (!this.keys.length) return { wait: "Waiting for a key (INT 16h, AH = 00h)." }; k = this.keys.shift(); r[0] = (k.s << 8) | k.a; return null; }
          if (ah === 1 || ah === 0x11) { this.polls = (this.polls || 0) + 1; if (this.keys.length) { k = this.keys[0]; r[0] = (k.s << 8) | k.a; c.setf(ZF, 0); } else c.setf(ZF, 1); return null; }
          if (ah === 2) { c.s8(0, 0); return null; }
          return { err: "INT 16h function " + hx(ah, 2) + "h is not simulated here." };
        }
        return undefined;
      },
      echo: function (ch) { if (ch === 9) { do this.scr.tty(32); while (this.scr.c % 8); } else this.scr.tty(ch); },
      /* one step with an undo record */
      step: function () {
        var c = this.cpu, rec = { r: c.r.slice(), s: c.s.slice(), ip: c.ip, f: c.f, log: [] };
        var I = c.fetch(); if (I.opc === 0xCD || I.opc === 0xCC || I.opc === 0xF6 || I.opc === 0xF7 || I.opc === 0xD4) { rec.scr = this.scr.snap(); rec.keys = this.keys.slice(); }
        c.log = rec.log; var res = c.step(); c.log = null;
        if (res && res.de) { this.echo(13); this.echo(10); "Divide overflow".split("").forEach(function (ch) { this.echo(ch.charCodeAt(0)); }, this); this.echo(13); this.echo(10); }
        rec.res = res; this.steps++;
        return rec;
      },
      undo: function (rec) {
        var c = this.cpu; c.r = rec.r; c.s = rec.s; c.ip = rec.ip; c.f = rec.f;
        for (var i = rec.log.length - 2; i >= 0; i -= 2) c.mem[rec.log[i]] = rec.log[i + 1];
        if (rec.scr) { this.scr.load(rec.scr); this.keys = rec.keys; }
        this.steps--;
      }
    };
    return { R16: R16, R8: R8, SR: SR, FLAGS: FLAGS, CF: CF, PF: PF, AF: AF, ZF: ZF, SF: SF, OF: OF, DF: DF, IF: IF, CC: CC, JAL: JAL, hx: hx, par: par, sx: sx, decode: decode, disasm: disasm, memText: memText, CPU: CPU, Screen: Screen, glyph: glyph, assemble: assemble, PC: PC, SCAN: SCAN };
  })();

  /* ===== shared UI helpers ===== */
  var hx = X86.hx, R16 = X86.R16, R8 = X86.R8, SR = X86.SR;
  LT.css("asm", [
    ".as-regs{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.6rem,1fr));gap:.25rem;font-family:var(--mono);font-size:.8rem;margin:.3rem 0}",
    ".as-r{border:1px solid var(--line);border-radius:6px;padding:.15rem .4rem;background:var(--code-bg,var(--ink));white-space:nowrap}",
    ".as-r b{color:var(--paper-dim);font-weight:600;margin-right:.3rem}.as-r i{font-style:normal;color:var(--paper-dim);font-size:.7rem;margin-left:.3rem}",
    ".as-r.chg,.lt-pill.chg{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 20%,transparent)}",
    ".as-flags{display:flex;flex-wrap:wrap;gap:.2rem;margin:.2rem 0}",
    ".as-scr{font-family:var(--mono);font-size:.74rem;line-height:1.25;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem;margin:.3rem 0;overflow-x:auto;white-space:pre;min-height:3.8em;outline:none}",
    ".as-scr:focus{border-color:var(--accent)}.as-cur{background:var(--accent);color:var(--ink)}",
    ".as-src{width:100%;min-height:11rem;font-size:.8rem}",
    ".as-st{font-size:.85rem;margin:.3rem 0;font-family:var(--mono)}",
    ".as-bits{display:inline-flex;gap:2px;font-family:var(--mono);font-size:.8rem;vertical-align:middle}",
    ".as-bits span{width:1.25rem;text-align:center;border:1px solid var(--line);border-radius:4px;padding:.05rem 0}",
    ".as-bits span.one{background:color-mix(in srgb,var(--teal) 30%,transparent)}.as-bits span.gap{border:0;width:.3rem}",
    ".as-bits span.out{border-color:var(--rose);color:var(--rose)}",
    ".as-grid{display:grid;grid-template-columns:repeat(16,minmax(1.4rem,1fr));gap:2px;font-family:var(--mono);font-size:.8rem;max-width:36rem}",
    ".as-grid button{font:inherit;padding:.2rem 0;border:1px solid var(--line);border-radius:4px;background:var(--code-bg,var(--ink));color:var(--paper);cursor:pointer}",
    ".as-grid button.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 25%,transparent)}",
    ".as-stack{display:flex;flex-direction:column;gap:2px;font-family:var(--mono);font-size:.8rem;max-width:22rem}",
    ".as-sw{display:grid;grid-template-columns:3.4rem 3.6rem 1fr;gap:.4rem;align-items:center;border:1px solid var(--line);border-radius:5px;padding:.15rem .4rem;background:var(--code-bg,var(--ink))}",
    ".as-sw.dim{opacity:.45}.as-sw.sp{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.as-sw small{color:var(--paper-dim);font-size:.7rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".as-ptr{font-size:.7rem;color:var(--accent);font-weight:700}",
    ".as-key{min-width:2.6rem}.as-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:.3rem;max-width:20rem;margin:.4rem 0}",
    ".as-pad button{font-family:var(--mono);font-weight:700;padding:.45rem 0;border-radius:7px;border:1px solid var(--line);background:var(--code-bg,var(--ink));color:var(--paper);cursor:pointer}",
    ".as-pad button.fn{color:var(--accent)}.as-pad button:active{transform:translateY(1px)}",
    ".as-lcd{font-family:var(--mono);font-size:1rem;letter-spacing:.06em;white-space:pre;background:color-mix(in srgb,var(--teal) 18%,var(--ink));color:var(--paper);border:2px solid var(--line);border-radius:6px;padding:.4rem .6rem;display:inline-block;margin:.3rem 0;min-width:16.5ch}",
    ".as-term{font-family:var(--mono);font-size:.78rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .6rem;height:16rem;overflow:auto;white-space:pre;margin:.3rem 0}",
    ".as-chk{display:inline-flex;align-items:center;gap:.25rem;font-size:.82rem;margin-right:.6rem}",
    ".as-seg{fill:var(--line);stroke:none;transition:fill .2s}.as-seg.hi{fill:var(--rose);filter:drop-shadow(0 0 3px var(--rose))}",
    ".as-dm{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;max-width:15rem;padding:.4rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px}",
    ".as-dm i{aspect-ratio:1;border-radius:50%;background:var(--line);cursor:pointer;transition:background .15s}",
    ".as-dm i.g{background:var(--teal);box-shadow:0 0 5px var(--teal)}.as-dm i.r{background:var(--rose);box-shadow:0 0 5px var(--rose)}.as-dm i.o{background:var(--accent);box-shadow:0 0 5px var(--accent)}",
    ".as-leds{display:flex;gap:.35rem;flex-wrap:wrap;align-items:center;margin:.3rem 0}",
    ".as-led{width:1.7rem;text-align:center;font-family:var(--mono);font-size:.7rem;color:var(--paper-dim)}",
    ".as-led i{display:block;width:1.1rem;height:1.1rem;margin:0 auto .15rem;border-radius:50%;background:var(--line);border:1px solid var(--paper-dim)}",
    ".as-led i.on{background:var(--rose);border-color:var(--rose);box-shadow:0 0 6px var(--rose)}",
    ".as-sw8 button{width:1.7rem;height:2.4rem;border-radius:5px;border:1px solid var(--line);background:var(--code-bg,var(--ink));color:var(--paper);font-family:var(--mono);font-size:.7rem;cursor:pointer;padding:0}",
    ".as-sw8 button.on{background:color-mix(in srgb,var(--teal) 35%,transparent);border-color:var(--teal)}",
    ".as-vscr{font-family:var(--mono);font-size:.62rem;line-height:1.15;background:#000;color:#aaa;padding:.35rem;border-radius:6px;overflow-x:auto;white-space:pre;border:1px solid var(--line)}",
    ".as-vscr span{display:inline}"
  ].join("\n"));

  function num(s, w) { // parse a value typed by the student: 25, -5, 3Eh, 0x3E, 1010b, 'A'
    s = String(s == null ? "" : s).trim();
    if (!s) throw new Error("Type a value.");
    var m, v, u = s.toUpperCase();
    if ((m = /^'(.)'$/.exec(s)) || (m = /^"(.)"$/.exec(s))) v = m[1].charCodeAt(0);
    else if ((m = /^([+-]?)0X([0-9A-F]+)$/.exec(u))) v = parseInt(m[2], 16) * (m[1] === "-" ? -1 : 1);
    else if ((m = /^([+-]?)([0-9A-F]+)H$/.exec(u))) v = parseInt(m[2], 16) * (m[1] === "-" ? -1 : 1);
    else if ((m = /^([+-]?)([01]+)B$/.exec(u))) v = parseInt(m[2], 2) * (m[1] === "-" ? -1 : 1);
    else if ((m = /^([+-]?)([0-7]+)[OQ]$/.exec(u))) v = parseInt(m[2], 8) * (m[1] === "-" ? -1 : 1);
    else if (/^[+-]?\d+D?$/.test(u)) v = parseInt(u, 10);
    else throw new Error("I cannot read \"" + s + "\". Write 25, -5, 3Eh, 1010b or 'A'.");
    if (w != null) { var lim = w ? 65536 : 256; if (v < -lim / 2 || v >= lim) throw new Error(s + " does not fit in " + (w ? 16 : 8) + " bits."); v = ((v % lim) + lim) % lim; }
    return v;
  }
  function hexIn(v, n, on, label) { var i = LT.input(hx(v, n), { size: n + 1, label: label, on: on }); i.style.width = (n + 2.2) + "ch"; return i; }
  function bin(v, n) { var s = ""; for (var i = n - 1; i >= 0; i--) { s += (v >> i) & 1; if (i && i % 4 === 0) s += " "; } return s; }
  function bits(v, n, opt) {
    opt = opt || {};
    var b = h("span.as-bits", { title: bin(v, n) });
    for (var i = n - 1; i >= 0; i--) {
      var on = (v >> i) & 1, sp = h("span" + (on ? ".one" : "") + (opt.mark === i ? ".out" : ""), String(on));
      b.appendChild(sp); if (i && i % 4 === 0) b.appendChild(h("span.gap"));
    }
    return b;
  }
  function sgn(v, w) { return X86.sx(v, w); }
  function flagPills(f, prev, list) {
    return h("div.as-flags", (list || X86.FLAGS).map(function (p) {
      var on = (f & p[1]) ? 1 : 0, ch = prev != null && ((prev & p[1]) ? 1 : 0) !== on;
      return h("span.lt-pill" + (on ? ".on" : "") + (ch ? ".chg" : ""), p[0] + "=" + on);
    }));
  }
  function regGrid(c, prev, opt) {
    opt = opt || {};
    var cells = [];
    ["AX", "BX", "CX", "DX"].forEach(function (n) {
      var k = R16.indexOf(n), v = c.r[k], ch = prev && prev.r[k] !== v;
      cells.push(h("span.as-r" + (ch ? ".chg" : ""), h("b", n), hx(v, 4), h("i", n[0] + "H " + hx(v >> 8, 2) + " " + n[0] + "L " + hx(v & 255, 2))));
    });
    ["SI", "DI", "BP", "SP"].forEach(function (n) { var k = R16.indexOf(n), v = c.r[k]; cells.push(h("span.as-r" + (prev && prev.r[k] !== v ? ".chg" : ""), h("b", n), hx(v, 4))); });
    if (!opt.noseg) {
      ["CS", "DS", "SS", "ES"].forEach(function (n) { var k = SR.indexOf(n), v = c.s[k]; cells.push(h("span.as-r" + (prev && prev.s[k] !== v ? ".chg" : ""), h("b", n), hx(v, 4))); });
      cells.push(h("span.as-r" + (prev && prev.ip !== c.ip ? ".chg" : ""), h("b", "IP"), hx(c.ip, 4)));
    }
    return h("div.as-regs", cells);
  }
  function snapCpu(c) { return { r: c.r.slice(), s: c.s.slice(), ip: c.ip, f: c.f }; }
  function errBox() { return LT.err(); }
  function presetSel(list, on, label) {
    if (!list || !list.length) return null;
    return LT.field(label || "Example", LT.select(list.map(function (p, i) { return [i, p.name || p.ins || ("Example " + (i + 1))]; }), 0, function () { on(list[+this.value], +this.value); }, label || "Example"));
  }
  function screenPre(scr, pre, opt) {
    opt = opt || {};
    var lines = scr.lines(), n = Math.max(opt.min || 3, scr.used());
    pre.innerHTML = "";
    for (var r = 0; r < n; r++) {
      var s = lines[r];
      if (opt.cursor && r === scr.r) { while (s.length <= scr.c) s += " "; pre.append(s.slice(0, scr.c), h("span.as-cur", s[scr.c]), s.slice(scr.c + 1)); }
      else pre.append(s);
      if (r < n - 1) pre.append("\n");
    }
  }
  var KEYMAP = { Escape: [27, 1], Enter: [13, 0x1C], Backspace: [8, 0x0E], Tab: [9, 0x0F], " ": [32, 0x39], ArrowUp: [0, 0x48], ArrowDown: [0, 0x50], ArrowLeft: [0, 0x4B], ArrowRight: [0, 0x4D], Home: [0, 0x47], End: [0, 0x4F], PageUp: [0, 0x49], PageDown: [0, 0x51], Insert: [0, 0x52], Delete: [0, 0x53] };
  var CODE_SCAN = { Backquote: 0x29, Minus: 0x0C, Equal: 0x0D, BracketLeft: 0x1A, BracketRight: 0x1B, Backslash: 0x2B, Semicolon: 0x27, Quote: 0x28, Comma: 0x33, Period: 0x34, Slash: 0x35, Space: 0x39 };
  "QWERTYUIOP".split("").forEach(function (c, i) { CODE_SCAN["Key" + c] = 0x10 + i; });
  "ASDFGHJKL".split("").forEach(function (c, i) { CODE_SCAN["Key" + c] = 0x1E + i; });
  "ZXCVBNM".split("").forEach(function (c, i) { CODE_SCAN["Key" + c] = 0x2C + i; });
  "1234567890".split("").forEach(function (c, i) { CODE_SCAN["Digit" + c] = 2 + i; });
  /* BIOS key code (INT 16h AH=00h) for a keyboard event: {a, s, name, note} or null */
  function biosKey(e) {
    var k = e.key, m;
    if (/^(Shift|Control|Alt|Meta|CapsLock|NumLock|ScrollLock|AltGraph|OS)$/.test(k)) return { none: true, name: k };
    if ((m = /^F(\d+)$/.exec(k))) {
      var f = +m[1];
      if (f > 10) return { none: true, name: k, note: "F11 and F12 are read only by the extended function AH = 10h." };
      var base = e.altKey ? 0x68 : e.ctrlKey ? 0x5E : e.shiftKey ? 0x54 : 0x3B;
      return { a: 0, s: base + f - 1, name: (e.altKey ? "Alt+" : e.ctrlKey ? "Ctrl+" : e.shiftKey ? "Shift+" : "") + k };
    }
    if (KEYMAP[k]) { var km = KEYMAP[k]; if (k === "Tab" && e.shiftKey) return { a: 0, s: 0x0F, name: "Shift+Tab" }; return { a: km[0], s: km[1], name: k === " " ? "Space" : k }; }
    var sc = CODE_SCAN[e.code] || (k.length === 1 ? X86.SCAN[k.charCodeAt(0)] : 0) || 0;
    if (k.length === 1) {
      var ch = k.charCodeAt(0);
      if (e.altKey && /[a-z0-9]/i.test(k)) return { a: 0, s: /[0-9]/.test(k) ? 0x78 + ("1234567890".indexOf(k)) : sc, name: "Alt+" + k.toUpperCase() };
      if (e.ctrlKey && /[a-z]/i.test(k)) return { a: k.toUpperCase().charCodeAt(0) - 64, s: sc, name: "Ctrl+" + k.toUpperCase() };
      if (ch > 255) return null;
      return { a: ch, s: sc, name: k };
    }
    return null;
  }


  /* ===== kind: sim (8086 stepper with console) ===== */
  LT.register("asm-sim", function (el, cfg) {
    var presets = cfg.presets || [{ name: "Hello", code: ".model small\n.stack 100h\n.data\nmsg db 'Hello$'\n.code\nmain proc\n  mov ax, @data\n  mov ds, ax\n  lea dx, msg\n  mov ah, 9\n  int 21h\n  mov ah, 4Ch\n  int 21h\nmain endp\nend main" }];
    var pc = new X86.PC(), asm = null, hist = [], timer = null, running = false, last = null, prevSnap = null, status = "";
    var ta = h("textarea.lt-mono.as-src", { spellcheck: "false", "aria-label": "Program" });
    var err = errBox(), st = h("p.as-st"), ex = h("div.lt-explain");
    var lst = h("div"), regs = h("div"), flags = h("div"), stk = h("div"), vars = h("div"), scr = h("pre.as-scr", { tabindex: "0", "aria-label": "Screen: click here and type to send keys" });
    var kin = LT.input("", { ph: "type keys here", label: "Keys" }), qinfo = h("small.lt-note");
    var speed = LT.select([["1", "Slow"], ["4", "Normal"], ["200", "Fast"], ["20000", "Very fast"]], cfg.speed || "4", null, "Speed");
    var bRun = LT.btn("Run", toggleRun, "primary");
    function load(p) { ta.value = p.code; build(p.input || ""); }
    function build(input) {
      stop(); err.textContent = ""; hist = []; last = null; prevSnap = null;
      asm = X86.assemble(ta.value);
      if (!asm.ok) { err.textContent = asm.errors.slice(0, 4).map(function (e) { return "Line " + e.line + ": " + e.msg; }).join("  "); status = "Fix the errors, then press Assemble."; asm = null; draw(); return; }
      pc.load(asm); if (input) pc.typeText(input.replace(/\\r/g, "\r"));
      status = asm.warnings.length ? asm.warnings.join(" ") : "Ready. Press Step to run one instruction.";
      draw();
    }
    function one() {
      if (!asm || pc.done) return false;
      var before = snapCpu(pc.cpu), I = pc.cpu.fetch(), L = asm.lineAt(pc.cpu.s[1], pc.cpu.ip);
      var rec = pc.step(); rec.line = L; rec.I = I;
      hist.push(rec); if (hist.length > 4000) hist.shift();
      last = rec; prevSnap = before;
      if (rec.res) {
        if (rec.res.wait) { hist.pop(); pc.steps--; last = hist[hist.length - 1] || null; prevSnap = null; status = rec.res.wait + " Type a key on the screen or in the box."; return false; }
        pc.done = rec.res; status = rec.res.stop || rec.res.err; return false;
      }
      return true;
    }
    function step() { stop(); one(); if (!pc.done && !(last && last.res && last.res.wait)) status = ""; draw(); }
    function back() {
      stop(); if (!hist.length) return;
      var rec = hist.pop(); pc.undo(rec); pc.done = null; last = hist[hist.length - 1] || null; prevSnap = null; status = "Went back one instruction."; draw();
    }
    function toggleRun() { if (running) { stop(); draw(); return; } if (!asm) return; if (pc.done) build(""); running = true; bRun.textContent = "Pause"; tick(); timer = setInterval(tick, 120); }
    function stop() { running = false; if (timer) { clearInterval(timer); timer = null; } bRun.textContent = "Run"; }
    function tick() {
      var n = +speed.value, ok = true;
      if (n === 1) { if (!(tick.k = ((tick.k || 0) + 1) % 4)) ok = one(); }
      else for (var i = 0; i < n && ok; i++) ok = one();
      if (!ok) { if (!(status && /Waiting/.test(status))) stop(); else if (!running) stop(); }
      if (ok) status = "Running…";
      draw();
    }
    function sendKey(a, s) { pc.key(a, s); if (status && /Waiting/.test(status)) { status = "Key received."; if (!running) { one(); } } draw(); }
    scr.addEventListener("keydown", function (e) {
      if (e.ctrlKey && /^[cv]$/i.test(e.key)) return;
      var k = biosKey(e); if (!k || k.none) return; e.preventDefault(); sendKey(k.a, k.s);
    });
    function typeBox() { var t = kin.value; kin.value = ""; for (var i = 0; i < t.length; i++) pc.key(t.charCodeAt(i) & 255); sendKey2(); }
    function sendKey2() { if (status && /Waiting/.test(status)) { status = "Keys received."; if (!running) one(); } draw(); }
    kin.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); typeBox(); pc.key(13); sendKey2(); } });
    function draw() {
      var c = pc.cpu;
      if (!asm) { st.textContent = status; lst.innerHTML = ""; regs.innerHTML = ""; flags.innerHTML = ""; stk.innerHTML = ""; vars.innerHTML = ""; return; }
      var L = asm.lineAt(c.s[1], c.ip);
      st.textContent = (pc.done ? "Finished. " : "Next: " + (L ? "line " + L.n + ", " + L.src : X86.disasm(c.fetch())) + ". ") + "Steps: " + hist.length + (status ? ". " + status : "");
      ex.innerHTML = last ? describe(last) : "";
      // listing around IP
      var code = asm.listing.filter(function (x) { return x.bytes.length && !x.data; }), k = -1;
      code.forEach(function (x, i) { if (L && x === L) k = i; });
      var a0 = Math.max(0, (k < 0 ? 0 : k) - 3), rows = code.slice(a0, a0 + 8);
      lst.innerHTML = "";
      lst.append(LT.table(["Line", "Offset", "Bytes", "Instruction"], rows.map(function (x) { return [x.n, hx(x.off, 4), x.bytes.map(function (b) { return hx(b, 2); }).join(" "), LT.esc(x.src)]; }), { hi: function (i) { return rows[i] === L; } }));
      regs.innerHTML = ""; regs.append(regGrid(c, prevSnap));
      flags.innerHTML = ""; flags.append(flagPills(c.f, prevSnap ? prevSnap.f : null));
      // stack
      var sp = c.r[4], rowsS = [], top = asm.sp;
      for (var i = 0; i < 6; i++) { var off = (sp + i * 2) & 0xFFFF; if (!asm.exe ? off >= 0xFFFE + 2 : off >= top) break; rowsS.push([hx(off, 4), hx(c.rd(c.s[2], off, 1), 4), i === 0 ? "← SP" : ""]); }
      stk.innerHTML = ""; stk.append(h("b", "Stack (SS:SP = " + hx(c.s[2], 4) + ":" + hx(sp, 4) + ")"), rowsS.length ? LT.table(["Offset", "Word", ""], rowsS) : h("p.lt-note", "The stack is empty."));
      // variables
      vars.innerHTML = "";
      if (asm.vars.length) {
        vars.append(h("b", "Variables"), LT.table(["Name", "Offset", "Value"], asm.vars.slice(0, 14).map(function (v) {
          var n = Math.min(v.count * v.type, 16), bytes = [], txt = "";
          for (var j = 0; j < n; j++) { var b = c.mem[((v.seg << 4) + v.off + j) & 0xFFFFF]; bytes.push(hx(b, 2)); txt += b >= 32 && b < 127 ? String.fromCharCode(b) : "."; }
          var val = v.type === 2 && v.count === 1 ? hx(c.rd(v.seg, v.off, 1), 4) + "h (" + c.rd(v.seg, v.off, 1) + ")" : bytes.join(" ") + (v.count * v.type > 16 ? " …" : "") + (v.type === 1 && n > 1 ? "  '" + LT.esc(txt) + "'" : v.type === 1 ? " (" + c.mem[((v.seg << 4) + v.off) & 0xFFFFF] + ")" : "");
          return [v.name, hx(v.off, 4), val];
        })));
      }
      screenPre(pc.scr, scr, { cursor: true });
      qinfo.textContent = pc.keys.length ? pc.keys.length + " key(s) waiting in the keyboard buffer." : "";
    }
    function describe(rec) {
      if (hist[hist.length - 1] !== rec) return "";
      var c = pc.cpu, ch = [];
      R16.forEach(function (n, k) { if (rec.r[k] !== c.r[k]) ch.push(n + " " + hx(rec.r[k], 4) + " → " + hx(c.r[k], 4)); });
      SR.forEach(function (n, k) { if (rec.s[k] !== c.s[k]) ch.push(n + " → " + hx(c.s[k], 4)); });
      X86.FLAGS.forEach(function (p) { if ((rec.f & p[1]) !== (c.f & p[1])) ch.push(p[0] + " → " + ((c.f & p[1]) ? 1 : 0)); });
      for (var i = 0; i < rec.log.length && i < 8; i += 2) ch.push("byte at " + hx(rec.log[i], 5) + "h ← " + hx(c.mem[rec.log[i]], 2));
      if (rec.log.length > 8) ch.push("more bytes");
      return "<b>" + LT.esc(rec.line ? rec.line.src : X86.disasm(rec.I)) + "</b>: " + (ch.length ? LT.esc(ch.join(", ")) : "nothing changed except IP") + ".";
    }
    var tools = LT.row(LT.btn("Assemble and reset", function () { build(""); }), LT.btn("◀ Back", back), LT.btn("Step ▶", step, "primary"), bRun, speed);
    el.append(presetSel(presets, function (p) { load(p); }, "Program") || "", ta, err, tools, st, ex,
      h("div.lt-split", h("div", h("b", "Code"), lst), h("div", h("b", "Registers"), regs, flags)),
      h("div.lt-split", h("div", stk), h("div", vars)),
      h("b", "Screen"), scr, LT.row(kin, LT.btn("Type", typeBox), LT.btn("Enter key", function () { pc.key(13); sendKey2(); }), LT.btn("Esc key", function () { pc.key(27, 1); sendKey2(); })), qinfo);
    load(presets[0]);
  });

  /* ===== kind: alu (one instruction: registers and flags, with reasons) ===== */

  LT.asm = { X86: X86, num: num, hexIn: hexIn, bin: bin, bits: bits, sgn: sgn, flagPills: flagPills, regGrid: regGrid, snapCpu: snapCpu, errBox: errBox, presetSel: presetSel, screenPre: screenPre, biosKey: biosKey };
})();
