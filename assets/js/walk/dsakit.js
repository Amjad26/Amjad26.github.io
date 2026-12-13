/* Drawing kit for the Data Structures walkthroughs: bars, array cells, linked lists, binary trees and graphs (all SVG, animated with FX) */
(function () {
  const { esc } = StepLab;
  const n2 = x => Math.round(x * 100) / 100;
  // slide an element horizontally from dx to 0 (used to show two bars swapping places)
  const slide = (dx, delay = 0.05, dur = 0.55) => `<animateTransform attributeName="transform" type="translate" from="${n2(dx)} 0" to="0 0" dur="${dur}s" begin="indefinite" data-delay="${delay}" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .25 1"/>`;

  /* bars: arr of numbers. opts: cmp [i, j] compared, swapped (bool: i and j just swapped), done (Set or fn of indices sorted), mark {index: cls}, ptr {label: index} */
  function bars(arr, { cmp = [], swapped = false, done = () => false, mark = {}, ptr = {}, w = 40, h = 150 } = {}) {
    const n = arr.length, gap = 8, max = Math.max(...arr.map(Math.abs), 1), W = n * (w + gap) + 8, top = 26;
    const isDone = typeof done === "function" ? done : i => done.has(i);
    let s = "";
    arr.forEach((v, i) => {
      const x = 4 + i * (w + gap), bh = Math.max(6, Math.abs(v) / max * h), y = top + h - bh;
      const cls = mark[i] || (cmp.includes(i) ? (swapped ? "c" : "k") : isDone(i) ? "done" : "p");
      let anim = "";
      if (swapped && cmp.length === 2 && cmp.includes(i)) { const other = cmp[0] === i ? cmp[1] : cmp[0]; anim = slide((other - i) * (w + gap)); }
      s += `<g class="bar ${cls}"><g>${anim}<rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="5"/><text x="${x + w / 2}" y="${y - 7}" class="bv">${esc(String(v))}</text></g><text x="${x + w / 2}" y="${top + h + 15}" class="fx-ip">${i}</text></g>`;
    });
    Object.entries(ptr).forEach(([lab, i], k) => { if (i == null || i < 0 || i > n) return; const x = 4 + i * (w + gap) + w / 2; s += `<text x="${x}" y="${top + h + 32 + (k % 2) * 13}" class="ptr-l">${esc(lab)}</text>`; });
    return FX.svg(W, top + h + 50, s, Math.min(W * 1.15, 620));
  }

  /* array cells with indices; opts: hi {index: cls}, ptr [[label, index, cls]], addr (fn i => text), title, fresh (index popping in), w */
  function cells(arr, { hi = {}, ptr = [], addr = null, fresh = -1, w = 46, label = "" } = {}) {
    const n = arr.length, gap = 6, W = n * (w + gap) + 10 + (label ? 60 : 0), x0 = 5 + (label ? 60 : 0);
    let s = label ? `<text x="4" y="47" class="fx-bt" style="text-anchor:start">${esc(label)}</text>` : "";
    arr.forEach((v, i) => {
      const x = x0 + i * (w + gap), cls = hi[i] || (v === null || v === "" ? "empty" : "");
      const g = `<g class="fx-box ${cls}${i === fresh ? " fx-flash" : ""}"><rect x="${x}" y="30" width="${w}" height="34" rx="6"/><text x="${x + w / 2}" y="47" class="fx-bv">${v === null ? "" : esc(String(v))}</text></g><text x="${x + w / 2}" y="78" class="fx-ip">${addr ? esc(addr(i)) : i}</text>`;
      s += i === fresh ? FX.inSvg(g, 0.15) : g;
    });
    ptr.forEach(([lab, i, cls = "k"], k) => {
      if (i == null || i < 0 || i >= n) return;
      const x = x0 + i * (w + gap) + w / 2, y = 22 - (k % 2) * 0;
      s += `<text x="${x}" y="${ptr.filter(p => p[1] === i).indexOf(ptr[k]) ? 8 : 20}" class="ptr-l ${cls}">${esc(lab)}</text>`;
    });
    return FX.svg(W, 88, s, Math.min(W * 1.2, 640));
  }

  /* linked list: nodes [{v, cls}], opts: labels {name: index}, kind "single"|"double"|"circular", fresh index (pops in), nullEnd */
  function list(nodes, { labels = {}, kind = "single", fresh = -1, gone = null } = {}) {
    const NW = 64, GAP = 40, n = nodes.length, W = Math.max(1, n) * (NW + GAP) + 80, y = 46;
    let s = "";
    if (!n) s += `<text x="20" y="${y + 17}" class="fx-bt" style="text-anchor:start">empty (start = null)</text>`;
    nodes.forEach((nd, i) => {
      const x = 10 + i * (NW + GAP);
      const g = `<g class="fx-box ${nd.cls || ""}${i === fresh ? " fx-flash" : ""}"><rect x="${x}" y="${y}" width="${NW}" height="34" rx="7"/><path d="M${x + NW - 18} ${y}V${y + 34}" class="sep"/><text x="${x + (NW - 18) / 2}" y="${y + 17}" class="fx-bv">${esc(String(nd.v))}</text><circle cx="${x + NW - 9}" cy="${y + 17}" r="3" class="dot"/></g>`;
      s += i === fresh ? FX.inSvg(g, 0.1) : g;
      if (i < n - 1) {
        const d = `M${x + NW - 9} ${y + (kind === "double" ? 11 : 17)} H${x + NW + GAP - 2}`;
        s += `<path d="${d}" class="ln-arrow"/><path d="M${x + NW + GAP - 8} ${y + (kind === "double" ? 6 : 12)} l6 ${5} l-6 5" class="ln-arrow"/>`;
        if (kind === "double") s += `<path d="M${x + NW + GAP} ${y + 24} H${x + NW + 2}" class="ln-arrow back"/><path d="M${x + NW + 8} ${y + 19} l-6 5 l6 5" class="ln-arrow back"/>`;
      }
    });
    if (n && kind !== "circular") { const x = 10 + (n - 1) * (NW + GAP) + NW; s += `<path d="M${x - 9} ${y + 17}H${x + 18}" class="ln-arrow"/><text x="${x + 22}" y="${y + 17}" class="fx-ip" style="text-anchor:start">null</text>`; }
    if (n && kind === "circular") { const x1 = 10 + (n - 1) * (NW + GAP) + NW - 9, x0 = 10 + NW / 2; s += `<path d="M${x1} ${y + 17} H${x1 + 16} V${y + 52} H${x0} V${y + 36}" class="ln-arrow"/><path d="M${x0 - 5} ${y + 42} l5 -6 l5 6" class="ln-arrow"/>`; }
    Object.entries(labels).forEach(([name, i]) => { if (i == null || i < 0 || i >= n) return; const x = 10 + i * (NW + GAP) + (NW - 18) / 2; const same = Object.entries(labels).filter(([, j]) => j === i).map(([k]) => k); const k = same.indexOf(name); s += `<text x="${x}" y="${y - 8 - k * 12}" class="ptr-l">${esc(name)}</text>`; });
    if (gone !== null) s += FX.inSvg(`<text x="${W - 20}" y="16" class="fx-bt" style="text-anchor:end;fill:var(--cipher)">removed: ${esc(String(gone))}</text>`, 0.1);
    return FX.svg(W, kind === "circular" ? 110 : 96, s, Math.min(W * 1.1, 680));
  }

  /* binary tree from nested {v, l, r}; opts: hi {value: cls}, order {value: visit number}, path [values] drawn as a token path, label fn */
  function layout(root) {
    const P = new Map(); let i = 0, depth = 0;
    (function walk(t, d) { if (!t) return; walk(t.l, d + 1); P.set(t, { x: i++, d }); depth = Math.max(depth, d); walk(t.r, d + 1); })(root, 0);
    return { P, count: i, depth };
  }
  function tree(root, { hi = {}, order = {}, path = [], note = {}, w = 52, h = 62 } = {}) {
    if (!root) return FX.svg(300, 60, `<text x="150" y="30" class="fx-bt">empty tree</text>`, 300);
    const { P, count, depth } = layout(root), W = count * w + 20, H = (depth + 1) * h + 30;
    const pos = t => { const p = P.get(t); return [10 + p.x * w + w / 2, 26 + p.d * h]; };
    let s = "", byVal = new Map();
    const K = t => t.k !== undefined ? t.k : t.v;
    (function edges(t) { if (!t) return; byVal.set(String(K(t)), t); [t.l, t.r].forEach(c => { if (c) { const [x1, y1] = pos(t), [x2, y2] = pos(c); s += `<path d="M${x1} ${y1}L${x2} ${y2}" class="t-edge"/>`; edges(c); } }); })(root);
    (function nodes(t) { if (!t) return; const [x, y] = pos(t), k = K(t), cls = hi[k] || ""; s += `<g class="t-node ${cls}${cls.includes("fresh") ? " fx-flash" : ""}"><circle cx="${x}" cy="${y}" r="18"/><text x="${x}" y="${y}">${esc(String(t.v))}</text>${order[k] ? `<text x="${x + 17}" y="${y - 17}" class="t-ord">${order[k]}</text>` : ""}${note[k] !== undefined ? `<text x="${x}" y="${y + 30}" class="t-note">${esc(String(note[k]))}</text>` : ""}</g>`; nodes(t.l); nodes(t.r); })(root);
    if (path.length > 1) { const pts = path.map(v => byVal.get(String(v))).filter(Boolean).map(pos); if (pts.length > 1) s += FX.tok("M" + pts.map(p => p.join(" ")).join(" L"), { delay: 0.1, dur: 0.35 * pts.length, r: 7, cls: "k" }); }
    return FX.svg(W, H, s, Math.min(W * 1.15, 640));
  }

  /* graph: V [[x, y]], E [[a, b, w?]], opts: state {v: cls}, tree edges set "a-b", directed */
  function graph(V, E, { state = {}, used = new Set(), labels = null, directed = false, wts = false } = {}) {
    let s = directed ? `<defs><marker id="garr" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="g-head"/></marker></defs>` : "";
    E.forEach(([a, b, w]) => { const k = used.has(`${a}-${b}`) || used.has(`${b}-${a}`); const [x1, y1] = V[a], [x2, y2] = V[b]; s += `<path d="M${x1} ${y1}L${x2} ${y2}" class="g-edge ${k ? "on" : ""}" ${directed ? 'marker-end="url(#garr)"' : ""}/>`; if (wts && w !== undefined) s += `<text x="${(x1 + x2) / 2 + 6}" y="${(y1 + y2) / 2 - 6}" class="g-w">${w}</text>`; });
    V.forEach(([x, y], i) => { const cls = state[i] || ""; s += `<g class="t-node ${cls}${cls.includes("fresh") ? " fx-flash" : ""}"><circle cx="${x}" cy="${y}" r="18"/><text x="${x}" y="${y}">${labels ? labels[i] : i}</text></g>`; });
    const W = Math.max(...V.map(v => v[0])) + 40, H = Math.max(...V.map(v => v[1])) + 34;
    return FX.svg(W, H, s, Math.min(W * 1.2, 520));
  }

  // a horizontal strip of values, e.g. a queue or an output sequence
  const strip = (title, vals, { cls = "p", fresh = -1, empty = "empty" } = {}) => `<div class="dsa-strip"><span class="ds-t">${esc(title)}</span>${vals.length ? vals.map((v, i) => `<span class="ds-v ${cls}${i === fresh ? " fx-in" : ""}">${esc(String(v))}</span>`).join("") : `<span class="ds-e">${esc(empty)}</span>`}</div>`;

  window.DS = { bars, cells, list, tree, graph, strip, layout };
})();
