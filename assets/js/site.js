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

  const PY_FIG_SETUP = [
    "import matplotlib",
    "matplotlib.use('Agg')",
    "import matplotlib.pyplot as plt, io, base64, js",
    "def _web_show(*args, **kwargs):",
    "    for n in plt.get_fignums():",
    "        f = plt.figure(n)",
    "        b = io.BytesIO()",
    "        f.savefig(b, format='png', dpi=110, bbox_inches='tight')",
    "        js.window.__pyShowFigure(base64.b64encode(b.getvalue()).decode())",
    "    plt.close('all')",
    "plt.show = _web_show",
  ].join("\n");

  function listFiles(py) {
    const out = {};
    try {
      for (const name of py.FS.readdir(".")) {
        if (name === "." || name === "..") continue;
        const st = py.FS.stat(name);
        if (py.FS.isFile(st.mode)) out[name] = st.mtime.getTime ? st.mtime.getTime() : +st.mtime;
      }
    } catch (e) {}
    return out;
  }

  async function runPython(code, packages, log, opts = {}) {
    const py = await getPython(log);
    // Packages: those named on the block plus anything the code imports (numpy, matplotlib, cv2, cryptography…)
    const msg = m => { if (/^Loading|^Loaded/.test(m)) return; log(m, "sys"); };
    if (packages && packages.length) { log("Installing " + packages.join(", ") + "…", "sys"); await py.loadPackage(packages, { messageCallback: msg }); }
    const before = py.loadedPackages ? Object.keys(py.loadedPackages).length : 0;
    await py.loadPackagesFromImports(code, { messageCallback: msg });
    if (py.loadedPackages && Object.keys(py.loadedPackages).length > before) log("Libraries ready.", "sys");
    // Input files the lab expects (sample image, voice file…)
    for (const f of opts.files || []) {
      try { py.FS.stat(f.name); continue; } catch (e) {}
      log("Loading sample file " + f.name + "…", "sys");
      const r = await fetch(f.url);
      if (!r.ok) throw new Error("Could not load " + f.url);
      py.FS.writeFile(f.name, new Uint8Array(await r.arrayBuffer()));
    }
    // The reader's own file (picture or recording), chosen with "Use my own file"
    if (opts.upload) {
      const { name, data, label } = opts.upload;
      if (data) { py.FS.writeFile(name, data); log("Using your file " + label + " as " + name, "sys"); }
      else { try { py.FS.unlink(name); } catch (e) {} }
    }
    if (/matplotlib|pyplot|plt\./.test(code)) {
      await py.loadPackage("matplotlib", { messageCallback: msg });
      await py.runPythonAsync(PY_FIG_SETUP);
      if (!/import matplotlib|from matplotlib/.test(code)) await py.runPythonAsync("import matplotlib.pyplot as plt");
    }
    py.setStdout({ batched: s => log(s) });
    py.setStderr({ batched: s => log(s, "err") });
    const filesBefore = listFiles(py);
    await py.runPythonAsync("__name__ = '__main__'\n");
    await py.runPythonAsync(code);
    if (/matplotlib|pyplot|plt\./.test(code)) await py.runPythonAsync("plt.show()");
    // Show images and sounds the program wrote
    const after = listFiles(py);
    for (const [name, t] of Object.entries(after)) {
      if (filesBefore[name] === t) continue;
      const ext = name.split(".").pop().toLowerCase();
      const data = py.FS.readFile(name);
      if (["png", "jpg", "jpeg", "bmp", "gif", "webp"].includes(ext) && opts.onImage) opts.onImage(name, new Blob([data], { type: ext === "jpg" ? "image/jpeg" : "image/" + ext }));
      else if (ext === "wav" && opts.onAudio) opts.onAudio(name, new Blob([data], { type: "audio/wav" }));
      else if (opts.onFile) opts.onFile(name, data.length);
    }
  }

  /* ---------- Reader's own files ---------- */
  // Pictures become PNG (longest side at most 1024 px); any audio the browser can play becomes 16-bit WAV (first 20 s).
  async function toPNG(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    return { data: new Uint8Array(await blob.arrayBuffer()), info: `${c.width}×${c.height}` };
  }
  async function toWAV(file) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    let ctx; try { ctx = new Ctx({ sampleRate: 22050 }); } catch (e) { ctx = new Ctx(); }
    const buf = await ctx.decodeAudioData(await file.arrayBuffer());
    ctx.close && ctx.close();
    const rate = buf.sampleRate, n = Math.min(buf.length, rate * 20), ch = buf.numberOfChannels;
    const out = new DataView(new ArrayBuffer(44 + n * 2));
    const str = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
    str(0, "RIFF"); out.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt ");
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
    str(36, "data"); out.setUint32(40, n * 2, true);
    const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
    for (let i = 0; i < n; i++) {
      let v = 0; for (const d of chans) v += d[i]; v /= ch;
      out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true);
    }
    return { data: new Uint8Array(out.buffer), info: `${(n / rate).toFixed(1)} s, ${rate} Hz mono` };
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
        const files = (block.dataset.files || "").split(",").map(s => s.trim()).filter(Boolean).map(s => { const [name, url] = s.split("="); return { name, url }; });
        const addMedia = (el, label) => {
          const wrap = document.createElement("figure"); wrap.className = "runfig";
          wrap.appendChild(el);
          if (label) { const c = document.createElement("figcaption"); c.textContent = label; wrap.appendChild(c); }
          out.appendChild(wrap); out.scrollTop = out.scrollHeight;
        };
        window.__pyShowFigure = b64 => { const img = new Image(); img.src = "data:image/png;base64," + b64; img.alt = "Plot drawn by the program"; addMedia(img, "Plot"); };
        try {
          await runPython(editor.value, pkgs, log, {
            files,
            upload: block.dataset.upload ? Object.assign({ name: block.dataset.upload }, block.__upload || {}) : null,
            onImage: (name, blob) => { const img = new Image(); img.src = URL.createObjectURL(blob); img.alt = name; img.className = "pix"; addMedia(img, "Saved " + name); },
            onAudio: (name, blob) => { const a = document.createElement("audio"); a.controls = true; a.src = URL.createObjectURL(blob); addMedia(a, "Saved " + name); },
            onFile: (name, size) => log(`Saved ${name} (${size.toLocaleString()} bytes)`, "sys"),
          });
          if (!out.textContent.trim()) log("(finished with no output)", "sys");
        } catch (err) {
          const msg = String(err && err.message || err);
          if (/Could not load/.test(msg)) log("Python could not load. Check your internet connection and try again.", "err");
          else log(msg.split("\n").filter(l => !/^\s*File "\/lib\/python/.test(l)).join("\n"), "err");
        } finally { run.disabled = false; }
      }, true);
      bar.append(edit, reset);
      if (block.dataset.upload) {
        const target = block.dataset.upload, isAudio = /\.wav$/i.test(target);
        const input = document.createElement("input");
        input.type = "file"; input.hidden = true;
        input.accept = isAudio ? "audio/*,.wav,.mp3,.m4a,.ogg" : "image/*";
        const chosen = document.createElement("div");
        chosen.className = "upload-note";
        chosen.innerHTML = `<span>No file chosen: the program uses the lab's sample ${isAudio ? "recording" : "picture"}.</span>`;
        const pick = button(isAudio ? "Use my own recording" : "Use my own picture", () => input.click());
        input.addEventListener("change", async () => {
          const f = input.files[0]; if (!f) return;
          chosen.innerHTML = "<span>Reading " + Lab.esc(f.name) + "…</span>";
          try {
            const r = isAudio ? await toWAV(f) : await toPNG(f);
            block.__upload = { data: r.data, label: f.name };
            chosen.innerHTML = `<span>Using <b>${Lab.esc(f.name)}</b> (${r.info}). Press Run.</span>`;
            const clear = button("Remove", () => {
              block.__upload = null; input.value = "";
              chosen.innerHTML = `<span>No file chosen: the program uses the lab's sample ${isAudio ? "recording" : "picture"}.</span>`;
            });
            chosen.appendChild(clear);
          } catch (e) {
            block.__upload = null;
            chosen.innerHTML = `<span class="err">Could not read ${Lab.esc(f.name)}. Try a ${isAudio ? "WAV or MP3 file" : "PNG or JPEG picture"}.</span>`;
          }
        });
        bar.append(pick, input);
        block.__chosen = chosen;
      }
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
    if (block.__chosen) block.insertBefore(block.__chosen, bar.nextSibling);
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

