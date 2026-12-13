/* Step-by-step player for the lab walkthroughs.
   StepLab.mount(el, {
     stages: [{ id, label }],            // jump buttons
     legend: [["p", "Plaintext"], ...],   // swatch class, text
     fields: [{ id, label, value, type, options, width }],  // "Try your own example"
     build(values) -> [{ stage, title, text, view }],       // view and text are HTML
     tip: "extra tip text"
   }) */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // start the SVG animations of a freshly drawn view (they wait with begin="indefinite")
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function startFx(root) {
    root.querySelectorAll('animate[begin="indefinite"], animateMotion[begin="indefinite"], animateTransform[begin="indefinite"]').forEach(a => {
      if (reduceMotion) { a.setAttribute("dur", "0.001s"); a.beginElementAt(0); return; }
      try { a.beginElementAt(+(a.dataset.delay || 0)); } catch (e) { }
    });
  }

  function mount(el, cfg) {
    if (!el) return;
    const fieldsHTML = (cfg.fields || []).map(f => {
      const id = "sl-" + Math.random().toString(36).slice(2, 8);
      const ctl = f.type === "select"
        ? `<select id="${id}" data-f="${f.id}">${f.options.map(o => `<option${o == f.value ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`
        : `<input id="${id}" data-f="${f.id}" type="${f.type || "text"}" value="${esc(f.value)}" ${f.width ? `style="width:${f.width}"` : ""} spellcheck="false" autocomplete="off">`;
      return `<div><label for="${id}">${esc(f.label)}</label>${ctl}</div>`;
    }).join("");
    el.classList.add("sl");
    el.innerHTML = `
<div class="sl-bar">
  <button type="button" class="sl-prev" aria-label="Previous step">◀ Prev</button>
  <button type="button" class="sl-next" aria-label="Next step">Next ▶</button>
  <input type="range" min="0" value="0" aria-label="Step">
  <span class="sl-count" aria-live="polite">1 / 1</span>
  <button type="button" class="sl-play">▶ Play</button>
</div>
<div class="sl-stage">
  <div class="sl-view"></div>
  <div class="sl-explain" aria-live="polite"><span class="sl-stagename"></span><h3></h3><p></p></div>
</div>
${cfg.legend ? `<div class="sl-legend">${cfg.legend.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join("")}</div>` : ""}
<div class="sl-jumps"></div>
<p class="sl-tip">Tip: use the ← → keys to step, or drag the slider. ${cfg.tip || ""}</p>
${fieldsHTML ? `<details class="sl-custom"><summary>Try your own example</summary><div class="sl-fields">${fieldsHTML}<div><button type="button" class="sl-apply">Show the steps</button></div><p class="sl-err" hidden></p></div></details>` : ""}`;
    const $ = s => el.querySelector(s);
    const view = $(".sl-view"), range = $("input[type=range]"), count = $(".sl-count");
    const prev = $(".sl-prev"), next = $(".sl-next"), play = $(".sl-play");
    const stageName = $(".sl-stagename"), h = $(".sl-explain h3"), p = $(".sl-explain p"), jumps = $(".sl-jumps");
    let steps = [], i = 0, timer = null;
    const stageLabel = id => (cfg.stages.find(s => s.id === id) || { label: id }).label;

    function load(values) {
      steps = cfg.build(values);
      range.max = steps.length - 1;
      jumps.innerHTML = cfg.stages.filter(s => steps.some(st => st.stage === s.id))
        .map(s => `<button type="button" data-stage="${s.id}">⏭ ${esc(s.label)}</button>`).join("");
      jumps.querySelectorAll("button").forEach(b => b.onclick = () => { stop(); go(steps.findIndex(st => st.stage === b.dataset.stage)); });
      go(0);
    }
    function go(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      const st = steps[i];
      view.innerHTML = st.view;
      startFx(view);
      const onLine = view.querySelector(".v-code div.on");          // keep the current line in sight in long programs
      if (onLine) { const pre = onLine.parentElement; if (pre.scrollHeight > pre.clientHeight) pre.scrollTop = Math.max(0, onLine.offsetTop - pre.clientHeight / 2); }
      stageName.textContent = stageLabel(st.stage);
      h.textContent = st.title;
      p.innerHTML = st.text || "";
      range.value = i;
      count.textContent = `${i + 1} / ${steps.length}`;
      prev.disabled = i === 0;
      next.disabled = i === steps.length - 1;
      jumps.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.stage === st.stage));
      if (i === steps.length - 1) stop();
    }
    function stop() { clearInterval(timer); timer = null; play.textContent = "▶ Play"; }
    prev.onclick = () => { stop(); go(i - 1); };
    next.onclick = () => { stop(); go(i + 1); };
    range.oninput = () => { stop(); go(+range.value); };
    play.onclick = () => {
      if (timer) return stop();
      if (i === steps.length - 1) go(0);
      play.textContent = "❚❚ Pause";
      timer = setInterval(() => go(i + 1), cfg.speed || 1600);
    };
    el.tabIndex = -1;
    document.addEventListener("keydown", e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 80 || r.top > innerHeight - 80) return; // only when the player is on screen
      if (e.key === "ArrowRight") { e.preventDefault(); stop(); go(i + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); stop(); go(i - 1); }
    });
    const values = () => Object.fromEntries([...el.querySelectorAll("[data-f]")].map(x => [x.dataset.f, x.value]));
    const apply = $(".sl-apply");
    if (apply) apply.onclick = () => {
      const err = $(".sl-err");
      try { stop(); load(values()); err.hidden = true; }
      catch (e) { err.textContent = e.message; err.hidden = false; }
    };
    el.querySelectorAll("[data-f]").forEach(x => x.addEventListener("keydown", e => { if (e.key === "Enter") apply.click(); }));
    load(values());
  }

  /* small helpers shared by the walkthroughs */
  const cell = (ch, cls = "", sub = "") => `<span class="v-cell ${cls}">${ch === " " ? "&nbsp;" : esc(ch)}${sub !== "" ? `<sub>${sub}</sub>` : ""}</span>`;
  const row = (label, cells, style = "") => `<div class="v-row" style="${style}"><span class="v-lbl">${label}</span>${cells}</div>`;
  const eq = html => `<div class="v-eq">${html}</div>`;
  const t = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;
  const mod = (a, n) => ((a % n) + n) % n;
  const powMod = (b, e, m) => { b = BigInt(b) % BigInt(m); e = BigInt(e); m = BigInt(m); let r = 1n; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return Number(r); };
  const hex2 = n => n.toString(16).toUpperCase().padStart(2, "0");
  const bin8 = n => n.toString(2).padStart(8, "0");
  window.StepLab = { startFx, mount, esc, cell, row, eq, t, mod, powMod, hex2, bin8 };
})();
