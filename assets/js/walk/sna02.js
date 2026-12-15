/* SNA Lab 02: what rpm reads and writes for each kind of command */
(function () {
  const P = "root@server:~/Packages# ";
  const cfg = {
    label: "Command",
    nodes: { pkg: [90, 50, "labnotes-1.1.rpm", "package file"], rpm: [280, 50, "rpm", "the tool", "k"], db: [470, 50, "RPM database", "/var/lib/rpm"], files: [280, 170, "Installed files", "/etc, /usr/share"] },
    links: [["pkg", "rpm"], ["rpm", "db"], ["rpm", "files"]],
    stages: [{ id: "read", label: "Read" }, { id: "change", label: "Change" }, { id: "result", label: "Result" }],
    legend: [["k", "rpm"], ["p", "Changed"], ["c", "Problem"]],
    cases: {
      "rpm -ivh (install)": [
        { stage: "read", title: "rpm opens the package file", text: "<code>-i</code> installs, <code>-v</code> lists what it does and <code>-h</code> prints the # progress bars.", path: ["pkg", "rpm"], tok: "1.0", val: { pkg: "labnotes-1.0.rpm" } },
        { stage: "read", title: "Is it already installed?", text: "rpm checks its database first. labnotes is not there yet, so it goes on.", path: ["rpm", "db"], tok: "?" },
        { stage: "change", title: "Copy the files", text: "The package's files are unpacked into their places.", path: ["rpm", "files"], tok: "files", cls: { files: "p on" } },
        { stage: "change", title: "Record the package", text: "The database now lists labnotes 1.0 with every file's size and checksum.", path: ["rpm", "db"], tok: "1.0", cls: { db: "p on" } },
        { stage: "result", title: "Installed", text: "Running the same command again only says <i>already installed</i>.", cls: { db: "p", files: "p" }, term: [[P + "rpm -ivh labnotes-1.0-1.noarch.rpm", "p"], "Updating / installing...", "labnotes-1.0-1                        ########################################", [P + "rpm -q labnotes", "p"], "labnotes-1.0-1.noarch"] }],
      "rpm -qi (query)": [
        { stage: "read", title: "Ask the database", text: "Query commands (<code>-q</code>) never change anything. <code>-qa</code> lists every package, <code>-qi</code> shows one package's details and <code>-ql</code> its files.", path: ["rpm", "db"], tok: "-qi" },
        { stage: "result", title: "The details come back", text: "Add <code>-p</code> to query a package <i>file</i> that is not installed: <code>rpm -qip labnotes-1.1-1.noarch.rpm</code>.", path: ["db", "rpm"], tok: "info", term: [[P + "rpm -qi labnotes", "p"], "Name        : labnotes", "Version     : 1.0", "Release     : 1", "Architecture: noarch", "Install Date: Mon 14 Dec 2026 08:01:00 AM PKT"] }],
      "rpm -Uvh (upgrade)": [
        { stage: "read", title: "Open the newer package", text: "<code>-U</code> (capital U) upgrades: it installs 1.1 and removes the older version in the same step.", path: ["pkg", "rpm"], tok: "1.1" },
        { stage: "change", title: "Install 1.1's files", text: "New files replace the old ones.", path: ["rpm", "files"], tok: "1.1", cls: { files: "p on" } },
        { stage: "change", title: "Swap the database entry", text: "1.0 is removed from the database and 1.1 is added.", path: ["rpm", "db"], tok: "1.1", cls: { db: "p on" }, val: { db: "labnotes 1.1" } },
        { stage: "result", title: "Upgraded", text: "The manual writes <code>-u</code>; rpm only understands the capital <code>-U</code>.", term: [[P + "rpm -Uvh labnotes-1.1-1.noarch.rpm", "p"], "Updating / installing...", "labnotes-1.1-1                        ########################################", "Cleaning up / removing...", "labnotes-1.0-1                        ########################################"] }],
      "rpm -V (verify)": [
        { stage: "read", title: "Compare files with the database", text: "rpm recomputes each installed file's size, checksum, permissions and owner, and compares them with what it recorded.", path: ["files", "rpm", "db"], tok: "?" },
        { stage: "result", title: "A changed setting file", text: "<b>S</b> size changed, <b>5</b> checksum changed, a dot means that test passed, and <b>c</b> marks a configuration file. No output at all means nothing changed.", cls: { files: "c on" }, term: [[P + "echo 'server=192.168.1.30' > /etc/labnotes.conf", "p"], [P + "rpm -V labnotes", "p"], ["S.5......  c /etc/labnotes.conf", "hi"]] }],
      "rpm -e (remove)": [
        { stage: "change", title: "Delete the package's files", text: "<code>-e</code> (erase) takes the package <i>name</i>, not the file name.", path: ["rpm", "files"], tok: "-e", cls: { files: "dim" } },
        { stage: "change", title: "A changed setting file is kept", text: "rpm does not throw away your edits: it saves the changed file as .rpmsave.", path: ["rpm", "db"], tok: "-e", cls: { files: "dim" }, val: { db: "no labnotes" } },
        { stage: "result", title: "Removed", text: "", term: [[P + "rpm -e labnotes", "p"], "warning: /etc/labnotes.conf saved as /etc/labnotes.conf.rpmsave", [P + "rpm -q labnotes", "p"], "package labnotes is not installed"] }]
    }
  };
  NET.mount(document.getElementById("walk"), cfg);
})();
