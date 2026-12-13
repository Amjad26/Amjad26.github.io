/* OS Lab 03: how cd resolves absolute and relative paths, one component at a time */
(function () {
  const { term, note } = OS;
  const POS = { "/": [280, 20], "/usr": [140, 80], "/usr/bin": [80, 140], "/usr/include": [200, 140], "/home": [420, 80], "/home/me": [420, 140], "/home/me/Documents": [340, 200], "/home/me/projects": [500, 200] };
  const EDGES = [["/", "/usr"], ["/", "/home"], ["/usr", "/usr/bin"], ["/usr", "/usr/include"], ["/home", "/home/me"], ["/home/me", "/home/me/Documents"], ["/home/me", "/home/me/projects"]];
  const name = p => p === "/" ? "/" : p.slice(p.lastIndexOf("/") + 1);
  function draw(at, visited) {
    let s = EDGES.map(([a, b]) => `<path d="M${POS[a][0]} ${POS[a][1] + 14}L${POS[b][0]} ${POS[b][1] - 14}" class="osv-l ${visited.includes(a) && visited.includes(b) ? "on" : ""}"/>`).join("");
    Object.entries(POS).forEach(([p, [x, y]]) => s += `<g class="fx-box ${p === at ? "p on" : visited.includes(p) ? "p" : p === "/home/me" ? "k" : ""}"><rect x="${x - 50}" y="${y - 14}" width="100" height="28" rx="7"/><text x="${x}" y="${y}" class="osv-t">${name(p)}</text></g>`);
    return FX.svg(560, 230, s, 560);
  }
  const CASES = { "cd /usr/bin": ["/home/me", "/usr/bin"], "cd ../../usr/include": ["/home/me", "../../usr/include"], "cd ~/projects": ["/usr/bin", "~/projects"], "cd ..": ["/home/me/Documents", ".."], "cd ./Documents": ["/home/me", "./Documents"] };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "walk", label: "Follow the path" }, { id: "end", label: "Arrive" }],
    legend: [["p", "On the way"], ["k", "Home (~)"]],
    fields: [{ id: "c", label: "Command", value: "cd ../../usr/include", type: "select", options: Object.keys(CASES) }],
    build(v) {
      const [from, path] = CASES[v.c], S = [];
      let cur = path.startsWith("/") ? "/" : path.startsWith("~") ? "/home/me" : from;
      const first = path.startsWith("/") ? "An absolute path starts at the root, /, wherever you are." : path.startsWith("~") ? "~ means your home directory, /home/me." : `A relative path starts at the working directory, ${from}.`;
      const vis = [cur];
      S.push({ stage: "start", title: v.c, text: first, view: draw(cur, vis) + term([[`me@vm:${from.replace("/home/me", "~")}$ ${v.c}`, "p"]]) });
      path.replace(/^~\/?/, "").split("/").filter(Boolean).forEach(c => {
        if (c === ".") { S.push({ stage: "walk", title: ". stays here", text: ". is the current directory.", view: draw(cur, vis.slice()) }); return; }
        cur = c === ".." ? (cur.slice(0, cur.lastIndexOf("/")) || "/") : (cur === "/" ? "" : cur) + "/" + c;
        vis.push(cur);
        S.push({ stage: "walk", title: c === ".." ? `.. goes up to ${name(cur)}` : `into ${c}`, text: `Now at ${cur}.`, view: draw(cur, vis.slice()) });
      });
      S.push({ stage: "end", title: `pwd prints ${cur}`, text: "The prompt shows the new working directory; ~ stands for /home/me.", view: draw(cur, vis) + term([[`me@vm:${cur.replace("/home/me", "~")}$ pwd`, "p"], cur]) });
      return S;
    }
  });
})();
