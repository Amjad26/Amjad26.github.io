/* OOP Lab 02: recursion on the call stack (factorial) */
(function () {
  const { obj, stack, recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "down", label: "Calls go down" }, { id: "base", label: "Base case" }, { id: "up", label: "Returns come back" }],
    legend: [["on", "Line running now / active frame"]],
    fields: [{ id: "n", label: "n (1 to 7)", value: "4", type: "number", width: "6rem" }],
    build(v) {
      const N = parseInt(v.n, 10);
      if (!(N >= 1 && N <= 7)) throw new Error("Pick n from 1 to 7.");
      const code = ["int factorial(int n) {", "    if (n <= 1)", "        return 1;", "    return n * factorial(n - 1);", "}", "int main() {", `    int r = factorial(${N});`, "    cout << r << endl;", "}"];
      const R = recorder(code);
      const frames = (k, ret = {}) => { const f = [obj("main()", [["r", ret.r ?? "?"]])]; for (let n = N; n > N - k; n--) f.push(obj(`factorial(${n})`, [["n", n], ["returns", ret[n] ?? "…"]], { cls: n === N - k + 1 ? "on" : "" })); return [{ title: "Call stack (newest on top)", html: stack(f) }]; };
      R.add("down", 7, `main() calls factorial(${N})`, "A call creates a new stack frame with its own n.", frames(1));
      for (let k = 1; k <= N; k++) {
        const n = N - k + 1;
        if (n > 1) {
          R.add("down", 2, `n = ${n}: is n <= 1? No`, "Not the base case yet, so the function must call itself.", frames(k));
          R.add("down", 4, `factorial(${n}) calls factorial(${n - 1})`, `${n} × factorial(${n - 1}) cannot be worked out until factorial(${n - 1}) returns, so this frame waits and a new one is pushed.`, frames(k + 1));
        } else {
          R.add("base", [2, 3], "n = 1: the base case returns 1", "The base case stops the recursion. Without it the calls would never end and the stack would overflow.", frames(k, { 1: 1 }));
        }
      }
      const ret = { 1: 1 }; let acc = 1;
      for (let n = 2; n <= N; n++) {
        acc *= n; ret[n] = acc;
        R.add("up", 4, `factorial(${n}) returns ${n} × ${acc / n} = ${acc}`, "The waiting frame gets its answer, finishes its multiplication and is removed from the stack.", frames(N - n + 1, { ...ret }));
      }
      R.add("up", 7, `r = ${acc}`, `The first call returns to main(). ${N}! = ${acc}.`, [{ title: "Call stack", html: stack([obj("main()", [["r", acc, "hot"]], { cls: "on" })]) }]);
      R.add("up", 8, "Print the result", "Each call solved a smaller problem; the base case made the whole chain finish.", [{ title: "Call stack", html: stack([obj("main()", [["r", acc]])]) }], `${acc}\n`);
      return R.steps;
    }
  });
})();
