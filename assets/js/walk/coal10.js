/* COAL Lab 10: what the serial monitor's E, F, M and D commands do to memory */
(function () {
  const { cells, text, term, H } = CK;
  const CMDS = ["E 0000:1000 (enter AB CD EF 34)", "F 0000:4000,10,56781234", "M 0000:4000,10,0000:2000", "R AX then R"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "type", label: "Type the command" }, { id: "work", label: "Memory changes" }, { id: "check", label: "Check with D" }],
    legend: [["p", "Byte written now"], ["k", "Already written"], ["on", "Being read"]],
    fields: [{ id: "c", label: "Command", value: CMDS[1], type: "select", options: CMDS }],
    build(v) {
      const m = new X86T.Monitor(), c = m.kit.cpu, S = [], tr = [];
      const row = (a, hot = () => "", y = 40, n = 16, w = 34) => text(20, y + 16, H(a, 4), "ck-lab", "start") + cells(70, y, Array.from({ length: n }, (_, i) => H(c.rb(0, a + i), 2)), { w, hot });
      const say = (cmd) => { tr.push([m.prompt + cmd, "p"]); const o = m.exec(cmd); if (o) o.split("\n").forEach(l => tr.push(l)); };
      if (v.c.startsWith("E")) {
        S.push({ stage: "type", title: "E 0000:1000", text: "E shows the address, its old value (FF) and a ?; type a new byte and press Enter to move on.", view: FX.svg(640, 90, row(0x1000, i => i === 0 ? "on" : ""), 640) + term((say("E 0000:1000"), tr.concat([[m.prompt, "in"]])), "Serial monitor") });
        ["AB", "CD", "EF", "34"].forEach((b, i) => { const pr = m.prompt; m.exec(b); tr.push([pr + b, "in"]); S.push({ stage: "work", title: `${b} stored at 0000:${H(0x1000 + i, 4)}`, text: "Enter stores the byte and shows the next address.", view: FX.svg(640, 90, row(0x1000, j => j === i ? "p" : j < i ? "k" : j === i + 1 ? "on" : ""), 640) + term(tr.concat([[m.prompt, "in"]]), "Serial monitor") }); });
        { const pr = m.prompt; m.exec(""); tr.push([pr, "in"]); }
        say("D 0000:1000 10");
        S.push({ stage: "check", title: "An empty line ends E; D shows the bytes", text: "D 0000:1000 10 dumps 10h = 16 bytes from 1000.", view: FX.svg(640, 90, row(0x1000, j => j < 4 ? "k" : ""), 640) + term(tr, "Serial monitor") });
      } else if (v.c.startsWith("F") || v.c.startsWith("M")) {
        if (v.c.startsWith("M")) { m.exec("F 0000:4000,10,56781234"); tr.push(["(4000 to 400F already filled with 56 78 12 34 …)", "dim"]); }
        const isF = v.c.startsWith("F"); say(isF ? "F 0000:4000,10,56781234" : "M 0000:4000,10,0000:2000");
        const k2 = new X86T.Monitor(); if (!isF) k2.exec("F 0000:4000,10,56781234");
        const c2 = k2.kit.cpu, pat = [0x56, 0x78, 0x12, 0x34];
        const rowAt = (cc, a, hot, y) => text(20, y + 16, H(a, 4), "ck-lab", "start") + cells(70, y, Array.from({ length: 16 }, (_, i) => H(cc.rb(0, a + i), 2)), { w: 34, hot });
        S.push({ stage: "type", title: isF ? "F address,length,data" : "M from,length,to", text: isF ? "Fill 10h bytes from 4000 with the pattern 56 78 12 34, repeated." : "Move (copy) 10h bytes from 4000 to 2000.", view: FX.svg(640, 130, rowAt(c2, 0x4000, () => "", 20) + rowAt(c2, 0x2000, () => "", 80), 640) + term(tr, "Serial monitor") });
        for (let i = 0; i < 16; i += 4) {
          for (let j = i; j < i + 4; j++) { if (isF) c2.wb(0, 0x4000 + j, pat[j % 4]); else c2.wb(0, 0x2000 + j, c2.rb(0, 0x4000 + j)); }
          S.push({ stage: "work", title: isF ? `Bytes ${i} to ${i + 3}: 56 78 12 34` : `Copy bytes ${i} to ${i + 3}`, text: isF ? "The four-byte pattern repeats until the length runs out." : "Each byte is read from the source block and written to the destination.",
            view: FX.svg(640, 130, rowAt(c2, 0x4000, j => isF ? (j >= i && j < i + 4 ? "p" : j < i ? "k" : "") : (j >= i && j < i + 4 ? "on" : ""), 20) + rowAt(c2, 0x2000, j => !isF ? (j >= i && j < i + 4 ? "p" : j < i ? "k" : "") : "", 80), 640) + term(tr, "Serial monitor") });
        }
        say(isF ? "D 0000:4000 10" : "D 0000:2000 10");
        S.push({ stage: "check", title: "D confirms it", text: isF ? "In the lab the length is 100h, so the pattern fills 256 bytes, 4000 to 40FF." : "The destination now holds a copy; the source is unchanged.", view: FX.svg(640, 130, rowAt(c2, 0x4000, () => isF ? "k" : "", 20) + rowAt(c2, 0x2000, () => isF ? "" : "k", 80), 640) + term(tr, "Serial monitor") });
      } else {
        say("R");
        S.push({ stage: "type", title: "R shows every register", text: "After reset SP = 0540 and IP = 1000; the others are 0000.", view: term(tr, "Serial monitor") });
        tr.push([m.prompt + "R AX", "p"]); m.exec("R AX"); const pr = m.prompt; m.exec("1234"); tr.push([pr + "1234", "in"]);
        S.push({ stage: "work", title: "R AX: change one register", text: "R followed by a register name shows its value and waits; type a new value and Enter.", view: term(tr, "Serial monitor") });
        say("R");
        S.push({ stage: "check", title: "R again: AX = 1234", text: "The change is kept until the program or another R command changes it.", view: term(tr, "Serial monitor") });
      }
      return S;
    }
  });
})();
