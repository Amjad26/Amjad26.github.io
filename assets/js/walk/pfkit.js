/* Shared pieces for the Programming Fundamentals walkthroughs: variable boxes, memory rows and flow charts */
(function () {
  const { esc } = StepLab;
  // variable boxes: [name, value, type, hot]; hot boxes flash to show they just changed
  function vars(list) {
    return `<div class="pv-row">${list.map(([n, v, ty, hot]) => `<div class="pv ${hot ? "hot fx-flash" : ""}"><span class="pv-t">${esc(ty || "")}</span><span class="pv-n">${esc(n)}</span><span class="pv-v">${esc(String(v))}</span></div>`).join("")}</div>`;
  }
  // a row of memory cells with addresses; arrows: [[fromIndex, toIndex, label]] drawn from a pointer cell to its target
  function mem(cells, arrows = [], { w = 92 } = {}) {
    const gap = 14, H = arrows.length ? 150 : 96, top = arrows.length ? 50 : 14;
    let s = "";
    cells.forEach((c, i) => {
      const x = 8 + i * (w + gap);
      s += `<g class="fx-box ${c.cls || ""}${c.flash ? " fx-flash" : ""}" ${c.flash ? FX.flashStyle(c.delay || 0.2) : ""}><rect x="${x}" y="${top}" width="${w}" height="46" rx="8"/>` +
        `<text x="${x + w / 2}" y="${top + 16}" class="fx-bt">${esc(c.name)}</text><text x="${x + w / 2}" y="${top + 33}" class="fx-bv ${c.vcls || ""}">${esc(String(c.val))}</text></g>` +
        (c.addr ? `<text x="${x + w / 2}" y="${top + 62}" class="fx-ip">${esc(c.addr)}</text>` : "");
    });
    arrows.forEach(([a, b, lab, fresh]) => {
      const x1 = 8 + a * (w + gap) + w / 2, x2 = 8 + b * (w + gap) + w / 2, y = top - 2, h = 34 + Math.abs(b - a) * 4;
      const d = `M${x1} ${y} C ${x1} ${y - h} ${x2} ${y - h} ${x2} ${y - 4}`;
      s += fresh ? FX.draw(d, "pf-ptr", 0.1) : `<path d="${d}" class="pf-ptr"/>`;
      s += `<path d="M${x2 - 5} ${y - 12} L${x2} ${y - 3} L${x2 + 5} ${y - 12}" class="pf-ptr" ${fresh ? 'style="opacity:0;animation:fxIn .3s ease .7s forwards"' : ""}/>`;
      if (lab) s += `<text x="${(x1 + x2) / 2}" y="${y - h + 14}" class="fx-bt">${esc(lab)}</text>`;
    });
    return FX.svg(16 + cells.length * (w + gap), H, s, 16 + cells.length * (w + gap));
  }
  window.PF = { vars, mem };
})();
