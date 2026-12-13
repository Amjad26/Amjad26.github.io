/* Animated DES walkthrough for Lab 05 (encryption) and Lab 06 (decryption).
   Data travels through a Feistel round diagram; permutations are drawn as lines from input bits to output bits. Uses des.js and fx.js. */
window.desWalk = function (mode) {
  const { mount, eq, t } = StepLab;
  const { run, bitsToHex: H, hexToBits, clean, tables: T } = DES;
  const enc = mode === "enc";
  const g = (b, n) => (b.match(new RegExp(`.{1,${n}}`, "g")) || []).join(" ");

  /* ---------- building blocks ---------- */
  // a row of bits; changed = indexes that changed (flash), groups = gap every n bits
  function bits(b, { group = 8, changed = [], dim = [], delay = 0, label = "" } = {}) {
    const ch = new Set(changed), dm = new Set(dim);
    let h = "";
    [...b].forEach((c, i) => {
      if (i && group && i % group === 0) h += '<span class="sep"></span>';
      h += `<span class="${c === "1" ? "one" : ""}${ch.has(i) ? " chg" : ""}" style="${ch.has(i) ? `--d:${(delay + i * 0.012).toFixed(2)}s;` : ""}${dm.has(i) ? "opacity:.3" : ""}">${c}</span>`;
    });
    return `<div style="margin:.35rem 0">${label ? `<div class="v-lbl" style="width:auto;text-align:center;padding:0 0 .2rem">${label}</div>` : ""}<div class="bitrow">${h}</div></div>`;
  }
  // permutation drawn as lines: src bits on top, table maps output position -> input position (1-based)
  function permLines(src, table, { title = "", dst = null, dropped = [], top = "input", bottom = "output", hi = null } = {}) {
    const W = 760, nT = src.length, nB = table.length, cw = Math.min(11, 700 / Math.max(nT, nB));
    const xT = i => (W - nT * cw) / 2 + i * cw + cw / 2, xB = i => (W - nB * cw) / 2 + i * cw + cw / 2;
    const out = dst || table.map(p => src[p - 1]).join("");
    let s = `<text x="${W / 2}" y="8" class="fx-bt">${top}</text><text x="${W / 2}" y="190" class="fx-bt">${bottom}</text>`;
    [...src].forEach((c, i) => {
      const drop = dropped.includes(i);
      s += `<rect x="${xT(i) - cw / 2 + .5}" y="18" width="${cw - 1}" height="16" rx="2" class="pb ${c === "1" ? "one" : ""}" ${drop ? 'opacity=".25"' : ""}/>`;
    });
    const step = Math.min(0.025, 1.6 / nB);
    table.forEach((p, j) => {
      const isHi = hi === null || hi.includes(j);
      s += FX.draw(`M${xT(p - 1).toFixed(1)} 35 C${xT(p - 1).toFixed(1)} 95 ${xB(j).toFixed(1)} 105 ${xB(j).toFixed(1)} 160`, `pl ${out[j] === "1" ? "one" : ""} ${isHi ? "" : "faint"}`, j * step);
    });
    [...out].forEach((c, j) => { s += FX.inSvg(`<rect x="${xB(j) - cw / 2 + .5}" y="161" width="${cw - 1}" height="16" rx="2" class="pb ${c === "1" ? "one" : ""}"/>`, j * step + 0.45); });
    return `${title ? `<p class="v-note" style="margin:0 0 .3rem">${title}</p>` : ""}${FX.svg(W, 198, s)}`;
  }

  /* ---------- the Feistel round diagram ---------- */
  const SX = i => 307 + i * 55;          // S-box x positions
  const PATH = {
    RtoE: "M605 70 V110", EtoX: "M605 154 V181", KtoX: "M550 196 H591",
    XtoS: i => `M605 209 C605 225 ${SX(i) + 24} 222 ${SX(i) + 24} 240`,
    StoP: i => `M${SX(i) + 24} 280 C${SX(i) + 24} 296 605 290 605 305`,
    PtoX2: "M490 325 H169", LtoX2: "M155 70 V311",
    X2toR: "M155 339 C155 375 605 362 605 400", RtoL: "M720 45 H748 V370 C748 392 155 378 155 400",
  };
  function round(r, kName, phase, { full = false } = {}) {
    // phase: which part is animated: "start" | "E" | "K" | "S" | "P" | "swap" | "all" | "none"
    const on = x => phase === x || full;
    const sv = r.f.sbox;
    let s = `<defs><marker id="dah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="arrowhead"/></marker></defs>`;
    const w = (d, cls = "") => `<path d="${d}" class="wire ${cls}" marker-end="url(#dah)"/>`;
    s += w(PATH.RtoE) + w(PATH.EtoX) + w(PATH.KtoX, "k") + w(PATH.PtoX2) + w(PATH.LtoX2) + w(PATH.X2toR) + w(PATH.RtoL);
    for (let i = 0; i < 8; i++) s += w(PATH.XtoS(i)) + `<path d="${PATH.StoP(i)}" class="wire"/>`;
    s += FX.box(40, 20, 230, 50, `L${r.i - 1}`, H(r.Lin)) + FX.box(490, 20, 230, 50, `R${r.i - 1}`, H(r.Rin));
    const t0 = full ? 0 : 0;
    // timings for a full round
    const tm = full ? { E: 0, K: 0.7, S: 1.2, P: 1.9, X2: 2.4, sw: 2.9 } : { E: 0, K: 0, S: 0, P: 0, X2: 0, sw: 0 };
    s += FX.box(490, 110, 230, 44, "E: expand 32 → 48", on("E") ? H(r.f.ER) : "", { flash: on("E") ? tm.E + 0.7 : null, cls: phase === "E" ? "on" : "" });
    s += FX.box(300, 176, 250, 40, kName, H(r.K), { cls: "k" + (phase === "K" ? " on" : ""), vcls: "k" });
    s += `<g class="fx-op"><circle cx="605" cy="195" r="14"/><text x="605" y="195">⊕</text></g>`;
    for (let i = 0; i < 8; i++) s += FX.box(SX(i), 240, 48, 40, `S${i + 1}`, on("S") || phase === "P" || phase === "swap" || phase === "done" ? String(sv[i].v) : "", { cls: phase === "S" ? "on" : "", flash: on("S") ? tm.S + 0.75 + i * 0.05 : null });
    s += FX.box(490, 305, 230, 40, "P: permute", (on("P") || phase === "swap" || phase === "done") ? H(r.f.PR) : "", { cls: phase === "P" ? "on" : "", flash: on("P") ? tm.P + 0.6 : null });
    s += `<g class="fx-op"><circle cx="155" cy="325" r="14"/><text x="155" y="325">⊕</text></g>`;
    const showNew = on("swap") || phase === "done";
    s += FX.box(40, 400, 230, 50, `L${r.i} = R${r.i - 1}`, showNew ? H(r.L) : "", { flash: showNew && phase !== "done" ? tm.sw + 0.9 : null });
    s += FX.box(490, 400, 230, 50, `R${r.i} = L${r.i - 1} ⊕ f`, showNew ? H(r.R) : "", { cls: "c", vcls: "c", flash: showNew && phase !== "done" ? tm.sw + 0.9 : null });
    // tokens
    if (on("E")) s += FX.tok(PATH.RtoE, { delay: tm.E, dur: .55, label: full ? "" : "32 bits" });
    if (on("K")) s += FX.tok(PATH.EtoX, { delay: tm.K, dur: .45 }) + FX.tok(PATH.KtoX, { delay: tm.K, dur: .45, cls: "k" });
    if (on("S")) for (let i = 0; i < 8; i++) s += FX.tok(PATH.XtoS(i), { delay: tm.S + i * 0.05, dur: .6, r: 5 });
    if (on("P")) for (let i = 0; i < 8; i++) s += FX.tok(PATH.StoP(i), { delay: tm.P + i * 0.04, dur: .5, r: 4 });
    if (on("swap")) s += FX.tok(PATH.PtoX2, { delay: tm.X2, dur: .6 }) + FX.tok(PATH.LtoX2, { delay: tm.X2, dur: .6 }) +
      FX.tok(PATH.X2toR, { delay: tm.sw, dur: .8, cls: "c" }) + FX.tok(PATH.RtoL, { delay: tm.sw, dur: .9 });
    return FX.svg(760, 460, s, 720);
  }
  function ladder(res, upto, keyNames) {
    let s = "";
    for (let i = 0; i < 16; i++) {
      const y = 8 + i * 27, done = i < upto, cur = i === upto - 1;
      s += `<rect x="8" y="${y}" width="150" height="21" rx="5" class="lad ${done ? "done" : ""} ${cur ? "cur" : ""}"/>` +
        `<text x="30" y="${y + 11}" class="fx-bt">${i + 1}</text><text x="92" y="${y + 11}" style="font-size:10.5px" class="${done ? "" : "fx-bt"}">${done ? H(res.rounds[i].R) : keyNames[i]}</text>`;
    }
    if (upto > 1) s += FX.tok(`M166 ${8 + (upto - 2) * 27 + 10} V${8 + (upto - 1) * 27 + 10}`, { delay: 2.2, dur: .5, r: 5, cls: "c", stay: true });
    return FX.svg(176, 444, s, 176);
  }
  const twoCol = (a, b) => `<div class="v-split" style="align-items:flex-start;gap:1.2rem;flex-wrap:nowrap"><div style="flex:1;min-width:0">${a}</div><div style="flex:none">${b}</div></div>`;

  mount(document.getElementById("walk"), {
    stages: [{ id: "setup", label: "Setup" }, { id: "keys", label: "Round keys" }, { id: "ip", label: "Initial permutation" }, { id: "r1", label: "Round 1 in detail" },
             { id: "rounds", label: "Rounds 2 to 16" }, { id: "fp", label: "Final permutation" }],
    legend: [["p", "A 1 bit"], ["k", "Round key"], ["c", enc ? "New right half / ciphertext" : "New right half / plaintext"], ["on", "Part working now"]],
    fields: [{ id: "blk", label: enc ? "Plaintext block (16 hex digits)" : "Ciphertext block (16 hex digits)", value: enc ? "0123456789ABCDEF" : "85E813540F0AB405", width: "13rem" },
             { id: "key", label: "Key (16 hex digits)", value: "133457799BBCDFF1", width: "13rem" }],
    speed: 3400,
    tip: "Each step plays a short animation; press Next when you are ready, or Play to watch all of it.",
    build(v) {
      const blk = clean(v.blk), key = clean(v.key);
      if (blk.length !== 16 || key.length !== 16) throw new Error("The block and the key must each be exactly 16 hex digits (64 bits).");
      const res = run(blk, key, enc ? "enc" : "dec"), ks = res.ks;
      const keyNames = res.rounds.map((_, i) => enc ? `K${i + 1}` : `K${16 - i}`);
      const S = [], parity = [7, 15, 23, 31, 39, 47, 55, 63];
      S.push({ stage: "setup", title: enc ? "A 64-bit block and a 64-bit key" : "Start from the ciphertext and the same key",
        text: enc ? "DES encrypts 64 bits at a time. The key is also 64 bits, but every 8th bit is a parity bit, so only 56 bits are secret."
                  : "Decryption runs exactly the same network as encryption. The only change is the order of the round keys: K16 is used first and K1 last.",
        view: bits(res.input, { label: `${enc ? "Plaintext" : "Ciphertext"} ${blk}`, changed: [...Array(64).keys()] }) + bits(ks.key, { label: `Key ${key} (faded bits are parity bits)`, dim: parity }) });
      S.push({ stage: "keys", title: "PC-1 picks 56 key bits in a new order", text: "Permuted Choice 1 throws away the 8 parity bits and shuffles the rest. Each line connects a key bit to its new place.",
        view: permLines(ks.key, T.PC1, { top: "64-bit key", bottom: "56 bits: C0 (left 28) and D0 (right 28)", dropped: parity }) });
      const r1 = ks.rounds[0];
      const rot = (b, label, shift) => {
        const W = 760, cw = 22, x0 = (W - 28 * cw) / 2;
        let s = `<text x="${W / 2}" y="8" class="fx-bt">${label}0, then rotated left by ${shift}</text>`;
        [...b].forEach((c, i) => { s += `<rect x="${x0 + i * cw + 1}" y="22" width="${cw - 2}" height="22" rx="3" class="pb ${c === "1" ? "one" : ""}"/><text x="${x0 + i * cw + cw / 2}" y="33" style="font-size:10px">${c}</text>`; });
        const after = b.slice(shift) + b.slice(0, shift);
        [...after].forEach((c, i) => { s += FX.inSvg(`<rect x="${x0 + i * cw + 1}" y="92" width="${cw - 2}" height="22" rx="3" class="pb ${c === "1" ? "one" : ""}"/><text x="${x0 + i * cw + cw / 2}" y="103" style="font-size:10px">${c}</text>`, 0.9 + i * 0.01); });
        for (let k = 0; k < shift; k++) s += FX.tok(`M${x0 + k * cw + cw / 2} 46 C${x0 + k * cw + cw / 2} 80 ${x0 + (28 - shift + k) * cw + cw / 2} 60 ${x0 + (28 - shift + k) * cw + cw / 2} 90`, { delay: 0.1, dur: .8, r: 6, cls: "k", label: b[k] });
        for (let i = shift; i < 28; i++) s += FX.draw(`M${x0 + i * cw + cw / 2} 46 L${x0 + (i - shift) * cw + cw / 2} 90`, "pl faint", 0.1 + i * 0.008);
        return FX.svg(W, 120, s);
      };
      S.push({ stage: "keys", title: `Each half rotates left: round 1 shifts by ${r1.shift}`, text: "The first bit falls off the left end and comes back on the right. Rounds 1, 2, 9 and 16 rotate by one bit; the others by two, so every round gets different key bits.",
        view: rot(ks.C0, "C", r1.shift) + rot(ks.D0, "D", r1.shift) });
      S.push({ stage: "keys", title: "PC-2 picks 48 of the 56 bits: round key K1", text: "Permuted Choice 2 selects and shuffles 48 bits from C1 D1. Repeating rotate-and-select gives 16 different round keys.",
        view: permLines(r1.C + r1.D, T.PC2, { top: "C1 D1 (56 bits)", bottom: "K1 (48 bits)" }) });
      S.push({ stage: "keys", title: enc ? "All 16 round keys" : "All 16 round keys, used from the bottom up",
        text: enc ? "Each round of the cipher uses its own key." : "Decryption uses the same keys in reverse: K16 in round 1 down to K1 in round 16.",
        view: `<table class="v-tbl"><tr><th>Key</th><th>48 bits (hex)</th>${enc ? "" : "<th>Used in round</th>"}</tr>${ks.rounds.map((r, i) => FX.inHtml(`<td class="v-t k">K${i + 1}</td><td>${H(r.K)}</td>${enc ? "" : `<td>${16 - i}</td>`}`, i * 0.06, "tr")).join("")}</table>` });
      S.push({ stage: "ip", title: "Initial permutation: the 64 bits are shuffled", text: "IP moves bit 58 to the front, then 50, 42 and so on. It adds no security by itself; it was designed for 1970s hardware. Follow the lines.",
        view: permLines(res.input, T.IP, { top: enc ? "plaintext bits" : "ciphertext bits", bottom: "after IP: left half L0 | right half R0" }) });
      const R = res.rounds[0], k1 = keyNames[0];
      S.push({ stage: "r1", title: "Split into L0 and R0, then start round 1", text: "Every round has the same shape (a Feistel round). The right half goes through the f-function with the round key; the result is XORed into the left half.",
        view: round(R, k1, "start") });
      S.push({ stage: "r1", title: "Expansion: R0 grows from 32 to 48 bits", text: "The E table copies some bits twice (the lines that split), so the 32-bit half becomes 48 bits, the same size as the round key.",
        view: twoCol(round(R, k1, "E"), "") + permLines(R.Rin, T.E, { top: `R0 (32 bits)`, bottom: "E(R0) (48 bits)" }) });
      const xorChanged = [...R.f.x].map((c, i) => c !== R.f.ER[i] ? i : -1).filter(i => i >= 0);
      S.push({ stage: "r1", title: `XOR with ${k1}: the key enters the round`, text: `Wherever ${k1} has a 1, the bit of E(R0) flips (the flashing bits). This is the only place the key is used.`,
        view: round(R, k1, "K") + bits(R.f.ER, { group: 6, label: "E(R0)" }) + bits(R.K, { group: 6, label: k1 }) + bits(R.f.x, { group: 6, label: "E(R0) ⊕ " + k1, changed: xorChanged, delay: 0.6 }) });
      S.push({ stage: "r1", title: "Eight S-boxes turn 48 bits back into 32", text: "Each S-box takes 6 bits and outputs 4. The S-boxes are the non-linear heart of DES: without them, DES could be broken with simple algebra.",
        view: round(R, k1, "S") + `<table class="v-tbl"><tr><th></th>${R.f.sbox.map((_, i) => `<th>S${i + 1}</th>`).join("")}</tr><tr><td>in</td>${R.f.sbox.map(s => `<td>${s.six}</td>`).join("")}</tr><tr><td>out</td>${R.f.sbox.map((s, i) => FX.inHtml(`${s.four}`, 0.9 + i * 0.08, "td")).join("")}</tr></table>` });
      const s1 = R.f.sbox[0];
      const sTable = (k, sb) => {
        let h = `<table class="v-tbl" style="font-size:.74rem"><tr><th>row\\col</th>${[...Array(16).keys()].map(c => `<th class="${c === sb.col ? "v-t c" : ""}">${c}</th>`).join("")}</tr>`;
        for (let r = 0; r < 4; r++) h += `<tr class="${r === sb.row ? "on" : ""}"><th class="${r === sb.row ? "v-t c" : ""}">${r}</th>${[...Array(16).keys()].map(c => `<td style="${r === sb.row && c === sb.col ? "background:var(--cipher);color:#fff;font-weight:700" : ""}">${T.S[k][r * 16 + c]}</td>`).join("")}</tr>`;
        return h + "</table>";
      };
      S.push({ stage: "r1", title: `Inside S1: ${s1.six} → row ${s1.row}, column ${s1.col} → ${s1.v}`, text: `The outer two bits (${s1.six[0]}…${s1.six[5]} = ${s1.row}) choose the row and the middle four (${s1.six.slice(1, 5)} = ${s1.col}) the column. The number there, ${s1.v}, is written as 4 bits: ${s1.four}.`,
        view: `<div style="overflow-x:auto">${sTable(0, s1)}</div>${eq(`${t("d", s1.six[0])}${t("p", s1.six.slice(1, 5))}${t("d", s1.six[5])} → row ${s1.six[0]}${s1.six[5]} = ${s1.row}, column ${s1.six.slice(1, 5)} = ${s1.col} → ${t("c", s1.v)} = ${t("c", s1.four)}`)}` });
      S.push({ stage: "r1", title: "Permutation P spreads the S-box outputs", text: "P shuffles the 32 bits so that each S-box's output feeds several S-boxes in the next round. After a few rounds every output bit depends on every input bit.",
        view: round(R, k1, "P") + permLines(R.f.sOut, T.P, { top: "S-box outputs (32 bits)", bottom: "f(R0, " + k1 + ")" }) });
      S.push({ stage: "r1", title: "XOR into the left half, then swap", text: `The new right half is L0 ⊕ f = ${H(R.R)}. The old right half becomes the new left half unchanged. Because of this structure the same network can run backwards.`,
        view: round(R, k1, "swap") });
      res.rounds.slice(1).forEach(r => {
        S.push({ stage: "rounds", title: `Round ${r.i} with ${keyNames[r.i - 1]}`, text: `The data flows through the same round again: expand, XOR with the key, S-boxes, permute, XOR and swap. New R${r.i} = ${H(r.R)}.`,
          view: twoCol(round(r, keyNames[r.i - 1], "all", { full: true }), ladder(res, r.i, keyNames)) });
      });
      S.push({ stage: "fp", title: `Final permutation: ${res.outHex}`, text: enc ? "After round 16 the halves are swapped once more and FP, the inverse of IP, is applied. With the manual's key and plaintext the result is <b>85E813540F0AB405</b>."
                                                                                : "After round 16 the halves are swapped and FP is applied. With the reversed keys this gives back the original plaintext block.",
        view: permLines(res.preout, T.FP, { top: "R16 L16", bottom: enc ? "ciphertext" : "plaintext" }) + `<div class="v-center">${eq(`${t(enc ? "p" : "c", blk)}  →  ${t(enc ? "c" : "p", res.outHex)}`)}</div>` });
      return S;
    }
  });
};
