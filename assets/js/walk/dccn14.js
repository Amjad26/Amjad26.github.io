/* DCCN Lab 14: what Wireshark shows when a browser opens a web page: DNS, then the TCP three-way handshake */
(function () {
  const { tbl } = OS;
  const PC = "192.168.1.130", DNS = "192.168.1.1", WEB = "142.250.181.68";
  const row = (no, src, dst, proto, info) => tbl(["No.", "Source", "Destination", "Protocol", "Info"], [[no, src, dst, proto, info]], { title: "Wireshark packet list" });
  const tcp = (sp, dp, flags, seq, ack) => tbl(["Field", "Value"], [["Source port", sp], ["Destination port", dp], ["Flags", flags], ["Sequence number (relative)", seq]].concat(ack === undefined ? [] : [["Acknowledgment number (relative)", ack]]), { title: "Transmission Control Protocol" });
  const base = { pc: [90, 70, "PC", PC, "p"], dns: [300, 170, "DNS server", DNS, "k"], web: [490, 70, "Web server", "www.google.com"] };
  const links = [["pc", "dns"], ["pc", "web"]];
  function hs(port, name) {
    const sp = 49223;
    return [
      { stage: "dns", title: "Frame 11: the DNS query", text: "The browser needs an address before it can open a connection, so the PC asks its DNS server for www.google.com. DNS uses UDP port 53.", path: ["pc", "dns"], tok: "A?", html: row(11, PC, DNS, "DNS", "Standard query A www.google.com") },
      { stage: "dns", title: "Frame 13: the DNS response", text: `The server answers with the web server's address, here ${WEB}. Google has many addresses, so a real capture will show a different one.`, path: ["dns", "pc"], tok: WEB.split(".")[0] + "…", val: { web: WEB }, html: row(13, DNS, PC, "DNS", "Standard query response A " + WEB) },
      { stage: "hs", title: "Frame 14: SYN", text: `The PC picks a free dynamic port (49152 to 65535), here ${sp}, and sends a segment to port ${port} (${name}) with only the <b>SYN</b> flag set. Its random starting sequence number is shown as a relative 0.`, path: ["pc", "web"], tok: "SYN", val: { web: WEB }, html: row(14, PC, WEB, "TCP", `${sp} → ${port} [SYN] Seq=0`) + tcp(sp, port, "SYN", 0) },
      { stage: "hs", title: "Frame 15: SYN, ACK", text: "The server accepts: it sets <b>SYN</b> with its own starting sequence number (relative 0) and <b>ACK</b> with acknowledgment 1, the next number it expects from the PC. The ports are swapped.", path: ["web", "pc"], tok: "SYN,ACK", val: { web: WEB }, html: row(15, WEB, PC, "TCP", `${port} → ${sp} [SYN, ACK] Seq=0 Ack=1`) + tcp(port, sp, "SYN, ACK", 0, 1) },
      { stage: "hs", title: "Frame 16: ACK", text: "The PC acknowledges the server's SYN with <b>ACK</b>. Both relative numbers are now 1 and the connection is established.", path: ["pc", "web"], tok: "ACK", val: { web: WEB }, cls: { pc: "p on", web: "p on" }, html: row(16, PC, WEB, "TCP", `${sp} → ${port} [ACK] Seq=1 Ack=1`) + tcp(sp, port, "ACK", 1, 1) },
      { stage: "data", title: port === 80 ? "Frame 17: the HTTP request" : "Frame 17: the TLS Client Hello", text: port === 80 ? "Only now does the browser send its request, <code>GET / HTTP/1.1</code>, inside the connection." : "Over HTTPS the browser next starts TLS encryption, so Wireshark shows a Client Hello and cannot read the page itself.", path: ["pc", "web"], tok: port === 80 ? "GET" : "TLS", val: { web: WEB }, cls: { pc: "p", web: "p" }, html: row(17, PC, WEB, port === 80 ? "HTTP" : "TLSv1.3", port === 80 ? "GET / HTTP/1.1" : "Client Hello") }];
  }
  NET.mount(document.getElementById("walk"), {
    label: "Web page", nodes: base, links,
    stages: [{ id: "dns", label: "DNS" }, { id: "hs", label: "Handshake" }, { id: "data", label: "Data" }],
    legend: [["p", "Connection up"], ["k", "DNS"], ["c", "Refused"]],
    cases: {
      "HTTP to port 80 (as in the manual)": hs(80, "HTTP"),
      "HTTPS to port 443 (what browsers use today)": hs(443, "HTTPS"),
      "A closed port: the server refuses": [
        { stage: "hs", title: "SYN to port 8080", text: "The PC asks for a connection on a port where nothing is listening.", path: ["pc", "web"], tok: "SYN", val: { web: WEB }, html: row(14, PC, WEB, "TCP", "49224 → 8080 [SYN] Seq=0") },
        { stage: "hs", title: "RST, ACK: no connection", text: "Instead of SYN, ACK the server sends <b>RST</b> (reset), so the handshake never finishes. A firewall that drops the SYN silently would show nothing at all, and the PC would send the SYN again.", path: ["web", "pc"], tok: "RST", bad: true, val: { web: WEB }, cls: { web: "c" }, html: row(15, WEB, PC, "TCP", "8080 → 49224 [RST, ACK] Seq=1 Ack=1") }]
    }
  });
})();
