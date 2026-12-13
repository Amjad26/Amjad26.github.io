/* OOP Lab 10: virtual dispatch through a base pointer, and the virtual destructor */
(function () {
  const { obj, row, recorder } = Trace;
  const code = ["class Vehicle {", "public:", "    virtual void display() { cout << \"Vehicle\" << endl; }", "    void info() { cout << \"Vehicle info\" << endl; }", "    virtual ~Vehicle() { cout << \"~Vehicle\" << endl; }", "};", "class Car : public Vehicle {", "public:", "    void display() override { cout << \"Car\" << endl; }", "    void info() { cout << \"Car info\" << endl; }", "    ~Car() { cout << \"~Car\" << endl; }", "};", "int main() {", "    Vehicle* p = new Car;", "    p->display();", "    p->info();", "    delete p;", "    p = nullptr;", "}"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "make", label: "Base pointer" }, { id: "virt", label: "Virtual call" }, { id: "static", label: "Non-virtual call" }, { id: "del", label: "Virtual destructor" }],
    legend: [["on", "Line running now"]],
    build() {
      const R = recorder(code);
      const vt = hi => obj("vtable of Car", [["display()", "→ Car::display", hi === "d" ? "hot" : ""], ["~Vehicle()", "→ ~Car", hi === "x" ? "hot" : ""]], { cls: "heap" });
      const mem = (pv, carCls = "", hi = "") => [{ title: "Memory", html: row([obj("p : Vehicle*", [["value", pv]]), obj("Car object (heap)", [["vptr", '<span class="ptrv">→ Car vtable</span>']], { cls: carCls }), vt(hi)]) }];
      R.add("make", 14, "A Vehicle pointer points to a Car", "A base class pointer may hold the address of any derived object. Because the class has virtual functions, each object carries a hidden pointer (vptr) to its class's table of virtual functions.", mem('<span class="ptrv">→ Car</span>', "on"));
      R.add("virt", [15, 9], "p->display() is virtual: Car::display runs", "At run time the program follows the object's vptr to Car's table and calls the function listed there. This is <b>runtime polymorphism</b>.", mem('<span class="ptrv">→ Car</span>', "", "d"), "Car\n");
      R.add("static", [16, 4], "p->info() is not virtual: Vehicle::info runs", "For a non-virtual function the compiler decides from the pointer's type (Vehicle*), not from the object. Car::info is never reached through a Vehicle pointer.", mem('<span class="ptrv">→ Car</span>'), "Vehicle info\n");
      R.add("del", [17, 11], "delete p: the virtual destructor starts with ~Car", "Because ~Vehicle is virtual, delete looks up the real destructor in the table, so Car's part is cleaned up first.", mem('<span class="ptrv">→ Car</span>', "", "x"), "~Car\n");
      R.add("del", [17, 5], "then ~Vehicle", "Without virtual on ~Vehicle, only ~Vehicle would run and anything Car allocated would leak (Lab 10 Task 8).", mem("freed", "dead"), "~Vehicle\n");
      R.add("del", 18, "p = nullptr", "p still held the old address after delete: a dangling pointer. Setting it to nullptr makes the mistake detectable (Lab 10 Task 7).", mem("nullptr", "dead"));
      return R.steps;
    }
  });
})();
