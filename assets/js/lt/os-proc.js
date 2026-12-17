/* os-proc.js: Operating Systems labs: fork() trees, process states, CPU scheduling, file allocation,
   signals and a race-condition stepper. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  function pad(s, n, right) { s = String(s); while (s.length < n) s = right ? s + " " : " " + s; return s; }
  LT.css("os-proc", [
    ".oz-tree text{font-size:11px} .oz-tree .lbl{fill:var(--paper-dim);font-size:9.5px}",
    ".oz-code{font-family:var(--mono);font-size:.8rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;white-space:pre;overflow-x:auto;margin:.3rem 0}",
    ".oz-code .cur{background:color-mix(in srgb,var(--accent) 24%,transparent)} .oz-code .blk{background:color-mix(in srgb,var(--rose) 22%,transparent)} .oz-code .dn{color:var(--paper-dim)}",
    ".oz-gantt{display:flex;min-width:100%;border:1px solid var(--line);border-radius:6px;overflow:hidden;font-family:var(--mono);font-size:.75rem;margin-top:.3rem}",
    ".oz-gantt span{display:flex;align-items:center;justify-content:center;height:2rem;border-right:1px solid var(--line);flex:0 0 auto;overflow:hidden;color:var(--ink);font-weight:700}",
    ".oz-gantt span.idle{background:transparent;color:var(--paper-dim);font-weight:400}",
    ".oz-gax{position:relative;height:1.1rem;font-family:var(--mono);font-size:.68rem;color:var(--paper-dim)} .oz-gax i{position:absolute;transform:translateX(-50%);font-style:normal}",
    ".oz-c0{background:var(--accent)} .oz-c1{background:var(--teal)} .oz-c2{background:var(--rose)} .oz-c3{background:var(--violet)} .oz-c4{background:color-mix(in srgb,var(--accent) 55%,var(--teal))} .oz-c5{background:color-mix(in srgb,var(--rose) 55%,var(--violet))} .oz-c6{background:var(--paper-dim)} .oz-c7{background:color-mix(in srgb,var(--teal) 50%,var(--violet))}",
    ".oz-disk{display:grid;grid-template-columns:repeat(auto-fill,minmax(2.6rem,1fr));gap:.25rem;margin:.4rem 0}",
    ".oz-disk span{border:1.5px solid var(--line);border-radius:6px;text-align:center;font-family:var(--mono);font-size:.8rem;padding:.2rem 0;min-height:2.3rem;transition:transform .25s,border-color .25s}",
    ".oz-disk span small{display:block;font-size:.62rem;color:var(--paper-dim)} .oz-disk span.used{color:var(--ink)} .oz-disk span.used small{color:var(--ink)} .oz-disk span.other{background:var(--line);color:var(--paper-dim)}",
    ".oz-disk span.hit{border-color:var(--paper);transform:translateY(-3px);box-shadow:0 0 0 2px var(--paper)} .oz-disk span.idx{outline:2px dashed var(--paper);outline-offset:-4px}",
    ".oz-thr{display:flex;flex-wrap:wrap;gap:.8rem} .oz-thr>div{flex:1 1 13rem;min-width:0}",
    ".oz-big{font-family:var(--mono);font-size:1.6rem;font-weight:700;color:var(--accent)}",
    ".oz-sig td select{max-width:7.5rem}",
    ".oz-dia{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center;margin:.4rem 0} .oz-dia span{border:1.5px solid var(--line);border-radius:7px;padding:.2rem .5rem;font-family:var(--mono);font-size:.78rem} .oz-dia span.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)} .oz-dia i{color:var(--paper-dim);font-style:normal}"
  ].join("\n"));

  /* =====================================================================
     fork() tree: replay every process of a small program
     ===================================================================== */
  var FORKP = {
    two: { name: "fork(); fork();", code: "int main(void) {\n    fork();\n    fork();\n    printf(\"hello\\n\");\n    return 0;\n}", run: function (k) { k.fork(); k.fork(); k.print("hello"); } },
    loop: { name: "for loop with n forks", n: 3, max: 5, code: "int main(void) {\n    for (int i = 0; i < N; i++)\n        fork();\n    printf(\"hello\\n\");\n    return 0;\n}", run: function (k, n) { for (var i = 0; i < n; i++) k.fork(); k.print("hello"); } },
    loopp: { name: "printf inside the loop", n: 2, max: 4, code: "int main(void) {\n    for (int i = 0; i < N; i++) {\n        fork();\n        printf(\"i = %d\\n\", i);\n    }\n    return 0;\n}", run: function (k, n) { for (var i = 0; i < n; i++) { k.fork(); k.print("i = " + i); } } },
    chain: { name: "chain of n (Exercise 4)", n: 4, max: 7, code: "for (i = 1; i < N; i++) {\n    childpid = fork();\n    if (childpid > 0)   /* parent leaves the loop */\n        break;\n}\nprintf(\"i: %d process ID: %ld parent ID: %ld child ID: %ld\\n\",\n       i, getpid(), getppid(), childpid);", run: function (k, n) { var i, c = 0; for (i = 1; i < n; i++) { c = k.fork(); if (c > 0) break; } k.print("i: " + i + " process ID: " + k.pid() + " parent ID: " + k.ppid() + " child ID: " + c); } },
    fan: { name: "fan of n (Exercise 5)", n: 4, max: 7, code: "for (i = 1; i < N; i++) {\n    childpid = fork();\n    if (childpid == 0)  /* a child leaves the loop */\n        break;\n}\nprintf(\"i: %d process ID: %ld parent ID: %ld\\n\",\n       i, getpid(), getppid());", run: function (k, n) { var i, c = 0; for (i = 1; i < n; i++) { c = k.fork(); if (c === 0) break; } k.print("i: " + i + " process ID: " + k.pid() + " parent ID: " + k.ppid()); } },
    nobreak: { name: "fan with the break removed", n: 4, max: 6, code: "for (i = 1; i < N; i++) {\n    childpid = fork();\n    /* no break: children fork too */\n}\nprintf(\"i: %d process ID: %ld\\n\", i, getpid());", run: function (k, n) { var i; for (i = 1; i < n; i++) k.fork(); k.print("i: " + i + " process ID: " + k.pid()); } },
    ifz: { name: "if (fork() == 0) fork();", code: "int main(void) {\n    if (fork() == 0)\n        fork();\n    printf(\"hi\\n\");\n    return 0;\n}", run: function (k) { if (k.fork() === 0) k.fork(); k.print("hi"); } },
    and: { name: "fork() && fork();", code: "int main(void) {\n    fork() && fork();\n    printf(\"hi\\n\");\n    return 0;\n}", run: function (k) { if (k.fork()) k.fork(); k.print("hi"); } },
    or: { name: "fork() || fork();", code: "int main(void) {\n    fork() || fork();\n    printf(\"hi\\n\");\n    return 0;\n}", run: function (k) { if (!k.fork()) k.fork(); k.print("hi"); } },
    puzzle: { name: "fork(); fork() && fork() || fork(); fork();", code: "int main(void) {\n    fork();\n    fork() && fork() || fork();\n    fork();\n    printf(\"x\\n\");\n    return 0;\n}", run: function (k) { k.fork(); if (!(k.fork() && k.fork())) k.fork(); k.fork(); k.print("x"); } },
    ex1: { name: "the manual's Exercise 1", code: "printf(\"original process with pid %d ppid %d\\n\", getpid(), getppid());\npid_t pid = fork();\nif (pid != 0)\n    printf(\"parent process with pid %d ppid %d\\n\", getpid(), getppid());\nelse {\n    sleep(5);\n    printf(\"child process with pid %d ppid %d\\n\", getpid(), getppid());\n}\nprintf(\"pid %d terminates\\n\", getpid());", run: function (k) { k.print("original process with pid " + k.pid() + " ppid " + k.ppid()); var p = k.fork(); if (p !== 0) k.print("parent process with pid " + k.pid() + " ppid " + k.ppid()); else k.print("child process with pid " + k.pid() + " ppid " + k.ppid() + "   (1 on the real run: the parent had already ended)"); k.print("pid " + k.pid() + " terminates"); } },
    vars: { name: "local and global after fork", code: "int global = 0;\nint main(void) {\n    int local = 0;\n    pid_t child_pid = fork();\n    if (child_pid == 0) {\n        local++; global++;\n        printf(\"child's local = %d, child's global = %d\\n\", local, global);\n    } else {\n        wait(&status);\n        printf(\"parent's local = %d, parent's global = %d\\n\", local, global);\n    }\n}", run: function (k) { var local = 0, global = 0; if (k.fork() === 0) { local++; global++; k.print("child's local = " + local + ", child's global = " + global); } else k.print("parent's local = " + local + ", parent's global = " + global); } }
  };
  // run every process of a program by replaying its fork() results
  function forkSim(prog, n) {
    var procs = [], queue = [], BASE = 22970;
    function make(parent, path, at) { var p = { id: procs.length, pid: BASE + procs.length, parent: parent, path: path, at: at, out: [], kids: [], forkNo: path.length }; procs.push(p); if (parent) parent.kids.push(p); queue.push(p); return p; }
    var root = make(null, [], 0); root.ppid = 22968;
    var guard = 0;
    while (queue.length) {
      var p = queue.shift(), k = 0, own = p.path.length, path = p.path.slice();
      if (++guard > 300) break;
      var api = {
        fork: function () {
          if (k < path.length) return path[k++];
          if (procs.length >= 128) throw new Error("too many");
          var c = make(p, path.concat([0]), k + 1); c.ppid = p.pid;
          path.push(c.pid); k++; return c.pid;
        },
        print: function (s) { if (k >= own) p.out.push(s); },
        pid: function () { return p.pid; },
        ppid: function () { return p.parent ? p.parent.pid : 22968; }
      };
      prog.run(api, n);
      p.forks = k - own;
    }
    return procs;
  }
  LT.osFork = function (key, n) { return forkSim(FORKP[key], n == null ? FORKP[key].n : n); };
  LT.register("os-fork", function (el, cfg) {
    var keys = cfg.progs || Object.keys(FORKP), key = cfg.prog || keys[0], n = FORKP[key].n || 3, procs, svg = h("div"), out = LT.out(), ex = h("div.lt-explain"), code = h("div.oz-code");
    var sel = LT.select(keys.map(function (k) { return [k, FORKP[k].name]; }), key, function () { key = sel.value; n = FORKP[key].n || 3; nSl.set(n); build(); }, "Program");
    var nSl = LT.slider("N", 1, 7, 1, n, function (v) { n = Math.min(v, FORKP[key].max || 7); build(); });
    var gP = LT.input("", { type: "number", min: 1, max: 200, label: "How many processes" }), gL = LT.input("", { type: "number", min: 0, max: 500, label: "How many lines" }), fb = h("p.lt-qfb");
    var pl = LT.player({ frames: 1, ms: 800, render: draw });
    function build() {
      nSl.style.display = FORKP[key].n ? "" : "none";
      code.textContent = FORKP[key].code.replace(/N\b/g, String(n));
      procs = forkSim(FORKP[key], n); fb.innerHTML = ""; gP.value = gL.value = "";
      showOut(false); pl.reset(procs.length);
    }
    function showOut(all) {
      var lines = 0; procs.forEach(function (p) { lines += p.out.length; });
      out.textContent = all ? procs.map(function (p) { return p.out.map(function (s) { return "P" + p.id + ": " + s; }).join("\n"); }).filter(Boolean).join("\n") + "\n\n" + procs.length + " processes, " + lines + " lines printed." : "(answer the question below, or play to the end, to see the output)";
    }
    function draw(i) {
      var shown = procs.slice(0, i + 1), depth = {}, x = {}, leaf = 0, maxD = 0;
      (function lay(p, d) {
        depth[p.id] = d; maxD = Math.max(maxD, d);
        var kids = p.kids.filter(function (c) { return c.id <= i; });
        if (!kids.length) { x[p.id] = leaf++; return; }
        kids.forEach(function (c) { lay(c, d + 1); });
        x[p.id] = (x[kids[0].id] + x[kids[kids.length - 1].id]) / 2;
      })(procs[0], 0);
      var W = Math.max(320, leaf * 46 + 30), H = (maxD + 1) * 62 + 20, s = LT.svg("svg", { viewBox: "0 0 " + W + " " + H, class: "lt-svgbox oz-tree", role: "img", "aria-label": "process tree" });
      function X(p) { return 22 + x[p.id] * 46 + (W - 44 - (leaf - 1) * 46) / 2; }
      function Y(p) { return 26 + depth[p.id] * 62; }
      shown.forEach(function (p) { if (p.parent) { s.appendChild(LT.svg("line", { x1: X(p.parent), y1: Y(p.parent), x2: X(p), y2: Y(p), class: "lt-edge" + (p.id === i ? " on" : "") })); s.appendChild(LT.svg("text", { x: (X(p.parent) + X(p)) / 2 + 3, y: (Y(p.parent) + Y(p)) / 2, class: "lbl" }, "#" + p.at)); } });
      shown.forEach(function (p) { s.appendChild(LT.svg("circle", { cx: X(p), cy: Y(p), r: 15, class: "lt-node" + (p.id === i ? " on" : p.id === 0 ? " ok" : "") })); s.appendChild(LT.svg("text", { x: X(p), y: Y(p) + 4, "text-anchor": "middle" }, "P" + p.id)); });
      svg.innerHTML = ""; svg.appendChild(s);
      var p = procs[i];
      ex.textContent = i === 0 ? "P0 is the original process (pid " + p.pid + "). Press Next to see each fork() make a new process." : "P" + p.id + " (pid " + p.pid + ") is made by P" + p.parent.id + " at its fork() call number " + p.at + ". In P" + p.id + " that fork() returns 0; in P" + p.parent.id + " it returns " + p.pid + ". P" + p.id + " goes on from just after that call.";
      if (i === procs.length - 1) showOut(true);
    }
    el.append(LT.row(LT.field("Program", sel), nSl), code, h("div.lt-acts",
      LT.field("Processes in all (with P0)?", gP), LT.field("Lines printed?", gL),
      LT.btn("Check", function () {
        var lines = 0; procs.forEach(function (p) { lines += p.out.length; });
        var a = parseInt(gP.value, 10), b = parseInt(gL.value, 10);
        if (isNaN(a) || isNaN(b)) { fb.innerHTML = '<b class="lt-badc">Type both numbers first.</b>'; return; }
        fb.innerHTML = (a === procs.length ? '<b class="lt-good">Processes: right (' + a + ').</b> ' : '<b class="lt-badc">Processes: ' + a + " is not right, it is " + procs.length + ".</b> ") + (b === lines ? '<b class="lt-good">Lines: right (' + b + ").</b>" : '<b class="lt-badc">Lines: it is ' + lines + ".</b>");
        showOut(true);
      }, "primary")), fb, pl.el, ex, svg, out,
      LT.note("Edge labels #k: made by the parent's k-th fork(). The output is listed process by process; on a real machine the lines of different processes can come in any order."));
    build();
  });

  /* =====================================================================
     Process states: wait(), zombie, orphan and exec, as ps would show them
     ===================================================================== */
  var PSC = {
    wait: { name: "The parent waits (Exercise 2)", f: [
      ["The shell starts ./prog (pid 9500). It runs.", [[9500, 9401, "R+", "./prog"]]],
      ["fork() makes the child 9501: a copy of the parent.", [[9500, 9401, "R+", "./prog"], [9501, 9500, "R+", "./prog"]]],
      ["The parent calls wait(&status): it sleeps until a child ends.", [[9500, 9401, "S+", "./prog"], [9501, 9500, "R+", "./prog"]]],
      ["The child calls exit(0). For a moment it is a zombie: its exit status waits in the process table.", [[9500, 9401, "S+", "./prog"], [9501, 9500, "Z+", "[prog] <defunct>"]]],
      ["The kernel wakes the parent; wait() returns 9501 and the zombie is removed.", [[9500, 9401, "R+", "./prog"]]],
      ["The parent exits; the shell (9401) collects its status and prints the prompt.", []]
    ] },
    zombie: { name: "A zombie: the parent never waits", f: [
      ["The parent (9600) forks a child (9601), then sleeps 30 seconds without calling wait().", [[9600, 9401, "S+", "./zombie"], [9601, 9600, "R+", "./zombie"]]],
      ["The child exits at once. Nobody has asked for its status, so it stays as a zombie.", [[9600, 9401, "S+", "./zombie"], [9601, 9600, "Z+", "[zombie] <defunct>"]]],
      ["ps still shows it with state Z. It uses no memory or CPU, only a slot in the process table. kill -9 9601 does nothing: it is already dead.", [[9600, 9401, "S+", "./zombie"], [9601, 9600, "Z+", "[zombie] <defunct>"]]],
      ["The parent ends. The zombie is handed to init (PID 1), which waits for it straight away.", [[9601, 1, "Z", "[zombie] <defunct>"]]],
      ["init has collected the status: the zombie is gone.", []]
    ] },
    orphan: { name: "An orphan: the parent ends first", f: [
      ["The parent (9700) forks a child (9701). The child sleeps 5 seconds.", [[9700, 9401, "R+", "./orphan"], [9701, 9700, "S+", "./orphan"]]],
      ["The parent prints and exits at once. The shell prints its prompt.", [[9701, 9700, "S", "./orphan"]]],
      ["The child is now an orphan. It is adopted by init (PID 1), so getppid() now returns 1.", [[9701, 1, "S", "./orphan"]]],
      ["The child wakes and prints its line after the prompt: child process with pid 9701 ppid 1.", [[9701, 1, "R", "./orphan"]]],
      ["The child exits; init waits for it, so no zombie is left behind.", []]
    ] },
    exec: { name: "exec(): the child becomes ls -l (Exercise 6)", f: [
      ["The parent (9800) forks a child (9801). Both run the same program.", [[9800, 9401, "R+", "./execdemo"], [9801, 9800, "R+", "./execdemo"]]],
      ["The parent calls wait(NULL) and sleeps.", [[9800, 9401, "S+", "./execdemo"], [9801, 9800, "R+", "./execdemo"]]],
      ["The child calls execl(\"/bin/ls\", \"ls\", \"-l\", NULL). Same PID 9801, but now it runs ls: the old code is gone, so lines after execl never run.", [[9800, 9401, "S+", "./execdemo"], [9801, 9800, "R+", "ls -l"]]],
      ["ls prints the listing and exits.", [[9800, 9401, "S+", "./execdemo"], [9801, 9800, "Z+", "[ls] <defunct>"]]],
      ["wait() returns 9801; the parent prints \"child finished\" and exits.", [[9800, 9401, "R+", "./execdemo"]]]
    ] }
  };
  LT.register("os-pstate", function (el, cfg) {
    var key = cfg.scenario || "wait", tbl = h("div"), ex = h("div.lt-explain"), dia = h("div.oz-dia");
    var sel = LT.select(Object.keys(PSC).map(function (k) { return [k, PSC[k].name]; }), key, function () { key = sel.value; pl.reset(PSC[key].f.length); }, "Scenario");
    var pl = LT.player({ frames: PSC[key].f.length, ms: 1500, render: function (i) {
      var f = PSC[key].f[i], states = {};
      ex.textContent = f[0];
      f[1].forEach(function (r) { states[r[2][0]] = 1; });
      tbl.innerHTML = "";
      tbl.appendChild(LT.table(["PID", "PPID", "STAT", "CMD"], [[9401, 9390, "Ss", "bash"]].concat(f[1]).map(function (r) { return r.map(String); }), { caption: "$ ps -o pid,ppid,stat,cmd", hi: function (k, r) { return /Z/.test(r[2]); } }));
      dia.innerHTML = "";
      [["R", "R running"], ["S", "S sleeping"], ["Z", "Z zombie"]].forEach(function (s, k) { if (k) dia.appendChild(h("i", "·")); dia.appendChild(h("span" + (states[s[0]] ? ".on" : ""), s[1])); });
    } });
    el.append(LT.row(LT.field("Scenario", sel)), pl.el, ex, dia, tbl, LT.note("STAT letters: R running or ready, S sleeping (waiting for something), Z zombie, + in the foreground group, s a session leader."));
    pl.set(0);
  });

  /* =====================================================================
     CPU scheduling: FCFS, SJF, SRTF, priority, round robin
     ===================================================================== */
  var ALGS = [["fcfs", "FCFS"], ["sjf", "SJF (non-preemptive)"], ["srtf", "SRTF (preemptive SJF)"], ["prio", "Priority (non-preemptive)"], ["pprio", "Priority (preemptive)"], ["rr", "Round Robin"]];
  var SHORT = ["FCFS", "SJF", "SRTF", "Prio", "P-prio", "RR"];
  // ps: [{name, at, bt, pr}] ; returns {seg:[{p, s, e}], res:[{ct, tat, wt, rt}], end}
  function schedule(ps, alg, q) {
    var n = ps.length, rem = ps.map(function (p) { return p.bt; }), first = ps.map(function () { return -1; }), ct = [], seg = [], t = 0, done = 0, cur = -1, guard = 0;
    function push(i, s, e) { var last = seg[seg.length - 1]; if (last && last.p === i && last.e === s) last.e = e; else seg.push({ p: i, s: s, e: e }); }
    function arrived(i) { return ps[i].at <= t && rem[i] > 0; }
    function better(i, j, key) { // is i better than j for this key
      var a = key(i), b = key(j);
      if (a !== b) return a < b;
      if (i === cur) return true; if (j === cur) return false;
      if (ps[i].at !== ps[j].at) return ps[i].at < ps[j].at;
      return i < j;
    }
    if (alg === "rr") {
      var queue = [], inQ = ps.map(function () { return false; }), order = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[a].at - ps[b].at || a - b; });
      var addArrivals = function (upTo) { order.forEach(function (i) { if (!inQ[i] && rem[i] > 0 && ps[i].at <= upTo) { queue.push(i); inQ[i] = true; } }); };
      q = Math.max(1, q | 0);
      addArrivals(t);
      while (done < n && guard++ < 100000) {
        if (!queue.length) { var nx = Math.min.apply(null, order.filter(function (i) { return rem[i] > 0; }).map(function (i) { return ps[i].at; })); push(-1, t, nx); t = nx; addArrivals(t); continue; }
        var i = queue.shift(), run = Math.min(q, rem[i]);
        if (first[i] < 0) first[i] = t;
        push(i, t, t + run); t += run; rem[i] -= run;
        addArrivals(t);
        if (rem[i] > 0) queue.push(i); else { ct[i] = t; done++; }
      }
    } else {
      var pre = alg === "srtf" || alg === "pprio";
      var key = alg === "fcfs" ? function (i) { return ps[i].at; } : alg === "sjf" ? function (i) { return ps[i].bt; } : alg === "srtf" ? function (i) { return rem[i]; } : function (i) { return ps[i].pr; };
      while (done < n && guard++ < 100000) {
        var best = -1;
        for (var k = 0; k < n; k++) if (arrived(k) && (best < 0 || better(k, best, key))) best = k;
        if (best < 0) { var nt = Math.min.apply(null, ps.map(function (p, j) { return rem[j] > 0 ? p.at : Infinity; })); push(-1, t, nt); t = nt; cur = -1; continue; }
        cur = best;
        if (first[best] < 0) first[best] = t;
        var len = rem[best];
        if (pre) { var nextArr = Math.min.apply(null, ps.map(function (p, j) { return p.at > t && rem[j] > 0 ? p.at : Infinity; })); len = Math.min(len, nextArr - t); }
        push(best, t, t + len); t += len; rem[best] -= len;
        if (rem[best] === 0) { ct[best] = t; done++; cur = -1; }
      }
    }
    var res = ps.map(function (p, i) { var tat = ct[i] - p.at; return { ct: ct[i], tat: tat, wt: tat - p.bt, rt: first[i] - p.at }; });
    var avg = function (k) { return res.reduce(function (s, r) { return s + r[k]; }, 0) / n; };
    var start = Math.min.apply(null, ps.map(function (p) { return p.at; }));
    return { seg: seg, res: res, end: t, avgWt: avg("wt"), avgTat: avg("tat"), avgRt: avg("rt"), thr: n / t, switches: seg.filter(function (s) { return s.p >= 0; }).length - 1, start: start };
  }
  LT.osSched = schedule;
  function parseProcs(rows) {
    var ps = [], err = "";
    rows.forEach(function (r, i) {
      var at = Number(r.at.value), bt = Number(r.bt.value), pr = Number(r.pr.value);
      if (!/^\d+$/.test(r.at.value.trim()) || !/^\d+$/.test(r.bt.value.trim()) || !/^\d+$/.test(r.pr.value.trim())) err = err || "Row " + (i + 1) + ": use whole numbers 0 or more.";
      else if (bt < 1 || bt > 50 || at > 200) err = err || "Row " + (i + 1) + ": burst must be 1 to 50 and arrival at most 200.";
      ps.push({ name: r.name.value.trim().slice(0, 6) || "P" + (i + 1), at: at, bt: bt, pr: pr });
    });
    return { ps: ps, err: err };
  }
  function procTable(el, init, onChange) {
    var rows = [], box = h("div"), err = LT.err();
    function add(p) {
      var r = { name: LT.input(p.name, { size: 4, label: "Name" }), at: LT.input(String(p.at), { size: 3, label: "Arrival" }), bt: LT.input(String(p.bt), { size: 3, label: "Burst" }), pr: LT.input(String(p.pr), { size: 3, label: "Priority" }) };
      ["name", "at", "bt", "pr"].forEach(function (k) { r[k].addEventListener("input", onChange); });
      rows.push(r); draw();
    }
    function draw() {
      box.innerHTML = "";
      var g = h("div.lt-tw", h("table.lt-tbl", h("thead", h("tr", ["Process", "Arrival", "Burst", "Priority", ""].map(function (t) { return h("th", t); }))), h("tbody", rows.map(function (r, i) {
        return h("tr", h("td", r.name), h("td", r.at), h("td", r.bt), h("td", r.pr), h("td", rows.length > 1 ? LT.btn("✕", function () { rows.splice(i, 1); draw(); onChange(); }, "ghost") : ""));
      }))));
      box.append(g);
    }
    init.forEach(add);
    el.append(box, err, h("div.lt-acts", LT.btn("Add a process", function () { if (rows.length < 8) { add({ name: "P" + (rows.length + 1), at: 0, bt: 3, pr: 1 }); onChange(); } })));
    return { rows: rows, err: err, set: function (list) { rows.length = 0; list.forEach(add); onChange(); } };
  }
  var SCHED_PRESETS = {
    lab: { name: "Lab 8: P1..P4 all at 0", ps: [["P1", 0, 6, 3], ["P2", 0, 8, 1], ["P3", 0, 7, 4], ["P4", 0, 3, 2]], q: 4 },
    arr: { name: "Different arrival times", ps: [["P1", 0, 8, 2], ["P2", 1, 4, 1], ["P3", 2, 9, 3], ["P4", 3, 5, 2]], q: 3 },
    convoy: { name: "Convoy: one long job first", ps: [["P1", 0, 24, 2], ["P2", 1, 3, 1], ["P3", 2, 3, 1]], q: 4 },
    gap: { name: "CPU idle gap", ps: [["P1", 0, 3, 1], ["P2", 6, 4, 2], ["P3", 7, 2, 1]], q: 2 }
  };
  function gantt(r, ps, upTo) {
    var total = r.end, wrap = h("div"), bar = h("div.oz-gantt"), ax = h("div.oz-gax"), marks = {};
    r.seg.forEach(function (s) {
      if (upTo != null && s.s >= upTo) return;
      var e = upTo != null ? Math.min(s.e, upTo) : s.e, w = (e - s.s) / total * 100;
      bar.appendChild(h("span" + (s.p < 0 ? ".idle" : ".oz-c" + (s.p % 8)), { style: { width: w + "%" }, title: (s.p < 0 ? "idle" : ps[s.p].name) + " " + s.s + "-" + e }, s.p < 0 ? "idle" : ps[s.p].name));
      marks[s.s] = 1; marks[e] = 1;
    });
    Object.keys(marks).forEach(function (m) { ax.appendChild(h("i", { style: { left: (m / total * 100) + "%" } }, m)); });
    wrap.append(bar, ax);
    return wrap;
  }
  LT.register("os-sched", function (el, cfg) {
    var preset = SCHED_PRESETS[cfg.preset || "lab"], alg = cfg.alg || "fcfs", q = preset.q, r, ps;
    var algSel = LT.select(ALGS, alg, function () { alg = algSel.value; qBox.style.display = alg === "rr" ? "" : "none"; run(); }, "Algorithm");
    var qIn = LT.input(q, { type: "number", min: 1, max: 20, label: "Time slice", on: function () { q = parseInt(qIn.value, 10); run(); } }), qBox = LT.field("Time slice (quantum)", qIn);
    var preSel = LT.select(Object.keys(SCHED_PRESETS).map(function (k) { return [k, SCHED_PRESETS[k].name]; }), cfg.preset || "lab", function () { var p = SCHED_PRESETS[preSel.value]; q = p.q; qIn.value = q; T.set(p.ps.map(function (x) { return { name: x[0], at: x[1], bt: x[2], pr: x[3] }; })); }, "Example");
    var top = h("div"), out = h("div"), ex = h("div.lt-explain"), gbox = h("div"), pl;
    var T = procTable(top, preset.ps.map(function (x) { return { name: x[0], at: x[1], bt: x[2], pr: x[3] }; }), function () { run(); });
    function readyAt(t) { // processes that have arrived, not finished and not running at time t
      var running = -1; r.seg.forEach(function (s) { if (s.s <= t && t < s.e) running = s.p; });
      var left = ps.map(function (p, i) { var used = 0; r.seg.forEach(function (s) { if (s.p === i) used += Math.max(0, Math.min(s.e, t) - s.s); }); return p.bt - used; });
      return { running: running, ready: ps.map(function (p, i) { return i; }).filter(function (i) { return ps[i].at <= t && left[i] > 0 && i !== running; }), left: left };
    }
    function run() {
      var p = parseProcs(T.rows); T.err.textContent = p.err;
      if (p.err) return;
      if (alg === "rr" && !(q >= 1 && q <= 50)) { T.err.textContent = "The time slice must be 1 to 50."; return; }
      ps = p.ps; r = schedule(ps, alg, q);
      out.innerHTML = "";
      out.append(LT.table(["Process", "Arrival", "Burst", alg.indexOf("prio") >= 0 ? "Priority" : null, "Finish", "Turnaround", "Waiting", "Response"].filter(function (x) { return x !== null; }),
        ps.map(function (pp, i) { var x = r.res[i]; return [pp.name, pp.at, pp.bt].concat(alg.indexOf("prio") >= 0 ? [pp.pr] : []).concat([x.ct, x.tat, x.wt, x.rt]); }), { caption: "Turnaround = finish - arrival. Waiting = turnaround - burst. Response = first run - arrival." }),
        LT.stats([["Average waiting", LT.fmt(r.avgWt, 2)], ["Average turnaround", LT.fmt(r.avgTat, 2)], ["Average response", LT.fmt(r.avgRt, 2)], ["Throughput", ps.length + " / " + r.end + " = " + r.thr.toFixed(3)], ["Context switches", Math.max(0, r.switches)]]));
      if (pl) pl.reset(r.end + 1);
    }
    pl = LT.player({ frames: 2, ms: 500, render: function (t) {
      if (!r) return;
      var st = readyAt(t);
      gbox.innerHTML = ""; gbox.appendChild(gantt(r, ps, t));
      var arrivals = ps.filter(function (p) { return p.at === t; }).map(function (p) { return p.name; });
      ex.textContent = "Time " + t + ": " + (t >= r.end ? "all done." : (st.running >= 0 ? ps[st.running].name + " is on the CPU (" + st.left[st.running] + " left)" : "the CPU is idle") + ". Ready queue: " + (st.ready.map(function (i) { return ps[i].name + "(" + st.left[i] + ")"; }).join(", ") || "empty") + "." + (arrivals.length ? " Just arrived: " + arrivals.join(", ") + "." : ""));
    } });
    qBox.style.display = alg === "rr" ? "" : "none";
    el.append(LT.row(LT.field("Example", preSel), LT.field("Algorithm", algSel), qBox), top, pl.el, gbox, ex, out,
      LT.note("Priority: a smaller number is a higher priority (1 is highest), as in the lab. Ties go to the process already running, then the one that arrived first. In Round Robin a process that arrives as a slice ends joins the queue before the one whose slice ended."));
    var oldRun = run; run = function () { oldRun(); if (r) pl.set(r.end); };
    run();
  });
  LT.register("os-schedcmp", function (el, cfg) {
    var preset = SCHED_PRESETS[cfg.preset || "lab"], q = preset.q, top = h("div"), out = h("div");
    var qIn = LT.input(q, { type: "number", min: 1, max: 20, label: "Time slice", on: function () { q = parseInt(qIn.value, 10); run(); } });
    var T = procTable(top, preset.ps.map(function (x) { return { name: x[0], at: x[1], bt: x[2], pr: x[3] }; }), function () { run(); });
    function run() {
      var p = parseProcs(T.rows); T.err.textContent = p.err; if (p.err) return;
      if (!(q >= 1 && q <= 50)) { T.err.textContent = "The time slice must be 1 to 50."; return; }
      var rows = [], best = Infinity, res = {};
      ALGS.forEach(function (a) { var r = schedule(p.ps, a[0], q); res[a[0]] = r; best = Math.min(best, r.avgWt); });
      out.innerHTML = "";
      ALGS.forEach(function (a) { var r = res[a[0]]; rows.push([a[1] + (a[0] === "rr" ? " q=" + q : ""), r.seg.filter(function (s) { return s.p >= 0; }).map(function (s) { return p.ps[s.p].name; }).join(" "), LT.fmt(r.avgWt, 2), LT.fmt(r.avgTat, 2), LT.fmt(r.avgRt, 2), Math.max(0, r.switches)]); });
      out.append(LT.table(["Algorithm", "Order run", "Avg waiting", "Avg turnaround", "Avg response", "Switches"], rows, { hi: function (i) { return res[ALGS[i][0]].avgWt === best; } }),
        h("p.lt-note", "Average waiting time (shorter is better); the highlighted row is the best:"),
        LT.bars(ALGS.map(function (a, i) { return [SHORT[i], res[a[0]].avgWt, "b" + (i % 4)]; }), { fmt: function (v) { return LT.fmt(v, 2); } }));
    }
    var preSel = LT.select(Object.keys(SCHED_PRESETS).map(function (k) { return [k, SCHED_PRESETS[k].name]; }), cfg.preset || "lab", function () { var pz = SCHED_PRESETS[preSel.value]; q = pz.q; qIn.value = q; T.set(pz.ps.map(function (x) { return { name: x[0], at: x[1], bt: x[2], pr: x[3] }; })); }, "Example");
    el.append(LT.row(LT.field("Example", preSel), LT.field("Round Robin time slice", qIn)), top, out);
    run();
  });

  /* =====================================================================
     File allocation on a disk of blocks: contiguous, linked, indexed
     ===================================================================== */
  var ALLOC_PRE = { cont: [], linked: [1, 2, 5, 9, 10, 15], indexed: [0, 3, 4, 11] };
  function Disk(n, method, pre) {
    this.n = n; this.m = method; this.own = []; this.next = []; this.files = {};
    for (var i = 0; i < n; i++) { this.own.push(null); this.next.push(-1); }
    var self = this; (pre || []).forEach(function (b) { if (b < n) self.own[b] = "#"; });
  }
  Disk.prototype.free = function () { var f = []; for (var i = 0; i < this.n; i++) if (this.own[i] === null) f.push(i); return f; };
  Disk.prototype.runs = function () { var runs = [], s = -1; for (var i = 0; i <= this.n; i++) { if (i < this.n && this.own[i] === null) { if (s < 0) s = i; } else if (s >= 0) { runs.push([s, i - s]); s = -1; } } return runs; };
  // add a file; opt: {start (contiguous), index (indexed), fit: "first"|"best"|"worst", rnd}
  Disk.prototype.add = function (name, len, opt) {
    opt = opt || {};
    if (this.files[name]) return { err: "A file called " + name + " already exists." };
    if (!(len >= 1)) return { err: "A file needs at least one block." };
    var free = this.free(), self = this;
    if (this.m === "cont") {
      var start = opt.start;
      if (start == null) {
        var runs = this.runs().filter(function (r) { return r[1] >= len; });
        if (!runs.length) return { err: name + " cannot be allocated: no run of " + len + " free blocks" + (free.length >= len ? " (there are " + free.length + " free blocks, but not side by side: external fragmentation)" : "") + "." };
        if (opt.fit === "best") runs.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
        if (opt.fit === "worst") runs.sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; });
        start = runs[0][0];
      }
      if (start < 0 || start + len > this.n) return { err: name + " cannot be allocated: blocks " + start + "-" + (start + len - 1) + " are past the end of the disk." };
      for (var b = start; b < start + len; b++) if (this.own[b] !== null) return { err: name + " cannot be allocated: blocks " + start + "-" + (start + len - 1) + " are not all free." };
      for (b = start; b < start + len; b++) this.own[b] = name;
      this.files[name] = { start: start, len: len, blocks: range(start, len) };
      return { msg: name + " gets blocks " + start + " to " + (start + len - 1) };
    }
    if (this.m === "linked") {
      if (free.length < len) return { err: "not enough free blocks for " + name + " (" + free.length + " free)." };
      var pick = opt.rnd ? LT.shuffle(free, opt.rnd).slice(0, len) : free.slice(0, len);
      pick.forEach(function (bb, k) { self.own[bb] = name; self.next[bb] = k < len - 1 ? pick[k + 1] : -1; });
      this.files[name] = { start: pick[0], end: pick[len - 1], len: len, blocks: pick };
      return { msg: name + ": start " + pick[0] + ", end " + pick[len - 1] + ", chain " + pick.join(" -> ") + " -> null" };
    }
    var ib = opt.index;
    if (ib == null) ib = free[0];
    if (ib == null || ib < 0 || ib >= this.n) return { err: "The index block must be a block number from 0 to " + (this.n - 1) + "." };
    if (this.own[ib] !== null) return { err: "index block " + ib + " is in use" };
    var data = free.filter(function (x) { return x !== ib; });
    if (data.length < len) return { err: "not enough free blocks for " + name + " (" + data.length + " free besides the index block)." };
    data = opt.rnd ? LT.shuffle(data, opt.rnd).slice(0, len) : data.slice(0, len);
    this.own[ib] = name; data.forEach(function (x) { self.own[x] = name; });
    this.files[name] = { index: ib, len: len, blocks: data };
    return { msg: name + ": index block " + ib + " -> [" + data.join(", ") + "]" };
  };
  Disk.prototype.del = function (name) {
    var f = this.files[name]; if (!f) return false;
    for (var i = 0; i < this.n; i++) if (this.own[i] === name) { this.own[i] = null; this.next[i] = -1; }
    delete this.files[name]; return true;
  };
  // blocks read to reach the k-th block (0-based) of a file
  Disk.prototype.access = function (name, k) {
    var f = this.files[name]; if (!f || k < 0 || k >= f.len) return null;
    if (this.m === "cont") return [f.start + k];
    if (this.m === "linked") return f.blocks.slice(0, k + 1);
    return [f.index, f.blocks[k]];
  };
  function range(s, n) { var a = []; for (var i = 0; i < n; i++) a.push(s + i); return a; }
  LT.osDisk = Disk;
  LT.register("os-alloc", function (el, cfg) {
    var m = cfg.method || "cont", N = cfg.blocks || 20, D, names = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", colors = {}, ci = 0, hit = [], log = LT.out(), r = LT.rng(5);
    var mSel = LT.select([["cont", "Contiguous"], ["linked", "Linked"], ["indexed", "Indexed"]], m, function () { m = mSel.value; reset(); }, "Method");
    var nIn = LT.select([["20", "20 blocks"], ["32", "32 blocks"], ["48", "48 blocks"]], String(N), function () { N = +nIn.value; reset(); }, "Disk size");
    var name = LT.input("A", { size: 3, label: "File name" }), len = LT.input("4", { type: "number", min: 1, max: 48, label: "Blocks" }), where = LT.input("", { size: 4, label: "Start or index block", ph: "auto" });
    var fit = LT.select([["first", "first fit"], ["best", "best fit"], ["worst", "worst fit"]], "first", null, "Fit"), order = LT.select([["first", "lowest free blocks"], ["rnd", "scattered free blocks"]], "first", null, "Which free blocks");
    var err = LT.err(), grid = h("div.oz-disk"), dir = h("div"), stats = h("div"), whereF = LT.field("Start block", where, "blank: let the system choose"), fitF = LT.field("Choose a hole", fit), ordF = LT.field("Use", order);
    var delName = LT.input("A", { size: 3, label: "Delete file" }), rdName = LT.input("A", { size: 3, label: "Read file" }), rdK = LT.input("2", { type: "number", min: 0, max: 47, label: "Block number" }), rdOut = h("p.lt-note");
    function reset() { D = new Disk(N, m, cfg.pre !== false && N === 20 ? ALLOC_PRE[m] : []); colors = {}; ci = 0; hit = []; log.textContent = "Disk of " + N + " blocks" + (D.free().length < N ? " (blocks " + D.own.map(function (o, i) { return o === "#" ? i : null; }).filter(function (x) { return x !== null; }).join(" ") + " already used by other files)" : "") + ", " + { cont: "contiguous", linked: "linked", indexed: "indexed" }[m] + " allocation."; layout(); draw(); }
    function layout() { whereF.firstChild.textContent = m === "indexed" ? "Index block" : "Start block"; whereF.style.display = m === "linked" ? "none" : ""; fitF.style.display = m === "cont" ? "" : "none"; ordF.style.display = m === "cont" ? "none" : ""; }
    function say(s) { log.textContent += "\n" + s; log.scrollTop = 1e6; }
    function add(nm, l, w) {
      err.textContent = "";
      nm = String(nm).trim().slice(0, 3); var L = parseInt(l, 10), W = String(w == null ? "" : w).trim();
      if (!nm) { err.textContent = "Give the file a name, such as A."; return; }
      if (!(L >= 1 && L <= N)) { err.textContent = "The number of blocks must be from 1 to " + N + "."; return; }
      if (W && !/^\d+$/.test(W)) { err.textContent = "The block number must be a whole number, or blank."; return; }
      var res = D.add(nm, L, { start: m === "cont" && W ? +W : null, index: m === "indexed" && W ? +W : null, fit: fit.value, rnd: order.value === "rnd" ? r : null });
      if (res.err) say("  " + res.err); else { if (!(nm in colors)) colors[nm] = ci++ % 8; say("  " + res.msg); var i = names.indexOf(nm); if (i >= 0 && i < 25) name.value = names[i + 1]; }
      hit = []; draw();
    }
    function draw() {
      grid.innerHTML = "";
      for (var b = 0; b < N; b++) {
        var o = D.own[b], f = o && o !== "#" ? D.files[o] : null, sub = String(b);
        if (f && m === "linked") sub = b + "→" + (D.next[b] < 0 ? "nil" : D.next[b]);
        if (f && m === "indexed" && f.index === b) sub = b + " idx";
        grid.appendChild(h("span" + (o === "#" ? ".other" : o ? ".used.oz-c" + colors[o] : "") + (hit.indexOf(b) >= 0 ? ".hit" : "") + (f && m === "indexed" && f.index === b ? ".idx" : ""), { title: "block " + b }, o === "#" ? "#" : o || "·", h("small", sub)));
      }
      var rows = Object.keys(D.files).map(function (k) { var f = D.files[k]; return m === "cont" ? [k, f.start, f.len] : m === "linked" ? [k, f.start, f.end, f.blocks.join("→")] : [k, f.index, "[" + f.blocks.join(", ") + "]"]; });
      dir.innerHTML = ""; dir.appendChild(LT.table(m === "cont" ? ["File", "Start", "Length"] : m === "linked" ? ["File", "Start", "End", "Chain"] : ["File", "Index block", "Data blocks"], rows, { caption: "Directory" }));
      var free = D.free().length, runs = D.runs(), big = runs.reduce(function (a, x) { return Math.max(a, x[1]); }, 0), over = Object.keys(D.files).reduce(function (a, k) { return a + (m === "indexed" ? 1 : 0); }, 0);
      stats.innerHTML = ""; stats.appendChild(LT.stats([["Free blocks", free], ["Free holes", runs.length], ["Largest hole", big], [m === "indexed" ? "Index blocks" : m === "linked" ? "Pointer in every block" : "Overhead", m === "indexed" ? over : m === "linked" ? "yes" : "none"]]));
    }
    function read() {
      var nm = rdName.value.trim(), k = parseInt(rdK.value, 10), f = D.files[nm];
      if (!f) { rdOut.textContent = "There is no file called " + nm + "."; hit = []; draw(); return; }
      var a = D.access(nm, k);
      if (!a) { rdOut.textContent = nm + " has blocks 0 to " + (f.len - 1) + " only."; hit = []; draw(); return; }
      hit = a; draw();
      rdOut.textContent = "Block " + k + " of " + nm + " is disk block " + a[a.length - 1] + ". Disk reads needed: " + a.length + (m === "cont" ? " (start + " + k + ", worked out directly)." : m === "linked" ? " (follow the chain " + a.join(" → ") + ")." : " (the index block " + a[0] + ", then the data block).");
    }
    function example() {
      reset();
      var ex = { cont: [["A", 4, 0], ["B", 5, 6], ["C", 3, 9], ["D", 6, 12]], linked: [["A", 4], ["B", 5]], indexed: [["A", 3, 6], ["B", 4, 8]] }[m];
      if (N !== 20) { N = 20; nIn.value = "20"; reset(); }
      order.value = "first"; say("The lab's sample input:");
      ex.forEach(function (e) { add(e[0], e[1], e[2]); });
    }
    el.append(LT.row(LT.field("Method", mSel), LT.field("Disk", nIn), LT.btn("Run the lab's example", example, "primary")),
      LT.row(LT.field("File", name), LT.field("Blocks", len), whereF, fitF, ordF, LT.btn("Create", function () { add(name.value, len.value, where.value); }, "primary")),
      err, grid, stats, dir,
      h("h4", { style: { margin: ".5rem 0 .2rem" } }, "Read one block of a file"), LT.row(LT.field("File", rdName), LT.field("Block number (from 0)", rdK), LT.btn("Read", read)), rdOut, log,
      LT.row(LT.field("Delete file", delName), LT.btn("Delete", function () { var t = delName.value.trim(); if (!D.files[t]) { err.textContent = "There is no file called " + (t || "(blank)") + " to delete."; return; } err.textContent = ""; D.del(t); say("  deleted " + t + ": its blocks are free again"); hit = []; draw(); }), LT.btn("Empty disk", reset, "ghost")));
    reset();
  });

  /* =====================================================================
     Signals: dispositions, blocking with sigprocmask, pending signals
     ===================================================================== */
  var SIGS = [[2, "SIGINT", "term", "Ctrl+C"], [3, "SIGQUIT", "core", "Ctrl+\\"], [9, "SIGKILL", "term", ""], [10, "SIGUSR1", "term", ""], [11, "SIGSEGV", "core", ""], [14, "SIGALRM", "term", ""], [15, "SIGTERM", "term", "kill"], [17, "SIGCHLD", "ign", ""], [18, "SIGCONT", "cont", "fg"], [19, "SIGSTOP", "stop", ""], [20, "SIGTSTP", "stop", "Ctrl+Z"]];
  function sigProc() {
    var P = { state: "running", disp: {}, blocked: {}, pending: [], log: [], why: "" };
    SIGS.forEach(function (s) { P.disp[s[1]] = "default"; });
    function info(n) { for (var i = 0; i < SIGS.length; i++) if (SIGS[i][1] === n) return SIGS[i]; }
    function deliver(n) {
      var s = info(n), d = P.disp[n], act = d === "default" ? s[2] : d === "ignore" ? "ign" : "handler";
      if (act === "ign") { P.log.push(n + " delivered: " + (d === "ignore" ? "ignored (SIG_IGN)" : "the default action for " + n + " is to ignore it")); return; }
      if (act === "handler") { P.log.push(n + " delivered: the handler runs and prints \"caught signal " + s[0] + "\", then the program carries on"); return; }
      if (act === "term" || act === "core") { P.state = "dead"; P.why = "killed by " + n + (act === "core" ? " (core dumped)" : ""); P.log.push(n + " delivered: default action, the process ends" + (act === "core" ? " and dumps core" : "") + ". The shell's $? is " + (128 + s[0])); return; }
      if (act === "stop") { P.state = "stopped"; P.log.push(n + " delivered: the process is stopped (state T)"); return; }
      if (act === "cont") { P.log.push(n + " delivered: nothing more to do, it was not stopped"); }
    }
    P.send = function (n) {
      var s = info(n);
      if (P.state === "dead") { P.log.push("kill: (" + 9999 + ") - No such process"); return; }
      if (n === "SIGKILL") { P.state = "dead"; P.why = "killed by SIGKILL"; P.pending = []; P.log.push("SIGKILL cannot be caught, blocked or ignored: the process ends. $? is 137"); return; }
      if (n === "SIGSTOP") { P.state = "stopped"; P.log.push("SIGSTOP cannot be caught, blocked or ignored: the process is stopped"); return; }
      if (n === "SIGCONT") {
        var was = P.state === "stopped"; if (was) { P.state = "running"; P.log.push("SIGCONT: the stopped process runs again"); }
        if (P.disp[n] === "handler") { if (P.blocked[n]) addPending(n); else P.log.push("SIGCONT's handler runs too"); } else if (!was) P.log.push("SIGCONT sent to a running process: no effect");
        if (was) flush();
        return;
      }
      if (P.disp[n] === "ignore" && !P.blocked[n]) { P.log.push(n + " sent: ignored (SIG_IGN), nothing happens"); return; }
      if (P.blocked[n] || P.state === "stopped") { addPending(n); return; }
      deliver(n);
      void s;
    };
    function addPending(n) {
      if (P.pending.indexOf(n) >= 0) P.log.push(n + " sent again while already pending: standard signals are not queued, so it is still pending only once");
      else { P.pending.push(n); P.log.push(n + " sent: " + (P.state === "stopped" ? "the process is stopped, so it waits as pending" : "it is blocked, so it waits as pending")); }
    }
    function flush() { P.pending.slice().forEach(function (n) { if (P.state !== "running" || P.blocked[n]) return; P.pending.splice(P.pending.indexOf(n), 1); deliver(n); }); }
    P.block = function (n, on) { P.blocked[n] = on; P.log.push("sigprocmask(" + (on ? "SIG_BLOCK" : "SIG_UNBLOCK") + ", {" + n + "})"); if (!on && P.state === "running") flush(); };
    P.setDisp = function (n, d) { P.disp[n] = d; P.log.push(d === "default" ? "signal(" + n + ", SIG_DFL)" : d === "ignore" ? "signal(" + n + ", SIG_IGN)" : "sigaction(" + n + ", handler)"); if (d === "ignore") { var i = P.pending.indexOf(n); if (i >= 0) { P.pending.splice(i, 1); P.log.push("the pending " + n + " is thrown away"); } } };
    return P;
  }
  LT.osSig = sigProc;
  LT.register("os-signal", function (el, cfg) {
    var P, box = h("div"), state = h("div"), log = LT.out();
    function reset() {
      P = sigProc();
      (cfg.blocked || []).forEach(function (n) { P.blocked[n] = true; });
      Object.keys(cfg.disp || {}).forEach(function (n) { P.disp[n] = cfg.disp[n]; });
      P.log.push("./prog is running (pid 9999)" + ((cfg.blocked || []).length ? "; it has blocked " + cfg.blocked.join(", ") + " with sigprocmask" : ""));
      build();
    }
    function build() {
      box.innerHTML = "";
      var rows = SIGS.map(function (s) {
        var fixed = s[1] === "SIGKILL" || s[1] === "SIGSTOP";
        var sel = LT.select([["default", "default (" + s[2] + ")"], ["ignore", "ignore"], ["handler", "handler"]], P.disp[s[1]], function () { P.setDisp(s[1], sel.value); draw(); }, s[1] + " action");
        var cb = h("input", { type: "checkbox", "aria-label": "Block " + s[1] }); cb.checked = !!P.blocked[s[1]];
        cb.addEventListener("change", function () { P.block(s[1], cb.checked); draw(); });
        if (fixed) { sel.disabled = true; cb.disabled = true; }
        return h("tr", h("td", s[0]), h("td", h("code", s[1])), h("td", sel), h("td", cb), h("td", LT.btn(s[3] && s[3] !== "kill" && s[3] !== "fg" ? s[3] : "Send", function () { P.send(s[1]); draw(); })));
      });
      box.appendChild(h("div.lt-tw.oz-sig", h("table.lt-tbl", h("thead", h("tr", ["No.", "Signal", "What the process does", "Blocked", ""].map(function (t) { return h("th", t); }))), h("tbody", rows))));
      draw();
    }
    function draw() {
      state.innerHTML = "";
      state.appendChild(LT.stats([["State", P.state === "dead" ? "ended: " + P.why : P.state === "stopped" ? "stopped (T)" : "running"], ["Pending", P.pending.join(", ") || "none"], ["Blocked", Object.keys(P.blocked).filter(function (k) { return P.blocked[k]; }).join(", ") || "none"]]));
      log.textContent = P.log.join("\n"); log.scrollTop = 1e6;
    }
    el.append(state, box, log, h("div.lt-acts", LT.btn("Start the process again", reset, "ghost")),
      LT.note("Term: the process ends. Core: it ends and may write a core file. Stop: it pauses until SIGCONT. SIGKILL and SIGSTOP can never be caught, blocked or ignored."));
    reset();
  });

  /* =====================================================================
     Race condition: two threads doing counter++ as load, add, store
     ===================================================================== */
  function raceProg(k, mutex) {
    var p = [];
    for (var i = 0; i < k; i++) { if (mutex) p.push("lock"); p.push("load", "add", "store"); if (mutex) p.push("unlock"); }
    return p;
  }
  function raceSim(k, mutex) {
    var S = { counter: 0, owner: null, th: [0, 1].map(function () { return { pc: 0, r: 0, prog: raceProg(k, mutex) }; }), log: [] };
    S.can = function (t) { var T = S.th[t], op = T.prog[T.pc]; if (op == null) return false; if (op === "lock" && S.owner !== null && S.owner !== t) return false; return true; };
    S.step = function (t) {
      var T = S.th[t], op = T.prog[T.pc], nm = "T" + (t + 1);
      if (op == null) return nm + " has finished.";
      if (op === "lock") { if (S.owner !== null && S.owner !== t) return nm + " waits: T" + (S.owner + 1) + " holds the mutex."; S.owner = t; T.pc++; return nm + " locks the mutex."; }
      if (op === "unlock") { S.owner = null; T.pc++; return nm + " unlocks the mutex."; }
      if (op === "load") { T.r = S.counter; T.pc++; return nm + " loads counter (" + S.counter + ") into its register."; }
      if (op === "add") { T.r++; T.pc++; return nm + " adds 1: its register is " + T.r + "."; }
      S.counter = T.r; T.pc++; return nm + " stores " + T.r + " into counter.";
    };
    S.done = function () { return S.th.every(function (T) { return T.pc >= T.prog.length; }); };
    return S;
  }
  function raceStats(k, mutex, runs, rng) {
    var hist = {};
    for (var i = 0; i < runs; i++) {
      var S = raceSim(k, mutex), g = 0;
      while (!S.done() && g++ < 1000) { var c = [0, 1].filter(S.can); S.step(c[Math.floor(rng() * c.length)]); }
      hist[S.counter] = (hist[S.counter] || 0) + 1;
    }
    return hist;
  }
  LT.osRace = raceSim; LT.osRaceStats = raceStats;
  LT.register("os-race", function (el, cfg) {
    var k = cfg.k || 2, mutex = false, S, rng = LT.rng(3), ex = h("div.lt-explain"), view = h("div.oz-thr"), big = h("div"), statOut = h("div");
    var mx = h("input", { type: "checkbox", "aria-label": "Use a mutex" }); mx.addEventListener("change", function () { mutex = mx.checked; reset(); });
    var kSl = LT.slider("counter++ per thread", 1, 3, 1, k, function (v) { k = v; reset(); });
    function reset() { S = raceSim(k, mutex); ex.textContent = "Both threads start. counter is 0; each will add 1 to it " + k + " time" + (k > 1 ? "s" : "") + ", so the right answer is " + 2 * k + "."; draw(); }
    function step(t) { if (S.done()) return; ex.textContent = S.step(t); draw(); }
    function draw() {
      view.innerHTML = "";
      S.th.forEach(function (T, t) {
        var lines = T.prog.map(function (op, i) {
          var txt = { lock: "pthread_mutex_lock(&m);", unlock: "pthread_mutex_unlock(&m);", load: "r = counter;     /* load */", add: "r = r + 1;       /* add */", store: "counter = r;     /* store */" }[op];
          var blocked = i === T.pc && op === "lock" && S.owner !== null && S.owner !== t;
          return h("div" + (i < T.pc ? ".dn" : i === T.pc ? (blocked ? ".blk" : ".cur") : ""), txt);
        });
        view.appendChild(h("div", h("b", "Thread T" + (t + 1) + "  register r = " + T.r), h("div.oz-code", lines), LT.btn("Step T" + (t + 1), function () { step(t); }, "primary")));
      });
      var fin = S.done(), want = 2 * k;
      big.innerHTML = "";
      big.append(h("span", "counter = "), h("span.oz-big", String(S.counter)), " ", fin ? h("b", { class: S.counter === want ? "lt-good" : "lt-badc" }, S.counter === want ? "Correct: " + want + "." : "Wrong: " + (want - S.counter) + " update(s) lost. Expected " + want + ".") : h("span.lt-note", mutex ? "Mutex: " + (S.owner === null ? "free" : "held by T" + (S.owner + 1)) : "No mutex: the threads can interleave anywhere."));
    }
    function bad() { reset(); [0, 1, 0, 0, 1, 1].forEach(function (t) { if (S.can(t)) S.step(t); }); while (!S.done()) { var c = [0, 1].filter(S.can); S.step(c[0]); } ex.textContent = mutex ? "Tried the bad order: T1, T2, T1, T1, T2, T2. With the mutex T2 waits at lock until T1 unlocks, so T2 loads the new value and nothing is lost." : "Replayed: T1 load, T2 load, T1 add, T1 store, T2 add, T2 store, then the rest. Both threads loaded the same old value, so one increment is lost."; draw(); }
    function many() {
      var a = raceStats(k, false, 1000, rng), b = raceStats(k, true, 1000, rng);
      function line(hh) { return Object.keys(hh).sort(function (x, y) { return x - y; }).map(function (v) { return [String(v) + (v == 2 * k ? " (right)" : ""), hh[v], v == 2 * k ? "b2" : "b1"]; }); }
      statOut.innerHTML = "";
      statOut.append(h("p.lt-note", "1000 random schedules without a mutex: final value of counter"), LT.bars(line(a), { max: 1000, fmt: function (v) { return String(v); } }), h("p.lt-note", "1000 random schedules with the mutex"), LT.bars(line(b), { max: 1000, fmt: function (v) { return String(v); } }));
    }
    el.append(h("div.lt-row", h("label", mx, " Use a mutex (lock and unlock around counter++)"), kSl), big, view, ex,
      h("div.lt-acts", LT.btn("Random step", function () { var c = [0, 1].filter(S.can); if (c.length) step(c[Math.floor(rng() * c.length)]); }), LT.btn("Show a lost update", bad), LT.btn("Run 1000 random schedules", many), LT.btn("Start again", reset, "ghost")), statOut);
    reset();
  });
})();
