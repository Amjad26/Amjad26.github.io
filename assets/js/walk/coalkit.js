/* Drawing kit for the COAL walkthroughs: registers, memory cells, bits, a DOS screen, a 7-segment digit and a dot matrix */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const H = (v, n) => (v >>> 0).toString(16).toUpperCase().padStart(n, "0");
  // a register or labelled box: cls "p" (changed), "k" (key), "c" (result), "on" (outlined), "dim"
  const reg = (x, y, name, val, cls = "", w = 120) => `<g class="fx-box ${cls}"><rect x="${x}" y="${y}" width="${w}" height="34" rx="8"/><text x="${x + 24}" y="${y + 17}" class="ck-rn">${esc(name)}</text><text x="${x + w - 12}" y="${y + 17}" class="ck-rv">${esc(val)}</text></g>`;
  // a row of byte cells with addresses above; hot: Set or function(i) -> cls
  const cells = (x, y, vals, { addr = null, hot = () => "", w = 44, label = "" } = {}) => {
    let s = label ? `<text x="${x - 10}" y="${y + 16}" class="ck-lab" style="text-anchor:end">${esc(label)}</text>` : "";
    vals.forEach((v, i) => {
      const cls = hot(i) || "";
      s += `<g class="fx-box ${cls}"><rect x="${x + i * w}" y="${y}" width="${w - 4}" height="32" rx="6"/><text x="${x + i * w + (w - 4) / 2}" y="${y + 16}" class="ck-v">${esc(v)}</text></g>`;
      if (addr) s += `<text x="${x + i * w + (w - 4) / 2}" y="${y - 9}" class="ck-a">${esc(addr(i))}</text>`;
    });
    return s;
  };
  const bits = (x, y, v, n = 8, { hot = () => "", w = 30, label = "" } = {}) => {
    let s = label ? `<text x="${x - 10}" y="${y + 15}" class="ck-lab" style="text-anchor:end">${esc(label)}</text>` : "";
    for (let i = 0; i < n; i++) { const b = (v >> (n - 1 - i)) & 1; s += `<g class="fx-box ${hot(i, b) || ""}"><rect x="${x + i * w}" y="${y}" width="${w - 4}" height="30" rx="5"/><text x="${x + i * w + (w - 4) / 2}" y="${y + 15}" class="ck-v">${b}</text></g>`; }
    return s;
  };
  const text = (x, y, t, cls = "ck-s", anchor = "middle") => `<text x="${x}" y="${y}" class="${cls}" style="text-anchor:${anchor}">${esc(t)}</text>`;
  const arrow = (x1, y1, x2, y2, cls = "") => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d, s) => `${(x2 - 9 * Math.cos(a + s)).toFixed(1)} ${(y2 - 9 * Math.sin(a + s)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}" class="wire ${cls}"/><path d="M${p(0, .45)}L${x2} ${y2}L${p(0, -.45)}" class="wire ${cls}"/>`; };
  const SEGD = ["M14 6h32", "M50 10v32", "M50 50v32", "M14 86h32", "M10 50v32", "M10 10v32", "M14 46h32"];
  const SEGN = ["a", "b", "c", "d", "e", "f", "g"];
  // 7-segment digit at x,y (64 x 96 units scaled), code active low; labels shows segment letters
  const seven = (x, y, code, { scale = 1, labels = false, hot = -1 } = {}) => {
    let s = `<g transform="translate(${x} ${y}) scale(${scale})">`;
    SEGD.forEach((d, i) => { s += `<path d="${d}" class="sv7 ${(code >> i) & 1 ? "" : "on"} ${i === hot ? "hot" : ""}"/>`; });
    s += `<circle cx="58" cy="88" r="3" class="sv7d ${(code >> 7) & 1 ? "" : "on"}"/>`;
    if (labels) [[30, 0], [58, 26], [58, 66], [30, 98], [2, 66], [2, 26], [30, 40]].forEach(([lx, ly], i) => s += `<text x="${lx}" y="${ly}" class="ck-seg">${SEGN[i]}</text>`);
    return s + "</g>";
  };
  // 8x8 matrix: M[r][c] 0 off, 1 red, 2 green, 3 both; hotCol highlights a column
  const matrix = (x, y, M, { gap = 22, r = 8, hotCol = -1 } = {}) => {
    let s = hotCol >= 0 ? `<rect x="${x + hotCol * gap - gap / 2 + 1}" y="${y - gap / 2}" width="${gap - 2}" height="${gap * 8}" rx="6" class="ck-col"/>` : "";
    for (let rr = 0; rr < 8; rr++) for (let c = 0; c < 8; c++) s += `<circle cx="${x + c * gap}" cy="${y + rr * gap}" r="${r}" class="mx ${["", "r", "g", "y"][M[rr][c]]}"/>`;
    return s;
  };
  const screen = (txt, title = "Screen", cursor = false) => `<div class="dosbox ck-scr"><p class="dosbox-t">${esc(title)}</p><pre>${esc(txt)}${cursor ? '<span class="cur">_</span>' : ""}</pre></div>`;
  const term = (lines, title = "C:\\LAB> debug") => `<div class="os-term dbg"><p class="os-term-t">${esc(title)}</p><pre>${lines.map(l => Array.isArray(l) ? `<span class="${{ p: "tp", in: "ti", dim: "osk-dim", hi: "osk-hi" }[l[1]] || ""}">${esc(l[0])}</span>` : esc(l)).join("\n")}</pre></div>`;
  const code = (lines, cur = -1, title = "") => `<div class="ck-code">${title ? `<p class="osk-tt">${esc(title)}</p>` : ""}<pre>${lines.map((l, i) => `<span class="${i === cur ? "on" : ""}">${esc(l)}</span>`).join("\n")}</pre></div>`;
  const note = (html, cls = "") => `<div class="osk-note ${cls}">${html}</div>`;
  const row = (...parts) => `<div class="osk-row">${parts.join("")}</div>`;
  const tbl = (cols, rows, { row: rc = () => "", cell = () => "", title = "" } = {}) => `<div class="osk-t">${title ? `<p class="osk-tt">${title}</p>` : ""}<table class="sqlres"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${rc(i) || ""}">${r.map((v, j) => `<td class="${cell(i, j) || ""}">${esc(String(v))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  window.CK = { esc, H, reg, cells, bits, text, arrow, seven, matrix, screen, term, code, note, row, tbl, SEGN };
})();
