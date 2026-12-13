/* Drawing kit for the Oracle (DBA) walkthroughs: a SQL*Plus terminal, relation schemas and simple step text */
(function () {
  const { esc } = StepLab;
  // lines: array of strings or [text, cls] (cls: "in" typed by the user, "hi" highlighted, "dim")
  const term = (lines, title = "SQL*Plus") => `<div class="dbk-term"><p class="dbk-term-t">${esc(title)}</p><pre>${lines.map(l => Array.isArray(l) ? `<span class="${l[1]}">${esc(l[0])}</span>` : esc(l)).join("\n")}</pre></div>`;
  // rel("R", ["_A", "B"], cls) -> R(A, B) with keys underlined
  const rel = (name, cols, cls = "") => `<span class="dbk-rel ${cls}"><b>${esc(name)}</b>(${cols.map(c => c[0] === "_" ? `<u>${esc(c.slice(1))}</u>` : esc(c)).join(", ")})</span>`;
  const box = (html, cls = "") => `<div class="dbk-box ${cls}">${html}</div>`;
  window.DB = { term, rel, box };
})();
