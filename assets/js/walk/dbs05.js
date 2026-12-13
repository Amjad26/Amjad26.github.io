/* DB Lab 05: string positions for SUBSTRING and REPLACE, and dates moving with DATEADD / DATEDIFF */
(function () {
  const { sql } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "str", label: "Strings" }, { id: "date", label: "Dates" }, { id: "num", label: "Numbers" }],
    legend: [["p", "Selected characters"], ["k", "Result"]],
    fields: [{ id: "s", label: "Text", value: "Database Systems", width: "12rem" }, { id: "start", label: "SUBSTRING start", value: "10", type: "number", width: "5rem" }, { id: "len", label: "length", value: "7", type: "number", width: "5rem" }],
    build(v) {
      const s = v.s, st = parseInt(v.start, 10), ln = parseInt(v.len, 10);
      if (!s || s.length > 24) throw new Error("Type 1 to 24 characters.");
      if (!(st >= 1 && ln >= 0)) throw new Error("Start must be 1 or more and length 0 or more.");
      const S = [];
      const chars = (hi, res) => FX.svg(Math.max(300, s.length * 30 + 20), 96, [...s].map((c, i) => `<g class="fx-box ${hi(i) ? "p on" : ""}"><rect x="${10 + i * 30}" y="20" width="26" height="30" rx="5"/><text x="${23 + i * 30}" y="35" class="fx-bv">${c === " " ? "␣" : StepLab.esc(c)}</text></g><text x="${23 + i * 30}" y="64" class="fx-ip">${i + 1}</text>`).join("") + (res !== undefined ? `<text x="10" y="88" class="fx-bt" style="text-anchor:start;fill:var(--key)">→ '${StepLab.esc(res)}'</text>` : ""), 640);
      S.push({ stage: "str", title: `'${s}' has LEN ${s.length}`, text: "Positions in SQL Server strings are counted from 1, not 0.", view: sql(`SELECT LEN('${s}');`) + chars(() => false) });
      const sub = s.substr(st - 1, ln);
      S.push({ stage: "str", title: `SUBSTRING('${s}', ${st}, ${ln}) = '${sub}'`, text: `Start at character ${st} and take ${ln} characters${st + ln - 1 > s.length ? " (or fewer, if the text ends first)" : ""}.`, view: sql(`SELECT SUBSTRING('${s}', ${st}, ${ln});`) + chars(i => i >= st - 1 && i < st - 1 + ln, sub) });
      S.push({ stage: "str", title: `UPPER and LOWER`, text: "They change every letter and leave other characters alone.", view: sql(`SELECT UPPER('${s}'), LOWER('${s}');`) + chars(() => false, s.toUpperCase() + "', '" + s.toLowerCase()) });
      const base = new Date(Date.UTC(2026, 11, 13)), day = 864e5, fmt = d => d.toISOString().slice(0, 10);
      const strip = (a, b) => { let x = ""; for (let i = 0; i <= 14; i++) { const d = new Date(base.getTime() + i * day), on = i === a || i === b, between = a !== undefined && b !== undefined && i > a && i < b; x += `<g class="fx-box ${on ? "k on" : between ? "p" : ""}"><rect x="${8 + i * 34}" y="20" width="30" height="40" rx="5"/><text x="${23 + i * 34}" y="34" class="fx-ip">${["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][d.getUTCDay()]}</text><text x="${23 + i * 34}" y="50" class="fx-bv">${d.getUTCDate()}</text></g>`; } return FX.svg(530, 76, x, 530); };
      S.push({ stage: "date", title: "GETDATE() = today", text: "Suppose today is 13 December 2026. (GETDATE also returns the time.)", view: sql("SELECT GETDATE();") + strip(0) });
      S.push({ stage: "date", title: `DATEADD(day, 10, GETDATE()) = ${fmt(new Date(base.getTime() + 10 * day))}`, text: "Move forward 10 days. Use a negative number to go back, or month, year, hour … as the date part.", view: sql("SELECT DATEADD(day, 10, GETDATE());") + strip(0, 10) });
      S.push({ stage: "date", title: "DATEDIFF(day, start, end) = 10", text: "DATEDIFF counts date-part boundaries from start to end: end − start. With start and end swapped the answer is −10.", view: sql("SELECT DATEDIFF(day, '2026-12-13', '2026-12-23');") + strip(0, 10) });
      const nums = [["ABS(-22)", 22], ["CEILING(123.25)", 124], ["FLOOR(123.25)", 123], ["ROUND(123.25, 1)", 123.3], ["SQRT(225)", 15], ["POWER(10, 3)", 1000]];
      S.push({ stage: "num", title: "Numeric functions", text: "CEILING rounds up to the next whole number, FLOOR rounds down and ROUND to a number of decimals.", view: `<table class="sqlres"><tbody>${nums.map(([f, r]) => `<tr><td>${f}</td><td class="hit">${r}</td></tr>`).join("")}</tbody></table>` });
      return S;
    }
  });
})();
