/* PF Lab 09: calling functions, by value and by reference, on the call stack */
(function () {
  const { obj, stack, recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "val", label: "By value + return" }, { id: "ref", label: "By reference" }],
    legend: [["on", "Line running now / active function"], ["p", "Value that changed"]],
    fields: [{ id: "x", label: "x", value: "4", type: "number", width: "6rem" }],
    build(v) {
      const x0 = parseInt(v.x, 10);
      if (!Number.isInteger(x0) || Math.abs(x0) > 1000) throw new Error("Type a whole number from −1000 to 1000.");
      const code = ["int square(int n)", "{", "    return n * n;", "}", "int add(int &a, int &b)", "{", "    a += 2;  b += 2;", "    return a + b;", "}", "int main()", "{", `    int x = ${x0}, y = ${x0};`, "    int z = square(x);", "    cout << z << endl;", "    z = add(x, y);", "    cout << z << \" \" << x << \" \" << y;", "}"];
      const R = recorder(code);
      let x = x0, y = x0, z = "?";
      const M = (hx, hy, hz) => obj("main()", [["x", x, hx ? "hot" : ""], ["y", y, hy ? "hot" : ""], ["z", z, hz ? "hot" : ""]]);
      const st = (frames, flow) => [{ title: "Call stack", html: stack(frames) }].concat(flow ? [{ title: "Data flow", html: flow }] : []);
      const arrowSvg = (l, r, label, back) => FX.svg(330, 60, `<g class="fx-box"><rect x="6" y="14" width="96" height="32" rx="8"/><text x="54" y="30" class="fx-bt">${l}</text></g><g class="fx-box k"><rect x="228" y="14" width="96" height="32" rx="8"/><text x="276" y="30" class="fx-bt">${r}</text></g>` + FX.tok(back ? "M228 30H102" : "M102 30H228", { delay: .1, dur: .8, r: 8, cls: back ? "c" : "p", label }), 330);
      R.add("val", 12, `main() starts with x = y = ${x}`, "Execution begins in main. Its local variables live in main's <b>stack frame</b>.", st([M(1, 1)]));
      R.add("val", 13, `square(x) is called with a copy of ${x}`, "<b>Pass by value</b>: the parameter n is a new variable that receives a copy of x. Control jumps to the function.", st([M(), obj("square()", [["n", x, "hot"]], { cls: "on", note: "copy" })], arrowSvg("main: x", "square: n", String(x))));
      R.add("val", 3, `return n * n sends ${x * x} back`, "<code>return</code> ends the function and hands a value back to the caller. The frame of square disappears.", st([M(), obj("square()", [["n", x]], { cls: "on" })], arrowSvg("main: z", "square()", String(x * x), true)));
      z = x * x;
      R.add("val", 14, `z = ${z} is printed`, "The returned value was stored in z. x is unchanged: square only had a copy.", st([M(0, 0, 1)]), `${z}\n`);
      R.add("ref", 15, "add(x, y) gets references, not copies", "<b>Pass by reference</b> (<code>int &amp;a</code>): a and b are other names for x and y themselves.", st([M(), obj("add()", [["a", '<span class="ptrv">→ x</span>'], ["b", '<span class="ptrv">→ y</span>']], { cls: "on", note: "references" })]));
      x += 2; y += 2;
      R.add("ref", 7, `a += 2 and b += 2 change x and y to ${x}`, "Changing a changes x, and changing b changes y, in main's frame.", st([M(1, 1), obj("add()", [["a", '<span class="ptrv">→ x</span>'], ["b", '<span class="ptrv">→ y</span>']], { cls: "on" })]));
      R.add("ref", 8, `return a + b gives ${x + y}`, "The function returns the sum of the changed values.", st([M(), obj("add()", [["a", '<span class="ptrv">→ x</span>'], ["b", '<span class="ptrv">→ y</span>']], { cls: "on" })], arrowSvg("main: z", "add()", String(x + y), true)));
      z = x + y;
      R.add("ref", 16, `Printed: ${z} ${x} ${y}`, "The change to x and y stayed after add returned. This is the example from the lab manual (with x = y = 4 it prints 12, 6 and 6).", st([M(1, 1, 1)]), `${z} ${x} ${y}`);
      return R.steps;
    }
  });
})();
