/* Animated solutions: replays a real recording of each solution running (recorded with gdb, line by line) */
(function () {
  const { obj, stack, view } = Trace;
  const esc = StepLab.esc;
  const enc = new TextEncoder(), dec = new TextDecoder();
  function steps(t, code) {
    const bytes = enc.encode(t.out), S = [];
    const outAt = n => dec.decode(bytes.slice(0, n));
    let prev = null;
    t.steps.forEach(([line, frames, n], i) => {
      const top = frames[0] || ["main()", line, []];
      const prevTop = prev ? prev[1][0] : null;
      const before = prev ? outAt(prev[2]) : "", now = outAt(n);
      const prevVars = {};
      if (prev) prev[1].forEach((f, d) => f[2].forEach(([k, v]) => prevVars[(prev[1].length - d) + ":" + k] = v));
      const changed = [];
      const html = stack(frames.slice().reverse().map((f, d) => {
        const depth = d + 1, isTop = d === frames.length - 1;
        return obj(esc(f[0]), f[2].map(([k, v, isArg]) => {
          const key = depth + ":" + k, hot = prev && key in prevVars && prevVars[key] !== v;
          if (hot && isTop) changed.push(`<b>${esc(k)}</b> is now ${esc(v.length > 40 ? v.slice(0, 40) + "…" : v)}`);
          return [k + (isArg && k !== "*this" ? " (parameter)" : ""), esc(v), hot ? "hot" : ""];
        }), { cls: isTop ? "on" : "" });
      }));
      let what = [];
      if (prev && frames.length > prev[1].length) what.push(`Calls <b>${esc(top[0])}</b>.`);
      else if (prev && frames.length < prev[1].length) what.push(`Returns to <b>${esc(top[0])}</b>.`);
      if (changed.length) what.push(changed.slice(0, 3).join("; ") + ".");
      const printed = prev ? outAt(n).slice(before.length) : now;
      const lastPrinted = i + 1 < t.steps.length ? outAt(t.steps[i + 1][2]).slice(now.length) : "";
      if (lastPrinted.trim()) what.push(`Before the next step, the program prints “${esc(lastPrinted.trim().replace(/\s+/g, " ").slice(0, 70))}${lastPrinted.trim().length > 70 ? "…" : ""}”.`);
      const src = code[line - 1].trim();
      S.push({ stage: top[0] === "main()" || top[0] === "main program" ? "main" : top[0].split("::")[0].replace("()", ""), title: `Line ${line}: ${src.slice(0, 64)}${src.length > 64 ? "…" : ""}`,
        text: what.join(" ") || "The highlighted line runs next.",
        view: view({ code, line, side: [{ title: "Call stack and variables", html }], out: before, newOut: printed }) });
      prev = [line, frames, n];
    });
    if (t.capped) {
      const last = t.steps[t.steps.length - 1];
      S.push({ stage: "end", title: "…the program runs on to the end", text: `The replay shows the first ${t.steps.length} steps; the rest repeats the same pattern. The console now shows the complete output.`,
        view: view({ code, line: [], side: [], out: outAt(last[2]), newOut: dec.decode(bytes.slice(last[2])) }) });
    }
    return S;
  }
  // On pages with Java, C++ and Python tabs, the replay follows the language picked above it.
  const SUFFIX = { java: "", cpp: ".cpp", python: ".py" };
  function langOf(box) {
    const langs = box.parentElement.querySelector(":scope > .langs");
    if (!langs) return null;
    const on = langs.querySelector('.langtabs [aria-selected="true"]');
    return on ? on.dataset.lang : "java";
  }
  async function load(box, btn) {
    const lang = langOf(box), trace = box.dataset.trace;
    const file = trace + (lang ? SUFFIX[lang] || "" : "");
    const t = await (await fetch(`../assets/data/${box.dataset.dir || "oop"}/${file}.json`)).json();
    const block = lang
      ? box.parentElement.querySelector(`:scope > .langs > .langpane[data-lang="${lang}"] .codeblock pre code`)
      : box.parentElement.querySelector(`.codeblock[data-trace="${trace}"] pre code`);
    const code = block.textContent.replace(/\n$/, "").split("\n");
    const S = steps(t, code);
    let fnStages = [...new Set(S.map(s => s.stage))];
    if (fnStages.length > 7) { const keep = new Set(fnStages.slice(0, 6).concat(["end"])); S.forEach(s => { if (!keep.has(s.stage)) s.stage = "other"; }); fnStages = [...new Set(S.map(s => s.stage))]; }
    const name = { java: "Java", cpp: "C++", python: "Python" }[lang];
    const host = document.createElement("div");
    box.replaceChildren(host);
    box.dataset.shown = lang || "";
    StepLab.mount(host, {
      stages: fnStages.map(id => ({ id, label: id === "main" ? (lang === "python" ? "Main program" : "main()") : id === "end" ? "End" : id === "other" ? "Other functions" : id })),
      legend: [["on", "Line running now / current function"], ["p", "Variable that just changed"]],
      tip: name ? `This is a recording of the ${name} version running with the sample input above. Pick another language tab to replay that version.` : "This is a recording of the real program running with the sample input above.",
      speed: 1100,
      build: () => S
    });
  }
  document.querySelectorAll(".sol-anim").forEach(box => {
    const btn = box.querySelector("button");
    btn.addEventListener("click", async () => {
      btn.disabled = true; btn.textContent = "Loading the recording…";
      try { await load(box); }
      catch (e) { btn.disabled = false; btn.textContent = "Could not load the recording. Try again"; }
    });
  });
  // When the language changes, reload any replay that is already open.
  document.addEventListener("dsa-langchange", () => {
    document.querySelectorAll(".sol-anim[data-shown]").forEach(box => {
      if (langOf(box) !== (box.dataset.shown || null)) load(box).catch(() => {});
    });
  });
})();
