/* PF Lab 08: adding two 2-D arrays element by element with nested loops */
(function () {
  const { recorder } = Trace;
  const A = [[1, 2, 3], [4, 5, 6]], B = [[10, 20, 30], [40, 50, 60]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "decl", label: "The arrays" }, { id: "add", label: "Add" }, { id: "done", label: "Result" }],
    legend: [["on", "Line running now / current element"], ["p", "Inputs"], ["c", "Sum"]],
    build() {
      const code = ["int a[2][3] = {{1, 2, 3}, {4, 5, 6}};", "int b[2][3] = {{10, 20, 30}, {40, 50, 60}};", "int sum[2][3];", "for (int i = 0; i < 2; i++)", "    for (int j = 0; j < 3; j++)", "        sum[i][j] = a[i][j] + b[i][j];", "cout << sum[1][2];"];
      const R = recorder(code);
      const S = [[null, null, null], [null, null, null]];
      const CW = 40, CH = 32;
      const grid = (M, x0, name, cls, ci, cj, fill) => {
        let s = `<text x="${x0 + 1.5 * CW}" y="12" class="fx-bt">${name}</text>`;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
          const on = i === ci && j === cj, v = M[i][j];
          s += `<g class="fx-box ${v !== null ? cls : ""} ${on ? "on" : ""}${on && fill ? " fx-flash" : ""}" ${on && fill ? FX.flashStyle(.9) : ""}><rect x="${x0 + j * CW}" y="${20 + i * CH}" width="${CW - 4}" height="${CH - 4}" rx="5"/><text x="${x0 + j * CW + (CW - 4) / 2}" y="${20 + i * CH + (CH - 4) / 2}" class="fx-bv ${cls}">${v === null ? "" : v}</text></g>`;
        }
        return s;
      };
      const view = (ci, cj, fill) => {
        let s = grid(A, 4, "a", "p", ci, cj) + `<text x="128" y="50" class="fx-bt" style="font-size:16px">+</text>` + grid(B, 140, "b", "p", ci, cj) + `<text x="264" y="50" class="fx-bt" style="font-size:16px">=</text>` + grid(S, 276, "sum", "c", ci, cj, fill);
        if (fill) {
          const cx = j0 => j0 + cj * CW + 18, cy = 20 + ci * CH + 14;
          s += FX.tok(`M${cx(4)} ${cy} C ${cx(4)} 110 ${cx(276)} 110 ${cx(276)} ${cy}`, { delay: .1, dur: .8, r: 6, cls: "p" }) + FX.tok(`M${cx(140)} ${cy} C ${cx(140)} 100 ${cx(276)} 100 ${cx(276)} ${cy}`, { delay: .2, dur: .7, r: 6, cls: "p" });
        }
        return [{ title: "Rows and columns", html: FX.svg(400, 120, s, 400) }];
      };
      R.add("decl", [1, 2, 3], "Two tables of 2 rows and 3 columns", "Each element has two indexes: <code>a[row][column]</code>, both starting at 0. <code>sum</code> is declared but still empty.", view(-1, -1));
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
        S[i][j] = A[i][j] + B[i][j];
        R.add("add", 6, `i = ${i}, j = ${j}: sum[${i}][${j}] = ${A[i][j]} + ${B[i][j]} = ${S[i][j]}`, j === 0 ? `The outer loop picks row ${i}; the inner loop now runs through all 3 columns of that row.` : "The inner loop moves to the next column; the outer loop waits.", view(i, j, true));
      }
      R.add("done", 7, "Every element was added", "The inner loop ran completely (3 times) for each turn of the outer loop (2 times): 6 additions. Addition only works when both arrays have the same number of rows and columns.", view(1, 2), String(S[1][2]));
      return R.steps;
    }
  });
})();
