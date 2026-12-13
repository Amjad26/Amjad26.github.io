/* OOP Lab 04: when constructors and destructors run */
(function () {
  const { obj, row, recorder } = Trace;
  const code = ["class Vehicle {", "    string model;", "public:", "    Vehicle() : model(\"Unknown\") { cout << \"Created \" << model << endl; }", "    Vehicle(string m) : model(m)   { cout << \"Created \" << model << endl; }", "    ~Vehicle() { cout << \"Destroyed \" << model << endl; }", "};", "int main() {", "    Vehicle a;", "    Vehicle b(\"Civic\");", "    {", "        Vehicle c(\"City\");", "    }", "    Vehicle* d = new Vehicle(\"Corolla\");", "    delete d;", "    return 0;", "}"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "stack", label: "Stack objects" }, { id: "scope", label: "Inner scope" }, { id: "heap", label: "new and delete" }, { id: "end", label: "End of main" }],
    legend: [["on", "Line running now"]],
    build() {
      const R = recorder(code);
      const S = (st, hp = []) => [{ title: "Stack (automatic objects)", html: st.length ? row(st) : '<span class="v-t d">empty</span>' }, { title: "Heap (objects made with new)", html: hp.length ? row(hp) : '<span class="v-t d">empty</span>' }];
      const v = (n, m, cls = "") => obj(n, [["model", `"${m}"`]], { cls });
      R.add("stack", [9, 4], "Vehicle a; calls the default constructor", "No arguments, so the constructor with no parameters runs and sets model to \"Unknown\".", S([v("a", "Unknown", "on")]), "Created Unknown\n");
      R.add("stack", [10, 5], "Vehicle b(\"Civic\"); calls the parameterized constructor", "The argument chooses the overloaded constructor that takes a string.", S([v("a", "Unknown"), v("b", "Civic", "on")]), "Created Civic\n");
      R.add("scope", [12, 5], "c is created inside an inner block", "Braces start a new scope. Objects made inside it belong to it.", S([v("a", "Unknown"), v("b", "Civic"), v("c", "City", "on")]), "Created City\n");
      R.add("scope", [13, 6], "The block ends: c's destructor runs", "Leaving the scope destroys c automatically. You never call a destructor yourself for objects like these.", S([v("a", "Unknown"), v("b", "Civic"), v("c", "City", "dead")]), "Destroyed City\n");
      R.add("heap", [14, 5], "new creates an object on the heap", "d is a pointer on the stack; the object it points to lives on the heap until you delete it.", S([v("a", "Unknown"), v("b", "Civic"), obj("d", [["points to", '<span class="ptrv">heap object</span>']])], [v("Vehicle", "Corolla", "on heap")]), "Created Corolla\n");
      R.add("heap", [15, 6], "delete runs the destructor and frees the memory", "This is the right way to destroy an object early. Forgetting delete leaks memory; the destructor never runs.", S([v("a", "Unknown"), v("b", "Civic"), obj("d", [["points to", "freed"]], { cls: "dead" })], [v("Vehicle", "Corolla", "heap dead")]), "Destroyed Corolla\n");
      R.add("end", [16, 6], "main() ends: b is destroyed first", "Stack objects are destroyed in the reverse order of creation: last made, first destroyed.", S([v("a", "Unknown"), v("b", "Civic", "dead")]), "Destroyed Civic\n");
      R.add("end", [17, 6], "…and a last", "Every object got exactly one constructor call and one destructor call.", S([v("a", "Unknown", "dead"), v("b", "Civic", "dead")]), "Destroyed Unknown\n");
      return R.steps;
    }
  });
})();
