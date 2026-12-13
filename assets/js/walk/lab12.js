/* Lab 12 walkthrough: a 4 × 4 image, scrambled by a key-seeded permutation, then XORed with a keystream */
(function () {
  const { mount, cell, eq, t, bin8 } = StepLab;
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  function perm(n, key) { const r = rng(key * 7919 + 1), p = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; }
  function stream(n, key) { const r = rng(key * 104729 + 17); return Array.from({ length: n }, () => Math.floor(r() * 256)); }
  const px = (v, cls = "", label = v) => `<span class="v-cell ${cls}" style="width:3.1rem;height:3.1rem;background:rgb(${v},${v},${v});color:${v > 140 ? "#111" : "#fff"};border-color:var(--line)">${label}</span>`;
  const grid = (vals, hi = [], cls = "") => `<div class="v-grid" style="grid-template-columns:repeat(4,3.1rem)">${vals.map((v, i) => px(v, (hi.includes(i) ? "on " : "") + cls)).join("")}</div>`;
  const hist = vals => { const b = Array(8).fill(0); vals.forEach(v => b[v >> 5]++); const m = Math.max(...b); return `<div style="display:flex;gap:3px;align-items:flex-end;height:60px;margin-top:.5rem">${b.map(x => `<span style="width:14px;height:${(x / m) * 56 + 2}px;background:var(--accent);border-radius:2px"></span>`).join("")}</div>`; };
  const fig = (title, inner) => `<div class="v-center"><span class="v-lbl" style="width:auto;text-align:center;padding:0">${title}</span>${inner}</div>`;
  // SVG of both grids: the pixels of the current group fly from their old place to their new one
  const CS = 46, LX = 10, RX = 330, GY = 26;
  const pxRect = (x, y, v, cls = "") => `<g class="pxg ${cls}"><rect x="${x + 2}" y="${y + 2}" width="${CS - 4}" height="${CS - 4}" rx="6" style="fill:rgb(${v},${v},${v})"/><text x="${x + CS / 2}" y="${y + CS / 2}" style="fill:${v > 140 ? "#111" : "#fff"}">${v}</text></g>`;
  const at = (gx, i) => [gx + (i % 4) * CS, GY + Math.floor(i / 4) * CS];
  function flySvg(P, Q, p, upto, cur) {
    let s = `<text x="${LX + 2 * CS}" y="12" class="fx-bt">Plain</text><text x="${RX + 2 * CS}" y="12" class="fx-bt">Permuted</text>`;
    P.forEach((v, j) => { const [x, y] = at(LX, j); s += pxRect(x, y, v, cur.some(i => p[i] === j) ? "src" : Q.slice(0, upto - 4).some((_, i) => p[i] === j) ? "used" : ""); });
    for (let i = 0; i < 16; i++) { const [x, y] = at(RX, i); s += `<rect x="${x + 2}" y="${y + 2}" width="${CS - 4}" height="${CS - 4}" rx="6" class="slot"/>`; if (i < upto && !cur.includes(i)) s += pxRect(x, y, Q[i]); }
    cur.forEach((i, k) => {
      const [x1, y1] = at(LX, p[i]), [x2, y2] = at(RX, i), d = `M0 0 C${(x2 - x1) * .35} ${-40 - k * 8} ${(x2 - x1) * .65} ${y2 - y1 - 40 - k * 8} ${x2 - x1} ${y2 - y1}`;
      s += `<g transform="translate(${x1} ${y1})"><g opacity="0">${pxRect(0, 0, Q[i], "fly")}<animate attributeName="opacity" from="0" to="1" dur=".1s" begin="indefinite" data-delay="${k * .35}" fill="freeze"/><animateMotion path="${d}" dur="1s" begin="indefinite" data-delay="${k * .35}" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .25 1"/></g></g>`;
    });
    return FX.svg(RX + 4 * CS + 10, GY + 4 * CS + 6, s, 560);
  }
  // XOR shown bit by bit: result bits light up one after another
  const xorRows = (a, b) => {
    const A = bin8(a), B = bin8(b), C = bin8(a ^ b);
    const r = (lbl, bits, cls, anim) => `<div class="xr"><span class="xl">${lbl}</span><div class="bitrow">${[...bits].map((c, i) => `<span class="${c === "1" ? "one" : ""} ${anim ? "pop" : ""}" style="${anim ? `animation-delay:${(.15 + i * .12).toFixed(2)}s` : ""}">${c}</span>`).join("")}</div><span class="xv ${cls}">${parseInt(bits, 2)}</span></div>`;
    return `<div class="xor-box">${r("pixel", A, "p")}${r("⊕ key", B, "k")}<div class="xbar"></div>${r("=", C, "c", 1)}</div>`;
  };
  mount(document.getElementById("walk"), {
    stages: [{ id: "plain", label: "The image" }, { id: "perm", label: "Confusion: permute" }, { id: "xor", label: "Diffusion: XOR" }, { id: "dec", label: "Decrypt" }, { id: "wrong", label: "Wrong key" }],
    legend: [["on", "Pixel being processed"], ["k", "Keystream byte"], ["c", "Encrypted value"]],
    fields: [{ id: "key", label: "Key (a whole number)", value: "2026", type: "number", width: "8rem" },
             { id: "px", label: "16 pixel values (0 to 255)", value: "20 50 80 110 50 80 110 140 80 110 140 170 110 140 170 200", width: "22rem" }],
    tip: "The manual's program seeds NumPy's random generator with the key; this walkthrough uses a smaller generator so every number fits on screen.",
    build(v) {
      const key = parseInt(v.key, 10), P = v.px.trim().split(/[\s,]+/).map(Number);
      if (!Number.isInteger(key)) throw new Error("The key must be a whole number.");
      if (P.length !== 16 || P.some(x => !(x >= 0 && x <= 255) || !Number.isInteger(x))) throw new Error("Type exactly 16 whole numbers from 0 to 255.");
      const p = perm(16, key), ks = stream(16, key), Q = p.map(j => P[j]), C = Q.map((x, i) => x ^ ks[i]);
      const S = [];
      S.push({ stage: "plain", title: "A tiny grayscale image: 16 pixels", text: "Each pixel is a number from 0 (black) to 255 (white). Neighbouring pixels have similar values, which is exactly the pattern an attacker would look for.", view: `<div class="v-split">${fig("Plain image", grid(P))}${fig("Histogram", hist(P))}</div>` });
      S.push({ stage: "perm", title: `The key ${key} produces a shuffled order of positions`, text: "The key seeds a pseudo-random generator, which produces a permutation: a reordering of the positions 0 to 15. The same key always gives the same order.", view: `<div class="v-center"><div class="v-row" style="flex-wrap:wrap;justify-content:center">${p.map((j, i) => cell(j, "k sm", i)).join("")}</div><p class="v-note">New position (small number) takes the pixel from old position (big number).</p></div>` });
      for (let g = 0; g < 4; g++) {
        const upto = (g + 1) * 4, cur = [...Array(4).keys()].map(k => g * 4 + k);
        const part = Q.map((x, i) => i < upto ? x : 0);
        S.push({ stage: "perm", title: `Move pixels ${g * 4} to ${upto - 1} to their new positions`, text: `Position ${cur[0]} takes the pixel from position ${p[cur[0]]} (value ${Q[cur[0]]}), and so on. Values do not change, only places: this is <b>confusion</b>.`,
          view: `<div class="v-center" style="width:100%">${flySvg(P, Q, p, upto, cur)}</div>` });
      }
      S.push({ stage: "perm", title: "Permutation alone is not enough", text: "The histogram is unchanged, because the same 16 values are still there. An attacker can still count them. The next stage changes the values themselves.", view: `<div class="v-split">${fig("Permuted", grid(Q))}${fig("Same histogram", hist(Q))}</div>` });
      S.push({ stage: "xor", title: "The key also produces a keystream: one byte per pixel", text: "A second stream of pseudo-random numbers from the same key, 0 to 255 each.", view: `<div class="v-center"><div class="v-row" style="flex-wrap:wrap;justify-content:center">${ks.map((k, i) => cell(k, "k sm wide", i)).join("")}</div></div>` });
      for (let i = 0; i < 3; i++) S.push({ stage: "xor", title: `Pixel ${i}: ${Q[i]} ⊕ ${ks[i]} = ${C[i]}`, text: "XOR compares the bits: 1 where they differ, 0 where they are the same. XORing again with the same byte gives the original back.",
        view: `<div class="v-split">${fig("Permuted", grid(Q, [i]))}<div>${xorRows(Q[i], ks[i])}</div>${fig("Cipher", `<div class="v-grid" style="grid-template-columns:repeat(4,3.1rem)">${C.map((x, j) => j <= i ? px(x, j === i ? "on" : "") : `<span class="v-cell blank" style="width:3.1rem;height:3.1rem"></span>`).join("")}</div>`)}</div>` });
      S.push({ stage: "xor", title: "XOR every pixel: the cipher image", text: "The values are now spread over the whole range and the histogram is flat-looking: this is <b>diffusion</b>. Without the key, the image looks like noise.", view: `<div class="v-split">${fig("Cipher image", grid(C))}${fig("Histogram", hist(C))}</div>` });
      S.push({ stage: "dec", title: "Decrypt step 1: XOR with the same keystream", text: "Because (x ⊕ k) ⊕ k = x, XORing the cipher with the same keystream gives back the permuted image.", view: `<div class="v-split">${fig("Cipher", grid(C))}<span class="v-arrow">⊕ keystream →</span>${fig("Permuted", grid(Q))}</div>` });
      S.push({ stage: "dec", title: "Decrypt step 2: undo the permutation", text: "Each pixel goes back to the position it came from. The original image is recovered exactly, as the manual's “Recovered exactly: True” shows.", view: `<div class="v-split">${fig("Permuted", grid(Q))}<span class="v-arrow">→</span>${fig("Recovered", grid(P))}</div>` });
      const k2 = key + 1, p2 = perm(16, k2), ks2 = stream(16, k2), R = Array(16);
      C.forEach((x, i) => { R[p2[i]] = x ^ ks2[i]; });
      S.push({ stage: "wrong", title: `With key ${k2} instead of ${key}, the result is noise`, text: "A key that is wrong by just one gives a completely different permutation and keystream. This is what the manual tests with “wrong key: False”.", view: `<div class="v-split">${fig(`Decrypted with ${k2}`, grid(R))}${fig("Original", grid(P))}</div>` });
      return S;
    }
  });
})();
