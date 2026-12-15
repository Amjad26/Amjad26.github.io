/* Network kit for the Systems and Network Administration walkthroughs.
   A diagram of machines (boxes) and cables (lines); each step can light boxes, send a packet along a path of boxes,
   show a terminal and a note. NET.mount(el, cfg) turns a set of named cases into a StepLab walkthrough. */
(function () {
  const { term, note } = OS;
  const pos = (cfg, id) => cfg.nodes[id];
  function view(cfg, s) {
    const W = cfg.w || 560, H = cfg.h || 220, bw = cfg.bw || 124, bh = cfg.bh || 48;
    const path = s.path || [], hot = new Set();
    for (let i = 1; i < path.length; i++) hot.add(path[i - 1] + ">" + path[i]).add(path[i] + ">" + path[i - 1]);
    let g = (cfg.links || []).map(([a, b]) => {
      const [x1, y1] = pos(cfg, a), [x2, y2] = pos(cfg, b);
      return `<path d="M${x1} ${y1}L${x2} ${y2}" class="wire ${hot.has(a + ">" + b) ? (s.bad ? "bad" : "hot") : ""}"/>`;
    }).join("");
    Object.entries(cfg.nodes).forEach(([id, n]) => {
      const [x, y, title, sub = ""] = n, cls = (s.cls && s.cls[id]) || (s.dim && s.dim.includes(id) ? "dim" : n[4] || "");
      const val = s.val && id in s.val ? s.val[id] : sub;
      g += FX.box(x - bw / 2, y - bh / 2, bw, bh, StepLab.esc(title), StepLab.esc(val), { cls });
    });
    if (path.length > 1) {
      const d = "M" + path.map(id => pos(cfg, id).join(" ")).join("L");
      g += FX.tok(d, { dur: 0.55 * (path.length - 1) + 0.25, label: StepLab.esc(s.tok || ""), cls: s.tc || "", stay: !!s.bad });
    }
    return FX.svg(W, H, g, W);
  }
  function render(cfg, s) {
    let h = "";
    if (s.path || s.cls || s.val || s.diagram) h += view(cfg, s);
    if (s.html) h += s.html;
    if (s.term) h += term(s.term, s.tt || "Terminal");
    if (s.note) h += note(s.note, s.ncls || "");
    return h;
  }
  function mount(el, cfg) {
    const names = Object.keys(cfg.cases);
    StepLab.mount(el, {
      stages: cfg.stages, legend: cfg.legend,
      fields: [{ id: "c", label: cfg.label || "Case", value: cfg.first || names[0], type: "select", options: names }],
      build(v) {
        const steps = typeof cfg.cases[v.c] === "function" ? cfg.cases[v.c](v) : cfg.cases[v.c];
        return steps.map(s => ({ stage: s.stage, title: s.title, text: s.text, view: render(cfg, s) }));
      }
    });
  }
  window.NET = { mount, view, render };
})();
