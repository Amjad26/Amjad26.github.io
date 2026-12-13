/* Lab 09 walkthrough: a capture in Wireshark, packet by packet, then reading the HTTP GET layer by layer (example values) */
(function () {
  const { mount, esc, hex2 } = StepLab;
  const ME = "192.168.1.102", SRV = "128.119.245.12", DNS = "192.168.1.1", HOST = "gaia.cs.umass.edu", PATH = "/wireshark-labs/INTRO-wireshark-file1.html";
  const P = [
    { t: "0.000000", s: ME, d: DNS, pr: "DNS", len: 77, info: `Standard query A ${HOST}` },
    { t: "0.021337", s: DNS, d: ME, pr: "DNS", len: 93, info: `Standard query response A ${SRV}` },
    { t: "0.022050", s: ME, d: SRV, pr: "TCP", len: 66, info: "4335 → 80 [SYN] Seq=0" },
    { t: "0.135822", s: SRV, d: ME, pr: "TCP", len: 66, info: "80 → 4335 [SYN, ACK] Seq=0 Ack=1" },
    { t: "0.135901", s: ME, d: SRV, pr: "TCP", len: 54, info: "4335 → 80 [ACK] Seq=1 Ack=1" },
    { t: "0.136210", s: ME, d: SRV, pr: "HTTP", len: 555, info: `GET ${PATH} HTTP/1.1` },
    { t: "0.251984", s: SRV, d: ME, pr: "HTTP", len: 504, info: "HTTP/1.1 200 OK (text/html)" },
  ];
  const TREE = [
    ["Frame 6: 555 bytes on wire (4440 bits), 555 bytes captured", ["Arrival time: relative 0.136210 s", "Protocols in frame: eth:ip:tcp:http"]],
    ["Ethernet II, Src: 00:1f:3c:5a:2e:11, Dst: 00:22:6b:45:1f:1b", ["Destination: 00:22:6b:45:1f:1b (the router)", "Source: 00:1f:3c:5a:2e:11 (this computer)", "Type: IPv4 (0x0800)"]],
    [`Internet Protocol Version 4, Src: ${ME}, Dst: ${SRV}`, ["Time to live: 128", "Protocol: TCP (6)", `Source address: ${ME}`, `Destination address: ${SRV}`]],
    ["Transmission Control Protocol, Src Port: 4335, Dst Port: 80, Seq: 1, Ack: 1", ["Source port: 4335 (chosen by the browser)", "Destination port: 80 (HTTP)", "Flags: 0x018 (PSH, ACK)"]],
    ["Hypertext Transfer Protocol", [`GET ${PATH} HTTP/1.1`, `Host: ${HOST}`, "User-Agent: Mozilla/5.0", "Accept: text/html"]],
  ];
  const getText = `GET ${PATH} HTTP/1.1\r\nHost: ${HOST}`;
  function win({ rows, sel = -1, filter = "", tree = -1, bytes = false, live = false, note = "" }) {
    const list = rows.map(i => {
      const p = P[i];
      return `<tr class="${i === sel ? "on" : ""}"><td>${i + 1}</td><td>${p.t}</td><td>${p.s}</td><td>${p.d}</td><td class="${p.pr === "HTTP" ? "v-t p" : ""}">${p.pr}</td><td>${p.len}</td><td style="text-align:left">${esc(p.info)}</td></tr>`;
    }).join("") || `<tr><td colspan="7" class="dim">${live ? "Waiting for packets…" : "No packets"}</td></tr>`;
    const tr = tree >= 0 ? `<div class="v-box" style="margin-top:.6rem;font-family:var(--mono);font-size:.82rem">${TREE.map((n, i) => `<div style="padding:.15rem 0;${i === tree ? "color:var(--accent);font-weight:700" : ""}">${i <= tree ? "▼" : "▶"} ${esc(n[0])}${i === tree ? `<div style="padding-left:1.4rem;font-weight:400;color:var(--paper)">${n[1].map(esc).join("<br>")}</div>` : ""}</div>`).join("")}</div>` : "";
    const by = bytes ? `<div class="v-box" style="margin-top:.6rem"><h4>Packet bytes (HTTP part)</h4><div class="v-bits">${[...getText.slice(0, 32)].map(c => `<span style="display:inline-block;width:1.6rem;text-align:center">${hex2(c.charCodeAt(0))}</span>`).join("")}</div><div class="v-bits">${[...getText.slice(0, 32)].map(c => `<span style="display:inline-block;width:1.6rem;text-align:center;color:var(--plain)">${c === "\r" ? "\\r" : c === "\n" ? "\\n" : c === " " ? "␣" : esc(c)}</span>`).join("")}</div></div>` : "";
    return `<div style="width:100%;max-width:980px;margin:0 auto">
<div class="v-row" style="gap:.5rem;margin-bottom:.6rem"><span class="v-cell wide ${live ? "c on" : ""}" style="font-size:.75rem">${live ? "● Capturing" : "■ Stopped"}</span><span class="v-cell wide" style="flex:1;justify-content:start;font-weight:400;font-size:.85rem;${filter ? "border-color:var(--plain);background:var(--plain-bg)" : ""}">${filter ? esc(filter) : '<span class="v-t d">Apply a display filter…</span>'}</span></div>
<div style="overflow-x:auto"><table class="v-tbl" style="width:100%"><tr><th>No.</th><th>Time</th><th>Source</th><th>Destination</th><th>Protocol</th><th>Length</th><th>Info</th></tr>${list}</table></div>${tr}${by}${note ? `<p class="v-note">${note}</p>` : ""}</div>`;
  }
  // network path: the packet travels between this computer, the router (also the DNS server here) and the web server
  const NX = { [ME]: 70, [DNS]: 270, cloud: 470, [SRV]: 670 };
  const LBL = ["DNS ?", "DNS A", "SYN", "SYN-ACK", "ACK", "GET", "200 OK"];
  function netmap(i, held = 1) {
    const y = 64;
    let s = `<path d="M70 ${y} H670" class="wire2"/>`;
    const node = (x, icon, name, ip) => `<g class="fx-box"><rect x="${x - 58}" y="${y - 30}" width="116" height="60" rx="12"/><text x="${x}" y="${y - 7}" class="fx-ic">${icon}</text><text x="${x}" y="${y + 15}" class="fx-bt">${name}</text></g><text x="${x}" y="${y + 48}" class="fx-ip">${ip}</text>`;
    s += node(70, "💻", "this computer", ME) + node(270, "📡", "router + DNS", DNS) + `<g class="fx-box dim"><rect x="412" y="${y - 22}" width="116" height="44" rx="22"/><text x="470" y="${y + 1}" class="fx-bt">internet</text></g>` + node(670, "🖥️", "web server", SRV);
    if (i >= 0) {
      const p = P[i], x1 = NX[p.s], x2 = NX[p.d], cls = p.pr === "HTTP" ? "p" : p.pr === "DNS" ? "k" : "c";
      s += FX.draw(`M${x1} ${y} H${x2}`, "sendpath", 0) + FX.tok(`M${x1} ${y - 2} H${x2}`, { delay: 0.1, dur: 1.3, r: 9, cls, label: LBL[i], stay: held });
    }
    return `<div class="v-center" style="width:100%">${FX.svg(740, 124, s, 760)}</div>`;
  }
  // encapsulation: each layer wraps the next; the current one is highlighted
  const LAYERS = [["Frame", "555 bytes"], ["Ethernet", "MAC addresses"], ["IP", `${ME} → ${SRV}`], ["TCP", "port 4335 → 80"], ["HTTP", "GET /…"]];
  function nest(cur) {
    let s = "";
    LAYERS.forEach(([n, d], i) => {
      if (i > cur) return;
      const x = 10 + i * 34, y = 8 + i * 22, w = 720 - i * 68, h = 186 - i * 44;
      const on = i === cur;
      s += FX.inSvg(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" class="nest l${i}${on ? " on" : ""}"/><text x="${x + 12}" y="${y + 15}" class="nest-t${on ? " on" : ""}">${n} · ${esc(d)}</text>`, on ? 0.05 : 0);
    });
    return `<div class="v-center" style="width:100%">${FX.svg(740, 200, s, 680)}</div>`;
  }
  mount(document.getElementById("walk"), {
    stages: [{ id: "capture", label: "Capture" }, { id: "filter", label: "Filter" }, { id: "layers", label: "Read the layers" }],
    legend: [["p", "HTTP packet"], ["on", "Selected / current"]],
    tip: "This is an example capture: your addresses, ports and times will differ.",
    build() {
      const S = [], all = [...P.keys()];
      S.push({ stage: "capture", title: "Start a capture on your network interface", text: "In Wireshark choose the interface you use for the internet (Wi-Fi or Ethernet) and press the blue shark fin. Then open the lab page in your browser.", view: netmap(-1) + win({ rows: [], live: true }) });
      const why = [
        "Before it can connect, the browser asks the DNS server for the IP address of <b>gaia.cs.umass.edu</b>.",
        `The DNS server answers: the site is at <b>${SRV}</b>.`,
        "TCP opens a connection with a three-way handshake. First the browser sends <b>SYN</b> to port 80.",
        "The server agrees with <b>SYN, ACK</b>.",
        "The browser confirms with <b>ACK</b>. The connection is open.",
        "Now the browser sends the <b>HTTP GET</b> request for the page.",
        "The server replies <b>200 OK</b> with the HTML file.",
      ];
      P.forEach((p, i) => S.push({ stage: "capture", title: `Packet ${i + 1}: ${p.pr}`, text: why[i], view: netmap(i) + win({ rows: all.slice(0, i + 1), sel: i, live: true }) }));
      S.push({ stage: "capture", title: "Stop the capture", text: "Press the red square. A real capture has hundreds of other packets mixed in from other programs; here only the ones for this page are shown.", view: win({ rows: all }) });
      S.push({ stage: "filter", title: "Type http in the filter bar and press Enter", text: "A display filter hides every packet that does not match. Only the GET request and the 200 OK reply remain. Packet numbers stay the same.", view: win({ rows: [5, 6], filter: "http" }) });
      S.push({ stage: "filter", title: "The time between GET and 200 OK", text: `The reply arrived at ${P[6].t} s and the request left at ${P[5].t} s, so the server took about ${((+P[6].t - +P[5].t) * 1000).toFixed(0)} ms. This answers one of the lab questions.`, view: win({ rows: [5, 6], filter: "http", sel: 6 }) });
      const why2 = ["The <b>frame</b> is the whole packet as it crossed the wire.", "<b>Ethernet</b> (link layer) carries the packet to the next device, using MAC addresses.", "<b>IP</b> (network layer) carries it across the internet, from this computer's IP address to the server's.", "<b>TCP</b> (transport layer) delivers it to the right program: port 80 is the web server.", "<b>HTTP</b> (application layer) is the request itself: the method, the path and the headers."];
      TREE.forEach((n, i) => S.push({ stage: "layers", title: `Expand: ${n[0].split(",")[0]}`, text: why2[i], view: nest(i) + win({ rows: [5, 6], filter: "http", sel: 5, tree: i }) }));
      S.push({ stage: "layers", title: "The raw bytes are plain text", text: "Click the HTTP line and Wireshark highlights its bytes. 47 45 54 is ASCII for “GET”. HTTP is not encrypted, so anyone on the network path can read it. HTTPS would show only scrambled TLS data here.", view: win({ rows: [5, 6], filter: "http", sel: 5, tree: 4, bytes: true }) });
      return S;
    }
  });
})();
