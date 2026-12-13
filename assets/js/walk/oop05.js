/* OOP Lab 05: shallow copy versus deep copy, with heap memory */
(function () {
  const { obj, row, recorder } = Trace;
  const code = ["class Cart {", "public:", "    double* price;", "    Cart(double p) { price = new double(p); }", "    Cart(const Cart& o) { price = o.price; }             // shallow", "};", "class Movie {", "public:", "    float* rating;", "    Movie(float r) { rating = new float(r); }", "    Movie(const Movie& o) { rating = new float(*o.rating); } // deep", "};", "int main() {", "    Cart a(2500);", "    Cart b = a;", "    *b.price = 3999;", "    Movie m(8.5);", "    Movie n = m;", "    *n.rating = 6;", "}"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "shallow", label: "Shallow copy" }, { id: "deep", label: "Deep copy" }, { id: "why", label: "Why it matters" }],
    legend: [["on", "Line running now"], ["p", "Value that changed"]],
    build() {
      const R = recorder(code);
      const P = (o, h) => [{ title: "Objects (stack)", html: row(o) }, { title: "Heap", html: row(h) }];
      const ptr = a => `<span class="ptrv">→ ${a}</span>`;
      let A = [obj("a", [["price", ptr("0x100")]], { cls: "on" })], H = [obj("0x100", [["double", 2500]], { cls: "heap" })];
      R.add("shallow", [14, 4], "Cart a(2500) allocates a price on the heap", "The object holds only a pointer; the number itself lives on the heap at address 0x100.", P(A, H));
      A = [obj("a", [["price", ptr("0x100")]]), obj("b", [["price", ptr("0x100"), "hot"]], { cls: "on" })];
      R.add("shallow", [15, 5], "Cart b = a: the shallow copy copies the pointer", "b gets the same address. Two objects, one shared price.", P(A, H));
      H = [obj("0x100", [["double", 3999, "hot"]], { cls: "heap" })];
      R.add("shallow", 16, "Changing b's price changes a's too", "Both pointers lead to the same memory, so a now also shows 3999. This is what Lab 5 Task 1 demonstrates.", P([obj("a", [["price", ptr("0x100") + " = 3999", "hot"]]), obj("b", [["price", ptr("0x100") + " = 3999", "hot"]])], H));
      const A2 = [obj("m", [["rating", ptr("0x200")]], { cls: "on" })], H2 = [obj("0x200", [["float", 8.5]], { cls: "heap" })];
      R.add("deep", [17, 10], "Movie m(8.5) allocates a rating", "Same idea: the object points to a float on the heap.", P(A2, H2));
      R.add("deep", [18, 11], "Movie n = m: the deep copy allocates NEW memory", "The copy constructor calls new again and copies the value, so n gets its own rating at 0x300.", P([obj("m", [["rating", ptr("0x200")]]), obj("n", [["rating", ptr("0x300"), "hot"]], { cls: "on" })], [obj("0x200", [["float", 8.5]], { cls: "heap" }), obj("0x300", [["float", 8.5, "hot"]], { cls: "heap" })]));
      R.add("deep", 19, "Changing n's rating leaves m alone", "The objects are independent. This is what Lab 5 Task 2 demonstrates.", P([obj("m", [["rating", ptr("0x200") + " = 8.5"]]), obj("n", [["rating", ptr("0x300") + " = 6", "hot"]])], [obj("0x200", [["float", 8.5]], { cls: "heap" }), obj("0x300", [["float", 6, "hot"]], { cls: "heap" })]));
      R.add("why", 20, "Who deletes the memory?", "With a shallow copy, if both destructors call delete on 0x100, the same memory is freed twice and the program can crash. A class that owns heap memory needs a deep copy constructor (and a destructor) so every object frees only its own memory.",
        [{ title: "Rule of thumb", html: obj("If a class has a pointer member", [["", "write a copy constructor that copies the pointed-to value"], ["", "write a destructor that deletes it"]]) }]);
      return R.steps;
    }
  });
})();
