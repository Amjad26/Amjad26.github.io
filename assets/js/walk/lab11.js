/* Lab 11 walkthrough: three pings across the firewall, checked against the lab's three rules (first match wins) */
(function () {
  const { mount, esc } = StepLab;
  const H = { pc1: "10.1.1.2", pc2: "10.1.1.3", pc3: "10.1.1.4", pc4: "10.1.1.5" };
  const RULES = [
    { act: "Drop", proto: "ICMP", src: "10.1.1.3", dst: "10.1.1.2" },
    { act: "Deny", proto: "ICMP", src: "10.1.1.4", dst: "10.1.1.2" },
    { act: "Permit", proto: "Any", src: "Any", dst: "Any" },
  ];
  const POS = { pc1: [60, 110], fw: [230, 110], sw: [420, 110], pc2: [600, 40], pc3: [600, 110], pc4: [600, 180] };
  function net(from, phase, verdict) {
    // phase: 0 none, 1 packet at host, 2 packet at firewall, 3 delivered / blocked, 4 reply back
    const box = (k, label, sub) => { const [x, y] = POS[k]; const cls = (k === from && phase >= 1) || (k === "fw" && phase === 2) ? "on" : (k === "fw" && phase >= 3 && verdict !== "Permit") ? "bad" : (k === "pc1" && phase >= 3 && verdict === "Permit") ? "on" : ""; return `<rect x="${x - 50}" y="${y - 24}" width="100" height="48" rx="10" class="node ${cls}"/><text x="${x}" y="${y - 6}">${label}</text><text x="${x}" y="${y + 11}" class="dim" style="font-size:10.5px">${sub}</text>`; };
    const wire = (a, b, cls = "") => { const [x1, y1] = POS[a], [x2, y2] = POS[b]; return `<path d="M${x1 + 50} ${y1}L${x2 - 50} ${y2}" class="wire ${cls}"/>`; };
    const onPath = from ? (phase >= 1 ? "on" : "") : "";
    let s = `<svg class="v-svg fx-svg" viewBox="0 0 680 220" style="max-width:680px">`;
    s += wire("pc1", "fw", phase >= 3 && verdict === "Permit" ? "on" : "") + wire("fw", "sw", from && phase >= 2 ? (verdict !== "Permit" && phase >= 3 ? "bad" : "on") : "");
    ["pc2", "pc3", "pc4"].forEach(k => { s += wire("sw", k, k === from && phase >= 1 ? "on" : ""); });
    s += `<text x="145" y="80" class="dim" style="font-size:10px">internal port</text><text x="325" y="80" class="dim" style="font-size:10px">external port</text>`;
    s += box("pc1", "pc1", H.pc1) + box("fw", "Firewall", "10.1.1.1") + box("sw", "Switch", "") + box("pc2", "pc2", H.pc2) + box("pc3", "pc3", H.pc3) + box("pc4", "pc4", H.pc4);
    // animated packet: in from the outside host, checked at the firewall, then delivered, dropped or bounced back
    if (from) {
      const [hx, hy] = POS[from], [sx, sy] = POS.sw, [fx, fy] = POS.fw, [px, py] = POS.pc1;
      const inbound = `M${hx - 50} ${hy} L${sx + 50} ${sy} L${sx - 50} ${sy} L${fx + 50} ${fy}`;
      const back = `M${fx + 50} ${fy} L${sx - 50} ${sy} L${sx + 50} ${sy} L${hx - 50} ${hy}`;
      if (phase === 1) s += FX.tok(inbound, { delay: 0.1, dur: 1.6, r: 7, cls: "p", label: "echo", stay: 1 });
      if (phase === 2) s += `<g class="fx-flash"><circle cx="${fx}" cy="${fy - 34}" r="7" class="pk"/></g><circle cx="${fx}" cy="${fy - 34}" r="7" class="scanring"/>`;
      if (phase === 3 && verdict === "Permit") s += FX.tok(`M${fx} ${fy - 34} L${fx - 50} ${fy} L${px + 50} ${py}`, { delay: 0.1, dur: 1, r: 7, cls: "p", stay: 1 });
      if (phase === 3 && verdict !== "Permit") {
        s += `<g class="fx-drop"><circle cx="${fx}" cy="${fy - 34}" r="7" class="pk"/></g>`;
        s += FX.inSvg(`<text x="${fx}" y="${fy - 40}" style="fill:var(--warn);font-size:22px;font-weight:700">✕</text>`, 0.5);
      }
      if (phase === 4) s += FX.tok(verdict === "Deny" ? back : `M${px + 50} ${py} L${fx - 50} ${fy} L${fx + 50} ${fy} ` + back.slice(back.indexOf("L")), { delay: 0.1, dur: verdict === "Deny" ? 1.5 : 2, r: 7, cls: verdict === "Deny" ? "c" : "k", label: verdict === "Deny" ? "unreachable" : "reply", stay: 1 });
    }
    return s + "</svg>";
  }
  function rules(hi, matched) {
    return `<table class="v-tbl" style="margin-top:.6rem"><tr><th>Rule</th><th>Action</th><th>Protocol</th><th>Source IP</th><th>Destination IP</th><th>Check</th></tr>${RULES.map((r, i) => {
      const st = i < hi ? "no match" : i === hi ? (matched ? "match ✓" : "checking…") : "";
      return `<tr class="${i === hi ? "on" : ""}"><td>${i + 1}</td><td>${r.act}</td><td>${r.proto}</td><td>${r.src}</td><td>${r.dst}</td><td class="${i < hi ? "dim" : ""}">${st}</td></tr>`;
    }).join("")}</table>`;
  }
  const match = (r, src, dst) => (r.proto === "Any" || r.proto === "ICMP") && (r.src === "Any" || r.src === src) && (r.dst === "Any" || r.dst === dst);
  mount(document.getElementById("walk"), {
    stages: [{ id: "setup", label: "Network and rules" }, { id: "pc2", label: "Ping from pc2" }, { id: "pc3", label: "Ping from pc3" }, { id: "pc4", label: "Ping from pc4" }, { id: "done", label: "Summary" }],
    legend: [["on", "Packet path / current rule"]],
    build() {
      const S = [];
      S.push({ stage: "setup", title: "pc1 sits behind the firewall; pc2, pc3 and pc4 are outside", text: "Traffic from the external port is checked against the rule list. Traffic leaving from the internal port is not examined in this lab.", view: net(null, 0) + rules(-1) });
      S.push({ stage: "setup", title: "The rules are checked from top to bottom", text: "The <b>first rule that matches</b> decides what happens, and the rest are ignored. That is why the catch-all Permit rule must be last.", view: net(null, 0) + rules(-1) });
      const outcome = { Drop: ["silently thrown away", "Request timed out."], Deny: ["refused, and the firewall tells the sender", "Reply from 10.1.1.1: Destination host unreachable."], Permit: ["let through", "Reply from 10.1.1.2: bytes=32 time<1ms TTL=128"] };
      ["pc2", "pc3", "pc4"].forEach(pc => {
        const src = H[pc], dst = H.pc1;
        let first = RULES.findIndex(r => match(r, src, dst));
        const verdict = RULES[first].act;
        S.push({ stage: pc, title: `${pc} pings pc1 (${src} → ${dst})`, text: "An ICMP echo request leaves the PC, crosses the switch and arrives at the firewall's external port.", view: net(pc, 1) + rules(-1) });
        for (let i = 0; i <= first; i++) {
          const ok = i === first;
          S.push({ stage: pc, title: `Rule ${i + 1}: ${ok ? "match" : "no match"}`, text: ok ? `Protocol, source and destination all fit rule ${i + 1}, so its action <b>${RULES[i].act}</b> applies.` : `Rule ${i + 1} is for source ${RULES[i].src}, but this packet comes from ${src}. Move on to the next rule.`, view: net(pc, 2, verdict) + rules(i, ok) });
        }
        S.push({ stage: pc, title: `${verdict}: the packet is ${outcome[verdict][0]}`, text: verdict === "Drop" ? "Nothing comes back, so the ping command waits and gives up. The sender cannot tell whether pc1 exists." : verdict === "Deny" ? "The firewall sends back an ICMP “destination unreachable” message. The sender learns that a firewall is blocking it." : "The firewall forwards the request to pc1, and pc1's echo reply comes back the same way.", view: net(pc, verdict === "Permit" ? 3 : 3, verdict) + rules(first, true) });
        S.push({ stage: pc, title: `${pc}'s command prompt`, text: `What ${pc} sees after <code>ping ${dst}</code>.`, view: net(pc, verdict === "Drop" ? 3 : 4, verdict) + `<pre class="v-out" style="margin:.8rem auto 0;max-width:36rem">C:\\&gt; ping ${dst}\n${esc(outcome[verdict][1])}</pre>` });
      });
      S.push({ stage: "done", title: "Drop, Deny and Permit compared", text: "Drop hides the network from attackers but makes troubleshooting harder; Deny is polite but reveals the firewall. Try changing the rule order in the simulator further down: if Permit is first, every ping gets through.", view: `<table class="v-tbl"><tr><th>From</th><th>Matched rule</th><th>Action</th><th>Ping result</th></tr><tr><td>pc2</td><td>1</td><td>Drop</td><td>Request timed out</td></tr><tr><td>pc3</td><td>2</td><td>Deny</td><td>Destination unreachable</td></tr><tr><td>pc4</td><td>3</td><td>Permit</td><td>Reply</td></tr></table>` });
      return S;
    }
  });
})();
