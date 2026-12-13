/* DSA Lab 08: inserting and deleting at both ends of a singly, doubly or circular linked list */
(function () {
  const { list } = DS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ins", label: "Insert" }, { id: "del", label: "Delete" }],
    legend: [["p", "New or changed node"], ["k", "References (start, end)"]],
    fields: [{ id: "kind", label: "List type", value: "Singly linked", type: "select", options: ["Singly linked", "Doubly linked", "Circular singly"] }],
    build(v) {
      const kind = v.kind === "Doubly linked" ? "double" : v.kind === "Circular singly" ? "circular" : "single";
      let L = [];
      const S = [];
      const show = (fresh = -1, gone = null) => list(L.map((x, i) => ({ v: x, cls: i === fresh ? "p on" : "" })), { kind, labels: { start: 0, end: L.length - 1 }, fresh, gone });
      const ops = [["ins", "insertAtStart(20)", () => { L.unshift(20); return 0; }, "The list is empty, so the new node is both start and end."],
                   ["ins", "insertAtStart(10)", () => { L.unshift(10); return 0; }, kind === "double" ? "New node: next → old start, old start's previous → new node, start = new node. O(1)." : kind === "circular" ? "New node points to the old start, start moves to it, and end.next is updated to keep the circle closed." : "The new node's next refers to the old start, then start refers to the new node. O(1)."],
                   ["ins", "insertAtEnd(30)", () => { L.push(30); return L.length - 1; }, kind === "double" ? "New node's previous → old end, old end's next → new node, end = new node." : kind === "circular" ? "Old end points to the new node, end moves to it, and the new end points back to start." : "With an end reference this is O(1): end.next = new node, end = new node."],
                   ["ins", "insertAtEnd(40)", () => { L.push(40); return L.length - 1; }, "Same again."],
                   ["del", "deleteFromStart()", () => L.shift(), kind === "circular" ? "start moves to the second node and end.next is updated to the new start." : "start simply moves to the second node; the old first node is no longer referenced and the garbage collector frees it."],
                   ["del", "deleteFromEnd()", () => L.pop(), kind === "double" ? "Easy in a doubly linked list: end = end.previous and end.next = null. O(1)." : "The list must be walked from start to find the node before end (O(n)), whose next becomes " + (kind === "circular" ? "start." : "null.")]];
      S.push({ stage: "ins", title: `An empty ${v.kind.toLowerCase()} list`, text: "start and end are both null.", view: show() });
      ops.forEach(([stage, name, fn, text]) => {
        const r = fn();
        S.push({ stage, title: name, text, view: stage === "ins" ? show(r) : show(-1, r) });
      });
      return S;
    }
  });
})();
