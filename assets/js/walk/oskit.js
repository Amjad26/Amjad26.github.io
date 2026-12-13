/* Drawing kit for the Operating Systems walkthroughs: a terminal, small tables and boxes */
(function () {
  const { esc } = StepLab;
  // lines: strings or [text, cls] with cls "p" (prompt + command), "in" (typed), "dim", "hi"
  const term = (lines, title = "Terminal") => `<div class="os-term"><p class="os-term-t">${esc(title)}</p><pre>${lines.map(l => Array.isArray(l) ? `<span class="${{ p: "tp", in: "ti", dim: "osk-dim", hi: "osk-hi" }[l[1]] || ""}">${esc(l[0])}</span>` : esc(l)).join("\n")}</pre></div>`;
  const tbl = (cols, rows, { row = () => "", cell = () => "", title = "" } = {}) => `<div class="osk-t">${title ? `<p class="osk-tt">${title}</p>` : ""}<table class="sqlres"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${row(i) || ""}">${r.map((v, j) => `<td class="${cell(i, j) || ""}">${esc(String(v))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const note = (html, cls = "") => `<div class="osk-note ${cls}">${html}</div>`;
  const row = (...parts) => `<div class="osk-row">${parts.join("")}</div>`;
  window.OS = { term, tbl, note, row };
})();
