/* COAL Lab 06: characters pushed on the stack come back in reverse order */
(function () {
  const { text, screen, reg, H } = CK;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "push", label: "PUSH each key" }, { id: "pop", label: "POP and print" }, { id: "end", label: "Reversed" }],
    legend: [["p", "Top of the stack (SS:SP)"], ["k", "Word on the stack"]],
    fields: [{ id: "w", label: "Typed word", value: "COAL", type: "select", options: ["COAL", "stack", "8086", "abc"] }],
    build(v) {
      const w = v.w.split(""), S = []; let stack = [], out = "", sp = 0x100, cx = 0, typed = "", popping = false;
      function view(note) {
        let s = text(90, 14, "stack (SS:offset)", "ck-lab");
        for (let i = 0; i < 6; i++) {
          const a = 0x100 - 2 * (i + 1), item = stack[i];
          const top = item !== undefined && i === stack.length - 1;
          s += `<g class="fx-box ${top ? "p" : item !== undefined ? "k" : "dim"}"><rect x="50" y="${210 - i * 34}" width="120" height="30" rx="6"/><text x="110" y="${225 - i * 34}">${item !== undefined ? `00${H(item.charCodeAt(0), 2)}  '${item}'` : ""}</text></g>` + text(40, 225 - i * 34, H(a, 4), "ck-a", "end");
        }
        if (stack.length) s += `<path d="M178 ${225 - (stack.length - 1) * 34}H214" class="wire hot"/>` + text(220, 225 - (stack.length - 1) * 34, "SP", "ck-rn", "start");
        else s += text(220, 245, "SP = 0100 (empty)", "ck-s", "start");
        s += reg(300, 40, "SP", H(sp, 4), "p", 140) + reg(300, 86, "CX", H(cx, 4), "", 140);
        return FX.svg(480, 250, s, 480) + screen("Input a string: " + typed + (popping ? "\nString in Reverse Order: " + out : ""), "Screen");
      }
      w.forEach((ch, i) => { typed += ch; stack.push(ch); sp -= 2; cx++; S.push({ stage: "push", title: `PUSH '${ch}'`, text: `The key arrives in AL; PUSH AX subtracts 2 from SP (now ${H(sp, 4)}) and stores the word 00${H(ch.charCodeAt(0), 2)}. CX counts ${cx} character${cx > 1 ? "s" : ""}.`, view: view() }); });
      popping = true; S.push({ stage: "push", title: "Enter (0Dh) ends the input", text: "The compare finds 0Dh, the carriage return, and jumps out of the reading loop. Nothing more is pushed.", view: view() });
      while (stack.length) { const ch = stack.pop(); sp += 2; cx--; out += ch; S.push({ stage: "pop", title: `POP DX gives '${ch}'`, text: `The word on top comes off first; SP goes back up to ${H(sp, 4)}. Function 02h prints DL. LOOP repeats while CX (${cx}) is not zero.`, view: view() }); }
      S.push({ stage: "end", title: `"${v.w}" comes out as "${out}"`, text: "Last in, first out: the stack has returned to SP = 0100, exactly as many POPs as PUSHes.", view: view() });
      return S;
    }
  });
})();
