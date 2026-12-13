/* PF Lab 10: writing numbers to a file with ofstream and reading them back with ifstream */
(function () {
  const { recorder } = Trace, { vars } = PF;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "write", label: "Write" }, { id: "read", label: "Read back" }],
    legend: [["on", "Line running now"], ["p", "Data in the file"]],
    fields: [{ id: "nums", label: "Three integers", value: "5 12 7", width: "10rem" }],
    build(v) {
      const N = v.nums.trim().split(/[\s,]+/).map(Number);
      if (N.length !== 3 || N.some(x => !Number.isInteger(x) || Math.abs(x) > 99999)) throw new Error("Type exactly three whole numbers.");
      const code = ["int num, value;", "ofstream file(\"Integers.txt\");", "for (int i = 0; i < 3; i++)", "{", "    cin >> num;", "    file << num << endl;", "}", "file.close();", "ifstream readfile(\"Integers.txt\");", "while (readfile >> value)", "    cout << value << endl;", "readfile.close();"];
      const R = recorder(code);
      // program, stream and the file document; lines appear in the file as they are written
      const doc = (lines, { open = true, mode = "write", fresh = -1, read = -1 } = {}) => {
        let s = `<rect x="6" y="40" width="96" height="56" rx="10" class="node"/><text x="54" y="62" class="fx-bt">program</text><text x="54" y="80" class="fx-bt" style="fill:var(--key)">${mode === "write" ? "ofstream" : "ifstream"}</text>`;
        s += `<path d="M102 68H210" class="${open ? "wire2" : "tap"}"/><text x="156" y="58" class="fx-bt">${open ? (mode === "write" ? "file << num" : "readfile >> value") : "closed"}</text>`;
        s += `<path d="M214 10h86l24 24v124H214Z" class="fx-doc"/><text x="269" y="172" class="fx-ip">Integers.txt</text>`;
        lines.forEach((l, i) => { const t = `<text x="226" y="${40 + i * 22}" class="fx-bv p" style="text-anchor:start">${l}</text>`; s += i === fresh ? FX.inSvg(t, .8) : t; });
        if (fresh >= 0) s += FX.tok("M102 68H226", { delay: .05, dur: .8, r: 8, cls: "p", label: String(lines[fresh]) });
        if (read >= 0) s += FX.tok(`M240 ${36 + read * 22} L150 68 L102 68`, { delay: .05, dur: .8, r: 8, cls: "p", label: String(lines[read]) });
        return [{ title: "Program → file", html: FX.svg(330, 180, s, 330) }];
      };
      R.add("write", 2, "Open Integers.txt for writing", "<code>ofstream</code> creates the file (or empties an existing one) and connects it to a stream object called <code>file</code>. Include <code>&lt;fstream&gt;</code> to use it.", doc([]));
      const L = [];
      N.forEach((n, i) => {
        R.add("write", 5, `The user types ${n}`, "cin reads one number from the keyboard into num.", doc(L).concat([{ title: "Variables", html: vars([["i", i, "int"], ["num", n, "int", 1]]) }]), `${n}\n`);
        L.push(n);
        R.add("write", 6, `file << num writes ${n} to the file`, "<code>&lt;&lt;</code> works on a file stream exactly as on cout, but the text goes into the file on disk. <code>endl</code> puts each number on its own line.", doc(L, { fresh: i }));
      });
      R.add("write", 8, "file.close() saves and releases the file", "The data is now stored permanently: it survives after the program ends, unlike variables.", doc(L, { open: false }));
      R.add("read", 9, "Open the same file for reading", "<code>ifstream</code> opens an existing file for input. Always check that it opened: <code>if (!readfile)</code>.", doc(L, { mode: "read" }));
      L.forEach((n, i) => R.add("read", [10, 11], `readfile >> value reads ${n}`, i === 0 ? "<code>&gt;&gt;</code> reads the next number from the file, like cin from the keyboard. The while loop keeps going while a read succeeds." : "The next line of the file.", doc(L, { mode: "read", read: i }), `${n}\n`));
      R.add("read", 10, "The next read fails: end of file", "There is nothing left, so <code>readfile &gt;&gt; value</code> is false and the loop stops. Then <code>close()</code>. To add to a file instead of replacing it, open it with <code>ios::app</code>.", doc(L, { mode: "read", open: false }));
      return R.steps;
    }
  });
})();
