/* OS Lab 04: file reads the first bytes of a file, not its name */
(function () {
  const { tbl, term, note } = OS;
  const F = { "hi": ["7f 45 4c 46 02 01 01 00", "\\x7fELF", "ELF 64-bit LSB executable, x86-64"], "logo.png": ["89 50 4e 47 0d 0a 1a 0a", "\\x89PNG", "PNG image data, 4 x 4"],
    "notes.tar.gz": ["1f 8b 08 00 2c 47 5c 69", "1f 8b", "gzip compressed data"], "hello.sh": ["23 21 2f 62 69 6e 2f 62", "#!/bin/bash", "Bourne-Again shell script, ASCII text executable"],
    "page.html": ["3c 21 44 4f 43 54 59 50", "<!DOCTYPE html", "HTML document, ASCII text"], "photo.txt (really a PNG)": ["89 50 4e 47 0d 0a 1a 0a", "\\x89PNG", "PNG image data (the .txt name is ignored)"] };
  const SIG = [["\\x7fELF", "program or library"], ["\\x89PNG", "PNG image"], ["1f 8b", "gzip archive"], ["PK", "zip archive"], ["#!", "script"], ["<!DOCTYPE html", "HTML"], ["printable text", "ASCII text"]];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "read", label: "Read the bytes" }, { id: "match", label: "Match a signature" }, { id: "out", label: "Answer" }],
    legend: [["p", "Match"]],
    fields: [{ id: "f", label: "File", value: "photo.txt (really a PNG)", type: "select", options: Object.keys(F) }],
    build(v) {
      const [hex, sig, desc] = F[v.f], nm = v.f.split(" ")[0];
      return [
        { stage: "read", title: `The first bytes of ${nm}`, text: "file opens the file and reads its first bytes, shown here in hexadecimal.", view: note(`<code style="font-size:1.05rem">${hex} …</code>`) },
        { stage: "match", title: `They start with ${sig}`, text: "It compares them with a table of known signatures (“magic numbers”).", view: tbl(["Signature", "Means"], SIG, { row: i => SIG[i][0] === sig || (sig.startsWith("#!") && SIG[i][0] === "#!") ? "keep" : "" }) },
        { stage: "out", title: desc, text: "The extension plays no part, which is why a renamed file is still recognised.", view: term([[`me@vm:~$ file ${nm}`, "p"], `${nm}: ${desc.replace(/ \(.*\)/, "")}`]) }];
    }
  });
})();
