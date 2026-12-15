/* SNA Lab 07: how named answers a forward, a reverse and an unknown name */
(function () {
  const cfg = {
    label: "Query", h: 200,
    nodes: { cli: [90, 60, "dig / nslookup", "client"], named: [300, 60, "named", "192.168.1.3:53", "k"], conf: [490, 60, "named.conf", "zones"], fwd: [210, 170, "forward.zone", "tyit.com"], rev: [400, 170, "reverse.zone", "1.168.192.in-addr.arpa"] },
    links: [["cli", "named"], ["named", "conf"], ["named", "fwd"], ["named", "rev"]],
    stages: [{ id: "ask", label: "Ask" }, { id: "find", label: "Find the zone" }, { id: "answer", label: "Answer" }],
    legend: [["k", "DNS server"], ["p", "Answer"], ["c", "Not found"]],
    cases: {
      "server.tyit.com (A record)": [
        { stage: "ask", title: "Which address is server.tyit.com?", text: "dig sends one UDP packet to port 53 of the server named after the @.", path: ["cli", "named"], tok: "A?" },
        { stage: "find", title: "tyit.com is one of my zones", text: "named.conf says <code>zone \"tyit.com\" IN { type master; file \"forward.zone\"; }</code>, so named is authoritative for it.", path: ["named", "conf"], tok: "zone", cls: { conf: "p" } },
        { stage: "find", title: "Look up the name", text: "forward.zone has <code>server IN A 192.168.1.3</code>; the name is relative to the zone, so it means server.tyit.com.", path: ["named", "fwd"], tok: "server", cls: { fwd: "p on" } },
        { stage: "answer", title: "192.168.1.3", text: "The <b>aa</b> flag means an authoritative answer: from the zone's own server, not from a cache.", path: ["named", "cli"], tok: "A", term: [["root@server:~# dig @192.168.1.3 server.tyit.com +noall +answer", "p"], ["server.tyit.com.\t86400\tIN\tA\t192.168.1.3", "hi"]] }],
      "192.168.1.3 (PTR record)": [
        { stage: "ask", title: "Which name has 192.168.1.3?", text: "<code>dig -x 192.168.1.3</code> turns the address round and asks for <code>3.1.168.192.in-addr.arpa</code>, type PTR.", path: ["cli", "named"], tok: "PTR?" },
        { stage: "find", title: "The reverse zone", text: "named.conf has <code>zone \"1.168.192.in-addr.arpa\"</code> with file reverse.zone.", path: ["named", "conf"], tok: "zone", cls: { conf: "p" } },
        { stage: "find", title: "Record 3", text: "reverse.zone has <code>3 IN PTR server.tyit.com.</code> The dot at the end makes the name complete.", path: ["named", "rev"], tok: "3", cls: { rev: "p on" } },
        { stage: "answer", title: "server.tyit.com.", text: "", path: ["named", "cli"], tok: "PTR", term: [["root@server:~# dig @192.168.1.3 -x 192.168.1.3 +noall +answer", "p"], ["3.1.168.192.in-addr.arpa. 86400\tIN\tPTR\tserver.tyit.com.", "hi"]] }],
      "client9.tyit.com (no such name)": [
        { stage: "ask", title: "Which address is client9.tyit.com?", text: "The zone is tyit.com, so named can answer with authority.", path: ["cli", "named"], tok: "A?" },
        { stage: "find", title: "No record in forward.zone", text: "The zone has no client9 line.", path: ["named", "fwd"], tok: "?", bad: true, cls: { fwd: "c on" } },
        { stage: "answer", title: "status: NXDOMAIN", text: "Non-existent domain: the name does not exist. nslookup shows <i>** server can't find client9.tyit.com: NXDOMAIN</i>.", path: ["named", "cli"], tok: "NX", cls: { cli: "c" }, term: [["root@server:~# dig @192.168.1.3 client9.tyit.com | grep status", "p"], [";; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 40213", "hi"]] }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
