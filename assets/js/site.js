/* Shared behaviour for every page: table of contents, code blocks, in-browser Python. */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  window.$ = $;
  window.$$ = $$;

  /* ---------- Light / dark theme ---------- */
  const tbtn = $("#themeToggle");
  function setThemeLabel() {
    if (!tbtn) return;
    const dark = document.documentElement.dataset.theme !== "light";
    tbtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    tbtn.title = dark ? "Light theme" : "Dark theme";
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = dark ? "#15202c" : "#f3f5f7";
  }
  if (tbtn) tbtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    setThemeLabel();
    document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  });
  setThemeLabel();

  /* ---------- Table of contents highlight ---------- */
  const tocLinks = $$(".toc a");
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map(tocLinks.map(a => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          tocLinks.forEach(a => a.classList.remove("active"));
          const a = map.get(e.target.id);
          if (a) a.classList.add("active");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Python in the browser (Pyodide, loaded on first run) ---------- */
  const PYODIDE_URL = window.PYODIDE_URL || "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  let pyReady = null;

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src));
      document.head.appendChild(s);
    });
  }

  function getPython(log) {
    if (!pyReady) {
      pyReady = (async () => {
        log("Loading Python for the first time. This takes a few seconds…", "sys");
        await loadScript(PYODIDE_URL + "pyodide.js");
        const py = await window.loadPyodide({ indexURL: PYODIDE_URL });
        py.runPython([
          "import builtins, js",
          "def _web_input(prompt=''):",
          "    v = js.window.prompt(str(prompt))",
          "    v = '' if v is None else str(v)",
          "    print(str(prompt) + v)",
          "    return v",
          "builtins.input = _web_input",
        ].join("\n"));
        return py;
      })();
      pyReady.catch(() => { pyReady = null; });
    }
    return pyReady;
  }

  async function runPython(code, packages, log) {
    const py = await getPython(log);
    if (packages && packages.length) {
      log("Installing " + packages.join(", ") + "…", "sys");
      await py.loadPackage(packages);
    }
    py.setStdout({ batched: s => log(s) });
    py.setStderr({ batched: s => log(s, "err") });
    await py.runPythonAsync("import random\n" + "__name__ = '__main__'\n");
    await py.runPythonAsync(code);
  }

  /* ---------- Code blocks ---------- */
  function setupCodeblock(block) {
    const code = $("pre code", block);
    if (!code) return;
    const source = code.textContent.replace(/\n$/, "");
    const bar = document.createElement("div");
    bar.className = "codebar";
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = block.dataset.name || "Python";
    bar.appendChild(name);

    const runnable = block.dataset.run === "python";
    let editor = null, out = null;

    if (runnable) {
      editor = document.createElement("textarea");
      editor.className = "editor";
      editor.spellcheck = false;
      editor.setAttribute("aria-label", "Edit code");
      editor.value = source;
      editor.addEventListener("keydown", e => {
        if (e.key === "Tab") {
          e.preventDefault();
          const s = editor.selectionStart;
          editor.setRangeText("    ", s, editor.selectionEnd, "end");
        }
      });
      block.insertBefore(editor, $("pre", block).nextSibling);

      out = document.createElement("pre");
      out.className = "runout";
      out.setAttribute("aria-live", "polite");
      block.appendChild(out);

      const edit = button("Edit", () => {
        const on = block.classList.toggle("editing");
        edit.textContent = on ? "View" : "Edit";
        if (!on) { code.textContent = editor.value; if (window.Prism) Prism.highlightElement(code); }
        else editor.focus();
      });
      const reset = button("Reset", () => {
        editor.value = source; code.textContent = source;
        if (window.Prism) Prism.highlightElement(code);
        out.textContent = ""; out.classList.remove("show");
      });
      const run = button("Run", async () => {
        run.disabled = true;
        out.textContent = ""; out.classList.add("show");
        const log = (s, cls) => {
          const line = document.createElement("span");
          if (cls) line.className = cls;
          line.textContent = s + "\n";
          out.appendChild(line);
          out.scrollTop = out.scrollHeight;
        };
        const pkgs = (block.dataset.packages || "").split(",").map(s => s.trim()).filter(Boolean);
        try {
          await runPython(block.classList.contains("editing") ? editor.value : editor.value, pkgs, log);
          if (!out.textContent.trim()) log("(finished with no output)", "sys");
        } catch (err) {
          const msg = String(err && err.message || err);
          if (/Could not load/.test(msg)) log("Python could not load. Check your internet connection and try again.", "err");
          else log(msg.split("\n").filter(l => !/^\s*File "\/lib\/python/.test(l)).join("\n"), "err");
        } finally { run.disabled = false; }
      }, true);
      bar.append(edit, reset);
      bar.appendChild(run);
    }

    const copy = button("Copy", async () => {
      const text = editor ? editor.value : source;
      try { await navigator.clipboard.writeText(text); copy.textContent = "Copied"; }
      catch { copy.textContent = "Select and copy"; }
      setTimeout(() => (copy.textContent = "Copy"), 1600);
    });
    bar.insertBefore(copy, bar.children[1] || null);
    block.insertBefore(bar, block.firstChild);
  }

  function button(label, fn, primary) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = primary ? "btn small" : "btn ghost small";
    b.textContent = label;
    b.addEventListener("click", fn);
    return b;
  }

  $$(".codeblock").forEach(setupCodeblock);

  /* ---------- Small helpers shared by lab tools ---------- */
  window.Lab = {
    mod: (a, n) => ((a % n) + n) % n,
    modBig: (a, n) => ((a % n) + n) % n,
    powMod(base, exp, m) {
      base = BigInt(base); exp = BigInt(exp); m = BigInt(m);
      if (m === 1n) return 0n;
      let r = 1n; base %= m;
      while (exp > 0n) { if (exp & 1n) r = (r * base) % m; exp >>= 1n; base = (base * base) % m; }
      return r;
    },
    esc: s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    download(blob, name) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
    seg(container, onChange) {
      const btns = $$("button", container);
      btns.forEach(b => b.addEventListener("click", () => {
        btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        onChange(b.dataset.value);
      }));
      const cur = btns.find(b => b.getAttribute("aria-pressed") === "true") || btns[0];
      return cur && cur.dataset.value;
    },
    /* Seeded PRNG (mulberry32) so a numeric key always gives the same sequence */
    rng(seed) {
      let a = (seed >>> 0) || 1;
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    freq(text) {
      const f = new Array(26).fill(0);
      for (const ch of text.toUpperCase()) { const i = ch.charCodeAt(0) - 65; if (i >= 0 && i < 26) f[i]++; }
      return f;
    },
    /* Bar chart of letter frequencies into a container */
    freqChart(el, counts, color) {
      const max = Math.max(1, ...counts);
      el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(26,1fr);gap:3px;align-items:end;height:110px">' +
        counts.map((c, i) => `<div title="${String.fromCharCode(65 + i)}: ${c}" style="height:${(c / max) * 100}%;min-height:2px;background:${color};border-radius:2px 2px 0 0"></div>`).join("") +
        '</div><div style="display:grid;grid-template-columns:repeat(26,1fr);gap:3px;font-family:var(--mono);font-size:.7rem;color:var(--paper-dim);text-align:center;margin-top:4px">' +
        counts.map((_, i) => `<span>${String.fromCharCode(65 + i)}</span>`).join("") + "</div>";
    },
    entropy(text) {
      const f = this.freq(text); const n = f.reduce((a, b) => a + b, 0);
      if (!n) return 0;
      return -f.filter(Boolean).reduce((s, c) => s + (c / n) * Math.log2(c / n), 0);
    },
  };
})();
