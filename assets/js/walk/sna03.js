/* SNA Lab 03: how chmod's three digits become rwx permissions */
(function () {
  const { term, tbl, note } = OS;
  const WHO = ["Owner (u)", "Group (g)", "Others (o)"];
  const rwx = d => (d & 4 ? "r" : "-") + (d & 2 ? "w" : "-") + (d & 1 ? "x" : "-");
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "split", label: "Split the digits" }, { id: "bits", label: "Each digit" }, { id: "result", label: "Result" }],
    legend: [],
    fields: [{ id: "m", label: "Mode (3 digits, 0 to 7)", value: "754", width: "6em" }, { id: "f", label: "Folder", value: "share", width: "8em" }],
    build(v) {
      const m = String(v.m).trim(), f = String(v.f).trim() || "share";
      if (!/^[0-7]{3}$/.test(m)) throw new Error("Type three digits, each from 0 to 7, for example 754.");
      if (!/^[\w.-]+$/.test(f)) throw new Error("Use a simple folder name, for example share.");
      const d = m.split("").map(Number), S = [];
      S.push({ stage: "split", title: `chmod ${m} ${f}`, text: "Each digit sets the permissions of one class of user: the first for the owner, the second for the group, the third for everyone else.", view: tbl(["Digit", "Applies to"], d.map((x, i) => [x, WHO[i]])) });
      d.forEach((x, i) => {
        const parts = [[4, "r", "read"], [2, "w", "write"], [1, "x", "execute"]].filter(([b]) => x & b);
        S.push({ stage: "bits", title: `${WHO[i]}: ${x} = ${rwx(x)}`, text: x ? `${x} = ${parts.map(p => p[0]).join(" + ")}: ${parts.map(p => p[2]).join(", ")}.` : "0 means no permission at all.", view: tbl(["Value", "4 (r)", "2 (w)", "1 (x)"], [[x, x & 4 ? "r" : "-", x & 2 ? "w" : "-", x & 1 ? "x" : "-"]], { title: WHO[i] }) + note("For a folder, <b>r</b> lists the names in it, <b>w</b> creates and deletes files in it, and <b>x</b> lets you cd into it.") });
      });
      const s = "d" + d.map(rwx).join("");
      S.push({ stage: "result", title: s, text: "ls -ld shows the permissions after the d that marks a directory.", view: term([[`root@server:~# chmod ${m} ${f}`, "p"], [`root@server:~# ls -ld ${f}`, "p"], `${s} 2 root root 4096 Dec 14 10:15 ${f}`]) });
      return S;
    }
  });
})();
