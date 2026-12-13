/* DSA Lab 09: an array stack (top index) and a circular array queue (front and rear wrap around) */
(function () {
  const { cells } = DS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "stack", label: "Array stack" }, { id: "queue", label: "Circular queue" }],
    legend: [["p", "Item just added"], ["c", "Item just removed"], ["k", "top / front / rear"]],
    build() {
      const S = [];
      // stack of size 4, as in ArrayStackDemo
      const st = [null, null, null, null]; let top = -1;
      const sv = (hi = {}) => cells(st, { hi, ptr: top >= 0 ? [["top", top, "k"]] : [] });
      S.push({ stage: "stack", title: "new ArrayStack(4): top = −1", text: "An array of 4 cells; top = −1 means the stack is empty.", view: sv() });
      const ops = [["push", "A"], ["push", "B"], ["push", "C"], ["pop"], ["push", "D"], ["push", "E"], ["push", "F"], ["pop"], ["push", "G"], ["peek"]];
      ops.forEach(([op, x]) => {
        if (op === "push") {
          if (top === st.length - 1) { S.push({ stage: "stack", title: `push('${x}'): Stack is full`, text: "top is already the last index, so isFull() is true and nothing is added.", view: sv({ [top]: "c" }) }); return; }
          top++; st[top] = x;
          S.push({ stage: "stack", title: `push('${x}'): top = ${top}`, text: "top moves up one cell and the item goes there. O(1).", view: sv({ [top]: "p on fresh" }) });
        } else if (op === "pop") {
          const it = st[top]; st[top] = null; top--;
          S.push({ stage: "stack", title: `pop() returns '${it}'`, text: "The item at top is returned and top moves down: last in, first out.", view: sv({ [top + 1]: "c" }) });
        } else S.push({ stage: "stack", title: `peek() returns '${st[top]}'`, text: "peek looks at the top item without removing it.", view: sv({ [top]: "on" }) });
      });
      // circular queue of 5, as in QueueDemo
      const q = [null, null, null, null, null]; let front = -1, rear = -1, count = 0;
      const qv = (hi = {}) => cells(q, { hi, ptr: [["front", front, "p"], ["rear", rear, "c"]] });
      S.push({ stage: "queue", title: "new ArrayQueue(5)", text: "front = rear = −1 and count = 0. Items join at the rear and leave at the front.", view: qv() });
      const qops = [["ins", "A"], ["ins", "B"], ["ins", "C"], ["rem"], ["rem"], ["ins", "D"], ["ins", "E"], ["ins", "F"], ["rem"], ["ins", "G"]];
      qops.forEach(([op, x]) => {
        if (op === "ins") {
          let wrap = false;
          if (rear === q.length - 1 || rear === -1) { wrap = rear === q.length - 1; q[0] = x; rear = 0; if (front === -1) front = 0; } else q[++rear] = x;
          count++;
          S.push({ stage: "queue", title: `insert('${x}'): rear = ${rear}`, text: wrap ? "rear was at the last cell, so it <b>wraps around</b> to index 0, which is free because A and B have left." : "rear moves one cell right and the item goes there.", view: qv({ [rear]: "p on" }) });
        } else {
          const it = q[front]; q[front] = null;
          if (front === rear) front = rear = -1; else if (front === q.length - 1) front = 0; else front++;
          count--;
          S.push({ stage: "queue", title: `remove() returns '${it}'`, text: "The item at front leaves first: first in, first out. front moves right (and would wrap too).", view: qv() });
        }
      });
      S.push({ stage: "queue", title: `Queue size: ${count}`, text: "Without the wrap-around, the freed cells at the front could never be used again and the queue would report “full” too early.", view: qv() });
      return S;
    }
  });
})();
