/* sqlfn.js: Oracle and SQL Server (T-SQL) built-in functions written in JavaScript with each system's own rules,
   a function playground with challenges, a TO_CHAR format explainer and a stored procedure runner.
   Also registers the functions into SQLite for the sql packs. Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, esc = LT.esc;
  LT.css("sqlfn", [
    ".lt-fres{font-family:var(--mono);font-size:1rem;margin:.4rem 0;padding:.5rem .7rem;border:1px solid var(--line);border-radius:8px;background:var(--code-bg)}",
    ".lt-fres small{display:block;color:var(--paper-dim);font-size:.75rem;margin-top:.2rem}",
    ".lt-code{font-family:var(--mono);font-size:.8rem;background:var(--code-bg);border:1px solid var(--line);border-radius:8px;padding:.4rem 0;overflow-x:auto;margin:.4rem 0}",
    ".lt-code div{padding:0 .7rem;white-space:pre}",
    ".lt-code div.cur{background:color-mix(in srgb,var(--accent) 26%,transparent)}",
    ".lt-code div.done{color:var(--paper-dim)}"
  ].join("\n"));

  /* ---------- values: null | {t:'n',v,i(int)} | {t:'s',v} | {t:'d',v(ms, wall clock as UTC)} | {t:'b',v} ---------- */
  function N(v, i) { return { t: "n", v: v, i: !!i }; }
  function S(v) { return { t: "s", v: String(v) }; }
  function D(ms) { return { t: "d", v: ms }; }
  function B(v) { return { t: "b", v: v }; }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function Err(msg) { var e = new Error(msg); e.sql = true; return e; }
  function ymd(ms) { var d = new Date(ms); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), H: d.getUTCHours(), M: d.getUTCMinutes(), S: d.getUTCSeconds(), w: d.getUTCDay(), ms: ms }; }
  function mk(y, m, d, H, M, Sx) { return Date.UTC(y, m - 1, d, H || 0, M || 0, Sx || 0); }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function iso(ms) { var a = ymd(ms); return a.y + "-" + p2(a.m) + "-" + p2(a.d) + (a.H || a.M || a.S ? " " + p2(a.H) + ":" + p2(a.M) + ":" + p2(a.S) : ""); }
  function nowMs() { var d = new Date(); return mk(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()); }
  var MON3 = MONTHS.map(function (m) { return m.slice(0, 3).toUpperCase(); });
  function parseDate(s, dialect) {
    s = String(s).trim(); var m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d\d)(?::(\d\d))?)?$/))) return check(+m[1], +m[2], +m[3], m[4], m[5], m[6]);
    if ((m = s.match(/^(\d{4})(\d\d)(\d\d)$/))) return check(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2}|\d{4})$/))) { var mi = MON3.indexOf(m[2].toUpperCase()); if (mi < 0) return null; var y = +m[3]; if (m[3].length === 2) y = rr(y); return check(y, mi + 1, +m[1]); }
    if (dialect === "tsql" && (m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return check(+m[3], +m[1], +m[2]);
    return null;
    function check(y, mo, d, H, M, Sx) { if (mo < 1 || mo > 12 || d < 1 || d > dim(y, mo) || +H > 23 || +M > 59 || +Sx > 59) return null; return mk(y, mo, d, +H || 0, +M || 0, +Sx || 0); }
  }
  function rr(yy) { var cy = new Date().getFullYear(), c = Math.floor(cy / 100) * 100, l2 = cy % 100; return yy < 50 ? (l2 < 50 ? c + yy : c + 100 + yy) : (l2 < 50 ? c - 100 + yy : c + yy); }

  /* ---------- conversion helpers ---------- */
  function ctx0(dialect) { return { d: dialect, vars: {} }; }
  function str(x, c) { if (x === null) return null; if (x.t === "s") return x.v; if (x.t === "n") return numStr(x.v); if (x.t === "d") return c.d === "oracle" ? toChar(x.v, "DD-MON-RR") : iso(x.v); if (x.t === "b") return x.v ? "TRUE" : "FALSE"; return String(x.v); }
  function numStr(v) { return String(+v.toPrecision(15)); }
  function num(x, c) {
    if (x === null) return null;
    if (x.t === "n") return x.v;
    if (x.t === "s") { var t = x.v.trim(); if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return +t; throw Err(c.d === "oracle" ? "ORA-01722: invalid number ('" + x.v + "' is not a number)" : "Conversion failed when converting the varchar value '" + x.v + "' to data type int."); }
    if (x.t === "d") throw Err(c.d === "oracle" ? "ORA-00932: inconsistent datatypes: expected NUMBER got DATE" : "A date cannot be used where a number is needed.");
    return +x.v;
  }
  function date(x, c) {
    if (x === null) return null;
    if (x.t === "d") return x.v;
    if (x.t === "s") { var ms = parseDate(x.v, c.d); if (ms == null) throw Err(c.d === "oracle" ? "ORA-01861: literal does not match format string ('" + x.v + "' is not a date in the default format DD-MON-RR)" : "Conversion failed when converting date and/or time from character string ('" + x.v + "')."); return ms; }
    throw Err("A number cannot be used where a date is needed.");
  }
  function int(x, c) { var v = num(x, c); return v === null ? null : Math.trunc(v); }
  function S0(s, c) { return s === null || (c.d === "oracle" && s === "") ? null : S(s); } // Oracle: '' is NULL

  /* ---------- TO_CHAR / TO_DATE for Oracle ---------- */
  var FMT_RE = /^(FM|"[^"]*"|YYYY|RRRR|YYY|YY|RR|Y|Q|MONTH|MON|MM|DAY|DY|DDD|DD|D|HH24|HH12|HH|MI|SS|AM|PM|A\.M\.|P\.M\.|WW|W|TH|[-\/,.;: ]+)/i; // Oracle masks ignore case; the case of a word element sets the case of its output
  function capCase(tok, word) { return tok[0] === tok[0].toLowerCase() ? word.toLowerCase() : (tok.length > 1 && tok[1] === tok[1].toLowerCase()) ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word.toUpperCase(); }
  function rpad(s, n) { while (s.length < n) s += " "; return s; }
  function toChar(ms, fmt, trace) {
    var a = ymd(ms), out = "", fm = false, rest = fmt, last = null;
    var doy = Math.round((mk(a.y, a.m, a.d) - mk(a.y, 1, 1)) / 864e5) + 1;
    while (rest.length) {
      var m = rest.match(FMT_RE);
      if (!m) throw Err("ORA-01821: date format not recognized (at \"" + rest.slice(0, 6) + "\")");
      var tk = m[1], U = tk.toUpperCase(), v, why;
      rest = rest.slice(tk.length);
      var z = function (n, w) { n = String(n); if (fm) return n; while (n.length < w) n = "0" + n; return n; };
      if (U === "FM") { fm = !fm; v = ""; why = "fill mode " + (fm ? "on: no padding or leading zeros" : "off"); }
      else if (tk[0] === '"') { v = tk.slice(1, -1); why = "text in double quotes is copied as it is"; }
      else if (/^[-\/,.;: ]+$/.test(tk)) { v = tk; why = "punctuation is copied"; }
      else if (U === "YYYY" || U === "RRRR") { v = z(a.y, 4); why = "four-digit year"; }
      else if (U === "YYY") { v = String(a.y).slice(-3); why = "last three digits of the year"; }
      else if (U === "YY" || U === "RR") { v = String(a.y).slice(-2); why = "last two digits of the year"; }
      else if (U === "Y") { v = String(a.y).slice(-1); why = "last digit of the year"; }
      else if (U === "Q") { v = String(Math.ceil(a.m / 3)); why = "quarter of the year (1 to 4)"; }
      else if (U === "MM") { v = z(a.m, 2); why = "month number (01 to 12)"; }
      else if (U === "MONTH") { v = capCase(tk, MONTHS[a.m - 1]); if (!fm) v = rpad(v, 9); why = "month name" + (fm ? "" : ", padded with spaces to 9 letters"); }
      else if (U === "MON") { v = capCase(tk, MONTHS[a.m - 1].slice(0, 3)); why = "three-letter month"; }
      else if (U === "DDD") { v = z(doy, 3); why = "day of the year (001 to 366)"; }
      else if (U === "DD") { v = z(a.d, 2); why = "day of the month"; }
      else if (U === "D") { v = String(a.w + 1); why = "day of the week, 1 = Sunday (American setting)"; }
      else if (U === "DAY") { v = capCase(tk, DAYS[a.w]); if (!fm) v = rpad(v, 9); why = "day name" + (fm ? "" : ", padded with spaces to 9 letters"); }
      else if (U === "DY") { v = capCase(tk, DAYS[a.w].slice(0, 3)); why = "three-letter day name"; }
      else if (U === "HH24") { v = z(a.H, 2); why = "hour, 00 to 23"; }
      else if (U === "HH" || U === "HH12") { v = z(a.H % 12 || 12, 2); why = "hour, 01 to 12"; }
      else if (U === "MI") { v = z(a.M, 2); why = "minutes"; }
      else if (U === "SS") { v = z(a.S, 2); why = "seconds"; }
      else if (U === "AM" || U === "PM") { v = a.H < 12 ? "AM" : "PM"; if (tk[0] === "a" || tk[0] === "p") v = v.toLowerCase(); why = "morning or afternoon"; }
      else if (U === "A.M." || U === "P.M.") { v = a.H < 12 ? "A.M." : "P.M."; why = "morning or afternoon"; }
      else if (U === "WW") { v = z(Math.floor((doy - 1) / 7) + 1, 2); why = "week of the year (week 1 starts on 1 January)"; }
      else if (U === "W") { v = String(Math.floor((a.d - 1) / 7) + 1); why = "week of the month (week 1 starts on day 1)"; }
      else if (U === "TH") {
        var n = +String(last || "").trim(); if (!last || isNaN(n)) throw Err("ORA-01821: TH must follow a number element");
        var sfx = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
        v = tk === "TH" ? sfx.toUpperCase() : sfx; why = "ordinal ending for the number before it";
      }
      if (/^(YYYY|RRRR|YYY|YY|RR|Y|Q|MM|DDD|DD|D|HH24|HH12|HH|MI|SS|WW|W)$/.test(U)) last = v;
      out += v;
      if (trace) trace.push([tk, v, why]);
    }
    return out;
  }
  function toDate(s, fmt) {
    var f = fmt || "DD-MON-RR", r = { y: null, m: 1, d: 1, H: 0, M: 0, S: 0, pm: null }, src = s, rest = f;
    var bad = function () { return Err("ORA-01861: literal does not match format string ('" + src + "' against '" + f + "')"); };
    while (rest.length) {
      var m = rest.match(FMT_RE); if (!m) throw Err("ORA-01821: date format not recognized");
      var tk = m[1], U = tk.toUpperCase(); rest = rest.slice(tk.length);
      if (U === "FM") continue;
      if (tk[0] === '"') { if (s.indexOf(tk.slice(1, -1)) !== 0) throw bad(); s = s.slice(tk.length - 2); continue; }
      if (/^[-\/,.;: ]+$/.test(tk)) { s = s.replace(/^[-\/,.;: ]+/, ""); continue; }
      var g = function (re) { var x = s.match(re); if (!x) throw bad(); s = s.slice(x[0].length); return x[0]; };
      if (U === "YYYY" || U === "RRRR") r.y = +g(/^\d{1,4}/);
      else if (U === "YY") r.y = Math.floor(new Date().getFullYear() / 100) * 100 + +g(/^\d{1,2}/);
      else if (U === "RR") { var t = g(/^\d{1,4}/); r.y = t.length > 2 ? +t : rr(+t); }
      else if (U === "MM") r.m = +g(/^\d{1,2}/);
      else if (U === "MON" || U === "MONTH") { var w = g(/^[A-Za-z]+/).toUpperCase(), i = MON3.indexOf(w.slice(0, 3)); if (i < 0 || (w.length > 3 && MONTHS[i].toUpperCase() !== w)) throw Err("ORA-01843: not a valid month"); r.m = i + 1; }
      else if (U === "DD") r.d = +g(/^\d{1,2}/);
      else if (U === "HH24") r.H = +g(/^\d{1,2}/);
      else if (U === "HH" || U === "HH12") r.H = +g(/^\d{1,2}/) % 12;
      else if (U === "MI") r.M = +g(/^\d{1,2}/);
      else if (U === "SS") r.S = +g(/^\d{1,2}/);
      else if (U === "AM" || U === "PM" || U === "A.M." || U === "P.M.") r.pm = /^P/i.test(g(/^[AaPp]\.?[Mm]\.?/));
      else if (U === "DAY" || U === "DY") g(/^[A-Za-z]+/);
      else throw Err("ORA-01821: " + tk + " cannot be used in TO_DATE here");
    }
    if (s.trim()) throw Err("ORA-01830: date format picture ends before converting entire input string");
    if (r.pm) r.H += 12;
    if (r.y === null) { var n = new Date(); r.y = n.getFullYear(); if (!/MM|MON/i.test(f)) r.m = n.getMonth() + 1; }
    if (r.m < 1 || r.m > 12) throw Err("ORA-01843: not a valid month");
    if (r.d < 1 || r.d > dim(r.y, r.m)) throw Err("ORA-01847: day of month must be between 1 and last day of month");
    if (r.H > 23 || r.M > 59 || r.S > 59) throw Err("ORA-01850: hour must be between 0 and 23 (or minutes/seconds out of range)");
    return mk(r.y, r.m, r.d, r.H, r.M, r.S);
  }
  function numFmt(v, f) { // Oracle number format: 9 0 , . $ (FM drops padding)
    f = f.replace(/^FM/i, "").toUpperCase(); var dol = f.indexOf("$") >= 0, g = f.replace(/\$/g, ""), dot = g.indexOf("."), dec = dot < 0 ? 0 : g.length - dot - 1;
    if (/[^90,.]/.test(g)) throw Err("ORA-01481: invalid number format model ('" + f + "'; this tool knows 9 0 , . and $)");
    var s = Math.abs(v).toFixed(dec), ip = s.split(".")[0], fp = s.split(".")[1], im = dot < 0 ? g : g.slice(0, dot), digits = im.replace(/,/g, "").length;
    if (ip.length > digits) return new Array(f.length + 2).join("#");
    if (ip === "0" && im.indexOf("0") < 0 && dec) ip = "";
    var zi = im.replace(/,/g, "").indexOf("0"); if (zi >= 0) while (ip.length < digits - zi) ip = "0" + ip;
    var out = "", k = ip.length - 1;
    for (var i = im.length - 1; i >= 0 && k >= 0; i--) { if (im[i] === ",") out = "," + out; else out = ip[k--] + out; }
    return (v < 0 ? "-" : "") + (dol ? "$" : "") + out.replace(/^,/, "") + (dec ? "." + fp : "");
  }
  function asD(x, c) { if (x && x.t === "d") return x.v; if (x && x.t === "s" && /^\d{4}-\d\d-\d\d/.test(x.v)) return date(x, c); return null; }

  /* ---------- date helpers ---------- */
  function addMonthsOra(ms, n) {
    var a = ymd(ms), t = a.y * 12 + (a.m - 1) + n, y = Math.floor(t / 12), m = t - y * 12 + 1;
    var d = a.d === dim(a.y, a.m) || a.d > dim(y, m) ? dim(y, m) : a.d;
    return mk(y, m, d, a.H, a.M, a.S);
  }
  function addMonthsT(ms, n) { var a = ymd(ms), t = a.y * 12 + (a.m - 1) + n, y = Math.floor(t / 12), m = t - y * 12 + 1; return mk(y, m, Math.min(a.d, dim(y, m)), a.H, a.M, a.S); }
  function monthsBetween(x, y) {
    var a = ymd(x), b = ymd(y), whole = (a.y - b.y) * 12 + (a.m - b.m);
    if (a.d === b.d || (a.d === dim(a.y, a.m) && b.d === dim(b.y, b.m))) return whole;
    var fa = a.d + (a.H * 3600 + a.M * 60 + a.S) / 86400, fb = b.d + (b.H * 3600 + b.M * 60 + b.S) / 86400;
    return whole + (fa - fb) / 31;
  }
  function dayStart(ms) { var a = ymd(ms); return mk(a.y, a.m, a.d); }
  function truncDate(ms, f) {
    var a = ymd(ms), U = (f || "DD").toUpperCase();
    if (/^(YYYY|YYY|YY|Y|YEAR|SYYYY|RRRR|RR)$/.test(U)) return mk(a.y, 1, 1);
    if (/^(MM|MON|MONTH|RM)$/.test(U)) return mk(a.y, a.m, 1);
    if (/^Q$/.test(U)) return mk(a.y, Math.floor((a.m - 1) / 3) * 3 + 1, 1);
    if (/^(DD|DDD|J)$/.test(U)) return mk(a.y, a.m, a.d);
    if (/^(HH|HH12|HH24)$/.test(U)) return mk(a.y, a.m, a.d, a.H);
    if (U === "MI") return mk(a.y, a.m, a.d, a.H, a.M);
    throw Err("ORA-01898: too many precision specifiers (format '" + f + "' is not supported here)");
  }
  function roundDate(ms, f) {
    var a = ymd(ms), U = (f || "DD").toUpperCase();
    if (/^(YYYY|YYY|YY|Y|YEAR|RRRR|RR)$/.test(U)) return a.m >= 7 ? mk(a.y + 1, 1, 1) : mk(a.y, 1, 1);
    if (/^(MM|MON|MONTH)$/.test(U)) return a.d >= 16 ? addMonthsT(mk(a.y, a.m, 1), 1) : mk(a.y, a.m, 1);
    if (/^(DD|DDD)$/.test(U)) return a.H >= 12 ? dayStart(ms) + 864e5 : dayStart(ms);
    throw Err("ORA-01898: format '" + f + "' is not supported here");
  }
  var PARTS = { year: "y", yy: "y", yyyy: "y", quarter: "q", qq: "q", q: "q", month: "m", mm: "m", m: "m", dayofyear: "dy", dy: "dy", y: "dy", day: "d", dd: "d", d: "d", week: "wk", wk: "wk", ww: "wk", weekday: "dw", dw: "dw", w: "dw", hour: "h", hh: "h", minute: "mi", mi: "mi", n: "mi", second: "s", ss: "s", s: "s" };
  function part(x) { var p = PARTS[String(x === null ? "" : x.v).toLowerCase()]; if (!p) throw Err("'" + (x && x.v) + "' is not a recognized datepart option (try year, month, day, hour, minute)."); return p; }

  /* ---------- round half away from zero ---------- */
  function rnd(v, d) { d = d || 0; var f = Math.pow(10, d), x = Math.abs(v) * f; x = Math.round(+x.toPrecision(14)); return (v < 0 ? -x : x) / f; }
  function trn(v, d) { d = d || 0; var f = Math.pow(10, d); return Math.trunc(+(v * f).toPrecision(14)) / f; }

  /* ---------- function tables ---------- */
  function need(args, lo, hi, name) { if (args.length < lo || args.length > hi) throw Err(name + " takes " + (lo === hi ? lo : lo + " to " + hi) + " argument(s), not " + args.length + "."); }
  function anyNull(args) { return args.some(function (x) { return x === null; }); }
  var ORA = {
    UPPER: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.toUpperCase()); }, "UPPER('hello')", "capital letters"],
    LOWER: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.toLowerCase()); }, "LOWER('HELLO')", "small letters"],
    INITCAP: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.toLowerCase().replace(/(^|[^a-z0-9])([a-z])/g, function (x, p, l) { return p + l.toUpperCase(); })); }, "INITCAP('mUHAMMAD aLI')", "first letter of each word capital"],
    LENGTH: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : N(s.length, 1); }, "LENGTH('Oracle')", "number of characters"],
    SUBSTR: [2, 3, function (a, c) {
      if (anyNull(a)) return null; var s = str(a[0], c), p = int(a[1], c), l = a[2] ? int(a[2], c) : null;
      if (p === 0) p = 1; if (p < 0) { p = s.length + p + 1; if (p < 1) return null; }
      if (l !== null && l < 1) return null;
      return S0(s.substr(p - 1, l === null ? undefined : l), c);
    }, "SUBSTR('DATABASE', 1, 4)", "part of a string: start, length (negative start counts from the end)"],
    INSTR: [2, 4, function (a, c) {
      if (anyNull(a)) return null; var s = str(a[0], c), t = str(a[1], c), p = a[2] ? int(a[2], c) : 1, n = a[3] ? int(a[3], c) : 1;
      if (n < 1) throw Err("ORA-01428: argument '" + n + "' is out of range");
      if (p === 0) return N(0, 1);
      var i, found = 0;
      if (p > 0) { i = p - 1; while ((i = s.indexOf(t, i)) >= 0) { if (++found === n) return N(i + 1, 1); i++; } }
      else { i = s.length + p; while (i >= 0 && (i = s.lastIndexOf(t, i)) >= 0) { if (++found === n) return N(i + 1, 1); i--; } }
      return N(0, 1);
    }, "INSTR('CORPORATE FLOOR', 'OR', 3, 2)", "position of a substring (0 if not found)"],
    LPAD: [2, 3, function (a, c) { return pad(a, c, true); }, "LPAD('42', 6, '0')", "pad on the left up to a length"],
    RPAD: [2, 3, function (a, c) { return pad(a, c, false); }, "RPAD('Ali', 8, '.')", "pad on the right up to a length"],
    LTRIM: [1, 2, function (a, c) { return trimSet(a, c, true, false); }, "LTRIM('xxAlixx', 'x')", "remove characters from the left"],
    RTRIM: [1, 2, function (a, c) { return trimSet(a, c, false, true); }, "RTRIM('xxAlixx', 'x')", "remove characters from the right"],
    TRIM: [1, 1, function (a, c) { return trimSet([a[0], S(" ")], c, true, true); }, "TRIM('  Ali  ')", "remove spaces from both ends (also TRIM('x' FROM s))"],
    REPLACE: [2, 3, function (a, c) { var s = str(a[0], c); if (s === null) return null; var f = str(a[1], c), r = a[2] ? str(a[2], c) || "" : ""; return S0(f === null ? s : s.split(f).join(r), c); }, "REPLACE('JACK AND JUE', 'J', 'BL')", "replace every match"],
    CONCAT: [2, 2, function (a, c) { return S0((str(a[0], c) || "") + (str(a[1], c) || ""), c); }, "CONCAT('Data', 'base')", "join two strings (Oracle CONCAT takes exactly two)"],
    TRANSLATE: [3, 3, function (a, c) { if (anyNull(a)) return null; var s = str(a[0], c), f = str(a[1], c), t = str(a[2], c), o = ""; for (var i = 0; i < s.length; i++) { var k = f.indexOf(s[i]); o += k < 0 ? s[i] : (t[k] || ""); } return S0(o, c); }, "TRANSLATE('042-1234567', '-', ' ')", "swap characters one for one"],
    ASCII: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : N(s.charCodeAt(0), 1); }, "ASCII('A')", "code of the first character"],
    CHR: [1, 1, function (a, c) { var n = int(a[0], c); return n === null ? null : S(String.fromCharCode(n)); }, "CHR(65)", "character for a code"],
    NVL: [2, 2, function (a) { return a[0] !== null ? a[0] : a[1]; }, "NVL(NULL, 0)", "replace NULL with a value"],
    NVL2: [3, 3, function (a) { return a[0] !== null ? a[1] : a[2]; }, "NVL2(NULL, 'has a value', 'is null')", "one value if not NULL, another if NULL"],
    DECODE: [3, 99, function (a, c) { for (var i = 1; i + 1 < a.length; i += 2) if (same(a[0], a[i], c)) return a[i + 1]; return a.length % 2 === 0 ? a[a.length - 1] : null; }, "DECODE(2, 1, 'one', 2, 'two', 'many')", "compare with each search value in turn"],
    GREATEST: [1, 99, function (a, c) { return ext(a, c, 1); }, "GREATEST(4, 9, 2)", "largest value"],
    LEAST: [1, 99, function (a, c) { return ext(a, c, -1); }, "LEAST(4, 9, 2)", "smallest value"],
    ROUND: [1, 2, function (a, c) { if (a[0] === null) return null; if (asD(a[0], c) !== null) return D(roundDate(asD(a[0], c), a[1] ? str(a[1], c) : null)); var d = a[1] ? int(a[1], c) : 0; return N(rnd(num(a[0], c), d), d <= 0); }, "ROUND(45.926, 2)", "round half away from zero (dates too)"],
    TRUNC: [1, 2, function (a, c) { if (a[0] === null) return null; if (asD(a[0], c) !== null) return D(truncDate(asD(a[0], c), a[1] ? str(a[1], c) : null)); var d = a[1] ? int(a[1], c) : 0; return N(trn(num(a[0], c), d), d <= 0); }, "TRUNC(45.926, 1)", "cut off digits, or the time of a date"],
    MOD: [2, 2, function (a, c) { if (anyNull(a)) return null; var x = num(a[0], c), y = num(a[1], c); return N(y === 0 ? x : x - y * Math.trunc(x / y)); }, "MOD(17, 5)", "remainder (sign of the first number)"],
    ABS: [1, 1, function (a, c) { return a[0] === null ? null : N(Math.abs(num(a[0], c))); }, "ABS(-7)", "absolute value"],
    CEIL: [1, 1, function (a, c) { return a[0] === null ? null : N(Math.ceil(num(a[0], c)), 1); }, "CEIL(4.1)", "next whole number up"],
    FLOOR: [1, 1, function (a, c) { return a[0] === null ? null : N(Math.floor(num(a[0], c)), 1); }, "FLOOR(4.9)", "next whole number down"],
    POWER: [2, 2, function (a, c) { return anyNull(a) ? null : N(Math.pow(num(a[0], c), num(a[1], c))); }, "POWER(2, 10)", "raise to a power"],
    SQRT: [1, 1, function (a, c) { var v = num(a[0], c); if (v === null) return null; if (v < 0) throw Err("ORA-01428: argument '" + v + "' is out of range"); return N(Math.sqrt(v)); }, "SQRT(81)", "square root"],
    SIGN: [1, 1, function (a, c) { return a[0] === null ? null : N(Math.sign(num(a[0], c)), 1); }, "SIGN(-12)", "-1, 0 or 1"],
    SYSDATE: [0, 0, function () { return D(nowMs()); }, "SYSDATE", "today's date and time on the server"],
    ADD_MONTHS: [2, 2, function (a, c) { if (anyNull(a)) return null; return D(addMonthsOra(date(a[0], c), int(a[1], c))); }, "ADD_MONTHS(DATE '2024-01-31', 1)", "add months (month ends stay month ends)"],
    MONTHS_BETWEEN: [2, 2, function (a, c) { if (anyNull(a)) return null; return N(monthsBetween(date(a[0], c), date(a[1], c))); }, "MONTHS_BETWEEN(DATE '2025-03-15', DATE '2024-12-01')", "months from the second date to the first"],
    LAST_DAY: [1, 1, function (a, c) { if (a[0] === null) return null; var x = ymd(date(a[0], c)); return D(mk(x.y, x.m, dim(x.y, x.m), x.H, x.M, x.S)); }, "LAST_DAY(DATE '2024-02-10')", "last day of that month"],
    NEXT_DAY: [2, 2, function (a, c) {
      if (anyNull(a)) return null; var ms = date(a[0], c), w = str(a[1], c).trim().toUpperCase(), k = -1;
      DAYS.forEach(function (d, i) { var U = d.toUpperCase(); if (w === U || w === U.slice(0, 3)) k = i; });
      if (k < 0) throw Err("ORA-01846: not a valid day of the week ('" + str(a[1], c) + "')");
      var cur = ymd(ms).w, add = (k - cur + 7) % 7 || 7; return D(ms + add * 864e5);
    }, "NEXT_DAY(DATE '2026-12-17', 'FRIDAY')", "first named weekday after the date"],
    TO_CHAR: [1, 2, function (a, c) {
      if (a[0] === null) return null;
      if (asD(a[0], c) !== null) return S0(toChar(asD(a[0], c), a[1] ? str(a[1], c) : "DD-MON-RR"), c);
      if (a[0].t === "n" && a[1]) { var f = str(a[1], c), r = numFmt(a[0].v, f), w = f.replace(/^FM/i, "").length + 1; if (/^FM/i.test(f) || r[0] === "#") return S(r); while (r.length < w) r = " " + r; return S(r); }
      return S(str(a[0], c));
    }, "TO_CHAR(SYSDATE, 'DD Month YYYY')", "date or number to text with a format"],
    TO_DATE: [1, 2, function (a, c) { if (a[0] === null) return null; return D(toDate(str(a[0], c), a[1] ? str(a[1], c) : null)); }, "TO_DATE('15-08-1947', 'DD-MM-YYYY')", "text to a date with a format"],
    TO_NUMBER: [1, 1, function (a, c) { return a[0] === null ? null : N(num(S(str(a[0], c).replace(/[$,\s]/g, "")), c)); }, "TO_NUMBER('1,250.50')", "text to a number"]
  };
  function pad(a, c, left) {
    if (a[0] === null || a[1] === null) return null; var s = str(a[0], c), n = int(a[1], c), p = a[2] ? str(a[2], c) : " ";
    if (p === null || n < 1) return null;
    if (s.length >= n) return S(s.slice(0, n));
    var fill = ""; while (fill.length < n - s.length) fill += p; fill = fill.slice(0, n - s.length);
    return S(left ? fill + s : s + fill);
  }
  function trimSet(a, c, l, r) {
    var s = str(a[0], c); if (s === null) return null; var set = a[1] ? str(a[1], c) : " "; if (set === null) return null;
    var i = 0, j = s.length; if (l) while (i < j && set.indexOf(s[i]) >= 0) i++; if (r) while (j > i && set.indexOf(s[j - 1]) >= 0) j--;
    return S0(s.slice(i, j), c);
  }
  function cmp(x, y, c) {
    if (x.t === "d" || y.t === "d") return date(x, c) - date(y, c);
    if (x.t === "n" || y.t === "n") return num(x, c) - num(y, c);
    var p = str(x, c), q = str(y, c); return p < q ? -1 : p > q ? 1 : 0;
  }
  function same(x, y, c) { if (x === null && y === null) return true; if (x === null || y === null) return false; return cmp(x, y, c) === 0; }
  function ext(a, c, sgn) { if (anyNull(a)) return null; var b = a[0]; a.forEach(function (x) { if (cmp(x, b, c) * sgn > 0) b = x; }); return b; }

  var TSQL = {
    UPPER: ORA.UPPER, LOWER: ORA.LOWER,
    LEN: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : N(s.replace(/ +$/, "").length, 1); }, "LEN('SQL Server  ')", "number of characters, trailing spaces not counted"],
    DATALENGTH: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : N(a[0].t === "n" ? 4 : s.length, 1); }, "DATALENGTH('abc  ')", "bytes used (a VARCHAR uses 1 byte per character)"],
    SUBSTRING: [3, 3, function (a, c) {
      if (anyNull(a)) return null; var s = str(a[0], c), st = int(a[1], c), l = int(a[2], c);
      if (l < 0) throw Err("Invalid length parameter passed to the substring function.");
      var from = Math.max(st, 1), to = Math.min(st + l - 1, s.length); return S(to >= from ? s.slice(from - 1, to) : "");
    }, "SUBSTRING('Database', 1, 4)", "part of a string: start, length"],
    LEFT: [2, 2, function (a, c) { if (anyNull(a)) return null; var n = int(a[1], c); if (n < 0) throw Err("Invalid length parameter passed to the left function."); return S(str(a[0], c).slice(0, n)); }, "LEFT('Lahore', 3)", "first n characters"],
    RIGHT: [2, 2, function (a, c) { if (anyNull(a)) return null; var n = int(a[1], c), s = str(a[0], c); if (n < 0) throw Err("Invalid length parameter passed to the right function."); return S(n ? s.slice(-n) : ""); }, "RIGHT('Lahore', 3)", "last n characters"],
    CHARINDEX: [2, 3, function (a, c) { if (anyNull(a)) return null; var f = str(a[0], c), s = str(a[1], c), st = a[2] ? Math.max(int(a[2], c), 1) : 1; return N(s.toLowerCase().indexOf(f.toLowerCase(), st - 1) + 1, 1); }, "CHARINDEX('e', 'Hello there')", "position of a substring (0 if not found; not case sensitive by default)"],
    LTRIM: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.replace(/^ +/, "")); }, "LTRIM('   Ali')", "remove leading spaces"],
    RTRIM: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.replace(/ +$/, "")); }, "RTRIM('Ali   ')", "remove trailing spaces"],
    TRIM: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.replace(/^ +| +$/g, "")); }, "TRIM('  Ali  ')", "remove spaces from both ends (also TRIM('x' FROM s))"],
    REPLACE: [3, 3, function (a, c) { if (anyNull(a)) return null; var s = str(a[0], c), f = str(a[1], c), r = str(a[2], c); if (!f) return S(s); return S(s.replace(new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), function () { return r; })); }, "REPLACE('2024-01-05', '-', '/')", "replace every match (not case sensitive by default)"],
    REPLICATE: [2, 2, function (a, c) { if (anyNull(a)) return null; var n = int(a[1], c); return n < 0 ? null : S(new Array(n + 1).join(str(a[0], c))); }, "REPLICATE('ab', 3)", "repeat a string"],
    REVERSE: [1, 1, function (a, c) { var s = str(a[0], c); return s === null ? null : S(s.split("").reverse().join("")); }, "REVERSE('SQL')", "characters in reverse order"],
    CONCAT: [2, 99, function (a, c) { return S(a.map(function (x) { return x === null ? "" : str(x, c); }).join("")); }, "CONCAT('Ali', ' ', NULL, 'Raza')", "join strings; NULL counts as empty"],
    STUFF: [4, 4, function (a, c) { if (anyNull(a.slice(0, 3))) return null; var s = str(a[0], c), st = int(a[1], c), l = int(a[2], c); if (st < 1 || st > s.length || l < 0) return null; return S(s.slice(0, st - 1) + (str(a[3], c) || "") + s.slice(st - 1 + l)); }, "STUFF('abcdef', 2, 3, 'XY')", "delete part of a string and insert another"],
    SPACE: [1, 1, function (a, c) { var n = int(a[0], c); return n === null || n < 0 ? null : S(new Array(n + 1).join(" ")); }, "'A' + SPACE(3) + 'B'", "a string of spaces"],
    ASCII: ORA.ASCII,
    CHAR: [1, 1, function (a, c) { var n = int(a[0], c); return n === null || n < 0 || n > 255 ? null : S(String.fromCharCode(n)); }, "CHAR(65)", "character for a code"],
    ISNULL: [2, 2, function (a) { return a[0] !== null ? a[0] : a[1]; }, "ISNULL(NULL, 0)", "replace NULL with a value"],
    COALESCE: [1, 99, function (a) { for (var i = 0; i < a.length; i++) if (a[i] !== null) return a[i]; return null; }, "COALESCE(NULL, NULL, 'third')", "first value that is not NULL"],
    GETDATE: [0, 0, function () { return D(nowMs()); }, "GETDATE()", "current date and time"],
    DATEADD: [3, 3, function (a, c) {
      if (a[1] === null || a[2] === null) return null; var p = part(a[0]), n = int(a[1], c), ms = date(a[2], c);
      if (p === "y") return D(addMonthsT(ms, 12 * n)); if (p === "q") return D(addMonthsT(ms, 3 * n)); if (p === "m") return D(addMonthsT(ms, n));
      var unit = { dy: 864e5, d: 864e5, dw: 864e5, wk: 7 * 864e5, h: 36e5, mi: 6e4, s: 1e3 }[p]; return D(ms + n * unit);
    }, "DATEADD(month, 1, '2024-01-31')", "add an interval (day, month, year...)"],
    DATEDIFF: [3, 3, function (a, c) {
      if (a[1] === null || a[2] === null) return null; var p = part(a[0]), x = ymd(date(a[1], c)), y = ymd(date(a[2], c));
      if (p === "y") return N(y.y - x.y, 1); if (p === "q") return N((y.y * 4 + Math.ceil(y.m / 3)) - (x.y * 4 + Math.ceil(x.m / 3)), 1);
      if (p === "m") return N((y.y * 12 + y.m) - (x.y * 12 + x.m), 1);
      var dx = Math.round(dayStart(x.ms) / 864e5), dyy = Math.round(dayStart(y.ms) / 864e5);
      if (p === "d" || p === "dy" || p === "dw") return N(dyy - dx, 1);
      if (p === "wk") return N(Math.floor((dyy + 4) / 7) - Math.floor((dx + 4) / 7), 1);
      var u = { h: 36e5, mi: 6e4, s: 1e3 }[p]; return N(Math.floor(y.ms / u) - Math.floor(x.ms / u), 1);
    }, "DATEDIFF(day, '2024-01-01', '2024-03-01')", "how many boundaries (days, months...) lie between two dates"],
    DATENAME: [2, 2, function (a, c) { if (a[1] === null) return null; var p = part(a[0]), x = ymd(date(a[1], c)); return S(p === "m" ? MONTHS[x.m - 1] : p === "dw" ? DAYS[x.w] : String(dpart(p, x))); }, "DATENAME(month, '2026-12-17')", "a part of a date as text"],
    DATEPART: [2, 2, function (a, c) { if (a[1] === null) return null; return N(dpart(part(a[0]), ymd(date(a[1], c))), 1); }, "DATEPART(weekday, '2026-12-17')", "a part of a date as a number (weekday: Sunday = 1)"],
    YEAR: [1, 1, function (a, c) { return a[0] === null ? null : N(ymd(date(a[0], c)).y, 1); }, "YEAR('2026-12-17')", "the year"],
    MONTH: [1, 1, function (a, c) { return a[0] === null ? null : N(ymd(date(a[0], c)).m, 1); }, "MONTH('2026-12-17')", "the month number"],
    DAY: [1, 1, function (a, c) { return a[0] === null ? null : N(ymd(date(a[0], c)).d, 1); }, "DAY('2026-12-17')", "the day of the month"],
    EOMONTH: [1, 2, function (a, c) { if (a[0] === null) return null; var x = ymd(addMonthsT(date(a[0], c), a[1] ? int(a[1], c) : 0)); return D(mk(x.y, x.m, dim(x.y, x.m))); }, "EOMONTH('2024-02-10')", "last day of the month"],
    ROUND: [2, 3, function (a, c) { if (a[0] === null) return null; var v = num(a[0], c), d = int(a[1], c); return N(a[2] && int(a[2], c) ? trn(v, d) : rnd(v, d), a[0].i); }, "ROUND(123.456, 1)", "round half away from zero (third argument 1 truncates)"],
    CEILING: [1, 1, function (a, c) { return a[0] === null ? null : N(Math.ceil(num(a[0], c)), 1); }, "CEILING(4.1)", "next whole number up"],
    FLOOR: ORA.FLOOR, ABS: ORA.ABS, SIGN: ORA.SIGN,
    POWER: [2, 2, function (a, c) { return anyNull(a) ? null : N(Math.pow(num(a[0], c), num(a[1], c)), a[0].i && a[1].i); }, "POWER(2, 10)", "raise to a power"],
    SQRT: [1, 1, function (a, c) { var v = num(a[0], c); if (v === null) return null; if (v < 0) throw Err("An invalid floating point operation occurred."); return N(Math.sqrt(v)); }, "SQRT(81)", "square root"],
    SQUARE: [1, 1, function (a, c) { var v = num(a[0], c); return v === null ? null : N(v * v); }, "SQUARE(12)", "a number times itself"],
    PI: [0, 0, function () { return N(Math.PI); }, "PI()", "the number pi"]
  };
  function dpart(p, x) { return p === "y" ? x.y : p === "q" ? Math.ceil(x.m / 3) : p === "m" ? x.m : p === "dy" ? Math.round((mk(x.y, x.m, x.d) - mk(x.y, 1, 1)) / 864e5) + 1 : p === "d" ? x.d : p === "dw" ? x.w + 1 : p === "wk" ? Math.floor((Math.round((mk(x.y, x.m, x.d) - mk(x.y, 1, 1)) / 864e5) + new Date(mk(x.y, 1, 1)).getUTCDay()) / 7) + 1 : p === "h" ? x.H : p === "mi" ? x.M : x.S; }

  /* ---------- tokenizer and parser ---------- */
  function lex(src) {
    var t = [], i = 0, m, s = src;
    while (i < s.length) {
      var r = s.slice(i);
      if ((m = r.match(/^\s+/))) { i += m[0].length; continue; }
      if ((m = r.match(/^--[^\n]*/))) { i += m[0].length; continue; }
      if ((m = r.match(/^N?'((?:[^']|'')*)'/))) { t.push({ k: "str", v: m[1].replace(/''/g, "'") }); i += m[0].length; continue; }
      if (r[0] === "'") throw Err("A quote is not closed. Every text value needs a ' at both ends.");
      if ((m = r.match(/^(\d+\.\d*|\.\d+|\d+)(e[+-]?\d+)?/i))) { t.push({ k: "num", v: +m[0], i: !/[.e]/i.test(m[0]) }); i += m[0].length; continue; }
      if ((m = r.match(/^(<>|!=|<=|>=|\|\||[-+*\/%(),=<>])/))) { t.push({ k: "op", v: m[0] }); i += m[0].length; continue; }
      if ((m = r.match(/^@?[A-Za-z_][\w$#]*/))) { t.push({ k: "id", v: m[0], u: m[0].toUpperCase() }); i += m[0].length; continue; }
      if ((m = r.match(/^"([^"]+)"/))) { t.push({ k: "id", v: m[1], u: m[1].toUpperCase() }); i += m[0].length; continue; }
      throw Err("Unexpected character '" + r[0] + "'.");
    }
    return t;
  }
  function Parser(src, c) {
    var t = lex(src), p = 0;
    function peek(v) { var x = t[p]; return x && (v === undefined || (x.k === "op" && x.v === v) || (x.k === "id" && x.u === v)); }
    function eat(v) { if (!peek(v)) throw Err(t[p] ? "Expected " + v + " but found " + (t[p].v) + "." : "Expected " + v + " but the expression ended."); return t[p++]; }
    function or() { var l = and(); while (peek("OR")) { p++; l = { op: "OR", a: l, b: and() }; } return l; }
    function and() { var l = not(); while (peek("AND")) { p++; l = { op: "AND", a: l, b: not() }; } return l; }
    function not() { if (peek("NOT")) { p++; return { op: "NOT", a: not() }; } return rel(); }
    function rel() {
      var l = add();
      if (peek("IS")) { p++; var ng = false; if (peek("NOT")) { p++; ng = true; } eat("NULL"); return { op: ng ? "ISNOTNULL" : "ISNULL", a: l }; }
      var o = t[p]; if (o && o.k === "op" && /^(=|<>|!=|<|>|<=|>=)$/.test(o.v)) { p++; return { op: o.v === "!=" ? "<>" : o.v, a: l, b: add() }; }
      return l;
    }
    function add() { var l = mul(); while (peek("+") || peek("-") || peek("||")) { var o = t[p++].v; l = { op: o, a: l, b: mul() }; } return l; }
    function mul() { var l = un(); while (peek("*") || peek("/") || peek("%")) { var o = t[p++].v; l = { op: o, a: l, b: un() }; } return l; }
    function un() { if (peek("-")) { p++; return { op: "NEG", a: un() }; } if (peek("+")) { p++; return un(); } return prim(); }
    function prim() {
      var x = t[p];
      if (!x) throw Err("The expression ends too early.");
      if (x.k === "num") { p++; return { lit: N(x.v, x.i) }; }
      if (x.k === "str") { p++; return { lit: c.d === "oracle" && x.v === "" ? null : S(x.v) }; }
      if (peek("(")) { p++; var e = or(); eat(")"); return e; }
      if (x.k !== "id") throw Err("Unexpected '" + x.v + "'.");
      p++;
      if (x.u === "NULL") return { lit: null };
      if (x.u === "DATE" && t[p] && t[p].k === "str") { var ms = parseDate(t[p].v, c.d); if (ms == null || !/^\d{4}-\d\d-\d\d$/.test(t[p].v)) throw Err("A DATE literal is written DATE 'YYYY-MM-DD'."); p++; return { lit: D(ms) }; }
      if (x.v[0] === "@") return { v: x.u };
      if (x.u === "CAST" && peek("(")) { p++; var e2 = or(); eat("AS"); var ty = typ(); eat(")"); return { cast: ty, a: e2 }; }
      if (x.u === "CONVERT" && peek("(") && c.d === "tsql") { p++; var ty2 = typ(); eat(","); var e3 = or(), st = null; if (peek(",")) { p++; st = or(); } eat(")"); return { cast: ty2, a: e3, style: st }; }
      if (x.u === "TRIM" && peek("(")) {
        var save = p; p++;
        var mode = null; if (peek("LEADING") || peek("TRAILING") || peek("BOTH")) mode = t[p++].u;
        var ch = null; if (!peek("FROM")) ch = or();
        if (peek("FROM")) { p++; var src2 = or(); eat(")"); return { trim: mode || "BOTH", ch: ch, a: src2 }; }
        if (mode) throw Err("Write TRIM(LEADING 'x' FROM text).");
        p = save;
      }
      if (peek("(")) {
        p++; var args = [];
        if (!peek(")")) { args.push(or()); while (peek(",")) { p++; args.push(or()); } }
        eat(")"); return { fn: x.u, args: args };
      }
      if (x.u === "SYSDATE" || x.u === "CURRENT_DATE" || x.u === "SYSTIMESTAMP") return { fn: c.d === "oracle" ? "SYSDATE" : "GETDATE", args: [] };
      if (x.u === "CURRENT_TIMESTAMP") return { fn: "GETDATE", args: [] };
      if (c.cols && c.cols[x.u] !== undefined) return { col: x.u };
      if (c.d === "tsql" && PARTS[x.v.toLowerCase()]) return { lit: S(x.v) };
      throw Err("Unknown name " + x.v + ". Text values need single quotes, like 'Lahore'.");
    }
    function typ() {
      var n = eat().u; var a = [];
      if (peek("(")) { p++; a.push(t[p].u === "MAX" ? (p++, 8000) : +eat().v); if (peek(",")) { p++; a.push(+eat().v); } eat(")"); }
      return { n: n, a: a };
    }
    this.expr = function () { var e = or(); if (p < t.length) throw Err("Unexpected '" + t[p].v + "' after the end of the expression."); return e; };
    this.t = t;
  }

  /* ---------- evaluator ---------- */
  function truth(x) { return x === null ? null : x.t === "b" ? x.v : !!num(x, { d: "oracle" }); }
  function ev(e, c) {
    if ("lit" in e) return e.lit;
    if (e.v) { if (!(e.v in c.vars)) throw Err("Must declare the scalar variable \"" + e.v.toLowerCase().replace(/^@/, "@") + "\"."); return c.vars[e.v]; }
    if (e.col) return c.cols[e.col];
    if (e.fn) {
      var tbl = c.d === "oracle" ? ORA : TSQL, f = tbl[e.fn];
      if (!f) { var other = c.d === "oracle" ? TSQL[e.fn] : ORA[e.fn]; throw Err((c.d === "oracle" ? "ORA-00904: " + e.fn + ": invalid identifier" : "'" + e.fn + "' is not a recognized built-in function name.") + (other ? " (" + e.fn + " is a" + (c.d === "oracle" ? " SQL Server" : "n Oracle") + " function.)" : "")); }
      need(e.args, f[0], f[1], e.fn);
      return f[2](e.args.map(function (x) { return ev(x, c); }), c);
    }
    if (e.trim) {
      var s = ev(e.a, c), ch = e.ch ? ev(e.ch, c) : S(" ");
      if (ch !== null && str(ch, c).length !== 1 && c.d === "oracle") throw Err("ORA-30001: trim set should have only one character");
      return trimSet([s, ch], c, e.trim !== "TRAILING", e.trim !== "LEADING");
    }
    if (e.cast) return cast(ev(e.a, c), e.cast, c, e.style ? ev(e.style, c) : null);
    var o = e.op;
    if (o === "AND" || o === "OR") { var A = truth(ev(e.a, c)), Bv = truth(ev(e.b, c)); if (o === "AND") return A === false || Bv === false ? B(false) : A === null || Bv === null ? null : B(true); return A === true || Bv === true ? B(true) : A === null || Bv === null ? null : B(false); }
    if (o === "NOT") { var x0 = truth(ev(e.a, c)); return x0 === null ? null : B(!x0); }
    if (o === "ISNULL") return B(ev(e.a, c) === null);
    if (o === "ISNOTNULL") return B(ev(e.a, c) !== null);
    var a = ev(e.a, c);
    if (o === "NEG") return a === null ? null : N(-num(a, c), a.i);
    var b = ev(e.b, c);
    if (/^(=|<>|<|>|<=|>=)$/.test(o)) { if (a === null || b === null) return null; var r = cmp(a, b, c); return B(o === "=" ? r === 0 : o === "<>" ? r !== 0 : o === "<" ? r < 0 : o === ">" ? r > 0 : o === "<=" ? r <= 0 : r >= 0); }
    if (o === "||") { if (c.d !== "oracle") throw Err("SQL Server joins strings with + (or CONCAT), not ||."); var s1 = str(a, c), s2 = str(b, c); return S0((s1 || "") + (s2 || ""), c); }
    if (a === null || b === null) return null;
    if (o === "+" && c.d === "tsql" && a.t === "s" && b.t === "s") return S(a.v + b.v);
    if ((o === "+" || o === "-") && a.t === "d" && b.t !== "d") return D(a.v + (o === "+" ? 1 : -1) * num(b, c) * 864e5);
    if (o === "+" && b.t === "d" && a.t !== "d") return D(b.v + num(a, c) * 864e5);
    if (o === "-" && a.t === "d" && b.t === "d") { if (c.d === "tsql") throw Err("Use DATEDIFF to subtract dates in SQL Server."); return N((a.v - b.v) / 864e5); }
    var x = num(a, c), y = num(b, c), ints = c.d === "tsql" && a.i && b.i;
    if (o === "+") return N(x + y, ints); if (o === "-") return N(x - y, ints); if (o === "*") return N(x * y, ints);
    if (o === "/") { if (y === 0) throw Err(c.d === "oracle" ? "ORA-01476: divisor is equal to zero" : "Divide by zero error encountered."); return ints ? N(Math.trunc(x / y), 1) : N(x / y); }
    if (o === "%") { if (c.d === "oracle") throw Err("Oracle has no % operator; use MOD(a, b)."); if (y === 0) throw Err("Divide by zero error encountered."); return N(x - y * Math.trunc(x / y), ints); }
    throw Err("Unknown operator " + o);
  }
  function cast(x, ty, c, style) {
    if (x === null) return null;
    var n = ty.n;
    if (/^(INT|INTEGER|BIGINT|SMALLINT|TINYINT)$/.test(n)) { var v = num(x, c); if (x.t === "s" && !/^\s*[+-]?\d+\s*$/.test(x.v)) throw Err("Conversion failed when converting the varchar value '" + x.v + "' to data type int."); return N(Math.trunc(v), 1); }
    if (/^(DECIMAL|NUMERIC|NUMBER)$/.test(n)) { var d = ty.a[1] || 0, v2 = rnd(num(x, c), d); if (ty.a[0] && Math.abs(v2) >= Math.pow(10, ty.a[0] - d)) throw Err("Arithmetic overflow error converting to data type " + n.toLowerCase() + "."); return N(v2, d === 0); }
    if (/^(FLOAT|REAL)$/.test(n)) return N(num(x, c));
    if (/^(VARCHAR|NVARCHAR|CHAR|NCHAR|VARCHAR2|TEXT)$/.test(n)) {
      var s = x.t === "d" && style ? styled(x.v, num(style, c)) : str(x, c), L = ty.a[0] || 30;
      if (/^N?CHAR$/.test(n)) { while (s.length < L) s += " "; }
      return S(s.slice(0, L));
    }
    if (/^(DATE|DATETIME|DATETIME2|SMALLDATETIME)$/.test(n)) { var ms = date(x, c); return D(n === "DATE" ? dayStart(ms) : ms); }
    throw Err("This tool does not know the type " + n + ".");
  }
  function styled(ms, st) { var a = ymd(ms); var m = { 101: p2(a.m) + "/" + p2(a.d) + "/" + a.y, 103: p2(a.d) + "/" + p2(a.m) + "/" + a.y, 104: p2(a.d) + "." + p2(a.m) + "." + a.y, 105: p2(a.d) + "-" + p2(a.m) + "-" + a.y, 23: a.y + "-" + p2(a.m) + "-" + p2(a.d), 112: a.y + p2(a.m) + p2(a.d), 108: p2(a.H) + ":" + p2(a.M) + ":" + p2(a.S) }; if (!m[st]) throw Err("This tool knows CONVERT styles 101, 103, 104, 105, 23, 108 and 112."); return m[st]; }

  function evaluate(src, dialect, vars) { var c = ctx0(dialect); if (vars) c.vars = vars; var e = new Parser(src, c).expr(); return ev(e, c); }
  function show(x, dialect) {
    if (x === null) return { text: "NULL", type: "NULL" };
    if (x.t === "s") return { text: "'" + x.v + "'", type: "text, " + x.v.length + " character" + (x.v.length === 1 ? "" : "s") };
    if (x.t === "n") return { text: numStr(x.v), type: "number" + (dialect === "tsql" ? (x.i ? " (whole number)" : " (decimal)") : "") };
    if (x.t === "d") return dialect === "oracle" ? { text: toChar(x.v, "DD-MON-RR"), type: "date, stored as " + iso(x.v).replace(/^(\d{4}-\d\d-\d\d)$/, "$1 00:00:00") + " (SQL*Plus shows dates as DD-MON-RR unless you use TO_CHAR)" } : { text: iso(x.v).replace(/^(\d{4}-\d\d-\d\d)$/, "$1 00:00:00.000").replace(/(\d\d:\d\d:\d\d)$/, "$1.000"), type: "datetime" };
    if (x.t === "b") return { text: x.v ? "TRUE" : "FALSE", type: "condition" };
    return { text: String(x.v), type: "" };
  }
  LT.sqlfn = { evaluate: evaluate, show: show, toChar: toChar, ORA: ORA, TSQL: TSQL, parseDate: parseDate, iso: iso, Parser: Parser, ev: ev };

  /* ---------- register into SQLite ---------- */
  function fromSql(v) { if (v === null || v === undefined) return null; if (typeof v === "number") return N(v, Number.isInteger(v)); return S(String(v)); }
  function toSql(x) { if (x === null) return null; if (x.t === "d") return iso(x.v); if (x.t === "b") return x.v ? 1 : 0; return x.v; }
  var ARITY = [
    function (f) { return function () { return f([]); }; },
    function (f) { return function (a) { return f([a]); }; },
    function (f) { return function (a, b) { return f([a, b]); }; },
    function (f) { return function (a, b, c) { return f([a, b, c]); }; },
    function (f) { return function (a, b, c, d) { return f([a, b, c, d]); }; },
    function (f) { return function (a, b, c, d, e) { return f([a, b, c, d, e]); }; },
    function (f) { return function (a, b, c, d, e, g) { return f([a, b, c, d, e, g]); }; },
    function (f) { return function (a, b, c, d, e, g, i) { return f([a, b, c, d, e, g, i]); }; }
  ];
  var REG = { oracle: ["INITCAP", "SUBSTR", "INSTR", "LPAD", "RPAD", "TRANSLATE", "CHR", "NVL2", "DECODE", "GREATEST", "LEAST", "ROUND", "TRUNC", "ADD_MONTHS", "MONTHS_BETWEEN", "LAST_DAY", "NEXT_DAY", "TO_CHAR", "TO_DATE", "TO_NUMBER"],
    tsql: ["LEFT", "RIGHT", "CHARINDEX", "REPLICATE", "REVERSE", "STUFF", "SPACE", "DATALENGTH", "DATEADD", "DATEDIFF", "DATENAME", "DATEPART", "YEAR", "MONTH", "DAY", "EOMONTH", "SQUARE"] };
  function variant(name, n) { var k = 0; return name.toLowerCase().replace(/[a-z]/g, function (ch) { return (n >> k++) & 1 ? ch.toUpperCase() : ch; }); }
  LT.sqlfn.register = function (db, dialect) {
    var tbl = dialect === "oracle" ? ORA : TSQL, c = ctx0(dialect);
    (REG[dialect] || []).forEach(function (name) {
      var f = tbl[name]; if (!f) return;
      var call = function (args) { var r; try { r = f[2](args.map(fromSql), c); } catch (e) { throw String(e.message || e); } if (name === "TO_CHAR" && r && r.t === "s") return r.v.replace(/^ /, ""); return toSql(r); };
      // sql.js keeps one callback per name string, so each arity gets its own letter case (SQLite ignores case)
      for (var n = f[0]; n <= Math.min(f[1], 7); n++) { if (name === "INSTR" && n === 2) continue; try { db.create_function(variant(name, n), ARITY[n](call)); } catch (e) { /* ignore */ } }
    });
  };

  /* ---------- function playground ---------- */
  LT.register("func-play", function (el, cfg) {
    var dialect = cfg.dialect || "oracle", tbl = dialect === "oracle" ? ORA : TSQL;
    var inp = LT.input(cfg.start || "", { label: "Expression", ph: dialect === "oracle" ? "e.g. INITCAP('hello world')" : "e.g. UPPER('hello')" });
    inp.style.width = "100%";
    var res = h("div.lt-fres", { "aria-live": "polite" }), err = LT.err(), hist = [], histBox = h("div");
    var pre = dialect === "oracle" ? "SELECT " : "SELECT ", post = dialect === "oracle" ? " FROM dual;" : ";";
    function run() {
      err.textContent = ""; var src = inp.value.trim().replace(/^SELECT\s+/i, "").replace(/\s+FROM\s+DUAL\s*;?$/i, "").replace(/;\s*$/, "");
      if (!src) { err.textContent = "Type an expression first."; return; }
      try {
        var r = evaluate(src, dialect), sh = show(r, dialect);
        res.innerHTML = esc(sh.text) + "<small>" + esc(sh.type) + "</small>";
        hist.unshift([esc(src), esc(sh.text)]); hist = hist.slice(0, 8);
        histBox.innerHTML = ""; histBox.appendChild(LT.table(["You ran", "Result"], hist, { caption: "Your last results" }));
        return r;
      } catch (e) { res.innerHTML = ""; err.textContent = e.sql ? e.message : "Could not read that expression: " + e.message; return undefined; }
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });
    var names = cfg.fns || Object.keys(tbl);
    var chips = h("div.lt-chips", h("b", "Functions:"), names.filter(function (n) { return tbl[n]; }).map(function (n) {
      return h("button.lt-chip", { type: "button", title: tbl[n][4], onclick: function () { inp.value = tbl[n][3]; run(); fnote.innerHTML = "<b>" + n + "</b>: " + esc(tbl[n][4]) + "."; } }, n);
    }));
    var fnote = LT.note("Click a function to load an example, then change the values.");
    el.append(h("p.lt-note", { html: "Type what goes after <code>" + pre.trim() + "</code>" + (dialect === "oracle" ? " (FROM dual is added for you)" : "") + ". Text goes in single quotes." }),
      h("div.lt-row", h("span.lt-mono", pre), inp, h("span.lt-mono", post.trim())), h("div.lt-acts", LT.btn("Run", run, "primary")), err, res, chips, fnote);
    if (cfg.tasks && cfg.tasks.length) {
      var i = 0, txt = h("p"), out = h("div"), sel = LT.select(cfg.tasks.map(function (t, k) { return [k, "Challenge " + (k + 1)]; }), 0, function () { i = +sel.value; draw(); }, "Challenge");
      var draw = function () { txt.innerHTML = "<b>Challenge " + (i + 1) + ".</b> " + cfg.tasks[i].t; out.innerHTML = ""; };
      var check = function () {
        var t = cfg.tasks[i], r = run(); out.innerHTML = ""; if (r === undefined) return;
        var want = show(evaluate(t.ref, dialect), dialect).text, got = show(r, dialect).text, src = inp.value.toUpperCase();
        var miss = [].concat(t.uses || []).filter(function (u) { return src.indexOf(u.toUpperCase()) < 0; });
        var ok = got === want && !miss.length;
        out.appendChild(h("p", { html: '<b class="' + (ok ? "lt-good" : "lt-badc") + '">' + (ok ? "Correct." : got !== want ? "Not yet: you got " + esc(got) + ", the task wants " + esc(want) + "." : "The value is right, but use " + miss.join(" and ") + " as the task asks.") + "</b>" }));
      };
      el.appendChild(h("div.lt-task", h("div.lt-row", sel, LT.btn("Check my answer", check, "primary"), LT.btn("Show an answer", function () { out.innerHTML = ""; out.appendChild(h("pre.lt-out", cfg.tasks[i].ref)); })), txt, out));
      draw();
    }
    el.appendChild(histBox);
    if (cfg.start) run();
  });

  /* ---------- TO_CHAR explainer ---------- */
  LT.register("tochar", function (el, cfg) {
    var d0 = cfg.date || iso(nowMs()), din = LT.input(d0, { size: 19, label: "Date and time" }), fin = LT.input(cfg.fmt || "fmDay, DDth Month YYYY HH:MI AM", { size: 30, label: "Format" });
    var res = h("div.lt-fres"), err = LT.err(), tb = h("div");
    function go() {
      err.textContent = ""; tb.innerHTML = "";
      var ms = parseDate(din.value, "oracle");
      if (ms == null) { err.textContent = "Write the date as YYYY-MM-DD HH:MI:SS, for example 2026-12-17 14:05:00."; res.innerHTML = ""; return; }
      var tr = [];
      try { var s = toChar(ms, fin.value, tr); res.innerHTML = "'" + esc(s) + "'<small>TO_CHAR(TO_DATE('" + esc(iso(ms)) + "', 'YYYY-MM-DD HH24:MI:SS'), '" + esc(fin.value) + "')</small>"; }
      catch (e) { res.innerHTML = ""; err.textContent = e.message; }
      tb.appendChild(LT.table(["Format part", "Gives", "Meaning"], tr.map(function (r) { return ["<code>" + esc(r[0]) + "</code>", "<code>" + esc(r[1]).replace(/ /g, "&middot;") + "</code>", esc(r[2])]; }), { caption: "How Oracle reads the format, left to right (a dot marks a space)" }));
    }
    din.addEventListener("input", go); fin.addEventListener("input", go);
    var chips = h("div.lt-chips", h("b", "Formats:"), (cfg.fmts || ["DD-MON-YYYY", "DD/MM/YY", "Month DD, YYYY", "fmMonth DD, YYYY", "Day DD Mon", "HH24:MI:SS", "HH:MI AM", "DDD", "Q", "DDth \"of\" Month"]).map(function (f) { return h("button.lt-chip", { type: "button", onclick: function () { fin.value = f; go(); } }, f); }));
    el.append(h("div.lt-row", LT.field("Date (YYYY-MM-DD HH:MI:SS)", din), LT.field("Format mask", fin)), chips, err, res, tb);
    go();
  });

  /* ---------- stored procedure runner (a small T-SQL interpreter) ---------- */
  function splitLines(src) { return src.replace(/\r/g, "").split("\n"); }
  LT.register("proc-run", function (el, cfg) {
    var presets = cfg.presets || [];
    var ta = h("textarea.lt-mono", { rows: 12, spellcheck: "false", "aria-label": "T-SQL script" });
    ta.value = presets[0] ? presets[0].sql : "";
    var sel = presets.length > 1 ? LT.select(presets.map(function (p, k) { return [k, p.t]; }), 0, function () { ta.value = presets[+sel.value].sql; build(); }, "Example") : null;
    var code = h("div.lt-code"), vars = h("div"), out = h("div.lt-out"), expl = h("div.lt-explain"), err = LT.err(), frames = [], pl;
    function build() {
      err.textContent = "";
      var need = /\bSELECT\b[\s\S]*\bFROM\b/i.test(ta.value) && (cfg.db || cfg.setup);
      (need ? LT.load("sql").then(function () { return LT.sqlk.open(cfg, { dialect: "tsql" }); }) : Promise.resolve(null)).then(function (r) {
        try { frames = interpret(ta.value, r && r.db); } catch (e) { frames = [{ line: -1, text: e.sql ? e.message : "Could not read the script: " + e.message, scopes: [], out: [] }]; }
        if (r) r.db.close();
        pl.reset(frames.length);
      }, function (e) { err.textContent = "SQLite did not start: " + (e && e.message || e); });
    }
    pl = LT.player({ frames: 1, ms: 1300, render: function (i) {
      var f = frames[i]; if (!f) return;
      var lines = splitLines(ta.value); code.innerHTML = "";
      lines.forEach(function (l, k) { code.appendChild(h("div" + (k === f.line ? ".cur" : ""), l || " ")); });
      vars.innerHTML = "";
      f.scopes.forEach(function (s) { vars.appendChild(LT.table(["Variable", "Value", "Note"], s.rows, { caption: s.name })); });
      out.innerHTML = ""; f.out.forEach(function (o) { if (typeof o === "string") out.appendChild(document.createTextNode(o + "\n")); else out.appendChild(LT.sqlk.grid(o.cols, o.rows)); });
      expl.innerHTML = f.text;
      var cur = code.querySelector(".cur"); if (cur && cur.scrollIntoView && code.scrollHeight > code.clientHeight) code.scrollTop = cur.offsetTop - 40;
    } });
    el.append(sel ? LT.row(LT.field("Example", sel)) : "", ta, h("div.lt-acts", LT.btn("Run step by step", build, "primary")), err, pl.el, expl, h("div.lt-split", code, h("div", vars, h("p.lt-note", "Messages and results:"), out)));
    build();
  });

  // interpret a T-SQL script with CREATE PROCEDURE, DECLARE, SET, IF/ELSE, PRINT, SELECT and EXEC; returns frames
  function interpret(src, db) {
    var lines = splitLines(src), toks = [], frames = [], outp = [], procs = {}, scopes = [{ name: "Caller (your batch)", vars: {}, meta: {} }];
    // tokens keep their line number; statements are read by a small recursive reader
    lines.forEach(function (l, n) {
      var x = l.replace(/--.*$/, "");
      var re = /N?'(?:[^']|'')*'|@?[A-Za-z_][\w$#]*|\d+\.?\d*|<>|!=|<=|>=|[-+*\/%(),=<>;.]/g, m;
      while ((m = re.exec(x))) toks.push({ v: m[0], u: m[0].toUpperCase(), line: n });
      if (/^\s*GO\s*$/i.test(l)) toks.push({ v: ";", u: ";", line: n });
    });
    var p = 0;
    function peek(u) { return toks[p] && toks[p].u === u; }
    function eat(u) { if (u && !peek(u)) throw Err("Expected " + u + (toks[p] ? " near line " + (toks[p].line + 1) + " ('" + toks[p].v + "')" : " at the end") + "."); return toks[p++]; }
    function skipSemi() { while (peek(";") || peek("GO")) p++; }
    function snap() { return scopes.map(function (s) { return { name: s.name, rows: Object.keys(s.vars).map(function (k) { var v = s.vars[k]; return [s.meta[k] && s.meta[k].show || k.toLowerCase(), esc(show(v, "tsql").text), esc(s.meta[k] && s.meta[k].note || "")]; }) }; }); }
    function frame(line, text) { if (frames.length > 400) throw Err("The script runs too many steps (is there an endless loop?)."); frames.push({ line: line, text: text, scopes: snap(), out: outp.slice() }); }
    function c() { return { d: "tsql", vars: scopes[scopes.length - 1].vars }; }
    // read an expression: tokens until a stop word at depth 0
    function exprText(stops) {
      var start = p, d = 0, parts = [];
      while (toks[p]) {
        var u = toks[p].u;
        if (u === "(") d++; if (u === ")") { if (!d) break; d--; }
        if (!d && (stops.indexOf(u) >= 0 || u === ";")) break;
        if (!d && toks[p + 1] && toks[p].line !== toks[p + 1].line && stmtStart(toks[p + 1].u) && !/^(\+|-|\*|\/|AND|OR|,|=|<|>|<>|<=|>=)$/.test(u)) { parts.push(toks[p].v); p++; break; }
        parts.push(toks[p].v); p++;
      }
      if (p === start) throw Err("A value is missing near line " + ((toks[p] || toks[p - 1] || { line: 0 }).line + 1) + ".");
      return parts.join(" ").replace(/\s*\.\s*/g, ".");
    }
    function stmtStart(u) { return /^(SET|IF|ELSE|PRINT|SELECT|EXEC|EXECUTE|DECLARE|BEGIN|END|RETURN|CREATE|DROP|INSERT|UPDATE|DELETE)$/.test(u); }
    function val(text) { return ev(new Parser(text, c()).expr(), c()); }
    function typeOf() { var t = eat().u; if (peek("(")) { eat("("); while (!peek(")")) p++; eat(")"); } return t; }
    function block(run) { // one statement or BEGIN...END; returns false on RETURN
      skipSemi();
      if (peek("BEGIN")) { eat("BEGIN"); var go = true; while (toks[p] && !peek("END")) { if (go) go = stmt(run); else skipStmt(); skipSemi(); } eat("END"); return go; }
      return stmt(run);
    }
    function skipStmt() { stmt(false); }
    function stmt(run) {
      skipSemi(); var t = toks[p]; if (!t) return true; var ln = t.line;
      if (t.u === "CREATE" && toks[p + 1] && /^(PROCEDURE|PROC)$/.test(toks[p + 1].u)) {
        p += 2; var name = eat().v.replace(/^dbo\./i, ""), params = [];
        if (peek("(")) eat("(");
        while (toks[p] && toks[p].v[0] === "@") {
          var pn = eat().u, ty = typeOf(), def = undefined, out = false;
          if (peek("=")) { eat("="); def = exprText([",", "AS", "OUTPUT", "OUT", ")"]); }
          if (peek("OUTPUT") || peek("OUT")) { p++; out = true; }
          params.push({ n: pn, ty: ty, def: def, out: out });
          if (peek(",")) eat(",");
        }
        if (peek(")")) eat(")");
        eat("AS");
        var bodyStart = p;
        // find the end of the body: the statement after it, or the end of the batch
        var depth = 0;
        while (toks[p]) { if (toks[p].u === "BEGIN") depth++; if (toks[p].u === "END") { depth--; if (depth <= 0) { p++; break; } } if (depth === 0 && (peek("GO") || (toks[p].u === ";" && toks[p + 1] && /^(EXEC|EXECUTE|DECLARE|DROP)$/.test(toks[p + 1].u)))) break; p++; }
        if (run) { procs[name.toUpperCase()] = { name: name, params: params, start: bodyStart, end: p }; frame(ln, "<b>CREATE PROCEDURE " + esc(name) + "</b>: SQL Server checks the code and stores it in the database. Nothing inside it runs yet. Parameters: " + (params.map(function (q) { return q.n.toLowerCase() + " " + q.ty + (q.out ? " OUTPUT" : ""); }).join(", ") || "none") + "."); }
        return true;
      }
      if (t.u === "DROP") { p++; var kind = eat().u, nm = eat().v; if (run) { delete procs[nm.toUpperCase()]; frame(ln, "<b>DROP " + kind + "</b> " + esc(nm) + ": the stored procedure is removed from the database."); } return true; }
      if (t.u === "DECLARE") {
        p++;
        do {
          if (peek(",")) eat(",");
          var vn = eat().u; if (vn[0] !== "@") throw Err("Variable names start with @ (line " + (ln + 1) + ").");
          typeOf(); var v = null;
          if (peek("=")) { eat("="); var tx = exprText([","]); if (run) v = val(tx); }
          if (run) { scopes[scopes.length - 1].vars[vn] = v; scopes[scopes.length - 1].meta[vn] = { note: "declared here" }; }
        } while (peek(","));
        if (run) frame(ln, "<b>DECLARE</b> makes the variables. A variable with no starting value is NULL.");
        return true;
      }
      if (t.u === "SET") {
        p++; var sv = eat().u; eat("="); var st = exprText([]);
        if (run) { if (!(sv in c().vars)) throw Err("Must declare the scalar variable \"" + sv.toLowerCase() + "\"."); var nv = val(st); c().vars[sv] = nv; frame(ln, "<b>SET</b> " + esc(sv.toLowerCase()) + " = " + esc(st) + " gives <b>" + esc(show(nv, "tsql").text) + "</b>."); }
        return true;
      }
      if (t.u === "PRINT") { p++; var pt = exprText([]); if (run) { var pv = val(pt); outp.push(pv === null ? "" : str(pv, c())); frame(ln, "<b>PRINT</b> sends a message to the Messages tab: " + (pv === null ? "an empty line (the value is NULL; adding NULL to text gives NULL)" : "'" + esc(str(pv, c())) + "'") + "."); } return true; }
      if (t.u === "IF") {
        p++; var ct = exprText(["BEGIN", "SET", "PRINT", "SELECT", "RETURN", "EXEC", "INSERT", "UPDATE", "DELETE"]), cv = run ? truth(val(ct)) : null;
        if (run) frame(ln, "<b>IF</b> " + esc(ct) + " is <b>" + (cv === null ? "UNKNOWN (a NULL is involved), so it counts as false" : cv ? "TRUE" : "FALSE") + "</b>.");
        var g1 = block(run && cv === true), g2 = true;
        skipSemi();
        if (peek("ELSE")) { eat("ELSE"); g2 = block(run && cv !== true); }
        return g1 && g2;
      }
      if (t.u === "RETURN") { p++; if (run) frame(ln, "<b>RETURN</b> leaves the procedure at once."); return !run; }
      if (t.u === "BEGIN") return block(run);
      if (t.u === "EXEC" || t.u === "EXECUTE") {
        p++; var pnm = eat().v, args = [];
        while (toks[p] && !peek(";") && !(toks[p - 1] && toks[p].line !== toks[p - 1].line && stmtStart(toks[p].u))) {
          var named = null; if (toks[p].v[0] === "@" && toks[p + 1] && toks[p + 1].u === "=") { named = toks[p].u; p += 2; }
          var at = exprText([",", "OUTPUT", "OUT"]), isOut = false;
          if (peek("OUTPUT") || peek("OUT")) { p++; isOut = true; }
          args.push({ named: named, text: at, out: isOut });
          if (peek(",")) eat(","); else break;
        }
        if (run) call(ln, pnm, args);
        return true;
      }
      if (t.u === "SELECT" || t.u === "INSERT" || t.u === "UPDATE" || t.u === "DELETE") {
        var s0 = p; while (toks[p] && !peek(";") && !(p > s0 && toks[p].line !== toks[p - 1].line && /^(SET|IF|ELSE|PRINT|EXEC|EXECUTE|DECLARE|END|RETURN|DROP|CREATE)$/.test(toks[p].u) && !(t.u === "UPDATE" && toks[p].u === "SET"))) p++;
        if (!run) return true;
        var sqlT = toks.slice(s0, p).map(function (x) { return x.v; }).join(" ").replace(/\s*\.\s*/g, ".").replace(/\s*,/g, ",").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
        var asg = sqlT.match(/^SELECT\s+(@\w+)\s*=\s*([\s\S]+)$/i);
        if (asg && !/\bFROM\b/i.test(sqlT)) { var av = val(asg[2]); c().vars[asg[1].toUpperCase()] = av; frame(ln, "<b>SELECT</b> " + esc(asg[1]) + " = … works like SET here: " + esc(show(av, "tsql").text) + "."); return true; }
        var lit = sqlT.replace(/@\w+/g, function (x) { var k = x.toUpperCase(); if (!(k in c().vars)) throw Err("Must declare the scalar variable \"" + x + "\"."); var v = c().vars[k]; return v === null ? "NULL" : v.t === "n" ? String(v.v) : "'" + String(str(v, c())).replace(/'/g, "''") + "'"; });
        if (!db) { frame(ln, "This statement reads a table, but no sample table is loaded for this example: <code>" + esc(lit) + "</code>"); return true; }
        var items = LT.sqlk.run(db, { dialect: "tsql", seqs: {} }, lit, {}), e = LT.sqlk.firstErr(items), set = LT.sqlk.lastSet(items);
        if (e) throw Err(e.err);
        if (set) outp.push(set);
        frame(ln, "The statement runs with the parameter values put in: <code>" + esc(lit) + "</code>" + (set ? " It returns " + set.rows.length + " row(s), shown on the Results tab." : " " + items[items.length - 1].changed + " row(s) affected."));
        return true;
      }
      throw Err("This runner does not know '" + t.v + "' (line " + (ln + 1) + "). It handles CREATE PROCEDURE, DECLARE, SET, IF/ELSE, PRINT, SELECT and EXEC.");
    }
    function call(ln, name, args) {
      var pr = procs[name.toUpperCase()];
      if (!pr) throw Err("Could not find stored procedure '" + name + "'. Run its CREATE PROCEDURE first.");
      var callerV = c().vars, sc = { name: "Inside " + pr.name, vars: {}, meta: {} }, links = [], notes = [];
      pr.params.forEach(function (q, i) {
        var a = null; args.forEach(function (x, k) { if (x.named ? x.named === q.n : k === i && !x.named) a = x; });
        var v;
        if (!a) { if (q.def === undefined) throw Err("Procedure or function '" + pr.name + "' expects parameter '" + q.n.toLowerCase() + "', which was not supplied."); v = val(q.def); notes.push(q.n.toLowerCase() + " uses its default value"); }
        else {
          if (a.out && !q.out) throw Err("The formal parameter \"" + q.n.toLowerCase() + "\" was not declared as an OUTPUT parameter, but the actual parameter passed in requested output.");
          v = val(a.text);
          if (q.out && a.out) { if (!/^@\w+$/.test(a.text.trim())) throw Err("An OUTPUT argument must be a variable, not a value (" + a.text + ")."); links.push([q.n, a.text.trim().toUpperCase()]); }
          if (q.out && !a.out) notes.push(q.n.toLowerCase() + " is OUTPUT, but the call left out the word OUTPUT, so the new value will not come back");
        }
        sc.vars[q.n] = v; sc.meta[q.n] = { note: q.out ? (a && a.out ? "OUTPUT: copied back to " + a.text.trim().toLowerCase() + " at the end" : "OUTPUT parameter (not linked)") : "input: a copy of the value" };
      });
      if (args.length > pr.params.length) throw Err("Procedure or function " + pr.name + " has too many arguments specified.");
      scopes.push(sc);
      frame(ln, "<b>EXEC " + esc(pr.name) + "</b>: the values are copied into the parameters and the procedure starts." + (notes.length ? " Note: " + esc(notes.join("; ")) + "." : ""));
      var save = p; p = pr.start;
      var depth = 0; void depth;
      while (p < pr.end) { var go = block(true); skipSemi(); if (!go) break; }
      p = save;
      scopes.pop();
      links.forEach(function (l) { callerV[l[1]] = sc.vars[l[0]]; });
      frame(ln, "The procedure ends and control goes back to the caller." + (!pr.params.some(function (q) { return q.out; }) ? "" : links.length ? " OUTPUT values are copied back: " + links.map(function (l) { return esc(l[1].toLowerCase()) + " = " + esc(show(sc.vars[l[0]], "tsql").text); }).join(", ") + "." : " No value comes back, because no OUTPUT argument was linked."));
    }
    frame(-1, "The script is ready. Press Next to run it one statement at a time.");
    try { while (p < toks.length) { block(true); skipSemi(); } }
    catch (e) { scopes = scopes.slice(0, 1); outp.push("Error: " + e.message); frame(toks[Math.min(p, toks.length - 1)] ? toks[Math.min(p, toks.length - 1)].line : -1, '<b class="lt-badc">Error.</b> ' + esc(e.message) + " SQL Server stops the batch here."); return frames; }
    frame(-1, "Finished. The Messages and Results area shows what SQL Server Management Studio would show.");
    return frames;
  }
  LT.sqlfn.interpret = interpret;
})();
