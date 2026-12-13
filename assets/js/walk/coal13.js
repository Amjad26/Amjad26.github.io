/* COAL Lab 13: from source file to a running 8051, and what one Intel HEX record means */
(function () {
  const { text, cells, H } = CK;
  const SRC = "        ORG 0\n        MOV A,#01H\nAGAIN:  MOV P2,A\n        ACALL DELAY\n        RL A\n        SJMP AGAIN\nDELAY:  MOV R5,#4\nD3:     MOV R4,#200\nD2:     MOV R3,#250\nD1:     DJNZ R3,D1\n        DJNZ R4,D2\n        DJNZ R5,D3\n        RET\n        END";
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "pc", label: "On the PC" }, { id: "hex", label: "The HEX file" }, { id: "load", label: "Download" }, { id: "run", label: "Run" }],
    legend: [["on", "Where the program is now"], ["k", "Record field"]],
    build() {
      const asm = I8051.assemble(SRC), hex = I8051.intelHex(asm).split("\n"), rec = hex[0], S = [];
      const flow = hot => { const B = [["src", 20, "RUNNING.ASM", "source"], ["hex", 170, "RUNNING.HEX", "Intel HEX"], ["ser", 320, "serial cable", "terminal sends it"], ["chip", 470, "DS89C450", "flash memory"]];
        return B.map(([k, x, t, s], i) => `<g class="fx-box ${k === hot ? "on p" : ""}"><rect x="${x}" y="20" width="130" height="52" rx="9"/><text x="${x + 65}" y="38" class="fx-bt">${t}</text><text x="${x + 65}" y="58" class="ck-s">${s}</text></g>` + (i < 3 ? `<path d="M${x + 132} 46H${x + 148}" class="wire"/>` : "")).join(""); };
      S.push({ stage: "pc", title: "Write and assemble on the PC", text: "The assembler turns each instruction into bytes; RL A is 23h, SJMP is 80h plus a signed distance, DJNZ R3 is DBh plus a distance.", view: FX.svg(620, 90, flow("src"), 620) + `<div class="ck-code"><pre>${CK.esc(asm.items.slice(0, 6).map(i => `${H(i.addr, 4)}  ${i.bytes.map(b => H(b, 2)).join(" ").padEnd(9)} ${i.text}`).join("\n"))}</pre></div>` });
      const f = [rec.slice(1, 3), rec.slice(3, 7), rec.slice(7, 9), rec.slice(9, -2), rec.slice(-2)];
      S.push({ stage: "hex", title: "One line of the HEX file", text: `<code>${rec}</code>: a colon, then the byte count (${parseInt(f[0], 16)}), the load address (${f[1]}), the record type (00 = data), the data bytes and a checksum. The last line, :00000001FF, marks the end.`,
        view: FX.svg(620, 150, flow("hex") + cells(20, 100, [":", f[0], f[1], f[2], f[3].slice(0, 12) + "…", f[4]], { w: 96, hot: i => i ? "k" : "", addr: i => ["start", "count", "address", "type", "data", "checksum"][i] }), 620) });
      const sum = (256 - rec.slice(1, -2).match(/../g).reduce((a, b) => a + parseInt(b, 16), 0) % 256) % 256;
      S.push({ stage: "hex", title: `Checksum ${H(sum, 2)}`, text: "Add every byte of the record, keep the low byte, and take its two's complement; the loader repeats the sum and rejects a line that does not add up to 00.", view: FX.svg(620, 90, flow("hex"), 620) });
      S.push({ stage: "load", title: "The loader writes it into flash", text: "With the board in loader mode, the chip's built-in ROM loader receives the HEX lines over the serial port and programs the flash.", view: FX.svg(620, 90, flow("ser"), 620) });
      const C = new I8051.CPU(); C.load(asm); const frames = [];
      for (let i = 0; i < 4; i++) { frames.push(C.iram[0xA0]); C.runTo(C.cycles + 72.4e-3 * 11059200); }
      frames.forEach((v, i) => S.push({ stage: "run", title: `Running: P2 = ${H(v, 2)} at ${(i * 72.4).toFixed(0)} ms`, text: i ? "RL A moves the lit LED one place, every 72 ms of delay." : "Back in run mode and after reset the program starts at 0000: one LED is lit.", view: FX.svg(620, 150, flow("chip") + Array.from({ length: 8 }, (_, b) => `<circle cx="${200 + b * 30}" cy="115" r="10" class="led ${(v >> (7 - b)) & 1 ? "on" : ""}"/>`).join("") + text(170, 120, "P2", "ck-rn", "end"), 620) }));
      return S;
    }
  });
})();
