/* DSA Lab 01: from source file to running program, and how PATH lets the shell find javac */
(function () {
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "path", label: "Find javac" }, { id: "compile", label: "Compile" }, { id: "run", label: "Run" }],
    legend: [["on", "Current step"], ["p", "File created"]],
    fields: [{ id: "cls", label: "Class name", value: "HelloWorld", width: "10rem" }, { id: "jdk", label: "JDK folder in PATH?", value: "yes", type: "select", options: ["yes", "no"] }],
    tip: "Choose “no” to see what happens when PATH is not set.",
    build(v) {
      const cls = (v.cls || "").trim();
      if (!/^[A-Za-z_]\w*$/.test(cls)) throw new Error("A class name starts with a letter and has only letters, digits and _.");
      const inPath = v.jdk === "yes", S = [];
      const dirs = ["C:\\Windows\\system32", "C:\\Windows", inPath ? "C:\\Program Files\\Java\\jdk-21\\bin" : "C:\\Python312"];
      const pathView = (k, found) => {
        let s = `<text x="10" y="18" class="fx-bt" style="text-anchor:start">PATH = folders searched in order</text>`;
        dirs.forEach((d, i) => {
          const y = 34 + i * 40, on = i === k, hit = found && i === k;
          s += `<g class="fx-box ${hit ? "p on fx-flash" : on ? "k on" : i < k ? "dim" : ""}"><rect x="10" y="${y}" width="300" height="30" rx="7"/><text x="160" y="${y + 15}" class="fx-bt">${d}</text></g>`;
          if (on) s += FX.inSvg(`<text x="324" y="${y + 15}" class="fx-bt" style="text-anchor:start;fill:var(${hit ? "--plain" : "--paper-dim"})">${hit ? "javac.exe found ✓" : "no javac here"}</text>`, .3);
        });
        return FX.svg(470, 160, s, 470);
      };
      const term = (lines) => `<pre class="v-out" style="max-width:34rem;margin:.6rem auto 0">${lines.map(StepLab.esc).join("\n")}</pre>`;
      S.push({ stage: "path", title: `You type javac ${cls}.java`, text: "The shell does not know where javac is. It looks through the folders listed in the <b>PATH</b> environment variable, one after another.", view: pathView(-1) + term([`C:\\work> javac ${cls}.java`]) });
      for (let k = 0; k < dirs.length; k++) {
        const found = inPath && k === 2;
        S.push({ stage: "path", title: found ? "Found in the JDK's bin folder" : `Not in ${dirs[k]}`, text: found ? "Adding <code>%JAVA_HOME%\\bin</code> to PATH is what makes this work from any folder." : k < 2 ? "Next folder." : "That was the last folder in PATH.", view: pathView(k, found) });
        if (found) break;
      }
      if (!inPath) {
        S.push({ stage: "path", title: "'javac' is not recognized", text: "Without the JDK's bin folder in PATH, the shell gives up with this error. Fix it by setting JAVA_HOME and adding <code>%JAVA_HOME%\\bin</code> to PATH, then open a new terminal.", view: pathView(2, false) + term([`C:\\work> javac ${cls}.java`, "'javac' is not recognized as an internal or external command,", "operable program or batch file."]) });
        return S;
      }
      const pipe = (stage) => {
        const files = [[`${cls}.java`, "source", 10], ["javac", "compiler", 175], [`${cls}.class`, "bytecode", 340]];
        let s = "";
        files.forEach(([t, sub, x], i) => {
          const show = stage >= i * 1;
          const cls2 = i === 1 ? "k" : i === 2 ? "p" : "";
          const g = `<g class="fx-box ${cls2} ${stage === i ? "on" : ""}"><rect x="${x}" y="30" width="130" height="50" rx="9"/><text x="${x + 65}" y="49" class="fx-bt">${t}</text><text x="${x + 65}" y="66" class="fx-ip">${sub}</text></g>`;
          if (show) s += i === stage && i === 2 ? FX.inSvg(g, .8) : g;
        });
        if (stage >= 1) s += `<path d="M140 55H175" class="wire"/>`;
        if (stage >= 2) s += `<path d="M305 55H340" class="wire"/>` + FX.tok("M140 55H175M305 55H340", { delay: .05, dur: .8, r: 7, cls: "p" });
        if (stage >= 3) s += `<g class="fx-box on"><rect x="175" y="110" width="130" height="44" rx="9"/><text x="240" y="132" class="fx-bt">JVM</text></g><path d="M405 80 V132 H305" class="wire"/>` + FX.tok("M405 80 V132 H305", { delay: .1, dur: .7, r: 7, cls: "k" });
        return FX.svg(480, stage >= 3 ? 170 : 96, s, 480);
      };
      S.push({ stage: "compile", title: `${cls}.java holds the source`, text: `The file name must match the public class: class <code>${cls}</code> goes in <code>${cls}.java</code>.`, view: pipe(0) });
      S.push({ stage: "compile", title: "javac checks and translates it", text: "The compiler reports any syntax errors. If there are none, it writes <b>bytecode</b>: instructions for the Java Virtual Machine, not for one particular processor.", view: pipe(1) + term([`C:\\work> javac ${cls}.java`]) });
      S.push({ stage: "compile", title: `${cls}.class appears`, text: "This file runs on any computer that has a JVM: “write once, run anywhere”.", view: pipe(2) + term([`C:\\work> javac ${cls}.java`, `C:\\work> dir /b`, `${cls}.class`, `${cls}.java`]) });
      S.push({ stage: "run", title: `java ${cls} runs it on the JVM`, text: "Give the class name, not the file name: no <code>.class</code> at the end. The JVM loads the class and calls its <code>main</code> method.", view: pipe(3) + term([`C:\\work> java ${cls}`, "Hello World!"]) });
      return S;
    }
  });
})();
