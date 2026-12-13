/* Lab 14 walkthrough: sample and quantise a sound, turn it into bytes, then encrypt with XOR and with AES-CBC */
(async function () {
  const { mount, cell, row, eq, t, hex2, bin8 } = StepLab;
  const N = 16, RATE = 16000, F = 1000;
  const analog = tt => 0.6 * Math.sin(2 * Math.PI * F * tt) + 0.25 * Math.sin(2 * Math.PI * 2.5 * F * tt + 0.7);
  const samples = Array.from({ length: N }, (_, i) => Math.round(analog(i / RATE) * 32767 * 0.9));
  const bytes = samples.flatMap(s => { const u = s & 0xffff; return [u & 0xff, u >> 8]; });
  const XK = [0x3a, 0x91, 0x5c, 0xe2, 0x07, 0xb4, 0x6f, 0x18, 0xd3, 0x45, 0x8a, 0x2e, 0xf9, 0x60, 0x1b, 0xc7];
  const xb = bytes.map((b, i) => b ^ XK[i % 16]);
  const toS = arr => Array.from({ length: arr.length / 2 }, (_, i) => { const u = arr[2 * i] | (arr[2 * i + 1] << 8); return u > 32767 ? u - 65536 : u; });
  const xs = toS(xb);
  const KEY = new Uint8Array([0x2b, 0x7e, 0x15, 0x16, 0x28, 0xae, 0xd2, 0xa6, 0xab, 0xf7, 0x15, 0x88, 0x09, 0xcf, 0x4f, 0x3c]);
  const IV = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f]);
  let aes = null;
  try {
    const k = await crypto.subtle.importKey("raw", KEY, "AES-CBC", false, ["encrypt"]);
    aes = [...new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv: IV }, k, new Uint8Array(bytes)))].slice(0, 32);
  } catch (e) { aes = null; }
  const H = arr => arr.map(hex2).join(" ");
  const xorRows = (a, b) => {
    const r = (lbl, v, cls, anim) => `<div class="xr"><span class="xl">${lbl}</span><div class="bitrow">${[...bin8(v)].map((c, i) => `<span class="${c === "1" ? "one" : ""} ${anim ? "pop" : ""}" style="${anim ? `animation-delay:${(.15 + i * .12).toFixed(2)}s` : ""}">${c}</span>`).join("")}</div><span class="xv ${cls}">${hex2(v)}</span></div>`;
    return `<div class="xor-box">${r("audio", a, "p")}${r("⊕ key", b, "k")}<div class="xbar"></div>${r("=", a ^ b, "c", 1)}</div>`;
  };
  // CBC chain: P1 ⊕ IV → AES → C1, and C1 feeds the XOR of block 2
  function cbc(phase) {
    let s = "";
    const col = (x, P, Xv, C, prev, on) => {
      let g = FX.box(x, 6, 120, 46, P, "", { cls: "p" + (on ? " on" : "") });
      g += `<circle cx="${x + 60}" cy="90" r="15" class="xor-c ${on ? "on" : ""}"/><text x="${x + 60}" y="91" class="xor-t">⊕</text>`;
      g += FX.box(x, 126, 120, 46, "AES", "key", { cls: "k" + (on ? " on" : "") });
      g += FX.box(x, 206, 120, 46, C, "", { cls: "c" + (on && phase === 1 + (x > 200 ? 1 : 0) ? " on" : ""), flash: on ? 2.1 : null });
      g += `<path d="M${x + 60} 52V75M${x + 60} 105V126M${x + 60} 172V206" class="wire"/>`;
      return g;
    };
    s += FX.box(10, 70, 80, 40, "IV", "", { cls: phase === 1 ? "on" : "" }) + `<path d="M90 90H${130 + 45}" class="wire"/>`;
    s += col(130, "P1", "", "C1", "IV", phase === 1) + col(380, "P2", "", "C2", "C1", phase === 2);
    s += `<path d="M250 229 H320 V90 H425" class="wire ${phase === 2 ? "on" : ""}"/>`;
    if (phase === 1) {
      s += FX.tok("M190 52V90V229", { delay: 0.1, dur: 1.8, r: 8, cls: "p" }) + FX.tok("M90 90H175", { delay: 0.2, dur: 0.6, r: 6, cls: "k" });
    }
    if (phase === 2) {
      s += FX.tok("M250 229 H320 V90 H425", { delay: 0.05, dur: 0.9, r: 7, cls: "c", label: "C1" }) + FX.tok("M440 52V90V229", { delay: 0.5, dur: 1.6, r: 8, cls: "p" });
    }
    return FX.svg(530, 258, s, 520);
  }
  function plot(series, opts = {}) {
    const w = 640, h = 170, mid = h / 2, sx = w / (N - 1);
    let s = `<svg class="v-svg fx-svg" viewBox="-10 -10 ${w + 20} ${h + 20}" style="max-width:660px"><path d="M0 ${mid}H${w}" class="axis"/>`;
    if (opts.analog) { let d = ""; for (let x = 0; x <= w; x += 2) { const tt = (x / sx) / RATE; d += (x ? "L" : "M") + x + " " + (mid - analog(tt) * mid * 0.9).toFixed(1); } s += `<path d="${d}" class="sig" style="opacity:${opts.dimAnalog ? .3 : 1}"/>`; }
    series.forEach(({ vals, cls, upto = N, stems }) => {
      vals.slice(0, upto).forEach((v, i) => { const x = i * sx, y = mid - (v / 32768) * mid; const col = `var(--${cls === "c" ? "cipher" : "plain"})`, dl = opts.anim ? 0.1 + i * 0.08 : 0;
        if (stems) s += opts.anim ? FX.draw(`M${x} ${mid}V${y}`, "axis", dl, `style="stroke:${col}"`) : `<path d="M${x} ${mid}V${y}" class="axis" style="stroke:${col}"/>`;
        const dot = `<circle cx="${x}" cy="${y}" r="${opts.big ? 5 : 4}" class="samp" style="fill:${col}"/>`;
        s += opts.anim ? FX.inSvg(dot, dl + 0.3) : dot; });
      if (opts.join) { const d = vals.slice(0, upto).map((v, i) => `${i ? "L" : "M"}${i * sx} ${mid - (v / 32768) * mid}`).join(""); s += cls === "c" ? FX.draw(d, "sig c", 0.1, 'style="stroke-width:1.5"') : `<path d="${d}" class="sig ${cls}" style="stroke-width:1.5"/>`; }
    });
    return s + "</svg>";
  }
  mount(document.getElementById("walk"), {
    stages: [{ id: "sample", label: "Sampling" }, { id: "quant", label: "Quantisation" }, { id: "bytes", label: "Bytes" }, { id: "xor", label: "XOR" }, { id: "aes", label: "AES-CBC" }],
    legend: [["p", "Audio sample / byte"], ["k", "Key byte"], ["c", "Encrypted"]],
    tip: "16 samples are shown; the manual's file has 16,000 per second. Keys and IV here are fixed examples; the manual's program makes random ones.",
    speed: 1900,
    build() {
      const S = [];
      S.push({ stage: "sample", title: "Sound is a continuous wave", text: "A microphone turns air pressure into a voltage that changes smoothly over time. A computer cannot store a smooth curve, only numbers.", view: plot([], { analog: true }) });
      S.push({ stage: "sample", title: `Sampling: measure it ${RATE.toLocaleString()} times a second`, text: `The manual records at ${RATE.toLocaleString()} Hz: one measurement every ${(1e6 / RATE).toFixed(1)} microseconds. Here are the first ${N}. By the Nyquist rule this rate can capture sounds up to 8 kHz, enough for speech.`, view: plot([{ vals: samples, cls: "p", stems: true }], { analog: true, dimAnalog: true, anim: true }) });
      S.push({ stage: "quant", title: "Quantisation: round each sample to a 16-bit whole number", text: "Each measurement is rounded to one of 65,536 levels, from −32,768 to 32,767. The tiny rounding error is the quantisation noise.", view: plot([{ vals: samples, cls: "p", stems: true }], { big: true }) + `<div style="overflow-x:auto">${row("Sample", samples.map(s => `<span class="v-cell wide sm" style="font-size:.68rem;min-width:3.4rem">${s}</span>`).join(""))}</div>` });
      S.push({ stage: "bytes", title: "Each 16-bit sample is stored as two bytes", text: `WAV files are little-endian: the low byte comes first. Sample 0 = ${samples[0]} is stored as ${hex2(bytes[0])} ${hex2(bytes[1])}; sample 1 = ${samples[1]} as ${hex2(bytes[2])} ${hex2(bytes[3])}.`,
        view: `<div class="v-center" style="overflow-x:auto">${row("Sample", samples.slice(0, 8).map(s => `<span class="v-cell wide sm" style="min-width:4.4rem;font-size:.72rem">${s}</span>`).join(""))}${row("Bytes", samples.slice(0, 8).map((_, i) => `<span class="v-cell wide sm p" style="min-width:4.4rem;font-size:.72rem">${hex2(bytes[2 * i])} ${hex2(bytes[2 * i + 1])}</span>`).join(""))}</div>` });
      S.push({ stage: "xor", title: "XOR: a 16-byte key repeated over the bytes", text: "Byte i is XORed with key byte i mod 16. This is fast, and XORing again with the same key restores the sound.",
        view: `<div class="v-center" style="overflow-x:auto">${row("Audio", bytes.slice(0, 16).map(b => cell(hex2(b), "p sm wide")).join(""))}${row("Key", XK.map(k => cell(hex2(k), "k sm wide")).join(""))}${row("XOR", xb.slice(0, 16).map(b => cell(hex2(b), "c sm wide")).join(""))}</div>` });
      S.push({ stage: "xor", title: `Byte 0: ${hex2(bytes[0])} ⊕ ${hex2(XK[0])} = ${hex2(xb[0])}`, text: "In binary, each bit flips where the key has a 1.", view: `<div class="v-center">${xorRows(bytes[0], XK[0])}</div>` });
      S.push({ stage: "xor", title: "The XOR samples look like noise", text: "Read as 16-bit numbers again, the encrypted samples jump around randomly. But the key repeats every 16 bytes, so in a long recording patterns can leak: one reason the lab also uses AES.", view: plot([{ vals: samples, cls: "p" }, { vals: xs, cls: "c" }], { join: true }) });
      if (aes) {
        const P1 = bytes.slice(0, 16), P2 = bytes.slice(16, 32), C1 = aes.slice(0, 16), C2 = aes.slice(16, 32);
        const x1 = P1.map((b, i) => b ^ IV[i]), x2 = P2.map((b, i) => b ^ C1[i]);
        const blk = (label, arr, cls) => `<div class="v-box" style="padding:.5rem .7rem"><h4>${label}</h4><span class="v-bits ${cls ? "v-t " + cls : ""}" style="font-size:.74rem">${H(arr)}</span></div>`;
        S.push({ stage: "aes", title: "AES works on 16-byte blocks", text: "The 32 bytes of audio form two blocks, P1 and P2. AES-128 uses a 16-byte key and runs 10 rounds of substitution, shifting, mixing and key addition on each block.", view: `<div class="v-center">${blk("P1 (samples 0–7)", P1, "p")}${blk("P2 (samples 8–15)", P2, "p")}${blk("Key", [...KEY], "k")}</div>` });
        S.push({ stage: "aes", title: "CBC block 1: XOR with the IV, then AES", text: "Cipher Block Chaining first mixes each block with the previous ciphertext. The first block has none, so it uses a random Initialisation Vector (IV) instead.", view: `<div class="v-center">${cbc(1)}${blk("P1", P1, "p")}<span class="v-arrow">⊕ IV</span>${blk("P1 ⊕ IV", x1)}<span class="v-arrow">AES with the key ↓</span>${blk("C1", C1, "c")}</div>` });
        S.push({ stage: "aes", title: "CBC block 2: XOR with C1, then AES", text: "Block 2 is mixed with C1 before encryption. So identical audio blocks still give different ciphertext, and changing one byte changes every later block.", view: `<div class="v-center">${cbc(2)}${blk("P2", P2, "p")}<span class="v-arrow">⊕ C1</span>${blk("P2 ⊕ C1", x2)}<span class="v-arrow">AES with the key ↓</span>${blk("C2", C2, "c")}</div>` });
        S.push({ stage: "aes", title: "The AES ciphertext as a waveform", text: "Played back, it is pure noise. Decryption runs AES backwards on each block and XORs with the previous ciphertext (or the IV), giving back the exact samples: the manual's “AES round trip ok: True”. The real file also gets padding so its length is a multiple of 16.", view: plot([{ vals: samples, cls: "p" }, { vals: toS(aes), cls: "c" }], { join: true }) });
      } else {
        S.push({ stage: "aes", title: "AES-CBC", text: "This browser could not run the AES example (it needs a secure https page). Open the lab from the website to see the AES blocks.", view: "" });
      }
      return S;
    }
  });
})();
