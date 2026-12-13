/* COAL Lab 09: the eight instructions of Task 2, run one after another on AL = AA, BL = F0, DL = 8A, CL = 03 */
(function () {
  const { bits, text, reg, H } = CK;
  const SEQ = ["ADD AL,BL", "SUB AL,BL", "SHL DL,CL", "SHR DL,CL", "AND AL,BL", "OR AL,BL", "XOR AL,BL", "NOT AL"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "before", label: "Before" }, { id: "op", label: "Operate" }, { id: "after", label: "After" }],
    legend: [["k", "Source operand"], ["c", "Bits that changed"], ["p", "Bit moving out / in"]],
    fields: [{ id: "i", label: "Instruction", value: "SHL DL,CL", type: "select", options: SEQ }],
    build(v) {
      const k = new X86T.Kit(); const c = k.cpu;
      k.load(["MOV AL,AA", "MOV BL,F0", "MOV DL,8A", "MOV CL,03"].concat(SEQ));
      const idx = SEQ.indexOf(v.i); for (let i = 0; i < 4 + idx; i++) k.step();
      const isDL = /DL/.test(v.i), regN = isDL ? "DL" : "AL", get = () => isDL ? c.r[2] & 255 : c.r[0] & 255;
      const before = get(), bl = c.r[3] & 255, S = [];
      const regs = () => reg(20, 170, "AL", H(c.r[0] & 255, 2), "", 110) + reg(140, 170, "BL", H(bl, 2), "", 110) + reg(260, 170, "DL", H(c.r[2] & 255, 2), "", 110) + reg(380, 170, "CL", H(c.r[1] & 255, 2), "", 110) + text(500, 187, ["CF", "ZF", "SF"].map(f => `${f}=${c.f[f.toLowerCase()]}`).join(" "), "ck-s", "start");
      S.push({ stage: "before", title: `Before ${v.i}: ${regN} = ${H(before, 2)}`, text: idx ? `The earlier instructions have run, so the registers are not the starting values any more.` : "The registers as loaded: AL = AA, BL = F0, DL = 8A, CL = 03.", view: FX.svg(640, 220, bits(120, 30, before, 8, { label: regN }) + regs(), 640) });
      if (/^SH/.test(v.i)) {
        let x = before;
        for (let s = 1; s <= 3; s++) {
          const left = v.i.startsWith("SHL"), out = left ? (x >> 7) & 1 : x & 1;
          const nx = left ? (x << 1) & 255 : x >> 1;
          S.push({ stage: "op", title: `Shift ${s} of 3: ${H(x, 2)} → ${H(nx, 2)}`, text: `Bit ${left ? 7 : 0} (${out}) falls into CF; a 0 comes in on the ${left ? "right" : "left"}.${left ? " Each left shift doubles the value (mod 256)." : " Each right shift halves it."}`,
            view: FX.svg(640, 220, bits(120, 30, x, 8, { label: "", hot: i => (left ? i === 0 : i === 7) ? "p" : "" }) + text(80, 100, "↓", "ck-rn") + bits(120, 90, nx, 8, { label: regN, hot: i => (left ? i === 7 : i === 0) ? "p" : "" }) + text(120 + 8 * 30 + 30, 105, `CF = ${out}`, "ck-rn", "start") + regs(), 640) });
          x = nx;
        }
      } else if (v.i === "NOT AL") {
        S.push({ stage: "op", title: "NOT inverts every bit", text: "Each 0 becomes 1 and each 1 becomes 0. NOT changes no flags.", view: FX.svg(640, 220, bits(120, 30, before, 8, { label: "AL" }) + bits(120, 90, ~before & 255, 8, { label: "NOT", hot: () => "c" }) + regs(), 640) });
      } else {
        const op = v.i.split(" ")[0], r = { ADD: (a, b) => a + b, SUB: (a, b) => a - b, AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b }[op](before, bl);
        S.push({ stage: "op", title: `${op} AL,BL: ${H(before, 2)} ${({ ADD: "+", SUB: "−", AND: "AND", OR: "OR", XOR: "XOR" })[op]} ${H(bl, 2)}`, text: op === "ADD" ? `The true sum is ${H(r, 3)}h: it needs 9 bits, so AL keeps ${H(r & 255, 2)} and the 9th bit goes to CF.` : op === "SUB" ? `${H(before, 2)} is smaller than ${H(bl, 2)}, so a borrow is needed: CF = 1 and AL = ${H(r & 255, 2)}.` : "The operation works on each bit position separately; no carries pass between bits.",
          view: FX.svg(640, 220, bits(120, 20, before, 8, { label: "AL" }) + bits(120, 62, bl, 8, { label: "BL", hot: () => "k" }) + '<path d="M120 100H360" class="wire"/>' + bits(120, 108, r & 255, 8, { label: "AL", hot: (i, b) => ((before >> (7 - i)) & 1) !== b ? "c" : "" }) + regs(), 640) });
      }
      k.step();
      S.push({ stage: "after", title: `${regN} = ${H(get(), 2)}`, text: `Flags now: CF = ${c.f.cf}, ZF = ${c.f.zf}, SF = ${c.f.sf}.${v.i === "SHR DL,CL" ? " The three bits lost by SHL do not come back: 8A has become 0A." : ""}`, view: FX.svg(640, 220, bits(120, 30, get(), 8, { label: regN, hot: () => "p" }) + regs(), 640) });
      return S;
    }
  });
})();
