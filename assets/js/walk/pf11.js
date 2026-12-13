/* PF Lab 11: a pointer holds an address; * reaches the value; ++ walks an array */
(function () {
  const { recorder } = Trace, { mem } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "addr", label: "Address and pointer" }, { id: "deref", label: "Dereference" }, { id: "arr", label: "Pointer and array" }],
    legend: [["on", "Line running now"], ["p", "Value that changed"], ["k", "Pointer"]],
    fields: [{ id: "a", label: "a", value: "6", type: "number", width: "6rem" }],
    tip: "The addresses are made-up examples; real ones change every time a program runs.",
    build(v) {
      const a0 = parseInt(v.a, 10);
      if (!Number.isInteger(a0) || Math.abs(a0) > 99999) throw new Error("Type a whole number for a.");
      const code = [`int a = ${a0}, b;`, "int *p;", "p = &a;", "b = *p;", "*p = 10;", "cout << a << \" \" << b << endl;", "", "int num[4] = {10, 20, 30, 40};", "int *ptr = num;", "ptr++;", "cout << *ptr;"];
      const R = recorder(code);
      let a = a0, b = "?";
      const cells = (pv, ha, hb, hp) => [{ name: "a", val: a, addr: "0x1000", cls: ha ? "p on" : "", vcls: "p", flash: ha }, { name: "b", val: b, addr: "0x1004", cls: hb ? "p on" : "", flash: hb }, { name: "p", val: pv, addr: "0x1008", cls: "k" + (hp ? " on" : ""), vcls: "k", flash: hp }];
      const side = (pv, arrows, ha, hb, hp) => [{ title: "Memory", html: mem(cells(pv, ha, hb, hp), arrows) }];
      R.add("addr", 1, "a and b get places in memory", "Every variable lives at an <b>address</b>. Here a is at 0x1000 and b at 0x1004 (an int takes 4 bytes). <code>&amp;a</code> gives the address of a.", side("?", [], 1, 1));
      R.add("addr", 2, "int *p declares a pointer", "A pointer is a variable that stores an address. Its type must match what it points to: an <code>int*</code> points to an int.", side("?", [], 0, 0, 1));
      R.add("addr", 3, "p = &a: p now holds a's address", "The address-of operator <code>&amp;</code> gives 0x1000, which is stored in p. We say p <b>points to</b> a.", side("0x1000", [[2, 0, "points to", 1]], 0, 0, 1));
      b = a;
      R.add("deref", 4, `b = *p copies ${a} into b`, "The dereference operator <code>*</code> follows the address in p and reads the value there: the value of a.", side("0x1000", [[2, 0, "*p"]], 0, 1));
      a = 10;
      R.add("deref", 5, "*p = 10 changes a", "Writing through the pointer changes the variable it points to. a is now 10, although the line never names a.", side("0x1000", [[2, 0, "*p = 10"]], 1));
      R.add("deref", 6, `Printed: ${a} ${b}`, "a changed through p; b kept its own copy of the old value.", side("0x1000", [[2, 0, ""]]), `${a} ${b}\n`);
      const arr = (k, fresh) => [{ title: "num in memory", html: mem([{ name: "num[0]", val: 10, addr: "0x2000", cls: k === 0 ? "p on" : "" }, { name: "num[1]", val: 20, addr: "0x2004", cls: k === 1 ? "p on" : "" }, { name: "num[2]", val: 30, addr: "0x2008" }, { name: "num[3]", val: 40, addr: "0x200c" }, { name: "ptr", val: k === 0 ? "0x2000" : "0x2004", addr: "0x3000", cls: "k on", vcls: "k" }], [[4, k, `ptr${k ? "++" : ""}`, fresh]], { w: 74 }) }];
      R.add("arr", 9, "ptr = num: the array name is an address", "An array's name is the address of its first element, so ptr points to num[0].", arr(0, 1));
      R.add("arr", 10, "ptr++ moves to the next element", "Adding 1 to an int pointer moves it by one int (4 bytes), from 0x2000 to 0x2004: the next element, not the next byte.", arr(1, 1));
      R.add("arr", 11, "*ptr is now 20", "This is how Program 5 prints an array backwards: start at <code>&amp;array[4]</code> and use <code>ptr--</code>.", arr(1), "20");
      return R.steps;
    }
  });
})();
