/* SNA Lab 11: what vsftpd checks when someone logs in */
(function () {
  const P = "root@server:~# ";
  const nodes = { cli: [80, 60, "ftp client", "192.168.1.20"], ftpd: [280, 60, "vsftpd", "192.168.1.1:21", "k"], conf: [480, 60, "vsftpd.conf", ""], ul: [480, 170, "user_list", "manish"], home: [280, 170, "Folder", ""] };
  const links = [["cli", "ftpd"], ["ftpd", "conf"], ["ftpd", "ul"], ["ftpd", "home"]];
  const hello = name => ({ stage: "connect", title: `ftp 192.168.1.1, name: ${name}`, text: "The client opens TCP port 21. vsftpd answers <i>220 (vsFTPd 3.0.5)</i> and asks for a name.", path: ["cli", "ftpd"], tok: name });
  NET.mount(document.getElementById("walk"), {
    label: "Who logs in", nodes, links,
    stages: [{ id: "connect", label: "Connect" }, { id: "check", label: "Check" }, { id: "use", label: "Transfer" }],
    legend: [["k", "Server"], ["p", "Allowed"], ["c", "Refused"]],
    cases: {
      "anonymous (allowed)": [hello("anonymous"),
        { stage: "check", title: "anonymous_enable=YES", text: "Anonymous users may log in with any password (by custom, an email address). They are locked in /var/ftp.", path: ["ftpd", "conf"], tok: "?", cls: { conf: "p on" }, val: { conf: "anonymous=YES" } },
        { stage: "use", title: "230 Login successful", text: "<code>get ftpfile</code> downloads from /var/ftp/pub. Uploading into pub also needs <code>anon_upload_enable=YES</code>, a folder owned by ftp, and the SELinux boolean.", path: ["ftpd", "home"], tok: "get", cls: { conf: "p", home: "p on" }, val: { home: "/var/ftp/pub" }, term: [[P + "ftp 192.168.1.1", "p"], "Name (192.168.1.1:root): anonymous", "230 Login successful.", ["ftp> cd pub", "in"], ["ftp> get ftpfile", "in"], "226 Transfer complete."] }],
      "anonymous (disabled)": [hello("anonymous"),
        { stage: "check", title: "anonymous_enable=NO", text: "After the change and <code>service vsftpd restart</code>, anonymous is treated like an unknown user.", path: ["ftpd", "conf"], tok: "?", bad: true, cls: { conf: "c on" }, val: { conf: "anonymous=NO" } },
        { stage: "use", title: "530 Login incorrect", text: "", cls: { cli: "c" }, term: [[P + "ftp 192.168.1.1", "p"], "Name (192.168.1.1:root): anonymous", "331 Please specify the password.", "Password: ", ["530 Login incorrect.", "hi"]] }],
      "manish (in user_list)": [hello("manish"),
        { stage: "check", title: "manish is in user_list", text: "With <code>userlist_enable=YES</code> (and userlist_deny left at YES), every name in /etc/vsftpd/user_list is refused before a password is even asked.", path: ["ftpd", "ul"], tok: "?", bad: true, cls: { ul: "c on" } },
        { stage: "use", title: "530 Permission denied", text: "", cls: { cli: "c" }, term: [[P + "ftp 192.168.1.1", "p"], "Name (192.168.1.1:root): manish", ["530 Permission denied.", "hi"], "ftp: Login failed"] }],
      "shreyash (normal user)": [hello("shreyash"),
        { stage: "check", title: "Not in user_list, password correct", text: "<code>local_enable=YES</code> lets Linux users log in with their own password.", path: ["ftpd", "ul"], tok: "?", cls: { ul: "p" } },
        { stage: "use", title: "230: the home folder", text: "<code>get</code> downloads a file, <code>put</code> uploads one (needs <code>write_enable=YES</code>).", path: ["ftpd", "home"], tok: "put", cls: { ul: "p", home: "p on" }, val: { home: "/home/shreyash" }, term: [[P + "ftp 192.168.1.1", "p"], "Name (192.168.1.1:root): shreyash", "230 Login successful.", ["ftp> get test.txt", "in"], "226 Transfer complete.", ["ftp> put test_new.txt", "in"], "226 Transfer complete."] }]
    }
  });
})();
