/* COAL Lab 04: function 09h prints from DS:DX up to the $ */
(function () {
  const { cells, text, screen, code, H } = CK;
  const STR = { "Type Character : $": "Type Character : $", "Hi there!$": "Hi there!$", "Sum=$ is hidden": "Sum=$ is hidden", "no dollar…": "no dollar" };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "set", label: "Point DX at it" }, { id: "print", label: "Print byte by byte" }, { id: "end", label: "Stop at $" }],
    legend: [["on", "Byte DOS is reading (DS:DX + n)"], ["p", "Printed"], ["c", "The $ that stops it"]],
    fields: [{ id: "s", label: "String in memory", value: "Hi there!$", type: "select", options: Object.keys(STR) }],
    build(v) {
      const str = STR[v.s], bytes = str.split("").map(ch => ch.charCodeAt(0)), S = [];
      const tail = v.s === "no dollar…" ? [0x8B, 0x46, 0x24] : []; // whatever follows in memory
      const mem = bytes.concat(tail), base = 0x0002;
      const view = (k, printed, stop) => {
        const shown = mem.slice(0, 13);
        let s = text(20, 16, "DS:0002 (msg)", "ck-lab", "start") + cells(20, 40, shown.map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : H(b, 2)), { w: 40, addr: i => H(base + i, 2), hot: i => i === stop ? "c" : i === k ? "on" : i < printed ? "p" : "" });
        if (k >= 0 && k < 13) s += `<path d="M${40 + k * 40} 104V80" class="wire hot"/>` + text(40 + k * 40, 116, "DS:DX+" + k, "ck-s");
        return FX.svg(560, 130, s, 560) + screen(mem.slice(0, printed).map(b => String.fromCharCode(b)).join(""), "Screen", true);
      };
      S.push({ stage: "set", title: "LEA DX,msg puts the address in DX", text: `With DS = @data, DX = ${H(base, 4)} is the offset of the first character. AH = 09h selects the print-string function.`, view: FX.svg(560, 10, "", 560) + code(["mov ax,@data", "mov ds,ax", "lea dx,msg", "mov ah,09h", "int 21h"], 2) + view(0, 0, -1) });
      const stopAt = mem.indexOf(0x24);
      const last = stopAt >= 0 ? stopAt : mem.length;
      for (let i = 0; i < Math.min(last, 12); i++) {
        if (i > 3 && i < last - 2 && last > 8) continue;
        S.push({ stage: "print", title: `Byte ${i}: '${String.fromCharCode(mem[i])}' (${H(mem[i], 2)}h) is printed`, text: i === 0 ? "INT 21h reads the byte at DS:DX and sends it to the screen…" : "…then the next one, and so on.", view: view(i, i + 1, -1) });
      }
      if (stopAt >= 0) S.push({ stage: "end", title: "The $ (24h) ends the string", text: `DOS stops at the first $ and does not print it.${v.s === "Sum=$ is hidden" ? " Everything after the first $ is never shown, so a $ cannot be printed with function 09h." : ""}`, view: view(stopAt, stopAt, stopAt) });
      else S.push({ stage: "end", title: "No $: DOS keeps going", text: "Without a $ the function carries on through whatever bytes follow the string, printing garbage, until it happens to meet a 24h byte.", view: view(mem.length - 1, mem.length, mem.length - 1) });
      return S;
    }
  });
})();
