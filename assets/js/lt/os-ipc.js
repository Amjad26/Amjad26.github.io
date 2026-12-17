/* os-ipc.js: Operating Systems labs: file descriptor tables, pipe buffers, named pipes, semaphores,
   bounded buffer, message queues, TCP sockets, byte order and client-server timing.
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h;
  LT.css("os-ipc", [
    ".oz-two{display:flex;flex-wrap:wrap;gap:.8rem} .oz-two>div{flex:1 1 14rem;min-width:0}",
    ".oz-code{font-family:var(--mono);font-size:.78rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;white-space:pre;overflow-x:auto;margin:.3rem 0}",
    ".oz-code .cur{background:color-mix(in srgb,var(--accent) 24%,transparent)} .oz-code .blk{background:color-mix(in srgb,var(--rose) 24%,transparent)} .oz-code .dn{color:var(--paper-dim)}",
    ".oz-pill{display:inline-block;border:1.5px solid var(--line);border-radius:999px;padding:.05rem .55rem;font-size:.78rem;margin:.1rem .2rem .1rem 0;font-family:var(--mono)}",
    ".oz-pill.on{border-color:var(--teal);color:var(--teal)} .oz-pill.bad{border-color:var(--rose);color:var(--rose)} .oz-pill.wait{border-color:var(--accent);color:var(--accent)}",
    ".oz-bytes{display:flex;flex-wrap:wrap;gap:2px;margin:.3rem 0} .oz-bytes span{min-width:1.7rem;text-align:center;border:1px solid var(--line);border-radius:4px;font-family:var(--mono);font-size:.74rem;padding:.12rem .1rem}",
    ".oz-bytes span small{display:block;font-size:.6rem;color:var(--paper-dim)} .oz-bytes span.full{background:color-mix(in srgb,var(--teal) 30%,transparent)} .oz-bytes span.z{color:var(--paper-dim)} .oz-bytes span.new{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 25%,transparent)} .oz-bytes span.odd{border-color:var(--rose);color:var(--rose)}",
    ".oz-meter{height:1rem;border:1px solid var(--line);border-radius:6px;overflow:hidden;margin:.3rem 0} .oz-meter i{display:block;height:100%;background:var(--teal);transition:width .3s}",
    ".oz-term2{font-family:var(--mono);font-size:.78rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;white-space:pre-wrap;min-height:4.5rem;max-height:12rem;overflow-y:auto;margin:.3rem 0}",
    ".oz-tl{font-family:var(--mono);font-size:.74rem} .oz-tl>div{display:flex;align-items:center;gap:.4rem;margin:.15rem 0} .oz-tl b{flex:0 0 4.5rem;font-weight:500}",
    ".oz-tl .tr{position:relative;flex:1;height:1.15rem;border-bottom:1px dashed var(--line)} .oz-tl .tr i{position:absolute;top:.1rem;height:.95rem;border-radius:3px} .oz-tl .tr i.w{background:color-mix(in srgb,var(--rose) 35%,transparent)} .oz-tl .tr i.s{background:var(--teal)}"
  ].join("\n"));
  function pills(list) { return h("div", list.map(function (p) { return h("span.oz-pill" + (p[1] ? "." + p[1] : ""), p[0]); })); }
  function codeBox(lines, cur, blocked) { return h("div.oz-code", lines.map(function (l, i) { return h("div" + (i === cur ? (blocked ? ".blk" : ".cur") : i < cur ? ".dn" : ""), l || " "); })); }
  function byteCells(arr, opts) {
    opts = opts || {};
    return h("div.oz-bytes", arr.map(function (b, i) {
      var ch = b === 0 ? "\\0" : b === 10 ? "\\n" : b >= 32 && b < 127 ? String.fromCharCode(b) : b.toString(16).padStart(2, "0");
      return h("span" + (b === 0 ? ".z" : "") + (opts.mark && opts.mark(i, b) ? "." + opts.mark(i, b) : ""), ch, opts.idx === false ? null : h("small", String(i)));
    }));
  }
  function strBytes(s) { var a = []; for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i) & 255); return a; }
  function hex2(b) { return (b & 255).toString(16).padStart(2, "0"); }

  /* =====================================================================
     File descriptor tables: pipe, fork, dup2, close, exec
     ===================================================================== */
  var FDS = {
    lssort: { name: "ls -l | sort -n +4 (the lab program)", steps: [
      ["P", "pipe(fd);", { pipe: 1 }, "pipe() takes the two lowest free numbers: fd[0] = 3 is the read end, fd[1] = 4 the write end."],
      ["P", "childpid = fork();", { fork: "C" }, "The child gets a copy of the whole table, so both processes now hold both ends of the pipe."],
      ["C", "dup2(fd[1], STDOUT_FILENO);", { dup2: [4, 1] }, "In the child, 1 now means the pipe's write end. Whatever the child prints goes into the pipe."],
      ["C", "close(fd[0]);", { close: 3 }, "The child never reads, so it closes the read end."],
      ["C", "close(fd[1]);", { close: 4 }, "4 is no longer needed: 1 already points to the write end."],
      ["C", "execl(\"/bin/ls\", \"ls\", \"-l\", NULL);", { exec: "ls -l" }, "exec replaces the program but keeps the descriptor table, so ls writes its listing into the pipe without knowing it."],
      ["P", "dup2(fd[0], STDIN_FILENO);", { dup2: [3, 0] }, "In the parent, 0 now means the pipe's read end."],
      ["P", "close(fd[0]);", { close: 3 }, ""],
      ["P", "close(fd[1]);", { close: 4 }, "Important: the parent closes its copy of the write end. Now the only writer is the child."],
      ["P", "execl(\"/bin/sort\", \"sort\", \"-n\", \"+4\", NULL);", { exec: "sort -n +4" }, "The parent becomes sort, reading from 0, which is the pipe."],
      ["C", "(ls writes the listing and exits)", { write: [1, "total 24\n-rw-r--r-- 1 me me 1200 ...\n"], exit: 1 }, "ls ends and its descriptors are closed. No process holds the write end any more."],
      ["P", "(sort reads until end of file)", { readAll: 0 }, "read() returns 0 (end of file) because every write end is closed, so sort can sort and print the lines."]
    ] },
    forgot: { name: "Bug: the parent keeps fd[1] open", steps: [
      ["P", "pipe(fd);", { pipe: 1 }, "fd[0] = 3 (read end), fd[1] = 4 (write end)."],
      ["P", "childpid = fork();", { fork: "C" }, "Both processes hold both ends."],
      ["C", "dup2(fd[1], STDOUT_FILENO);", { dup2: [4, 1] }, ""],
      ["C", "close(fd[0]); close(fd[1]);", { close: [3, 4] }, ""],
      ["C", "execl(\"/bin/ls\", \"ls\", \"-l\", NULL);", { exec: "ls -l" }, ""],
      ["P", "dup2(fd[0], STDIN_FILENO);", { dup2: [3, 0] }, ""],
      ["P", "close(fd[0]);   /* close(fd[1]) forgotten */", { close: 3 }, "The parent forgets to close 4, its copy of the write end."],
      ["P", "execl(\"/bin/sort\", \"sort\", \"-n\", \"+4\", NULL);", { exec: "sort -n +4" }, "sort still holds descriptor 4, a write end of the same pipe."],
      ["C", "(ls writes the listing and exits)", { write: [1, "total 24\n...\n"], exit: 1 }, "ls is gone, but the pipe still has one writer: sort itself."],
      ["P", "(sort reads until end of file)", { readAll: 0 }, "sort reads the data, then waits for more. End of file never comes, because sort itself could still write. The program hangs."]
    ] },
    redir: { name: "redir.c: dup, open and dup2", steps: [
      ["P", "int saved = dup(STDOUT_FILENO);", { dup: 1 }, "dup(1) copies the terminal to the lowest free number, 3, so we can come back later."],
      ["P", "int fd = open(\"log.txt\", O_WRONLY|O_CREAT|O_TRUNC, 0644);", { open: "log.txt (emptied)" }, "open() takes the lowest free number: 4."],
      ["P", "dup2(fd, STDOUT_FILENO);", { dup2: [4, 1] }, "1 now means log.txt. The terminal is still reachable through 3."],
      ["P", "close(fd);", { close: 4 }, ""],
      ["P", "printf(\"to the file\\n\"); fflush(stdout);", { write: [1, "to the file\n"] }, "printf writes to 1, so the line lands in log.txt. fflush sends it now, before 1 changes again."],
      ["P", "dup2(saved, STDOUT_FILENO);", { dup2: [3, 1] }, "1 means the terminal again."],
      ["P", "close(saved);", { close: 3 }, "Back to the table we started with."],
      ["P", "printf(\"to the screen\\n\");", { write: [1, "to the screen\n"] }, ""]
    ] },
    pc: { name: "Parent sends a message to its child", steps: [
      ["P", "pipe(fd);", { pipe: 1 }, "fd[0] = 3 read end, fd[1] = 4 write end."],
      ["P", "childpid = fork();", { fork: "C" }, ""],
      ["P", "close(fd[0]);", { close: 3 }, "The parent only writes."],
      ["C", "close(fd[1]);", { close: 4 }, "The child only reads. Without this, the child's own read would never see end of file."],
      ["P", "write(fd[1], \"Hello child\\n\", 12);", { write: [4, "Hello child\n"] }, "12 bytes wait in the pipe."],
      ["P", "close(fd[1]); wait(NULL);", { close: 4 }, "No writers are left once the parent closes."],
      ["C", "n = read(fd[0], buf, 100);", { read: 3 }, "read() returns the 12 bytes."],
      ["C", "n = read(fd[0], buf, 100);", { read: 3 }, "The pipe is empty and has no writer, so read() returns 0: end of file."]
    ] }
  };
  function fdSim(sc) {
    var frames = [], procs = { P: { name: "parent", fds: { 0: "tty", 1: "tty", 2: "tty" }, prog: "./prog", alive: true } }, pipe = null, files = {}, out = { tty: "" };
    function snap(s, note) { frames.push({ s: s, note: note, procs: JSON.parse(JSON.stringify(procs)), pipe: pipe && JSON.parse(JSON.stringify(pipe)), files: JSON.parse(JSON.stringify(files)), tty: out.tty }); }
    function low(p) { for (var i = 0; ; i++) if (!(i in p.fds)) return i; }
    function count(kind) { var n = 0; Object.keys(procs).forEach(function (k) { var p = procs[k]; if (p.alive) Object.keys(p.fds).forEach(function (f) { if (p.fds[f] === kind) n++; }); }); return n; }
    function writeTo(obj, text) { if (obj === "pipe:w" && pipe) pipe.data += text; else if (obj === "tty") out.tty += text; else files[obj] = (files[obj] || "") + text; }
    snap(null, "Every process starts with 0 (standard input), 1 (standard output) and 2 (standard error), all on the terminal.");
    sc.steps.forEach(function (st) {
      var p = procs[st[0]], op = st[2], extra = "";
      if (op.pipe) { pipe = { data: "" }; var r = low(p); p.fds[r] = "pipe:r"; p.fds[low(p)] = "pipe:w"; }
      if (op.fork) { procs[op.fork] = { name: "child", fds: JSON.parse(JSON.stringify(p.fds)), prog: p.prog, alive: true }; }
      if (op.dup2) { p.fds[op.dup2[1]] = p.fds[op.dup2[0]]; }
      if (op.dup != null) { p.fds[low(p)] = p.fds[op.dup]; }
      if (op.open) { p.fds[low(p)] = op.open; files[op.open] = files[op.open] || ""; }
      if (op.close != null) [].concat(op.close).forEach(function (f) { delete p.fds[f]; });
      if (op.exec) p.prog = op.exec;
      if (op.write) writeTo(p.fds[op.write[0]], op.write[1]);
      if (op.exit) { p.alive = false; p.prog += " (ended)"; }
      if (op.read != null || op.readAll != null) {
        var got = pipe.data; pipe.data = "";
        if (got) extra = "read() returned " + got.length + " bytes.";
        else extra = count("pipe:w") ? "The pipe is empty but a write end is still open, so read() blocks." : "read() returned 0: end of file.";
        if (op.readAll != null) extra = got ? "(" + got.length + " bytes read.)" : "";
      }
      snap(st, (st[3] ? st[3] + " " : "") + extra);
    });
    frames.forEach(function (f) { f.readers = 0; f.writers = 0; Object.keys(f.procs).forEach(function (k) { var p = f.procs[k]; if (p.alive) Object.keys(p.fds).forEach(function (x) { if (p.fds[x] === "pipe:r") f.readers++; if (p.fds[x] === "pipe:w") f.writers++; }); }); });
    return frames;
  }
  LT.osFdSim = function (k) { return fdSim(FDS[k]); };
  LT.register("os-fd", function (el, cfg) {
    var keys = cfg.scenarios || Object.keys(FDS), key = cfg.scenario || keys[0], frames, view = h("div"), ex = h("div.lt-explain");
    var sel = LT.select(keys.map(function (k) { return [k, FDS[k].name]; }), key, function () { key = sel.value; frames = fdSim(FDS[key]); pl.reset(frames.length); }, "Scenario");
    var NAMES = { tty: "terminal", "pipe:r": "pipe read end", "pipe:w": "pipe write end" };
    var pl = LT.player({ frames: 1, ms: 1300, render: function (i) {
      var f = frames[i], cols = h("div.oz-two");
      Object.keys(f.procs).forEach(function (k) {
        var p = f.procs[k], lines = FDS[key].steps.filter(function (s) { return s[0] === k; }), cur = f.s && f.s[0] === k ? lines.indexOf(f.s) : -1;
        var rows = Object.keys(p.fds).sort(function (a, b) { return a - b; }).map(function (n) { return [n, NAMES[p.fds[n]] || p.fds[n]]; });
        cols.appendChild(h("div", h("b", (k === "P" ? "Parent" : "Child") + ": " + p.prog), codeBox(lines.map(function (s) { return s[1]; }), cur), LT.table(["fd", "points to"], rows, { hi: function (j, r) { var pf = i > 0 && frames[i - 1].procs[k]; return !!pf && pf.fds[r[0]] !== p.fds[r[0]]; } })));
      });
      view.innerHTML = ""; view.appendChild(cols);
      if (f.pipe) view.appendChild(pills([["pipe: " + f.pipe.data.length + " bytes waiting", f.pipe.data.length ? "on" : ""], ["read ends open: " + f.readers, f.readers ? "" : "bad"], ["write ends open: " + f.writers, f.writers ? "wait" : "bad"]]));
      var fl = Object.keys(f.files); if (fl.length) view.appendChild(pills(fl.map(function (n) { return [n.split(" ")[0] + ": " + JSON.stringify(f.files[n]), "on"]; })));
      if (f.tty) view.appendChild(h("div.oz-term2", f.tty));
      ex.textContent = f.note;
    } });
    el.append(LT.row(LT.field("Scenario", sel)), pl.el, ex, view, LT.note("A descriptor is just an index into the process's table. dup2(old, new) makes new point to the same open file as old. A pipe reader sees end of file only when no process holds a write end."));
    frames = fdSim(FDS[key]); pl.reset(frames.length);
  });

  /* =====================================================================
     Pipe buffer: blocking, O_NONBLOCK, EAGAIN, end of file and SIGPIPE
     ===================================================================== */
  function Pipe(cap) { this.cap = cap; this.len = 0; this.r = 1; this.w = 1; this.nb = false; this.wPend = 0; this.rWait = 0; this.dead = false; this.log = []; }
  Pipe.prototype.write = function (n) {
    if (this.dead) return this.say("The writer was killed by SIGPIPE earlier. Start again.");
    if (!this.w) return this.say("The write end is closed: write() fails with EBADF.");
    if (this.wPend) return this.say("The writer is still blocked inside its last write().");
    if (!this.r) { this.dead = true; return this.say("write(" + n + "): no read end is open, so the kernel sends SIGPIPE and the writer dies (with the signal ignored, write would return -1, EPIPE)."); }
    var room = this.cap - this.len;
    if (this.nb) {
      if (room === 0 || (n <= 4096 && room < n)) return this.say("write(" + n + ") returned -1, errno EAGAIN: the pipe is full" + (room ? " (only " + room + " bytes free, and a write of up to 4096 bytes is all or nothing)" : "") + ".");
      var k = Math.min(n, room); this.len += k; this.wake();
      return this.say("write(" + n + ") returned " + k + (k < n ? ": a partial write, the rest did not fit" : "") + ".");
    }
    var put = Math.min(n, room); this.len += put; this.wake();
    if (put < n) { this.wPend = n - put; return this.say("write(" + n + "): " + put + " bytes fit, then the writer blocks (sleeps) until a reader makes room."); }
    return this.say("write(" + n + ") returned " + n + ".");
  };
  Pipe.prototype.wake = function () {
    if (this.rWait && this.len) { var k = Math.min(this.rWait, this.len); this.len -= k; this.rWait = 0; this.say("  The blocked reader wakes up: read() returns " + k + "."); }
  };
  Pipe.prototype.read = function (n) {
    if (!this.r) return this.say("The read end is closed.");
    if (this.rWait) return this.say("The reader is still blocked inside read().");
    if (this.len) {
      var k = Math.min(n, this.len); this.len -= k; this.say("read(" + n + ") returned " + k + ".");
      if (this.wPend) { var put = Math.min(this.wPend, this.cap - this.len); this.len += put; this.wPend -= put; this.say("  The blocked writer goes on: " + put + " more bytes go in" + (this.wPend ? ", " + this.wPend + " still waiting." : ", and its write() returns.")); }
      return;
    }
    if (!this.w || this.dead) return this.say("read(" + n + ") returned 0: the pipe is empty and no write end is open, so this is end of file.");
    this.rWait = n; this.say("read(" + n + "): the pipe is empty but a writer exists, so the reader blocks.");
  };
  Pipe.prototype.closeW = function () { if (!this.w) return this.say("Already closed."); if (this.wPend) return this.say("The writer is blocked in write() and cannot call close() now."); this.w = 0; this.say("close(fd[1]): no write end is left."); if (this.rWait) { this.rWait = 0; this.say("  The blocked reader wakes up: read() returns 0, end of file."); } };
  Pipe.prototype.closeR = function () { if (!this.r) return this.say("Already closed."); if (this.rWait) return this.say("The reader is blocked in read() and cannot call close() now."); this.r = 0; this.say("close(fd[0]): no read end is left. The next write gets SIGPIPE."); if (this.wPend) { this.dead = true; this.wPend = 0; this.say("  The blocked writer gets SIGPIPE and dies."); } };
  Pipe.prototype.say = function (s) { this.log.push(s); return s; };
  LT.osPipe = Pipe;
  LT.register("os-pipebuf", function (el, cfg) {
    var cap = cfg.cap || 16, P, meter = h("div.oz-meter", h("i")), cells = h("div"), st = h("div"), log = h("div.oz-term2");
    var capSel = LT.select([["16", "16 bytes (small, to watch)"], ["65536", "65536 bytes (Linux default)"]], String(cap), function () { cap = +capSel.value; reset(); }, "Pipe size");
    var nIn = LT.input(cfg.n || 4, { type: "number", min: 1, max: 100000, label: "Bytes" }), err = LT.err();
    var nb = h("input", { type: "checkbox", "aria-label": "O_NONBLOCK on the write end" }); nb.addEventListener("change", function () { P.nb = nb.checked; P.say(nb.checked ? "fcntl(fd[1], F_SETFL, ... | O_NONBLOCK)" : "O_NONBLOCK cleared: writes block again"); draw(); });
    function n() { var v = parseInt(nIn.value, 10); if (!(v >= 1 && v <= 1000000)) { err.textContent = "Type a number of bytes from 1 to 1000000."; return 0; } err.textContent = ""; return v; }
    function reset() { P = new Pipe(cap); P.nb = nb.checked; P.say("pipe(fd): an empty pipe that holds " + cap + " bytes."); draw(); }
    function draw() {
      meter.firstChild.style.width = (P.len / P.cap * 100) + "%";
      cells.innerHTML = "";
      if (P.cap <= 64) { var a = []; for (var i = 0; i < P.cap; i++) a.push(i < P.len ? 1 : 0); cells.appendChild(h("div.oz-bytes", a.map(function (x) { return h("span" + (x ? ".full" : ""), x ? "▪" : "·"); }))); }
      st.innerHTML = ""; st.appendChild(LT.stats([["In the pipe", P.len + " / " + P.cap], ["Writer", P.dead ? "killed by SIGPIPE" : !P.w ? "closed" : P.wPend ? "blocked (" + P.wPend + " to go)" : "ready"], ["Reader", !P.r ? "closed" : P.rWait ? "blocked" : "ready"]]));
      log.textContent = P.log.slice(-14).join("\n"); log.scrollTop = 1e6;
    }
    function fill() {
      reset(); P.nb = true; nb.checked = true; var total = 0, g = 0;
      P.say("Lab program: set O_NONBLOCK, then write 1024 bytes at a time until write() fails.");
      while (g++ < 200) { var room = P.cap - P.len, k = Math.min(1024, room); if (room === 0 || (1024 <= 4096 && room < 1024)) break; P.len += k; total += k; }
      P.say("wrote " + total + " bytes, then write() said: pipe full (EAGAIN)"); draw();
    }
    el.append(LT.row(LT.field("Pipe size", capSel), LT.field("Bytes per call", nIn), h("label", nb, " O_NONBLOCK on the write end")), err, meter, cells, st,
      h("div.lt-acts", LT.btn("write()", function () { var k = n(); if (k) { P.write(k); draw(); } }, "primary"), LT.btn("read()", function () { var k = n(); if (k) { P.read(k); draw(); } }, "primary"), LT.btn("Close write end", function () { P.closeW(); draw(); }), LT.btn("Close read end", function () { P.closeR(); draw(); })),
      h("div.lt-acts", LT.btn("Run the lab's fill test", fill), LT.btn("Start again", reset, "ghost")), log,
      LT.note("A write of up to 4096 bytes (PIPE_BUF) goes in whole or not at all, so writers never mix their data."));
    reset();
  });

  /* =====================================================================
     Named pipe (FIFO): the lab's writer and reader, step by step
     ===================================================================== */
  var FW = ["mkfifo(fifo, 0666);", "fd = open(fifo, O_WRONLY);", "write(fd, \"Hello from program 1\", 21);", "write(fd, \"The FIFO is a file in /tmp\", 27);", "write(fd, \"bye\", 4);", "close(fd);", "return 0;"];
  var FR = ["mkfifo(fifo, 0666);", "fd = open(fifo, O_RDONLY);", "while ((n = read(fd, buf, 100)) > 0) print each string", "close(fd);", "unlink(fifo);", "return 0;"];
  var MSGS = ["Hello from program 1", "The FIFO is a file in /tmp", "bye"];
  function fifoSim(bug) {
    var S = { exists: false, data: [], w: { pc: 0, open: 0, out: [], blk: "" }, r: { pc: 0, open: 0, out: [], blk: "" }, bug: bug };
    function mk(side) { if (S.exists) side.out.push("(mkfifo: File exists, which is fine)"); else { S.exists = true; side.out.push("(mkfifo created /tmp/myfifo, type p)"); } side.pc++; }
    S.step = function (who) {
      var me = who === "w" ? S.w : S.r, other = who === "w" ? S.r : S.w;
      if (me.pc === 0) return mk(me);
      if (me.pc === 1) {
        if (!S.exists) { me.out.push("open: No such file or directory"); return; }
        if (other.open === 1) { me.open = other.open = 2; me.pc = other.pc = 2; me.blk = other.blk = ""; me.out.push("(open returned: the other end was waiting)"); other.out.push("(open returned)"); return; }
        me.open = 1; me.blk = "waiting in open() for a " + (who === "w" ? "reader" : "writer"); return;
      }
      if (who === "w") {
        if (me.pc >= 2 && me.pc <= 4) { if (S.r.pc > 2) { me.out.push("Killed by SIGPIPE: no reader"); me.pc = 7; return; } var m = MSGS[me.pc - 2]; S.data = S.data.concat(strBytes(m), [0]); me.out.push("sent: " + m); me.pc++; S.r.blk = S.r.blk && S.r.blk.indexOf("read") >= 0 ? "" : S.r.blk; return; }
        if (me.pc === 5) { me.pc++; me.open = 3; S.r.blk = ""; return; }
        if (me.pc === 6) { me.pc++; me.out.push("(writer ended)"); }
        return;
      }
      if (me.pc === 2) {
        if (S.data.length) {
          var n = Math.min(100, S.data.length), buf = S.data.slice(0, n); S.data = S.data.slice(n);
          me.out.push("(read returned " + n + " bytes)");
          if (S.bug) { var z = buf.indexOf(0); me.out.push("received: " + String.fromCharCode.apply(null, z < 0 ? buf : buf.slice(0, z))); }
          else { var i = 0; while (i < n) { var e = buf.indexOf(0, i); if (e < 0) e = n; me.out.push("received: " + String.fromCharCode.apply(null, buf.slice(i, e))); i = e + 1; } }
          me.blk = ""; return;
        }
        if (S.w.open === 3) { me.out.push("(read returned 0: the writer closed)"); me.pc = 3; me.blk = ""; return; }
        me.blk = "waiting in read(): the FIFO is empty"; return;
      }
      if (me.pc === 3) { me.pc++; return; }
      if (me.pc === 4) { S.exists = false; me.out.push("(unlink removed /tmp/myfifo)"); me.pc++; return; }
      if (me.pc === 5) { me.pc++; me.out.push("(reader ended)"); }
    };
    return S;
  }
  LT.osFifo = fifoSim;
  LT.register("os-fifo", function (el, cfg) {
    var S, view = h("div"), bug = !!cfg.bug, ls = h("p.lt-note");
    var mode = LT.select([["ok", "Reader prints every string in buf (lab code)"], ["bug", "Reader just does printf(\"%s\", buf)"]], bug ? "bug" : "ok", function () { bug = mode.value === "bug"; reset(); }, "Reader");
    function reset() { S = fifoSim(bug); draw(); }
    function draw() {
      var cols = h("div.oz-two");
      [["w", "Terminal 1: ./writer", FW], ["r", "Terminal 2: ./reader", FR]].forEach(function (x) {
        var s = S[x[0]];
        cols.appendChild(h("div", h("b", x[1]), codeBox(x[2], s.pc, !!s.blk), s.blk ? h("p.lt-note", h("span.oz-pill.wait", "blocked"), " " + s.blk) : null, h("div.oz-term2", s.out.join("\n") || "$"),
          LT.btn(x[0] === "w" ? "Step the writer" : "Step the reader", function () { S.step(x[0]); draw(); }, "primary")));
      });
      view.innerHTML = ""; view.append(cols, h("b", "Bytes in the FIFO now"), S.data.length ? byteCells(S.data, { idx: false }) : h("p.lt-note", "(empty)"));
      ls.textContent = "$ ls -l /tmp/myfifo  →  " + (S.exists ? "prw-r--r-- 1 me me 0 Dec 17 10:00 /tmp/myfifo   (type p, size always 0)" : "No such file or directory");
    }
    el.append(LT.row(LT.field("Reader version", mode)), view, ls, h("div.lt-acts", LT.btn("Write all three, then read", function () { reset(); for (var i = 0; i < 2; i++) { S.step("w"); S.step("r"); } S.step("w"); S.step("w"); S.step("w"); S.step("r"); draw(); }), LT.btn("Start again", reset, "ghost")),
      LT.note("Try stepping the writer three times before the reader reads: the bytes pile up and one read() gets several strings at once. A FIFO is a byte stream, so the '\\0' after each string is what tells them apart."));
    reset();
  });

  /* =====================================================================
     Bounded buffer with three semaphores (and the wrong order)
     ===================================================================== */
  function bbSim(N, wrong) {
    var S = { N: N, buf: [], slots: [], inn: 0, out: 0, sem: { mutex: 1, empty: N, full: 0 }, wait: { mutex: [], empty: [], full: [] }, next: 10, log: [], made: 0, got: 0 };
    for (var i = 0; i < N; i++) S.slots.push(null);
    S.prod = wrong ? ["item = next item;", "P(mutex);", "P(empty);", "buffer[in] = item; in = (in + 1) % N;", "V(mutex);", "V(full);"] : ["item = next item;", "P(empty);", "P(mutex);", "buffer[in] = item; in = (in + 1) % N;", "V(mutex);", "V(full);"];
    S.cons = ["P(full);", "P(mutex);", "item = buffer[out]; out = (out + 1) % N;", "V(mutex);", "V(empty);", "use(item);"];
    S.th = { P: { pc: 0, item: null, blk: null }, C: { pc: 0, item: null, blk: null } };
    function P(t, s) { if (S.sem[s] > 0) { S.sem[s]--; return true; } if (S.wait[s].indexOf(t) < 0) S.wait[s].push(t); S.th[t].blk = s; return false; }
    function V(s) { var w = S.wait[s].shift(); if (w) { S.th[w].blk = null; S.th[w].pc = (S.th[w].pc + 1) % 6; S.log.push("  V(" + s + ") wakes the " + (w === "P" ? "producer" : "consumer") + ": its P(" + s + ") completes."); } else S.sem[s]++; }
    S.step = function (t) {
      var T = S.th[t], line = (t === "P" ? S.prod : S.cons)[T.pc], nm = t === "P" ? "Producer" : "Consumer";
      if (T.blk) { S.log.push(nm + " is asleep in P(" + T.blk + ")."); return; }
      var m = /^P\((\w+)\)/.exec(line), v = /^V\((\w+)\)/.exec(line);
      if (m) { if (P(t, m[1])) { S.log.push(nm + ": " + line + " " + m[1] + " is now " + S.sem[m[1]] + "."); T.pc = (T.pc + 1) % 6; } else S.log.push(nm + ": " + line + " " + m[1] + " is 0, so it sleeps."); return; }
      if (v) { S.log.push(nm + ": " + line); V(v[1]); T.pc = (T.pc + 1) % 6; return; }
      if (t === "P" && T.pc === 0) { T.item = S.next; S.next += 10; S.log.push("Producer makes item " + T.item + "."); }
      else if (t === "P") { S.slots[S.inn] = T.item; S.log.push("Producer puts " + T.item + " in slot " + S.inn + "."); S.inn = (S.inn + 1) % N; S.made++; }
      else if (T.pc === 2) { T.item = S.slots[S.out]; S.slots[S.out] = null; S.log.push("Consumer takes " + T.item + " from slot " + S.out + "."); S.out = (S.out + 1) % N; S.got++; }
      else S.log.push("Consumer uses " + T.item + ".");
      T.pc = (T.pc + 1) % 6;
    };
    S.deadlock = function () { return S.th.P.blk && S.th.C.blk; };
    return S;
  }
  LT.osBB = bbSim;
  LT.register("os-bb", function (el, cfg) {
    var N = cfg.n || 5, wrong = false, S, view = h("div"), log = h("div.oz-term2"), rng = LT.rng(11);
    var nSl = LT.slider("Buffer slots N", 1, 6, 1, N, function (v) { N = v; reset(); });
    var ord = LT.select([["ok", "Correct: P(empty) then P(mutex)"], ["bad", "Wrong: P(mutex) then P(empty)"]], "ok", function () { wrong = ord.value === "bad"; reset(); }, "Producer order");
    function reset() { S = bbSim(N, wrong); S.log.push("Start: mutex = 1, empty = " + N + ", full = 0."); draw(); }
    function draw() {
      var cols = h("div.oz-two");
      [["P", "Producer", S.prod], ["C", "Consumer", S.cons]].forEach(function (x) { var T = S.th[x[0]]; cols.appendChild(h("div", h("b", x[1] + (T.blk ? ": asleep in P(" + T.blk + ")" : "")), codeBox(x[2], T.pc, !!T.blk), LT.btn("Step the " + x[1].toLowerCase(), function () { S.step(x[0]); draw(); }, "primary"))); });
      view.innerHTML = "";
      view.append(LT.stats([["mutex", S.sem.mutex], ["empty", S.sem.empty], ["full", S.sem.full], ["Produced", S.made], ["Consumed", S.got]]),
        h("div.oz-bytes", S.slots.map(function (x, i) { return h("span" + (x != null ? ".full" : ""), x != null ? String(x) : "·", h("small", (i === S.inn ? "in " : "") + (i === S.out ? "out" : "") || String(i))); })), cols,
        S.deadlock() ? h("p", h("b.lt-badc", "Deadlock: both are asleep and neither can wake the other.")) : "");
      log.textContent = S.log.slice(-12).join("\n"); log.scrollTop = 1e6;
    }
    function rand(k) { for (var i = 0; i < k && !S.deadlock(); i++) { var c = ["P", "C"].filter(function (t) { return !S.th[t].blk; }); S.step(c[Math.floor(rng() * c.length)]); } draw(); }
    function fillFirst() { reset(); var g = 0; while (!S.th.P.blk && g++ < 100) S.step("P"); S.log.push("The producer ran alone until it fell asleep."); draw(); }
    el.append(LT.row(nSl, LT.field("Producer order", ord)), view, h("div.lt-acts", LT.btn("10 random steps", function () { rand(10); }), LT.btn("Run the producer until it sleeps", fillFirst), LT.btn("Start again", reset, "ghost")), log,
      LT.note("With the wrong order, run the producer until the buffer is full: it sleeps in P(empty) while holding the mutex, so the consumer sleeps in P(mutex). Neither can go on."));
    reset();
  });

  /* =====================================================================
     One System V semaphore shared by three processes
     ===================================================================== */
  var SEMP = ["semop(id, &P, 1);      /* P: wait, -1 */", "printf(\"in the critical section\\n\");", "semop(id, &V, 1);      /* V: signal, +1 */", "exit(0);"];
  function semSim(init) {
    var S = { id: 4, key: "0x5300a203", val: init, gone: false, q: [], p: {}, log: ["semget(ftok(\".\", 'S'), 1, IPC_CREAT | 0666) returned 4", "semctl(4, 0, SETVAL, " + init + ")"] };
    ["A", "B", "C"].forEach(function (n) { S.p[n] = { pc: 0, blk: false, done: false }; });
    S.step = function (n) {
      var p = S.p[n];
      if (p.done) return S.log.push(n + " has ended.");
      if (p.blk) return S.log.push(n + " is asleep in semop(P), waiting for the value to rise above 0.");
      if (p.pc === 0) {
        if (S.gone) { S.log.push(n + ": semop P: Invalid argument (the set no longer exists)"); p.done = true; return; }
        if (S.val > 0) { S.val--; p.pc = 1; S.log.push(n + ": P succeeds, value now " + S.val); } else { p.blk = true; S.q.push(n); S.log.push(n + ": P finds 0, so " + n + " sleeps"); }
        return;
      }
      if (p.pc === 1) { p.pc = 2; return S.log.push(n + ": in the critical section"); }
      if (p.pc === 2) {
        if (S.gone) { S.log.push(n + ": semop V: Invalid argument"); p.done = true; return; }
        var w = S.q.shift(); p.pc = 3;
        if (w) { S.p[w].blk = false; S.p[w].pc = 1; S.log.push(n + ": V wakes " + w + ", whose P now completes (value stays 0)"); } else { S.val++; S.log.push(n + ": V, value now " + S.val); }
        return;
      }
      p.done = true; S.log.push(n + " exits.");
    };
    S.rm = function () { if (S.gone) return S.log.push("ipcrm: invalid id (4)"); S.gone = true; S.log.push("semctl(4, 0, IPC_RMID): the set is removed"); S.q.forEach(function (w) { S.p[w].blk = false; S.p[w].done = true; S.log.push(w + ": semop P: Identifier removed (EIDRM)"); }); S.q = []; };
    S.ipcs = function () { S.log.push("$ ipcs -s\n------ Semaphore Arrays --------\nkey        semid      owner      perms      nsems\n" + (S.gone ? "" : S.key + " 4          root       666        1")); };
    return S;
  }
  LT.osSem = semSim;
  LT.register("os-semp", function (el, cfg) {
    var init = cfg.init != null ? cfg.init : 1, S, view = h("div"), log = h("div.oz-term2");
    var iSel = LT.select([["0", "0 (everyone waits)"], ["1", "1 (a mutex)"], ["2", "2 (two at a time)"]], String(init), function () { init = +iSel.value; reset(); }, "Start value");
    function reset() { S = semSim(init); draw(); }
    function draw() {
      var cols = h("div.oz-two"), inCS = 0;
      ["A", "B", "C"].forEach(function (n) { var p = S.p[n]; if (p.pc === 1 || p.pc === 2) inCS++; cols.appendChild(h("div", h("b", "Process " + n + (p.done ? " (ended)" : p.blk ? " (asleep)" : "")), codeBox(SEMP, p.done ? 4 : p.pc, p.blk), LT.btn("Step " + n, function () { S.step(n); draw(); }, "primary"))); });
      view.innerHTML = "";
      view.append(LT.stats([["semval", S.gone ? "removed" : S.val], ["Waiting (semncnt)", S.q.join(", ") || "none"], ["In the critical section", inCS]]), cols);
      log.textContent = S.log.slice(-14).join("\n"); log.scrollTop = 1e6;
    }
    el.append(LT.row(LT.field("Start value (SETVAL)", iSel)), view, h("div.lt-acts", LT.btn("ipcs -s", function () { S.ipcs(); draw(); }), LT.btn("ipcrm -s 4", function () { S.rm(); draw(); }), LT.btn("Start again", reset, "ghost")), log,
      LT.note("The kernel keeps the value and the queue of sleepers. A V with a sleeper waiting wakes it instead of raising the value. The set stays in the kernel after the programs end, until IPC_RMID or ipcrm."));
    reset();
  });

  /* =====================================================================
     System V message queue: msgsnd and msgrcv with types
     ===================================================================== */
  function mqSim() {
    var Q = { msgs: [], bytes: 0, max: 16384, pid: 22658, lspid: 0, lrpid: 0, gone: false, rcvWait: null, sndWait: null, log: [] };
    Q.pick = function (t) {
      if (t === 0) return Q.msgs.length ? 0 : -1;
      if (t > 0) { for (var i = 0; i < Q.msgs.length; i++) if (Q.msgs[i].type === t) return i; return -1; }
      var best = -1; for (i = 0; i < Q.msgs.length; i++) if (Q.msgs[i].type <= -t && (best < 0 || Q.msgs[i].type < Q.msgs[best].type)) best = i; return best;
    };
    Q.send = function (type, text, size, nowait) {
      if (Q.gone) return Q.log.push("msgsnd: Invalid argument (the queue was removed)");
      if (!(type > 0)) return Q.log.push("msgsnd: Invalid argument (mtype must be greater than 0)");
      var pid = Q.pid++;
      text = text || "message 1 of type " + type + " from pid " + pid; size = size || text.length + 1;
      if (Q.bytes + size > Q.max) {
        if (nowait) return Q.log.push("msgsnd: Resource temporarily unavailable (EAGAIN): " + Q.bytes + " + " + size + " > " + Q.max + " bytes");
        Q.sndWait = { type: type, text: text, size: size, pid: pid }; return Q.log.push("The producer sleeps inside msgsnd: the queue is full.");
      }
      Q.msgs.push({ type: type, text: text, size: size }); Q.bytes += size; Q.lspid = pid;
      Q.log.push("Producer sent: " + text);
      if (Q.rcvWait != null) { var t = Q.rcvWait, i = Q.pick(t); if (i >= 0) { Q.rcvWait = null; Q.log.push("  The sleeping consumer wakes up:"); Q.take(i); } }
    };
    Q.take = function (i) {
      var m = Q.msgs.splice(i, 1)[0]; Q.bytes -= m.size; Q.lrpid = Q.pid++;
      Q.log.push("Consumer received (type " + m.type + ", " + m.size + " bytes): " + m.text);
      if (Q.sndWait && Q.bytes + Q.sndWait.size <= Q.max) { var w = Q.sndWait; Q.sndWait = null; Q.msgs.push({ type: w.type, text: w.text, size: w.size }); Q.bytes += w.size; Q.lspid = w.pid; Q.log.push("  There is room again: the sleeping producer's msgsnd completes."); }
      return m;
    };
    Q.recv = function (t, nowait) {
      if (Q.gone) return Q.log.push("msgrcv: Invalid argument (the queue was removed)");
      var i = Q.pick(t);
      if (i >= 0) return Q.take(i);
      if (nowait) { Q.log.push("msgrcv: No message of desired type (ENOMSG)"); return null; }
      Q.rcvWait = t; Q.log.push("No message matches type " + t + ", so the consumer sleeps inside msgrcv."); return null;
    };
    Q.stat = function () { return "queue 2: " + Q.msgs.length + " message(s), " + Q.bytes + " of " + Q.max + " bytes used, last send by pid " + Q.lspid + ", last receive by pid " + Q.lrpid; };
    Q.rm = function () { if (Q.gone) return Q.log.push("msgctl: Invalid argument"); Q.gone = true; Q.msgs = []; Q.bytes = 0; Q.log.push("msgctl(2, IPC_RMID): the queue and all its messages are gone" + (Q.rcvWait != null || Q.sndWait ? "; the sleeping process gets EIDRM" : "")); Q.rcvWait = null; Q.sndWait = null; };
    return Q;
  }
  LT.osMq = mqSim;
  LT.register("os-mq", function (el, cfg) {
    var Q, view = h("div"), log = h("div.oz-term2"), err = LT.err();
    var tIn = LT.input("5", { size: 4, label: "Type to send" }), rIn = LT.input("5", { size: 4, label: "Type to receive" });
    var nw = h("input", { type: "checkbox", "aria-label": "IPC_NOWAIT" }); nw.checked = true;
    function num(inp, pos) { var v = String(inp.value).trim(); if (!/^-?\d+$/.test(v) || Math.abs(+v) > 1e6) { err.textContent = "Type a whole number" + (pos ? " greater than 0" : "") + "."; return null; } err.textContent = ""; return +v; }
    function reset() { Q = mqSim(); Q.log.push("msgget(ftok(\".\", 'Q'), IPC_CREAT | 0666) returned 2"); draw(); }
    function draw() {
      view.innerHTML = "";
      view.append(h("p.lt-note", Q.gone ? "The queue has been removed." : Q.stat()),
        h("div.oz-meter", h("i", { style: { width: (Q.bytes / Q.max * 100) + "%" } })),
        Q.msgs.length ? LT.table(["#", "type", "bytes", "text"], Q.msgs.slice(0, 8).map(function (m, i) { return [i + 1, m.type, m.size, LT.esc(m.text)]; }).concat(Q.msgs.length > 8 ? [["...", "", "", (Q.msgs.length - 8) + " more"]] : []), { caption: "The queue, oldest first", hi: function (i) { var t = String(rIn.value).trim(); return /^-?\d+$/.test(t) && i === Q.pick(+t); } }) : h("p.lt-note", "(no messages)"),
        pills([["consumer " + (Q.rcvWait != null ? "asleep in msgrcv" : "not waiting"), Q.rcvWait != null ? "wait" : ""], ["producer " + (Q.sndWait ? "asleep in msgsnd" : "not waiting"), Q.sndWait ? "wait" : ""]]));
      log.textContent = Q.log.slice(-14).join("\n"); log.scrollTop = 1e6;
    }
    rIn.addEventListener("input", draw);
    function preset() { reset(); [3, 1, 2, 3].forEach(function (t) { Q.send(t); }); Q.log.push(Q.stat()); draw(); }
    function fill() { var k = 0; while (!Q.gone && Q.bytes + 1000 <= Q.max) { Q.send(1, "1000 bytes of data", 1000, true); Q.log.pop(); k++; } Q.log.push("sent " + k + " messages of 1000 bytes, then msgsnd failed: Resource temporarily unavailable"); k = 0; while (!Q.gone && Q.bytes + 10 <= Q.max) { Q.send(1, "10 bytes", 10, true); Q.log.pop(); k++; } Q.log.push("sent " + k + " messages of 10 bytes, then msgsnd failed: Resource temporarily unavailable"); draw(); }
    el.append(LT.row(LT.field("mtype to send", tIn), LT.btn("msgsnd", function () { var t = num(tIn, 1); if (t != null) { if (t < 1) { err.textContent = "mtype must be greater than 0."; return; } Q.send(t); draw(); } }, "primary"), LT.field("type for msgrcv", rIn, "0 any, 5 exactly 5, -3 lowest up to 3"), h("label", nw, " IPC_NOWAIT"), LT.btn("msgrcv", function () { var t = num(rIn); if (t != null) { Q.recv(t, nw.checked); draw(); } }, "primary")), err,
      view, h("div.lt-acts", LT.btn("Send types 3, 1, 2, 3", preset), LT.btn("Fill the queue (qctl fill)", fill), LT.btn("msgctl IPC_RMID", function () { Q.rm(); draw(); }), LT.btn("New empty queue", reset, "ghost")), log,
      LT.note("The highlighted row is the message msgrcv would take now with the type you typed. Within one type, messages leave in the order they arrived."));
    reset();
  });

  /* =====================================================================
     TCP sockets: server and client calls in any order
     ===================================================================== */
  function sockSim(busy) {
    var S = { srv: { fd: 0, st: "", port: 0, blk: "", cfd: 0, inbuf: [], last: [] }, cli: { fd: 0, st: "", blk: "", inbuf: [] }, backlog: 0, cliClosed: false, srvClosed: false, busy: busy, sl: [], cl: [] };
    var s = S.srv, c = S.cli;
    function sv(x) { S.sl.push(x); } function cv(x) { S.cl.push(x); }
    S.do = function (who, op, msg) {
      if (who === "s") {
        if (op === "socket") { if (s.fd) return sv("(already have socket 3)"); s.fd = 3; s.st = "created"; return sv("socket() returned 3"); }
        if (!s.fd) return sv(op + ": Bad file descriptor (call socket() first)");
        if (op === "bind") { if (s.st !== "created") return sv("bind: Invalid argument (already bound)"); if (S.busy) return sv("bind: Address already in use"); s.st = "bound"; s.port = 8888; return sv("bind() to port 8888: ok"); }
        if (op === "listen") { if (s.st === "listening") return sv("(already listening)"); if (s.st === "created") { s.port = 40000 + Math.floor(Math.random() * 20000); sv("listen() without bind(): the kernel picked port " + s.port + ", and no client knows it"); } else sv("listen(3, 3): waiting for connections"); s.st = "listening"; return; }
        if (op === "accept") { if (s.st !== "listening") return sv("accept: Invalid argument (not listening)"); if (s.cfd) return sv("(this simple server serves one client)"); if (S.backlog) { S.backlog = 0; s.cfd = 4; return sv("accept() returned 4: Connection accepted"); } s.blk = "accept"; return sv("accept() blocks: no client yet"); }
        if (op === "recv") {
          if (!s.cfd) return sv("recv: Bad file descriptor (no connection accepted)");
          if (s.inbuf.length) { var n = s.inbuf.length; s.last = s.inbuf; s.inbuf = []; return sv("recv() returned " + n + " bytes: " + JSON.stringify(String.fromCharCode.apply(null, s.last))); }
          if (S.cliClosed) { s.blk = ""; return sv("recv() returned 0: Client disconnected"); }
          s.blk = "recv"; return sv("recv() blocks: no data yet");
        }
        if (op === "send") { if (!s.cfd) return sv("send: Bad file descriptor"); if (!s.last.length) return sv("(nothing received yet to echo)"); if (S.cliClosed) return sv("send: Broken pipe (the client has gone)"); c.inbuf = c.inbuf.concat(s.last); sv("send() " + s.last.length + " bytes back"); if (c.blk) { c.blk = ""; S.do("c", "recv"); } return; }
        if (op === "close") { s.fd = 0; s.cfd = 0; s.st = ""; s.blk = ""; S.srvClosed = true; return sv("close(): server sockets closed"); }
      }
      if (op === "socket") { if (c.fd) return cv("(already have socket 3)"); c.fd = 3; c.st = "created"; return cv("socket() returned 3"); }
      if (!c.fd) return cv(op + ": Bad file descriptor (call socket() first)");
      if (op === "connect") {
        if (c.st === "connected") return cv("connect: Transport endpoint is already connected");
        if (S.busy || !(s.st === "listening" && s.port === 8888)) return cv("connect: Connection refused (nothing is listening on port 8888)");
        c.st = "connected"; cv("Connected (the kernel finished the handshake" + (s.blk === "accept" ? ")" : "; the connection waits in the backlog until accept)"));
        if (s.blk === "accept") { s.blk = ""; s.cfd = 4; sv("accept() returned 4: Connection accepted"); } else S.backlog = 1;
        return;
      }
      if (op === "send") { if (c.st !== "connected") return cv("send: Broken pipe or not connected"); var b = strBytes(msg); s.inbuf = s.inbuf.concat(b); cv("send() " + b.length + " bytes: " + JSON.stringify(msg)); if (s.blk === "recv") { s.blk = ""; S.do("s", "recv"); } return; }
      if (op === "recv") { if (c.st !== "connected") return cv("recv: not connected"); if (c.inbuf.length) { var r = String.fromCharCode.apply(null, c.inbuf); c.inbuf = []; return cv("Server reply : " + r); } if (S.srvClosed) return cv("recv() returned 0: server closed the connection"); c.blk = "recv"; return cv("recv() blocks: waiting for the reply"); }
      if (op === "close") { c.fd = 0; c.st = "closed"; S.cliClosed = true; cv("close()"); if (s.blk === "recv") { s.blk = ""; sv("recv() returned 0: Client disconnected"); } }
    };
    return S;
  }
  LT.osSock = sockSim;
  LT.register("os-sock", function (el, cfg) {
    var S, view = h("div"), msg = LT.input(cfg.msg || "hello", { size: 12, label: "Message" });
    var busy = h("input", { type: "checkbox", "aria-label": "Port 8888 already in use" }); busy.addEventListener("change", reset);
    function reset() { S = sockSim(busy.checked); draw(); }
    function draw() {
      var cols = h("div.oz-two");
      cols.appendChild(h("div", h("b", "Server"), pills([[S.srv.st || "no socket", S.srv.st === "listening" ? "on" : ""], [S.srv.cfd ? "client on fd 4" : "no client", S.srv.cfd ? "on" : ""]].concat(S.srv.blk ? [["blocked in " + S.srv.blk + "()", "wait"]] : [])),
        h("div.lt-acts", ["socket", "bind", "listen", "accept", "recv", "send", "close"].map(function (o) { return LT.btn(o + "()", function () { S.do("s", o); draw(); }); })), h("div.oz-term2", S.sl.join("\n") || "$ ./server")));
      cols.appendChild(h("div", h("b", "Client"), pills([[S.cli.st || "no socket", S.cli.st === "connected" ? "on" : ""]].concat(S.cli.blk ? [["blocked in recv()", "wait"]] : [])),
        h("div.lt-acts", ["socket", "connect", "send", "recv", "close"].map(function (o) { return LT.btn(o + "()", function () { S.do("c", o, msg.value || "hi"); draw(); }); })), h("div.oz-term2", S.cl.join("\n") || "$ ./client")));
      view.innerHTML = ""; view.append(cols, h("p.lt-note", "Bytes on their way to the server: " + (S.srv.inbuf.length ? JSON.stringify(String.fromCharCode.apply(null, S.srv.inbuf)) : "none") + ". To the client: " + (S.cli.inbuf.length ? JSON.stringify(String.fromCharCode.apply(null, S.cli.inbuf)) : "none") + "."));
    }
    function happy() { reset(); [["s", "socket"], ["s", "bind"], ["s", "listen"], ["s", "accept"], ["c", "socket"], ["c", "connect"], ["c", "send"], ["s", "recv"], ["s", "send"], ["c", "recv"], ["c", "close"], ["s", "recv"]].forEach(function (x) { S.do(x[0], x[1], msg.value || "hi"); }); draw(); }
    el.append(LT.row(LT.field("Client message", msg), h("label", busy, " Another program already uses port 8888")), view,
      h("div.lt-acts", LT.btn("Play the normal order", happy, "primary"), LT.btn("Start again", reset, "ghost")),
      LT.note("Try connect() before the server listens, accept() before listen(), or two send() calls before one recv(): TCP is a byte stream, so the server may get both messages in one piece."));
    reset();
  });

  /* =====================================================================
     The echo bug from Lab 13: strlen on an old buffer, no '\0' from recv
     ===================================================================== */
  function echoSim(fixed) {
    var E = { fixed: fixed, sbuf: [], cbuf: [], log: [] }, i;
    for (i = 0; i < 16; i++) { E.sbuf.push(0); E.cbuf.push(0); }
    if (!fixed) E.cbuf[5] = 0x7f;
    E.send = function (word) {
      var b = strBytes(word).slice(0, 14), n = b.length, k, out;
      for (k = 0; k < n; k++) E.sbuf[k] = b[k];
      if (fixed) out = E.sbuf.slice(0, n); else { var z = E.sbuf.indexOf(0); out = E.sbuf.slice(0, z < 0 ? 16 : z); }
      for (k = 0; k < out.length; k++) E.cbuf[k] = out[k];
      if (fixed) E.cbuf[out.length] = 0;
      var z2 = E.cbuf.indexOf(0), shown = E.cbuf.slice(0, z2 < 0 ? 16 : z2);
      E.log.push("client sends " + n + " bytes \"" + word + "\"; server recv returns " + n + ", sends back " + out.length + (fixed ? " (n)" : " (strlen of its buffer)") + "; client prints: " + shown.map(function (c) { return c >= 32 && c < 127 ? String.fromCharCode(c) : "<0x" + hex2(c) + ">"; }).join(""));
      E.lastN = n; E.lastOut = out.length;
      return shown;
    };
    return E;
  }
  LT.osEcho = echoSim;
  LT.register("os-echo", function (el, cfg) {
    var E, fixed = false, view = h("div"), log = h("div.oz-term2"), inp = LT.input("hello", { size: 14, label: "Word to send" }), err = LT.err();
    var mode = LT.select([["bug", "First version (strlen, no '\\0')"], ["fix", "Corrected version (echo n bytes, add '\\0')"]], "bug", function () { fixed = mode.value === "fix"; reset(); }, "Programs");
    function reset() { E = echoSim(fixed); draw(); }
    function draw() {
      view.innerHTML = "";
      view.append(h("b", "Server: client_message[ ] (first 16 bytes)"), byteCells(E.sbuf, { mark: function (i) { return i < E.lastN ? "new" : null; } }), h("b", "Client: server_reply[ ] (first 16 bytes)"), byteCells(E.cbuf, { mark: function (i, b) { return i < E.lastOut ? "new" : b && b !== 0 && (b < 32 || b > 126) ? "odd" : null; } }));
      log.textContent = E.log.join("\n") || "(send a word)";
    }
    function send(w) { w = String(w); if (!w || w.length > 14 || /[^\x20-\x7e]/.test(w)) { err.textContent = "Type 1 to 14 plain characters."; return; } err.textContent = ""; E.send(w); draw(); }
    el.append(LT.row(LT.field("Programs", mode), LT.field("Word", inp), LT.btn("Send", function () { send(inp.value); }, "primary")), err, view,
      h("div.lt-acts", LT.btn("Send hello then hi", function () { reset(); send("hello"); send("hi"); }), LT.btn("Start again", reset, "ghost")), log,
      LT.note("recv() only says how many bytes arrived; it does not clear the old bytes after them and does not add a '\\0'."));
    reset();
  });

  /* =====================================================================
     Byte order: little endian, big endian, htonl and htons
     ===================================================================== */
  function toBytes(v, size, big) { var b = []; for (var i = 0; i < size; i++) b.push(Number((BigInt(v) >> BigInt(8 * i)) & 255n)); return big ? b.reverse() : b; }
  function fromBytes(b, big) { var a = big ? b : b.slice().reverse(), v = 0n; a.forEach(function (x) { v = v * 256n + BigInt(x); }); return v; }
  function parseNum(s, size) {
    s = String(s).trim(); var v;
    if (/^0x[0-9a-f]+$/i.test(s)) v = BigInt(s); else if (/^-?\d+$/.test(s)) v = BigInt(s); else return null;
    var lim = 1n << BigInt(8 * size);
    if (v < -(lim / 2n) || v >= lim) return null;
    return v < 0n ? v + lim : v;
  }
  LT.osEndian = { toBytes: toBytes, fromBytes: fromBytes, parse: parseNum };
  LT.register("os-endian", function (el, cfg) {
    var size = cfg.size || 4, inp = LT.input(cfg.value || "0x12345678", { size: 14, label: "Value", on: draw }), err = LT.err(), view = h("div");
    var sSel = LT.select([["4", "32 bits (uint32_t, htonl)"], ["2", "16 bits (uint16_t, htons)"]], String(size), function () { var nsz = +sSel.value, v = parseNum(inp.value, size); size = nsz; if (v != null && parseNum(inp.value, size) == null) inp.value = "0x" + (v & ((1n << BigInt(8 * size)) - 1n)).toString(16).toUpperCase(); draw(); }, "Size");
    function hx(v) { return "0x" + v.toString(16).toUpperCase().padStart(size * 2, "0"); }
    function draw() {
      var v = parseNum(inp.value, size);
      view.innerHTML = "";
      if (v == null) { err.textContent = "Type a whole number or hex like 0x1F90 that fits in " + size * 8 + " bits."; return; }
      err.textContent = "";
      var le = toBytes(v, size, false), be = toBytes(v, size, true), sw = fromBytes(le, true), fn = size === 4 ? "htonl" : "htons";
      function mem(b) { return h("div.oz-bytes", b.map(function (x, i) { return h("span", hex2(x), h("small", "+" + i)); })); }
      view.append(LT.stats([["Value", v.toString() + " = " + hx(v)]]),
        h("b", "In memory on a little endian machine (x86): lowest byte first"), mem(le),
        h("b", "In memory on a big endian machine, and on the network: highest byte first"), mem(be),
        LT.table(["On this machine", fn + "(" + hx(v) + ")", "Bytes sent"], [["little endian (x86)", hx(sw) + " = " + sw, be.map(hex2).join(" ")], ["big endian", hx(v) + " (no change)", be.map(hex2).join(" ")]]),
        h("p.lt-note", "Without " + fn + ", an x86 machine sends " + le.map(hex2).join(" ") + ", and the other side reads " + hx(sw) + " = " + sw + "." + (size === 2 && v === 8888n ? " That is why bind() with port 8888 but no htons would really listen on port " + sw + "." : "")));
    }
    el.append(LT.row(LT.field("Value (decimal or 0x hex)", inp), LT.field("Size", sSel), LT.btn("Port 8888", function () { sSel.value = "2"; size = 2; inp.value = "8888"; draw(); }), LT.btn("0x12345678", function () { sSel.value = "4"; size = 4; inp.value = "0x12345678"; draw(); })), err, view);
    draw();
  });

  /* =====================================================================
     Integer and character increment across machines (Lab 15)
     ===================================================================== */
  function incr(n, cliBig, srvBig, conv) {
    var u = (n | 0) >>> 0, sent = conv ? toBytes(u, 4, true) : toBytes(u, 4, cliBig);
    var srvSees = Number(BigInt.asIntN(32, fromBytes(sent, conv ? true : srvBig)));
    var res = (srvSees + 1) | 0, back = conv ? toBytes(res >>> 0, 4, true) : toBytes(res >>> 0, 4, srvBig);
    var cliSees = Number(BigInt.asIntN(32, fromBytes(back, conv ? true : cliBig)));
    return { sent: sent, srvSees: srvSees, res: res, back: back, cliSees: cliSees };
  }
  LT.osIncr = incr;
  LT.register("os-incr", function (el, cfg) {
    var view = h("div"), err = LT.err(), cIn = LT.input("A", { size: 3, label: "Character" }), cOut = h("div");
    var nIn = LT.input("41", { size: 12, label: "Integer" });
    var cE = LT.select([["le", "little endian (x86)"], ["be", "big endian"]], "le", draw, "Client"), sE = LT.select([["le", "little endian (x86)"], ["be", "big endian"]], cfg.server || "be", draw, "Server");
    var conv = h("input", { type: "checkbox", "aria-label": "Use htonl and ntohl" }); conv.checked = true; conv.addEventListener("change", draw);
    nIn.addEventListener("input", draw); cIn.addEventListener("input", draw);
    function draw() {
      var ch = cIn.value;
      cOut.innerHTML = "";
      if (ch.length === 1 && ch.charCodeAt(0) < 128) { var k = ch.charCodeAt(0), nx = (k + 1) << 24 >> 24; cOut.append(h("p", "'" + ch + "' is " + k + ". The server sends back " + nx + (nx >= 32 && nx < 127 ? " = '" + String.fromCharCode(nx) + "'" : nx === 127 ? " (DEL, not printable)" : " (as a signed char)") + ". One byte, so byte order does not matter.")); }
      else cOut.append(h("p.lt-errmsg", "Type exactly one plain character."));
      var s = String(nIn.value).trim();
      view.innerHTML = "";
      if (!/^-?\d+$/.test(s) || +s > 2147483647 || +s < -2147483648) { err.textContent = "Type a whole number from -2147483648 to 2147483647."; return; }
      err.textContent = "";
      var r = incr(+s, cE.value === "be", sE.value === "be", conv.checked), ok = r.cliSees === ((+s + 1) | 0);
      view.append(LT.table(["Step", "Bytes", "Value"], [["client sends " + s, r.sent.map(hex2).join(" "), conv.checked ? "htonl(" + s + ")" : "raw memory"], ["server reads", r.sent.map(hex2).join(" "), String(r.srvSees)], ["server adds 1, sends", r.back.map(hex2).join(" "), String(r.res)], ["client reads", r.back.map(hex2).join(" "), String(r.cliSees)]]),
        h("p", h("b", { class: ok ? "lt-good" : "lt-badc" }, ok ? "The client gets " + r.cliSees + ", as expected." : "The client gets " + r.cliSees + " instead of " + ((+s + 1) | 0) + ": the two machines read the 4 bytes in different orders.")));
    }
    el.append(h("h4", "Character server (port 8889)"), LT.row(LT.field("Character", cIn)), cOut, h("h4", "Integer server (port 8890)"), LT.row(LT.field("Integer", nIn), LT.field("Client machine", cE), LT.field("Server machine", sE), h("label", conv, " htonl before send, ntohl after recv")), err, view,
      LT.note("Try 2147483647: the server adds 1 to an int32_t and it wraps round to -2147483648."));
    draw();
  });

  /* =====================================================================
     Iterative and concurrent servers: a timeline of clients
     ===================================================================== */
  function servers(cl) {
    var it = [], t = 0;
    cl.forEach(function (c) { var s = Math.max(t, c.at); it.push({ at: c.at, s: s, e: s + c.d }); t = s + c.d; });
    var co = cl.map(function (c) { return { at: c.at, s: c.at, e: c.at + c.d }; });
    function sum(a) { return { end: Math.max.apply(null, a.map(function (x) { return x.e; })), wait: a.reduce(function (z, x) { return z + x.s - x.at; }, 0) / a.length, turn: a.reduce(function (z, x) { return z + x.e - x.at; }, 0) / a.length }; }
    return { it: it, co: co, its: sum(it), cos: sum(co) };
  }
  LT.osServers = servers;
  LT.register("os-servers", function (el, cfg) {
    var inp = LT.input(cfg.clients || "0 1, 0 1, 0 1", { size: 28, label: "Clients" }), err = LT.err(), view = h("div");
    function draw() {
      var parts = String(inp.value).split(",").map(function (x) { return x.trim(); }).filter(Boolean), cl = [];
      for (var i = 0; i < parts.length; i++) { var m = /^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/.exec(parts[i]); if (!m || +m[2] <= 0 || +m[1] > 100 || +m[2] > 100) { err.textContent = "Write each client as arrival and seconds of work, like 0 1, separated by commas."; view.innerHTML = ""; return; } cl.push({ at: +m[1], d: +m[2] }); }
      if (!cl.length || cl.length > 8) { err.textContent = "Give 1 to 8 clients."; view.innerHTML = ""; return; }
      err.textContent = "";
      var r = servers(cl), T = Math.max(r.its.end, 1);
      function lane(title, list) { return h("div", h("b", title), list.map(function (x, k) { return h("div", h("b", "client " + (k + 1)), h("div.tr", h("i.w", { style: { left: (x.at / T * 100) + "%", width: ((x.s - x.at) / T * 100) + "%" } }), h("i.s", { style: { left: (x.s / T * 100) + "%", width: ((x.e - x.s) / T * 100) + "%" } }))); })); }
      view.innerHTML = "";
      view.append(h("div.oz-tl", lane("Iterative: one client at a time", r.it), lane("Concurrent: a thread (or process) per client", r.co)),
        LT.table(["Server", "All done at", "Average wait", "Average time per client"], [["iterative", LT.fmt(r.its.end, 2) + " s", LT.fmt(r.its.wait, 2) + " s", LT.fmt(r.its.turn, 2) + " s"], ["concurrent", LT.fmt(r.cos.end, 2) + " s", LT.fmt(r.cos.wait, 2) + " s", LT.fmt(r.cos.turn, 2) + " s"]]),
        LT.note("Pink: connected but waiting in the backlog. Green: being served. The work here is mostly waiting for the network, so threads can overlap even on one CPU."));
    }
    inp.addEventListener("input", draw);
    el.append(LT.row(LT.field("Clients (arrival seconds, work seconds)", inp), LT.btn("Lab: 3 clients at once", function () { inp.value = "0 1, 0 1, 0 1"; draw(); }), LT.btn("Staggered", function () { inp.value = "0 3, 1 1, 2 0.5, 2.5 1"; draw(); })), err, view);
    draw();
  });
})();
