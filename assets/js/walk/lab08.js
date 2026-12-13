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
      // key-generation flow: boxes appear and wires draw as each value is derived
      const B = { p: [20, 22, 100, 54], q: [20, 132, 100, 54], n: [210, 22, 130, 54], f: [210, 132, 130, 54], e: [410, 132, 100, 54], pub: [600, 22, 140, 54], d: [600, 132, 140, 54] };
      const mid = (k, side) => { const [x, y, w, h] = B[k]; return side === "r" ? [x + w, y + h / 2] : side === "l" ? [x, y + h / 2] : side === "t" ? [x + w / 2, y] : [x + w / 2, y + h]; };
      const wire = (a, sa, b, sb) => { const [x1, y1] = mid(a, sa), [x2, y2] = mid(b, sb); const mx = (x1 + x2) / 2; return sa === "t" || sa === "b" ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`; };
      const WIRES = { n: [["p", "r", "n", "l"], ["q", "r", "n", "l"]], f: [["p", "r", "f", "l"], ["q", "r", "f", "l"]], pub: [["n", "r", "pub", "l"], ["e", "t", "pub", "b"]], d: [["f", "r", "e", "l"], ["e", "r", "d", "l"]] };
      const VAL = { p: ["prime p", p, "k"], q: ["prime q", q, "k"], n: ["n = p × q", n, ""], f: ["φ(n)", phi, "k"], e: ["e", e, ""], pub: ["public key", `(${e}, ${n})`, "p"], d: ["private key", `(${d}, ${n})`, "k"] };
      const ORDER = [["p", "q"], ["n", "f"], ["e", "pub"], [], ["d"]];
      const keygen = phase => {
        let out = "";
        ORDER.forEach((ks, ph) => ks.forEach(k => {
          if (ph > phase) return;
          const fresh = ph === phase, ws = WIRES[k] || [];
          ws.forEach(([a, sa, b, sb], i) => { const d0 = wire(a, sa, b, sb); out += fresh ? FX.draw(d0, "wire", 0.1 + i * 0.2) + FX.tok(d0, { delay: 0.2 + i * 0.2, dur: 0.7, r: 6, cls: VAL[a][2] || "p" }) : `<path d="${d0}" class="wire"/>`; });
          const [x, y, w, h] = B[k], [tt, vv, cls] = VAL[k];
          const bx = FX.box(x, y, w, h, tt, vv, { cls: cls + (fresh ? " on" : ""), flash: fresh ? (ws.length ? 0.9 : 0.1) : null, vcls: cls });
          out += fresh && ws.length ? FX.inSvg(bx, 0.85) : bx;
        }));
        if (phase === 3) out += FX.inSvg(`<text x="530" y="210" class="fx-bt">e × d ≡ 1 (mod φ)</text>`, 0.1);
        return FX.svg(760, 222, out, 680);
      };
      // the message's journey: m → lock (e, n) → c → unlock (d, n) → m
      const journey = (part, cval) => {
        const st = { enc: part === "enc", dec: part === "dec" };
        let out = `<path d="M110 60 H650" class="wire"/>`;
        out += FX.box(20, 32, 90, 56, "message", m, { cls: "p", vcls: "p" });
        out += FX.box(160, 32, 120, 56, "🔒 encrypt", `e = ${e}`, { cls: st.enc ? "on" : "dim" });
        out += FX.box(330, 32, 100, 56, "ciphertext", cval ?? "?", { cls: "c" + (part === "encdone" ? " on" : ""), vcls: "c", flash: part === "encdone" ? 0.9 : null });
        out += FX.box(480, 32, 120, 56, "🔑 decrypt", `d = ${d}`, { cls: st.dec ? "on" : "dim" });
        out += FX.box(650, 32, 90, 56, "message", part === "done" ? m : "?", { cls: "p" + (part === "done" ? " on" : ""), vcls: "p", flash: part === "done" ? 1 : null });
        if (part === "encdone") out += FX.tok("M65 60 H380", { delay: 0, dur: 1, r: 9, cls: "p" });
        if (part === "done") out += FX.tok("M380 60 H695", { delay: 0, dur: 1, r: 9, cls: "c" });
        return `<div class="v-center" style="width:100%">${FX.svg(760, 110, out, 720)}</div>`;
      };
      // bits of the exponent, the current one lit and a pulse over it
      const bitStrip = (bits, cur) => `<div class="bitrow" style="justify-content:center;margin:.3rem 0 .6rem">${[...bits].map((b, i) => `<span class="bit ${b === "1" ? "one" : ""} ${i === cur ? "chg cur" : i < cur ? "" : "dim"}">${b}</span>`).join("")}</div>`;
      const S = [];
      S.push({ stage: "keys", title: `Choose two primes: p = ${p}, q = ${q}`,
        text: "RSA's security rests on the fact that multiplying two primes is easy, but splitting the product back into them is very hard when they are hundreds of digits long.",
        view: `<div class="v-center">${keygen(0)}</div>` });
      S.push({ stage: "keys", title: `n = p × q = ${n} and φ(n) = (p − 1)(q − 1) = ${phi}`,
        text: "n is part of both keys and is public. φ(n), Euler's totient, counts the numbers below n that share no factor with it; it must stay secret, because anyone who knows it can compute d.",
        view: `<div class="v-center">${keygen(1)}${kv([["n", `${p} × ${q} = ${n}`], ["φ(n)", `${p - 1} × ${q - 1} = ${phi}`, "v-t k"]])}</div>` });
      S.push({ stage: "keys", title: `Pick e = ${e}, which shares no factor with ${phi}`,
        text: `gcd(${e}, ${phi}) = 1, so e has an inverse modulo φ(n). The public key is (e, n) = (${e}, ${n}).`,
        view: `<div class="v-center">${keygen(2)}${kv([["gcd(e, φ)", `gcd(${e}, ${phi}) = 1`], ["Public key", `(${e}, ${n})`, "v-t p"]])}</div>` });
      const euTbl = cur => `<table class="v-tbl"><tr><th>a</th><th>b</th><th>a ÷ b</th><th>remainder</th></tr>${eu.map((r, i) => `<tr class="${i === cur ? "on" : ""}"><td>${r.r0}</td><td>${r.r1}</td><td>${r.q}</td><td>${r.r0 - r.q * r.r1}</td></tr>`).join("")}</table>`;
      S.push({ stage: "d", title: "Find d with the extended Euclidean algorithm",
        text: `d is the number with e × d ≡ 1 (mod φ(n)). Divide repeatedly, as in the ordinary gcd algorithm, keeping track of the multiples of e.`,
        view: `<div class="v-split"><div>${keygen(3)}</div><div>${euTbl(-1)}</div></div>` });
      S.push({ stage: "d", title: `d = ${d}`,
        text: `Check: ${e} × ${d} = ${e * d} = ${Math.floor(e * d / phi)} × ${phi} + 1. The private key is (d, n) = (${d}, ${n}). In Python, <code>pow(e, -1, phi)</code> does this in one line.`,
        view: `<div class="v-center">${keygen(4)}${euTbl(eu.length - 1)}${eq(`${t("p", e)} × ${t("k", d)} mod ${phi} = ${(e * d) % phi}`)}</div>` });
      const enc = squareMultiply(m, e, n), dec = squareMultiply(enc.result, d, n);
      const smTbl = (sm, base, cur, show = 99) => `<table class="v-tbl"><tr><th>bit</th><th>square</th><th>× ${base}?</th><th>result</th></tr>${sm.rows.slice(0, show).map((r, i) => `<tr class="${i === cur ? "on" : ""}"><td>${r.bit}</td><td>${r.sq}</td><td>${r.bit === "1" ? "yes" : "no"}</td><td>${r.r}</td></tr>`).join("")}</table>`;
      S.push({ stage: "enc", title: `Encrypt m = ${m} with the public key: c = m^e mod n`,
        text: `Nobody computes ${m}<sup>${e}</sup> in full. Square-and-multiply walks through the bits of e = ${enc.bits} (binary): square at every bit, and also multiply by m when the bit is 1, reducing mod ${n} each time.`,
        view: `${journey("enc")}${bitStrip(enc.bits, -1)}<div class="v-split"><div>${smTbl(enc, m, -1, 0)}</div>${eq(`c = ${t("p", m)}<sup>${e}</sup> mod ${n}`)}</div>` });
      enc.rows.forEach((r, i) => S.push({ stage: "enc", title: `Bit ${i + 1} of e is ${r.bit}: result ${r.r}`,
        text: (r.bit === "1" ? `Square the running result, then multiply by m = ${m}, all mod ${n}.` : `Square the running result only, mod ${n}.`) + ` The bits read so far, ${enc.bits.slice(0, i + 1)}, are ${parseInt(enc.bits.slice(0, i + 1), 2)} in decimal, so the result is m to that power.`,
        view: `${bitStrip(enc.bits, i)}<div class="v-split"><div>${smTbl(enc, m, i, i + 1)}</div>${eq(`${t("p", m)}<sup>${parseInt(enc.bits.slice(0, i + 1), 2)}</sup> mod ${n} = ${r.r}`)}</div>`,
        text2: "" }));
      S.push({ stage: "enc", title: `Ciphertext c = ${enc.result}`,
        text: "Anyone can encrypt with the public key, but only the holder of d can decrypt.",
        view: `${journey("encdone", enc.result)}<div class="v-center">${eq(`${t("p", m)}<sup>${e}</sup> mod ${n} = ${t("c", enc.result)}`)}</div>` });
      S.push({ stage: "dec", title: `Decrypt with the private key: m = c^d mod n`,
        text: `The same square-and-multiply method, now with d = ${d} = ${dec.bits} in binary (${dec.rows.length} rows).`,
        view: `${journey("dec", enc.result)}${bitStrip(dec.bits, -1)}<div style="max-height:18rem;overflow:auto">${smTbl(dec, enc.result, -1)}</div>` });
      S.push({ stage: "dec", title: `${enc.result}^${d} mod ${n} = ${dec.result}: the original message`,
        text: `Decryption gives back m = ${m}. This works because e × d ≡ 1 (mod φ(n)), so (m<sup>e</sup>)<sup>d</sup> ≡ m (mod n).`,
        view: `${journey("done", enc.result)}<div class="v-center">${eq(`${t("c", enc.result)}<sup>${t("k", d)}</sup> mod ${n} = ${t("p", dec.result)}`)}</div>` });
      return S;
    }
  });
})();
