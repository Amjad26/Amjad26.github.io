/* Small animation kit for the walkthrough diagrams.
   Every step's view is rebuilt as HTML; StepLab then starts the SVG animations (begin="indefinite") with their delays,
   and CSS animations (lines drawing, boxes appearing, flashes) start on their own when inserted. */
(function () {
  const n = x => Math.round(x * 100) / 100;
  const FX = {
    // a token that travels along path d (SVG path data), fading in at the start and out after arriving
    tok(d, { delay = 0, dur = 0.8, r = 7, cls = "", label = "", stay = false } = {}) {
      const fadeOut = stay ? "" : `<animate attributeName="opacity" from="1" to="0" dur="0.25s" begin="indefinite" data-delay="${n(delay + dur + 0.15)}" fill="freeze"/>`;
      return `<g class="fx-tok ${cls}" opacity="0"><circle r="${r}"/>${label ? `<text y="-${r + 5}">${label}</text>` : ""}` +
        `<animate attributeName="opacity" from="0" to="1" dur="0.12s" begin="indefinite" data-delay="${n(delay)}" fill="freeze"/>${fadeOut}` +
        `<animateMotion path="${d}" dur="${dur}s" begin="indefinite" data-delay="${n(delay)}" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .25 1"/></g>`;
    },
    // a path that draws itself in
    draw(d, cls = "", delay = 0, attrs = "") { return `<path d="${d}" pathLength="1" class="fx-draw ${cls}" style="animation-delay:${n(delay)}s" ${attrs}/>`; },
    // wrap SVG or HTML so it fades/pops in after a delay
    inSvg(inner, delay = 0) { return `<g class="fx-in" style="animation-delay:${n(delay)}s">${inner}</g>`; },
    inHtml(inner, delay = 0, tag = "div", cls = "") { return `<${tag} class="fx-in ${cls}" style="animation-delay:${n(delay)}s">${inner}</${tag}>`; },
    flashStyle(delay) { return `style="animation-delay:${n(delay)}s"`; },
    // box with a title and a value line, used in flow diagrams
    box(x, y, w, h, title, value = "", { cls = "", flash = null, vcls = "" } = {}) {
      return `<g class="fx-box ${cls}${flash !== null ? " fx-flash" : ""}" ${flash !== null ? `style="animation-delay:${n(flash)}s"` : ""}>` +
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/>` +
        `<text x="${x + w / 2}" y="${y + (value ? h / 2 - 8 : h / 2)}" class="fx-bt">${title}</text>` +
        (value ? `<text x="${x + w / 2}" y="${y + h / 2 + 10}" class="fx-bv ${vcls}">${value}</text>` : "") + `</g>`;
    },
    svg(w, h, inner, max = w) { return `<svg class="fx-svg" viewBox="0 0 ${w} ${h}" style="max-width:${max}px">${inner}</svg>`; },
  };
  window.FX = FX;
})();
