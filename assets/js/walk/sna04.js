/* SNA Lab 04: what GRUB does with each boot entry */
(function () {
  const K = "/vmlinuz-2.6.32-71.el6.i686";
  const cfg = {
    label: "Boot entry",
    nodes: { bios: [70, 60, "BIOS", "power on"], grub: [210, 60, "GRUB", "grub.conf", "k"], kernel: [350, 60, "Kernel", "vmlinuz"], init: [490, 60, "init", "runlevel"], disk: [210, 170, "/boot", "kernel, initrd"], out: [490, 170, "System", ""] },
    links: [["bios", "grub"], ["grub", "kernel"], ["kernel", "init"], ["grub", "disk"], ["init", "out"]],
    stages: [{ id: "menu", label: "The menu" }, { id: "load", label: "Load" }, { id: "run", label: "Run" }],
    legend: [["k", "GRUB"], ["p", "Running"]],
    cases: {
      "Red Hat Enterprise Linux (default)": [
        { stage: "menu", title: "BIOS starts GRUB", text: "GRUB reads <code>/boot/grub/grub.conf</code>. <code>timeout=10</code> waits ten seconds, then boots entry <code>default=0</code>, the first title.", path: ["bios", "grub"], tok: "boot" },
        { stage: "load", title: "Load the kernel and initrd", text: `<code>root (hd0,0)</code> is the first partition of the first disk. GRUB loads <code>kernel ${K} ro root=…</code> and the matching initrd.`, path: ["grub", "disk"], tok: "read" },
        { stage: "run", title: "The kernel starts init", text: "The kernel mounts the root file system read-only (<code>ro</code>), checks it, and starts init, which reads /etc/inittab: runlevel 5, graphical.", path: ["grub", "kernel", "init"], tok: "5", cls: { kernel: "p", init: "p" } },
        { stage: "run", title: "The login screen", text: "Every service set to start in runlevel 5 is running.", path: ["init", "out"], tok: "5", cls: { out: "p on" }, val: { out: "graphical login" } }],
      "Red Hat Recovery (single user)": [
        { stage: "menu", title: "Choose Red Hat Recovery", text: "This is the entry you add in the lab. It is the same kernel line with <code>single</code> at the end. Press a key during the countdown to see the menu.", path: ["bios", "grub"], tok: "menu" },
        { stage: "load", title: "Same kernel, one extra word", text: `<code>kernel ${K} ro root=… single</code>: GRUB passes everything after the file name to the kernel.`, path: ["grub", "disk"], tok: "single" },
        { stage: "run", title: "init starts runlevel 1", text: "The kernel hands <code>single</code> to init, which starts no network and no services, and gives a root shell without asking for a password.", path: ["grub", "kernel", "init"], tok: "1", cls: { kernel: "p", init: "p" } },
        { stage: "run", title: "A root prompt for repairs", text: "Use it to reset a forgotten root password (<code>passwd</code>) or fix a broken setting file, then <code>reboot</code>. Protect GRUB with a password so nobody else can do this.", path: ["init", "out"], tok: "1", cls: { out: "c on" }, val: { out: "root shell" }, term: [["sh-4.1# passwd root", "p"], "Changing password for user root.", ["sh-4.1# reboot", "p"]], tt: "Red Hat 6, single-user mode" }],
      "Edit the line with e": [
        { stage: "menu", title: "Highlight an entry and press e", text: "GRUB shows the entry's lines. Choose the kernel line and press e again to edit it, only for this one boot: grub.conf does not change.", path: ["bios", "grub"], tok: "e" },
        { stage: "load", title: "Type 1 or single at the end, press b", text: "b boots the edited entry.", path: ["grub", "disk"], tok: "b" },
        { stage: "run", title: "Single-user mode, once", text: "The next normal boot uses grub.conf as it is. This is why the lab adds a permanent Recovery entry instead.", path: ["grub", "kernel", "init", "out"], tok: "1", cls: { out: "c on" }, val: { out: "root shell" } }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
