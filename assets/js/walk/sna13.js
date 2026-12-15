/* SNA Lab 13: trace isPrime() of the C++ program */
(function () {
  const { term, tbl, note } = OS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "in", label: "Input" }, { id: "loop", label: "Try divisors" }, { id: "out", label: "Output" }],
    legend: [],
    fields: [{ id: "n", label: "Number", value: "97", width: "8em" }],
    build(v) {
      const s = String(v.n).trim(), n = Number(s), S = [], rows = [];
      if (!/^\d{1,9}$/.test(s)) throw new Error("Type a whole number from 0 to 999999999.");
      S.push({ stage: "in", title: `cin >> n reads ${n}`, text: "main calls <code>isPrime(n)</code>, which returns true or false.", view: tbl(["n", "√n"], [[n, Math.sqrt(n).toFixed(2)]]) });
      let prime = n >= 2, f = 0;
      if (n < 2) S.push({ stage: "loop", title: `${n} < 2: return false`, text: "0 and 1 are not prime by definition.", view: note("<code>if (n &lt; 2) return false;</code>", "bad") });
      else {
        for (let i = 2; i * i <= n; i++) {
          const r = n % i; rows.push([i, i * i, `${n} % ${i} = ${r}`]);
          if (rows.length <= 10 || r === 0) S.push({ stage: "loop", title: r === 0 ? `${i} divides ${n}: return false` : `${i} does not divide ${n}`, text: r === 0 ? `${n} = ${i} × ${n / i}, so it is not prime and the function returns at once.` : `The remainder is ${r}. Next i is ${i + 1}; the loop runs while i × i ≤ n.`, view: tbl(["i", "i × i", "n % i"], rows.slice(-8), { row: j => j === Math.min(rows.length, 8) - 1 ? "cur" : "" }) });
          if (r === 0) { prime = false; f = i; break; }
        }
        if (prime) S.push({ stage: "loop", title: `i × i > ${n}: return true`, text: `No divisor up to √${n} ≈ ${Math.sqrt(n).toFixed(1)}. A larger factor would need a smaller partner, which was already tried.`, view: note(`Tried ${rows.length} divisor${rows.length === 1 ? "" : "s"}, none divides ${n}.`, "ok") });
      }
      S.push({ stage: "out", title: `${n} is ${prime ? "" : "not "}a prime number`, text: f ? `Smallest factor: ${f}.` : "", view: term([["$ ./prime.out", "p"], "Enter a number: " + n, `${n} is ${prime ? "" : "not "}a prime number`]) });
      return S;
    }
  });
})();
