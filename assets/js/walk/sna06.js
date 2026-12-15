/* SNA Lab 06: the four DHCP messages that give the client its address */
(function () {
  const cfg = {
    label: "Situation", w: 560, h: 200,
    nodes: { cli: [100, 70, "Client", "no address"], sw: [280, 70, "Network", "192.168.1.0/24"], srv: [460, 70, "dhcpd", "192.168.1.3", "k"], lease: [460, 170, "dhcpd.leases", "pool .10 to .20"] },
    links: [["cli", "sw"], ["sw", "srv"], ["srv", "lease"]],
    stages: [{ id: "d", label: "Discover" }, { id: "o", label: "Offer" }, { id: "r", label: "Request" }, { id: "a", label: "Acknowledge" }],
    legend: [["k", "Server"], ["p", "Has an address"]],
    cases: {
      "A new client (DORA)": [
        { stage: "d", title: "DHCPDISCOVER", text: "The client has no address, so it broadcasts from 0.0.0.0 port 68 to 255.255.255.255 port 67: is there a DHCP server?", path: ["cli", "sw", "srv"], tok: "DISCOVER" },
        { stage: "o", title: "Pick a free address", text: "dhcpd looks in its <code>range 192.168.1.10 192.168.1.20</code> and its lease file for a free address.", path: ["srv", "lease"], tok: ".10" },
        { stage: "o", title: "DHCPOFFER of 192.168.1.10", text: "The offer also carries the netmask, <code>option domain-name \"tyit.com\"</code> and <code>option domain-name-servers 192.168.1.3</code>.", path: ["srv", "sw", "cli"], tok: "OFFER", val: { cli: "offered .10" } },
        { stage: "r", title: "DHCPREQUEST for 192.168.1.10", text: "Still a broadcast, so any other DHCP server on the network learns its offer was not taken.", path: ["cli", "sw", "srv"], tok: "REQUEST" },
        { stage: "a", title: "DHCPACK", text: "dhcpd writes the lease (address, MAC, start and end time) and confirms.", path: ["srv", "sw", "cli"], tok: "ACK", cls: { cli: "p on", lease: "p" }, val: { cli: "192.168.1.10" } },
        { stage: "a", title: "The client sets its address", text: "It configures eth0 and writes the domain and DNS server into /etc/resolv.conf.", cls: { cli: "p" }, val: { cli: "192.168.1.10" }, term: [["root@client:~# dhclient -v eth0", "p"], "DHCPDISCOVER on eth0 to 255.255.255.255 port 67 interval 3", "DHCPOFFER of 192.168.1.10 from 192.168.1.3", "DHCPREQUEST for 192.168.1.10 on eth0 to 255.255.255.255 port 67", "DHCPACK of 192.168.1.10 from 192.168.1.3", "bound to 192.168.1.10 -- renewal in 271 seconds."] }],
      "Renewing the lease": [
        { stage: "r", title: "Halfway through the lease", text: "The client already has 192.168.1.10. After about half the lease time it asks the same server, directly, to extend it.", path: ["cli", "sw", "srv"], tok: "REQUEST", cls: { cli: "p" }, val: { cli: "192.168.1.10" } },
        { stage: "a", title: "DHCPACK: new end time", text: "dhcpd updates the lease file. No DISCOVER and no OFFER are needed: the client keeps its address.", path: ["srv", "sw", "cli"], tok: "ACK", cls: { cli: "p on", lease: "p" }, val: { cli: "192.168.1.10" } }],
      "The server is down": [
        { stage: "d", title: "DHCPDISCOVER, again and again", text: "Nobody answers, so the client repeats the broadcast with growing intervals.", path: ["cli", "sw", "srv"], tok: "DISCOVER", bad: true, cls: { srv: "dim" } },
        { stage: "a", title: "No address", text: "dhclient gives up. Check <code>service dhcpd status</code>, the subnet line in dhcpd.conf (192, not 198), and that the firewall is stopped.", cls: { srv: "dim", cli: "c" }, term: [["root@client:~# dhclient -v eth0", "p"], "DHCPDISCOVER on eth0 to 255.255.255.255 port 67 interval 3", "DHCPDISCOVER on eth0 to 255.255.255.255 port 67 interval 7", "No DHCPOFFERS received."] }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
