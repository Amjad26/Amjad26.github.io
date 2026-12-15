/* SNA Lab 01: planning the partitions of the 20 GB disk during the Red Hat installation */
(function () {
  const { note, term } = OS;
  const TOTAL = 20480;
  function disk(parts, on) {
    let x = 20, g = "";
    parts.forEach((p, i) => {
      const w = Math.max(54, Math.round(520 * p.mb / TOTAL));
      g += FX.box(x, 40, w - 4, 70, StepLab.esc(p.name), StepLab.esc(p.mb >= 1000 ? (p.mb / 1000).toFixed(p.mb % 1000 ? 1 : 0) + " GB" : p.mb + " MB"), { cls: (p.cls || "") + (i === on ? " on" : "") });
      g += `<text x="${x + (w - 4) / 2}" y="128" class="osv-s">${StepLab.esc(p.fs)}</text>`;
      x += w;
    });
    g += `<text x="20" y="20" class="osv-s" style="text-anchor:start">/dev/sda: 20 GB virtual disk (20480 MB)</text>`;
    return FX.svg(560, 150, g, 560);
  }
  const free = mb => ({ name: "free", mb, fs: "unpartitioned", cls: "dim" });
  function build(v) {
    const S = [], withBoot = v.c.startsWith("With"), parts = [];
    let left = TOTAL;
    S.push({ stage: "disk", title: "A new, empty disk", text: "The installer's <b>Create Custom Layout</b> screen starts with one block of free space. Nothing is written until you click <b>Write changes to disk</b>.", view: disk([free(TOTAL)]) });
    if (withBoot) {
      parts.push({ name: "/boot", mb: 500, fs: "ext4, sda1", cls: "k" }); left -= 500;
      S.push({ stage: "disk", title: "Add /boot: 500 MB, ext4", text: "A small partition for the kernel and GRUB's files (Lab 4). This is Red Hat's default layout and the one the manual's table lists.", view: disk(parts.concat([free(left)]), 0) });
    }
    parts.push({ name: "/", mb: 10000, fs: "ext4, " + (withBoot ? "sda2" : "sda1"), cls: "p" }); left -= 10000;
    S.push({ stage: "disk", title: "Add / (root): 10000 MB, ext4", text: "Tick <b>Force to be a primary partition</b>. Every program, setting and home folder lives here." + (withBoot ? "" : " Without a /boot partition, the kernel's folder /boot is just a folder on root."), view: disk(parts.concat([free(left)]), parts.length - 1) });
    parts.push({ name: "swap", mb: 4000, fs: "swap, " + (withBoot ? "sda3" : "sda2"), cls: "c" }); left -= 4000;
    S.push({ stage: "disk", title: "Add swap: 4000 MB", text: "Swap has no mount point. The kernel moves pages of memory that are not in use here when the 1 GB of RAM is full.", view: disk(parts.concat([free(left)]), parts.length - 1) });
    S.push({ stage: "disk", title: `${left} MB stay free`, text: "Free space can be partitioned later, for example for /home or for a second system.", view: disk(parts.concat([free(left)])) + note("Layout: " + parts.map(p => `<b>${p.name}</b> ${p.mb} MB`).join(", "), "ok") });
    S.push({ stage: "install", title: "Write changes to disk, then install", text: "The installer formats the partitions, installs GRUB on the disk's first sector, and copies the package groups you ticked (Desktop, servers, web server, database, system management).", view: disk(parts.concat([free(left)])) + note("Formatting <b>" + parts.map(p => p.name).join("</b>, <b>") + "</b> … installing packages … <b>Reboot</b>") });
    const mounts = parts.filter(p => p.name !== "swap").map(p => [`/dev/${p.fs.split(", ")[1]}  ${p.name}`]);
    S.push({ stage: "boot", title: "After the reboot: check the layout", text: "<code>df -h</code> lists the mounted file systems and <code>swapon -s</code> the swap partition. Shut down with <code>shutdown -h now</code>.", view: term([["[root@server ~]# df -h | grep sda", "p"], ...mounts.map(m => m[0]), ["[root@server ~]# swapon -s", "p"], `/dev/${parts[parts.length - 1].fs.split(", ")[1]}  partition  4095996  0  -1`], "Commands on Red Hat 6") });
    return S;
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "disk", label: "Partition the disk" }, { id: "install", label: "Install" }, { id: "boot", label: "First boot" }],
    legend: [["p", "Root"], ["k", "/boot"], ["c", "Swap"]],
    fields: [{ id: "c", label: "Layout", value: "Root and swap (the manual's steps)", type: "select", options: ["Root and swap (the manual's steps)", "With /boot (Red Hat's default)"] }],
    build
  });
})();
