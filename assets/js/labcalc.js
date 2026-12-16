/* Readings tables for the Applied Physics labs: type your own readings and the results update at once.
   <div class="labcalc" data-spec='{...}'></div> with
   { "title": "...", "consts": {"g0": 9.81},
     "cols": [ {"key":"L","label":"Length L (cm)","input":true},
               {"key":"t","label":"Period T (s)","expr":"T20/20","dp":3} ],
     "rows": [ {"L":50,"T20":28.4}, ... ],
     "summary": [ {"label":"Mean g","expr":"mean(g)","dp":2,"unit":"m/s²"} ],
     "plot": {"x":"L","y":"T2","fit":true,"xlabel":"L (cm)","ylabel":"T² (s²)","slope":"Slope"} }
   Expressions are JavaScript arithmetic over the row's columns and the constants; PI, sqrt, sin (degrees: sind), log10, ln,
   abs, pow, mean(col), sum(col), min(col), max(col), slope / intercept (least-squares fit of the plot), sd(col) are available. */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const H = { PI: Math.PI, E: Math.E, sqrt: Math.sqrt, abs: Math.abs, pow: Math.pow, exp: Math.exp, ln: Math.log, log: Math.log, log10: Math.log10, round: Math.round,
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, atan: Math.atan, acos: Math.acos,
    sind: d => Math.sin(d * Math.PI / 180), cosd: d => Math.cos(d * Math.PI / 180), tand: d => Math.tan(d * Math.PI / 180), atand: x => Math.atan(x) * 180 / Math.PI, asind: x => Math.asin(x) * 180 / Math.PI, deg: r => r * 180 / Math.PI, rad: d => d * Math.PI / 180 };
  const num = v => (v === "" || v === null || v === undefined) ? NaN : +v;
  const fmtN = (v, dp) => (typeof v !== "number" || !isFinite(v)) ? "–" : (dp === undefined ? (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(3) : String(+v.toFixed(4))) : (Math.abs(v) >= 1e6 || (Math.abs(v) < Math.pow(10, -dp) && v !== 0) ? v.toExponential(dp) : v.toFixed(dp)));
  function fit(xs, ys) {
    const p = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => isFinite(x) && isFinite(y));
    const n = p.length; if (n < 2) return { slope: NaN, intercept: NaN };
    const sx = p.reduce((a, q) => a + q[0], 0), sy = p.reduce((a, q) => a + q[1], 0), sxx = p.reduce((a, q) => a + q[0] * q[0], 0), sxy = p.reduce((a, q) => a + q[0] * q[1], 0);
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    return { slope, intercept: (sy - slope * sx) / n };
  }
  function mount(el) {
    const spec = JSON.parse(el.dataset.spec);
    const consts = spec.consts || {};
    const cols = spec.cols, inputs = cols.filter(c => c.input);
    let rows = (spec.rows || []).map(r => Object.assign({}, r));
    const fns = {};
    const mk = expr => { if (!fns[expr]) { const names = Object.keys(H).concat(Object.keys(consts)); fns[expr] = new Function("__h", "__c", "__r", "__agg", `const {${Object.keys(H).join(",")}} = __h; const {${Object.keys(consts).join(",") || "_x_"}} = __c; const {mean, sum, min, max, sd, slope, intercept, n} = __agg; with (__r) { return (${expr}); }`); } return fns[expr]; };
    el.classList.add("lc-ready");
    el.innerHTML = `<div class="lc-head"><b>${esc(spec.title || "Readings")}</b><span>Type your own readings: the results update as you type.</span></div>
      <div class="tablewrap"><table class="lc-table"><thead><tr><th>#</th>${cols.map(c => `<th class="${c.input ? "in" : "calc"}">${esc(c.label)}</th>`).join("")}<th></th></tr></thead><tbody></tbody></table></div>
      <div class="lc-btns"><button type="button" class="btn ghost lc-add">Add a row</button><button type="button" class="btn ghost lc-reset">Sample readings</button></div>
      <div class="lc-sum"></div><div class="lc-plot"></div>`;
    const tb = el.querySelector("tbody");
    function compute() {
      const calcRows = rows.map(r => { const o = {}; inputs.forEach(c => o[c.key] = num(r[c.key])); return o; });
      const aggBase = { n: calcRows.length };
      const colVals = k => calcRows.map(r => r[k]).filter(v => isFinite(v));
      const agg = Object.assign(aggBase, {
        mean: k => { const v = colVals(k); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; },
        sum: k => colVals(k).reduce((a, b) => a + b, 0), min: k => Math.min(...colVals(k)), max: k => Math.max(...colVals(k)),
        sd: k => { const v = colVals(k), m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, v.length - 1)); },
        slope: NaN, intercept: NaN,
      });
      // computed columns, in order (a column may use earlier ones)
      const colKeys = new Set(cols.map(c => c.key));
      cols.filter(c => !c.input).forEach(c => calcRows.forEach(r => { try { r[c.key] = c.agg ? NaN : +mk(c.expr)(H, consts, new Proxy(r, { has: (t, k) => colKeys.has(k), get: (t, k) => k === Symbol.unscopables ? undefined : t[k] }), agg); } catch (e) { r[c.key] = NaN; } }));
      if (spec.plot) { const f = fit(calcRows.map(r => r[spec.plot.x]), calcRows.map(r => r[spec.plot.y])); agg.slope = f.slope; agg.intercept = f.intercept; }
      // columns that need the whole table (e.g. deviation from the mean)
      cols.filter(c => c.agg).forEach(c => calcRows.forEach(r => { try { r[c.key] = +mk(c.expr)(H, consts, new Proxy(r, { has: (t, k) => colKeys.has(k), get: (t, k) => k === Symbol.unscopables ? undefined : t[k] }), agg); } catch (e) { r[c.key] = NaN; } }));
      return { calcRows, agg };
    }
    function drawRows() {
      tb.innerHTML = rows.map((r, i) => `<tr><td class="lc-n">${i + 1}</td>${cols.map(c => c.input ? `<td class="in"><input type="number" step="any" inputmode="decimal" aria-label="${esc(c.label)}, row ${i + 1}" data-k="${esc(c.key)}" data-i="${i}" value="${r[c.key] ?? ""}"></td>` : `<td class="calc" data-k="${esc(c.key)}" data-i="${i}">–</td>`).join("")}<td><button type="button" class="lc-del" data-i="${i}" aria-label="Remove row ${i + 1}">×</button></td></tr>`).join("");
      tb.querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => { rows[+inp.dataset.i][inp.dataset.k] = inp.value; update(); }));
      tb.querySelectorAll(".lc-del").forEach(b => b.onclick = () => { rows.splice(+b.dataset.i, 1); drawRows(); });
      update();
    }
    function update() {
      const { calcRows, agg } = compute();
      tb.querySelectorAll("td.calc").forEach(td => { const c = cols.find(x => x.key === td.dataset.k); td.textContent = fmtN(calcRows[+td.dataset.i][td.dataset.k], c.dp); });
      const sums = (spec.summary || []).map(s => { let v; try { v = +mk(s.expr)(H, consts, new Proxy({}, { has: () => false }), agg); } catch (e) { v = NaN; } return `<div class="lc-s"><span>${esc(s.label)}</span><b>${fmtN(v, s.dp)}</b>${s.unit ? `<small>${esc(s.unit)}</small>` : ""}</div>`; });
      el.querySelector(".lc-sum").innerHTML = sums.join("");
      if (spec.plot) plot(calcRows, agg);
    }
    function plot(calcRows, agg) {
      const P = spec.plot, pts = calcRows.map(r => [r[P.x], r[P.y]]).filter(([x, y]) => isFinite(x) && isFinite(y));
      const box = el.querySelector(".lc-plot");
      if (pts.length < 2) { box.innerHTML = ""; return; }
      const W = 520, Hh = 300, L = 58, B = 44, T = 16, R = 16;
      let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
      if (P.zero) { x0 = Math.min(0, x0); y0 = Math.min(0, y0); }
      const px = (x1 - x0) * .08 || 1, py = (y1 - y0) * .1 || 1; x0 -= P.zero && x0 === 0 ? 0 : px; x1 += px; y0 -= P.zero && y0 === 0 ? 0 : py; y1 += py;
      const sx = x => L + (x - x0) / (x1 - x0) * (W - L - R), sy = y => Hh - B - (y - y0) / (y1 - y0) * (Hh - B - T);
      const ticks = (a, b) => { const st = Math.pow(10, Math.floor(Math.log10((b - a) / 4))); const m = [1, 2, 5, 10].find(k => (b - a) / (st * k) <= 6) * st; const t = []; for (let v = Math.ceil(a / m) * m; v <= b + 1e-9; v += m) t.push(+v.toFixed(10)); return t; };
      let s = `<svg viewBox="0 0 ${W} ${Hh}" class="lc-svg" role="img" aria-label="Graph of ${esc(P.ylabel || P.y)} against ${esc(P.xlabel || P.x)}">`;
      ticks(x0, x1).forEach(v => { s += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${T}" y2="${Hh - B}" class="lc-grid"/><text x="${sx(v)}" y="${Hh - B + 16}" class="lc-tk" text-anchor="middle">${+v.toPrecision(4)}</text>`; });
      ticks(y0, y1).forEach(v => { s += `<line x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}" class="lc-grid"/><text x="${L - 6}" y="${sy(v) + 4}" class="lc-tk" text-anchor="end">${+v.toPrecision(4)}</text>`; });
      s += `<line x1="${L}" x2="${W - R}" y1="${Hh - B}" y2="${Hh - B}" class="lc-ax"/><line x1="${L}" x2="${L}" y1="${T}" y2="${Hh - B}" class="lc-ax"/>`;
      s += `<text x="${(L + W - R) / 2}" y="${Hh - 6}" class="lc-lb" text-anchor="middle">${esc(P.xlabel || P.x)}</text><text x="14" y="${(T + Hh - B) / 2}" class="lc-lb" text-anchor="middle" transform="rotate(-90 14 ${(T + Hh - B) / 2})">${esc(P.ylabel || P.y)}</text>`;
      if (P.fit && isFinite(agg.slope)) s += `<line x1="${sx(x0)}" y1="${sy(agg.slope * x0 + agg.intercept)}" x2="${sx(x1)}" y2="${sy(agg.slope * x1 + agg.intercept)}" class="lc-fit"/>`;
      else if (P.line) s += `<path d="${pts.slice().sort((a, b) => a[0] - b[0]).map((p, i) => (i ? "L" : "M") + sx(p[0]) + " " + sy(p[1])).join("")}" class="lc-fit"/>`;
      pts.forEach(p => { s += `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="4.5" class="lc-pt"/>`; });
      s += "</svg>";
      box.innerHTML = s + (P.fit && isFinite(agg.slope) ? `<p class="sol-note">Best-fit straight line: slope = <b>${fmtN(agg.slope, P.dp ?? 4)}</b>, intercept = ${fmtN(agg.intercept, P.dp ?? 4)}.</p>` : "");
    }
    el.querySelector(".lc-add").onclick = () => { rows.push({}); drawRows(); const last = tb.querySelector("tr:last-child input"); if (last) last.focus(); };
    el.querySelector(".lc-reset").onclick = () => { rows = (spec.rows || []).map(r => Object.assign({}, r)); drawRows(); };
    drawRows();
  }
  document.querySelectorAll(".labcalc").forEach(el => { try { mount(el); } catch (e) { el.textContent = "Readings table error: " + e.message; } });
})();
