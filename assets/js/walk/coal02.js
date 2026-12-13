/* COAL Lab 02: a physical address is segment x 16 + offset, and a program's segments in memory */
(function () {
  const { cells, text, reg, note, H } = CK;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "parts", label: "Segment and offset" }, { id: "calc", label: "Work it out" }, { id: "prog", label: "A program in memory" }],
    legend: [["k", "Segment"], ["p", "Offset"], ["c", "Physical address"]],
    fields: [{ id: "s", label: "Segment", value: "0D62", type: "select", options: ["0D62", "1234", "2000", "F000", "0000"] },
             { id: "o", label: "Offset", value: "0100", type: "select", options: ["0100", "0020", "FFFF", "0000", "1000"] }],
    build(v) {
      const seg = parseInt(v.s, 16), off = parseInt(v.o, 16), phys = (seg * 16 + off) & 0xFFFFF, S = [];
      const dig = (x, y, str, cls, w = 34) => cells(x, y, str.split(""), { hot: () => cls, w });
      const row = (y, lab, str, cls, shift) => text(120, y + 16, lab, "ck-lab", "end") + dig(140 + shift * 34, y, str, cls);
      S.push({ stage: "parts", title: `${v.s}:${v.o} names one byte`, text: "Registers are 16 bits but the 8086 has a 20-bit address bus. An address is therefore written as two 16-bit numbers, segment:offset.",
        view: FX.svg(560, 120, row(20, "segment", v.s, "k", 0) + row(70, "offset", v.o, "p", 1), 560) });
      S.push({ stage: "calc", title: "Multiply the segment by 16", text: `Multiplying by 16 (10h) appends one hexadecimal zero: ${v.s} becomes ${v.s}0. A segment can therefore start only on a 16-byte boundary (a paragraph).`,
        view: FX.svg(560, 120, row(20, "segment × 16", v.s + "0", "k", 0) + row(70, "offset", v.o, "p", 1), 560) });
      S.push({ stage: "calc", title: `Add the offset: ${H(phys, 5)}h`, text: `${v.s}0 + ${v.o} = <b>${H(phys, 5)}h</b>${seg * 16 + off > 0xFFFFF ? " (the carry out of 20 bits is dropped: the address wraps round)" : ""}. Many segment:offset pairs name the same byte: ${H((phys >> 4) & 0xFFFF, 4)}:${H(phys & 15, 4)} is the same address.`,
        view: FX.svg(560, 180, row(20, "segment × 16", v.s + "0", "k", 0) + row(70, "+ offset", v.o, "p", 1) + `<path d="M140 118H${140 + 5 * 34}" class="wire"/>` + row(128, "physical", H(phys, 5), "c", 0), 560) });
      const P = X86.loadProgram(".model small\n.stack 100h\n.data\nmsg db 'Hi$'\n.code\nmain proc\nmov ax,@data\nmov ds,ax\nmov ah,4ch\nint 21h\nmain endp\nend main"), c = P.cpu;
      const blocks = [["PSP", X86.PSP, "256-byte program segment prefix", ""], ["CS", c.s[1], "code segment: the instructions", "on"], ["DS (@data)", P.cpu.dataSeg, "data segment: the variables", "k"], ["SS", c.s[2], "stack segment: SP starts at 0100", "p"]];
      let s = ""; blocks.forEach(([n, sg, d, cls], i) => { s += `<g class="fx-box ${cls}"><rect x="140" y="${14 + i * 46}" width="260" height="38" rx="8"/><text x="270" y="${33 + i * 46}">${d}</text></g>` + text(130, 33 + i * 46, n, "ck-lab", "end") + text(410, 33 + i * 46, `${H(sg, 4)}:0000 = ${H(sg * 16, 5)}h`, "ck-s", "start"); });
      S.push({ stage: "prog", title: "Where DOS puts a .EXE program", text: `DOS loads a program after its PSP and sets CS to the code segment and SS to the stack segment. DS starts out pointing at the PSP, which is why every program begins with <code>mov ax,@data</code> and <code>mov ds,ax</code>.`, view: FX.svg(600, 200, s, 600) });
      S.push({ stage: "prog", title: "Each register pair has a job", text: "CS:IP is the next instruction, DS:offset a variable, SS:SP the top of the stack, and ES a second data segment for string operations.",
        view: FX.svg(600, 120, reg(20, 20, "CS:IP", "next instruction", "on", 270) + reg(310, 20, "DS:var", "variables", "k", 270) + reg(20, 70, "SS:SP", "top of stack", "p", 270) + reg(310, 70, "ES:DI", "extra data", "", 270), 600) });
      return S;
    }
  });
})();
