/* OOP Lab 13: file positions with seekg and tellg */
(function () {
  const { recorder } = Trace;
  const { cell } = StepLab;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "open", label: "Open" }, { id: "size", label: "Find the size" }, { id: "half", label: "Read the second half" }, { id: "rev", label: "Read backwards" }],
    legend: [["on", "Read position"], ["p", "Characters read"]],
    fields: [{ id: "text", label: "File content (up to 24 characters)", value: "OOP\nfile lab\n", width: "14rem" }],
    build(v) {
      const text = String(v.text).replace(/\\n/g, "\n").slice(0, 24);
      if (text.length < 4) throw new Error("Type at least 4 characters.");
      const code = ["ifstream file(\"sample.txt\");", "file.seekg(0, ios::end);", "long size = file.tellg();", "file.seekg(size / 2, ios::beg);", "string rest((istreambuf_iterator<char>(file)), {});", "cout << rest;", "for (long i = size - 1; i >= 0; i--) {", "    file.clear();  file.seekg(i);", "    cout << (char)file.get();", "}"];
      const R = recorder(code);
      const show = c => c === "\n" ? "↵" : c === " " ? "␣" : c;
      const bytes = (pos, read = []) => `<div class="v-row" style="flex-wrap:wrap;gap:.25rem">${[...text].map((c, i) => cell(show(c), "sm " + (read.includes(i) ? "p " : "") + (i === pos ? "on" : ""), i)).join("")}${cell("EOF", "sm wide " + (pos === text.length ? "on" : "dim"), text.length)}</div>`;
      const P = (pos, read, extra = "") => [{ title: `sample.txt, ${text.length} bytes`, html: bytes(pos, read) + extra }];
      const n = text.length, mid = Math.floor(n / 2);
      R.add("open", 1, "Open the file: the read position starts at 0", "Every open file keeps a position: the byte that the next read will take.", P(0, []));
      R.add("size", 2, "seekg(0, ios::end) jumps to the end", "seekg moves the read (get) position. ios::end counts from the end of the file.", P(n, []));
      R.add("size", 3, `tellg() = ${n}: the file size`, "tellg tells you the current position. At the end, that is the number of bytes in the file.", P(n, []));
      R.add("half", 4, `seekg(${n} / 2) moves to byte ${mid}`, "ios::beg counts from the start. Integer division gives the middle. This is how Lab 13 Task 2 skips the first half.", P(mid, []));
      const restIdx = [...Array(n - mid).keys()].map(i => mid + i);
      R.add("half", [5, 6], "Read from there to the end", "Reading moves the position forward until it reaches the end of the file.", P(n, restIdx), text.slice(mid));
      let read = [];
      for (let i = n - 1; i >= 0; i--) {
        read = read.concat([i]);
        if (i === n - 1 || i === 0 || i === mid)
          R.add("rev", [7, 8, 9], i === n - 1 ? `Read backwards: seekg(${i}), then get()` : `seekg(${i}): character ${i}`, i === n - 1 ? "Lab 13 Task 4 reads the diary from the last character to the first. clear() resets the end-of-file flag before each seek." : i === 0 ? "The loop reaches byte 0 and the whole file has been shown in reverse." : "Each step jumps one byte earlier and reads one character.", P(i, read), [...text.slice(i)].reverse().join("").slice(0, i === n - 1 ? 1 : undefined).replace(/^[\s\S]*/, m => i === n - 1 ? m : ""));
      }
      // fix the console: show the whole reversed text at the end
      R.steps[R.steps.length - 1].view = R.steps[R.steps.length - 1].view.replace(/<div class="tr-con">[\s\S]*?<\/div><\/div><\/div><\/div>$/, `<div class="tr-con">${StepLab.esc(text.slice(mid))}<span class="new">${StepLab.esc([...text].reverse().join(""))}</span></div></div></div></div>`);
      return R.steps;
    }
  });
})();
