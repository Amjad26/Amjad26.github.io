/* MongoDB tasks: "Try it in the shell" opens a small mongosh in the page (assets/vendor/mongocore.js on top of mingo).
   Markup: <div class="mongo-actions"><button class="btn ghost mongo-play-btn" data-setup="../assets/data/mongo/x.js" data-key="k">…</button></div>
           <div class="mongo-host" data-host="k"></div>, with the task's code in the .codeblock just before. */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let ready = null;
  const loadScript = src => new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => bad(new Error("Could not load " + src)); document.head.appendChild(s); });
  const getCore = () => ready || (ready = loadScript("../assets/vendor/mingo.js").then(() => loadScript("../assets/vendor/mongocore.js")).then(() => window.MongoCore));
  const setups = {};
  const getSetup = url => !url ? Promise.resolve("") : (setups[url] || (setups[url] = fetch(url).then(r => r.ok ? r.text() : "")));

  async function play(btn) {
    const host = btn.closest(".sol, .task, section").querySelector(`.mongo-host[data-host="${btn.dataset.key}"]`);
    if (!host) return;
    if (host.dataset.open) { host.hidden = !host.hidden; return; }
    host.dataset.open = "1";
    const codeEl = btn.closest(".sol, .task, section").querySelector(`.codeblock[data-mongo="${btn.dataset.key}"] pre code`);
    const start = codeEl ? codeEl.textContent.replace(/\n$/, "") : "";
    host.innerHTML = `<div class="sqlplay mongoplay"><div class="sp-head"><b>MongoDB shell</b><span>runs in your browser · database starts with the lab's sample data</span></div><textarea spellcheck="false" rows="${Math.min(16, start.split("\n").length + 2)}" aria-label="Shell commands">${esc(start)}</textarea><div class="sp-btns"><button type="button" class="btn sp-run">Run</button><button type="button" class="btn ghost sp-reset">Reset data</button></div><div class="sp-out os-term con" aria-live="polite"><p class="os-term-t">mongosh</p><pre>Loading the shell…</pre></div></div>`;
    const ta = host.querySelector("textarea"), pre = host.querySelector(".sp-out pre");
    let shell = null;
    const fresh = async () => {
      const [M, setup] = await Promise.all([getCore(), getSetup(btn.dataset.setup)]);
      M.resetIds(); shell = M.Shell();
      if (btn.dataset.db) shell.run("use " + btn.dataset.db, false);
      if (setup) shell.run(setup, false);
      if (btn.dataset.db) shell.run("use " + btn.dataset.db, false);
      pre.innerHTML = '<span class="tc">Ready. Edit the commands and press Run (Ctrl+Enter). Data changes stay until you reset.</span>';
    };
    const run = async () => {
      if (!shell) await fresh();
      const lines = shell.run(ta.value, true);
      pre.innerHTML = lines.map(l => l.cls === "cmd" ? `<span class="tp">${esc(l.text)}</span>` : l.cls === "err" ? `<span class="ml-err">${esc(l.text)}</span>` : esc(l.text)).join("\n") || '<span class="tc">(no output)</span>';
      pre.scrollTop = pre.scrollHeight;
    };
    host.querySelector(".sp-run").onclick = run;
    host.querySelector(".sp-reset").onclick = fresh;
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    try { await fresh(); } catch (e) { pre.textContent = "Could not load the shell: " + e.message; }
  }
  document.addEventListener("click", e => { const b = e.target.closest(".mongo-play-btn"); if (b) play(b); });
})();
