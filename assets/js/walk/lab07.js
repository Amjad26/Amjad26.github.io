/* Lab 07 walkthrough: Diffie-Hellman between Alice and Bob while Eve listens (manual: p = 23, g = 5) */
(function () {
  const { mount, eq, t, powMod } = StepLab;
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  mount(document.getElementById("walk"), {
    stages: [{ id: "public", label: "Public values" }, { id: "private", label: "Private keys" }, { id: "exchange", label: "Exchange" }, { id: "secret", label: "Shared secret" }, { id: "eve", label: "Eve's problem" }],
    legend: [["p", "Public (everyone sees it)"], ["k", "Private (never sent)"], ["c", "Shared secret"], ["on", "Changed in this step"]],
    fields: [{ id: "p", label: "Prime p", value: "23", type: "number", width: "6rem" }, { id: "g", label: "Generator g", value: "5", type: "number", width: "6rem" },
             { id: "a", label: "Alice's private a", value: "6", type: "number", width: "6rem" }, { id: "b", label: "Bob's private b", value: "15", type: "number", width: "6rem" }],
    tip: "The manual's program picks a and b at random; here they are fixed so you can check each number.",
    build(v) {
      const p = parseInt(v.p, 10), g = parseInt(v.g, 10), a = parseInt(v.a, 10), b = parseInt(v.b, 10);
      if (!isPrime(p) || p > 100000) throw new Error("p must be a prime number below 100000.");
      if (!(g > 1 && g < p)) throw new Error("g must be between 2 and p − 1.");
      if (!(a > 0 && a < p - 1 && b > 0 && b < p - 1)) throw new Error("a and b must be between 1 and p − 2.");
      const A = powMod(g, a, p), B = powMod(g, b, p), sA = powMod(B, a, p), sB = powMod(A, b, p);
      const known = { alice: [], eve: [], bob: [] };
      const line = (cls, k, val, on) => `<div class="v-msg ${on ? "on" : ""}"><span class="v-t ${cls}">${k}</span> = ${val}</div>`;
      const S = [];
      const scene = (rows, chan) => `<div class="v-cols3">
<div class="v-box"><h4>Alice</h4>${rows.alice.join("") || '<span class="v-t d">Nothing yet</span>'}</div>
<div class="v-box" style="text-align:center"><h4>Public channel · Eve listens</h4>${chan || ""}${rows.eve.join("") || '<span class="v-t d">Nothing sent yet</span>'}</div>
<div class="v-box"><h4>Bob</h4>${rows.bob.join("") || '<span class="v-t d">Nothing yet</span>'}</div></div>`;
      const snap = () => ({ alice: known.alice.slice(), eve: known.eve.slice(), bob: known.bob.slice() });
      const unOn = () => Object.values(known).forEach(arr => arr.forEach((x, i) => arr[i] = x.replace("v-msg on", "v-msg")));
      known.alice.push(line("p", "p, g", `${p}, ${g}`, 1)); known.bob.push(line("p", "p, g", `${p}, ${g}`, 1)); known.eve.push(line("p", "p, g", `${p}, ${g}`, 1));
      S.push({ stage: "public", title: `Agree on a prime p = ${p} and a generator g = ${g}`,
        text: "These two numbers are public: Alice, Bob and the eavesdropper Eve all know them. In practice p has at least 2048 bits.",
        view: scene(snap()) });
      unOn(); known.alice.push(line("k", "a", a, 1));
      S.push({ stage: "private", title: `Alice secretly picks a = ${a}`,
        text: "Alice's private key never leaves her computer. Eve does not see it.", view: scene(snap()) });
      unOn(); known.bob.push(line("k", "b", b, 1));
      S.push({ stage: "private", title: `Bob secretly picks b = ${b}`,
        text: "Bob's private key also stays with him.", view: scene(snap()) });
      unOn(); known.alice.push(line("p", "A", `${g}<sup>${a}</sup> mod ${p} = ${A}`, 1));
      S.push({ stage: "exchange", title: `Alice computes A = g^a mod p = ${A}`,
        text: `${g} to the power ${a} is ${BigInt(g) ** BigInt(a)}; dividing by ${p} leaves remainder ${A}.`,
        view: scene(snap()) + eq(`A = ${t("p", g)}<sup>${t("k", a)}</sup> mod ${t("p", p)} = ${t("p", A)}`) });
      unOn(); known.eve.push(line("p", "A", A, 1)); known.bob.push(line("p", "A", A, 1));
      S.push({ stage: "exchange", title: `Alice sends A = ${A} to Bob, and Eve sees it`,
        text: "A is public. Getting a back from A means solving the discrete logarithm problem, which is very hard when p is large.",
        view: scene(snap(), `<div class="v-arrow">Alice → Bob</div>`) });
      unOn(); known.bob.push(line("p", "B", `${g}<sup>${b}</sup> mod ${p} = ${B}`, 1));
      S.push({ stage: "exchange", title: `Bob computes B = g^b mod p = ${B}`,
        text: `Bob does the same with his private b.`, view: scene(snap()) + eq(`B = ${t("p", g)}<sup>${t("k", b)}</sup> mod ${t("p", p)} = ${t("p", B)}`) });
      unOn(); known.eve.push(line("p", "B", B, 1)); known.alice.push(line("p", "B", B, 1));
      S.push({ stage: "exchange", title: `Bob sends B = ${B} to Alice, and Eve sees it`,
        text: "Now Eve knows p, g, A and B, but neither private key.", view: scene(snap(), `<div class="v-arrow">Alice ← Bob</div>`) });
      unOn(); known.alice.push(line("c", "s", `${B}<sup>${a}</sup> mod ${p} = ${sA}`, 1));
      S.push({ stage: "secret", title: `Alice computes s = B^a mod p = ${sA}`,
        text: "Alice raises Bob's public value to her own private key.", view: scene(snap()) + eq(`s = ${t("p", B)}<sup>${t("k", a)}</sup> mod ${p} = ${t("c", sA)}`) });
      unOn(); known.bob.push(line("c", "s", `${A}<sup>${b}</sup> mod ${p} = ${sB}`, 1));
      S.push({ stage: "secret", title: `Bob computes s = A^b mod p = ${sB}: the same number`,
        text: `Both get g<sup>ab</sup> mod p, because (g<sup>b</sup>)<sup>a</sup> = (g<sup>a</sup>)<sup>b</sup>. The shared secret ${sA} was never sent over the network, so they can now use it as a key, for example for AES.`,
        view: scene(snap()) + eq(`${t("p", B)}<sup>${t("k", a)}</sup> mod ${p} = ${t("c", sA)} = ${t("p", A)}<sup>${t("k", b)}</sup> mod ${p}`) });
      const lim = Math.min(p - 1, 24);
      const tbl = `<table class="v-tbl"><tr><th>x</th>${[...Array(lim).keys()].map(i => `<td>${i + 1}</td>`).join("")}</tr><tr><th>g<sup>x</sup> mod p</th>${[...Array(lim).keys()].map(i => { const y = powMod(g, i + 1, p); return `<td class="${y === A ? "v-t c" : ""}">${y}</td>`; }).join("")}</tr></table>`;
      S.push({ stage: "eve", title: "Eve's only option is to search for a",
        text: `With p = ${p}, Eve can simply try every x until g<sup>x</sup> mod p = ${A}. That is why real p values have hundreds of digits: then no computer can search them all.${p - 1 > lim ? ` (Only the first ${lim} values are shown.)` : ""}`,
        view: `<div style="overflow-x:auto">${tbl}</div>` });
      return S;
    }
  });
})();
