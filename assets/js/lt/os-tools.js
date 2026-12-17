/* os-tools.js: Operating Systems labs: less pager, file detective, fgetc counter, binary records, file offsets,
   gdb session, gcc stages and make, vi editor, VM planner, step ordering and kernel modules. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  function pad(s, n, right) { s = String(s); while (s.length < n) s = right ? s + " " : " " + s; return s; }
  LT.css("os-tools", [
    ".oz-keys{display:flex;flex-wrap:wrap;gap:.3rem;margin:.3rem 0}",
    ".oz-grid{display:grid;gap:.3rem;font-family:var(--mono);font-size:.84rem}",
    ".oz-pager{background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:.82rem;padding:.4rem .6rem;white-space:pre;overflow-x:auto;min-height:11rem}",
    ".oz-pager mark{background:var(--accent);color:var(--ink)} .oz-pager .st{background:var(--paper);color:var(--ink);display:inline-block;margin-top:.2rem} .oz-pager .dim{color:var(--paper-dim)}",
    ".oz-con{background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:.8rem;line-height:1.4;height:14rem;overflow:auto;padding:.4rem .6rem}",
    ".oz-con p{margin:0;white-space:pre-wrap;word-break:break-word} .oz-con .pr{color:var(--teal)} .oz-con .er{color:var(--rose)} .oz-con .dim{color:var(--paper-dim)}",
    ".oz-con .inl{display:flex;gap:.4rem;align-items:baseline} .oz-con input{flex:1 1 auto;min-width:4rem;background:transparent!important;border:0!important;outline:0!important;color:var(--paper);font:inherit;padding:0!important}",
    ".oz-src{font-family:var(--mono);font-size:.78rem;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.3rem 0;overflow-x:auto;margin:.4rem 0}",
    ".oz-src div{white-space:pre;padding:0 .5rem} .oz-src div.cur{background:color-mix(in srgb,var(--accent) 24%,transparent)} .oz-src b{display:inline-block;width:1.1rem;color:var(--rose)} .oz-src i{font-style:normal;color:var(--paper-dim);display:inline-block;width:1.6rem;text-align:right;margin-right:.5rem}",
    ".oz-vi{background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:.84rem;padding:.4rem .6rem;min-height:10rem;white-space:pre;overflow-x:auto;outline:none}",
    ".oz-vi:focus{border-color:var(--accent)} .oz-vi .cur{background:var(--accent);color:var(--ink)} .oz-vi .tl{color:var(--paper-dim)} .oz-vi .st{display:block;margin-top:.3rem;border-top:1px solid var(--line);padding-top:.2rem}",
    ".oz-hex{display:flex;flex-wrap:wrap;gap:.2rem;font-family:var(--mono);font-size:.8rem} .oz-hex span{border:1px solid var(--line);border-radius:4px;padding:.1rem .25rem} .oz-hex span.m{border-color:var(--accent);color:var(--accent)}",
    ".oz-dia{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center;margin:.4rem 0} .oz-dia span{border:1.5px solid var(--line);border-radius:7px;padding:.2rem .5rem;font-family:var(--mono);font-size:.78rem;transition:border-color .3s,background .3s} .oz-dia span.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)} .oz-dia span.ok{border-color:var(--teal)} .oz-dia i{color:var(--paper-dim);font-style:normal}",
    ".oz-ord{display:flex;flex-direction:column;gap:.3rem;margin:.3rem 0} .oz-ord button{text-align:left;justify-content:flex-start} .oz-ord .ok{border-color:var(--teal)} .oz-ord .bad{border-color:var(--rose)}",
    ".oz-chk{list-style:none;padding:0;margin:.4rem 0;font-size:.86rem} .oz-chk li{margin:.15rem 0} .oz-chk li.ok::before{content:'\\2714  ';color:var(--teal)} .oz-chk li.warn::before{content:'!  ';color:var(--accent);font-weight:700} .oz-chk li.bad::before{content:'\\2718  ';color:var(--rose)} .oz-chk li.todo::before{content:'\\25A1  ';color:var(--paper-dim)}"
  ].join("\n"));
  /* =====================================================================
     less pager simulator
     ===================================================================== */
  var DEF_TEXT = "Operating Systems lab notes\nWeek 1: what a kernel does\nWeek 2: installing Ubuntu in VirtualBox\nWeek 3: the shell\nWeek 4: less and file\nWeek 5: links and inodes\nWeek 6: pipes and redirection\nWeek 7: system calls\nWeek 8: CPU scheduling\nWeek 9: file allocation\nWeek 10: processes with fork\nWeek 11: semaphores\nWeek 12: named pipes\nWeek 13: sockets\nWeek 14: producer and consumer\nWeek 15: kernel modules\nWeek 16: message queues\nRevision: the kernel, the shell and system calls\nExam: bring your lab file";
  LT.register("os-less", function (el, cfg) {
    var text = cfg.text || DEF_TEXT, name = cfg.name || "notes.txt", rows = cfg.rows || 7;
    var L = text.replace(/\n$/, "").split("\n"), top = 0, pat = null, num = false, msg = "", quit = false, mode = null, typed = "";
    var view = h("div.oz-pager", { tabindex: "0", role: "region", "aria-label": "less pager, press keys here" });
    var keyIn = LT.input("", { size: 14, label: "Type less keys", ph: "type keys here" });
    function maxTop() { return Math.max(0, L.length - rows); }
    function draw() {
      if (quit) { view.innerHTML = '<span class="dim">me@vm:~$ </span>(less has ended: you are back at the prompt)'; return; }
      var html = "";
      for (var i = top; i < top + rows; i++) {
        if (i >= L.length) { html += '<span class="dim">~</span>\n'; continue; }
        var line = esc(L[i]);
        if (pat) line = line.split(esc(pat)).join("<mark>" + esc(pat) + "</mark>");
        html += (num ? '<span class="dim">' + pad(i + 1, 6) + " </span>" : "") + line + "\n";
      }
      var st = mode === "/" ? "/" + esc(typed) : msg ? esc(msg) : top >= maxTop() ? "(END)" : top === 0 ? esc(name) : ":";
      view.innerHTML = html + '<span class="st">' + st + "</span>";
    }
    function find(dir, from) {
      for (var k = 1; k <= L.length; k++) { var i = from + dir * k; if (i < 0 || i >= L.length) break; if (L[i].indexOf(pat) >= 0) return i; }
      return -1;
    }
    function key(k) {
      if (quit) { if (k === "r") { quit = false; top = 0; msg = ""; draw(); } return; }
      msg = "";
      if (mode === "/") {
        if (k === "Enter") { mode = null; pat = typed; var i = find(1, top - 1); if (i < 0) msg = "Pattern not found  (press RETURN)"; else top = Math.min(i, maxTop()); if (i >= 0 && i > top + rows - 1) top = i; }
        else if (k === "Escape") { mode = null; }
        else if (k === "Backspace") typed = typed.slice(0, -1);
        else if (k.length === 1) typed += k;
        draw(); return;
      }
      switch (k) {
        case " ": case "f": case "PageDown": top = Math.min(top + rows, maxTop()); break;
        case "b": case "PageUp": top = Math.max(top - rows, 0); break;
        case "j": case "Enter": case "ArrowDown": top = Math.min(top + 1, maxTop()); break;
        case "k": case "y": case "ArrowUp": top = Math.max(top - 1, 0); break;
        case "g": case "<": top = 0; break;
        case "G": case ">": top = maxTop(); break;
        case "/": mode = "/"; typed = ""; break;
        case "n": case "N": if (!pat) msg = "No previous regular expression"; else { var j = find(k === "n" ? 1 : -1, top); if (j < 0) msg = "Pattern not found"; else top = Math.min(j, maxTop()); } break;
        case "-": num = !num; msg = num ? "Constantly display line numbers" : "Don't use line numbers"; break;
        case "=": msg = name + " lines " + (top + 1) + "-" + Math.min(top + rows, L.length) + "/" + L.length + " " + Math.round(Math.min(top + rows, L.length) / L.length * 100) + "%"; break;
        case "h": msg = "Space next page, b back, j/k one line, g start, G end, /word search, n next match, q quit"; break;
        case "q": case "Q": quit = true; break;
        default: if (k.length === 1) msg = "Press h for help";
      }
      draw();
    }
    view.addEventListener("keydown", function (e) { if (e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key; if (k.length === 1 || /^(Enter|Escape|Backspace|PageUp|PageDown|ArrowUp|ArrowDown)$/.test(k)) { e.preventDefault(); key(k); } });
    keyIn.addEventListener("input", function () { var v = keyIn.value; keyIn.value = ""; for (var i = 0; i < v.length; i++) key(v[i]); });
    keyIn.addEventListener("keydown", function (e) { if (/^(Enter|Escape|Backspace)$/.test(e.key) && (mode === "/" || e.key !== "Backspace")) { e.preventDefault(); key(e.key); } });
    var keys = [["Space", " "], ["b", "b"], ["j", "j"], ["k", "k"], ["g", "g"], ["G", "G"], ["/", "/"], ["n", "n"], ["Enter", "Enter"], ["-N", "-"], ["=", "="], ["q", "q"]];
    el.append(h("p.lt-note", { html: "Showing <code>less " + esc(name) + "</code> in a " + rows + "-line window. Click the pager and press keys, type keys in the box, or use the buttons. After <code>q</code>, press <code>r</code> to open it again." }),
      view, h("div.oz-keys", keys.map(function (k) { return LT.btn(k[0], function () { key(k[1]); }); })), LT.row(LT.field("Keys", keyIn, "for example /kernel then Enter")));
    draw();
  });

  /* =====================================================================
     file detective: magic numbers in the first bytes
     ===================================================================== */
  var MAGIC = [
    { n: "hello.sh", b: "#!/bin/bash\necho hi\n", t: "Bourne-Again shell script, ASCII text executable", m: 11, why: "The first line starts with #! and names bash." },
    { n: "hi.c", b: "#include <stdio.h>\n", t: "C source, ASCII text", m: 8, why: "Only printable characters, and it starts like C code (#include)." },
    { n: "hi", x: "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00 03 00 3e 00", t: "ELF 64-bit LSB pie executable, x86-64", m: 4, why: "7f 45 4c 46 is \\x7fELF, the mark of every Linux program. 02 means 64-bit, 01 little endian (LSB), 3e 00 means x86-64." },
    { n: "libm.so.6", x: "7f 45 4c 46 02 01 01 03 00 00 00 00 00 00 00 00 03 00 3e 00", t: "ELF 64-bit LSB shared object, x86-64", m: 4, why: "Also ELF. file reads further into the header (and the dynamic section) to tell a library from a program." },
    { n: "page.html", b: "<!DOCTYPE html>\n<html>", t: "HTML document, ASCII text", m: 14, why: "Plain text that starts with <!DOCTYPE html." },
    { n: "logo.png", x: "89 50 4e 47 0d 0a 1a 0a 00 00 00 0d 49 48 44 52", t: "PNG image data, 4 x 4, 8-bit/color RGBA", m: 8, why: "89 then the letters PNG, then CR LF, Ctrl+Z and LF: the PNG signature." },
    { n: "photo.jpg", x: "ff d8 ff e0 00 10 4a 46 49 46 00 01", t: "JPEG image data, JFIF standard 1.01", m: 3, why: "JPEG files begin with ff d8 ff." },
    { n: "docs.zip", x: "50 4b 03 04 14 00 00 00 08 00", t: "Zip archive data, at least v2.0 to extract", m: 4, why: "PK followed by 03 04: the initials of Phil Katz, who made the ZIP format." },
    { n: "notes.tar.gz", x: "1f 8b 08 00 00 00 00 00 00 03", t: 'gzip compressed data, was "notes.tar"', m: 3, why: "1f 8b is gzip, and 08 says the deflate method." },
    { n: "notes.tar", x: "6e 6f 74 65 73 2f 00 00 ... at byte 257: 75 73 74 61 72 20 20 00", t: "POSIX tar archive (GNU)", m: 0, why: "A tar file starts with a file name, so file looks at byte 257 for the word ustar." },
    { n: "report.pdf", b: "%PDF-1.7\n", t: "PDF document, version 1.7", m: 5, why: "PDF files start with the text %PDF- and the version." },
    { n: "empty.txt", x: "", t: "empty", m: 0, why: "There are no bytes at all, so file says empty." }
  ];
  function hexOf(s) { return s.split("").map(function (c) { return ("0" + c.charCodeAt(0).toString(16)).slice(-2); }).join(" "); }
  LT.register("os-magic", function (el, cfg) {
    var list = MAGIC.filter(function (m) { return !cfg.only || cfg.only.indexOf(m.n) >= 0; }), cur = null, score = 0, tried = {};
    var pick = h("div.lt-acts"), box = h("div"), sc = h("p.lt-note"), r = LT.rng(7);
    function show(m) {
      cur = m; box.innerHTML = "";
      [].forEach.call(pick.children, function (b) { b.classList.toggle("on", b.textContent === m.n); });
      var hex = m.x != null ? m.x : hexOf(m.b), cells = hex ? hex.split(" ") : [];
      var name = LT.input(m.n, { size: 16, label: "File name" });
      var ascii = cells.map(function (c) { var v = parseInt(c, 16); return isNaN(v) ? " " : v >= 32 && v < 127 ? String.fromCharCode(v) : "."; }).join("");
      var hexBox = h("div.oz-hex", cells.length ? cells.map(function (c, i) { return h("span" + (i < m.m ? ".m" : ""), c); }) : h("span", "(no bytes)"));
      var others = LT.shuffle(list.filter(function (o) { return o !== m; }), r).slice(0, 3).map(function (o) { return o.t; });
      var opts = LT.shuffle(others.concat([m.t]), r), fb = h("p.lt-qfb");
      var ans = h("div.lt-qopts", opts.map(function (t) {
        return h("button.lt-qopt", { type: "button", onclick: function () {
          if (ans.dataset.done) return; ans.dataset.done = 1;
          var ok = t === m.t; if (!tried[m.n]) { tried[m.n] = 1; if (ok) score++; }
          [].forEach.call(ans.children, function (b, i) { b.disabled = true; if (opts[i] === m.t) b.classList.add("ok"); });
          if (!ok) this.classList.add("bad");
          fb.innerHTML = '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Right." : "Not this one.") + "</b> " + esc(m.why);
          out.textContent = "$ file " + name.value + "\n" + name.value + ": " + m.t; drawScore();
        } }, h("span", t));
      }));
      var out = LT.out();
      name.addEventListener("input", function () { if (ans.dataset.done) out.textContent = "$ file " + name.value + "\n" + name.value + ": " + m.t + (name.value !== m.n ? "\n(the new name changes nothing: file reads the bytes)" : ""); });
      box.append(h("p.lt-note", "The first bytes of the file in hex (the highlighted ones are the magic number):"), hexBox,
        h("p.lt-mono", { style: { "font-size": ".8rem" } }, "as text: " + (ascii || "(nothing)")),
        h("p.lt-qtext", "What will the file command say?"), ans, fb, out, LT.row(LT.field("Rename the file and run file again", name)));
    }
    function drawScore() { sc.textContent = "First tries right: " + score + " of " + Object.keys(tried).length + " files tried (" + list.length + " in all)."; }
    list.forEach(function (m) { pick.appendChild(LT.btn(m.n, function () { show(m); })); });
    el.append(h("p.lt-note", "Pick a file. Look at its first bytes, decide what it is, then check."), pick, sc, box);
    drawScore(); show(list[0]);
  });

  /* =====================================================================
     fgetc counter: blanks, lines, characters; char versus int
     ===================================================================== */
  function toBytes(s) { // text with \377 style escapes to bytes (UTF-8 for other characters)
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var m = /^\\([0-3][0-7]{2})/.exec(s.slice(i));
      if (m) { out.push(parseInt(m[1], 8)); i += 3; continue; }
      var c = s.charCodeAt(i);
      if (c < 128) out.push(c); else if (c < 2048) out.push(192 | (c >> 6), 128 | (c & 63)); else out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
    }
    return out;
  }
  function countBytes(bytes, asChar) {
    var r = { blanks: 0, lines: 0, chars: 0, stop: -1 };
    for (var i = 0; i < bytes.length; i++) {
      var v = bytes[i];
      if (asChar && v === 255) { r.stop = i; break; } // (char)255 is -1, which equals EOF
      if (v === 32) r.blanks++;
      if (v === 10) r.lines++;
      r.chars++;
    }
    return r;
  }
  LT.osCount = countBytes; LT.osBytes = toBytes;
  LT.register("os-count", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 5, "aria-label": "Contents of text.txt", spellcheck: "false" });
    ta.value = cfg.text || "Operating systems manage the hardware.\nA file is a sequence of bytes.\n\nThis line has  two  double  blanks.\n";
    var res = h("div"), cells = h("div.lt-cells");
    function draw() {
      var b = toBytes(ta.value), a = countBytes(b, true), c = countBytes(b, false), words = (ta.value.replace(/\\[0-3][0-7]{2}/g, "x").match(/\S+/g) || []).length;
      res.innerHTML = "";
      res.append(LT.table(["", "char ch (the manual)", "int ch (fixed)"], [
        ["No. of blanks", a.blanks, c.blanks], ["No. of lines", a.lines, c.lines], ["No. of characters", a.chars, c.chars]
      ], { caption: "What the two versions of the program print" }),
        LT.out(), a.stop >= 0 ? h("p.lt-note", { html: "<b class=\"lt-badc\">The char version stopped early</b> at byte " + a.stop + " (value 255). Stored in a signed <code>char</code>, 255 becomes -1, which is the value of <code>EOF</code>, so the loop thinks the file has ended." }) : h("p.lt-note", "Both versions agree: the file has no byte 255. Add \\377 to the text to see the bug."));
      res.querySelector(".lt-out").textContent = "$ wc -l -w -c text.txt\n" + pad(c.lines, String(b.length).length) + " " + pad(words, String(b.length).length) + " " + b.length + " text.txt";
      cells.innerHTML = "";
      b.slice(0, 160).forEach(function (v, i) {
        var lab = v === 32 ? "␣" : v === 10 ? "\\n" : v === 255 ? "377" : v >= 32 && v < 127 ? String.fromCharCode(v) : v.toString(16);
        var cl = h("span.lt-cell" + (v === 32 ? ".cmp" : v === 10 ? ".done" : v === 255 ? ".swap" : "") + (a.stop >= 0 && i > a.stop ? ".dim" : ""), lab, h("small", String(v)));
        cells.appendChild(cl);
      });
      if (b.length > 160) cells.appendChild(h("span.lt-note", "… " + (b.length - 160) + " more bytes"));
    }
    ta.addEventListener("input", draw);
    el.append(h("p.lt-note", { html: "Edit text.txt. Type <code>\\377</code> to put the byte 255 into the file. Spaces are marked ␣, new lines \\n." }), ta,
      LT.row(LT.btn("Add byte 255", function () { ta.value = "abc\\377def\n"; draw(); }), LT.btn("Lab text", function () { ta.value = "Operating systems manage the hardware.\nA file is a sequence of bytes.\n\nThis line has  two  double  blanks.\n"; draw(); }), LT.btn("No newline at end", function () { ta.value = ta.value.replace(/\n+$/, ""); draw(); })), res, h("p.lt-note", "Each byte with its value:"), cells);
    draw();
  });

  /* =====================================================================
     Binary records: fwrite of struct student {int roll; char name[12]; float gpa;}
     ===================================================================== */
  function recBytes(roll, name, gpa) {
    var buf = new ArrayBuffer(20), dv = new DataView(buf), u = new Uint8Array(buf);
    dv.setInt32(0, roll, true);
    for (var i = 0; i < 12 && i < name.length; i++) u[4 + i] = name.charCodeAt(i) & 255;
    if (name.length >= 12) u[15] = 0;
    dv.setFloat32(16, gpa, true);
    return [].slice.call(u);
  }
  LT.osRec = recBytes;
  LT.register("os-rec", function (el, cfg) {
    var recs = cfg.recs || [[1, "Ali", 3.4], [2, "Sara", 3.8], [3, "Usman", 3.1]], ins = [], err = LT.err(), out = h("div"), seekSel;
    var tbl = h("div.oz-grid", { style: { "grid-template-columns": "4rem 8rem 4.5rem" } }, h("b", "roll"), h("b", "name"), h("b", "gpa"));
    recs.forEach(function (r) {
      var a = LT.input(r[0], { size: 4, label: "roll", on: draw }), b = LT.input(r[1], { size: 10, label: "name", on: draw }), c = LT.input(r[2], { size: 5, label: "gpa", on: draw });
      ins.push([a, b, c]); tbl.append(a, b, c);
    });
    seekSel = LT.select([["0", "record 1"], ["1", "record 2"], ["2", "record 3"]], "2", draw, "Record to read with fseek");
    function draw() {
      err.textContent = ""; out.innerHTML = "";
      var bytes = [], text = "", bad = false;
      ins.forEach(function (r, k) {
        var roll = parseInt(r[0].value, 10), gpa = parseFloat(r[2].value), name = r[1].value;
        if (isNaN(roll) || isNaN(gpa) || Math.abs(roll) > 2147483647) { bad = true; return; }
        if (/[^\x20-\x7e]/.test(name)) { bad = true; return; }
        if (name.length > 11) err.textContent = "A name of 12 or more letters does not fit: char name[12] needs room for the closing \\0, so it is cut here.";
        bytes = bytes.concat(recBytes(roll, name.slice(0, 11), gpa));
        text += roll + " " + name.slice(0, 11) + " " + gpa.toFixed(1) + "\n";
      });
      if (bad) { err.textContent = "Each roll must be a whole number, each gpa a number, and names plain letters."; return; }
      var k = +seekSel.value, rows = [], dump = "";
      for (var i = 0; i < bytes.length; i += 16) dump += ("000000" + i).slice(-7) + " " + bytes.slice(i, i + 16).map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(" ") + "\n";
      var cells = h("div.lt-cells");
      bytes.forEach(function (v, i) {
        var part = i % 20 < 4 ? "roll" : i % 20 < 16 ? "name" : "gpa", rec = Math.floor(i / 20);
        cells.appendChild(h("span.lt-cell" + (rec === k ? ".on" : "") + (part === "roll" ? ".cmp" : part === "gpa" ? ".done" : ""), ("0" + v.toString(16)).slice(-2), h("small", String(i))));
      });
      out.append(LT.stats([["sizeof(struct student)", "20 bytes"], ["students.dat", bytes.length + " bytes"], ["students.txt", toBytes(text).length + " bytes"]]),
        h("p.lt-note", { html: "Bytes 0 to 3 of each record are the <code>int</code> roll (blue edge), 4 to 15 the name with \\0 padding, 16 to 19 the <code>float</code> gpa (green edge). Least significant byte first: x86 is little endian." }),
        cells, LT.out(), LT.out());
      var o = out.querySelectorAll(".lt-out");
      o[0].textContent = "$ od -A d -t x1 students.dat\n" + dump + ("000000" + bytes.length).slice(-7);
      var r = ins[k];
      o[1].textContent = "fseek(b, " + k + " * sizeof(struct student), SEEK_SET);   /* byte " + (20 * k) + " */\nfread(&r, sizeof r, 1, b);  ->  " + parseInt(r[0].value, 10) + " " + r[1].value.slice(0, 11) + " " + parseFloat(r[2].value).toFixed(1) + "\n\n$ cat students.txt\n" + text.replace(/\n$/, "");
    }
    el.append(tbl, err, LT.row(LT.field("Jump to", seekSel)), out);
    draw();
  });

  /* =====================================================================
     File offset playground: open, write, lseek, read, close
     ===================================================================== */
  LT.register("os-offset", function (el, cfg) {
    var data = [], off = 0, open = false, log = LT.out(), bytes = h("div.lt-cells"), err = LT.err();
    var txt = LT.input(cfg.text || "Operating systems manage files.\\n", { size: 26, label: "Text to write" });
    var n = LT.input(cfg.n || 10, { type: "number", min: 0, max: 200, label: "Number" });
    var wh = LT.select(["SEEK_SET", "SEEK_CUR", "SEEK_END"], "SEEK_SET", null, "whence");
    function say(s) { log.textContent += s + "\n"; log.scrollTop = 1e6; }
    function need() { if (!open) { say("-1  (errno EBADF: the file is not open; call open first)"); return false; } return true; }
    function show(s) { return s.replace(/\n/g, "\\n").replace(/\0/g, "\\0"); }
    function draw() {
      bytes.innerHTML = "";
      for (var i = 0; i <= data.length; i++) {
        var c = i < data.length ? data[i] : "EOF";
        bytes.appendChild(h("span.lt-cell" + (open && i === off ? ".swap" : ""), c === "\n" ? "\\n" : c === "\0" ? "\\0" : c === " " ? "␣" : c, h("small", String(i))));
      }
      if (open && off > data.length) bytes.appendChild(h("span.lt-note", " offset is " + off + ", past the end"));
      stat.innerHTML = ""; stat.append(LT.stats([["fd 3", open ? "open" : "closed"], ["offset", open ? off : "-"], ["file size", data.length + " bytes"]]));
    }
    var stat = h("div");
    var acts = h("div.lt-acts",
      LT.btn("open(\"data.txt\", O_CREAT|O_RDWR|O_TRUNC, 0644)", function () { data = []; off = 0; open = true; appendMode = false; say('open("data.txt", O_CREAT|O_RDWR|O_TRUNC, 0644) = 3'); draw(); }, "primary"),
      LT.btn("open(\"data.txt\", O_RDWR)", function () { off = 0; open = true; appendMode = false; say('open("data.txt", O_RDWR) = 3   (the old contents stay, offset 0)'); draw(); }),
      LT.btn("open(..., O_WRONLY|O_APPEND)", function () { open = true; off = data.length; say('open("data.txt", O_WRONLY|O_APPEND) = 3   (every write goes to the end)'); appendMode = true; draw(); }));
    var appendMode = false;
    var acts2 = h("div.lt-acts",
      LT.btn("write(fd, text)", function () {
        if (!need()) return;
        var s = txt.value.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
        if (appendMode) off = data.length;
        while (data.length < off) data.push("\0");
        for (var i = 0; i < s.length; i++) data[off + i] = s[i];
        off += s.length; say('write(3, "' + show(s) + '", ' + s.length + ") = " + s.length); draw();
      }),
      LT.btn("lseek(fd, n, whence)", function () {
        if (!need()) return;
        var k = parseInt(n.value, 10); if (isNaN(k)) { err.textContent = "Type a whole number for n."; return; } err.textContent = "";
        var base = wh.value === "SEEK_SET" ? 0 : wh.value === "SEEK_CUR" ? off : data.length, to = base + k;
        if (to < 0) { say("lseek(3, " + k + ", " + wh.value + ") = -1   (errno EINVAL: offset before the start)"); return; }
        off = to; say("lseek(3, " + k + ", " + wh.value + ") = " + off); draw();
      }),
      LT.btn("read(fd, buf, n)", function () {
        if (!need()) return;
        if (appendMode) { say("read(3, buf, " + n.value + ") = -1   (errno EBADF: opened O_WRONLY)"); return; }
        var k = Math.max(0, parseInt(n.value, 10) || 0), got = data.slice(off, off + k).join("");
        off += got.length; say("read(3, buf, " + k + ") = " + got.length + (got.length ? '   buf: "' + show(got) + '"' : "   (0 means end of file)")); draw();
      }),
      LT.btn("close(fd)", function () { if (!need()) return; open = false; appendMode = false; say("close(3) = 0"); draw(); }),
      LT.btn("Clear log", function () { log.textContent = ""; }, "ghost"));
    el.append(acts, LT.row(LT.field("text", txt, "\\n means a new line"), LT.field("n", n), LT.field("whence", wh)), acts2, err, stat, bytes, h("p.lt-note", "The red cell is where the next read or write starts (the file offset)."), log);
    say("/* fd 0, 1 and 2 are already open, so the next file gets fd 3 */");
    draw();
  });

  /* =====================================================================
     gdb session simulator over the lab's own programs
     ===================================================================== */
  var GDBP = {
    fact: {
      exe: "fact", files: { "factorial.c": ["#include <stdio.h>", "int main() {", "    int i, num, j;", "    printf(\"Enter the number: \");", "    scanf(\"%d\", &num);", "    for (i=1; i<num; i++)", "        j=j*i;", "    printf(\"The factorial of %d is %d\\n\", num, j);", "}"] },
      main: "factorial.c", input: "5", ask: "a whole number",
      funcs: { main: { file: "factorial.c", line: 4, vars: function () { return { i: 0, num: 0, j: 32767 }; } } },
      exec: function (f, st) {
        var v = f.vars;
        switch (f.line) {
          case 4: st.out("Enter the number: "); return { line: 5 };
          case 5: var t = st.read(); if (/^-?\d+$/.test(t)) v.num = parseInt(t, 10); return { line: 6 };
          case 6: if (!f.init) { v.i = 1; f.init = 1; } else v.i++; return { line: v.i < v.num ? 7 : 8 };
          case 7: v.j = Math.imul(v.j, v.i); return { line: 6 };
          case 8: st.out("The factorial of " + v.num + " is " + v.j + "\n"); return { line: 9 };
          default: return { exit: 0 };
        }
      }
    },
    fixed: {
      exe: "factfixed", files: { "factfixed.c": ["#include <stdio.h>", "int main(void) {", "    int i, num;", "    long long j = 1;              /* start the product at 1 */", "    printf(\"Enter the number: \");", "    if (scanf(\"%d\", &num) != 1 || num < 0) {", "        printf(\"Please enter a whole number 0 or more\\n\");", "        return 1;", "    }", "    for (i = 1; i <= num; i++)    /* include num itself */", "        j = j * i;", "    printf(\"The factorial of %d is %lld\\n\", num, j);", "    return 0;", "}"] },
      main: "factfixed.c", input: "5", ask: "a whole number",
      funcs: { main: { file: "factfixed.c", line: 4, vars: function () { return { i: 0, num: 0, j: 0 }; } } },
      exec: function (f, st) {
        var v = f.vars;
        switch (f.line) {
          case 4: v.j = 1; return { line: 5 };
          case 5: st.out("Enter the number: "); return { line: 6 };
          case 6: var t = st.read(); if (/^-?\d+$/.test(t)) v.num = parseInt(t, 10); return { line: /^\d+$/.test(t) ? 10 : 7 };
          case 7: st.out("Please enter a whole number 0 or more\n"); return { line: 8 };
          case 8: return { exit: 1 };
          case 10: if (!f.init) { v.i = 1; f.init = 1; } else v.i++; return { line: v.i <= v.num ? 11 : 12 };
          case 11: v.j = Number(BigInt.asIntN(64, BigInt(v.j) * BigInt(v.i))); return { line: 10 };
          case 12: st.out("The factorial of " + v.num + " is " + v.j + "\n"); return { line: 13 };
          default: return { exit: 0 };
        }
      }
    },
    largest: {
      exe: "largest", files: { "largest.c": ["#include <stdio.h>", "int main(void) {", "    double a, b, c;", "    printf(\"Enter three numbers: \");", "    scanf(\"%lf %lf %lf\", &a, &b, &c);", "    double largest = a;     /* assume the first is largest */", "    if (b > largest)", "        largest = b;", "    if (c > largest)", "        largest = c;", "    printf(\"The largest number is %g\\n\", largest);", "    return 0;", "}"] },
      main: "largest.c", input: "12 45 7", ask: "three numbers",
      funcs: { main: { file: "largest.c", line: 4, vars: function () { return { a: 0, b: 0, c: 0, largest: 0 }; } } },
      exec: function (f, st) {
        var v = f.vars;
        switch (f.line) {
          case 4: st.out("Enter three numbers: "); return { line: 5 };
          case 5: var t = st.read().split(/\s+/).map(parseFloat); if (!isNaN(t[0])) v.a = t[0]; if (!isNaN(t[1])) v.b = t[1]; if (!isNaN(t[2])) v.c = t[2]; return { line: 6 };
          case 6: v.largest = v.a; return { line: 7 };
          case 7: return { line: v.b > v.largest ? 8 : 9 };
          case 8: v.largest = v.b; return { line: 9 };
          case 9: return { line: v.c > v.largest ? 10 : 11 };
          case 10: v.largest = v.c; return { line: 11 };
          case 11: st.out("The largest number is " + gnum(v.largest) + "\n"); return { line: 12 };
          default: return { exit: 0 };
        }
      }
    },
    seg: {
      exe: "seg", files: { "segfault.c": ["#include <stdio.h>", "#include <stdlib.h>", "int main(int argc, char argv) {", "    char *buf;", "    buf = malloc(1<<31);", "    fgets(buf, 1024, stdin);", "    printf(\"%s\\n\", buf);", "    return 1;", "}"] },
      main: "segfault.c", input: "hello", ask: "a line of text", margs: "argc=1, argv=8 '\\b'",
      funcs: { main: { file: "segfault.c", line: 5, vars: function () { return { buf: "0x1 <error: Cannot access memory at address 0x1>" }; } } },
      exec: function (f, st) {
        switch (f.line) {
          case 5: f.vars.buf = "0x0"; return { line: 6 };
          case 6: st.read(); return { crash: "SIGSEGV", where: "0x00007ffff7c87070 in __GI__IO_getline_info (fp=0x7ffff7e048e0 <_IO_2_1_stdin_>, buf=0x0, n=1023, delim=10, extract_delim=1, eof=0x0) at ./libio/iogetline.c:77", bt: ["__GI__IO_getline_info (fp=..., buf=0x0, n=1023, delim=10, extract_delim=1, eof=0x0) at ./libio/iogetline.c:77", "__GI__IO_getline (fp=..., buf=0x0, n=1023, delim=10, extract_delim=1) at ./libio/iogetline.c:34", "_IO_fgets (buf=0x0, n=1024, fp=0x7ffff7e048e0 <_IO_2_1_stdin_>) at ./libio/iofgets.c:53"] };
          default: return { exit: 1 };
        }
      }
    },
    app: {
      exe: "app", files: { "main.c": ["#include <stdio.h>", "#include \"fun.h\"", "int main(void) {", "    for (int i = 1; i <= 4; i++)", "        printf(\"%d squared is %d, cubed is %d\\n\", i, square(i), cube(i));", "    return 0;", "}"], "fun.c": ["#include \"fun.h\"", "int square(int x) { return x * x; }", "int cube(int x) { return x * x * x; }"] },
      main: "main.c", input: "", ask: "",
      funcs: { main: { file: "main.c", line: 4, vars: function () { return { i: 0 }; } }, square: { file: "fun.c", line: 2, vars: null }, cube: { file: "fun.c", line: 3, vars: null } },
      exec: function (f, st) {
        var v = f.vars;
        if (f.fn === "square") return { ret: v.x * v.x };
        if (f.fn === "cube") return { ret: v.x * v.x * v.x };
        switch (f.line) {
          case 4: if (!f.init) { v.i = 1; f.init = 1; } else v.i++; return { line: v.i <= 4 ? 5 : 6 };
          case 5:
            if (!f.sub) { f.sub = 1; return { call: "cube", args: { x: v.i } }; } // gcc works out the last argument first
            if (f.sub === 1) { f.cu = st.ret; f.sub = 2; return { call: "square", args: { x: v.i } }; }
            f.sub = 0; st.out(v.i + " squared is " + st.ret + ", cubed is " + f.cu + "\n"); return { line: 4 };
          case 6: return { line: 7 };
          default: return { exit: 0 };
        }
      }
    }
  };
  function gnum(x) { return typeof x === "number" ? String(+x.toPrecision(6)) : String(x); }
  // the debugger engine (pure, testable): G = gdb(prog), G.cmd("b 7") -> output text
  function gdb(P, input) {
    var bps = [], nb = 0, frames = null, state = "idle", pid = 22840, outBuf = "", ret = 0, valn = 0, listAt = null, watch = null, inQ = String(input == null ? P.input : input).split("\n"), crash = null, steps = 0;
    var st = { out: function (s) { outBuf += s; }, read: function () { var t = inQ.length ? inQ.shift() : ""; outBuf += t + "\n"; return t; }, get ret() { return ret; } };
    function top() { return frames[frames.length - 1]; }
    function src(file, n) { return P.files[file][n - 1]; }
    function where(f) { return f.fn + " (" + (f.fn === "main" ? P.margs || "" : Object.keys(f.vars).map(function (k) { return k + "=" + f.vars[k]; }).join(", ")) + ") at " + f.file + ":" + f.line; }
    function lineTxt(f) { return f.line + "\t" + src(f.file, f.line); }
    function bpAt(f) { for (var i = 0; i < bps.length; i++) if (bps[i].file === f.file && bps[i].line === f.line) return bps[i]; return null; }
    function addr(file, line) { return "0x" + (4400 + line * 13 + (file === P.main ? 0 : 200)).toString(16); }
    function start() {
      var m = P.funcs.main; frames = [{ fn: "main", file: m.file, line: m.line, vars: m.vars() }]; state = "run"; pid += 4; ret = 0; crash = null; steps = 0;
      inQ = String(input == null ? P.input : input).split("\n");
    }
    // one micro step of the top frame; returns an event
    function tick() {
      var f = top(), r = P.exec(f, st); steps++;
      if (steps > 5000) return { type: "exit", code: 0, loop: true };
      if (r.line != null) { f.line = r.line; return { type: "line" }; }
      if (r.call) { var d = P.funcs[r.call]; frames.push({ fn: r.call, file: d.file, line: d.line, vars: r.args }); return { type: "call" }; }
      if (r.ret != null) { frames.pop(); ret = r.ret; return { type: "ret", value: r.ret }; }
      if (r.crash) { crash = r; state = "crashed"; return { type: "crash" }; }
      if (r.exit != null) { frames.pop(); state = "idle"; return { type: "exit", code: r.exit }; }
      return { type: "line" };
    }
    function snapshot() { var f = top(); return f ? f.vars[watch.name] : undefined; }
    // run until a stop condition; mode: "c", "n", "s", "finish"
    function go(mode) {
      var depth = frames.length, f0 = top(), line0 = f0.line, file0 = f0.file, msg = "", old = watch ? snapshot() : null;
      while (true) {
        var ev = tick();
        if (ev.type === "crash") return msg + flush() + "\nProgram received signal " + crash.crash + ", Segmentation fault.\n" + crash.where + "\n";
        if (ev.type === "exit") {
          var w = watch ? "\nWatchpoint " + watch.n + " deleted because the program has left the block in\nwhich its expression is valid.\n" : "";
          watch = null; frames = null;
          return msg + flush() + w + "[Inferior 1 (process " + pid + ") exited " + (ev.code ? "with code " + ("0" + ev.code.toString(8)).slice(-2) : "normally") + "]\n";
        }
        var f = top();
        if (watch && f.vars[watch.name] !== undefined && f.vars[watch.name] !== old) {
          var o = old; old = f.vars[watch.name];
          return msg + flush() + "\nHardware watchpoint " + watch.n + ": " + watch.name + "\n\nOld value = " + gnum(o) + "\nNew value = " + gnum(old) + "\n" + (f.fn === "main" ? "main ()" : where(f)) + " at " + f.file + ":" + f.line + "\n" + lineTxt(f) + "\n";
        }
        if (ev.type === "ret" && mode === "finish" && frames.length < depth) {
          valn++;
          return "Run till exit from #0  " + where(f0) + "\n" + flush() + "0x0000555555555169 in " + where(f).replace(/ \(\) /, " () ") + "\n" + lineTxt(f) + "\nValue returned is $" + valn + " = " + ev.value + "\n";
        }
        var bp = bpAt(f);
        if (ev.type === "call" && (mode === "s" || bp)) return flush() + (bp ? "\nBreakpoint " + bp.n + ", " : "") + where(f) + "\n" + lineTxt(f) + "\n";
        if (ev.type === "ret" && mode === "s") return flush() + where(f) + "\n" + lineTxt(f) + "\n";
        if (ev.type === "ret" && mode === "n" && frames.length < depth) return flush() + where(f) + "\n" + lineTxt(f) + "\n";
        if (ev.type === "line") {
          if (bp) return flush() + "\nBreakpoint " + bp.n + ", " + where(f) + "\n" + lineTxt(f) + "\n";
          if ((mode === "n" || mode === "s") && frames.length <= depth && (f.line !== line0 || f.file !== file0 || f !== f0)) return flush() + lineTxt(f) + "\n";
          if ((mode === "n" || mode === "s") && f === f0 && f.line === line0) return flush() + lineTxt(f) + "\n";
        }
      }
    }
    function flush() { var s = outBuf; outBuf = ""; return s && !/\n$/.test(s) ? s + "\n" : s; }
    function evalExpr(e, f) {
      if (!f) return { err: "No frame selected." };
      if (/^[A-Za-z_]\w*$/.test(e)) { if (!(e in f.vars)) return { err: "No symbol \"" + e + "\" in current context." }; return { v: f.vars[e] }; }
      var bad = null, js = e.replace(/[A-Za-z_]\w*/g, function (id) { if (!(id in f.vars) || typeof f.vars[id] !== "number") bad = bad || id; return "(" + f.vars[id] + ")"; });
      if (bad) return { err: "No symbol \"" + bad + "\" in current context." };
      if (!/^[\d\s().+\-*/%<>=!&|]+$/.test(js)) return { err: "A syntax error in expression, near `'." };
      try { var v = Function("return (" + js + ")")(); if (typeof v === "boolean") v = v ? 1 : 0; return { v: v }; } catch (x) { return { err: "A syntax error in expression, near `'." }; }
    }
    function findLine(arg) {
      var m = /^(?:([\w.]+):)?(\d+)$/.exec(arg);
      if (m) { var file = m[1] || (frames ? top().file : P.main); if (!P.files[file]) return { err: "No source file named " + m[1] + "." }; var n = +m[2]; if (n < 1 || n > P.files[file].length) return { err: "Line " + n + " out of range; \"" + file + "\" has " + P.files[file].length + " lines." }; return { file: file, line: n }; }
      if (P.funcs[arg]) return { file: P.funcs[arg].file, line: P.funcs[arg].line, fn: arg };
      return { err: "Function \"" + arg + "\" not defined." };
    }
    var api = {
      get frames() { return frames; }, get bps() { return bps; }, get state() { return state; },
      cmd: function (line) {
        var c = line.trim(), m = /^(\S+)\s*(.*)$/.exec(c) || ["", "", ""], w = m[1], a = m[2].trim();
        if (!c) return "";
        if (w === "l" || w === "list") {
          var file = frames ? top().file : P.main, L = P.files[file], from;
          if (a) { var fl = findLine(a); if (fl.err) return fl.err + "\n"; file = fl.file; L = P.files[file]; from = Math.max(1, fl.line - 5); }
          else from = listAt && listAt.file === file ? listAt.next : frames ? Math.max(1, top().line - 5) : 1;
          if (from > L.length) return "Line number " + from + " out of range; \"" + file + "\" has " + L.length + " lines.\n";
          var outL = []; for (var i = from; i < from + 10 && i <= L.length; i++) outL.push(i + "\t" + L[i - 1]);
          listAt = { file: file, next: i }; return outL.join("\n") + "\n";
        }
        if (w === "b" || w === "break") {
          var t = a ? findLine(a) : frames ? { file: top().file, line: top().line } : { err: "No default breakpoint location now selected." };
          if (t.err) return t.err + "\n";
          var b = { n: ++nb, file: t.file, line: t.line }; bps.push(b);
          return "Breakpoint " + b.n + " at " + addr(t.file, t.line) + ": file " + t.file + ", line " + t.line + ".\n";
        }
        if (w === "delete" || w === "d") {
          if (!a) { var had = bps.length; bps = []; return had ? "Deleted all breakpoints.\n" : ""; }
          var k = +a, before = bps.length; bps = bps.filter(function (x) { return x.n !== k; });
          return before === bps.length ? "No breakpoint number " + a + ".\n" : "";
        }
        if (w === "info" || w === "i") {
          if (/^b/.test(a)) return bps.length ? "Num     Type           Disp Enb Address            What\n" + bps.map(function (x) { return pad(x.n, 8, true) + "breakpoint     keep y   " + pad(addr(x.file, x.line), 19, true) + "in " + (x.file === "fun.c" ? (x.line === 2 ? "square" : "cube") : "main") + " at " + x.file + ":" + x.line; }).join("\n") + "\n" : "No breakpoints or watchpoints.\n";
          if (/^lo/.test(a)) { if (!frames) return "No frame selected.\n"; var vv = top().vars; if (top().fn !== "main") return "No locals.\n"; return Object.keys(vv).map(function (k) { return k + " = " + gnum(vv[k]); }).join("\n") + "\n"; }
          if (/^ar/.test(a)) { if (!frames) return "No frame selected.\n"; return top().fn === "main" ? "No arguments.\n" : Object.keys(top().vars).map(function (k) { return k + " = " + top().vars[k]; }).join("\n") + "\n"; }
          return "Try info breakpoints, info locals or info args.\n";
        }
        if (w === "run" || w === "r") {
          var pre = frames ? "The program being debugged has been started already.\nStart it from the beginning? (y or n) [answered Y; input not from terminal]\n" : "";
          start();
          var hdr = pre + "Starting program: /home/me/lab2/" + P.exe + "\n";
          var f0 = top(), b0 = bpAt(f0);
          if (b0) return hdr + "\nBreakpoint " + b0.n + ", " + where(f0) + "\n" + lineTxt(f0) + "\n";
          return hdr + go("c");
        }
        if (w === "start") { start(); return "Temporary breakpoint at main\nStarting program: /home/me/lab2/" + P.exe + "\n\nTemporary breakpoint 1, " + where(top()) + "\n" + lineTxt(top()) + "\n"; }
        if (w === "n" || w === "next" || w === "s" || w === "step" || w === "c" || w === "continue" || w === "finish" || w === "fin") {
          if (state === "crashed") { frames = null; state = "idle"; return "\nProgram terminated with signal SIGSEGV, Segmentation fault.\nThe program no longer exists.\n"; }
          if (!frames) return "The program is not being run.\n";
          var mode = w[0] === "f" ? "finish" : w[0];
          if (mode === "finish" && frames.length === 1) return "\"finish\" not meaningful in the outermost frame.\n";
          var times = Math.max(1, parseInt(a, 10) || 1), res = mode === "c" ? "Continuing.\n" : "";
          for (var k2 = 0; k2 < times && frames; k2++) res += go(mode);
          return res;
        }
        if (w === "p" || w === "print" || w === "output") {
          if (!a) return "$" + valn + " = (history is empty)\n";
          var e = evalExpr(a, frames && state !== "crashed" ? top() : state === "crashed" ? top() : null);
          if (e.err) return e.err + "\n";
          return "$" + (++valn) + " = " + gnum(e.v) + "\n";
        }
        if (w === "set") {
          var sm = /^(?:var(?:iable)?\s+)?([A-Za-z_]\w*)\s*=\s*(-?\d+(\.\d+)?)$/.exec(a);
          if (!frames) return "No frame selected.\n";
          if (!sm) return "Use: set var name = number\n";
          if (!(sm[1] in top().vars)) return "No symbol \"" + sm[1] + "\" in current context.\n";
          top().vars[sm[1]] = parseFloat(sm[2]); return "";
        }
        if (w === "watch") {
          if (!frames) return "No frame selected; watch a local variable after run stops at a breakpoint.\n";
          if (!(a in top().vars)) return "No symbol \"" + a + "\" in current context.\n";
          watch = { n: ++nb, name: a }; return "Hardware watchpoint " + watch.n + ": " + a + "\n";
        }
        if (w === "bt" || w === "backtrace" || w === "where") {
          if (!frames) return "No stack.\n";
          if (state === "crashed") return crash.bt.map(function (x, i) { return "#" + i + "  " + ["0x00007ffff7c87070", "0x00007ffff7c8715c", "0x00007ffff7c85cb4"][i] + " in " + x; }).concat(["#" + crash.bt.length + "  0x00005555555551c5 in " + where(top())]).join("\n") + "\n";
          return frames.slice().reverse().map(function (f, i) { return "#" + i + "  " + (i ? "0x0000555555555169 in " : "") + where(f); }).join("\n") + "\n";
        }
        if (w === "kill" || w === "k") { if (!frames) return "The program is not being run.\n"; frames = null; state = "idle"; return "[Inferior 1 (process " + pid + ") killed]\n"; }
        if (w === "q" || w === "quit") { var was = !!frames; frames = null; state = "quit"; return (was ? "A debugging session is active.\n\n\tInferior 1 [process " + pid + "] will be killed.\n\nQuit anyway? (y or n) [answered Y; input not from terminal]\n" : "") + "(gdb has ended. Press Restart gdb to begin again.)\n"; }
        if (w === "help" || w === "h") return "Commands here: list (l), break (b) N or name, info breakpoints, delete, run (r), next (n), step (s), continue (c), finish, print (p) expr, info locals, set var x = 5, watch var, backtrace (bt), kill, quit (q)\n";
        return "Undefined command: \"" + w + "\".  Try \"help\".\n";
      }
    };
    return api;
  }
  LT.osGdb = function (k, input) { return gdb(GDBP[k], input); };
  LT.register("os-gdb", function (el, cfg) {
    var progs = cfg.progs || ["fact", "largest", "seg", "app"], names = { fact: "factorial.c (has bugs)", fixed: "factfixed.c (fixed)", largest: "largest.c", seg: "segfault.c (crashes)", app: "main.c + fun.c (step into)" };
    var key = progs[0], G, con = h("div.oz-con", { role: "log", "aria-label": "gdb console" }), srcBox = h("div.oz-src"), input, line, hist = [], hi = 0;
    var sel = LT.select(progs.map(function (p) { return [p, names[p] || p]; }), key, function () { key = sel.value; inp.value = GDBP[key].input; restart(); }, "Program");
    var inp = LT.input(GDBP[key].input, { size: 12, label: "Program input" });
    function add(t, cls) { var p = h("p" + (cls ? "." + cls : "")); p.textContent = t; con.insertBefore(p, line); }
    function restart() {
      G = gdb(GDBP[key], inp.value); con.innerHTML = "";
      input = h("input", { type: "text", "aria-label": "gdb command", spellcheck: "false", autocomplete: "off", autocapitalize: "off" });
      line = h("div.inl", h("span.pr", "(gdb)"), input); con.appendChild(line);
      add("$ gdb -q " + GDBP[key].exe, "pr"); add("Reading symbols from " + GDBP[key].exe + "...");
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); send(input.value); }
        else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) input.value = hist[--hi]; }
        else if (e.key === "ArrowDown") { e.preventDefault(); if (hi < hist.length) input.value = hist[++hi] || ""; }
      });
      drawSrc();
    }
    var last = "";
    function send(v) {
      input.value = "";
      if (G.state === "quit") { add("(gdb has ended. Press Restart gdb.)", "dim"); return; }
      var c = v.trim() || last; // Enter repeats the last command, as in gdb
      add("(gdb) " + v, "pr");
      if (v.trim()) { hist.push(v.trim()); hi = hist.length; }
      last = /^(n|s|next|step|c|continue|l|list)\b/.test(c) ? c : "";
      var out = G.cmd(c);
      if (out) add(out.replace(/\n$/, ""));
      con.scrollTop = con.scrollHeight; drawSrc();
    }
    function drawSrc() {
      srcBox.innerHTML = "";
      var fr = G.frames, cur = fr ? fr[fr.length - 1] : null, P = GDBP[key];
      Object.keys(P.files).forEach(function (file) {
        srcBox.appendChild(h("div", { style: { color: "var(--paper-dim)" } }, "/* " + file + " */"));
        P.files[file].forEach(function (s, i) {
          var bp = G.bps.some(function (b) { return b.file === file && b.line === i + 1; });
          srcBox.appendChild(h("div" + (cur && cur.file === file && cur.line === i + 1 ? ".cur" : ""), h("b", bp ? "●" : ""), h("i", String(i + 1)), s));
        });
      });
      locals.textContent = cur ? (cur.fn + ": " + Object.keys(cur.vars).map(function (k) { return k + " = " + gnum(cur.vars[k]); }).join(", ")) : "The program is not running.";
    }
    var locals = h("p.lt-note.lt-mono");
    var quick = ["l", "b 7", "run", "n", "s", "c", "p j", "info locals", "bt", "finish"].map(function (c) { return LT.btn(c, function () { if (/^(b|p)\s$/.test(c)) { input.value = c; input.focus(); } else send(c); }); });
    el.append(LT.row(LT.field("Program", sel), LT.field("Its input", inp, GDBP[key].ask ? "what you type when it asks" : ""), LT.btn("Restart gdb", restart, "ghost")),
      h("div.lt-split", h("div", con, h("div.oz-keys", quick)), h("div", srcBox, locals)));
    con.addEventListener("click", function () { if (!window.getSelection().toString()) input.focus(); });
    restart();
  });

  /* =====================================================================
     gcc: the four stages, step by step
     ===================================================================== */
  var GCC = [
    { cmd: "nano hello.c", file: "hello.c", kind: "C source, ASCII text", body: "#include <stdio.h>\nint main() {\n    printf(\"Hello, world!\\n\");\n    return 0;\n}", say: "You write the program as plain text. The compiler has not run yet." },
    { cmd: "gcc -E hello.c -o hello.i", file: "hello.i", kind: "C source, ASCII text (about 750 lines)", body: "# 1 \"hello.c\"\n# 1 \"/usr/include/stdio.h\" 1 3 4\n...  (hundreds of lines from stdio.h)\nextern int printf (const char *__restrict __format, ...);\nextern int puts (const char *__s);\n...\n# 2 \"hello.c\" 2\nint main() {\n    printf(\"Hello, world!\\n\");\n    return 0;\n}", say: "1. The preprocessor pastes the whole of stdio.h in place of #include, removes comments and expands #define macros. The result is still C." },
    { cmd: "gcc -S hello.i -o hello.s", file: "hello.s", kind: "assembler source, ASCII text", body: "        .section .rodata\n.LC0:   .string \"Hello, world!\"\n        .text\n        .globl  main\nmain:   pushq   %rbp\n        movq    %rsp, %rbp\n        leaq    .LC0(%rip), %rax\n        movq    %rax, %rdi\n        call    puts@PLT\n        movl    $0, %eax\n        popq    %rbp\n        ret", say: "2. The compiler turns C into assembly for this processor (x86-64). Notice it called puts, not printf: a printf of a plain string ending in \\n is the same as puts, and puts is simpler." },
    { cmd: "gcc -c hello.s -o hello.o", file: "hello.o", kind: "ELF 64-bit LSB relocatable, x86-64", body: "$ nm hello.o\n0000000000000000 T main\n                 U puts", say: "3. The assembler makes machine code: an object file. It defines main (T) but puts is still undefined (U): the code for puts is not in this file." },
    { cmd: "gcc hello.o -o hello", file: "hello", kind: "ELF 64-bit LSB pie executable, x86-64, dynamically linked", body: "$ nm hello | grep puts\n                 U puts@GLIBC_2.2.5\n$ ./hello\nHello, world!", say: "4. The linker joins hello.o with the C start-up code and arranges for puts to come from the C library (libc.so.6) when the program starts. Now it runs." }
  ];
  LT.register("os-gcc", function (el) {
    var dia = h("div.oz-dia"), box = h("div"), ex = h("div.lt-explain");
    GCC.forEach(function (g, i) { if (i) dia.appendChild(h("i", "→")); dia.appendChild(h("span", g.file)); });
    var pl = LT.player({ frames: GCC.length, ms: 1600, render: function (i) {
      [].forEach.call(dia.querySelectorAll("span"), function (s, k) { s.className = k === i ? "on" : k < i ? "ok" : ""; });
      var g = GCC[i]; box.innerHTML = "";
      var o = LT.out(); o.textContent = "$ " + g.cmd + "\n$ file " + g.file + "\n" + g.file + ": " + g.kind;
      var b = LT.out(); b.textContent = g.body;
      box.append(o, b); ex.textContent = g.say;
    } });
    el.append(dia, pl.el, ex, box, LT.note("One command does all four: <code>gcc -Wall -g hello.c -o hello</code>. Add <code>-save-temps</code> to keep hello.i, hello.s and hello.o so you can look at them."));
    pl.set(0);
  });

  /* =====================================================================
     make: which targets are rebuilt after a change
     ===================================================================== */
  var MAKE = { app: ["main.o", "fun.o"], "main.o": ["main.c", "fun.h"], "fun.o": ["fun.c", "fun.h"] };
  var MCMD = { app: "gcc -Wall -g main.o fun.o -o app", "main.o": "gcc -Wall -g -c main.c", "fun.o": "gcc -Wall -g -c fun.c" };
  function makeRun(mt, target, dry, clock) {
    var out = [], done = {};
    function build(t) {
      if (done[t]) return true; done[t] = 1;
      var deps = MAKE[t];
      if (!deps) { if (mt[t] == null) { out.push("make: *** No rule to make target '" + t + "', needed by 'app'.  Stop."); return false; } return true; }
      for (var i = 0; i < deps.length; i++) if (!build(deps[i])) return false;
      var stale = mt[t] == null || deps.some(function (d) { return mt[d] > mt[t]; });
      if (stale) { out.push(MCMD[t]); if (!dry) mt[t] = ++clock.t; }
      return true;
    }
    build(target);
    if (out.length === 0) out.push("make: Nothing to be done for 'all'.");
    return out;
  }
  LT.osMake = makeRun;
  LT.register("os-make", function (el) {
    var mt, clock, log = LT.out(), dia = h("div.oz-dia"), files = ["main.c", "fun.c", "fun.h", "main.o", "fun.o", "app"];
    function reset() { clock = { t: 3 }; mt = { "main.c": 1, "fun.c": 2, "fun.h": 3 }; log.textContent = "$ ls\nMakefile  fun.c  fun.h  main.c"; draw(); }
    function say(cmd, lines) { log.textContent += "\n$ " + cmd + (lines.length ? "\n" + lines.join("\n") : ""); log.scrollTop = 1e6; draw(); }
    function draw() {
      dia.innerHTML = "";
      var would = {}; makeRun(Object.assign({}, mt), "app", true, { t: clock.t }).forEach(function (l) { Object.keys(MCMD).forEach(function (k) { if (MCMD[k] === l) would[k] = 1; }); });
      files.forEach(function (f) {
        var cls = mt[f] == null ? "" : would[f] ? "on" : "ok";
        dia.appendChild(h("span." + (cls || "x"), { title: mt[f] == null ? "missing" : "time " + mt[f] }, f + (mt[f] == null ? " (missing)" : " t=" + mt[f])));
      });
    }
    var acts = h("div.oz-keys",
      LT.btn("make", function () { say("make", makeRun(mt, "app", false, clock)); }, "primary"),
      LT.btn("make -n", function () { var l = makeRun(Object.assign({}, mt), "app", true, { t: clock.t }); say("make -n", l); }),
      LT.btn("touch main.c", function () { mt["main.c"] = ++clock.t; say("touch main.c", []); }),
      LT.btn("touch fun.c", function () { mt["fun.c"] = ++clock.t; say("touch fun.c", []); }),
      LT.btn("touch fun.h", function () { mt["fun.h"] = ++clock.t; say("touch fun.h", []); }),
      LT.btn("rm fun.o", function () { delete mt["fun.o"]; say("rm fun.o", []); }),
      LT.btn("make clean", function () { delete mt.app; delete mt["main.o"]; delete mt["fun.o"]; say("make clean", ["rm -f app main.o fun.o"]); }),
      LT.btn("Start again", reset, "ghost"));
    var mk = LT.out(); mk.textContent = "all: app\napp: main.o fun.o\n\tgcc -Wall -g main.o fun.o -o app\nmain.o: main.c fun.h\n\tgcc -Wall -g -c main.c\nfun.o: fun.c fun.h\n\tgcc -Wall -g -c fun.c\nclean:\n\trm -f app main.o fun.o";
    el.append(h("div.lt-split", h("div", h("p.lt-note", "Makefile"), mk), h("div", h("p.lt-note", "Files and their times (t). Teal: up to date. Highlighted: make would rebuild it."), dia, acts)), log);
    reset();
  });

  /* =====================================================================
     A small vi: normal, insert and command-line modes
     ===================================================================== */
  function Vi(text, name) {
    this.name = name || "file1.txt"; this.saved = text; this.L = text.replace(/\n$/, "").split("\n");
    this.r = 0; this.c = 0; this.mode = "normal"; this.buf = ""; this.pend = ""; this.count = ""; this.reg = null; this.undo = []; this.msg = '"' + this.name + '" ' + this.L.length + "L, " + text.length + "B"; this.nu = false; this.closed = false; this.pat = null; this.lastEx = "";
  }
  Vi.prototype.text = function () { return this.L.join("\n") + "\n"; };
  Vi.prototype.snap = function () { this.undo.push({ L: this.L.slice(), r: this.r, c: this.c }); if (this.undo.length > 50) this.undo.shift(); };
  Vi.prototype.fix = function () {
    if (!this.L.length) this.L = [""];
    this.r = Math.max(0, Math.min(this.r, this.L.length - 1));
    var max = this.L[this.r].length - (this.mode === "insert" ? 0 : 1);
    this.c = Math.max(0, Math.min(this.c, Math.max(0, max)));
  };
  Vi.prototype.key = function (k) {
    if (this.closed) return;
    if (this.mode === "insert") return this.ins(k);
    if (this.mode === "cmd" || this.mode === "search") {
      if (k === "Escape") { this.mode = "normal"; this.buf = ""; return; }
      if (k === "Backspace") { if (!this.buf) this.mode = "normal"; else this.buf = this.buf.slice(0, -1); return; }
      if (k === "Enter") { var b = this.buf; this.buf = ""; var m = this.mode; this.mode = "normal"; if (m === "cmd") this.ex(b); else { this.pat = b; this.find(1); } return; }
      if (k.length === 1) this.buf += k;
      return;
    }
    this.normal(k);
  };
  Vi.prototype.find = function (dir) {
    if (!this.pat) { this.msg = "E35: No previous regular expression"; return; }
    var n = this.L.length;
    for (var s = 1; s <= n + 1; s++) {
      var r = ((this.r + dir * s) % n + n) % n;
      if (s === n + 1 || r === this.r) { var i0 = dir > 0 ? this.L[this.r].indexOf(this.pat, this.c + 1) : this.L[this.r].lastIndexOf(this.pat, this.c - 1); if (i0 >= 0 && (s > 0)) { this.c = i0; this.msg = "/" + this.pat; return; } }
      var i = dir > 0 ? this.L[r].indexOf(this.pat) : this.L[r].lastIndexOf(this.pat);
      if (r !== this.r && i >= 0) { this.r = r; this.c = i; this.msg = (dir > 0 ? "/" : "?") + this.pat; return; }
    }
    this.msg = "E486: Pattern not found: " + this.pat;
  };
  Vi.prototype.normal = function (k) {
    var L = this.L, line = L[this.r] || "";
    this.msg = "";
    if (this.pend === "r") { this.pend = ""; if (k.length === 1 && line.length) { this.snap(); L[this.r] = line.slice(0, this.c) + k + line.slice(this.c + 1); } return; }
    if (/^[1-9]$/.test(k) || (k === "0" && this.count)) { this.count += k; return; }
    var n = Math.max(1, parseInt(this.count, 10) || 1); this.count = "";
    if (this.pend) {
      var two = this.pend + k; this.pend = "";
      if (two === "dd") { this.snap(); this.reg = { lines: L.slice(this.r, this.r + n) }; L.splice(this.r, n); if (!L.length) L.push(""); this.fix(); if (n > 2) this.msg = n + " fewer lines"; return; }
      if (two === "yy") { this.reg = { lines: L.slice(this.r, this.r + n) }; if (n > 2) this.msg = n + " lines yanked"; return; }
      if (two === "gg") { this.r = 0; this.c = 0; return; }
      if (two === "dw") { this.snap(); var mm = /^\s*\S*\s*/.exec(line.slice(this.c)); L[this.r] = line.slice(0, this.c) + line.slice(this.c + mm[0].length); this.fix(); return; }
      if (two === "cw") { this.snap(); var mw = /^\S*/.exec(line.slice(this.c)); L[this.r] = line.slice(0, this.c) + line.slice(this.c + Math.max(1, mw[0].length)); this.mode = "insert"; return; }
      return;
    }
    switch (k) {
      case "h": case "ArrowLeft": this.c -= n; break;
      case "l": case "ArrowRight": case " ": this.c += n; break;
      case "j": case "ArrowDown": case "Enter": this.r += n; break;
      case "k": case "ArrowUp": this.r -= n; break;
      case "0": this.c = 0; break;
      case "$": this.c = 1e9; break;
      case "w": for (var i = 0; i < n; i++) { var m = /\s+\S|\W\w|\w\W/.exec(line.slice(this.c)); if (m) this.c += m.index + m[0].length - 1; else if (this.r < L.length - 1) { this.r++; this.c = 0; line = L[this.r]; } } break;
      case "b": var before = line.slice(0, this.c), mb = /(\w+|[^\w\s]+)\s*$/.exec(before); this.c = mb ? mb.index : 0; break;
      case "G": this.r = this.count ? n - 1 : L.length - 1; this.c = 0; break;
      case "x": if (line.length) { this.snap(); this.reg = { text: line.substr(this.c, n) }; L[this.r] = line.slice(0, this.c) + line.slice(this.c + n); } break;
      case "d": case "y": case "g": case "c": this.pend = k; if (n > 1) this.count = String(n); break;
      case "r": this.pend = "r"; break;
      case "p": case "P":
        if (!this.reg) { this.msg = "E353: Nothing in register \""; break; }
        this.snap();
        if (this.reg.lines) { var at = k === "p" ? this.r + 1 : this.r; Array.prototype.splice.apply(L, [at, 0].concat(this.reg.lines)); this.r = at; this.c = 0; }
        else { var pos = k === "p" ? this.c + 1 : this.c; L[this.r] = line.slice(0, pos) + this.reg.text + line.slice(pos); this.c = pos; }
        break;
      case "u": if (this.undo.length) { var u = this.undo.pop(); this.L = u.L; this.r = u.r; this.c = u.c; this.msg = "1 change; before #" + (this.undo.length + 1); } else this.msg = "Already at oldest change"; break;
      case "J": if (this.r < L.length - 1) { this.snap(); this.c = line.length; L[this.r] = line.replace(/\s+$/, "") + " " + L[this.r + 1].replace(/^\s+/, ""); L.splice(this.r + 1, 1); } break;
      case "i": this.snap(); this.mode = "insert"; break;
      case "a": this.snap(); this.mode = "insert"; if (line.length) this.c++; break;
      case "A": this.snap(); this.mode = "insert"; this.c = line.length; break;
      case "I": this.snap(); this.mode = "insert"; this.c = /^\s*/.exec(line)[0].length; break;
      case "o": this.snap(); L.splice(this.r + 1, 0, ""); this.r++; this.c = 0; this.mode = "insert"; break;
      case "O": this.snap(); L.splice(this.r, 0, ""); this.c = 0; this.mode = "insert"; break;
      case ":": this.mode = "cmd"; this.buf = ""; break;
      case "/": this.mode = "search"; this.buf = ""; break;
      case "n": this.find(1); break;
      case "N": this.find(-1); break;
      case "Escape": break;
      default: if (k.length === 1) this.msg = "";
    }
    this.fix();
  };
  Vi.prototype.ins = function (k) {
    var L = this.L, line = L[this.r];
    if (k === "Escape") { this.mode = "normal"; this.c--; this.fix(); return; }
    if (k === "Enter") { L.splice(this.r + 1, 0, line.slice(this.c)); L[this.r] = line.slice(0, this.c); this.r++; this.c = 0; return; }
    if (k === "Backspace") { if (this.c > 0) { L[this.r] = line.slice(0, this.c - 1) + line.slice(this.c); this.c--; } else if (this.r > 0) { this.c = L[this.r - 1].length; L[this.r - 1] += line; L.splice(this.r, 1); this.r--; } return; }
    if (k === "Tab") k = "\t";
    if (k.length === 1) { L[this.r] = line.slice(0, this.c) + k + line.slice(this.c); this.c++; }
  };
  Vi.prototype.ex = function (b) {
    var cmd = b.trim(), self = this, mod = this.text() !== this.saved;
    this.lastEx = cmd;
    function write() { self.saved = self.text(); self.msg = '"' + self.name + '" ' + self.L.length + "L, " + self.saved.length + "B written"; }
    if (/^\d+$/.test(cmd)) { this.r = +cmd - 1; this.c = 0; this.fix(); return; }
    if (cmd === "w") return write();
    if (cmd === "wq" || cmd === "x" || cmd === "wq!") { write(); this.closed = true; return; }
    if (cmd === "q") { if (mod) { this.msg = "E37: No write since last change (add ! to override)"; return; } this.closed = true; return; }
    if (cmd === "q!") { this.closed = true; this.L = this.saved.replace(/\n$/, "").split("\n"); return; }
    if (cmd === "set nu" || cmd === "set number") { this.nu = true; return; }
    if (cmd === "set nonu" || cmd === "set nonumber") { this.nu = false; return; }
    var m = /^(%?)s\/((?:[^/\\]|\\.)*)\/((?:[^/\\]|\\.)*)\/?(g?)$/.exec(cmd);
    if (m) {
      var re; try { re = new RegExp(m[2], m[4] ? "g" : ""); } catch (e) { this.msg = "E486: Pattern not found: " + m[2]; return; }
      this.snap();
      var from = m[1] ? 0 : this.r, to = m[1] ? this.L.length - 1 : this.r, count = 0, linesHit = 0;
      for (var i = from; i <= to; i++) { var before = this.L[i], k = (before.match(new RegExp(m[2], "g")) || []).length; if (!k) continue; this.L[i] = before.replace(re, m[3]); count += m[4] ? k : 1; linesHit++; this.r = i; }
      if (!count) { this.undo.pop(); this.msg = "E486: Pattern not found: " + m[2]; return; }
      this.c = 0; this.msg = count > 2 || linesHit > 2 ? count + " substitutions on " + linesHit + " lines" : "";
      return;
    }
    this.msg = "E492: Not an editor command: " + cmd;
  };
  LT.osVi = Vi;
  LT.register("os-vi", function (el, cfg) {
    var text = cfg.text || "hello world\nThis is my first Linux lab\nhello again\n", V, view = h("div.oz-vi", { tabindex: "0", role: "textbox", "aria-label": "vi editor: click here and type vi keys" });
    var tasks = cfg.tasks || [], done = {}, chk = h("ul.oz-chk");
    var keyIn = LT.input("", { size: 16, label: "Type vi keys", ph: "type keys here" });
    function reset() { V = new Vi(text, cfg.name); done = {}; draw(); }
    function draw() {
      if (V.closed) {
        view.innerHTML = '<span class="tl">me@vm:~/lab1$ cat ' + esc(V.name) + "</span>\n" + esc(V.saved) + '<span class="tl">me@vm:~/lab1$ </span>(vi has closed. Press Open vi again.)';
      } else {
        var rows = Math.max(8, V.L.length + 1), html = "";
        for (var i = 0; i < rows; i++) {
          if (i >= V.L.length) { html += '<span class="tl">~</span>\n'; continue; }
          var l = V.L[i], pre = V.nu ? '<span class="tl">' + pad(i + 1, 3) + " </span>" : "";
          if (i === V.r && V.mode !== "cmd" && V.mode !== "search") { var ch = l[V.c] || " "; html += pre + esc(l.slice(0, V.c)) + '<span class="cur">' + esc(ch) + "</span>" + esc(l.slice(V.c + 1)) + "\n"; }
          else html += pre + esc(l) + "\n";
        }
        var st = V.mode === "insert" ? "-- INSERT --" : V.mode === "cmd" ? ":" + esc(V.buf) + '<span class="cur"> </span>' : V.mode === "search" ? "/" + esc(V.buf) + '<span class="cur"> </span>' : esc(V.msg || (V.pend ? V.pend : ""));
        view.innerHTML = html + '<span class="st">' + (st || "&nbsp;") + '<span style="float:right" class="tl">' + (V.r + 1) + "," + (V.c + 1) + (V.text() !== V.saved ? " [+]" : "") + "</span></span>";
      }
      check();
    }
    function check() {
      if (!tasks.length) return;
      tasks.forEach(function (t, i) {
        if (done[i]) return;
        var ok = true;
        if (t.saved) ok = ok && new RegExp(t.saved, "m").test(V.saved);
        if (t.ex) ok = ok && new RegExp(t.ex).test(V.lastEx);
        if (t.mode) ok = ok && V.mode === t.mode;
        if (t.closed) ok = ok && V.closed;
        if (ok) done[i] = 1;
      });
      chk.innerHTML = "";
      tasks.forEach(function (t, i) { chk.appendChild(h("li." + (done[i] ? "ok" : "todo"), { html: t.t })); });
    }
    function key(k) { V.key(k); draw(); }
    view.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (k.length === 1 || /^(Enter|Escape|Backspace|Tab|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(k)) { e.preventDefault(); key(k); }
    });
    keyIn.addEventListener("input", function () { var v = keyIn.value; keyIn.value = ""; for (var i = 0; i < v.length; i++) key(v[i]); });
    keyIn.addEventListener("keydown", function (e) { if (/^(Enter|Escape|Backspace)$/.test(e.key)) { e.preventDefault(); key(e.key); } });
    var btns = [["Esc", "Escape"], ["i", "i"], ["x", "x"], ["dd", "dd"], ["yy", "yy"], ["p", "p"], ["u", "u"], ["o", "o"], ["Enter", "Enter"], [":w", ":w\n"], [":wq", ":wq\n"], [":q!", ":q!\n"]];
    el.append(h("p.lt-note", { html: "Click the editor (or the key box on a phone) and type as in vi. It starts in <b>normal mode</b>: letters are commands. <code>i</code> enters insert mode, <code>Esc</code> leaves it, <code>:wq</code> saves and quits." }),
      view, h("div.oz-keys", btns.map(function (b) { return LT.btn(b[0], function () { if (b[1] === "Escape" || b[1] === "Enter") key(b[1]); else b[1].split("").forEach(function (c) { key(c === "\n" ? "Enter" : c); }); view.focus(); }); }), LT.btn("Open vi again", function () { var s = V.saved; V = new Vi(s, cfg.name); draw(); }, "ghost"), LT.btn("Start over", reset, "ghost")),
      LT.row(LT.field("Keys", keyIn, "for example :%s/hello/HELLO/g then Enter")), tasks.length ? h("h4", { style: { margin: ".6rem 0 .2rem" } }, "Try these") : null, chk);
    reset();
  });

  /* =====================================================================
     VirtualBox planner: will this virtual machine work on this computer?
     ===================================================================== */
  var GUESTS = {
    ubuntu: { n: "Ubuntu 24.04 Desktop", ram: 4, rec: 8, disk: 25, cpu: 2, bits: 64 },
    server: { n: "Ubuntu Server 24.04", ram: 1, rec: 2, disk: 10, cpu: 1, bits: 64 },
    lubuntu: { n: "Lubuntu (light desktop)", ram: 1, rec: 2, disk: 10, cpu: 1, bits: 64 },
    win10: { n: "Windows 10 (64-bit)", ram: 2, rec: 4, disk: 32, cpu: 1, bits: 64 },
    win11: { n: "Windows 11", ram: 4, rec: 8, disk: 64, cpu: 2, bits: 64, tpm: true }
  };
  function vmCheck(o) {
    var g = GUESTS[o.os], out = [];
    function add(cls, t) { out.push([cls, t]); }
    if (!o.vt && g.bits === 64) add("bad", "Virtualization (Intel VT-x or AMD-V) is off. VirtualBox cannot run a 64-bit guest: turn it on in the BIOS/UEFI setup.");
    else add("ok", "Virtualization is on, so 64-bit guests can run.");
    if (o.gram < g.ram) add("bad", g.n + " needs at least " + g.ram + " GB of RAM; you gave it " + o.gram + " GB. The installer may fail or crawl.");
    else if (o.gram < g.rec) add("warn", o.gram + " GB is enough to install, but " + g.rec + " GB is more comfortable.");
    else add("ok", o.gram + " GB of RAM for the guest is good.");
    var left = o.hram - o.gram;
    if (left < 2) add("bad", "Only " + left + " GB stays for the host. Keep at least 2 GB (better: half) for the host or both systems slow down.");
    else if (o.gram > o.hram / 2) add("warn", "The guest takes more than half the host's RAM. It works, but close other programs.");
    else add("ok", left + " GB of RAM stays for the host.");
    if (o.gcpu > o.hcpu) add("bad", "You gave " + o.gcpu + " CPUs but the host has only " + o.hcpu + ".");
    else if (o.gcpu === o.hcpu && o.hcpu > 1) add("warn", "All the host's CPUs go to the guest; leave one for the host.");
    else if (o.gcpu < g.cpu) add("warn", g.n + " wants " + g.cpu + " CPUs or more.");
    else add("ok", o.gcpu + " CPU(s) for the guest, " + (o.hcpu - o.gcpu) + " left for the host.");
    if (o.gdisk < g.disk) add("bad", "A " + o.gdisk + " GB virtual disk is too small: " + g.n + " needs about " + g.disk + " GB.");
    else add("ok", "The " + o.gdisk + " GB virtual disk is big enough.");
    if (o.gdisk > o.hdisk) add(o.dyn ? "warn" : "bad", o.dyn ? "The dynamic disk starts small but can grow to " + o.gdisk + " GB, more than the " + o.hdisk + " GB free on the host." : "A fixed-size disk of " + o.gdisk + " GB needs that much free space now; the host has " + o.hdisk + " GB.");
    else add("ok", (o.dyn ? "Dynamically allocated: the disk file grows as the guest writes, up to " : "Fixed size: the whole ") + o.gdisk + " GB" + (o.dyn ? "." : " is taken now."));
    if (g.tpm) add("warn", "Windows 11 also checks for TPM 2.0 and Secure Boot. In VirtualBox 7, choose EFI and the TPM 2.0 setting.");
    var bad = out.filter(function (x) { return x[0] === "bad"; }).length;
    return { lines: out, verdict: bad ? "This machine will not work well yet: fix the red lines." : "This plan will work." };
  }
  LT.osVm = vmCheck;
  LT.register("os-vm", function (el, cfg) {
    var o = { os: cfg.os || "ubuntu", hram: 8, hcpu: 4, hdisk: 60, vt: true, gram: 4, gcpu: 2, gdisk: 25, dyn: true };
    var res = h("div"), sl = [];
    function s(label, key, min, max, step, unit) { var x = LT.slider(label, min, max, step, o[key], function (v) { o[key] = v; draw(); }, function (v) { return v + unit; }); sl.push(x); return x; }
    var osSel = LT.select(Object.keys(GUESTS).map(function (k) { return [k, GUESTS[k].n]; }), o.os, function () { o.os = osSel.value; draw(); }, "Guest system");
    var vt = h("input", { type: "checkbox", checked: true, "aria-label": "Virtualization on" }), dyn = h("input", { type: "checkbox", checked: true, "aria-label": "Dynamically allocated" });
    vt.addEventListener("change", function () { o.vt = vt.checked; draw(); }); dyn.addEventListener("change", function () { o.dyn = dyn.checked; draw(); });
    function draw() {
      var r = vmCheck(o); res.innerHTML = "";
      res.append(h("ul.oz-chk", r.lines.map(function (l) { return h("li." + l[0], l[1]); })), h("p", h("b", { class: /not/.test(r.verdict) ? "lt-badc" : "lt-good" }, r.verdict)));
    }
    el.append(h("h4", { style: { margin: ".2rem 0" } }, "Your computer (the host)"), h("div.lt-row", s("RAM", "hram", 2, 64, 1, " GB"), s("CPU cores", "hcpu", 1, 16, 1, ""), s("Free disk", "hdisk", 10, 500, 5, " GB")),
      h("label.lt-row", vt, " Intel VT-x / AMD-V is turned on in the BIOS"),
      h("h4", { style: { margin: ".5rem 0 .2rem" } }, "The new virtual machine (the guest)"), LT.row(LT.field("Guest system", osSel)),
      h("div.lt-row", s("RAM", "gram", 1, 32, 1, " GB"), s("CPUs", "gcpu", 1, 16, 1, ""), s("Virtual disk", "gdisk", 5, 200, 5, " GB")),
      h("label.lt-row", dyn, " Dynamically allocated disk (VDI)"), res);
    draw();
  });

  /* =====================================================================
     Put the steps in order (install, build a module, server calls...)
     ===================================================================== */
  LT.register("os-order", function (el, cfg) {
    var steps = cfg.steps || [], sets = cfg.sets, cur = 0, picked, pool, r = LT.rng(11 + steps.length);
    var area = h("div"), fb = h("p.lt-qfb"), title = h("p.lt-qtext");
    var setSel = sets ? LT.select(sets.map(function (s, i) { return [i, s.name]; }), 0, function () { cur = +setSel.value; start(); }, "Which list") : null;
    function list() { return sets ? sets[cur].steps : steps; }
    function start() { checked = false; picked = []; pool = LT.shuffle(list().map(function (s, i) { return i; }), r); fb.innerHTML = ""; title.textContent = sets ? sets[cur].q || "" : cfg.q || ""; draw(); }
    function draw() {
      area.innerHTML = "";
      var L = list(), done = picked.length === L.length;
      var mine = h("ol.oz-ord", picked.map(function (i, k) { var b = LT.btn(L[i], function () { if (done && checked) return; picked.splice(k, 1); pool.push(i); checked = false; fb.innerHTML = ""; draw(); }); if (checked) b.classList.add(i === k ? "ok" : "bad"); return h("li", b); }));
      var left = h("div.oz-ord", pool.map(function (i) { return LT.btn(L[i], function () { pool.splice(pool.indexOf(i), 1); picked.push(i); draw(); }); }));
      area.append(h("p.lt-note", pool.length ? "Tap the step that comes next (" + pool.length + " left):" : "All placed. Tap a placed step to take it back."), left, h("p.lt-note", "Your order:"), mine.children.length ? mine : h("p.lt-note", "(nothing yet)"));
    }
    var checked = false;
    el.append(setSel ? LT.row(LT.field("List", setSel)) : null, title, area, h("div.lt-acts",
      LT.btn("Check my order", function () {
        var L = list();
        if (picked.length < L.length) { fb.innerHTML = '<b class="lt-badc">Place every step first.</b>'; return; }
        checked = true; var right = picked.filter(function (i, k) { return i === k; }).length;
        fb.innerHTML = right === L.length ? '<b class="lt-good">All in the right order.</b> ' + esc(sets ? sets[cur].why || "" : cfg.why || "") : '<b class="lt-badc">' + right + " of " + L.length + " are in the right place.</b> Steps with a red edge are in the wrong place: tap them to take them back.";
        draw();
      }, "primary"),
      LT.btn("Show the answer", function () { picked = list().map(function (s, i) { return i; }); pool = []; checked = true; fb.innerHTML = esc(sets ? sets[cur].why || "" : cfg.why || ""); draw(); }),
      LT.btn("Shuffle again", function () { checked = false; start(); }, "ghost")), fb);
    start();
  });

  /* =====================================================================
     Kernel module shell: make, insmod, lsmod, modinfo, dmesg, rmmod
     ===================================================================== */
  var KSRC = "#include <linux/init.h>\n#include <linux/module.h>\n#include <linux/kernel.h>\nMODULE_LICENSE(\"GPL\");\nMODULE_AUTHOR(\"OS Lab\");\nMODULE_DESCRIPTION(\"A first kernel module that says hello and goodbye\");\nMODULE_VERSION(\"1.0\");\nint hello_count = 0;\nEXPORT_SYMBOL(hello_count);       /* other modules may use it */\nstatic int __init hello_init(void)  /* runs once, at insmod */\n{\n    printk(KERN_INFO \"hello: module loaded into the kernel\\n\");\n    return 0;                       /* non-zero would refuse to load */\n}\nstatic void __exit hello_exit(void) /* runs at rmmod */\n{\n    printk(KERN_INFO \"hello: module removed, goodbye\\n\");\n}\nmodule_init(hello_init);\nmodule_exit(hello_exit);";
  function kmod(opt) {
    var built = false, loaded = [], log = [], t = 2481.337912, fail = false;
    var sys = [["snd_seq_dummy", 12288, 0, ""], ["vboxsf", 45056, 1, ""], ["vboxguest", 524288, 6, "vboxsf"]];
    function stamp() { t += 1 + Math.random() * 20; return "[" + pad(t.toFixed(6), 12) + "] "; }
    function isLoaded(n) { return loaded.some(function (m) { return m.n === n; }); }
    function users(n) { return loaded.filter(function (m) { return m.dep === n; }).map(function (m) { return m.n; }); }
    var api = {
      get built() { return built; }, get loaded() { return loaded.map(function (m) { return m.n; }); },
      setFail: function (v) { fail = v; },
      run: function (line) {
        var c = line.trim().replace(/\s+/g, " "), sudo = /^sudo /.test(c); if (sudo) c = c.slice(5);
        var pipe = c.split(" | "), w = pipe[0].split(" "), cmd = w[0], arg = w[1], out = "";
        function grep(text) { if (pipe[1]) { var m = /^grep (\S+)$/.exec(pipe[1]), tl = /^tail(?: -n)? ?-?(\d+)$/.exec(pipe[1]); if (m) return text.split("\n").filter(function (l) { return l.indexOf(m[1]) >= 0; }).join("\n"); if (tl) return text.split("\n").slice(-tl[1]).join("\n"); if (/^head/.test(pipe[1])) return text.split("\n").slice(0, 10).join("\n"); } return text; }
        if (!c) return "";
        if (cmd === "ls") return "Makefile  hello.c  user.c" + (built ? "\nModule.symvers  hello.ko  hello.mod  hello.mod.c  hello.mod.o  hello.o  modules.order  user.ko  user.o" : "");
        if (cmd === "cat" && arg === "hello.c") return KSRC;
        if (cmd === "cat" && arg === "Makefile") return "obj-m += hello.o user.o\nall:\n\tmake -C /lib/modules/$(shell uname -r)/build M=$(PWD) modules\nclean:\n\tmake -C /lib/modules/$(shell uname -r)/build M=$(PWD) clean";
        if (cmd === "cat" && arg === "user.c") return "/* user.c: a second module that uses hello_count from hello.ko */\n#include <linux/module.h>\nMODULE_LICENSE(\"GPL\");\nextern int hello_count;\nstatic int __init user_init(void) { hello_count++; pr_info(\"user: hello_count is now %d\\n\", hello_count); return 0; }\nstatic void __exit user_exit(void) { pr_info(\"user: bye\\n\"); }\nmodule_init(user_init);\nmodule_exit(user_exit);";
        if (cmd === "cat" && arg === "/proc/modules") return loaded.map(function (m) { return m.n + " 12288 " + users(m.n).length + " " + (users(m.n).join(",") || "-") + ", Live 0xffffffffc0a1" + (m.n === "hello" ? "0000" : "5000") + " (OE)"; }).concat(sys.map(function (s) { return s[0] + " " + s[1] + " " + s[2] + " " + (s[3] ? s[3] + "," : "-") + " Live 0xffffffffc05f0000"; })).join("\n");
        if (cmd === "uname") return "6.8.0-49-generic";
        if (cmd === "make" && arg === "clean") { built = false; return "make -C /lib/modules/6.8.0-49-generic/build M=/home/me/hello clean\n  CLEAN   /home/me/hello/Module.symvers"; }
        if (cmd === "make") { built = true; return "make -C /lib/modules/6.8.0-49-generic/build M=/home/me/hello modules\n  CC [M]  /home/me/hello/hello.o\n  CC [M]  /home/me/hello/user.o\n  MODPOST /home/me/hello/Module.symvers\n  CC [M]  /home/me/hello/hello.mod.o\n  LD [M]  /home/me/hello/hello.ko\n  CC [M]  /home/me/hello/user.mod.o\n  LD [M]  /home/me/hello/user.ko"; }
        if (cmd === "insmod") {
          var file = arg || "", name = file.replace(/\.ko$/, "");
          if (!file) return "Usage:\n\tinsmod [options] filename [args]";
          if (!sudo) return "insmod: ERROR: could not insert module " + file + ": Operation not permitted";
          if (!built || !/^(hello|user)\.ko$/.test(file)) return "insmod: ERROR: could not load module " + file + ": No such file or directory";
          if (isLoaded(name)) return "insmod: ERROR: could not insert module " + file + ": File exists";
          if (name === "user" && !isLoaded("hello")) { log.push(stamp() + "user: Unknown symbol hello_count (err -2)"); return "insmod: ERROR: could not insert module user.ko: Unknown symbol in module"; }
          if (name === "hello" && fail) { log.push(stamp() + "hello: module loaded into the kernel"); return "insmod: ERROR: could not insert module hello.ko: Cannot allocate memory"; }
          loaded.unshift({ n: name, dep: name === "user" ? "hello" : null, cnt: 0 });
          log.push(stamp() + (name === "hello" ? "hello: module loaded into the kernel" : "user: hello_count is now 1"));
          return "";
        }
        if (cmd === "lsmod") return grep("Module                  Size  Used by\n" + loaded.map(function (m) { var u = users(m.n); return pad(m.n, 19, true) + " " + pad("12288", 8) + "  " + u.length + (u.length ? " " + u.join(",") : ""); }).concat(sys.map(function (s) { return pad(s[0], 19, true) + " " + pad(s[1], 8) + "  " + s[2] + (s[3] ? " " + s[3] : ""); })).join("\n"));
        if (cmd === "modinfo") {
          if (!arg) return "modinfo: ERROR: missing module or filename.";
          if (/^(hello|user)(\.ko)?$/.test(arg) && (built || isLoaded(arg.replace(/\.ko$/, "")))) return arg.indexOf("user") === 0 ? "filename:       /home/me/hello/user.ko\nlicense:        GPL\ndepends:        hello\nname:           user\nvermagic:       6.8.0-49-generic SMP preempt mod_unload modversions" : "filename:       /home/me/hello/hello.ko\nversion:        1.0\ndescription:    A first kernel module that says hello and goodbye\nauthor:         OS Lab\nlicense:        GPL\ndepends:        \nname:           hello\nvermagic:       6.8.0-49-generic SMP preempt mod_unload modversions";
          if (arg === "vboxsf") return "filename:       /lib/modules/6.8.0-49-generic/kernel/fs/vboxsf/vboxsf.ko.zst\nlicense:        GPL v2\ndescription:    Oracle VM VirtualBox Module for Host File System Access\nauthor:         Oracle Corporation";
          return "modinfo: ERROR: Module " + arg + " not found.";
        }
        if (cmd === "dmesg") { if (!sudo) return "dmesg: read kernel buffer failed: Operation not permitted"; return grep((["[    0.000000] Linux version 6.8.0-49-generic (buildd@lcy02-amd64) #49-Ubuntu SMP PREEMPT_DYNAMIC", "[    3.912455] vboxguest: host-version: 7.0.20 0x00000001"].concat(log)).join("\n")); }
        if (cmd === "rmmod" || (cmd === "modprobe" && w[1] === "-r")) {
          var n = (cmd === "rmmod" ? arg : w[2] || "").replace(/\.ko$/, "");
          if (!n) return cmd + ": ERROR: missing module name.";
          if (!sudo) return cmd + ": ERROR: ../libkmod/libkmod-module.c:799 kmod_module_remove_module() could not remove '" + n + "': Operation not permitted";
          if (n === "vboxsf" || n === "vboxguest") return "rmmod: ERROR: Module " + n + " is in use";
          if (!isLoaded(n)) return "rmmod: ERROR: Module " + n + " is not currently loaded";
          var u = users(n);
          if (u.length) return "rmmod: ERROR: Module " + n + " is in use by: " + u.join(" ");
          loaded = loaded.filter(function (m) { return m.n !== n; });
          log.push(stamp() + (n === "hello" ? "hello: module removed, goodbye" : "user: bye"));
          return "";
        }
        if (cmd === "help") return "Try: ls, cat hello.c, make, sudo insmod hello.ko, lsmod | grep hello, modinfo hello.ko, sudo dmesg | tail -3, sudo rmmod hello, sudo insmod user.ko, cat /proc/modules, make clean";
        return cmd + ": not part of this exercise (type help)";
      }
    };
    return api;
  }
  LT.osKmod = kmod;
  LT.register("os-kmod", function (el, cfg) {
    var K = kmod(), con = h("div.oz-con", { role: "log" }), input, line, dia = h("div.oz-dia"), hist = [], hi = 0;
    var stages = ["hello.c", "make", "hello.ko", "insmod", "hello_init()", "loaded", "rmmod", "hello_exit()"];
    function add(t, cls) { var p = h("p" + (cls ? "." + cls : "")); p.textContent = t; con.insertBefore(p, line); }
    function reset() {
      K = kmod(); K.setFail(failSel.value === "1"); con.innerHTML = ""; stage = 0;
      input = h("input", { type: "text", "aria-label": "Command", spellcheck: "false", autocomplete: "off", autocapitalize: "off" });
      line = h("div.inl", h("span.pr", "me@ubuntu:~/hello$"), input); con.appendChild(line);
      add("A Linux machine where you may use sudo. Type help, or click the commands below.", "dim");
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); send(input.value); } else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) input.value = hist[--hi]; } else if (e.key === "ArrowDown") { e.preventDefault(); if (hi < hist.length) input.value = hist[++hi] || ""; } });
      draw();
    }
    var stage = 0;
    function send(v) {
      input.value = ""; add("me@ubuntu:~/hello$ " + v, "pr"); if (v.trim()) { hist.push(v.trim()); hi = hist.length; }
      var before = K.loaded.indexOf("hello") >= 0, r = K.run(v);
      if (r) add(r, /ERROR|failed|not permitted/.test(r) ? "er" : "");
      var after = K.loaded.indexOf("hello") >= 0;
      if (/^\s*make\s*$/.test(v.trim())) stage = 2;
      if (!before && after) stage = 5; if (before && !after) stage = 7;
      if (/make clean/.test(v)) stage = 0;
      con.scrollTop = con.scrollHeight; draw();
    }
    function draw() {
      dia.innerHTML = "";
      stages.forEach(function (s, i) { if (i) dia.appendChild(h("i", "→")); dia.appendChild(h("span" + (i === stage ? ".on" : i < stage ? ".ok" : ""), s)); });
      state.textContent = "hello.ko " + (K.built ? "is built" : "is not built yet") + "; loaded modules of yours: " + (K.loaded.join(", ") || "none");
    }
    var state = h("p.lt-note");
    var failSel = LT.select([["0", "return 0 (success)"], ["1", "return -ENOMEM (fail)"]], "0", function () { K.setFail(failSel.value === "1"); }, "hello_init returns");
    var quick = ["cat hello.c", "make", "insmod hello.ko", "sudo insmod hello.ko", "lsmod | grep hello", "modinfo hello.ko", "sudo dmesg | tail -2", "sudo insmod user.ko", "lsmod", "sudo rmmod hello", "sudo rmmod user", "make clean"];
    el.append(dia, state, con, h("div.oz-keys", quick.map(function (q) { return LT.btn(q, function () { send(q); }); })), LT.row(LT.field("hello_init", failSel, "what insmod gets back"), LT.btn("Start again", reset, "ghost")));
    con.addEventListener("click", function () { if (!window.getSelection().toString()) input.focus(); });
    reset();
  });
})();
