/* web-node.js: Web Engineering tabs for Firebase, Node.js, HTTP and Express.
   Original code for amjad26.github.io. Shares helpers and CSS with web.js. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  var W = LT.web = LT.web || {};
  LT.css("web", [
    ".wb-ta{width:100%;min-height:9rem;font-family:var(--mono);font-size:.8rem}",
    ".wb-tree{font-family:var(--mono);font-size:.8rem;line-height:1.55;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;overflow-x:auto;margin:.4rem 0 .6rem}",
    ".wb-tree div{white-space:nowrap}.wb-tree .on{background:color-mix(in srgb,var(--teal) 30%,transparent);border-radius:4px}",
    ".wb-tree .lm{color:var(--violet);font-weight:700}.wb-tree .hd{color:var(--accent);font-weight:700}.wb-tree .dim{color:var(--paper-dim)}",
    ".wb-warn{margin:.2rem 0;padding-left:1.1rem;font-size:.86rem}.wb-warn li{margin:.15rem 0}",
    ".wb-grid{display:grid;gap:3px;margin:.4rem 0 .6rem;font-size:.74rem;font-family:var(--mono)}",
    ".wb-grid>div{border:1.5px solid var(--line);border-radius:5px;padding:.25rem;min-height:1.8rem;overflow:hidden;background:var(--code-bg,var(--ink))}",
    ".wb-grid>div.th{border-color:var(--accent);font-weight:700}.wb-grid>div.sp{background:color-mix(in srgb,var(--violet) 22%,transparent);border-color:var(--violet)}.wb-grid>div.gap{border-style:dashed;color:var(--rose)}",
    ".wb-stage{position:relative;border:1px dashed var(--paper-dim);border-radius:8px;padding:10px;margin:.4rem 0 .6rem;background:var(--code-bg,var(--ink));overflow:auto}",
    ".wb-box{border:2px solid var(--line);border-radius:6px;padding:.35rem .5rem;font-family:var(--mono);font-size:.78rem;background:color-mix(in srgb,var(--paper-dim) 12%,var(--code-bg,var(--ink)))}",
    ".wb-box.sel{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,var(--code-bg,var(--ink)))}",
    ".wb-bm{display:inline-block;font-family:var(--mono);font-size:.72rem;text-align:center;max-width:100%}",
    ".wb-bm>div{padding:var(--p);border:1px dashed var(--paper-dim)}",
    ".wb-bm .m{background:color-mix(in srgb,var(--rose) 16%,transparent)}.wb-bm .b{background:color-mix(in srgb,var(--paper) 40%,transparent);border:0}",
    ".wb-bm .p{background:color-mix(in srgb,var(--teal) 25%,var(--code-bg,var(--ink)))}.wb-bm .c{background:color-mix(in srgb,var(--accent) 35%,var(--code-bg,var(--ink)));padding:.6rem .3rem;border:0;color:var(--paper)}",
    ".wb-bm span{display:block;font-size:.65rem;color:var(--paper-dim);text-align:left}",
    ".wb-flex{border:1px dashed var(--paper-dim);border-radius:8px;padding:6px;min-height:150px;background:var(--code-bg,var(--ink));margin:.4rem 0;overflow:auto}",
    ".wb-flex>div{border:2px solid var(--teal);border-radius:6px;padding:.4rem .5rem;font-family:var(--mono);font-size:.78rem;background:color-mix(in srgb,var(--teal) 18%,var(--ink));cursor:pointer;min-width:1.6rem}",
    ".wb-flex>div.sel{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 28%,var(--ink))}",
    ".wb-code{font-family:var(--mono);font-size:.8rem;white-space:pre-wrap;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;margin:.4rem 0}",
    ".wb-lanes{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:.5rem;margin:.5rem 0}",
    ".wb-lane{border:1px solid var(--line);border-radius:8px;padding:.35rem .45rem;min-height:4.2rem;background:var(--code-bg,var(--ink))}",
    ".wb-lane>b{display:block;font-size:.72rem;color:var(--paper-dim);margin-bottom:.25rem}",
    ".wb-chip{display:block;font-family:var(--mono);font-size:.74rem;border:1.5px solid var(--accent);border-radius:6px;padding:.12rem .35rem;margin:.15rem 0;background:color-mix(in srgb,var(--accent) 12%,transparent)}",
    ".wb-chip.t{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 12%,transparent)}.wb-chip.v{border-color:var(--violet);background:color-mix(in srgb,var(--violet) 12%,transparent)}.wb-chip.r{border-color:var(--rose);background:color-mix(in srgb,var(--rose) 12%,transparent)}",
    ".wb-nest{border:2px solid var(--line);border-radius:10px;padding:.5rem .6rem .7rem;margin-top:.4rem;cursor:pointer;transition:border-color .2s,background .2s}",
    ".wb-nest.hit{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}",
    ".wb-nest>span{font-family:var(--mono);font-size:.78rem}",
    ".wb-tbl td.y{color:var(--teal)}.wb-tbl td.n{color:var(--rose)}",
    ".wb-node{display:inline-block;font-family:var(--mono);font-size:.76rem;border:1.5px solid var(--line);border-radius:7px;padding:.2rem .45rem;margin:.15rem;background:var(--code-bg,var(--ink));transition:border-color .3s,background .3s}",
    ".wb-node.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent)}.wb-node.ok{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 20%,transparent)}.wb-node.dim{opacity:.5}.wb-node.bad{border-color:var(--rose)}",
    ".wb-kids{margin-left:1.1rem;border-left:1px dashed var(--line);padding-left:.4rem}",
    ".wb-log{font-family:var(--mono);font-size:.78rem;max-height:14rem;overflow:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin:.4rem 0}",
    ".wb-log div{border-bottom:1px dotted var(--line);padding:.1rem 0}.wb-log .ok{color:var(--teal)}.wb-log .bad{color:var(--rose)}.wb-log .dim{color:var(--paper-dim)}",
    ".wb-pad{touch-action:none}"
  ].join("\n"));

  /* tiny shared helpers */
  function ta(val, rows, on) { var t = h("textarea.lt-mono.wb-ta", { spellcheck: "false", rows: rows || 8 }); t.value = val || ""; if (on) t.addEventListener("input", on); return t; }
  function presetBar(list, pick) { // list: [{name,...}] -> select
    if (!list || list.length < 2) return null;
    return LT.field("Example", LT.select(list.map(function (p, i) { return [i, p.name]; }), 0, function () { pick(list[+this.value]); }, "Example"));
  }
  function code(txt) { return h("div.wb-code", txt); }
  W.ta = ta; W.presetBar = presetBar;


  /* ===================== Firebase Auth simulator ===================== */
  function fakeUid(seed) { var r = LT.rng(seed), c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", s = ""; for (var i = 0; i < 28; i++) s += c[Math.floor(r() * c.length)]; return s; }
  W.authErr = function (kind, users, email, pw) {
    var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "");
    if (!okEmail) return "auth/invalid-email";
    if (!pw) return "auth/missing-password";
    if (kind === "signup") { if (pw.length < 6) return "auth/weak-password"; if (users[email.toLowerCase()]) return "auth/email-already-in-use"; return null; }
    var u = users[email.toLowerCase()]; if (!u || u.pw !== pw) return "auth/invalid-credential"; return null;
  };
  var AUTHMSG = { "auth/invalid-email": "That email address is not valid.", "auth/missing-password": "Please type a password.", "auth/weak-password": "Password should be at least 6 characters.", "auth/email-already-in-use": "An account with this email already exists.", "auth/invalid-credential": "Wrong email or password." };
  LT.register("auth-sim", function (el, cfg) {
    var users = {}, cur = null, loading = false, n = 7, route = "/login";
    (cfg.users || [{ email: "ali@uol.edu.pk", pw: "secret123", name: "Ali Raza" }]).forEach(function (u) { users[u.email] = { pw: u.pw, uid: fakeUid(n++), displayName: u.name, provider: "password", email: u.email }; });
    var em = LT.input("", { label: "Email", ph: "email" }), pw = LT.input("", { type: "password", label: "Password", ph: "password" }), nm = LT.input("", { label: "Display name", ph: "for sign-up", mono: false });
    var log = h("div.wb-log"), state = h("div"), page = h("div.wb-code");
    function line(t, cls) { log.appendChild(h("div" + (cls ? "." + cls : ""), t)); log.scrollTop = 1e6; }
    function fire() { line("onAuthStateChanged → " + (cur ? "user " + cur.email + " (uid " + cur.uid.slice(0, 8) + "…)" : "null"), "ok"); }
    function draw() {
      state.innerHTML = "";
      state.append(LT.table(null, [["auth.currentUser", cur ? "{ uid: \"" + cur.uid.slice(0, 10) + "…\", email: \"" + esc(cur.email) + "\", displayName: " + (cur.displayName ? "\"" + esc(cur.displayName) + "\"" : "null") + " }" : "null"], ["Accounts in the project", Object.keys(users).length]]));
      var protectedPage = route === "/dashboard";
      page.textContent = "URL: " + route + "\n" + (loading ? "<p>Loading…</p>   (waiting for the first onAuthStateChanged)" : protectedPage ? (cur ? "<Dashboard>  Welcome, " + (cur.displayName || cur.email) : "<Navigate to=\"/login\" replace />  (not signed in)") : "<Login> form");
      if (protectedPage && !cur && !loading) { route = "/login"; page.textContent += "\nURL is now: /login"; }
    }
    function call(desc, fn) { line(desc); var r = fn(); if (r && r.err) line("  ✘ FirebaseError: " + r.err + ": show \"" + AUTHMSG[r.err] + "\"", "bad"); draw(); }
    el.append(h("div.lt-split", h("div", LT.field("Email", em), LT.field("Password", pw), LT.field("Display name (sign-up)", nm),
      h("div.lt-acts",
        LT.btn("Sign up", function () { call("await createUserWithEmailAndPassword(auth, \"" + em.value + "\", ***)", function () { var e = W.authErr("signup", users, em.value.trim(), pw.value); if (e) return { err: e }; var k = em.value.trim().toLowerCase(); users[k] = { pw: pw.value, uid: fakeUid(n++), email: k, displayName: null, provider: "password" }; cur = users[k]; line("  ✔ account created and signed in"); fire(); if (nm.value.trim()) { cur.displayName = nm.value.trim(); line("await updateProfile(user, { displayName: \"" + cur.displayName + "\" })  ✔"); } }); }, "primary"),
        LT.btn("Sign in", function () { call("await signInWithEmailAndPassword(auth, \"" + em.value + "\", ***)", function () { var e = W.authErr("signin", users, em.value.trim(), pw.value); if (e) return { err: e }; cur = users[em.value.trim().toLowerCase()]; line("  ✔ signed in"); fire(); }); }),
        LT.btn("Google popup", function () { call("await signInWithPopup(auth, new GoogleAuthProvider())", function () { var k = "student.gmail@gmail.com"; if (!users[k]) { users[k] = { uid: fakeUid(n++), email: k, displayName: "Google Student", provider: "google.com" }; line("  first Google sign-in: Firebase creates the account by itself"); } cur = users[k]; line("  ✔ signed in with Google"); fire(); }); }),
        LT.btn("Sign out", function () { call("await signOut(auth)", function () { if (!cur) { line("  nobody was signed in", "dim"); return; } cur = null; line("  ✔ signed out"); fire(); }); }),
        LT.btn("Reset password", function () { call("await sendPasswordResetEmail(auth, \"" + em.value + "\")", function () { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) return { err: "auth/invalid-email" }; line("  ✔ resolves (with email enumeration protection it succeeds even if no account exists)"); }); }))),
      h("div", state, page, h("div.lt-acts",
        LT.btn("Open /dashboard", function () { route = "/dashboard"; line("visit /dashboard (protected route)"); draw(); }),
        LT.btn("Refresh the page", function () { line("[ page refresh: React state is gone ]"); loading = true; route = route === "/login" ? "/login" : route; draw(); setTimeout(function () { loading = false; line("Firebase restores the saved session from the browser"); fire(); draw(); }, 700); })))),
      h("b", "What happened"), log);
    em.value = (cfg.users && cfg.users[0] && cfg.users[0].email) || "ali@uol.edu.pk";
    draw();
  });

  /* ===================== firebaseConfig checker ===================== */
  W.fbConfig = function (src) {
    var o = {}, re = /([A-Za-z]+)\s*:\s*(["'])(.*?)\2/g, m; while ((m = re.exec(src))) o[m[1]] = m[3];
    var rows = [], pid = o.projectId || "";
    function row(k, ok, why, use) { rows.push({ k: k, v: o[k], ok: ok, why: why, use: use }); }
    row("apiKey", /^AIza[\w-]{35}$/.test(o.apiKey || ""), "should start with AIza and be 39 characters long", "identifies the project to Google's servers (not a password)");
    row("authDomain", o.authDomain === pid + ".firebaseapp.com", "should be " + (pid || "<projectId>") + ".firebaseapp.com", "the domain used by sign-in popups and redirects");
    row("projectId", /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(pid), "lowercase letters, digits and hyphens, 6 to 30 characters", "which Firebase project to use");
    row("storageBucket", o.storageBucket === pid + ".appspot.com" || o.storageBucket === pid + ".firebasestorage.app", "should be " + (pid || "<projectId>") + ".firebasestorage.app (older projects: .appspot.com)", "where Cloud Storage keeps uploaded files");
    row("messagingSenderId", /^\d{6,}$/.test(o.messagingSenderId || ""), "digits only", "the project number, used by Cloud Messaging");
    row("appId", new RegExp("^1:" + (o.messagingSenderId || "\\d+") + ":web:[0-9a-f]+$").test(o.appId || ""), "1:<messagingSenderId>:web:<hex>", "this one web app inside the project");
    if (o.measurementId != null) row("measurementId", /^G-[A-Z0-9]+$/.test(o.measurementId), "starts with G-", "Google Analytics (optional)");
    return { obj: o, rows: rows };
  };
  LT.register("fb-config", function (el, cfg) {
    var t = ta(cfg.config || "", 10, run), out = h("div");
    function run() {
      out.innerHTML = "";
      var r = W.fbConfig(t.value);
      if (!Object.keys(r.obj).length) { out.append(h("p.lt-errmsg", "No key: \"value\" pairs found. Paste the object from Project settings, Your apps.")); return; }
      out.append(LT.table(["Key", "Status", "What it is for"], r.rows.map(function (x) { return ["<code>" + x.k + "</code>", x.v == null ? "<span class=\"lt-badc\">missing</span>" : x.ok ? "<span class=\"lt-good\">looks right</span>" : "<span class=\"lt-badc\">check it: " + esc(x.why) + "</span>", esc(x.use)]; })),
        h("p.lt-note", "None of these values is secret: they end up in every visitor's browser. Your data is protected by Security Rules and by enabling only the sign-in providers you use."));
    }
    el.append(LT.field("firebaseConfig (the object passed to initializeApp)", t), out);
    run();
  });

  /* ===================== Security Rules simulator ===================== */
  function lex(s) {
    var t = [], i = 0, m;
    var RE = /^(\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|^('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|^(\d+(?:\.\d+)?)|^(==|!=|<=|>=|&&|\|\||[{}()\[\];:,.<>!+\-*\/%=])|^([A-Za-z_][\w]*)/;
    while (i < s.length) {
      m = RE.exec(s.slice(i)); if (!m) throw new Error("Unexpected character '" + s[i] + "'");
      if (m[2]) t.push({ t: "str", v: m[2].slice(1, -1).replace(/\\(.)/g, "$1") }); else if (m[3]) t.push({ t: "num", v: +m[3] }); else if (m[4]) t.push({ t: "op", v: m[4] }); else if (m[5]) t.push({ t: "id", v: m[5] });
      i += m[0].length;
    }
    return t;
  }
  W.parseRules = function (src) {
    var toks = lex(src), p = 0, rules = [];
    function peek(v) { return toks[p] && toks[p].v === v; }
    function eat(v) { if (!peek(v)) throw new Error("Expected '" + v + "' near '" + (toks[p] ? toks[p].v : "end") + "'"); return toks[p++]; }
    function readPath() { var s = ""; while (p < toks.length && !peek("{") ) { s += toks[p].v; p++; } return s; }
    function block(base) {
      eat("{");
      while (!peek("}")) {
        if (p >= toks.length) throw new Error("A { is not closed");
        var w = toks[p].v;
        if (w === "match") {
          p++; var path = "";
          while (p < toks.length) {
            if (peek("{") && toks[p - 1] && toks[p - 1].v === "/") { p++; var vn = ""; while (p < toks.length && !peek("}")) { vn += toks[p].v; p++; } eat("}"); path += "{" + vn + "}"; continue; }
            if (peek("{")) break;
            path += toks[p].v; p++;
          }
          block(base + path);
        }
        else if (w === "allow") {
          p++; var ms = [];
          while (!peek(":") && !peek(";")) { if (toks[p].t === "id") ms.push(toks[p].v); p++; }
          var start = p, cond = null;
          if (peek(":")) { p++; eat("if"); var st = p, d2 = 0; while (!(peek(";") && d2 === 0)) { if (peek("(")) d2++; if (peek(")")) d2--; p++; if (p >= toks.length) throw new Error("allow is missing ;"); } cond = toks.slice(st, p); }
          eat(";");
          rules.push({ path: base, methods: ms, cond: cond, text: "allow " + ms.join(", ") + (cond ? ": if " + cond.map(function (x) { return x.t === "str" ? "'" + x.v + "'" : x.v; }).join(" ").replace(/ \. /g, ".").replace(/ \( /g, "(").replace(/ \)/g, ")").replace(/\( \)/g, "()") : "") });
        } else p++;
      }
      eat("}");
    }
    while (p < toks.length) { if (peek("{")) block(""); else p++; }
    rules.forEach(function (r) { r.path = r.path.replace(/^\/databases\/\{\w+\}\/documents/, "") || "/"; });
    return rules;
  };
  function typeOf(v) { return v === null ? "null" : Array.isArray(v) ? "list" : typeof v === "string" ? "string" : typeof v === "boolean" ? "bool" : typeof v === "number" ? (Number.isInteger(v) ? "int" : "float") : typeof v === "object" ? "map" : "undefined"; }
  W.evalCond = function (toks, env) {
    var p = 0;
    function peek(v) { return toks[p] && toks[p].t !== "str" && toks[p].v === v; }
    function fail(m) { throw new Error(m); }
    function prim() {
      var tk = toks[p++]; if (!tk) fail("Condition ends too early");
      if (tk.t === "num" || tk.t === "str") return tk.v;
      if (tk.v === "(") { var v = or(); if (!peek(")")) fail("Missing )"); p++; return v; }
      if (tk.v === "[") { var arr = []; while (!peek("]")) { arr.push(or()); if (peek(",")) p++; } p++; return arr; }
      if (tk.v === "!") return !truthy(post(prim()));
      if (tk.v === "-") return -post(prim());
      if (tk.t === "id") { if (tk.v === "true") return true; if (tk.v === "false") return false; if (tk.v === "null") return null; if (!(tk.v in env)) fail("Unknown name '" + tk.v + "'"); return env[tk.v]; }
      fail("Unexpected '" + tk.v + "'");
    }
    function truthy(v) { if (typeof v !== "boolean") fail("A condition must be true or false, got " + typeOf(v)); return v; }
    function post(v) {
      for (;;) {
        if (peek(".")) {
          p++; var name = toks[p++].v;
          if (peek("(")) {
            p++; var args = []; while (!peek(")")) { args.push(or()); if (peek(",")) p++; } p++;
            if (name === "size") { if (v == null) fail("size() called on null"); v = typeof v === "string" || Array.isArray(v) ? v.length : Object.keys(v).length; }
            else if (name === "matches") { if (typeof v !== "string") fail("matches() needs a string"); v = new RegExp("^(?:" + args[0] + ")$").test(v); }
            else if (name === "keys") { if (!v || typeof v !== "object") fail("keys() needs a map"); v = Object.keys(v); }
            else if (name === "hasAll") { var a0 = args[0]; v = a0.every(function (x) { return v.indexOf(x) >= 0; }); }
            else if (name === "hasAny") { var a1 = args[0]; v = a1.some(function (x) { return v.indexOf(x) >= 0; }); }
            else if (name === "hasOnly") { var a2 = args[0]; v = v.every(function (x) { return a2.indexOf(x) >= 0; }); }
            else fail("Function " + name + "() is not in this simulator");
          } else {
            if (v == null || typeof v !== "object") fail("Cannot read ." + name + " of " + (v === null ? "null" : typeOf(v)));
            if (!(name in v)) fail("Property " + name + " is undefined");
            v = v[name];
          }
        } else if (peek("[")) { p++; var k = or(); p++; if (v == null || !(k in v)) fail("Key " + k + " is undefined"); v = v[k]; }
        else return v;
      }
    }
    function unary() { return post(prim()); }
    function mul() { var v = unary(); while (peek("*") || peek("/") || peek("%")) { var o = toks[p++].v, r = unary(); v = o === "*" ? v * r : o === "/" ? v / r : v % r; } return v; }
    function add() { var v = mul(); while (peek("+") || peek("-")) { var o = toks[p++].v, r = mul(); v = o === "+" ? v + r : v - r; } return v; }
    function rel() {
      var v = add();
      for (;;) {
        if (peek("<") || peek(">") || peek("<=") || peek(">=")) { var o = toks[p++].v, r = add(); v = o === "<" ? v < r : o === ">" ? v > r : o === "<=" ? v <= r : v >= r; }
        else if (peek("is")) { p++; var ty = toks[p++].v; var tv = typeOf(v); v = ty === tv || (ty === "number" && (tv === "int" || tv === "float")); }
        else if (peek("in")) { p++; var c = add(); v = Array.isArray(c) ? c.indexOf(v) >= 0 : c != null && typeof c === "object" && v in c; }
        else return v;
      }
    }
    function eq() { var v = rel(); while (peek("==") || peek("!=")) { var o = toks[p++].v, r = rel(); var same = JSON.stringify(v) === JSON.stringify(r); v = o === "==" ? same : !same; } return v; }
    function and() { var v = eq(); while (peek("&&")) { p++; if (!truthy(v)) { skip(); return false; } v = truthy(eq()); } return v; }
    function or() { var v = and(); while (peek("||")) { p++; if (truthy(v)) { skipOr(); return true; } v = truthy(and()); } return v; }
    function skip() { var d = 0; while (p < toks.length) { if (peek("(") || peek("[")) d++; if (peek(")") || peek("]")) { if (!d) return; d--; } if (!d && (peek("||") || peek(",") || peek(";"))) return; p++; } }
    function skipOr() { var d = 0; while (p < toks.length) { if (peek("(") || peek("[")) d++; if (peek(")") || peek("]")) { if (!d) return; d--; } if (!d && (peek(",") || peek(";"))) return; p++; } }
    var r = or(); if (p < toks.length) fail("Could not read the rest: '" + toks[p].v + "'");
    return truthy(r);
  };
  function pathMatch(pattern, path) { // pattern like /items/{itemId} or /{document=**}
    var a = pattern.split("/").filter(Boolean), b = path.split("/").filter(Boolean), vars = {};
    for (var i = 0; i < a.length; i++) {
      var m = /^\{(\w+)(=\*\*)?\}$/.exec(a[i]);
      if (m && m[2]) { vars[m[1]] = b.slice(i).join("/"); return b.length > i ? vars : null; }
      if (i >= b.length) return null;
      if (m) vars[m[1]] = b[i]; else if (a[i] !== b[i]) return null;
    }
    return a.length === b.length ? vars : null;
  }
  W.checkRules = function (rules, req) { // req: {op, path, uid, data, stored}
    var kind = { get: "read", list: "read", create: "write", update: "write", delete: "write" }[req.op];
    var results = [], allowed = false;
    rules.forEach(function (r) {
      var vars = pathMatch(r.path, req.path); if (!vars) return;
      if (r.methods.indexOf(req.op) < 0 && r.methods.indexOf(kind) < 0) return;
      var env = Object.assign({}, vars, {
        request: { auth: req.uid ? { uid: req.uid, token: { email: req.email || null } } : null, method: req.op, resource: req.op === "create" || req.op === "update" ? { data: req.op === "update" ? Object.assign({}, req.stored || {}, req.data || {}) : (req.data || {}) } : null },
        resource: req.op === "create" ? null : (req.stored ? { data: req.stored, id: req.path.split("/").pop() } : null)
      });
      var res, why;
      if (!r.cond) { res = true; why = "no condition"; }
      else { try { res = W.evalCond(r.cond, env); why = res ? "condition is true" : "condition is false"; } catch (e) { res = false; why = "error: " + e.message + " (an error counts as false)"; } }
      if (res) allowed = true;
      results.push({ rule: r, ok: res, why: why });
    });
    return { allowed: allowed, results: results };
  };
  LT.register("rules-sim", function (el, cfg) {
    var rt = ta(cfg.rules || "", 12, run), op = LT.select(["get", "list", "create", "update", "delete"], cfg.op || "create", run, "Operation"), path = LT.input(cfg.path || "/items/abc", { on: run, label: "Path" });
    var who = LT.select([["", "signed out (request.auth is null)"], ["uid_ali", "signed in as uid_ali"], ["uid_sara", "signed in as uid_sara"]], cfg.who || "uid_ali", run, "User");
    var data = LT.input(cfg.data || "{\"itemName\": \"Pen\", \"uid\": \"uid_ali\"}", { on: run, label: "New data" }), stored = LT.input(cfg.stored || "{\"itemName\": \"Pen\", \"uid\": \"uid_ali\"}", { on: run, label: "Stored data" });
    data.style.width = stored.style.width = "100%";
    var out = h("div"), err = LT.err();
    function run() {
      out.innerHTML = ""; err.textContent = "";
      var rules; try { rules = W.parseRules(rt.value); } catch (e) { err.textContent = "Rules: " + e.message; return; }
      var d, s; try { d = data.value.trim() ? JSON.parse(data.value) : {}; s = stored.value.trim() ? JSON.parse(stored.value) : null; } catch (e) { err.textContent = "The data boxes must hold JSON, for example {\"uid\": \"uid_ali\"}."; return; }
      var r = W.checkRules(rules, { op: op.value, path: path.value.trim(), uid: who.value, data: d, stored: s });
      out.append(h("p", { html: "<b class=\"" + (r.allowed ? "lt-good" : "lt-badc") + "\" style=\"font-size:1.1rem\">" + (r.allowed ? "ALLOWED" : "DENIED: Missing or insufficient permissions") + "</b>" }),
        r.results.length ? LT.table(["Rule that matches this path and operation", "Result"], r.results.map(function (x) { return ["<code>match " + esc(x.rule.path) + "</code><br><code>" + esc(x.rule.text) + "</code>", (x.ok ? "<span class=\"lt-good\">allows</span>" : "<span class=\"lt-badc\">does not allow</span>") + "<br><small>" + esc(x.why) + "</small>"]; }))
          : h("p.lt-note", "No allow statement matches this path and operation, so the request is denied."),
        h("p.lt-note", "Rules are combined with OR: one allowing rule is enough. " + (op.value === "update" ? "For update, request.resource.data is the stored document with your changes merged in." : op.value === "create" ? "For create, resource is null because nothing is stored yet." : "")));
    }
    el.append(LT.row(LT.field("Operation", op), LT.field("Document path", path), LT.field("Who", who)),
      LT.field("request.resource.data (create or update)", data), LT.field("resource.data (the stored document)", stored),
      h("div.lt-acts", (cfg.tries || []).map(function (t) { return LT.btn(t.name, function () { op.value = t.op; path.value = t.path; who.value = t.who || ""; data.value = t.data || ""; stored.value = t.stored || ""; run(); }); })),
      err, out, h("details", h("summary", "Rules (edit them and test again)"), rt));
    run();
  });

  /* ===================== Firestore explorer ===================== */
  W.fsQuery = function (docs, q) { // docs: {id: data}; q: {where:[f,op,v], order:[f,dir], limit}
    var list = Object.keys(docs).map(function (id) { return { id: id, data: docs[id] }; });
    function cmpv(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
    if (q.where && q.where[0]) {
      var f = q.where[0], o = q.where[1], v = q.where[2];
      list = list.filter(function (d) {
        var x = d.data[f]; if (x === undefined) return false;
        switch (o) { case "==": return JSON.stringify(x) === JSON.stringify(v); case "!=": return JSON.stringify(x) !== JSON.stringify(v); case "<": return typeof x === typeof v && x < v; case "<=": return typeof x === typeof v && x <= v; case ">": return typeof x === typeof v && x > v; case ">=": return typeof x === typeof v && x >= v;
          case "array-contains": return Array.isArray(x) && x.some(function (y) { return JSON.stringify(y) === JSON.stringify(v); }); case "in": return Array.isArray(v) && v.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); }); }
        return false;
      });
    }
    if (q.order && q.order[0]) { var of = q.order[0], dir = q.order[1] === "desc" ? -1 : 1; list = list.filter(function (d) { return d.data[of] !== undefined; }); list.sort(function (a, b) { return dir * cmpv(a.data[of], b.data[of]) || cmpv(a.id, b.id); }); }
    else list.sort(function (a, b) { return cmpv(a.id, b.id); });
    if (q.limit > 0) list = list.slice(0, q.limit);
    return list;
  };
  W.needsIndex = function (q) { return !!(q.where && q.where[0] && q.order && q.order[0] && q.where[0] !== q.order[0]); };
  LT.register("firestore", function (el, cfg) {
    var dart = cfg.lang === "dart", db = JSON.parse(JSON.stringify(cfg.db || { items: {} })), seq = 0, rnd = LT.rng(42);
    var coll = LT.input(Object.keys(db)[0] || "items", { label: "Collection", size: 12 }), did = LT.input("", { label: "Document id", size: 14, ph: "id" }), data = LT.input(cfg.data || "{}", { label: "Data" });
    var op = LT.select(["addDoc", "setDoc", "updateDoc", "deleteDoc", "getDoc", "getDocs"], "getDocs", sync, "Operation");
    var wf = LT.input("", { label: "where field", size: 9 }), wo = LT.select(["==", "!=", "<", "<=", ">", ">=", "array-contains", "in"], "==", null, "operator"), wv = LT.input("", { label: "value", size: 9, ph: "JSON value" });
    var of = LT.input("", { label: "orderBy", size: 9 }), od = LT.select(["asc", "desc"], "asc", null, "direction"), lim = LT.input("", { type: "number", label: "limit", min: 0 });
    data.style.width = "100%";
    var tree = h("div.wb-tree"), codeBox = h("div.wb-code"), out = h("div.lt-out"), err = LT.err(), qrow = h("div");
    function autoId() { var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", s = ""; for (var i = 0; i < 20; i++) s += c[Math.floor(rnd() * c.length)]; return s; }
    function drawTree() {
      tree.innerHTML = "";
      Object.keys(db).forEach(function (c) {
        tree.appendChild(h("div", h("span.lm", "▸ " + c), h("span.dim", "  (collection, " + Object.keys(db[c]).length + " docs)")));
        Object.keys(db[c]).sort().forEach(function (id) { tree.appendChild(h("div", { style: { "padding-left": "1.2rem" } }, h("span.hd", id), h("span.dim", "  " + JSON.stringify(db[c][id])))); });
      });
    }
    function sync() { var o = op.value; did.disabled = o === "addDoc" || o === "getDocs"; data.disabled = !/^(addDoc|setDoc|updateDoc)$/.test(o); qrow.hidden = o !== "getDocs"; }
    function lit(v) { return dart ? JSON.stringify(v).replace(/"/g, "'") : JSON.stringify(v); }
    function obj(o) { return dart ? JSON.stringify(o).replace(/"/g, "'").replace(/,/g, ", ").replace(/:/g, ": ") : JSON.stringify(o).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", "); }
    function run() {
      err.textContent = ""; out.textContent = "";
      var c = coll.value.trim(), o = op.value, id = did.value.trim(), d = {};
      if (!/^[\w-]+$/.test(c)) { err.textContent = "Give a collection name (letters, digits, _ or -)."; return; }
      if (/^(addDoc|setDoc|updateDoc)$/.test(o)) { try { d = JSON.parse(data.value); if (!d || typeof d !== "object" || Array.isArray(d)) throw 0; } catch (e) { err.textContent = "Data must be a JSON object, for example {\"name\": \"Ali\", \"goals\": 3}."; return; } }
      if (/^(setDoc|updateDoc|deleteDoc|getDoc)$/.test(o) && !id) { err.textContent = o + " needs a document id."; return; }
      var col = db[c] || {}, C = dart ? "FirebaseFirestore.instance.collection('" + c + "')" : "collection(db, \"" + c + "\")", D = dart ? C + ".doc('" + id + "')" : "doc(db, \"" + c + "\", \"" + id + "\")";
      if (o === "addDoc") { var nid = autoId(); db[c] = col; col[nid] = d; codeBox.textContent = dart ? "await " + C + ".add(" + obj(d) + ");" : "const ref = await addDoc(" + C + ", " + obj(d) + ");"; out.textContent = "Created with an automatic id: " + nid; }
      else if (o === "setDoc") { var had = !!col[id]; db[c] = col; col[id] = d; codeBox.textContent = dart ? "await " + D + ".set(" + obj(d) + ");" : "await setDoc(" + D + ", " + obj(d) + ");"; out.textContent = had ? "The document existed, so setDoc replaced all of its fields." : "Created document " + id + "."; }
      else if (o === "updateDoc") { codeBox.textContent = dart ? "await " + D + ".update(" + obj(d) + ");" : "await updateDoc(" + D + ", " + obj(d) + ");"; if (!col[id]) { err.textContent = "FirebaseError: not-found. updateDoc only works on a document that exists (setDoc would create it)."; } else { Object.assign(col[id], d); out.textContent = "Only the fields you sent changed: " + JSON.stringify(col[id]); } }
      else if (o === "deleteDoc") { codeBox.textContent = dart ? "await " + D + ".delete();" : "await deleteDoc(" + D + ");"; out.textContent = col[id] ? "Deleted " + id + "." : "No such document. deleteDoc still succeeds quietly."; delete col[id]; }
      else if (o === "getDoc") { codeBox.textContent = dart ? "final snap = await " + D + ".get();\nprint(snap.exists ? snap.data() : 'No such document');" : "const snap = await getDoc(" + D + ");\nsnap.exists() ? snap.data() : null;"; out.textContent = col[id] ? "exists: true\n" + JSON.stringify(col[id], null, 2) : "exists: false"; }
      else {
        var q = { limit: +lim.value || 0 };
        if (wf.value.trim()) { var v; try { v = JSON.parse(wv.value); } catch (e) { v = wv.value; } q.where = [wf.value.trim(), wo.value, v]; }
        if (of.value.trim()) q.order = [of.value.trim(), od.value];
        var DO = { "==": "isEqualTo", "!=": "isNotEqualTo", "<": "isLessThan", "<=": "isLessThanOrEqualTo", ">": "isGreaterThan", ">=": "isGreaterThanOrEqualTo", "array-contains": "arrayContains", "in": "whereIn" };
        if (dart) codeBox.textContent = "final snap = await " + C + (q.where ? "\n    .where('" + q.where[0] + "', " + DO[q.where[1]] + ": " + lit(q.where[2]) + ")" : "") + (q.order ? "\n    .orderBy('" + q.order[0] + "'" + (q.order[1] === "desc" ? ", descending: true" : "") + ")" : "") + (q.limit ? "\n    .limit(" + q.limit + ")" : "") + "\n    .get();\nfor (final d in snap.docs) print('${d.id}: ${d.data()}');";
        else codeBox.textContent = (q.where || q.order || q.limit ? "const q = query(" + C + (q.where ? ",\n  where(\"" + q.where[0] + "\", \"" + q.where[1] + "\", " + lit(q.where[2]) + ")" : "") + (q.order ? ",\n  orderBy(\"" + q.order[0] + "\", \"" + q.order[1] + "\")" : "") + (q.limit ? ",\n  limit(" + q.limit + ")" : "") + ");\nconst snap = await getDocs(q);" : "const snap = await getDocs(" + C + ");") + "\nsnap.docs.map(d => ({ id: d.id, ...d.data() }));";
        if (W.needsIndex(q)) { err.textContent = "FirebaseError: The query requires an index. A filter on \"" + q.where[0] + "\" with orderBy on \"" + q.order[0] + "\" needs a composite index. The console error gives a link that creates it."; return; }
        var list = W.fsQuery(col, q);
        out.textContent = list.length ? list.map(function (x) { return JSON.stringify(Object.assign({ id: x.id }, x.data)); }).join("\n") : "(empty result)";
      }
      drawTree();
    }
    qrow.append(LT.row(LT.field("where field", wf), LT.field("op", wo), LT.field("value (JSON)", wv)), LT.row(LT.field("orderBy", of), LT.field("direction", od), LT.field("limit", lim)));
    el.append(LT.row(LT.field("Operation", op), LT.field("Collection", coll), LT.field("Document id", did)), LT.field("Data (JSON)", data), qrow, h("div.lt-acts", LT.btn("Run", run, "primary"),
      LT.btn("Reset data", function () { db = JSON.parse(JSON.stringify(cfg.db || { items: {} })); drawTree(); out.textContent = ""; })),
      err, h("div.lt-split", h("div", h("b", dart ? "Dart code" : "JavaScript code"), codeBox, h("b", "Result"), out), h("div", h("b", "Database"), tree)));
    sync(); drawTree();
  });

  /* ===================== Node path module ===================== */
  function norm(p) {
    var abs = p[0] === "/", trail = /\/$/.test(p) && p.length > 1, out = [];
    p.split("/").forEach(function (s) { if (!s || s === ".") return; if (s === "..") { if (out.length && out[out.length - 1] !== "..") out.pop(); else if (!abs) out.push(".."); } else out.push(s); });
    var r = (abs ? "/" : "") + out.join("/");
    if (!r) r = abs ? "/" : ".";
    if (trail && r !== "/") r += "/";
    return r;
  }
  W.path = {
    normalize: function (p) { return p === "" ? "." : norm(p); },
    join: function () { var a = [].slice.call(arguments).filter(function (x) { return x !== ""; }); return a.length ? norm(a.join("/")) : "."; },
    resolve: function () { var a = [].slice.call(arguments), r = ""; for (var i = a.length - 1; i >= 0 && r[0] !== "/"; i--) if (a[i]) r = a[i] + (r ? "/" + r : ""); if (r[0] !== "/") r = W.path.cwd + (r ? "/" + r : ""); r = norm(r); return r.length > 1 ? r.replace(/\/$/, "") : r; },
    basename: function (p, ext) { var b = p.replace(/\/+$/, ""); b = b.slice(b.lastIndexOf("/") + 1); if (ext && b.slice(-ext.length) === ext) b = b.slice(0, -ext.length); return b; },
    dirname: function (p) { if (!p) return "."; var q = p.length > 1 ? p.replace(/\/+$/, "") : p, k = q.lastIndexOf("/"); if (k < 0) return "."; if (k === 0) return "/"; return q.slice(0, k).replace(/\/+$/, "") || "/"; },
    extname: function (p) { var b = W.path.basename(p), k = b.lastIndexOf("."); return k <= 0 ? "" : b.slice(k); },
    cwd: "/home/student/lab14"
  };
  var PATHDOC = { join: "Glues the parts with / and cleans up . and .. . It never looks at the real disk.", resolve: "Works from right to left until it has an absolute path; if none, it starts from the current folder (process.cwd()).", normalize: "Removes double slashes, . and .. from one path.", basename: "The last part of the path. A second argument removes that extension.", dirname: "Everything before the last part: the folder.", extname: "The extension, from the last dot of the last part. A file name that starts with a dot has no extension." };
  LT.register("node-path", function (el, cfg) {
    var fn = LT.select(Object.keys(PATHDOC), cfg.fn || "join", run, "Function"), args = LT.input(cfg.args || "\"/users\", \"ali\", \"../sara\", \"notes.txt\"", { on: run, label: "Arguments" }), out = h("div"), err = LT.err();
    args.style.width = "100%";
    function run() {
      out.innerHTML = ""; err.textContent = "";
      var a; try { a = JSON.parse("[" + args.value + "]"); if (!a.every(function (x) { return typeof x === "string"; })) throw 0; } catch (e) { err.textContent = "Write the arguments as strings in quotes, separated by commas."; return; }
      var r = W.path[fn.value].apply(null, a);
      out.append(h("div.wb-code", "path." + fn.value + "(" + a.map(function (x) { return JSON.stringify(x); }).join(", ") + ")\n→ " + JSON.stringify(r)), h("p.lt-note", PATHDOC[fn.value] + (fn.value === "resolve" ? " Here process.cwd() is " + W.path.cwd + "." : "")));
    }
    el.append(LT.row(LT.field("path.", fn)), LT.field("Arguments", args), h("div.lt-acts", (cfg.tries || []).map(function (t) { return LT.btn(t[0] + "(" + t[1] + ")", function () { fn.value = t[0]; args.value = t[1]; run(); }); })), err, out);
    run();
  });

  /* ===================== HTTP request builder with a mock server ===================== */
  var REASON = { 200: "OK", 201: "Created", 204: "No Content", 301: "Moved Permanently", 304: "Not Modified", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 500: "Internal Server Error" };
  var FAMILY = { 2: "2xx success: the request worked.", 3: "3xx redirect: look somewhere else.", 4: "4xx client error: the request itself is wrong.", 5: "5xx server error: the server code failed." };
  function servers() {
    var students = [{ id: 1, name: "Ayesha Khan", program: "BSCS", cgpa: 3.72 }, { id: 2, name: "Bilal Ahmed", program: "BSSE", cgpa: 3.1 }, { id: 3, name: "Sana Tariq", program: "BSCS", cgpa: 2.85 }, { id: 4, name: "Usman Raza", program: "BSIT", cgpa: 3.45 }], feedbacks = [];
    var products = [{ id: 1, name: "Laptop", price: 145000, stock: 5 }, { id: 2, name: "Headphones", price: 12500, stock: 20 }, { id: 3, name: "Mouse", price: 2500, stock: 50 }], nextId = 4;
    function J(code, o) { return { code: code, type: "application/json", body: JSON.stringify(o) }; }
    return {
      lab15: { port: 3000, fn: function (q) {
        var parts = q.path.split("/").filter(Boolean);
        if (q.method === "GET" && q.path === "/") return { code: 200, type: "text/html", body: "<h1>Home Page</h1>", note: "if (req.method === \"GET\" && req.url === \"/\")" };
        if (q.method === "GET" && (q.path === "/about" || q.path === "/contact")) return { code: 200, type: "text/html", body: "<h1>" + (q.path === "/about" ? "About Us" : "Contact") + "</h1>" };
        if (q.method === "GET" && q.path === "/api/students") { var pr = q.query.get("program"); return Object.assign(J(200, pr ? students.filter(function (s) { return s.program === pr; }) : students), { note: "url.searchParams.get(\"program\") → " + JSON.stringify(pr) }); }
        if (q.method === "GET" && parts[0] === "api" && parts[1] === "students" && parts[2]) { var s = students.find(function (x) { return x.id === Number(parts[2]); }); return Object.assign(s ? J(200, s) : J(404, { error: "Student not found" }), { note: "parts[2] = \"" + parts[2] + "\", Number(parts[2]) = " + Number(parts[2]) }); }
        if (q.method === "GET" && q.path === "/api/feedback") return J(200, feedbacks);
        if (q.method === "POST" && q.path === "/api/feedback") {
          var d; try { d = JSON.parse(q.body); } catch (e) { return Object.assign(J(400, { error: "Invalid JSON" }), { note: "JSON.parse threw, so the catch block answered 400" }); }
          if (!d || !d.name || !d.rating) return J(400, { error: "name and rating are required" });
          var it = { id: feedbacks.length + 1, name: d.name, rating: Number(d.rating), comment: d.comment || "" }; feedbacks.push(it); return Object.assign(J(201, it), { note: "the body arrived as chunks, was joined, then parsed with JSON.parse" });
        }
        return parts[0] === "api" ? J(404, { error: "Route not found" }) : { code: 404, type: "text/html", body: "<h1>404: Page not found</h1>" };
      } },
      express: { port: 5000, express: true, fn: function (q) {
        var m = /^\/api\/products(?:\/([^\/]+))?\/?$/.exec(q.path), json = /application\/json/.test(q.ctype), body;
        if (json && q.body.trim()) { try { body = JSON.parse(q.body); } catch (e) { return { code: 400, type: "text/html", body: "<pre>SyntaxError: " + esc(e.message) + "</pre>", note: "express.json() could not parse the body and passed a 400 error on" }; } }
        if (m && !m[1]) {
          if (q.method === "GET") { var s2 = (q.query.get("search") || "").toLowerCase(); return Object.assign(J(200, products.filter(function (p) { return p.name.toLowerCase().indexOf(s2) >= 0; })), { note: "req.query.search = " + JSON.stringify(q.query.get("search") || undefined) }); }
          if (q.method === "POST") {
            var b = body || {}; if (!b.name || typeof b.price !== "number" || b.price <= 0) return Object.assign(J(400, { error: "name and a positive numeric price are required" }), { note: body === undefined ? "req.body is undefined: no JSON body (is Content-Type application/json?)" : "req.body = " + JSON.stringify(body) });
            var np = { id: nextId++, name: b.name, price: b.price, stock: b.stock === undefined ? 0 : b.stock }; products.push(np); return Object.assign(J(201, np), { note: "req.body = " + JSON.stringify(body) });
          }
        }
        if (m && m[1]) {
          var id = Number(m[1]), p = products.find(function (x) { return x.id === id; }), note = "req.params.id = \"" + m[1] + "\"";
          if (q.method === "GET") return Object.assign(p ? J(200, p) : J(404, { error: "Product not found" }), { note: note });
          if (q.method === "PUT") { if (!p) return Object.assign(J(404, { error: "Product not found" }), { note: note }); Object.assign(p, body, { id: p.id }); return Object.assign(J(200, p), { note: note + ", only the fields sent were changed" }); }
          if (q.method === "DELETE") { if (!p) return Object.assign(J(404, { error: "Product not found" }), { note: note }); products = products.filter(function (x) { return x.id !== id; }); return { code: 204, type: null, body: "", note: note + ": deleted, so 204 with no body" }; }
        }
        return { code: 404, type: "text/html", body: "Cannot " + q.method + " " + q.path, note: "no route matched, so Express's built-in 404 answered" };
      } }
    };
  }
  LT.register("http", function (el, cfg) {
    var S = servers()[cfg.server || "lab15"], key = cfg.server || "lab15";
    var method = LT.select(["GET", "POST", "PUT", "DELETE", "PATCH"], "GET", null, "Method"), url = LT.input(cfg.url || "/", { label: "Path and query" }), ct = h("input", { type: "checkbox", checked: true }), body = ta("", 3);
    url.style.width = "100%";
    var reqBox = h("div.wb-code"), resBox = h("div.wb-code"), info = h("div"), hist = h("div.wb-log");
    function send() {
      var u; try { u = new URL(url.value.trim() || "/", "http://localhost:" + S.port); } catch (e) { info.textContent = "That path is not valid."; return; }
      var m = method.value, b = m === "GET" || m === "DELETE" ? "" : body.value, ctype = b && ct.checked ? "application/json" : b ? "text/plain" : "";
      var r = S.fn({ method: m, path: u.pathname, query: u.searchParams, body: b, ctype: ctype });
      reqBox.textContent = m + " " + u.pathname + u.search + " HTTP/1.1\nHost: localhost:" + S.port + (ctype ? "\nContent-Type: " + ctype : "") + (b ? "\nContent-Length: " + encodeURIComponent(b).replace(/%[0-9A-F]{2}/g, "x").length : "") + "\n" + (b ? "\n" + b : "");
      resBox.textContent = "HTTP/1.1 " + r.code + " " + (REASON[r.code] || "") + (S.express ? "\nX-Powered-By: Express" : "") + (r.type ? "\nContent-Type: " + r.type + (S.express && r.type ? "; charset=utf-8" : "") : "") + (r.body ? "\n\n" + r.body : "");
      resBox.style.borderColor = r.code < 300 ? "var(--teal)" : "var(--rose)";
      info.innerHTML = ""; info.append(LT.stats([["Status", r.code + " " + (REASON[r.code] || "")]]), h("p.lt-note", FAMILY[String(r.code)[0]] + (r.note ? " Server side: " + r.note + "." : "")));
      hist.prepend(h("div" + (r.code < 300 ? ".ok" : ".bad"), m + " " + u.pathname + u.search + " → " + r.code));
    }
    el.append(LT.row(LT.field("Method", method), h("div", { style: { flex: "1 1 14rem" } }, LT.field("Path and query", url))),
      h("div.lt-acts", (cfg.tries || []).map(function (t) { return LT.btn(t[0] + " " + t[1], function () { method.value = t[0]; url.value = t[1]; body.value = t[2] || ""; send(); }); })),
      LT.field("Body (POST and PUT)", body), h("label", ct, " send as Content-Type: application/json"), h("div.lt-acts", LT.btn("Send request", send, "primary"), LT.btn("Restart server (reset data)", function () { S = servers()[key]; hist.innerHTML = ""; })),
      h("div.lt-split", h("div", h("b", "Request"), reqBox), h("div", h("b", "Response"), resBox)), info, h("b", "History"), hist);
    send();
  });

  /* ===================== URL parts and CORS ===================== */
  LT.register("url-cors", function (el, cfg) {
    var url = LT.input(cfg.url || "http://localhost:5000/api/students?program=BSCS&sort=cgpa#top", { on: run, label: "URL" }), page = LT.input(cfg.page || "http://localhost:5173", { on: run, label: "Page origin" });
    var acao = LT.select([["none", "no Access-Control-Allow-Origin"], ["*", "Access-Control-Allow-Origin: *"], ["page", "Access-Control-Allow-Origin: (the page origin)"], ["other", "Access-Control-Allow-Origin: http://127.0.0.1:5500"]], "*", run, "Header");
    var m = LT.select(["GET", "POST", "PUT", "DELETE"], "GET", run, "Method"), json = h("input", { type: "checkbox" }); json.addEventListener("change", run);
    url.style.width = page.style.width = "100%";
    var out = h("div"), cors = h("div"), err = LT.err();
    function run() {
      out.innerHTML = ""; cors.innerHTML = ""; err.textContent = "";
      var u, p; try { u = new URL(url.value.trim()); } catch (e) { err.textContent = "Write a full URL, starting with http:// or https://"; return; }
      var defPort = u.protocol === "https:" ? "443" : u.protocol === "http:" ? "80" : "";
      out.append(LT.table(["Part", "Value"], [["protocol", u.protocol], ["hostname", u.hostname], ["port", u.port ? u.port : "(empty: default " + defPort + ")"], ["pathname", u.pathname], ["search", esc(u.search) || "(none)"], ["hash", esc(u.hash) || "(none)"], ["origin", u.origin]].concat([].slice.call(u.searchParams).map(function (kv) { return ["searchParams.get(\"" + esc(kv[0]) + "\")", "\"" + esc(kv[1]) + "\""]; }))),
        h("p.lt-note", "The hash never reaches the server: the browser keeps it."));
      try { p = new URL(page.value.trim()); } catch (e) { return; }
      var diff = []; if (p.protocol !== u.protocol) diff.push("protocol"); if (p.hostname !== u.hostname) diff.push("host"); if ((p.port || "d") !== (u.port || "d")) diff.push("port");
      var same = !diff.length, pre = !/^(GET|POST)$/.test(m.value) || json.checked, h0 = acao.value, allowed = same || h0 === "*" || (h0 === "page" && true);
      cors.append(LT.stats([["Same origin?", same ? "yes" : "no, different " + diff.join(" and ")]]),
        h("p", { html: same ? "<b class=\"lt-good\">Same origin: no CORS check is needed.</b>" : (pre ? "This request needs a <b>preflight</b>: the browser first sends OPTIONS and asks the server's permission. " : "A simple request: the browser sends it, then checks the response header. ") + (allowed ? "<b class=\"lt-good\">The browser lets your JavaScript read the response.</b>" : "<b class=\"lt-badc\">Blocked by CORS policy: the request may even reach the server, but the browser hides the response from your code.</b>") }),
        same ? null : h("p.lt-note", "CORS is enforced by the browser. curl, Postman and server-to-server calls ignore it."));
    }
    el.append(LT.field("Request URL", url), err, out, h("b", "Can a page call it? (CORS)"), LT.row(h("div", { style: { flex: "1 1 14rem" } }, LT.field("Page origin (where the HTML came from)", page)), LT.field("Method", m), LT.field("Server sends", acao)), h("label", json, " body is JSON (Content-Type: application/json)"), cors);
    run();
  });

  /* ===================== Express middleware chain stepper ===================== */
  function mkApps() {
    var prods = [{ id: 1, name: "Laptop", price: 145000, stock: 5 }, { id: 2, name: "Headphones", price: 12500, stock: 20 }], nid = 3;
    function route(method, path, label, fn) { return { label: label, method: method, path: path, fn: fn }; }
    function use(prefix, label, fn, isErr) { return { label: label, use: prefix || "/", fn: fn, err: !!isErr }; }
    var logger = use("/", "app.use(logger)", function (q, r, next) { r.onFinish = true; r.note("logger: remembers the start time and calls next()"); next(); });
    var cors = use("/", "app.use(cors())", function (q, r, next) { r.set("Access-Control-Allow-Origin", "*"); if (q.method === "OPTIONS") { r.note("cors(): this is a preflight, so it answers 204 itself"); return r.status(204).end(); } r.note("cors(): adds Access-Control-Allow-Origin: * and calls next()"); next(); });
    var json = use("/", "app.use(express.json())", function (q, r, next) {
      if (!/application\/json/.test(q.ctype) || !q.raw) { r.note("express.json(): no JSON body, req.body stays " + (q.raw ? "undefined (wrong Content-Type)" : "undefined") + ", next()"); return next(); }
      try { q.body = JSON.parse(q.raw); } catch (e) { r.note("express.json(): the JSON is broken, so it calls next(err) with status 400"); var er = new Error("Unexpected token in JSON"); er.status = 400; return next(er); }
      r.note("express.json(): parsed the body into req.body = " + JSON.stringify(q.body) + ", next()"); next();
    });
    var stat = use("/", "app.use(express.static(\"public\"))", function (q, r, next) {
      if ((q.method === "GET" || q.method === "HEAD") && (q.path === "/" || q.path === "/index.html")) { r.note("express.static: found public/index.html and sends it. The chain stops here."); return r.type("text/html").send("<!DOCTYPE html><h1>Lab 16</h1>"); }
      r.note("express.static: no file public" + q.path + ", so next()"); next();
    });
    return {
      mw: [logger, cors, json, stat,
        route("GET", "/api/time", "app.get(\"/api/time\", handler)", function (q, r) { r.note("handler: res.json({ time })"); r.json({ time: "2026-12-17T10:30:00" }); }),
        route("POST", "/api/echo", "app.post(\"/api/echo\", handler)", function (q, r) { r.note("handler: sends back req.body"); r.json({ youSent: q.body }); }),
        route("GET", "/api/admin/stats", "app.get(\"/api/admin/stats\", requireKey, …)", function (q, r, next) { if (q.key !== "lab16-secret") { r.note("requireKey: x-api-key is " + (q.key ? "wrong" : "missing") + ", so 401. next() is never called."); return r.status(401).json({ error: "Missing or invalid API key" }); } r.note("requireKey: the key is right, next()"); next(); }),
        route("GET", "/api/admin/stats", "   … then the stats handler", function (q, r) { r.note("handler: res.json(stats)"); r.json({ users: 42, labs: 16 }); })],
      router: [cors, json, use("/", "app.use(logger)", function (q, r, next) { r.note("logger: prints [time] " + q.method + " " + q.path + ", then next()"); r.log = "[10:30:00] " + q.method + " " + q.path; next(); }),
        route("GET", "/api/products", "router.get(\"/\", list)", function (q, r) { r.note("controller.list: res.json(all products)"); r.json(prods); }),
        route("GET", "/api/products/:id", "router.get(\"/:id\", getOne)", function (q, r, next) { var p = prods.find(function (x) { return x.id === Number(q.params.id); }); if (!p) { r.note("controller.getOne: no product " + q.params.id + ", so next(err) with err.status = 404"); var e = new Error("Product not found"); e.status = 404; return next(e); } r.note("controller.getOne: found it"); r.json(p); }),
        route("POST", "/api/products", "router.post(\"/\", validateProduct, …)", function (q, r, next) {
          var b = q.body || {}, errs = [];
          if (typeof b.name !== "string" || b.name.trim().length < 2) errs.push("name must have at least 2 characters");
          if (typeof b.price !== "number" || b.price <= 0) errs.push("price must be a positive number");
          if (b.stock !== undefined && (!Number.isInteger(b.stock) || b.stock < 0)) errs.push("stock must be a whole number ≥ 0");
          if (errs.length) { r.note("validateProduct: " + errs.length + " problem(s), so 400 with all of them. create never runs."); return r.status(400).json({ errors: errs }); }
          r.note("validateProduct: the body is valid, next()"); next();
        }),
        route("POST", "/api/products", "   … then controller.create", function (q, r) { var p = Object.assign({}, q.body, { id: nid++ }); prods.push(p); r.note("controller.create: 201 with the new product"); r.status(201).json(p); }),
        route("DELETE", "/api/products/:id", "router.delete(\"/:id\", remove)", function (q, r, next) { var before = prods.length; prods = prods.filter(function (x) { return x.id !== Number(q.params.id); }); if (prods.length === before) { r.note("controller.remove: nothing to delete, next(err) with status 404"); var e = new Error("Product not found"); e.status = 404; return next(e); } r.note("controller.remove: deleted, 204 with no body"); r.status(204).end(); }),
        route("GET", "/api/crash", "app.get(\"/api/crash\") (a buggy route)", function () { throw new TypeError("product.price.toFixed is not a function"); }),
        use("/", "app.use(notFound)", function (q, r) { r.note("404 handler: nothing above answered, so it sends a JSON 404"); r.status(404).json({ error: "Route " + q.path + " not found" }); }),
        use("/", "app.use(errorHandler)  (err, req, res, next)", function (q, r, next, err) { var st = err.status || 500; r.note("errorHandler: sends status " + st + " with the error message"); r.status(st).json({ error: err.message || "Internal Server Error" }); }, true)]
    };
  }
  W.runExpress = function (layers, q) {
    var frames = [], i = 0, r = { code: 200, headers: {}, body: null, sent: false, type0: null };
    r.status = function (c) { r.code = c; return r; }; r.set = function (k, v) { r.headers[k] = v; return r; }; r.type = function (t) { r.type0 = t; return r; };
    r.json = function (o) { r.type0 = "application/json"; r.body = JSON.stringify(o); r.sent = true; return r; }; r.send = function (s) { r.body = s; r.type0 = r.type0 || "text/html"; r.sent = true; return r; }; r.end = function () { r.body = ""; r.sent = true; return r; };
    var cur = -1; r.note = function (m) { frames.push({ li: cur, kind: "run", msg: m }); };
    function pmatch(pat, path) { var a = pat.split("/"), b = path.replace(/\/$/, "").split("/"); if (a.length !== b.length) return null; var ps = {}; for (var k = 0; k < a.length; k++) { if (a[k][0] === ":") ps[a[k].slice(1)] = decodeURIComponent(b[k]); else if (a[k] !== b[k]) return null; } return ps; }
    function next(err) {
      while (i < layers.length) {
        var L = layers[i++]; cur = i - 1; var ps = null;
        if (L.use) ps = L.use === "/" || q.path === L.use || q.path.indexOf(L.use + "/") === 0 ? {} : null;
        else { ps = pmatch(L.path, q.path); if (ps && L.method !== q.method && !(L.method === "GET" && q.method === "HEAD")) { frames.push({ li: cur, kind: "skip", msg: "Path matches but the method is " + L.method + ", so it is skipped." }); continue; } }
        if (!ps) { frames.push({ li: cur, kind: "skip", msg: "The path does not match, so it is skipped." }); continue; }
        if (err && !L.err) { frames.push({ li: cur, kind: "skip", msg: "An error is on its way, so normal middleware is skipped." }); continue; }
        if (!err && L.err) { frames.push({ li: cur, kind: "skip", msg: "Error handlers only run when next(err) was called." }); continue; }
        q.params = ps;
        try { L.fn(q, r, next, err); } catch (e) { frames.push({ li: cur, kind: "bad", msg: "The handler threw: " + e.message + ". Express catches it and calls next(err)." }); return next(e); }
        if (r.sent && frames.length && frames[frames.length - 1].li === cur) frames[frames.length - 1].kind = "send";
        return;
      }
      cur = layers.length;
      if (err) { r.code = err.status || 500; r.type0 = "text/html"; r.body = "<pre>Error: " + err.message + "</pre>"; r.sent = true; frames.push({ li: cur, kind: "send", msg: "No error handler: Express's built-in one answers " + r.code + " with an HTML page." }); }
      else { r.code = 404; r.type0 = "text/html"; r.body = "Cannot " + q.method + " " + q.path; r.sent = true; frames.push({ li: cur, kind: "send", msg: "Nothing answered: Express's built-in 404, \"Cannot " + q.method + " " + q.path + "\"." }); }
    }
    next();
    if (r.onFinish) frames.push({ li: 0, kind: "run", msg: "res 'finish' event: the logger prints " + q.method + " " + q.path + " -> " + r.code });
    return { frames: frames, res: r };
  };
  LT.register("middleware", function (el, cfg) {
    var app = cfg.app || "mw", apps = mkApps(), layers = apps[app];
    var method = LT.select(["GET", "POST", "PUT", "DELETE", "OPTIONS"], "GET", null, "Method"), path = LT.input(cfg.path || "/api/time", { label: "Path" }), key = LT.input("", { label: "x-api-key", size: 14, ph: "header value" }), body = LT.input("", { label: "JSON body", ph: "{\"name\": \"Mouse\", \"price\": 2500}" });
    body.style.width = "100%";
    var rows = h("div"), ex = h("div.lt-explain"), resBox = h("div.wb-code"), R = null;
    var pl = LT.player({ frames: 1, ms: 900, render: function (i) {
      rows.innerHTML = "";
      var f = R && R.frames[i];
      layers.concat([{ label: "(Express's built-in final handler)" }]).forEach(function (L, k) {
        var seen = R ? R.frames.slice(0, i + 1).filter(function (x) { return x.li === k; }) : [], last = seen[seen.length - 1];
        var cls = f && f.li === k ? (f.kind === "skip" ? ".dim" : f.kind === "bad" ? ".bad" : f.kind === "send" ? ".ok" : ".on") : last ? (last.kind === "skip" ? ".dim" : last.kind === "send" ? ".ok" : "") : "";
        rows.appendChild(h("div", h("span.wb-node" + cls, L.label)));
      });
      ex.textContent = f ? f.msg : "";
      resBox.hidden = !(R && i === R.frames.length - 1);
    } });
    function send() {
      var raw = body.value.trim();
      var q = { method: method.value, path: (path.value.trim() || "/").split("?")[0], key: key.value.trim(), raw: method.value === "GET" ? "" : raw, ctype: raw ? "application/json" : "" };
      R = W.runExpress(layers, q);
      var r = R.res;
      resBox.textContent = "HTTP/1.1 " + r.code + " " + (REASON[r.code] || "") + Object.keys(r.headers).map(function (k) { return "\n" + k + ": " + r.headers[k]; }).join("") + (r.type0 && r.code !== 204 ? "\nContent-Type: " + r.type0 : "") + (r.body ? "\n\n" + r.body : "");
      pl.reset(R.frames.length); pl.set(0);
    }
    el.append(LT.row(LT.field("Method", method), LT.field("Path", path), app === "mw" ? LT.field("x-api-key header", key) : null), LT.field("JSON body (POST)", body),
      h("div.lt-acts", [LT.btn("Send through the chain", send, "primary")].concat((cfg.tries || []).map(function (t) { return LT.btn(t[0] + " " + t[1], function () { method.value = t[0]; path.value = t[1]; body.value = t[2] || ""; key.value = t[3] || ""; send(); }); })).concat([LT.btn("Reset data", function () { apps = mkApps(); layers = apps[app]; send(); })])),
      pl.el, ex, rows, resBox);
    send();
  });

})();
