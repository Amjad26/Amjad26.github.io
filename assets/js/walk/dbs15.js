/* DB Lab 15: choosing and applying the backups needed to recover to a moment in time */
(function () {
  const { sql } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "plan", label: "Which backups?" }, { id: "restore", label: "Restore" }, { id: "online", label: "Online" }],
    legend: [["p", "Needed"], ["k", "Being restored"]],
    fields: [{ id: "t", label: "Recover to", value: "13:30", type: "select", options: ["09:30", "11:30", "13:30"] }],
    build(v) {
      const B = [["08:00", "FULL", "full.bak"], ["10:00", "LOG", "log1.trn"], ["12:00", "DIFF", "diff.dif"], ["14:00", "LOG", "log2.trn"]];
      const tm = v.t, h = parseInt(tm, 10) + 0.5;
      // full, then the latest differential before the target, then the logs after it up to and past the target
      const need = [0];
      const diffOk = h > 12;
      if (diffOk) need.push(2);
      const fromT = diffOk ? 12 : 8;
      B.forEach((b, i) => { if (b[1] === "LOG" && parseInt(b[0], 10) > fromT) { if (!need.some(j => B[j][1] === "LOG" && parseInt(B[j][0], 10) >= h)) need.push(i); } });
      const line = (cur = -1, done = -1) => FX.svg(560, 110, `<path d="M20 60H540" class="wire2"/>` + B.map(([t, k], i) => { const x = 60 + i * 130, on = need.includes(i); return `<g class="fx-box ${on ? "p" : "dim"} ${i === cur ? "k on" : ""}"><rect x="${x - 36}" y="42" width="72" height="36" rx="7"/><text x="${x}" y="60" class="fx-bt" style="font-weight:700">${k}</text></g><text x="${x}" y="96" class="fx-ip">${t}${i <= done && on ? " ✓" : ""}</text>`; }).join("") + `<path d="M${60 + (h - 8) / 2 * 130} 24V86" class="pf-ptr" style="stroke:var(--cipher)"/><text x="${60 + (h - 8) / 2 * 130}" y="18" class="fx-bt" style="fill:var(--cipher)">${tm} mistake</text>`, 560);
      const S = [];
      S.push({ stage: "plan", title: `Recover to just before ${tm}`, text: `Start from the last full backup, add ${diffOk ? "the latest differential before the mistake (it contains every change since the full), then" : "(the differential at 12:00 is after the mistake, so it cannot help), then"} the log backups up to the one that covers ${tm}.`, view: line() });
      need.forEach((i, k) => {
        const last = k === need.length - 1, b = B[i];
        const stmt = b[1] === "LOG" ? `RESTORE LOG Lab FROM DISK = '${b[2]}' WITH ${last ? `STOPAT = '2026-12-13 ${tm.replace(":30", ":29")}:00', RECOVERY` : "NORECOVERY"};` : `RESTORE DATABASE Lab FROM DISK = '${b[2]}' WITH ${last ? "RECOVERY" : "NORECOVERY"};`;
        S.push({ stage: "restore", title: `Restore ${b[1]} (${b[0]})`, text: last ? "The last step uses RECOVERY: unfinished transactions are rolled back and the database comes online." + (b[1] === "LOG" ? " STOPAT stops replaying the log just before the mistake." : "") : "NORECOVERY keeps the database in the “restoring” state so more backups can be applied.", view: sql(stmt) + line(i, i - 1) });
      });
      S.push({ stage: "online", title: "The database is back", text: `Everything up to ${tm.replace(":30", ":29")} is restored and the mistake is gone. Work done after it must be redone. Without log backups, the best possible would have been the last full or differential backup.`, view: line(-1, 9) });
      return S;
    }
  });
})();
