/* COAL Lab 01: DEBUG assembles a program into memory, then T runs it one instruction at a time */
(function () {
  const { reg, cells, text, term, note, H } = CK;
  const PROGS = {
    "mov ax,0002 / mov bx,0004 / add ax,bx": { asm: ["mov ax,0002", "mov bx,0004", "add ax,bx", "nop"], data: [] },
    "Task 4: add the bytes at 120, 133, 122": { asm: ["mov al,[120]", "add al,[133]", "add al,[122]"], data: ["e 120 02", "e 133 04", "e 122 03"] },
    "Task 5: subtract, store, add": { asm: ["mov al,[120]", "sub al,[133]", "mov [120],al", "add al,[122]"], data: ["e 120 02", "e 133 04", "e 122 03"] },
    "ACT 1.1: mov / add / mov / sub": { asm: ["mov ax,2864", "add ax,3749", "mov bx,ax", "sub bx,2805", "nop"], data: [] },
  };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "data", label: "Enter data" }, { id: "asm", label: "Assemble (A)" }, { id: "run", label: "Trace (T)" }, { id: "end", label: "Result" }],
    legend: [["p", "Changed by this step"], ["on", "Instruction about to run (CS:IP)"], ["k", "Data bytes"]],
    fields: [{ id: "p", label: "Program", value: "Task 5: subtract, store, add", type: "select", options: Object.keys(PROGS) }],
    build(v) {
      const P = PROGS[v.p], D = new X86T.Debug(), c = D.cpu, S = [], tr = [];
      const useData = P.data.length > 0;
      function view(hiIns, changedRegs = [], changedMem = []) {
        const code = []; let off = 0x100;
        const ins = [];
        for (let i = 0; i < 6 && off < 0x100 + 24; i++) { const u = c.unasm(c.s[1], off); if (u.d.mn === "add" && u.bytes === "0000") break; ins.push([off, u]); off += u.len; }
        const bytes = [], hot = [];
        ins.forEach(([o, u], i) => { for (let k = 0; k < u.len; k++) { bytes.push(H(c.rb(c.s[1], o + k), 2)); hot.push(o === hiIns ? "on" : ""); } });
        let s = text(20, 18, `Code at ${H(c.s[1], 4)}:0100`, "ck-lab", "start") + cells(20, 34, bytes.slice(0, 14), { hot: i => hot[i], w: 40, addr: i => i % 2 ? "" : H(0x100 + i, 3) });
        const R = [["AX", 0], ["BX", 3], ["IP", -1]];
        R.forEach(([n, k], i) => { const val = k < 0 ? c.ip : c.r[k]; s += reg(20 + i * 140, 96, n, H(val, 4), changedRegs.includes(n) ? "p" : "", 128); });
        if (useData) s += text(456, 113, "Data", "ck-lab", "end") + cells(466, 96, [0x120, 0x122, 0x133].map(a => H(c.rb(c.s[3], a), 2)), { addr: i => H([0x120, 0x122, 0x133][i], 3), hot: i => changedMem.includes(i) ? "p" : "k", w: 52 });
        const F = c.f, fl = [F.of ? "OV" : "NV", F.sf ? "NG" : "PL", F.zf ? "ZR" : "NZ", F.af ? "AC" : "NA", F.pf ? "PE" : "PO", F.cf ? "CY" : "NC"].join(" ");
        s += text(20, 152, "flags  " + fl, "ck-s", "start");
        return FX.svg(640, 166, s, 640) + term(tr.slice(-9));
      }
      const push = (cmd, out) => { tr.push([D.prompt + cmd, "p"]); if (out) out.split("\n").forEach(l => tr.push(l)); };
      if (useData) {
        P.data.forEach(cmd => { push(cmd, D.exec(cmd)); });
        S.push({ stage: "data", title: "E puts the data in memory", text: "e 120 02 writes 02 at offset 120 of the data segment; the other two commands set 133 and 122. DEBUG numbers are always hexadecimal.", view: view(-1, [], [0, 1, 2]) });
      }
      push("a 100"); D.exec("a 100");
      P.asm.forEach(l => { const pr = D.prompt; D.exec(l); tr.push([pr + l, "in"]); });
      tr.push([D.prompt, "in"]); const size = D.asmAt[1] - 0x100; D.exec("");
      S.push({ stage: "asm", title: "A 100 assembles at offset 100", text: `Each line typed after <code>a 100</code> is turned into machine code and stored from CS:0100 on; an empty line ends. The ${P.asm.length} instructions take ${H(size, 2)}h bytes, up to ${H(0x100 + size, 4)}.`, view: view(0x100) });
      for (let i = 0; i < P.asm.length; i++) {
        const before = { r: Array.from(c.r), m: [0x120, 0x122, 0x133].map(a => c.rb(c.s[3], a)) }, ip = c.ip, u = c.unasm(c.s[1], ip);
        const out = D.exec("t"); tr.push([D.prompt.replace(/ $/, "") + "t", "p"]); out.split("\n").forEach(l => tr.push(l));
        const ch = []; if (before.r[0] !== c.r[0]) ch.push("AX"); if (before.r[3] !== c.r[3]) ch.push("BX"); ch.push("IP");
        const cm = [0x120, 0x122, 0x133].map((a, k) => before.m[k] !== c.rb(c.s[3], a) ? k : -1).filter(k => k >= 0);
        const ins = X86T.debugIns(u.text).replace(/\s+/, " ");
        S.push({ stage: "run", title: `t runs ${ins}`, text: `${u.len} byte${u.len > 1 ? "s" : ""} (${u.bytes}). ${ch.filter(n => n !== "IP").map(n => `${n} is now ${H(c.r[n === "AX" ? 0 : 3], 4)}`).join(", ") || "No register except IP changes"}${cm.length ? `; memory at ${["120", "122", "133"][cm[0]]} becomes ${H(c.rb(c.s[3], [0x120, 0x122, 0x133][cm[0]]), 2)}` : ""}. IP moves on to ${H(c.ip, 4)}, the next instruction.`, view: view(c.ip, ch, cm) });
      }
      S.push({ stage: "end", title: "The registers hold the result", text: `AX = ${H(c.r[0], 4)}${c.r[3] ? `, BX = ${H(c.r[3], 4)}` : ""}. The flags line (NV PL NZ…) records the last arithmetic result: CY means a carry or borrow, NG a negative result, ZR zero.`, view: view(-1) });
      return S;
    }
  });
})();
