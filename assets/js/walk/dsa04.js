/* DSA Lab 04: mapping a 2D array into memory (row or column major), then a binary search */
(function () {
  const { cells } = DS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "map", label: "Lay out in memory" }, { id: "addr", label: "Address formula" }, { id: "bs", label: "Binary search" }],
    legend: [["on", "Element being placed / checked"], ["p", "Found / in range"]],
    fields: [{ id: "ord", label: "Order", value: "row major", type: "select", options: ["row major", "column major"] }, { id: "i", label: "Row i", value: "1", type: "number", width: "5rem" }, { id: "j", label: "Column j", value: "2", type: "number", width: "5rem" }, { id: "key", label: "Search key", value: "47", type: "number", width: "6rem" }],
    build(v) {
      const R = 3, C = 4, base = 100, rowM = v.ord === "row major", I = parseInt(v.i, 10), J = parseInt(v.j, 10), key = parseInt(v.key, 10);
      if (!(I >= 0 && I < R && J >= 0 && J < C)) throw new Error("Row must be 0 to 2 and column 0 to 3 for this 3 × 4 array.");
      if (!Number.isInteger(key)) throw new Error("Type a whole number to search for.");
      const A = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => 10 * r + c + 11));
      const order = []; if (rowM) { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) order.push([r, c]); } else { for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) order.push([r, c]); }
      const S = [];
      const grid = (hi) => { let s = ""; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const h = hi(r, c); s += `<g class="fx-box ${h}"><rect x="${40 + c * 46}" y="${22 + r * 38}" width="40" height="32" rx="6"/><text x="${60 + c * 46}" y="${38 + r * 38}" class="fx-bv">${A[r][c]}</text></g>`; } for (let c = 0; c < C; c++) s += `<text x="${60 + c * 46}" y="14" class="fx-ip">${c}</text>`; for (let r = 0; r < R; r++) s += `<text x="24" y="${38 + r * 38}" class="fx-ip">${r}</text>`; return FX.svg(240, 140, s, 240); };
      const ram = (k, target) => cells(order.map(([r, c], m) => m <= k ? A[r][c] : null), { addr: m => base + m, hi: Object.fromEntries(order.map((p, m) => [m, m === k ? "on k" : target === m ? "p on" : ""])), w: 42 });
      const step = Math.max(1, Math.floor(order.length / 4));
      for (let k = 0; k < order.length; k += (k === 0 ? 1 : step)) {
        const [r, c] = order[k];
        S.push({ stage: "map", title: `${rowM ? "Row major" : "Column major"}: a[${r}][${c}] goes to address ${base + k}`, text: k === 0 ? `Memory is one long row of blocks. ${rowM ? "Row major stores the whole of row 0, then row 1, …" : "Column major stores the whole of column 0, then column 1, …"} The array starts at base address ${base}.` : `Element ${k + 1} of 12.`, view: `<div class="v-center" style="width:100%">${grid((rr, cc) => rr === r && cc === c ? "on k" : order.findIndex(p => p[0] === rr && p[1] === cc) < k ? "p" : "")}${ram(k)}</div>` });
      }
      const off = rowM ? I * C + J : J * R + I;
      S.push({ stage: "addr", title: `Address of a[${I}][${J}] = ${base} + ${rowM ? `(${I} × ${C} + ${J})` : `(${J} × ${R} + ${I})`} = ${base + off}`, text: rowM ? `Row major: skip ${I} full rows of ${C} elements, then ${J} more. Address = base + (i × columns + j).` : `Column major: skip ${J} full columns of ${R} elements, then ${I} more. Address = base + (j × rows + i).`, view: `<div class="v-center" style="width:100%">${grid((r, c) => r === I && c === J ? "p on" : "")}${ram(order.length - 1, off)}</div>` });
      const arr = [5, 12, 21, 34, 47, 60, 89];
      let lo = 0, hi = arr.length - 1, found = -1;
      const bsView = (lo, mid, hi, fd) => cells(arr, { hi: Object.fromEntries(arr.map((_, x) => [x, x === fd ? "p on" : x === mid ? "on k" : x < lo || x > hi ? "dim" : ""])), ptr: [["low", lo, "p"], ["mid", mid, "k"], ["high", hi, "c"]] });
      S.push({ stage: "bs", title: `Binary search for ${key} in a sorted array`, text: "Binary search only works when the array is sorted. low and high mark the part that could still hold the key.", view: bsView(lo, -1, hi) });
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (arr[mid] === key) { found = mid; S.push({ stage: "bs", title: `arr[${mid}] = ${arr[mid]}: found at index ${mid}`, text: `Only ${S.filter(s => s.stage === "bs").length} comparisons. Linear search could need all ${arr.length}.`, view: bsView(lo, mid, hi, mid) }); break; }
        const left = key < arr[mid];
        S.push({ stage: "bs", title: `mid = (${lo} + ${hi}) / 2 = ${mid}: ${key} ${left ? "<" : ">"} ${arr[mid]}`, text: left ? "The key can only be in the left half, so high = mid − 1." : "The key can only be in the right half, so low = mid + 1.", view: bsView(lo, mid, hi) });
        if (left) hi = mid - 1; else lo = mid + 1;
      }
      if (found < 0) S.push({ stage: "bs", title: `low > high: ${key} is not in the array`, text: "The range is empty. Each comparison halved it, so binary search takes at most about log₂ n + 1 comparisons.", view: bsView(lo, -1, hi) });
      return S;
    }
  });
})();
