/* sqladmin.js: database administration tools: triggers and audit tables, backup and restore planning, fragmentation,
   two-phase commit, users and privileges, sequences and indexes. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("sqladmin", [
    ".lt-at{border-collapse:collapse;font-size:.8rem;margin:.25rem 0}",
    ".lt-at caption{text-align:left;font-weight:700;font-size:.78rem;color:var(--paper-dim);padding-bottom:.2rem}",
    ".lt-at th,.lt-at td{border:1px solid var(--line);padding:.2rem .45rem;font-family:var(--mono);text-align:left}",
    ".lt-at th{background:var(--code-bg);font-family:var(--sans);font-size:.74rem}",
    ".lt-at tr.new td{background:color-mix(in srgb,var(--teal) 26%,transparent)}",
    ".lt-at tr.bad td{background:color-mix(in srgb,var(--rose) 20%,transparent)}",
    ".lt-at tr.use td{background:color-mix(in srgb,var(--accent) 24%,transparent)}",
    ".lt-at td.nul{color:var(--paper-dim);font-style:italic}",
    ".lt-amsg{font-family:var(--mono);font-size:.8rem;white-space:pre-wrap;border-left:4px solid var(--teal);background:var(--code-bg);padding:.4rem .6rem;margin:.4rem 0;border-radius:0 6px 6px 0}",
    ".lt-amsg.bad{border-left-color:var(--rose)}",
    ".lt-steps{margin:.3rem 0;padding-left:1.2rem;font-size:.88rem}",
    ".lt-steps li{margin:.15rem 0}",
    ".lt-tl{width:100%;height:auto}",
    ".lt-tl line{stroke:var(--paper-dim);stroke-width:1.5}",
    ".lt-tl rect.lost{fill:color-mix(in srgb,var(--rose) 35%,transparent)}",
    ".lt-tl rect.ok{fill:color-mix(in srgb,var(--teal) 25%,transparent)}",
    ".lt-tl g.bk rect{stroke:var(--paper);stroke-width:1;cursor:pointer}",
    ".lt-tl g.full rect{fill:var(--accent)} .lt-tl g.diff rect{fill:var(--violet)} .lt-tl g.log rect{fill:var(--teal)} .lt-tl g.copy rect{fill:var(--paper-dim)}",
    ".lt-tl g.used rect{stroke:var(--paper);stroke-width:3}",
    ".lt-tl g.dmg rect{fill:var(--rose);opacity:.6}",
    ".lt-tl text{font-family:var(--sans);font-size:11px;fill:var(--paper)}",
    ".lt-tl text.b{font-weight:700;font-size:10px;fill:var(--ink,#111)}",
    ".lt-tl path.mk{fill:var(--rose)}",
    ".lt-sites{display:flex;flex-wrap:wrap;gap:.6rem}",
    ".lt-site{border:1px solid var(--line);border-radius:10px;padding:.45rem .6rem;min-width:140px;flex:1}",
    ".lt-site h5{margin:0 0 .3rem;font-size:.9rem}",
    ".lt-site.on{border-color:var(--accent)} .lt-site.down{border-color:var(--rose);opacity:.7}",
    ".lt-site ul{margin:0;padding-left:1rem;font-family:var(--mono);font-size:.76rem}",
    ".lt-2pc{width:100%;height:auto;max-height:300px}",
    ".lt-2pc rect{fill:var(--code-bg);stroke:var(--line);stroke-width:2}",
    ".lt-2pc rect.ok{stroke:var(--teal)} .lt-2pc rect.no{stroke:var(--rose)} .lt-2pc rect.wait{stroke:var(--accent)}",
    ".lt-2pc text{font-family:var(--sans);font-size:12px;fill:var(--paper)}",
    ".lt-2pc line{stroke:var(--accent);stroke-width:2}",
    ".lt-2pc line.back{stroke:var(--teal)} .lt-2pc line.lost{stroke:var(--rose);stroke-dasharray:5 4}",
    ".lt-seq{font-family:var(--mono);font-size:1.6rem;font-weight:700;margin:.3rem 0}"
  ].join("\n"));

  function atable(cols, rows, o) {
    o = o || {};
    var t = h("table.lt-at");
    if (o.caption) t.appendChild(h("caption", { html: o.caption }));
    t.appendChild(h("thead", h("tr", cols.map(function (c) { return h("th", { html: c }); }))));
    var b = h("tbody");
    rows.forEach(function (r, i) {
      var tr = h("tr" + (o.cls && o.cls[i] ? "." + o.cls[i] : ""));
      r.forEach(function (v) { tr.appendChild(h("td" + (v === null || v === undefined ? ".nul" : ""), { html: v === null || v === undefined ? "NULL" : o.raw ? String(v) : esc(String(v)) })); });
      b.appendChild(tr);
    });
    if (!rows.length) b.appendChild(h("tr", h("td", { colspan: cols.length, html: "<i>(no rows)</i>" })));
    t.appendChild(b);
    return h("div.lt-tw", t);
  }
  function msg(box, text, bad) { box.innerHTML = ""; box.appendChild(h("div.lt-amsg" + (bad ? ".bad" : ""), text)); }

  /* ---------- triggers and an audit table ---------- */
  LT.register("trigger-sim", function (el, cfg) {
    var start = cfg.rows || [[1, "Anees", 1000], [2, "Rick", 1200], [3, "John", 1100], [4, "Stephen", 1300], [5, "Maria", 1400]];
    var emp, audit, next, clock, en = { ins: true, upd: true, del: true, iod: !!cfg.insteadOf }, setBased = false;
    var out = h("div"), steps = h("ol.lt-steps"), pseudo = h("div"), tables = h("div");
    var LIMIT = cfg.limit || 1200;
    function reset() { emp = start.map(function (r) { return r.slice(); }); audit = []; next = 1 + Math.max.apply(null, emp.map(function (r) { return r[0]; })); clock = 0; draw([], []); steps.innerHTML = ""; pseudo.innerHTML = ""; msg(out, "Choose a statement below. Then read which trigger fired and what it wrote to the audit table.", false); }
    function ts() { clock += 5; var m = clock % 60, hr = 10 + Math.floor(clock / 60); return "2026-12-13 " + (hr < 10 ? "0" : "") + hr + ":" + (m < 10 ? "0" : "") + m + ":00"; }
    function addAudit(rows, action) {
      var t = ts(), use = setBased ? rows : rows.slice(-1);
      use.forEach(function (r) { audit.push([r[0], r[1], r[2], action, t]); });
      return use.length;
    }
    function step(s) { steps.appendChild(h("li", { html: s })); }
    function showPseudo(ins, del) {
      pseudo.innerHTML = "";
      var p = h("div.lt-pane", { style: { display: "flex", "flex-wrap": "wrap", gap: ".8rem" } });
      p.append(atable(["Emp_ID", "Emp_name", "Emp_Sal"], ins, { caption: "inserted (new values)" }), atable(["Emp_ID", "Emp_name", "Emp_Sal"], del, { caption: "deleted (old values)" }));
      pseudo.appendChild(p);
    }
    function run(kind) {
      steps.innerHTML = "";
      var before = audit.length, ins = [], del = [], sql = "", n, i;
      if (kind === "ins") {
        var nm = iName.value.trim() || "Chris", sal = +iSal.value;
        if (isNaN(sal)) return msg(out, "Msg 8114: Error converting data type varchar to numeric.\nType a number for the salary.", true);
        sql = "INSERT INTO Employee_Test (Emp_name, Emp_Sal) VALUES ('" + nm + "', " + sal + ");";
        var row = [next++, nm, sal]; emp.push(row); ins = [row.slice()];
        step("The row is inserted. Emp_ID " + row[0] + " comes from the IDENTITY column.");
        if (en.ins) { n = addAudit(ins, "Inserted Record -- After Insert Trigger."); step("<b>trgAfterInsert</b> fires once for the statement and copies the row from <code>inserted</code> to the audit table."); step("PRINT: AFTER INSERT trigger fired."); }
        else step("trgAfterInsert is disabled, so nothing is written to the audit table.");
      }
      if (kind === "upd" || kind === "updAll") {
        var id = +sRow.value, pct = 10, newSal = +iSal.value;
        var hit = kind === "upd" ? emp.filter(function (r) { return r[0] === id; }) : emp.slice();
        if (kind === "upd" && isNaN(newSal)) return msg(out, "Type a number for the new salary.", true);
        sql = kind === "upd" ? "UPDATE Employee_Test SET Emp_Sal = " + newSal + " WHERE Emp_ID = " + id + ";" : "UPDATE Employee_Test SET Emp_Sal = Emp_Sal * 1.10;";
        hit.forEach(function (r) { del.push(r.slice()); r[2] = kind === "upd" ? newSal : Math.round(r[2] * (1 + pct / 100) * 100) / 100; ins.push(r.slice()); });
        step(hit.length + " row(s) changed. <code>deleted</code> holds the old values and <code>inserted</code> the new ones.");
        if (en.upd && hit.length) {
          n = addAudit(ins, "Updated Record -- After Update Trigger.");
          step("<b>trgAfterUpdate</b> fires <b>once for the whole statement</b>, not once per row.");
          if (hit.length > 1 && !setBased) step('<span class="lt-badc">The trigger copies <code>inserted</code> into variables with SELECT @empid = i.Emp_ID ... so only one row ends up in the variables. ' + hit.length + " rows changed but only 1 audit row was written.</span> Tick 'Set-based trigger' to fix it.");
          else step(n + " audit row(s) written.");
        } else if (!en.upd) step("trgAfterUpdate is disabled, so nothing is audited.");
      }
      if (kind === "del") {
        id = +sRow.value; var r0 = emp.filter(function (r) { return r[0] === id; })[0];
        sql = "DELETE FROM Employee_Test WHERE Emp_ID = " + id + ";";
        if (!r0) { draw([], []); return msg(out, sql + "\n(0 rows affected)", false); }
        del = [r0.slice()];
        if (en.iod) {
          step("<b>trgInsteadOfDelete</b> runs <b>instead of</b> the DELETE. The row is still in the table; <code>deleted</code> shows the row that would be removed.");
          if (r0[2] > LIMIT) { step("Salary " + r0[2] + " is above " + LIMIT + ", so the trigger raises an error and rolls back."); showPseudo([], del); draw([], []); return msg(out, sql + "\nMsg 50000, Level 16, State 1\nCannot delete where salary > " + LIMIT + "\nMsg 3609: The transaction ended in the trigger. The batch has been aborted.", true); }
          emp.splice(emp.indexOf(r0), 1); n = addAudit(del, "Deleted -- Instead Of Delete Trigger.");
          step("Salary " + r0[2] + " is not above " + LIMIT + ", so the trigger deletes the row itself and writes an audit row.");
          if (en.del) step("Its own DELETE would fire trgAfterDelete too. Here we skip that to keep one audit row, like the lab's output.");
        } else {
          emp.splice(emp.indexOf(r0), 1); step("The row is deleted.");
          if (en.del) { addAudit(del, "Deleted -- After Delete Trigger."); step("<b>trgAfterDelete</b> fires and copies the row from <code>deleted</code> to the audit table."); }
          else step("trgAfterDelete is disabled, so nothing is audited.");
        }
      }
      showPseudo(ins, del);
      draw(null, audit.slice(before));
      msg(out, sql + "\n(" + (kind === "updAll" ? emp.length : 1) + " row" + (kind === "updAll" && emp.length !== 1 ? "s" : "") + " affected)" + (audit.length > before ? "\n(" + (audit.length - before) + " row" + (audit.length - before > 1 ? "s" : "") + " affected)  <- the trigger's INSERT into the audit table" : ""), false);
    }
    var sRow = LT.select([], "", null, "Employee"), iName = LT.input("Chris", { size: 10, label: "Name" }), iSal = LT.input("1500", { size: 7, label: "Salary" });
    function draw(_, fresh) {
      tables.innerHTML = "";
      var keep = sRow.value; sRow.innerHTML = "";
      emp.forEach(function (r) { sRow.appendChild(h("option", { value: r[0] }, r[0] + " " + r[1] + " (" + r[2] + ")")); });
      if (keep && emp.some(function (r) { return String(r[0]) === keep; })) sRow.value = keep;
      tables.append(atable(["Emp_ID", "Emp_name", "Emp_Sal"], emp, { caption: "Employee_Test" }),
        atable(["Emp_ID", "Emp_name", "Emp_Sal", "Audit_Action", "Audit_Timestamp"], audit, { caption: "Employee_Test_Audit", cls: audit.map(function (r, k) { return k >= audit.length - fresh.length ? "new" : ""; }) }));
    }
    var toggles = h("div.lt-row", [["ins", "trgAfterInsert"], ["upd", "trgAfterUpdate"], ["del", "trgAfterDelete"], ["iod", "trgInsteadOfDelete"]].map(function (t) {
      var c = h("input", { type: "checkbox", "aria-label": t[1] }); c.checked = en[t[0]];
      c.addEventListener("change", function () { en[t[0]] = c.checked; msg(out, (c.checked ? "ENABLE" : "DISABLE") + " TRIGGER " + t[1] + " ON Employee_Test;\nCommands completed successfully. The trigger is " + (c.checked ? "on again." : "off: it stays in the database but does not fire."), false); });
      return h("label.lt-field", h("span", t[1]), c);
    }));
    var cbSet = h("input", { type: "checkbox", "aria-label": "Set-based trigger" }); cbSet.addEventListener("change", function () { setBased = cbSet.checked; msg(out, setBased ? "The update trigger now uses INSERT INTO Employee_Test_Audit SELECT ... FROM inserted, so it audits every changed row." : "The update trigger copies inserted into variables again, so it sees only one row.", false); });
    el.append(toggles, h("div.lt-row", h("label.lt-field", h("span", "Set-based trigger"), cbSet)),
      h("div.lt-row", LT.field("Name", iName), LT.field("Salary", iSal), LT.field("Employee", sRow)),
      h("div.lt-acts", LT.btn("INSERT", function () { run("ins"); }, "primary"), LT.btn("UPDATE salary", function () { run("upd"); }), LT.btn("UPDATE all +10%", function () { run("updAll"); }), LT.btn("DELETE", function () { run("del"); }), LT.btn("Start over", reset)),
      out, steps, pseudo, tables);
    reset();
  });

  /* ---------- backup and restore planner ---------- */
  function hhmm(t) { var hr = Math.floor(t), m = Math.round((t - hr) * 60); return (hr < 10 ? "0" : "") + hr + ":" + (m < 10 ? "0" : "") + m; }
  function planRestore(S) {
    // S: {model, bks:[{t, kind, dmg}], now, mistake, tailOk}
    var goal = S.mistake != null ? S.mistake : S.now, bks = S.bks.filter(function (b) { return b.t <= S.now; }), best = null;
    var fulls = bks.filter(function (b) { return (b.kind === "full" || b.kind === "copy") && !b.dmg && b.t <= goal; });
    fulls.forEach(function (F) {
      var chain = [F], reach = F.t;
      var baseFull = F.kind === "full" ? F : null;
      if (baseFull) {
        var diffs = bks.filter(function (b) { if (b.kind !== "diff" || b.dmg || b.t < F.t || b.t > goal) return false; var prev = bks.filter(function (x) { return x.kind === "full" && x.t <= b.t; }).pop(); return prev === F; });
        if (diffs.length) { var D = diffs[diffs.length - 1]; chain.push(D); reach = D.t; }
      }
      if (S.model !== "SIMPLE") {
        var logs = bks.filter(function (b) { return b.kind === "log" && b.t > reach; }), stopped = false;
        for (var i = 0; i < logs.length; i++) {
          if (logs[i].dmg) { stopped = true; break; }
          chain.push(logs[i]); reach = Math.min(logs[i].t, goal);
          if (logs[i].t >= goal) break;
        }
        if (!stopped && reach < goal && S.tailOk) { chain.push({ t: S.now, kind: "tail" }); reach = goal; }
      }
      if (!best || reach > best.reach || (reach === best.reach && chain.length < best.chain.length)) best = { chain: chain, reach: reach };
    });
    if (!best) return { chain: [], reach: null, goal: goal };
    best.goal = goal; return best;
  }
  LT.planRestore = planRestore;
  LT.register("backup-tl", function (el, cfg) {
    var T0 = cfg.from || 8, T1 = cfg.to || 20, S, initial = cfg.events || [["full", 8], ["log", 10], ["log", 12], ["diff", 13], ["log", 14], ["log", 16]];
    var sM = LT.select(["FULL", "BULK_LOGGED", "SIMPLE"], cfg.model || "FULL", function () { S.model = sM.value; draw(); }, "Recovery model");
    var cbTail = h("input", { type: "checkbox", "aria-label": "Log file survived" }); cbTail.checked = cfg.tailOk !== false;
    var cbMis = h("input", { type: "checkbox", "aria-label": "Point in time" }); cbMis.checked = cfg.mistake != null;
    var iMis = LT.input(hhmm(cfg.mistake != null ? cfg.mistake : 15.5), { size: 6, label: "Mistake time" });
    var pic = h("div.lt-svgbox"), plan = h("div"), script = h("pre.lt-amsg"), out = h("div");
    function reset() { S = { model: sM.value, bks: initial.map(function (e) { return { kind: e[0], t: e[1], dmg: !!e[2] }; }), now: cfg.now || 17.5 }; draw(); msg(out, "Click a backup on the timeline to mark it damaged. Add backups, let time pass, then read the restore plan.", false); }
    function add(kind) {
      if (kind === "log" && S.model === "SIMPLE") return msg(out, "BACKUP LOG StudentDB TO DISK = 'C:\\backup\\db.trn';\nMsg 4208: The statement BACKUP LOG is not allowed while the recovery model is SIMPLE. Use BACKUP DATABASE or change the recovery model.", true);
      if (kind === "diff" && !S.bks.some(function (b) { return b.kind === "full" && b.t <= S.now; })) return msg(out, "Msg 3035: Cannot perform a differential backup, because a current database backup does not exist.", true);
      if (kind === "log" && !S.bks.some(function (b) { return (b.kind === "full") && b.t <= S.now; })) return msg(out, "Msg 4214: BACKUP LOG cannot be performed because there is no current database backup.", true);
      S.bks.push({ kind: kind, t: S.now });
      var stmt = { full: "BACKUP DATABASE StudentDB TO DISK = 'C:\\backup\\full_" + hhmm(S.now).replace(":", "") + ".bak';", diff: "BACKUP DATABASE StudentDB TO DISK = 'C:\\backup\\diff_" + hhmm(S.now).replace(":", "") + ".dif' WITH DIFFERENTIAL;", log: "BACKUP LOG StudentDB TO DISK = 'C:\\backup\\log_" + hhmm(S.now).replace(":", "") + ".trn';", copy: "BACKUP DATABASE StudentDB TO DISK = 'C:\\backup\\copy.bak' WITH COPY_ONLY;" }[kind];
      msg(out, stmt + "\nBACKUP successfully processed." + (kind === "copy" ? " A copy-only backup does not change the base of later differential backups." : ""), false); draw();
    }
    function tick() { if (S.now + 0.5 > T1) return msg(out, "The day is over. Press Start over to try another schedule.", true); S.now += 0.5; draw(); }
    var W = 640, X = function (t) { return 30 + (t - T0) / (T1 - T0) * (W - 50); };
    function draw() {
      var mis = null;
      if (cbMis.checked) { var m = String(iMis.value).match(/^(\d{1,2}):(\d{2})$/); if (m) mis = +m[1] + (+m[2]) / 60; if (mis !== null && (mis > S.now || mis < T0)) mis = null; }
      var P = planRestore({ model: S.model, bks: S.bks, now: S.now, mistake: mis, tailOk: cbTail.checked });
      var Sv = LT.svg, svg = Sv("svg", { viewBox: "0 0 " + W + " 150", class: "lt-tl", role: "img", "aria-label": "Backup timeline" });
      if (P.reach != null && P.reach < P.goal) svg.appendChild(Sv("rect", { x: X(P.reach), y: 52, width: Math.max(2, X(P.goal) - X(P.reach)), height: 26, class: "lost" }));
      if (P.reach != null) svg.appendChild(Sv("rect", { x: X(P.chain[0].t), y: 52, width: Math.max(2, X(P.reach) - X(P.chain[0].t)), height: 26, class: "ok" }));
      svg.appendChild(Sv("line", { x1: X(T0), x2: X(T1), y1: 65, y2: 65 }));
      for (var t = T0; t <= T1; t++) { svg.appendChild(Sv("line", { x1: X(t), x2: X(t), y1: 60, y2: 70 })); if ((t - T0) % 2 === 0) svg.appendChild(Sv("text", { x: X(t), y: 92, "text-anchor": "middle" }, hhmm(t))); }
      var lvl = { full: 0, copy: 0, diff: 1, log: 2 };
      S.bks.forEach(function (b) {
        var used = P.chain.indexOf(b) >= 0, g = Sv("g", { class: "bk " + b.kind + (used ? " used" : "") + (b.dmg ? " dmg" : "") }), y = [2, 14, 26][lvl[b.kind]];
        g.appendChild(Sv("rect", { x: X(b.t) - 14, y: y, width: 28, height: 18, rx: 3 }));
        g.appendChild(Sv("text", { x: X(b.t), y: y + 13, "text-anchor": "middle", class: "b" }, { full: "F", diff: "D", log: "L", copy: "C" }[b.kind]));
        g.appendChild(Sv("line", { x1: X(b.t), x2: X(b.t), y1: y + 18, y2: 60 }));
        g.addEventListener("click", function () { b.dmg = !b.dmg; draw(); msg(out, "The " + { full: "full", diff: "differential", log: "log", copy: "copy-only" }[b.kind] + " backup taken at " + hhmm(b.t) + " is now " + (b.dmg ? "damaged (RESTORE VERIFYONLY would report an error)." : "readable again."), b.dmg); });
        svg.appendChild(g);
      });
      svg.appendChild(Sv("path", { d: "M" + X(S.now) + " 100 l-6 12 h12 z", class: "mk" })); svg.appendChild(Sv("text", { x: X(S.now), y: 128, "text-anchor": "middle" }, "failure " + hhmm(S.now)));
      if (mis !== null) { svg.appendChild(Sv("path", { d: "M" + X(mis) + " 100 l-6 12 h12 z", class: "mk" })); svg.appendChild(Sv("text", { x: X(mis), y: 144, "text-anchor": "middle" }, "mistake " + hhmm(mis))); }
      pic.innerHTML = ""; pic.appendChild(svg);
      plan.innerHTML = ""; script.textContent = "";
      if (P.reach == null) { plan.appendChild(h("div.lt-amsg.bad", "No usable full backup before " + hhmm(P.goal) + ". Without a full backup there is nothing to restore from.")); return; }
      var names = { full: "Full", copy: "Copy-only full", diff: "Differential", log: "Log", tail: "Tail-log" };
      var lost = P.goal - P.reach;
      plan.append(atable(["#", "Backup", "Taken at", "Why it is needed"], P.chain.map(function (b, i) {
        return [i + 1, names[b.kind], hhmm(b.t), b.kind === "full" || b.kind === "copy" ? "The starting point: a whole copy of the database." : b.kind === "diff" ? "Every page changed since the full backup, so the earlier log backups can be skipped." : b.kind === "tail" ? "BACKUP LOG ... WITH NO_TRUNCATE saves the log that was not backed up yet, right after the failure." : "Replays the transactions in order. Log backups must not have gaps."];
      })), h("div.lt-amsg" + (lost > 0.001 ? ".bad" : ""), lost > 0.001 ? "Work from " + hhmm(P.reach) + " to " + hhmm(P.goal) + " is lost (red on the timeline)." + (S.model === "SIMPLE" ? " The SIMPLE model has no log backups, so you lose everything since the last full or differential backup." : !cbTail.checked && mis === null ? " The log file was lost too, so no tail-log backup is possible." : "") : mis !== null ? "The database comes back exactly as it was at " + hhmm(mis) + ", just before the mistake." : "Nothing is lost: the chain reaches the moment of the failure."));
      var lines = [], db = "StudentDB";
      P.chain.forEach(function (b, i) {
        var last = i === P.chain.length - 1, w = last ? (mis !== null && (b.kind === "log" || b.kind === "tail") ? "STOPAT = '2026-12-13 " + hhmm(mis) + ":00', RECOVERY" : "RECOVERY") : "NORECOVERY";
        if (b.kind === "tail") lines.splice(0, 0, "-- first, save the tail of the log:\nBACKUP LOG " + db + " TO DISK = 'C:\\backup\\tail.trn' WITH NO_TRUNCATE, NORECOVERY;");
        var file = b.kind === "tail" ? "tail.trn" : { full: "full_", copy: "copy", diff: "diff_", log: "log_" }[b.kind] + (b.kind === "copy" ? ".bak" : hhmm(b.t).replace(":", "") + { full: ".bak", diff: ".dif", log: ".trn" }[b.kind]);
        lines.push((b.kind === "log" || b.kind === "tail" ? "RESTORE LOG " : "RESTORE DATABASE ") + db + " FROM DISK = 'C:\\backup\\" + file + "'\n  WITH " + (i === 0 ? "REPLACE, " : "") + w + ";");
      });
      script.textContent = lines.join("\n");
      if (mis !== null && P.chain[P.chain.length - 1].kind !== "log" && P.chain[P.chain.length - 1].kind !== "tail" && lost > 0.001) plan.appendChild(LT.note("A point-in-time restore needs a log backup taken after the mistake. Add a log backup and try again."));
    }
    [cbTail, cbMis].forEach(function (c) { c.addEventListener("change", draw); }); iMis.addEventListener("input", draw);
    el.append(h("div.lt-row", LT.field("Recovery model", sM), h("label.lt-field", h("span", "Log file survived"), cbTail), h("label.lt-field", h("span", "Restore to before a mistake"), cbMis), LT.field("Mistake at", iMis, "hh:mm")),
      h("div.lt-acts", LT.btn("Full backup", function () { add("full"); }), LT.btn("Differential", function () { add("diff"); }), LT.btn("Log backup", function () { add("log"); }), LT.btn("Copy-only", function () { add("copy"); }), LT.btn("+30 min of work", tick, "primary"), LT.btn("Start over", reset)),
      out, pic, LT.note("F full, D differential, L log, C copy-only. Thick outline: used in the restore. Green: the time the restore brings back."), plan, h("h4", "The restore script"), script);
    reset();
  });

  /* ---------- fragmentation ---------- */
  LT.register("frag", function (el, cfg) {
    var T = cfg.table, sites = cfg.sites || ["Main", "Branch"], kind = cfg.kind || "h";
    var sK = LT.select([["h", "Horizontal (rows)"], ["v", "Vertical (columns)"], ["m", "Mixed"]], kind, function () { kind = sK.value; draw(); }, "Fragmentation");
    var hc = cfg.col || T.cols[1], sC = LT.select(T.cols, hc, function () { hc = sC.value; draw(); }, "Split rows by");
    var vBox = h("div.lt-row"), vc = {}, view = h("div"), out = h("div");
    var vInit = cfg.vcols || [T.cols.slice(1, Math.ceil(T.cols.length / 2)), T.cols.slice(Math.ceil(T.cols.length / 2))];
    T.cols.slice(1).forEach(function (c) { var s = LT.select(sites.map(function (x, i) { return [i, x]; }).concat([["b", "Both"]]), vInit[1].indexOf(c) >= 0 ? 1 : 0, draw, "Site for " + c); vc[c] = s; vBox.appendChild(LT.field(c + " at", s)); });
    var hMap = {}, vals = [];
    T.rows.forEach(function (r) { var v = r[T.cols.indexOf(hc)]; if (vals.indexOf(v) < 0) vals.push(v); });
    var hBox = h("div.lt-row");
    function buildH() {
      hBox.innerHTML = ""; vals = []; T.rows.forEach(function (r) { var v = r[T.cols.indexOf(hc)]; if (vals.indexOf(v) < 0) vals.push(v); });
      vals.forEach(function (v, i) { var key = hc + "=" + v; if (!(key in hMap)) hMap[key] = cfg.map && cfg.map[v] !== undefined ? cfg.map[v] : i % sites.length; var s = LT.select(sites.map(function (x, k) { return [k, x]; }), hMap[key], function () { hMap[key] = +s.value; draw(true); }, "Site"); hBox.appendChild(LT.field(hc + " = " + v, s)); });
    }
    function draw(keepH) {
      if (!keepH) buildH();
      view.innerHTML = ""; var key = T.cols[0], ci = function (c) { return T.cols.indexOf(c); }, html = [];
      var box = h("div.lt-sites"), recon = [];
      sites.forEach(function (s, k) {
        var cols = T.cols, rows = T.rows, pred = "";
        if (kind === "h" || kind === "m") { rows = T.rows.filter(function (r) { return hMap[hc + "=" + r[ci(hc)]] === k; }); var vs = vals.filter(function (v) { return hMap[hc + "=" + v] === k; }); pred = vs.length ? hc + " IN (" + vs.map(function (v) { return typeof v === "number" ? v : "'" + v + "'"; }).join(", ") + ")" : "no rows"; }
        if (kind === "v" || kind === "m") { cols = [key].concat(T.cols.slice(1).filter(function (c) { return vc[c].value === "b" || +vc[c].value === k || (kind === "m" && c === hc); })); }
        var frag = rows.map(function (r) { return cols.map(function (c) { return r[ci(c)]; }); });
        var name = T.name + "_" + s.toUpperCase().replace(/\W/g, "");
        recon.push(name);
        var div = h("div.lt-site", h("h5", s + " site: " + name), h("div.lt-note", kind === "v" ? "SELECT " + cols.join(", ") + " FROM " + T.name : "WHERE " + pred + (kind === "m" ? ", columns " + cols.join(", ") : "")), atable(cols, frag));
        box.appendChild(div);
      });
      view.appendChild(box);
      var notes = [];
      if (kind === "h") notes.push("Every row goes to exactly one site, so the fragments are complete and do not overlap. Rebuild the table with " + recon.join(" UNION ALL ") + ".");
      if (kind === "v") {
        var dup = T.cols.slice(1).filter(function (c) { return vc[c].value === "b"; });
        notes.push("Each fragment keeps the key " + key + ", so the table is rebuilt with a JOIN on " + key + ": " + recon.join(" JOIN ") + "." + (dup.length ? " " + dup.join(", ") + " is stored at both sites (replicated), so every update must reach both copies." : ""));
        sites.forEach(function (s, k) { if (!T.cols.slice(1).some(function (c) { return vc[c].value === "b" || +vc[c].value === k; })) notes.push(s + " holds only the key, which is not useful."); });
      }
      if (kind === "m") notes.push("Mixed: rows are split by " + hc + " first, then columns. Rebuilding needs both UNION and JOIN.");
      out.innerHTML = ""; out.appendChild(LT.note(notes.join(" ")));
      hBox.style.display = kind === "v" ? "none" : ""; sC.parentNode.style.display = kind === "v" ? "none" : ""; vBox.style.display = kind === "h" ? "none" : "";
    }
    el.append(h("div.lt-row", LT.field("Fragmentation", sK), LT.field("Split rows by", sC)), hBox, vBox, out, view);
    draw();
  });

  /* ---------- two-phase commit ---------- */
  LT.register("twopc", function (el, cfg) {
    var names = cfg.sites || ["Site A", "Site B"], scen = "ok";
    var sS = LT.select([["ok", "Every site votes YES"], ["no", names[names.length - 1] + " votes NO"], ["crash", names[0] + " crashes before voting"], ["coord", "Coordinator crashes after the votes"]], scen, function () { scen = sS.value; build(); }, "Scenario");
    var pic = h("div.lt-svgbox"), expl = h("div.lt-explain"), logs = h("div"), frames = [], pl;
    function build() {
      var n = names.length, st = names.map(function () { return { s: "working", log: ["update done (not yet committed)"] }; }), co = { s: "working", log: [] };
      frames = [];
      function snap(msgs, text) { frames.push({ st: JSON.parse(JSON.stringify(st)), co: JSON.parse(JSON.stringify(co)), msgs: msgs, text: text }); }
      snap([], "A distributed transaction changed data at " + names.join(" and ") + ". Now it must commit everywhere or nowhere. The coordinator starts two-phase commit.");
      co.log.push("begin commit"); co.s = "wait";
      snap(names.map(function (x, i) { return { to: i, t: "PREPARE" }; }), "Phase 1: the coordinator writes 'begin commit' in its log and sends PREPARE to every site.");
      var votes = names.map(function (x, i) { if (scen === "crash" && i === 0) return "none"; if (scen === "no" && i === n - 1) return "NO"; return "YES"; });
      votes.forEach(function (v, i) { if (v === "YES") { st[i].s = "ready"; st[i].log.push("ready (prepared): can still commit or roll back"); } else if (v === "NO") { st[i].s = "abort"; st[i].log.push("abort"); } else { st[i].s = "down"; } });
      snap(votes.map(function (v, i) { return { from: i, t: v === "none" ? "?" : v, lost: v === "none" }; }), votes.indexOf("none") >= 0 ? names[0] + " crashed and sends no vote. The coordinator waits until its timeout runs out, then treats the silence as NO." : votes.indexOf("NO") >= 0 ? names[n - 1] + " cannot commit (for example a constraint failed) and votes NO. A site that votes YES writes its changes to its log first, so it can commit even after a crash." : "Each site writes its changes and a 'ready' record to its log, then votes YES. After voting YES a site may not decide alone.");
      var all = votes.every(function (v) { return v === "YES"; });
      if (scen === "coord") {
        co.s = "down";
        snap([], "Phase 2 should start, but the coordinator crashes before sending its decision. The sites voted YES, so they cannot commit or roll back on their own. They are blocked, holding their locks, until the coordinator comes back. This is the weak point of 2PC.");
        co.s = "wait"; co.log.push("commit (found in the log after restart)");
        snap([], "The coordinator restarts, reads 'begin commit' and the votes from its log, and decides COMMIT.");
      } else co.log.push(all ? "commit" : "abort");
      var dec = all ? "COMMIT" : "ROLLBACK";
      names.forEach(function (x, i) { if (st[i].s !== "down") { st[i].s = all ? "commit" : "abort"; if (st[i].log[st[i].log.length - 1] !== "abort") st[i].log.push(all ? "commit" : "abort (undo the changes)"); } });
      co.s = all ? "commit" : "abort";
      snap(names.map(function (x, i) { return { to: i, t: dec, lost: st[i].s === "down" }; }), "Phase 2: the coordinator writes its decision (" + dec + ") in its log and sends it to every site. " + (all ? "Each site makes its changes permanent and releases its locks." : "Each site undoes its changes. Nothing is committed anywhere.") + (votes.indexOf("none") >= 0 ? " When " + names[0] + " restarts, it asks the coordinator and rolls back too." : ""));
      snap(names.map(function (x, i) { return { from: i, t: "ACK", lost: st[i].s === "down" }; }), "Each site sends an acknowledgement. When all have arrived, the coordinator writes 'end of transaction'. Result: " + (all ? "committed at every site." : "rolled back at every site.") + " Either way the sites agree.");
      pl.reset(frames.length);
    }
    pl = LT.player({ frames: 1, ms: 1600, render: function (k) {
      var f = frames[k]; if (!f) return;
      var n = names.length, W = 560, Hh = 230, S = LT.svg, svg = S("svg", { viewBox: "0 0 " + W + " " + Hh, class: "lt-2pc", role: "img", "aria-label": "Two-phase commit" });
      var cx = W / 2, cy = 34, pos = names.map(function (x, i) { return { x: 20 + (i + 0.5) * (W - 40) / n, y: 180 }; });
      var cls = function (s) { return s === "commit" || s === "ready" ? "ok" : s === "abort" || s === "down" ? "no" : s === "wait" ? "wait" : ""; };
      (f.msgs || []).forEach(function (m) {
        var i = m.to !== undefined ? m.to : m.from, p = pos[i], ln = S("line", { x1: cx, y1: cy + 18, x2: p.x, y2: p.y - 18, class: (m.from !== undefined ? "back" : "") + (m.lost ? " lost" : "") });
        svg.appendChild(ln); svg.appendChild(S("text", { x: (cx + p.x) / 2 + 6, y: (cy + p.y) / 2, "font-weight": "700" }, m.t));
      });
      svg.appendChild(S("rect", { x: cx - 70, y: cy - 18, width: 140, height: 36, rx: 8, class: cls(f.co.s) })); svg.appendChild(S("text", { x: cx, y: cy + 4, "text-anchor": "middle" }, "Coordinator: " + f.co.s));
      pos.forEach(function (p, i) { svg.appendChild(S("rect", { x: p.x - 62, y: p.y - 18, width: 124, height: 36, rx: 8, class: cls(f.st[i].s) })); svg.appendChild(S("text", { x: p.x, y: p.y + 4, "text-anchor": "middle" }, names[i] + ": " + f.st[i].s)); });
      pic.innerHTML = ""; pic.appendChild(svg); expl.textContent = f.text;
      logs.innerHTML = ""; logs.appendChild(atable(["Who", "Log records so far"], [["Coordinator", f.co.log.join("; ") || "(empty)"]].concat(names.map(function (x, i) { return [x, f.st[i].log.join("; ")]; }))));
    } });
    el.append(h("div.lt-row", LT.field("Scenario", sS)), pl.el, expl, pic, logs);
    build();
  });

  /* ---------- users, roles and privileges ---------- */
  LT.register("priv-check", function (el, cfg) {
    var ora = cfg.dialect === "oracle", ta = h("textarea.lt-mono", { rows: 8, spellcheck: "false", "aria-label": "Statements" }); ta.value = cfg.start || ""; ta.style.width = "100%";
    var out = h("div"), mat = h("div"), ask = h("div"), st;
    var OBJ = cfg.objects || ["Students", "Courses"], PRIV = ["SELECT", "INSERT", "UPDATE", "DELETE"];
    function fresh() { return { users: {}, roles: {}, grants: [], denies: [], member: [], cur: null }; }
    function norm(s) { return s.toLowerCase(); }
    function holder(n) { n = norm(n); return st.users[n] ? "user" : st.roles[n] ? "role" : null; }
    function exec(line) {
      var s = line.replace(/;\s*$/, "").trim(), m, owner = cfg.owner || (ora ? "dba" : "dbo"), me = st.cur || owner;
      if (!s || /^--/.test(s)) return null;
      if ((m = s.match(/^(?:CONNECT|CONN)\s+(\w+)(?:\/\S+)?$/i) || s.match(/^EXECUTE\s+AS\s+USER\s*=\s*'(\w+)'$/i))) { if (norm(m[1]) === norm(owner)) { st.cur = null; return [s, ora ? "Connected." : "Commands completed successfully."]; } if (!st.users[norm(m[1])]) return [s, ora ? "ORA-01017: invalid username/password; logon denied" : "Msg 15517: Cannot execute as the database principal because the principal '" + m[1] + "' does not exist.", 1]; st.cur = norm(m[1]); return [s, (ora ? "Connected." : "Commands completed successfully.") + " Now working as " + st.users[st.cur] + "."]; }
      if (/^REVERT$/i.test(s)) { st.cur = null; return [s, "Commands completed successfully. Back to " + owner + "."]; }
      if (st.cur && /^(CREATE|ALTER|EXEC)/i.test(s)) return [s, ora ? "ORA-01031: insufficient privileges" : "Msg 15247: User does not have permission to perform this action.", 1];
      if ((m = s.match(/^CREATE\s+(USER|LOGIN)\s+(\w+)/i))) { if (holder(m[2])) return [s, ora ? "ORA-01920: user name '" + m[2].toUpperCase() + "' conflicts with another user or role name" : "Msg 15023: User, group, or role '" + m[2] + "' already exists in the current database.", 1]; st.users[norm(m[2])] = m[2]; return [s, ora ? "User created." : "Commands completed successfully."]; }
      if ((m = s.match(/^CREATE\s+ROLE\s+(\w+)/i))) { if (holder(m[1])) return [s, ora ? "ORA-01921: role name '" + m[1].toUpperCase() + "' conflicts with another user or role name" : "Msg 15023: User, group, or role '" + m[1] + "' already exists.", 1]; st.roles[norm(m[1])] = m[1]; return [s, ora ? "Role created." : "Commands completed successfully."]; }
      if ((m = s.match(/^(?:ALTER\s+ROLE\s+(\w+)\s+ADD\s+MEMBER\s+(\w+)|EXEC\s+sp_addrolemember\s+'?(\w+)'?\s*,\s*'?(\w+)'?)$/i))) { var r = m[1] || m[3], u = m[2] || m[4]; if (!st.roles[norm(r)]) return [s, "Msg 15151: Cannot alter the role '" + r + "', because it does not exist.", 1]; if (!holder(u)) return [s, "Msg 15151: Cannot add the principal '" + u + "', because it does not exist.", 1]; st.member.push([norm(u), norm(r)]); return [s, "Commands completed successfully."]; }
      if ((m = s.match(/^(GRANT|DENY)\s+([\w\s,]+?)\s+ON\s+(?:\w+\.)?(\w+)\s+TO\s+([\w\s,]+?)(\s+WITH\s+GRANT\s+OPTION)?$/i))) {
        if (m[1].toUpperCase() === "DENY" && ora) return [s, "ORA-00900: invalid SQL statement (Oracle has no DENY; use REVOKE)", 1];
        var privs = m[2].toUpperCase().split(/\s*,\s*/), obj = m[3], to = m[4].split(/\s*,\s*/);
        if (privs.length === 1 && privs[0] === "ALL") privs = PRIV.slice();
        var bad = privs.filter(function (p) { return PRIV.indexOf(p) < 0; }); if (bad.length) return [s, "Unknown privilege " + bad[0] + ". Use SELECT, INSERT, UPDATE, DELETE or ALL.", 1];
        if (OBJ.map(norm).indexOf(norm(obj)) < 0) return [s, ora ? "ORA-00942: table or view does not exist" : "Msg 15151: Cannot find the object '" + obj + "', because it does not exist or you do not have permission.", 1];
        for (var i = 0; i < to.length; i++) if (!holder(to[i]) && norm(to[i]) !== "public") return [s, ora ? "ORA-01917: user or role '" + to[i].toUpperCase() + "' does not exist" : "Msg 15151: Cannot find the user '" + to[i] + "', because it does not exist or you do not have permission.", 1];
        if (st.cur) { var lack = privs.filter(function (p) { return !st.grants.some(function (g) { return g.p === p && g.o === norm(obj) && g.to === st.cur && g.go; }); }); if (lack.length) return [s, (ora ? "ORA-01031: insufficient privileges" : "Msg 15151: Cannot find the object '" + obj + "', because it does not exist or you do not have permission.") + "\n" + st.users[st.cur] + " may pass on " + lack[0] + " only if it was granted WITH GRANT OPTION.", 1]; }
        to.forEach(function (t) { privs.forEach(function (p) { var rec = { p: p, o: norm(obj), to: norm(t), by: norm(me), go: !!m[5] }; if (m[1].toUpperCase() === "DENY") st.denies.push(rec); else if (!st.grants.some(function (g) { return g.p === p && g.o === rec.o && g.to === rec.to; })) st.grants.push(rec); else if (rec.go) st.grants.forEach(function (g) { if (g.p === p && g.o === rec.o && g.to === rec.to) g.go = true; }); }); });
        return [s, ora ? "Grant succeeded." : "Commands completed successfully."];
      }
      if ((m = s.match(/^GRANT\s+(\w+)\s+TO\s+(\w+)$/i)) && st.roles[norm(m[1])]) { if (!holder(m[2])) return [s, ora ? "ORA-01917: user or role '" + m[2].toUpperCase() + "' does not exist" : "Msg 15151: Cannot find the user '" + m[2] + "'.", 1]; st.member.push([norm(m[2]), norm(m[1])]); return [s, ora ? "Grant succeeded." : "Commands completed successfully."]; }
      if ((m = s.match(/^GRANT\s+((?:CREATE\s+\w+|CONNECT|RESOURCE|DBA)(?:\s*,\s*(?:CREATE\s+\w+|CONNECT|RESOURCE|DBA))*)\s+TO\s+(\w+)$/i))) { m[1] = m[1].replace(/\s+/g, " ").replace(/\s*,\s*/g, ", "); if (!holder(m[2])) return [s, "ORA-01917: user or role '" + m[2].toUpperCase() + "' does not exist", 1]; return [s, "Grant succeeded. (" + m[1].toUpperCase() + (/,/.test(m[1]) ? " are system privileges or roles" : " is a system privilege or role") + "; this tool tracks table privileges.)"]; }
      if ((m = s.match(/^REVOKE\s+([\w\s,]+?)\s+ON\s+(?:\w+\.)?(\w+)\s+FROM\s+(\w+)(\s+CASCADE)?$/i))) {
        var pv = m[1].toUpperCase().split(/\s*,\s*/); if (pv[0] === "ALL") pv = PRIV.slice(); var o = norm(m[2]), fr = norm(m[3]), gone = 0, passed = [];
        var mine = st.grants.filter(function (g) { return g.o === o && g.to === fr && pv.indexOf(g.p) >= 0; });
        var passedOn = st.grants.filter(function (g) { return g.o === o && g.by === fr && pv.indexOf(g.p) >= 0; });
        if (passedOn.length && !ora && !m[4]) return [s, "Msg 4611: To revoke or deny grantable privileges, specify the CASCADE option.", 1];
        (function cut(who) { st.grants = st.grants.filter(function (g) { if (g.o === o && pv.indexOf(g.p) >= 0 && (g.to === who && who === fr || g.by === who)) { gone++; if (g.by === who) passed.push(g.to); return false; } return true; }); passed.splice(0).forEach(cut); })(fr);
        st.denies = st.denies.filter(function (d) { return !(d.o === o && d.to === fr && pv.indexOf(d.p) >= 0); });
        return [s, (ora ? "Revoke succeeded." : "Commands completed successfully.") + (passedOn.length ? " The privileges " + st.users[fr] + " had passed on with GRANT OPTION were revoked too (cascade)." : "") + (!mine.length ? " (Nothing to revoke: " + m[3] + " did not hold it directly.)" : "")];
      }
      if ((m = s.match(/^REVOKE\s+(\w+)\s+FROM\s+(\w+)$/i))) { var before = st.member.length; st.member = st.member.filter(function (x) { return !(x[0] === norm(m[2]) && x[1] === norm(m[1])); }); return [s, (ora ? "Revoke succeeded." : "Commands completed successfully.") + (before === st.member.length ? " (" + m[2] + " was not a member of " + m[1] + ".)" : "")]; }
      return [s, "This tool understands CREATE USER, CREATE ROLE, GRANT, " + (ora ? "" : "DENY, ") + "REVOKE and role membership.", 1];
    }
    function rolesOf(u) { var out2 = [], todo = [u]; while (todo.length) { var x = todo.pop(); st.member.forEach(function (m) { if (m[0] === x && out2.indexOf(m[1]) < 0) { out2.push(m[1]); todo.push(m[1]); } }); } return out2; }
    function can(u, p, o) {
      var who = [norm(u)].concat(rolesOf(norm(u))).concat(["public"]); o = norm(o);
      var d = st.denies.filter(function (x) { return x.p === p && x.o === o && who.indexOf(x.to) >= 0; })[0];
      if (d) return { ok: false, why: "DENY to " + d.to + " beats any GRANT." };
      var g = st.grants.filter(function (x) { return x.p === p && x.o === o && who.indexOf(x.to) >= 0; })[0];
      if (!g) return { ok: false, why: "no GRANT reaches " + u + "." };
      return { ok: true, why: g.to === norm(u) ? "granted directly by " + (st.users[g.by] || g.by) + (g.go ? " WITH GRANT OPTION" : "") : "through " + (g.to === "public" ? "PUBLIC (everyone)" : "the role " + (st.roles[g.to] || g.to)) };
    }
    function run() {
      st = fresh(); var res = [];
      (cfg.users || []).forEach(function (u) { st.users[norm(u)] = u; });
      var lines = ta.value.split(/;\s*\n|\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      lines.forEach(function (l) { var r = exec(l); if (r) res.push(r); });
      out.innerHTML = ""; out.appendChild(atable(["Statement", "Result"], res.map(function (r) { return ["<code>" + esc(r[0]) + "</code>", (r[2] ? '<b class="lt-badc">' : "") + esc(r[1]) + (r[2] ? "</b>" : "")]; }), { raw: true }));
      var users = Object.keys(st.users);
      mat.innerHTML = "";
      OBJ.forEach(function (o) {
        mat.appendChild(atable(["User"].concat(PRIV), users.map(function (u) { return [st.users[u]].concat(PRIV.map(function (p) { var c = can(u, p, o); return c.ok ? '<span class="lt-good">yes</span>' : '<span class="lt-badc">no</span>'; })); }), { caption: "Who can do what on " + esc(o), raw: true }));
      });
      var sU = LT.select(users.map(function (u) { return [u, st.users[u]]; }), users[0], check, "User"), sP = LT.select(PRIV, "SELECT", check, "Privilege"), sO = LT.select(OBJ, OBJ[0], check, "Table"), ans = h("div");
      function check() { if (!sU.value) return msg(ans, "Create a user first.", true); var c = can(sU.value, sP.value, sO.value); msg(ans, (c.ok ? "Yes. " : "No. ") + st.users[sU.value] + " " + (c.ok ? "can" : "cannot") + " " + sP.value + " on " + sO.value + ": " + c.why, !c.ok); }
      ask.innerHTML = ""; ask.append(h("div.lt-row", LT.field("Can user", sU), LT.field("do", sP), LT.field("on", sO)), ans); check();
    }
    var tries = (cfg.tries || []).map(function (t) { return h("button.lt-chip", { type: "button", onclick: function () { ta.value = ta.value.replace(/\s*$/, "\n") + t.sql; run(); } }, t.t); });
    el.append(ta, h("div.lt-acts", LT.btn("Run", run, "primary"), LT.btn("Reset", function () { ta.value = cfg.start || ""; run(); })), tries.length ? h("div.lt-chips", h("b", "Add:"), tries) : "", out, h("h4", "Check one permission"), ask, mat);
    run();
  });

  /* ---------- sequences ---------- */
  LT.register("seq-sim", function (el, cfg) {
    var o = cfg.seq || {}, name = o.name || "trans_seq";
    var iS = LT.input(o.start != null ? o.start : 1000, { size: 6, label: "START WITH", type: "number" }), iI = LT.input(o.inc || 1, { size: 4, label: "INCREMENT BY", type: "number" });
    var iMin = LT.input(o.min != null ? o.min : 1, { size: 6, label: "MINVALUE", type: "number" }), iMax = LT.input(o.max != null ? o.max : 1005, { size: 6, label: "MAXVALUE", type: "number" });
    var cbC = h("input", { type: "checkbox", "aria-label": "CYCLE" }); cbC.checked = !!o.cycle;
    var iCache = LT.input(o.cache != null ? o.cache : 0, { size: 4, label: "CACHE (0 = NOCACHE)", type: "number" });
    var ddl = h("pre.lt-amsg"), big = h("div.lt-seq"), out = h("div"), hist = [], histBox = h("div");
    var S;
    function create() {
      var s = +iS.value, inc = +iI.value, mn = +iMin.value, mx = +iMax.value, cache = +iCache.value;
      ddl.textContent = "CREATE SEQUENCE " + name + "\n  START WITH " + s + "\n  INCREMENT BY " + inc + "\n  MINVALUE " + mn + "\n  MAXVALUE " + mx + "\n  " + (cbC.checked ? "CYCLE" : "NOCYCLE") + "\n  " + (cache > 1 ? "CACHE " + cache : "NOCACHE") + ";";
      hist = []; S = null;
      if (!inc) return msg(out, "ORA-04002: INCREMENT must be a non-zero integer", true);
      if (mn >= mx) return msg(out, "ORA-04004: MINVALUE must be less than MAXVALUE", true);
      if (s < mn || s > mx) return msg(out, s < mn ? "ORA-04006: START WITH cannot be less than MINVALUE" : "ORA-04008: START WITH cannot be more than MAXVALUE", true);
      if (cbC.checked && cache > 1 && cache > Math.ceil((mx - mn) / Math.abs(inc))) return msg(out, "ORA-04013: number to CACHE must be less than one cycle", true);
      if (cache === 1) return msg(out, "ORA-04010: the number of values to CACHE must be greater than 1", true);
      S = { next: s, cur: null, inc: inc, mn: mn, mx: mx, cache: cache, cached: 0, cycle: cbC.checked };
      big.textContent = "-"; msg(out, "Sequence created.", false); drawHist();
    }
    function nextval() {
      if (!S) return msg(out, "ORA-02289: sequence does not exist", true);
      var v = S.next;
      if (v > S.mx || v < S.mn) {
        if (!S.cycle) return msg(out, "SELECT " + name + ".NEXTVAL FROM dual;\nORA-08004: sequence " + name.toUpperCase() + ".NEXTVAL exceeds MAXVALUE and cannot be instantiated", true);
        v = S.inc > 0 ? S.mn : S.mx; msg(out, "The sequence passed MAXVALUE and CYCLE is on, so it starts again at MINVALUE (" + S.mn + "), not at START WITH.", false);
      } else out.innerHTML = "";
      S.cur = v; S.next = v + S.inc; if (S.cache > 1) { if (S.cached <= 0) S.cached = S.cache; S.cached--; }
      big.textContent = v; hist.push([name + ".NEXTVAL", v, ""]); drawHist();
    }
    function currval() { if (!S) return msg(out, "ORA-02289: sequence does not exist", true); if (S.cur === null) return msg(out, "SELECT " + name + ".CURRVAL FROM dual;\nORA-08002: sequence " + name.toUpperCase() + ".CURRVAL is not yet defined in this session", true); out.innerHTML = ""; hist.push([name + ".CURRVAL", S.cur, "same number again, no change"]); drawHist(); }
    function rollback() { if (!S) return; hist.push(["ROLLBACK", "-", "the numbers already taken are not given back"]); msg(out, "Rollback complete. The rows are gone, but the sequence does not go back: the next number leaves a gap. Gaps are normal with sequences.", false); drawHist(); }
    function restart() { if (!S) return; var lost = S.cache > 1 ? S.cached : 0; S.next += lost * S.inc; S.cached = 0; S.cur = null; hist.push(["(database restart)", "-", lost ? lost + " cached numbers lost" : "no cache, nothing lost"]); msg(out, lost ? "The instance restarted. The " + lost + " numbers still in the cache are lost, so the next NEXTVAL jumps ahead." : "With NOCACHE no numbers are lost on restart (but every NEXTVAL is slower).", false); drawHist(); }
    function drawHist() { histBox.innerHTML = ""; histBox.appendChild(atable(["Call", "Value", "Note"], hist.slice(-10).reverse())); }
    var race = h("div"), rs;
    function raceReset() { rs = { tbl: [[1000, "Keyboard"]], s1: null, s2: null, log: [] }; raceDraw(); }
    function raceStep(who, what) {
      var k = "s" + who;
      if (what === "read") { rs[k] = Math.max.apply(null, rs.tbl.map(function (r) { return r[0]; })) + 1; rs.log.push(["Session " + who, "SELECT MAX(tnum) + 1 FROM trans;", "gets " + rs[k]]); }
      if (what === "ins") {
        if (rs[k] === null) rs.log.push(["Session " + who, "INSERT ...", "read a number first"]);
        else if (rs.tbl.some(function (r) { return r[0] === rs[k]; })) rs.log.push(["Session " + who, "INSERT INTO trans VALUES (" + rs[k] + ", ...);", "ORA-00001: unique constraint violated"]);
        else { rs.tbl.push([rs[k], who === 1 ? "Mouse" : "Webcam"]); rs.log.push(["Session " + who, "INSERT INTO trans VALUES (" + rs[k] + ", ...);", "1 row created."]); rs[k] = null; }
      }
      raceDraw();
    }
    function raceDraw() { race.innerHTML = ""; race.append(atable(["Who", "Statement", "Result"], rs.log), atable(["tnum", "item"], rs.tbl, { caption: "trans" })); }
    [iS, iI, iMin, iMax, iCache].forEach(function (i) { i.addEventListener("change", create); }); cbC.addEventListener("change", create);
    el.append(h("div.lt-row", LT.field("START WITH", iS), LT.field("INCREMENT BY", iI), LT.field("MINVALUE", iMin), LT.field("MAXVALUE", iMax), h("label.lt-field", h("span", "CYCLE"), cbC), LT.field("CACHE", iCache)), ddl,
      h("div.lt-acts", LT.btn("NEXTVAL", nextval, "primary"), LT.btn("CURRVAL", currval), LT.btn("ROLLBACK", rollback), LT.btn("Restart database", restart), LT.btn("CREATE again", create)), big, out, histBox,
      h("h4", "Why not MAX + 1? Two sessions at once"), LT.note("Both sessions read the largest number before either inserts. Press: Session 1 read, Session 2 read, Session 1 insert, Session 2 insert."),
      h("div.lt-acts", LT.btn("Session 1 read", function () { raceStep(1, "read"); }), LT.btn("Session 2 read", function () { raceStep(2, "read"); }), LT.btn("Session 1 insert", function () { raceStep(1, "ins"); }), LT.btn("Session 2 insert", function () { raceStep(2, "ins"); }), LT.btn("Reset", raceReset)), race);
    create(); raceReset();
  });

  /* ---------- index or full scan ---------- */
  LT.register("index-sim", function (el, cfg) {
    var n = cfg.rows || 100000, per = cfg.perBlock || 50, fan = cfg.fanout || 200, sel = cfg.match || 1, idx = cfg.index !== false;
    var sN = LT.slider("Rows in the table", 3, 7, 1, Math.round(Math.log10(n)), function (v) { n = Math.pow(10, v); draw(); }, function (v) { return Math.pow(10, v).toLocaleString("en-US"); });
    var sM = LT.slider("Rows that match", 0, 6, 1, Math.max(0, Math.min(6, Math.round(Math.log10(sel)))), function (v) { sel = Math.pow(10, v); draw(); }, function (v) { return Math.pow(10, v).toLocaleString("en-US"); });
    var cb = h("input", { type: "checkbox", "aria-label": "Index exists" }); cb.checked = idx; cb.addEventListener("change", function () { idx = cb.checked; draw(); });
    var out = h("div"), sql = h("pre.lt-amsg");
    function draw() {
      var m = Math.min(sel, n), blocks = Math.ceil(n / per), height = Math.max(1, Math.ceil(Math.log(n) / Math.log(fan)));
      var leafExtra = Math.ceil(m / fan) - 1, viaIdx = height + Math.max(0, leafExtra) + Math.min(m, blocks), scan = blocks;
      var pick = !idx ? "scan" : viaIdx < scan ? "index" : "scan";
      sql.textContent = (idx ? "CREATE INDEX " + (typeof cfg.index === "string" ? cfg.index : "idx_" + (cfg.col || "city")) + " ON " + (cfg.table || "customer") + " (" + (cfg.col || "city") + ");\n" : "-- no index on " + (cfg.col || "city") + "\n") + "SELECT * FROM " + (cfg.table || "customer") + " WHERE " + (cfg.col || "city") + " = '" + (cfg.value || "Quetta") + "';";
      out.innerHTML = "";
      out.appendChild(LT.bars([["Full table scan", scan, pick === "scan" ? "on" : ""]].concat(idx ? [["Index lookup", viaIdx, pick === "index" ? "on" : ""]] : []), { fmt: function (v) { return Math.round(v).toLocaleString("en-US") + " blocks"; } }));
      out.appendChild(LT.note("The table has " + n.toLocaleString("en-US") + " rows in " + blocks.toLocaleString("en-US") + " blocks (" + per + " rows per block). " + (idx ? "The B-tree index is " + height + " levels deep, so finding the first match costs " + height + " block reads, plus up to one table block for each of the " + m.toLocaleString("en-US") + " matching row(s). " : "Without an index the database must read every block. ") + "<b>The optimizer would choose the " + (pick === "index" ? "index" : "full scan") + ".</b>" + (idx && pick === "scan" ? " When a large part of the table matches, reading it all in order is cheaper than jumping around through the index." : "") + " An index also costs space, and every INSERT, UPDATE and DELETE must update it."));
    }
    el.append(sN, sM, h("div.lt-row", h("label.lt-field", h("span", "Index on the column"), cb)), sql, out);
    draw();
  });
})();
