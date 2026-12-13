/* OS Lab 08: CPU scheduling algorithms fill a Gantt chart step by step */
(function () {
  const { tbl, note } = OS;
  const P = [["P1", 6, 3], ["P2", 8, 1], ["P3", 7, 4], ["P4", 3, 2]], COL = ["var(--accent)", "var(--key)", "var(--cipher)", "#3b82c4"];
  function plan(alg, q) {
    if (alg === "Round Robin") { const rem = P.map(p => p[1]), out = []; let t = 0; while (rem.some(r => r)) P.forEach((p, i) => { if (!rem[i]) return; const r = Math.min(q, rem[i]); out.push([i, t, r, rem[i] - r]); t += r; rem[i] -= r; }); return out; }
    const order = P.map((p, i) => i);
    if (alg === "SJF") order.sort((a, b) => P[a][1] - P[b][1] || a - b);
    if (alg === "Priority") order.sort((a, b) => P[a][2] - P[b][2] || a - b);
    let t = 0; return order.map(i => { const s = [i, t, P[i][1], 0]; t += P[i][1]; return s; });
  }
  function gantt(S, k) {
    const sc = 21, X = t => 20 + t * sc;
    let s = S.slice(0, k).map(([i, t, r], j) => `<rect x="${X(t)}" y="20" width="${r * sc - 2}" height="44" rx="6" fill="${COL[i]}" ${j === k - 1 ? 'stroke="var(--paper)" stroke-width="2"' : ""}/><text x="${X(t) + r * sc / 2}" y="42" class="osv-t osv-b" style="fill:#fff">${P[i][0]}</text>`).join("");
    const ticks = [0].concat(S.slice(0, k).map(x => x[1] + x[2]));
    s += ticks.map(t => `<text x="${X(t)}" y="80" class="osv-s">${t}</text>`).join("") + `<path d="M20 66H${X(24)}" class="osv-l"/>`;
    return FX.svg(560, 92, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "queue", label: "Ready queue" }, { id: "run", label: "Run" }, { id: "stats", label: "Results" }],
    legend: [],
    fields: [{ id: "a", label: "Algorithm", value: "SJF", type: "select", options: ["FCFS", "SJF", "Priority", "Round Robin"] }, { id: "q", label: "Time slice (RR)", value: "4", type: "select", options: ["2", "3", "4", "5", "8"] }],
    build(v) {
      const alg = v.a, q = +v.q, S = plan(alg, q), steps = [];
      const rule = { FCFS: "Run them in the order they arrived.", SJF: "Always run the shortest burst next (ties: first come).", Priority: "Run the highest priority next; 1 is the highest.", "Round Robin": `Give each process at most ${q} units, in turn, round and round.` }[alg];
      steps.push({ stage: "queue", title: `${alg}: four processes arrive at time 0`, text: rule, view: tbl(["Process", "Burst", "Priority"], P.map(p => [p[0], p[1], p[2]])) + gantt(S, 0) });
      S.forEach(([i, t, r, left], k) => steps.push({ stage: "run", title: `${P[i][0]} runs from ${t} to ${t + r}`, text: alg === "Round Robin" ? (left ? `Its slice is used up with ${left} units left, so it goes to the back of the queue.` : "It finishes within this slice.") : `It runs to completion (non-preemptive). It waited ${t} units.`, view: gantt(S, k + 1) }));
      const fin = {}; S.forEach(([i, t, r]) => fin[i] = t + r);
      const rows = P.map((p, i) => [p[0], p[1], fin[i] - p[1], fin[i]]), aw = rows.reduce((a, r) => a + r[2], 0) / 4, at = rows.reduce((a, r) => a + r[3], 0) / 4;
      steps.push({ stage: "stats", title: `Average waiting ${aw.toFixed(2)}, turnaround ${at.toFixed(2)}`, text: "Waiting = finish − burst (all arrived at 0); turnaround = finish. Throughput is 4 / 24 for every algorithm: the CPU does the same total work.", view: gantt(S, S.length) + tbl(["Process", "Burst", "Waiting", "Turnaround"], rows) + note(`Throughput = 4 processes / 24 units = 0.167. Try another algorithm or time slice above and compare the averages.`, "ok") });
      return steps;
    }
  });
})();
