/* DSA Lab 12: the call tree of fun3, built call by call, with the call stack */
(function () {
  const { tree, strip } = DS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "calls", label: "Calls" }, { id: "count", label: "How many?" }],
    legend: [["on", "Running now"], ["k", "Waiting on the stack"], ["p", "Finished"]],
    fields: [{ id: "s", label: "Start value (6 to 9)", value: "7", type: "number", width: "6rem" }],
    tip: "fun3(4) from the lab makes 41 calls, too many to draw; start nearer 10 to see the whole tree.",
    build(v) {
      const s0 = parseInt(v.s, 10);
      if (!(s0 >= 6 && s0 <= 9)) throw new Error("Choose a start value from 6 to 9.");
      let id = 0; const events = [], nodes = [];
      function call(i, parent) {
        const nd = { k: id++, v: String(i), i, l: null, r: null, parent }; nodes.push(nd);
        if (parent) { if (!parent.l) parent.l = nd; else parent.r = nd; }
        events.push({ type: "call", nd });
        if (i < 10) { call(i + 1, nd); call(i + 2, nd); events.push({ type: "print", nd }); }
        events.push({ type: "ret", nd });
      }
      call(s0, null);
      const root = nodes[0], S = [], printed = [];
      const state = new Map();
      const view = (upto, cur) => {
        const prune = t => t && t.k <= upto ? { k: t.k, v: t.v, l: prune(t.l), r: prune(t.r) } : null;
        const hi = {}; nodes.forEach(n => { if (n.k <= upto) hi[n.k] = state.get(n.k) || ""; });
        const stack = []; for (let p = cur; p; p = p.parent) stack.unshift(`fun3(${p.i})`);
        return tree(prune(root), { hi, w: 44, h: 56 }) + strip("call stack", stack, { cls: "k" }) + strip("printed", printed, { cls: "p" });
      };
      let upto = 0;
      events.forEach(ev => {
        const nd = ev.nd;
        if (ev.type === "call") {
          upto = Math.max(upto, nd.k);
          if (nd.parent) state.set(nd.parent.k, "k");
          state.set(nd.k, "on");
          S.push({ stage: "calls", title: `Call fun3(${nd.i})`, text: nd.i < 10 ? `${nd.i} < 10, so it calls fun3(${nd.i + 1}) and then fun3(${nd.i + 2}); it waits on the stack until both return.` : `${nd.i} is not < 10: the base case, it returns at once.`, view: view(upto, nd) });
        } else if (ev.type === "print") {
          printed.push(nd.i); state.set(nd.k, "on");
          S.push({ stage: "calls", title: `fun3(${nd.i}) prints ${nd.i}`, text: "Both of its calls have returned, so it prints its own number.", view: view(upto, nd) });
        } else {
          state.set(nd.k, "p");
          if (nd.parent) state.set(nd.parent.k, "on");
        }
      });
      const T = {}; for (let i = 12; i >= 0; i--) T[i] = i >= 10 ? 1 : 1 + T[i + 1] + T[i + 2];
      S.push({ stage: "count", title: `fun3(${s0}) made ${nodes.length} calls`, text: `The number of calls follows T(i) = 1 + T(i + 1) + T(i + 2), with T(10) = T(11) = 1, like the Fibonacci numbers: T(9) = 3, T(8) = 5, T(7) = 9, T(6) = 15, T(5) = 25 and T(4) = ${T[4]}. Each step away from 10 multiplies the work by about 1.6.`, view: view(upto, null) });
      return S;
    }
  });
})();
