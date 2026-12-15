/* SNA Lab 08: what the NFS server checks before a client can mount /nfsshare */
(function () {
  const cfg = {
    label: "Client", h: 200,
    nodes: { cli: [90, 60, "NFS client", "192.168.1.20"], nfsd: [300, 60, "nfs server", "192.168.1.3", "k"], exp: [490, 60, "/etc/exports", "who may mount"], dir: [300, 170, "/nfsshare", "the exported folder"], mnt: [90, 170, "/nfsclient", "mount point"] },
    links: [["cli", "nfsd"], ["nfsd", "exp"], ["nfsd", "dir"], ["cli", "mnt"]],
    stages: [{ id: "ask", label: "Ask" }, { id: "check", label: "Check exports" }, { id: "use", label: "Use" }],
    legend: [["k", "Server"], ["p", "Mounted"], ["c", "Refused"]],
    cases: {
      "192.168.1.20 (inside the network)": [
        { stage: "ask", title: "What do you export?", text: "<code>showmount -e 192.168.1.3</code> asks the server's mount service for its export list.", path: ["cli", "nfsd"], tok: "-e", term: [["[root@client ~]# showmount -e 192.168.1.3", "p"], "Export list for 192.168.1.3:", "/nfsshare 192.168.1.0/24"], tt: "Commands on Red Hat 6, on the client" },
        { stage: "check", title: "mount 192.168.1.3:/nfsshare /nfsclient", text: "The server compares the client's address with the export line <code>/nfsshare 192.168.1.0/24(rw,sync)</code>.", path: ["cli", "nfsd", "exp"], tok: "mount", cls: { exp: "p on" } },
        { stage: "use", title: "Mounted read-write", text: "/nfsclient now shows the server's /nfsshare. <code>rw</code> allows writing; <code>sync</code> makes the server save each change to disk before it answers.", path: ["nfsd", "dir"], tok: "rw", cls: { exp: "p", dir: "p", mnt: "p on" } },
        { stage: "use", title: "Files appear on both machines", text: "A file created in /nfsclient on the client is stored in /nfsshare on the server. Linux permissions still apply: root on the client is mapped to nobody (<code>root_squash</code>), so the folder needs write permission for others.", path: ["mnt", "cli", "nfsd", "dir"], tok: "file", cls: { exp: "p", dir: "p on", mnt: "p" } }],
      "10.0.0.5 (another network)": [
        { stage: "ask", title: "mount 192.168.1.3:/nfsshare /nfsclient", text: "The request reaches the server.", path: ["cli", "nfsd"], tok: "mount", val: { cli: "10.0.0.5" } },
        { stage: "check", title: "Not in 192.168.1.0/24", text: "No export line matches this address.", path: ["nfsd", "exp"], tok: "?", bad: true, val: { cli: "10.0.0.5" }, cls: { exp: "c on" } },
        { stage: "use", title: "access denied by server", text: "Change /etc/exports and run <code>exportfs -rav</code> to apply it without restarting NFS.", val: { cli: "10.0.0.5" }, cls: { cli: "c", mnt: "dim" }, note: "mount.nfs: access denied by server while mounting 192.168.1.3:/nfsshare", ncls: "bad" }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
