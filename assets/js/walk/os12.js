/* OS Lab 12: two unrelated programs meet at a named pipe in the file system */
(function () {
  const { term, row, note } = OS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "make", label: "mkfifo" }, { id: "open", label: "open blocks" }, { id: "talk", label: "Messages" }, { id: "end", label: "Close" }],
    legend: [],
    fields: [{ id: "first", label: "Started first", value: "writer", type: "select", options: ["writer", "reader"] }],
    build(v) {
      const W = [["me@vm:~$ ./writer", "p"]], R = [["me@vm:~$ ./reader", "p"]], S = [];
      const show = () => row(term(W.slice(), "Terminal 1: writer"), term(R.slice(), "Terminal 2: reader"));
      S.push({ stage: "make", title: "mkfifo(\"/tmp/myfifo\", 0666)", text: "A named pipe appears in the file system. ls -l shows it with type p. Its data never touches the disk.", view: note("<code>prw-rw-rw- 1 me me 0 Dec 13 23:10 /tmp/myfifo</code>") + show() });
      const f = v.first, o = f === "writer" ? "reader" : "writer";
      (f === "writer" ? W : R).push(["(open() is waiting…)", "dim"]);
      S.push({ stage: "open", title: `The ${f} opens the FIFO and blocks`, text: `open() for ${f === "writer" ? "writing waits for a reader" : "reading waits for a writer"}. The program just sits there.`, view: show() });
      (f === "writer" ? W : R).pop();
      S.push({ stage: "open", title: `The ${o} opens it: both continue`, text: "Now both ends are open, so both open() calls return. Neither program is the other's parent; they found each other by the name.", view: show() });
      ["Hello from program 1", "The FIFO is a file in /tmp", "bye"].forEach(m => { W.push(`sent: ${m}`); R.push(["received: " + m, "in"]); S.push({ stage: "talk", title: `“${m}”`, text: "write() in one program, read() in the other, in the same order.", view: show() }); });
      W.push(["me@vm:~$", "p"]); R.push(["me@vm:~$", "p"]);
      S.push({ stage: "end", title: "The writer closes; the reader's read() returns 0", text: "The reader stops and calls unlink() to remove /tmp/myfifo.", view: show() });
      return S;
    }
  });
})();
