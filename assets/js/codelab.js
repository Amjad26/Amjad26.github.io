/* Code lab widget: tabs, Copy, an in-place editor and a live preview for the Web Engineering labs.
   Markup contract: see README.md. No dependencies besides Prism (optional).
   Options may be set before this file loads: window.CodeLab = { imgBase, reactUrl, autoRun }. */
(function () {
  "use strict";
  var preset = window.CodeLab && typeof window.CodeLab === "object" ? window.CodeLab : {};
  if (preset.__loaded) return;

  /* =====================================================================================
     Console bridge. This function is serialised with toString() and runs inside the
     preview frame. It must stay self-contained (no outer variables).
     bridge({ exportOnly: true }) returns the formatter without installing anything.
     ===================================================================================== */
  function bridge(cfg) {
    cfg = cfg || {};
    var OP = Object.prototype;
    var hasOwn = function (o, k) { return OP.hasOwnProperty.call(o, k); };
    var tagOf = function (v) { try { return OP.toString.call(v).slice(8, -1); } catch (e) { return "Object"; } };
    var KEY_RE = /^[a-zA-Z_][a-zA-Z_0-9]*$/;
    var INDEX_RE = /^(0|[1-9][0-9]*)$/;
    var OBJ = 0, ARR = 1, ARR_EXTRAS = 2;
    var BUILTIN = { Object: 1, Array: 1, Function: 1, Date: 1, RegExp: 1, Error: 1, TypeError: 1, RangeError: 1,
      SyntaxError: 1, ReferenceError: 1, EvalError: 1, URIError: 1, Map: 1, Set: 1, WeakMap: 1, WeakSet: 1,
      Promise: 1, Number: 1, String: 1, Boolean: 1, Symbol: 1, BigInt: 1 };
    var TYPED = { Int8Array: 1, Uint8Array: 1, Uint8ClampedArray: 1, Int16Array: 1, Uint16Array: 1, Int32Array: 1,
      Uint32Array: 1, Float32Array: 1, Float64Array: 1, BigInt64Array: 1, BigUint64Array: 1 };
    function rep(s, n) { var o = ""; while (n-- > 0) o += s; return o; }
    function hex(c) { var h = c.toString(16).toUpperCase(); return "\\x" + (h.length < 2 ? "0" + h : h); }

    function strEscape(str) {
      var q = "'";
      if (str.indexOf("'") !== -1) {
        if (str.indexOf('"') === -1) q = '"';
        else if (str.indexOf("`") === -1 && str.indexOf("${") === -1) q = "`";
      }
      var out = "";
      for (var i = 0; i < str.length; i++) {
        var c = str.charCodeAt(i);
        if (c < 0x20 || (c >= 0x7f && c <= 0x9f)) {
          out += c === 8 ? "\\b" : c === 9 ? "\\t" : c === 10 ? "\\n" : c === 12 ? "\\f" : c === 13 ? "\\r" : hex(c);
        } else if (c === 0x5c) out += "\\\\";
        else if (c === 0x27 && q === "'") out += "\\'";
        else out += str.charAt(i);
      }
      return q + out + q;
    }
    function splitLines(s) {
      var out = [], start = 0;
      for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) { out.push(s.slice(start, i + 1)); start = i + 1; }
      if (start < s.length || out.length === 0) out.push(s.slice(start));
      return out;
    }
    function symStr(s) { try { return String(s); } catch (e) { return "Symbol()"; } }
    function fmtNum(n) { return n === 0 && 1 / n < 0 ? "-0" : String(n); }

    function formatPrimitive(ctx, v) {
      switch (typeof v) {
        case "string":
          if (v.length > 16 && v.length > ctx.breakLength - ctx.indentationLvl - 4) {
            return splitLines(v).map(strEscape).join(" +\n" + rep(" ", ctx.indentationLvl + 2));
          }
          return strEscape(v);
        case "number": return fmtNum(v);
        case "bigint": return String(v) + "n";
        case "boolean": return String(v);
        case "undefined": return "undefined";
        case "symbol": return symStr(v);
      }
      return String(v);
    }

    function getConstructorName(obj) {
      var o = obj, first, guard = 0;
      while (o && guard++ < 1000) {
        var d;
        try { d = Object.getOwnPropertyDescriptor(o, "constructor"); } catch (e) { d = undefined; }
        if (d && typeof d.value === "function" && d.value.name !== "") {
          var ok = false;
          try { ok = obj instanceof d.value; } catch (e) { ok = false; }
          if (ok) return String(d.value.name);
        }
        o = Object.getPrototypeOf(o);
        if (first === undefined) first = o;
      }
      if (first === null) return null;
      return tagOf(obj) + " <Complex prototype>";
    }
    function getPrefix(constructor, fallback, size) {
      if (constructor === null) return "[" + fallback + size + ": null prototype] ";
      return constructor + size + " ";
    }
    function getKeys(v) {
      var keys = Object.keys(v);
      var syms = Object.getOwnPropertySymbols ? Object.getOwnPropertySymbols(v) : [];
      for (var i = 0; i < syms.length; i++) {
        try { if (OP.propertyIsEnumerable.call(v, syms[i])) keys.push(syms[i]); } catch (e) {}
      }
      return keys;
    }
    function nonIndexKeys(v) {
      return getKeys(v).filter(function (k) { return typeof k === "symbol" || !INDEX_RE.test(k); });
    }
    function isDomNode(v) {
      try {
        return typeof v.nodeType === "number" && typeof v.nodeName === "string" && typeof v.cloneNode === "function";
      } catch (e) { return false; }
    }
    function isWindow(v) { try { return v.window === v && typeof v.document === "object"; } catch (e) { return false; } }
    function domShort(n) {
      if (n.nodeType === 1) {
        var s = "<" + String(n.tagName || n.nodeName).toLowerCase();
        if (n.id) s += ' id="' + n.id + '"';
        var cls = typeof n.className === "string" ? n.className : n.getAttribute && n.getAttribute("class");
        if (cls) s += ' class="' + cls + '"';
        return s + ">";
      }
      if (n.nodeType === 3) return "#text " + strEscape(String(n.nodeValue));
      if (n.nodeType === 8) return "<" + "!-- " + String(n.nodeValue) + " --" + ">";
      if (n.nodeType === 9) return "#document";
      return String(n.nodeName);
    }
    function isError(v) {
      var t = tagOf(v);
      if (t === "Error" || t === "DOMException") return true;
      try { return v instanceof Error; } catch (e) { return false; }
    }
    function formatError(err, ctx) {
      var name, message, stack;
      try { name = err.name != null ? String(err.name) : "Error"; } catch (e) { name = "Error"; }
      try { message = err.message != null ? String(err.message) : ""; } catch (e) { message = ""; }
      try { stack = typeof err.stack === "string" ? err.stack : ""; } catch (e) { stack = ""; }
      var header = message ? name + ": " + message : name;
      var s;
      if (stack && stack.indexOf(header) === 0) s = stack;
      else if (stack && stack.indexOf(name) === 0 && /\n\s+at /.test(stack)) s = stack;
      else if (stack) s = header;
      else s = "[" + header + "]";
      if (ctx.indentationLvl !== 0) s = s.split("\n").join("\n" + rep(" ", ctx.indentationLvl));
      return s;
    }
    function functionBase(fn, constructor) {
      var src = "";
      try { src = Function.prototype.toString.call(fn); } catch (e) {}
      var name = "";
      try { name = typeof fn.name === "string" ? fn.name : ""; } catch (e) {}
      if (/^class[\s{]/.test(src)) {
        var b = "[class " + (name || "(anonymous)");
        try {
          var sup = Object.getPrototypeOf(fn);
          if (sup && sup.name) b += " extends " + sup.name;
        } catch (e) {}
        return b + "]";
      }
      var type = tagOf(fn);
      if (type !== "AsyncFunction" && type !== "GeneratorFunction" && type !== "AsyncGeneratorFunction") type = "Function";
      var base = "[" + type;
      if (constructor === null) base += " (null prototype)";
      base += name === "" ? " (anonymous)" : ": " + name;
      return base + "]";
    }

    function formatValue(ctx, value, recurseTimes) {
      if (typeof value !== "object" && typeof value !== "function") return formatPrimitive(ctx, value);
      if (value === null) return "null";
      if (isWindow(value)) return "[Window]";
      if (isDomNode(value)) return domShort(value);
      if (ctx.seen.indexOf(value) !== -1) {
        var index = 1;
        if (!ctx.circular) { ctx.circular = new Map(); ctx.circular.set(value, index); }
        else {
          index = ctx.circular.get(value);
          if (index === undefined) { index = ctx.circular.size + 1; ctx.circular.set(value, index); }
        }
        return "[Circular *" + index + "]";
      }
      return formatRaw(ctx, value, recurseTimes);
    }

    function formatRaw(ctx, value, recurseTimes) {
      var constructor = getConstructorName(value);
      var tag = tagOf(value);
      var keys, base = "", braces, formatter = null, extrasType = OBJ, prefix, size;
      var isArr = Array.isArray(value);
      if (isArr || TYPED[tag] || tag === "NodeList" || tag === "HTMLCollection" || tag === "Arguments") {
        var len = value.length;
        if (tag === "Arguments") prefix = "[Arguments] ";
        else if (isArr) prefix = constructor === "Array" ? "" : getPrefix(constructor, "Array", "(" + len + ")");
        else prefix = getPrefix(constructor, tag, "(" + len + ")");
        keys = isArr || TYPED[tag] ? nonIndexKeys(value) : [];
        braces = [prefix + "[", "]"];
        if (len === 0 && keys.length === 0) return braces[0] + "]";
        extrasType = ARR_EXTRAS;
        formatter = formatList;
      } else if (tag === "Set" || tag === "Map") {
        size = value.size;
        prefix = getPrefix(constructor, tag, "(" + size + ")");
        keys = getKeys(value);
        if (size === 0 && keys.length === 0) return prefix + "{}";
        braces = [prefix + "{", "}"];
        formatter = tag === "Set" ? formatSet : formatMap;
      } else {
        keys = getKeys(value);
        braces = ["{", "}"];
        if (typeof value === "function") {
          base = functionBase(value, constructor);
          if (keys.length === 0) return base;
        } else if (tag === "RegExp") {
          base = RegExp.prototype.toString.call(value);
          prefix = getPrefix(constructor, "RegExp", "");
          if (prefix !== "RegExp ") base = prefix + base;
          if (keys.length === 0 || recurseTimes > ctx.depth) return base;
        } else if (tag === "Date") {
          var t = Date.prototype.getTime.call(value);
          base = t !== t ? "Invalid Date" : Date.prototype.toISOString.call(value);
          prefix = getPrefix(constructor, "Date", "");
          if (prefix !== "Date ") base = prefix + base;
          if (keys.length === 0) return base;
        } else if (isError(value)) {
          base = formatError(value, ctx);
          keys = keys.filter(function (k) { return k !== "stack" && k !== "message"; });
          if (keys.length === 0) return base;
        } else if (tag === "Promise") {
          braces[0] = getPrefix(constructor, "Promise", "") + "{";
          formatter = function () { return ["<pending>"]; };
        } else if (tag === "WeakSet" || tag === "WeakMap") {
          braces[0] = getPrefix(constructor, tag, "") + "{";
          formatter = function () { return ["<items unknown>"]; };
        } else if (tag === "ArrayBuffer") {
          return getPrefix(constructor, "ArrayBuffer", "") + "{ byteLength: " + value.byteLength + " }";
        } else if ((tag === "Number" || tag === "String" || tag === "Boolean" || tag === "BigInt" || tag === "Symbol") && typeof value === "object") {
          var prim;
          try { prim = value.valueOf(); } catch (e) { prim = undefined; }
          if (tag === "String") keys = keys.filter(function (k) { return typeof k === "symbol" || !INDEX_RE.test(k); });
          base = "[" + tag + ": " + formatPrimitive(Object.assign({}, ctx, { breakLength: Infinity }), prim) + "]";
          if (keys.length === 0) return base;
        } else if (constructor === "Object") {
          if (keys.length === 0) return "{}";
        } else if (constructor === null) {
          braces[0] = "[Object: null prototype] {";
          if (keys.length === 0) return "[Object: null prototype] {}";
        } else {
          if (keys.length === 0) return constructor + " {}";
          braces[0] = constructor + " {";
        }
      }
      if (recurseTimes > ctx.depth && ctx.depth !== null) {
        if (constructor === null) return "[Object: null prototype]";
        if (isArr) return "[Array]";
        return "[" + (constructor || tag) + "]";
      }
      recurseTimes += 1;
      ctx.seen.push(value);
      ctx.currentDepth = recurseTimes;
      var output = formatter ? formatter(ctx, value, recurseTimes) : [];
      for (var i = 0; i < keys.length; i++) output.push(formatProperty(ctx, value, recurseTimes, keys[i], extrasType));
      if (ctx.circular) {
        var idx = ctx.circular.get(value);
        if (idx !== undefined) {
          var ref = "<ref *" + idx + ">";
          base = base === "" ? ref : ref + " " + base;
        }
      }
      ctx.seen.pop();
      return reduceToSingleString(ctx, output, base, braces, extrasType, recurseTimes, value);
    }

    function formatList(ctx, value, recurseTimes) {
      var len = Math.min(ctx.maxArrayLength, value.length), out = [], holes = 0, sparse = Array.isArray(value);
      for (var i = 0; i < len; i++) {
        if (sparse && !hasOwn(value, i)) { holes++; continue; }
        if (holes) { out.push("<" + holes + " empty item" + (holes > 1 ? "s" : "") + ">"); holes = 0; }
        out.push(formatProperty(ctx, value, recurseTimes, i, ARR));
      }
      if (holes) out.push("<" + holes + " empty item" + (holes > 1 ? "s" : "") + ">");
      var rest = value.length - len;
      if (rest > 0) out.push("... " + rest + " more item" + (rest > 1 ? "s" : ""));
      return out;
    }
    function formatSet(ctx, value, recurseTimes) {
      var out = [];
      ctx.indentationLvl += 2;
      value.forEach(function (v) { out.push(formatValue(ctx, v, recurseTimes)); });
      ctx.indentationLvl -= 2;
      return out;
    }
    function formatMap(ctx, value, recurseTimes) {
      var out = [];
      ctx.indentationLvl += 2;
      value.forEach(function (v, k) { out.push(formatValue(ctx, k, recurseTimes) + " => " + formatValue(ctx, v, recurseTimes)); });
      ctx.indentationLvl -= 2;
      return out;
    }
    function formatProperty(ctx, value, recurseTimes, key, type) {
      var desc, str;
      try { desc = Object.getOwnPropertyDescriptor(value, key); } catch (e) { desc = undefined; }
      if (!desc) { var v; try { v = value[key]; } catch (e) { v = undefined; } desc = { value: v, enumerable: true }; }
      if (desc.value !== undefined) {
        ctx.indentationLvl += 2;
        str = formatValue(ctx, desc.value, recurseTimes);
        ctx.indentationLvl -= 2;
      } else if (desc.get !== undefined) str = desc.set !== undefined ? "[Getter/Setter]" : "[Getter]";
      else if (desc.set !== undefined) str = "[Setter]";
      else str = "undefined";
      if (type === ARR) return str;
      var name;
      if (typeof key === "symbol") name = "[" + symStr(key) + "]";
      else if (key === "__proto__") name = "['__proto__']";
      else if (desc.enumerable === false) name = "[" + key + "]";
      else if (KEY_RE.test(key)) name = key;
      else name = strEscape(String(key));
      return name + ": " + str;
    }
    function groupArrayElements(ctx, output, value) {
      var totalLength = 0, maxLength = 0, i = 0, outputLength = output.length;
      if (ctx.maxArrayLength < output.length) outputLength--;
      var separatorSpace = 2, dataLen = new Array(outputLength);
      for (; i < outputLength; i++) {
        var l = output[i].length;
        dataLen[i] = l;
        totalLength += l + separatorSpace;
        if (maxLength < l) maxLength = l;
      }
      var actualMax = maxLength + separatorSpace;
      if (actualMax * 3 + ctx.indentationLvl < ctx.breakLength &&
          (totalLength / actualMax > 5 || maxLength <= 6)) {
        var averageBias = Math.sqrt(actualMax - totalLength / output.length);
        var biasedMax = Math.max(actualMax - 3 - averageBias, 1);
        var columns = Math.min(
          Math.round(Math.sqrt(2.5 * biasedMax * outputLength) / biasedMax),
          Math.floor((ctx.breakLength - ctx.indentationLvl) / actualMax),
          ctx.compact * 4,
          15);
        if (columns <= 1) return output;
        var tmp = [], maxLineLength = [];
        for (i = 0; i < columns; i++) {
          var lineLength = 0;
          for (var j = i; j < output.length; j += columns) if (dataLen[j] > lineLength) lineLength = dataLen[j];
          maxLineLength.push(lineLength + separatorSpace);
        }
        var padStart = true;
        if (value !== undefined) {
          for (i = 0; i < output.length; i++) {
            if (typeof value[i] !== "number" && typeof value[i] !== "bigint") { padStart = false; break; }
          }
        }
        for (i = 0; i < outputLength; i += columns) {
          var max = Math.min(i + columns, outputLength), str = "", k = i;
          for (; k < max - 1; k++) {
            var cell = output[k] + ", ";
            str += padStart ? cell.padStart(maxLineLength[k - i], " ") : cell.padEnd(maxLineLength[k - i], " ");
          }
          if (padStart) str += output[k].padStart(maxLineLength[k - i] - separatorSpace, " ");
          else str += output[k];
          tmp.push(str);
        }
        if (ctx.maxArrayLength < output.length) tmp.push(output[outputLength]);
        output = tmp;
      }
      return output;
    }
    function isBelowBreakLength(ctx, output, start, base) {
      var total = output.length + start;
      if (total + output.length > ctx.breakLength) return false;
      for (var i = 0; i < output.length; i++) {
        total += output[i].length;
        if (total > ctx.breakLength) return false;
      }
      return base === "" || base.indexOf("\n") === -1;
    }
    function reduceToSingleString(ctx, output, base, braces, extrasType, recurseTimes, value) {
      var entries = output.length;
      if (extrasType === ARR_EXTRAS && entries > 6) output = groupArrayElements(ctx, output, value);
      if (ctx.currentDepth - recurseTimes < ctx.compact && entries === output.length) {
        var start = output.length + ctx.indentationLvl + braces[0].length + base.length + 10;
        if (isBelowBreakLength(ctx, output, start, base)) {
          var joined = output.join(", ");
          if (joined.indexOf("\n") === -1) return (base ? base + " " : "") + braces[0] + " " + joined + " " + braces[1];
        }
      }
      var ind = "\n" + rep(" ", ctx.indentationLvl);
      return (base ? base + " " : "") + braces[0] + ind + "  " + output.join("," + ind + "  ") + ind + braces[1];
    }
    function inspect(value, o) {
      o = o || {};
      var ctx = { seen: [], circular: null, indentationLvl: 0, currentDepth: 0,
        depth: o.depth === undefined ? 2 : o.depth, breakLength: o.breakLength || 80, compact: 3,
        maxArrayLength: o.maxArrayLength === undefined ? 100 : o.maxArrayLength };
      try { return formatValue(ctx, value, 0); } catch (e) { return "[value could not be shown]"; }
    }
    function hasBuiltInToString(v) {
      try {
        if (typeof v.toString !== "function") return true;
        if (hasOwn(v, "toString")) return false;
        var p = v;
        do { p = Object.getPrototypeOf(p); } while (p && !hasOwn(p, "toString"));
        if (!p) return true;
        var d = Object.getOwnPropertyDescriptor(p, "constructor");
        return !!(d && typeof d.value === "function" && BUILTIN[d.value.name]);
      } catch (e) { return true; }
    }
    function formatArgs(args) {
      var first = args[0], a = 0, str = "", join = "";
      if (typeof first === "string") {
        if (args.length === 1) return first;
        var tempStr, lastPos = 0;
        for (var i = 0; i < first.length - 1; i++) {
          if (first.charCodeAt(i) === 37) {
            var next = first.charCodeAt(++i);
            if (a + 1 !== args.length) {
              var arg;
              switch (next) {
                case 115: // %s
                  arg = args[++a];
                  if (typeof arg === "number") tempStr = fmtNum(arg);
                  else if (typeof arg === "bigint") tempStr = arg + "n";
                  else if (typeof arg !== "object" || arg === null || !hasBuiltInToString(arg)) tempStr = String(arg);
                  else tempStr = inspect(arg, { depth: 0 });
                  break;
                case 106: // %j
                  try { tempStr = JSON.stringify(args[++a]); } catch (e) { tempStr = "[Circular]"; }
                  break;
                case 100: // %d
                  arg = args[++a];
                  tempStr = typeof arg === "bigint" ? arg + "n" : typeof arg === "symbol" ? "NaN" : fmtNum(Number(arg));
                  break;
                case 79: tempStr = inspect(args[++a]); break; // %O
                case 111: tempStr = inspect(args[++a], { depth: 4 }); break; // %o
                case 105: // %i
                  arg = args[++a];
                  tempStr = typeof arg === "bigint" ? arg + "n" : typeof arg === "symbol" ? "NaN" : fmtNum(parseInt(arg));
                  break;
                case 102: // %f
                  arg = args[++a];
                  tempStr = typeof arg === "symbol" ? "NaN" : fmtNum(parseFloat(arg));
                  break;
                case 99: a += 1; tempStr = ""; break; // %c
                case 37: str += first.slice(lastPos, i); lastPos = i + 1; continue; // %%
                default: continue;
              }
              if (lastPos !== i - 1) str += first.slice(lastPos, i - 1);
              str += tempStr;
              lastPos = i + 1;
            } else if (next === 37) {
              str += first.slice(lastPos, i);
              lastPos = i + 1;
            }
          }
        }
        if (lastPos !== 0) {
          a++;
          join = " ";
          if (lastPos < first.length) str += first.slice(lastPos);
        }
      }
      while (a < args.length) {
        var value = args[a];
        str += join;
        str += typeof value !== "string" ? inspect(value) : value;
        join = " ";
        a++;
      }
      return str;
    }
    function table(data, props) {
      if (data === null || typeof data !== "object") return formatArgs([data]);
      var cellOf = function (v) {
        var depth = v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 2 ? -1 : 0;
        return inspect(v, { depth: depth, maxArrayLength: 3, breakLength: Infinity });
      };
      var tag = tagOf(data), head, cols;
      if (tag === "Map") {
        var ix = [], ks = [], vs = [], n = 0;
        data.forEach(function (v, k) { ix.push(String(n++)); ks.push(cellOf(k)); vs.push(cellOf(v)); });
        return renderTable(["(iteration index)", "Key", "Values"], [ix, ks, vs]);
      }
      if (tag === "Set") {
        var ix2 = [], vs2 = [], m = 0;
        data.forEach(function (v) { ix2.push(String(m++)); vs2.push(cellOf(v)); });
        return renderTable(["(iteration index)", "Values"], [ix2, vs2]);
      }
      var map = Object.create(null), order = [], hasPrim = false, values = [];
      var index = Object.keys(data);
      for (var i = 0; i < index.length; i++) {
        var item = data[index[i]];
        var prim = item === null || (typeof item !== "function" && typeof item !== "object");
        if (props === undefined && prim) { hasPrim = true; values[i] = cellOf(item); }
        else {
          var keys = props || Object.keys(item);
          for (var j = 0; j < keys.length; j++) {
            var key = keys[j];
            if (!map[key]) { map[key] = []; order.push(key); }
            map[key][i] = (prim && props) || !hasOwn(item, key) ? "" : cellOf(item[key]);
          }
        }
      }
      head = order.slice();
      cols = order.map(function (k) { return map[k]; });
      if (hasPrim) { head.push("Values"); cols.push(values); }
      head.unshift("(index)");
      cols.unshift(index);
      return renderTable(head, cols);
    }
    function renderTable(head, columns) {
      var widths = head.map(function (h) { return h.length; }), rows = [], longest = 0, i, j;
      for (i = 0; i < columns.length; i++) longest = Math.max(longest, columns[i].length);
      for (i = 0; i < head.length; i++) {
        for (j = 0; j < longest; j++) {
          if (!rows[j]) rows[j] = [];
          var v = hasOwn(columns[i], j) && columns[i][j] !== undefined ? columns[i][j] : "";
          rows[j][i] = v;
          widths[i] = Math.max(widths[i] || 0, v.length);
        }
      }
      var row = function (r) {
        var out = "\u2502 ";
        for (var k = 0; k < r.length; k++) {
          out += r[k] + rep(" ", widths[k] - r[k].length);
          if (k !== r.length - 1) out += " \u2502 ";
        }
        return out + " \u2502";
      };
      var div = widths.map(function (w) { return rep("\u2500", w + 2); });
      var res = "\u250c" + div.join("\u252c") + "\u2510\n" + row(head) + "\n" + "\u251c" + div.join("\u253c") + "\u2524\n";
      for (i = 0; i < rows.length; i++) res += row(rows[i]) + "\n";
      return res + "\u2514" + div.join("\u2534") + "\u2518";
    }

    if (cfg.exportOnly) {
      return { inspect: inspect, format: function () { return formatArgs(arguments); }, formatArgs: formatArgs, table: table };
    }

    /* ---------- installed inside the preview frame ---------- */
    var W = window, con = W.console || {}, orig = {};
    var post = function (msg) { msg.__codelab = 1; try { W.parent.postMessage(msg, "*"); } catch (e) {} };
    var indent = "", counts = {}, timers = {};
    function send(level, text) {
      if (/^Download the React DevTools/.test(text)) return;
      if (indent) text = text.split("\n").map(function (l) { return indent + l; }).join("\n");
      post({ type: "console", level: level, text: text });
    }
    function wrap(name, fn) {
      var o = con[name];
      orig[name] = o;
      con[name] = function () {
        try { if (typeof o === "function") o.apply(con, arguments); } catch (e) {}
        try { fn.apply(null, arguments); } catch (e) { send("error", "[console." + name + " could not show this value]"); }
      };
    }
    ["log", "info", "debug"].forEach(function (m) { wrap(m, function () { send("log", formatArgs(arguments)); }); });
    wrap("warn", function () { send("warn", formatArgs(arguments)); });
    wrap("error", function () { send("error", formatArgs(arguments)); });
    wrap("dir", function (v) { send("log", inspect(v)); });
    wrap("table", function (d, p) { send("log", table(d, p)); });
    wrap("trace", function () { send("error", "Trace" + (arguments.length ? ": " + formatArgs(arguments) : "")); });
    wrap("assert", function (ok) {
      if (ok) return;
      var rest = Array.prototype.slice.call(arguments, 1);
      if (rest.length && typeof rest[0] === "string") rest[0] = "Assertion failed: " + rest[0];
      else rest.unshift("Assertion failed");
      send("error", formatArgs(rest));
    });
    wrap("count", function (l) { l = l === undefined ? "default" : String(l); counts[l] = (counts[l] || 0) + 1; send("log", l + ": " + counts[l]); });
    wrap("countReset", function (l) { counts[l === undefined ? "default" : String(l)] = 0; });
    wrap("group", function () { if (arguments.length) send("log", formatArgs(arguments)); indent += "  "; });
    wrap("groupCollapsed", function () { if (arguments.length) send("log", formatArgs(arguments)); indent += "  "; });
    wrap("groupEnd", function () { indent = indent.slice(2); });
    var now = function () { return W.performance && performance.now ? performance.now() : Date.now(); };
    var elapsed = function (l) { var ms = now() - timers[l]; return ms < 1000 ? ms.toFixed(3) + "ms" : (ms / 1000).toFixed(3) + "s"; };
    wrap("time", function (l) { timers[l === undefined ? "default" : String(l)] = now(); });
    wrap("timeLog", function (l) {
      l = l === undefined ? "default" : String(l);
      if (!(l in timers)) return send("warn", "Warning: No such label '" + l + "' for console.timeLog()");
      var rest = Array.prototype.slice.call(arguments, 1);
      send("log", l + ": " + elapsed(l) + (rest.length ? " " + formatArgs(rest) : ""));
    });
    wrap("timeEnd", function (l) {
      l = l === undefined ? "default" : String(l);
      if (!(l in timers)) return send("warn", "Warning: No such label '" + l + "' for console.timeEnd()");
      send("log", l + ": " + elapsed(l));
      delete timers[l];
    });
    wrap("clear", function () { indent = ""; post({ type: "clear" }); });

    W.addEventListener("error", function (e) {
      var msg = e && e.message ? String(e.message) : e && e.error ? String(e.error) : "Script error.";
      msg = msg.replace(/^Uncaught\s+/, "");
      post({ type: "console", level: "error", text: "Uncaught " + msg, line: (e && e.lineno) || 0, uncaught: 1 });
    });
    W.addEventListener("unhandledrejection", function (e) {
      var r = e && e.reason, t;
      if (r && typeof r === "object" && "message" in r && "name" in r) t = String(r.name) + ": " + String(r.message);
      else t = inspect(r);
      post({ type: "console", level: "error", text: "Uncaught (in promise) " + t });
    });

    // Sandboxed frames have no storage or cookies: give the page temporary in-memory copies.
    ["localStorage", "sessionStorage"].forEach(function (name) {
      var ok = false;
      try { ok = !!W[name] && typeof W[name].getItem === "function"; W[name].length; } catch (e) { ok = false; }
      if (ok) return;
      var data = Object.create(null);
      var store = {
        getItem: function (k) { k = String(k); return k in data ? data[k] : null; },
        setItem: function (k, v) { data[String(k)] = String(v); },
        removeItem: function (k) { delete data[String(k)]; },
        clear: function () { data = Object.create(null); },
        key: function (i) { var ks = Object.keys(data); return i < ks.length ? ks[i] : null; },
        get length() { return Object.keys(data).length; }
      };
      try { Object.defineProperty(W, name, { value: store, configurable: true }); } catch (e) {}
    });
    try { void document.cookie; } catch (e) {
      var jar = "";
      try { Object.defineProperty(document, "cookie", { get: function () { return jar; }, set: function (v) { var p = String(v).split(";")[0]; jar = jar ? jar + "; " + p : p; }, configurable: true }); } catch (x) {}
    }

    var pages = cfg.pages || [];
    W.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var href = (a.getAttribute("href") || "").trim();
      if (href.charAt(0) === "#") {
        e.preventDefault();
        var id = href.slice(1);
        try { id = decodeURIComponent(id); } catch (x) {}
        var el = id ? document.getElementById(id) || document.getElementsByName(id)[0] : null;
        if (!el) { if (!id || id === "top") W.scrollTo(0, 0); return; }
        try { el.scrollIntoView(); } catch (x) {}
        try { W.location.hash = href; } catch (x) {}
        return;
      }
      if (/^(https?:)?\/\//i.test(href)) { e.preventDefault(); W.open(a.href || href, "_blank"); return; }
      if (/^(mailto|tel|javascript|data|blob):/i.test(href)) return;
      var file = href.split("#")[0].split("?")[0].replace(/^\.\//, "");
      if (pages.indexOf(file) !== -1) { e.preventDefault(); post({ type: "nav", file: file }); return; }
      e.preventDefault();
      send("warn", 'The link to "' + href + '" leads to a page that is not part of this example.');
    }, false);
    W.addEventListener("submit", function (e) {
      if (e.defaultPrevented) return;
      var f = e.target;
      var method = ((e.submitter && e.submitter.getAttribute("formmethod")) || (f.getAttribute && f.getAttribute("method")) || "").toLowerCase();
      if (method === "dialog") return;
      e.preventDefault();
      var fd = null;
      try { fd = new FormData(f, e.submitter || undefined); } catch (x) { try { fd = new FormData(f); } catch (y) {} }
      var p = new URLSearchParams();
      if (fd) fd.forEach(function (v, k) { p.append(k, typeof v === "string" ? v : (v && v.name) || ""); });
      send("log", "Form submitted: " + p.toString());
    }, false);
  }

  var fmt = bridge({ exportOnly: true });
  var BRIDGE_SRC = "(" + bridge.toString() + ")";

  /* =====================================================================================
     Helpers
     ===================================================================================== */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function jsonForScript(v) { return JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029"); }
  function inlineScript(code) { return String(code).replace(/<\/(script)/gi, "<\\/$1"); }
  function inlineStyle(code) { return String(code).replace(/<\/(style)/gi, "<\\/$1"); }
  function countLines(s) { var n = 0; for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++; return n; }
  function absUrl(rel) {
    try { return new URL(rel, location.href).href; } catch (e) { return rel; }
  }
  function opt(name, fallback) { var v = api && api.options ? api.options[name] : undefined; return v === undefined ? fallback : v; }
  function imgBase() { var b = opt("imgBase"); return b ? absUrl(b) : absUrl("../assets/img/we/"); }
  function reactUrl() { var r = opt("reactUrl"); return r ? absUrl(r) : absUrl("../assets/vendor/we-react.js"); }
  function bridgeTag(cfg) { return "<script>" + BRIDGE_SRC + "(" + jsonForScript(cfg || {}) + ");</" + "script>"; }
  function normPath(p) {
    var out = [];
    p.split("/").forEach(function (s) { if (s === "" || s === ".") return; if (s === "..") out.pop(); else out.push(s); });
    return out.join("/");
  }
  function dirOf(p) { var i = p.lastIndexOf("/"); return i < 0 ? "" : p.slice(0, i + 1); }
  function getAttr(tag, name) {
    var m = new RegExp("\\s" + name + "\\s*=\\s*(\"([^\"]*)\"|'([^']*)'|([^\\s>\"']+))", "i").exec(tag);
    return m ? (m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4]) : null;
  }
  function hasAttr(tag, name) { return new RegExp("\\s" + name + "(\\s|=|>|/)", "i").test(tag); }
  function rewriteImages(text, base, mode) {
    if (!base) return text;
    if (mode === "js") return text.replace(/(["'`])(?:\.\/)?images\//g, function (m, q) { return q + base; });
    var out = text.replace(/(url\(\s*)(["']?)(?:\.{0,2}\/)?images\//gi, function (m, a, q) { return a + q + base; });
    if (mode === "html") {
      out = out.replace(/(\s(?:src|href|poster|data-src)\s*=\s*)(["']?)(?:\.{0,2}\/)?images\//gi, function (m, a, q) { return a + q + base; });
    }
    return out;
  }
  function toList(files) {
    if (Array.isArray(files)) return files;
    return Object.keys(files).map(function (k) { return { name: k, content: files[k] }; });
  }

  /* Chunks keep track of where every line of the built document came from. */
  function assemble(chunks) {
    var html = "", line = 1, map = [];
    chunks.forEach(function (c) {
      if (!c.text) return;
      var n = countLines(c.text);
      if (c.file) map.push({ start: line, end: line + n, file: c.file, line: c.line || 1 });
      html += c.text;
      line += n;
    });
    return { html: html, lineMap: map };
  }
  function mapLine(lineMap, docLine) {
    if (!lineMap || !docLine) return null;
    for (var i = 0; i < lineMap.length; i++) {
      var m = lineMap[i];
      if (docLine >= m.start && docLine <= m.end) return { file: m.file, line: m.line + (docLine - m.start) };
    }
    return null;
  }

  /* ---------- web: one HTML document from the task files ---------- */
  function buildWebDoc(files, o) {
    o = o || {};
    var list = toList(files), by = {};
    list.forEach(function (f) { by[f.name] = f.content; });
    var htmls = list.filter(function (f) { return /\.html?$/i.test(f.name); }).map(function (f) { return f.name; });
    var entry = o.entry && by[o.entry] != null ? o.entry : by["index.html"] != null ? "index.html" : htmls[0];
    var base = o.imgBase === undefined ? imgBase() : o.imgBase;
    var src;
    if (entry) src = by[entry];
    else {
      // No HTML file: make a page that loads every stylesheet and script.
      entry = null;
      src = "<!doctype html>\n<html><head><meta charset=\"utf-8\">\n" +
        list.filter(function (f) { return /\.css$/i.test(f.name); }).map(function (f) { return '<link rel="stylesheet" href="' + f.name + '">\n'; }).join("") +
        "</head><body>\n" +
        list.filter(function (f) { return /\.m?js$/i.test(f.name); }).map(function (f) { return '<script src="' + f.name + '"></' + 'script>\n'; }).join("") +
        "</body></html>\n";
    }
    var dir = entry ? dirOf(entry) : "";
    var resolve = function (ref) {
      if (!ref) return null;
      ref = ref.trim().split("#")[0].split("?")[0];
      if (/^([a-z]+:|\/\/)/i.test(ref)) return null;
      var p = ref.charAt(0) === "/" ? normPath(ref) : normPath(dir + ref);
      return by[p] != null ? p : null;
    };
    var edits = [];
    var re = /<!--[\s\S]*?-->|<link\b[^>]*>|<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, m;
    while ((m = re.exec(src))) {
      var tag = m[0];
      if (tag.charAt(1) === "!") continue;
      if (/^<link/i.test(tag)) {
        var href = getAttr(tag, "href"), file = resolve(href);
        var rel = (getAttr(tag, "rel") || "").toLowerCase();
        if (!file || !(/stylesheet/.test(rel) || /\.css$/i.test(file))) continue;
        var media = getAttr(tag, "media");
        edits.push({ start: m.index, end: m.index + tag.length, chunks: [
          { text: "<style data-file=\"" + esc(file) + "\"" + (media ? ' media="' + esc(media) + '"' : "") + ">\n" },
          { text: inlineStyle(rewriteImages(by[file], base, "css")), file: file, line: 1 },
          { text: "\n</style>" }
        ] });
      } else {
        var attrs = m[1] || "", srcRef = getAttr("<s " + attrs + ">", "src"), jsFile = resolve(srcRef);
        if (!jsFile) continue;
        var a = " " + attrs;
        var isModule = /^module$/i.test(getAttr(a + ">", "type") || "");
        var deferred = !isModule && (hasAttr(a + ">", "defer") || hasAttr(a + ">", "async"));
        var kept = a.replace(/\s(src|defer|async)(\s*=\s*("[^"]*"|'[^']*'|[^\s>"']+))?/gi, "").replace(/\s+$/, "").replace(/^\s+/, " ");
        var chunks = [
          { text: "<script data-file=\"" + esc(jsFile) + "\"" + kept + ">\n" },
          { text: inlineScript(rewriteImages(by[jsFile], base, "js")), file: jsFile, line: 1 },
          { text: "\n</" + "script>" }
        ];
        if (deferred) {
          edits.push({ start: m.index, end: m.index + tag.length, chunks: [{ text: "<!-- " + esc(jsFile) + " runs at the end of the page (defer) -->" }] });
          edits.push({ deferred: true, chunks: chunks });
        } else edits.push({ start: m.index, end: m.index + tag.length, chunks: chunks });
      }
    }
    // where the bridge goes: right after <head>, else after <html>, else after the doctype, else first
    var at = 0, hm = /<head(\s[^>]*)?>/i.exec(src) || /<html(\s[^>]*)?>/i.exec(src) || /<!doctype[^>]*>/i.exec(src);
    if (hm) at = hm.index + hm[0].length;
    var lowered = src.toLowerCase(), bodyEnd = lowered.lastIndexOf("</body");
    if (bodyEnd < 0) bodyEnd = lowered.lastIndexOf("</html");
    if (bodyEnd < 0) bodyEnd = src.length;
    var inserts = [];
    if (o.bridge !== false) inserts.push({ start: at, end: at, chunks: [{ text: bridgeTag({ pages: htmls }) }] });
    var deferredChunks = [];
    edits.forEach(function (e) { if (e.deferred) deferredChunks = deferredChunks.concat({ text: "\n" }, e.chunks); });
    if (deferredChunks.length) inserts.push({ start: bodyEnd, end: bodyEnd, chunks: deferredChunks.concat({ text: "\n" }) });
    var all = edits.filter(function (e) { return !e.deferred; }).concat(inserts);
    all.sort(function (x, y) { return x.start - y.start || (x.end - x.start) - (y.end - y.start); });
    var out = [], pos = 0, lineAt = function (i) { return 1 + countLines(src.slice(0, i)); };
    all.forEach(function (e) {
      if (e.start < pos) return; // overlapping (should not happen)
      if (e.start > pos) out.push({ text: rewriteImages(src.slice(pos, e.start), base, "html"), file: entry, line: lineAt(pos) });
      out = out.concat(e.chunks);
      pos = e.end;
    });
    if (pos < src.length) out.push({ text: rewriteImages(src.slice(pos), base, "html"), file: entry, line: lineAt(pos) });
    var res = assemble(out);
    res.entry = entry;
    res.pages = htmls;
    return res;
  }

  /* ---------- js: a blank page that runs one program ---------- */
  function buildJsDoc(name, code) {
    return assemble([
      { text: "<!doctype html>\n<html><head><meta charset=\"utf-8\">" + bridgeTag({}) + "</head><body>\n<script>\n" },
      { text: inlineScript(code), file: name, line: 1 },
      { text: "\n</" + "script>\n</body></html>\n" }
    ]);
  }

  /* ---------- react: the lab runtime runs the files ---------- */
  function buildReactDoc(files, start, url) {
    var map = {};
    toList(files).forEach(function (f) { map[f.name] = f.content; });
    var FILES = JSON.stringify(map).replace(/<\/script/gi, "<\\/script").replace(/</g, "\\u003c");
    return "<!doctype html><html><head><meta charset=\"utf-8\">" + bridgeTag({}) +
      "<style>body{font-family:system-ui,sans-serif;margin:8px}</style>" +
      "<script src=\"" + esc(url || reactUrl()) + "\"></" + "script></head><body><div id=\"root\"></div><script>" +
      "try{WE.run(" + FILES + ",{startPath:" + jsonForScript(start || "/") + "})}catch(e){console.error(e.message);" +
      "document.body.insertAdjacentHTML('beforeend','<pre style=\"color:#b00020;white-space:pre-wrap\">'+e.message.replace(/</g,'&lt;')+'</pre>')}" +
      "</" + "script></body></html>";
  }

  function highlightHTML(text, lang) {
    var P = window.Prism;
    try {
      if (P && P.languages && P.languages[lang] && typeof P.highlight === "function") return P.highlight(text, P.languages[lang], lang);
    } catch (e) {}
    return esc(text);
  }
  function highlightEl(code) {
    var P = window.Prism;
    if (!P || typeof P.highlightElement !== "function") return;
    try { P.highlightElement(code); } catch (e) {}
  }
  function storeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) {} }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(label, cls, onClick) {
    var b = el("button", "cl-btn" + (cls ? " " + cls : ""), label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  var isMac = /Mac|iPhone|iPad/.test((navigator.platform || "") + (navigator.userAgent || ""));
  var uid = 0;

  /* =====================================================================================
     One widget
     ===================================================================================== */
  var instances = [];

  function CodeLabWidget(root) {
    var self = this;
    this.root = root;
    var kind = (root.getAttribute("data-kind") || "static").toLowerCase();
    if (["web", "js", "react", "node", "static"].indexOf(kind) < 0) kind = "static";
    this.kind = kind;
    this.id = root.getAttribute("data-id") || "codelab-" + (uid + 1);
    this.height = Math.max(120, parseInt(root.getAttribute("data-height"), 10) || 360);
    this.start = root.getAttribute("data-start") || "/";
    this.runnable = kind === "web" || kind === "js" || kind === "react";
    this.editing = false;
    this.ran = false;
    this.frame = null;
    this.lineMap = null;
    var n = ++uid;
    var prefix = "cl" + n + "-";

    var panes = Array.prototype.slice.call(root.querySelectorAll(":scope > .cl-pane"));
    var tabs = root.querySelector(":scope > .cl-tabs");
    if (!tabs) {
      tabs = el("div", "cl-tabs");
      tabs.setAttribute("role", "tablist");
      tabs.setAttribute("aria-label", "Files");
      panes.forEach(function (p, i) {
        var b = el("button", null, p.getAttribute("data-file") || "file " + (i + 1));
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("data-file", p.getAttribute("data-file") || "");
        tabs.appendChild(b);
      });
      root.insertBefore(tabs, root.firstChild);
    }
    var tabBtns = Array.prototype.slice.call(tabs.querySelectorAll("[role=tab], button"));
    this.files = panes.map(function (pane, i) {
      var name = pane.getAttribute("data-file") || "file" + (i + 1);
      var tab = tabBtns.filter(function (b) { return b.getAttribute("data-file") === name; })[0] || tabBtns[i];
      var pre = pane.querySelector("pre");
      if (!pre) { pre = el("pre"); pane.appendChild(pre); }
      var code = pre.querySelector("code");
      var lang = pane.getAttribute("data-lang") || "none";
      if (!code) { code = el("code", "language-" + lang, pre.textContent); pre.textContent = ""; pre.appendChild(code); }
      var original = code.textContent;
      var f = { name: name, lang: lang, pane: pane, pre: pre, code: code, tab: tab, original: original, current: original, key: "codelab:" + self.id + ":" + name };
      if (tab) {
        tab.id = tab.id || prefix + "tab" + i;
        pane.id = pane.id || prefix + "pane" + i;
        tab.setAttribute("aria-controls", pane.id);
        pane.setAttribute("aria-labelledby", tab.id);
      }
      if (self.runnable) {
        var saved = storeGet(f.key);
        if (saved !== null && saved !== original) { f.current = saved; code.textContent = saved; }
        else if (saved !== null) storeSet(f.key, null);
      }
      if (!code.querySelector(".token")) highlightEl(code);
      return f;
    });
    this.tabsEl = tabs;
    this.tabBtns = this.files.map(function (f) { return f.tab; }).filter(Boolean);
    var sel = 0;
    this.files.forEach(function (f, i) { if (f.tab && f.tab.getAttribute("aria-selected") === "true") sel = i; });
    this.select(sel);

    tabs.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b || !tabs.contains(b)) return;
      var i = self.indexOfTab(b);
      if (i >= 0) self.select(i);
    });
    tabs.addEventListener("keydown", function (e) {
      var i = self.indexOfTab(document.activeElement), len = self.files.length, j = null;
      if (i < 0) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % len;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i + len - 1) % len;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = len - 1;
      if (j === null) return;
      e.preventDefault();
      self.select(j, true);
    });

    // header row: tabs on the left, buttons on the right
    var head = el("div", "cl-head");
    root.insertBefore(head, tabs);
    head.appendChild(tabs);
    var bar = el("div", "cl-bar");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Code actions");
    head.appendChild(bar);
    this.live = el("span", "cl-sr");
    this.live.setAttribute("aria-live", "polite");
    head.appendChild(this.live);

    if (this.runnable) {
      this.runBtn = button("Run", "cl-primary", function () { self.run(); });
      this.runBtn.setAttribute("aria-label", "Run the code");
      this.editBtn = button("Edit", null, function () { self.setEditing(!self.editing); });
      this.editBtn.setAttribute("aria-pressed", "false");
      this.resetBtn = button("Reset", null, function () { self.reset(); });
      this.resetBtn.setAttribute("aria-label", "Reset every file to the original code");
      this.resetBtn.hidden = true;
      bar.appendChild(this.runBtn);
      bar.appendChild(this.editBtn);
      bar.appendChild(this.resetBtn);
      this.hint = el("p", "cl-hint", "Editing: " + (isMac ? "Cmd" : "Ctrl") + "+Enter runs the code. Tab adds two spaces; press Esc, then Tab, to leave the editor.");
      this.hint.id = prefix + "hint";
      this.hint.hidden = true;
      head.appendChild(this.hint);
    }
    this.copyBtn = button("Copy", null, function () { self.copy(); });
    this.copyBtn.setAttribute("aria-label", "Copy the code of the open file");
    bar.appendChild(this.copyBtn);
    this.files.forEach(function (f) { self.markEdited(f); });
    root.classList.add("cl-ready", "cl-kind-" + kind);
  }

  CodeLabWidget.prototype.indexOfTab = function (b) {
    for (var i = 0; i < this.files.length; i++) if (this.files[i].tab === b) return i;
    return -1;
  };
  CodeLabWidget.prototype.select = function (i, focus) {
    this.current = i;
    this.files.forEach(function (f, j) {
      var on = j === i;
      if (f.tab) { f.tab.setAttribute("aria-selected", on ? "true" : "false"); f.tab.tabIndex = on ? 0 : -1; }
      f.pane.hidden = !on;
    });
    if (focus && this.files[i].tab) this.files[i].tab.focus();
  };
  CodeLabWidget.prototype.say = function (msg) {
    var live = this.live;
    live.textContent = "";
    setTimeout(function () { live.textContent = msg; }, 30);
  };
  CodeLabWidget.prototype.copy = function () {
    var f = this.files[this.current], text = f.current, self = this, btn = this.copyBtn;
    var done = function (ok) {
      btn.textContent = ok ? "Copied" : "Copy failed";
      self.say(ok ? f.name + " copied" : "Could not copy. Select the code and copy it by hand.");
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.textContent = "Copy"; }, 1600);
    };
    var fallback = function () {
      var ta = el("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      btn.focus();
      done(ok);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      else fallback();
    } catch (e) { fallback(); }
  };

  /* ---------- editing ---------- */
  CodeLabWidget.prototype.markEdited = function (f) {
    var edited = f.current !== f.original;
    if (f.tab) {
      var mark = f.tab.querySelector(".cl-mark");
      if (edited && !mark) { mark = el("span", "cl-mark", "edited"); f.tab.appendChild(mark); }
      else if (!edited && mark) f.tab.removeChild(mark);
      f.tab.classList.toggle("cl-edited", edited);
    }
    if (this.resetBtn) this.resetBtn.hidden = !this.files.some(function (x) { return x.current !== x.original; });
  };
  CodeLabWidget.prototype.buildEditor = function (f) {
    var self = this;
    var wrap = el("div", "cl-ed"), inner = el("div", "cl-ed-in"), pre = el("pre", "cl-ed-hl language-" + f.lang), code = el("code", "language-" + f.lang);
    pre.setAttribute("aria-hidden", "true");
    pre.appendChild(code);
    var ta = el("textarea", "cl-ed-ta");
    ta.setAttribute("spellcheck", "false");
    ta.setAttribute("autocapitalize", "off");
    ta.setAttribute("autocomplete", "off");
    ta.setAttribute("autocorrect", "off");
    ta.setAttribute("wrap", "off");
    ta.setAttribute("aria-label", "Edit " + f.name);
    if (this.hint) ta.setAttribute("aria-describedby", this.hint.id);
    inner.appendChild(pre);
    inner.appendChild(ta);
    wrap.appendChild(inner);
    f.pane.appendChild(wrap);
    f.ed = { wrap: wrap, code: code, ta: ta, escArmed: false, saveT: 0 };
    ta.addEventListener("input", function () {
      f.current = ta.value;
      self.paint(f);
      clearTimeout(f.ed.saveT);
      f.ed.saveT = setTimeout(function () { self.save(f); }, 250);
      self.markEdited(f);
      self.follow(f);
    });
    ta.addEventListener("scroll", function () { ta.scrollTop = 0; ta.scrollLeft = 0; });
    ta.addEventListener("keyup", function (e) { if (/^(Arrow|Home|End|Page)/.test(e.key)) self.follow(f); });
    ta.addEventListener("click", function () { self.follow(f); });
    ta.addEventListener("blur", function () { clearTimeout(f.ed.saveT); self.save(f); });
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { f.ed.escArmed = true; return; }
      if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (f.ed.escArmed) { f.ed.escArmed = false; return; }
        e.preventDefault();
        self.insert(f, "  ");
        return;
      }
      f.ed.escArmed = false;
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); self.save(f); self.run(); return; }
      if (e.key === "Enter" && !e.shiftKey && !e.altKey && !e.isComposing) {
        var before = ta.value.slice(0, ta.selectionStart);
        var line = before.slice(before.lastIndexOf("\n") + 1);
        var ind = /^[ \t]*/.exec(line)[0];
        if (ind) { e.preventDefault(); self.insert(f, "\n" + ind); }
      }
    });
  };
  CodeLabWidget.prototype.insert = function (f, text) {
    var ta = f.ed.ta, ok = false;
    try { ok = document.execCommand && document.execCommand("insertText", false, text); } catch (e) { ok = false; }
    if (!ok) {
      var s = ta.selectionStart, e2 = ta.selectionEnd;
      if (typeof ta.setRangeText === "function") ta.setRangeText(text, s, e2, "end");
      else { ta.value = ta.value.slice(0, s) + text + ta.value.slice(e2); ta.selectionStart = ta.selectionEnd = s + text.length; }
      var ev;
      try { ev = new Event("input", { bubbles: true }); } catch (x) { ev = document.createEvent("Event"); ev.initEvent("input", true, false); }
      ta.dispatchEvent(ev);
    }
  };
  CodeLabWidget.prototype.paint = function (f) {
    var t = f.ed.ta.value;
    // a trailing newline needs something after it, or the highlighted copy is one line shorter
    f.ed.code.innerHTML = highlightHTML(t, f.lang) + (t === "" || t.charAt(t.length - 1) === "\n" ? " " : "");
    f.ed.ta.scrollTop = 0;
    f.ed.ta.scrollLeft = 0;
  };
  CodeLabWidget.prototype.follow = function (f) {
    var ta = f.ed.ta, wrap = f.ed.wrap;
    if (!wrap.clientHeight || typeof getComputedStyle !== "function") return;
    var cs = getComputedStyle(ta);
    var lh = parseFloat(cs.lineHeight) || 20, pt = parseFloat(cs.paddingTop) || 0, pl = parseFloat(cs.paddingLeft) || 0;
    if (!this.charW) {
      var probe = el("span", null, "0000000000");
      probe.style.visibility = "hidden";
      f.ed.code.appendChild(probe);
      this.charW = probe.getBoundingClientRect().width / 10 || 8;
      f.ed.code.removeChild(probe);
    }
    var before = ta.value.slice(0, ta.selectionEnd), row = countLines(before), col = before.length - before.lastIndexOf("\n") - 1;
    var y = pt + row * lh, x = pl + col * this.charW;
    if (y < wrap.scrollTop) wrap.scrollTop = Math.max(0, y - pt);
    else if (y + lh > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = y + lh + pt - wrap.clientHeight;
    if (x < wrap.scrollLeft + pl) wrap.scrollLeft = Math.max(0, x - pl * 2);
    else if (x + this.charW > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = x + this.charW + pl - wrap.clientWidth;
  };
  CodeLabWidget.prototype.save = function (f) { storeSet(f.key, f.current === f.original ? null : f.current); };
  CodeLabWidget.prototype.setEditing = function (on) {
    var self = this;
    this.editing = on;
    this.editBtn.setAttribute("aria-pressed", on ? "true" : "false");
    this.hint.hidden = !on;
    this.root.classList.toggle("cl-editing", on);
    this.files.forEach(function (f) {
      if (on) {
        if (!f.ed) self.buildEditor(f);
        f.ed.ta.value = f.current;
        self.paint(f);
        f.ed.wrap.hidden = false;
        f.pre.hidden = true;
      } else if (f.ed) {
        clearTimeout(f.ed.saveT);
        self.save(f);
        f.ed.wrap.hidden = true;
        f.pre.hidden = false;
        if (f.code.textContent !== f.current) { f.code.textContent = f.current; highlightEl(f.code); }
      }
    });
    if (on) this.files[this.current].ed.ta.focus();
    this.say(on ? "Editing. Changes are saved in this browser." : "Editing finished.");
  };
  CodeLabWidget.prototype.reset = function () {
    var self = this;
    this.files.forEach(function (f) {
      f.current = f.original;
      storeSet(f.key, null);
      if (f.ed) { clearTimeout(f.ed.saveT); f.ed.ta.value = f.original; self.paint(f); }
      if (f.code.textContent !== f.original) { f.code.textContent = f.original; highlightEl(f.code); }
      self.markEdited(f);
    });
    this.say("Every file is back to the original code.");
    (this.editing ? this.files[this.current].ed.ta : this.editBtn).focus();
    if (this.ran && this.kind !== "js") this.run();
  };

  /* ---------- running ---------- */
  CodeLabWidget.prototype.ensureRunArea = function () {
    if (this.area) return;
    var self = this, area = el("div", "cl-run");
    var last = this.files[this.files.length - 1].pane;
    last.parentNode.insertBefore(area, last.nextSibling);
    this.area = area;
    if (this.kind !== "js") {
      var pv = el("div", "cl-preview"), ph = el("div", "cl-preview-head");
      this.pvTitle = el("span", "cl-preview-title", "Preview");
      ph.appendChild(this.pvTitle);
      if (this.kind === "web") {
        var open = button("Open in new tab", "cl-small", function () { self.openTab(); });
        ph.appendChild(open);
      }
      var fw = el("div", "cl-frame-wrap");
      fw.style.height = this.height + "px";
      pv.appendChild(ph);
      pv.appendChild(fw);
      area.appendChild(pv);
      this.frameWrap = fw;
    } else {
      this.frameWrap = el("div", "cl-hidden-frame");
      area.appendChild(this.frameWrap);
    }
    var con = el("div", "cl-console"), ch = el("div", "cl-console-head");
    this.conTitle = el("span", null, this.kind === "js" ? "Browser console" : "Console");
    ch.appendChild(this.conTitle);
    ch.appendChild(button("Clear", "cl-small cl-dark", function () { self.clearConsole(); }));
    var log = el("div", "cl-log");
    log.setAttribute("role", "log");
    log.setAttribute("aria-label", this.kind === "js" ? "Browser console output" : "Console output");
    con.appendChild(ch);
    con.appendChild(log);
    con.hidden = true;
    area.appendChild(con);
    this.con = con;
    this.log = log;
    if (this.kind === "react") {
      var fb = el("details", "cl-fb"), sum = el("summary", null, "Pretend Firebase data"), pre = el("pre");
      fb.appendChild(sum);
      fb.appendChild(pre);
      fb.hidden = true;
      area.appendChild(fb);
      this.fb = fb;
      this.fbPre = pre;
    }
  };
  CodeLabWidget.prototype.clearConsole = function () {
    if (!this.log) return;
    this.log.textContent = "";
    this.lines = 0;
    if (this.kind !== "js") this.con.hidden = true;
  };
  CodeLabWidget.prototype.addLine = function (level, text) {
    var ph = this.log.querySelector(".cl-placeholder");
    if (ph) this.log.removeChild(ph);
    var stick = this.log.scrollTop + this.log.clientHeight >= this.log.scrollHeight - 4;
    var line = el("div", "cl-line" + (level === "warn" ? " cl-warn" : level === "error" ? " cl-error" : ""), text);
    this.log.appendChild(line);
    this.lines = (this.lines || 0) + 1;
    if (this.lines > 1000) { this.log.removeChild(this.log.firstChild); this.lines--; }
    this.con.hidden = false;
    if (stick || this.lines < 3) this.log.scrollTop = this.log.scrollHeight;
  };
  CodeLabWidget.prototype.newFrame = function (doc, hidden) {
    if (this.frame && this.frame.parentNode) this.frame.parentNode.removeChild(this.frame);
    var fr = el("iframe", "cl-frame");
    fr.setAttribute("sandbox", hidden ? "allow-scripts allow-modals" : "allow-scripts allow-forms allow-modals allow-popups");
    var t = /t(\d+)$/i.exec(this.id);
    fr.setAttribute("title", (hidden ? "Program runner for task " : "Live preview of task ") + (t ? t[1] : this.id));
    if (hidden) { fr.setAttribute("aria-hidden", "true"); fr.tabIndex = -1; }
    this.frame = fr;
    fr.srcdoc = doc;
    this.frameWrap.appendChild(fr);
  };
  CodeLabWidget.prototype.content = function () {
    return this.files.map(function (f) { return { name: f.name, content: f.ed && !f.ed.wrap.hidden ? f.ed.ta.value : f.current }; });
  };
  CodeLabWidget.prototype.run = function (entry) {
    var self = this;
    this.ran = true;
    if (this.io) { this.io.unobserve(this.root); }
    this.ensureRunArea();
    this.clearConsole();
    var files = this.content();
    clearTimeout(this.noOut);
    if (this.kind === "web") {
      var built = buildWebDoc(files, { entry: entry });
      this.lineMap = built.lineMap;
      this.entry = built.entry;
      this.pvTitle.textContent = built.pages.length > 1 && built.entry ? "Preview: " + built.entry : "Preview";
      this.newFrame(built.html, false);
    } else if (this.kind === "js") {
      var cur = this.files[this.current];
      var prog = /\.m?js$/i.test(cur.name) ? cur : this.files.filter(function (f) { return /\.m?js$/i.test(f.name) || f.lang === "javascript"; })[0] || cur;
      var code = files[this.files.indexOf(prog)].content;
      var jd = buildJsDoc(prog.name, code);
      this.lineMap = jd.lineMap;
      this.singleFile = this.files.length === 1;
      this.conTitle.textContent = "Browser console: " + prog.name;
      this.con.hidden = false;
      this.newFrame(jd.html, true);
      this.noOut = setTimeout(function () {
        if (!self.lines) self.log.appendChild(el("div", "cl-line cl-placeholder", "(no output)"));
      }, 1500);
    } else if (this.kind === "react") {
      this.lineMap = null;
      if (this.fb) this.fb.hidden = true;
      this.newFrame(buildReactDoc(files, this.start), false);
    }
  };
  CodeLabWidget.prototype.openTab = function () {
    var built = buildWebDoc(this.content(), { entry: this.entry, bridge: false });
    try {
      var url = URL.createObjectURL(new Blob([built.html], { type: "text/html" }));
      window.open(url, "_blank");
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    } catch (e) {}
  };
  CodeLabWidget.prototype.onMessage = function (d) {
    if (d.type === "console") {
      this.ensureRunArea();
      var text = String(d.text == null ? "" : d.text);
      if (d.line && this.kind !== "react") {
        var m = mapLine(this.lineMap, d.line);
        if (m && m.file) text += this.kind === "js" && this.singleFile ? " (line " + m.line + ")" : " (" + m.file + ", line " + m.line + ")";
        else if (!m) text += " (line " + d.line + ")";
      }
      this.addLine(d.level, text);
    } else if (d.type === "clear") {
      this.clearConsole();
      if (this.kind === "js") this.con.hidden = false;
    } else if (d.type === "fbstate" && this.fb) {
      var s;
      try { s = JSON.stringify(d.state, null, 2); } catch (e) { s = String(d.state); }
      this.fbPre.textContent = s;
      this.fb.hidden = false;
    } else if (d.type === "nav" && this.kind === "web" && typeof d.file === "string") {
      this.run(d.file);
    }
  };

  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || typeof d !== "object" || d.__codelab !== 1) return;
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.frame && inst.frame.contentWindow && inst.frame.contentWindow === e.source) { inst.onMessage(d); return; }
    }
  });

  /* ---------- start ---------- */
  var observer = null;
  function init(scope) {
    var found = (scope || document).querySelectorAll(".codelab:not(.cl-ready)");
    Array.prototype.forEach.call(found, function (root) {
      var w;
      try { w = new CodeLabWidget(root); } catch (e) { if (window.console) console.error("codelab:", e); return; }
      instances.push(w);
      if ((w.kind === "web" || w.kind === "react") && opt("autoRun", true)) {
        if ("IntersectionObserver" in window) {
          if (!observer) {
            observer = new IntersectionObserver(function (entries) {
              entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                observer.unobserve(en.target);
                var inst = instances.filter(function (x) { return x.root === en.target; })[0];
                if (inst && !inst.ran) inst.run();
              });
            }, { rootMargin: "200px" });
          }
          w.io = observer;
          observer.observe(root);
        } else w.run();
      }
    });
    return instances;
  }

  var api = window.CodeLab = {
    __loaded: true,
    version: "1.0.0",
    options: preset,
    init: init,
    instances: instances,
    format: fmt.format,
    formatArgs: fmt.formatArgs,
    inspect: fmt.inspect,
    table: fmt.table,
    buildWebDoc: buildWebDoc,
    buildJsDoc: buildJsDoc,
    buildReactDoc: buildReactDoc,
    mapLine: mapLine,
    bridgeSource: BRIDGE_SRC
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
