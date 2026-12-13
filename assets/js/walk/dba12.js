/* DBA Lab 12: a counter table numbers each check-out transaction */
(function () {
  const { table, sql, side } = SQ, { term } = DB;
  const P = { "111": ["LED Monitor", 149.99], "222": ["Keyboard", 19.99], "333": ["Mouse", 9.49], "444": ["Laptop", 899.00], "555": ["Webcam", 39.95] };
  const money = x => "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "in", label: "Input" }, { id: "ins", label: "Record it" }, { id: "next", label: "Move the counter" }],
    legend: [["p", "New or changed"], ["k", "Value used"]],
    fields: [{ id: "pid", label: "Product ID", value: "444", type: "select", options: Object.keys(P) }, { id: "qty", label: "Quantity", value: "3", type: "select", options: ["1", "2", "3", "5", "10"] }],
    build(v) {
      const S = [], p = P[v.pid], q = +v.qty;
      let counter = 1001; const trans = [["1000", "13-DEC-26", "222", "5"]];
      const tabs = (o = {}) => side(table(["MAXNUM"], [[String(counter)]], Object.assign({ title: "COUNTER" }, o.c || {})), table(["TNUM", "TDATE", "PID", "QTY"], trans, Object.assign({ title: "TRANS" }, o.t || {})));
      const scr = ["Please enter the product ID: " + v.pid, "Product description:  " + p[0], "Price:  " + p[1], "Please enter the quantity: " + q];
      S.push({ stage: "in", title: "The user picks a product and a quantity", text: "ACCEPT reads the product ID; two queries show its description and price; a second ACCEPT reads the quantity.", view: term(scr.map((l, i) => i === 0 || i === 3 ? [l, "in"] : l)) + tabs() });
      S.push({ stage: "ins", title: "The transaction number comes from COUNTER", text: `INSERT … SELECT reads MAXNUM (${counter}) and writes the new row in one statement.`, view: sql(`insert into trans (tnum, tdate, pid, qty)\n       select maxnum, sysdate, '${v.pid}', ${q} from counter;`, "maxnum") + tabs({ c: { cell: () => "hit" } }) });
      trans.push([String(counter), "13-DEC-26", v.pid, String(q)]);
      S.push({ stage: "ins", title: `Transaction ${counter} is stored`, text: "COMMIT makes it permanent.", view: sql("commit;") + tabs({ t: { row: i => i === 1 ? "new" : "" } }) });
      scr.push("", "The following transaction has been confirmed ...", "", " Trans Product Product                    Unit", "Number ID      Description               Price Quantity       Total", "------ ------- -------------------- ---------- -------- -----------",
        `${String(counter).padStart(6)} ${v.pid.padEnd(7)} ${p[0].padEnd(20)} ${money(p[1]).padStart(10)} ${String(q).padStart(8)} ${money(p[1] * q).padStart(11)}`);
      S.push({ stage: "ins", title: "The receipt", text: "A join of PRODUCT, TRANS and COUNTER finds the transaction whose number equals MAXNUM; COLUMN formats make it readable.", view: term(scr.slice(4)) });
      counter++;
      S.push({ stage: "next", title: `COUNTER moves on to ${counter}`, text: "UPDATE counter SET maxnum = maxnum + 1, then COMMIT. The next sale, in this session or another, gets the next number.", view: sql("update counter set maxnum = maxnum + 1;\ncommit;") + tabs({ c: { row: () => "new" } }) });
      return S;
    }
  });
})();
