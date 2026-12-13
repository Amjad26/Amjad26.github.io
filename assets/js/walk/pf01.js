/* PF Lab 01: the parts of a first C++ program, and how text reaches the console */
(function () {
  const { recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "parts", label: "The parts" }, { id: "run", label: "Running it" }, { id: "lines", label: "New lines" }],
    legend: [["on", "Line being explained"]],
    fields: [{ id: "msg", label: "Text to print", value: "Simple C++ Program!", width: "14rem" }],
    tip: "Change the text and the walkthrough prints it instead.",
    build(v) {
      const msg = (v.msg || "").replace(/["\\]/g, "");
      if (!msg) throw new Error("Type some text to print.");
      const code = ["// my first program in C++", "#include <iostream>", "using namespace std;", "", "int main()", "{", `    cout << "${msg}";`, "    cout << endl << \"Bye\" << endl;", "    return 0;", "}"];
      const R = recorder(code);
      const what = (chip, text) => [{ title: "What this line is", html: `<span class="pf-chip">${chip}</span><p class="pf-note">${text}</p>` }];
      // cout pipe: text travels from the program into the console window
      const pipe = (txt, label = "cout") => [{ title: "Output stream", html: FX.svg(330, 92, `<rect x="6" y="26" width="86" height="40" rx="9" class="node"/><text x="49" y="46" class="fx-bt">${label}</text><path d="M92 46H210" class="wire2"/>` +
        FX.tok("M92 46H214", { delay: .1, dur: .9, r: 8, cls: "p", label: txt.length > 14 ? txt.slice(0, 12) + "…" : txt }) +
        `<rect x="214" y="10" width="110" height="72" rx="8" style="fill:#0f1c22"/><text x="269" y="46" class="fx-bt" style="fill:#7fe0cf">console</text>`, 330) }];
      R.add("parts", 1, "Line 1 is a comment", "Anything after <code>//</code> is a note for people reading the code. The compiler ignores it.", what("Comment", "Explains what the program does; it does not run."));
      R.add("parts", 2, "Line 2 is a preprocessor directive", "Lines starting with <code>#</code> are handled before compiling. <code>#include &lt;iostream&gt;</code> brings in the input/output stream library, which provides <code>cout</code> and <code>cin</code>.", what("Preprocessor directive", "No semicolon at the end."));
      R.add("parts", 3, "using namespace std;", "<code>cout</code> and <code>endl</code> live in the <b>std</b> namespace. This line lets us write <code>cout</code> instead of <code>std::cout</code>.", what("Namespace", "Without it: std::cout and std::endl."));
      R.add("parts", 5, "int main() is where the program starts", "Every C++ program has exactly one <code>main</code> function. Execution always begins here, wherever it is in the file.", what("Main function", "int means it gives back a whole number when it ends."));
      R.add("parts", [6, 10], "The braces { } hold the body", "<code>{</code> opens the body of main and <code>}</code> closes it. Everything between them runs when main is called.", what("Delimiters", "Every function body is enclosed in braces."));
      R.add("run", 7, "cout sends the text to the screen", "The insertion operator <code>&lt;&lt;</code> puts the text in quotes into <code>cout</code>, the standard output (the console). The statement ends with a semicolon, the <b>statement terminator</b>.", pipe(msg), msg);
      R.add("lines", 8, "endl starts a new line", "<code>endl</code> moves the cursor to the start of the next line; <code>\\n</code> inside the quotes does the same. Without it, the next output continues on the same line.", pipe("endl, Bye, endl", "cout"), "\nBye\n");
      R.add("lines", 9, "return 0; ends the program normally", "0 tells the operating system the program finished without errors. In <code>main</code> you may leave it out: the compiler adds it.", what("Return statement", "A non-zero value would mean something went wrong."));
      R.add("lines", 10, "Compile & Run in Dev C++", "Press <b>F11</b> (Compile &amp; Run). Dev C++ asks you to save the file first, compiles it and opens the console window with this output.", [{ title: "Keyboard shortcuts", html: `<p class="pf-note"><b>Ctrl+N</b> new file · <b>F9</b> compile · <b>F10</b> run · <b>F11</b> compile &amp; run · <b>Ctrl+W</b> close file</p>` }]);
      return R.steps;
    }
  });
})();
