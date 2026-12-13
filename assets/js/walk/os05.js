/* OS Lab 05: the shell expands a wildcard by testing every file name */
(function () {
  const { term, note } = OS;
  const N = ["apple.txt", "banana.txt", "berry.txt", "cherry.c", "grape.txt", "guava.md", "Data001", "Data1234", "README", "g7"];
  const P = { "*": /^.*$/, "g*": /^g.*$/, "b*.txt": /^b.*\.txt$/, "Data???": /^Data...$/, "[abc]*": /^[abc].*$/, "[[:upper:]]*": /^[A-Z].*$/, "*[![:lower:]]": /^.*[^a-z]$/ };
  function grid(k, pat) {
    let s = "";
    N.forEach((n, i) => { const x = 10 + (i % 5) * 110, y = 10 + Math.floor(i / 5) * 46, ok = P[pat].test(n), cls = i < k ? (ok ? "p" : "dim") : i === k ? (ok ? "p on" : "c on") : "";
      s += `<g class="fx-box ${cls}"><rect x="${x}" y="${y}" width="100" height="34" rx="7"/><text x="${x + 50}" y="${y + 17}" class="osv-t">${n}</text></g>`; });
    return FX.svg(560, 100, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "test", label: "Test each name" }, { id: "run", label: "Run the command" }],
    legend: [["p", "Matches"], ["c", "Does not match"]],
    fields: [{ id: "p", label: "Pattern", value: "b*.txt", type: "select", options: Object.keys(P) }],
    build(v) {
      const pat = v.p, S = [];
      const why = { "*": "* matches any characters, even none.", "g*": "Starts with g, then anything.", "b*.txt": "Starts with b and ends with .txt.", "Data???": "Data followed by exactly three characters.", "[abc]*": "First character a, b or c.", "[[:upper:]]*": "First character an uppercase letter.", "*[![:lower:]]": "Last character not a lowercase letter." }[pat];
      N.forEach((n, i) => S.push({ stage: "test", title: `${n}: ${P[pat].test(n) ? "matches" : "no match"}`, text: why, view: grid(i, pat) }));
      const hits = N.filter(n => P[pat].test(n)).sort();
      S.push({ stage: "run", title: `ls receives ${hits.length} names`, text: "The shell replaces the pattern with the matching names before ls even starts; ls never sees the * or ?.", view: grid(N.length, pat) + term([[`me@vm:~/wild$ ls ${pat}`, "p"], hits.join("  ")]) + note(`What actually runs: <code>ls ${hits.join(" ")}</code>`) });
      return S;
    }
  });
})();
