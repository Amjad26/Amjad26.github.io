/* DSA Lab 03: counting how many times each part of a loop runs, then comparing growth rates */
(function () {
  const { recorder } = Trace, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "count", label: "Count operations" }, { id: "grow", label: "Growth rates" }],
    legend: [["on", "Line running now"], ["p", "Counter that changed"]],
    fields: [{ id: "n", label: "n (1 to 6)", value: "3", type: "number", width: "6rem" }],
    build(v) {
      const n = parseInt(v.n, 10);
      if (!(n >= 1 && n <= 6)) throw new Error("Choose n from 1 to 6.");
      const code = [`int n = ${n};`, "for (i = 0; i <= n; i++) {", "    m = 5;", "}"];
      const R = recorder(code);
      let tests = 0, body = 0;
      const side = (i, ht, hb) => [{ title: "Counters", html: vars([["i", i, "int"], ["test runs", tests, "", ht], ["body runs", body, "", hb], ["total", tests + body, "", ht || hb]]) }];
      R.add("count", 2, "i = 0: the initialisation runs once", "Now count every time the test <code>i &lt;= n</code> and the body <code>m = 5</code> run.", side(0));
      for (let i = 0; ; i++) {
        tests++;
        const ok = i <= n;
        R.add("count", 2, `Test ${i} <= ${n}: ${ok ? "true" : "false"}`, ok ? "The test is checked before every round." : `This last test fails and the loop ends. The test ran ${tests} = n + 2 times.`, side(i, 1));
        if (!ok) break;
        body++;
        R.add("count", 3, `Body runs (time ${body})`, "", side(i, 0, 1));
      }
      R.add("count", 4, `T(${n}) = (n + 2) + (n + 1) = ${tests + body}`, `So T(n) = 2n + 3. Doubling n roughly doubles the work: linear time, O(n).`, side(n + 1));
      const S = R.steps;
      const ns = [1, 2, 4, 8, 16, 32];
      const fmt = x => x >= 1000 ? (x / 1000).toFixed(1) + "k" : Math.round(x * 10) / 10;
      const chart = upto => {
        const fs = [["log₂ n", m => Math.log2(m), "k"], ["n", m => m, "p"], ["n log₂ n", m => m * Math.log2(m), "done"], ["n²", m => m * m, "c"]];
        const max = 32 * 32, H = 150, bw = 14;
        let s = "";
        ns.slice(0, upto + 1).forEach((m, i) => {
          const x0 = 30 + i * 80;
          fs.forEach(([, f, cls], k) => { const val = f(m), h = Math.max(2, Math.sqrt(val / max) * H); s += `<g class="bar ${cls}"><rect x="${x0 + k * (bw + 2)}" y="${20 + H - h}" width="${bw}" height="${h}" rx="3"/></g>`; if (i === upto) s += FX.inSvg(`<text x="${x0 + k * (bw + 2) + bw / 2}" y="${14 + H - h}" class="fx-ip" style="font-size:9px">${fmt(val)}</text>`, .2); });
          s += `<text x="${x0 + 30}" y="${H + 36}" class="fx-bt">n=${m}</text>`;
        });
        s += fs.map(([lab, , cls], k) => `<g class="bar ${cls}"><rect x="${30 + k * 110}" y="${H + 50}" width="12" height="12" rx="2"/></g><text x="${48 + k * 110}" y="${H + 57}" class="fx-bt" style="text-anchor:start">${lab}</text>`).join("");
        return FX.svg(520, H + 70, s, 520);
      };
      ns.forEach((m, i) => S.push({ stage: "grow", title: `n = ${m}`, text: i === 0 ? "Bar heights are on a square-root scale so all four fit. log n barely grows, n grows steadily and n² takes off." : i === ns.length - 1 ? `At n = 32: log n ≈ 5, n = 32, n log n = 160, n² = 1024. The dominant term decides the Θ class.` : "Each step doubles n.", view: chart(i) }));
      return S;
    }
  });
})();
