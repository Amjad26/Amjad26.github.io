/* sql.js: SQL playground on sql.js (SQLite in the browser) with dialect help and challenges, subquery stepper,
   SQL*Plus simulator and a MongoDB shell with challenges. Shared helpers live on LT.sqlk for the other sql* packs.
   Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("sql", [
    ".lt-sqlp textarea{min-height:7.5rem;font-family:var(--mono);font-size:.86rem}",
    ".lt-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.35rem 0 .6rem;align-items:center}",
    ".lt-chips>b{font-size:.8rem;color:var(--paper-dim);margin-right:.2rem}",
    ".lt-chip{font:inherit;font-size:.78rem;font-family:var(--mono);padding:.2rem .55rem;border:1px solid var(--line);border-radius:999px;background:var(--code-bg);color:var(--paper);cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".lt-chip:hover{border-color:var(--accent)}",
    ".lt-chip.ok{border-color:var(--teal);color:var(--teal)}",
    ".lt-sqlout{margin:.4rem 0}",
    ".lt-sqlout .lt-stmt{font-family:var(--mono);font-size:.76rem;color:var(--paper-dim);margin:.5rem 0 .1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".lt-sqlout .lt-msg{font-family:var(--mono);font-size:.82rem;margin:.15rem 0 .4rem}",
    ".lt-tbl td.nul{color:var(--paper-dim);font-style:italic}",
    ".lt-tbl tr.new td{background:color-mix(in srgb,var(--teal) 22%,transparent)}",
    ".lt-tbl tr.gone td{background:color-mix(in srgb,var(--rose) 18%,transparent);text-decoration:line-through}",
    ".lt-tbl td.chg{background:color-mix(in srgb,var(--accent) 30%,transparent);font-weight:700}",
    ".lt-tbl tr.miss td{background:color-mix(in srgb,var(--rose) 16%,transparent)}",
    ".lt-task{border:1px solid var(--line);border-radius:8px;padding:.55rem .7rem;margin:.5rem 0;background:color-mix(in srgb,var(--violet) 6%,transparent)}",
    ".lt-task p{margin:.2rem 0 .4rem}",
    ".lt-dial{font-size:.8rem;color:var(--paper-dim);margin:.3rem 0}",
    ".lt-dial li{margin:.1rem 0}",
    ".lt-hl{background:color-mix(in srgb,var(--accent) 35%,transparent);border-radius:3px}",
    ".lt-plus{font-family:var(--mono);font-size:.8rem;line-height:1.35;white-space:pre;overflow-x:auto;background:var(--code-bg);border:1px solid var(--line);border-radius:8px;padding:.55rem .7rem;margin:.4rem 0;max-height:28rem;overflow-y:auto}",
    ".lt-plus .e{color:var(--rose)} .lt-plus .c{color:var(--paper-dim)} .lt-plus .u{color:var(--teal)}",
    ".lt-vars{display:flex;flex-wrap:wrap;gap:.4rem .8rem}",
    ".lt-mshell{font-family:var(--mono);font-size:.8rem;white-space:pre-wrap;background:var(--code-bg);border:1px solid var(--line);border-radius:8px;padding:.55rem .7rem;max-height:26rem;overflow:auto}",
    ".lt-mshell .p{color:var(--teal)} .lt-mshell .e{color:var(--rose)}"
  ].join("\n"));

  /* ---------- engine and databases ---------- */
  var K = LT.sqlk = LT.sqlk || {};
  var engineP = null, textCache = {};
  K.engine = function () {
    if (engineP) return engineP;
    engineP = (window.initSqlJs ? Promise.resolve() : LT.script("vendor/sqljs/sql-wasm.js")).then(function () {
      return window.initSqlJs({ locateFile: function (f) { return LT.base + "../vendor/sqljs/" + f; } });
    });
    engineP.catch(function () { engineP = null; });
    return engineP;
  };
  K.get = function (url) {
    if (textCache[url]) return textCache[url];
    textCache[url] = new Promise(function (ok, bad) {
      var x = new XMLHttpRequest();
      x.open("GET", url);
      x.onload = function () { if (x.status === 200 || (x.status === 0 && x.responseText)) ok(x.responseText); else bad(new Error("status " + x.status)); };
      x.onerror = function () { bad(new Error("network")); };
      x.send();
    });
    textCache[url].catch(function () { delete textCache[url]; });
    return textCache[url];
  };
  // text of the starting database: a site file (assets/data/db/<name>.sql) plus extra setup SQL
  K.setupText = function (cfg) {
    var p = cfg.db ? K.get(LT.base + "../data/db/" + cfg.db + ".sql") : Promise.resolve("");
    return p.then(function (t) { return t + "\n" + (cfg.setup || ""); });
  };
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  K.now = function () { var d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds()); };
  // add helper functions SQLite lacks; ctx.seqs holds Oracle-style sequences
  K.prep = function (db, ctx) {
    var f = function (n, fn) { try { db.create_function(n, fn); } catch (e) { /* ignore */ } };
    f("ceiling", function (x) { return x == null ? null : Math.ceil(x); });
    f("mod", function (a, b) { return a == null || b == null ? null : (b === 0 ? a : a - b * Math.trunc(a / b)); });
    f("ln", function (x) { return x > 0 ? Math.log(x) : null; });
    f("getdate", function () { return K.now(); });
    f("sysdate", function () { return K.now(); });
    ctx.seqs = ctx.seqs || {};
    f("nextval", function (n) {
      var s = ctx.seqs[String(n).toUpperCase()];
      if (!s) throw "sequence " + n + " does not exist";
      var v = s.cur == null ? s.start : s.cur + s.inc;
      if (s.max != null && v > s.max) { if (s.cycle) v = s.min; else throw "sequence " + n + ".NEXTVAL goes above MAXVALUE and the sequence does not CYCLE"; }
      s.cur = v; s.used = true; return v;
    });
    f("currval", function (n) {
      var s = ctx.seqs[String(n).toUpperCase()];
      if (!s) throw "sequence " + n + " does not exist";
      if (!s.used) throw "sequence " + n + ".CURRVAL is not yet defined in this session (call NEXTVAL first)";
      return s.cur;
    });
    if (LT.sqlfn && LT.sqlfn.register) LT.sqlfn.register(db, ctx.dialect || "tsql");
    try { db.exec("PRAGMA foreign_keys = ON;"); } catch (e) { /* ignore */ }
  };
  // fresh database from cfg; resolves {db, ctx}
  K.open = function (cfg, ctx) {
    ctx = ctx || { dialect: cfg.dialect || "tsql" };
    var fn = ctx.dialect === "oracle" || ctx.dialect === "tsql" ? LT.load("sqlfn").catch(function () {}) : Promise.resolve();
    return Promise.all([K.engine(), K.setupText(cfg), fn]).then(function (r) {
      var db = new r[0].Database();
      ctx.seqs = {};
      K.prep(db, ctx);
      if (r[1].trim()) db.exec(r[1]);
      if (ctx.dialect === "oracle") { db.exec("BEGIN"); ctx.txn = true; }
      return { db: db, ctx: ctx };
    });
  };

  /* ---------- statement splitter ---------- */
  K.split = function (text) {
    var out = [], cur = "", i = 0, n = text.length, line = 1, startLine = 1, q = null;
    function push() { var s = cur.trim(); if (s) out.push({ sql: s, line: startLine }); cur = ""; }
    while (i < n) {
      var c = text[i];
      if (!cur.trim()) startLine = line;
      if (q) { cur += c; if (c === q) { if (text[i + 1] === q && q !== "]") { cur += q; i++; } else q = null; } if (c === "\n") line++; i++; continue; }
      if (c === "'" || c === '"') { q = c; cur += c; i++; continue; }
      if (c === "[") { q = "]"; cur += c; i++; continue; }
      if (c === "-" && text[i + 1] === "-") { while (i < n && text[i] !== "\n") i++; continue; }
      if (c === "/" && text[i + 1] === "*") { var e = text.indexOf("*/", i + 2); if (e < 0) e = n; for (var k = i; k < e; k++) if (text[k] === "\n") line++; i = e + 2; continue; }
      if (c === "\n") {
        line++;
        // a line that holds only GO (SSMS) or / (SQL*Plus) ends a batch
        var rest = text.slice(i + 1).match(/^[ \t]*(GO|\/)[ \t]*(?=\n|$)/i);
        if (rest) { cur += "\n"; push(); i += 1 + rest[0].length; continue; }
      }
      if (c === ";") {
        if (/^\s*CREATE\s+(TEMP\s+|TEMPORARY\s+)?TRIGGER\b/i.test(cur) && !/\bEND\s*$/i.test(cur)) { cur += c; i++; continue; }
        push(); i++; continue;
      }
      cur += c; i++;
    }
    push();
    return out;
  };

  /* ---------- dialect translation (one statement -> list of SQLite statements) ---------- */
  K.translate = function (sql, dialect, ctx) {
    var notes = [], s = sql.trim().replace(/;\s*$/, ""), m;
    function skip(why) { notes.push(why); return { list: [], notes: notes }; }
    if (/^(GO|USE\s+[\w\[\]]+)$/i.test(s)) return skip("<code>USE</code> and <code>GO</code> are SSMS commands; the playground has one database, so they are skipped.");
    if (/^(CREATE|DROP|ALTER)\s+DATABASE\b/i.test(s)) return skip("SQLite keeps one database per file, so <code>CREATE/DROP DATABASE</code> is skipped here. In SQL Server it works as shown on the page.");
    if (/^(GRANT|REVOKE|DENY)\b/i.test(s) || /^(CREATE|ALTER|DROP)\s+(LOGIN|USER|ROLE)\b/i.test(s) || /^(EXEC(UTE)?\s+)?sp_add\w*/i.test(s)) return skip("SQLite has no users or permissions, so <code>" + esc(s.split(/\s+/).slice(0, 2).join(" ")) + "</code> is skipped. It works in SQL Server and Oracle.");
    if (/^(BACKUP|RESTORE|DBCC)\b/i.test(s)) return skip("<code>" + esc(s.split(/\s+/)[0].toUpperCase()) + "</code> is a SQL Server command; SQLite cannot run it.");
    if (/^(DECLARE|SET\s+@|IF\s|WHILE\s|BEGIN\s+TRY|RAISERROR|EXEC(UTE)?\s+(?!sp_rename)\w)/i.test(s) && !/^IF\s+OBJECT_ID/i.test(s)) return skip("Variables, IF, WHILE and EXEC are T-SQL programming statements; SQLite cannot run them, so this statement is skipped.");
    if (/^(ENABLE|DISABLE)\s+TRIGGER\b|^ALTER\s+TABLE\s+[\w\[\]]+\s+(ENABLE|DISABLE)\s+TRIGGER/i.test(s)) return skip("SQLite cannot switch a trigger off; drop it instead (<code>DROP TRIGGER name</code>).");
    // sequences (Oracle)
    if ((m = s.match(/^CREATE\s+SEQUENCE\s+(\w+)([\s\S]*)$/i))) {
      var o = m[2], g = function (re, d) { var x = o.match(re); return x ? +x[1] : d; };
      var inc = g(/INCREMENT\s+BY\s+(-?\d+)/i, 1);
      ctx.seqs[m[1].toUpperCase()] = { start: g(/START\s+WITH\s+(-?\d+)/i, inc > 0 ? g(/MINVALUE\s+(-?\d+)/i, 1) : -1), inc: inc, max: /MAXVALUE\s+(-?\d+)/i.test(o) ? g(/MAXVALUE\s+(-?\d+)/i) : null, min: g(/MINVALUE\s+(-?\d+)/i, 1), cycle: /\bCYCLE\b/i.test(o) && !/\bNOCYCLE\b/i.test(o), cur: null, used: false };
      return { list: [], notes: notes, msg: "Sequence created.", seq: true };
    }
    if ((m = s.match(/^DROP\s+SEQUENCE\s+(\w+)$/i))) { delete ctx.seqs[m[1].toUpperCase()]; return { list: [], notes: notes, msg: "Sequence dropped.", seq: true }; }
    // sp_rename and RENAME
    if ((m = s.match(/^(?:EXEC(?:UTE)?\s+)?sp_rename\s+N?'([^']+)'\s*,\s*N?'([^']+)'(\s*,\s*N?'COLUMN')?$/i))) {
      var parts = m[1].replace(/[\[\]]/g, "").split(".");
      if (parts[0].toLowerCase() === "dbo") parts.shift();
      notes.push("<code>sp_rename</code> is SQL Server only; it was run as <code>ALTER TABLE … RENAME</code>.");
      s = parts.length > 1 || m[3] ? "ALTER TABLE " + parts[0] + " RENAME COLUMN " + parts[parts.length - 1] + " TO " + m[2] : "ALTER TABLE " + parts[0] + " RENAME TO " + m[2];
    }
    if ((m = s.match(/^RENAME\s+(\w+)\s+TO\s+(\w+)$/i))) s = "ALTER TABLE " + m[1] + " RENAME TO " + m[2];
    if ((m = s.match(/^TRUNCATE\s+TABLE\s+([\w\[\].]+)$/i))) { notes.push("SQLite has no <code>TRUNCATE</code>; <code>DELETE FROM " + esc(m[1]) + "</code> empties the table the same way here."); s = "DELETE FROM " + m[1]; }
    if ((m = s.match(/^IF\s+OBJECT_ID\s*\(\s*N?'([\w.\[\]]+)'[^)]*\)\s+IS\s+NOT\s+NULL\s+DROP\s+TABLE\s+[\w.\[\]]+$/i))) s = "DROP TABLE IF EXISTS " + m[1];
    // ALTER TABLE variants
    if ((m = s.match(/^ALTER\s+TABLE\s+([\w\[\].]+)\s+(ALTER\s+COLUMN|MODIFY)\b/i))) return skip("SQLite cannot change a column's type or size, so <code>" + esc(m[2].toUpperCase()) + "</code> is skipped. In SQL Server (<code>ALTER COLUMN</code>) and Oracle (<code>MODIFY</code>) it works as the page shows.");
    if (/^ALTER\s+TABLE\s+[\w\[\].]+\s+(ADD|DROP)\s+(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK)\b/i.test(s)) return skip("SQLite cannot add or drop a constraint on an existing table, so this is skipped. Put constraints in <code>CREATE TABLE</code> here; SQL Server and Oracle accept this statement.");
    if ((m = s.match(/^ALTER\s+TABLE\s+([\w\[\].]+)\s+(ADD|DROP)\s+(COLUMN\s+)?([\s\S]+)$/i))) {
      var body = m[4].trim(); if (body[0] === "(" && topSplit(body).length === 1 && body[body.length - 1] === ")") body = body.slice(1, -1);
      var cols = topSplit(body), act = m[2].toUpperCase();
      if (cols.length > 1) notes.push("SQLite adds or drops one column per statement, so this was split into " + cols.length + " statements.");
      return { list: cols.map(function (c) { return "ALTER TABLE " + m[1] + " " + act + " COLUMN " + c.replace(/^COLUMN\s+/i, ""); }), notes: notes };
    }
    if ((m = s.match(/^CREATE\s+OR\s+REPLACE\s+VIEW\s+(\w+)/i)) || (m = s.match(/^ALTER\s+VIEW\s+(\w+)/i))) {
      s = s.replace(/^(CREATE\s+OR\s+REPLACE|ALTER)\s+VIEW/i, "CREATE VIEW");
      return finish(["DROP VIEW IF EXISTS " + m[1], s]);
    }
    if (/^CREATE\s+OR\s+REPLACE\s+(PROCEDURE|FUNCTION|TRIGGER)/i.test(s) || /^CREATE\s+(PROCEDURE|PROC|FUNCTION)\b/i.test(s)) return skip("SQLite has no stored procedures or functions, so <code>CREATE PROCEDURE</code> is skipped. Run the SELECT inside it on its own to test it.");
    return finish([s]);

    function finish(list) {
      return { list: list.map(one), notes: notes };
    }
    function one(t) {
      // protect string literals
      var strs = [];
      t = t.replace(/\bDATE\s+'(\d{4}-\d\d-\d\d)'/gi, "'$1'").replace(/\bN'/g, "'");
      t = t.replace(/'(?:[^']|'')*'/g, function (x) { strs.push(x); return "\u0001" + (strs.length - 1) + "\u0001"; });
      var before = t;
      t = t.replace(/\[?dbo\]?\./gi, "");
      t = t.replace(/\b(INT|INTEGER|BIGINT|SMALLINT)\s+IDENTITY\s*(\(\s*\d+\s*,\s*\d+\s*\))?\s+(NOT\s+NULL\s+)?PRIMARY\s+KEY\b/gi, function () { notes.push("<code>IDENTITY</code> became <code>INTEGER PRIMARY KEY AUTOINCREMENT</code>, SQLite's way to number rows."); return "INTEGER PRIMARY KEY AUTOINCREMENT"; });
      t = t.replace(/\s+IDENTITY\s*(\(\s*\d+\s*,\s*\d+\s*\))?/gi, "");
      t = t.replace(/\(\s*MAX\s*\)/gi, "");
      var tm = t.match(/^(SELECT\s+(?:DISTINCT\s+)?)TOP\s*\(?\s*(\d+)\s*\)?\s+(PERCENT\s+)?/i);
      if (tm && !tm[3]) { t = tm[1] + t.slice(tm[0].length) + " LIMIT " + tm[2]; notes.push("<code>TOP " + tm[2] + "</code> (SQL Server) became <code>LIMIT " + tm[2] + "</code> at the end, as SQLite and MySQL write it. Oracle writes <code>FETCH FIRST " + tm[2] + " ROWS ONLY</code>."); }
      else if (tm) notes.push("SQLite has no <code>TOP … PERCENT</code>; use <code>LIMIT</code> with a row count.");
      var rn = t.match(/\s+(WHERE|AND)\s+ROWNUM\s*(<=|<)\s*(\d+)/i);
      if (rn) { var lim = +rn[3] - (rn[2] === "<" ? 1 : 0); t = t.replace(rn[0], rn[1].toUpperCase() === "WHERE" ? " WHERE 1=1" : ""); t += " LIMIT " + lim; notes.push("<code>ROWNUM</code> (Oracle) became <code>LIMIT " + lim + "</code>."); }
      t = t.replace(/\s+FETCH\s+FIRST\s+(\d+)\s+ROWS?\s+ONLY/i, " LIMIT $1");
      t = t.replace(/^SELECT\s+([\s\S]+?)\s+INTO\s+(\w+)\s+FROM\s+/i, function (x, a, b) { notes.push("<code>SELECT … INTO " + esc(b) + "</code> became <code>CREATE TABLE " + esc(b) + " AS SELECT …</code>."); return "CREATE TABLE " + b + " AS SELECT " + a + " FROM "; });
      t = t.replace(/\s+FROM\s+DUAL\b/gi, "");
      t = t.replace(/\bMINUS\b/gi, function () { notes.push("<code>MINUS</code> (Oracle) is written <code>EXCEPT</code> in SQLite and SQL Server."); return "EXCEPT"; });
      t = t.replace(/\bGETDATE\s*\(\s*\)/gi, "getdate()").replace(/\bSYSDATE\b(?!\s*\()/gi, "sysdate()").replace(/\bSYSTIMESTAMP\b/gi, "sysdate()").replace(/\bCURRENT_TIMESTAMP\b/gi, "getdate()");
      t = t.replace(/\b(DATEADD|DATEDIFF|DATENAME|DATEPART)\s*\(\s*([a-z]+)\s*,/gi, "$1('$2',");
      t = t.replace(/\bLEN\s*\(/gi, "LENGTH(").replace(/\bISNULL\s*\(/gi, "IFNULL(").replace(/\bNVL\s*\(/gi, "IFNULL(");
      t = t.replace(/\bSUBSTRING\s*\(/gi, "SUBSTR(").replace(/\bCEILING\s*\(/gi, "ceiling(");
      t = t.replace(/\b(\w+)\.(NEXTVAL|CURRVAL)\b/gi, function (x, a, b) { return b.toLowerCase() + "('" + a + "')"; });
      t = t.replace(/\bBEGIN\s+TRAN(SACTION)?\b/gi, "BEGIN TRANSACTION").replace(/\b(COMMIT|ROLLBACK)\s+TRAN\b/gi, "$1 TRANSACTION").replace(/^COMMIT\s+WORK$/i, "COMMIT");
      if (t !== before && !notes.length) notes.push("A few SQL Server / Oracle words were changed to their SQLite form before running.");
      return t.replace(/\u0001(\d+)\u0001/g, function (x, k) { return strs[+k]; });
    }
  };
  function topSplit(s) { // split on commas not inside brackets
    var out = [], d = 0, cur = "";
    for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) { out.push(cur.trim()); cur = ""; } else cur += c; }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  K.topSplit = topSplit;

  /* ---------- friendly error hints ---------- */
  K.hint = function (msg) {
    var m, t = String(msg || "");
    if ((m = t.match(/no such table: (\S+)/))) return "There is no table called <code>" + esc(m[1]) + "</code>. Check the spelling, or press Reset to bring back the sample tables.";
    if ((m = t.match(/no such column: (\S+)/))) return "<code>" + esc(m[1]) + "</code> is not a column of the tables in this query. Check the spelling and the table alias.";
    if ((m = t.match(/UNIQUE constraint failed: (\S+)/))) return "Duplicate value: <code>" + esc(m[1]) + "</code> must be unique (it is a primary key or UNIQUE column).";
    if ((m = t.match(/NOT NULL constraint failed: (\S+)/))) return "<code>" + esc(m[1]) + "</code> is NOT NULL, so it needs a value.";
    if (/FOREIGN KEY constraint failed/.test(t)) return "Foreign key check failed: the value has no matching row in the parent table, or child rows still point to the row you tried to remove.";
    if ((m = t.match(/CHECK constraint failed: (.+)/))) return "The value breaks the CHECK rule <code>" + esc(m[1]) + "</code>.";
    if ((m = t.match(/near "([^"]*)": syntax error/))) return "SQLite could not read the statement near <code>" + esc(m[1]) + "</code>. Look for a missing comma, quote or bracket, or a word SQLite does not know.";
    if (/incomplete input/.test(t)) return "The statement stops too early: a quote, bracket or END is missing.";
    if ((m = t.match(/(table|view|index|trigger) (\S+) already exists/))) return "A " + m[1] + " called <code>" + esc(m[2]) + "</code> already exists. Drop it first, or press Reset.";
    if ((m = t.match(/no such function: (\S+)/))) return "SQLite has no function <code>" + esc(m[1]) + "</code>. The page shows the SQL Server or Oracle name; see the notes for the SQLite form.";
    if (/misuse of aggregate/.test(t)) return "An aggregate such as SUM or COUNT cannot go in WHERE. Use HAVING after GROUP BY.";
    return "";
  };

  /* ---------- result tables ---------- */
  K.cell = function (v) { return v === null || v === undefined ? '<span class="nul">NULL</span>' : esc(typeof v === "number" ? LT.fmt(v, 6) : v); };
  K.grid = function (cols, rows, opts) {
    opts = opts || {};
    var max = opts.max || 200, t = h("table.lt-tbl");
    if (opts.caption) t.appendChild(h("caption", { html: opts.caption }));
    t.appendChild(h("thead", h("tr", cols.map(function (c) { return h("th", c); }))));
    var b = h("tbody");
    rows.slice(0, max).forEach(function (r, i) {
      var tr = h("tr" + (opts.rowCls && opts.rowCls[i] ? "." + opts.rowCls[i] : ""));
      r.forEach(function (v, j) { var td = h("td", { html: K.cell(v) }); if (v === null) td.className = "nul"; if (opts.cellCls && opts.cellCls[i] && opts.cellCls[i][j]) td.classList.add(opts.cellCls[i][j]); tr.appendChild(td); });
      b.appendChild(tr);
    });
    t.appendChild(b);
    var w = h("div.lt-tw", t);
    if (rows.length > max) w.appendChild(LT.note("Showing the first " + max + " of " + rows.length + " rows."));
    return w;
  };
  K.key = function (r) { return JSON.stringify(r.map(function (v) { return v === null || v === undefined ? null : typeof v === "number" ? +v.toFixed(6) : String(v); })); };
  // compare two result sets; returns {ok, msg, missing, extra}
  K.compare = function (mine, want, ordered) {
    if (!mine) return { ok: false, msg: "Your SQL did not return any rows to compare. End with a SELECT." };
    if (mine.cols.length !== want.cols.length) return { ok: false, msg: "Your result has " + mine.cols.length + " column(s); the task needs " + want.cols.length + " (" + want.cols.map(esc).join(", ") + ")." };
    var a = mine.rows.map(K.key), b = want.rows.map(K.key), cnt = {};
    b.forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; });
    var extra = [];
    a.forEach(function (k, i) { if (cnt[k]) cnt[k]--; else extra.push(mine.rows[i]); });
    var missing = [], c2 = {};
    a.forEach(function (k) { c2[k] = (c2[k] || 0) + 1; });
    b.forEach(function (k, i) { if (c2[k]) c2[k]--; else missing.push(want.rows[i]); });
    if (!missing.length && !extra.length) {
      if (ordered && a.join("|") !== b.join("|")) return { ok: false, msg: "You have the right rows, but in the wrong order. Check ORDER BY." };
      return { ok: true, msg: "Correct. Your result matches (" + b.length + " row" + (b.length === 1 ? "" : "s") + ")." };
    }
    return { ok: false, missing: missing, extra: extra, msg: "Not yet: " + (missing.length ? missing.length + " expected row(s) missing" : "") + (missing.length && extra.length ? ", " : "") + (extra.length ? extra.length + " row(s) that should not be there" : "") + "." };
  };
  // run statements on db; returns [{sql, cols, rows, msg, err, notes}]
  K.run = function (db, ctx, text, opts) {
    opts = opts || {};
    var out = [], parts = K.split(text);
    parts.forEach(function (p) {
      if (out.length && out[out.length - 1].err && opts.stopOnError) return;
      var tc = p.sql.replace(/;\s*$/, "").trim().match(/^(COMMIT|ROLLBACK)(\s+WORK|\s+TRAN(SACTION)?)?$/i);
      var ora = ctx.txn && ctx.dialect === "oracle";
      if (tc) {
        var w = tc[1].toUpperCase(), it0 = { sql: p.sql, line: p.line, notes: [], sets: [] };
        out.push(it0);
        try { db.exec(w); it0.msg = w === "COMMIT" ? "Commit complete." : "Rollback complete."; }
        catch (e) { it0.msg = w === "COMMIT" ? "Nothing to commit: outside a transaction each statement is saved at once." : "Nothing to roll back: outside a transaction each statement is saved at once. Start with BEGIN TRANSACTION to be able to undo."; }
        if (ora) try { db.exec("BEGIN"); } catch (e) { /* ignore */ }
        return;
      }
      if (ora && /^\s*(BEGIN\s+TRAN|SET\s+TRANSACTION|START\s+TRANSACTION)/i.test(p.sql)) { out.push({ sql: p.sql, line: p.line, notes: ["Oracle starts a transaction by itself, so this is not needed here."], sets: [], msg: "Skipped.", skipped: true }); return; }
      var tr = opts.translate === false ? { list: [p.sql], notes: [] } : K.translate(p.sql, ctx.dialect, ctx);
      var item = { sql: p.sql, line: p.line, notes: tr.notes, sets: [] };
      out.push(item);
      var ddl = ora && /^\s*(CREATE|ALTER|DROP|TRUNCATE|RENAME)\b/i.test(p.sql);
      if (ddl) { try { db.exec("COMMIT; BEGIN"); } catch (e) { /* ignore */ } item.notes.push("In Oracle a DDL statement commits the open transaction first (an implicit COMMIT); this playground does the same."); }
      if (tr.msg) { item.msg = tr.msg; return; }
      if (!tr.list.length) { item.msg = "Skipped."; item.skipped = true; return; }
      var desc = p.sql.match(/^\s*DESC(?:RIBE)?\s+([\w\[\]]+)\s*;?\s*$/i);
      if (desc) tr.list = ["SELECT name AS \"Column\", type AS \"Type\", CASE WHEN \"notnull\" OR pk THEN 'NOT NULL' ELSE '' END AS \"Null?\", CASE WHEN pk THEN 'PK' ELSE '' END AS \"Key\" FROM pragma_table_info('" + desc[1].replace(/[\[\]']/g, "") + "')"];
      var pr = p.sql.match(/^\s*PRINT\s+([\s\S]+?)\s*;?\s*$/i);
      if (pr) tr.list = ["SELECT " + K.translate(pr[1], ctx.dialect, ctx).list[0]];
      try {
        tr.list.forEach(function (q) {
          var before = db.getRowsModified ? db.getRowsModified() : 0;
          var res = db.exec(q);
          res.forEach(function (r) { item.sets.push({ cols: r.columns.map(function (c) { return c.replace(/^(nextval|currval)\('\w+'\)$/i, function (x, f) { return f.toUpperCase(); }); }), rows: r.values }); });
          if (!res.length) {
            if (/^\s*SELECT\b/i.test(q) || /^\s*WITH\b/i.test(q)) item.sets.push({ cols: colsOf(db, q), rows: [] });
            else item.changed = db.getRowsModified();
          }
          void before;
        });
        if (pr && item.sets[0]) { item.msg = String(item.sets[0].rows[0] ? item.sets[0].rows[0][0] : ""); item.sets = []; item.print = true; }
        if (desc && item.sets[0] && !item.sets[0].rows.length) throw new Error("no such table: " + desc[1]);
      } catch (e) { item.err = String(e.message || e); }
      if (ddl) try { db.exec("COMMIT; BEGIN"); } catch (e) { /* ignore */ }
    });
    return out;
  };
  function colsOf(db, q) { try { var st = db.prepare(q); var c = st.getColumnNames(); st.free(); return c; } catch (e) { return []; } }
  K.lastSet = function (items) { for (var i = items.length - 1; i >= 0; i--) { var it = items[i]; if (it.err) return null; if (it.sets.length) return it.sets[it.sets.length - 1]; } return null; };
  K.firstErr = function (items) { for (var i = 0; i < items.length; i++) if (items[i].err) return items[i]; return null; };
  // snapshot a table with rowids
  K.snap = function (db, t) {
    try { var r = db.exec("SELECT rowid AS __r, * FROM \"" + t.replace(/"/g, "") + "\""); return r.length ? { cols: r[0].columns.slice(1), rows: r[0].values } : { cols: colsOf(db, "SELECT * FROM \"" + t + "\""), rows: [] }; } catch (e) { return null; }
  };
  K.diff = function (t, a, b) {
    if (!b) return h("p.lt-note", { html: "Table <code>" + esc(t) + "</code> does not exist now." });
    var old = {}, rows = [], rc = [], cc = [];
    (a ? a.rows : []).forEach(function (r) { old[r[0]] = r; });
    var seen = {}, n = 0, ch = 0, del = 0;
    b.rows.forEach(function (r) {
      var o = old[r[0]]; seen[r[0]] = 1;
      rows.push(r.slice(1));
      if (!o) { rc.push("new"); cc.push(null); n++; return; }
      var cl = r.slice(1).map(function (v, j) { return a && a.cols.length === b.cols.length && K.key([v]) !== K.key([o[j + 1]]) ? "chg" : ""; });
      if (cl.some(Boolean)) ch++;
      rc.push(""); cc.push(cl);
    });
    if (a && a.cols.length === b.cols.length) a.rows.forEach(function (r) { if (!seen[r[0]]) { rows.push(r.slice(1)); rc.push("gone"); cc.push(null); del++; } });
    var cap = "<code>" + esc(t) + "</code> now: " + b.rows.length + " row(s)" + (a ? (n ? ", <span class='lt-good'>" + n + " new</span>" : "") + (ch ? ", " + ch + " changed" : "") + (del ? ", <span class='lt-badc'>" + del + " deleted</span>" : "") : "");
    return K.grid(b.cols, rows, { caption: cap, rowCls: rc, cellCls: cc });
  };
  // render run items
  K.render = function (host, items, opts) {
    opts = opts || {};
    host.innerHTML = "";
    var notes = [];
    items.forEach(function (it) {
      it.notes.forEach(function (n) { if (notes.indexOf(n) < 0) notes.push(n); });
      if (items.length > 1) host.appendChild(h("div.lt-stmt", it.sql.replace(/\s+/g, " ").slice(0, 110)));
      if (it.err) { host.appendChild(h("p.lt-errmsg", "Error: " + it.err)); var hi = K.hint(it.err); if (hi) host.appendChild(LT.note(hi)); return; }
      it.sets.forEach(function (s) { host.appendChild(s.rows.length ? K.grid(s.cols, s.rows, { caption: s.rows.length + " row" + (s.rows.length === 1 ? "" : "s") }) : h("p.lt-msg", "(0 rows) " + (s.cols.length ? "columns: " + s.cols.join(", ") : ""))); });
      if (it.msg) host.appendChild(h("p.lt-msg" + (it.print ? ".lt-good" : ""), it.msg));
      else if (!it.sets.length) host.appendChild(h("p.lt-msg", it.changed != null && /^\s*(INSERT|UPDATE|DELETE|REPLACE|TRUNCATE)/i.test(it.sql) ? "(" + it.changed + " row" + (it.changed === 1 ? "" : "s") + " affected)" : "Commands completed successfully."));
    });
    if (!items.length) host.appendChild(LT.note("Nothing to run. Type a statement first."));
    if (notes.length) host.appendChild(h("ul.lt-dial", notes.map(function (n) { return h("li", { html: n }); })));
  };

  /* ---------- SQL playground ---------- */
  LT.register("sql-play", function (el, cfg) {
    var ctx = { dialect: cfg.dialect || "tsql" }, db = null, ready = null, translate = cfg.translate !== false;
    var ta = h("textarea.lt-mono", { spellcheck: "false", "aria-label": "SQL editor", rows: 7 });
    ta.value = cfg.start || (cfg.tries && cfg.tries[0] ? cfg.tries[0].sql : "");
    var out = h("div.lt-sqlout", { "aria-live": "polite" }), err = LT.err(), tbls = h("div.lt-chips");
    var trBox = h("input", { type: "checkbox" }); trBox.checked = translate;
    trBox.addEventListener("change", function () { translate = trBox.checked; });
    function fresh() {
      if (db) { try { db.close(); } catch (e) { /* ignore */ } db = null; }
      err.textContent = ""; out.innerHTML = ""; out.appendChild(LT.note("Starting SQLite in your browser…"));
      ready = K.open(cfg, ctx).then(function (r) { db = r.db; showTables(true); return db; }, function (e) {
        out.innerHTML = ""; err.textContent = "SQLite did not start in this browser (" + (e && e.message || e) + "). Reload the page to try again.";
        ready = null; throw e;
      });
      return ready;
    }
    function tables() { try { var r = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name"); return r.length ? r[0].values : []; } catch (e) { return []; } }
    function showTables(first) {
      tbls.innerHTML = "";
      var list = tables();
      tbls.appendChild(h("b", list.length ? "Tables:" : "No tables yet."));
      list.forEach(function (t) {
        var n = 0; try { n = db.exec("SELECT COUNT(*) FROM \"" + t[0] + "\"")[0].values[0][0]; } catch (e) { /* ignore */ }
        tbls.appendChild(h("button.lt-chip", { type: "button", title: "Show the rows of " + t[0], onclick: function () { ta.value = "SELECT * FROM " + t[0] + ";"; run(); } }, t[0] + (t[1] === "view" ? " (view)" : "") + " · " + n));
      });
      if (first) { out.innerHTML = ""; out.appendChild(LT.note(list.length ? "Database ready. Click a table name to see its rows, or write SQL and press Run (Ctrl+Enter)." : "Database ready and empty. Start with CREATE TABLE.")); }
    }
    function run() {
      err.textContent = "";
      (ready || fresh()).then(function () {
        var watch = (cfg.watch || []).map(function (t) { return [t, K.snap(db, t)]; });
        var items = K.run(db, ctx, ta.value, { translate: translate });
        K.render(out, items);
        var dml = items.some(function (it) { return !it.err && /^\s*(INSERT|UPDATE|DELETE|ALTER|TRUNCATE|CREATE|DROP|EXEC|sp_)/i.test(it.sql); });
        if (dml) watch.forEach(function (w) { out.appendChild(K.diff(w[0], w[1], K.snap(db, w[0]))); });
        showTables(false);
      }).catch(function () { /* message already shown */ });
    }
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    var parts = [];
    if (cfg.note) parts.push(LT.note(cfg.note));
    parts.push(tbls, ta, h("div.lt-acts", LT.btn("Run", run, "primary"), LT.btn("Reset database", fresh), LT.btn("Clear editor", function () { ta.value = ""; ta.focus(); }),
      h("label.lt-dial", trBox, " Translate " + (ctx.dialect === "oracle" ? "Oracle" : "SQL Server") + " words for SQLite")));
    if (cfg.tries && cfg.tries.length) parts.push(h("div.lt-chips", h("b", "Try these:"), cfg.tries.map(function (t) {
      return h("button.lt-chip", { type: "button", title: t.sql, onclick: function () { ta.value = t.sql; run(); } }, t.t);
    })));
    if (cfg.tasks && cfg.tasks.length) parts.push(challenges(cfg, ctx, function () { return ta.value; }, function (v) { ta.value = v; }, function () { return translate; }));
    parts.push(err, out);
    el.append.apply(el, parts);
    fresh().catch(function () { /* shown */ });
  });

  // challenge box shared by sql-play and sub-step
  function challenges(cfg, ctx0, getSql, setSql, getTr) {
    var key = "lt-sqlc:" + location.pathname + ":" + (cfg.id || cfg.tasks[0].t.slice(0, 20));
    var done = {}; try { done = JSON.parse(LT.store(key) || "{}") || {}; } catch (e) { done = {}; }
    var i = 0, box = h("div.lt-task"), res = h("div"), sel;
    function label(k) { return (done[k] ? "✓ " : "") + "Challenge " + (k + 1); }
    function opts() { return cfg.tasks.map(function (t, k) { return [k, label(k)]; }); }
    sel = LT.select(opts(), 0, function () { i = +sel.value; draw(); }, "Challenge");
    var txt = h("p");
    function draw() { var t = cfg.tasks[i]; txt.innerHTML = "<b>Challenge " + (i + 1) + " of " + cfg.tasks.length + ".</b> " + t.t; res.innerHTML = ""; }
    function check() {
      var t = cfg.tasks[i]; res.innerHTML = ""; res.appendChild(LT.note("Checking on a fresh copy of the database…"));
      var c1 = { dialect: ctx0.dialect }, c2 = { dialect: ctx0.dialect };
      Promise.all([K.open(cfg, c1), K.open(cfg, c2)]).then(function (r) {
        var mine = K.run(r[0].db, c1, getSql(), { translate: getTr() }), want = K.run(r[1].db, c2, t.ref, { translate: true });
        var e = K.firstErr(mine), a, b;
        if (t.check) { a = e ? null : K.lastSet(K.run(r[0].db, c1, t.check)); b = K.lastSet(K.run(r[1].db, c2, t.check)); }
        else { a = K.lastSet(mine); b = K.lastSet(want); }
        r[0].db.close(); r[1].db.close();
        res.innerHTML = "";
        if (e) { res.appendChild(h("p.lt-errmsg", "Your SQL stopped with an error: " + e.err)); var hi = K.hint(e.err); if (hi) res.appendChild(LT.note(hi)); return; }
        if (!b) { res.appendChild(h("p.lt-errmsg", "The checker could not run this task.")); return; }
        var c = K.compare(a, b, t.order);
        res.appendChild(h("p", { html: '<b class="' + (c.ok ? "lt-good" : "lt-badc") + '">' + c.msg + "</b>" + (t.check && c.ok ? " (checked with <code>" + esc(t.check) + "</code>)" : "") }));
        if (c.ok) { done[i] = 1; LT.store(key, JSON.stringify(done)); sel.options[i].textContent = label(i); }
        if (c.missing && c.missing.length) res.appendChild(K.grid(b.cols, c.missing, { caption: "Expected but missing", rowCls: c.missing.map(function () { return "miss"; }) }));
        if (c.extra && c.extra.length) res.appendChild(K.grid(a.cols, c.extra, { caption: "In your result but not expected", rowCls: c.extra.map(function () { return "gone"; }) }));
        if (!c.ok && t.check) res.appendChild(LT.note("This task changes data, so the checker runs <code>" + esc(t.check) + "</code> after your SQL and after the model answer, and compares the two."));
      }, function (e) { res.innerHTML = ""; res.appendChild(h("p.lt-errmsg", "SQLite did not start: " + (e && e.message || e))); });
    }
    function answer() { var t = cfg.tasks[i]; res.innerHTML = ""; res.appendChild(h("pre.lt-out", t.ref)); res.appendChild(h("div.lt-acts", LT.btn("Put it in the editor", function () { setSql(t.ref); }))); }
    box.append(h("div.lt-row", sel, LT.btn("Check my answer", check, "primary"), LT.btn("Show an answer", answer)), txt, res);
    draw();
    return box;
  }
  K.challenges = challenges;

  /* ---------- subquery stepper ---------- */
  function findSub(q) { // innermost "(SELECT" ... ")" outside quotes; returns {a, b} (a at "(", b after ")")
    var stack = [], best = null, qs = null;
    for (var i = 0; i < q.length; i++) {
      var c = q[i];
      if (qs) { if (c === qs) qs = null; continue; }
      if (c === "'" || c === '"') { qs = c; continue; }
      if (c === "(") stack.push({ a: i, sel: /^\(\s*SELECT\b/i.test(q.slice(i, i + 20)), inner: false });
      else if (c === ")" && stack.length) {
        var top = stack.pop();
        if (top.sel && !top.inner && !best) best = { a: top.a, b: i + 1 };
        if (top.sel || top.inner) stack.forEach(function (s) { s.inner = true; });
      }
    }
    return best;
  }
  function lit(v) { return v === null ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; }
  LT.register("sub-step", function (el, cfg) {
    var ctx = { dialect: cfg.dialect || "tsql" }, presets = cfg.presets || [];
    var ta = h("textarea.lt-mono", { rows: 5, spellcheck: "false", "aria-label": "Query with a subquery" });
    ta.value = presets[0] ? presets[0].sql : "";
    var view = h("div"), expl = h("div.lt-explain"), err = LT.err(), frames = [], pl;
    var sel = presets.length ? LT.select(presets.map(function (p, k) { return [k, p.t]; }), 0, function () { ta.value = presets[+sel.value].sql; build(); }, "Example") : null;
    function hl(q, a, b) { return esc(q.slice(0, a)) + '<span class="lt-hl">' + esc(q.slice(a, b)) + "</span>" + esc(q.slice(b)); }
    function build() {
      err.textContent = "";
      K.open(cfg, ctx).then(function (r) {
        var db = r.db, q = ta.value.trim().replace(/;\s*$/, ""), guard = 0;
        frames = [{ code: esc(q), text: "This is the whole statement. The database works from the inside out: the innermost subquery runs first." }];
        var sub;
        while ((sub = findSub(q)) && guard++ < 6) {
          var inner = q.slice(sub.a + 1, sub.b - 1).trim(), before = q.slice(0, sub.a).replace(/\s+$/, "");
          var items = K.run(db, ctx, inner, {}), e = K.firstErr(items), set = K.lastSet(items);
          if (e) {
            var col = (e.err.match(/no such column: (\S+)/) || [])[1];
            if (col) { correlated(db, q, sub, inner, col); break; }
            frames.push({ code: hl(q, sub.a, sub.b), text: "The subquery does not run: " + esc(e.err) });
            break;
          }
          var vals = set.rows.map(function (r) { return r[0]; });
          frames.push({ code: hl(q, sub.a, sub.b), table: set, text: "Step: run the inner query on its own. It returns " + set.rows.length + " row(s) and " + set.cols.length + " column(s)." });
          var rep, why, at = sub.a;
          if (/\bNOT\s+EXISTS$/i.test(before) || /\bEXISTS$/i.test(before)) {
            var not = /\bNOT\s+EXISTS$/i.test(before), has = set.rows.length > 0;
            var st = before.length - (not ? before.match(/NOT\s+EXISTS$/i)[0].length : 6);
            rep = (has !== not) ? "(1 = 1)" : "(1 = 0)";
            q = q.slice(0, st) + rep + q.slice(sub.b); at = st;
            why = (not ? "NOT EXISTS" : "EXISTS") + " only asks whether the subquery found any row. It found " + set.rows.length + ", so the test is " + (has !== not ? "TRUE" : "FALSE") + " for every row.";
          } else if (/\b(FROM|JOIN)$/i.test(before)) { frames.push({ code: hl(q, sub.a, sub.b), text: "This subquery sits in FROM, so its result is used as a temporary table by the outer query." }); break; }
          else if (/\b(ANY|ALL|SOME)$/i.test(before)) { frames.push({ code: hl(q, sub.a, sub.b), table: set, text: "SQLite has no ANY or ALL. Rewrite <code>&gt; ALL (…)</code> as <code>&gt; (SELECT MAX(…) …)</code> and <code>&gt; ANY (…)</code> with MIN." }); break; }
          else if (/\bIN$/i.test(before)) {
            if (set.cols.length !== 1) { frames.push({ code: hl(q, sub.a, sub.b), text: "A subquery after IN must return exactly one column." }); break; }
            if (!vals.length) { frames.push({ code: hl(q, sub.a, sub.b), text: "The list is empty, so <code>IN (…)</code> is FALSE for every row (and <code>NOT IN</code> is TRUE)." }); break; }
            rep = "(" + vals.map(lit).join(", ") + ")"; q = q.slice(0, sub.a) + rep + q.slice(sub.b);
            why = "The list of values replaces the subquery. " + (/\bNOT\s+IN$/i.test(before) && vals.indexOf(null) >= 0 ? "Careful: the list holds a NULL, so NOT IN can never be TRUE." : "");
          } else {
            if (set.cols.length !== 1) { frames.push({ code: hl(q, sub.a, sub.b), text: "A subquery used as a single value must return one column." }); break; }
            if (set.rows.length > 1) { frames.push({ code: hl(q, sub.a, sub.b), table: set, text: "This subquery returns " + set.rows.length + " rows where one value is needed. SQL Server and Oracle stop with an error (more than one row returned); SQLite quietly takes the first row. Use IN, or make the subquery return one row." }); break; }
            rep = set.rows.length ? lit(vals[0]) : "NULL"; q = q.slice(0, sub.a) + rep + q.slice(sub.b);
            why = "The single value " + esc(rep) + " replaces the subquery" + (set.rows.length ? "." : " (no row came back, so the value is NULL).");
          }
          frames.push({ code: hl(q, at, at + rep.length), text: why });
        }
        var fin = K.run(db, ctx, ta.value, {}), fe = K.firstErr(fin), fs = K.lastSet(fin);
        if (fe) frames.push({ code: esc(ta.value.trim()), text: "Error: " + esc(fe.err) + " " + K.hint(fe.err) });
        else if (fs) frames.push({ code: esc(q), table: fs, text: "Now the outer query runs with those values. This is the final result (" + fs.rows.length + " row(s))." });
        else {
          var t = (ta.value.match(/^\s*(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+(\w+)/i) || [])[1], s2 = t ? K.snap(db, t) : null;
          frames.push({ code: esc(q), table: s2 ? { cols: s2.cols, rows: s2.rows.map(function (r) { return r.slice(1); }) } : null, text: "The outer statement runs and changes " + fin[fin.length - 1].changed + " row(s)." + (t ? " Here is " + esc(t) + " afterwards." : "") });
        }
        db.close();
        pl.reset(frames.length);
      }, function (e) { err.textContent = "SQLite did not start: " + (e && e.message || e); });
    }
    function correlated(db, q, sub, inner, col) {
      var outer = q.slice(0, sub.a) + q.slice(sub.b), fm = outer.match(/\bFROM\s+(\w+)(?:\s+(?:AS\s+)?(?!WHERE|GROUP|ORDER|JOIN|INNER|LEFT)(\w+))?/i);
      frames.push({ code: hl(q, sub.a, sub.b), text: "This subquery uses <code>" + esc(col) + "</code>, a column of the outer query. It is <b>correlated</b>: it cannot run alone, so the database runs it again for every outer row." });
      if (!fm) return;
      var alias = fm[2] || fm[1], rs = db.exec("SELECT * FROM " + fm[1] + " LIMIT 6");
      if (!rs.length) return;
      var cols = rs[0].columns;
      rs[0].values.forEach(function (row, k) {
        var q2 = inner.replace(new RegExp("\\b" + alias + "\\.(\\w+)\\b", "gi"), function (x, c) { var j = cols.map(function (s) { return s.toLowerCase(); }).indexOf(c.toLowerCase()); return j < 0 ? x : lit(row[j]); });
        var it = K.run(db, { dialect: "tsql", seqs: {} }, q2, { translate: false }), s = K.lastSet(it);
        frames.push({ code: esc(q2), table: s, text: "Outer row " + (k + 1) + " (" + esc(cols.slice(0, 3).map(function (c, j) { return c + " = " + row[j]; }).join(", ")) + "): the inner query uses this row's values" + (s && s.rows.length === 1 && s.cols.length === 1 ? " and gives " + esc(String(s.rows[0][0])) + "." : ".") });
      });
      frames.push({ code: esc(q), text: "…and so on for every outer row. Each outer row is kept or dropped using its own inner result." });
    }
    pl = LT.player({ frames: 1, ms: 1400, render: function (i) {
      var f = frames[i]; view.innerHTML = ""; if (!f) return;
      view.appendChild(h("pre.lt-out", { html: f.code }));
      if (f.table) view.appendChild(f.table.rows.length ? K.grid(f.table.cols, f.table.rows) : LT.note("(no rows)"));
      expl.innerHTML = f.text;
    } });
    el.append(sel ? LT.row(LT.field("Example", sel)) : "", ta, h("div.lt-acts", LT.btn("Step through", build, "primary")), err, pl.el, expl, view);
    if (cfg.tasks) el.appendChild(challenges(cfg, ctx, function () { return ta.value; }, function (v) { ta.value = v; }, function () { return true; }));
    build();
  });

  /* ---------- SQL*Plus simulator ---------- */
  var MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  function oraDate(v) { var m = String(v).match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? m[3] + "-" + MON[+m[2] - 1] + "-" + m[1].slice(2) : v; }
  function numFmt(v, f) { // SQL*Plus number format such as 999,990.99 or $9,999
    var dol = f.indexOf("$") >= 0, g = f.replace(/\$/g, ""), dot = g.indexOf("."), dec = dot < 0 ? 0 : g.length - dot - 1;
    var w = f.length + 1, x = Math.abs(v), s = x.toFixed(dec), ip = s.split(".")[0], fp = s.split(".")[1];
    var intMask = (dot < 0 ? g : g.slice(0, dot)), digits = intMask.replace(/,/g, "").length;
    if (ip.length > digits) return new Array(w + 1).join("#");
    if (ip === "0" && intMask.indexOf("0") < 0 && dec) ip = "";
    var zi = intMask.replace(/,/g, "").indexOf("0"); if (zi >= 0) while (ip.length < digits - zi) ip = "0" + ip;
    var out = "", k = ip.length - 1;
    for (var i = intMask.length - 1; i >= 0 && k >= 0; i--) { if (intMask[i] === ",") out = "," + out; else out = ip[k--] + out; }
    out = out.replace(/^,/, "");
    var r = (v < 0 ? "-" : "") + (dol ? "$" : "") + out + (dec ? "." + fp : "");
    return r;
  }
  LT.register("sqlplus", function (el, cfg) {
    var ctx = { dialect: "oracle" }, presets = cfg.presets || [];
    var ta = h("textarea.lt-mono", { rows: 9, spellcheck: "false", "aria-label": "SQL*Plus script" });
    ta.value = presets[0] ? presets[0].sql : (cfg.start || "");
    var varBox = h("div.lt-vars"), out = h("div.lt-plus", { "aria-live": "polite" }), err = LT.err(), asks = [], inputs = [];
    var sel = presets.length > 1 ? LT.select(presets.map(function (p, k) { return [k, p.t]; }), 0, function () { ta.value = presets[+sel.value].sql; scan(); }, "Script") : null;
    // find every value SQL*Plus would ask for, in order
    function scan() {
      var defs = {}, list = [];
      (cfg.define ? Object.keys(cfg.define) : []).forEach(function (k) { defs[k.toUpperCase()] = 1; });
      ta.value.split("\n").forEach(function (ln) {
        var a = ln.match(/^\s*ACC(?:EPT)?\s+(\w+)(?:.*?\bPROMPT\s+['"]([^'"]*)['"])?/i);
        if (a) { list.push({ name: a[1], prompt: a[2] != null ? a[2] : "", kind: "accept" }); defs[a[1].toUpperCase()] = 1; return; }
        var d = ln.match(/^\s*DEF(?:INE)?\s+(\w+)\s*=/i); if (d) { defs[d[1].toUpperCase()] = 1; return; }
        var u = ln.match(/^\s*UNDEF(?:INE)?\s+(\w+)/i); if (u) { delete defs[u[1].toUpperCase()]; return; }
        if (/^\s*(REM|--|PROMPT)/i.test(ln)) return;
        ln.replace(/(&&?)(\w+)\.?/g, function (x, amp, n) {
          if (defs[n.toUpperCase()]) return x;
          list.push({ name: n, prompt: "Enter value for " + n.toLowerCase() + ": ", kind: amp });
          if (amp === "&&") defs[n.toUpperCase()] = 1;
          return x;
        });
      });
      var old = inputs.map(function (i) { return i.value; });
      asks = list; varBox.innerHTML = ""; inputs = [];
      list.forEach(function (a, k) {
        var v = old[k] != null ? old[k] : (cfg.vals && cfg.vals[k] != null ? cfg.vals[k] : "");
        var inp = LT.input(v, { size: 12, label: a.prompt });
        inputs.push(inp);
        varBox.appendChild(LT.field((a.prompt || a.name).replace(/:\s*$/, "") + (a.kind === "&" ? " (&)" : a.kind === "&&" ? " (&&)" : ""), inp));
      });
      if (!list.length) varBox.appendChild(LT.note("This script asks for no input values."));
    }
    var timer; ta.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(scan, 400); });
    function run() {
      err.textContent = "";
      K.open(cfg, ctx).then(function (r) { exec(r.db); r.db.close(); }, function (e) { err.textContent = "SQLite did not start: " + (e && e.message || e); });
    }
    function exec(db) {
      var o = [], set = { verify: true, feedback: 6, heading: true, echo: false, pagesize: 14, linesize: 80 }, defs = {}, colf = {}, brk = null, comp = [], ai = 0, buf = "", bufLine = 0;
      Object.keys(cfg.define || {}).forEach(function (k) { defs[k.toUpperCase()] = String(cfg.define[k]); });
      function put(t, c) { o.push(c ? '<span class="' + c + '">' + esc(t) + "</span>" : esc(t)); }
      function next() { var v = inputs[ai] ? inputs[ai].value : ""; ai++; return v; }
      function subst(line, n) {
        if (line.indexOf("&") < 0) return line;
        var nl = line.replace(/(&&?)(\w+)\.?/g, function (x, amp, name) {
          var k = name.toUpperCase();
          if (defs[k] != null) return defs[k];
          var a = asks[ai], v = next();
          put((a ? a.prompt : "Enter value for " + name.toLowerCase() + ": ") + v, "u");
          if (amp === "&&") defs[k] = v;
          return v;
        });
        if (set.verify && nl !== line) { put("old " + pad(n, 3) + ": " + line); put("new " + pad(n, 3) + ": " + nl); }
        return nl;
      }
      var lines = ta.value.split("\n");
      for (var n = 0; n < lines.length; n++) {
        var raw = lines[n], ln = raw.trim();
        if (!buf) {
          if (!ln) continue;
          var m;
          if (/^(REM(ARK)?\b|--)/i.test(ln)) continue;
          if (/^(SET\s+SERVEROUTPUT|SPOOL|CLEAR\s+(SCREEN|SCR)|CL\s+SCR|CONN|CONNECT|EXIT|QUIT|ALTER\s+SESSION|SHOW\b|TTITLE|BTITLE|START\b|@)/i.test(ln)) { if (/^(EXIT|QUIT)/i.test(ln)) { put("Disconnected.", "c"); break; } if (/^SPOOL\s+(?!OFF)/i.test(ln)) put("(SPOOL would now copy the output to a file)", "c"); continue; }
          if ((m = ln.match(/^SET\s+(\w+)\s+(\S+)/i))) {
            var k = m[1].toUpperCase(), v = m[2].toUpperCase();
            if (/^VER/.test(k)) set.verify = v === "ON"; else if (/^FEED/.test(k)) set.feedback = v === "OFF" ? 1e9 : v === "ON" ? 1 : +v || 6; else if (/^HEA/.test(k)) set.heading = v === "ON"; else if (/^ECHO/.test(k)) set.echo = v === "ON"; else if (/^PAGES/.test(k)) set.pagesize = +v; else if (/^LIN/.test(k)) set.linesize = +v;
            continue;
          }
          if ((m = ln.match(/^ACC(?:EPT)?\s+(\w+)/i))) { var a2 = asks[ai], val = next(); put((a2 ? a2.prompt : "") + val, "u"); defs[m[1].toUpperCase()] = val; continue; }
          if ((m = ln.match(/^DEF(?:INE)?\s+(\w+)\s*=\s*['"]?(.*?)['"]?\s*$/i))) { defs[m[1].toUpperCase()] = m[2]; continue; }
          if ((m = ln.match(/^UNDEF(?:INE)?\s+(\w+)/i))) { delete defs[m[1].toUpperCase()]; continue; }
          if ((m = ln.match(/^PRO(?:MPT)?\b\s?(.*)$/i))) { put(subst(m[1], n + 1)); continue; }
          if ((m = ln.match(/^COL(?:UMN)?\s+(\w+)(.*)$/i))) {
            var c = colf[m[1].toUpperCase()] = colf[m[1].toUpperCase()] || {}, rest = m[2];
            var hd = rest.match(/HEA(?:DING)?\s+(['"])(.*?)\1/i); if (hd) c.head = hd[2];
            var fm = rest.match(/FOR(?:MAT)?\s+(\S+)/i); if (fm) c.fmt = fm[1].toUpperCase();
            if (/\bCLEAR\b/i.test(rest)) delete colf[m[1].toUpperCase()];
            continue;
          }
          if ((m = ln.match(/^BRE(?:AK)?\s+ON\s+(\w+)(?:\s+SKIP\s+(\d+))?/i))) { brk = { col: m[1].toUpperCase(), skip: m[2] ? +m[2] : 0 }; continue; }
          if ((m = ln.match(/^COMP(?:UTE)?\s+((?:SUM|AVG|COUNT|MIN|MAX|NUMBER)(?:\s+(?:SUM|AVG|COUNT|MIN|MAX|NUMBER))*)\s+(?:LABEL\s+\S+\s+)?OF\s+([\w\s,]+?)\s+ON\s+(\w+)/i))) {
            m[2].split(/[\s,]+/).forEach(function (cn) { if (cn) comp.push({ fns: m[1].toUpperCase().split(/\s+/), col: cn.toUpperCase(), on: m[3].toUpperCase() }); });
            continue;
          }
          if (/^CLEAR\s+(BREAKS?|COMPUTES?|COLUMNS?)/i.test(ln)) { if (/BRE/i.test(ln)) brk = null; if (/COMP/i.test(ln)) comp = []; if (/COL/i.test(ln)) colf = {}; continue; }
          if ((m = ln.match(/^DESC(?:RIBE)?\s+(\w+)/i))) { describe(db, m[1]); continue; }
          if (/^(DECLARE|BEGIN)\b/i.test(ln)) { put("(PL/SQL blocks are not simulated here. Run this part in SQL*Plus.)", "c"); while (n < lines.length && lines[n].trim() !== "/") n++; continue; }
          bufLine = n + 1;
        }
        var sl = subst(raw, n + 1);
        if (/^\s*\/\s*$/.test(sl)) { if (buf.trim()) { stmt(db, buf); buf = ""; } continue; }
        buf += sl + "\n";
        if (/;\s*$/.test(sl)) { if (set.echo) put("SQL> " + buf.trim(), "c"); stmt(db, buf); buf = ""; }
      }
      if (buf.trim()) put("(The last statement has no ; at the end, so SQL*Plus is still waiting for more lines.)", "c");
      out.innerHTML = o.join("\n") || '<span class="c">(no output)</span>';
      void bufLine;

      function stmt(db, text) {
        var s = text.trim().replace(/;\s*$/, ""), verb = (s.match(/^\s*(\w+)(?:\s+(\w+))?/) || []), v1 = (verb[1] || "").toUpperCase(), v2 = (verb[2] || "").toUpperCase();
        if (v1 === "SAVEPOINT") { try { db.exec(s); } catch (e) { /* ignore */ } put("Savepoint created."); put(""); return; }
        var items = K.run(db, ctx, s + ";", {});
        items.forEach(function (it) {
          if (it.err) { put("ERROR at line 1:", "e"); put(ora(it.err, v1), "e"); return; }
          if (it.msg && it.msg !== "Skipped.") { put(/^Nothing/.test(it.msg) ? (v1 === "COMMIT" ? "Commit complete." : "Rollback complete.") : it.msg); return; }
          if (it.sets.length) { it.sets.forEach(function (st) { table(db, st, s); }); return; }
          var n2 = it.changed || 0, pl = n2 === 1 ? "row" : "rows";
          var msg = { INSERT: n2 + " " + pl + " created.", UPDATE: n2 + " " + pl + " updated.", DELETE: n2 + " " + pl + " deleted.", TRUNCATE: "Table truncated.", GRANT: "Grant succeeded.", REVOKE: "Revoke succeeded.", RENAME: "Table renamed." }[v1];
          if (!msg) { var obj = v2 === "OR" ? "VIEW" : v2 === "UNIQUE" ? "INDEX" : v2; msg = (obj.charAt(0) + obj.slice(1).toLowerCase()) + " " + { CREATE: "created.", ALTER: "altered.", DROP: "dropped." }[v1]; }
          put(msg);
          if (it.skipped) put("(" + it.notes.join(" ").replace(/<[^>]+>/g, "") + ")", "c");
        });
        put("");
      }
      function ora(e, v) {
        var m;
        if (/no such table/.test(e)) return "ORA-00942: table or view does not exist";
        if ((m = e.match(/no such column: (\S+)/))) return 'ORA-00904: "' + m[1].toUpperCase() + '": invalid identifier';
        if (/UNIQUE constraint failed/.test(e)) return "ORA-00001: unique constraint violated";
        if ((m = e.match(/NOT NULL constraint failed: (\w+)\.(\w+)/))) return 'ORA-01400: cannot insert NULL into ("' + m[1].toUpperCase() + '"."' + m[2].toUpperCase() + '")';
        if (/FOREIGN KEY/.test(e)) return v === "DELETE" ? "ORA-02292: integrity constraint violated - child record found" : "ORA-02291: integrity constraint violated - parent key not found";
        if (/CHECK constraint/.test(e)) return "ORA-02290: check constraint violated";
        if ((m = e.match(/has (\d+) columns but (\d+) values/))) return +m[2] < +m[1] ? "ORA-00947: not enough values" : "ORA-00913: too many values";
        if (/already exists/.test(e)) return "ORA-00955: name is already used by an existing object";
        return "Error (SQLite said: " + e + ")";
      }
      function describe(db, t) {
        var r; try { r = db.exec("SELECT name, \"notnull\", pk, type FROM pragma_table_info('" + t + "')"); } catch (e) { r = []; }
        if (!r.length) { put("ERROR:", "e"); put("ORA-04043: object " + t.toUpperCase() + " does not exist", "e"); put(""); return; }
        put(" Name                                      Null?    Type");
        put(" ----------------------------------------- -------- ----------------------------");
        r[0].values.forEach(function (x) { put(" " + rpad(x[0].toUpperCase(), 42) + rpad(x[1] || x[2] ? "NOT NULL" : "", 9) + String(x[3]).toUpperCase()); });
        put("");
      }
      function table(db, st, sql) {
        var types = typeMap(db, sql), cols = st.cols.map(function (c, j) {
          var key = c.toUpperCase(), f = colf[key] || {}, ty = types[key] || "", isNum = st.rows.length ? st.rows.every(function (r) { return r[j] === null || typeof r[j] === "number"; }) && st.rows.some(function (r) { return r[j] !== null; }) : /NUM|INT|DEC/.test(ty);
          var head = (f.head || key).split("|"), w;
          var show = function (v) {
            if (v === null) return "";
            if (/DATE/.test(ty) && !f.fmt) return oraDate(v);
            if (f.fmt && f.fmt[0] !== "A" && typeof v === "number") return numFmt(v, f.fmt);
            return typeof v === "number" ? LT.fmt(v, 10) : String(v);
          };
          var vals = st.rows.map(function (r) { return show(r[j]); });
          if (f.fmt && f.fmt[0] === "A") w = +f.fmt.slice(1) || 10;
          else if (isNum) w = Math.max(f.fmt ? f.fmt.length + 1 : 10, 1);
          else { var dl = (ty.match(/\((\d+)\)/) || [])[1]; w = dl ? +dl : (/DATE/.test(ty) ? 9 : Math.max.apply(null, vals.map(function (s) { return s.length; }).concat([1]))); }
          w = Math.max(w, isNum ? Math.max.apply(null, head.map(function (x) { return x.length; })) : 1);
          return { key: key, head: head, w: w, num: isNum, vals: vals };
        });
        var bi = brk ? cols.map(function (c) { return c.key; }).indexOf(brk.col) : -1;
        if (!st.rows.length) { put("no rows selected"); return; }
        if (set.heading && set.pagesize !== 0) {
          var hl = Math.max.apply(null, cols.map(function (c) { return c.head.length; }));
          for (var k = 0; k < hl; k++) put(cols.map(function (c) { var t = (c.head[k] || ""); t = c.num ? t : t.slice(0, c.w); return c.num ? lpad(t, c.w) : rpad(t, c.w); }).join(" ").replace(/\s+$/, ""));
          put(cols.map(function (c) { return new Array(c.w + 1).join("-"); }).join(" "));
        }
        var last, grp = [];
        st.rows.forEach(function (r, i) {
          var bv = bi >= 0 ? K.key([r[bi]]) : null;
          if (bi >= 0 && i && bv !== last) { flush(grp); grp = []; if (brk.skip) for (var s2 = 0; s2 < brk.skip; s2++) put(""); }
          grp.push(r);
          put(rowText(cols.map(function (c, j) { return j === bi && i && bv === last ? "" : c.vals[i]; })));
          last = bv;
        });
        if (bi >= 0) flush(grp);
        comp.filter(function (cp) { return cp.on === "REPORT"; }).length && reportTotal();
        if (st.rows.length >= set.feedback) put("\n" + st.rows.length + " rows selected.");
        put("");
        function rowText(vs) {
          var wrapped = cols.map(function (c, j) { var s = vs[j]; if (c.num || s.length <= c.w) return [s]; var p = []; for (var x = 0; x < s.length; x += c.w) p.push(s.slice(x, x + c.w)); return p; });
          var nl = Math.max.apply(null, wrapped.map(function (p) { return p.length; })), lines2 = [];
          for (var q = 0; q < nl; q++) lines2.push(cols.map(function (c, j) { var t = wrapped[j][q] || ""; return c.num ? lpad(t, c.w) : rpad(t, c.w); }).join(" ").replace(/\s+$/, ""));
          return lines2.join("\n");
        }
        function agg(fn, rows, j) {
          var xs = rows.map(function (r) { return r[j]; }).filter(function (v) { return v !== null; });
          if (fn === "COUNT" || fn === "NUMBER") return fn === "COUNT" ? xs.length : rows.length;
          if (!xs.length) return null;
          var nums = xs.map(Number), s = nums.reduce(function (a, b) { return a + b; }, 0);
          return fn === "SUM" ? s : fn === "AVG" ? s / nums.length : fn === "MIN" ? Math.min.apply(null, nums) : Math.max.apply(null, nums);
        }
        function compLines(rows, on, labelCol) {
          var mine = comp.filter(function (cp) { return cp.on === on; }), fns = [];
          mine.forEach(function (cp) { cp.fns.forEach(function (f) { if (fns.indexOf(f) < 0) fns.push(f); }); });
          if (!mine.length) return;
          put(cols.map(function (c, j) { return j === labelCol ? new Array(c.w + 1).join("*") : mine.some(function (cp) { return cp.col === c.key; }) ? new Array(c.w + 1).join("-") : new Array(c.w + 1).join(" "); }).join(" ").replace(/\s+$/, ""));
          fns.forEach(function (fn) {
            put(cols.map(function (c, j) {
              if (j === labelCol) return rpad(fn.toLowerCase(), c.w);
              var cp = mine.filter(function (x) { return x.col === c.key && x.fns.indexOf(fn) >= 0; })[0];
              if (!cp) return new Array(c.w + 1).join(" ");
              var v = agg(fn, rows, j), f = colf[c.key] || {};
              var t = v === null ? "" : f.fmt && f.fmt[0] !== "A" ? numFmt(v, f.fmt) : LT.fmt(v, 2);
              return lpad(t, c.w);
            }).join(" ").replace(/\s+$/, ""));
          });
        }
        function flush(rows) { if (rows.length) compLines(rows, brk.col, bi); }
        function reportTotal() { put(""); compLines(st.rows, "REPORT", 0); }
      }
    }
    function typeMap(db, sql) {
      var map = {};
      (sql.match(/\bFROM\s+([\w\s,]+?)(?:\bWHERE\b|\bGROUP\b|\bORDER\b|\bJOIN\b|$)/i) || ["", ""])[1].split(",").concat((sql.match(/\bJOIN\s+(\w+)/gi) || []).map(function (x) { return x.replace(/JOIN\s+/i, ""); })).forEach(function (t) {
        t = t.trim().split(/\s+/)[0]; if (!t) return;
        try { var r = db.exec("SELECT name, type FROM pragma_table_info('" + t + "')"); if (r.length) r[0].values.forEach(function (x) { map[x[0].toUpperCase()] = map[x[0].toUpperCase()] || String(x[1]).toUpperCase(); }); } catch (e) { /* ignore */ }
      });
      return map;
    }
    el.append(sel ? LT.row(LT.field("Script", sel)) : "", ta, h("p.lt-note", { html: "Values SQL*Plus will ask for, in order (one <code>&amp;</code> asks every time; <code>&amp;&amp;</code> asks once and keeps the value):" }), varBox,
      h("div.lt-acts", LT.btn("Run script", run, "primary"), LT.btn("Read the script again", scan)), err, out);
    scan(); run();
  });
  function pad(n, w) { n = String(n); while (n.length < w) n = " " + n; return n; }
  function lpad(s, w) { s = String(s); while (s.length < w) s = " " + s; return s; }
  function rpad(s, w) { s = String(s); while (s.length < w) s += " "; return s; }
  K.numFmt = numFmt; K.oraDate = oraDate;

  /* ---------- MongoDB shell with challenges ---------- */
  var mongoP = null;
  function mongo() {
    if (!mongoP) { mongoP = LT.script("vendor/mingo.js").then(function () { return LT.script("vendor/mongocore.js"); }).then(function () { if (!window.MongoCore) throw new Error("shell missing"); return window.MongoCore; }); mongoP.catch(function () { mongoP = null; }); }
    return mongoP;
  }
  LT.register("mongo-play", function (el, cfg) {
    var ta = h("textarea.lt-mono", { rows: 6, spellcheck: "false", "aria-label": "MongoDB shell commands" });
    ta.value = cfg.start || (cfg.tries && cfg.tries[0] ? cfg.tries[0].sql : "");
    var out = h("div.lt-mshell", { "aria-live": "polite" }), err = LT.err(), shell = null, res = h("div");
    function newShell() {
      return Promise.all([mongo(), cfg.setup ? K.get(LT.base + "../data/mongo/" + cfg.setup) : Promise.resolve("")]).then(function (r) {
        var M = r[0]; M.resetIds(); var s = M.Shell();
        if (cfg.db) s.run("use " + cfg.db, false);
        if (r[1]) s.run(r[1], false);
        if (cfg.extra) s.run(cfg.extra, false);
        if (cfg.db) s.run("use " + cfg.db, false);
        return s;
      });
    }
    function fresh() { out.textContent = "Loading the shell…"; return newShell().then(function (s) { shell = s; out.innerHTML = '<span class="p">Ready. The sample data is loaded. Edit the commands and press Run (Ctrl+Enter).</span>'; }, function (e) { out.textContent = ""; err.textContent = "The shell did not start (" + (e && e.message || e) + "). Reload the page to try again."; }); }
    function show(lines) { out.innerHTML = lines.map(function (l) { return l.cls === "cmd" ? '<span class="p">' + esc(l.text) + "</span>" : l.cls === "err" ? '<span class="e">' + esc(l.text) + "</span>" : esc(l.text); }).join("\n") || "(no output)"; }
    function run() { (shell ? Promise.resolve() : fresh()).then(function () { if (shell) show(shell.run(ta.value, true)); }); }
    function outLines(s, code) { return s.run(code, false).filter(function (l) { return l.cls !== "cmd"; }).map(function (l) { return (l.cls === "err" ? "ERR " : "") + l.text.replace(/ObjectId\('[0-9a-f]+'\)/g, "ObjectId(…)"); }).join("\n").split("\n").map(function (x) { return x.trim(); }).filter(Boolean); }
    var i = 0, tasks = cfg.tasks || [], txt = h("p"), tsel;
    function check() {
      var t = tasks[i]; res.innerHTML = ""; res.appendChild(LT.note("Checking on fresh copies of the data…"));
      Promise.all([newShell(), newShell()]).then(function (r) {
        var a = outLines(r[0], ta.value), b = outLines(r[1], t.ref);
        if (t.after) { a = outLines(r[0], t.after); b = outLines(r[1], t.after); }
        res.innerHTML = "";
        var c = K.compare({ cols: [1], rows: a.map(function (x) { return [x]; }) }, { cols: [1], rows: b.map(function (x) { return [x]; }) }, t.order);
        res.appendChild(h("p", { html: '<b class="' + (c.ok ? "lt-good" : "lt-badc") + '">' + (c.ok ? "Correct. Your output matches the expected output." : "Not yet: your output differs from the expected output.") + "</b>" }));
        if (!c.ok && c.missing && c.missing.length) res.appendChild(h("pre.lt-out", "Expected lines you do not have:\n" + c.missing.map(function (x) { return x[0]; }).slice(0, 12).join("\n")));
        if (!c.ok && c.extra && c.extra.length) res.appendChild(h("pre.lt-out", "Lines you have that are not expected:\n" + c.extra.map(function (x) { return x[0]; }).slice(0, 12).join("\n")));
        if (!c.ok && c.ok === false && !c.missing && !c.extra) res.appendChild(LT.note(c.msg));
      }, function (e) { res.innerHTML = ""; res.appendChild(h("p.lt-errmsg", "The shell did not start: " + (e && e.message || e))); });
    }
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    el.append(ta, h("div.lt-acts", LT.btn("Run", run, "primary"), LT.btn("Reset data", fresh), LT.btn("Clear editor", function () { ta.value = ""; })));
    if (cfg.tries) el.appendChild(h("div.lt-chips", h("b", "Try these:"), cfg.tries.map(function (t) { return h("button.lt-chip", { type: "button", title: t.sql, onclick: function () { ta.value = t.sql; run(); } }, t.t); })));
    if (tasks.length) {
      tsel = LT.select(tasks.map(function (t, k) { return [k, "Challenge " + (k + 1)]; }), 0, function () { i = +tsel.value; draw(); }, "Challenge");
      var draw = function () { txt.innerHTML = "<b>Challenge " + (i + 1) + " of " + tasks.length + ".</b> " + tasks[i].t; res.innerHTML = ""; };
      el.appendChild(h("div.lt-task", h("div.lt-row", tsel, LT.btn("Check my answer", check, "primary"), LT.btn("Show an answer", function () { res.innerHTML = ""; res.appendChild(h("pre.lt-out", tasks[i].ref)); res.appendChild(h("div.lt-acts", LT.btn("Put it in the editor", function () { ta.value = tasks[i].ref; }))); })), txt, res));
      draw();
    }
    el.append(err, out);
    fresh();
  });
})();
