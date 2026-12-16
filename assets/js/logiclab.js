/* Logic circuit simulator for the Digital Logic Design labs.
   <div class="logiclab" data-spec='{"inputs":["A","B"],"outputs":[{"name":"Y","expr":"A & !B"}]}'></div>
   Expressions: NOT ! ~ or postfix ', AND & * ·, OR | +, XOR ^, XNOR ⊙ (or written !(a^b)), constants 0 1.
   Optional: "seg7": ["a","b","c","d","e","f","g"] (output names that drive a 7-segment display), "active": "low",
   "state": [{"name":"Q","init":0,"next":"J&!Q | !K&Q"}] with a Clock button (sequential circuits),
   "buses": [{"label":"Binary in","bits":["B3","B2","B1","B0"]}] (shows the decimal value of a group of signals),
   "table": false (hide the truth table), "labels": {"A":"Switch A"}. */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // ---- expression parser: returns a function(env) -> 0/1 ----
  function compile(src) {
    const toks = [];
    const re = /\s*([A-Za-z_][\w]*|[01]|[!~'&*·|+^()⊙]|⊕)/y;
    let m; re.lastIndex = 0;
    const s = src.replace(/⊕/g, "^").replace(/·/g, "&");
    while (re.lastIndex < s.length) {
      const at = re.lastIndex; m = re.exec(s);
      if (!m) { if (/^\s*$/.test(s.slice(at))) break; throw new Error("Cannot read the expression at: " + s.slice(at)); }
      toks.push(m[1]);
    }
    let i = 0;
    const peek = () => toks[i], next = () => toks[i++];
    function primary() {
      const t = next();
      let v;
      if (t === "(") { v = orE(); if (next() !== ")") throw new Error("Missing )"); }
      else if (t === "!" || t === "~") { const a = primary(); v = e => 1 - a(e); }
      else if (t === "0" || t === "1") { const c = +t; v = () => c; }
      else if (/^[A-Za-z_]/.test(t || "")) v = e => { if (!(t in e)) throw new Error("Unknown signal " + t); return e[t] ? 1 : 0; };
      else throw new Error("Unexpected " + (t || "end of expression"));
      while (peek() === "'") { next(); const a = v; v = e => 1 - a(e); }
      return v;
    }
    function andE() { let a = primary(); while (peek() === "&" || peek() === "*") { next(); const l = a, r = primary(); a = e => l(e) & r(e); } return a; }
    function xorE() { let a = andE(); while (peek() === "^" || peek() === "⊙") { const op = next(); const l = a, r = andE(); a = op === "^" ? e => l(e) ^ r(e) : e => 1 - (l(e) ^ r(e)); } return a; }
    function orE() { let a = xorE(); while (peek() === "|" || peek() === "+") { next(); const l = a, r = xorE(); a = e => l(e) | r(e); } return a; }
    const f = orE();
    if (i < toks.length) throw new Error("Unexpected " + toks[i]);
    return f;
  }
  const SEG = { a: "M14 6h32l-4 6H18z", b: "M48 8l-6 6v20l6 4z", c: "M48 44l-6 4v20l6 6z", d: "M14 76h32l-4-6H18z", e: "M12 44l6 4v20l-6 6z", f: "M12 8l6 6v20l-6 4z", g: "M16 41l4-4h20l4 4-4 4H20z" };
  function seg7(on) {
    return `<svg class="ll-seg" viewBox="0 0 60 82" aria-hidden="true">${"abcdefg".split("").map((k, i) => `<path d="${SEG[k]}" class="${on[i] ? "on" : ""}"/>`).join("")}</svg>`;
  }
  function mount(el) {
    let spec;
    try { spec = JSON.parse(el.dataset.spec); } catch (e) { el.textContent = "Bad circuit description."; return; }
    const ins = spec.inputs || [], states = spec.state || [], outs = (spec.outputs || []).map(o => ({ name: o.name, f: compile(o.expr), expr: o.expr }));
    const nexts = states.map(s => ({ name: s.name, f: compile(s.next), init: s.init ? 1 : 0 }));
    const lab = n => (spec.labels && spec.labels[n]) || n;
    const env = {}; ins.forEach(n => env[n] = (spec.initial && spec.initial[n]) ? 1 : 0); nexts.forEach(s => env[s.name] = s.init);
    const hist = [];
    const evalOuts = e => { const r = {}; outs.forEach(o => { r[o.name] = o.f(e); }); return r; };
    const showTable = spec.table !== false && !states.length && ins.length <= 5;
    el.classList.add("ll-ready");
    el.innerHTML = `<div class="ll-head"><b>${esc(spec.title || "Try the circuit")}</b><span>${states.length ? "Set the inputs, then press Clock" : "Click a switch to change an input"}</span></div>
      <div class="ll-board"><div class="ll-ins"></div><div class="ll-mid">${spec.seg7 ? '<div class="ll-segbox"></div>' : ""}<div class="ll-buses"></div></div><div class="ll-outs"></div></div>
      ${states.length ? '<div class="ll-clock"><button type="button" class="btn ll-clk">Clock ↑</button><button type="button" class="btn ghost ll-rst">Reset</button></div><div class="ll-wave"></div>' : ""}
      ${showTable ? '<div class="ll-tablewrap"></div>' : ""}`;
    const insBox = el.querySelector(".ll-ins"), outsBox = el.querySelector(".ll-outs");
    ins.forEach(n => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "ll-sw"; b.dataset.n = n;
      b.innerHTML = `<span class="ll-knob"></span><span class="ll-nm">${esc(lab(n))}</span><span class="ll-v"></span>`;
      b.onclick = () => { env[n] = 1 - env[n]; render(); };
      insBox.appendChild(b);
    });
    const outEls = {};
    outs.concat(nexts.filter(s => !outs.find(o => o.name === s.name)).map(s => ({ name: s.name, state: true }))).forEach(o => {
      const d = document.createElement("div"); d.className = "ll-led"; d.innerHTML = `<span class="ll-bulb"></span><span class="ll-nm">${esc(lab(o.name))}</span><span class="ll-v"></span>`;
      if (o.expr) d.title = o.name + " = " + o.expr;
      outsBox.appendChild(d); outEls[o.name] = d;
    });
    let rows = [];
    if (showTable) {
      const n = ins.length;
      for (let k = 0; k < (1 << n); k++) { const e = {}; ins.forEach((x, j) => e[x] = (k >> (n - 1 - j)) & 1); rows.push([e, evalOuts(e)]); }
      el.querySelector(".ll-tablewrap").innerHTML = `<table class="ll-table"><caption>Truth table: click a row to set the switches</caption><thead><tr>${ins.map(x => `<th>${esc(x)}</th>`).join("")}<th class="sep"></th>${outs.map(o => `<th>${esc(o.name)}</th>`).join("")}</tr></thead><tbody>${rows.map(([e, o], k) => `<tr data-k="${k}">${ins.map(x => `<td>${e[x]}</td>`).join("")}<td class="sep"></td>${outs.map(q => `<td class="o">${o[q.name]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      el.querySelectorAll(".ll-table tbody tr").forEach(tr => tr.onclick = () => { Object.assign(env, rows[+tr.dataset.k][0]); render(); });
    }
    if (states.length) {
      el.querySelector(".ll-clk").onclick = () => {
        hist.push(Object.assign({}, env, evalOuts(env)));
        const nv = nexts.map(s => s.f(env)); nexts.forEach((s, j) => env[s.name] = nv[j]);
        render();
      };
      el.querySelector(".ll-rst").onclick = () => { nexts.forEach(s => env[s.name] = s.init); hist.length = 0; render(); };
    }
    function wave() {
      const box = el.querySelector(".ll-wave"); if (!box) return;
      const all = hist.concat([Object.assign({}, env, evalOuts(env))]).slice(-16);
      const sigs = ins.concat(nexts.map(s => s.name)).concat(outs.map(o => o.name).filter(n => !nexts.find(s => s.name === n)));
      const W = 30, H = 22, L = 46;
      let svg = `<svg viewBox="0 0 ${L + all.length * W + 10} ${sigs.length * (H + 10) + 22}" class="ll-wsvg" role="img" aria-label="Timing diagram of the last ${all.length} clock cycles">`;
      all.forEach((_, t) => { svg += `<text x="${L + t * W + W / 2}" y="12" class="ll-wt">${t === all.length - 1 ? "now" : t + 1}</text>`; });
      sigs.forEach((sname, r) => {
        const y0 = 22 + r * (H + 10);
        svg += `<text x="0" y="${y0 + H - 6}" class="ll-wn">${esc(sname)}</text>`;
        let d = "";
        all.forEach((st, t) => { const y = y0 + (st[sname] ? 2 : H); const x = L + t * W; d += (t ? `L${x} ${y}` : `M${x} ${y}`) + `L${x + W} ${y}`; });
        svg += `<path d="${d}" class="ll-wp"/>`;
      });
      box.innerHTML = svg + "</svg>";
    }
    function render() {
      insBox.querySelectorAll(".ll-sw").forEach(b => { const v = env[b.dataset.n]; b.classList.toggle("on", !!v); b.setAttribute("aria-pressed", v ? "true" : "false"); b.querySelector(".ll-v").textContent = v; });
      let o;
      try { o = evalOuts(env); } catch (e) { outsBox.textContent = e.message; return; }
      Object.entries(outEls).forEach(([n, d]) => { const v = n in o ? o[n] : env[n]; d.classList.toggle("on", !!v); d.querySelector(".ll-v").textContent = v; });
      if (spec.seg7) {
        const low = spec.active === "low";
        el.querySelector(".ll-segbox").innerHTML = seg7(spec.seg7.map(n => { const v = n in o ? o[n] : env[n]; return low ? !v : !!v; }));
      }
      const bb = el.querySelector(".ll-buses");
      bb.innerHTML = (spec.buses || []).map(b => { const v = b.bits.reduce((a, n) => a * 2 + ((n in o ? o[n] : env[n]) ? 1 : 0), 0); return `<div class="ll-bus"><span>${esc(b.label)}</span><b>${b.bits.map(n => (n in o ? o[n] : env[n]) ? 1 : 0).join("")}</b><small>= ${v}${b.hex ? " (0x" + v.toString(16).toUpperCase() + ")" : ""}</small></div>`; }).join("");
      if (showTable) {
        const k = ins.reduce((a, n) => a * 2 + env[n], 0);
        el.querySelectorAll(".ll-table tbody tr").forEach(tr => tr.classList.toggle("cur", +tr.dataset.k === k));
      }
      wave();
    }
    render();
  }
  document.querySelectorAll(".logiclab").forEach(el => { try { mount(el); } catch (e) { el.textContent = "Circuit error: " + e.message; } });
  window.LogicLab = { compile };
})();
