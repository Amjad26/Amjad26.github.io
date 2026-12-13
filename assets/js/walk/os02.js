/* OS Lab 02: the stages of installing and starting an operating system */
(function () {
  const { note } = OS;
  const M = { "Virtual machine": ["Install VirtualBox on the host", "Create a VM: RAM, CPUs, virtual disk", "Attach the Ubuntu ISO and start it", "Installer: language, keyboard, erase the virtual disk", "Choose time zone, user and password", "Restart, remove the ISO, log in"],
    "USB stick": ["Download the ISO", "Write it to a USB stick (Rufus / balenaEtcher)", "Restart and open the boot menu (F12)", "Boot from the USB and try or install", "Choose disk, time zone, user", "Restart into the installed system"],
    "Dual boot": ["Back up and shrink the Windows partition", "Boot the Ubuntu USB", "Choose 'Install alongside Windows'", "The installer adds GRUB, the boot menu", "Finish and restart", "Pick Ubuntu or Windows at every start"] };
  function chain(steps, k) {
    let s = "";
    steps.forEach((t, i) => { const y = 12 + i * 34, on = i === k, done = i < k;
      s += `<g class="fx-box ${on ? "p on" : done ? "p" : "dim"}"><rect x="40" y="${y}" width="480" height="26" rx="7"/><text x="280" y="${y + 13}" class="osv-t">${i + 1}. ${t}</text></g>`; });
    return FX.svg(560, 220, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "prep", label: "Prepare" }, { id: "inst", label: "Install" }, { id: "boot", label: "First boot" }],
    legend: [["p", "Done or doing now"]],
    fields: [{ id: "m", label: "Method", value: "Virtual machine", type: "select", options: Object.keys(M) }],
    build(v) {
      const st = M[v.m];
      const S = st.map((t, i) => ({ stage: i < 2 ? "prep" : i < 5 ? "inst" : "boot", title: t, text: i === 0 ? `Installing with: ${v.m}.` : i === st.length - 1 ? "The system is installed. Open a terminal and run uname -a to check it." : "", view: chain(st, i) }));
      S.push({ stage: "boot", title: "What happens at every start", text: "Firmware (BIOS/UEFI) finds the boot loader, GRUB loads the Linux kernel from /boot, the kernel starts systemd (PID 1), and systemd starts the services and the login screen.",
        view: note("<b>Firmware</b> → <b>GRUB</b> → <b>kernel</b> (vmlinuz) → <b>systemd</b>, PID 1 → services → <b>login</b>", "ok") });
      return S;
    }
  });
})();
