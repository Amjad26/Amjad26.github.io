/* SNA Lab 12: trace the C programs line by line: palindrome and Fibonacci */
(function () {
  const { term, tbl, note } = OS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "in", label: "Input" }, { id: "loop", label: "The loop" }, { id: "out", label: "Output" }],
    legend: [],
    fields: [{ id: "p", label: "Program", value: "palin.c", type: "select", options: ["palin.c", "fibo.c"] }, { id: "n", label: "Number (palin.c) or terms (fibo.c)", value: "121", width: "8em" }],
    build(v) {
      const n = Number(String(v.n).trim()), S = [];
      if (v.p === "palin.c") {
        if (!/^\d{1,9}$/.test(String(v.n).trim()) || n < 1) throw new Error("Type a whole number from 1 to 999999999.");
        let x = n, rev = 0; const rows = [];
        S.push({ stage: "in", title: `scanf reads n = ${n}`, text: "<code>original = n;</code> keeps a copy, because the loop destroys n. <code>reversed</code> starts at 0.", view: tbl(["n", "digit", "reversed"], [[n, "", 0]]) });
        while (x > 0) {
          const d = x % 10; rev = rev * 10 + d; const before = x; x = Math.floor(x / 10); rows.push([before, d, rev]);
          S.push({ stage: "loop", title: `digit = ${before} % 10 = ${d}`, text: `<code>reversed = reversed * 10 + digit</code> gives ${rev}; <code>n = n / 10</code> leaves ${x} (integer division drops the fraction).`, view: tbl(["n", "digit = n % 10", "reversed"], rows, { row: i => i === rows.length - 1 ? "cur" : "" }) });
        }
        const ok = rev === n;
        S.push({ stage: "out", title: ok ? `${n} == ${rev}: a palindrome` : `${n} != ${rev}: not a palindrome`, text: "n is 0, so the loop stops and the program compares the copy with the reversed number.", view: term([["$ ./palin.out", "p"], "Enter a number: " + n, `${n} is ${ok ? "" : "not "}a palindrome`]) + note(ok ? "It reads the same backwards." : "Reversed, it is a different number.", ok ? "ok" : "bad") });
      } else {
        if (!/^\d{1,2}$/.test(String(v.n).trim()) || n < 1 || n > 40) throw new Error("For fibo.c, type how many terms to print, from 1 to 40 (try 10).");
        let a = 0, b = 1; const out = [], rows = [];
        S.push({ stage: "in", title: `scanf reads n = ${n}`, text: "a = 0 and b = 1 are the first two terms.", view: tbl(["i", "prints a", "next = a + b", "a", "b"], [["", "", "", 0, 1]]) });
        for (let i = 1; i <= n; i++) {
          out.push(a); const next = a + b; rows.push([i, a, next, b, next]);
          if (i <= 8 || i === n) S.push({ stage: "loop", title: `i = ${i}: print ${a}`, text: `next = ${a} + ${b} = ${next}; then a takes b's value (${b}) and b takes next (${next}).`, view: tbl(["i", "prints a", "next = a + b", "new a", "new b"], rows.slice(-6), { row: (j, arr) => j === Math.min(rows.length, 6) - 1 ? "cur" : "" }) });
          a = b; b = next;
        }
        S.push({ stage: "out", title: `${n} terms`, text: "Each term is the sum of the two before it.", view: term([["$ ./fibo.out", "p"], "How many terms? " + n, "Fibonacci series: " + out.join(" ")]) });
      }
      return S;
    }
  });
})();
