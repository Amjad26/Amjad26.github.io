/* OS Lab 10: each fork() doubles the processes, and each gets its own copy of the variables */
(function () {
  const { note, term } = OS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "tree", label: "Process tree" }, { id: "mem", label: "Separate memory" }],
    legend: [["p", "Running process"], ["k", "Just created"]],
    fields: [{ id: "n", label: "Number of fork() calls", value: "3", type: "select", options: ["1", "2", "3"] }],
    build(v) {
      const n = +v.n, S = [];
      let procs = [{ id: 0, pid: 100, par: null, depth: 0 }], next = 101;
      const draw = (fresh) => {
        const kids = {}; procs.forEach(p => { if (p.par) (kids[p.par] = kids[p.par] || []).push(p.pid); });
        const pos = {}; let slot = 0;
        const total = 2 ** n, step = 520 / total;
        const place = (pid, depth) => { const ks = (kids[pid] || []).slice().sort((a, b) => b - a);
          const own = slot++; ks.forEach(k => place(k, procs.find(q => q.pid === k).depth));
          pos[pid] = [30 + own * step + step / 2, 24 + depth * 52]; };
        place(100, 0);
        let s = procs.filter(p => p.par).map(p => `<path d="M${pos[p.par][0]} ${pos[p.par][1] + 14}C${pos[p.par][0]} ${pos[p.pid][1] - 20},${pos[p.pid][0]} ${pos[p.par][1] + 20},${pos[p.pid][0]} ${pos[p.pid][1] - 14}" class="osv-l"/>`).join("");
        procs.forEach(p => s += `<g class="fx-box ${fresh.includes(p.pid) ? "k on" : "p"}"><rect x="${pos[p.pid][0] - 26}" y="${pos[p.pid][1] - 14}" width="52" height="28" rx="14"/><text x="${pos[p.pid][0]}" y="${pos[p.pid][1]}" class="osv-t">${p.pid}</text></g>`);
        return FX.svg(580, 40 + 52 * (n + 1), s, 580);
      };
      S.push({ stage: "tree", title: "One process, PID 100", text: "The program starts as a single process.", view: draw([]) });
      for (let f = 1; f <= n; f++) {
        const fresh = [];
        procs.slice().forEach(p => { const c = { pid: next++, par: p.pid, depth: f }; procs.push(c); fresh.push(c.pid); });
        S.push({ stage: "tree", title: `fork() number ${f}: ${procs.length} processes`, text: "Every existing process runs this fork(), so each makes one child. The count doubles.", view: draw(fresh) });
      }
      S.push({ stage: "tree", title: `printf runs ${procs.length} times`, text: `2^${n} = ${procs.length} lines of output, in an order chosen by the scheduler.`, view: term([["me@vm:~$ ./forktree | wc -l", "p"], String(procs.length)]) });
      S.push({ stage: "mem", title: "After fork, the memories are separate", text: "In Lab 10's second example the child adds 1 to local and global; the parent still sees 0.", view: note("<b>parent</b> 100: local = 0, global = 0<br><b>child</b> 101: local = <b>1</b>, global = <b>1</b><br>Two copies: a change in one is never seen in the other.", "ok") });
      return S;
    }
  });
})();
