/* DCCN Lab 15: an IPv6 address tool that expands or compresses an address step by step and names its type */
(function () {
  const { esc } = StepLab, { tbl, note } = OS;
  function expand(s) {
    s = String(s).trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/%.*$/, "").replace(/\/\d+$/, "");
    if (!/^[0-9a-f:]+$/.test(s)) throw new Error("Use only hexadecimal digits (0-9, a-f) and colons");
    const dc = s.split("::");
    if (dc.length > 2) throw new Error(":: can be used only once in an address");
    const L = dc[0] ? dc[0].split(":") : [], R = dc.length === 2 && dc[1] ? dc[1].split(":") : [];
    if ([...L, ...R].some(h => h === "" || h.length > 4)) throw new Error("Each hextet has one to four hexadecimal digits");
    const miss = 8 - L.length - R.length;
    if (dc.length === 1 && miss !== 0) throw new Error("A full address has eight hextets; this one has " + L.length);
    if (dc.length === 2 && miss < 1) throw new Error(":: must stand for at least one hextet of zeros");
    return { hex: [...L, ...Array(dc.length === 2 ? miss : 0).fill("0"), ...R].map(h => h.padStart(4, "0")), had: dc.length === 2, miss };
  }
  function zeroRun(h) { // longest run of two or more zero hextets (first one if equal)
    let best = [-1, 0], i = 0;
    while (i < 8) { if (h[i] === "0") { let j = i; while (j < 8 && h[j] === "0") j++; if (j - i > best[1]) best = [i, j - i]; i = j; } else i++; }
    return best[1] >= 2 ? best : [-1, 0];
  }
  function kind(full) {
    const v = parseInt(full[0], 16), all = full.join("");
    if (/^0+$/.test(all)) return ["Unspecified", "::/128", "No address yet, used as a source while a host gets one"];
    if (/^0{31}1$/.test(all)) return ["Loopback", "::1/128", "The host itself, like 127.0.0.1 in IPv4"];
    if (v >= 0xff00) return ["Multicast", "FF00::/8", "One packet to a group of interfaces. FF02::1 is all nodes and FF02::2 all routers on the link"];
    if (v >= 0xfe80 && v <= 0xfebf) return ["Link-local", "FE80::/10", "Valid only on the local link; every IPv6 interface makes one for itself"];
    if (v >= 0xfec0 && v <= 0xfeff) return ["Site-local (no longer used)", "FEC0::/10", "Replaced by unique-local addresses"];
    if (v >= 0xfc00 && v <= 0xfdff) return ["Unique-local", "FC00::/7", "Private addresses for use inside a site, not routed on the Internet"];
    if (v >= 0x2000 && v <= 0x3fff) return [full[0] === "2001" && full[1] === "0db8" ? "Global unicast (documentation range)" : "Global unicast", full[0] === "2001" && full[1] === "0db8" ? "2001:DB8::/32" : "2000::/3", full[0] === "2001" && full[1] === "0db8" ? "Set aside for examples and books, never used on the Internet" : "Routable on the Internet, handed out through IANA and the regional registries"];
    if (v <= 0x00ff) return ["Special (reserved)", "::/8", "Reserved, for example IPv4-mapped addresses ::FFFF:a.b.c.d"];
    return ["Reserved", "", "Not yet given a use by IANA"];
  }
  StepLab.mount(document.getElementById("ipv6"), {
    stages: [{ id: "full", label: "Full form" }, { id: "short", label: "Short form" }, { id: "type", label: "Type" }],
    legend: [["p", "Leading zeros removed"], ["k", "Replaced by ::"]],
    fields: [{ id: "a", label: "IPv6 address (full or short)", value: "FE80:0000:0000:0001:0000:60BB:008E:7402", width: "26em" }],
    build(v) {
      const { hex, had, miss } = expand(v.a), steps = [];
      const fullStr = hex.join(":").toUpperCase();
      steps.push({ stage: "full", title: "Eight hextets of four digits", text: (had ? `The :: stands for the hextets that are not written: here <b>${miss}</b> hextet${miss > 1 ? "s" : ""} of 0000, so that there are eight in all. ` : "") + "Every hextet is written with all four digits, padding with leading zeros. This is the full (preferred) form, 32 hexadecimal digits for 128 bits.",
        view: tbl(hex.map((_, i) => "Hextet " + (i + 1)), [hex.map(h => h.toUpperCase())]) + note(`Full form: <code>${esc(fullStr)}</code>`) });
      const short = hex.map(h => h.replace(/^0+(?=.)/, ""));
      steps.push({ stage: "short", title: "Rule 1: leave out the leading zeros", text: "In each hextet the zeros at the front can go; zeros at the end must stay, because they change the value. A hextet of 0000 becomes a single 0.",
        view: tbl(hex.map((_, i) => "Hextet " + (i + 1)), [hex.map(h => h.toUpperCase()), short.map(h => h.toUpperCase())], { cell: (i, j) => i === 1 && short[j] !== hex[j] ? "hl" : "" }) });
      const [at, len] = zeroRun(short);
      let comp;
      if (at < 0) {
        comp = short.join(":");
        steps.push({ stage: "short", title: "Rule 2: no run of zero hextets to replace", text: short.includes("0") ? "There is only a single 0 hextet. By convention it stays as 0, because :: should replace two or more zero hextets." : "No hextet is all zeros, so there is nothing to replace with ::.",
          view: note(`Short form: <code>${esc(comp.toUpperCase())}</code>`) });
      } else {
        comp = (short.slice(0, at).join(":") + "::" + short.slice(at + len).join(":"));
        steps.push({ stage: "short", title: `Rule 2: replace ${len} zero hextets with ::`, text: "One run of all-zero hextets can be written as a double colon. Use it only once, so the reader can work out how many zeros it stands for, and choose the longest run (or the first, if two are the same length).",
          view: tbl(short.map((_, i) => "Hextet " + (i + 1)), [short.map(h => h.toUpperCase())], { cell: (i, j) => j >= at && j < at + len ? "hl" : "" }) + note(`Short form: <code>${esc(comp.toUpperCase())}</code>`) });
      }
      const [t, pre, why] = kind(hex);
      steps.push({ stage: "type", title: t, text: `The first hextet, <b>${hex[0].toUpperCase()}</b>, shows the type. ${why}.`,
        view: tbl(["Full form", "Short form", "Type", "Prefix"], [[fullStr, comp.toUpperCase(), t, pre]]) });
      return steps;
    }
  });
})();