/* Labs menu: opens on hover and keyboard focus (CSS), and on tap/click for touch screens */
(function () {
  document.querySelectorAll(".labsmenu").forEach(m => {
    const btn = m.querySelector(".lm-btn");
    const place = () => m.style.setProperty("--lm-top", Math.round(btn.getBoundingClientRect().bottom + 8) + "px");
    addEventListener("scroll", () => { if (m.classList.contains("open")) place(); }, { passive: true });
    const open = () => { place(); m.classList.add("open"); m.classList.remove("closed"); btn.setAttribute("aria-expanded", "true"); };
    const close = () => { m.classList.remove("open"); m.classList.add("closed"); btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", e => { e.stopPropagation(); m.classList.contains("open") ? close() : open(); });
    m.addEventListener("mouseenter", () => { place(); m.classList.remove("closed"); btn.setAttribute("aria-expanded", "true"); });
    m.addEventListener("mouseleave", () => { if (!m.classList.contains("open")) btn.setAttribute("aria-expanded", "false"); });
    m.addEventListener("focusin", e => { place(); if (!m.contains(e.relatedTarget)) m.classList.remove("closed"); });
    m.addEventListener("focusout", e => { if (!m.contains(e.relatedTarget)) { m.classList.remove("open", "closed"); btn.setAttribute("aria-expanded", "false"); } });
    m.addEventListener("keydown", e => { if (e.key === "Escape") { close(); btn.focus(); } });
    document.addEventListener("click", e => { if (!m.contains(e.target)) { m.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
  });
})();

/* Home pill menu: highlight the section on screen, and lift the bar once the page scrolls */
(function () {
  const nav = document.querySelector(".pnav");
  if (!nav) return;
  const links = [...nav.querySelectorAll(".lk[href^='#']")];
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 30), { passive: true });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach(l => { const t = document.querySelector(l.getAttribute("href")); if (t) io.observe(t); });
})();
