/* SNA Lab 14: how Apache picks the folder for each request */
(function () {
  const nodes = { br: [80, 60, "Browser", "client"], hosts: [80, 170, "/etc/hosts", "www.svkm.com"], ap: [300, 60, "httpd", "192.168.1.1:80", "k"], vh: [500, 60, "VirtualHost", "ServerName"], doc: [400, 170, "DocumentRoot", ""], log: [560 - 60, 170, "access log", ""] };
  nodes.doc = [300, 170, "DocumentRoot", ""];
  const links = [["br", "hosts"], ["br", "ap"], ["ap", "vh"], ["ap", "doc"], ["ap", "log"]];
  const DR = "/var/www/virtual/www.svkm.com/html";
  NET.mount(document.getElementById("walk"), {
    label: "Request", nodes, links,
    stages: [{ id: "name", label: "Find the address" }, { id: "host", label: "Pick the site" }, { id: "page", label: "Send the page" }],
    legend: [["k", "Apache"], ["p", "Found"], ["c", "Error"]],
    cases: {
      "http://www.svkm.com/": [
        { stage: "name", title: "Which address is www.svkm.com?", text: "There is no DNS entry for it, so the lab adds <code>192.168.1.1 www.svkm.com</code> to /etc/hosts.", path: ["br", "hosts"], tok: "?", cls: { hosts: "p" } },
        { stage: "host", title: "GET / with Host: www.svkm.com", text: "The browser connects to 192.168.1.1 port 80 and names the site it wants in the Host header.", path: ["br", "ap"], tok: "GET" },
        { stage: "host", title: "Match ServerName", text: "<code>NameVirtualHost *:80</code> turns on name-based hosting; the VirtualHost with <code>ServerName www.svkm.com</code> matches.", path: ["ap", "vh"], tok: "Host", cls: { vh: "p on" } },
        { stage: "page", title: "Read index.html", text: `The site's DocumentRoot is <code>${DR}</code>.`, path: ["ap", "doc"], tok: "index", cls: { vh: "p", doc: "p on" }, val: { doc: "…/www.svkm.com/html" } },
        { stage: "page", title: "200 OK", text: "The page goes back and the request is logged in the site's own log file.", path: ["ap", "br"], tok: "200", cls: { vh: "p", doc: "p" }, val: { doc: "…/www.svkm.com/html" }, term: [["root@server:~# links -dump http://www.svkm.com/", "p"], "   Today we complete Apache web server practical."] }],
      "http://192.168.1.1/": [
        { stage: "host", title: "GET / with Host: 192.168.1.1", text: "No name lookup is needed for an address.", path: ["br", "ap"], tok: "GET" },
        { stage: "host", title: "No ServerName matches", text: "Apache uses the <b>first</b> VirtualHost listed for *:80. In the lab it is the only one, www.svkm.com.", path: ["ap", "vh"], tok: "Host", cls: { vh: "k on" } },
        { stage: "page", title: "The same page", text: "Add a first, default VirtualHost if the address should show a different site.", path: ["ap", "doc", "ap", "br"], tok: "200", cls: { doc: "p" }, val: { doc: "…/www.svkm.com/html" } }],
      "http://www.svkm.com/missing.html": [
        { stage: "host", title: "GET /missing.html", text: "The VirtualHost matches as before.", path: ["br", "ap", "vh"], tok: "GET", cls: { vh: "p" } },
        { stage: "page", title: "No such file", text: `Apache looks for ${DR}/missing.html.`, path: ["ap", "doc"], tok: "?", bad: true, cls: { vh: "p", doc: "c on" }, val: { doc: "…/www.svkm.com/html" } },
        { stage: "page", title: "404 Not Found", text: "The error is logged too, with status 404.", path: ["ap", "br"], tok: "404", cls: { br: "c" }, note: "HTTP/1.1 404 Not Found", ncls: "bad" }]
    }
  });
})();
