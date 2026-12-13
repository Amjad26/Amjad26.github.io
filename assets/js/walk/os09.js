/* OS Lab 09: contiguous, linked and indexed allocation of disk blocks */
(function () {
  const { note } = OS;
  const TAKEN = [1, 2, 5, 9, 10, 15];
  function disk(owner, extra = {}) {
    let s = "";
    for (let b = 0; b < 20; b++) { const x = 10 + (b % 10) * 54, y = 10 + Math.floor(b / 10) * 62, o = owner[b];
      s += `<g class="fx-box ${o === "#" ? "dim" : o === "I" ? "k" : o ? "p" : ""} ${extra.on === b ? "on" : ""}"><rect x="${x}" y="${y}" width="46" height="46" rx="6"/><text x="${x + 23}" y="${y + 17}" class="osv-s">${b}</text><text x="${x + 23}" y="${y + 33}" class="osv-t osv-b">${o === "#" ? "used" : o || ""}</text></g>`; }
    (extra.links || []).forEach(([a, b2]) => { const ax = 33 + (a % 10) * 54, ay = 33 + Math.floor(a / 10) * 62, bx = 33 + (b2 % 10) * 54, by = 33 + Math.floor(b2 / 10) * 62; s += `<path d="M${ax} ${ay + 24} Q ${(ax + bx) / 2} ${Math.max(ay, by) + 46} ${bx} ${by + 24}" class="osv-l on"/>`; });
    return FX.svg(560, 140, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "disk", label: "The disk" }, { id: "alloc", label: "Allocate" }, { id: "dir", label: "Directory entry" }],
    legend: [["p", "File A"], ["k", "Index block"]],
    fields: [{ id: "m", label: "Method", value: "Linked", type: "select", options: ["Contiguous", "Linked", "Indexed"] }],
    build(v) {
      const own = {}; TAKEN.forEach(b => own[b] = "#"); const S = [];
      S.push({ stage: "disk", title: "A disk of 20 blocks", text: "Blocks 1, 2, 5, 9, 10 and 15 already belong to other files. File A needs 4 blocks.", view: disk(Object.assign({}, own)) });
      if (v.m === "Contiguous") {
        S.push({ stage: "alloc", title: "Look for 4 free blocks in a row", text: "0 is free but 1 is not; 3–4 are free but 5 is not; 6, 7, 8 are free but 9 is not; 11–14 are free.", view: disk(Object.assign({}, own), { on: 11 }) });
        [11, 12, 13, 14].forEach(b => own[b] = "A");
        S.push({ stage: "alloc", title: "A gets blocks 11 to 14", text: "Blocks 0, 3, 4, 6, 7 and 8 stay free, but they are holes too small for A: external fragmentation.", view: disk(Object.assign({}, own)) });
        S.push({ stage: "dir", title: "Directory: A, start 11, length 4", text: "Two numbers describe the whole file, and block k of A is simply 11 + k: fast direct access.", view: disk(own) + note("<b>A</b> → start <b>11</b>, length <b>4</b>", "ok") });
      } else if (v.m === "Linked") {
        const links = [], chain = [0, 3, 4, 6];
        chain.forEach((b, i) => { own[b] = "A"; if (i) links.push([chain[i - 1], b]); S.push({ stage: "alloc", title: `Take free block ${b}`, text: i ? `Block ${chain[i - 1]} now stores a pointer to ${b}.` : "Any free block will do: start with the first one.", view: disk(Object.assign({}, own), { on: b, links: links.slice() }) }); });
        S.push({ stage: "dir", title: "Directory: A, first 0, last 6", text: "No holes are wasted, but to reach A's last block you must follow every pointer from block 0.", view: disk(own, { links }) + note("<b>A</b> → first <b>0</b>, last <b>6</b>; chain 0 → 3 → 4 → 6 → null", "ok") });
      } else {
        own[6] = "I";
        S.push({ stage: "alloc", title: "Block 6 becomes A's index block", text: "It will hold the list of A's data blocks.", view: disk(Object.assign({}, own), { on: 6 }) });
        const data = [0, 3, 4, 7]; data.forEach(b => own[b] = "A");
        S.push({ stage: "alloc", title: "Data blocks 0, 3, 4, 7", text: "Scattered free blocks are used, and their numbers are written into the index block.", view: disk(Object.assign({}, own), { links: data.map(b => [6, b]) }) });
        S.push({ stage: "dir", title: "Directory: A, index block 6", text: "Block k of A is index[k]: direct access without fragmentation, at the cost of one extra block. UNIX i-nodes work like this.", view: disk(own) + note("<b>A</b> → index block <b>6</b> = [0, 3, 4, 7]", "ok") });
      }
      return S;
    }
  });
})();
