/* asm-tools.js: COAL lab tools built on asm.js: flags calculator, number and ASCII converters, jump decider,
   addressing, stack and string visualisers, hand assembler, BIOS screen and keyboard. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  LT.load("asm").then(function () {
  var A = LT.asm, X86 = A.X86, num = A.num, hexIn = A.hexIn, bin = A.bin, bits = A.bits, sgn = A.sgn, flagPills = A.flagPills, regGrid = A.regGrid, snapCpu = A.snapCpu, errBox = A.errBox, presetSel = A.presetSel, screenPre = A.screenPre, biosKey = A.biosKey;
  var hx = X86.hx, R16 = X86.R16, R8 = X86.R8, SR = X86.SR;
  var EXPLAIN_UNDEF = "not defined by Intel after this instruction, so a program must not rely on it";
  function aluExplain(I, b4, c) {
    var op = I.op, w = I.w, mask = w ? 0xFFFF : 0xFF, top = w ? 15 : 7, nb = w ? 16 : 8, why = {};
    var get = function (o, snap) { var t = new X86.CPU(); t.r = snap.r.slice(); t.s = snap.s.slice(); t.f = snap.f; return o ? t.get(o) : 0; };
    var A = I.a ? get(I.a, b4) : 0, B = I.b ? get(I.b, b4) & mask : 0, cin = b4.f & 1, R = I.a && I.a.k !== "i" ? get(I.a, c) : 0;
    function zsp() {
      var lo = R & 255, ones = bin(lo, 8).replace(/[ 0]/g, "").length;
      why.ZF = R === 0 ? "the result is 0" : "the result " + hx(R, w ? 4 : 2) + "h is not 0";
      why.SF = "bit " + top + " (the sign bit) of the result is " + ((R >> top) & 1);
      why.PF = "the low byte " + hx(lo, 2) + "h = " + bin(lo, 8) + " has " + ones + " one bit" + (ones === 1 ? "" : "s") + " (" + (ones % 2 ? "odd, so PF = 0" : "even, so PF = 1") + ")";
    }
    var none = "this instruction does not change the flags";
    if (/^(MOV|XCHG|LEA|NOT|CBW|CWD|NOP)$/.test(op)) { ["CF", "ZF", "SF", "OF", "PF", "AF"].forEach(function (f) { why[f] = none; }); return why; }
    if (/^(ADD|ADC|SUB|SBB|CMP|INC|DEC|NEG)$/.test(op)) {
      var sub = /^(SUB|SBB|CMP|DEC|NEG)$/.test(op), a = A, b = B, ci = 0;
      if (op === "INC" || op === "DEC") b = 1; if (op === "NEG") { a = 0; b = A; } if (op === "ADC" || op === "SBB") ci = cin;
      var sa = sgn(a, w), sb = sgn(b, w), tr = sub ? sa - sb - ci : sa + sb + ci, lim = w ? 32767 : 127;
      if (op === "INC" || op === "DEC") why.CF = op + " never changes CF";
      else if (op === "NEG") why.CF = A ? "NEG sets CF = 1 whenever the operand is not 0" : "the operand is 0, so NEG leaves CF = 0";
      else if (!sub) why.CF = hx(a, w ? 4 : 2) + "h + " + hx(b, w ? 4 : 2) + "h" + (ci ? " + 1" : "") + " = " + hx(a + b + ci, w ? 5 : 3) + "h" + ((a + b + ci) > mask ? ": the sum needs " + (nb + 1) + " bits, so a carry comes out of bit " + top : ": it fits in " + nb + " bits, no carry out");
      else why.CF = (a < b + ci ? "as unsigned numbers " + a + " is less than " + (b + ci) + ", so a borrow is needed" : "as unsigned numbers " + a + " ≥ " + (b + ci) + ", no borrow");
      why.OF = "as signed numbers " + (op === "NEG" ? "-(" + sb + ")" : sa + (sub ? " - " : " + ") + (sb < 0 ? "(" + sb + ")" : sb) + (ci ? (sub ? " - 1" : " + 1") : "")) + " = " + tr + (tr > lim || tr < -lim - 1 ? ", which does not fit in " + (-lim - 1) + " to " + lim + ": signed overflow" : ", which fits in " + (-lim - 1) + " to " + lim);
      var la = a & 15, lb = b & 15;
      why.AF = sub ? "low nibbles " + hx(la, 1) + "h - " + hx(lb, 1) + "h" + (ci ? " - 1" : "") + (la < lb + ci ? " need a borrow from bit 4" : " need no borrow from bit 4") : "low nibbles " + hx(la, 1) + "h + " + hx(lb, 1) + "h" + (ci ? " + 1" : "") + " = " + hx(la + lb + ci, 2) + "h" + (la + lb + ci > 15 ? ": a carry goes from bit 3 to bit 4" : ": no carry from bit 3");
      zsp(); if (op === "CMP") why.ZF += " (CMP keeps only the flags, the destination is unchanged)";
      return why;
    }
    if (/^(AND|OR|XOR|TEST)$/.test(op)) {
      if (op === "TEST") R = (A & B) & mask;
      why.CF = why.OF = op + " always clears CF and OF"; why.AF = "AF is " + EXPLAIN_UNDEF + " (this simulator clears it)"; zsp();
      if (op === "TEST") why.ZF += " (TEST ANDs the operands, keeps only the flags)";
      return why;
    }
    if (/^(SHL|SHR|SAR|ROL|ROR|RCL|RCR)$/.test(op)) {
      var n = I.b.k === "one" ? 1 : b4.r[1] & 255;
      if (!n) { ["CF", "ZF", "SF", "OF", "PF", "AF"].forEach(function (f) { why[f] = "the count is 0, so nothing changes"; }); return why; }
      why.CF = "CF holds the last bit moved out" + (/^R[OC]/.test(op) && op[1] === "O" ? " (and copied round to the other end)" : "");
      why.OF = n === 1 ? ({ SHL: "for a count of 1, OF = 1 when the sign bit changed (new bit " + top + " XOR CF)", ROL: "for a count of 1, OF = new bit " + top + " XOR CF", RCL: "for a count of 1, OF = new bit " + top + " XOR CF", SHR: "for a count of 1, OF = the old sign bit", SAR: "SAR with a count of 1 always clears OF", ROR: "for a count of 1, OF = new bit " + top + " XOR new bit " + (top - 1), RCR: "for a count of 1, OF = new bit " + top + " XOR new bit " + (top - 1) })[op] : "OF is " + EXPLAIN_UNDEF + " for a count other than 1";
      if (op[0] === "R") { why.ZF = why.SF = why.PF = "rotates do not change ZF, SF or PF"; why.AF = "rotates do not change AF"; }
      else { zsp(); why.AF = "AF is " + EXPLAIN_UNDEF; }
      return why;
    }
    if (/^(MUL|IMUL)$/.test(op)) {
      var hi = w ? "DX" : "AH";
      why.CF = why.OF = op === "MUL" ? (c.f & 1 ? hi + " is not 0: the product needs the upper half" : hi + " is 0: the product fits in the lower half") : (c.f & 1 ? hi + " is more than the sign extension of the lower half: the product needs the upper half" : hi + " is only the sign extension of the lower half: the product fits");
      why.ZF = why.SF = why.PF = why.AF = EXPLAIN_UNDEF; return why;
    }
    if (/^(DIV|IDIV)$/.test(op)) { ["CF", "ZF", "SF", "OF", "PF", "AF"].forEach(function (f) { why[f] = "all flags are " + EXPLAIN_UNDEF; }); return why; }
    var fl = { CLC: "CF", STC: "CF", CMC: "CF", CLD: "DF", STD: "DF" }[op];
    ["CF", "ZF", "SF", "OF", "PF", "AF"].forEach(function (f) { why[f] = f === fl ? op + " sets CF directly" : none; });
    return why;
  }
  LT.register("asm-alu", function (el, cfg) {
    var presets = cfg.presets || [{ ins: "ADD AL, BL", AX: "0025", BX: "0015" }];
    var ins = LT.input(presets[0].ins, { label: "Instruction", ph: "ADD AL, BL" }); ins.style.minWidth = "12rem";
    var names = ["AX", "BX", "CX", "DX", "SI", "DI"], inp = {}, fchk = {}, err = errBox(), out = h("div"), cur = null;
    names.forEach(function (n) { inp[n] = hexIn(0, 4, null, n); });
    var fl = ["CF", "ZF", "SF", "OF", "PF", "AF", "DF"];
    var fbox = h("div.as-flags", fl.map(function (f) { fchk[f] = h("input", { type: "checkbox" }); return h("label.as-chk", fchk[f], f); }));
    function setP(p) { ins.value = p.ins; names.forEach(function (n) { inp[n].value = hx(p[n] ? num(/^[0-9a-f]+$/i.test(p[n]) ? p[n] + "h" : p[n], 1) : 0, 4); }); fl.forEach(function (f) { fchk[f].checked = (p.flags || "").indexOf(f) >= 0; }); run(); }
    function run() {
      err.textContent = ""; out.innerHTML = "";
      try {
        var a = X86.assemble("org 100h\n" + ins.value.replace(/;.*/, ""), {});
        if (!a.ok) throw new Error(a.errors[0].msg);
        var L = a.listing.filter(function (x) { return x.bytes.length; });
        if (L.length !== 1) throw new Error("Type one instruction.");
        var c = new X86.CPU(); a.load(c.mem); c.s = [0x700, 0x700, 0x700, 0x700]; c.ip = 0x100; c.r[4] = 0xFFFE;
        names.forEach(function (n) { var v = inp[n].value.trim(); c.r[R16.indexOf(n)] = num(/^[0-9a-f]+$/i.test(v) ? v + "h" : v, 1); });
        fl.forEach(function (f) { c.setf(X86[f], fchk[f].checked); });
        var I = c.fetch();
        if (/^(J|LOOP|CALL|RET|INT|PUSH|POP|IN$|OUT|HLT|IRET)/.test(I.op) || /^(MOVS|CMPS|STOS|LODS|SCAS)/.test(I.op)) throw new Error(I.op + " is not a register calculation: try it in the stepper.");
        if ((I.a && I.a.k === "m") || (I.b && I.b.k === "m")) throw new Error("This calculator works on registers and numbers only. Use a register instead of memory.");
        var b4 = snapCpu(c), res = c.step();
        if (res && res.err) throw new Error(res.err);
        cur = c; show(I, b4, c);
      } catch (e) { err.textContent = e.message; }
    }
    function show(I, b4, c) {
      var rows = names.map(function (n) { var k = R16.indexOf(n); return [n, hx(b4.r[k], 4), hx(c.r[k], 4), b4.r[k] !== c.r[k] ? "changed" : ""]; });
      out.append(h("b", "Registers"), LT.table(["", "Before", "After", ""], rows, { hi: function (i, r) { return r[3]; } }));
      if (I.a && I.a.k === "r") {
        var w = I.a.w, k = I.a.n, nb = w ? 16 : 8, name = w ? R16[k] : R8[k];
        var bv = w ? b4.r[k] : (k < 4 ? b4.r[k] & 255 : b4.r[k - 4] >> 8), av = w ? c.r[k] : c.g8(k);
        var tbl = [[name + " before", bits(bv, nb), hx(bv, w ? 4 : 2) + "h", bv, sgn(bv, w)]];
        if (I.b && I.b.k !== "one" && !(I.b.k === "r" && I.b.n === 1 && !I.b.w && /^(SH|SA|RO|RC)/.test(I.op))) { var t = new X86.CPU(); t.r = b4.r.slice(); var sv = t.get(I.b) & (w ? 0xFFFF : 0xFF); tbl.push(["source", bits(sv, nb), hx(sv, w ? 4 : 2) + "h", sv, sgn(sv, w)]); }
        tbl.push([name + " after", bits(av, nb), hx(av, w ? 4 : 2) + "h", av, sgn(av, w)]);
        var t2 = h("table.lt-tbl", h("thead", h("tr", ["", "Bits", "Hex", "Unsigned", "Signed"].map(function (x) { return h("th", x); }))), h("tbody", tbl.map(function (r) { return h("tr", r.map(function (x) { return h("td", x.nodeType ? x : String(x)); })); })));
        out.append(h("b", "Bits"), h("div.lt-tw", t2));
      }
      var why = aluExplain(I, b4, c);
      out.append(h("b", "Flags"), LT.table(["Flag", "Before", "After", "Why"], ["CF", "ZF", "SF", "OF", "PF", "AF"].map(function (f) { var m = X86[f]; return [f, (b4.f & m) ? 1 : 0, (c.f & m) ? 1 : 0, LT.esc(why[f] || "")]; }), { hi: function (i, r) { return r[1] !== r[2]; } }));
    }
    function chain() { if (!cur) return; names.forEach(function (n) { inp[n].value = hx(cur.r[R16.indexOf(n)], 4); }); fl.forEach(function (f) { fchk[f].checked = !!(cur.f & X86[f]); }); err.textContent = "The results are now the starting values. Type the next instruction."; out.innerHTML = ""; }
    ins.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
    el.append(presetSel(presets, setP) || "", LT.row(LT.field("Instruction", ins), LT.btn("Run it", run, "primary"), LT.btn("Use results as start", chain)),
      h("b", "Registers before (hex)"), LT.row.apply(null, names.map(function (n) { return LT.field(n, inp[n]); })), h("b", "Flags before"), fbox, err, out);
    setP(presets[0]);
  });

  /* ===== kind: number converter with working ===== */
  function chName(c) { var n = { 0: "NUL", 7: "BEL (bell)", 8: "BS (backspace)", 9: "TAB", 10: "LF (line feed)", 13: "CR (carriage return)", 27: "ESC", 32: "space", 36: "$ (end of a DOS string)", 127: "DEL" }; return n[c] || (c < 32 ? "control code" : c < 127 ? "'" + String.fromCharCode(c) + "'" : "extended code " + X86.glyph(c)); }
  LT.register("asm-num", function (el, cfg) {
    var inp = LT.input(cfg.value || "25", { label: "Value" }), err = errBox(), out = h("div"), steps = h("div");
    var base = LT.select([["auto", "As typed (25, -7, 1Fh, 1010b, 'A')"], ["10", "Decimal"], ["2", "Binary"], ["16", "Hex"], ["8", "Octal"], ["c", "ASCII character"]], "auto", go, "Read the value as");
    var wid = LT.select([["8", "8 bits (byte)"], ["16", "16 bits (word)"]], cfg.bits || "8", go, "Size");
    inp.addEventListener("input", go);
    function parse() {
      var s = inp.value.trim(), b = base.value, m;
      if (b === "auto") {
        var u = s.toUpperCase(), from = /^'.'$|^".?"$/.test(s) ? "c" : /H$|^[+-]?0X/.test(u) ? "16" : /^[+-]?[01]+B$/.test(u) ? "2" : /[OQ]$/.test(u) ? "8" : "10";
        return { v: num(s), from: from };
      }
      if (b === "c") { if (s.length !== 1) throw new Error("Type exactly one character."); return { v: s.charCodeAt(0), from: "c" }; }
      var neg = s[0] === "-", t = neg ? s.slice(1) : s, digits = "0123456789ABCDEF".slice(0, +b);
      if (!t || !new RegExp("^[" + digits + "]+$", "i").test(t)) throw new Error("\"" + s + "\" is not a base " + b + " number (digits " + digits[0] + " to " + digits.slice(-1) + ").");
      m = parseInt(t, +b); return { v: neg ? -m : m, from: b };
    }
    function go() {
      err.textContent = ""; out.innerHTML = ""; steps.innerHTML = "";
      var p; try { p = parse(); } catch (e) { err.textContent = e.message; return; }
      var n = +wid.value, lim = Math.pow(2, n), v = p.v;
      if (v >= lim || v < -lim / 2) { err.textContent = v + " does not fit in " + n + " bits (" + (-lim / 2) + " to " + (lim - 1) + ")." + (n === 8 ? " Choose 16 bits." : ""); return; }
      var u = v < 0 ? v + lim : v, s = sgn(u, n === 16);
      var asc = u < 256 ? (u >= 32 && u < 127 ? "'" + LT.esc(String.fromCharCode(u)) + "'" : chName(u)) : "two characters: " + LT.esc(chName(u >> 8) + " and " + chName(u & 255));
      out.append(h("div.lt-tw", h("table.lt-tbl", h("tbody",
        [["Binary", bits(u, n)], ["Hex", hx(u, n / 4) + "h"], ["Octal", u.toString(8) + "o"], ["Unsigned decimal", String(u)], ["Signed decimal (two's complement)", String(s)], ["ASCII", h("span", { html: asc })]].map(function (r) { return h("tr", h("th", r[0]), h("td", r[1].nodeType ? r[1] : r[1])); })))));
      var W = [];
      if (p.from === "10" || p.from === "c") {
        if (p.from === "c") W.push(h("p", "The character " + inp.value.trim() + " is stored as its ASCII code " + u + " (" + hx(u, 2) + "h)."));
        var a = Math.abs(v); divTable(a, 2); divTable(a, 16);
        if (v < 0) twos(-v, n);
      } else if (p.from === "2") {
        var parts = []; for (var i = n - 1; i >= 0; i--) if ((u >> i) & 1) parts.push(String(Math.pow(2, i)));
        W.push(h("p", h("b", "Binary to decimal: "), "add the place values of the 1 bits: " + (parts.join(" + ") || "0") + " = " + u + "."));
        nibbles(u, n);
      } else if (p.from === "16" || p.from === "8") {
        var bb = +p.from, ds = Math.abs(v).toString(bb).toUpperCase(), terms = [];
        for (var j = 0; j < ds.length; j++) { var d = parseInt(ds[j], bb), pw = ds.length - 1 - j; terms.push(d + "×" + Math.pow(bb, pw)); }
        W.push(h("p", h("b", (bb === 16 ? "Hex" : "Octal") + " to decimal: "), "each digit times its place value: " + terms.join(" + ") + " = " + Math.abs(v) + "."));
        if (bb === 16) nibbles(u, n);
        if (v < 0) twos(-v, n);
      }
      if (v >= 0 && s < 0) W.push(h("p", h("b", "As a signed number: "), "the top bit is 1, so it is negative. Invert the bits (" + bin(~u & (lim - 1), n) + ") and add 1: " + bin(-s, n) + " = " + (-s) + ". So " + hx(u, n / 4) + "h means " + s + "."));
      function divTable(a, b) {
        if (!a) { W.push(h("p", "0 is 0 in every base.")); return; }
        var rows = [], q = a, digs = "";
        while (q > 0) { var r = q % b; rows.push([q, "÷ " + b, Math.floor(q / b), b === 16 ? r + (r > 9 ? " = " + hx(r, 1) : "") : r]); digs = (b === 16 ? hx(r, 1) : r) + digs; q = Math.floor(q / b); }
        W.push(h("p", h("b", "Decimal to " + (b === 2 ? "binary" : "hex") + ": "), "divide by " + b + " again and again; the remainders, read from the last to the first, give " + digs + (b === 2 ? "b" : "h") + "."));
        W.push(LT.table(["Number", "", "Quotient", "Remainder"], rows));
      }
      function nibbles(x, n2) { var g = []; for (var i = n2 / 4 - 1; i >= 0; i--) g.push(bin((x >> (i * 4)) & 15, 4) + " = " + hx((x >> (i * 4)) & 15, 1)); W.push(h("p", h("b", "Binary and hex: "), "each hex digit is 4 bits: " + g.join(", ") + ", so " + bin(x, n2) + "b = " + hx(x, n2 / 4) + "h.")); }
      function twos(a, n2) { var L2 = Math.pow(2, n2), p1 = a, inv = (~a) & (L2 - 1); W.push(h("p", h("b", "Two's complement of -" + a + ": "), "write +" + a + " = " + bin(p1, n2) + ", invert every bit: " + bin(inv, n2) + ", add 1: " + bin((inv + 1) & (L2 - 1), n2) + " = " + hx((inv + 1) & (L2 - 1), n2 / 4) + "h.")); }
      steps.append.apply(steps, [h("b", "Working")].concat(W));
    }
    // practice questions
    var qtypes = cfg.practice || ["d2b", "b2d", "d2h", "h2d", "b2h"], rng = LT.rng((Date.now() & 0xFFFF) + 7), qa = null;
    var qtext = h("p.lt-qtext"), ans = LT.input("", { label: "Your answer" }), fb = h("p");
    function newQ() {
      var t = qtypes[Math.floor(rng() * qtypes.length)], v = 1 + Math.floor(rng() * 254), q;
      if (t === "d2b") q = ["Convert " + v + " to binary.", 2, v];
      else if (t === "b2d") q = ["Convert " + bin(v, 8).replace(/ /g, "") + "b to decimal.", 10, v];
      else if (t === "d2h") q = ["Convert " + v + " to hex.", 16, v];
      else if (t === "h2d") q = ["Convert " + hx(v, 2) + "h to decimal.", 10, v];
      else if (t === "b2h") q = ["Convert " + bin(v, 8).replace(/ /g, "") + "b to hex.", 16, v];
      else if (t === "neg") { v = 1 + Math.floor(rng() * 127); q = ["Write -" + v + " as an 8-bit two's complement hex byte.", 16, 256 - v]; }
      else { v = 65 + Math.floor(rng() * 26) + (rng() < 0.5 ? 32 : 0); q = ["What is the ASCII code of '" + String.fromCharCode(v) + "' in hex?", 16, v]; }
      qa = q; qtext.textContent = q[0]; ans.value = ""; fb.textContent = "";
    }
    function check() {
      if (!qa) return;
      var s = ans.value.trim().toUpperCase().replace(/^0X/, "").replace(/[HBD]$/, qa[1] === 16 ? "" : "").replace(/\s/g, "");
      if (qa[1] === 2) s = s.replace(/B$/, ""); if (qa[1] === 16) s = s.replace(/H$/, "");
      var ok = s !== "" && new RegExp("^[" + "0123456789ABCDEF".slice(0, qa[1]) + "]+$").test(s) && parseInt(s, qa[1]) === qa[2];
      var right = qa[1] === 2 ? bin(qa[2], 8).replace(/ /g, "") + "b" : qa[1] === 16 ? hx(qa[2], 2) + "h" : String(qa[2]);
      fb.innerHTML = ok ? '<b class="lt-good">Correct.</b>' : '<b class="lt-badc">Not quite.</b> The answer is ' + right + ". The working is shown above.";
      if (!ok) { inp.value = qa[0].match(/Convert (\S+) to/) ? qa[0].match(/Convert (\S+) to/)[1].replace(/\.$/, "") : "-" + (256 - qa[2]); base.value = "auto"; wid.value = "8"; go(); }
    }
    ans.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    var pills = (cfg.presets || []).map(function (p) { return LT.btn(p, function () { inp.value = p; base.value = "auto"; go(); }, "ghost"); });
    el.append(LT.row(LT.field("Value", inp), LT.field("Read the value as", base), LT.field("Size", wid)), pills.length ? h("div.lt-acts", h("small", "Examples: "), pills) : "", err, out, steps,
      h("details", { open: cfg.practiceOpen ? true : null }, h("summary", "Practise: convert, then check"), qtext, LT.row(ans, LT.btn("Check", check, "primary"), LT.btn("New question", newQ)), fb));
    newQ(); go();
  });

  /* ===== kind: ASCII explorer ===== */
  LT.register("asm-ascii", function (el, cfg) {
    var t = LT.input(cfg.text != null ? cfg.text : "Hello$", { label: "Text", mono: true }), cells = h("div.lt-cells"), db = h("div.lt-out"), det = h("div.lt-explain"), grid = h("div.as-grid", { role: "group", "aria-label": "ASCII table" });
    function show() {
      var s = t.value; cells.innerHTML = "";
      var codes = []; for (var i = 0; i < s.length && i < 40; i++) codes.push(s.charCodeAt(i) & 255);
      codes.forEach(function (c) { cells.appendChild(h("div.lt-cell", h("b", c === 32 ? "␠" : String.fromCharCode(c)), h("small", hx(c, 2) + "h"), h("small", String(c)))); });
      if (!codes.length) { db.textContent = "Type some text."; return; }
      var q = s.indexOf("'") < 0 ? "'" + s + "'" : '"' + s + '"';
      db.textContent = "msg DB " + q + "\nmsg DB " + codes.map(function (c) { return (c > 159 ? "0" : /^[A-F]/.test(hx(c, 2)) ? "0" : "") + hx(c, 2) + "h"; }).join(", ") + "\nmsg DB " + codes.join(", ");
    }
    function pick(c, btn) {
      [].forEach.call(grid.children, function (b) { b.classList.toggle("on", b === btn); });
      var ch = String.fromCharCode(c), extra = "";
      if (c >= 65 && c <= 90) extra = " Lower case '" + String.fromCharCode(c + 32) + "' is " + hx(c + 32, 2) + "h: add 20h (or OR with 20h).";
      else if (c >= 97 && c <= 122) extra = " Upper case '" + String.fromCharCode(c - 32) + "' is " + hx(c - 32, 2) + "h: subtract 20h (or AND with 0DFh).";
      else if (c >= 48 && c <= 57) extra = " As a digit its value is " + hx(c, 2) + "h - 30h = " + (c - 48) + ".";
      det.innerHTML = "<b>" + LT.esc(c === 32 ? "space" : "'" + ch + "'") + "</b> = " + c + " = " + hx(c, 2) + "h = " + bin(c, 8) + "b." + LT.esc(extra);
    }
    for (var c = 32; c < 127; c++) (function (c) { var b = h("button", { type: "button", title: hx(c, 2) + "h", onclick: function () { pick(c, b); } }, c === 32 ? "␠" : String.fromCharCode(c)); grid.appendChild(b); })(c);
    t.addEventListener("input", show);
    var ctl = LT.table(["Code", "Name", "What it does"], [["07h", "BEL", "beeps"], ["08h", "BS", "moves the cursor back one place"], ["09h", "TAB", "moves to the next tab stop"], ["0Ah", "LF", "line feed: down one line"], ["0Dh", "CR", "carriage return: back to column 0"], ["1Bh", "ESC", "the Esc key"], ["20h", "space", "a blank"], ["24h", "$", "ends a string for INT 21h function 09h"]]);
    el.append(LT.field("Text", t), cells, h("b", "Three ways to write it with DB"), db, h("b", "Printable ASCII (20h to 7Eh): click a character"), h("small.lt-note", "Rows go 16 at a time: the first row is 20h to 2Fh, the next 30h to 3Fh, and so on."), grid, det, h("details", h("summary", "Control codes and the $ sign"), ctl));
    show(); pick(cfg.pick || 65, grid.children[(cfg.pick || 65) - 32]);
  });

  /* ===== kind: conditional jump decider ===== */
  var JROWS = [["JE", "JZ", "ZF = 1", "Equal"], ["JNE", "JNZ", "ZF = 0", "Equal"], ["JA", "JNBE", "CF = 0 and ZF = 0", "Unsigned"], ["JAE", "JNB, JNC", "CF = 0", "Unsigned"], ["JB", "JNAE, JC", "CF = 1", "Unsigned"], ["JBE", "JNA", "CF = 1 or ZF = 1", "Unsigned"],
    ["JG", "JNLE", "ZF = 0 and SF = OF", "Signed"], ["JGE", "JNL", "SF = OF", "Signed"], ["JL", "JNGE", "SF ≠ OF", "Signed"], ["JLE", "JNG", "ZF = 1 or SF ≠ OF", "Signed"], ["JS", "", "SF = 1", "One flag"], ["JNS", "", "SF = 0", "One flag"], ["JO", "", "OF = 1", "One flag"], ["JNO", "", "OF = 0", "One flag"], ["JP", "JPE", "PF = 1", "One flag"], ["JNP", "JPO", "PF = 0", "One flag"]];
  LT.register("asm-jcc", function (el, cfg) {
    var A = LT.input(cfg.a || "5", { label: "A" }), B = LT.input(cfg.b || "-3", { label: "B" }), err = errBox(), info = h("div"), tbl = h("div"), fb = h("p");
    var wid = LT.select([["8", "8 bits"], ["16", "16 bits"]], cfg.bits || "8", go, "Size");
    var mode = LT.select([["cmp", "CMP A, B"], ["flags", "Set the flags myself"]], "cmp", go, "Flags from");
    var fchk = {}; ["CF", "ZF", "SF", "OF", "PF"].forEach(function (f) { fchk[f] = h("input", { type: "checkbox", onchange: go }); });
    var fbox = h("div.as-flags", Object.keys(fchk).map(function (f) { return h("label.as-chk", fchk[f], f); }));
    var pred = h("input", { type: "checkbox", onchange: go }); pred.checked = !!cfg.predict;
    var guesses = {}, shown = !cfg.predict;
    [A, B].forEach(function (x) { x.addEventListener("input", go); });
    function go() {
      err.textContent = ""; info.innerHTML = ""; tbl.innerHTML = ""; fb.textContent = "";
      var c = new X86.CPU(), w = wid.value === "16" ? 1 : 0, n = w ? 16 : 8;
      fbox.hidden = mode.value !== "flags"; A.parentNode.hidden = B.parentNode.hidden = mode.value === "flags";
      if (mode.value === "cmp") {
        var a, b; try { a = num(A.value, w); b = num(B.value, w); } catch (e) { err.textContent = e.message; return; }
        var r = c.sub(a, b, 0, w);
        var ua = a, ub = b, sa = sgn(a, w), sb = sgn(b, w);
        info.append(h("p", "CMP computes A - B = " + hx(a, n / 4) + "h - " + hx(b, n / 4) + "h = " + hx(r, n / 4) + "h, keeps only the flags:"), flagPills(c.f, null, X86.FLAGS.slice(0, 5)),
          h("p", "Read as unsigned: A = " + ua + ", B = " + ub + ", so A is " + (ua === ub ? "equal to" : ua > ub ? "above" : "below") + " B. Read as signed: A = " + sa + ", B = " + sb + ", so A is " + (sa === sb ? "equal to" : sa > sb ? "greater than" : "less than") + " B."));
      } else { Object.keys(fchk).forEach(function (f) { c.setf(X86[f], fchk[f].checked); }); }
      var rows = JROWS.map(function (j) { return { j: j, t: c.cond(X86.JAL[j[0]]) }; });
      shown = !pred.checked || shown === "check";
      var t = h("table.lt-tbl", h("thead", h("tr", ["Group", "Jump", "Also", "Jumps when", pred.checked ? "Your guess" : "", "Jumps here?"].map(function (x) { return h("th", x); }))));
      var tb = h("tbody");
      rows.forEach(function (r) {
        var g = guesses[r.j[0]], gb = null;
        if (pred.checked) gb = h("button.lt-pill" + (g === true ? ".on" : ""), { type: "button", onclick: function () { guesses[r.j[0]] = !guesses[r.j[0]]; if (shown === "check") shown = false; go(); } }, g ? "jumps" : "no jump");
        var res = shown ? (r.t ? "yes" : "no") : "?", cls = shown && pred.checked ? (!!g === r.t ? ".ok" : ".bad") : "";
        var tr = h("tr", h("td", r.j[3]), h("td", h("code", r.j[0])), h("td", r.j[1]), h("td", r.j[2]), h("td", gb || ""), h("td", h("span.lt-pill" + (shown && r.t ? ".on" : "") + cls, res)));
        if (shown && r.t) tr.className = "hi";
        tb.appendChild(tr);
      });
      t.appendChild(tb); tbl.append(h("div.lt-tw", t));
      if (pred.checked) {
        if (shown) { var right = rows.filter(function (r) { return !!guesses[r.j[0]] === r.t; }).length; fb.innerHTML = "You got <b>" + right + " of " + rows.length + "</b> right. Green pills match, red ones do not."; }
        tbl.append(LT.btn("Check my guesses", function () { shown = "check"; go(); }, "primary"));
      }
    }
    var pills = (cfg.presets || []).map(function (p) { return LT.btn(p.name || (p.a + " vs " + p.b), function () { mode.value = "cmp"; A.value = p.a; B.value = p.b; if (p.bits) wid.value = p.bits; guesses = {}; shown = false; go(); }, "ghost"); });
    el.append(LT.row(LT.field("Flags from", mode), LT.field("A", A), LT.field("B", B), LT.field("Size", wid)), fbox, pills.length ? h("div.lt-acts", h("small", "Examples: "), pills) : "",
      h("label.as-chk", pred, "Let me guess which jumps are taken first"), err, info, tbl, fb);
    go();
  });

  /* ===== kind: effective address and physical address ===== */
  LT.register("asm-ea", function (el, cfg) {
    var vars = cfg.vars || [["num1", "db 25h"], ["num2", "db 40h"], ["array", "db 10h, 20h, 30h, 40h"]];
    var regs = {}, err = errBox(), out = h("div"), mem = h("div");
    var R = cfg.regs || { BX: "0002", BP: "0000", SI: "0001", DI: "0000", SS: "0800" };
    ["BX", "BP", "SI", "DI", "SS"].forEach(function (n) { regs[n] = hexIn(num(R[n] + "h"), 4, go, n); });
    var op = LT.input(cfg.op || "[BX+SI]", { label: "Operand" }); op.addEventListener("input", go);
    var size = LT.select([["0", "byte (MOV AL, …)"], ["1", "word (MOV AX, …)"]], "0", go, "Size");
    function go() {
      err.textContent = ""; out.innerHTML = ""; mem.innerHTML = "";
      var w = +size.value, src = ".model small\n.data\n" + vars.map(function (v) { return v[0] + " " + v[1]; }).join("\n") + "\n.code\nmov " + (w ? "ax" : "al") + ", " + op.value.replace(/;.*/, "") + "\nend";
      var a = X86.assemble(src);
      var c = new X86.CPU(); a.ok && a.load(c.mem);
      try { ["BX", "BP", "SI", "DI"].forEach(function (n) { c.r[R16.indexOf(n)] = num(regs[n].value + "h", 1); }); c.s[2] = num(regs.SS.value + "h", 1); } catch (e) { err.textContent = e.message; return; }
      var ds = a.ok ? a.syms["@_DATA"].v : 0x710; c.s[3] = ds; c.s[0] = ds;
      showMem(c, ds, null);
      if (!a.ok) { err.textContent = a.errors[0].msg; return; }
      var L = a.listing.filter(function (x) { return x.bytes.length && !x.data; })[0], I = X86.decode(function (x) { return c.mem[x]; }, a.cs, L.off), m = I.b;
      if (m.k !== "m") { out.append(h("p", m.k === "r" ? "That is register addressing: the value comes from a register, no memory is read." : "That is immediate addressing: the number is part of the instruction itself, no memory is read.")); return; }
      var ea = c.ea(m), sg = c.segOf(m), seg = c.s[sg], phys = c.lin(seg, ea), parts = [];
      var mode = m.direct ? "Direct" : m.mod === 0 && m.rm > 3 ? "Register indirect" : m.rm > 3 ? (m.rm === 6 || m.rm === 7 ? "Based" : "Indexed") : "Based indexed" + (m.disp ? " with displacement" : "");
      var key = m.direct ? [] : X86.memText({ rm: m.rm, disp: 0, seg: -1 }).replace(/[\[\]]/g, "").split("+");
      key.forEach(function (rn) { parts.push(rn + " (" + hx(c.r[R16.indexOf(rn)], 4) + ")"); });
      if (m.disp || m.direct) parts.push("displacement " + hx(m.disp & 0xFFFF, 4));
      var why = m.seg >= 0 ? "you wrote the segment override " + SR[sg] + ":" : sg === 2 ? "BP is the base, and BP addresses the stack" : "DS is the default for data";
      var val = c.rd(seg, ea, w);
      out.append(LT.table(null, [
        ["Addressing mode", mode],
        ["Machine code", L.bytes.map(function (b) { return hx(b, 2); }).join(" ")],
        ["Effective address (offset)", parts.join(" + ") + " = <b>" + hx(ea, 4) + "h</b>"],
        ["Segment", SR[sg] + " = " + hx(seg, 4) + "h, because " + why],
        ["Physical address", hx(seg, 4) + "h × 10h + " + hx(ea, 4) + "h = " + hx(seg << 4, 5) + "h + " + hx(ea, 4) + "h = <b>" + hx(phys, 5) + "h</b>"],
        [(w ? "AX" : "AL") + " receives", hx(val, w ? 4 : 2) + "h" + (w ? " (low byte " + hx(val & 255, 2) + " from " + hx(ea, 4) + ", high byte " + hx(val >> 8, 2) + " from " + hx((ea + 1) & 0xFFFF, 4) + ": little-endian)" : "")]
      ]));
      showMem(c, ds, sg === 3 ? [ea, w ? ea + 1 : ea] : null);
    }
    function showMem(c, ds, hi) {
      var total = 0, cells = h("div.lt-cells"); mem.innerHTML = "";
      var a2 = X86.assemble(".model small\n.data\n" + vars.map(function (v) { return v[0] + " " + v[1]; }).join("\n") + "\n.code\nnop\nend");
      if (!a2.ok) return;
      a2.vars.forEach(function (v) { total = Math.max(total, v.off + v.count * v.type); });
      var names = {}; a2.vars.forEach(function (v) { vars.forEach(function (x) { if (x[0].toUpperCase() === v.name) names[v.off] = x[0]; }); });
      for (var i = 0; i < Math.min(total, 24); i++) cells.appendChild(h("div.lt-cell" + (hi && i >= hi[0] && i <= hi[1] ? ".swap" : ""), h("small", hx(i, 4)), hx(c.rd(ds, i, 0), 2), h("small", names[i] || "")));
      mem.append(h("b", "Data segment (DS = " + hx(ds, 4) + "h): offset, byte, name"), cells);
    }
    var pills = (cfg.presets || ["15h", "BL", "[num1]", "[BX]", "[BX+02h]", "[SI+01h]", "array[SI]", "[BX+SI]", "[BP+2]", "[BX+BP]", "[SI+DI]", "[AX]"]).map(function (p) { return LT.btn(p, function () { op.value = p; go(); }, "ghost"); });
    // segment:offset calculator
    var sIn = hexIn(0x0000, 4, calc, "Segment"), oIn = hexIn(0x1000, 4, calc, "Offset"), pOut = h("p");
    if (cfg.seg) sIn.value = cfg.seg; if (cfg.off) oIn.value = cfg.off;
    function calc() {
      try {
        var s = num(sIn.value + "h", 1), o = num(oIn.value + "h", 1), p = ((s << 4) + o) & 0xFFFFF;
        pOut.innerHTML = hx(s, 4) + ":" + hx(o, 4) + " → " + hx(s, 4) + "<b>0</b>h + " + hx(o, 4) + "h = <b>" + hx(p, 5) + "h</b>. Other names for the same byte: " + (function () { var l = [], k = hx(s, 4) + ":" + hx(o, 4); [s + 1, s + 0x10, s + 0x100, p >> 4].forEach(function (s2) { var o2 = p - (s2 << 4); if (s2 > 0xFFFF || o2 < 0 || o2 > 0xFFFF) return; var t = hx(s2, 4) + ":" + hx(o2, 4); if (t !== k && l.indexOf(t) < 0) l.push(t); }); return l; })().join(", ") + ".";
      } catch (e) { pOut.textContent = e.message; }
    }
    var segPart = h("div", h("b", "Segment:offset to physical address"), LT.row(LT.field("Segment", sIn), LT.field("Offset", oIn)), pOut);
    if (cfg.mode === "phys") { el.append(segPart); calc(); return; }
    el.append(h("b", "Registers (hex)"), LT.row.apply(null, ["BX", "BP", "SI", "DI", "SS"].map(function (n) { return LT.field(n, regs[n]); })),
      LT.row(LT.field("Source operand", op), LT.field("Size", size)), h("div.lt-acts", h("small", "Try: "), pills), err, out, mem, h("details", h("summary", "Segment:offset calculator"), segPart));
    go(); calc();
  });

  /* ===== kind: stack and procedures visualiser (trace of a short .COM program) ===== */
  LT.register("asm-stack", function (el, cfg) {
    var presets = cfg.presets || [];
    var ta = h("textarea.lt-mono.as-src", { spellcheck: "false", "aria-label": "Program" }), err = errBox();
    var view = h("div.lt-split"), ex = h("div.lt-explain"), frames = [], player;
    function build() {
      err.textContent = ""; frames = [];
      var a = X86.assemble(ta.value);
      if (!a.ok) { err.textContent = a.errors.slice(0, 3).map(function (e) { return "Line " + e.line + ": " + e.msg; }).join("  "); player.reset(1); return; }
      var pc = new X86.PC(); pc.load(a); pc.typeText(cfg.input || "");
      var top = a.sp, ann = {}, deep = 0;
      function shot(text, L) {
        var c = pc.cpu, words = [];
        frames.push({ r: c.r.slice(), ip: c.ip, f: c.f, mem: null, ann: JSON.parse(JSON.stringify(ann)), out: pc.scr.lines().slice(0, pc.scr.used()).join("\n").replace(/\s+$/, ""), text: text, line: L, words: words });
        for (var o = top; o >= Math.max(top - 64, 0); o -= 2) words.push([o, c.rd(c.s[2], o, 1)]);
      }
      shot("Start: SP = " + hx(top, 4) + "h. The stack grows down from here.", null);
      for (var k = 0; k < 400; k++) {
        var c = pc.cpu, I = c.fetch(), L = a.lineAt(c.s[1], c.ip), sp0 = c.r[4], bp0 = c.r[5], ip0 = c.ip;
        var rec = pc.step(); if (rec.res && rec.res.wait) break;
        var sp = c.r[4], src = L ? L.src.replace(/\s*;.*$/, "") : X86.disasm(I), t;
        var dd = (top - sp) & 0xFFFF; if (dd < 0x8000 && dd > deep) deep = dd;
        if (I.op === "PUSH" || I.op === "PUSHF") { ann[sp] = (I.op === "PUSHF" ? "flags" : X86.disasm(I).replace("PUSH ", "")) ; t = src + ": SP goes down by 2 (" + hx(sp0, 4) + " → " + hx(sp, 4) + ") and the word " + hx(c.rd(c.s[2], sp, 1), 4) + " is stored at SS:" + hx(sp, 4) + "."; }
        else if (I.op === "POP" || I.op === "POPF") t = src + ": the word " + hx(c.rd(c.s[2], sp0, 1), 4) + " at SS:" + hx(sp0, 4) + " goes into " + (I.op === "POPF" ? "the flags" : X86.disasm(I).replace("POP ", "")) + ", then SP goes up by 2 (" + hx(sp, 4) + "). The old word stays in memory but is no longer on the stack.";
        else if (I.op === "CALL") { ann[sp] = "return to " + hx(c.rd(c.s[2], sp, 1), 4); t = src + ": pushes the return address " + hx(c.rd(c.s[2], sp, 1), 4) + "h (the instruction after the CALL) and jumps to " + hx(c.ip, 4) + "h."; }
        else if (I.op === "RET") t = src + ": pops " + hx(c.ip, 4) + "h into IP, so the CPU goes back to the caller" + (I.a ? ", then adds " + I.a.v + " to SP to drop the parameters" : "") + ". SP = " + hx(sp, 4) + ".";
        else {
          var ch = []; R16.forEach(function (n, i) { if (rec.r[i] !== c.r[i]) ch.push(n + " = " + hx(c.r[i], 4)); });
          t = src + (ch.length ? ": " + ch.join(", ") : "") + ".";
          if (/BP,\s*SP/i.test(src)) t += " BP now marks this stack frame: [BP+2] is the return address, [BP+4] the last parameter pushed.";
        }
        shot(t, L);
        if (rec.res) { frames[frames.length - 1].text += " " + (rec.res.stop || rec.res.err); break; }
      }
      frames.forEach(function (f) { f.deep = deep; f.top = top; });
      player.reset(frames.length);
    }
    function render(i) {
      var f = frames[i]; view.innerHTML = ""; if (!f) return;
      var col = h("div.as-stack");
      f.words.forEach(function (wd) {
        if (((f.top - wd[0]) & 0xFFFF) > f.deep + 2) return;
        var off = wd[0], cls = off === f.r[4] ? ".sp" : off < f.r[4] ? ".dim" : "";
        var marks = (off === f.r[4] ? "← SP " : "") + (off === f.r[5] && f.r[5] ? "← BP" : "");
        col.appendChild(h("div.as-sw" + cls, h("span", hx(off, 4)), h("b", hx(wd[1], 4)), h("small", h("span.as-ptr", marks), " ", f.ann[off] || (off === f.words[0][0] ? "(top of the stack area)" : ""))));
      });
      var regs = LT.table(["AX", "BX", "CX", "DX", "SP", "BP", "IP"], [[hx(f.r[0], 4), hx(f.r[3], 4), hx(f.r[1], 4), hx(f.r[2], 4), hx(f.r[4], 4), hx(f.r[5], 4), hx(f.ip, 4)]]);
      view.append(h("div", h("b", "Stack (SS:offset, word): higher addresses on top"), col), h("div", h("b", "Registers"), regs, f.line ? h("p.as-st", "Line " + f.line.n + ": " + f.line.src) : "", f.out ? h("pre.as-scr", f.out) : ""));
      ex.textContent = f.text;
    }
    player = LT.player({ frames: 1, render: render, ms: 900 });
    el.append(presetSel(presets, function (p) { ta.value = p.code; build(); }, "Program") || "", ta, LT.row(LT.btn("Load my program", build)), err, player.el, ex, view);
    ta.value = presets.length ? presets[0].code : "org 100h\nmov ax, 1234h\npush ax\npop bx\nret";
    build();
  });

  /* ===== kind: string instructions animated ===== */
  LT.register("asm-str", function (el, cfg) {
    var P = cfg.presets || [{ name: "REP MOVSB", ins: "MOVSB", rep: "REP", src: "PAKISTAN", dst: "........", cx: 8, df: 0, al: "T" }];
    var ins = LT.select(["MOVSB", "MOVSW", "STOSB", "LODSB", "CMPSB", "SCASB"], P[0].ins, build, "Instruction");
    var rep = LT.select(["none", "REP", "REPE", "REPNE"], P[0].rep, build, "Prefix");
    var src = LT.input(P[0].src, { label: "Source string (DS:SI)" }), dst = LT.input(P[0].dst, { label: "Destination (ES:DI)" });
    var cx = LT.input(P[0].cx, { size: 4, label: "CX" }), al = LT.input(P[0].al, { size: 3, label: "AL" }), df = LT.select([["0", "CLD (DF = 0, forward)"], ["1", "STD (DF = 1, backward)"]], String(P[0].df), build, "Direction");
    [src, dst, cx, al].forEach(function (x) { x.addEventListener("change", build); });
    var err = errBox(), view = h("div"), ex = h("div.lt-explain"), frames = [], player;
    function build() {
      err.textContent = ""; frames = [];
      var op = ins.value.slice(0, 4), w = ins.value[4] === "W" ? 2 : 1, pre = rep.value, d = df.value === "1" ? -w : w;
      var S = src.value.split("").map(function (c) { return c.charCodeAt(0) & 255; }), D = dst.value.split("").map(function (c) { return c.charCodeAt(0) & 255; });
      while (D.length < S.length && /MOVS|STOS/.test(op)) D.push(46);
      var n; try { n = num(cx.value, 1); } catch (e) { err.textContent = e.message; return; }
      var a = al.value.length === 1 ? al.value.charCodeAt(0) : (function () { try { return num(al.value, 0); } catch (e) { return 0; } })();
      if ((pre === "REPE" || pre === "REPNE") && !/CMPS|SCAS/.test(op)) { err.textContent = pre + " is meant for CMPSB and SCASB. With " + ins.value + " it acts like REP."; }
      if (pre === "REP" && /CMPS|SCAS/.test(op)) err.textContent = "With CMPSB or SCASB, REP is the same as REPE.";
      var si = d < 0 ? Math.max(S.length - w, 0) : 0, di = d < 0 ? Math.max((/SCAS|STOS/.test(op) ? D.length : S.length) - w, 0) : 0, zf = 0, it = 0;
      if (/SCAS|CMPS/.test(op) && d < 0) di = Math.max(D.length - w, 0);
      function snap(t, act) { frames.push({ S: S.slice(), D: D.slice(), si: si, di: di, cx: n, al: a, zf: zf, t: t, act: act || [] }); }
      snap("Start: SI = " + si + ", DI = " + di + ", CX = " + n + ", DF = " + df.value + ". Each step moves SI and/or DI by " + Math.abs(d) + " " + (d > 0 ? "forward" : "backward") + ".");
      var guard = 0;
      do {
        if (pre !== "none" && n === 0) { snap("CX = 0, so the repeat stops before doing anything more."); break; }
        if (guard++ > 64) { snap("Stopped here to keep the animation short."); break; }
        var t = "", rd = function (arr, i) { return w === 2 ? (arr[i] || 0) | ((arr[i + 1] || 0) << 8) : arr[i] || 0; };
        if ((/MOVS|LODS|CMPS/.test(op) && (si < 0 || si >= S.length)) || (/MOVS|STOS|CMPS|SCAS/.test(op) && (di < 0 || di >= Math.max(D.length, 1)))) { snap("SI or DI has left the strings shown, so the animation stops. Check CX and the direction."); break; }
        var act = [];
        if (op === "MOVS") { D[di] = S[si]; if (w === 2) D[di + 1] = S[si + 1]; t = "MOVS copies " + show(rd(S, si), w) + " from DS:SI (" + si + ") to ES:DI (" + di + ")."; act = ["s" + si, "d" + di]; si += d; di += d; }
        else if (op === "STOS") { D[di] = a & 255; t = "STOSB stores AL (" + show(a, 1) + ") at ES:DI (" + di + ")."; act = ["d" + di]; di += d; }
        else if (op === "LODS") { a = S[si]; t = "LODSB loads the byte at DS:SI (" + si + ") into AL: AL = " + show(a, 1) + "."; act = ["s" + si]; si += d; }
        else if (op === "CMPS") { zf = rd(S, si) === rd(D, di) ? 1 : 0; t = "CMPSB compares DS:SI (" + show(rd(S, si), w) + ") with ES:DI (" + show(rd(D, di), w) + "): " + (zf ? "equal, ZF = 1." : "different, ZF = 0."); act = ["s" + si, "d" + di]; si += d; di += d; }
        else if (op === "SCAS") { zf = (a & 255) === D[di] ? 1 : 0; t = "SCASB compares AL (" + show(a, 1) + ") with ES:DI (" + show(D[di], 1) + "): " + (zf ? "a match, ZF = 1." : "no match, ZF = 0."); act = ["d" + di]; di += d; }
        if (pre !== "none") { n = (n - 1) & 0xFFFF; t += " CX goes down to " + n + "."; }
        var stopZ = (pre === "REPE" || (pre === "REP" && /CMPS|SCAS/.test(op))) && /CMPS|SCAS/.test(op) && !zf, stopNZ = pre === "REPNE" && /CMPS|SCAS/.test(op) && zf;
        if (stopZ) t += " ZF = 0, so REPE stops here.";
        if (stopNZ) t += " ZF = 1, so REPNE stops here.";
        snap(t, act);
        if (pre === "none" || stopZ || stopNZ) break;
      } while (true);
      var L = frames[frames.length - 1];
      if (/SCAS/.test(op) && pre === "REPNE") L.t += L.zf ? " Found: the match is at index " + (L.di - d) + " (DI has already moved past it)." : " Not found.";
      if (/CMPS/.test(op) && pre !== "none") L.t += L.zf ? " The strings are equal over the compared length." : " The strings differ at index " + (L.si - d) + ".";
      player.reset(frames.length);
    }
    function show(v, w) { return w === 2 ? hx(v, 4) + "h" : "'" + String.fromCharCode(v) + "' (" + hx(v, 2) + "h)"; }
    function row(arr, ptr, tag, act, name) {
      return h("div", h("small", name), h("div.lt-cells", arr.map(function (c, i) {
        var on = act.indexOf(tag + i) >= 0;
        return h("div.lt-cell" + (on ? ".swap" : i === ptr ? ".cmp" : ""), h("small", String(i)), c === 32 ? "␠" : String.fromCharCode(c), i === ptr ? h("small.as-ptr", tag === "s" ? "SI" : "DI") : h("small", " "));
      })));
    }
    function render(i) {
      var f = frames[i]; view.innerHTML = ""; if (!f) return;
      var op = ins.value;
      if (/MOVS|LODS|CMPS/.test(op)) view.append(row(f.S, f.si, "s", f.act, "Source, DS:SI"));
      if (/MOVS|STOS|CMPS|SCAS/.test(op)) view.append(row(f.D, f.di, "d", f.act, "Destination, ES:DI"));
      view.append(LT.stats([["SI", f.si], ["DI", f.di], ["CX", f.cx], ["AL", hx(f.al & 255, 2) + "h"], ["ZF", f.zf]]));
      ex.textContent = f.t;
    }
    player = LT.player({ frames: 1, render: render, ms: 800 });
    el.append(presetSel(P, function (p) { ins.value = p.ins; rep.value = p.rep; src.value = p.src; dst.value = p.dst; cx.value = p.cx; df.value = String(p.df); al.value = p.al || "A"; build(); }) || "",
      LT.row(LT.field("Instruction", ins), LT.field("Prefix", rep), LT.field("Direction", df)), LT.row(LT.field("Source (DS:SI)", src), LT.field("Destination (ES:DI)", dst), LT.field("CX", cx), LT.field("AL", al)), err, player.el, view, ex);
    build();
  });

  /* ===== kind: hand assembler (machine code with byte by byte reasons) ===== */
  var OPC_WHY = function (I, b) {
    if (b >= 0xB0 && b < 0xC0) return (b < 0xB8 ? "B0" : "B8") + " + register number " + (b & 7) + " (" + (b < 0xB8 ? R8 : R16)[b & 7] + "): MOV register, number";
    if (b >= 0x40 && b < 0x60) return ["40", "48", "50", "58"][(b - 0x40) >> 3] + " + register number " + (b & 7) + ": " + I.op + " " + R16[b & 7];
    if (b >= 0x70 && b < 0x80) return "70 + condition " + (b & 15) + ": " + I.op + ", followed by a signed 8-bit distance";
    if (b < 0x40 || (b >= 0x84 && b <= 0x8B)) return bin(b, 8) + ": the operation, then d = " + ((b >> 1) & 1) + " (" + ((b >> 1) & 1 ? "the reg field is the destination" : "the reg field is the source") + ") and w = " + (b & 1) + " (" + (b & 1 ? "word" : "byte") + ")";
    if (b >= 0x80 && b <= 0x83) return "group 1 (ADD, OR, ADC, SBB, AND, SUB, XOR, CMP with a number); the reg field of the next byte picks " + I.op;
    if (b >= 0xD0 && b <= 0xD3) return "shift/rotate group, count " + (b < 0xD2 ? "1" : "CL") + "; the reg field picks " + I.op;
    if (b === 0xF6 || b === 0xF7) return "group 3 (TEST, NOT, NEG, MUL, IMUL, DIV, IDIV); the reg field picks " + I.op;
    if (b === 0xFE || b === 0xFF) return "group 4/5 (INC, DEC, CALL, JMP, PUSH); the reg field picks " + I.op;
    if (b >= 0xA0 && b <= 0xA3) return "short form of MOV between AL/AX and a direct address";
    if (b === 0xE2) return "LOOP, followed by a signed 8-bit distance";
    if (b === 0xEB) return "JMP SHORT, followed by a signed 8-bit distance";
    if (b === 0xE8 || b === 0xE9) return I.op + " with a 16-bit distance";
    if (b === 0xE6 || b === 0xE4) return I.op + " with an 8-bit port number";
    return I.op;
  };
  LT.register("asm-hasm", function (el, cfg) {
    var ta = h("textarea.lt-mono.as-src", { spellcheck: "false", "aria-label": "Instructions" }); ta.style.minHeight = "8rem";
    var hexm = h("input", { type: "checkbox", onchange: go }); hexm.checked = cfg.hex !== false;
    var start = LT.input(cfg.start || "0000:1000", { size: 10, label: "Start address" });
    var err = errBox(), out = h("div"), det = h("div.lt-explain"), keys = h("div.lt-out");
    ta.value = (cfg.code || "MOV AL,3E\nAND AL,0F\nNOP");
    ta.addEventListener("input", go); start.addEventListener("input", go);
    function go() {
      err.textContent = ""; out.innerHTML = ""; det.innerHTML = ""; keys.textContent = "";
      var m = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(start.value.trim()) || /^()([0-9a-f]{1,4})$/i.exec(start.value.trim());
      if (!m) { err.textContent = "Write the start as segment:offset in hex, for example 0000:1000."; return; }
      var seg = parseInt(m[1] || "0", 16), off = parseInt(m[2], 16);
      var a = X86.assemble(ta.value, { hex: hexm.checked, base: seg, org: off });
      if (!a.ok) { err.textContent = a.errors.slice(0, 3).map(function (e) { return "Line " + e.line + ": " + e.msg; }).join("  "); return; }
      var mem = new Uint8Array(0x100000); a.load(mem);
      var rows = a.listing.filter(function (L) { return L.bytes.length; }), total = 0, ks = [];
      var t = LT.table(["Address", "Machine code", "Instruction", "Bytes"], rows.map(function (L) { total += L.bytes.length; return [hx(seg, 4) + ":" + hx(L.off, 4), L.bytes.map(function (b) { return hx(b, 2); }).join(" "), LT.esc(L.src), L.bytes.length]; }));
      out.append(t, h("p.lt-note", "Total: " + total + " bytes. Click a row to see why each byte is what it is."));
      [].forEach.call(t.querySelectorAll("tbody tr"), function (tr, i) { tr.style.cursor = "pointer"; tr.addEventListener("click", function () { explain(rows[i], mem, seg); }); });
      rows.forEach(function (L, i) { L.bytes.forEach(function (b, j) { ks.push((i || j ? "+ " : "DA ") + hx(b, 2)); }); });
      keys.textContent = "AD " + hx(seg, 4) + " : " + hx(rows.length ? rows[0].off : off, 4) + "  " + ks.join("  ");
      if (rows.length) explain(rows.filter(function (L) { return !L.data; })[0] || rows[0], mem, seg);
    }
    function explain(L, mem, seg) {
      if (L.data) { det.innerHTML = "<b>" + LT.esc(L.src) + "</b>: data bytes, stored exactly as written, one after another."; return; }
      var I = X86.decode(function (x) { return mem[x]; }, seg, L.off), b = L.bytes, li = [];
      for (var k = 0; k < I.op0; k++) li.push(hx(b[k], 2) + ": " + (b[k] === 0xF3 ? "REP prefix" : b[k] === 0xF2 ? "REPNE prefix" : "segment override " + SR[(b[k] >> 3) & 3] + ":"));
      li.push(hx(b[I.op0], 2) + ": " + OPC_WHY(I, b[I.op0]));
      if (I.mrm != null) {
        var mb = b[I.mrm], mod = mb >> 6, reg = (mb >> 3) & 7, rm = mb & 7, grp = /^(8[0-3]|D[0-3]|F[67EF])$/.test(hx(b[I.op0], 2));
        li.push(hx(mb, 2) + " = " + bin(mb, 8) + ": the ModR/M byte, mod = " + bin(mod, 2).replace(" ", "") + " (" + (mod === 3 ? "both operands are registers" : mod === 0 ? (rm === 6 ? "direct address follows" : "memory, no displacement") : "memory with a " + (mod === 1 ? "1-byte" : "2-byte") + " displacement") + "), reg = " + bin(reg, 3) + " (" + (grp ? "picks " + I.op : (I.w ? R16 : R8)[reg] + (b[I.op0] === 0x8C || b[I.op0] === 0x8E ? "" : "")) + "), r/m = " + bin(rm, 3) + " (" + (mod === 3 ? (I.w ? R16 : R8)[rm] : mod === 0 && rm === 6 ? "direct" : "[" + ["BX+SI", "BX+DI", "BP+SI", "BP+DI", "SI", "DI", "BP", "BX"][rm] + "]") + ")");
      }
      var p = I.mrm != null ? I.mrm + 1 : I.op0 + 1;
      if (I.dl) { li.push(b.slice(p, p + I.dl).map(function (x) { return hx(x, 2); }).join(" ") + ": the " + (I.dl === 2 ? "16-bit address or displacement, low byte first" : "8-bit displacement")); p += I.dl; }
      if (p < b.length) li.push(b.slice(p).map(function (x) { return hx(x, 2); }).join(" ") + ": " + (/^J|LOOP|CALL/.test(I.op) ? "the distance to the target, counted from the next instruction" + (b.length - p === 1 ? " (signed byte)" : ", low byte first") : b.length - p === 2 ? "the 16-bit number, low byte first (little-endian)" : "the number itself"));
      det.innerHTML = "<b>" + LT.esc(L.src) + "</b> → " + b.map(function (x) { return hx(x, 2); }).join(" ") + "<br>" + li.map(LT.esc).join("<br>");
    }
    el.append(ta, LT.row(LT.field("Start address", start), h("label.as-chk", hexm, "Numbers are hex (trainer and DEBUG style)")), err, out, det, h("b", "Keys to type on the trainer"), keys);
    go();
  });

  /* ===== BIOS text screen with colours (the emulated monitor keeps its own CGA colours) ===== */
  var CGA = ["#000", "#00a", "#0a0", "#0aa", "#a00", "#a0a", "#a50", "#aaa", "#555", "#55f", "#5f5", "#5ff", "#f55", "#f5f", "#ff5", "#fff"];
  var CNAME = ["black", "blue", "green", "cyan", "red", "magenta", "brown", "light grey", "dark grey", "light blue", "light green", "light cyan", "light red", "light magenta", "yellow", "white"];
  function attrText(a) { return hx(a, 2) + "h = " + CNAME[a & 15] + " on " + CNAME[(a >> 4) & 7] + (a & 0x80 ? ", blinking" : ""); }
  function vscreen(scr, host, rows) {
    var s = "", n = rows || 25;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < 80; c++) {
        var i = r * 80 + c, a = scr.at[i], g = X86.glyph(scr.ch[i]), st = a === 7 ? "" : "color:" + CGA[a & 15] + ";background:" + CGA[(a >> 4) & 7] + ";";
        if (r === scr.r && c === scr.c) st += "text-decoration:underline;text-decoration-color:#fff;";
        s += "<span data-i=\"" + i + "\"" + (st ? " style=\"" + st + "\"" : "") + ">" + (g === " " ? "&nbsp;" : LT.esc(g)) + "</span>";
      }
      s += "\n";
    }
    host.innerHTML = s;
  }
  function newScreenBox() { var b = h("div.as-vscr", { tabindex: "0", "aria-label": "Text screen, 80 columns by 25 rows" }); b.style.background = "#000"; b.style.color = "#aaa"; return b; }

  var F10 = {
    "10/00": ["INT 10h, AH = 00h: set video mode (clears the screen)", [["AL", "Mode", "03h"]]],
    "10/02": ["INT 10h, AH = 02h: set cursor position", [["DH", "Row", "12"], ["DL", "Column", "53"], ["BH", "Page", "0"]]],
    "10/03": ["INT 10h, AH = 03h: get cursor position", [["BH", "Page", "0"]]],
    "10/06": ["INT 10h, AH = 06h: scroll window up (AL = 0 clears it)", [["AL", "Lines (0 clears)", "0"], ["BH", "Attribute", "1Eh"], ["CH", "Top row", "5"], ["CL", "Left column", "20"], ["DH", "Bottom row", "19"], ["DL", "Right column", "59"]]],
    "10/07": ["INT 10h, AH = 07h: scroll window down", [["AL", "Lines (0 clears)", "1"], ["BH", "Attribute", "07h"], ["CH", "Top row", "0"], ["CL", "Left column", "0"], ["DH", "Bottom row", "24"], ["DL", "Right column", "79"]]],
    "10/09": ["INT 10h, AH = 09h: write character and attribute CX times", [["AL", "Character", "'*'"], ["BL", "Attribute", "1Eh"], ["CX", "Count", "15"], ["BH", "Page", "0"]]],
    "10/0A": ["INT 10h, AH = 0Ah: write character only, CX times", [["AL", "Character", "'-'"], ["CX", "Count", "15"], ["BH", "Page", "0"]]],
    "10/0E": ["INT 10h, AH = 0Eh: teletype (write and move the cursor)", [["AL", "Character", "'A'"], ["BH", "Page", "0"]]],
    "21/02": ["INT 21h, AH = 02h: display the character in DL", [["DL", "Character", "'A'"]]],
    "21/09": ["INT 21h, AH = 09h: display a string ending in $", [["DX", "String", "Hello world$"]]]
  };
  var R8N = { AL: [0, 0], AH: [0, 8], CL: [1, 0], CH: [1, 8], DL: [2, 0], DH: [2, 8], BL: [3, 0], BH: [3, 8] };
  LT.register("asm-int10", function (el, cfg) {
    var pc = new X86.PC(), scr = pc.scr, box = newScreenBox(), info = h("p.as-st"), err = errBox(), code = h("div.lt-out"), res = h("p");
    var hist = [], lines = [];
    var fsel = LT.select(Object.keys(F10).map(function (k) { return [k, F10[k][0]]; }), cfg.fn || "10/02", build, "Service");
    var fields = h("div.lt-row"), inputs = {};
    var fg = LT.select(CNAME.map(function (n, i) { return [i, n]; }), 14, fromPick, "Foreground"), bg = LT.select(CNAME.slice(0, 8).map(function (n, i) { return [i, n]; }), 1, fromPick, "Background");
    var blink = h("input", { type: "checkbox", onchange: fromPick }), sw = h("span"), abits = h("span");
    function curAttr() { return (blink.checked ? 0x80 : 0) | (+bg.value << 4) | +fg.value; }
    function showAttr(a) { sw.textContent = " Sample "; sw.style.cssText = "font-family:var(--mono);padding:.1rem .3rem;border-radius:3px;color:" + CGA[a & 15] + ";background:" + CGA[(a >> 4) & 7]; abits.textContent = " " + bin(a, 8) + " = " + attrText(a); }
    function fromPick() { var a = curAttr(); showAttr(a); ["BH", "BL"].forEach(function (r) { if (inputs[r] && /Attribute/.test(inputs[r].dataset.lab)) inputs[r].value = hx(a, 2) + "h"; }); }
    function build() {
      fields.innerHTML = ""; inputs = {}; res.textContent = "";
      F10[fsel.value][1].forEach(function (p) {
        var i = LT.input(p[2], { size: p[0] === "DX" ? 18 : 5, label: p[1] + " (" + p[0] + ")" }); i.dataset.lab = p[1]; inputs[p[0]] = i;
        fields.appendChild(LT.field(p[1] + " (" + p[0] + ")", i));
      });
    }
    function setR(c, n, v) { if (R8N[n]) { var q = R8N[n]; c.r[q[0]] = (c.r[q[0]] & (q[1] ? 0x00FF : 0xFF00)) | ((v & 255) << q[1]); } else c.r[R16.indexOf(n)] = v & 0xFFFF; }
    function call() {
      err.textContent = ""; res.textContent = "";
      var k = fsel.value, n = parseInt(k, 16), ah = parseInt(k.slice(3), 16), c = pc.cpu, src = [], vals = {};
      try {
        F10[k][1].forEach(function (p) {
          var s = inputs[p[0]].value;
          if (p[0] === "DX") { vals.DX = s; return; }
          var v = num(s.length === 1 && !/\d/.test(s) ? "'" + s + "'" : s, p[0] === "CX" ? 1 : 0);
          if (/row/i.test(p[1]) && v > 24) throw new Error(p[1] + " must be 0 to 24.");
          if (/column/i.test(p[1]) && v > 79) throw new Error(p[1] + " must be 0 to 79.");
          vals[p[0]] = v;
        });
      } catch (e) { err.textContent = e.message; return; }
      hist.push({ scr: scr.snap(), n: lines.length });
      src.push("MOV AH, " + hx(ah, 2) + "h");
      setR(c, "AH", ah);
      Object.keys(vals).forEach(function (r) {
        if (r === "DX") {
          var t = vals.DX; if (t.indexOf("$") < 0) { t += "$"; res.textContent = "A $ was added at the end: without it function 09h would keep printing whatever bytes follow."; }
          for (var j = 0; j < t.length; j++) c.wr(0x0800, 0x10 + j, t.charCodeAt(j), 0);
          c.s[3] = 0x0800; c.r[2] = 0x10; src.push("LEA DX, MSG          ; MSG DB '" + t + "'"); return;
        }
        var v = vals[r], lab = inputs[r].dataset.lab, txt = /Char/.test(lab) && v >= 32 && v < 127 ? "'" + String.fromCharCode(v) + "'" : /Attr|Mode/.test(lab) ? hx(v, 2) + "h" : String(v);
        setR(c, r, v); src.push("MOV " + r + ", " + txt + (/Attr/.test(lab) ? "        ; " + attrText(v) : ""));
      });
      src.push("INT " + (n === 0x10 ? "10h" : "21h"));
      var out = pc.service(n);
      if (out && out.err) { err.textContent = out.err; hist.pop(); return; }
      if (k === "10/03") res.textContent = "Returned: DH = " + (c.r[2] >> 8) + " (row), DL = " + (c.r[2] & 255) + " (column), CX = " + hx(c.r[1], 4) + "h (cursor shape).";
      if (k === "10/09" || k === "10/0A") res.textContent = "The cursor did not move. Move it yourself (function 02h) before the next write.";
      lines = lines.concat(src, [""]); show();
    }
    function runCode(p) {
      var a = X86.assemble(p.code);
      if (!a.ok) { err.textContent = "Line " + a.errors[0].line + ": " + a.errors[0].msg; return; }
      pc.load(a); hist = []; lines = p.code.split("\n");
      for (var i = 0; i < 20000; i++) { var r = pc.step(); if (r.res) break; }
      show();
    }
    function show() { vscreen(scr, box); code.textContent = lines.join("\n").replace(/\n+$/, "") || "; Calls you make appear here as code."; info.textContent = "Cursor at row " + scr.r + ", column " + scr.c + ". Click any cell to see its row, column and attribute."; }
    box.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-i]") : null; if (!t) return;
      var i = +t.dataset.i, r = Math.floor(i / 80), c = i % 80;
      info.textContent = "Row " + r + " (" + hx(r, 2) + "h), column " + c + " (" + hx(c, 2) + "h): DX = " + hx(r, 2) + hx(c, 2) + "h. Character " + hx(scr.ch[i], 2) + "h, attribute " + attrText(scr.at[i]) + ".";
      if (inputs.DH && inputs.DL && /^Row/.test(inputs.DH.dataset.lab)) { inputs.DH.value = r; inputs.DL.value = c; }
    });
    var presets = cfg.presets || [];
    el.append(presetSel(presets, runCode, "Run a program") || "", box, info,
      LT.field("Service", fsel), fields,
      h("details", h("summary", "Attribute builder"), LT.row(LT.field("Foreground", fg), LT.field("Background", bg), h("label.as-chk", blink, "Blink (bit 7)")), h("p", sw, abits)),
      h("div.lt-acts", LT.btn("Call it", call, "primary"), LT.btn("Undo", function () { var s = hist.pop(); if (!s) return; scr.load(s.scr); lines = lines.slice(0, s.n); res.textContent = ""; show(); }), LT.btn("Clear screen", function () { hist = []; scr.clear(7); lines = []; res.textContent = ""; show(); })),
      err, res, h("b", "The calls as code"), code);
    build(); showAttr(0x1E);
    if (presets.length) runCode(presets[0]); else show();
  });

  /* ===== kind: INT 16h key codes and the BIOS keyboard buffer ===== */
  LT.register("asm-keys", function (el, cfg) {
    var cap = h("div.as-scr", { tabindex: "0", role: "textbox", "aria-label": "Press keys here" }, "Click here, then press keys. Arrow keys and F1 to F10 work too.");
    var last = h("div"), histT = h("div"), buf = [], log = [], bufView = h("div.lt-cells"), bres = h("div.lt-explain");
    function kind(k) { return k.a === 0 ? "extended key: AL = 0, look at AH" : k.a < 32 ? "control code" : "normal key"; }
    function add(k) {
      if (!k || k.none) { last.innerHTML = ""; last.append(h("p", (k ? k.name : "That key") + " on its own puts nothing in the buffer: the BIOS only keeps it in the shift flags (read with AH = 02h)." + (k && k.note ? " " + k.note : ""))); return; }
      var ax = (k.s << 8) | k.a;
      log.unshift(k); if (log.length > 8) log.pop();
      if (buf.length < 15) buf.push(k); else bres.textContent = "The BIOS buffer holds 15 keys. It is full, so the PC would beep and drop this key.";
      last.innerHTML = "";
      last.append(LT.table(null, [["Key", LT.esc(k.name)], ["AH (scan code)", hx(k.s, 2) + "h = " + k.s], ["AL (ASCII code)", hx(k.a, 2) + "h" + (k.a >= 32 && k.a < 127 ? " = '" + LT.esc(String.fromCharCode(k.a)) + "'" : "")], ["AX after INT 16h, AH = 00h", hx(ax, 4) + "h"], ["Kind", kind(k)]]));
      histT.innerHTML = ""; histT.append(LT.table(["Key", "AH", "AL", "Kind"], log.map(function (x) { return [LT.esc(x.name), hx(x.s, 2) + "h", hx(x.a, 2) + "h", x.a === 0 ? "extended" : x.a < 32 ? "control" : "normal"]; })));
      showBuf();
    }
    cap.addEventListener("keydown", function (e) { var k = biosKey(e); if (k === null) return; e.preventDefault(); add(k); });
    function fake(name, key, code, mods) { mods = mods || {}; return LT.btn(name, function () { add(biosKey({ key: key, code: code, shiftKey: !!mods.s, ctrlKey: !!mods.c, altKey: !!mods.a })); }, "ghost"); }
    var pad = h("div.lt-acts", h("small", "Or tap: "), fake("a", "a", "KeyA"), fake("A", "A", "KeyA", { s: 1 }), fake("1", "1", "Digit1"), fake("Space", " ", "Space"), fake("Enter", "Enter", "Enter"), fake("Esc", "Escape", "Escape"), fake("Backspace", "Backspace", "Backspace"),
      fake("F1", "F1", "F1"), fake("Shift+F1", "F1", "F1", { s: 1 }), fake("Ctrl+C", "c", "KeyC", { c: 1 }), fake("Alt+X", "x", "KeyX", { a: 1 }), fake("↑", "ArrowUp"), fake("←", "ArrowLeft"), fake("Home", "Home"), fake("Del", "Delete"));
    function showBuf() {
      bufView.innerHTML = "";
      if (!buf.length) bufView.append(h("small", "The buffer is empty."));
      buf.forEach(function (k, i) { bufView.appendChild(h("div.lt-cell" + (i === 0 ? ".cmp" : ""), h("small", i === 0 ? "next" : String(i + 1)), hx((k.s << 8) | k.a, 4), h("small", k.name.length > 6 ? k.name.slice(0, 6) : k.name))); });
    }
    function peek() { bres.textContent = buf.length ? "AH = 01h: a key is waiting, so ZF = 0 and AX = " + hx((buf[0].s << 8) | buf[0].a, 4) + "h. The key stays in the buffer, so the next 01h finds it again." : "AH = 01h: no key waiting, so ZF = 1 and the program carries on at once (a JZ loop keeps going)."; }
    function read() {
      if (!buf.length) { bres.textContent = "AH = 00h: the buffer is empty, so the BIOS waits here until a key is pressed. The program stops until then."; return; }
      var k = buf.shift(); bres.textContent = "AH = 00h: removes the first key and returns AX = " + hx((k.s << 8) | k.a, 4) + "h (AH = " + hx(k.s, 2) + "h scan code, AL = " + hx(k.a, 2) + "h ASCII). " + (buf.length ? buf.length + " key(s) still waiting." : "The buffer is now empty."); showBuf();
    }
    function dos() {
      if (!buf.length) { bres.textContent = "INT 21h, AH = 01h: no key yet, so DOS waits. When a key comes it returns only AL and also echoes it to the screen."; return; }
      var k = buf.shift(); bres.textContent = "INT 21h, AH = 01h: AL = " + hx(k.a, 2) + "h and the character is echoed. The scan code is lost" + (k.a === 0 ? "; for an extended key DOS returns AL = 0 now and the scan code on the next call." : ".") ; showBuf();
    }
    var ref = LT.table(["Key", "AH scan", "AL ASCII"], [["a / A", "1Eh", "61h / 41h"], ["1 / !", "02h", "31h / 21h"], ["Space", "39h", "20h"], ["Enter", "1Ch", "0Dh"], ["Esc", "01h", "1Bh"], ["Backspace", "0Eh", "08h"], ["F1 to F10", "3Bh to 44h", "00h"], ["Up / Down", "48h / 50h", "00h"], ["Left / Right", "4Bh / 4Dh", "00h"]]);
    el.append(cap, pad, last, h("b", "Last keys"), histT,
      h("b", "The BIOS keyboard buffer"), bufView, h("div.lt-acts", LT.btn("INT 16h, AH = 01h (check)", peek), LT.btn("INT 16h, AH = 00h (read)", read, "primary"), LT.btn("INT 21h, AH = 01h", dos), LT.btn("Empty it", function () { buf = []; showBuf(); bres.textContent = ""; })), bres,
      h("details", h("summary", "Common scan codes"), ref));
    showBuf();
    (cfg.start || []).forEach(function (s) { add(biosKey({ key: s, code: s.length === 1 ? (/\d/.test(s) ? "Digit" + s : /[a-z]/i.test(s) ? "Key" + s.toUpperCase() : "") : s })); });
  });
  });
})();
