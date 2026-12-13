/* A small Linux-like terminal for practising shell commands in the browser (Operating Systems labs).
   Everything happens in an in-memory file system; nothing touches a real computer. */
(function () {
  const USER = "me", HOST = "vm", HOME = "/home/me";
  const now = () => new Date();
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function seed() {
    const d = (children, mode = 0o755) => ({ t: "d", c: children || {}, m: mode, time: now() });
    const f = (content, mode = 0o644, kind) => ({ t: "f", s: content, m: mode, time: now(), kind });
    const bins = {};
    "bash cat cd chmod cp date df echo file grep head less ls mkdir more mv ps pwd rm rmdir sort tail touch tree uname wc who whoami gcc nano vi".split(" ").forEach(n => bins[n] = f("\x7fELF", 0o755, "elf"));
    return d({
      bin: d(bins), boot: d({ "vmlinuz": f("", 0o600, "kernel") }), dev: d({ null: f("", 0o666, "dev"), tty: f("", 0o666, "dev"), sda: f("", 0o660, "dev") }),
      etc: d({ hostname: f("vm\n"), "os-release": f('PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\n'), passwd: f("root:x:0:0:root:/root:/bin/bash\nme:x:1000:1000:me:/home/me:/bin/bash\n"), fstab: f("/dev/sda1  /  ext4  defaults  0 1\n") }),
      home: d({ me: d({
        Documents: d({ "notes.txt": f("Operating Systems lab notes\n\nWeek 1: what a kernel does\nWeek 2: installing Ubuntu in VirtualBox\nWeek 3: the shell\n"), "marks.csv": f("Ali,IS,3.4\nSara,CS,3.8\nUsman,SE,3.1\n") }),
        Music: d(), Pictures: d({ "logo.png": f("\x89PNG", 0o644, "png") }),
        projects: d({ "os-lab": d({ "hello.sh": f('#!/bin/bash\necho "Hello from a script"\n', 0o755), "hi.c": f('#include <stdio.h>\nint main(void) { printf("hi\\n"); return 0; }\n'), "hi": f("\x7fELF", 0o755, "elf"),
          "page.html": f("<!DOCTYPE html>\n<html><body><p>Hello</p></body></html>\n"), "notes.tar.gz": f("", 0o644, "gz") }) }),
        ".todo": f("remember: lab report due Friday\n") }) }),
      lib: d(), media: d(), mnt: d(), opt: d(), proc: d({ cpuinfo: f("processor\t: 0\nmodel name\t: Virtual CPU\n"), uptime: f("1234.56 2400.11\n") }),
      root: d({}, 0o700), run: d(), sbin: d(), srv: d(), sys: d(), tmp: d({}, 0o1777),
      usr: d({ bin: d(Object.assign({}, bins)), include: d({ "stdio.h": f("/* stdio */\n"), "unistd.h": f("/* unistd */\n") }), share: d() }),
      var: d({ log: d({ syslog: f("Dec 13 10:00:01 vm kernel: Linux version 6.8\n") }) })
    });
  }

  function mount(el) {
    let root = seed(), cwd = HOME, prev = HOME, hist = [], hi = 0, catTarget = null, catBuf = [];
    el.innerHTML = `<div class="ossh"><div class="ossh-bar"><span>${USER}@${HOST}: terminal</span><button type="button" class="ossh-reset">Reset</button></div><pre class="ossh-out" aria-live="polite"></pre><div class="ossh-in"><label class="ossh-p"></label><input type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Type a command"></div></div>`;
    const out = el.querySelector(".ossh-out"), inp = el.querySelector("input"), pl = el.querySelector(".ossh-p");
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const short = p => p === HOME ? "~" : p.startsWith(HOME + "/") ? "~" + p.slice(HOME.length) : p;
    const ps1 = () => catTarget ? "" : `${USER}@${HOST}:${short(cwd)}$ `;
    function print(s, cls) { out.innerHTML += (cls ? `<span class="${cls}">${esc(s)}</span>` : esc(s)) + "\n"; out.scrollTop = out.scrollHeight; }
    function norm(p) {
      if (!p) return cwd;
      if (p === "~" || p.startsWith("~/")) p = HOME + p.slice(1);
      const parts = (p.startsWith("/") ? p : cwd + "/" + p).split("/"), st = [];
      for (const x of parts) { if (!x || x === ".") continue; if (x === "..") st.pop(); else st.push(x); }
      return "/" + st.join("/");
    }
    function node(path) { let n = root; for (const x of path.split("/").filter(Boolean)) { if (!n || n.t !== "d" || !n.c[x]) return null; n = n.c[x]; } return n; }
    const parentOf = p => p.slice(0, p.lastIndexOf("/")) || "/", base = p => p.slice(p.lastIndexOf("/") + 1);
    function glob(pat) {
      if (!/[*?[]/.test(pat)) return [pat];
      const abs = pat.startsWith("/"), segs = pat.split("/");
      let cands = [abs ? "/" : ""];
      segs.forEach((s, i) => {
        if (!s) return;
        const re = /[*?[]/.test(s) ? new RegExp("^" + s.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".").replace(/\[!/g, "[^").replace(/\[:upper:\]/g, "A-Z").replace(/\[:lower:\]/g, "a-z").replace(/\[:digit:\]/g, "0-9").replace(/\[:alpha:\]/g, "A-Za-z").replace(/\[:alnum:\]/g, "A-Za-z0-9") + "$") : null;
        const next = [];
        cands.forEach(c => {
          const dir = node(norm(c || "."));
          if (re) { if (dir && dir.t === "d") Object.keys(dir.c).sort().forEach(k => { if (k[0] !== "." || s[0] === ".") if (re.test(k)) next.push((c && c !== "/" ? c + "/" : c) + k); }); }
          else next.push((c && c !== "/" ? c + "/" : c) + s);
        });
        cands = next;
      });
      return cands.length ? cands : [pat];
    }
    function split(line) {
      const toks = []; let cur = "", q = null, any = false;
      for (const ch of line) {
        if (q) { if (ch === q) q = null; else cur += ch; continue; }
        if (ch === "'" || ch === '"') { q = ch; any = true; continue; }
        if (ch === " ") { if (cur || any) toks.push(cur); cur = ""; any = false; continue; }
        if (ch === "|" || ch === ">") { if (cur || any) toks.push(cur); cur = ""; any = false; toks.push("\u0001" + ch); continue; }
        cur += ch;
      }
      if (cur || any) toks.push(cur);
      const fixed = [];
      toks.forEach(t => { if (t === "\u0001>" && fixed[fixed.length - 1] === "\u0001>") fixed[fixed.length - 1] = "\u0001>>"; else fixed.push(t); });
      return fixed;
    }
    const vars = s => s.replace(/\$(\w+)|\$\{(\w+)\}/g, (m, a, b) => ({ USER, HOME, PWD: cwd, SHELL: "/bin/bash", HOSTNAME: HOST, LOGNAME: USER }[a || b] ?? ""));
    function mode(n) { const m = n.m, r = (b, c) => m & b ? c : "-"; return (n.t === "d" ? "d" : "-") + r(256, "r") + r(128, "w") + r(64, "x") + r(32, "r") + r(16, "w") + r(8, "x") + r(4, "r") + r(2, "w") + (m & 512 ? "t" : r(1, "x")); }
    function stamp(t) { return `${MON[t.getMonth()]} ${String(t.getDate()).padStart(2)} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; }
    const size = n => n.t === "d" ? 4096 : n.s.length;
    function setFile(path, text, append) {
      const dir = node(parentOf(path));
      if (!dir || dir.t !== "d") return `bash: ${path}: No such file or directory`;
      const e = dir.c[base(path)];
      if (e && e.t === "d") return `bash: ${base(path)}: Is a directory`;
      if (e && append) { e.s += text; e.time = now(); } else dir.c[base(path)] = { t: "f", s: text, m: 0o644, time: now() };
      return null;
    }
    const C = {};
    C.help = () => "Commands: pwd cd ls mkdir rmdir touch cat echo cp mv rm tree file less more head tail wc grep sort chmod date cal uname whoami who ps df history clear man\nPipes (|) and redirection (> and >>) work; wildcards * ? [abc] are expanded. cat > file reads lines until you press Ctrl+D.";
    C.pwd = () => cwd;
    C.cd = a => { let t = a[0] === undefined ? HOME : a[0] === "-" ? prev : norm(a[0]); const n = node(t); if (!n) return `bash: cd: ${a[0]}: No such file or directory`; if (n.t !== "d") return `bash: cd: ${a[0]}: Not a directory`; if (t === "/root") return "bash: cd: /root: Permission denied"; const say = a[0] === "-"; prev = cwd; cwd = t; return say ? cwd : ""; };
    C.ls = a => {
      const o = a.filter(x => x[0] === "-").join(""), args = a.filter(x => x[0] !== "-"), all = o.includes("a"), long = o.includes("l"), F = o.includes("F"), R = o.includes("R"), dOnly = o.includes("d");
      const targets = args.length ? args : ["."], res = [], errs = [];
      const fmt = (name, n) => long ? `${mode(n)} 1 ${USER} ${USER} ${String(size(n)).padStart(5)} ${stamp(n.time)} ${name}${F && n.t === "d" ? "/" : ""}` : name + (F ? (n.t === "d" ? "/" : n.m & 64 ? "*" : "") : "");
      const list = (p, label) => {
        const n = node(p);
        let names = Object.keys(n.c).sort((x, y) => x.replace(/^\./, "").localeCompare(y.replace(/^\./, "")));
        if (!all) names = names.filter(x => x[0] !== ".");
        const ent = (all ? [[".", n], ["..", node(parentOf(p)) || n]] : []).concat(names.map(k => [k, n.c[k]]));
        if (label) res.push(label + ":");
        if (long) res.push("total " + ent.length * 4);
        const items = ent.map(([k, c]) => fmt(k, c));
        res.push(long ? items.join("\n") : items.join("  "));
        if (R) names.filter(k => n.c[k].t === "d").forEach(k => { res.push(""); list(p + (p === "/" ? "" : "/") + k, (label ? label : short(p) === "~" ? "." : ".") + "/" + k); });
      };
      const files = [], dirs = [];
      targets.forEach(t => { const p = norm(t), n = node(p); if (!n) errs.push(`ls: cannot access '${t}': No such file or directory`); else if (n.t === "d" && !dOnly) dirs.push([t, p]); else files.push(fmt(t, n)); });
      if (files.length) res.push(long ? files.join("\n") : files.join("  "));
      dirs.forEach(([t, p], i) => { if (files.length || i) res.push(""); list(p, (dirs.length + files.length > 1 || R) ? (R && dirs.length === 1 && !files.length ? t : t) : ""); });
      return errs.concat(res).join("\n").replace(/^\n+/, "");
    };
    C.mkdir = a => { const pflag = a.includes("-p"), errs = []; a.filter(x => x[0] !== "-").forEach(x => {
      const p = norm(x);
      if (pflag) { let cur = ""; p.split("/").filter(Boolean).forEach(s => { cur += "/" + s; if (!node(cur)) node(parentOf(cur)).c[s] = { t: "d", c: {}, m: 0o755, time: now() }; }); return; }
      if (node(p)) return errs.push(`mkdir: cannot create directory '${x}': File exists`);
      const par = node(parentOf(p)); if (!par) return errs.push(`mkdir: cannot create directory '${x}': No such file or directory`);
      par.c[base(p)] = { t: "d", c: {}, m: 0o755, time: now() }; }); return errs.join("\n"); };
    C.rmdir = a => a.map(x => { const p = norm(x), n = node(p); if (!n) return `rmdir: failed to remove '${x}': No such file or directory`; if (n.t !== "d") return `rmdir: failed to remove '${x}': Not a directory`; if (Object.keys(n.c).length) return `rmdir: failed to remove '${x}': Directory not empty`; delete node(parentOf(p)).c[base(p)]; return ""; }).filter(Boolean).join("\n");
    C.touch = a => a.filter(x => x[0] !== "-" && !/\d{4}|may|jan/i.test(x)).map(x => { const p = norm(x), n = node(p); if (n) { n.time = now(); return ""; } return setFile(p, "") || ""; }).filter(Boolean).join("\n");
    C.cat = (a, stdin) => { const nflag = a.includes("-n"), fs = a.filter(x => x[0] !== "-"); let text = "", errs = [];
      if (!fs.length) text = stdin || ""; else fs.forEach(x => { const n = node(norm(x)); if (!n) errs.push(`cat: ${x}: No such file or directory`); else if (n.t === "d") errs.push(`cat: ${x}: Is a directory`); else text += n.kind ? "�� binary data ��\n" : n.s; });
      if (nflag) text = text.replace(/\n$/, "").split("\n").map((l, i) => String(i + 1).padStart(6) + "  " + l).join("\n") + "\n";
      return errs.concat(text.replace(/\n$/, "") === "" && !text ? [] : [text.replace(/\n$/, "")]).join("\n"); };
    C.echo = a => a.join(" ");
    C.less = C.more = (a, stdin) => C.cat(a, stdin) + (a.length ? "\n(less shows one screen at a time: Space for the next page, b to go back, /word to search, q to quit.)" : "");
    C.head = (a, stdin) => { const k = a.indexOf("-n"), n = k >= 0 ? +a[k + 1] : (a.find(x => /^-\d+$/.test(x)) ? -+a.find(x => /^-\d+$/.test(x)) : 10), fs = a.filter((x, i) => x[0] !== "-" && a[i - 1] !== "-n"); return (fs.length ? C.cat(fs) : (stdin || "").replace(/\n$/, "")).split("\n").slice(0, n).join("\n"); };
    C.tail = (a, stdin) => { const k = a.indexOf("-n"), n = k >= 0 ? +a[k + 1] : (a.find(x => /^-\d+$/.test(x)) ? -+a.find(x => /^-\d+$/.test(x)) : 10), fs = a.filter((x, i) => x[0] !== "-" && a[i - 1] !== "-n"); return (fs.length ? C.cat(fs) : (stdin || "").replace(/\n$/, "")).split("\n").slice(-n).join("\n"); };
    C.wc = (a, stdin) => { const fs = a.filter(x => x[0] !== "-"), t = fs.length ? C.cat(fs) + "\n" : stdin || "", l = (t.match(/\n/g) || []).length, w = t.split(/\s+/).filter(Boolean).length;
      return a.includes("-l") ? `${l}${fs.length ? " " + fs[0] : ""}` : `${String(l).padStart(2)} ${String(w).padStart(2)} ${String(t.length).padStart(3)}${fs.length ? " " + fs[0] : ""}`; };
    C.grep = (a, stdin) => { const o = a.filter(x => x[0] === "-").join(""), r = a.filter(x => x[0] !== "-"), pat = r[0], fs = r.slice(1); if (!pat) return "Usage: grep [OPTION]... PATTERNS [FILE]...";
      let re; try { re = new RegExp(pat, o.includes("i") ? "i" : ""); } catch (e) { return "grep: invalid pattern"; }
      const res = []; (fs.length ? fs : ["-"]).forEach(fn => { const t = fn === "-" ? (stdin || "") : (node(norm(fn)) || { s: null }).s; if (t === null || t === undefined) return res.push(`grep: ${fn}: No such file or directory`);
        const hits = t.replace(/\n$/, "").split("\n").map((l, i) => [l, i + 1]).filter(([l]) => re.test(l) !== o.includes("v"));
        if (o.includes("c")) res.push((fs.length > 1 ? fn + ":" : "") + hits.length); else hits.forEach(([l, i]) => res.push((fs.length > 1 ? fn + ":" : "") + (o.includes("n") ? i + ":" : "") + l)); });
      return res.join("\n"); };
    C.sort = (a, stdin) => { const fs = a.filter(x => x[0] !== "-"), t = fs.length ? C.cat(fs) : (stdin || "").replace(/\n$/, ""); let l = t.split("\n").sort(); if (a.includes("-r")) l.reverse(); return l.join("\n"); };
    function copy(n) { return n.t === "d" ? { t: "d", m: n.m, time: now(), c: Object.fromEntries(Object.entries(n.c).map(([k, v]) => [k, copy(v)])) } : Object.assign({}, n, { time: now() }); }
    function cpmv(a, move) {
      const name = move ? "mv" : "cp", rec = move || a.some(x => /^-[a-zA-Z]*[rR]/.test(x)), r = a.filter(x => x[0] !== "-");
      if (r.length < 2) return `${name}: missing destination file operand after '${r[0] || ""}'`;
      const dest = norm(r[r.length - 1]), dn = node(dest), errs = [];
      if (r.length > 2 && (!dn || dn.t !== "d")) return `${name}: target '${r[r.length - 1]}' is not a directory`;
      r.slice(0, -1).forEach(s => { const sp = norm(s), sn = node(sp);
        if (!sn) return errs.push(`${name}: cannot stat '${s}': No such file or directory`);
        if (sn.t === "d" && !rec) return errs.push(`cp: -r not specified; omitting directory '${s}'`);
        const target = dn && dn.t === "d" ? dest + (dest === "/" ? "" : "/") + base(sp) : dest;
        if ((target + "/").startsWith(sp + "/") && sn.t === "d") return errs.push(`${name}: cannot ${move ? "move" : "copy"} a directory, '${s}', into itself`);
        const par = node(parentOf(target)); if (!par) return errs.push(`${name}: cannot create '${r[r.length - 1]}': No such file or directory`);
        par.c[base(target)] = move ? sn : copy(sn); if (move) delete node(parentOf(sp)).c[base(sp)]; });
      return errs.join("\n");
    }
    C.cp = a => cpmv(a, false); C.mv = a => cpmv(a, true);
    C.rm = a => { const o = a.filter(x => x[0] === "-").join(""), rec = /[rR]/.test(o), force = o.includes("f");
      return a.filter(x => x[0] !== "-").map(x => { const p = norm(x), n = node(p); if (!n) return force ? "" : `rm: cannot remove '${x}': No such file or directory`; if (n.t === "d" && !rec) return `rm: cannot remove '${x}': Is a directory`; if (p === HOME || p === "/") return `rm: refusing to remove '${x}' in this practice terminal`; delete node(parentOf(p)).c[base(p)]; return ""; }).filter(Boolean).join("\n"); };
    C.tree = a => { const all = a.includes("-a"), dOnly = a.includes("-d"), full = a.includes("-f"), li = a.indexOf("-L"), max = li >= 0 ? +a[li + 1] : 99, t = a.filter((x, i) => x[0] !== "-" && a[i - 1] !== "-L")[0] || ".";
      const n0 = node(norm(t)); if (!n0) return `${t}  [error opening dir]\n\n0 directories, 0 files`; let nd = 0, nf = 0; const L = [t];
      const walk = (n, pre, path, depth) => { if (depth > max) return; let ks = Object.keys(n.c).sort((x, y) => x.replace(/^\./, "").localeCompare(y.replace(/^\./, ""))).filter(k => all || k[0] !== "."); if (dOnly) ks = ks.filter(k => n.c[k].t === "d");
        ks.forEach((k, i) => { const last = i === ks.length - 1, c = n.c[k]; c.t === "d" ? nd++ : nf++; L.push(pre + (last ? "└── " : "├── ") + (full ? path + "/" + k : k)); if (c.t === "d") walk(c, pre + (last ? "    " : "│   "), path + "/" + k, depth + 1); }); };
      walk(n0, "", t, 1); L.push("", `${nd + (t === "." ? 1 : 1)} director${nd ? "ies" : "y"}${dOnly ? "" : `, ${nf} file${nf === 1 ? "" : "s"}`}`); return L.join("\n"); };
    C.file = a => { const fs = a.filter(x => x[0] !== "-"); if (!fs.length) return "Usage: file FILE..."; const w = Math.max(...fs.map(x => x.length)) + 1;
      return fs.map(x => { const n = node(norm(x)); let d;
        if (!n) d = `cannot open \`${x}' (No such file or directory)`; else if (n.t === "d") d = "directory"; else if (n.kind === "elf") d = "ELF 64-bit LSB pie executable, x86-64, dynamically linked"; else if (n.kind === "png") d = "PNG image data, 4 x 4, 8-bit/color RGBA, non-interlaced";
        else if (n.kind === "gz") d = "gzip compressed data"; else if (n.kind === "dev") d = "character special"; else if (n.kind === "kernel") d = "Linux kernel x86 boot executable bzImage"; else if (!n.s) d = "empty";
        else if (n.s.startsWith("#!/bin/bash")) d = "Bourne-Again shell script, ASCII text executable"; else if (/^#include/.test(n.s)) d = "C source, ASCII text"; else if (/<html|<!DOCTYPE html/i.test(n.s)) d = "HTML document, ASCII text"; else if (/,.*\n/.test(n.s) && x.endsWith(".csv")) d = "CSV ASCII text"; else d = "ASCII text";
        return (x + ":").padEnd(w) + " " + d; }).join("\n"); };
    C.chmod = a => { const [m, ...fs] = a; if (!/^[0-7]{3,4}$/.test(m || "")) return "chmod: this practice terminal understands octal modes such as 755 or 644"; return fs.map(x => { const n = node(norm(x)); if (!n) return `chmod: cannot access '${x}': No such file or directory`; n.m = parseInt(m, 8); return ""; }).filter(Boolean).join("\n"); };
    C.date = () => now().toString().replace(/ GMT.*$/, "");
    C.cal = () => { const d = now(), y = d.getFullYear(), mth = d.getMonth(), first = new Date(y, mth, 1).getDay(), days = new Date(y, mth + 1, 0).getDate(), names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const title = `${names[mth]} ${y}`, L = [" ".repeat(Math.floor((20 - title.length) / 2)) + title, "Su Mo Tu We Th Fr Sa"]; let row = "   ".repeat(first);
      for (let k = 1; k <= days; k++) { row += String(k).padStart(2) + " "; if ((first + k) % 7 === 0) { L.push(row.trimEnd()); row = ""; } } if (row) L.push(row.trimEnd()); return L.join("\n"); };
    C.uname = a => a.includes("-a") ? "Linux vm 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux" : a.includes("-r") ? "6.8.0-49-generic" : "Linux";
    C.whoami = () => USER; C.who = () => `${USER}     pts/0        ${now().toISOString().slice(0, 10)} 09:00`; C.hostname = () => HOST;
    C.ps = () => "    PID TTY          TIME CMD\n   2215 pts/0    00:00:00 bash\n   2301 pts/0    00:00:00 ps";
    C.df = () => "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        25G  9.1G   15G  39% /\ntmpfs           2.0G     0  2.0G   0% /dev/shm";
    C.history = () => hist.map((h, i) => String(i + 1).padStart(5) + "  " + h).join("\n");
    C.man = a => a[0] ? `${a[0].toUpperCase()}(1)  — the manual page would open here in less. In this practice terminal, try '${a[0]} --help' on a real system, or read the lab page above.` : "What manual page do you want?";
    C.type = a => a.map(x => ["cd", "echo", "pwd", "history", "type"].includes(x) ? `${x} is a shell builtin` : C[x] ? `${x} is /usr/bin/${x}` : `bash: type: ${x}: not found`).join("\n");
    C.which = a => a.map(x => C[x] ? `/usr/bin/${x}` : "").filter(Boolean).join("\n");
    ["nano", "vi", "vim"].forEach(ed => C[ed] = a => `(${ed} opens a full-screen editor on a real system. Here, use: cat > ${a[0] || "file.txt"}  and type your lines, then Ctrl+D.)`);
    C.gcc = () => "gcc: compiling needs a real system. The C programs of this lab, with their real output, are in the tasks above.";
    C.sudo = () => "sudo: this practice terminal has no administrator rights.";
    function run(line) {
      line = vars(line.trim());
      if (!line) return;
      let toks = split(line);
      let redirect = null, ri = toks.findIndex(t => t === "\u0001>" || t === "\u0001>>");
      if (ri >= 0) { redirect = { app: toks[ri] === "\u0001>>", file: toks[ri + 1] }; toks = toks.slice(0, ri).concat(toks.slice(ri + 2)); if (!redirect.file) return print("bash: syntax error near unexpected token `newline'"); }
      const stages = []; let cur = [];
      toks.forEach(t => { if (t === "\u0001|") { stages.push(cur); cur = []; } else cur.push(t); }); stages.push(cur);
      let data = null, result = "";
      for (let i = 0; i < stages.length; i++) {
        const [cmd, ...raw] = stages[i]; if (!cmd) return print("bash: syntax error near unexpected token `|'");
        const args = [].concat(...raw.map(x => glob(x)));
        if (cmd === "clear") { out.innerHTML = ""; return; }
        if (cmd === "cat" && !args.filter(x => x[0] !== "-").length && redirect && data === null) { catTarget = { path: norm(redirect.file), app: redirect.app }; catBuf = []; return; }
        const f = C[cmd];
        if (!f) { result = `bash: ${cmd}: command not found`; data = null; break; }
        result = f(args, data === null ? undefined : data + "\n");
        data = result;
      }
      if (redirect) { const err = setFile(norm(redirect.file), result ? result + "\n" : "", redirect.app); if (err) print(err); }
      else if (result) print(result);
    }
    function prompt() { pl.textContent = ps1(); }
    function enter() {
      const v = inp.value; inp.value = "";
      if (catTarget) { print(v, "ossh-typed"); catBuf.push(v); return; }
      print(ps1() + v, "ossh-cmd");
      if (v.trim()) { hist.push(v); hi = hist.length; }
      try { run(v); } catch (e) { print("error: " + e.message); }
      prompt();
    }
    inp.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); enter(); }
      else if (e.key === "d" && e.ctrlKey) { e.preventDefault(); if (catTarget) { const err = setFile(catTarget.path, catBuf.length ? catBuf.join("\n") + "\n" : "", catTarget.app); if (err) print(err); catTarget = null; prompt(); } }
      else if (e.key === "c" && e.ctrlKey) { e.preventDefault(); print(ps1() + inp.value + "^C", "ossh-cmd"); inp.value = ""; catTarget = null; prompt(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; }
      else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; }
      else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.innerHTML = ""; }
      else if (e.key === "Tab") { e.preventDefault(); const parts = inp.value.split(" "), last = parts.pop(), m = glob(last + "*").filter(x => x !== last + "*"); if (m.length === 1) { const n = node(norm(m[0])); parts.push(m[0] + (n && n.t === "d" ? "/" : "")); inp.value = parts.join(" "); } else if (m.length > 1) print(m.join("  ")); }
    });
    el.querySelector(".ossh-out").addEventListener("click", () => inp.focus());
    el.querySelector(".ossh-reset").onclick = () => { root = seed(); cwd = prev = HOME; out.innerHTML = ""; catTarget = null; print("Files reset. Type help for the list of commands."); prompt(); };
    print("Practice terminal. Type help for the list of commands; Ctrl+D ends cat > file.");
    if (el.dataset.start) { print(ps1() + el.dataset.start, "ossh-cmd"); run(el.dataset.start); }
    prompt();
  }
  document.querySelectorAll(".osshell").forEach(mount);
  window.OSShell = { mount };
})();
