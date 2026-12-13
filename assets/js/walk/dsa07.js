/* DSA Lab 07: matrix multiplication, one row-times-column dot product at a time */
(function () {
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "shape", label: "Shapes" }, { id: "mult", label: "Multiply" }, { id: "done", label: "Result" }],
    legend: [["p", "Row of A"], ["k", "Column of B"], ["c", "Result entry"]],
    build() {
      const A = [[2, 3, 4], [4, 5, 6]], B = [[5, 4], [4, 3], [3, 2]], m = 2, n = 3, p = 2;
      const Cm = [[null, null], [null, null]], S = [];
      const CW = 38, CH = 32;
      const mat = (M, x0, y0, name, hi) => { let s = `<text x="${x0 + M[0].length * CW / 2}" y="${y0 - 8}" class="fx-bt">${name}</text>`; M.forEach((row, r) => row.forEach((val, c) => { const h = hi(r, c); s += `<g class="fx-box ${h}"><rect x="${x0 + c * CW}" y="${y0 + r * CH}" width="${CW - 4}" height="${CH - 4}" rx="5"/><text x="${x0 + c * CW + (CW - 4) / 2}" y="${y0 + r * CH + (CH - 4) / 2}" class="fx-bv">${val === null ? "" : val}</text></g>`; })); return s; };
      const view = (i, j, k, fresh) => {
        let s = mat(A, 10, 40, "A (2 × 3)", (r, c) => r === i ? (c === k ? "p on" : "p") : "") + `<text x="134" y="74" class="fx-bt" style="font-size:16px">×</text>`;
        s += mat(B, 150, 24, "B (3 × 2)", (r, c) => c === j ? (r === k ? "k on" : "k") : "") + `<text x="240" y="74" class="fx-bt" style="font-size:16px">=</text>`;
        s += mat(Cm, 262, 40, "C (2 × 2)", (r, c) => r === i && c === j ? "c on" + (fresh ? " fx-flash" : "") : Cm[r][c] !== null ? "c" : "");
        return FX.svg(350, 130, s, 420);
      };
      S.push({ stage: "shape", title: "2 × 3 times 3 × 2 gives 2 × 2", text: "A has 3 columns and B has 3 rows, so they can be multiplied. The result has A's rows and B's columns.", view: view(-1, -1, -1) });
      for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) {
        let sum = 0; const parts = [];
        for (let k = 0; k < n; k++) {
          sum += A[i][k] * B[k][j]; parts.push(`${A[i][k]}·${B[k][j]}`);
          Cm[i][j] = k === n - 1 ? sum : null;
          S.push({ stage: "mult", title: `c[${i}][${j}] += a[${i}][${k}] × b[${k}][${j}] = ${A[i][k]} × ${B[k][j]}`, text: `Running sum: ${parts.join(" + ")} = <b>${sum}</b>.${k === n - 1 ? ` So c[${i}][${j}] = ${sum}.` : ""}`, view: view(i, j, k, k === n - 1) });
        }
      }
      S.push({ stage: "done", title: "C = A × B", text: `Each of the ${m * p} entries needed ${n} multiplications: ${m}·${p}·${n} = ${m * p * n} in all. Three nested loops: i over rows, j over columns, k along the dot product.`, view: view(-1, -1, -1) });
      return S;
    }
  });
})();
