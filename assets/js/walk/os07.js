/* OS Lab 07: what the shell does when you type a command */
(function () {
  const { term, note } = OS;
  const CMDS = { "ls -l": ["/usr/bin/ls", "program file"], "date": ["/usr/bin/date", "program file"], "cd /tmp": [null, "built into bash"], "grep Sara marks.txt": ["/usr/bin/grep", "program file"] };
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "read", label: "Read and parse" }, { id: "find", label: "Find the program" }, { id: "run", label: "fork, exec, wait" }],
    legend: [],
    fields: [{ id: "c", label: "Command", value: "ls -l", type: "select", options: Object.keys(CMDS) }],
    build(v) {
      const [path, kind] = CMDS[v.c], words = v.c.split(" "), S = [];
      S.push({ stage: "read", title: "read(): bash reads your line", text: "The shell waits in a read() system call on standard input until you press Enter.", view: term([[`me@vm:~$ ${v.c}`, "p"]]) });
      S.push({ stage: "read", title: `Split into ${words.length} words`, text: "The first word is the command; the rest become its arguments (argv). Wildcards and $variables are expanded now.", view: note(words.map((w, i) => `argv[${i}] = <code>${w}</code>`).join("<br>")) });
      if (!path) { S.push({ stage: "find", title: "cd is a shell built-in", text: "Changing directory must happen inside the shell itself, so bash runs cd without creating a process: it calls the chdir() system call.", view: note("<code>chdir(\"/tmp\")</code> — no fork, no exec", "ok") }); return S; }
      S.push({ stage: "find", title: `Search $PATH: ${path}`, text: "bash tries each directory in $PATH (/usr/local/bin, /usr/bin, /bin, …) until it finds a program file with that name.", view: note(`$PATH = /usr/local/sbin:/usr/local/bin:/usr/sbin:<b>/usr/bin</b>:/sbin:/bin<br>found <code>${path}</code>`) });
      S.push({ stage: "run", title: "fork(): the shell copies itself", text: "A child shell process is created.", view: note("bash (PID 2215) → fork() → bash (PID 2301)") });
      S.push({ stage: "run", title: `execve(): the child becomes ${words[0]}`, text: "The child replaces its program with the command, passing argv and the environment.", view: note(`execve("${path}", [${words.map(w => `"${w}"`).join(", ")}], environ)`) });
      S.push({ stage: "run", title: "wait(): the shell waits, then prints the prompt", text: "When the command exits, wait() returns in the shell, $? holds the exit status, and a new prompt appears.", view: term([[`me@vm:~$ ${v.c}`, "p"], v.c.startsWith("ls") ? "total 4\n-rw-r--r-- 1 me me 36 Dec 13 23:10 marks.txt" : v.c === "date" ? "Sun Dec 13 23:10:42 PKT 2026" : "Sara 91", ["me@vm:~$ echo $?", "p"], "0"]) });
      return S;
    }
  });
})();
