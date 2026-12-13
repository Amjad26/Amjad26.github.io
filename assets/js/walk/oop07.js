/* OOP Lab 07: the diamond, virtual inheritance and constructor order (smart grid example) */
(function () {
  const { recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "shape", label: "The diamond" }, { id: "build", label: "Construction" }, { id: "calc", label: "Combined output" }],
    legend: [["on", "Line running now / class being constructed"]],
    fields: [{ id: "sun", label: "Sun exposure (hours)", value: "8", type: "number", width: "7rem" }, { id: "wind", label: "Wind speed (m/s)", value: "6", type: "number", width: "7rem" }],
    build(v) {
      const sun = +v.sun, wind = +v.wind;
      if (!(sun >= 0 && wind >= 0)) throw new Error("Use values of 0 or more.");
      const code = ["class Resource { public: Resource() { cout << \"Resource\" << endl; } };", "class Solar : virtual public Resource {", "public: Solar() { cout << \"Solar\" << endl; } };", "class Wind  : virtual public Resource {", "public: Wind()  { cout << \"Wind\" << endl; } };", "class Hybrid : public Solar, public Wind {", "public:", "    double output;", "    Hybrid(double sun, double wind) {", "        output = sun * 0.5 + wind * 0.5;", "        cout << \"Hybrid output \" << output << endl;", "    }", "};", "int main() {", `    Hybrid h(${sun}, ${wind});`, "}"];
      const R = recorder(code);
      const g = (on, two = false) => {
        const n = (x, y, t, k) => `<rect x="${x - 58}" y="${y - 17}" width="116" height="34" rx="8" class="node ${on.includes(k) ? "on" : ""}"/><text x="${x}" y="${y}">${t}</text>`;
        let s = `<svg class="v-svg" viewBox="0 0 360 220" style="max-width:360px">`;
        s += `<path d="M110 90L170 50M250 90L190 50M110 130L170 175M250 130L190 175" class="wire"/>`;
        if (two) s += `<path d="M110 90L60 50M250 90L300 50" class="wire bad"/>` + n(60, 30, "Resource", "r1") + n(300, 30, "Resource", "r2");
        else s += n(180, 30, "Resource", "r");
        s += n(110, 110, "Solar", "s") + n(250, 110, "Wind", "w") + n(180, 195, "Hybrid", "h") + "</svg>";
        return [{ title: two ? "Without virtual" : "With virtual inheritance", html: s }];
      };
      R.add("shape", [2, 4, 6], "Hybrid inherits from Solar and Wind, which both inherit from Resource", "This is the diamond. Lab 7's HybridEnergySystem has exactly this shape.", g([]));
      R.add("shape", [2, 4], "Without virtual, Hybrid would contain two Resource parts", "Each path would bring its own copy of capacity and location, and <code>h.capacity</code> would be ambiguous.", g(["r1", "r2"], true));
      R.add("shape", [2, 4], "virtual public keeps one shared Resource", "Both Solar and Wind refer to the same single Resource part inside a Hybrid object.", g(["r"]));
      R.add("build", [15, 1], "Construction starts with the shared virtual base", "A virtual base is constructed first, once, by the most derived class.", g(["r"]), "Resource\n");
      R.add("build", 3, "then the direct bases, in the order they are listed", "Solar comes first because it is written first in <code>public Solar, public Wind</code>.", g(["s"]), "Solar\n");
      R.add("build", 5, "Wind", "Wind does not build Resource again: it already exists.", g(["w"]), "Wind\n");
      const out = sun * 0.5 + wind * 0.5;
      R.add("calc", 10, `output = ${sun} × 0.5 + ${wind} × 0.5 = ${out}`, "The Hybrid constructor body runs last and can use members from both parents.", g(["h"]));
      R.add("calc", 11, "Hybrid prints its result", "Destruction would run in the exact reverse order: Hybrid, Wind, Solar, Resource.", g(["h"]), `Hybrid output ${out}\n`);
      return R.steps;
    }
  });
})();
