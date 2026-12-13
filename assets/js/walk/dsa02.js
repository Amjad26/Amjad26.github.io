/* DSA Lab 02: Fibonacci the iterative way (three variables) and the recursive way (a call tree) */
(function () {
  const { tree, strip } = DS, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "iter", label: "Iterative" }, { id: "rec", label: "Recursive" }, { id: "cost", label: "Cost" }],
    legend: [["on", "Current call / value"], ["p", "Returned value"]],
    fields: [{ id: "n", label: "n (2 to 6)", value: "5", type: "number", width: "6rem" }],
    build(v) {
      const n = parseInt(v.n, 10);
      if (!(n >= 2 && n <= 6)) throw new Error("Choose n from 2 to 6 so the call tree fits.");
      const S = [];
      let t1 = 0, t2 = 1, next = 0;
      S.push({ stage: "iter", title: "Start with term1 = 0 and term2 = 1", text: "f0 = 0 and f1 = 1. Each later value is the sum of the two before it.", view: vars([["term1", t1, "int"], ["term2", t2, "int"], ["nextTerm", next, "int"]]) });
      for (let c = 2; c <= n; c++) {
        next = t1 + t2; t1 = t2; t2 = next;
        S.push({ stage: "iter", title: `count = ${c}: nextTerm = ${next - t1} + ${t1} = ${next}`, text: "Shift along: term1 takes term2's value and term2 takes the new value. Only three variables, and n − 1 additions: O(n).", view: vars([["term1", t1, "int", 1], ["term2", t2, "int", 1], ["nextTerm", next, "int", 1]]) + strip("sequence", Array.from({ length: c + 1 }, (_, i) => { let a = 0, b = 1; for (let k = 0; k < i; k++) [a, b] = [b, a + b]; return a; }), { fresh: c }) });
      }
      // recursive call tree, built in the order the calls happen; each call has a unique key
      let id = 0; const calls = [];
      function build(k) { const node = { k: id++, v: `f(${k})`, n: k, l: null, r: null }; calls.push(node); if (k > 1) { node.l = build(k - 1); node.r = build(k - 2); } node.val = k <= 1 ? k : node.l.val + node.r.val; return node; }
      const root = build(n);
      const show = (upto, ret) => {
        const prune = t => t && t.k <= upto ? { k: t.k, v: t.v, l: prune(t.l), r: prune(t.r) } : null;
        const hi = {}, note = {};
        calls.slice(0, upto + 1).forEach(c => { if (ret.has(c.k)) { hi[c.k] = "p"; note[c.k] = "= " + c.val; } });
        if (!ret.has(upto)) hi[upto] = "on";
        return tree(prune(root), { hi, note, w: 58 });
      };
      // the order calls finish (postorder) tells when each value is known
      const finished = []; (function post(t) { if (!t) return; post(t.l); post(t.r); finished.push(t.k); })(root);
      const ret = new Set();
      calls.forEach((c, i) => {
        if (i > 14) return;
        if (c.n <= 1) ret.add(c.k);
        S.push({ stage: "rec", title: `Call ${c.v}`, text: c.n <= 1 ? `Base case: ${c.v} returns ${c.n} at once.` : `${c.v} needs f(${c.n - 1}) and f(${c.n - 2}); it calls f(${c.n - 1}) first and waits.`, view: show(i, ret) });
      });
      finished.forEach(v => ret.add(v));
      S.push({ stage: "cost", title: `All ${calls.length} calls finished: f(${n}) = ${root.val}`, text: `The recursive version recomputes the same values again and again (look how often small f(k) appear): the number of calls grows exponentially, while the loop needs only ${n - 1} additions.`, view: show(calls.length - 1, ret) });
      return S;
    }
  });
})();
