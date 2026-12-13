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
      // network + paint diagram: what each person holds, mixing new colours and packets on the wire
      const POS = { alice: [110, 150], bob: [610, 150], eve: [360, 58] };
      const pots = { alice: [], bob: [], eve: [] };
      const pot = (who, i, c, label, extra = "") => {
        const [x, y] = POS[who], n = pots[who].length + (extra ? 1 : 0), px = x - (n - 1) * 17 + i * 34;
        return `<g class="pot ${c}" ${extra}><circle cx="${px}" cy="${y + 2}" r="15"/><text x="${px}" y="${y + 3}">${label}</text></g>`;
      };
      const potX = (who, i, n) => POS[who][0] - (n - 1) * 17 + i * 34;
      const net = (anim = {}) => {
        let s = `<path d="M150 228 H570" class="wire2"/><path d="M360 228 V96" class="tap"/>` +
          `<text x="360" y="246" class="fx-bt">public channel</text>`;
        for (const who of ["alice", "eve", "bob"]) {
          const [x, y] = POS[who], name = { alice: "Alice", bob: "Bob", eve: "Eve (listening)" }[who];
          s += `<rect x="${x - 98}" y="${y - 34}" width="196" height="62" rx="12" class="node ${who}"/><text x="${x}" y="${y - 42}" class="fx-bt">${name}</text>`;
          const list = pots[who], add = anim.add && anim.add[who];
          const n = list.length + (add ? 1 : 0);
          list.forEach((q, i) => {
            const mixing = add && add.from && add.from.includes(i);
            s += `<g class="pot ${q[0]}${mixing ? " mixsrc" : ""}"><circle cx="${potX(who, i, n)}" cy="${y}" r="15"/><text x="${potX(who, i, n)}" y="${y + 1}">${q[1]}</text></g>`;
          });
          if (add) {
            const nx = potX(who, list.length, n);
            s += FX.inSvg(`<g class="pot ${add.c} fx-flash" ${FX.flashStyle(add.delay || 0.9)}><circle cx="${nx}" cy="${y}" r="15"/><text x="${nx}" y="${y + 1}">${add.label}</text></g>`, add.delay || 0.9);
            (add.from || []).forEach(i => s += FX.tok(`M${potX(who, i, n)} ${y} L${nx} ${y}`, { delay: 0.1, dur: 0.7, r: 8, cls: "mix " + list[i][0] }));
            if (add.lock) s += FX.inSvg(`<text x="${nx}" y="${y + 30}" class="lockt">never sent</text>`, 0.6);
          }
        }
        if (anim.send) {
          const [from, to, c, label] = anim.send, x1 = POS[from][0], x2 = POS[to][0];
          const d = `M${x1} ${POS[from][1] + 28} V228 H${x2} V${POS[to][1] + 28}`;
          s += FX.draw(d, "sendpath", 0) + FX.tok(d, { delay: 0.1, dur: 1.4, r: 11, cls: "pkt " + c, label });
          s += FX.tok(`M360 228 V96`, { delay: 0.75, dur: 0.6, r: 9, cls: "pkt " + c });
        }
        return `<div class="v-center">${FX.svg(720, 262, s, 720)}</div>`;
      };
      const give = (who, c, label) => pots[who].push([c, label]);
      const snap = () => ({ alice: known.alice.slice(), eve: known.eve.slice(), bob: known.bob.slice() });
      const unOn = () => Object.values(known).forEach(arr => arr.forEach((x, i) => arr[i] = x.replace("v-msg on", "v-msg")));
      known.alice.push(line("p", "p, g", `${p}, ${g}`, 1)); known.bob.push(line("p", "p, g", `${p}, ${g}`, 1)); known.eve.push(line("p", "p, g", `${p}, ${g}`, 1));
      S.push({ stage: "public", title: `Agree on a prime p = ${p} and a generator g = ${g}`,
        text: "These two numbers are public: Alice, Bob and the eavesdropper Eve all know them. In practice p has at least 2048 bits.",
        view: net({ add: { alice: { c: "pub", label: "g", delay: .1 }, bob: { c: "pub", label: "g", delay: .1 }, eve: { c: "pub", label: "g", delay: .1 } } }) + scene(snap()) });
      ["alice", "bob", "eve"].forEach(w => give(w, "pub", "g"));
      unOn(); known.alice.push(line("k", "a", a, 1));
      S.push({ stage: "private", title: `Alice secretly picks a = ${a}`,
        text: "Alice's private key never leaves her computer. Eve does not see it.", view: net({ add: { alice: { c: "ka", label: "a", delay: .2, lock: 1 } } }) + scene(snap()) });
      give("alice", "ka", "a");
      unOn(); known.bob.push(line("k", "b", b, 1));
      S.push({ stage: "private", title: `Bob secretly picks b = ${b}`,
        text: "Bob's private key also stays with him.", view: net({ add: { bob: { c: "kb", label: "b", delay: .2, lock: 1 } } }) + scene(snap()) });
      give("bob", "kb", "b");
      unOn(); known.alice.push(line("p", "A", `${g}<sup>${a}</sup> mod ${p} = ${A}`, 1));
      S.push({ stage: "exchange", title: `Alice computes A = g^a mod p = ${A}`,
        text: `${g} to the power ${a} is ${BigInt(g) ** BigInt(a)}; dividing by ${p} leaves remainder ${A}.`,
        view: net({ add: { alice: { c: "pA", label: A, from: [0, 1] } } }) + scene(snap()) + eq(`A = ${t("p", g)}<sup>${t("k", a)}</sup> mod ${t("p", p)} = ${t("p", A)}`) });
      give("alice", "pA", A);
      unOn(); known.eve.push(line("p", "A", A, 1)); known.bob.push(line("p", "A", A, 1));
      S.push({ stage: "exchange", title: `Alice sends A = ${A} to Bob, and Eve sees it`,
        text: "A is public. Getting a back from A means solving the discrete logarithm problem, which is very hard when p is large.",
        view: net({ send: ["alice", "bob", "pA", A], add: { bob: { c: "pA", label: A, delay: 1.5 }, eve: { c: "pA", label: A, delay: 1.4 } } }) + scene(snap(), `<div class="v-arrow">Alice → Bob</div>`) });
      give("bob", "pA", A); give("eve", "pA", A);
      unOn(); known.bob.push(line("p", "B", `${g}<sup>${b}</sup> mod ${p} = ${B}`, 1));
      S.push({ stage: "exchange", title: `Bob computes B = g^b mod p = ${B}`,
        text: `Bob does the same with his private b.`, view: net({ add: { bob: { c: "pB", label: B, from: [0, 1] } } }) + scene(snap()) + eq(`B = ${t("p", g)}<sup>${t("k", b)}</sup> mod ${t("p", p)} = ${t("p", B)}`) });
      give("bob", "pB", B);
      unOn(); known.eve.push(line("p", "B", B, 1)); known.alice.push(line("p", "B", B, 1));
      S.push({ stage: "exchange", title: `Bob sends B = ${B} to Alice, and Eve sees it`,
        text: "Now Eve knows p, g, A and B, but neither private key.", view: net({ send: ["bob", "alice", "pB", B], add: { alice: { c: "pB", label: B, delay: 1.5 }, eve: { c: "pB", label: B, delay: 1.4 } } }) + scene(snap(), `<div class="v-arrow">Alice ← Bob</div>`) });
      give("alice", "pB", B); give("eve", "pB", B);
      unOn(); known.alice.push(line("c", "s", `${B}<sup>${a}</sup> mod ${p} = ${sA}`, 1));
      S.push({ stage: "secret", title: `Alice computes s = B^a mod p = ${sA}`,
        text: "Alice raises Bob's public value to her own private key.", view: net({ add: { alice: { c: "sec", label: sA, from: [1, 3] } } }) + scene(snap()) + eq(`s = ${t("p", B)}<sup>${t("k", a)}</sup> mod ${p} = ${t("c", sA)}`) });
      give("alice", "sec", sA);
      unOn(); known.bob.push(line("c", "s", `${A}<sup>${b}</sup> mod ${p} = ${sB}`, 1));
      S.push({ stage: "secret", title: `Bob computes s = A^b mod p = ${sB}: the same number`,
        text: `Both get g<sup>ab</sup> mod p, because (g<sup>b</sup>)<sup>a</sup> = (g<sup>a</sup>)<sup>b</sup>. The shared secret ${sA} was never sent over the network, so they can now use it as a key, for example for AES.`,
        view: net({ add: { bob: { c: "sec", label: sB, from: [1, 2] } } }) + scene(snap()) + eq(`${t("p", B)}<sup>${t("k", a)}</sup> mod ${p} = ${t("c", sA)} = ${t("p", A)}<sup>${t("k", b)}</sup> mod ${p}`) });
      const lim = Math.min(p - 1, 24);
      const tbl = `<table class="v-tbl"><tr><th>x</th>${[...Array(lim).keys()].map(i => `<td>${i + 1}</td>`).join("")}</tr><tr><th>g<sup>x</sup> mod p</th>${[...Array(lim).keys()].map(i => { const y = powMod(g, i + 1, p); return `<td class="${y === A ? "v-t c" : ""}">${y}</td>`; }).join("")}</tr></table>`;
      S.push({ stage: "eve", title: "Eve's only option is to search for a",
        text: `With p = ${p}, Eve can simply try every x until g<sup>x</sup> mod p = ${A}. That is why real p values have hundreds of digits: then no computer can search them all.${p - 1 > lim ? ` (Only the first ${lim} values are shown.)` : ""}`,
        view: `<div style="overflow-x:auto">${tbl}</div>` });
      return S;
    }
  });
})();
