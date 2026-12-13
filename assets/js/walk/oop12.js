/* OOP Lab 12: throw, stack unwinding and catch */
(function () {
  const { obj, stack, recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ok", label: "Normal call" }, { id: "throw", label: "Throw" }, { id: "catch", label: "Catch" }],
    legend: [["on", "Line running now / active frame"]],
    fields: [{ id: "a", label: "Second call: a", value: "7", type: "number", width: "6rem" }, { id: "b", label: "Second call: b", value: "0", type: "number", width: "6rem" }],
    build(v) {
      const a = +v.a, b = +v.b;
      if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error("Type two numbers.");
      const code = ["double divide(double a, double b) {", "    if (b == 0)", "        throw runtime_error(\"Division by zero\");", "    return a / b;", "}", "int main() {", "    try {", "        cout << divide(10, 2) << endl;", `        cout << divide(${a}, ${b}) << endl;`, "        cout << \"End of try block\" << endl;", "    }", "    catch (const runtime_error& e) {", "        cout << \"Error: \" << e.what() << endl;", "    }", "    cout << \"Program continues\" << endl;", "}"];
      const R = recorder(code);
      const fr = (f, exc) => [{ title: "Call stack", html: stack(f) }].concat(exc ? [{ title: "Exception in flight", html: obj("runtime_error", [["what()", '"Division by zero"']], { cls: "err" }) }] : []);
      const M = (cls = "") => obj("main()", [["in", "try block"]], { cls });
      R.add("ok", 8, "divide(10, 2) is called inside try", "Code that might throw goes inside a try block.", fr([M(), obj("divide(10, 2)", [["a", 10], ["b", 2]], { cls: "on" })]));
      R.add("ok", [4, 8], "b is not 0, so it returns 5", "No exception: the call returns normally and the result is printed.", fr([M("on")]), "5\n");
      if (b !== 0) {
        R.add("ok", [9, 4], `divide(${a}, ${b}) returns ${a / b}`, "Try b = 0 in “Try your own example” to see an exception.", fr([M("on")]), `${a / b}\n`);
        R.add("ok", 10, "The try block finishes", "The catch block is skipped when nothing is thrown.", fr([M("on")]), "End of try block\n");
        R.add("catch", 15, "The program continues", "", fr([M("on")]), "Program continues\n");
        return R.steps;
      }
      R.add("throw", 9, `divide(${a}, 0) is called`, "", fr([M(), obj(`divide(${a}, 0)`, [["a", a], ["b", 0]], { cls: "on" })]));
      R.add("throw", [2, 3], "b == 0: throw a runtime_error", "throw creates an exception object and stops the function immediately. return a / b never runs.", fr([M(), obj(`divide(${a}, 0)`, [["a", a], ["b", 0]], { cls: "on" })], 1));
      R.add("throw", 5, "Stack unwinding: divide's frame is removed", "C++ leaves functions one by one, destroying their local variables, until it finds a try block with a matching catch.", fr([M("on"), obj(`divide(${a}, 0)`, [], { cls: "dead" })], 1));
      R.add("catch", 10, "The rest of the try block is skipped", "\"End of try block\" is never printed.", fr([M("on")], 1));
      R.add("catch", [12, 13], "catch (const runtime_error& e) matches", "The exception's type matches this catch, so its block runs. e.what() returns the message given to throw.", fr([M("on")], 1), "Error: Division by zero\n");
      R.add("catch", 15, "The program continues normally", "Because the error was handled, the program did not crash.", fr([M("on")]), "Program continues\n");
      return R.steps;
    }
  });
})();
