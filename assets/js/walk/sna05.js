/* SNA Lab 05: what Samba checks when a client opens the tyit share */
(function () {
  const C = "Client", S = "root@server:~# ";
  const base = { cli: [90, 60, "Windows client", "192.168.1.20"], smbd: [300, 60, "smbd", "192.168.1.3:445", "k"], conf: [490, 60, "smb.conf", "[tyit] share"], pass: [300, 170, "Samba users", "smbpasswd -a"], dir: [490, 170, "/tyit", "777 folder"] };
  const links = [["cli", "smbd"], ["smbd", "conf"], ["smbd", "pass"], ["smbd", "dir"]];
  const open = [
    { stage: "connect", title: "The client connects to port 445", text: "Windows: <code>\\\\192.168.1.3\\tyit</code> in Run. Linux: <code>smbclient //192.168.1.3/tyit -U test1</code>. The firewall must allow TCP 139 and 445.", path: ["cli", "smbd"], tok: "445" },
    { stage: "connect", title: "Is the client allowed?", text: "smbd reads smb.conf: <code>hosts allow = 127. 192.168.1.</code> lets in this network only.", path: ["smbd", "conf"], tok: "?", cls: { conf: "p" } }];
  const cfg = {
    label: "Who connects", nodes: base, links,
    stages: [{ id: "connect", label: "Connect" }, { id: "login", label: "Log in" }, { id: "use", label: "Use the share" }],
    legend: [["k", "Samba"], ["p", "Allowed"], ["c", "Refused"]],
    cases: {
      "test1 with the right password": open.concat([
        { stage: "login", title: "Check the Samba password", text: "Samba keeps its own password list. test1 must be a Linux user <i>and</i> be added with <code>smbpasswd -a test1</code>.", path: ["smbd", "pass"], tok: "test1", cls: { conf: "p", pass: "p on" } },
        { stage: "use", title: "List and copy files", text: "The [tyit] share has <code>writable = yes</code> and <code>write list = test1 …</code>, and the folder's 777 permissions let Linux agree. (<code>public = yes</code> also lets guests in without a password.)", path: ["cli", "smbd", "dir"], tok: "ls", cls: { conf: "p", pass: "p", dir: "p on" }, term: [[S + "smbclient //192.168.1.3/tyit -U test1%Lab5pass -c 'ls'", "p"], "  test                                N       39  Mon Dec 14 10:21:05 2026", "  f1                                  N        0  Mon Dec 14 10:21:05 2026"] }]),
      "test1 with a wrong password": open.concat([
        { stage: "login", title: "The password does not match", text: "smbd refuses the session before any share is opened.", path: ["smbd", "pass"], tok: "test1", bad: true, cls: { conf: "p", pass: "c on" } },
        { stage: "use", title: "Logon failure", text: "Windows asks for the user name and password again.", cls: { cli: "c" }, term: [[S + "smbclient //192.168.1.3/tyit -U test1%wrong -c 'ls'", "p"], "session setup failed: NT_STATUS_LOGON_FAILURE"] }]),
      "A machine outside 192.168.1.": [
        { stage: "connect", title: "A client from 10.0.0.5 connects", text: "The connection reaches smbd, which checks <code>hosts allow</code> before anything else.", path: ["cli", "smbd"], tok: "445", val: { cli: "10.0.0.5" } },
        { stage: "connect", title: "Not in hosts allow", text: "10.0.0.5 does not start with 127. or 192.168.1., so smbd closes the connection at once.", path: ["smbd", "conf"], tok: "?", bad: true, val: { cli: "10.0.0.5" }, cls: { conf: "c on" } },
        { stage: "use", title: "No password is ever asked", text: "This is a network rule, before any user check.", val: { cli: "10.0.0.5" }, cls: { cli: "c" }, note: "Connection refused by smbd: host not allowed", ncls: "bad" }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
