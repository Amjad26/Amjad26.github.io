/* DB Lab 14: what full, differential and log backups each contain, on a timeline of changes */
(function () {
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "full", label: "Full" }, { id: "log", label: "Log" }, { id: "diff", label: "Differential" }, { id: "size", label: "Sizes" }],
    legend: [["p", "Full backup"], ["k", "Log backup"], ["c", "Differential"]],
    build() {
      // changes made to the database during the day, as data pages modified
      const events = [["08:00", "FULL", "Full backup of all 100 pages"], ["09:00", "chg", "12 pages changed"], ["10:00", "LOG", "Log backup: the changes since 08:00"], ["11:00", "chg", "8 more pages changed"], ["12:00", "DIFF", "Differential: every page changed since the full (20)"], ["13:00", "chg", "5 more pages changed"], ["14:00", "LOG", "Log backup: the changes since 10:00"]];
      const line = (k) => {
        let s = `<path d="M20 70H620" class="wire2"/>`;
        events.slice(0, k + 1).forEach(([t, kind, d], i) => {
          const x = 30 + i * 95, cls = kind === "FULL" ? "p" : kind === "LOG" ? "k" : kind === "DIFF" ? "c" : "";
          if (kind === "chg") s += `<circle cx="${x}" cy="70" r="6" class="dot-chg"/><text x="${x}" y="100" class="fx-ip">${t}</text><text x="${x}" y="52" class="fx-ip">edits</text>`;
          else s += `<g class="fx-box ${cls} ${i === k ? "on fx-flash" : ""}"><rect x="${x - 34}" y="52" width="68" height="36" rx="7"/><text x="${x}" y="70" class="fx-bt" style="font-weight:700">${kind}</text></g><text x="${x}" y="104" class="fx-ip">${t}</text>`;
        });
        return FX.svg(640, 116, s, 640);
      };
      const S = [];
      events.forEach((e, i) => { if (e[1] !== "chg" || i === 1) S.push({ stage: e[1] === "FULL" ? "full" : e[1] === "LOG" ? "log" : e[1] === "DIFF" ? "diff" : "full", title: `${e[0]}: ${e[2]}`, text: e[1] === "FULL" ? "A full backup copies the whole database and starts a new backup chain." : e[1] === "LOG" ? "A log backup copies the transaction log since the previous log backup, then lets SQL Server reuse that part of the log. It allows restoring to any moment." : e[1] === "DIFF" ? "A differential backup copies every page changed since the last full backup, so it grows during the day until the next full backup." : "The database is in use: rows are inserted and updated.", view: line(i) }); });
      const sz = [["Full (08:00)", 100, "p"], ["Log (10:00)", 12, "k"], ["Differential (12:00)", 20, "c"], ["Log (14:00)", 13, "k"]];
      S.push({ stage: "size", title: "How big is each backup?", text: "Full backups are largest; differential and log backups are small and fast, which is why a typical plan is a weekly full, a daily differential and a log backup every 15 minutes.", view: FX.svg(520, 160, sz.map(([n, p, c], i) => `<text x="150" y="${30 + i * 34}" class="fx-bt" style="text-anchor:end">${n}</text><g class="bar ${c === "p" ? "p" : c === "k" ? "k" : "c"}"><rect x="160" y="${18 + i * 34}" width="${p * 3.2}" height="22" rx="4"/></g><text x="${168 + p * 3.2}" y="${30 + i * 34}" class="fx-bt" style="text-anchor:start">${p} pages</text>`).join(""), 520) });
      return S;
    }
  });
})();
