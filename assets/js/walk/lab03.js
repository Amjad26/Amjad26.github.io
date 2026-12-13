/* Lab 03 walkthrough: build the Playfair square, split into pairs, encrypt pair by pair (manual: MONARCHY, MUSTARDPLASTER) */
(function () {
  const { mount, cell, row, eq, t, esc } = StepLab;
  function square(key) {
    const seen = new Set(), sq = [], order = [];
    for (const ch of (key.toUpperCase().replace(/J/g, "I") + "ABCDEFGHIKLMNOPQRSTUVWXYZ")) {
      if (/[A-Z]/.test(ch) && !seen.has(ch)) { seen.add(ch); sq.push(ch); order.push(sq.length <= new Set(key.toUpperCase().replace(/J/g, "I").replace(/[^A-Z]/g, "")).size ? "key" : "rest"); }
    }
    return { sq, order };
  }
  function pairs(text) {
    const s = text.toUpperCase().replace(/J/g, "I").replace(/[^A-Z]/g, ""), out = [];
    let i = 0;
    while (i < s.length) {
      const a = s[i], b = s[i + 1];
      if (b === undefined) { out.push([a, "X", "pad"]); i += 1; }
      else if (a === b) { out.push([a, "X", "dup"]); i += 1; }
      else { out.push([a, b, ""]); i += 2; }
    }
    return out;
  }
  function enc(sq, a, b) {
    const pa = sq.indexOf(a), pb = sq.indexOf(b);
    const ra = Math.floor(pa / 5), ca = pa % 5, rb = Math.floor(pb / 5), cb = pb % 5;
    if (ra === rb) return { rule: "row", out: [sq[ra * 5 + (ca + 1) % 5], sq[rb * 5 + (cb + 1) % 5]] };
    if (ca === cb) return { rule: "col", out: [sq[((ra + 1) % 5) * 5 + ca], sq[((rb + 1) % 5) * 5 + cb]] };
    return { rule: "rect", out: [sq[ra * 5 + cb], sq[rb * 5 + ca]] };
  }
  function grid(sq, upto = 25, hiP = [], hiC = [], keyLen = 0) {
    return `<div class="v-grid" style="grid-template-columns:repeat(5,2.6rem)">${sq.map((c, i) => {
      let cls = i >= upto ? "blank" : i < keyLen ? "k" : "";
      if (hiP.includes(c)) cls = "p on"; else if (hiC.includes(c)) cls = "c on";
      return cell(i >= upto ? "" : c, cls).replace('class="v-cell', 'style="width:2.6rem;height:2.6rem" class="v-cell');
    }).join("")}</div>`;
  }
  // animated key square: highlights the pair, draws the rule and moves tokens to the ciphertext letters
  function keySquare(sq, pair, outp, rule, keyLen) {
    const cs = 50, o = 22, cx = i => o + (i % 5) * cs + cs / 2, cy = i => o + Math.floor(i / 5) * cs + cs / 2;
    const [a, b] = pair.map(ch => sq.indexOf(ch)), [ca, cb] = outp.map(ch => sq.indexOf(ch));
    let s = "";
    sq.forEach((ch, i) => {
      const cls = i === a || i === b ? "p" : (i === ca || i === cb) ? "c" : i < keyLen ? "k" : "";
      s += `<g class="fx-box ${cls}${cls === "c" ? " fx-flash" : ""}" ${cls === "c" ? FX.flashStyle(1.1) : ""}><rect x="${o + (i % 5) * cs + 3}" y="${o + Math.floor(i / 5) * cs + 3}" width="${cs - 6}" height="${cs - 6}" rx="8"/><text x="${cx(i)}" y="${cy(i)}" class="fx-bv ${cls}">${ch}</text></g>`;
    });
    const arrow = (from, to, d, delay) => FX.draw(d, "pf-arrow", delay, 'marker-end="url(#pfa)"') + FX.tok(d, { delay: delay + 0.1, dur: .7, r: 6, cls: "p", label: sq[from] });
    const defs = `<defs><marker id="pfa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="pf-head"/></marker></defs>`;
    const seg = (i, j, bend = 0) => {
      const x1 = cx(i), y1 = cy(i), x2 = cx(j), y2 = cy(j);
      if (bend) return `M${x1} ${y1} Q${(x1 + x2) / 2 + bend[0]} ${(y1 + y2) / 2 + bend[1]} ${x2} ${y2}`;
      return `M${x1} ${y1} L${x2} ${y2}`;
    };
    if (rule === "row") {
      [[a, ca], [b, cb]].forEach(([i, j], k) => s += arrow(i, j, j % 5 > i % 5 ? seg(i, j) : seg(i, j, [0, -46]), 0.2 + k * 0.5));
    } else if (rule === "col") {
      [[a, ca], [b, cb]].forEach(([i, j], k) => s += arrow(i, j, j > i ? seg(i, j) : seg(i, j, [46, 0]), 0.2 + k * 0.5));
    } else {
      const xs = [a % 5, b % 5].sort((p, q) => p - q), ys = [Math.floor(a / 5), Math.floor(b / 5)].sort((p, q) => p - q);
      const x0 = o + xs[0] * cs + 2, y0 = o + ys[0] * cs + 2, w = (xs[1] - xs[0] + 1) * cs - 4, h = (ys[1] - ys[0] + 1) * cs - 4;
      s += FX.draw(`M${x0} ${y0} H${x0 + w} V${y0 + h} H${x0} Z`, "pf-rect", 0);
      [[a, ca], [b, cb]].forEach(([i, j], k) => s += arrow(i, j, seg(i, j), 0.5 + k * 0.5));
    }
    return FX.svg(o * 2 + cs * 5, o * 2 + cs * 5, defs + s, 300);
  }
  const RULE = {
    row: ["Same row", "Both letters are in the same row, so each one is replaced by the letter to its <b>right</b> (wrapping round to the start of the row)."],
    col: ["Same column", "Both letters are in the same column, so each one is replaced by the letter <b>below</b> it (wrapping round to the top)."],
    rect: ["Rectangle", "The letters are in different rows and columns. They mark two corners of a rectangle: each letter is replaced by the corner in <b>its own row</b> and the other letter's column."],
  };
  mount(document.getElementById("walk"), {
    stages: [{ id: "square", label: "Key square" }, { id: "pairs", label: "Split into pairs" }, { id: "enc", label: "Encrypt pairs" }, { id: "done", label: "Result" }],
    legend: [["k", "Key letter in the square"], ["p", "Plaintext pair"], ["c", "Ciphertext pair"], ["on", "Current pair"]],
    fields: [{ id: "key", label: "Keyword", value: "MONARCHY", width: "10rem" }, { id: "msg", label: "Message", value: "MUSTARDPLASTER", width: "14rem" }],
    build(v) {
      const keyClean = [...new Set(v.key.toUpperCase().replace(/J/g, "I").replace(/[^A-Z]/g, ""))].join("");
      if (!keyClean) throw new Error("The keyword needs at least one letter.");
      const msgClean = v.msg.toUpperCase().replace(/[^A-Z]/g, "");
      if (msgClean.length < 2) throw new Error("Type a message of at least two letters.");
      if (msgClean.length > 24) throw new Error("Keep the message to 24 letters or fewer for the walkthrough.");
      const { sq } = square(keyClean), kl = keyClean.length, S = [];
      S.push({ stage: "square", title: `Write the keyword ${keyClean} into the square`,
        text: `The square has 25 cells, so I and J share one. Write the keyword's letters first, skipping any letter already used.`,
        view: `<div class="v-center">${grid(sq, kl, [], [], kl)}</div>` });
      S.push({ stage: "square", title: "Fill the rest with the unused letters in order",
        text: `After the keyword come the remaining letters of the alphabet, A to Z without J. Both people need the same keyword to build the same square.`,
        view: `<div class="v-center">${grid(sq, 25, [], [], kl)}</div>` });
      const ps = pairs(msgClean);
      const pairRow = (cur, results) => `<div class="v-row" style="flex-wrap:wrap;justify-content:center;gap:.9rem">${ps.map((p, i) =>
        `<span style="display:inline-flex;flex-direction:column;gap:.3rem;align-items:center"><span style="display:flex;gap:.2rem">${cell(p[0], i === cur ? "p on" : i < cur || cur === -2 ? "p" : "")}${cell(p[1], (p[2] ? "k " : "") + (i === cur ? "p on" : i < cur || cur === -2 ? "p" : ""))}</span>${results ? `<span style="display:flex;gap:.2rem">${i <= cur || cur === -2 ? cell(results[i][0], "c" + (i === cur ? " on" : "")) + cell(results[i][1], "c" + (i === cur ? " on" : "")) : cell("", "blank") + cell("", "blank")}</span>` : ""}</span>`).join("")}</div>`;
      const notes = ps.filter(p => p[2]).map(p => p[2] === "dup" ? `${p[0]}${p[0]} is a double letter, so an X is put between them` : `the last letter ${p[0]} is alone, so an X is added`);
      S.push({ stage: "pairs", title: "Split the message into pairs of letters",
        text: `Playfair encrypts two letters at a time. ${notes.length ? "Here " + notes.join("; ") + "." : "No pair has a repeated letter and the length is even, so no X is needed."}`,
        view: `<div class="v-center">${eq(t("p", msgClean))}<div style="height:.8rem"></div>${pairRow(-1)}</div>` });
      const res = ps.map(p => enc(sq, p[0], p[1]));
      ps.forEach((p, i) => {
        const r = res[i];
        S.push({ stage: "enc", title: `Pair ${i + 1}: ${p[0]}${p[1]} → ${r.out.join("")} (${RULE[r.rule][0].toLowerCase()})`,
          text: RULE[r.rule][1],
          view: `<div class="v-split"><div>${keySquare(sq, [p[0], p[1]], r.out, r.rule, kl)}</div><div>${pairRow(i, res.map(x => x.out))}</div></div>` });
      });
      const cipher = res.map(r => r.out.join("")).join("");
      S.push({ stage: "done", title: `Ciphertext: ${cipher}`,
        text: `To decrypt, use the same square and reverse each rule: move <b>left</b> in a row, <b>up</b> in a column, and swap corners for a rectangle. Then remove the padding Xs.`,
        view: `<div class="v-center">${pairRow(-2, res.map(x => x.out))}${eq(`${t("p", msgClean)}  →  ${t("c", cipher)}`)}</div>` });
      return S;
    }
  });
})();
