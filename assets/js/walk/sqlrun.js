/* SQL labs: "Watch it run" replays the logical steps of each statement; "Try it" runs SQL in the browser with sql.js (SQLite in WebAssembly) */
(function () {
  const esc = StepLab.esc;
  const cache = {};
  const load = (dir, key) => cache[dir + key] || (cache[dir + key] = fetch(`../assets/data/${dir}/${key}.json`).then(r => r.json()));
  function tableHtml(st) {
    const keep = st.keep ? new Set(st.keep) : null, marks = st.marks || [], groups = st.groups || null;
    let gi = -1, last = null;
    const body = st.rows.map((r, i) => {
      let cls = "";
      if (keep) cls = keep.has(i) ? "keep" : "drop";
      if (groups) { if (groups[i] !== last) { gi++; last = groups[i]; } cls = "g" + (gi % 4); }
      const m = marks[i] || "";
      if (m === "new" || m === "gone") cls = m;
      const chg = m.startsWith("chg:") ? new Set(m.slice(4).split(",").map(Number)) : null;
      return `<tr class="${cls}">${r.map((v, c) => `<td class="${chg && chg.has(c) ? "chg" : ""}${v === "NULL" ? " null" : ""}">${esc(v)}</td>`).join("")}</tr>`;
    }).join("");
    return `<div class="sqlres-wrap"><table class="sqlres anim"><thead><tr>${st.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>${st.more ? '<p class="sol-note">… more rows not shown.</p>' : ""}`;
  }
  async function steps(btn) {
    const host = btn.closest(".sol").querySelector(`.sql-host[data-host="${btn.dataset.key}"]`) || btn.parentElement.nextElementSibling;
    btn.disabled = true;
    const r = await load(btn.dataset.dir, btn.dataset.key);
    const S = [];
    r.stmts.forEach((s, i) => (s.steps || []).forEach(st => S.push({ stage: "s" + i, title: st.label, text: esc(st.text), view: `<pre class="v-code sql-mini">${esc((s.sql || s.ran).replace(/\s+/g, " ").slice(0, 160))}</pre>` + tableHtml(st) })));
    const stages = [...new Set(S.map(x => x.stage))].map((id, k) => ({ id, label: r.stmts.length > 1 ? `Statement ${+id.slice(1) + 1}` : "Query" }));
    const div = document.createElement("div"); host.replaceChildren(div);
    StepLab.mount(div, { stages, legend: [["p", "Kept / new row"], ["c", "Dropped / deleted row"], ["k", "Changed value"]], tip: "Each step is one clause of the query, in the order the database evaluates them.", speed: 2200, build: () => S });
    btn.disabled = false;
  }
  // ---- playground ----
  let SQLp = null;
  const getSQL = () => SQLp || (SQLp = new Promise((ok, bad) => {
    const s = document.createElement("script"); s.src = "../assets/vendor/sqljs/sql-wasm.js";
    s.onload = () => initSqlJs({ locateFile: f => "../assets/vendor/sqljs/" + f }).then(ok, bad); s.onerror = bad; document.head.appendChild(s);
  }));
  const schema = {};
  const getSchema = db => schema[db] || (schema[db] = fetch(`../assets/data/db/${db}.sql`).then(r => r.text()));
  async function play(btn) {
    const host = btn.closest(".sol").querySelector(`.sql-host[data-host="${btn.dataset.key}"]`);
    const r = await load(btn.dataset.dir, btn.dataset.key);
    const start = r.play || r.stmts.map(s => s.ran.replace(/;?\s*$/, ";")).join("\n");
    host.innerHTML = `<div class="sqlplay"><div class="sp-head"><b>SQL playground</b><span>SQLite in your browser · sample database: ${esc(btn.dataset.db)}</span></div><textarea spellcheck="false" rows="${Math.min(14, start.split("\n").length + 2)}">${esc(start)}</textarea><div class="sp-btns"><button type="button" class="btn sp-run">Run</button><button type="button" class="btn ghost sp-reset">Reset database</button></div><div class="sp-out" aria-live="polite"><p class="sol-note">Edit the SQL and press Run (Ctrl+Enter). Changes stay until you reset.</p></div></div>`;
    const ta = host.querySelector("textarea"), out = host.querySelector(".sp-out");
    let db = null;
    const fresh = async () => { out.innerHTML = '<p class="sol-note">Loading SQLite…</p>'; const [SQL, text] = await Promise.all([getSQL(), getSchema(btn.dataset.db)]); db = new SQL.Database(); db.exec(text); if (r.setup) db.exec(r.setup); out.innerHTML = '<p class="sol-note">Database ready.</p>'; };
    const run = async () => {
      if (!db) await fresh();
      try {
        const res = db.exec(ta.value);
        out.innerHTML = res.length ? res.map(x => tableHtml({ cols: x.columns, rows: x.values.map(row => row.map(v => v === null ? "NULL" : String(v))) })).join("") : `<pre class="sol-out">Done. ${db.getRowsModified()} row(s) changed by the last statement.</pre>`;
      } catch (e) { out.innerHTML = `<pre class="sol-out err">Error: ${esc(e.message)}</pre>`; }
    };
    host.querySelector(".sp-run").onclick = run;
    host.querySelector(".sp-reset").onclick = fresh;
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    try { await fresh(); } catch (e) { out.innerHTML = `<pre class="sol-out err">Could not load SQLite: ${esc(String(e))}</pre>`; }
  }
  document.addEventListener("click", e => {
    const a = e.target.closest(".sql-steps-btn"), b = e.target.closest(".sql-play-btn");
    if (a) steps(a); if (b) play(b);
  });
})();
