/* DSA Lab 05: bubble, selection and insertion sort on bars, one comparison at a time */
(function () {
  const { bars } = DS;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "start", label: "Start" }, { id: "sort", label: "Sorting" }, { id: "done", label: "Sorted" }],
    legend: [["k", "Being compared"], ["c", "Just moved"], ["on", "In final place"]],
    fields: [{ id: "alg", label: "Algorithm", value: "Bubble sort", type: "select", options: ["Bubble sort", "Selection sort", "Insertion sort"] }, { id: "a", label: "Numbers (4 to 8)", value: "27 49 35 37 15 75", width: "14rem" }],
    build(v) {
      const a = v.a.trim().split(/[\s,]+/).map(Number);
      if (a.length < 4 || a.length > 8 || a.some(x => !Number.isInteger(x) || x < 1 || x > 999)) throw new Error("Type 4 to 8 whole numbers from 1 to 999.");
      const n = a.length, S = [];
      let comps = 0, moves = 0;
      const push = (title, text, opts) => S.push({ stage: "sort", title, text: text + ` <span class="pf-note">(${comps} comparisons, ${moves} moves so far)</span>`, view: bars(a.slice(), opts) });
      S.push({ stage: "start", title: `${v.alg} on ${n} numbers`, text: v.alg === "Bubble sort" ? "Compare neighbours and swap them if they are out of order. Each pass carries the largest remaining number to the end." : v.alg === "Selection sort" ? "Find the smallest remaining number and swap it into the next position." : "Take the next number and slide it left until it sits after a smaller one: the left part is always sorted.", view: bars(a) });
      if (v.alg === "Bubble sort") {
        for (let p = 0; p < n - 1; p++) {
          let exch = 0;
          for (let i = 0; i < n - p - 1; i++) {
            comps++;
            const done = j => j >= n - p;
            if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; exch++; moves++; push(`Pass ${p + 1}: ${a[i + 1]} > ${a[i]}, swap`, "Out of order, so they change places.", { cmp: [i, i + 1], swapped: true, done }); }
            else push(`Pass ${p + 1}: compare a[${i}] = ${a[i]} and a[${i + 1}] = ${a[i + 1]}`, "Already in order.", { cmp: [i, i + 1], done });
          }
          if (exch === 0) { push(`Pass ${p + 1} made no swaps`, "The array is sorted, so bubble sort stops early.", { done: () => true }); break; }
        }
      } else if (v.alg === "Selection sort") {
        for (let p = 0; p < n - 1; p++) {
          let min = p;
          for (let i = p + 1; i < n; i++) { comps++; const was = min; if (a[i] < a[min]) min = i; push(`Pass ${p + 1}: is ${a[i]} < ${a[was]}?`, a[i] < a[was] ? `Yes: the smallest so far is now ${a[i]} at index ${i}.` : `No: the smallest is still ${a[min]}.`, { cmp: [i, min], done: j => j < p, mark: { [min]: "k" } }); }
          if (min !== p) { [a[min], a[p]] = [a[p], a[min]]; moves++; push(`Swap ${a[p]} into position ${p}`, `The ${p + 1}${["st", "nd", "rd"][p] || "th"} smallest number is now in place.`, { cmp: [p, min], swapped: true, done: j => j < p }); }
          else push(`${a[p]} is already in position ${p}`, "No swap needed.", { done: j => j <= p });
        }
      } else {
        for (let j = 1; j < n; j++) {
          const item = a[j]; let i = j - 1;
          push(`Insert ${item}`, `a[0..${j - 1}] is sorted. Take a[${j}] = ${item} out and find its place.`, { mark: { [j]: "k" }, done: k => k < j });
          while (i >= 0) {
            comps++;
            if (a[i] > item) { a[i + 1] = a[i]; a[i] = item; moves++; push(`${a[i + 1]} > ${item}: shift ${a[i + 1]} right`, "The bigger number moves one place right.", { cmp: [i, i + 1], swapped: true, done: k => k <= j && k !== i }); i--; }
            else { push(`${a[i]} ≤ ${item}: stop`, `${item} stays at index ${i + 1}.`, { mark: { [i + 1]: "k" }, done: k => k <= j && k !== i + 1 }); break; }
          }
        }
      }
      S.push({ stage: "done", title: "Sorted", text: `${comps} comparisons and ${moves} ${v.alg === "Insertion sort" ? "shifts" : "swaps"}. All three are O(n²) in the worst case; try the same numbers with each algorithm, or numbers already in order.`, view: bars(a, { done: () => true }) });
      return S;
    }
  });
})();
