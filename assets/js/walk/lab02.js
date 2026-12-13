/* Lab 02 walkthrough: Caesar letter by letter, brute force, then polyalphabetic (manual examples) */
(function () {
  const { mount, cell, row, eq, t, mod, esc } = StepLab;
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const isL = ch => /[a-z]/i.test(ch);
  const shiftCh = (ch, k) => {
    if (!isL(ch)) return ch;
    const base = ch === ch.toUpperCase() ? 65 : 97;
    return String.fromCharCode(base + mod(ch.charCodeAt(0) - base + k, 26));
  };
  const caesar = (s, k) => [...s].map(c => shiftCh(c, k)).join("");

  function strip(k, hiP = -1) {
    const top = [...A].map((c, i) => cell(c, "sm " + (i === hiP ? "p on" : ""), i)).join("");
    const bot = [...A].map((c, i) => { const j = mod(i + k, 26); return cell(A[j], "sm " + (i === hiP ? "c on" : "dim")); }).join("");
    return row("Plain", top) + `<div style="height:.9rem"></div>` + row(`Shift ${k}`, bot);
  }
  function msgRows(msg, out, cur, labelIn = "Message", labelOut = "Cipher") {
    const a = [...msg].map((c, i) => cell(c, c === " " ? "gap" : (i === cur ? "p on" : i < cur ? "p" : ""))).join("");
    const b = [...msg].map((c, i) => c === " " ? cell(" ", "gap") : i <= cur ? cell(out[i], "c" + (i === cur ? " on" : "")) : cell("", "blank")).join("");
    return row(labelIn, a) + row(labelOut, b);
  }

  mount(document.getElementById("walk"), {
    stages: [{ id: "setup", label: "Setup" }, { id: "caesar", label: "Caesar encrypt" }, { id: "brute", label: "Brute force" }, { id: "poly", label: "Polyalphabetic" }, { id: "done", label: "Result" }],
    legend: [["p", "Plaintext letter"], ["k", "Key"], ["c", "Ciphertext letter"], ["on", "Current step"], ["dim", "Not used yet"]],
    fields: [
      { id: "msg", label: "Caesar message", value: "Hello World", width: "11rem" },
      { id: "k", label: "Shift k (1 to 25)", value: "3", type: "number", width: "6rem" },
      { id: "pmsg", label: "Polyalphabetic message", value: "Attack at dawn", width: "11rem" },
      { id: "kw", label: "Keyword", value: "lemon", width: "8rem" },
    ],
    tip: "Change the message or key in “Try your own example”.",
    build(v) {
      const msg = v.msg.slice(0, 18), k = mod(parseInt(v.k, 10) || 0, 26), pmsg = v.pmsg.slice(0, 18), kw = (v.kw || "").replace(/[^a-z]/gi, "").toUpperCase();
      if (!/[a-z]/i.test(msg) || !/[a-z]/i.test(pmsg)) throw new Error("Type a message with at least one letter.");
      if (!kw) throw new Error("The keyword needs at least one letter.");
      if (k === 0) throw new Error("A shift of 0 leaves the message unchanged: pick 1 to 25.");
      const out = caesar(msg, k), S = [];
      S.push({ stage: "setup", title: `Line up two alphabets, the second shifted by ${k}`,
        text: `A Caesar cipher replaces each letter with the one <b>${k}</b> places later, wrapping from Z back to A. Number the letters A = 0 to Z = 25: then <b>C = (P + k) mod 26</b>.`,
        view: strip(k) });
      [...msg].forEach((ch, i) => {
        if (!isL(ch)) return;
        const P = ch.toUpperCase().charCodeAt(0) - 65, C = mod(P + k, 26);
        S.push({ stage: "caesar", title: `Letter ${i + 1}: ${ch} becomes ${out[i]}`,
          text: `${ch.toUpperCase()} is number ${P}. Add the key ${k} and wrap around 26 to get ${C}, which is ${A[C]}. Non-letters such as spaces are copied unchanged, and the case is kept.`,
          view: msgRows(msg, out, i) + `<div style="height:1.2rem"></div>` + strip(k, P) + eq(`C = (${t("p", "P")} + ${t("k", "k")}) mod 26 = (${t("p", P)} + ${t("k", k)}) mod 26 = ${t("c", C)} → ${t("c", A[C])}`) });
      });
      const table = `<table class="v-tbl"><tr><th>Try key</th><th>Decrypted text</th></tr>${[...Array(26).keys()].slice(1).map(s => `<tr class="${s === k ? "on" : ""}"><td>${s}</td><td style="text-align:left">${esc(caesar(out, -s))}</td></tr>`).join("")}</table>`;
      S.push({ stage: "brute", title: "An attacker simply tries all 25 keys",
        text: `There are only 25 possible shifts, so anyone holding the ciphertext <b>${esc(out)}</b> can decrypt it with every key in a fraction of a second.`,
        view: `<div style="max-height:22rem;overflow:auto">${table.replace(/class="on"/, "")}</div>` });
      S.push({ stage: "brute", title: `Key ${k} is the only one that gives readable text`,
        text: `Reading down the list, only key ${k} gives <b>${esc(msg)}</b>. This is why a single shifted alphabet is not secure.`,
        view: `<div style="max-height:22rem;overflow:auto">${table}</div>` });
      // polyalphabetic
      let ki = 0; const keyAt = [], pout = [];
      [...pmsg].forEach(ch => { if (isL(ch)) { const s = kw.charCodeAt(ki % kw.length) - 65; keyAt.push({ ch: kw[ki % kw.length], s }); pout.push(shiftCh(ch, s)); ki++; } else { keyAt.push(null); pout.push(ch); } });
      const keyRow = cur => row("Key", keyAt.map((x, i) => x ? cell(x.ch, "k" + (i === cur ? " on" : ""), x.s) : cell(" ", "gap")).join(""), "margin-bottom:1.2rem");
      S.push({ stage: "poly", title: `Polyalphabetic: repeat the keyword “${kw.toLowerCase()}” under the message`,
        text: `Now every letter has its own shift, taken from the keyword letter under it (L = 11, E = 4, M = 12…). The keyword only moves on when a letter is used.`,
        view: row("Message", [...pmsg].map(c => cell(c, c === " " ? "gap" : "p")).join("")) + keyRow(-1) });
      [...pmsg].forEach((ch, i) => {
        if (!isL(ch)) return;
        const P = ch.toUpperCase().charCodeAt(0) - 65, s = keyAt[i].s, C = mod(P + s, 26);
        S.push({ stage: "poly", title: `${ch} with key letter ${keyAt[i].ch} gives ${pout[i]}`,
          text: `The shift for this letter is ${keyAt[i].ch} = ${s}. The same plaintext letter can now turn into different ciphertext letters, which hides letter frequencies.`,
          view: row("Message", [...pmsg].map((c, j) => cell(c, c === " " ? "gap" : (j === i ? "p on" : j < i ? "p" : ""))).join("")) + keyRow(i) +
            row("Cipher", [...pmsg].map((c, j) => c === " " ? cell(" ", "gap") : j <= i ? cell(pout[j], "c" + (j === i ? " on" : "")) : cell("", "blank")).join("")) +
            eq(`C = (${t("p", P)} + ${t("k", s)}) mod 26 = ${t("c", C)} → ${t("c", A[C])}`) });
      });
      S.push({ stage: "done", title: "Both ciphertexts",
        text: `Caesar uses one shift for the whole message, so 25 guesses break it. The polyalphabetic cipher changes the shift with every letter of the keyword. To decrypt either one, subtract the key instead of adding it.`,
        view: `<div class="v-center">${eq(`Caesar (k = ${k}):  ${t("p", msg)}  →  ${t("c", out)}`)}${eq(`Polyalphabetic (${kw.toLowerCase()}):  ${t("p", pmsg)}  →  ${t("c", pout.join(""))}`)}</div>` });
      return S;
    }
  });
})();
