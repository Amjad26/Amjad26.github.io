/* DSA Lab 16: breadth-first and depth-first search on the lab's graph, with the queue or stack */
(function () {
  const { graph, strip } = DS;
  const V = [[60, 100], [180, 40], [180, 160], [300, 20], [300, 100], [300, 180]];
  const E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [4, 5]];
  const adj = V.map((_, i) => E.filter(e => e.includes(i)).map(e => e[0] === i ? e[1] : e[0]).sort((a, b) => a - b));
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "walk", label: "Search" }, { id: "done", label: "Result" }],
    legend: [["on", "Current vertex"], ["k", "Discovered, waiting"], ["p", "Visited"]],
    fields: [{ id: "alg", label: "Search", value: "BFS", type: "select", options: ["BFS", "DFS"] }, { id: "s", label: "Start vertex (0 to 5)", value: "0", type: "number", width: "5rem" }],
    build(v) {
      const s0 = parseInt(v.s, 10);
      if (!(s0 >= 0 && s0 <= 5)) throw new Error("Choose a start vertex from 0 to 5.");
      const bfs = v.alg === "BFS", S = [], order = [], state = {}, used = new Set();
      const view = (cur, box, note) => graph(V, E, { state: { ...state, ...(cur >= 0 ? { [cur]: "on" } : {}) }, used }) + strip(bfs ? "queue" : "stack", box, { cls: "k" }) + strip("visit order", order, { fresh: order.length - 1 }) + (note ? `<p class="pf-note">${note}</p>` : "");
      S.push({ stage: "start", title: `${v.alg} from vertex ${s0}`, text: bfs ? "Breadth-first search visits the start, then all vertices one edge away, then two edges away … A <b>queue</b> keeps the discovered vertices in order." : "Depth-first search keeps going deeper from the newest vertex and backtracks when it is stuck. Recursion (or a <b>stack</b>) remembers where to return.", view: view(-1, []) });
      if (bfs) {
        const q = [s0], seen = new Set([s0]); state[s0] = "k";
        S.push({ stage: "walk", title: `Mark ${s0} and put it in the queue`, text: "A vertex is marked when it is discovered, so it never enters the queue twice.", view: view(-1, q.slice()) });
        while (q.length) {
          const u = q.shift(); order.push(u); state[u] = "p";
          const nw = adj[u].filter(x => !seen.has(x));
          nw.forEach(x => { seen.add(x); q.push(x); state[x] = "k"; used.add(`${u}-${x}`); });
          S.push({ stage: "walk", title: `Visit ${u}${nw.length ? `; discover ${nw.join(", ")}` : ""}`, text: nw.length ? `${nw.join(" and ")} ${nw.length > 1 ? "are" : "is"} added to the back of the queue. Highlighted edges form the breadth-first tree.` : `All neighbours of ${u} were already discovered.`, view: view(u, q.slice()) });
        }
      } else {
        const stack = [];
        (function dfs(u, from) {
          stack.push(u); order.push(u); state[u] = "p"; if (from >= 0) used.add(`${from}-${u}`);
          S.push({ stage: "walk", title: `Visit ${u}`, text: from >= 0 ? `Reached from ${from}. Now try ${u}'s unvisited neighbours in order.` : "Start here.", view: view(u, stack.slice()) });
          adj[u].forEach(x => { if (!order.includes(x)) dfs(x, u); });
          stack.pop();
          if (from >= 0) S.push({ stage: "walk", title: `${u} has no unvisited neighbours: back to ${from}`, text: "Backtrack: return to the vertex we came from and continue there.", view: view(from, stack.slice()) });
        })(s0, -1);
      }
      S.push({ stage: "done", title: `${v.alg} order: ${order.join(" ")}`, text: bfs ? "The highlighted edges give the shortest path (fewest edges) from the start to every vertex. Both searches take O(V + E) with adjacency lists, O(V²) with a matrix." : "The highlighted edges form the depth-first tree. DFS is the basis of cycle detection and topological sorting.", view: view(-1, []) });
      return S;
    }
  });
})();
