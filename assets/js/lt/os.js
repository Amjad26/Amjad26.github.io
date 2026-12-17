/* os.js: Operating Systems labs: a Linux terminal simulator (in-memory file system, a small bash with pipes and
   redirection) and a permissions calculator. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("os", [
    ".oz-term{background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:.82rem;line-height:1.4;height:19rem;overflow:auto;padding:.5rem .6rem;cursor:text}",
    ".oz-term .ln{white-space:pre-wrap;word-break:break-word;margin:0}",
    ".oz-term .pr{color:var(--teal)} .oz-term .er{color:var(--rose)} .oz-term .dim{color:var(--paper-dim)}",
    ".oz-term .inl{display:flex;gap:.4rem;align-items:baseline} .oz-term input{flex:1 1 auto;min-width:4rem;background:transparent!important;border:0!important;outline:0!important;color:var(--paper);font:inherit;padding:0!important}",
    ".oz-chk{list-style:none;padding:0;margin:.4rem 0;display:flex;flex-direction:column;gap:.25rem;font-size:.86rem}",
    ".oz-chk li{display:flex;gap:.45rem;align-items:baseline;flex-wrap:wrap}",
    ".oz-chk li::before{content:'';flex:0 0 .8rem;height:.8rem;border:1.5px solid var(--paper-dim);border-radius:3px;transform:translateY(2px)}",
    ".oz-chk li.ok::before{background:var(--teal);border-color:var(--teal)} .oz-chk li.ok>span{color:var(--paper-dim);text-decoration:line-through}",
    ".oz-chk code{cursor:pointer;border:1px dashed var(--line);border-radius:5px;padding:0 .3rem;font-size:.8rem}",
    ".oz-keys{display:flex;flex-wrap:wrap;gap:.3rem;margin:.3rem 0}",
    ".oz-grid{display:grid;gap:.3rem;font-family:var(--mono);font-size:.84rem}",
    ".oz-bit{display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;border:1.5px solid var(--line);border-radius:6px;cursor:pointer;font-family:var(--mono);background:transparent;color:var(--paper-dim)}",
    ".oz-bit.on{border-color:var(--accent);color:var(--ink);background:var(--accent)}",
  ].join("\n"));

  /* =====================================================================
     Terminal simulator: an in-memory file system and a small bash
     ===================================================================== */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function pad(s, n, right) { s = String(s); while (s.length < n) s = right ? s + " " : " " + s; return s; }
  function now() { return new Date(); }
  function lsDate(d) { return MON[d.getMonth()] + " " + pad(d.getDate(), 2) + " " + pad(d.getHours(), 2).replace(" ", "0") + ":" + pad(d.getMinutes(), 2).replace(" ", "0"); }
  function isoMin(d) { function z(x) { return ("0" + x).slice(-2); } return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()); }
  function permStr(n) {
    var t = { d: "d", f: "-", l: "l", p: "p" }[n.t], m = n.t === "l" ? 511 : n.mode, s = t, r = "rwxrwxrwx";
    for (var i = 0; i < 9; i++) s += (m >> (8 - i)) & 1 ? r[i] : "-";
    if (m & 512) s = s.slice(0, 9) + (m & 1 ? "t" : "T");
    return s;
  }
  function globRe(p) { return new RegExp("^" + p.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".").replace(/\[!/g, "[^") + "$"); }

  function FS(user) {
    this.user = user || "me"; this.next = 828400; this.nodes = {};
    this.root = this.mk("d", 493); this.root.kids = {};
    this.home = "/home/" + this.user;
  }
  FS.prototype.mk = function (t, mode) {
    var n = { ino: this.next++, t: t, mode: mode, mt: now(), nl: 1 };
    if (t === "d") n.kids = {}; else n.data = "";
    this.nodes[n.ino] = n; return n;
  };
  FS.prototype.norm = function (cwd, p) {
    if (p === "~" || p.indexOf("~/") === 0) p = this.home + p.slice(1);
    if (p[0] !== "/") p = cwd + "/" + p;
    var out = [];
    p.split("/").forEach(function (c) { if (!c || c === ".") return; if (c === "..") out.pop(); else out.push(c); });
    return "/" + out.join("/");
  };
  // walk an absolute, normalised path; follow: follow a symlink in the last part
  FS.prototype.walk = function (abs, follow, depth) {
    depth = depth || 0;
    var parts = abs.split("/").filter(Boolean), cur = this.root, path = "";
    for (var i = 0; i < parts.length; i++) {
      if (cur.t !== "d") return { err: "Not a directory" };
      var ino = cur.kids[parts[i]];
      if (ino == null) return { err: "No such file or directory", missing: i === parts.length - 1, dir: cur, name: parts[i], dirPath: path || "/" };
      var n = this.nodes[ino];
      if (n.t === "l" && (i < parts.length - 1 || follow)) {
        if (depth > 8) return { err: "Too many levels of symbolic links" };
        var r = this.walk(this.norm(path || "/", n.target), true, depth + 1);
        if (r.err) return { err: r.err };
        n = r.node; path = r.path === "/" ? "" : r.path;
      } else path += "/" + parts[i];
      cur = n;
    }
    return { node: cur, path: path || "/" };
  };
  FS.prototype.get = function (cwd, p, follow) { return this.walk(this.norm(cwd, p), follow !== false); };
  // parent directory and base name of a path, for create/remove
  FS.prototype.parent = function (cwd, p) {
    var abs = this.norm(cwd, p), i = abs.lastIndexOf("/"), dp = abs.slice(0, i) || "/", name = abs.slice(i + 1);
    var r = this.walk(dp, true);
    if (r.err) return { err: r.err };
    if (r.node.t !== "d") return { err: "Not a directory" };
    if (!name) return { err: "Invalid name" };
    return { dir: r.node, name: name, dirPath: r.path };
  };
  FS.prototype.nlink = function (n) {
    if (n.t !== "d") return n.nl;
    var c = 2, self = this; Object.keys(n.kids).forEach(function (k) { if (self.nodes[n.kids[k]].t === "d") c++; });
    return c;
  };
  FS.prototype.size = function (n) { return n.t === "d" ? 4096 : n.t === "l" ? n.target.length : n.t === "p" ? 0 : (n.size != null ? n.size : utf8len(n.data)); };
  function utf8len(s) { var c = 0; for (var i = 0; i < s.length; i++) { var k = s.charCodeAt(i); c += k < 128 ? 1 : k < 2048 ? 2 : 3; } return c; }
  FS.prototype.clone = function (n) { // deep copy (new inodes)
    var c = this.mk(n.t, n.mode), self = this;
    ["data", "kind", "target", "size", "runs", "meta"].forEach(function (k) { if (n[k] != null) c[k] = n[k]; });
    if (n.t === "d") Object.keys(n.kids).forEach(function (k) { c.kids[k] = self.clone(self.nodes[n.kids[k]]).ino; });
    return c;
  };
  FS.prototype.unlink = function (dir, name) { var n = this.nodes[dir.kids[name]]; delete dir.kids[name]; if (n) n.nl--; dir.mt = now(); };
  // put a file into the tree: path (absolute or ~), spec = string (text), null (folder) or {data, kind, mode, link, size, runs, fifo}
  FS.prototype.put = function (path, spec) {
    var abs = this.norm("/", path), parts = abs.split("/").filter(Boolean), cur = this.root;
    for (var i = 0; i < parts.length; i++) {
      var last = i === parts.length - 1, ino = cur.kids[parts[i]];
      if (!last || spec === null) {
        if (ino == null) { var d = this.mk("d", 493); cur.kids[parts[i]] = d.ino; cur = d; } else cur = this.nodes[ino];
        continue;
      }
      var o = typeof spec === "string" ? { data: spec } : spec, n;
      if (o.link) { n = this.mk("l", 511); n.target = o.link; }
      else if (o.fifo) n = this.mk("p", o.mode || 420);
      else { n = this.mk("f", o.mode || 420); n.data = o.data || ""; ["kind", "size", "runs", "meta"].forEach(function (k) { if (o[k] != null) n[k] = o[k]; }); }
      if (o.date) n.mt = new Date(o.date);
      cur.kids[parts[i]] = n.ino;
    }
  };

  // base system that every preset starts from
  function baseFS(cfg) {
    var fs = new FS(cfg.user || "me");
    ["/bin", "/boot", "/dev", "/etc", "/lib", "/media", "/mnt", "/opt", "/proc", "/root", "/run", "/sbin", "/srv", "/sys", "/tmp", "/usr/bin", "/usr/lib", "/var/log", fs.home].forEach(function (d) { fs.put(d, null); });
    ["bash", "cat", "cp", "grep", "ls", "mkdir", "mv", "rm", "sort", "tar"].forEach(function (b) { fs.put("/bin/" + b, { kind: "elf", mode: 493, size: 142312 }); });
    fs.put("/etc/hostname", "vm\n");
    fs.put("/etc/os-release", 'PRETTY_NAME="Ubuntu 24.04.5 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.5 LTS (Noble Numbat)"\n');
    fs.put("/etc/passwd", "root:x:0:0:root:/root:/bin/bash\n" + fs.user + ":x:1000:1000:" + fs.user + ":/home/" + fs.user + ":/bin/bash\n");
    fs.put("/etc/shells", "/bin/sh\n/bin/bash\n");
    fs.put("/dev/null", { data: "" }); fs.put("/dev/sda", { data: "" }); fs.put("/dev/tty", { data: "" });
    fs.nodes[fs.root.kids.root].mode = 448; fs.nodes[fs.root.kids.tmp].mode = 1023;
    (function own(n) { n.own = "root"; if (n.t === "d") Object.keys(n.kids).forEach(function (k) { if (k !== fs.user) own(fs.nodes[n.kids[k]]); }); })(fs.root);
    var files = cfg.files || {};
    Object.keys(files).forEach(function (p) { fs.put(p.replace(/^~/, fs.home), files[p]); });
    return fs;
  }

  /* ---- tokenizer: words, quotes, $VARS, operators ---- */
  function tokenize(line, env) {
    var toks = [], i = 0, cur = null, n = line.length;
    function push() { if (cur) toks.push(cur); cur = null; }
    function word() { if (!cur) cur = { w: "", q: false }; return cur; }
    while (i < n) {
      var c = line[i];
      if (c === " " || c === "\t") { push(); i++; continue; }
      if (c === "'") { var j = line.indexOf("'", i + 1); if (j < 0) return { err: "unexpected end of line: missing '" }; word().w += line.slice(i + 1, j); cur.q = true; i = j + 1; continue; }
      if (c === '"') {
        var k = i + 1, s = "";
        while (k < n && line[k] !== '"') { if (line[k] === "\\" && k + 1 < n && '"\\$'.indexOf(line[k + 1]) >= 0) { s += line[k + 1]; k += 2; continue; } if (line[k] === "$") { var v = varAt(line, k, env); s += v[0]; k = v[1]; continue; } s += line[k++]; }
        if (k >= n) return { err: 'unexpected end of line: missing "' };
        word().w += s; cur.q = true; i = k + 1; continue;
      }
      if (c === "\\" && i + 1 < n) { word().w += line[i + 1]; cur.q = true; i += 2; continue; }
      if (c === "$") { var vv = varAt(line, i, env); word().w += vv[0]; i = vv[1]; continue; }
      if (c === "#" && !cur) break;
      var ops = ["2>&1", "&&", ">>", "2>", "||", "|", ";", ">", "<", "&"];
      var op = null;
      for (var o = 0; o < ops.length; o++) if (line.substr(i, ops[o].length) === ops[o]) { op = ops[o]; break; }
      if (op && !(op[0] === "2" && cur)) { push(); toks.push({ op: op }); i += op.length; continue; }
      word().w += c; i++;
    }
    push();
    return { toks: toks };
  }
  function varAt(line, i, env) {
    var m = /^\$(\{(\w+)\}|(\w+|\?))/.exec(line.slice(i));
    if (!m) return ["$", i + 1];
    var name = m[2] || m[3];
    return [env[name] != null ? String(env[name]) : "", i + m[0].length];
  }

  /* ---- bc: decimal arithmetic with BigInt, following bc's scale rules ---- */
  function bc(src, mathlib) {
    var scale = mathlib ? 20 : 0, out = [];
    var P = function (s) { return BigInt(10) ** BigInt(s); };
    function num(v, s) { return { v: v, s: s }; }
    function trunc(a, s) { return a.s <= s ? num(a.v * P(s - a.s), s) : num(a.v / P(a.s - s), s); }
    function show(a) {
      var neg = a.v < 0n, v = neg ? -a.v : a.v, s = v.toString();
      if (a.s > 0) { while (s.length <= a.s) s = "0" + s; s = s.slice(0, s.length - a.s) + "." + s.slice(s.length - a.s); if (s[0] === "0") s = s.slice(1); }
      return (neg && v !== 0n ? "-" : "") + s;
    }
    function isqrt(n) { if (n < 2n) return n; var x = n, y = (x + 1n) / 2n; while (y < x) { x = y; y = (x + n / x) / 2n; } return x; }
    function evalExpr(e) {
      var p = 0, t = e.replace(/\s+/g, "");
      function peek() { return t[p]; }
      function prim() {
        if (peek() === "(") { p++; var v = add(); if (t[p] !== ")") throw new Error("syntax error"); p++; return v; }
        if (peek() === "-") { p++; var x = prim(); return num(-x.v, x.s); }
        var m = /^sqrt\(/.exec(t.slice(p));
        if (m) { p += 5; var a = add(); if (t[p] !== ")") throw new Error("syntax error"); p++; if (a.v < 0n) throw new Error("Square root of a negative number"); var s = Math.max(scale, a.s); return num(isqrt(a.v * P(2 * s - a.s)), s); }
        if (/^scale/.test(t.slice(p))) { p += 5; return num(BigInt(scale), 0); }
        m = /^(\d*\.?\d+|\d+\.)/.exec(t.slice(p));
        if (!m) throw new Error("syntax error");
        p += m[0].length;
        var parts = m[0].split("."), fr = parts[1] || "";
        return num(BigInt((parts[0] || "0") + fr), fr.length);
      }
      function pow() {
        var b = prim();
        if (peek() === "^") { p++; var e2 = pow(); if (e2.s !== 0 && e2.v % P(e2.s) !== 0n) throw new Error("exponent must be a whole number"); var k = Number(e2.v / P(e2.s)); if (k < 0) throw new Error("negative exponents are not supported here"); if (k > 2000) throw new Error("exponent too large"); var r = num(b.v ** BigInt(k), b.s * k); return trunc(r, Math.min(b.s * k, Math.max(scale, b.s))); }
        return b;
      }
      function mul() {
        var a = pow();
        while (peek() === "*" || peek() === "/" || peek() === "%") {
          var op = t[p++], b = pow();
          if (op === "*") a = trunc(num(a.v * b.v, a.s + b.s), Math.min(a.s + b.s, Math.max(scale, a.s, b.s)));
          else {
            if (b.v === 0n) throw new Error(op === "/" ? "Divide by zero" : "Modulo by zero");
            var q = (a.v * P(scale + b.s)) / (b.v * P(a.s)), qq = num(q, scale);
            if (op === "/") a = qq;
            else { var rs = Math.max(scale + b.s, a.s), prod = trunc(num(qq.v * b.v, qq.s + b.s), rs); a = num(trunc(a, rs).v - prod.v, rs); }
          }
        }
        return a;
      }
      function add() {
        var a = mul();
        while (peek() === "+" || peek() === "-") { var op = t[p++], b = mul(), s = Math.max(a.s, b.s); a = num(trunc(a, s).v + (op === "+" ? 1n : -1n) * trunc(b, s).v, s); }
        return a;
      }
      var r = add();
      if (p < t.length) throw new Error("syntax error");
      return r;
    }
    src.split(/[;\n]/).forEach(function (st) {
      st = st.trim(); if (!st || st === "quit") return;
      var m = /^scale\s*=\s*(\d+)$/.exec(st);
      if (m) { scale = +m[1]; return; }
      try { out.push(show(evalExpr(st))); } catch (e) { out.push("(standard_in) 1: " + e.message); }
    });
    return out.join("\n");
  }

  /* ---- calendar like cal ---- */
  function cal(m, y) {
    var title = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m] + " " + y;
    var lines = [pad(title, Math.floor((20 + title.length) / 2), false)], first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    lines[0] = pad(lines[0], 20, true); lines.push("Su Mo Tu We Th Fr Sa");
    var row = "", col = 0;
    for (var i = 0; i < first; i++) { row += "   "; col++; }
    for (var d = 1; d <= days; d++) { row += pad(d, 2) + (col === 6 ? "" : " "); col++; if (col === 7) { lines.push(row.replace(/\s+$/, "")); row = ""; col = 0; } }
    if (row) lines.push(row.replace(/\s+$/, ""));
    return lines.join("\n");
  }

  /* ---- grep pattern: basic regular expression to JS ---- */
  function greRe(p, ext, icase, word) {
    var s = p;
    if (!ext) {
      var out = "";
      for (var i = 0; i < p.length; i++) {
        var c = p[i];
        if (c === "\\" && i + 1 < p.length) { var d = p[++i]; out += "+?(){}|".indexOf(d) >= 0 ? d : "\\" + d; }
        else if ("+?(){}|".indexOf(c) >= 0) out += "\\" + c;
        else out += c;
      }
      s = out;
    }
    if (word) s = "\\b(?:" + s + ")\\b";
    return new RegExp(s, icase ? "gi" : "g");
  }

  var MAN = {
    pwd: "pwd: print the working directory (where you are)",
    ls: "ls [-l] [-a] [-i] [-R] [-d] [-F] [-h] [path...]: list a folder. -l long format, -a show hidden files, -i inode numbers, -R go into sub-folders, -d the folder itself",
    cd: "cd [dir]: change the working directory. cd alone goes home, cd .. goes up, cd - goes back",
    mkdir: "mkdir [-p] dir...: make folders. -p makes the parents too and does not complain if they exist",
    rmdir: "rmdir dir...: remove empty folders",
    touch: "touch file...: make an empty file, or update the time of an existing one",
    cat: "cat [-n] [file...]: print files one after another. With no file it copies what you type (end with Ctrl+D)",
    echo: "echo [-n] [-e] text: print the text. -e understands \\n and \\t",
    printf: "printf format [args]: print with a format, e.g. printf 'a\\nb\\n'",
    cp: "cp [-r] source... dest: copy files (-r for folders)",
    mv: "mv source... dest: move or rename (the inode stays the same)",
    rm: "rm [-r] [-f] file...: delete names. -r deletes folders and everything in them",
    head: "head [-n N] [file...]: the first 10 (or N) lines",
    tail: "tail [-n N] [file...]: the last 10 (or N) lines",
    wc: "wc [-l] [-w] [-c] [file...]: count lines, words and bytes",
    grep: "grep [-i] [-n] [-c] [-v] [-o] [-w] [-r] [-l] [-E] pattern [file...]: print lines that match",
    sort: "sort [-n] [-r] [-u] [-k N] [-t C] [file...]: sort lines (-n as numbers, -r reverse, -k N by field N)",
    uniq: "uniq [-c] [-d] [-u]: drop repeated neighbouring lines (-c counts them)",
    cut: "cut -d C -f N[,M] or cut -c N-M: pick fields or characters from each line",
    tr: "tr [-d] set1 [set2]: translate or delete characters, e.g. tr a-z A-Z",
    ln: "ln [-s] target linkname: make a hard link (same inode) or, with -s, a symbolic link",
    chmod: "chmod mode file...: change permissions, e.g. chmod 644 f, chmod u+x f, chmod go-w f",
    file: "file name...: guess what a file holds from its first bytes",
    less: "less [-N] file: page through a file (here it prints the whole file, like less -F)",
    more: "more file: page through a file (here it prints the whole file)",
    find: "find [path] [-name pattern] [-iname pattern] [-type f|d|l]: search for files",
    tar: "tar -c|-t|-x [-v] [-z] -f archive [files] [-C dir]: make, list or unpack an archive",
    stat: "stat file: show the inode details of a file",
    mkfifo: "mkfifo [-m mode] name: make a named pipe",
    whoami: "whoami: your user name", hostname: "hostname: the computer's name",
    uname: "uname [-a] [-s] [-r] [-m] [-n]: system information",
    date: "date: the date and time", cal: "cal [month year]: a calendar",
    ps: "ps: your processes", df: "df [-h]: free disk space", free: "free [-h]: memory use",
    id: "id: your user and group IDs", history: "history: the commands you typed",
    clear: "clear: clear the screen", bc: "bc [-l]: a calculator, e.g. echo '2+3' | bc",
    which: "which cmd: where a command lives", sleep: "sleep N: wait N seconds (instant here)",
    gcc: "gcc [-Wall] [-g] [-c] [-o out] file.c...: compile C (here it only makes the output file)",
    man: "man cmd: a short help line for a command", help: "help: list every command"
  };

  function Shell(cfg) {
    this.cfg = cfg;
    this.fs = baseFS(cfg);
    this.cwd = this.fs.norm("/", (cfg.cwd || "~").replace(/^~/, this.fs.home));
    if (this.fs.walk(this.cwd, true).err) this.cwd = this.fs.home;
    this.old = this.cwd; this.hist = []; this.code = 0; this.pid = 9401;
  }
  Shell.prototype.env = function () { return { USER: this.fs.user, HOME: this.fs.home, PWD: this.cwd, SHELL: "/bin/bash", PATH: "/usr/local/bin:/usr/bin:/bin", "?": this.code, LOGNAME: this.fs.user, HOSTNAME: "vm" }; };
  Shell.prototype.prompt = function () {
    var p = this.cwd === this.fs.home ? "~" : this.cwd.indexOf(this.fs.home + "/") === 0 ? "~" + this.cwd.slice(this.fs.home.length) : this.cwd;
    return this.fs.user + "@vm:" + p + "$ ";
  };
  // expand globs in unquoted words
  Shell.prototype.glob = function (w) {
    if (!w.q && (w.w === "~" || w.w.indexOf("~/") === 0)) w = { w: this.fs.home + w.w.slice(1), q: false };
    if (w.q || !/[*?[]/.test(w.w)) return [w.w];
    var p = w.w, i = p.lastIndexOf("/"), dirPart = i >= 0 ? p.slice(0, i + 1) : "", pat = p.slice(i + 1);
    var r = this.fs.get(this.cwd, dirPart || ".", true);
    if (r.err || r.node.t !== "d") return [w.w];
    var re = globRe(pat), names = Object.keys(r.node.kids).filter(function (n) { return re.test(n) && (n[0] !== "." || pat[0] === "."); }).sort();
    return names.length ? names.map(function (n) { return dirPart + n; }) : [w.w];
  };
  // parse a line into a list of pipelines joined by ; and &&
  Shell.prototype.parse = function (line) {
    var t = tokenize(line, this.env());
    if (t.err) return { err: t.err };
    var seq = [], pipe = [], cmd = null, self = this, joiner = ";";
    function endCmd() { if (cmd) { if (!cmd.argv.length) throw new Error("syntax error near unexpected token"); pipe.push(cmd); } cmd = null; }
    function endPipe(j) { endCmd(); if (pipe.length) seq.push({ pipe: pipe, join: joiner }); else if (j !== ";" || seq.length) { if (j !== ";") throw new Error("syntax error near unexpected token `" + j + "'"); } pipe = []; joiner = j; }
    try {
      for (var i = 0; i < t.toks.length; i++) {
        var k = t.toks[i];
        if (!cmd) cmd = { argv: [], redir: [] };
        if (k.op) {
          if (k.op === "|") { if (!cmd.argv.length) throw new Error("syntax error near unexpected token `|'"); endCmd(); continue; }
          if (k.op === ";" || k.op === "&&" || k.op === "||") { endPipe(k.op); continue; }
          if (k.op === "&") { cmd.bg = true; endPipe(";"); continue; }
          if (k.op === "2>&1") { cmd.redir.push({ op: "2>&1" }); continue; }
          var f = t.toks[++i];
          if (!f || f.op) throw new Error("syntax error near unexpected token `newline'");
          cmd.redir.push({ op: k.op, file: f.w });
          continue;
        }
        self.glob(k).forEach(function (w) { cmd.argv.push(w); });
      }
      endPipe(";");
    } catch (e) { return { err: e.message }; }
    return { seq: seq };
  };
  // does this pipeline want to read typed input (cat with no file, sort alone...)?
  Shell.prototype.wantsInput = function (pl) {
    var c = pl.pipe[0], a = c.argv, n = a[0];
    if (c.redir.some(function (r) { return r.op === "<"; })) return false;
    var files = a.slice(1).filter(function (x) { return x[0] !== "-" || x === "-"; });
    if (n === "cat" || n === "sort" || n === "wc" || n === "uniq" || n === "head" || n === "tail" || n === "bc" || n === "tr") return n === "tr" ? true : !files.length || (n === "sort" && files.every(function (x) { return /^\+\d+$/.test(x); }));
    if (n === "grep") return files.length <= 1 && !/-\w*r/.test(a.join(" "));
    return false;
  };
  Shell.prototype.run = function (line, typed) {
    var p = this.parse(line), out = [], self = this;
    if (p.err) { this.code = 2; return [{ e: "bash: " + p.err }]; }
    var go = true;
    p.seq.forEach(function (pl, k) {
      if (pl.join === "&&" && self.code !== 0) go = false;
      else if (pl.join === "||" && self.code === 0) go = false;
      else if (pl.join === ";" || k === 0) go = true;
      if (!go) return;
      out = out.concat(self.pipeline(pl, k === 0 ? typed : null));
    });
    return out;
  };
  Shell.prototype.pipeline = function (pl, typed) {
    var data = typed == null ? null : typed, res = [], self = this;
    pl.pipe.forEach(function (c, idx) {
      var last = idx === pl.pipe.length - 1, stdin = data, outFile = null, append = false, errFile = null, errToOut = false;
      for (var i = 0; i < c.redir.length; i++) {
        var r = c.redir[i];
        if (r.op === "<") {
          var g = self.fs.get(self.cwd, r.file, true);
          if (g.err) { res.push({ e: "bash: " + r.file + ": " + g.err }); self.code = 1; data = ""; return; }
          if (g.node.t === "d") { res.push({ e: "bash: " + r.file + ": Is a directory" }); self.code = 1; data = ""; return; }
          stdin = g.node.data;
        } else if (r.op === ">" || r.op === ">>") { outFile = r.file; append = r.op === ">>"; }
        else if (r.op === "2>") errFile = r.file;
        else if (r.op === "2>&1") errToOut = true;
      }
      // the shell opens (and empties) > files before the command runs
      var fnode = null;
      if (outFile) {
        fnode = self.openOut(outFile, append);
        if (fnode.err) { res.push({ e: "bash: " + outFile + ": " + fnode.err }); self.code = 1; data = ""; return; }
      }
      var ctx = { stdin: stdin, tty: last && !outFile, out: [], err: [] };
      var cmd = c.argv[0];
      var fn = self.cmds[cmd];
      try {
        if (!fn) {
          if (/^\.?\.?\//.test(cmd)) self.code = self.exec(c.argv, ctx);
          else { ctx.err.push(cmd + ": command not found"); self.code = 127; }
        } else self.code = fn.call(self, c.argv.slice(1), ctx) || 0;
      } catch (e) { ctx.err.push(cmd + ": " + (e.message || e)); self.code = 1; }
      var text = ctx.out.join("");
      if (errToOut && ctx.err.length) { text += ctx.err.join("\n") + "\n"; ctx.err = []; }
      if (errFile) { var en = self.openOut(errFile, false); if (!en.err && ctx.err.length) en.data = ctx.err.join("\n") + "\n"; ctx.err = []; }
      ctx.err.forEach(function (e) { res.push({ e: e }); });
      if (fnode) { fnode.data = (append ? fnode.data : "") + text; fnode.mt = now(); data = ""; if (ctx.clear) res.push({ clear: 1 }); }
      else if (last) { if (ctx.clear) res.push({ clear: 1 }); if (text) res.push({ o: text.replace(/\n$/, "") }); }
      else data = text;
    });
    return res;
  };
  Shell.prototype.openOut = function (p, append) {
    var g = this.fs.get(this.cwd, p, true);
    if (!g.err) { if (g.node.t === "d") return { err: "Is a directory" }; if (!append) g.node.data = ""; delete g.node.kind; delete g.node.size; return g.node; }
    var pr = this.fs.parent(this.cwd, p);
    if (pr.err) return { err: pr.err };
    var n = this.fs.mk("f", 420); pr.dir.kids[pr.name] = n.ino; pr.dir.mt = now();
    return n;
  };
  Shell.prototype.exec = function (argv, ctx) {
    var g = this.fs.get(this.cwd, argv[0], true);
    if (g.err) { ctx.err.push("bash: " + argv[0] + ": " + g.err); return 127; }
    if (g.node.t === "d") { ctx.err.push("bash: " + argv[0] + ": Is a directory"); return 126; }
    if (!(g.node.mode & 64)) { ctx.err.push("bash: " + argv[0] + ": Permission denied"); return 126; }
    if (g.node.runs != null) { ctx.out.push(g.node.runs + (g.node.runs ? "\n" : "")); return 0; }
    if (/^#!/.test(g.node.data)) { var self = this; g.node.data.split("\n").slice(1).forEach(function (l) { if (l.trim() && !/^\s*#/.test(l)) self.run(l).forEach(function (r) { if (r.o != null) ctx.out.push(r.o + "\n"); if (r.e) ctx.err.push(r.e); }); }); return 0; }
    ctx.out.push("(this practice terminal cannot run real programs)\n");
    return 0;
  };
  // split options like -la into flags; returns {f: {l:1,a:1}, args:[...], vals:{n: "5"}}
  function opts(argv, withVal) {
    var f = {}, args = [], vals = {}, stop = false;
    withVal = withVal || "";
    for (var i = 0; i < argv.length; i++) {
      var a = argv[i];
      if (!stop && a === "--") { stop = true; continue; }
      if (!stop && a[0] === "-" && a.length > 1 && !/^-\d/.test(a)) {
        if (a[1] === "-") { f[a.slice(2)] = 1; continue; }
        for (var j = 1; j < a.length; j++) {
          var c = a[j];
          if (withVal.indexOf(c) >= 0) { vals[c] = a.slice(j + 1) || argv[++i]; break; }
          f[c] = 1;
        }
      } else args.push(a);
    }
    return { f: f, args: args, vals: vals };
  }
  function lines(s) { if (!s) return []; var l = s.split("\n"); if (l[l.length - 1] === "") l.pop(); return l; }
  Shell.prototype.readAll = function (files, ctx, name) { // [{name, data}] or stdin
    var self = this, out = [];
    if (!files.length || (files.length === 1 && files[0] === "-")) return [{ name: "", data: ctx.stdin || "" }];
    files.forEach(function (f) {
      var g = self.fs.get(self.cwd, f, true);
      if (g.err) { ctx.err.push(name + ": " + f + ": " + g.err); ctx.bad = 1; return; }
      if (g.node.t === "d") { ctx.err.push(name + ": " + f + ": Is a directory"); ctx.bad = 1; return; }
      if (g.node.t === "p") { ctx.err.push(name + ": " + f + ": a named pipe waits for a writer (try it in the FIFO tab)"); ctx.bad = 1; return; }
      out.push({ name: f, data: g.node.kind ? binText(g.node) : g.node.data, bin: !!g.node.kind });
    });
    return out;
  };
  function binText(n) { return { elf: "\u007fELF\u0002\u0001\u0001 (binary bytes)\n", png: "\u0089PNG\r\n (binary bytes)\n", gz: "\u001f\u008b\b (binary bytes)\n", zip: "PK\u0003\u0004 (binary bytes)\n", tar: "(binary tar archive)\n", so: "\u007fELF\u0002\u0001\u0001 (binary bytes)\n", ko: "\u007fELF\u0002\u0001\u0001 (binary bytes)\n", obj: "\u007fELF\u0002\u0001\u0001 (binary bytes)\n" }[n.kind] || "(binary data)\n"; }

  function C() {}
  var cmds = Shell.prototype.cmds = {};
  cmds.pwd = function (a, ctx) { ctx.out.push(this.cwd + "\n"); };
  cmds.cd = function (a, ctx) {
    var t = a[0] == null ? this.fs.home : a[0] === "-" ? this.old : a[0];
    if (a.length > 1) { ctx.err.push("bash: cd: too many arguments"); return 1; }
    var abs = this.fs.norm(this.cwd, t), g = this.fs.walk(abs, true);
    if (g.err) { ctx.err.push("bash: cd: " + t + ": " + g.err); return 1; }
    if (g.node.t !== "d") { ctx.err.push("bash: cd: " + t + ": Not a directory"); return 1; }
    if (a[0] === "-") ctx.out.push(abs + "\n");
    this.old = this.cwd; this.cwd = abs;
  };
  cmds.ls = function (argv, ctx) {
    var o = opts(argv), f = o.f, self = this, fs = this.fs, code = 0, files = [], dirs = [];
    var paths = o.args.length ? o.args : ["."];
    paths.forEach(function (p) {
      var g = fs.get(self.cwd, p, !!(!(f.l || f.d) || /\/$/.test(p) || f.H));
      if (g.err) { ctx.err.push("ls: cannot access '" + p + "': " + g.err); code = 2; return; }
      if (g.node.t === "l" && !f.l) g = fs.get(self.cwd, p, true);
      if (g.node.t === "d" && !f.d) dirs.push([p, g.node]); else files.push([p, g.node]);
    });
    function suffix(n) { return !f.F ? "" : n.t === "d" ? "/" : n.t === "l" ? "@" : n.t === "p" ? "|" : n.mode & 73 ? "*" : ""; }
    function human(s) { if (s < 1024) return String(s); var u = "KMGT", i = -1; do { s /= 1024; i++; } while (s >= 1024 && i < 3); return (s < 10 ? (Math.ceil(s * 10) / 10).toFixed(1) : Math.ceil(s)) + u[i]; }
    function block(list, showTotal) {
      if (!list.length) return "";
      if (!f.l) {
        var names = list.map(function (e) { return (f.i ? e[1].ino + " " : "") + e[0] + suffix(e[1]); });
        return names.join(ctx.tty ? "  " : "\n") + "\n";
      }
      var rows = list.map(function (e) {
        var n = e[1];
        return [f.i ? String(n.ino) : null, permStr(n), String(fs.nlink(n)), n.own || fs.user, n.own || fs.user, f.h ? human(fs.size(n)) : String(fs.size(n)), lsDate(n.mt), e[0] + suffix(n) + (n.t === "l" ? " -> " + n.target : "")];
      });
      var w = [0, 0, 0, 0, 0, 0];
      rows.forEach(function (r) { for (var k = 0; k < 6; k++) if (r[k]) w[k] = Math.max(w[k], r[k].length); });
      var total = 0; list.forEach(function (e) { var n = e[1]; total += n.t === "d" ? 4 : n.t === "f" ? Math.ceil(fs.size(n) / 4096) * 4 : 0; });
      return (showTotal ? "total " + total + "\n" : "") + rows.map(function (r) { return (r[0] ? pad(r[0], w[0]) + " " : "") + r[1] + " " + pad(r[2], w[2]) + " " + r[3] + " " + r[4] + " " + pad(r[5], w[5]) + " " + r[6] + " " + r[7]; }).join("\n") + "\n";
    }
    function list(node, path) {
      var names = Object.keys(node.kids).filter(function (n) { return f.a || f.A || n[0] !== "."; }).sort();
      var ents = names.map(function (n) { return [n, fs.nodes[node.kids[n]]]; });
      if (f.a && !f.A) { var up = fs.walk(fs.norm(path, ".."), true).node; ents.unshift([".", node], ["..", up]); }
      if (f.t) ents.sort(function (x, y) { return y[1].mt - x[1].mt; });
      if (f.S) ents.sort(function (x, y) { return fs.size(y[1]) - fs.size(x[1]); });
      if (f.r) ents.reverse();
      return ents;
    }
    files.sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; }); dirs.sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; });
    var out = block(files, false), many = files.length + dirs.length > 1 || f.R;
    dirs.forEach(function (d, k) {
      var abs = fs.walk(fs.norm(self.cwd, d[0]), true).path;
      (function rec(node, label, apath) {
        var ents = list(node, apath);
        if (out) out += "\n";
        if (many) out += label + ":\n";
        out += block(ents, true) || (f.l ? "total 0\n" : "");
        if (f.R) ents.forEach(function (e) { if (e[1].t === "d" && e[0] !== "." && e[0] !== "..") rec(e[1], label.replace(/\/$/, "") + "/" + e[0], apath + "/" + e[0]); });
      })(d[1], d[0], abs);
    });
    ctx.out.push(out);
    return code;
  };
  cmds.mkdir = function (argv, ctx) {
    var o = opts(argv, "m"), self = this, fs = this.fs, code = 0;
    if (!o.args.length) { ctx.err.push("mkdir: missing operand"); return 1; }
    o.args.forEach(function (p) {
      if (o.f.p) {
        var parts = fs.norm(self.cwd, p).split("/").filter(Boolean), cur = fs.root;
        for (var i = 0; i < parts.length; i++) {
          var ino = cur.kids[parts[i]];
          if (ino == null) { var d = fs.mk("d", 493); cur.kids[parts[i]] = d.ino; cur.mt = now(); cur = d; if (o.f.v) ctx.out.push("mkdir: created directory '" + parts.slice(0, i + 1).join("/") + "'\n"); }
          else { cur = fs.nodes[ino]; if (cur.t === "l") cur = fs.walk(fs.norm("/" + parts.slice(0, i).join("/"), cur.target), true).node || cur; if (cur.t !== "d") { ctx.err.push("mkdir: cannot create directory '" + p + "': Not a directory"); code = 1; return; } }
        }
        return;
      }
      var pr = fs.parent(self.cwd, p);
      if (pr.err) { ctx.err.push("mkdir: cannot create directory '" + p + "': " + pr.err); code = 1; return; }
      if (pr.dir.kids[pr.name] != null) { ctx.err.push("mkdir: cannot create directory '" + p + "': File exists"); code = 1; return; }
      var d = fs.mk("d", o.vals.m ? parseInt(o.vals.m, 8) || 493 : 493); pr.dir.kids[pr.name] = d.ino; pr.dir.mt = now();
      if (o.f.v) ctx.out.push("mkdir: created directory '" + p + "'\n");
    });
    return code;
  };
  cmds.rmdir = function (argv, ctx) {
    var self = this, code = 0;
    if (!argv.length) { ctx.err.push("rmdir: missing operand"); return 1; }
    argv.forEach(function (p) {
      var g = self.fs.get(self.cwd, p, false);
      if (g.err) { ctx.err.push("rmdir: failed to remove '" + p + "': " + g.err); code = 1; return; }
      if (g.node.t !== "d") { ctx.err.push("rmdir: failed to remove '" + p + "': Not a directory"); code = 1; return; }
      if (Object.keys(g.node.kids).length) { ctx.err.push("rmdir: failed to remove '" + p + "': Directory not empty"); code = 1; return; }
      if (g.path === self.cwd) { ctx.err.push("rmdir: failed to remove '" + p + "': Device or resource busy"); code = 1; return; }
      var pr = self.fs.parent(self.cwd, p); self.fs.unlink(pr.dir, pr.name);
    });
    return code;
  };
  cmds.touch = function (argv, ctx) {
    var self = this, code = 0;
    if (!argv.length) { ctx.err.push("touch: missing file operand"); return 1; }
    argv.forEach(function (p) {
      var g = self.fs.get(self.cwd, p, true);
      if (!g.err) { g.node.mt = now(); return; }
      var pr = self.fs.parent(self.cwd, p);
      if (pr.err) { ctx.err.push("touch: cannot touch '" + p + "': " + pr.err); code = 1; return; }
      var n = self.fs.mk("f", 420); pr.dir.kids[pr.name] = n.ino; pr.dir.mt = now();
    });
    return code;
  };
  cmds.cat = function (argv, ctx) {
    var o = opts(argv), list = this.readAll(o.args, ctx, "cat"), n = 0;
    list.forEach(function (x) {
      if (o.f.n) ctx.out.push(lines(x.data).map(function (l) { return pad(++n, 6) + "\t" + l; }).join("\n") + (x.data ? "\n" : ""));
      else ctx.out.push(x.data);
    });
    return ctx.bad ? 1 : 0;
  };
  cmds.less = function (argv, ctx) {
    var o = opts(argv), list = this.readAll(o.args, ctx, "less");
    if (!o.args.length && !ctx.stdin) { ctx.err.push("Missing filename (\"less --help\" for help)"); return 1; }
    list.forEach(function (x) {
      if (x.bin) { ctx.out.push('"' + x.name + '" may be a binary file.  See it anyway? (less stops here)\n'); return; }
      ctx.out.push(o.f.N ? lines(x.data).map(function (l, i) { return pad(i + 1, 7) + " " + l; }).join("\n") + "\n" : x.data);
    });
    return ctx.bad ? 1 : 0;
  };
  cmds.more = function (argv, ctx) {
    var list = this.readAll(argv, ctx, "more");
    list.forEach(function (x) { ctx.out.push((x.name ? "::::::::::::::\n" + x.name + "\n::::::::::::::\n" : "") + x.data); });
    return ctx.bad ? 1 : 0;
  };
  cmds.echo = function (argv, ctx) {
    var n = false, e = false;
    while (argv.length && /^-[neE]+$/.test(argv[0])) { if (argv[0].indexOf("n") >= 0) n = true; if (argv[0].indexOf("e") >= 0) e = true; argv = argv.slice(1); }
    var s = argv.join(" ");
    if (e) s = s.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
    ctx.out.push(s + (n ? "" : "\n"));
  };
  cmds.printf = function (argv, ctx) {
    if (!argv.length) { ctx.err.push("printf: usage: printf format [arguments]"); return 2; }
    var fmt = argv[0], args = argv.slice(1), k = 0;
    var s = fmt.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\(\d{3})/g, function (m, o) { return String.fromCharCode(parseInt(o, 8)); });
    var outS = "";
    do { outS += s.replace(/%(-?\d*)([sd%])/g, function (m, w, c) { if (c === "%") return "%"; var v = args[k++]; v = v == null ? (c === "d" ? "0" : "") : c === "d" ? String(parseInt(v, 10) || 0) : v; var width = parseInt(w, 10) || 0; return width < 0 ? pad(v, -width, true) : pad(v, width); }); } while (k > 0 && k < args.length);
    ctx.out.push(outS);
  };
  cmds.cp = function (argv, ctx) {
    var o = opts(argv), fs = this.fs, self = this, code = 0, r = o.f.r || o.f.R;
    if (o.args.length < 2) { ctx.err.push(o.args.length ? "cp: missing destination file operand after '" + o.args[0] + "'" : "cp: missing file operand"); return 1; }
    var dest = o.args.pop(), dg = fs.get(this.cwd, dest, true), intoDir = !dg.err && dg.node.t === "d";
    if (o.args.length > 1 && !intoDir) { ctx.err.push("cp: target '" + dest + "': Not a directory"); return 1; }
    o.args.forEach(function (s) {
      var g = fs.get(self.cwd, s, true);
      if (g.err) { ctx.err.push("cp: cannot stat '" + s + "': " + g.err); code = 1; return; }
      if (g.node.t === "d" && !r) { ctx.err.push("cp: -r not specified; omitting directory '" + s + "'"); code = 1; return; }
      var target = intoDir ? dest.replace(/\/$/, "") + "/" + s.replace(/\/$/, "").split("/").pop() : dest;
      var tg = fs.get(self.cwd, target, true);
      if (!tg.err && tg.node === g.node) { ctx.err.push("cp: '" + s + "' and '" + target + "' are the same file"); code = 1; return; }
      if (!tg.err && tg.node.t === "f" && g.node.t === "f") { tg.node.data = g.node.data; ["kind", "size", "runs"].forEach(function (k) { if (g.node[k] != null) tg.node[k] = g.node[k]; else delete tg.node[k]; }); tg.node.mt = now(); return; }
      if (!tg.err) { ctx.err.push("cp: cannot overwrite '" + target + "'"); code = 1; return; }
      var pr = fs.parent(self.cwd, target);
      if (pr.err) { ctx.err.push("cp: cannot create '" + target + "': " + pr.err); code = 1; return; }
      if (g.node.t === "d" && fs.norm(self.cwd, target).indexOf(g.path + "/") === 0) { ctx.err.push("cp: cannot copy a directory, '" + s + "', into itself"); code = 1; return; }
      var c = fs.clone(g.node); pr.dir.kids[pr.name] = c.ino; pr.dir.mt = now();
      if (o.f.v) ctx.out.push("'" + s + "' -> '" + target + "'\n");
    });
    return code;
  };
  cmds.mv = function (argv, ctx) {
    var o = opts(argv), fs = this.fs, self = this, code = 0;
    if (o.args.length < 2) { ctx.err.push(o.args.length ? "mv: missing destination file operand after '" + o.args[0] + "'" : "mv: missing file operand"); return 1; }
    var dest = o.args.pop(), dg = fs.get(this.cwd, dest, true), intoDir = !dg.err && dg.node.t === "d";
    if (o.args.length > 1 && !intoDir) { ctx.err.push("mv: target '" + dest + "': Not a directory"); return 1; }
    o.args.forEach(function (s) {
      var sp = fs.parent(self.cwd, s), g = fs.get(self.cwd, s, false);
      if (g.err || sp.err) { ctx.err.push("mv: cannot stat '" + s + "': " + (g.err || sp.err)); code = 1; return; }
      var target = intoDir ? dest.replace(/\/$/, "") + "/" + sp.name : dest;
      if (g.node.t === "d" && fs.norm(self.cwd, target).indexOf(fs.norm(self.cwd, s) + "/") === 0) { ctx.err.push("mv: cannot move '" + s + "' to a subdirectory of itself"); code = 1; return; }
      var tp = fs.parent(self.cwd, target);
      if (tp.err) { ctx.err.push("mv: cannot move '" + s + "' to '" + target + "': " + tp.err); code = 1; return; }
      var old = tp.dir.kids[tp.name];
      if (old != null && old === sp.dir.kids[sp.name]) return;
      if (old != null && fs.nodes[old].t === "d") { ctx.err.push("mv: cannot overwrite directory '" + target + "'"); code = 1; return; }
      if (old != null) fs.unlink(tp.dir, tp.name);
      tp.dir.kids[tp.name] = sp.dir.kids[sp.name]; delete sp.dir.kids[sp.name]; tp.dir.mt = sp.dir.mt = now();
      if (self.cwd.indexOf(fs.norm(self.cwd, s) + "/") === 0 || self.cwd === fs.norm(self.cwd, s)) self.cwd = fs.home;
    });
    return code;
  };
  cmds.rm = function (argv, ctx) {
    var o = opts(argv), fs = this.fs, self = this, code = 0, r = o.f.r || o.f.R;
    if (!o.args.length) { if (!o.f.f) { ctx.err.push("rm: missing operand"); return 1; } return 0; }
    o.args.forEach(function (p) {
      var g = fs.get(self.cwd, p, false);
      if (g.err) { if (!o.f.f) { ctx.err.push("rm: cannot remove '" + p + "': " + g.err); code = 1; } return; }
      if (g.node.t === "d" && !r) { ctx.err.push("rm: cannot remove '" + p + "': Is a directory"); code = 1; return; }
      if (g.node === fs.root || /(^|\/)\.\.?\/?$/.test(p)) { ctx.err.push("rm: refusing to remove '.' or '..' directory: skipping '" + p + "'"); code = 1; return; }
      if (g.node.t === "d" && (self.cwd + "/").indexOf(g.path + "/") === 0) self.cwd = fs.walk(g.path.replace(/\/[^/]*$/, "") || "/", true).path;
      var pr = fs.parent(self.cwd, p); if (pr.err) pr = fs.parent("/", g.path);
      fs.unlink(pr.dir, pr.name);
      if (o.f.v) ctx.out.push("removed '" + p + "'\n");
    });
    return code;
  };
  function nArg(o, def) { var n = o.vals.n != null ? o.vals.n : def; return n; }
  function headTail(which) {
    return function (argv, ctx) {
      var a = argv.map(function (x) { return /^-\d+$/.test(x) ? "-n" + x.slice(1) : x; });
      var o = opts(a, "nc"), n = nArg(o, "10"), from = false;
      if (/^\+\d+$/.test(n)) { from = true; n = +n.slice(1); } else n = parseInt(n, 10);
      if (isNaN(n)) { ctx.err.push(which + ": invalid number of lines"); return 1; }
      var list = this.readAll(o.args, ctx, which);
      list.forEach(function (x, k) {
        var l = lines(x.data), part = which === "head" ? (n < 0 ? l.slice(0, n) : l.slice(0, n)) : from ? l.slice(Math.max(0, n - 1)) : l.slice(Math.max(0, l.length - n));
        if (list.length > 1) ctx.out.push((k ? "\n" : "") + "==> " + x.name + " <==\n");
        if (part.length) ctx.out.push(part.join("\n") + "\n");
      });
      return ctx.bad ? 1 : 0;
    };
  }
  cmds.head = headTail("head"); cmds.tail = headTail("tail");
  cmds.wc = function (argv, ctx) {
    var o = opts(argv), list = this.readAll(o.args, ctx, "wc"), f = o.f;
    if (!f.l && !f.w && !f.c && !f.m) f = { l: 1, w: 1, c: 1 };
    var rows = [], tot = [0, 0, 0], totalBytes = 0, stdin = !o.args.length;
    list.forEach(function (x) { var c = [lines(x.data).length + (x.data && !/\n$/.test(x.data) ? 0 : 0), (x.data.match(/\S+/g) || []).length, utf8len(x.data)]; c[0] = (x.data.match(/\n/g) || []).length; rows.push([c, x.name]); totalBytes += c[2]; for (var i = 0; i < 3; i++) tot[i] += c[i]; });
    if (list.length > 1) rows.push([tot, "total"]);
    var nums = (f.l ? 1 : 0) + (f.w ? 1 : 0) + (f.c || f.m ? 1 : 0);
    var w = nums === 1 && list.length === 1 ? 0 : stdin ? 7 : String(totalBytes).length;
    rows.forEach(function (r) {
      var parts = []; if (f.l) parts.push(pad(r[0][0], w)); if (f.w) parts.push(pad(r[0][1], w)); if (f.c || f.m) parts.push(pad(r[0][2], w));
      ctx.out.push(parts.join(" ") + (r[1] ? " " + r[1] : "") + "\n");
    });
    return ctx.bad ? 1 : 0;
  };
  cmds.grep = function (argv, ctx) {
    var o = opts(argv, "e"), f = o.f, self = this, fs = this.fs, any = false;
    var pat = o.vals.e != null ? o.vals.e : o.args.shift();
    if (pat == null) { ctx.err.push("Usage: grep [OPTION]... PATTERNS [FILE]..."); return 2; }
    var re; try { re = greRe(pat, f.E, f.i, f.w); } catch (e) { ctx.err.push("grep: invalid pattern"); return 2; }
    var list = [];
    if (f.r || f.R) {
      var starts = o.args.length ? o.args : ["."];
      starts.forEach(function (s) {
        var g = fs.get(self.cwd, s, true);
        if (g.err) { ctx.err.push("grep: " + s + ": " + g.err); return; }
        (function rec(n, p) { if (n.t === "d") Object.keys(n.kids).sort().forEach(function (k) { rec(fs.nodes[n.kids[k]], p.replace(/\/$/, "") + "/" + k); }); else if (n.t === "f" && !n.kind) list.push({ name: p, data: n.data }); })(g.node, s === "." && !o.args.length ? "." : s);
      });
      if (!o.args.length) list.forEach(function (x) { x.name = x.name.replace(/^\.\//, ""); });
    } else list = this.readAll(o.args, ctx, "grep");
    var multi = list.length > 1 || f.r || f.R;
    list.forEach(function (x) {
      var n = 0, cnt = 0;
      lines(x.data).forEach(function (l) {
        n++; re.lastIndex = 0;
        var hit = re.test(l); if (f.v) hit = !hit;
        if (!hit) return;
        cnt++; any = true;
        if (f.c || f.l || f.q) return;
        var pre = (multi && !f.h ? x.name + ":" : "") + (f.n ? n + ":" : "");
        if (f.o && !f.v) { re.lastIndex = 0; var m; while ((m = re.exec(l))) { if (!m[0]) { re.lastIndex++; continue; } ctx.out.push(pre + m[0] + "\n"); } }
        else ctx.out.push(pre + l + "\n");
      });
      if (f.c) ctx.out.push((multi ? x.name + ":" : "") + cnt + "\n");
      if (f.l && cnt) ctx.out.push(x.name + "\n");
    });
    if (ctx.bad) return 2;
    return any ? 0 : 1;
  };
  cmds.sort = function (argv, ctx) {
    var a = []; argv.forEach(function (x) { if (/^\+\d+$/.test(x)) { a.push("-k", String(+x.slice(1) + 1)); } else a.push(x); });
    var o = opts(a, "kto"), f = o.f, key = o.vals.k ? parseInt(o.vals.k, 10) : 0, sep = o.vals.t;
    if (o.vals.k && !(key > 0)) { ctx.err.push("sort: invalid number at field start: invalid count at start of '" + o.vals.k + "'"); return 2; }
    var data = this.readAll(o.args, ctx, "sort").map(function (x) { return x.data; }).join("");
    var l = lines(data);
    function keyOf(s) {
      if (!key) return s;
      if (sep) return s.split(sep).slice(key - 1).join(sep);
      var m = s.match(/\s*\S+/g) || [];
      return m.slice(key - 1).join("");
    }
    function num(s) { var m = /^\s*(-?\d+(\.\d+)?)/.exec(s); return m ? parseFloat(m[1]) : 0; }
    function cmpStr(x, y) { return x < y ? -1 : x > y ? 1 : 0; }
    var idx = l.map(function (s, i) { return i; });
    idx.sort(function (i, j) {
      var x = l[i], y = l[j], kx = keyOf(x), ky = keyOf(y), c;
      if (f.n) c = num(kx) - num(ky); else c = f.f ? cmpStr(kx.toLowerCase(), ky.toLowerCase()) : cmpStr(kx.replace(/^\s+/, f.b ? "" : "$&"), ky.replace(/^\s+/, f.b ? "" : "$&"));
      if (c === 0 && !f.s) c = cmpStr(x, y);
      if (c === 0) c = i - j;
      return f.r ? -c : c;
    });
    var res = idx.map(function (i) { return l[i]; });
    if (f.u) res = res.filter(function (s, i) { return i === 0 || (f.n ? num(keyOf(s)) !== num(keyOf(res[i - 1])) : keyOf(s) !== keyOf(res[i - 1])); });
    if (o.vals.o) { var fn = this.openOut(o.vals.o, false); if (!fn.err) fn.data = res.length ? res.join("\n") + "\n" : ""; return 0; }
    if (res.length) ctx.out.push(res.join("\n") + "\n");
    return ctx.bad ? 2 : 0;
  };
  cmds.uniq = function (argv, ctx) {
    var o = opts(argv), data = this.readAll(o.args.slice(0, 1), ctx, "uniq")[0], res = [];
    if (!data) return 1;
    lines(data.data).forEach(function (s) { var t = res[res.length - 1]; if (t && (o.f.i ? t[0].toLowerCase() === s.toLowerCase() : t[0] === s)) t[1]++; else res.push([s, 1]); });
    res.forEach(function (r) { if (o.f.d && r[1] < 2) return; if (o.f.u && r[1] > 1) return; ctx.out.push((o.f.c ? pad(r[1], 7) + " " : "") + r[0] + "\n"); });
  };
  function rangeList(spec) {
    var out = [];
    String(spec).split(",").forEach(function (p) { var m = /^(\d*)(-?)(\d*)$/.exec(p); if (!m) throw new Error("invalid field list"); var a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : 1e9) : a; if (a < 1) throw new Error("fields are numbered from 1"); out.push([a, b]); });
    return function (i) { return out.some(function (r) { return i >= r[0] && i <= r[1]; }); };
  }
  cmds.cut = function (argv, ctx) {
    var o = opts(argv, "dfc"), d = o.vals.d == null ? "\t" : o.vals.d, sel;
    if (o.vals.f == null && o.vals.c == null) { ctx.err.push("cut: you must specify a list of bytes, characters, or fields"); return 1; }
    if (d.length !== 1) { ctx.err.push("cut: the delimiter must be a single character"); return 1; }
    try { sel = rangeList(o.vals.f != null ? o.vals.f : o.vals.c); } catch (e) { ctx.err.push("cut: " + e.message); return 1; }
    var data = this.readAll(o.args, ctx, "cut").map(function (x) { return x.data; }).join("");
    lines(data).forEach(function (l) {
      if (o.vals.c != null) { ctx.out.push(l.split("").filter(function (c, i) { return sel(i + 1); }).join("") + "\n"); return; }
      if (l.indexOf(d) < 0) { ctx.out.push(l + "\n"); return; }
      ctx.out.push(l.split(d).filter(function (c, i) { return sel(i + 1); }).join(d) + "\n");
    });
  };
  function trSet(s) { var out = ""; s = s.replace(/\\n/g, "\n").replace(/\[:upper:\]/g, "A-Z").replace(/\[:lower:\]/g, "a-z").replace(/\[:digit:\]/g, "0-9").replace(/\[:space:\]/g, " \t\n"); for (var i = 0; i < s.length; i++) { if (s[i + 1] === "-" && i + 2 < s.length) { for (var c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) out += String.fromCharCode(c); i += 2; } else out += s[i]; } return out; }
  cmds.tr = function (argv, ctx) {
    var o = opts(argv), a = trSet(o.args[0] || ""), b = trSet(o.args[1] || ""), s = ctx.stdin || "";
    if (!o.args.length || (!o.f.d && !o.f.s && o.args.length < 2)) { ctx.err.push("tr: missing operand"); return 1; }
    var r = "";
    for (var i = 0; i < s.length; i++) { var k = a.indexOf(s[i]); if (k < 0) r += s[i]; else if (!o.f.d) r += b[Math.min(k, b.length - 1)] || s[i]; }
    if (o.f.s) { var set = o.f.d ? b : (b || a); r = r.replace(/(.)\1+/g, function (m, c) { return set.indexOf(c) >= 0 ? c : m; }); }
    ctx.out.push(r);
  };
  cmds.ln = function (argv, ctx) {
    var o = opts(argv), fs = this.fs, sym = o.f.s;
    if (!o.args.length) { ctx.err.push("ln: missing file operand"); return 1; }
    var target = o.args[0], name = o.args[1] || target.replace(/\/$/, "").split("/").pop();
    var ng = fs.get(this.cwd, name, true);
    if (!ng.err && ng.node.t === "d" && o.args[1]) name = name.replace(/\/$/, "") + "/" + target.replace(/\/$/, "").split("/").pop();
    var pr = fs.parent(this.cwd, name);
    if (pr.err) { ctx.err.push("ln: failed to create " + (sym ? "symbolic" : "hard") + " link '" + name + "': " + pr.err); return 1; }
    if (pr.dir.kids[pr.name] != null) { if (o.f.f) fs.unlink(pr.dir, pr.name); else { ctx.err.push("ln: failed to create " + (sym ? "symbolic" : "hard") + " link '" + name + "': File exists"); return 1; } }
    if (sym) { var l = fs.mk("l", 511); l.target = target; pr.dir.kids[pr.name] = l.ino; pr.dir.mt = now(); return 0; }
    var g = fs.get(this.cwd, target, false);
    if (g.err) { ctx.err.push("ln: failed to access '" + target + "': " + g.err); return 1; }
    if (g.node.t === "d") { ctx.err.push("ln: " + target + ": hard link not allowed for directory"); return 1; }
    pr.dir.kids[pr.name] = g.node.ino; g.node.nl++; pr.dir.mt = now();
  };
  function chmodApply(mode, spec, isDir) {
    if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8);
    var m = mode, ok = true;
    spec.split(",").forEach(function (part) {
      var r = /^([ugoa]*)([-+=])([rwxX]*)$/.exec(part);
      if (!r) { ok = false; return; }
      var who = r[1] || "a", bits = 0;
      var perm = (r[3].indexOf("r") >= 0 ? 4 : 0) | (r[3].indexOf("w") >= 0 ? 2 : 0) | (r[3].indexOf("x") >= 0 || (r[3].indexOf("X") >= 0 && (isDir || mode & 73)) ? 1 : 0);
      if (who.indexOf("u") >= 0 || who.indexOf("a") >= 0) bits |= perm << 6;
      if (who.indexOf("g") >= 0 || who.indexOf("a") >= 0) bits |= perm << 3;
      if (who.indexOf("o") >= 0 || who.indexOf("a") >= 0) bits |= perm;
      var maskW = 0; if (who.indexOf("u") >= 0 || who.indexOf("a") >= 0) maskW |= 448; if (who.indexOf("g") >= 0 || who.indexOf("a") >= 0) maskW |= 56; if (who.indexOf("o") >= 0 || who.indexOf("a") >= 0) maskW |= 7;
      if (r[2] === "+") m |= bits; else if (r[2] === "-") m &= ~bits; else m = (m & ~maskW) | bits;
    });
    return ok ? m & 4095 : null;
  }
  LT.osChmod = chmodApply;
  cmds.chmod = function (argv, ctx) {
    var a = argv.slice(), self = this, code = 0, rec = false;
    if (a[0] === "-R") { rec = true; a.shift(); }
    if (a.length < 2) { ctx.err.push(a.length ? "chmod: missing operand after '" + a[0] + "'" : "chmod: missing operand"); return 1; }
    var spec = a.shift();
    if (chmodApply(0, spec, false) == null) { ctx.err.push("chmod: invalid mode: '" + spec + "'"); return 1; }
    a.forEach(function (p) {
      var g = self.fs.get(self.cwd, p, true);
      if (g.err) { ctx.err.push("chmod: cannot access '" + p + "': " + g.err); code = 1; return; }
      (function ap(n) { n.mode = chmodApply(n.mode, spec, n.t === "d"); if (rec && n.t === "d") Object.keys(n.kids).forEach(function (k) { var c = self.fs.nodes[n.kids[k]]; if (c.t !== "l") ap(c); }); })(g.node);
    });
    return code;
  };
  function fileType(fs, n) {
    if (n.t === "d") return "directory";
    if (n.t === "l") return "symbolic link to " + n.target;
    if (n.t === "p") return "fifo (named pipe)";
    var k = n.kind, m = n.meta || {};
    if (k === "elf") return "ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked, interpreter /lib64/ld-linux-x86-64.so.2, for GNU/Linux 3.2.0, " + (m.stripped ? "stripped" : "not stripped");
    if (k === "so") return "ELF 64-bit LSB shared object, x86-64, version 1 (GNU/Linux), dynamically linked, stripped";
    if (k === "obj") return "ELF 64-bit LSB relocatable, x86-64, version 1 (SYSV), not stripped";
    if (k === "ko") return "ELF 64-bit LSB relocatable, x86-64, version 1 (SYSV), BuildID[sha1] present, with debug_info, not stripped";
    if (k === "png") return "PNG image data, " + (m.w || 4) + " x " + (m.h || 4) + ", 8-bit/color RGBA, non-interlaced";
    if (k === "jpg") return "JPEG image data, JFIF standard 1.01";
    if (k === "tar") return "POSIX tar archive (GNU)";
    if (k === "gz") return 'gzip compressed data, was "' + (m.was || "data") + '", from Unix';
    if (k === "zip") return "Zip archive data, at least v2.0 to extract, compression method=deflate";
    if (k === "pdf") return "PDF document, version 1.7";
    var d = n.data || "";
    if (!d) return "empty";
    var ascii = !/[^\x00-\x7f]/.test(d), kind = ascii ? "ASCII text" : "Unicode text, UTF-8 text";
    if (/^#!\s*\/bin\/(ba)?sh/.test(d)) return (/bash/.test(d.split("\n")[0]) ? "Bourne-Again shell script" : "POSIX shell script") + ", " + kind + " executable";
    if (/^#!.*python/.test(d)) return "Python script, " + kind + " executable";
    if (/^\s*<(!DOCTYPE html|html)/i.test(d)) return "HTML document, " + kind;
    if (/^\s*(#include|\/\*|int main)/.test(d)) return "C source, " + kind;
    if (/^obj-m|^all:|^[\w.]+:\s/m.test(d) && /\n\t/.test(d)) return "makefile script, " + kind;
    return kind + (/\r\n/.test(d) ? ", with CRLF line terminators" : "");
  }
  LT.osFileType = function (spec) { var fs = new FS(); fs.put("/x", spec); return fileType(fs, fs.nodes[fs.root.kids.x]); };
  cmds.file = function (argv, ctx) {
    var self = this, code = 0;
    if (!argv.length) { ctx.err.push("Usage: file [-bchikLlNnprsSvzZ0] [--apple] [--mime-encoding] [--mime-type] file ..."); return 1; }
    var w = Math.max.apply(null, argv.map(function (a) { return a.length; }));
    argv.forEach(function (p) {
      var g = self.fs.get(self.cwd, p, false);
      ctx.out.push(p + ":" + pad("", w - p.length + 1, true) + (g.err ? "cannot open `" + p + "' (" + g.err + ")" : fileType(self.fs, g.node)) + "\n");
    });
    return code;
  };
  cmds.find = function (argv, ctx) {
    var fs = this.fs, self = this, start = [], i = 0, name = null, type = null, ic = false;
    while (i < argv.length && argv[i][0] !== "-") start.push(argv[i++]);
    for (; i < argv.length; i++) {
      if (argv[i] === "-name" || argv[i] === "-iname") { ic = argv[i] === "-iname"; name = argv[++i]; if (name == null) { ctx.err.push("find: missing argument to `" + argv[i - 1] + "'"); return 1; } }
      else if (argv[i] === "-type") { type = argv[++i]; if (!/^[fdlp]$/.test(type || "")) { ctx.err.push("find: Unknown argument to -type: " + type); return 1; } }
      else { ctx.err.push("find: unknown predicate `" + argv[i] + "'"); return 1; }
    }
    if (!start.length) start = ["."];
    var re = name ? new RegExp(globRe(name).source, ic ? "i" : "") : null;
    start.forEach(function (s0) {
      var s = s0 === "~" ? fs.home : s0.replace(/^~\//, fs.home + "/");
      var g = fs.get(self.cwd, s, true);
      if (g.err) { ctx.err.push("find: '" + s0 + "': " + g.err); return; }
      (function rec(n, p, base) {
        var t = n.t === "f" ? "f" : n.t;
        if ((!re || re.test(base)) && (!type || type === t)) ctx.out.push(p + "\n");
        if (n.t === "d") Object.keys(n.kids).sort().forEach(function (k) { rec(fs.nodes[n.kids[k]], p.replace(/\/$/, "") + "/" + k, k); });
      })(g.node, s, s.replace(/\/$/, "").split("/").pop() || s);
    });
  };
  cmds.tar = function (argv, ctx) {
    var fs = this.fs, self = this, a = argv.slice(), fl = "", file = null, dirC = null, items = [];
    if (a.length && /^[a-zA-Z]+$/.test(a[0])) a[0] = "-" + a[0];
    for (var i = 0; i < a.length; i++) {
      if (a[i] === "-C") { dirC = a[++i]; continue; }
      if (a[i][0] === "-") { var s = a[i].slice(1); fl += s; if (s.indexOf("f") >= 0) { file = a[++i]; } continue; }
      items.push(a[i]);
    }
    var mode = /c/.test(fl) ? "c" : /t/.test(fl) ? "t" : /x/.test(fl) ? "x" : null, v = /v/.test(fl), z = /z/.test(fl);
    if (!mode) { ctx.err.push("tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options"); return 2; }
    if (!file) { ctx.err.push("tar: Refusing to read or write archive data on a terminal; use -f file"); return 2; }
    function walkList(n, p, out) { out.push([p + (n.t === "d" ? "/" : ""), n]); if (n.t === "d") Object.keys(n.kids).sort().forEach(function (k) { walkList(fs.nodes[n.kids[k]], p + "/" + k, out); }); }
    if (mode === "c") {
      if (!items.length) { ctx.err.push("tar: Cowardly refusing to create an empty archive"); return 2; }
      var snap = [], bad = false;
      items.forEach(function (it) { var g = fs.get(self.cwd, it, false); if (g.err) { ctx.err.push("tar: " + it + ": Cannot stat: " + g.err); bad = true; return; } snap.push([it.replace(/\/$/, ""), fs.clone(g.node)]); });
      var list = []; snap.forEach(function (s) { walkList(s[1], s[0], list); });
      if (v) list.forEach(function (e) { ctx.out.push(e[0] + "\n"); });
      var n = this.openOut(file, false); if (n.err) { ctx.err.push("tar: " + file + ": " + n.err); return 2; }
      var bytes = 0; list.forEach(function (e) { bytes += 512 + (e[1].t === "f" ? Math.ceil(fs.size(e[1]) / 512) * 512 : 0); });
      n.kind = z ? "gz" : "tar"; n.meta = { was: file.replace(/\.gz$/, "").split("/").pop() }; n.tar = snap; n.size = z ? Math.max(120, Math.round(bytes / 40)) : Math.ceil((bytes + 1024) / 10240) * 10240;
      return bad ? 2 : 0;
    }
    var g = fs.get(this.cwd, file, true);
    if (g.err) { ctx.err.push("tar: " + file + ": Cannot open: " + g.err); return 2; }
    if (!g.node.tar) { ctx.err.push("tar: This does not look like a tar archive"); return 2; }
    var all = []; g.node.tar.forEach(function (s) { walkList(s[1], s[0], all); });
    if (mode === "t") { all.forEach(function (e) { var n = e[1]; ctx.out.push(v ? permStr(n) + " " + fs.user + "/" + fs.user + " " + pad(n.t === "f" ? fs.size(n) : 0, 6) + " " + isoMin(n.mt) + " " + e[0] + "\n" : e[0] + "\n"); }); return 0; }
    var into = dirC ? fs.get(this.cwd, dirC, true) : { node: fs.get(this.cwd, ".", true).node };
    if (into.err || into.node.t !== "d") { ctx.err.push("tar: " + dirC + ": Cannot open: No such file or directory"); return 2; }
    g.node.tar.forEach(function (s) {
      var parts = s[0].split("/").filter(function (x) { return x && x !== ".."; }), cur = into.node;
      for (var k = 0; k < parts.length - 1; k++) { var ino = cur.kids[parts[k]]; if (ino == null) { var d = fs.mk("d", 493); cur.kids[parts[k]] = d.ino; cur = d; } else cur = fs.nodes[ino]; }
      var c = fs.clone(s[1]), name = parts[parts.length - 1];
      if (cur.kids[name] != null) fs.unlink(cur, name);
      cur.kids[name] = c.ino;
    });
    if (v) all.forEach(function (e) { ctx.out.push(e[0] + "\n"); });
  };
  cmds.stat = function (argv, ctx) {
    var self = this, fs = this.fs, code = 0;
    if (!argv.length) { ctx.err.push("stat: missing operand"); return 1; }
    argv.forEach(function (p) {
      var g = fs.get(self.cwd, p, false);
      if (g.err) { ctx.err.push("stat: cannot statx '" + p + "': " + g.err); code = 1; return; }
      var n = g.node, sz = fs.size(n), bl = n.t === "d" ? 8 : n.t === "f" ? Math.ceil(sz / 4096) * 8 : 0;
      var type = { d: "directory", l: "symbolic link", p: "fifo" }[n.t] || (sz ? "regular file" : "regular empty file");
      ctx.out.push("  File: " + p + (n.t === "l" ? " -> " + n.target : "") + "\n  Size: " + pad(sz, 10, true) + "\tBlocks: " + pad(bl, 10, true) + " IO Block: 4096   " + type + "\nDevice: 8,1\tInode: " + n.ino + "     Links: " + fs.nlink(n) + "\nAccess: (" + ("000" + (n.t === "l" ? 511 : n.mode).toString(8)).slice(-4) + "/" + permStr(n) + ")  Uid: ( 1000/      " + fs.user + ")   Gid: ( 1000/      " + fs.user + ")\nModify: " + n.mt.toISOString().replace("T", " ").replace(/\..*/, "") + "\n");
    });
    return code;
  };
  cmds.mkfifo = function (argv, ctx) {
    var o = opts(argv, "m"), self = this, code = 0;
    if (!o.args.length) { ctx.err.push("mkfifo: missing operand"); return 1; }
    o.args.forEach(function (p) {
      var pr = self.fs.parent(self.cwd, p);
      if (pr.err) { ctx.err.push("mkfifo: cannot create fifo '" + p + "': " + pr.err); code = 1; return; }
      if (pr.dir.kids[pr.name] != null) { ctx.err.push("mkfifo: cannot create fifo '" + p + "': File exists"); code = 1; return; }
      var n = self.fs.mk("p", 420); if (o.vals.m) n.mode = chmodApply(420, o.vals.m, false) || 420; pr.dir.kids[pr.name] = n.ino;
    });
    return code;
  };
  cmds.whoami = function (a, ctx) { ctx.out.push(this.fs.user + "\n"); };
  cmds.hostname = function (a, ctx) { ctx.out.push("vm\n"); };
  cmds.id = function (a, ctx) { ctx.out.push("uid=1000(" + this.fs.user + ") gid=1000(" + this.fs.user + ") groups=1000(" + this.fs.user + "),27(sudo)\n"); };
  cmds.uname = function (argv, ctx) {
    var f = opts(argv).f, K = "6.8.0-49-generic", parts = [];
    if (f.a) { ctx.out.push("Linux vm " + K + " #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux\n"); return; }
    if (f.s || (!f.n && !f.r && !f.m && !f.o && !f.v)) parts.push("Linux");
    if (f.n) parts.push("vm"); if (f.r) parts.push(K); if (f.v) parts.push("#49-Ubuntu SMP PREEMPT_DYNAMIC"); if (f.m) parts.push("x86_64"); if (f.o) parts.push("GNU/Linux");
    ctx.out.push(parts.join(" ") + "\n");
  };
  cmds.date = function (argv, ctx) {
    var d = now(), fmt = argv[0] && argv[0][0] === "+" ? argv[0].slice(1) : null;
    if (!fmt) { ctx.out.push(DAYS[d.getDay()] + " " + MON[d.getMonth()] + " " + pad(d.getDate(), 2) + " " + d.toTimeString().slice(0, 8) + " PKT " + d.getFullYear() + "\n"); return; }
    var full = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], fm = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    function z(n) { return ("0" + n).slice(-2); }
    ctx.out.push(fmt.replace(/%([AaBbdmYyHMSjF%T])/g, function (m, c) { return { A: full[d.getDay()], a: DAYS[d.getDay()], B: fm[d.getMonth()], b: MON[d.getMonth()], d: z(d.getDate()), m: z(d.getMonth() + 1), Y: d.getFullYear(), y: z(d.getFullYear() % 100), H: z(d.getHours()), M: z(d.getMinutes()), S: z(d.getSeconds()), F: d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()), T: z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds()), j: "", "%": "%" }[c]; }) + "\n");
  };
  cmds.cal = function (argv, ctx) {
    var d = now(), m = d.getMonth(), y = d.getFullYear();
    if (argv.length === 2) { m = parseInt(argv[0], 10) - 1; y = parseInt(argv[1], 10); }
    else if (argv.length === 1) { y = parseInt(argv[0], 10); var all = []; for (var k = 0; k < 12; k++) all.push(cal(k, y)); ctx.out.push(all.join("\n\n") + "\n"); return; }
    if (!(m >= 0 && m < 12) || !(y > 0 && y < 10000)) { ctx.err.push("cal: invalid month or year"); return 1; }
    ctx.out.push(cal(m, y) + "\n");
  };
  cmds.ps = function (argv, ctx) {
    var p = this.pid += 2;
    ctx.out.push("    PID TTY          TIME CMD\n   9401 pts/0    00:00:00 bash\n" + pad(p, 7) + " pts/0    00:00:00 ps\n");
  };
  cmds.df = function (argv, ctx) {
    var hh = opts(argv).f.h;
    ctx.out.push(hh ? "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda2        49G   13G   34G  28% /\ntmpfs           3.9G     0  3.9G   0% /dev/shm\n" : "Filesystem     1K-blocks     Used Available Use% Mounted on\n/dev/sda2       51290592 13471232  35181868  28% /\ntmpfs            4026920        0   4026920   0% /dev/shm\n");
  };
  cmds.free = function (argv, ctx) {
    var hh = opts(argv).f.h;
    ctx.out.push(hh ? "               total        used        free      shared  buff/cache   available\nMem:           7.8Gi       1.2Gi       5.1Gi        15Mi       1.5Gi       6.4Gi\nSwap:          2.0Gi          0B       2.0Gi\n" : "               total        used        free      shared  buff/cache   available\nMem:         8053840     1258292     5348120       15360     1572996     6795548\nSwap:        2097148           0     2097148\n");
  };
  cmds.who = function (a, ctx) { ctx.out.push(this.fs.user + "     pts/0        " + isoMin(now()) + "\n"); };
  cmds.history = function (a, ctx) { ctx.out.push(this.hist.map(function (l, i) { return pad(i + 1, 5) + "  " + l; }).join("\n") + "\n"); };
  cmds.clear = function (a, ctx) { ctx.clear = 1; };
  cmds.sleep = function (a, ctx) { if (!a.length || isNaN(parseFloat(a[0]))) { ctx.err.push("sleep: missing operand"); return 1; } };
  cmds["true"] = function () { return 0; }; cmds["false"] = function () { return 1; };
  cmds.bc = function (argv, ctx) { var o = opts(argv); var list = this.readAll(o.args, ctx, "bc"); var r = bc(list.map(function (x) { return x.data; }).join("\n"), o.f.l); if (r) ctx.out.push(r + "\n"); };
  cmds.which = function (argv, ctx) { var self = this; argv.forEach(function (c) { if (self.cmds[c] && !/^(cd|history|help|man|clear|exit)$/.test(c)) ctx.out.push("/usr/bin/" + c + "\n"); }); };
  cmds.man = function (argv, ctx) {
    if (!argv.length) { ctx.err.push("What manual page do you want?\nFor example, try 'man man'."); return 1; }
    var t = MAN[argv[0]];
    if (!t) { ctx.err.push("No manual entry for " + argv[0]); return 16; }
    ctx.out.push(argv[0].toUpperCase() + "(1)\n  " + t + "\n(The real man page is much longer: scroll with the arrow keys and quit with q.)\n");
  };
  cmds.help = function (a, ctx) { ctx.out.push("Commands this practice terminal understands:\n" + Object.keys(MAN).sort().join(" ") + "\nAlso: | > >> < 2> ; && and * wildcards. Type man name for a short help line. Up and down arrows bring back old commands, Tab completes names.\n"); };
  cmds.exit = function (a, ctx) { ctx.out.push("(exit does nothing here: press Reset to start again)\n"); };
  cmds.gcc = function (argv, ctx) {
    var o = opts(argv, "oOlI"), fs = this.fs, self = this, srcs = o.args.filter(function (a) { return /\.[co]$/.test(a); });
    if (!srcs.length) { ctx.err.push("gcc: fatal error: no input files\ncompilation terminated."); return 1; }
    var runs = null, bad = false;
    srcs.forEach(function (s) { var g = fs.get(self.cwd, s, true); if (g.err) { ctx.err.push("cc1: fatal error: " + s + ": No such file or directory\ncompilation terminated."); bad = true; } else if (g.node.runs != null) runs = g.node.runs; });
    if (bad) return 1;
    if (o.f.c) { srcs.forEach(function (s) { var n = self.openOut((o.vals.o && srcs.length === 1) ? o.vals.o : s.replace(/\.c$/, ".o").split("/").pop(), false); n.kind = "obj"; n.size = 1800; }); return 0; }
    var out = this.openOut(o.vals.o || "a.out", false); out.kind = "elf"; out.size = 15960; out.mode = 493; if (runs != null) out.runs = runs;
  };

  /* ---- the terminal widget ---- */
  function checkTask(sh, t, line, outText) {
    var fs = sh.fs, ok = true;
    function g(p, follow) { return fs.walk(fs.norm(sh.cwd, p.replace(/^~/, fs.home)), follow !== false); }
    if (t.cmd) ok = ok && new RegExp(t.cmd).test(line);
    if (t.out) ok = ok && new RegExp(t.out, "m").test(outText);
    if (t.exists) { var r = g(t.exists, t.type !== "l"); ok = ok && !r.err && (!t.type || { d: "d", f: "f", l: "l", p: "p" }[t.type] === r.node.t); }
    if (t.gone) ok = ok && !!g(t.gone, false).err;
    if (t.has) { var h2 = g(t.has[0]); ok = ok && !h2.err && h2.node.t === "f" && new RegExp(t.has[1], "m").test(h2.node.data); }
    if (t.nlink) { var nl = g(t.nlink[0], false); ok = ok && !nl.err && fs.nlink(nl.node) === t.nlink[1]; }
    if (t.perm) { var pm = g(t.perm[0]); ok = ok && !pm.err && (pm.node.mode & 511).toString(8) === t.perm[1]; }
    if (t.cwd) ok = ok && sh.cwd === fs.norm("/", t.cwd.replace(/^~/, fs.home));
    return ok;
  }
  LT.osShell = Shell; LT.osCheckTask = checkTask;

  LT.register("os-term", function (el, cfg) {
    var sh, screen = h("div.oz-term", { role: "log", "aria-label": "Terminal" }), input, promptEl, line, pending = null, typedLines = [], hi = 0, done = {};
    var tasks = cfg.tasks || [], chk = h("ul.oz-chk"), prog = h("span.lt-note");
    var ctrlD = LT.btn("Ctrl+D (end input)", function () { finishInput(); }, "primary"), ctrlC = LT.btn("Ctrl+C", function () { cancel(); });
    ctrlD.hidden = ctrlC.hidden = true;
    function addLine(text, cls) { var p = h("p.ln" + (cls ? "." + cls : "")); p.textContent = text; screen.insertBefore(p, line); }
    function fresh() {
      sh = new Shell(cfg); screen.innerHTML = ""; pending = null; typedLines = []; ctrlD.hidden = ctrlC.hidden = true;
      promptEl = h("span.pr"); input = h("input", { type: "text", "aria-label": "Command", spellcheck: "false", autocomplete: "off", autocapitalize: "off" });
      line = h("div.inl", promptEl, input); screen.appendChild(line);
      if (cfg.motd !== false) addLine(cfg.motd || "Practice terminal. Type help to see the commands, or click a command in the list below.", "dim");
      (cfg.boot || []).forEach(function (c) { sh.hist.push(c); var r = sh.run(c); addLine(sh.prompt() + c, "pr"); show(r); });
      promptEl.textContent = sh.prompt();
      input.addEventListener("keydown", key);
      hi = sh.hist.length;
    }
    function show(res) { res.forEach(function (r) { if (r.clear) { [].slice.call(screen.querySelectorAll(".ln")).forEach(function (x) { x.remove(); }); } if (r.o != null) addLine(r.o); if (r.e) addLine(r.e, "er"); }); }
    function key(e) {
      if (e.key === "Enter") { e.preventDefault(); submit(input.value); }
      else if (e.key === "ArrowUp" && !pending) { e.preventDefault(); if (hi > 0) { hi--; input.value = sh.hist[hi]; } }
      else if (e.key === "ArrowDown" && !pending) { e.preventDefault(); if (hi < sh.hist.length) { hi++; input.value = sh.hist[hi] || ""; } }
      else if (e.key === "Tab") { e.preventDefault(); complete(); }
      else if ((e.key === "d" || e.key === "D") && e.ctrlKey) { e.preventDefault(); if (pending) finishInput(); }
      else if ((e.key === "c" || e.key === "C") && e.ctrlKey && !window.getSelection().toString()) { e.preventDefault(); cancel(); }
      else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); show([{ clear: 1 }]); }
    }
    function complete() {
      var v = input.value, m = /(\S*)$/.exec(v), w = m[1], i = w.lastIndexOf("/"), dirp = i >= 0 ? w.slice(0, i + 1) : "", base = w.slice(i + 1);
      var cands;
      if (!/\s/.test(v.trim()) && !dirp) cands = Object.keys(sh.cmds).filter(function (c) { return c.indexOf(base) === 0; }).map(function (c) { return c + " "; });
      else {
        var g = sh.fs.get(sh.cwd, dirp || ".", true);
        if (g.err || g.node.t !== "d") return;
        cands = Object.keys(g.node.kids).filter(function (n) { return n.indexOf(base) === 0 && (base[0] === "." || n[0] !== "."); }).map(function (n) { return n + (sh.fs.nodes[g.node.kids[n]].t === "d" ? "/" : " "); });
      }
      if (cands.length === 1) input.value = v.slice(0, v.length - base.length) + cands[0];
      else if (cands.length > 1) {
        var pre = cands.reduce(function (a, b) { var k = 0; while (k < a.length && a[k] === b[k]) k++; return a.slice(0, k); });
        if (pre.length > base.length) input.value = v.slice(0, v.length - base.length) + pre;
        else { addLine(sh.prompt() + v, "pr"); addLine(cands.map(function (c) { return c.trim(); }).join("  ")); }
      }
    }
    function cancel() { if (pending) { addLine("^C", "dim"); pending = null; typedLines = []; ctrlD.hidden = ctrlC.hidden = true; promptEl.textContent = sh.prompt(); } else { addLine(sh.prompt() + input.value + "^C", "pr"); input.value = ""; } }
    function finishInput() {
      if (!pending) return;
      var txt = typedLines.length ? typedLines.join("\n") + "\n" : "";
      var c = pending; pending = null; typedLines = []; ctrlD.hidden = ctrlC.hidden = true;
      var r = sh.run(c, txt); show(r); after(c, r);
      promptEl.textContent = sh.prompt(); screen.scrollTop = screen.scrollHeight;
    }
    function submit(v) {
      input.value = "";
      if (pending) { if (v === "^D") return finishInput(); addLine(v); typedLines.push(v); screen.scrollTop = screen.scrollHeight; return; }
      addLine(sh.prompt() + v, "pr");
      var c = v.trim();
      if (c) { sh.hist.push(c); hi = sh.hist.length; }
      if (!c) return;
      var p = sh.parse(c);
      if (!p.err && p.seq.length === 1 && sh.wantsInput(p.seq[0])) {
        pending = c; ctrlD.hidden = ctrlC.hidden = false; promptEl.textContent = "";
        addLine("(type lines, then press Ctrl+D to end the input)", "dim");
        return;
      }
      var r = sh.run(c); show(r); after(c, r);
      promptEl.textContent = sh.prompt(); screen.scrollTop = screen.scrollHeight;
    }
    function after(c, r) {
      var txt = r.map(function (x) { return (x.o || "") + "\n" + (x.e || ""); }).join("\n"), changed = false;
      tasks.forEach(function (t, i) { if (!done[i] && checkTask(sh, t, c, txt)) { done[i] = 1; changed = true; } });
      if (changed) drawTasks();
    }
    function drawTasks() {
      chk.innerHTML = "";
      var n = 0;
      tasks.forEach(function (t, i) {
        if (done[i]) n++;
        chk.appendChild(h("li" + (done[i] ? ".ok" : ""), h("span", { html: t.t }), t.eg ? h("code", { title: "Put this command in the terminal", onclick: function () { input.value = t.eg; input.focus(); } }, t.eg) : null));
      });
      prog.textContent = tasks.length ? n + " of " + tasks.length + " done" + (n === tasks.length ? ". Well done." : ". Click a grey command to copy it into the terminal, then press Enter.") : "";
    }
    screen.addEventListener("click", function () { if (!window.getSelection().toString()) input.focus(); });
    fresh();
    el.append(screen, h("div.oz-keys", LT.btn("Run", function () { submit(input.value); input.focus(); }, "primary"), ctrlD, ctrlC, LT.btn("Tab", function () { complete(); input.focus(); }), LT.btn("Clear screen", function () { show([{ clear: 1 }]); }), LT.btn("Reset files", function () { done = {}; fresh(); drawTasks(); }, "ghost")));
    if (tasks.length) { el.append(h("h4", { style: { margin: ".6rem 0 .2rem" } }, cfg.taskTitle || "Try these"), prog, chk); drawTasks(); }
  });

  /* =====================================================================
     Permissions calculator: rwx boxes, octal, symbolic, chmod and umask
     ===================================================================== */
  LT.register("os-chmod", function (el, cfg) {
    var mode = parseInt(cfg.mode || "644", 8), isDir = cfg.type === "d", umask = parseInt(cfg.umask || "022", 8);
    var who = ["Owner (u)", "Group (g)", "Others (o)"], what = ["r", "w", "x"], bits = [];
    var grid = h("div.oz-grid", { style: { "grid-template-columns": "6.5rem repeat(3, 2.4rem) 3rem" } });
    grid.appendChild(h("span")); what.forEach(function (w) { grid.appendChild(h("b", { style: { "text-align": "center" } }, w)); }); grid.appendChild(h("b", "octal"));
    var digits = [];
    who.forEach(function (wname, i) {
      grid.appendChild(h("span", wname));
      what.forEach(function (w, j) {
        var bit = 1 << (8 - (i * 3 + j));
        var b = h("button.oz-bit", { type: "button", "aria-pressed": "false", "aria-label": wname + " " + w, onclick: function () { mode ^= bit; draw(); } }, w);
        bits.push([b, bit]); grid.appendChild(b);
      });
      var d = h("b.lt-mono", { style: { "text-align": "center" } }); digits.push(d); grid.appendChild(d);
    });
    var oct = LT.input("", { size: 5, label: "Octal mode", on: function () { if (/^[0-7]{3}$/.test(oct.value)) { mode = parseInt(oct.value, 8); err.textContent = ""; draw(true); } else err.textContent = "Type three digits from 0 to 7, like 755."; } });
    var typeSel = LT.select([["f", "a file"], ["d", "a folder"]], isDir ? "d" : "f", function () { isDir = typeSel.value === "d"; draw(); }, "File type");
    var cmd = LT.input(cfg.cmd || "u+x", { size: 12, label: "chmod mode" }), err = LT.err(), out = LT.out(), plain = h("div.lt-explain");
    function apply() {
      var v = cmd.value.trim().replace(/^chmod\s+/, "").split(/\s+/)[0] || "";
      var m = LT.osChmod(mode, v, isDir);
      if (m == null) { err.textContent = "That is not a mode chmod understands. Try 640, u+x, go-w or a=r."; return; }
      err.textContent = ""; var before = mode & 511; mode = m & 511; draw();
      log.textContent = "chmod " + v + ": " + sym(before) + " (" + o3(before) + ")  becomes  " + sym(mode) + " (" + o3(mode) + ")";
    }
    var log = h("p.lt-note");
    function o3(m) { return ("00" + m.toString(8)).slice(-3); }
    function sym(m) { var s = ""; for (var i = 0; i < 9; i++) s += (m >> (8 - i)) & 1 ? "rwx"[i % 3] : "-"; return s; }
    function sentence(m, i) {
      var r = (m >> (6 - 3 * i)) & 7, can = [];
      if (isDir) { if (r & 4) can.push("list the names inside"); if (r & 2) can.push("add and delete names" + (r & 1 ? "" : " (only together with x)")); if (r & 1) can.push("enter it with cd and reach files inside"); }
      else { if (r & 4) can.push("read it"); if (r & 2) can.push("change it"); if (r & 1) can.push("run it as a program"); }
      return ["The owner", "The group", "Everyone else"][i] + (can.length ? " can " + can.join(", ") + "." : " can do nothing with it.");
    }
    var umIn = LT.input(o3(umask), { size: 5, label: "umask", on: function () { if (/^[0-7]{3,4}$/.test(umIn.value)) { umask = parseInt(umIn.value, 8) & 511; uerr.textContent = ""; drawU(); } else uerr.textContent = "A umask is three octal digits, like 022 or 077."; } });
    var uerr = LT.err(), uout = LT.out();
    function drawU() {
      var f = 438 & ~umask, d = 511 & ~umask;
      uout.textContent = "umask " + o3(umask) + "\nnew file:   666 minus umask bits = " + o3(f) + "  -" + sym(f) + "\nnew folder: 777 minus umask bits = " + o3(d) + "  d" + sym(d);
    }
    function draw(fromOct) {
      bits.forEach(function (p) { var on = !!(mode & p[1]); p[0].classList.toggle("on", on); p[0].setAttribute("aria-pressed", on ? "true" : "false"); });
      for (var i = 0; i < 3; i++) digits[i].textContent = (mode >> (6 - 3 * i)) & 7;
      if (!fromOct) oct.value = o3(mode & 511);
      out.textContent = "$ ls -l" + (isDir ? "d project" : " notes.txt") + "\n" + (isDir ? "d" : "-") + sym(mode) + " " + (isDir ? 2 : 1) + " me me " + (isDir ? "4096" : "  41") + " Dec 13 23:10 " + (isDir ? "project" : "notes.txt") + "\n$ chmod " + o3(mode & 511) + (isDir ? " project" : " notes.txt") + "      # the same mode as a number";
      plain.innerHTML = [0, 1, 2].map(function (i) { return esc(sentence(mode, i)); }).join("<br>");
    }
    el.append(LT.row(LT.field("Octal", oct), LT.field("It is", typeSel)), err, grid, out, plain,
      h("h4", { style: { margin: ".7rem 0 .2rem" } }, "Run a chmod command on it"),
      LT.row(LT.field("chmod", cmd, "u+x, go-w, a=r, 750..."), LT.btn("Apply", apply, "primary")), log,
      h("h4", { style: { margin: ".7rem 0 .2rem" } }, "umask: the bits taken away from new files"),
      LT.row(LT.field("umask", umIn)), uerr, uout);
    cmd.addEventListener("keydown", function (e) { if (e.key === "Enter") apply(); });
    draw(); drawU();
  });


})();
