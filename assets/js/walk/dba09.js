/* DBA Lab 09: connectivity decides the ERD and the tables (invoices and checks) */
(function () {
  const { table } = SQ, { rel, box } = DB;
  // crow's foot ends: "1" one, "M" many; x is where the line meets the box, d = +1 (line goes right) or -1
  function mark(x, y, d, kind, opt) {
    let s = "";
    if (kind === "M") [-8, 0, 8].forEach(o => s += `<path d="M${x + d * 16} ${y}L${x} ${y + o}"/>`); else s += `<path d="M${x + d * 9} ${y - 8}V${y + 8}"/>`;
    const b = kind === "M" ? 20 : 15;
    s += opt ? `<circle cx="${x + d * (b + 5)}" cy="${y}" r="5" class="o"/>` : `<path d="M${x + d * b} ${y - 8}V${y + 8}"/>`;
    return s;
  }
  const ent = (x, y, name, attrs, cls = "") => `<g class="ent ${cls}"><rect x="${x}" y="${y}" width="150" height="${30 + attrs.length * 17}" rx="6"/><path d="M${x} ${y + 24}H${x + 150}" class="hd"/><text x="${x + 75}" y="${y + 16}" class="et">${name}</text>` +
    attrs.map((a, i) => `<text x="${x + 10}" y="${y + 40 + i * 17}" class="${a.startsWith("PK") ? "u" : ""}">${a}</text>`).join("") + "</g>";
  const fig = body => `<svg class="er2" viewBox="0 0 560 150" style="max-width:560px">${body}</svg>`;
  const link = (x1, x2, y, a, b, oa, ob, label) => `<g class="lines"><path d="M${x1} ${y}H${x2}"/>${mark(x1, y, 1, a, oa)}${mark(x2, y, -1, b, ob)}</g><text x="${(x1 + x2) / 2}" y="${y - 10}" class="rl">${label}</text>`;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "rule", label: "Business rule" }, { id: "erd", label: "ERD" }, { id: "tab", label: "Tables" }],
    legend: [["p", "Foreign key"]],
    fields: [{ id: "c", label: "Connectivity", value: "M:N", type: "select", options: ["1:1", "1:M", "M:N"] }],
    build(v) {
      const S = [], c = v.c;
      const rule = { "1:1": "Each invoice is paid by one check, and each check pays one invoice.", "1:M": "An invoice can be paid by several checks, but a check pays only one invoice.", "M:N": "An invoice can be paid by several checks, and one check can pay several invoices." }[c];
      S.push({ stage: "rule", title: `Connectivity ${c}`, text: rule, view: box(`<b>Business rule:</b> ${rule}`) + box("Read every relationship in both directions: one invoice → how many checks? one check → how many invoices?") });
      if (c === "M:N") {
        S.push({ stage: "erd", title: "M:N cannot be stored directly", text: "Neither table can hold a single foreign key for a many-to-many link.", view: fig(ent(10, 20, "INVOICE", ["PK INVNUM", "AMOUNT"]) + ent(400, 20, "CHECK", ["PK CHECKNUM", "CHKAMOUNT"]) + link(160, 400, 50, "M", "M", true, false, "paid by")) });
        S.push({ stage: "erd", title: "A bridge entity resolves it", text: "PAYMENT sits between them: one invoice has many payments, one check has many payments.",
          view: fig(ent(10, 20, "INVOICE", ["PK INVNUM", "AMOUNT"]) + ent(205, 20, "PAYMENT", ["PK INVNUM, CHECKNUM", "AMTAPPLIED"], "new") + ent(400, 20, "CHECK", ["PK CHECKNUM", "CHKAMOUNT"]) + link(160, 205, 50, "1", "M", false, true, "") + link(355, 400, 50, "M", "1", false, false, "")) });
        S.push({ stage: "tab", title: "Three tables", text: "PAYMENT's key combines both keys, and each half is a foreign key.", view: rel("INVOICE", ["_INVNUM", "AMOUNT"]) + rel("CHECK", ["_CHECKNUM", "CHKAMOUNT"]) + rel("PAYMENT", ["_INVNUM", "_CHECKNUM", "AMTAPPLIED"], "new") +
          table(["INVNUM", "CHECKNUM", "AMTAPPLIED"], [["501", "9001", "3000"], ["502", "9001", "1200"], ["502", "9002", "800"]], { title: "PAYMENT", cell: (i, j) => j < 2 ? "hit" : "" }) });
      } else {
        const one = c === "1:1";
        S.push({ stage: "erd", title: one ? "One on each side" : "One invoice, many checks", text: one ? "Both ends are 'one'. The check end is optional: an invoice may be unpaid." : "The crow's foot on the CHECK end means many.",
          view: fig(ent(10, 20, "INVOICE", ["PK INVNUM", "AMOUNT"]) + ent(400, 20, "CHECK", ["PK CHECKNUM", "FK INVNUM", "CHKAMOUNT"]) + link(160, 400, 50, "1", one ? "1" : "M", false, true, "paid by")) });
        S.push({ stage: "tab", title: "The foreign key goes on the 'many' (or either) side", text: one ? "CHECK.INVNUM is a foreign key declared UNIQUE, so no invoice is paid by two checks." : "CHECK.INVNUM repeats: invoice 502 is paid by two checks.",
          view: rel("INVOICE", ["_INVNUM", "AMOUNT"]) + rel("CHECK", ["_CHECKNUM", "INVNUM", "CHKAMOUNT"]) + table(["CHECKNUM", "INVNUM", "CHKAMOUNT"], one ? [["9001", "501", "3000"], ["9002", "502", "2000"]] : [["9001", "501", "3000"], ["9002", "502", "1200"], ["9003", "502", "800"]], { cell: (i, j) => j === 1 ? "hit" : "" }) });
      }
      return S;
    }
  });
})();
