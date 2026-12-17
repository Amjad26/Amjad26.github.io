/* mad-dev.js: Mobile Application Development (Flutter) tabs for native code, packages, REST, databases,
   localisation, testing and release. Original code for amjad26.github.io. Shares helpers and CSS with mad.js. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  var M = LT.mad = LT.mad || {};
  LT.css("mad", [
    ".md-ta{width:100%;min-height:8rem;font-family:var(--mono);font-size:.8rem}",
    ".md-code{font-family:var(--mono);font-size:.78rem;white-space:pre;overflow-x:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem;margin:.4rem 0 .6rem;max-height:22rem;overflow-y:auto}",
    ".md-log{font-family:var(--mono);font-size:.78rem;max-height:15rem;overflow:auto;background:var(--code-bg,var(--ink));border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin:.4rem 0}",
    ".md-log div{border-bottom:1px dotted var(--line);padding:.12rem 0}.md-log .ok{color:var(--teal)}.md-log .bad{color:var(--rose)}.md-log .dim{color:var(--paper-dim)}.md-log .hd{color:var(--accent);font-weight:700}",
    ".md-items{display:grid;gap:.4rem;margin:.4rem 0}.md-item{border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem;background:var(--code-bg,var(--ink))}",
    ".md-item.good{border-color:var(--teal)}.md-item.bad{border-color:var(--rose)}.md-item .md-why{font-size:.84rem;margin-top:.3rem}",
    ".md-item .lt-acts{margin-top:.3rem;display:flex;flex-wrap:wrap;gap:.3rem}",
    ".md-phone{width:220px;max-width:100%;min-height:300px;border:2px solid var(--line);border-radius:22px;padding:14px 10px;margin:.4rem auto;background:var(--code-bg,var(--ink));position:relative;font-size:.85rem;overflow:hidden}",
    ".md-bar{background:var(--accent);color:var(--ink);font-weight:700;border-radius:6px;padding:.35rem .5rem;margin-bottom:.5rem}",
    ".md-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.5rem;margin:.4rem 0}",
    ".md-col{border:1px solid var(--line);border-radius:8px;padding:.4rem .5rem}.md-col h4{margin:.1rem 0 .3rem;font-size:.85rem}",
    ".md-node{font-family:var(--mono);font-size:.76rem;border:1.5px solid var(--line);border-radius:6px;padding:.2rem .35rem;margin:.2rem 0;transition:background .3s,border-color .3s}",
    ".md-node.new{border-color:var(--rose);background:color-mix(in srgb,var(--rose) 18%,transparent)}",
    ".md-node.upd{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent)}",
    ".md-node.keep{border-color:var(--teal)}.md-node.sel{outline:2px solid var(--violet)}.md-node.skip{opacity:.55}",
    ".md-node small{display:block;color:var(--paper-dim);font-size:.68rem}",
    ".md-steps{list-style:none;padding:0;margin:.4rem 0;display:grid;gap:.3rem}.md-steps li{display:flex;gap:.4rem;align-items:center;border:1px solid var(--line);border-radius:8px;padding:.35rem .5rem;background:var(--code-bg,var(--ink))}",
    ".md-steps li span{flex:1}.md-steps li.good{border-color:var(--teal)}.md-steps li.bad{border-color:var(--rose)}",
    ".md-stage{position:relative;border:1px dashed var(--paper-dim);border-radius:8px;margin:.4rem 0;overflow:hidden;background:var(--code-bg,var(--ink))}",
    ".md-kid{position:absolute;border:1.5px solid var(--violet);background:color-mix(in srgb,var(--violet) 22%,transparent);border-radius:4px;font-family:var(--mono);font-size:.7rem;display:flex;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;cursor:pointer}",
    ".md-kid.flex{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 22%,transparent)}.md-kid.sel{outline:2px solid var(--accent)}",
    ".md-over{position:absolute;background:repeating-linear-gradient(45deg,var(--accent) 0 6px,var(--ink) 6px 12px);opacity:.85}",
    ".md-pad{height:200px;border:2px dashed var(--paper-dim);border-radius:10px;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;margin:.4rem 0;position:relative;transition:background .2s}",
    ".md-pad.hit{background:color-mix(in srgb,var(--teal) 20%,transparent)}",
    ".md-track{position:relative;height:34px;border-bottom:1px solid var(--line);margin:.2rem 0}.md-track b{position:absolute;top:4px;width:26px;height:26px;border-radius:6px;background:var(--accent);transform:translateX(-50%)}",
    ".md-track span{position:absolute;left:0;top:8px;font-size:.72rem;color:var(--paper-dim)}"
  ].join("\n"));

  function ta(val, rows, on) { var t = h("textarea.lt-mono.md-ta", { spellcheck: "false", rows: rows || 8 }); t.value = val || ""; if (on) t.addEventListener("input", on); return t; }
  function code(txt) { var d = h("div.md-code"); d.textContent = txt || ""; return d; }
  function pick(list, on, label) { if (!list || list.length < 2) return null; return LT.field(label || "Example", LT.select(list.map(function (p, i) { return [i, p.name]; }), 0, function () { on(list[+this.value], +this.value); }, label || "Example")); }
  function logBox() { var b = h("div.md-log", { "aria-live": "polite" }); b.add = function (txt, cls) { b.appendChild(h("div" + (cls ? "." + cls : ""), { html: txt })); b.scrollTop = b.scrollHeight; }; b.clear = function () { b.innerHTML = ""; }; return b; }
  M.ta = ta; M.code = code; M.pick = pick; M.logBox = logBox;

  /* ===================== semantic versions (pub and npm) ===================== */
  M.pv = function (s) { var m = /^\s*v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?\s*$/.exec(s || ""); return m ? { a: +m[1], b: +m[2], c: +m[3], pre: m[4] || "", s: s.trim() } : null; };
  M.vcmp = function (x, y) {
    if (x.a !== y.a) return x.a - y.a; if (x.b !== y.b) return x.b - y.b; if (x.c !== y.c) return x.c - y.c;
    if (x.pre === y.pre) return 0; if (!x.pre) return 1; if (!y.pre) return -1;
    var p = x.pre.split("."), q = y.pre.split(".");
    for (var i = 0; i < Math.max(p.length, q.length); i++) {
      if (p[i] == null) return -1; if (q[i] == null) return 1;
      var n1 = /^\d+$/.test(p[i]), n2 = /^\d+$/.test(q[i]);
      if (n1 && n2 && +p[i] !== +q[i]) return +p[i] - +q[i]; if (n1 !== n2) return n1 ? -1 : 1; if (p[i] !== q[i]) return p[i] < q[i] ? -1 : 1;
    }
    return 0;
  };
  function vs(v) { return v.a + "." + v.b + "." + v.c + (v.pre ? "-" + v.pre : ""); }
  // range -> {lo, loInc, hi, hiInc, text} list (all must hold); throws on bad input
  M.range = function (r, mode) {
    r = String(r || "").trim(); var parts = [], why = [];
    if (r === "" || r === "any" || r === "*") { if (mode === "npm" && r === "any") throw new Error("npm does not know \"any\". Use * instead."); if (mode === "pub" && r === "*") throw new Error("pub uses \"any\", not *."); return { conds: [], text: "any version" }; }
    r.split(/\s+/).forEach(function (tok) {
      var m = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(tok), op = m[1] || "", v = M.pv(m[2]);
      if (op === "~" && mode === "pub") throw new Error("pub has no ~ operator. Use ^ or >= and <.");
      if (!v) { var xm = mode === "npm" && /^(\d+)(?:\.(\d+))?(?:\.[xX*])?$|^(\d+)\.[xX*]$/.exec(m[2]); if (xm && !op) { var A = +(xm[1] || xm[3]), B = xm[2]; v = { a: A, b: B ? +B : 0, c: 0, pre: "" }; parts.push({ op: ">=", v: v }); parts.push({ op: "<", v: B != null ? { a: A, b: +B + 1, c: 0, pre: "" } : { a: A + 1, b: 0, c: 0, pre: "" } }); why.push(tok + " means " + (B != null ? A + "." + B + ".anything" : A + ".anything")); return; } throw new Error("\"" + tok + "\" is not a version like 1.2.3."); }
      if (op === "^") {
        var hi = mode === "pub" ? (v.a > 0 ? { a: v.a + 1, b: 0, c: 0 } : { a: 0, b: v.b + 1, c: 0 }) : (v.a > 0 ? { a: v.a + 1, b: 0, c: 0 } : v.b > 0 ? { a: 0, b: v.b + 1, c: 0 } : { a: 0, b: 0, c: v.c + 1 });
        hi.pre = ""; parts.push({ op: ">=", v: v }); parts.push({ op: "<", v: hi });
        why.push(tok + " means >=" + vs(v) + " <" + vs(hi) + (v.a > 0 ? ": the same major version." : mode === "pub" || v.b > 0 ? ": below 1.0.0 the minor number is the breaking one." : ": for 0.0.x npm allows only this exact patch line."));
      } else if (op === "~") { var t = { a: v.a, b: v.b + 1, c: 0, pre: "" }; parts.push({ op: ">=", v: v }); parts.push({ op: "<", v: t }); why.push(tok + " means >=" + vs(v) + " <" + vs(t) + ": patch updates only."); }
      else { parts.push({ op: op || "=", v: v }); }
    });
    return { conds: parts, text: why.join(" ") };
  };
  M.allows = function (R, v, mode) {
    if (v.pre) { // prereleases only when the range mentions a prerelease of the same version
      var ok = R.conds.some(function (c) { return c.v.pre && c.v.a === v.a && c.v.b === v.b && c.v.c === v.c; });
      if (!ok) return false;
    }
    return R.conds.every(function (c) { var d = M.vcmp(v, c.v); return c.op === ">=" ? d >= 0 : c.op === ">" ? d > 0 : c.op === "<=" ? d <= 0 : c.op === "<" ? d < 0 : d === 0; });
  };
  M.best = function (R, list, mode) { var ok = list.map(M.pv).filter(function (v) { return v && M.allows(R, v, mode); }).sort(M.vcmp); return ok.length ? ok[ok.length - 1] : null; };
  LT.register("semver", function (el, cfg) {
    var mode = cfg.mode || "pub", rI = LT.input(cfg.range || "^1.2.0", { on: draw, label: "Version constraint" }), vI = LT.input(cfg.versions || "1.1.9, 1.2.0, 1.2.7, 1.9.4, 2.0.0, 2.0.0-dev.1", { on: draw, label: "Published versions" }), out = h("div"), err = LT.err();
    var mS = LT.select([["pub", "pub (pubspec.yaml)"], ["npm", "npm (package.json)"]], mode, function () { mode = this.value; draw(); }, "Tool");
    var quick = (cfg.quick || (mode === "pub" ? ["^1.2.0", "^6.1.2", "^0.19.0", "^0.0.3", ">=1.2.0 <1.9.0", "1.2.7", "any"] : ["^1.11.13", "~1.11.13", "^0.2.3", "^0.0.3", "1.x", "*"]));
    function draw() {
      out.innerHTML = ""; err.textContent = ""; var R;
      try { R = M.range(rI.value, mode); } catch (e) { err.textContent = e.message; return; }
      var list = vI.value.split(/[,\s]+/).filter(Boolean), rows = [];
      list.forEach(function (s) { var v = M.pv(s); rows.push(v ? [esc(s), M.allows(R, v, mode) ? "<span class=\"lt-good\">allowed</span>" : "no" + (v.pre ? " (a prerelease)" : "")] : [esc(s), "<span class=\"lt-badc\">not a version</span>"]); });
      var b = M.best(R, list, mode);
      out.append(LT.note(esc(R.text || "The version must match exactly or satisfy each comparison.")), LT.table(["Version", "Allowed?"], rows, { hi: function (i) { return b && list[i] === b.s; } }),
        LT.note(b ? "<b>" + (mode === "pub" ? "flutter pub get" : "npm install") + "</b> picks the newest allowed version: <b>" + esc(b.s) + "</b> (highlighted)." : "<span class=\"lt-badc\">No published version fits, so " + (mode === "pub" ? "pub get fails with a version solving error." : "npm install fails with ETARGET (no matching version).") + "</span>"));
    }
    el.append(LT.row(LT.field("Tool", mS), LT.field("Constraint", rI)), h("div.lt-acts", quick.map(function (q) { return LT.btn(q, function () { rI.value = q; draw(); }); })), LT.field("Published versions", vI), err, out);
    draw();
  });

  /* ===================== flutter pub outdated ===================== */
  M.outdated = function (pk) { // pk: {name, c (constraint), cur, pub:[versions], cap (other packages' constraint or "")}
    var R = M.range(pk.c, "pub"), cap = pk.cap ? M.range(pk.cap, "pub") : { conds: [] }, both = { conds: R.conds.concat(cap.conds) };
    var up = M.best(both, pk.pub, "pub"), res = M.best(cap, pk.pub, "pub"), lat = M.best({ conds: [] }, pk.pub, "pub");
    return { up: up ? vs(up) : "-", res: res ? vs(res) : "-", lat: lat ? vs(lat) : "-", major: lat && M.pv(pk.cur) && lat.a > M.pv(pk.cur).a };
  };
  LT.register("outdated", function (el, cfg) {
    var pks = JSON.parse(JSON.stringify(cfg.packages || [])), out = h("div"), yaml = code(""), log = logBox();
    function draw() {
      out.innerHTML = "";
      var rows = pks.map(function (p) { var r = M.outdated(p); p._r = r; var cur = M.pv(p.cur), behind = r.lat !== "-" && M.vcmp(M.pv(r.lat), cur) > 0; return [(behind ? "*" : "") + esc(p.name), esc(p.cur), r.up === p.cur ? r.up : "<b>" + r.up + "</b>", r.res === p.cur ? r.res : "<b>" + r.res + "</b>", r.lat + (r.major ? " <span class=\"lt-badc\">(new major)</span>" : "")]; });
      out.append(LT.table(["Package Name", "Current", "Upgradable", "Resolvable", "Latest"], rows));
      var notes = pks.map(function (p) { var r = p._r; if (r.lat === p.cur) return "<code>" + esc(p.name) + "</code> is on the latest version."; if (r.up !== r.res) return "<code>" + esc(p.name) + "</code>: your own constraint <code>" + esc(p.c) + "</code> stops it at " + r.up + ". Changing the constraint would allow " + r.res + "."; if (r.res !== r.lat) return "<code>" + esc(p.name) + "</code>: another package needs <code>" + esc(p.cap) + "</code>, so " + r.lat + " cannot be used yet."; return "<code>" + esc(p.name) + "</code>: flutter pub upgrade would move it to " + r.up + "."; });
      out.append(h("ul.lt-note", notes.map(function (n) { return h("li", { html: n }); })));
      yaml.textContent = "dependencies:\n" + pks.map(function (p) { return "  " + p.name + ": " + p.c; }).join("\n");
    }
    function upgrade(major) {
      pks.forEach(function (p) { var r = M.outdated(p), to = major ? r.res : r.up; if (to !== "-" && to !== p.cur) { log.add(esc(p.name) + " " + esc(p.cur) + " → " + to + (major ? ", constraint rewritten to ^" + to : ""), "ok"); p.cur = to; if (major) p.c = "^" + to; } });
      log.add(major ? "Read each package's changelog: a new major version may need code changes." : "Only versions your constraints already allow were used. pubspec.yaml did not change.", "dim"); draw();
    }
    el.append(h("b", "$ flutter pub outdated"), out, h("b", "pubspec.yaml"), yaml, h("div.lt-acts", LT.btn("flutter pub upgrade", function () { log.add("$ flutter pub upgrade", "hd"); upgrade(false); }, "primary"), LT.btn("flutter pub upgrade --major-versions", function () { log.add("$ flutter pub upgrade --major-versions", "hd"); upgrade(true); }), LT.btn("Start again", function () { pks = JSON.parse(JSON.stringify(cfg.packages || [])); log.clear(); draw(); })), log);
    draw();
  });

  /* ===================== version: name+build ===================== */
  M.parseVer = function (s) { var m = /^\s*(\d+)\.(\d+)\.(\d+)\+(\d+)\s*$/.exec(s || ""); return m ? { a: +m[1], b: +m[2], c: +m[3], n: +m[4] } : null; };
  M.bump = function (v, part) {
    var x = Object.assign({}, v); x.n++;
    if (part === "major") { x.a++; x.b = 0; x.c = 0; } else if (part === "minor") { x.b++; x.c = 0; } else if (part === "patch") x.c++;
    return x;
  };
  LT.register("version-bump", function (el, cfg) {
    var cur = M.parseVer(cfg.version || "1.0.0+1"), uploaded = [], log = logBox(), view = h("div"), inp = LT.input(fmt(cur), { on: function () { var v = M.parseVer(this.value); err.textContent = v ? "" : "Write it as MAJOR.MINOR.PATCH+BUILD, for example 1.0.0+1."; if (v) { cur = v; draw(); } }, label: "version in pubspec.yaml" }), err = LT.err();
    function fmt(v) { return v.a + "." + v.b + "." + v.c + "+" + v.n; }
    function draw() {
      if (document.activeElement !== inp) inp.value = fmt(cur);
      view.innerHTML = "";
      view.append(LT.table(["Where", "Version name", "Build number"], [["pubspec.yaml", cur.a + "." + cur.b + "." + cur.c, cur.n], ["Android (build.gradle.kts)", "versionName = " + cur.a + "." + cur.b + "." + cur.c, "versionCode = " + cur.n], ["iOS (Info.plist)", "CFBundleShortVersionString", "CFBundleVersion"], ["Users see", cur.a + "." + cur.b + "." + cur.c, "(hidden)"]]),
        LT.note("Override without editing the file: <code>flutter build appbundle --build-name=" + cur.a + "." + cur.b + "." + cur.c + " --build-number=" + cur.n + "</code>"),
        LT.stats([["Version codes already on Play", uploaded.length ? uploaded.join(", ") : "none"]]));
    }
    function b(part, lab) { return LT.btn(lab, function () { cur = M.bump(cur, part); log.add("Bumped " + part + ": now " + fmt(cur) + (part !== "build" ? " (the build number went up too)" : ""), "dim"); draw(); }); }
    el.append(LT.field("version: in pubspec.yaml", inp), err, h("div.lt-acts", b("patch", "Bug fix (patch)"), b("minor", "New feature (minor)"), b("major", "Breaking change (major)"), b("build", "Same version, new build")), view,
      h("div.lt-acts", LT.btn("Upload the bundle to Play Console", function () {
        var maxU = uploaded.length ? Math.max.apply(null, uploaded) : 0;
        if (uploaded.indexOf(cur.n) >= 0) log.add("Rejected: version code " + cur.n + " has already been used. Raise the build number and build again.", "bad");
        else if (cur.n < maxU) log.add("Rejected for this track: version code " + cur.n + " is lower than " + maxU + ", which users may already have. Updates must have a higher version code.", "bad");
        else { uploaded.push(cur.n); log.add("Accepted: " + fmt(cur) + " (versionCode " + cur.n + ").", "ok"); }
        draw();
      }, "primary")), log);
    draw();
  });

  /* ===================== AndroidManifest.xml and Info.plist ===================== */
  M.PERMS = { INTERNET: "normal", ACCESS_NETWORK_STATE: "normal", VIBRATE: "normal", WAKE_LOCK: "normal", CAMERA: "dangerous", RECORD_AUDIO: "dangerous", ACCESS_FINE_LOCATION: "dangerous", ACCESS_COARSE_LOCATION: "dangerous", READ_CONTACTS: "dangerous", POST_NOTIFICATIONS: "dangerous", READ_MEDIA_IMAGES: "dangerous", BLUETOOTH_CONNECT: "dangerous", CALL_PHONE: "dangerous", READ_EXTERNAL_STORAGE: "dangerous" };
  M.IOSKEYS = { NSCameraUsageDescription: "Camera", NSPhotoLibraryUsageDescription: "Photos", NSMicrophoneUsageDescription: "Microphone", NSLocationWhenInUseUsageDescription: "your location while you use the app", NSContactsUsageDescription: "Contacts", NSBluetoothAlwaysUsageDescription: "Bluetooth", NSFaceIDUsageDescription: "Face ID" };
  M.checkManifest = function (txt) {
    var doc = new DOMParser().parseFromString(txt, "application/xml"), out = { errors: [], warns: [], perms: [], label: "", icon: "", launcher: false };
    if (doc.getElementsByTagName("parsererror").length) { out.errors.push("The XML is not well formed (check that every tag is closed and every attribute is in quotes)."); return out; }
    var root = doc.documentElement; if (root.nodeName !== "manifest") { out.errors.push("The root element must be <manifest>."); return out; }
    function A(e, n) { return e.getAttribute("android:" + n); }
    var all = doc.getElementsByTagName("uses-permission");
    for (var i = 0; i < all.length; i++) {
      var e = all[i], n = A(e, "name") || "", short = n.replace(/^android\.permission\./, "");
      if (e.parentNode !== root) out.errors.push("<uses-permission " + short + "> is inside <" + e.parentNode.nodeName + ">. It must sit directly inside <manifest>, outside <application>, or Android ignores it.");
      if (!/^android\.permission\./.test(n)) out.warns.push("\"" + n + "\" should be written in full, like android.permission.CAMERA.");
      else if (!M.PERMS[short]) out.warns.push(short + " is not a permission this checker knows. Check the spelling; a typo is silently ignored and the feature fails later.");
      out.perms.push([short, M.PERMS[short] || "unknown"]);
    }
    var app = doc.getElementsByTagName("application")[0];
    if (!app) out.errors.push("There is no <application> element.");
    else { out.label = A(app, "label") || ""; out.icon = A(app, "icon") || ""; if (!out.label) out.warns.push("<application> has no android:label, so the launcher shows the package name."); if (!out.icon) out.warns.push("<application> has no android:icon."); }
    var acts = doc.getElementsByTagName("activity");
    for (i = 0; i < acts.length; i++) {
      var f = acts[i].getElementsByTagName("intent-filter"), isL = false;
      for (var k = 0; k < f.length; k++) { var s = new XMLSerializer().serializeToString(f[k]); if (/android\.intent\.action\.MAIN/.test(s) && /android\.intent\.category\.LAUNCHER/.test(s)) isL = true; }
      if (isL) { out.launcher = true; if (A(acts[i], "exported") !== "true") out.errors.push("The launcher activity needs android:exported=\"true\" (required when targeting Android 12 or later)."); }
    }
    if (!out.launcher) out.errors.push("No activity has the MAIN action and LAUNCHER category, so there is no icon on the home screen.");
    return out;
  };
  M.checkPlist = function (txt) {
    var doc = new DOMParser().parseFromString(txt, "application/xml"), out = { errors: [], warns: [], keys: {}, name: "" };
    if (doc.getElementsByTagName("parsererror").length) { out.errors.push("The XML is not well formed (check that every tag is closed)."); return out; }
    var dict = doc.documentElement && doc.documentElement.nodeName === "plist" ? doc.documentElement.getElementsByTagName("dict")[0] : null;
    if (!dict) { out.errors.push("Expected <plist> with a top-level <dict>."); return out; }
    var kids = [].filter.call(dict.childNodes, function (n) { return n.nodeType === 1; });
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i]; if (k.nodeName !== "key") { if (i === 0 || kids[i - 1].nodeName !== "key") out.errors.push("<" + k.nodeName + "> has no <key> before it."); continue; }
      var name = k.textContent.trim(), v = kids[i + 1];
      if (!v || v.nodeName === "key") { out.errors.push("<key>" + name + "</key> has no value after it."); continue; }
      out.keys[name] = v.nodeName === "string" ? v.textContent.trim() : "(" + v.nodeName + ")";
      if (/UsageDescription$/.test(name) && !M.IOSKEYS[name]) out.warns.push(name + " is not a key this checker knows. Check the spelling against Apple's list.");
    }
    var all = doc.getElementsByTagName("key"); for (i = 0; i < all.length; i++) if (all[i].parentNode !== dict && /UsageDescription$/.test(all[i].textContent)) out.errors.push(all[i].textContent.trim() + " is not in the top-level <dict>, so iOS will not find it.");
    Object.keys(out.keys).forEach(function (n) { if (M.IOSKEYS[n]) { var t = out.keys[n]; if (!t || t.charAt(0) === "(") out.errors.push(n + " needs a <string> text."); else if (t.length < 25) out.warns.push(n + ": \"" + t + "\" is short and vague. Apple's review can reject texts that do not say why the app needs it."); } });
    out.name = out.keys.CFBundleDisplayName || out.keys.CFBundleName || "Runner";
    return out;
  };
  LT.register("manifest", function (el, cfg) {
    var ios = cfg.mode === "ios", presets = cfg.presets || [], box = ta("", 14, function () { clearTimeout(t); t = setTimeout(draw, 300); }), out = h("div"), t = null;
    function load(p) { box.value = p.text; draw(); }
    function draw() {
      out.innerHTML = ""; var r = ios ? M.checkPlist(box.value) : M.checkManifest(box.value);
      r.errors.forEach(function (x) { out.append(h("p.lt-errmsg", x)); });
      if (r.warns.length) out.append(h("ul.lt-note", r.warns.map(function (x) { return h("li", x); })));
      if (!r.errors.length && !r.warns.length) out.append(LT.note("<span class=\"lt-good\">No problems found.</span>"));
      if (!ios) {
        if (r.perms.length) out.append(LT.table(["Permission", "Kind", "What the user sees"], r.perms.map(function (p) { return [esc(p[0]), p[1], p[1] === "normal" ? "Nothing: granted when the app is installed" : p[1] === "dangerous" ? "A dialog when the app asks at run time (needs a runtime request, for example with permission_handler)" : "?"]; })));
        else out.append(LT.note("No <code>uses-permission</code> lines. Debug builds still reach the internet (the debug manifest adds INTERNET), but a release build will not."));
        out.append(h("div", { style: { textAlign: "center", margin: ".5rem 0" } }, h("div", { style: { fontSize: "2rem" } }, r.icon ? "🟦" : "▫"), h("small", r.label || "(no label)")));
      } else {
        var keys = Object.keys(r.keys).filter(function (k) { return M.IOSKEYS[k]; });
        keys.forEach(function (k) { out.append(h("div.md-item", { style: { maxWidth: "270px", margin: ".4rem auto", textAlign: "center" } }, h("b", "“" + r.name + "” Would Like to Access " + (/location/.test(M.IOSKEYS[k]) ? M.IOSKEYS[k] : "the " + M.IOSKEYS[k])), h("p", { style: { fontSize: ".82rem" } }, r.keys[k]), h("div.lt-acts", { style: { justifyContent: "center" } }, h("span.lt-pill", "Don't Allow"), h("span.lt-pill", "OK")))); });
        if (!keys.length) out.append(LT.note("No usage description keys. If a plugin opens the camera or photos without the matching key, iOS ends the app at once."));
      }
    }
    el.append(pick(presets, load, "Example"), box, h("div.lt-acts", LT.btn("Check", draw, "primary")), out);
    if (presets.length) load(presets[0]); else draw();
  });

  /* ===================== platform channels ===================== */
  M.channelRun = function (o) { // o: {mode, dartCh, natCh, method, handled, device, monitor}
    var st = [], res;
    st.push(["Dart", "await platform.invokeMethod('" + o.method + "') on channel '" + o.dartCh + "'"]);
    st.push(["Codec", "StandardMethodCodec turns the method name and arguments into a binary message"]);
    if (o.dartCh !== o.natCh) {
      st.push(["Engine", "No " + (o.mode === "swift" ? "Swift" : "Java") + " handler is registered for '" + o.dartCh + "' (the native side listens on '" + o.natCh + "')"]);
      res = { ok: false, type: "MissingPluginException", text: "MissingPluginException(No implementation found for method " + o.method + " on channel " + o.dartCh + ")" };
    } else {
      st.push(["Engine", "Finds the handler registered for '" + o.natCh + "' and calls it on the platform's main thread"]);
      if (o.method !== o.handled) {
        st.push([o.mode === "swift" ? "Swift" : "Java", (o.mode === "swift" ? "call.method" : "call.method.equals(...)") + " does not match '" + o.handled + "', so it answers " + (o.mode === "swift" ? "result(FlutterMethodNotImplemented)" : "result.notImplemented()")]);
        res = { ok: false, type: "MissingPluginException", text: "MissingPluginException(No implementation found for method " + o.method + " on channel " + o.dartCh + ")" };
      } else if (o.mode === "swift") {
        var bad = o.device === "sim" || !o.monitor;
        st.push(["Swift", "UIDevice.current.batteryState is " + (bad ? ".unknown (" + (o.device === "sim" ? "the Simulator has no battery" : "battery monitoring is off") + ")" : ".unplugged, level 0.76")]);
        if (bad) { st.push(["Swift", "result(FlutterError(code: \"UNAVAILABLE\", message: \"Battery level not available.\", details: nil))"]); res = { ok: false, type: "PlatformException", text: "Failed (UNAVAILABLE): Battery level not available." }; }
        else { st.push(["Swift", "result(Int(device.batteryLevel * 100))  → 76"]); res = { ok: true, text: "Battery level: 76%" }; }
      } else {
        var model = o.device === "sim" ? "Google sdk_gphone64_x86_64" : "Google Pixel 8";
        st.push(["Java", "result.success(Build.MANUFACTURER + \" \" + Build.MODEL)  → \"" + model + "\""]); res = { ok: true, text: "Device: " + model };
      }
      st.push(["Codec", "The reply is encoded and sent back through the engine"]);
    }
    st.push(["Dart", res.ok ? "The Future completes with the value: " + res.text : "invokeMethod throws " + res.type + (res.type === "PlatformException" ? " (code: UNAVAILABLE)" : "")]);
    return { steps: st, res: res };
  };
  LT.register("channel", function (el, cfg) {
    var sw = cfg.mode === "swift", o = { mode: sw ? "swift" : "java", dartCh: cfg.channel || (sw ? "com.example.app/battery" : "com.example.app/device"), handled: sw ? "getBatteryLevel" : "getDeviceModel", device: "real", monitor: true };
    o.natCh = o.dartCh; o.method = o.handled;
    var dI = LT.input(o.dartCh, { on: function () { o.dartCh = this.value.trim(); run(); }, label: "Dart channel name" }), nI = LT.input(o.natCh, { on: function () { o.natCh = this.value.trim(); run(); }, label: "Native channel name" }), mI = LT.input(o.method, { on: function () { o.method = this.value.trim(); run(); }, label: "Method" });
    var dv = LT.select([["real", sw ? "Real iPhone" : "Real phone"], ["sim", sw ? "iOS Simulator" : "Android emulator"]], "real", function () { o.device = this.value; run(); }, "Device");
    var mon = sw ? h("label", h("input", { type: "checkbox", checked: true, onchange: function () { o.monitor = this.checked; run(); } }), " isBatteryMonitoringEnabled = true") : null;
    var view = h("div"), phone = h("div.md-item"), dart = code(""), nat = code(""), cur;
    var pl = LT.player({ frames: 1, ms: 800, render: function (i) { view.innerHTML = ""; cur.steps.forEach(function (s, k) { if (k <= i) view.append(h("div.md-node" + (k === i ? ".upd" : ".keep"), h("b", s[0] + ": "), s[1])); }); phone.innerHTML = ""; if (i === cur.steps.length - 1) phone.append(h(cur.res.ok ? "b.lt-good" : "b.lt-badc", cur.res.text)); else phone.append(h("span.lt-note", "Waiting for the Future...")); } });
    function run() {
      cur = M.channelRun(o); pl.reset(cur.steps.length);
      dart.textContent = "static const platform = MethodChannel('" + o.dartCh + "');\n\ntry {\n  final value = await platform.invokeMethod<" + (sw ? "int" : "String") + ">('" + o.method + "');\n  text = " + (sw ? "'Battery level: $value%'" : "'Device: $value'") + ";\n} on PlatformException catch (e) {\n  text = 'Failed (${e.code}): ${e.message}';\n} on MissingPluginException {\n  text = 'Not available on this platform';\n}";
      nat.textContent = sw ? "let channel = FlutterMethodChannel(name: \"" + o.natCh + "\",\n                                   binaryMessenger: controller.binaryMessenger)\nchannel.setMethodCallHandler { call, result in\n  guard call.method == \"getBatteryLevel\" else {\n    result(FlutterMethodNotImplemented)\n    return\n  }\n  let device = UIDevice.current\n  " + (o.monitor ? "" : "// ") + "device.isBatteryMonitoringEnabled = true\n  if device.batteryState == .unknown {\n    result(FlutterError(code: \"UNAVAILABLE\", message: \"Battery level not available.\", details: nil))\n  } else {\n    result(Int(device.batteryLevel * 100))\n  }\n}"
        : "private static final String CHANNEL = \"" + o.natCh + "\";\n\n@Override\npublic void configureFlutterEngine(@NonNull FlutterEngine flutterEngine) {\n  super.configureFlutterEngine(flutterEngine);\n  new MethodChannel(flutterEngine.getDartExecutor().getBinaryMessenger(), CHANNEL)\n    .setMethodCallHandler((call, result) -> {\n      if (call.method.equals(\"getDeviceModel\")) {\n        result.success(Build.MANUFACTURER + \" \" + Build.MODEL);\n      } else {\n        result.notImplemented();\n      }\n    });\n}";
      pl.set(cur.steps.length - 1);
    }
    el.append(LT.row(LT.field("Dart channel", dI), LT.field((sw ? "Swift" : "Java") + " channel", nI)), LT.row(LT.field("Method Dart calls", mI), LT.field("Device", dv), mon),
      LT.note("Try a typo in one channel name, or call a method the native side does not handle."), pl.el, view, h("b", "On screen"), phone, h("div.lt-split", h("div", h("b", "Dart"), dart), h("div", h("b", sw ? "AppDelegate.swift" : "MainActivity.java"), nat)));
    run();
  });

  /* ===================== Android activity life cycle ===================== */
  M.lifeStep = function (s, act, opt) { // s: state string; returns {s, log:[[callback, note]]}
    var L = [], cfgCh = opt && opt.configChanges;
    function cb(n, note) { L.push([n, note || ""]); }
    var start = ["onCreate()", "FlutterActivity creates the FlutterEngine, loads your compiled Dart code and calls configureFlutterEngine() (plugins and your channels are registered here)"];
    switch (act) {
      case "launch":
        if (s !== "none" && s !== "destroyed") { cb("(nothing)", "The app is already running."); break; }
        cb("process starts", "Android reads the manifest and finds the MAIN / LAUNCHER activity; the launch theme (splash) shows");
        cb(start[0], start[1]); cb("onStart()", "A FlutterView is attached and the engine runs main(); runApp() builds the first frame"); cb("onResume()", "AppLifecycleState.resumed: visible and has focus"); s = "resumed"; break;
      case "home":
        if (s === "resumed") { cb("onPause()", "AppLifecycleState.inactive"); s = "paused"; }
        if (s === "paused") { cb("onStop()", "AppLifecycleState.hidden, then paused: not visible, Dart still in memory"); s = "stopped"; break; }
        cb("(nothing)", "The app is not in front."); break;
      case "back":
        if (s === "stopped" || s === "none" || s === "destroyed") { cb("(nothing)", "The app is not in front."); break; }
        if (s === "resumed") cb("onPause()", "AppLifecycleState.inactive");
        cb("onStop()", "AppLifecycleState.paused"); cb("onDestroy()", "AppLifecycleState.detached; the engine is destroyed and all Dart state is lost"); s = "destroyed"; break;
      case "return":
        if (s === "stopped") { cb("onRestart()"); cb("onStart()", "AppLifecycleState.hidden, then inactive"); cb("onResume()", "AppLifecycleState.resumed; your State objects kept their values"); s = "resumed"; break; }
        if (s === "killed") { cb("process starts again", "Android killed the process while it was in the background, so this is a fresh start; only saved data survives"); cb(start[0], start[1]); cb("onStart()"); cb("onResume()", "AppLifecycleState.resumed with fresh state"); s = "resumed"; break; }
        cb("(nothing)", s === "resumed" ? "The app is already in front." : "Launch the app first."); break;
      case "dialog":
        if (s !== "resumed") { cb("(nothing)", "Bring the app to the front first."); break; }
        cb("onPause()", "A system permission dialog covers part of the screen: AppLifecycleState.inactive (still visible)"); s = "paused"; break;
      case "answer":
        if (s !== "paused") { cb("(nothing)", "No dialog is open."); break; }
        cb("onResume()", "AppLifecycleState.resumed"); s = "resumed"; break;
      case "rotate":
        if (s !== "resumed") { cb("(nothing)", "Bring the app to the front first."); break; }
        if (cfgCh) { cb("onConfigurationChanged()", "Flutter's manifest lists orientation and screenSize in android:configChanges, so the activity is NOT recreated. The engine gets the new size, build() runs with the new MediaQuery and state is kept"); }
        else { cb("onPause()"); cb("onStop()"); cb("onDestroy()", "Without configChanges Android destroys the activity on rotation"); cb(start[0], "A new activity and a new engine: counters and text fields start again"); cb("onStart()"); cb("onResume()"); }
        break;
      case "kill":
        if (s !== "stopped") { cb("(nothing)", "Android only kills apps that are in the background. Press Home first."); break; }
        cb("process killed", "No callback runs: onDestroy() is not guaranteed. Save important data when the app pauses."); s = "killed"; break;
    }
    return { s: s, log: L };
  };
  LT.register("lifecycle", function (el) {
    var s = "none", cfgCh = true, log = logBox(), stat = h("div");
    var acts = [["launch", "Tap the app icon"], ["home", "Press Home"], ["return", "Open it from Recents"], ["dialog", "Permission dialog appears"], ["answer", "Answer the dialog"], ["rotate", "Rotate the phone"], ["kill", "Android frees memory"], ["back", "finish() (Back on Android 11 or older)"]];
    function act(a, lab) { var r = M.lifeStep(s, a, { configChanges: cfgCh }); s = r.s; log.add(esc(lab), "hd"); r.log.forEach(function (x) { log.add("<b>" + esc(x[0]) + "</b>" + (x[1] ? "  <span class=\"dim\">" + esc(x[1]) + "</span>" : "")); }); draw(); }
    function draw() { stat.innerHTML = ""; stat.append(LT.stats([["Activity state", { none: "not started", resumed: "resumed (in front)", paused: "paused (partly covered)", stopped: "stopped (in the background)", destroyed: "destroyed", killed: "process killed" }[s]]])); }
    el.append(h("div.lt-acts", acts.map(function (a) { return LT.btn(a[1], function () { act(a[0], a[1]); }); })), h("label", h("input", { type: "checkbox", checked: true, onchange: function () { cfgCh = this.checked; } }), " keep Flutter's android:configChanges in the manifest"), stat, log);
    draw();
  });

  /* ===================== JSON to Dart model ===================== */
  function camel(k) { var s = String(k).replace(/[^A-Za-z0-9_]+/g, "_").replace(/_+([a-zA-Z0-9])/g, function (m, c) { return c.toUpperCase(); }).replace(/^_+|_+$/g, ""); if (/^\d/.test(s)) s = "f" + s; return s || "field"; }
  function pascal(k) { var c = camel(k); return c.charAt(0).toUpperCase() + c.slice(1); }
  function single(n) { return /ies$/.test(n) ? n.slice(0, -3) + "y" : /ses$/.test(n) ? n.slice(0, -2) : /s$/.test(n) ? n.slice(0, -1) : n + "Item"; }
  M.infer = function (v) {
    if (v === null) return { k: "null" };
    if (Array.isArray(v)) { var it = null; v.forEach(function (x) { it = it ? merge(it, M.infer(x)) : M.infer(x); }); return { k: "list", it: it || { k: "none" } }; }
    if (typeof v === "object") { var f = {}; Object.keys(v).forEach(function (k) { f[k] = M.infer(v[k]); }); return { k: "obj", f: f }; }
    if (typeof v === "number") return { k: Number.isInteger(v) ? "int" : "double" };
    if (typeof v === "boolean") return { k: "bool" };
    return { k: "String" };
  };
  function merge(a, b) {
    var nul = a.nul || b.nul;
    if (a.k === "none") return b; if (b.k === "none") return a;
    if (a.k === "null") return Object.assign({}, b, { nul: true }); if (b.k === "null") return Object.assign({}, a, { nul: true });
    var r;
    if (a.k === b.k && a.k === "obj") { var f = {}; Object.keys(a.f).concat(Object.keys(b.f)).forEach(function (k) { if (f[k]) return; f[k] = a.f[k] && b.f[k] ? merge(a.f[k], b.f[k]) : Object.assign({}, a.f[k] || b.f[k], { nul: true }); }); r = { k: "obj", f: f }; }
    else if (a.k === b.k && a.k === "list") r = { k: "list", it: merge(a.it, b.it) };
    else if (a.k === b.k) r = { k: a.k };
    else if ((a.k === "int" || a.k === "double") && (b.k === "int" || b.k === "double")) r = { k: "double" };
    else r = { k: "dynamic" };
    if (nul) r.nul = true; return r;
  }
  M.genDart = function (json, cls, opt) {
    opt = opt || {}; var classes = [], root = M.infer(json), isList = root.k === "list";
    if (isList) root = root.it; if (root.k !== "obj") throw new Error("The JSON must be an object, or a list of objects.");
    function typeOf(t, name) {
      var q = t.nul ? "?" : "";
      if (t.k === "obj") { gen(t, pascal(name)); return pascal(name) + q; }
      if (t.k === "list") return "List<" + (t.it.k === "obj" ? (gen(t.it, pascal(single(name))), pascal(single(name))) : t.it.k === "null" || t.it.k === "none" ? "dynamic" : t.it.k) + ">" + q;
      if (t.k === "null" || t.k === "dynamic") return "dynamic";
      return t.k + q;
    }
    function from(t, name, src) {
      var q = t.nul ? "?" : "";
      if (t.k === "int" || t.k === "String" || t.k === "bool") return src + " as " + t.k + q;
      if (t.k === "double") return opt.asDouble ? src + " as double" + q : "(" + src + " as num" + q + ")" + (q ? "?" : "") + ".toDouble()";
      if (t.k === "obj") { var c = pascal(name), e = c + ".fromJson(" + src + " as Map<String, dynamic>)"; return t.nul ? src + " == null ? null : " + e : e; }
      if (t.k === "list") {
        var it = t.it, inner = it.k === "obj" ? "(e) => " + pascal(single(name)) + ".fromJson(e as Map<String, dynamic>)" : it.k === "double" ? "(e) => (e as num).toDouble()" : it.k === "null" || it.k === "dynamic" || it.k === "none" ? "(e) => e" : "(e) => e as " + it.k;
        var ex = "(" + src + " as List" + q + ")" + (q ? "?" : "") + ".map(" + inner + ").toList()"; return ex;
      }
      return src;
    }
    function to(t, f) { var q = t.nul ? "?" : ""; if (t.k === "obj") return f + q + ".toJson()"; if (t.k === "list" && t.it.k === "obj") return f + q + ".map((e) => e.toJson()).toList()"; return f; }
    function gen(t, name) {
      if (classes.some(function (c) { return c.n === name; })) return;
      var slot = { n: name, s: "" }; classes.push(slot);
      var keys = Object.keys(t.f), lines = ["class " + name + " {"];
      var types = keys.map(function (k) { return typeOf(t.f[k], k); });
      keys.forEach(function (k, i) { lines.push("  final " + types[i] + " " + camel(k) + ";"); });
      lines.push("", "  const " + name + "({" + keys.map(function (k, i) { return (/[?]$|^dynamic$/.test(types[i]) ? "" : "required ") + "this." + camel(k); }).join(", ") + "});", "");
      lines.push("  factory " + name + ".fromJson(Map<String, dynamic> json) {", "    return " + name + "(");
      keys.forEach(function (k) { lines.push("      " + camel(k) + ": " + from(t.f[k], k, "json['" + k + "']") + ","); });
      lines.push("    );", "  }");
      if (opt.toJson !== false) lines.push("", "  Map<String, dynamic> toJson() => {", keys.map(function (k) { return "        '" + k + "': " + to(t.f[k], camel(k)) + ","; }).join("\n"), "      };");
      lines.push("}"); slot.s = lines.join("\n");
    }
    gen(root, cls || "Model");
    var use = isList ? "// the body is a list:\nfinal list = (jsonDecode(response.body) as List)\n    .map((e) => " + (cls || "Model") + ".fromJson(e as Map<String, dynamic>))\n    .toList();" : "final item = " + (cls || "Model") + ".fromJson(jsonDecode(response.body) as Map<String, dynamic>);";
    return { code: classes.map(function (c) { return c.s; }).join("\n\n"), use: use, schema: root };
  };
  function dartType(v) { return v === null || v === undefined ? "Null" : Array.isArray(v) ? "List<dynamic>" : typeof v === "object" ? "_Map<String, dynamic>" : typeof v === "number" ? (Number.isInteger(v) ? "int" : "double") : typeof v === "boolean" ? "bool" : "String"; }
  M.tryParse = function (schema, data, opt, path) { // returns null or error string, like Dart's TypeError
    path = path || "";
    function bad(v, want) { return "type '" + dartType(v) + "' is not a subtype of type '" + want + "' in type cast" + (path ? "  (at " + path + ")" : ""); }
    if (schema.k === "obj") {
      if (data === null || typeof data !== "object" || Array.isArray(data)) return bad(data, "Map<String, dynamic>");
      for (var k in schema.f) { var t = schema.f[k], v = data[k], p = (path ? path + "." : "") + k, r;
        if (v == null) { if (t.nul || t.k === "null" || t.k === "dynamic") continue; return "type 'Null' is not a subtype of type '" + (t.k === "double" ? (opt.asDouble ? "double" : "num") : t.k === "obj" ? "Map<String, dynamic>" : t.k === "list" ? "List<dynamic>" : t.k) + "' in type cast  (at " + p + ")"; }
        r = M.tryParse(t, v, opt, p); if (r) return r; }
      return null;
    }
    if (schema.k === "list") { if (!Array.isArray(data)) return bad(data, "List<dynamic>"); for (var i = 0; i < data.length; i++) { if (data[i] == null && (schema.it.nul || schema.it.k === "null" || schema.it.k === "dynamic")) continue; var e = M.tryParse(schema.it, data[i], opt, path + "[" + i + "]"); if (e) return e; } return null; }
    if (schema.k === "double") { if (typeof data !== "number") return bad(data, opt.asDouble ? "double" : "num"); if (opt.asDouble && Number.isInteger(data)) return bad(data, "double"); return null; }
    if (schema.k === "int" || schema.k === "String" || schema.k === "bool") return dartType(data) === schema.k ? null : bad(data, schema.k);
    return null;
  };
  LT.register("json-dart", function (el, cfg) {
    var src = ta(cfg.json || "{\"id\": 1, \"name\": \"Argentina\"}", 9, function () { clearTimeout(tm); tm = setTimeout(gen, 300); }), cls = LT.input(cfg.cls || "Model", { on: function () { gen(); }, label: "Class name" }), tm = null;
    var test = ta(cfg.test || "", 5), out = code(""), use = code(""), err = LT.err(), res = h("div"), opt = { asDouble: false }, last = null;
    var cb = h("label", h("input", { type: "checkbox", onchange: function () { opt.asDouble = this.checked; gen(); } }), " read decimals with  as double  (a common mistake)");
    function gen() {
      err.textContent = ""; res.innerHTML = "";
      try { var j = JSON.parse(src.value); last = M.genDart(j, cls.value.trim() || "Model", opt); out.textContent = last.code; use.textContent = last.use; }
      catch (e) { err.textContent = /JSON/.test(e.message) || e instanceof SyntaxError ? "That is not valid JSON: " + e.message : e.message; last = null; }
    }
    function run() {
      res.innerHTML = ""; if (!last) return;
      var d; try { d = JSON.parse(test.value); } catch (e) { res.append(h("p.lt-errmsg", "FormatException: the response is not valid JSON (" + e.message + ").")); return; }
      var list = Array.isArray(d) ? d : [d], bad = null;
      for (var i = 0; i < list.length && !bad; i++) bad = M.tryParse(last.schema, list[i], opt, Array.isArray(d) ? "[" + i + "]" : "");
      res.append(bad ? h("p.lt-errmsg", "TypeError: " + bad) : LT.note("<span class=\"lt-good\">fromJson worked for " + list.length + " object" + (list.length === 1 ? "" : "s") + ".</span>"));
    }
    el.append(LT.field("Sample JSON from the API", src), LT.row(LT.field("Class name", cls), cb), err, h("b", "Generated model"), out, use,
      h("b", "Now feed it another response"), LT.field("Another response (JSON)", test), h("div.lt-acts", LT.btn("Run fromJson", run, "primary")), res);
    gen();
  });

  /* ===================== FutureBuilder simulator ===================== */
  LT.register("future-builder", function (el, cfg) {
    var o = { where: "initState", net: "ok", check: true }, reqs = 0, snap = null, timers = [], log = logBox(), phone = h("div.md-phone"), dart = code(""), stat = h("div"), items = cfg.items || ["Fjallraven Backpack  $109.95", "Mens Casual T-Shirt  $22.30", "Mens Cotton Jacket  $55.99"];
    var NET = [["ok", "200 OK, three products"], ["slow", "200 OK after 3 seconds"], ["404", "404 Not Found"], ["offline", "No internet"], ["html", "200, but the body is an HTML page"]];
    function sel(opts, v, fn, l) { return LT.select(opts, v, function () { fn(this.value); }, l); }
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function outcome() {
      if (o.net === "offline") return { err: "ClientException with SocketException: Failed host lookup: 'fakestoreapi.com'" };
      if (o.net === "404") return o.check ? { err: "Exception: Failed to load products (status 404)" } : { err: "FormatException: Unexpected character (at character 1)" };
      if (o.net === "html") return { err: "FormatException: Unexpected character (at character 1)  <!DOCTYPE html>..." };
      return { data: items };
    }
    function builder(why) {
      reqsShow(); log.add("builder() runs" + (why ? " (" + why + ")" : "") + ": connectionState " + snap.state + ", hasData " + !!snap.data + ", hasError " + !!snap.err, snap.err ? "bad" : snap.state === "done" ? "ok" : "dim");
      phone.innerHTML = ""; phone.append(h("div.md-bar", "Products"));
      if (snap.state === "waiting") phone.append(h("div", { style: { textAlign: "center", padding: "2rem 0" } }, "◌ CircularProgressIndicator"));
      else if (snap.err) phone.append(h("p.lt-badc", cfg.friendly === false ? "Error: " + snap.err : "Could not load products. Check your connection and try again."), h("small.lt-note", "(snapshot.error: " + snap.err + ")"));
      else phone.append(h("div", snap.data.map(function (t) { return h("div", { style: { borderBottom: "1px solid var(--line)", padding: "4px" } }, t); })));
    }
    function reqsShow() { stat.innerHTML = ""; stat.append(LT.stats([["HTTP requests sent", reqs]])); }
    function start(why) {
      reqs++; var keep = snap && snap.data; snap = { state: "waiting", data: keep || null, err: null };
      log.add("fetchProducts() is called: request " + reqs + " goes out" + (why ? " (" + why + ")" : ""), "hd");
      builder(keep ? "the new Future starts in waiting again, so the spinner comes back" : "");
      var oc = outcome(), ms = o.net === "slow" ? 3000 : 900;
      timers.push(setTimeout(function () { snap = { state: "done", data: oc.data || null, err: oc.err || null }; builder("the Future finished"); }, ms));
    }
    function draw() {
      dart.textContent = (o.where === "initState" ? "late Future<List<Product>> _future;\n\n@override\nvoid initState() {\n  super.initState();\n  _future = fetchProducts(); // once\n}\n\n" : "") +
        "Widget build(BuildContext context) {\n  return FutureBuilder<List<Product>>(\n    future: " + (o.where === "initState" ? "_future" : "fetchProducts(), // a new request on EVERY build") + ",\n    builder: (context, snapshot) {\n      if (snapshot.connectionState == ConnectionState.waiting) {\n        return const Center(child: CircularProgressIndicator());\n      }\n      if (snapshot.hasError) {\n        return const Text('Could not load products. Check your connection and try again.');\n      }\n      final products = snapshot.data!;\n      return ListView(children: [for (final p in products) ListTile(title: Text(p.title))]);\n    },\n  );\n}\n\nFuture<List<Product>> fetchProducts() async {\n  final res = await http.get(Uri.parse('https://fakestoreapi.com/products'));\n" + (o.check ? "  if (res.statusCode != 200) {\n    throw Exception('Failed to load products (status ${res.statusCode})');\n  }\n" : "  // no status check: an error page is decoded as if it were the list\n") + "  final data = jsonDecode(res.body) as List;\n  return data.map((e) => Product.fromJson(e)).toList();\n}";
    }
    el.append(LT.row(LT.field("Where the Future is made", sel([["initState", "in initState() (once)"], ["build", "inside build()"]], o.where, function (v) { o.where = v; draw(); }, "Where")), LT.field("Server answer", sel(NET, o.net, function (v) { o.net = v; }, "Server answer")),
      h("label", h("input", { type: "checkbox", checked: true, onchange: function () { o.check = this.checked; draw(); } }), " check statusCode")),
      h("div.lt-acts", LT.btn("Open the screen", function () { clear(); reqs = 0; snap = null; log.clear(); start("initState"); }, "primary"),
        LT.btn("Parent calls setState()", function () { if (!snap) { log.add("Open the screen first.", "dim"); return; } if (o.where === "build") { clear(); start("build() ran again and made a new Future"); } else builder("parent rebuilt; same Future, no new request"); }),
        LT.btn("Pull to refresh (retry)", function () { if (!snap) return; clear(); start("retry: a new Future is stored with setState()"); })),
      stat, h("div.lt-split", phone, log), dart);
    draw(); reqsShow();
  });

  /* ===================== sqflite on a real SQLite engine (sql.js) ===================== */
  var sqlP = null;
  function sqlEngine() {
    sqlP = sqlP || (window.initSqlJs ? Promise.resolve() : LT.script("vendor/sqljs/sql-wasm.js")).then(function () { return window.initSqlJs({ locateFile: function (f) { return LT.base + "../vendor/sqljs/" + f; } }); });
    return sqlP;
  }
  M.dartRows = function (rows) { return "[" + rows.map(function (r) { return "{" + Object.keys(r).map(function (k) { return k + ": " + (r[k] === null ? "null" : r[k]); }).join(", ") + "}"; }).join(", ") + "]"; };
  LT.register("sqlite", function (el, cfg) {
    var SQL = null, db = null, ver = 1, log = logBox(), table = h("div"), err = LT.err(), wait = h("p.lt-loading", "Loading the SQLite engine...");
    var nI = LT.input("Lionel Messi", { label: "name", mono: false }), tI = LT.input("Argentina", { label: "team", mono: false }), gI = LT.input(7, { type: "number", label: "goals" }), idI = LT.input(1, { type: "number", label: "id" });
    var SCHEMA1 = "CREATE TABLE players(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, team TEXT, goals INTEGER)";
    function fresh(v) { if (db) db.close(); db = new SQL.Database(); ver = v || 1; db.run(v === 2 ? SCHEMA1.replace("goals INTEGER)", "goals INTEGER, assists INTEGER DEFAULT 0)") : SCHEMA1); }
    function rows(sql, args) { var st = db.prepare(sql), out = []; st.bind(args || []); while (st.step()) out.push(st.getAsObject()); st.free(); return out; }
    function show() { table.innerHTML = ""; var r = rows("SELECT * FROM players"); table.append(r.length ? LT.table(Object.keys(r[0]), r.map(function (x) { return Object.keys(x).map(function (k) { return esc(x[k] === null ? "NULL" : x[k]); }); }), { caption: "players (schema version " + ver + ")" }) : LT.note("The players table is empty.")); }
    function call(dart, sql, args, fn) {
      if (!db) return; err.textContent = "";
      log.add(esc(dart), "hd"); log.add("SQL: " + esc(sql) + (args && args.length ? "   args: " + esc(JSON.stringify(args)) : ""), "dim");
      try { var r = fn(); log.add(esc(r), "ok"); } catch (e) { log.add("DatabaseException(" + esc(e.message) + ")", "bad"); }
      show();
    }
    function ins(n, t, g) { var a = [n, t, g]; call("await insertPlayer(db, '" + n + "', '" + t + "', " + g + ");", "INSERT INTO players (name, team, goals) VALUES (?, ?, ?)", a, function () { db.run("INSERT INTO players (name, team, goals) VALUES (?, ?, ?)", a); return "returns the new id: " + rows("SELECT last_insert_rowid() AS id")[0].id; }); }
    var acts = h("div.lt-acts",
      LT.btn("insertPlayer", function () { ins(nI.value, tI.value, +gI.value || 0); }, "primary"),
      LT.btn("getPlayers", function () { call("debugPrint('${await getPlayers(db)}');", "SELECT * FROM players", [], function () { return M.dartRows(rows("SELECT * FROM players")); }); }),
      LT.btn("by team (where: 'team = ?')", function () { var a = [tI.value]; call("await db.query('players', where: 'team = ?', whereArgs: ['" + tI.value + "']);", "SELECT * FROM players WHERE team = ?", a, function () { return M.dartRows(rows("SELECT * FROM players WHERE team = ?", a)); }); }),
      LT.btn("updateGoals(id, goals)", function () { var a = [+gI.value || 0, +idI.value || 0]; call("await updateGoals(db, " + a[1] + ", " + a[0] + ");", "UPDATE players SET goals = ? WHERE id = ?", a, function () { db.run("UPDATE players SET goals = ? WHERE id = ?", a); return "returns " + db.getRowsModified() + " (rows changed)"; }); }),
      LT.btn("deletePlayer(id)", function () { var a = [+idI.value || 0]; call("await deletePlayer(db, " + a[0] + ");", "DELETE FROM players WHERE id = ?", a, function () { db.run("DELETE FROM players WHERE id = ?", a); return "returns " + db.getRowsModified() + " (rows deleted)"; }); }));
    var risky = h("div.lt-acts",
      LT.btn("Search team the unsafe way", function () { var t = tI.value, sql = "SELECT * FROM players WHERE team = '" + t + "'"; call("db.rawQuery(\"SELECT * FROM players WHERE team = '$team'\");  // string pasted into SQL", sql, [], function () { return M.dartRows(rows(sql)); }); }),
      LT.btn("Type a trick team name", function () { tI.value = "x' OR '1'='1"; log.add("Team box now holds:  x' OR '1'='1 . Try both searches.", "dim"); }));
    var vers = h("div.lt-acts",
      LT.btn("App update: version 2 without onUpgrade", function () { if (!db) return; log.add("openDatabase(version: 2) on a phone with a version " + ver + " file, no onUpgrade", "hd"); if (ver < 2) { ver = 2; log.add("onCreate does not run (the file exists). Nothing adds the new column.", "bad"); } else log.add("The file is already version 2.", "dim"); show(); }),
      LT.btn("App update: version 2 with onUpgrade", function () { if (!db) return; log.add("openDatabase(version: 2, onUpgrade: ...)", "hd"); if (ver < 2 || !hasCol()) { try { if (!hasCol()) db.run("ALTER TABLE players ADD COLUMN assists INTEGER DEFAULT 0"); log.add("onUpgrade(db, 1, 2): ALTER TABLE players ADD COLUMN assists INTEGER DEFAULT 0. Existing rows keep their data and get 0.", "ok"); } catch (e) { log.add(esc(e.message), "bad"); } ver = 2; } else log.add("Already up to date: onUpgrade is not called.", "dim"); show(); }),
      LT.btn("Read the assists column", function () { call("await db.query('players', columns: ['name', 'assists']);", "SELECT name, assists FROM players", [], function () { return M.dartRows(rows("SELECT name, assists FROM players")); }); }),
      LT.btn("Uninstall and install again", function () { if (!SQL) return; fresh(2); log.add("A brand-new file: onCreate runs with the newest schema (version 2). All old rows are gone.", "hd"); show(); }));
    function hasCol() { return rows("PRAGMA table_info(players)").some(function (c) { return c.name === "assists"; }); }
    function seed() { if (!db) return; [["Lionel Messi", "Argentina", 7], ["Kylian Mbappe", "France", 8], ["Julian Alvarez", "Argentina", 4], ["Olivier Giroud", "France", 4], ["Bukayo Saka", "England", 3], ["Cody Gakpo", "Netherlands", 3]].forEach(function (p) { db.run("INSERT INTO players (name, team, goals) VALUES (?, ?, ?)", p); }); log.add("Six players added.", "dim"); show(); }
    el.append(wait, LT.row(LT.field("name", nI), LT.field("team", tI), LT.field("goals", gI), LT.field("id", idI)), acts, table,
      h("div.lt-acts", LT.btn("Add six sample players", seed), LT.btn("Empty the table", function () { if (!db) return; db.run("DELETE FROM players"); log.add("await db.delete('players');  (AUTOINCREMENT will not reuse old ids)", "dim"); show(); })),
      h("details", h("summary", "Why whereArgs matter"), risky), h("details", h("summary", "Schema versions and onUpgrade"), vers), err, log);
    sqlEngine().then(function (S) { SQL = S; fresh(1); wait.remove(); log.add("openDatabase('worldcup.db', version: 1, onCreate: ...) → " + esc(SCHEMA1), "dim"); show(); }).catch(function (e) { wait.remove(); err.textContent = "The SQLite engine could not load here (" + (e && e.message || e) + "). The rest of the page still works."; });
  });

  /* ===================== ARB / ICU messages ===================== */
  M.plural = function (loc, n) {
    var l = String(loc).split(/[-_]/)[0], i = Number.isInteger(n);
    if (l === "ar") { if (n === 0) return "zero"; if (n === 1) return "one"; if (n === 2) return "two"; var m = n % 100; if (i && m >= 3 && m <= 10) return "few"; if (i && m >= 11 && m <= 99) return "many"; return "other"; }
    return i && n === 1 ? "one" : "other";
  };
  function icuParse(s) { // -> list of parts: string | {arg} | {arg, type, opts:{key: parts}}
    var i = 0;
    function parts(stop) {
      var out = [], buf = "";
      while (i < s.length) {
        var c = s[i];
        if (c === "}" && stop) { i++; if (buf) out.push(buf); return out; }
        if (c === "{") { if (buf) out.push(buf); buf = ""; i++; out.push(arg()); continue; }
        buf += c; i++;
      }
      if (stop) throw new Error("A { is not closed.");
      if (buf) out.push(buf); return out;
    }
    function arg() {
      var j = s.indexOf("}", i), k = s.indexOf(",", i);
      if (j < 0) throw new Error("A { is not closed.");
      if (k < 0 || k > j) { var name = s.slice(i, j).trim(); i = j + 1; return { arg: name }; }
      var nm = s.slice(i, k).trim(); i = k + 1; var k2 = s.indexOf(",", i); if (k2 < 0) throw new Error("Expected  {" + nm + ", plural, ...}  or  {" + nm + ", select, ...}.");
      var type = s.slice(i, k2).trim(); i = k2 + 1; var opts = {};
      if (type !== "plural" && type !== "select") throw new Error("Unknown message type \"" + type + "\". Use plural or select.");
      while (i < s.length) {
        while (/\s/.test(s[i])) i++;
        if (s[i] === "}") { i++; return { arg: nm, type: type, opts: opts }; }
        var m = /^(=?[\w-]+)\s*\{/.exec(s.slice(i)); if (!m) throw new Error("Expected a branch like  other{...}  in the " + type + " for " + nm + ".");
        i += m[0].length; opts[m[1]] = parts(true);
      }
      throw new Error("The " + type + " for " + nm + " is not closed.");
    }
    return parts(false);
  }
  M.icu = function (msg, vals, loc) { // -> {text, notes[]}
    var notes = [], p = icuParse(msg);
    function run(list, num) {
      return list.map(function (x) {
        if (typeof x === "string") return num == null ? x : x.replace(/#/g, String(num));
        var v = vals[x.arg];
        if (!x.type) return v == null ? "{" + x.arg + "}" : String(v);
        if (!x.opts.other) throw new Error("The " + x.type + " for " + x.arg + " has no other{...} branch. gen-l10n requires one.");
        if (x.type === "select") { var key = x.opts[v] ? v : "other"; notes.push(x.arg + " = \"" + v + "\": select branch " + key + (key === "other" && v !== "other" ? " (no branch named " + v + ")" : "")); return run(x.opts[key]); }
        var n = Number(v); if (isNaN(n)) n = 0;
        if (x.opts["=" + n]) { notes.push(x.arg + " = " + n + ": exact match =" + n + " wins over the plural category"); return run(x.opts["=" + n], n); }
        var cat = M.plural(loc, n), use = x.opts[cat] ? cat : "other";
        notes.push(x.arg + " = " + n + ": the " + loc + " plural rules give \"" + cat + "\"" + (use !== cat ? ", but there is no " + cat + "{} branch, so other{} is used" : ""));
        return run(x.opts[use], n);
      }).join("");
    }
    return { text: run(p), notes: notes };
  };
  M.icuArgs = function (msg) { var out = {}; (function walk(list) { list.forEach(function (x) { if (typeof x === "string") return; if (x.type || !out[x.arg]) out[x.arg] = x.type || "text"; if (x.opts) Object.keys(x.opts).forEach(function (k) { walk(x.opts[k]); }); }); })(icuParse(msg)); return out; };
  LT.register("icu", function (el, cfg) {
    var files = cfg.arb || { en: { appTitle: "World Cup 2026" } }, locs = Object.keys(files), boxes = {}, vals = {}, keyS = h("div"), inputs = h("div"), out = h("div"), err = LT.err(), key = cfg.key;
    locs.forEach(function (l) { boxes[l] = ta(JSON.stringify(Object.assign({ "@@locale": l }, files[l]), null, 2), 8, function () { clearTimeout(tm); tm = setTimeout(draw, 300); }); if (l !== "en") boxes[l].dir = "auto"; });
    var tm = null;
    function parsed() { var o = {}; locs.forEach(function (l) { o[l] = JSON.parse(boxes[l].value); }); return o; }
    function draw() {
      err.textContent = ""; out.innerHTML = ""; var A;
      try { A = parsed(); } catch (e) { err.textContent = "One of the ARB files is not valid JSON: " + e.message; return; }
      var tpl = A[locs[0]], keys = Object.keys(tpl).filter(function (k) { return k.charAt(0) !== "@"; });
      if (!key || keys.indexOf(key) < 0) key = keys[0];
      keyS.innerHTML = ""; keyS.append(LT.field("Message key", LT.select(keys, key, function () { key = this.value; draw(); }, "Message key")));
      var args = {}; try { args = M.icuArgs(tpl[key] || ""); } catch (e) { err.textContent = locs[0] + ": " + e.message; }
      inputs.innerHTML = "";
      Object.keys(args).forEach(function (a) {
        if (vals[a] == null) vals[a] = args[a] === "plural" ? 3 : args[a] === "select" ? "home" : "Ali";
        inputs.append(LT.field(a + " (" + args[a] + ")", LT.input(vals[a], { type: args[a] === "plural" ? "number" : "text", on: function () { vals[a] = args[a] === "plural" ? +this.value : this.value; draw(); }, label: a })));
      });
      if (args && Object.keys(args).length) inputs.append(h("div.lt-acts", [0, 1, 2, 5, 11, 100].map(function (n) { var pa = Object.keys(args).filter(function (a) { return args[a] === "plural"; })[0]; return pa ? LT.btn(pa + " = " + n, function () { vals[pa] = n; draw(); }) : null; })));
      var rows = locs.map(function (l) {
        var m = A[l][key];
        if (m == null) return [l, "<span class=\"lt-badc\">missing</span>: gen-l10n lists it as untranslated and the app shows the " + locs[0] + " text", ""];
        try { var r = M.icu(m, vals, l); return [l, "<b dir=\"auto\">" + esc(r.text) + "</b>", esc(r.notes.join("; "))]; } catch (e) { return [l, "<span class=\"lt-badc\">" + esc(e.message) + "</span>", ""]; }
      });
      out.append(LT.table(["Locale", "AppLocalizations.of(context)!." + esc(key), "Why"], rows));
      var miss = []; locs.slice(1).forEach(function (l) { keys.forEach(function (k) { if (A[l][k] == null) miss.push(l + ": " + k); }); });
      if (miss.length) out.append(LT.note("Untranslated: " + esc(miss.join(", "))));
    }
    el.append(keyS, inputs, err, out, h("div.md-cols", locs.map(function (l) { return h("div", h("b", "lib/l10n/app_" + l + ".arb"), boxes[l]); })));
    draw();
  });

  /* ===================== dates and money by locale ===================== */
  LT.register("locale-format", function (el, cfg) {
    var locs = cfg.locales || ["en-US", "ur-PK", "ar-EG"], dI = LT.input(cfg.date || "2026-06-15T18:00", { type: "datetime-local", label: "Match date and time" }), aI = LT.input(cfg.amount || 1500, { type: "number", label: "Ticket price" }), out = h("div");
    var cur = LT.select(["USD", "PKR", "SAR", "EUR"], cfg.currency || "USD", draw, "Currency");
    function f(loc, opt, v) { try { return v instanceof Date ? new Intl.DateTimeFormat(loc, opt).format(v) : new Intl.NumberFormat(loc, opt).format(v); } catch (e) { return "(not supported here)"; } }
    function draw() {
      out.innerHTML = ""; var d = new Date(dI.value), a = +aI.value;
      if (isNaN(d.getTime())) { out.append(h("p.lt-errmsg", "Pick a date and time.")); return; }
      var c = cur.value, dec = c === "PKR" ? 0 : 2;
      out.append(LT.table(["Dart (intl)", locs[0], locs[1], locs[2] || ""], [
        ["DateFormat.yMMMMd()", f(locs[0], { year: "numeric", month: "long", day: "numeric" }, d), f(locs[1], { year: "numeric", month: "long", day: "numeric" }, d), locs[2] ? f(locs[2], { year: "numeric", month: "long", day: "numeric" }, d) : ""],
        ["DateFormat.yMMMMEEEEd()", f(locs[0], { weekday: "long", year: "numeric", month: "long", day: "numeric" }, d), f(locs[1], { weekday: "long", year: "numeric", month: "long", day: "numeric" }, d), locs[2] ? f(locs[2], { weekday: "long", year: "numeric", month: "long", day: "numeric" }, d) : ""],
        ["DateFormat.jm()", f(locs[0], { hour: "numeric", minute: "2-digit" }, d), f(locs[1], { hour: "numeric", minute: "2-digit" }, d), locs[2] ? f(locs[2], { hour: "numeric", minute: "2-digit" }, d) : ""],
        ["NumberFormat.currency(name: '" + c + "')", f(locs[0], { style: "currency", currency: c, minimumFractionDigits: dec, maximumFractionDigits: dec }, a), f(locs[1], { style: "currency", currency: c, minimumFractionDigits: dec, maximumFractionDigits: dec }, a), locs[2] ? f(locs[2], { style: "currency", currency: c, minimumFractionDigits: dec, maximumFractionDigits: dec }, a) : ""],
        ["NumberFormat.decimalPattern()", f(locs[0], {}, 1234567.5), f(locs[1], {}, 1234567.5), locs[2] ? f(locs[2], {}, 1234567.5) : ""]
      ].map(function (r) { return r.map(function (x, i) { return i ? "<span dir=\"auto\">" + esc(x) + "</span>" : "<code>" + esc(x) + "</code>"; }); })));
      out.append(LT.note("These come from your browser's own locale data, which follows the same Unicode CLDR tables as Dart's intl package. Small differences (spaces, digits, the currency sign) can appear between versions. The same DateTime and number are used every time; only the locale changes."));
    }
    dI.addEventListener("input", draw); aI.addEventListener("input", draw);
    el.append(LT.row(LT.field("Match date and time", dI), LT.field("Price", aI), LT.field("Currency", cur)), out);
    draw();
  });

  /* ===================== flutter test runner for calculatePoints ===================== */
  M.IMPLS = {
    right: { name: "Correct: 3 * wins + draws, negatives throw", f: function (w, d) { if (w < 0 || d < 0) throw "ArgumentError"; return 3 * w + d; }, src: "if (wins < 0 || draws < 0) throw ArgumentError('...');\nreturn 3 * wins + draws;" },
    nodraw: { name: "Bug: forgets draws", f: function (w, d) { if (w < 0 || d < 0) throw "ArgumentError"; return 3 * w; }, src: "if (wins < 0 || draws < 0) throw ArgumentError('...');\nreturn 3 * wins;" },
    three: { name: "Bug: draws count 3", f: function (w, d) { if (w < 0 || d < 0) throw "ArgumentError"; return 3 * w + 3 * d; }, src: "if (wins < 0 || draws < 0) throw ArgumentError('...');\nreturn 3 * wins + 3 * draws;" },
    two: { name: "Bug: wins count 2", f: function (w, d) { if (w < 0 || d < 0) throw "ArgumentError"; return 2 * w + d; }, src: "if (wins < 0 || draws < 0) throw ArgumentError('...');\nreturn 2 * wins + draws;" },
    nocheck: { name: "Bug: no check for negatives", f: function (w, d) { return 3 * w + d; }, src: "return 3 * wins + draws;" },
    swap: { name: "Bug: arguments swapped", f: function (w, d) { if (w < 0 || d < 0) throw "ArgumentError"; return 3 * d + w; }, src: "if (wins < 0 || draws < 0) throw ArgumentError('...');\nreturn 3 * draws + wins;" }
  };
  M.parseTests = function (txt) {
    var out = [];
    txt.split("\n").forEach(function (ln, i) {
      var s = ln.trim(); if (!s || /^\/\//.test(s)) return;
      var m = /^expect\(\s*calculatePoints\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)\s*,\s*(-?\d+)\s*\)\s*;?$/.exec(s), t = /^expect\(\s*\(\)\s*=>\s*calculatePoints\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)\s*,\s*throwsArgumentError\s*\)\s*;?$/.exec(s);
      if (m) out.push({ w: +m[1], d: +m[2], want: +m[3], line: s });
      else if (t) out.push({ w: +t[1], d: +t[2], thr: true, line: s });
      else out.push({ bad: true, line: s, n: i + 1 });
    });
    return out;
  };
  M.runTests = function (tests, impl) {
    var f = M.IMPLS[impl].f;
    return tests.map(function (t) {
      if (t.bad) return { ok: false, msg: "Compile error: this checker understands  expect(calculatePoints(a, b), n);  and  expect(() => calculatePoints(a, b), throwsArgumentError);" };
      var got, thrown = false; try { got = f(t.w, t.d); } catch (e) { thrown = true; }
      if (t.thr) return thrown ? { ok: true } : { ok: false, msg: "Expected: throws <Instance of 'ArgumentError'>\n  Actual: <" + got + ">\n   Which: returned <" + got + ">" };
      if (thrown) return { ok: false, msg: "ArgumentError: wins and draws cannot be negative" };
      return got === t.want ? { ok: true } : { ok: false, msg: "Expected: <" + t.want + ">\n  Actual: <" + got + ">" };
    });
  };
  LT.register("expect-runner", function (el, cfg) {
    var box = ta(cfg.tests || "expect(calculatePoints(0, 0), 0);\nexpect(calculatePoints(3, 0), 9);", 7), impl = "right", out = code(""), score = h("div"), src = code("");
    var iS = LT.select(Object.keys(M.IMPLS).map(function (k) { return [k, M.IMPLS[k].name]; }), impl, function () { impl = this.value; src.textContent = "int calculatePoints(int wins, int draws) {\n  " + M.IMPLS[impl].src.replace(/\n/g, "\n  ") + "\n}"; run(); }, "Version of calculatePoints");
    function run() {
      var T = M.parseTests(box.value), R = M.runTests(T, impl), pass = 0, fail = 0, lines = ["$ flutter test test/points_test.dart"];
      R.forEach(function (r, i) { if (r.ok) pass++; else { fail++; lines.push("00:01 +" + pass + " -" + fail + ": calculatePoints test " + (i + 1) + " [E]", "  " + T[i].line, "  " + r.msg.replace(/\n/g, "\n  ")); } });
      lines.push(T.length ? "00:01 +" + pass + (fail ? " -" + fail + ": Some tests failed." : ": All tests passed!") : "No tests ran.");
      out.textContent = lines.join("\n");
    }
    function mutants() {
      var T = M.parseTests(box.value); score.innerHTML = "";
      var ks = Object.keys(M.IMPLS).filter(function (k) { return k !== "right"; });
      var rows = ks.map(function (k) { var R = M.runTests(T, k), caught = R.some(function (r) { return !r.ok; }); return [M.IMPLS[k].name, caught ? "<span class=\"lt-good\">caught</span>" : "<span class=\"lt-badc\">missed</span>"]; });
      var okRight = M.runTests(T, "right").every(function (r) { return r.ok; });
      score.append(LT.table(["Buggy version", "Your tests"], rows), LT.note((okRight ? "" : "<span class=\"lt-badc\">Some of your tests fail on the correct function, so fix those first.</span> ") + "Your tests catch " + rows.filter(function (r) { return /caught/.test(r[1]); }).length + " of " + rows.length + " bugs. Add a test for each one that is missed."));
    }
    el.append(LT.field("test/points_test.dart (one expect per line)", box), LT.field("Function under test", iS), src, h("div.lt-acts", LT.btn("flutter test", run, "primary"), LT.btn("Try every buggy version", mutants)), out, score);
    iS.dispatchEvent(new Event("change"));
  });

})();
