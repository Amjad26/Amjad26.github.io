/* OS Lab 14: producer and consumer share a bounded buffer guarded by two semaphores and a mutex */
(function () {
  const { note, tbl } = OS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "run", label: "Produce and consume" }, { id: "end", label: "Done" }],
    legend: [["p", "Item in the buffer"], ["c", "Blocked"]],
    fields: [{ id: "n", label: "Buffer size", value: "3", type: "select", options: ["2", "3", "4"] }],
    build(v) {
      const N = +v.n, S = [], buf = Array(N).fill(null);
      let empty = N, full = 0, inn = 0, out = 0, made = 0, used = 0, blocked = "";
      const draw = (act) => {
        let s = `<g class="fx-box p ${act === "P" ? "on" : ""} ${blocked === "P" ? "c" : ""}"><rect x="10" y="30" width="110" height="56" rx="10"/><text x="65" y="58" class="osv-t osv-b">producer</text></g>`;
        s += `<g class="fx-box k ${act === "C" ? "on" : ""} ${blocked === "C" ? "c" : ""}"><rect x="440" y="30" width="110" height="56" rx="10"/><text x="495" y="58" class="osv-t osv-b">consumer</text></g>`;
        const w = 280 / N;
        buf.forEach((x, i) => s += `<g class="fx-box ${x ? "p" : ""}"><rect x="${140 + i * w}" y="34" width="${w - 6}" height="48" rx="6"/><text x="${140 + i * w + (w - 6) / 2}" y="58" class="osv-t osv-b">${x || ""}</text><text x="${140 + i * w + (w - 6) / 2}" y="98" class="osv-s">${i === inn ? "in" : ""}${i === inn && i === out ? "/" : ""}${i === out ? "out" : ""}</text></g>`);
        return FX.svg(560, 110, s, 560) + tbl(["sem empty (free slots)", "sem full (items)", "mutex"], [[empty, full, act ? (act === "P" ? "held by producer" : "held by consumer") : "free"]]);
      };
      S.push({ stage: "start", title: `sem_init(empty, ${N}), sem_init(full, 0)`, text: "All slots are free and there is nothing to consume yet.", view: draw("") });
      const plan = []; for (let i = 0; i < 6; i++) { plan.push("P"); if (i % 2) plan.push("C"); } plan.push("C", "C", "C");
      for (const who of plan) {
        if (who === "P" && made < 6) {
          if (empty === 0) { blocked = "P"; S.push({ stage: "run", title: "Producer: sem_wait(empty) blocks", text: "empty is 0: the buffer is full, so the producer sleeps until the consumer frees a slot.", view: draw("") }); }
          else { blocked = ""; empty--; made++; buf[inn] = made; inn = (inn + 1) % N; full++; S.push({ stage: "run", title: `Producer puts item ${made}`, text: "sem_wait(empty) → lock mutex → write the slot, move in → unlock → sem_post(full).", view: draw("P") }); }
        } else if (who === "C" && used < 6) {
          if (full === 0) { S.push({ stage: "run", title: "Consumer: sem_wait(full) blocks", text: "Nothing to take.", view: draw("") }); continue; }
          if (blocked === "P") blocked = "";
          full--; used++; const it = buf[out]; buf[out] = null; out = (out + 1) % N; empty++;
          S.push({ stage: "run", title: `Consumer takes item ${it}`, text: "sem_wait(full) → lock mutex → read the slot, move out → unlock → sem_post(empty), which wakes a blocked producer.", view: draw("C") });
          if (made < 6 && empty > 0 && S[S.length - 2] && S[S.length - 2].title.includes("blocks")) { empty--; made++; buf[inn] = made; inn = (inn + 1) % N; full++; S.push({ stage: "run", title: `Producer wakes and puts item ${made}`, text: "The freed slot is used at once.", view: draw("P") }); }
        }
      }
      while (made < 6 || used < 6) { if (made < 6 && empty) { empty--; made++; buf[inn] = made; inn = (inn + 1) % N; full++; S.push({ stage: "run", title: `Producer puts item ${made}`, text: "", view: draw("P") }); } if (used < 6 && full) { full--; used++; const it = buf[out]; buf[out] = null; out = (out + 1) % N; empty++; S.push({ stage: "run", title: `Consumer takes item ${it}`, text: "", view: draw("C") }); } }
      S.push({ stage: "end", title: "All 6 items produced and consumed", text: "No item was lost, none taken twice, and the producer never overwrote an unread slot. A bigger buffer lets the producer run further ahead before it has to wait.", view: draw("") });
      return S;
    }
  });
})();
