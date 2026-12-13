/* DSA Lab 14: inserting keys into a binary search tree, searching, and deleting a node with two children */
(function () {
  const { tree } = DS;
  const ins = (t, k) => !t ? { v: k, l: null, r: null } : (k < t.v ? (t.l = ins(t.l, k), t) : (t.r = ins(t.r, k), t));
  const pathTo = (t, k) => { const p = []; while (t) { p.push(t.v); if (k === t.v) break; t = k < t.v ? t.l : t.r; } return p; };
  const clone = t => t && { v: t.v, l: clone(t.l), r: clone(t.r) };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ins", label: "Insert" }, { id: "search", label: "Search" }, { id: "del", label: "Delete" }],
    legend: [["k", "Path followed"], ["p", "New / found node"], ["c", "Node being deleted"]],
    fields: [{ id: "keys", label: "Keys", value: "45 25 65 15 30 55 75 50 60", width: "16rem" }, { id: "s", label: "Search for", value: "60", type: "number", width: "5rem" }, { id: "d", label: "Delete", value: "55", type: "number", width: "5rem" }],
    build(v) {
      const keys = v.keys.trim().split(/[\s,]+/).map(Number), sk = parseInt(v.s, 10), dk = parseInt(v.d, 10);
      if (keys.length < 2 || keys.length > 12 || keys.some(x => !Number.isInteger(x)) || new Set(keys).size !== keys.length) throw new Error("Type 2 to 12 different whole numbers.");
      const S = []; let root = null;
      keys.forEach(k => {
        const path = pathTo(root, k); root = ins(root, k);
        const hi = Object.fromEntries(path.map(x => [x, "on"])); hi[k] = "p fresh";
        S.push({ stage: "ins", title: `insert ${k}`, text: path.length ? `${path.map((x, i) => `${k} ${k < x ? "<" : ">"} ${x}: go ${k < x ? "left" : "right"}`).join("; ")}. Then ${k} becomes a new leaf.` : `${k} is the first key, so it becomes the root.`, view: tree(clone(root), { hi, path: path.concat(k) }) });
      });
      const sp = pathTo(root, sk), found = sp[sp.length - 1] === sk;
      S.push({ stage: "search", title: `search(${sk}): ${found ? "found" : "not found"}`, text: `Compare and go left or right at each node: ${sp.join(" → ")}. ${found ? `Found after ${sp.length} comparisons.` : "The path ends at null, so the key is not in the tree."} Only one path from the root is checked: O(height).`, view: tree(clone(root), { hi: Object.fromEntries(sp.map(x => [x, x === sk ? "p" : "on"])), path: sp }) });
      // delete
      let p = root, parent = null; while (p && p.v !== dk) { parent = p; p = dk < p.v ? p.l : p.r; }
      if (!p) { S.push({ stage: "del", title: `delete(${dk}): not found`, text: "There is no such key, so nothing changes.", view: tree(clone(root)) }); return S; }
      if (p.l && p.r) {
        let sp2 = p, s = p.r; while (s.l) { sp2 = s; s = s.l; }
        S.push({ stage: "del", title: `delete(${dk}): it has two children`, text: `Find its inorder successor, the smallest key in its right subtree: go right once, then left as far as possible. That is ${s.v}.`, view: tree(clone(root), { hi: { [dk]: "c", [s.v]: "p" }, path: pathTo(root, s.v) }) });
        const sv = s.v;
        if (sp2 === p) sp2.r = s.r; else sp2.l = s.r;
        p.v = sv;
        S.push({ stage: "del", title: `Copy ${sv} up, then remove the old ${sv}`, text: `${sv} replaces ${dk}; the successor had at most a right child, which takes its place. The tree is still a binary search tree.`, view: tree(clone(root), { hi: { [sv]: "p fresh" } }) });
      } else {
        const child = p.l || p.r;
        S.push({ stage: "del", title: `delete(${dk}): ${child ? "one child" : "a leaf"}`, text: child ? `${dk} has one child, ${child.v}, which takes its place.` : `${dk} has no children, so it is simply unlinked.`, view: tree(clone(root), { hi: { [dk]: "c" } }) });
        if (!parent) root = child; else if (parent.l === p) parent.l = child; else parent.r = child;
        S.push({ stage: "del", title: `${dk} removed`, text: "The inorder traversal still gives the keys in sorted order.", view: tree(clone(root)) });
      }
      return S;
    }
  });
})();
