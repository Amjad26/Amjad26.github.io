/* OOP Lab 09: operator+ for Time, with the carries worked out */
(function () {
  const { obj, row, recorder } = Trace;
  const parse = s => { const m = String(s).trim().match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})$/); if (!m) return null; const [h, mi, se] = m.slice(1).map(Number); return mi < 60 && se < 60 ? [h, mi, se] : null; };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "call", label: "The call" }, { id: "sec", label: "Seconds" }, { id: "min", label: "Minutes" }, { id: "hr", label: "Hours" }],
    legend: [["on", "Line running now"], ["p", "Value just worked out"]],
    fields: [{ id: "a", label: "First time (h:m:s)", value: "3:34:53", width: "8rem" }, { id: "b", label: "Second time (h:m:s)", value: "5:54:33", width: "8rem" }],
    build(v) {
      const a = parse(v.a), b = parse(v.b);
      if (!a || !b) throw new Error("Write each time as h:m:s, with minutes and seconds below 60.");
      const code = ["class Time {", "    int hours, minutes, seconds;", "public:", "    Time(int h, int m, int s) : hours(h), minutes(m), seconds(s) {}", "    Time operator+(const Time& t) const {", "        int s = seconds + t.seconds;", "        int m = minutes + t.minutes + s / 60;", "        int h = hours + t.hours + m / 60;", "        return Time(h, m % 60, s % 60);", "    }", "};", "int main() {", `    Time t1(${a.join(", ")}), t2(${b.join(", ")});`, "    Time total = t1 + t2;    // t1.operator+(t2)", "}"];
      const R = recorder(code);
      const T = (n, x, cls = "") => obj(n, [["hours", x[0]], ["minutes", x[1]], ["seconds", x[2]]], { cls });
      const loc = (vals) => obj("operator+ locals", vals.map(([k, val, hot]) => [k, val, hot ? "hot" : ""]));
      R.add("call", 13, "Two Time objects", `t1 = ${a.join(":")} and t2 = ${b.join(":")}.`, [{ title: "Objects", html: row([T("t1", a), T("t2", b)]) }]);
      R.add("call", [14, 5], "t1 + t2 calls t1.operator+(t2)", "The left operand is the object the function runs on (its members are hours, minutes, seconds); the right operand arrives as the parameter t.", [{ title: "Objects", html: row([T("t1 (this)", a, "on"), T("t2 (parameter t)", b)]) }]);
      const s = a[2] + b[2], m = a[1] + b[1] + Math.floor(s / 60), h = a[0] + b[0] + Math.floor(m / 60);
      R.add("sec", 6, `s = ${a[2]} + ${b[2]} = ${s}`, s >= 60 ? `${s} seconds is ${Math.floor(s / 60)} minute and ${s % 60} seconds, so one minute must be carried.` : "Less than 60, so nothing to carry.", [{ title: "Working", html: loc([["s", s, 1]]) }]);
      R.add("min", 7, `m = ${a[1]} + ${b[1]} + ${s} / 60 = ${m}`, `Integer division: ${s} / 60 = ${Math.floor(s / 60)}. ${m >= 60 ? `${m} minutes is more than an hour, so an hour is carried.` : ""}`, [{ title: "Working", html: loc([["s", s], ["m", m, 1]]) }]);
      R.add("hr", 8, `h = ${a[0]} + ${b[0]} + ${m} / 60 = ${h}`, "", [{ title: "Working", html: loc([["s", s], ["m", m], ["h", h, 1]]) }]);
      const tot = [h, m % 60, s % 60];
      R.add("hr", [9, 14], `return Time(${h}, ${m} % 60, ${s} % 60) = ${tot.join(":")}`, "% 60 keeps only the leftover minutes and seconds. The function returns a new object; t1 and t2 are not changed (the function is const).", [{ title: "Objects", html: row([T("t1", a), T("t2", b), T("total", tot, "on")]) }]);
      return R.steps;
    }
  });
})();
