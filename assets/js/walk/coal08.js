/* COAL Lab 08: typing machine code into the trainer, then STP runs it and AND, OR or XOR changes the bits of AL */
(function () {
  const { cells, bits, reg, text, H } = CK;
  const OPS = { "AND AL,0F": [0x24, 0x0F, (a, b) => a & b, "keeps a bit only where both are 1"], "OR AL,F0": [0x0C, 0xF0, (a, b) => a | b, "sets a bit where either is 1"], "XOR AL,FF": [0x34, 0xFF, (a, b) => a ^ b, "flips the bits where the mask is 1"] };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "addr", label: "AD: address" }, { id: "data", label: "DA: machine code" }, { id: "run", label: "STP: execute" }, { id: "reg", label: "REG: result" }],
    legend: [["on", "Address shown on the display"], ["p", "Just changed"], ["c", "Result bits"]],
    fields: [{ id: "op", label: "Second instruction", value: "AND AL,0F", type: "select", options: Object.keys(OPS) }, { id: "v", label: "Value loaded into AL", value: "3E", type: "select", options: ["3E", "A7", "5C", "FF"] }],
    build(v) {
      const [opc, mask, f, how] = OPS[v.op], val = parseInt(v.v, 16), code = [0xB0, val, opc, mask, 0x90], S = [];
      const lcd = (a, b) => `<g><rect x="20" y="16" width="260" height="62" rx="8" class="ck-lcd"/><text x="34" y="36" class="ck-lcdt" style="text-anchor:start">${a}</text><text x="34" y="60" class="ck-lcdt" style="text-anchor:start">${b}</text></g>`;
      const mem = (n, hi) => cells(330, 40, code.map((b, i) => i < n ? H(b, 2) : "FF"), { addr: i => H(0x1000 + i, 4), w: 50, hot: i => i === hi ? "on" : i < n ? "k" : "" });
      S.push({ stage: "addr", title: "AD 0000 : 1000", text: "AD starts an address: type the segment 0000, press <b>:</b> and type the offset 1000. Fresh RAM on the kit reads FF.", view: FX.svg(600, 100, lcd("ADDRESS", "0000:1000 FF") + mem(0, 0), 600) });
      const names = ["B0 = MOV AL,imm", `${H(val, 2)} = the value`, `${H(opc, 2)} = ${v.op.split(" ")[0]} AL,imm`, `${H(mask, 2)} = the mask`, "90 = NOP"];
      code.forEach((b, i) => S.push({ stage: "data", title: `${i ? "+ then" : "DA then"} ${H(b, 2)}`, text: `${names[i]}. ${i ? "<b>+</b> moves to the next address." : "<b>DA</b> lets you type the byte for this address."}`, view: FX.svg(600, 100, lcd(`0000:${H(0x1000 + i, 4)}`, `DATA  ${H(b, 2)}`) + mem(i + 1, i), 600) }));
      S.push({ stage: "run", title: `STP: MOV AL,${H(val, 2)}`, text: "Back at 0000:1000 (<b>:</b> 1000), STP executes one instruction: AL is loaded.", view: FX.svg(600, 120, lcd("STEP 0000:1002", `AX=00${H(val, 2)} BX=0000`) + bits(330, 40, val, 8, { label: "AL", w: 30, hot: () => "p" }), 600) });
      const r = f(val, mask) & 0xFF;
      S.push({ stage: "run", title: `STP: ${v.op}`, text: `${v.op.split(" ")[0]} ${how}.`, view: FX.svg(600, 170, lcd("STEP 0000:1004", `AX=00${H(r, 2)} BX=0000`) +
        bits(330, 20, val, 8, { label: "AL", w: 30 }) + bits(330, 62, mask, 8, { label: H(mask, 2), w: 30, hot: () => "k" }) + `<path d="M330 100H570" class="wire"/>` + bits(330, 110, r, 8, { label: "AL", w: 30, hot: (i, b) => ((val >> (7 - i)) & 1) !== b ? "c" : "" }) + text(450, 160, "highlighted bits changed", "ck-s"), 600) });
      S.push({ stage: "reg", title: `REG shows AX = 00${H(r, 2)}`, text: `${H(val, 2)} ${v.op.split(" ")[0]} ${H(mask, 2)} = ${H(r, 2)}. AH was never touched, so AX = 00${H(r, 2)}.`, view: FX.svg(600, 100, lcd(`AX=00${H(r, 2)} BX=0000`, "CX=0000 DX=0000") + reg(330, 30, "AX", "00" + H(r, 2), "p", 160), 600) });
      return S;
    }
  });
})();
