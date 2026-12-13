/* DBA Lab 10: ACCEPT reads a value and &variable puts it into the query */
(function () {
  const { table, sql } = SQ, { term } = DB;
  const ST = { "101": ["Ali", "Junior"], "102": ["Benish", "Freshman"], "103": ["Fahad", "Senior"], "104": ["Dua", "Junior"], "105": ["Ehsan", "Sophomore"], "106": ["Hira", "Freshman"], "999": null };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ask", label: "PROMPT and ACCEPT" }, { id: "sub", label: "Substitution" }, { id: "out", label: "Output" }],
    legend: [["k", "Typed by the user"]],
    fields: [{ id: "id", label: "Student ID typed", value: "104", type: "select", options: Object.keys(ST) }, { id: "ver", label: "SET VERIFY", value: "ON", type: "select", options: ["ON", "OFF"] }],
    build(v) {
      const S = [], id = v.id, s = ST[id];
      const scr = [];
      scr.push("*--- Welcome to the Student Information Program ---*", "");
      S.push({ stage: "ask", title: "PROMPT prints a line", text: "PROMPT text shows the text; PROMPT alone prints an empty line.", view: sql("prompt *--- Welcome to the Student Information Program ---*\nprompt") + term(scr) });
      scr.push(["Please Enter the Student ID: " + id, "in"]);
      S.push({ stage: "ask", title: "ACCEPT waits for the user", text: `The user types ${id}; SQL*Plus stores it in the variable vSNum.`, view: sql("accept vSNum char prompt 'Please Enter the Student ID: '") + term(scr) });
      const q = "select 'The Student Name is: ', sname\n       from students\n       where snum = '&vSNum';";
      if (v.ver === "ON") scr.push(["old   3:        where snum = '&vSNum'", "dim"], ["new   3:        where snum = '" + id + "'", "dim"]);
      S.push({ stage: "sub", title: "&vSNum is replaced before the query runs", text: v.ver === "ON" ? "With VERIFY on, SQL*Plus shows the line before (old) and after (new) the substitution. SET VERIFY OFF hides them." : "With VERIFY off the substitution happens silently.", view: sql(q.replace("&vSNum", id), "'" + id + "'") + term(scr) });
      scr.push(s ? "The Student Name is:  " + s[0] : "");
      S.push({ stage: "out", title: s ? `The query finds ${s[0]}` : "No student 999", text: s ? "With HEADING off, only the label and the value are printed." : "The query returns no rows, so nothing is printed (with FEEDBACK on you would see 'no rows selected').",
        view: table(["SNUM", "SNAME", "STANDING"], Object.entries(ST).filter(e => e[1]).map(([k, x]) => [k, x[0], x[1]]), { row: i => Object.keys(ST)[i] === id ? "keep" : "drop" }) + term(scr) });
      if (s) { scr.push("The Student is a  " + s[1]); S.push({ stage: "out", title: "The same variable is used again", text: "vSNum keeps its value, so the second query needs no new input.", view: sql("select 'The Student is a ', standing from students where snum = '&vSNum';") + term(scr) }); }
      return S;
    }
  });
})();
