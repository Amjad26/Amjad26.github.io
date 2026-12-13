/* OS Lab 01: the Linux directory tree, one top-level directory at a time */
(function () {
  const { term, note } = OS;
  const D = { bin: ["Essential programs every user runs", ["bash", "cat", "cp", "ls", "mkdir"]], etc: ["System-wide configuration (text files)", ["hostname", "passwd", "fstab", "os-release"]],
    home: ["One folder per user", ["me/Documents", "me/Pictures", "me/projects"]], dev: ["Devices, shown as files", ["sda", "tty", "null", "random"]],
    proc: ["Live information from the kernel, made in memory", ["1/", "cpuinfo", "meminfo", "uptime"]], tmp: ["Temporary files for everyone", ["(emptied at reboot)"]],
    usr: ["Installed software and libraries", ["bin/", "include/", "lib/", "share/"]], var: ["Data that grows: logs, mail, caches", ["log/syslog", "cache/", "mail/"]], boot: ["What starts the computer", ["vmlinuz", "initrd.img", "grub/"]] };
  const K = Object.keys(D);
  function tree(on) {
    const b = (x, y, w, t, cls) => `<g class="fx-box ${cls}"><rect x="${x}" y="${y}" width="${w}" height="30" rx="7"/><text x="${x + w / 2}" y="${y + 15}" class="osv-t">${t}</text></g>`;
    let s = b(250, 10, 60, "/", on ? "" : "on") + `<path d="M280 40V58M30 58H530" class="osv-l"/>`;
    K.forEach((k, i) => { const x = 8 + i * 61; s += `<path d="M${x + 25} 58V70" class="osv-l ${k === on ? "on" : ""}"/>` + b(x, 70, 52, k, k === on ? "p on" : k === "home" ? "k" : ""); });
    if (on) D[on][1].forEach((c, j) => { const i = K.indexOf(on), x = 8 + i * 61; s += `<text x="${Math.min(Math.max(x + 26, 70), 490)}" y="${125 + j * 17}" class="osv-s">${c}</text>`; });
    return FX.svg(560, 200, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "root", label: "The root" }, { id: "dir", label: "Directory" }, { id: "cmd", label: "Look inside" }],
    legend: [["p", "Selected"], ["k", "Your home"]],
    fields: [{ id: "d", label: "Directory", value: "etc", type: "select", options: K }],
    build(v) {
      const S = [], d = v.d;
      S.push({ stage: "root", title: "One tree, starting at /", text: "Linux has no drive letters. Every disk, folder and device hangs somewhere under the root directory, written /.", view: tree(null) });
      S.push({ stage: "dir", title: `/${d}: ${D[d][0]}`, text: `Some of what you find in /${d}.`, view: tree(d) });
      const cmd = d === "etc" ? ["cat /etc/hostname", "vm"] : d === "proc" ? ["head -2 /proc/cpuinfo", "processor : 0\nmodel name : Virtual CPU"] : [`ls /${d}`, D[d][1].join("  ")];
      S.push({ stage: "cmd", title: `Look inside with ${cmd[0].split(" ")[0]}`, text: "Any directory can be listed with ls, and text files read with cat or less.", view: term([[`me@vm:~$ ${cmd[0]}`, "p"]].concat(cmd[1].split("\n"))) + note(`Full path: <code>/${d}</code>. Your own files live in <code>/home/me</code>, shortened to <code>~</code>.`) });
      return S;
    }
  });
})();
