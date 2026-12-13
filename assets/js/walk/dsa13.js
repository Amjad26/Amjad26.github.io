/* DSA Lab 13: the four traversals of the lab's binary tree, node by node */
(function () {
  const { tree, strip } = DS;
  const ARR = ["E", "C", "G", "A", "D", "F", "H", null, "B"];
  const build = i => i < ARR.length && ARR[i] ? { v: ARR[i], l: build(2 * i + 1), r: build(2 * i + 2) } : null;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "build", label: "Build" }, { id: "walk", label: "Traverse" }, { id: "done", label: "Result" }],
    legend: [["on", "Current node"], ["p", "Visited (printed)"]],
    fields: [{ id: "t", label: "Traversal", value: "inorder", type: "select", options: ["preorder", "inorder", "postorder", "level order"] }],
    build(v) {
      const root = build(0), S = [], out = [], order = {}, hi = {};
      S.push({ stage: "build", title: "buildTree(0) from the array", text: "The array is E C G A D F H − B: the children of index i are at 2i + 1 and 2i + 2, and null means no node. So E is the root, C and G its children, and B is the right child of A.", view: tree(root) + `<div class="dsa-strip"><span class="ds-t">array</span>${ARR.map((x, i) => `<span class="ds-v ${x ? "" : ""}">${i}:${x || "−"}</span>`).join("")}</div>` });
      const visit = (n, why) => { out.push(n.v); order[n.v] = out.length; hi[n.v] = "p"; const h = { ...hi, [n.v]: "on" }; S.push({ stage: "walk", title: `Visit ${n.v}`, text: why, view: tree(root, { hi: h, order }) + strip("output", out, { fresh: out.length - 1 }) }); };
      const how = { preorder: "node, then left subtree, then right subtree", inorder: "left subtree, then node, then right subtree", postorder: "left subtree, then right subtree, then node", "level order": "level by level, left to right, using a queue" }[v.t];
      if (v.t === "level order") {
        const q = [root];
        while (q.length) {
          const n = q.shift();
          if (n.l) q.push(n.l); if (n.r) q.push(n.r);
          visit(n, `Remove ${n.v} from the front of the queue, print it and add its children. Queue now: ${q.map(x => x.v).join(" ") || "empty"}.`);
        }
      } else {
        (function rec(n) {
          if (!n) return;
          if (v.t === "preorder") visit(n, `Preorder prints ${n.v} as soon as it arrives, before its subtrees.`);
          rec(n.l);
          if (v.t === "inorder") visit(n, `${n.l ? "The left subtree of " + n.v + " is finished" : n.v + " has no left child"}, so print ${n.v}, then go right.`);
          rec(n.r);
          if (v.t === "postorder") visit(n, `Both subtrees of ${n.v} are finished, so print it last.`);
        })(root);
      }
      S.push({ stage: "done", title: `${v.t}: ${out.join(" ")}`, text: `Rule: ${how}.${v.t === "inorder" ? " Inorder of this tree is alphabetical because it is a binary search tree." : ""}`, view: tree(root, { hi, order }) + strip("output", out) });
      return S;
    }
  });
})();
