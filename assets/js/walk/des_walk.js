/* DES walkthrough shared by Lab 05 (encryption) and Lab 06 (decryption). Uses des.js. */
window.desWalk = function (mode) {
  const { mount, eq, t, esc } = StepLab;
  const { run, bitsToHex, hexToBits, clean, tables } = DES;
  const g = (b, n) => (b.match(new RegExp(`.{1,${n}}`, "g")) || []).join(" ");
  const H = b => bitsToHex(b);
  const kv = rows => `<dl class="v-kv">${rows.map(([k, v, cls]) => `<dt>${k}</dt><dd class="${cls || ""}">${v}</dd>`).join("")}</dl>`;
  function ladder(res, upto, keyNames) {
    // compact table of the 16 rounds, filled up to `upto`
    return `<table class="v-tbl"><tr><th>Round</th><th>Key used</th><th>L</th><th>R</th></tr>
<tr class="${upto === 0 ? "on" : ""}"><td>IP</td><td></td><td>${H(res.ip.slice(0, 32))}</td><td>${H(res.ip.slice(32))}</td></tr>
${res.rounds.map(r => r.i <= upto
      ? `<tr class="${r.i === upto ? "on" : ""}"><td>${r.i}</td><td><span class="v-t k">${keyNames[r.i - 1]}</span> ${H(r.K)}</td><td>${H(r.L)}</td><td class="v-t c">${H(r.R)}</td></tr>`
      : `<tr><td class="dim">${r.i}</td><td class="dim">${keyNames[r.i - 1]}</td><td class="dim">…</td><td class="dim">…</td></tr>`).join("")}</table>`;
  }
  function feistel(r, keyName) {
    return `<div class="v-split" style="gap:1.25rem">
<div class="v-box"><h4 style="text-transform:none;letter-spacing:.04em">L${r.i - 1}</h4><span class="v-bits">${H(r.Lin)}</span></div>
<div class="v-box on" style="text-align:center"><h4 style="text-transform:none;letter-spacing:.04em">f(R${r.i - 1}, <span class="v-t k">${keyName}</span>)</h4><span class="v-bits">${H(r.f.PR)}</span></div>
<div class="v-box"><h4 style="text-transform:none;letter-spacing:.04em">R${r.i - 1}</h4><span class="v-bits">${H(r.Rin)}</span></div>
</div>
<div class="v-split" style="margin-top:.9rem;gap:1.25rem">
<div class="v-box"><h4 style="text-transform:none;letter-spacing:.04em">L${r.i} = R${r.i - 1}</h4><span class="v-bits">${H(r.L)}</span></div>
<div class="v-box"><h4 style="text-transform:none;letter-spacing:.04em">R${r.i} = L${r.i - 1} ⊕ f</h4><span class="v-bits v-t c">${H(r.R)}</span></div>
</div>`;
  }
  const enc = mode === "enc";
  mount(document.getElementById("walk"), {
    stages: [{ id: "setup", label: "Setup" }, { id: "keys", label: "Round keys" }, { id: "ip", label: "Initial permutation" }, { id: "r1", label: "Round 1 in detail" },
             { id: "rounds", label: "Rounds 2 to 16" }, { id: "fp", label: "Final permutation" }],
    legend: [["p", enc ? "Plaintext block" : "Recovered plaintext"], ["k", "Round key"], ["c", enc ? "Ciphertext" : "Ciphertext / new R"], ["on", "Current round"]],
    fields: [{ id: "blk", label: enc ? "Plaintext block (16 hex digits)" : "Ciphertext block (16 hex digits)", value: enc ? "0123456789ABCDEF" : "85E813540F0AB405", width: "13rem" },
             { id: "key", label: "Key (16 hex digits)", value: "133457799BBCDFF1", width: "13rem" }],
    speed: 1900,
    build(v) {
      const blk = clean(v.blk), key = clean(v.key);
      if (blk.length !== 16 || key.length !== 16) throw new Error("The block and the key must each be exactly 16 hex digits (64 bits).");
      const res = run(blk, key, enc ? "enc" : "dec"), ks = res.ks;
      const keyNames = res.rounds.map((_, i) => enc ? `K${i + 1}` : `K${16 - i}`);
      const S = [];
      S.push({ stage: "setup", title: enc ? "A 64-bit block and a 64-bit key" : "Start from the ciphertext and the same key",
        text: enc ? "DES encrypts 64 bits at a time. The key is also 64 bits, but every 8th bit is a parity bit, so only 56 bits are secret."
                  : "Decryption runs exactly the same network as encryption. The only change is the order of the round keys: K16 is used first and K1 last.",
        view: `<div class="v-center">${kv([[enc ? "Plaintext" : "Ciphertext", `${blk}<br><span class="v-bits">${g(hexToBits(blk), 8)}</span>`, enc ? "v-t p" : "v-t c"], ["Key", `${key}<br><span class="v-bits">${g(hexToBits(key), 8)}</span>`, "v-t k"]])}</div>` });
      S.push({ stage: "keys", title: "PC-1 drops the parity bits and splits the key into C0 and D0",
        text: "Permuted Choice 1 picks 56 of the 64 key bits in a fixed order. The result is cut into two 28-bit halves, C0 and D0.",
        view: `<div class="v-center">${kv([["Key", g(ks.key, 8), "v-t k"], ["PC-1", g(ks.pc1, 7)], ["C0", g(ks.C0, 7)], ["D0", g(ks.D0, 7)]])}</div>` });
      const r1 = ks.rounds[0];
      S.push({ stage: "keys", title: "Rotate both halves, then PC-2 picks 48 bits: that is K1",
        text: `For round 1 both halves rotate left by ${r1.shift} bit. Permuted Choice 2 then selects 48 of the 56 bits to give round key K1. Rounds 1, 2, 9 and 16 rotate by one bit; the others rotate by two.`,
        view: `<div class="v-center">${kv([["C1", g(r1.C, 7)], ["D1", g(r1.D, 7)], ["K1", g(r1.K, 6), "v-t k"]])}</div>` });
      S.push({ stage: "keys", title: enc ? "All 16 round keys" : "All 16 round keys, used in reverse order",
        text: enc ? "Repeating the rotate-and-select step gives 16 different 48-bit round keys, one for each round." : "The key schedule is identical to encryption. Decryption simply reads this list from the bottom up.",
        view: `<table class="v-tbl"><tr><th>Key</th><th>48 bits (hex)</th>${enc ? "" : "<th>Used in round</th>"}</tr>${ks.rounds.map((r, i) => `<tr><td class="v-t k">K${i + 1}</td><td>${H(r.K)}</td>${enc ? "" : `<td>${16 - i}</td>`}</tr>`).join("")}</table>` });
      S.push({ stage: "ip", title: "Initial permutation, then split into L0 and R0",
        text: "IP shuffles the 64 input bits in a fixed pattern (bit 58 goes first, then 50, 42…). The result is cut into a left half L0 and a right half R0 of 32 bits each.",
        view: `<div class="v-center">${kv([["Input", g(res.input, 8), enc ? "v-t p" : "v-t c"], ["After IP", g(res.ip, 8)], ["L0", `${H(res.ip.slice(0, 32))}  <span class="v-bits">${g(res.ip.slice(0, 32), 4)}</span>`], ["R0", `${H(res.ip.slice(32))}  <span class="v-bits">${g(res.ip.slice(32), 4)}</span>`]])}</div>` });
      const R = res.rounds[0], k1 = keyNames[0];
      S.push({ stage: "r1", title: "Expansion: R0 grows from 32 to 48 bits",
        text: "The f-function first expands R0 with the E table, repeating some bits so that it is 48 bits long, the same size as the round key.",
        view: `<div class="v-center">${kv([["R0", g(R.Rin, 4)], ["E(R0)", g(R.f.ER, 6)]])}</div>` });
      S.push({ stage: "r1", title: `XOR with the round key ${k1}`,
        text: `Each bit of E(R0) is XORed with the matching bit of ${k1}. This is the only place the key enters the round.`,
        view: `<div class="v-center">${kv([["E(R0)", g(R.f.ER, 6)], [k1, g(R.K, 6), "v-t k"], ["⊕", g(R.f.x, 6), "v-t c"]])}</div>` });
      S.push({ stage: "r1", title: "Eight S-boxes turn 6 bits into 4",
        text: "The 48 bits are cut into eight groups of 6. In each S-box the outer two bits choose the row and the middle four choose the column; the number in that cell is the 4-bit output. The S-boxes are the non-linear heart of DES.",
        view: `<table class="v-tbl"><tr><th>S-box</th><th>6 input bits</th><th>Row</th><th>Column</th><th>Value</th><th>4 output bits</th></tr>${R.f.sbox.map((s, i) => `<tr><td>S${i + 1}</td><td>${s.six}</td><td>${s.row}</td><td>${s.col}</td><td>${s.v}</td><td class="v-t c">${s.four}</td></tr>`).join("")}</table>` });
      S.push({ stage: "r1", title: "Permutation P gives the output of f",
        text: "The 32 S-box output bits are shuffled by the P table so that each S-box affects several S-boxes in the next round.",
        view: `<div class="v-center">${kv([["S-box output", g(R.f.sOut, 4)], ["f = P(…)", `${g(R.f.PR, 4)}  (${H(R.f.PR)})`, "v-t c"]])}</div>` });
      S.push({ stage: "r1", title: "Feistel swap: L1 = R0 and R1 = L0 ⊕ f",
        text: "The old right half becomes the new left half unchanged. The new right half is the old left half XORed with f. This structure is why the same network can also decrypt.",
        view: feistel(R, k1) });
      res.rounds.slice(1).forEach(r => {
        S.push({ stage: "rounds", title: `Round ${r.i} with ${keyNames[r.i - 1]}`,
          text: `The same four operations (expand, XOR with the round key, S-boxes, permute) then the swap. New R${r.i} = ${H(r.R)}.`,
          view: `<div class="v-split" style="align-items:flex-start"><div>${feistel(r, keyNames[r.i - 1])}</div><div>${ladder(res, r.i, keyNames)}</div></div>` });
      });
      S.push({ stage: "fp", title: `Swap the halves and apply the final permutation: ${res.outHex}`,
        text: enc ? `After round 16 the halves are swapped once more (R16 L16) and the inverse of IP is applied. The result is the ciphertext. With the manual's key and plaintext this is <b>85E813540F0AB405</b>.`
                  : `After round 16 the halves are swapped and FP, the inverse of IP, is applied. With the reversed keys this gives back the original plaintext block.`,
        view: `<div class="v-center">${kv([["R16 L16", g(res.preout, 8)], ["Output", `${g(res.output, 8)}`], [enc ? "Ciphertext" : "Plaintext", res.outHex, enc ? "v-t c" : "v-t p"]])}${eq(`${t(enc ? "p" : "c", blk)}  →  ${t(enc ? "c" : "p", res.outHex)}`)}</div>` });
      return S;
    }
  });
};
