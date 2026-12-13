/* OOP Lab 01: pass by value versus pass by reference, traced on the call stack */
(function () {
  const { obj, row, stack, recorder } = Trace;
  const code = ["void swapVal(int a, int b) {", "    int t = a;  a = b;  b = t;", "}", "void swapRef(int &a, int &b) {", "    int t = a;  a = b;  b = t;", "}", "int main() {", "    int x = 10, y = 20;", "    swapVal(x, y);", "    cout << x << \" \" << y << endl;", "    swapRef(x, y);", "    cout << x << \" \" << y << endl;", "}"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "val", label: "By value" }, { id: "ref", label: "By reference" }],
    legend: [["on", "Line running now"], ["p", "Value that changed"]],
    fields: [{ id: "x", label: "x", value: "10", type: "number", width: "6rem" }, { id: "y", label: "y", value: "20", type: "number", width: "6rem" }],
    build(v) {
      let x = parseInt(v.x, 10), y = parseInt(v.y, 10);
      if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Error("Type two whole numbers.");
      code[7] = `    int x = ${x}, y = ${y};`;
      const R = recorder(code), main = (hx, hy) => obj("main()", [["x", x, hx ? "hot" : ""], ["y", y, hy ? "hot" : ""]]);
      const st = frames => [{ title: "Call stack", html: stack(frames) }];
      R.add("start", 8, "main() creates x and y", "Local variables live in the function's <b>stack frame</b>, a block of memory that exists while the function runs.", st([main(1, 1)]));
      let a = x, b = y;
      R.add("val", 9, "swapVal(x, y) gets copies", "Pass by value: the parameters a and b are <b>new variables</b> that receive copies of x and y.", st([main(), obj("swapVal()", [["a", a, "hot"], ["b", b, "hot"]], { cls: "on", note: "copies" })]));
      [a, b] = [b, a];
      R.add("val", 2, "The copies are swapped", "a and b are exchanged, but x and y in main() are separate variables and do not change.", st([main(), obj("swapVal()", [["a", a, "hot"], ["b", b, "hot"]], { cls: "on" })]));
      R.add("val", 3, "swapVal returns and its frame disappears", "The copies are thrown away. Nothing in main() was touched.", st([main()]));
      R.add("val", 10, `Printed: ${x} ${y}`, "Still the original order: passing by value cannot change the caller's variables.", st([main()]), `${x} ${y}\n`);
      R.add("ref", 11, "swapRef(x, y) gets references", "Pass by reference (<code>int &amp;a</code>): a and b are <b>other names</b> for x and y, not copies.", st([main(), obj("swapRef()", [["a", '<span class="ptrv">→ x</span>'], ["b", '<span class="ptrv">→ y</span>']], { cls: "on", note: "references" })]));
      [x, y] = [y, x];
      R.add("ref", 5, "Swapping a and b swaps x and y", "Every change to a is a change to x, and to b a change to y.", st([main(1, 1), obj("swapRef()", [["a", '<span class="ptrv">→ x</span>'], ["b", '<span class="ptrv">→ y</span>']], { cls: "on" })]));
      R.add("ref", 6, "swapRef returns", "The references disappear, but the change stays in main().", st([main(1, 1)]));
      R.add("ref", 12, `Printed: ${x} ${y}`, "This is why Lab 1's swap() must take its parameters by reference.", st([main()]), `${x} ${y}\n`);
      return R.steps;
    }
  });
})();
