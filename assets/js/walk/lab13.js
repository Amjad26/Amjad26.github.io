/* Lab 13 walkthrough: hide a short message in the lowest bit of each pixel, then read it back */
(function () {
  const { mount, cell, row, eq, t, bin8 } = StepLab;
  const COVER = [154, 152, 150, 149, 151, 153, 155, 158, 160, 161, 163, 162, 160, 158, 157, 156, 158, 160, 161, 163, 164, 166, 168, 169, 170, 171, 172, 174, 175, 175, 176, 178, 179, 180, 181, 183, 184, 185, 186, 188, 190, 191, 192, 193, 194, 196, 197, 198];
  const px = (v, cls = "", extra = "") => `<span class="v-cell ${cls}" style="width:2.8rem;height:2.8rem;font-size:.78rem;background:rgb(${v},${v},${v});color:#111;border-color:var(--line)">${v}${extra}</span>`;
  // the message bit drops into the pixel's lowest bit
  const lsbSvg = (p, bit) => {
    const B = bin8(p), q = (p & ~1) | +bit;
    let s = `<text x="10" y="92" class="fx-bt" style="text-anchor:start">pixel</text>`;
    [...B].forEach((c, i) => {
      const x = 60 + i * 36, last = i === 7;
      s += `<g class="fx-box ${last ? "c" : ""}"><rect x="${x}" y="76" width="32" height="32" rx="6"/><text x="${x + 16}" y="92" class="fx-bv">${c}</text></g>`;
    });
    const lx = 60 + 7 * 36;
    s += FX.inSvg(`<rect x="${lx}" y="76" width="32" height="32" rx="6" class="lsb-new"/><text x="${lx + 16}" y="92" class="fx-bv p">${bit}</text>`, 1.05);
    s += `<g class="fx-box p"><rect x="${lx}" y="6" width="32" height="32" rx="6"/><text x="${lx + 16}" y="22" class="fx-bv p">${bit}</text></g><text x="${lx - 8}" y="22" class="fx-bt" style="text-anchor:end">message bit</text>`;
    s += FX.tok(`M${lx + 16} 40 L${lx + 16} 90`, { delay: .2, dur: .8, r: 9, cls: "p" });
    s += `<text x="${60 + 8 * 36 + 14}" y="92" class="fx-bt" style="text-anchor:start">${p}</text>` + FX.inSvg(`<text x="${60 + 8 * 36 + 14}" y="114" class="fx-bv ${p === q ? "" : "c"}" style="text-anchor:start">→ ${q}</text>`, 1.1);
    return FX.svg(420, 124, s, 420);
  };
  // reading back: the lowest bit of each pixel drops into the byte
  const readSvg = chunk => {
    let s = "";
    chunk.forEach((v, i) => {
      const x = 8 + i * 50, b = v & 1;
      s += `<g class="pxg"><rect x="${x}" y="6" width="44" height="44" rx="6" style="fill:rgb(${v},${v},${v})"/><text x="${x + 22}" y="28" style="fill:#111">${v}</text></g>`;
      s += `<rect x="${x + 6}" y="86" width="32" height="30" rx="6" class="slot"/>`;
      s += FX.inSvg(`<g class="fx-box p"><rect x="${x + 6}" y="86" width="32" height="30" rx="6"/><text x="${x + 22}" y="101" class="fx-bv p">${b}</text></g>`, .55 + i * .15);
      s += FX.tok(`M${x + 22} 50 L${x + 22} 98`, { delay: .1 + i * .15, dur: .5, r: 6, cls: "p", label: String(b) });
    });
    return FX.svg(410, 122, s, 460);
  };
  mount(document.getElementById("walk"), {
    stages: [{ id: "bits", label: "Message to bits" }, { id: "embed", label: "Embed" }, { id: "damage", label: "How much damage?" }, { id: "extract", label: "Extract" }],
    legend: [["p", "Message bit"], ["on", "Pixel being changed"], ["c", "Changed by one"]],
    fields: [{ id: "msg", label: "Message (1 to 5 characters)", value: "Hi", width: "9rem" }],
    tip: "The manual hides “Secret message”; a two-letter message keeps every bit on screen.",
    build(v) {
      const msg = v.msg;
      if (!msg || msg.length > 5 || /[^\x20-\x7e]/.test(msg)) throw new Error("Type 1 to 5 plain ASCII characters.");
      const bytes = [...msg].map(c => c.charCodeAt(0)).concat([0]), bits = bytes.map(bin8).join("");
      const n = bits.length, cover = COVER.slice(0, Math.max(24, Math.ceil(n / 8) * 8)), stego = cover.map((p, i) => i < n ? (p & ~1) | +bits[i] : p);
      const S = [];
      const cols = 8;
      const gridV = (vals, opts = {}) => `<div class="v-grid" style="grid-template-columns:repeat(${cols},2.8rem)">${vals.map((p, i) => px(p, (i === opts.cur ? "on " : "") + (opts.changed && i < opts.upto && p !== cover[i] ? "c" : ""), "")).join("")}</div>`;
      S.push({ stage: "bits", title: `Turn “${msg}” into bytes`, text: "Every character has an ASCII code. A zero byte is added at the end so the receiver knows where the message stops (the manual's solution does the same).",
        view: `<div class="v-center">${row("Character", bytes.map(b => cell(b ? String.fromCharCode(b) : "end", "p wide")).join(""))}${row("ASCII", bytes.map(b => cell(b, "wide")).join(""))}${row("Bits", bytes.map(b => `<span class="v-cell wide sm" style="font-size:.7rem">${bin8(b)}</span>`).join(""))}</div>` });
      S.push({ stage: "bits", title: `${n} bits to hide, one per pixel`, text: `So the message needs ${n} pixels. A 512 × 512 image has 262,144 pixels, enough for about 32,000 characters.`,
        view: `<div class="v-center"><div class="v-row" style="flex-wrap:wrap;justify-content:center;max-width:40rem">${[...bits].map((b, i) => cell(b, "p xs", "")).join("")}</div>${gridV(cover)}</div>` });
      const show = Math.min(8, n);
      for (let i = 0; i < show; i++) {
        const p = cover[i], q = stego[i];
        S.push({ stage: "embed", title: `Pixel ${i}: ${p} → ${q}`, text: `Replace the last bit of ${p} with message bit <b>${bits[i]}</b>. ${p === q ? "The bit was already right, so the pixel does not change." : `The value changes by ${q - p > 0 ? "+1" : "−1"}, far too little for an eye to notice.`}`,
          view: `<div class="v-split"><div>${gridV(stego.map((x, j) => j <= i ? x : cover[j]), { cur: i, changed: true, upto: i + 1 })}</div><div style="flex:1;min-width:320px;max-width:440px">${lsbSvg(p, bits[i])}</div></div>` });
      }
      S.push({ stage: "embed", title: `Embed the remaining ${n - show} bits the same way`, text: "The last 8 bits are the zero byte that marks the end. The image is saved as PNG, which keeps every bit; JPEG would destroy the hidden message.",
        view: `<div class="v-center">${gridV(stego, { changed: true, upto: n })}</div>` });
      const changed = stego.filter((x, i) => x !== cover[i]).length;
      const mse = cover.reduce((s, p, i) => s + (p - stego[i]) ** 2, 0) / cover.length, psnr = 10 * Math.log10(255 ** 2 / mse);
      S.push({ stage: "damage", title: `Only ${changed} of ${cover.length} pixels changed, each by exactly 1`, text: `About half the bits already match, so they need no change. The largest change is 1 out of 255, as the manual's “max pixel change: 1” shows.`,
        view: `<div class="v-split"><div class="v-center"><span class="v-lbl" style="width:auto">Cover</span>${gridV(cover)}</div><div class="v-center"><span class="v-lbl" style="width:auto">Stego</span>${gridV(stego, { changed: true, upto: n })}</div></div>` });
      S.push({ stage: "damage", title: `PSNR = ${psnr.toFixed(2)} dB`, text: "The Peak Signal-to-Noise Ratio compares the two images. Above about 40 dB the difference is invisible; LSB hiding usually scores over 50 dB on real photos.",
        view: `<div class="v-center">${eq(`MSE = (${changed} × 1²) / ${cover.length} = ${mse.toFixed(4)}`)}${eq(`PSNR = 10 log<sub>10</sub>(255² / MSE) = ${t("c", psnr.toFixed(2))} dB`)}</div>` });
      for (let b = 0; b < bytes.length; b++) {
        const chunk = stego.slice(b * 8, b * 8 + 8), got = chunk.map(x => x & 1).join(""), val = parseInt(got, 2);
        S.push({ stage: "extract", title: val ? `Read 8 lowest bits: ${got} = ${val} = “${String.fromCharCode(val)}”` : `Read 8 lowest bits: ${got} = 0, the end marker`, text: val ? "The receiver needs no key, only the method: take the last bit of each pixel, eight at a time." : `Stop reading. The hidden message is <b>${msg}</b>.`,
          view: `<div class="v-center">${readSvg(chunk)}${eq(val ? `${got} → ${val} → ${t("p", String.fromCharCode(val))}` : `${got} → end of message → ${t("p", msg)}`)}</div>` });
      }
      return S;
    }
  });
})();
