/* DB Lab 13: calling a stored procedure with input and OUTPUT parameters */
(function () {
  const { sql } = SQ, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "def", label: "Define" }, { id: "call", label: "Call" }, { id: "back", label: "Return" }],
    legend: [["p", "Value passed"], ["k", "OUTPUT value"]],
    fields: [{ id: "a", label: "@a", value: "23", type: "number", width: "5rem" }, { id: "b", label: "@b", value: "45", type: "number", width: "5rem" }],
    build(v) {
      const a = parseInt(v.a, 10), b = parseInt(v.b, 10);
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error("Type two whole numbers.");
      const S = [], m = Math.min(a, b), def = "CREATE PROCEDURE findMin @x INT, @y INT, @z INT OUTPUT AS\nBEGIN\n  IF @x < @y SET @z = @x; ELSE SET @z = @y;\nEND;";
      const flow = (stage) => FX.svg(520, 120, `<g class="fx-box"><rect x="10" y="30" width="160" height="60" rx="9"/><text x="90" y="52" class="fx-bt">batch</text><text x="90" y="72" class="fx-ip">@a=${a} @b=${b} @c=${stage >= 2 ? m : "?"}</text></g><g class="fx-box k ${stage === 1 ? "on" : ""}"><rect x="340" y="30" width="170" height="60" rx="9"/><text x="425" y="52" class="fx-bt">findMin</text><text x="425" y="72" class="fx-ip">@x=${a} @y=${b} @z=${stage >= 1 ? m : "?"}</text></g>` + (stage === 1 ? FX.tok("M170 50H340", { delay: .1, dur: .8, r: 8, cls: "p", label: `${a}, ${b}` }) : "") + (stage === 2 ? FX.tok("M340 72H170", { delay: .1, dur: .8, r: 8, cls: "k", label: String(m) }) : ""), 520);
      S.push({ stage: "def", title: "CREATE PROCEDURE stores the code", text: "The procedure is compiled and saved in the database. @z is marked OUTPUT, so its value goes back to the caller.", view: sql(def) + flow(0) });
      S.push({ stage: "call", title: `EXEC findMin @a, @b, @c OUTPUT`, text: `The values ${a} and ${b} are copied into @x and @y. @c is passed with OUTPUT too, linking it to @z.`, view: sql(`DECLARE @a INT = ${a}, @b INT = ${b}, @c INT;\nEXEC findMin @a, @b, @c OUTPUT;`) + flow(1) + vars([["@x", a, "INT"], ["@y", b, "INT"], ["@z", m, "INT", 1]]) });
      S.push({ stage: "back", title: `@c = ${m}`, text: `When the procedure ends, the value of @z (${m}) is copied back into @c. Without the word OUTPUT in the EXEC, @c would stay NULL.`, view: sql(`PRINT 'Minimum of (${a}, ${b}) : ' + CAST(@c AS VARCHAR(10));`) + flow(2) + `<pre class="sol-out">Minimum of (${a}, ${b}) : ${m}</pre>` });
      return S;
    }
  });
})();
