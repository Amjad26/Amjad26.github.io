/* DSA Lab 15: AVL insertion, with heights and the rotations that keep the tree balanced */
(function () {
  const { tree } = DS;
  const h = t => t ? t.h : -1, fix = t => { t.h = Math.max(h(t.l), h(t.r)) + 1; };
  const clone = t => t && { v: t.v, h: t.h, l: clone(t.l), r: clone(t.r) };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ins", label: "Insert" }, { id: "rot", label: "Rotations" }, { id: "done", label: "Result" }],
    legend: [["p", "New node"], ["c", "Unbalanced node"], ["on", "After rotation"]],
    fields: [{ id: "keys", label: "Keys to insert", value: "30 80 50 40 20 60 70 10 90 95", width: "17rem" }],
    tip: "The numbers under each node are its balance factor: height(left) − height(right).",
    build(v) {
      const keys = v.keys.trim().split(/[\s,]+/).map(Number);
      if (keys.length < 2 || keys.length > 14 || keys.some(x => !Number.isInteger(x)) || new Set(keys).size !== keys.length) throw new Error("Type 2 to 14 different whole numbers.");
      const S = []; let root = null, rotations = 0, events = [];
      const rotR = t => { const l = t.l; t.l = l.r; l.r = t; fix(t); fix(l); return l; };   // rotate with left child
      const rotL = t => { const r = t.r; t.r = r.l; r.l = t; fix(t); fix(r); return r; };   // rotate with right child
      const balanceNote = t => { const n = {}; (function w(x) { if (!x) return; n[x.v] = "bf " + (h(x.l) - h(x.r)); w(x.l); w(x.r); })(t); return n; };
      function insert(t, k) {
        if (!t) return { v: k, h: 0, l: null, r: null };
        if (k < t.v) t.l = insert(t.l, k); else t.r = insert(t.r, k);
        fix(t);
        const bf = h(t.l) - h(t.r);
        if (Math.abs(bf) === 2) {
          const before = { v: t.v, bf };
          let kind;
          if (bf === 2) { if (k < t.l.v) { kind = "left-left: single rotation right"; t = rotR(t); } else { kind = "left-right: rotate the left child left, then this node right"; t.l = rotL(t.l); t = rotR(t); } }
          else { if (k > t.r.v) { kind = "right-right: single rotation left"; t = rotL(t); } else { kind = "right-left: rotate the right child right, then this node left"; t.r = rotR(t.r); t = rotL(t); } }
          events.push({ node: before.v, bf, kind, newTop: t.v }); rotations++;
        }
        return t;
      }
      keys.forEach(k => {
        events = [];
        // show the plain BST insertion first if a rotation is coming
        const probe = clone(root); const plain = (function ins(t) { if (!t) return { v: k, h: 0, l: null, r: null }; if (k < t.v) t.l = ins(t.l); else t.r = ins(t.r); fix(t); return t; })(probe);
        root = insert(root, k);
        if (events.length) {
          const e = events[0];
          S.push({ stage: "rot", title: `insert ${k}: node ${e.node} is out of balance`, text: `After the ordinary insertion, node ${e.node} has balance factor ${e.bf > 0 ? "+" : ""}${e.bf}: one subtree is two levels taller. Case: ${e.kind}.`, view: tree(plain, { hi: { [k]: "p fresh", [e.node]: "c" }, note: balanceNote(plain) }) });
          S.push({ stage: "rot", title: `Rotate: ${e.newTop} moves up`, text: `After the rotation every balance factor is −1, 0 or +1 again, and the keys are still in order. Height: ${root.h}.`, view: tree(clone(root), { hi: { [e.newTop]: "on", [k]: "p" }, note: balanceNote(root) }) });
        } else S.push({ stage: "ins", title: `insert ${k}`, text: "Inserted like an ordinary BST key. Every node still has balance factor −1, 0 or +1, so no rotation is needed.", view: tree(clone(root), { hi: { [k]: "p fresh" }, note: balanceNote(root) }) });
      });
      S.push({ stage: "done", title: `${keys.length} keys, ${rotations} rotation${rotations === 1 ? "" : "s"}, height ${root.h}`, text: `An unbalanced BST could be as tall as ${keys.length - 1} with these keys in a bad order; the AVL tree stays at height O(log n).`, view: tree(clone(root), { note: balanceNote(root) }) });
      return S;
    }
  });
})();
