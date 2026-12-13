/* OOP Lab 06: constructor and destructor order in multilevel inheritance */
(function () {
  const { obj, recorder } = Trace;
  const code = ["class Staff {", "public:", "    Staff()  { cout << \"Staff()\" << endl; }", "    ~Staff() { cout << \"~Staff()\" << endl; }", "};", "class KitchenStaff : public Staff {", "public:", "    KitchenStaff()  { cout << \"KitchenStaff()\" << endl; }", "    ~KitchenStaff() { cout << \"~KitchenStaff()\" << endl; }", "};", "class HeadChef : public KitchenStaff {", "public:", "    HeadChef()  { cout << \"HeadChef()\" << endl; }", "    ~HeadChef() { cout << \"~HeadChef()\" << endl; }", "};", "int main() {", "    HeadChef chef;", "    cout << \"Cooking...\" << endl;", "}"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "build", label: "Constructors" }, { id: "use", label: "Use" }, { id: "destroy", label: "Destructors" }],
    legend: [["on", "Line running now / part being built"]],
    build() {
      const R = recorder(code);
      const layers = (k, dead = 0, on = -1) => {
        const names = ["Staff part", "KitchenStaff part", "HeadChef part"];
        let h = "";
        for (let i = 0; i < 3; i++) {
          const built = i < k && i < 3 - dead;
          h += `<div class="obj ${i === on ? "on" : ""} ${built ? "" : "dead"}" style="margin-left:${i * 1.2}rem"><div class="oh"><span>${names[i]}</span><small>${built ? "built" : (i < k ? "destroyed" : "not yet")}</small></div></div>`;
        }
        return [{ title: "Object chef, layer by layer", html: `<div style="display:flex;flex-direction:column;gap:.35rem">${h}</div>` }];
      };
      R.add("build", 17, "HeadChef chef; asks for a HeadChef", "Before a derived class's constructor body runs, its base class part must exist. So the request travels down to the oldest base first.", layers(0));
      R.add("build", 3, "Staff() runs first", "The base of the whole chain is built first.", layers(1, 0, 0), "Staff()\n");
      R.add("build", 8, "then KitchenStaff()", "Its base part is ready, so its own constructor body runs.", layers(2, 0, 1), "KitchenStaff()\n");
      R.add("build", 13, "and finally HeadChef()", "Construction goes from base to most derived. In Lab 6 the derived constructors also pass values to the base with an initializer list, such as <code>: Staff(n, r)</code>.", layers(3, 0, 2), "HeadChef()\n");
      R.add("use", 18, "The object is complete and can be used", "chef has every member of all three classes.", layers(3));
      R.add("destroy", 14, "main() ends: ~HeadChef() runs first", "Destruction is the mirror image: the most derived part goes first, while its base parts still exist.", layers(3, 1, 2), "~HeadChef()\n");
      R.add("destroy", 9, "then ~KitchenStaff()", "", layers(3, 2, 1), "~KitchenStaff()\n");
      R.add("destroy", 4, "and ~Staff() last", "Constructors: base → derived. Destructors: derived → base. Lab 6 Task 6 prints exactly this pattern for Person, Patient, Doctor and Staff.", layers(3, 3, 0), "~Staff()\n");
      return R.steps;
    }
  });
})();
