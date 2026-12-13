/* DBA Lab 19: which sites a statement touches decides the level of distribution it needs */
(function () {
  const { sql } = SQ, { box } = DB;
  const SITES = { A: [70, ["CUSTOMER", "PROD_A"]], B: [280, ["INVOICE", "INV_LINE", "PROD_B"]], C: [490, ["(no tables)"]] };
  const OPS = {
    "(1) select from customer": [["SELECT * FROM customer;", ["A"]]],
    "(2) select from invoice": [["SELECT * FROM invoice WHERE inv_date > '10-apr-25';", ["B"]]],
    "(3) update customer + insert invoice": [["UPDATE customer SET balance = balance + 100 WHERE cus_num = '20938';", ["A"]], ["INSERT INTO invoice VALUES ( … );", ["B"]]],
    "(4) select customer + select prod_a": [["SELECT * FROM customer;", ["A"]], ["SELECT * FROM prod_a;", ["A"]]],
    "(5) join customer and invoice": [["SELECT * FROM customer c, invoice i WHERE c.cnum = i.cnum;", ["A", "B"]]]};
  function map(on) {
    let s = "";
    Object.entries(SITES).forEach(([k, [x, t]]) => { const hit = on.includes(k), me = k === "C";
      s += `<g class="fx-box ${hit ? "k on" : me ? "p" : ""}"><rect x="${x - 60}" y="20" width="120" height="${36 + t.length * 16}" rx="10"/><text x="${x}" y="40" class="fx-bt">Site ${k}${me ? " (you)" : ""}</text>${t.map((n, i) => `<text x="${x}" y="${60 + i * 16}" class="fx-bt" style="font-size:10px">${n}</text>`).join("")}</g>`;
      if (hit) s += `<path d="M490 120 Q ${(490 + x) / 2} 175 ${x} ${36 + t.length * 16 + 20}" class="pf-ptr"/>`; });
    return FX.svg(560, 190, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "sites", label: "The sites" }, { id: "run", label: "Run at site C" }, { id: "kind", label: "Classify" }],
    legend: [["k", "Site used"]],
    fields: [{ id: "op", label: "Operation", value: Object.keys(OPS)[2], type: "select", options: Object.keys(OPS) }],
    build(v) {
      const S = [], st = OPS[v.op];
      S.push({ stage: "sites", title: "Three sites, one logical database", text: "Every operation below is typed at site C, which has no tables of its own.", view: map([]) });
      const used = new Set();
      st.forEach(([q, sites], i) => { sites.forEach(x => used.add(x)); S.push({ stage: "run", title: `Statement ${i + 1}: site${sites.length > 1 ? "s" : ""} ${sites.join(" and ")}`, text: sites.length > 1 ? "One statement needs data from two sites at once." : `All of this statement's data is at site ${sites[0]}.`, view: sql(q) + map(sites) }); });
      const multi = st.length > 1, oneStmtMany = st.some(s => s[1].length > 1);
      const kind = oneStmtMany ? "Distributed request" : multi && used.size > 1 ? "Distributed transaction" : multi ? "Remote transaction" : "Remote request";
      const why = { "Remote request": "One SQL statement, at one remote site.", "Remote transaction": "Several statements, all at the same remote site.", "Distributed transaction": "Several statements at several sites, but each statement uses only one site.", "Distributed request": "A single statement that uses several sites: the highest level, a true distributed DBMS." }[kind];
      S.push({ stage: "kind", title: kind, text: why, view: map([...used]) + box(`<b>${st.length} statement${st.length > 1 ? "s" : ""}</b>, <b>${used.size} site${used.size > 1 ? "s" : ""}</b> → ${kind}`, "ok") });
      return S;
    }
  });
})();
