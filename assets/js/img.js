/* Grayscale image helpers shared by the image encryption and steganography labs. */
(function () {
  "use strict";
  function toGray(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
    return g;
  }
  /* A built-in test picture (so no photo is needed): sky, sun, hills, a padlock and a label. */
  function sample(size = 256) {
    const c = document.createElement("canvas"); c.width = c.height = size;
    const x = c.getContext("2d"), s = size / 256;
    const sky = x.createLinearGradient(0, 0, 0, size); sky.addColorStop(0, "#1d3557"); sky.addColorStop(1, "#a8dadc");
    x.fillStyle = sky; x.fillRect(0, 0, size, size);
    const sun = x.createRadialGradient(190 * s, 60 * s, 4 * s, 190 * s, 60 * s, 38 * s); sun.addColorStop(0, "#fff7d6"); sun.addColorStop(1, "#f4a261");
    x.fillStyle = sun; x.beginPath(); x.arc(190 * s, 60 * s, 34 * s, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#2a9d8f"; x.beginPath(); x.moveTo(0, 190 * s); x.quadraticCurveTo(70 * s, 120 * s, 140 * s, 180 * s); x.quadraticCurveTo(200 * s, 140 * s, 256 * s, 175 * s); x.lineTo(256 * s, 256 * s); x.lineTo(0, 256 * s); x.fill();
    x.fillStyle = "#264653"; x.fillRect(0, 210 * s, size, 46 * s);
    // padlock
    x.strokeStyle = "#e9ecef"; x.lineWidth = 9 * s; x.beginPath(); x.arc(70 * s, 92 * s, 24 * s, Math.PI, 0); x.stroke();
    x.fillStyle = "#e9c46a"; x.fillRect(38 * s, 92 * s, 64 * s, 52 * s);
    x.fillStyle = "#264653"; x.beginPath(); x.arc(70 * s, 112 * s, 8 * s, 0, Math.PI * 2); x.fill(); x.fillRect(66 * s, 112 * s, 8 * s, 18 * s);
    x.fillStyle = "#ffffff"; x.font = `bold ${30 * s}px Atkinson, sans-serif`; x.textAlign = "center"; x.fillText("InfoSec", 128 * s, 244 * s);
    return { w: size, h: size, g: toGray(x, size, size) };
  }
  function fromFile(file, max = 256) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h);
        URL.revokeObjectURL(url); res({ w, h, g: toGray(x, w, h) });
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("That file could not be opened as an image.")); };
      im.src = url;
    });
  }
  /* Read pixels exactly, without resizing (needed to extract hidden bits). */
  function exactFromFile(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, im.width, im.height).data, g = new Uint8Array(im.width * im.height);
        for (let i = 0; i < g.length; i++) g[i] = d[i * 4]; // gray PNGs have R = G = B
        URL.revokeObjectURL(url); res({ w: im.width, h: im.height, g });
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("That file could not be opened as an image.")); };
      im.src = url;
    });
  }
  function show(canvas, img) {
    canvas.width = img.w; canvas.height = img.h;
    const x = canvas.getContext("2d"), id = x.createImageData(img.w, img.h);
    for (let i = 0; i < img.g.length; i++) { const v = img.g[i]; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    x.putImageData(id, 0, 0);
  }
  function hist(el, g, color) {
    const h = new Array(256).fill(0); g.forEach(v => h[v]++);
    const max = Math.max(...h);
    el.innerHTML = `<svg viewBox="0 0 256 80" preserveAspectRatio="none" style="width:100%;height:80px;display:block;background:var(--ink);border-radius:4px" aria-hidden="true">${h.map((c, i) => `<rect x="${i}" y="${80 - (c / max) * 78}" width="1" height="${(c / max) * 78}" fill="${color}"/>`).join("")}</svg>`;
  }
  /* Correlation of horizontally (dx=1) or vertically (dy=1) adjacent pixels */
  function corr(img, dir) {
    const { w, h, g } = img; let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let y = 0; y < h - (dir === "v" ? 1 : 0); y++) for (let x = 0; x < w - (dir === "h" ? 1 : 0); x++) {
      const a = g[y * w + x], b = dir === "h" ? g[y * w + x + 1] : g[(y + 1) * w + x];
      n++; sx += a; sy += b; sxx += a * a; syy += b * b; sxy += a * b;
    }
    const cov = sxy / n - (sx / n) * (sy / n), va = sxx / n - (sx / n) ** 2, vb = syy / n - (sy / n) ** 2;
    return va && vb ? cov / Math.sqrt(va * vb) : 0;
  }
  function toPNG(img) {
    const c = document.createElement("canvas"); show(c, img);
    return new Promise(r => c.toBlob(r, "image/png"));
  }
  window.Gray = { sample, fromFile, exactFromFile, show, hist, corr, toPNG };
})();
