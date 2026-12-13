/* DSA Lab 11: converting infix to postfix with an operator stack, then evaluating postfix with an operand stack */
(function () {
  const { strip } = DS;
  const prec = c => c === "^" ? 3 : c === "*" || c === "/" ? 2 : c === "+" || c === "-" ? 1 : 0;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "conv", label: "Infix → postfix" }, { id: "eval", label: "Evaluate" }],
    legend: [["k", "Operator stack"], ["p", "Output"], ["c", "Operand stack"]],
    fields: [{ id: "e", label: "Infix expression (single digits)", value: "2+3*(4-1)", width: "13rem" }],
    tip: "Use single digits 0–9, + − * / ^ and brackets, so the result can be evaluated too.",
    build(v) {
      const e = v.e.replace(/\s+/g, "");
      if (!e || !/^[0-9+\-*/^()]+$/.test(e)) throw new Error("Use digits 0–9, + − * / ^ and brackets.");
      const S = [], out = [], stk = [];
      const show = (scan, i, note) => `<div class="dsa-strip"><span class="ds-t">infix</span>${[...e].map((c, k) => `<span class="ds-v ${k === i ? "k" : k < i ? "" : ""}" style="${k < i ? "opacity:.45" : ""}">${c}</span>`).join("")}</div>` + strip("stack", stk, { cls: "k", fresh: stk.length - 1, empty: "empty" }) + strip("postfix", out, { cls: "p", fresh: note === "out" ? out.length - 1 : -1, empty: "nothing yet" });
      S.push({ stage: "conv", title: `Convert ${e}`, text: "Read the infix expression left to right. Operands go straight to the output; operators wait on a stack until it is their turn.", view: show() });
      for (let i = 0; i < e.length; i++) {
        const c = e[i];
        if (/\d/.test(c)) { out.push(c); S.push({ stage: "conv", title: `${c} is an operand: output it`, text: "Operands keep their order in postfix.", view: show(0, i, "out") }); }
        else if (c === "(") { stk.push(c); S.push({ stage: "conv", title: "( : push it", text: "A bracket opens a sub-expression; it stays on the stack until its ).", view: show(0, i) }); }
        else if (c === ")") {
          const popped = []; while (stk.length && stk[stk.length - 1] !== "(") { const o = stk.pop(); out.push(o); popped.push(o); }
          if (!stk.length) throw new Error("The brackets do not match.");
          stk.pop();
          S.push({ stage: "conv", title: `) : pop ${popped.join(" ") || "nothing"} until (`, text: "Everything back to the matching ( goes to the output, and both brackets are dropped.", view: show(0, i, "out") });
        } else {
          const popped = []; while (stk.length && stk[stk.length - 1] !== "(" && prec(stk[stk.length - 1]) >= prec(c) && c !== "^") { const o = stk.pop(); out.push(o); popped.push(o); }
          stk.push(c);
          S.push({ stage: "conv", title: popped.length ? `${c}: pop ${popped.join(" ")} first, then push ${c}` : `${c}: push it`, text: popped.length ? `${popped.join(" and ")} ${popped.length > 1 ? "have" : "has"} greater or equal precedence, so ${popped.length > 1 ? "they come" : "it comes"} out first.` : stk.length > 1 && stk[stk.length - 2] !== "(" ? `${c} has higher precedence than ${stk[stk.length - 2]}, so it waits on top.` : "The stack was empty (or held a bracket).", view: show(0, i, popped.length ? "out" : "") });
        }
      }
      const rest = []; while (stk.length) { const o = stk.pop(); if (o === "(") throw new Error("The brackets do not match."); out.push(o); rest.push(o); }
      S.push({ stage: "conv", title: `End: pop ${rest.join(" ") || "nothing"}. Postfix: ${out.join(" ")}`, text: "Postfix needs no brackets: the order of the operators says exactly what to compute.", view: show(0, e.length, "out") });
      // evaluate the postfix result
      const ev = [];
      const evView = (k, note) => `<div class="dsa-strip"><span class="ds-t">postfix</span>${out.map((c, j) => `<span class="ds-v ${j === k ? "k" : ""}" style="${j < k ? "opacity:.45" : ""}">${c}</span>`).join("")}</div>` + strip("stack", ev, { cls: "c", fresh: ev.length - 1 }) + (note ? `<p class="pf-note">${note}</p>` : "");
      out.forEach((c, k) => {
        if (/\d/.test(c)) { ev.push(+c); S.push({ stage: "eval", title: `${c}: push it`, text: "Operands wait on the stack.", view: evView(k) }); }
        else {
          const A = ev.pop(), B = ev.pop();
          const r = c === "+" ? B + A : c === "-" ? B - A : c === "*" ? B * A : c === "/" ? Math.trunc(B / A) : Math.pow(B, A);
          ev.push(r);
          S.push({ stage: "eval", title: `${c}: pop ${A} and ${B}, push ${B} ${c} ${A} = ${r}`, text: "A is the top element and B the one under it; the result goes back on the stack.", view: evView(k) });
        }
      });
      S.push({ stage: "eval", title: `Result = ${ev[0]}`, text: "The single value left on the stack is the answer. Each token was handled once: O(n).", view: evView(out.length) });
      return S;
    }
  });
})();
