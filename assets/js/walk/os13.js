/* OS Lab 13: two threads increment a shared counter; without a mutex an update is lost */
(function () {
  const { tbl, note } = OS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "run", label: "Interleaving" }, { id: "end", label: "Result" }],
    legend: [["p", "Thread 1"], ["k", "Thread 2"], ["c", "Waiting for the lock"]],
    fields: [{ id: "m", label: "Protection", value: "no mutex", type: "select", options: ["no mutex", "mutex"] }],
    build(v) {
      const lock = v.m === "mutex", S = [], log = [];
      let mem = 5;
      const reg = { T1: null, T2: null };
      const ops = lock ? [["T1", "lock"], ["T2", "wait"], ["T1", "load"], ["T1", "add"], ["T1", "store"], ["T1", "unlock"], ["T2", "lock"], ["T2", "load"], ["T2", "add"], ["T2", "store"], ["T2", "unlock"]]
                       : [["T1", "load"], ["T2", "load"], ["T1", "add"], ["T2", "add"], ["T1", "store"], ["T2", "store"]];
      const view = (k) => tbl(["Step", "Thread", "Does", "Its register", "counter in memory"], log, { row: i => i === k ? (log[i][1] === "T1" ? "g0" : "g1") : "" });
      ops.forEach(([t, op], k) => {
        let what;
        if (op === "load") { reg[t] = mem; what = `load counter (${mem}) into a register`; }
        else if (op === "add") { reg[t] += 1; what = "add 1 in the register"; }
        else if (op === "store") { mem = reg[t]; what = `store ${reg[t]} back to counter`; }
        else if (op === "lock") what = "pthread_mutex_lock: gets the lock";
        else if (op === "wait") what = "pthread_mutex_lock: lock is taken, sleeps";
        else what = "pthread_mutex_unlock";
        log.push([k + 1, t, what, reg[t] === null ? "-" : reg[t], mem]);
        S.push({ stage: "run", title: `${t}: ${what}`, text: op === "load" && !lock && k === 1 ? "T2 reads 5 too: T1 has not stored its result yet." : op === "wait" ? "T2 must wait until T1 has finished all three steps." : "", view: view(k) });
      });
      S.push({ stage: "end", title: `counter = ${mem} (expected 7)`, text: lock ? "With the mutex the three steps of each counter++ run without interruption, so both increments count." : "Both threads stored 6: one increment was lost. Repeated a million times, the real program loses hundreds of thousands (Assignment 13, Q3).",
        view: view(-1) + note(lock ? "Critical section: lock → load → add → store → unlock. Correct every time." : "counter++ is not one step: load, add, store can be interleaved by the scheduler.", lock ? "ok" : "bad") });
      return S;
    }
  });
})();
