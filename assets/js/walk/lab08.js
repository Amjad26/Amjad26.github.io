/* Lab 08 walkthrough: RSA key generation, encryption and decryption (manual: p = 61, q = 53, e = 17, m = 65) */
(function () {
  const { mount, eq, t } = StepLab;
  const B = BigInt;
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  function squareMultiply(m, e, n) {
    const bits = e.toString(2), rows = []; let r = 1n; const M = B(m), N = B(n);
    for (const bit of bits) { const sq = r * r % N; r = bit === "1" ? sq * M % N : sq; rows.push({ bit, sq: Number(sq), r: Number(r) }); }
    return { bits, rows, result: Number(r) };
  }
  const kv = rows => `<dl class="v-kv" style="font-size:.95rem">${rows.map(([k, v, cls]) => `<dt>${k}</dt><dd class="${cls || ""}">${v}</dd>`).join("")}</dl>`;
  mount(document.getElementById("walk"), {
    stages: [{ id: "keys", label: "Key generation" }, { id: "d", label: "Find d" }, { id: "enc", label: "Encrypt" }, { id: "dec", label: "Decrypt" }],
    legend: [["p", "Message"], ["k", "Private values"], ["c", "Ciphertext"], ["on", "Current row"]],
    fields: [{ id: "p", label: "Prime p", value: "61", type: "number", width: "6rem" }, { id: "q", label: "Prime q", value: "53", type: "number", width: "6rem" },
             { id: "e", label: "Public exponent e", value: "17", type: "number", width: "6rem" }, { id: "m", label: "Message m (a number < n)", value: "65", type: "number", width: "7rem" }],
    build(v) {
      const p = parseInt(v.p, 10), q = parseInt(v.q, 10), e = parseInt(v.e, 10), m = parseInt(v.m, 10);
      if (!isPrime(p) || !isPrime(q) || p === q || p > 5000 || q > 5000) throw new Error("p and q must be two different primes below 5000.");
      const n = p * q, phi = (p - 1) * (q - 1);
      if (!(e > 1 && e < phi && gcd(e, phi) === 1)) throw new Error(`e must be between 2 and ${phi - 1} and share no factor with φ(n) = ${phi}.`);
      if (!(m >= 0 && m < n)) throw new Error(`m must be at least 0 and smaller than n = ${n}.`);
      // extended Euclid table
      const eu = []; let [r0, r1, t0, t1] = [phi, e, 0, 1];
      while (r1 !== 0) { const qq = Math.floor(r0 / r1); eu.push({ r0, r1, q: qq, t1 }); [r0, r1] = [r1, r0 - qq * r1]; [t0, t1] = [t1, t0 - qq * t1]; }
      const d = ((t0 % phi) + phi) % phi;
      const S = [];
      S.push({ stage: "keys", title: `Choose two primes: p = ${p}, q = ${q}`,
        text: "RSA's security rests on the fact that multiplying two primes is easy, but splitting the product back into them is very hard when they are hundreds of digits long.",
        view: `<div class="v-center">${kv([["p", p, "v-t k"], ["q", q, "v-t k"]])}</div>` });
      S.push({ stage: "keys", title: `n = p × q = ${n} and φ(n) = (p − 1)(q − 1) = ${phi}`,
        text: "n is part of both keys and is public. φ(n), Euler's totient, counts the numbers below n that share no factor with it; it must stay secret, because anyone who knows it can compute d.",
        view: `<div class="v-center">${kv([["n", `${p} × ${q} = ${n}`], ["φ(n)", `${p - 1} × ${q - 1} = ${phi}`, "v-t k"]])}</div>` });
      S.push({ stage: "keys", title: `Pick e = ${e}, which shares no factor with ${phi}`,
        text: `gcd(${e}, ${phi}) = 1, so e has an inverse modulo φ(n). The public key is (e, n) = (${e}, ${n}).`,
        view: `<div class="v-center">${kv([["gcd(e, φ)", `gcd(${e}, ${phi}) = 1`], ["Public key", `(${e}, ${n})`, "v-t p"]])}</div>` });
      const euTbl = cur => `<table class="v-tbl"><tr><th>a</th><th>b</th><th>a ÷ b</th><th>remainder</th></tr>${eu.map((r, i) => `<tr class="${i === cur ? "on" : ""}"><td>${r.r0}</td><td>${r.r1}</td><td>${r.q}</td><td>${r.r0 - r.q * r.r1}</td></tr>`).join("")}</table>`;
      S.push({ stage: "d", title: "Find d with the extended Euclidean algorithm",
        text: `d is the number with e × d ≡ 1 (mod φ(n)). Divide repeatedly, as in the ordinary gcd algorithm, keeping track of the multiples of e.`,
        view: euTbl(-1) });
      S.push({ stage: "d", title: `d = ${d}`,
        text: `Check: ${e} × ${d} = ${e * d} = ${Math.floor(e * d / phi)} × ${phi} + 1. The private key is (d, n) = (${d}, ${n}). In Python, <code>pow(e, -1, phi)</code> does this in one line.`,
        view: `<div class="v-center">${euTbl(eu.length - 1)}${eq(`${t("p", e)} × ${t("k", d)} mod ${phi} = ${(e * d) % phi}`)}</div>` });
      const enc = squareMultiply(m, e, n), dec = squareMultiply(enc.result, d, n);
      const smTbl = (sm, base, cur, show = 99) => `<table class="v-tbl"><tr><th>bit</th><th>square</th><th>× ${base}?</th><th>result</th></tr>${sm.rows.slice(0, show).map((r, i) => `<tr class="${i === cur ? "on" : ""}"><td>${r.bit}</td><td>${r.sq}</td><td>${r.bit === "1" ? "yes" : "no"}</td><td>${r.r}</td></tr>`).join("")}</table>`;
      S.push({ stage: "enc", title: `Encrypt m = ${m} with the public key: c = m^e mod n`,
        text: `Nobody computes ${m}<sup>${e}</sup> in full. Square-and-multiply walks through the bits of e = ${enc.bits} (binary): square at every bit, and also multiply by m when the bit is 1, reducing mod ${n} each time.`,
        view: `<div class="v-split"><div>${smTbl(enc, m, -1, 0)}</div>${eq(`c = ${t("p", m)}<sup>${e}</sup> mod ${n}`)}</div>` });
      enc.rows.forEach((r, i) => S.push({ stage: "enc", title: `Bit ${i + 1} of e is ${r.bit}: result ${r.r}`,
        text: (r.bit === "1" ? `Square the running result, then multiply by m = ${m}, all mod ${n}.` : `Square the running result only, mod ${n}.`) + ` The bits read so far, ${enc.bits.slice(0, i + 1)}, are ${parseInt(enc.bits.slice(0, i + 1), 2)} in decimal, so the result is m to that power.`,
        view: `<div class="v-split"><div>${smTbl(enc, m, i, i + 1)}</div>${eq(`${t("p", m)}<sup>${parseInt(enc.bits.slice(0, i + 1), 2)}</sup> mod ${n} = ${r.r}`)}</div>`,
        text2: "" }));
      S.push({ stage: "enc", title: `Ciphertext c = ${enc.result}`,
        text: "Anyone can encrypt with the public key, but only the holder of d can decrypt.",
        view: `<div class="v-center">${eq(`${t("p", m)}<sup>${e}</sup> mod ${n} = ${t("c", enc.result)}`)}</div>` });
      S.push({ stage: "dec", title: `Decrypt with the private key: m = c^d mod n`,
        text: `The same square-and-multiply method, now with d = ${d} = ${dec.bits} in binary (${dec.rows.length} rows).`,
        view: `<div style="max-height:22rem;overflow:auto">${smTbl(dec, enc.result, -1)}</div>` });
      S.push({ stage: "dec", title: `${enc.result}^${d} mod ${n} = ${dec.result}: the original message`,
        text: `Decryption gives back m = ${m}. This works because e × d ≡ 1 (mod φ(n)), so (m<sup>e</sup>)<sup>d</sup> ≡ m (mod n).`,
        view: `<div class="v-center">${eq(`${t("c", enc.result)}<sup>${t("k", d)}</sup> mod ${n} = ${t("p", dec.result)}`)}</div>` });
      return S;
    }
  });
})();
