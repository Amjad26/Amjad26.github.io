/* SNA Lab 09: Squid reads http_access lines from the top and stops at the first match */
(function () {
  const { tbl } = OS;
  const RULES = ["http_access deny deny_host", "http_access deny web_deny", "http_access allow allow_network", "http_access deny all"];
  const rules = hit => tbl(["#", "Rule"], RULES.map((r, i) => [i + 1, r]), { row: i => i === hit ? "cur" : i < hit ? "drop" : "", title: "squid.conf, read from the top" });
  const nodes = { cli: [80, 60, "Client", "192.168.1.20"], squid: [280, 60, "squid", "192.168.1.1:3128", "k"], web: [480, 60, "Web server", ""], log: [280, 170, "access.log", ""] };
  const links = [["cli", "squid"], ["squid", "web"], ["squid", "log"]];
  function flow(ip, site, hit, ok, logline) {
    const v = { cli: ip, web: site };
    return [
      { stage: "ask", title: `${ip} asks for ${site}`, text: "The browser is set to use the proxy, so it sends the request to Squid instead of the web site.", path: ["cli", "squid"], tok: "GET", val: v },
      ...RULES.slice(0, hit + 1).map((r, i) => ({ stage: "rules", title: i === hit ? `Rule ${i + 1} matches` : `Rule ${i + 1} does not match`, text: i === hit ? (ok ? "An allow rule: Squid fetches the page." : "A deny rule: Squid stops here and sends back an error page.") : "Squid moves on to the next line.", val: v, cls: { squid: i === hit ? (ok ? "p on" : "c on") : "k" }, diagram: true, html: rules(i) })),
      ok ? { stage: "answer", title: "200 OK, through the proxy", text: "Squid fetches the page, may keep a copy in its cache, and passes it on.", path: ["squid", "web", "squid", "cli"], tok: "200", val: v, cls: { web: "p" } }
         : { stage: "answer", title: "403 Forbidden", text: "The web site never sees the request. The error page says <i>Access Denied</i> (ERR_ACCESS_DENIED).", path: ["squid", "cli"], tok: "403", bad: true, val: v, cls: { cli: "c" } },
      { stage: "answer", title: "One line in the log", text: "Every request is logged with the client's address and the result.", path: ["squid", "log"], tok: "log", val: v, term: [["root@server:~# tail -1 /var/log/squid/access.log", "p"], [logline, "hi"]] }];
  }
  NET.mount(document.getElementById("walk"), {
    label: "Request", nodes, links,
    stages: [{ id: "ask", label: "Request" }, { id: "rules", label: "Rules" }, { id: "answer", label: "Answer" }],
    legend: [["k", "Proxy"], ["p", "Allowed"], ["c", "Denied"]],
    cases: {
      "192.168.1.20 opens 192.168.1.3": flow("192.168.1.20", "192.168.1.3", 2, true, "192.168.1.20 TCP_MISS/200 http://192.168.1.3/"),
      "192.168.1.20 opens www.yahoo.com": flow("192.168.1.20", "www.yahoo.com", 1, false, "192.168.1.20 TCP_DENIED/403 http://www.yahoo.com/"),
      "192.168.1.14 opens 192.168.1.3": flow("192.168.1.14", "192.168.1.3", 0, false, "192.168.1.14 TCP_DENIED/403 http://192.168.1.3/")
    }
  });
})();
