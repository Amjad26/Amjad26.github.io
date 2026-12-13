/* COAL simulators on the lab pages: an 8086 stepper for MASM programs, the trainer kit (listing, registers, 7-segment and dot matrix),
   an 8051 board with LEDs and switches, a DEBUG / serial-monitor console, and the trainer's keypad. Uses x86.js, x86tools.js and i8051.js. */
(function () {
  "use strict";
  const H = X86.hex, esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const RN = ["AX", "BX", "CX", "DX", "SI", "DI", "BP", "SP"], RI = { AX: 0, CX: 1, DX: 2, BX: 3, SP: 4, BP: 5, SI: 6, DI: 7 };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function snap(c) { return { r: Array.from(c.r), s: Array.from(c.s), ip: c.ip, f: Object.assign({}, c.f) }; }
  function regsHTML(c, prev, segs = true) {
    let h = '<div class="sim-regs">';
    for (const n of RN) {
      const v = c.r[RI[n]], ch = prev && prev.r[RI[n]] !== v;
      h += `<div class="sr ${ch ? "chg" : ""}"><b>${n}</b><span>${/^[ABCD]X$/.test(n) ? `<i>${H(v >> 8, 2)}</i><i>${H(v & 255, 2)}</i>` : H(v, 4)}</span></div>`;
    }
    if (segs) ["CS", "DS", "SS", "ES"].forEach((n, i) => { const k = { CS: 1, DS: 3, SS: 2, ES: 0 }[n], v = c.s[k], ch = prev && prev.s[k] !== v; h += `<div class="sr seg ${ch ? "chg" : ""}"><b>${n}</b><span>${H(v, 4)}</span></div>`; });
    h += `<div class="sr ip ${prev && prev.ip !== c.ip ? "chg" : ""}"><b>IP</b><span>${H(c.ip, 4)}</span></div></div>`;
    h += '<div class="sim-flags">' + [["CF", "cf", "carry"], ["ZF", "zf", "zero"], ["SF", "sf", "sign"], ["OF", "of", "overflow"], ["PF", "pf", "parity"], ["AF", "af", "aux carry"], ["DF", "df", "direction"], ["IF", "if", "interrupts"]]
      .map(([n, k, t]) => `<span class="fl ${c.f[k] ? "on" : ""} ${prev && prev.f[k] !== c.f[k] ? "chg" : ""}" title="${t}">${n}=${c.f[k]}</span>`).join("") + "</div>";
    return h;
  }
  // a short English description of what one instruction did
  function describe(d, before, c, out) {
    const t = X86.insText(d).replace("\t", " ");
    const ch = [];
    RN.forEach(n => { const a = before.r[RI[n]], b = c.r[RI[n]]; if (a !== b) ch.push(`${n} ${H(a, 4)} → <b>${H(b, 4)}</b>`); });
    ["ES", "CS", "SS", "DS"].forEach((n, i) => { if (before.s[i] !== c.s[i]) ch.push(`${n} → <b>${H(c.s[i], 4)}</b>`); });
    let what = "";
    if (d.mn === "int" && d.ops[0].v === 0x21) {
      const ah = before.r[0] >> 8;
      what = { 1: "DOS 01h: read a key (echoed) into AL", 2: `DOS 02h: print the character in DL (${JSON.stringify(String.fromCharCode(before.r[2] & 255))})`, 9: "DOS 09h: print the string at DS:DX up to $", 0x4C: "DOS 4Ch: end the program" }[ah] || `DOS function ${H(ah, 2)}h`;
    } else if (d.mn === "push") what = `push a word: SP ${H(before.r[4], 4)} → ${H(c.r[4], 4)}`;
    else if (d.mn === "pop") what = "pop the word at SS:SP";
    else if (d.mn === "loop") what = c.ip < before.ip ? `CX is now ${c.r[1]}: jump back` : "CX reached 0: fall through";
    else if (/^j/.test(d.mn) && d.mn !== "jmp") what = c.ip === ((before.ip + d.len) & 0xFFFF) ? "condition false: no jump" : "condition true: jump";
    const fl = ["cf", "zf", "sf", "of"].filter(k => before.f[k] !== c.f[k]).map(k => `${k.toUpperCase()}=${c.f[k]}`);
    if (fl.length) ch.push("flags " + fl.join(" "));
    return `<code>${esc(t)}</code>${what ? " · " + what : ""}${ch.length ? " · " + ch.join(", ") : ""}${out ? ` · prints ${esc(JSON.stringify(out))}` : ""}`;
  }
  function memRow(c, seg, off, n, names, hot) {
    let h = "";
    for (let i = 0; i < n; i++) { const a = (off + i) & 0xFFFF, b = c.rb(seg, a); h += `<span class="mb ${hot && hot.has(a) ? "chg" : ""}" title="${H(seg, 4)}:${H(a, 4)}${names && names[a] ? " " + names[a] : ""}">${H(b, 2)}</span>`; }
    return h;
  }

  // ---------------- 8086 + DOS simulator for MASM programs ----------------
  function Sim86(host, src, cfg) {
    host.innerHTML = `<div class="sim86">
      <div class="sim-bar"><button class="btn small" data-a="step">Step</button><button class="btn small ghost" data-a="back">Back</button><button class="btn small ghost" data-a="run">Run</button>
      <button class="btn small ghost" data-a="end">Run to end</button><button class="btn small ghost" data-a="reset">Reset</button><button class="btn small ghost" data-a="edit">Edit code</button>
      <label class="sim-in">Keyboard input <input type="text" spellcheck="false" autocomplete="off"></label></div>
      <p class="sim-err" hidden></p>
      <div class="sim-grid"><div class="sim-src"></div><div class="sim-side"><div class="sim-r"></div><p class="sim-h">Stack (SS:SP and up)</p><div class="sim-stack"></div><p class="sim-h">Data segment</p><div class="sim-data"></div></div></div>
      <p class="sim-msg" aria-live="polite"></p>
      <div class="dosbox"><p class="dosbox-t">Screen</p><pre class="sim-scr" tabindex="0"></pre></div></div>`;
    const $ = s => host.querySelector(s);
    const inp = $(".sim-in input"); inp.value = (cfg.input || "").replace(/\n/g, "↵");
    let P, lineOf, steps = 0, prevSnap = null, timer = null, editing = false, lastMsg = "";
    const srcBox = $(".sim-src");
    function typed() { return inp.value.replace(/↵/g, "\n"); }
    function load(code) {
      src = code; P = X86.loadProgram(src, { input: typed() });
      const err = $(".sim-err");
      if (P.errors.length) { err.hidden = false; err.innerHTML = P.errors.map(e => `Line ${e.line}: ${esc(e.message)}`).join("<br>"); }
      else err.hidden = true;
      lineOf = {}; P.asm.items.forEach(it => { if (it.seg === "code" && it.kind === "ins") lineOf[it.addr] = it.line; });
      steps = 0; prevSnap = null; lastMsg = "Press <b>Step</b> to run the first instruction (highlighted).";
      paint();
    }
    function paint() {
      const c = P.cpu, cur = lineOf[c.ip];
      if (!editing) srcBox.innerHTML = '<pre class="sim-code">' + src.replace(/\n$/, "").split("\n").map((l, i) => `<span class="ln ${i + 1 === cur && !c.halted ? "on" : ""}"><i>${i + 1}</i>${esc(l) || " "}</span>`).join("") + "</pre>";
      const on = srcBox.querySelector(".ln.on"); if (on && !editing) { const top = on.offsetTop - srcBox.clientHeight / 2; srcBox.scrollTop = Math.max(0, top); }
      $(".sim-r").innerHTML = regsHTML(c, prevSnap);
      let st = ""; for (let i = 0; i < 6; i++) { const a = (c.r[4] + 2 * i) & 0xFFFF; if (a >= 0x100 && c.r[4] <= 0x100) break; st += `<div class="stk ${i === 0 ? "top" : ""}"><span>${H(c.s[2], 4)}:${H(a, 4)}</span><b>${H(c.rw(c.s[2], a), 4)}</b>${i === 0 ? "<i>← SP</i>" : ""}</div>`; }
      $(".sim-stack").innerHTML = st || '<p class="dim">empty (SP = 0100)</p>';
      const names = {}; Object.entries(P.asm.symbols).forEach(([k, v]) => { if (v.seg === "data") names[v.addr] = k; });
      const n = Math.min(64, Math.max(16, Math.ceil(P.asm.dataSize / 16) * 16));
      let dh = ""; for (let o = 0; o < n; o += 16) dh += `<div class="drow"><span>${H(o, 4)}</span>${memRow(c, c.dataSeg, o, 16, names)}</div>`;
      $(".sim-data").innerHTML = P.asm.hasData ? dh + `<p class="dim">${Object.entries(names).slice(0, 8).map(([a, k]) => `${esc(k)} @ ${H(+a, 4)}`).join(" · ")}</p>` : '<p class="dim">no .data segment</p>';
      $(".sim-scr").innerHTML = esc(X86T.screen(c.out)) + (c.waitingInput ? '<span class="cur">_</span>' : "");
      let status = c.halted ? (c.exitCode !== null ? `<b>Program ended</b> (INT 21h, 4Ch) after ${steps} instructions.` : "Stopped.") : c.waitingInput ? "Waiting for a key: type in the screen below or in <b>Keyboard input</b>." : "";
      $(".sim-msg").innerHTML = (lastMsg ? lastMsg + "<br>" : "") + status;
    }
    function step() {
      const c = P.cpu; if (c.halted || P.errors.length) return false;
      if (c.waitingInput) { if (!c.input.length) return false; c.waitingInput = false; }
      const before = snap(c), d = X86.decode((s, o) => c.rb(s, o), c.s[1], c.ip), o0 = c.out.length;
      c.step();
      if (c.waitingInput) { lastMsg = "INT 21h function 01h is waiting for a key."; prevSnap = before; paint(); return false; }
      steps++; prevSnap = before; lastMsg = describe(d, before, c, c.out.slice(o0));
      return true;
    }
    function stop() { clearInterval(timer); timer = null; $('[data-a="run"]').textContent = "Run"; }
    host.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      const act = a.dataset.a;
      if (act === "step") { stop(); step(); paint(); }
      if (act === "back") { stop(); const n = Math.max(0, steps - 1); load(src); for (let i = 0; i < n; i++) step(); paint(); }
      if (act === "reset") { stop(); load(src); }
      if (act === "run") { if (timer) return stop(); a.textContent = "Pause"; timer = setInterval(() => { if (!step()) stop(); paint(); }, reduce ? 400 : 160); }
      if (act === "end") { stop(); let k = 0; while (k++ < 200000 && step()); paint(); }
      if (act === "edit") {
        stop();
        if (!editing) { editing = true; srcBox.innerHTML = `<textarea class="sim-edit" spellcheck="false">${esc(src)}</textarea>`; a.textContent = "Assemble"; }
        else { editing = false; a.textContent = "Edit code"; load(srcBox.querySelector("textarea").value); }
      }
    });
    inp.addEventListener("change", () => { stop(); load(src); lastMsg = "Input changed: the program starts again with the new keys."; paint(); });
    $(".sim-scr").addEventListener("keydown", e => {
      const c = P.cpu; if (!c.waitingInput) return;
      let code = null; if (e.key === "Enter") code = 13; else if (e.key.length === 1) code = e.key.charCodeAt(0);
      if (code === null) return; e.preventDefault();
      c.input.push(code); inp.value += code === 13 ? "↵" : e.key;
      step(); paint();
    });
    load(src);
  }

  // ---------------- trainer kit simulator ----------------
  function KitSim(host, cfg) {
    const show = cfg.show;
    host.innerHTML = `<div class="kitsim">
      <div class="sim-bar"><button class="btn small" data-a="stp">STP (step)</button><button class="btn small ghost" data-a="go">GO (run)</button><button class="btn small ghost" data-a="res">RES (reset)</button>
      ${show ? '<label class="sim-in">Speed <select data-a="speed"><option value="1">real time</option><option value="0.1">10× slower</option><option value="0.01">100× slower</option></select></label>' : ""}<span class="kit-time"></span></div>
      <div class="sim-grid"><div class="kit-lst"></div><div class="sim-side"><div class="sim-r"></div>${show ? '<div class="kit-disp"></div>' : ""}<p class="sim-h">Memory</p><div class="kit-mem"></div></div></div>
      <p class="sim-msg" aria-live="polite"></p></div>`;
    const $ = s => host.querySelector(s);
    let K, asm, rowOf, prevSnap, raf = null, speed = 1, acc, lastC, M, steps;
    const memAddrs = Object.keys(cfg.mem || {}).map(Number);
    function reset() {
      stop(); K = new X86T.Kit();
      Object.entries(cfg.mem || {}).forEach(([a, b]) => b.forEach((v, i) => K.cpu.wb(0, +a + i, v)));
      asm = K.load(cfg.lines); rowOf = {}; asm.items.forEach((it, i) => { if (it.kind === "ins") rowOf[it.addr] = i; });
      prevSnap = null; steps = 0; acc = new Float64Array(64 * 2); lastC = 0; M = K.matrix();
      K.cpu.onPort = (p, v) => { K.port(p, v); flushLeds(); };
      $(".kit-lst").innerHTML = '<table class="ans lst"><thead><tr><th>Address</th><th>Code</th><th>Instruction</th></tr></thead><tbody>' + asm.items.map((it, i) =>
        `<tr data-i="${i}"><td class="mono">0000:${H(it.addr, 4)}</td><td class="mono b">${it.bytes.map(b => H(b, 2)).join(" ")}</td><td class="mono">${esc(cfg.lines[it.line - 1].split(";")[0].trim())}</td></tr>`).join("") + "</tbody></table>";
      paint("Press <b>STP</b> to execute the highlighted instruction, or <b>GO</b> to run the program.");
      if (show) drawDisplay(true);
    }
    function flushLeds() {
      const dc = K.cycles - lastC; if (dc > 0) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = M[r][c]; if (v & 1) acc[(r * 8 + c) * 2] += dc; if (v & 2) acc[(r * 8 + c) * 2 + 1] += dc; }
      lastC = K.cycles; M = K.matrix();
    }
    function drawDisplay(still) {
      const box = $(".kit-disp"); if (!box) return;
      if (show === "seven") {
        const v = K.seven, D = ["M14 6h32", "M50 10v32", "M50 50v32", "M14 86h32", "M10 50v32", "M10 10v32", "M14 46h32"];
        box.innerHTML = `<svg class="seven big" viewBox="0 0 64 96">${D.map((d, i) => `<path d="${d}" class="sv7 ${(v >> i) & 1 ? "" : "on"}"/>`).join("")}<circle cx="58" cy="88" r="3" class="sv7d ${(v >> 7) & 1 ? "" : "on"}"/></svg><p class="dim">port 19h = ${H(v, 2)}</p>`;
      } else {
        flushLeds();
        const tot = Math.max(1, K.cycles - (box._c0 || 0)); let s = "";
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
          let red, gr;
          if (still) { red = M[r][c] & 1; gr = (M[r][c] >> 1) & 1; }
          else { red = Math.min(1, acc[(r * 8 + c) * 2] / tot * 6); gr = Math.min(1, acc[(r * 8 + c) * 2 + 1] / tot * 6); }
          const col = red > .05 && gr > .05 ? `rgba(255,190,40,${Math.max(red, gr)})` : red > .05 ? `rgba(255,70,60,${red})` : gr > .05 ? `rgba(70,220,90,${gr})` : "";
          s += `<circle cx="${10 + c * 14}" cy="${10 + r * 14}" r="5.2" class="mx" ${col ? `style="fill:${col}"` : ""}/>`;
        }
        acc.fill(0); box._c0 = K.cycles;
        box.innerHTML = `<svg class="matrix big" viewBox="0 0 118 118">${s}</svg><p class="dim">columns ${H(K.ppi[0x1C], 2)} · red rows ${H(K.ppi[0x18], 2)} · green rows ${H(K.ppi[0x1A], 2)}</p>`;
      }
    }
    function paint(msg) {
      const c = K.cpu, i = rowOf[c.ip];
      host.querySelectorAll(".kit-lst tr.on").forEach(r => r.classList.remove("on"));
      const row = host.querySelector(`.kit-lst tr[data-i="${i}"]`); if (row && !c.halted) row.classList.add("on");
      $(".sim-r").innerHTML = regsHTML(c, prevSnap);
      const addrs = memAddrs.length ? memAddrs : [0x1000];
      $(".kit-mem").innerHTML = addrs.map(a => `<div class="drow"><span>${H(a, 4)}</span>${memRow(c, 0, a, 8)}</div>`).join("");
      $(".kit-time").textContent = !K.cycles ? "" : K.cycles < 50000 ? `${K.cycles} clock cycles (${(K.cycles / K.hz * 1e6).toFixed(1)} µs)` : `${(K.cycles / K.hz * 1000).toFixed(1)} ms simulated`;
      if (msg !== undefined) $(".sim-msg").innerHTML = msg;
    }
    function stp() {
      const c = K.cpu; if (c.halted) { paint("The program has reached INT 3 and returned to the monitor. Press RES to start again."); return; }
      const before = snap(c), d = X86.decode((s, o) => c.rb(s, o), c.s[1], c.ip);
      K.step(); steps++; prevSnap = before;
      paint(describe(d, before, c, "") + (c.halted ? "<br><b>INT 3</b>: back to the monitor." : ""));
      if (show) drawDisplay(true);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; const b = host.querySelector('[data-a="go"]'); if (b) b.textContent = "GO (run)"; }
    function go() {
      if (raf) return stop();
      if (K.cpu.halted) reset();
      host.querySelector('[data-a="go"]').textContent = "MON (stop)";
      let t0 = performance.now();
      if (!show) { let k = 0; while (k++ < 500000 && K.step()); prevSnap = null; paint(K.cpu.halted ? "Ran to INT 3: the registers show the result." : "Stopped after 500,000 instructions."); stop(); return; }
      const frame = now => {
        const dt = Math.min(50, now - t0); t0 = now;
        const target = K.cycles + dt / 1000 * K.hz * speed; let k = 0;
        while (K.cycles < target && k++ < 400000) { if (!K.step()) break; }
        drawDisplay(false); prevSnap = null; paint(K.cpu.halted ? "Ran to INT 3." : "Running… press MON to stop.");
        if (K.cpu.halted) { drawDisplay(true); stop(); return; }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }
    host.addEventListener("click", e => { const a = e.target.closest("button[data-a]"); if (!a) return; ({ stp: () => { stop(); stp(); }, go, res: reset })[a.dataset.a](); });
    const sp = host.querySelector('select[data-a="speed"]'); if (sp) sp.addEventListener("change", () => speed = +sp.value);
    reset();
  }

  // ---------------- 8051 board ----------------
  function Board51(host, src, cfg) {
    const ports = cfg.ports || [0xA0], names = { 0x80: "P0", 0x90: "P1", 0xA0: "P2", 0xB0: "P3" };
    const sw = cfg.show === "switch";
    host.innerHTML = `<div class="b51">
      <div class="sim-bar"><button class="btn small" data-a="run">Run</button><button class="btn small ghost" data-a="step">Step</button><button class="btn small ghost" data-a="reset">Reset</button>
      <label class="sim-in">Speed <select data-a="speed"><option value="1">real time</option><option value="0.1">10× slower</option><option value="0.001">1000× slower</option></select></label><span class="kit-time"></span></div>
      <div class="b51-ports">${ports.map(p => `<div class="b51-row" data-p="${p}"><b>${names[p]}${p === 0x90 ? " pins" : ""}</b><span class="leds big">${"<i></i>".repeat(8)}</span><code></code></div>`).join("")}
      ${sw ? '<div class="b51-row sw"><b>Switches on P1</b><span class="sws">' + Array.from({ length: 8 }, (_, i) => `<button type="button" class="swb on" data-b="${7 - i}" aria-pressed="true" title="P1.${7 - i}"></button>`).join("") + "</span><code></code></div>" : ""}</div>
      <div class="b51-cpu"></div></div>`;
    const $ = s => host.querySelector(s);
    let C, raf = null, speed = 1, swv = 0xFF;
    const asm = I8051.assemble(src);
    function reset() { stop(); C = new I8051.CPU(); C.load(asm); C.pins[0x90] = swv; paint(); }
    function paint() {
      ports.forEach(p => { const v = p === 0x90 ? C.rd(p) : C.iram[p], row = host.querySelector(`.b51-row[data-p="${p}"]`); row.querySelectorAll("i").forEach((e, i) => e.classList.toggle("on", !!((v >> (7 - i)) & 1))); row.querySelector("code").textContent = H(v, 2) + "h"; });
      if (sw) $(".b51-row.sw code").textContent = H(swv, 2) + "h";
      $(".b51-cpu").innerHTML = `PC=${H(C.pc, 4)} &nbsp; A=${H(C.a, 2)} &nbsp; R3=${H(C.R(3), 2)} R4=${H(C.R(4), 2)} R5=${H(C.R(5), 2)} &nbsp; CY=${C.cy}`;
      $(".kit-time").textContent = `${(C.cycles / 11059.2).toFixed(1)} ms simulated`;
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; $('[data-a="run"]').textContent = "Run"; }
    function run() {
      if (raf) return stop();
      $('[data-a="run"]').textContent = "Pause"; let t0 = performance.now();
      const frame = now => { const dt = Math.min(50, now - t0); t0 = now; try { C.runTo(C.cycles + dt / 1000 * 11059200 * speed, 3e5); } catch (e) { stop(); $(".b51-cpu").textContent = e.message; return; } paint(); raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    }
    host.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.b !== undefined) { const bit = +b.dataset.b; swv ^= 1 << bit; b.classList.toggle("on", !!((swv >> bit) & 1)); b.setAttribute("aria-pressed", String(!!((swv >> bit) & 1))); C.pins[0x90] = swv; if (!raf) { C.runTo(C.cycles + 50); } paint(); return; }
      ({ run, step: () => { stop(); C.step(); paint(); }, reset })[b.dataset.a] && ({ run, step: () => { stop(); C.step(); paint(); }, reset })[b.dataset.a]();
    });
    $('select[data-a="speed"]').addEventListener("change", e => speed = +e.target.value);
    reset();
  }

  // ---------------- DEBUG / serial monitor console ----------------
  function Console(host, mode) {
    host.innerHTML = `<div class="os-term ${mode === "debug" ? "dbg" : "mon"} con"><p class="os-term-t">${mode === "debug" ? "C:\\LAB&gt; debug" : "Serial monitor (PC mode, simulated)"} <button type="button" class="con-reset">Reset</button></p>
      <pre class="con-out" aria-live="polite"></pre><div class="con-line"><span class="tp"></span><input type="text" spellcheck="false" autocomplete="off" aria-label="Command"></div></div>`;
    const out = host.querySelector(".con-out"), inp = host.querySelector("input"), pr = host.querySelector(".con-line .tp");
    let E, hist = [], hi = 0;
    function reset() { E = mode === "debug" ? new X86T.Debug() : new X86T.Monitor(); out.innerHTML = mode === "debug" ? '<span class="dim">DEBUG (simulated). Type ? for the commands.</span>\n' : '<span class="dim">8086 serial monitor (simulated). Type ? for the commands.</span>\n'; pr.textContent = E.prompt; }
    inp.addEventListener("keydown", e => {
      if (e.key === "ArrowUp") { if (hi > 0) inp.value = hist[--hi]; e.preventDefault(); return; }
      if (e.key === "ArrowDown") { inp.value = hi < hist.length - 1 ? hist[++hi] : (hi = hist.length, ""); e.preventDefault(); return; }
      if (e.key !== "Enter") return;
      const line = inp.value; inp.value = "";
      if (line.trim()) { hist.push(line); } hi = hist.length;
      let o; try { o = E.exec(line); } catch (err) { o = "^ Error"; }
      out.innerHTML += `<span class="tp">${esc(pr.textContent)}</span><span class="tc">${esc(line)}</span>\n` + (o ? esc(o) + "\n" : "");
      if (mode === "debug" && /^\s*q\s*$/i.test(line)) { out.innerHTML += '<span class="dim">(DEBUG would return to DOS here; the console starts again.)</span>\n'; reset(); }
      pr.textContent = E.prompt; out.scrollTop = out.scrollHeight;
    });
    host.querySelector(".con-reset").addEventListener("click", reset);
    host.querySelector(".os-term").addEventListener("click", e => { if (e.target.tagName !== "BUTTON") inp.focus(); });
    reset();
  }

  // ---------------- trainer keypad ----------------
  function KitPad(host) {
    const FN = [["RES", "res"], ["MON", "mon"], ["AD", "ad"], ["DA", "da"], ["REG", "reg"], ["STP", "stp"], ["GO", "go"], ["+", "inc"], ["-", "dec"], [":", "col"]];
    host.innerHTML = `<div class="kp"><div class="kp-lcd" aria-live="polite"><span></span><span></span></div>
      <div class="kp-keys"><div class="kp-fn">${FN.map(([t, k]) => `<button type="button" data-k="${k}">${t}</button>`).join("")}</div>
      <div class="kp-hex">${"0123456789ABCDEF".split("").map(h => `<button type="button" data-k="${h}">${h}</button>`).join("")}</div></div>
      <p class="sim-msg kp-msg"></p></div>`;
    const L = host.querySelectorAll(".kp-lcd span"), msg = host.querySelector(".kp-msg");
    let K, mode, seg, off, field, regPage, dirty;
    const REGP = [["AX", "BX", "CX", "DX"], ["SP", "BP", "SI", "DI"], ["CS", "DS", "SS", "ES"], ["IP", "FL"]];
    const rv = n => { const c = K.cpu; return n === "IP" ? c.ip : n === "FL" ? c.flagsWord() & 0x0FD5 : ["CS", "DS", "SS", "ES"].includes(n) ? c.s[{ ES: 0, CS: 1, SS: 2, DS: 3 }[n]] : c.r[RI[n]]; };
    function lcd(a, b, m) { L[0].textContent = a.padEnd(16).slice(0, 16); L[1].textContent = b.padEnd(16).slice(0, 16); if (m !== undefined) msg.innerHTML = m; }
    function showAddr() { lcd("ADDRESS", `${H(seg, 4)}:${H(off, 4)} ${H(K.cpu.rb(seg, off), 2)}`); }
    function showData() { lcd(`${H(seg, 4)}:${H(off, 4)}`, `DATA  ${H(K.cpu.rb(seg, off), 2)}`); }
    function showReg() { const p = REGP[regPage]; lcd(`${p[0]}=${H(rv(p[0]), 4)} ${p[1]}=${H(rv(p[1]), 4)}`, p[2] ? `${p[2]}=${H(rv(p[2]), 4)} ${p[3]}=${H(rv(p[3]), 4)}` : ""); }
    function reset() { K = new X86T.Kit(); mode = "idle"; seg = 0; off = 0x1000; field = "off"; regPage = 0; dirty = true; lcd("8086 KIT MONITOR", "READY", "Reset. Press <b>AD</b> to choose an address."); }
    function key(k) {
      const c = K.cpu;
      if (k === "res") { const mem = K.cpu.mem; reset(); K.cpu.mem.set(mem); return; }
      if (/^[0-9A-F]$/.test(k)) {
        const d = parseInt(k, 16);
        if (mode === "addr") { if (field === "seg") seg = ((seg << 4) | d) & 0xFFFF; else off = ((off << 4) | d) & 0xFFFF; dirty = true; showAddr(); return; }
        if (mode === "data") { c.wb(seg, off, ((c.rb(seg, off) << 4) | d) & 0xFF); showData(); return; }
        return;
      }
      if (k === "ad") { mode = "addr"; field = "seg"; seg = 0; showAddr(); msg.innerHTML = "Type the segment, press <b>:</b>, then type the offset."; return; }
      if (k === "col") { mode = "addr"; field = "off"; off = 0; showAddr(); msg.innerHTML = "Type the offset."; return; }
      if (k === "da") { mode = "data"; showData(); msg.innerHTML = "Type a byte; <b>+</b> stores it and moves to the next address."; return; }
      if (k === "inc" || k === "dec") {
        if (mode === "reg") { regPage = (regPage + (k === "inc" ? 1 : REGP.length - 1)) % REGP.length; showReg(); return; }
        off = (off + (k === "inc" ? 1 : -1)) & 0xFFFF; dirty = true; if (mode !== "data") mode = "data"; showData(); return;
      }
      if (k === "reg") { mode = "reg"; regPage = 0; showReg(); msg.innerHTML = "<b>+</b> and <b>-</b> show the other registers."; return; }
      if (k === "stp" || k === "go") {
        if (dirty && mode !== "reg") { c.s[1] = seg; c.ip = off; } dirty = false;
        c.halted = false; c.stoppedAtInt3 = false;
        if (k === "stp") {
          const d = X86.decode((s, o) => c.rb(s, o), c.s[1], c.ip), before = snap(c); K.step();
          mode = "idle"; lcd(`STEP ${H(c.s[1], 4)}:${H(c.ip, 4)}`, `AX=${H(c.r[0], 4)} BX=${H(c.r[3], 4)}`, "Executed " + describe(d, before, c, ""));
        } else {
          let n = 0; while (n++ < 200000 && K.step()); mode = "idle";
          lcd(c.stoppedAtInt3 ? "BREAK (INT 3)" : "STOPPED", `AX=${H(c.r[0], 4)} BX=${H(c.r[3], 4)}`, c.stoppedAtInt3 ? "The program reached INT 3 and returned to the monitor." : "Stopped after 200,000 instructions (no INT 3 found).");
        }
        off = c.ip; seg = c.s[1];
        return;
      }
      if (k === "mon") { mode = "idle"; lcd("8086 KIT MONITOR", "READY", "Back in the monitor."); }
    }
    host.addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (b) key(b.dataset.k); });
    host.tabIndex = 0;
    host.addEventListener("keydown", e => {
      const m = { "+": "inc", "-": "dec", ":": "col", Enter: "stp" }[e.key] || (/^[0-9a-f]$/i.test(e.key) ? e.key.toUpperCase() : null);
      if (m) { e.preventDefault(); key(m); }
    });
    reset();
  }

  // ---------------- wiring ----------------
  function mountOnClick(box, fn) {
    const btn = box.querySelector("button");
    btn.addEventListener("click", () => { const host = el("div", "sim-host"); box.replaceChildren(host); fn(host); });
  }
  document.querySelectorAll(".asm-run").forEach(box => mountOnClick(box, host => {
    const cfg = JSON.parse(box.dataset.cfg), code = box.parentElement.querySelector(".codeblock pre code").textContent;
    Sim86(host, code, cfg);
  }));
  document.querySelectorAll(".kit-run").forEach(box => mountOnClick(box, host => KitSim(host, JSON.parse(box.dataset.cfg))));
  document.querySelectorAll(".b51-run").forEach(box => mountOnClick(box, host => {
    const cfg = JSON.parse(box.dataset.cfg), code = box.parentElement.querySelector(".codeblock pre code").textContent;
    Board51(host, code, cfg);
  }));
  document.querySelectorAll(".dbgcon").forEach(h => Console(h, h.dataset.mode));
  document.querySelectorAll(".kitpad").forEach(h => KitPad(h));
  window.COALSIM = { Sim86, KitSim, Board51, Console, KitPad };
})();
