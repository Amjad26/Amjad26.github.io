/* Lab 04 walkthrough: Vigenère letter by letter, then the rail fence zigzag (manual: ATTACKATDAWN / LEMON, WEAREDISCOVEREDFLEEATONCE / 3 rails) */
(function () {
  const { mount, cell, row, eq, t, mod } = StepLab;
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function railPos(n, r) { const pos = []; let rr = 0, step = 1; for (let i = 0; i < n; i++) { pos.push(rr); if (r > 1) { if (rr === 0) step = 1; else if (rr === r - 1) step = -1; rr += step; } } return pos; }
  function tableau(kRow, pCol) {
    // a 7x7 window of the tabula recta around the current cell
    const rs = [-3, -2, -1, 0, 1, 2, 3].map(d => mod(kRow + d, 26)), cs = [-3, -2, -1, 0, 1, 2, 3].map(d => mod(pCol + d, 26));
    let h = `<div class="v-grid" style="grid-template-columns:repeat(8,1.9rem)">${cell("", "gap sm")}${cs.map(c => cell(A[c], "sm " + (c === pCol ? "p on" : "p"))).join("")}`;
    rs.forEach((r, ri) => { h += cell(A[r], "sm " + (r === kRow ? "k on" : "k")); cs.forEach((c, ci) => { const v = A[mod(r + c, 26)]; const cls = r === kRow && c === pCol ? "c on fx-in" : r === kRow || c === pCol ? "sw" : "dim"; const d = r === kRow ? ci * 0.08 : ri * 0.08; h += cell(v, "sm " + cls).replace('class="v-cell', `style="--d:${(r === kRow && c === pCol ? 0.65 : d).toFixed(2)}s;animation-delay:${r === kRow && c === pCol ? 0.65 : 0}s" class="v-cell`); }); });
    return h + "</div>";
  }
  mount(document.getElementById("walk"), {
    stages: [{ id: "vig", label: "Vigenère" }, { id: "rail", label: "Rail fence: write" }, { id: "read", label: "Rail fence: read" }, { id: "done", label: "Result" }],
    legend: [["p", "Plaintext"], ["k", "Key"], ["c", "Ciphertext"], ["on", "Current step"]],
    fields: [{ id: "msg", label: "Vigenère message", value: "ATTACKATDAWN", width: "12rem" }, { id: "key", label: "Key", value: "LEMON", width: "8rem" },
             { id: "rmsg", label: "Rail fence message", value: "WEAREDISCOVEREDFLEEATONCE", width: "16rem" }, { id: "rails", label: "Rails", value: "3", type: "number", width: "5rem" }],
    build(v) {
      const msg = v.msg.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 16), key = v.key.toUpperCase().replace(/[^A-Z]/g, "");
      const rmsg = v.rmsg.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 30), R = Math.max(2, Math.min(6, parseInt(v.rails, 10) || 3));
      if (!msg || !key || rmsg.length < 3) throw new Error("Type letters in the messages and the key.");
      const S = [], out = [...msg].map((c, i) => A[mod(A.indexOf(c) + A.indexOf(key[i % key.length]), 26)]);
      const rows = cur => row("Plaintext", [...msg].map((c, i) => cell(c, i === cur ? "p on" : "p")).join("")) +
        row("Key", [...msg].map((c, i) => cell(key[i % key.length], "k" + (i === cur ? " on" : ""), A.indexOf(key[i % key.length]))).join(""), "margin-bottom:1.1rem") +
        row("Ciphertext", out.map((c, i) => i <= cur ? cell(c, "c" + (i === cur ? " on" : "")) : cell("", "blank")).join(""));
      S.push({ stage: "vig", title: `Write the key ${key} repeatedly under the message`,
        text: `Vigenère is a polyalphabetic cipher: the key letter under each plaintext letter says how far to shift it (A = 0, B = 1, … Z = 25).`,
        view: rows(-1) });
      [...msg].forEach((c, i) => {
        const P = A.indexOf(c), K = A.indexOf(key[i % key.length]), C = mod(P + K, 26);
        S.push({ stage: "vig", title: `${c} + ${key[i % key.length]} = ${A[C]}`,
          text: `In the tabula recta, go along the row for key letter <b>${key[i % key.length]}</b> to the column for plaintext letter <b>${c}</b>. The cell where they meet is the ciphertext letter.`,
          view: `<div class="v-split"><div>${rows(i)}${eq(`(${t("p", P)} + ${t("k", K)}) mod 26 = ${t("c", C)} → ${t("c", A[C])}`)}</div><div>${tableau(K, P)}</div></div>` });
      });
      // rail fence
      const pos = railPos(rmsg.length, R);
      // SVG fence: rails, the zigzag path, and a token that writes (or reads) the letters
      const cw = Math.min(30, 720 / rmsg.length), rh = 46, W = rmsg.length * cw + 40, Hh = R * rh + 20;
      const px = i => 20 + i * cw + cw / 2, py = r => 20 + r * rh + rh / 2 - 10;
      const zig = (from, to) => `M${px(from)} ${py(pos[from])}` + [...Array(Math.max(0, to - from)).keys()].map(k => ` L${px(from + k + 1)} ${py(pos[from + k + 1])}`).join("");
      const fence = (from, upto, readRow = -1) => {
        let s = "";
        for (let r = 0; r < R; r++) s += `<path d="M14 ${py(r)} H${W - 14}" class="rail"/>`;
        s += `<path d="${zig(0, rmsg.length - 1)}" class="zig"/>`;
        const per = upto > from ? 1.2 / (upto - from + 1) : 0;
        for (let i = 0; i < rmsg.length; i++) {
          const shown = i <= upto, isNew = i >= from && i <= upto && readRow < 0;
          const reading = readRow >= 0 && pos[i] === readRow, readDone = readRow >= 0 && pos[i] < readRow;
          if (!shown) continue;
          const cls = reading ? "c" : readDone ? "c dim2" : "p";
          const order = reading ? [...rmsg].filter((_, k) => pos[k] === readRow && k < i).length : 0;
          const g = `<g class="fx-box ${cls}${reading ? " fx-flash" : ""}" ${reading ? FX.flashStyle(order * 0.12) : ""}><rect x="${px(i) - 12}" y="${py(pos[i]) - 13}" width="24" height="26" rx="5"/><text x="${px(i)}" y="${py(pos[i])}" class="fx-bv ${cls.split(" ")[0]}">${rmsg[i]}</text></g>`;
          s += isNew ? FX.inSvg(g, (i - from) * per + 0.1) : g;
        }
        if (readRow < 0 && upto >= from) s += FX.tok(zig(from, upto), { delay: 0, dur: 1.2 + 0.1, r: 5, cls: "p" });
        if (readRow >= 0) s += FX.tok(`M14 ${py(readRow)} H${W - 14}`, { delay: 0, dur: 1.4, r: 5, cls: "c" });
        return FX.svg(W, Hh, s, Math.min(W * 1.25, 900));
      };
      const rc = [...Array(R).keys()].map(r => [...rmsg].filter((_, i) => pos[i] === r).join(""));
      S.push({ stage: "rail", title: `Draw ${R} rails and write the message in a zigzag`,
        text: `Rail fence is a <b>transposition</b> cipher: it keeps every letter but changes their order. The message goes down and up the rails like a zigzag.`,
        view: `<div class="v-center" style="overflow-x:auto;width:100%">${fence(0, -1)}</div>` });
      const chunk = Math.max(1, Math.ceil(rmsg.length / 6));
      for (let u = chunk - 1; u < rmsg.length; u += chunk) {
        const last = Math.min(u, rmsg.length - 1), first = Math.max(0, last - chunk + 1);
        S.push({ stage: "rail", title: `Write letters ${Math.max(1, last - chunk + 2)} to ${last + 1}`,
          text: `Each letter goes one rail lower until it reaches the bottom rail, then one rail higher until it reaches the top, and so on.`,
          view: `<div class="v-center" style="overflow-x:auto;width:100%">${fence(first, last)}</div>` });
        if (last === rmsg.length - 1) break;
      }
      let sofar = "";
      rc.forEach((txt, r) => {
        sofar += txt;
        S.push({ stage: "read", title: `Read rail ${r + 1}: ${txt}`,
          text: `The ciphertext is the rails read one after another, left to right. So far: <b>${sofar}</b>.`,
          view: `<div class="v-center" style="overflow-x:auto;width:100%">${fence(rmsg.length, rmsg.length - 1, r)}${eq(`${rc.slice(0, r + 1).map(x => t("c", x)).join(" + ")}`)}</div>` });
      });
      S.push({ stage: "done", title: "Both results",
        text: `Vigenère changes the letters (substitution); rail fence changes their positions (transposition). Real ciphers such as DES combine both ideas many times.`,
        view: `<div class="v-center">${eq(`Vigenère (${key}):  ${t("p", msg)}  →  ${t("c", out.join(""))}`)}${eq(`Rail fence (${R} rails):  ${t("p", rmsg)}  →  ${t("c", rc.join(""))}`)}</div>` });
      return S;
    }
  });
})();
