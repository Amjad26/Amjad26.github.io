/* Drawing kit for the database walkthroughs: HTML result tables with highlighted rows and cells */
(function () {
  const { esc } = StepLab;
  // cols, rows; opts: row(i) -> class (keep/drop/new/gone/cur/g0..g3), cell(i, j) -> class (chg/hit), title, note
  function table(cols, rows, { row = () => "", cell = () => "", title = "", note = "", anim = false } = {}) {
    return `<div class="sqk">${title ? `<p class="sqk-t">${title}</p>` : ""}<div class="sqlres-wrap"><table class="sqlres${anim ? " anim" : ""}"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.map((r, i) => `<tr class="${row(i) || ""}">${r.map((v, j) => `<td class="${cell(i, j) || ""}${v === null || v === "NULL" ? " null" : ""}">${v === null ? "NULL" : esc(String(v))}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${cols.length}" class="null">(no rows)</td></tr>`}</tbody></table></div>${note ? `<p class="pf-note">${note}</p>` : ""}</div>`;
  }
  const sql = (text, hi = null) => `<pre class="v-code sql-mini">${hi ? esc(text).replace(esc(hi), `<mark>${esc(hi)}</mark>`) : esc(text)}</pre>`;
  const side = (...parts) => `<div class="sqk-row">${parts.join("")}</div>`;
  window.SQ = { table, sql, side };
})();
