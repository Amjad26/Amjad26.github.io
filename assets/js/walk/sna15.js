/* SNA Lab 15: what sudo checks before it runs a command as root */
(function () {
  const nodes = { user: [80, 60, "User", "smith"], sudo: [280, 60, "sudo", "", "k"], sudoers: [480, 60, "/etc/sudoers", "smith ALL=(ALL) ALL"], pw: [280, 170, "Password", "the user's own"], root: [480, 170, "Command as root", "useradd"] };
  const links = [["user", "sudo"], ["sudo", "sudoers"], ["sudo", "pw"], ["sudo", "root"]];
  NET.mount(document.getElementById("walk"), {
    label: "Who runs it", nodes, links,
    stages: [{ id: "ask", label: "Ask" }, { id: "check", label: "Check" }, { id: "run", label: "Run" }],
    legend: [["k", "sudo"], ["p", "Allowed"], ["c", "Refused"]],
    cases: {
      "smith: sudo useradd jackson": [
        { stage: "ask", title: "smith types sudo useradd jackson", text: "useradd changes /etc/passwd, which only root may write. sudo runs one command as root for a user who is allowed to.", path: ["user", "sudo"], tok: "sudo" },
        { stage: "check", title: "Is smith in sudoers?", text: "The line added with visudo, <code>smith ALL=(ALL) ALL</code>: on all hosts, as any user, any command.", path: ["sudo", "sudoers"], tok: "?", cls: { sudoers: "p on" } },
        { stage: "check", title: "smith's own password", text: "sudo asks for <b>smith's</b> password, not root's, and remembers it for a few minutes.", path: ["sudo", "pw"], tok: "pw", cls: { sudoers: "p", pw: "p on" } },
        { stage: "run", title: "useradd runs as root", text: "Every sudo command is logged in /var/log/secure.", path: ["sudo", "root"], tok: "root", cls: { sudoers: "p", pw: "p", root: "p on" }, val: { root: "user jackson made" }, term: [["[smith@server ~]$ sudo useradd jackson", "p"], "[sudo] password for smith:", ["[smith@server ~]$ grep jackson /etc/passwd", "p"], "jackson:x:1003:1003::/home/jackson:/bin/bash"] }],
      "rahul: sudo useradd test2": [
        { stage: "ask", title: "rahul types sudo useradd test2", text: "rahul is a normal user with no sudoers line.", path: ["user", "sudo"], tok: "sudo", val: { user: "rahul" } },
        { stage: "check", title: "Not in sudoers", text: "sudo still asks for rahul's password first, then finds no rule for him.", path: ["sudo", "sudoers"], tok: "?", bad: true, val: { user: "rahul" }, cls: { sudoers: "c on" } },
        { stage: "run", title: "Refused and reported", text: "The attempt is logged, so the administrator sees it.", val: { user: "rahul" }, cls: { user: "c", root: "dim" }, term: [["[rahul@server ~]$ sudo useradd test2", "p"], "[sudo] password for rahul:", ["rahul is not in the sudoers file.  This incident will be reported.", "hi"]] }],
      "smith without sudo": [
        { stage: "ask", title: "smith types useradd test2", text: "Without sudo the command runs as smith.", path: ["user", "root"], tok: "smith", bad: true },
        { stage: "run", title: "Permission denied", text: "smith cannot write /etc/passwd. Being in sudoers changes nothing until the command starts with sudo.", cls: { user: "c", root: "c on" }, val: { root: "refused" }, term: [["[smith@server ~]$ useradd test2", "p"], "useradd: Permission denied.", "useradd: cannot lock /etc/passwd; try again later."] }]
    }
  });
})();
