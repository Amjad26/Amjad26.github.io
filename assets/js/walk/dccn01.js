/* DCCN Lab 01: a subnet calculator that shows each step, from binary to the list of subnets */
(function () {
  const { tbl, note } = OS;
  const ip2n = s => {
    const p = String(s).trim().split(".");
    if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || +x > 255)) throw new Error("Type an IPv4 address such as 192.168.0.0");
    return p.reduce((a, x) => a * 256 + +x, 0);
  };
  const n2ip = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join(".");
  const bin = n => [24, 16, 8, 0].map(s => (Math.floor(n / 2 ** s) % 256).toString(2).padStart(8, "0")).join(".");
  const maskN = p => p === 0 ? 0 : (2 ** 32 - 2 ** (32 - p));
  function bits(n, p) { // binary with the network bits marked
    const raw = bin(n).replace(/\./g, "");
    let out = "", k = 0;
    for (const c of raw) { out += (k < p ? `<b class="nb">${c}</b>` : `<i class="hb">${c}</i>`) + (k % 8 === 7 && k < 31 ? "." : ""); k++; }
    return `<code class="bits">${out}</code>`;
  }
  StepLab.mount(document.getElementById("calc"), {
    stages: [{ id: "bin", label: "Binary" }, { id: "net", label: "Network and broadcast" }, { id: "list", label: "All subnets" }],
    legend: [["p", "Network bits"], ["k", "Host bits"]],
    fields: [{ id: "a", label: "IP address", value: "192.168.0.62", width: "11em" }, { id: "p", label: "Prefix (/27)", value: "27", width: "4em" }, { id: "b", label: "Split from (/24)", value: "24", width: "4em" }],
    build(v) {
      const a = ip2n(v.a), p = +String(v.p).replace("/", ""), b = +String(v.b).replace("/", "");
      if (!(p >= 1 && p <= 30)) throw new Error("Use a prefix from /1 to /30");
      if (!(b >= 0 && b <= p)) throw new Error("The block you split from must be the same size or bigger, so its prefix must be /" + p + " or less");
      const m = maskN(p), size = 2 ** (32 - p), net = a - (a % size), bc = net + size - 1, hosts = size - 2;
      const pnet = a - (a % 2 ** (32 - b)), count = 2 ** (p - b);
      const steps = [];
      steps.push({ stage: "bin", title: `/${p} means ${p} network bits`, text: `The prefix says the first <b>${p}</b> of the 32 bits are the network part and the last <b>${32 - p}</b> are the host part. Written as a mask, that is ${p} ones followed by ${32 - p} zeros.`,
        view: tbl(["", "Dotted decimal", "Binary"], [["Address", n2ip(a), bin(a)], ["Mask", n2ip(m), bin(m)]]) + `<p class="bitline">Address: ${bits(a, p)}</p>` });
      steps.push({ stage: "net", title: "Network address: keep the network bits, zero the host bits", text: `ANDing the address with the mask keeps the network bits and sets the ${32 - p} host bits to 0. That gives the subnet's own address, which no host can use.`,
        view: `<p class="bitline">Network: ${bits(net, p)}</p>` + note(`Network address: <b>${n2ip(net)}/${p}</b>`) });
      steps.push({ stage: "net", title: "Broadcast address: set every host bit to 1", text: "The last address of the subnet, with all host bits 1, is its broadcast address. A packet sent to it reaches every host in the subnet.",
        view: `<p class="bitline">Broadcast: ${bits(bc, p)}</p>` + note(`Broadcast address: <b>${n2ip(bc)}</b>`) });
      steps.push({ stage: "net", title: `${hosts.toLocaleString()} usable hosts`, text: `With ${32 - p} host bits there are 2<sup>${32 - p}</sup> = ${size.toLocaleString()} addresses. Take away the network and broadcast addresses and ${hosts.toLocaleString()} are left for hosts. The router usually takes the first one.`,
        view: tbl(["Network", "First host", "Last host", "Broadcast", "Hosts"], [[`${n2ip(net)}/${p}`, n2ip(net + 1), n2ip(bc - 1), n2ip(bc), hosts.toLocaleString()]]) });
      if (count > 1) {
        const show = Math.min(count, 16), rows = [];
        for (let i = 0; i < show; i++) { const s = pnet + i * size; rows.push([i, `${n2ip(s)}/${p}`, n2ip(s + 1) + " – " + n2ip(s + size - 2), n2ip(s + size - 1)]); }
        const mine = (net - pnet) / size;
        steps.push({ stage: "list", title: `${n2ip(pnet)}/${b} gives ${count.toLocaleString()} subnets of /${p}`, text: `Borrowing ${p - b} bit${p - b > 1 ? "s" : ""} from the /${b} block makes 2<sup>${p - b}</sup> = ${count.toLocaleString()} subnets, each ${size.toLocaleString()} addresses apart.` + (count > show ? ` The first ${show} are shown.` : "") + (mine < show ? ` Your address is in subnet ${mine}.` : ""),
          view: tbl(["#", "Subnet", "Hosts", "Broadcast"], rows, { row: i => i === mine ? "hl" : "" }) });
      }
      return steps;
    }
  });
})();
