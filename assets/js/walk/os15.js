/* OS Lab 15: the life of a kernel module, from make to rmmod */
(function () {
  const { term, note } = OS;
  const ST = [
    ["build", "make", ["make -C /lib/modules/6.8.0-49-generic/build M=/home/me/hello modules", "  CC [M]  hello.o", "  LD [M]  hello.ko"], "The Makefile hands the work to the kernel's own build system, which compiles hello.c against the kernel headers into hello.ko."],
    ["load", "sudo insmod hello.ko", [], "insmod copies the module into kernel space and calls its init function, hello_init(). Root rights are needed: module code runs with full power."],
    ["load", "lsmod | grep hello", ["hello                  12288  0"], "The module is listed with its size and the number of users (0)."],
    ["load", "sudo dmesg | tail -1", ["[ 2481.337912] hello: module loaded into the kernel"], "printk() wrote to the kernel ring buffer, not to the terminal; dmesg reads it back."],
    ["unload", "sudo rmmod hello", [], "rmmod calls hello_exit() and removes the code from the kernel."],
    ["unload", "sudo dmesg | tail -1", ["[ 2507.104286] hello: module removed, goodbye"], "The exit function's message is in the ring buffer too."]];
  function space(k) {
    const inK = k >= 1 && k <= 3;
    let s = `<rect x="10" y="10" width="540" height="56" rx="10" fill="none" stroke="var(--line)" stroke-width="1.5"/><text x="30" y="30" class="osv-s" style="text-anchor:start">user space: shell, make, insmod, dmesg</text>`;
    s += `<rect x="10" y="80" width="540" height="70" rx="10" fill="var(--key-bg)" stroke="var(--key)" stroke-width="1.5"/><text x="30" y="100" class="osv-s" style="text-anchor:start">kernel space</text>`;
    s += `<g class="fx-box ${inK ? "p on" : "dim"}"><rect x="${inK ? 220 : 220}" y="${inK ? 108 : 34}" width="120" height="30" rx="7"/><text x="280" y="${inK ? 123 : 49}" class="osv-t osv-b">hello.ko</text></g>`;
    s += `<g class="fx-box c"><rect x="400" y="108" width="140" height="30" rx="7"/><text x="470" y="123" class="osv-s">ring buffer${k >= 3 ? " ✎" : ""}</text></g>`;
    return FX.svg(560, 160, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "build", label: "Build" }, { id: "load", label: "Load" }, { id: "unload", label: "Remove" }],
    legend: [["p", "The module"]],
    fields: [],
    build() {
      const lines = [];
      return ST.map(([stage, cmd, out, why], k) => { lines.push([`me@vm:~/hello$ ${cmd}`, "p"], ...out); return { stage, title: cmd, text: why, view: space(k) + term(lines.slice(-10)) }; });
    }
  });
})();
