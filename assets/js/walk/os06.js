/* OS Lab 06: fork, execve, wait and exit on a timeline of two processes */
(function () {
  const { term, note } = OS;
  const EV = [
    [0, "parent", "getpid() = 9062, getppid() = 9061", "The program asks the kernel for its own ID and its parent's (the shell)."],
    [1, "fork", "fork() → 9063 in the parent, 0 in the child", "The kernel copies the process. From here two processes run the same code; only fork's return value differs."],
    [2, "child", "getpid() = 9063, getppid() = 9062", "The child's parent is the original process."],
    [2, "parent", "wait(&status) … blocked", "The parent sleeps until a child ends."],
    [3, "exec", "execve(\"/bin/ls\", …)", "The child's program is replaced by ls. Same PID, new code: the rest of our program never runs in the child."],
    [4, "child", "ls prints, then exit(0)", "ls finishes and calls exit; the kernel keeps its status for the parent."],
    [5, "parent", "wait returns 9063, status 0", "The parent wakes, collects the status, and continues."]];
  function lanes(k) {
    let s = `<text x="20" y="40" class="osv-s" style="text-anchor:start">parent 9062</text><text x="20" y="130" class="osv-s" style="text-anchor:start">child 9063</text><path d="M110 40H540" class="osv-l"/>`;
    if (k >= 1) s += `<path d="M180 40 C 200 40, 200 130, 220 130H${k >= 5 ? 460 : 540}" class="osv-l on"/>`;
    EV.slice(0, k + 1).forEach(([col, who, txt], i) => { const x = 120 + col * 80, y = who === "child" || who === "exec" ? 130 : 40, on = i === k;
      s += `<g class="fx-box ${who === "exec" ? "c" : who === "fork" ? "k" : "p"} ${on ? "on" : ""}"><rect x="${x}" y="${y - 13}" width="74" height="26" rx="6"/><text x="${x + 37}" y="${y}" class="osv-s">${who}</text></g>`; });
    return FX.svg(560, 170, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "fork", label: "fork" }, { id: "exec", label: "execve" }, { id: "wait", label: "wait and exit" }],
    legend: [["k", "fork"], ["c", "execve"], ["p", "running"]],
    fields: [],
    build() {
      return EV.map((e, i) => ({ stage: i < 3 ? "fork" : i < 5 ? "exec" : "wait", title: e[2], text: e[3], view: lanes(i) + (i === EV.length - 1 ? term([["me@vm:~$ ./syscalls", "p"], "Parent: my PID is 9062, my parent (the shell) is 9061", "Child:  my PID is 9063, my parent is 9062", "Child:  replacing myself with the ls program...", "-rw-r--r-- 1 me me 17 Dec 13 23:07 lab6.txt", "Parent: child 9063 has finished, exit status 0"]) : "") }));
    }
  });
})();
