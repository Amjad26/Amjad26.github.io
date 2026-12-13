/* OS Lab 11: a pipe carries bytes from the parent's write end to the child's read end */
(function () {
  const { term, note } = OS;
  const MSG = ["first message", "second message", "goodbye"];
  function draw(buf, act, closedW) {
    let s = `<g class="fx-box p ${act === "w" ? "on" : ""}"><rect x="10" y="40" width="120" height="60" rx="10"/><text x="70" y="62" class="osv-t osv-b">parent</text><text x="70" y="82" class="osv-s">writes fd[1]</text></g>`;
    s += `<g class="fx-box k ${act === "r" ? "on" : ""}"><rect x="430" y="40" width="120" height="60" rx="10"/><text x="490" y="62" class="osv-t osv-b">child</text><text x="490" y="82" class="osv-s">reads fd[0]</text></g>`;
    s += `<rect x="150" y="52" width="260" height="36" rx="18" fill="none" stroke="var(--line)" stroke-width="2"/><text x="280" y="112" class="osv-s">kernel pipe buffer</text>`;
    s += `<path d="M130 70H150" class="osv-l ${closedW ? "" : "on"}" ${closedW ? 'stroke-dasharray="4 4"' : ""}/><path d="M410 70H430" class="osv-l on"/>`;
    buf.forEach((m, i) => s += `<g class="fx-box c"><rect x="${160 + i * 82}" y="58" width="76" height="24" rx="6"/><text x="${198 + i * 82}" y="70" class="osv-s">${m.split(" ")[0]}</text></g>`);
    return FX.svg(560, 124, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "setup", label: "pipe and fork" }, { id: "flow", label: "Data flows" }, { id: "end", label: "End of data" }],
    legend: [["c", "Bytes in the pipe"]],
    fields: [],
    build() {
      const S = [], lines = [];
      S.push({ stage: "setup", title: "pipe(fd) before fork()", text: "The kernel creates the pipe and returns fd[0] (read) and fd[1] (write). After fork the child has copies of both.", view: draw([], null, false) });
      S.push({ stage: "setup", title: "Each side closes the end it does not use", text: "The parent closes fd[0], the child closes fd[1]. Data can now flow only parent → child.", view: draw([], null, false) });
      MSG.forEach(m => {
        lines.push(`parent wrote: ${m}`);
        S.push({ stage: "flow", title: `write(fd[1], "${m}")`, text: "The bytes wait in the kernel's buffer until someone reads them.", view: draw([m], "w", false) + term(lines.slice()) });
        lines.push(`child read: ${m}`);
        S.push({ stage: "flow", title: `read(fd[0]) returns "${m}"`, text: "The child was blocked in read(); it wakes up with the data.", view: draw([], "r", false) + term(lines.slice()) });
      });
      S.push({ stage: "end", title: "close(fd[1]): read() returns 0", text: "With every write end closed, the child's next read() returns 0, meaning end of file, and its loop ends. The parent then waits for it.", view: draw([], "r", true) + note("If the child had kept its own copy of fd[1] open, read() would wait forever: that is why unused ends must be closed.") });
      return S;
    }
  });
})();
