/* DSA Lab 10: a stack and a queue made of linked nodes */
(function () {
  const { list } = DS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "stack", label: "Linked stack" }, { id: "queue", label: "Linked queue" }],
    legend: [["p", "New node"], ["k", "top / front / rear"]],
    build() {
      const S = [];
      let st = [];
      const sv = (fresh = -1, gone = null) => list(st.map((x, i) => ({ v: x, cls: i === fresh ? "p on" : "" })), { labels: { top: 0 }, fresh, gone });
      S.push({ stage: "stack", title: "An empty stack: top = null", text: "No array and no size limit: each push creates one node.", view: sv() });
      [["push", 20], ["push", 35], ["push", 40], ["pop"], ["push", 65], ["push", 70], ["push", 75], ["pop"], ["push", 90]].forEach(([op, x]) => {
        if (op === "push") { st.unshift(x); S.push({ stage: "stack", title: `push(${x})`, text: "p = new Node(item); p.next = top; top = p. The new node becomes the top and points to the old top.", view: sv(0) }); }
        else { const it = st.shift(); S.push({ stage: "stack", title: `pop() returns ${it}`, text: "tmp = top; top = top.next. The old top node is returned and later freed by the garbage collector.", view: sv(-1, it) }); }
      });
      let q = [];
      const qv = (fresh = -1, gone = null) => list(q.map((x, i) => ({ v: x, cls: i === fresh ? "p on" : "" })), { labels: { front: 0, rear: q.length - 1 }, fresh, gone });
      S.push({ stage: "queue", title: "An empty queue: front = rear = null", text: "The queue keeps two references, so both ends can be reached at once.", view: qv() });
      [["ins", "A"], ["ins", "B"], ["ins", "C"], ["ins", "D"], ["rem"], ["ins", "E"], ["ins", "F"], ["rem"]].forEach(([op, x]) => {
        if (op === "ins") { q.push(x); S.push({ stage: "queue", title: `insert('${x}')`, text: q.length === 1 ? "The first node is both front and rear." : "rear.next = p; rear = p. Joining at the rear is O(1).", view: qv(q.length - 1) }); }
        else { const it = q.shift(); S.push({ stage: "queue", title: `remove() returns '${it}'`, text: "front = front.next. Leaving at the front is O(1) too.", view: qv(-1, it) }); }
      });
      S.push({ stage: "queue", title: `size(): ${q.length}`, text: "Linked queues avoid both problems of the array version: they never fill up and never waste cells.", view: qv() });
      return S;
    }
  });
})();
