/* Helpers for the C++ code-trace walkthroughs in the OOP labs */
(function () {
  const { esc } = StepLab;
  // code: array of lines; line: number or array (1-based); side: array of {title, html}; out: console text; newOut: text added this step
  function view({ code, line, side = [], out = "", newOut = "", err = false }) {
    const on = new Set([].concat(line || []));
    const pre = `<pre class="v-code">${code.map((c, i) => `<div class="${on.has(i + 1) ? "on" : ""}"><span class="ln">${i + 1}</span>${esc(c)}</div>`).join("")}</pre>`;
    const con = `<div class="tr-panel"><h4>Console</h4><div class="tr-con">${esc(out)}${newOut ? `<span class="${err ? "err" : "new"}">${esc(newOut)}</span>` : ""}</div></div>`;
    return `<div class="tr-grid">${pre}<div class="tr-side">${side.map(p => `<div class="tr-panel"><h4>${p.title}</h4>${p.html}</div>`).join("")}${con}</div></div>`;
  }
  // an object or stack frame box: fields = [[name, value, cls]] (cls: priv, pub, hot, bad)
  function obj(title, fields = [], { cls = "", note = "" } = {}) {
    return `<div class="obj ${cls}"><div class="oh"><span>${title}</span>${note ? `<small>${note}</small>` : ""}</div>${fields.map(([k, v, c = ""]) => `<div class="of ${c}"><span class="k">${esc(k)}</span><span>${v}</span></div>`).join("")}</div>`;
  }
  const row = items => `<div class="tr-row">${items.join("")}</div>`;
  const stack = frames => `<div class="stack">${frames.join("")}</div>`;
  // builds steps while tracking the console
  function recorder(code) {
    let out = ""; const steps = [];
    return {
      steps,
      add(stage, line, title, text, side, print = "", err = false) {
        steps.push({ stage, title, text, view: view({ code, line, side, out, newOut: print, err }) });
        out += print;
      },
    };
  }
  window.Trace = { view, obj, row, stack, recorder };
})();
