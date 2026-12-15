/* SNA Lab 10: how a mail finds its way: DNS gives the MX record, sendmail delivers to the mailbox */
(function () {
  const cfg = {
    label: "Mail", h: 200,
    nodes: { user: [80, 60, "mail command", "root@server"], sm: [280, 60, "sendmail", "port 25", "k"], dns: [480, 60, "named", "MX tyit.com"], box: [280, 170, "/var/spool/mail", "mailboxes"], other: [480, 170, "Other server", "client.tyit.com"] },
    links: [["user", "sm"], ["sm", "dns"], ["sm", "box"], ["sm", "other"]],
    stages: [{ id: "send", label: "Send" }, { id: "route", label: "Route" }, { id: "deliver", label: "Deliver" }],
    legend: [["k", "sendmail"], ["p", "Delivered"]],
    cases: {
      "To a local user (root)": [
        { stage: "send", title: "mail -s \"test\" root", text: "The mail command hands the message to sendmail.", path: ["user", "sm"], tok: "mail" },
        { stage: "route", title: "root is a user on this machine", text: "No DNS lookup is needed for a local name.", diagram: true, cls: { sm: "k on" } },
        { stage: "deliver", title: "Appended to root's mailbox", text: "Mail for root goes to /var/spool/mail/root. Read it with <code>mail</code> and the message number.", path: ["sm", "box"], tok: "msg", cls: { box: "p on" } }],
      "To user@tyit.com": [
        { stage: "send", title: "mail -s \"test\" user@tyit.com", text: "sendmail must find which server takes mail for the domain tyit.com.", path: ["user", "sm"], tok: "mail" },
        { stage: "route", title: "Ask DNS for the MX record", text: "The zone file has <code>IN MX 10 server.tyit.com.</code> right after the NS line, so it belongs to tyit.com itself. 10 is the preference: lower numbers are tried first.", path: ["sm", "dns"], tok: "MX?", cls: { dns: "p" }, term: [["root@server:~# dig @192.168.1.3 tyit.com MX +noall +answer", "p"], ["tyit.com.\t\t86400\tIN\tMX\t10 server.tyit.com.", "hi"]] },
        { stage: "deliver", title: "server.tyit.com is this machine", text: "sendmail accepts the mail for the local user. It listens on the network only after the <code>DAEMON_OPTIONS(… Addr=127.0.0.1 …)</code> line in sendmail.mc is commented out with <code>dnl</code>.", path: ["dns", "sm", "box"], tok: "msg", cls: { box: "p on" } }],
      "If the MX pointed elsewhere": [
        { stage: "route", title: "MX 10 client.tyit.com.", text: "If another machine were the mail server, DNS would name it here.", path: ["sm", "dns"], tok: "MX?", val: { dns: "MX client" } },
        { stage: "deliver", title: "Forward over port 25", text: "sendmail connects to that server's port 25 and hands the message over with SMTP.", path: ["dns", "sm", "other"], tok: "SMTP", cls: { other: "p on" } }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
