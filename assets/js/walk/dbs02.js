/* DB Lab 02: a database's files: data goes to .mdf/.ndf, every change is logged in .ldf, and files grow by FILEGROWTH */
(function () {
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "create", label: "CREATE DATABASE" }, { id: "grow", label: "Files grow" }, { id: "drop", label: "DROP" }],
    legend: [["p", "Data file"], ["c", "Log file"]],
    fields: [{ id: "grow", label: "FILEGROWTH (MB)", value: "10", type: "number", width: "6rem" }],
    build(v) {
      const g = parseInt(v.grow, 10);
      if (!(g >= 1 && g <= 50)) throw new Error("Choose a growth of 1 to 50 MB.");
      const S = [];
      let mdf = { size: 5, used: 0 }, ndf = { size: 5, used: 0 }, ldf = { size: 10, used: 0 };
      const files = (note, flash = -1) => {
        const fs = [["Manvendra.mdf", "primary data", mdf, "p"], ["Manvendra_1.ndf", "secondary data", ndf, "p"], ["Manvendra_log.ldf", "transaction log", ldf, "c"]];
        let s = "";
        fs.forEach(([n, d, f, cls], i) => {
          const x = 20 + i * 170, H = 120, scale = 3, h = Math.min(H, f.size * scale), u = Math.min(h, f.used * scale);
          s += `<text x="${x + 60}" y="18" class="fx-bt">${n}</text><text x="${x + 60}" y="32" class="fx-ip">${d}</text>`;
          s += `<rect x="${x + 20}" y="${40 + H - h}" width="80" height="${h}" rx="6" class="file-cap ${cls}${i === flash ? " fx-flash" : ""}"/><rect x="${x + 20}" y="${40 + H - u}" width="80" height="${u}" rx="6" class="file-use ${cls}"/>`;
          s += `<text x="${x + 60}" y="${180}" class="fx-bt">${f.used} / ${f.size} MB</text>`;
        });
        return FX.svg(530, 196, s, 530) + (note ? `<p class="pf-note">${note}</p>` : "");
      };
      S.push({ stage: "create", title: "CREATE DATABASE makes three files", text: "The primary data file holds the startup information and tables; the secondary data file holds more data; the log records every change so transactions can be recovered.", view: files("Sizes: 5 MB, 5 MB and 10 MB, as in the manual's script.") });
      [3, 4, 4, 5].forEach((add, i) => {
        mdf.used += add; ldf.used += Math.ceil(add / 2);
        let grew = "";
        if (mdf.used > mdf.size) { mdf.size += g; grew = `The primary file was full, so SQL Server grew it by FILEGROWTH = ${g} MB.`; }
        if (ldf.used > ldf.size) { ldf.size = Math.min(1024, Math.ceil(ldf.size * 1.1) + 1); grew += " The log grew by 10%."; }
        S.push({ stage: "grow", title: `Insert ${add} MB of rows`, text: `Data goes into the data file and the changes are written to the log first. ${grew || "There is still free space."}`, view: files("", grew ? 0 : -1) });
      });
      S.push({ stage: "drop", title: "DROP DATABASE Manvendra", text: "All three files are deleted. Switch to another database (USE master) first: a database in use cannot be dropped.", view: FX.svg(530, 80, `<text x="265" y="40" class="fx-bt" style="fill:var(--cipher);font-size:14px">Manvendra.mdf · Manvendra_1.ndf · Manvendra_log.ldf deleted</text>`, 530) });
      return S;
    }
  });
})();
