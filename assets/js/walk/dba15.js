/* DBA Lab 15: BREAK hides repeated values and COMPUTE adds group totals */
(function () {
  const { table, sql } = SQ, { term } = DB;
  const R = [["Indus Traders", "SD", "Regular", 1430], ["Ravi Textiles", "PB", "Premium", 2500], ["Chenab Mills", "PB", "Premium", 990], ["Clifton Motors", "SD", "Premium", 4500], ["Lahore Steel", "PB", "Regular", 10000]];
  const money = x => "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "q", label: "The query" }, { id: "brk", label: "BREAK" }, { id: "cmp", label: "COMPUTE" }],
    legend: [["k", "Group boundary"]],
    fields: [{ id: "b", label: "Break on", value: "ACCOUNT", type: "select", options: ["ACCOUNT", "STATE"] }, { id: "f", label: "Compute", value: "sum avg", type: "select", options: ["sum avg", "count", "max"] }],
    build(v) {
      const S = [], bk = v.b, bi = bk === "ACCOUNT" ? 2 : 1, ORD = ["avg", "count", "max", "min", "sum"], funcs = v.f.split(" ").sort((a, b) => ORD.indexOf(a) - ORD.indexOf(b));
      const rows = R.slice().sort((a, b) => a[bi] < b[bi] ? -1 : a[bi] > b[bi] ? 1 : 0);
      const cols = [bk, "CNAME", bk === "ACCOUNT" ? "ST" : "ACCOUNT", "AMOUNT"];
      const ord = r => [r[bi], r[0], r[bi === 2 ? 1 : 2], r[3]];
      S.push({ stage: "q", title: `ORDER BY ${bk.toLowerCase()} first`, text: "BREAK only makes sense on sorted rows: equal values must sit next to each other.", view: sql(`select ${bk.toLowerCase()}, cname, ${bk === "ACCOUNT" ? "state" : "account"}, amount from clients\n       order by ${bk.toLowerCase()};`) + table(cols, rows.map(ord), { row: i => "g" + (rows.findIndex(r => r[bi] === rows[i][bi]) === i ? 0 : 1) }) });
      const w = bk === "ACCOUNT" ? 10 : 2, other = bk === "ACCOUNT" ? 2 : 10;
      const head = `${bk.padEnd(w)} CNAME                ${(bk === "ACCOUNT" ? "ST" : "ACCOUNT").padEnd(other)}      AMOUNT`, dash = `${"-".repeat(w)} -------------------- ${"-".repeat(other)} -----------`;
      const line = (r, show) => `${(show ? r[bi] : "").padEnd(w)} ${r[0].padEnd(20)} ${r[bi === 2 ? 1 : 2].padEnd(other)} ${money(r[3]).padStart(11)}`;
      const plain = [head, dash], groups = [];
      rows.forEach((r, i) => { const first = i === 0 || rows[i - 1][bi] !== r[bi]; if (first) { if (i) plain.push(""); groups.push([]); } groups[groups.length - 1].push(r); plain.push(line(r, first)); });
      S.push({ stage: "brk", title: `break on ${bk.toLowerCase()} skip 1`, text: "Each group's value is printed once, and a blank line separates the groups.", view: sql(`break on ${bk.toLowerCase()} skip 1\ncolumn amount format $99,999.99`) + term(plain) });
      const rep = [head, dash];
      groups.forEach((g, gi) => {
        g.forEach((r, i) => rep.push(line(r, i === 0)));
        rep.push(["*".repeat(w) + " ".repeat(22 + other + 1) + (funcs[0] === "count" ? " ".repeat(0) : "") + "-----------", "dim"]);
        funcs.forEach(f => { const a = g.map(r => r[3]); const val = f === "sum" ? a.reduce((x, y) => x + y, 0) : f === "avg" ? a.reduce((x, y) => x + y, 0) / a.length : f === "max" ? Math.max(...a) : a.length;
          rep.push([f.padEnd(w) + " ".repeat(22 + other + 1) + (f === "count" ? String(val).padStart(11) : money(val).padStart(11)), "hi"]); });
        if (gi < groups.length - 1) rep.push("");
        S.push({ stage: "cmp", title: `compute ${v.f} of amount on ${bk.toLowerCase()}: group ${g[0][bi]}`, text: "At the end of each group: asterisks under the break column, dashes under the computed column, then one line per function.", view: sql(`compute ${v.f} of amount on ${bk.toLowerCase()}`) + term(rep.slice()) });
      });
      S.push({ stage: "cmp", title: "Clean up", text: "CLEAR BREAK, CLEAR COMPUTE and CLEAR COLUMN, or the next query in the session is formatted the same way.", view: sql("clear break\nclear compute\nclear column") + term(["breaks cleared", "computes cleared", "columns cleared"]) });
      return S;
    }
  });
})();
